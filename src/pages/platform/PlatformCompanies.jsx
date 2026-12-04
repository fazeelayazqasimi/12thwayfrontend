import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Power, Ban, LogOut } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import DataTable from '../../components/DataTable';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { Input, Select, Checkbox } from '../../components/ui/FormFields';
import StatusBadge from '../../components/ui/StatusBadge';
import { platformApi, getErrorMessage } from '../../lib/platformApi';
import { useToast } from '../../context/ToastContext';
import { usePlatformAuth } from '../../context/PlatformAuthContext';
import { formatDate } from '../../lib/format';
import { featureGroups, allFeatureKeys, coreFeatureKeys, coreFeatureSet } from '../../config/features';

const empty = () => ({ companyName: '', ownerName: '', ownerEmail: '', ownerPassword: '', validUntil: '', currency: 'PKR', phone: '', features: [...allFeatureKeys] });

export default function PlatformCompanies() {
  const toast = useToast();
  const { logout, user } = usePlatformAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, record: null });
  const [form, setForm] = useState(empty());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState({ open: false, row: null, action: null });
  const [acting, setActing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await platformApi.get('/platform/companies');
      setRows(data.data || []);
    } catch (e) { toast.error(getErrorMessage(e)); } finally { setLoading(false); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setForm(empty()); setError(''); setModal({ open: true, record: null }); };
  const openEdit = (r) => { setForm({ companyName: r.name || '', ownerName: r.owner?.name || '', ownerEmail: r.owner?.email || '', ownerPassword: '', validUntil: r.validUntil ? String(r.validUntil).slice(0, 10) : '', currency: r.currency || 'PKR', phone: r.phone || '', status: r.status || 'active', features: Array.isArray(r.features) ? [...r.features] : [...allFeatureKeys] }); setError(''); setModal({ open: true, record: r }); };
  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const toggleFeature = (key) =>
    setForm((p) => ({
      ...p,
      features: p.features.includes(key) ? p.features.filter((k) => k !== key) : [...p.features, key],
    }));

  const toggleGroupFeatures = (keys) =>
    setForm((p) => {
      const allOn = keys.every((key) => p.features.includes(key));
      const next = new Set(p.features);
      keys.forEach((key) => {
        if (allOn) {
          if (!coreFeatureSet.has(key)) next.delete(key);
        } else {
          next.add(key);
        }
      });
      return { ...p, features: Array.from(next) };
    });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      if (modal.record) {
        await platformApi.patch(`/platform/companies/${modal.record._id}`, { name: form.companyName, phone: form.phone, currency: form.currency, validUntil: form.validUntil, status: form.status, features: form.features });
        toast.success('Company updated');
      } else {
        await platformApi.post('/platform/companies', form);
        toast.success('Company created');
      }
      setModal({ open: false, record: null }); load();
    } catch (err) { setError(getErrorMessage(err)); } finally { setSaving(false); }
  };

  const doAction = async () => {
    setActing(true);
    try {
      const r = confirm.row;
      if (confirm.action === 'suspend') await platformApi.post(`/platform/companies/${r._id}/suspend`);
      if (confirm.action === 'activate') await platformApi.post(`/platform/companies/${r._id}/activate`, { validUntil: form.validUntil || r.validUntil || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) });
      toast.success(confirm.action === 'suspend' ? 'Company suspended' : 'Company activated');
      setConfirm({ open: false, row: null, action: null }); load();
    } catch (e) { toast.error(getErrorMessage(e)); } finally { setActing(false); }
  };

  const columns = [
    { key: 'name', label: 'Company', render: (r) => <div><p className="font-medium text-ink">{r.name}</p><p className="text-[11px] text-muted">{r.slug}</p></div> },
    { key: 'owner', label: 'Owner', render: (r) => r.owner ? <div><p className="text-ink">{r.owner.name}</p><p className="text-[11px] text-muted">{r.owner.email}</p></div> : '—' },
    { key: 'userCount', label: 'Users', align: 'right', render: (r) => r.userCount ?? 0 },
    { key: 'validUntil', label: 'Valid until', render: (r) => formatDate(r.validUntil) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.expired ? 'expired' : r.status} /> },
  ];

  const rowActions = (r) => [
    { label: 'Edit', icon: Pencil, onClick: () => openEdit(r) },
    r.status !== 'suspended' ? { label: 'Suspend', icon: Ban, danger: true, onClick: () => setConfirm({ open: true, row: r, action: 'suspend' }) } : { label: 'Activate', icon: Power, onClick: () => { setForm((p) => ({ ...p, validUntil: r.validUntil ? String(r.validUntil).slice(0, 10) : '' })); setConfirm({ open: true, row: r, action: 'activate' }); } },
  ];

  return (
    <div className="min-h-screen bg-subtle">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <PageHeader title="Companies" description={`Super Admin: ${user?.email || ''}`} actions={<div className="flex gap-2"><Button variant="primary" icon={Plus} onClick={openCreate}>New company</Button><Button variant="secondary" icon={LogOut} onClick={logout}>Logout</Button></div>} />
        <DataTable columns={columns} rows={rows} loading={loading} rowActions={rowActions} exportFilename="companies" emptyTitle="No companies" emptyMessage="Create a company to get started." />
      </div>

      <Modal open={modal.open} onClose={() => !saving && setModal({ open: false, record: null })} title={modal.record ? 'Edit company' : 'New company'} size="lg" footer={<><Button variant="secondary" onClick={() => setModal({ open: false, record: null })}>Cancel</Button><Button variant="primary" type="submit" form="company-form" loading={saving}>{modal.record ? 'Save' : 'Create'}</Button></>}>
        <form id="company-form" onSubmit={submit} className="space-y-3">
          {error && <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Company name" required value={form.companyName} onChange={set('companyName')} />
            <Input label="Phone" value={form.phone} onChange={set('phone')} />
            {!modal.record && <Input label="Owner name" required value={form.ownerName} onChange={set('ownerName')} />}
            {!modal.record && <Input label="Owner email" type="email" required value={form.ownerEmail} onChange={set('ownerEmail')} />}
            {!modal.record && <Input label="Owner password" type="password" required value={form.ownerPassword} onChange={set('ownerPassword')} hint="Min 6 chars" />}
            <Input label="Valid until" type="date" required value={form.validUntil} onChange={set('validUntil')} />
            <Select label="Currency" value={form.currency} onChange={set('currency')} options={[{value:'PKR',label:'PKR'},{value:'USD',label:'USD'}]} />
            {modal.record && <Select label="Status" value={form.status} onChange={set('status')} options={[{value:'active',label:'Active'},{value:'suspended',label:'Suspended'},{value:'inactive',label:'Inactive'}]} />}
          </div>

          <div className="border-t border-line pt-3">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-medium text-ink">Enabled features</p>
              <div className="flex gap-3 text-[11px] font-medium text-primary">
                <button type="button" onClick={() => setForm((p) => ({ ...p, features: [...allFeatureKeys] }))} className="hover:underline">Select all</button>
                <button type="button" onClick={() => setForm((p) => ({ ...p, features: [...coreFeatureKeys] }))} className="hover:underline">Core only</button>
              </div>
            </div>
            <p className="mt-0.5 text-[11px] text-muted">Only the selected modules will appear in the company sidebar. Core modules are always enabled.</p>
            <div className="mt-2 grid max-h-64 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {featureGroups.map((group) => {
                const keys = group.items.map((item) => item.key);
                const allOn = keys.every((key) => form.features.includes(key));
                return (
                  <div key={group.group} className="rounded border border-line p-2">
                    <label className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">{group.group}</span>
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 rounded border-line text-primary focus:ring-primary"
                        checked={allOn}
                        onChange={() => toggleGroupFeatures(keys)}
                        aria-label={`Toggle all ${group.group} features`}
                      />
                    </label>
                    <div className="mt-1 space-y-0.5">
                      {group.items.map((item) => (
                        <Checkbox
                          key={item.key}
                          label={item.label}
                          checked={form.features.includes(item.key)}
                          disabled={item.core}
                          onChange={() => toggleFeature(item.key)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={confirm.open} onClose={() => setConfirm({ open: false, row: null, action: null })} onConfirm={doAction} loading={acting} title={confirm.action === 'suspend' ? 'Suspend company' : 'Activate company'} message={confirm.action === 'suspend' ? 'Company users will not be able to login until reactivated.' : 'Set Valid until date in the edit form before activating, or confirm to use existing/30-day default.'} confirmLabel={confirm.action === 'suspend' ? 'Suspend' : 'Activate'} />
    </div>
  );
}