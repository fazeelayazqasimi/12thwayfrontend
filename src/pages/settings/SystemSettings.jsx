import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { Input } from '../../components/ui/FormFields';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { humanize } from '../../lib/format';

const toDisplay = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const toStored = (raw) => {
  const trimmed = String(raw).trim();
  if (trimmed === '') return '';
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  return trimmed;
};

export default function SystemSettings() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const [settings, setSettings] = useState([]);
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [newSetting, setNewSetting] = useState({ key: '', value: '', group: 'general' });
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [confirm, setConfirm] = useState({ open: false, setting: null });
  const [deleting, setDeleting] = useState(false);

  const canUpdate = hasPermission('settings:update');

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/settings');
      const list = data.data || [];
      setSettings(list);
      setValues(Object.fromEntries(list.map((setting) => [setting.key, toDisplay(setting.value)])));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = useMemo(() => {
    const map = {};
    settings.forEach((setting) => {
      const group = setting.group || 'general';
      if (!map[group]) map[group] = [];
      map[group].push(setting);
    });
    return map;
  }, [settings]);

  const saveAll = async () => {
    setSaving(true);
    try {
      const payload = settings.map((setting) => ({
        key: setting.key,
        value: toStored(values[setting.key]),
        group: setting.group || 'general',
      }));
      await api.put('/settings', { settings: payload });
      toast.success('Settings saved');
      fetchSettings();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const addSetting = async (event) => {
    event.preventDefault();
    setAdding(true);
    setAddError('');
    try {
      await api.post('/settings', {
        key: newSetting.key.trim(),
        value: toStored(newSetting.value),
        group: newSetting.group.trim() || 'general',
      });
      toast.success('Setting added');
      setAddOpen(false);
      setNewSetting({ key: '', value: '', group: 'general' });
      fetchSettings();
    } catch (error) {
      setAddError(getErrorMessage(error));
    } finally {
      setAdding(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/settings/${confirm.setting._id}`);
      toast.success('Setting removed');
      setConfirm({ open: false, setting: null });
      fetchSettings();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="System Settings"
        description="Company-wide configuration values used by payroll, distribution and other modules."
        actions={
          canUpdate ? (
            <>
              <Button variant="secondary" icon={Plus} onClick={() => {
                setAddError('');
                setAddOpen(true);
              }}>
                Add setting
              </Button>
              <Button variant="primary" icon={Save} onClick={saveAll} loading={saving}>
                Save changes
              </Button>
            </>
          ) : null
        }
      />

      {loading ? (
        <div className="rounded border border-line bg-white px-4 py-6 text-center text-[12px] text-muted">
          Loading settings...
        </div>
      ) : settings.length === 0 ? (
        <div className="rounded border border-line bg-white px-4 py-6 text-center text-[12px] text-muted">
          No settings have been defined for this company yet.
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groups).map(([group, items]) => (
            <section key={group} className="rounded border border-line bg-white">
              <div className="border-b border-line px-4 py-3">
                <h2 className="text-section text-ink">{humanize(group)}</h2>
              </div>
              <div className="divide-y divide-line">
                {items.map((setting) => (
                  <div key={setting._id} className="grid grid-cols-1 items-center gap-3 px-4 py-3 md:grid-cols-[260px_1fr_auto]">
                    <div>
                      <p className="font-mono text-[12px] text-ink">{setting.key}</p>
                      {setting.description && <p className="text-[11px] text-muted">{setting.description}</p>}
                    </div>
                    <input
                      value={values[setting.key] ?? ''}
                      onChange={(e) => setValues((prev) => ({ ...prev, [setting.key]: e.target.value }))}
                      disabled={!canUpdate}
                      className="input h-9 max-w-md"
                    />
                    {canUpdate ? (
                      <button
                        type="button"
                        onClick={() => setConfirm({ open: true, setting })}
                        className="justify-self-start text-muted hover:text-danger md:justify-self-end"
                        aria-label={`Delete ${setting.key}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    ) : (
                      <span />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Modal
        open={addOpen}
        onClose={() => !adding && setAddOpen(false)}
        title="Add setting"
        description="Create a new configuration key for this company."
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="add-setting-form" loading={adding}>Add setting</Button>
          </>
        }
      >
        <form id="add-setting-form" onSubmit={addSetting} className="space-y-3">
          {addError && (
            <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">{addError}</div>
          )}
          <Input
            label="Key"
            required
            value={newSetting.key}
            onChange={(e) => setNewSetting((prev) => ({ ...prev, key: e.target.value }))}
            placeholder="e.g. invoice.dueDays"
          />
          <Input
            label="Value"
            value={newSetting.value}
            onChange={(e) => setNewSetting((prev) => ({ ...prev, value: e.target.value }))}
            placeholder="Numbers, true/false and text are supported"
          />
          <Input
            label="Group"
            value={newSetting.group}
            onChange={(e) => setNewSetting((prev) => ({ ...prev, group: e.target.value }))}
            placeholder="general"
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, setting: null })}
        onConfirm={remove}
        loading={deleting}
        title="Delete setting"
        message="This configuration key will be removed. Modules that depend on it will use their built-in defaults."
        confirmLabel="Delete"
      />
    </div>
  );
}
