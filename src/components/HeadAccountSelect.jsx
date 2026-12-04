import { useState } from 'react';
import api, { getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useAccountHeads from '../hooks/useAccountHeads';
import { Field } from './ui/FormFields';
import Button from './ui/Button';

function label(item) {
  return item.code ? `${item.code} · ${item.name}` : item.name;
}

export default function HeadAccountSelect({
  headId = '',
  subHeadId = '',
  onChange,
  headLabel = 'Head of account',
  subLabel = 'Sub account',
  className = '',
  compact = false,
  allowAdd = true,
}) {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const { heads, childrenOf, refresh, loading } = useAccountHeads();

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);

  const subOptions = childrenOf(headId);
  const canAdd = allowAdd && hasPermission('accounting:create');

  const changeHead = (value) => onChange?.(value, '');
  const changeSub = (value) => onChange?.(headId, value);

  const addSub = async () => {
    const name = newName.trim();
    if (!name || !headId) return;
    setSaving(true);
    try {
      const { data } = await api.post('/account-heads', { name, parentId: headId });
      await refresh();
      onChange?.(headId, data?.data?._id || '');
      setNewName('');
      setAdding(false);
      toast.success('Sub account added');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (compact) {
    return (
      <div className={`space-y-1 ${className}`}>
        <select
          value={headId || ''}
          onChange={(event) => changeHead(event.target.value)}
          className="input h-8 text-[12px]"
        >
          <option value="">{loading ? 'Loading…' : 'Head…'}</option>
          {heads.map((head) => (
            <option key={head._id} value={head._id}>
              {head.name}
            </option>
          ))}
        </select>
        <select
          value={subHeadId || ''}
          onChange={(event) => changeSub(event.target.value)}
          disabled={!headId}
          className="input h-8 text-[12px] disabled:opacity-60"
        >
          <option value="">Sub…</option>
          {subOptions.map((sub) => (
            <option key={sub._id} value={sub._id}>
              {sub.name}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-2 gap-3 ${className}`}>
      <Field label={headLabel}>
        <select
          value={headId || ''}
          onChange={(event) => changeHead(event.target.value)}
          className="input"
        >
          <option value="">{loading ? 'Loading…' : 'Select head'}</option>
          {heads.map((head) => (
            <option key={head._id} value={head._id}>
              {label(head)}
            </option>
          ))}
        </select>
      </Field>
      <Field label={subLabel}>
        <select
          value={subHeadId || ''}
          onChange={(event) => changeSub(event.target.value)}
          disabled={!headId}
          className="input disabled:opacity-60"
        >
          <option value="">{headId ? 'Select sub account' : 'Select head first'}</option>
          {subOptions.map((sub) => (
            <option key={sub._id} value={sub._id}>
              {label(sub)}
            </option>
          ))}
        </select>
        {headId && canAdd && !adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-1 text-[11px] font-medium text-primary hover:underline"
          >
            + Add new sub account
          </button>
        )}
        {adding && (
          <div className="mt-1 flex items-center gap-1">
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addSub();
                }
              }}
              placeholder="New sub account"
              className="input h-8 text-[12px]"
            />
            <Button type="button" size="sm" onClick={addSub} loading={saving}>
              Add
            </Button>
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setNewName('');
              }}
              className="text-[11px] text-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        )}
      </Field>
    </div>
  );
}
