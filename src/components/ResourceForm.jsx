import { useState } from 'react';
import { Input, Select, Textarea, DateInput, Checkbox, Field } from './ui/FormFields';
import HeadAccountSelect from './HeadAccountSelect';
import { UNIT_OPTIONS } from '../lib/units';

function toNumberOrEmpty(value) {
  if (value === '' || value === null || value === undefined) return '';
  const n = Number(value);
  return Number.isFinite(n) ? n : '';
}

function toId(value) {
  if (value && typeof value === 'object') return value._id || '';
  return value || '';
}

const subFieldName = (field) => field.subName || 'subHeadId';

function buildInitialValues(resource, record) {
  const values = {};
  const fields = resource.fields || [];
  fields.forEach((field) => {
    if (field.type === 'headSub') {
      values[field.name] = record ? toId(record[field.name]) : field.defaultValue || '';
      values[subFieldName(field)] = record ? toId(record[subFieldName(field)]) : '';
      return;
    }
    if (record) {
      let value = record[field.name];
      if (field.type === 'relation' && value && typeof value === 'object') value = value._id;
      if (field.type === 'checkbox') value = Boolean(value);
      if (field.type === 'tags') value = Array.isArray(value) ? value.join(', ') : value || '';
      if (field.type === 'money' || field.type === 'number') value = toNumberOrEmpty(value);
      if (value === null || value === undefined) value = field.type === 'checkbox' ? false : '';
      values[field.name] = value;
    } else if (Object.prototype.hasOwnProperty.call(resource.defaultValues || {}, field.name)) {
      const dv = resource.defaultValues[field.name];
      values[field.name] = (field.type === 'money' || field.type === 'number') ? toNumberOrEmpty(dv) : dv;
    } else if (field.defaultValue !== undefined) {
      const dv = field.defaultValue;
      values[field.name] = (field.type === 'money' || field.type === 'number') ? toNumberOrEmpty(dv) : dv;
    } else {
      values[field.name] = field.type === 'checkbox' ? false : '';
    }
  });
  return values;
}

export default function ResourceForm({ resource, record, lookups = {}, onSubmit, submitting, serverError }) {
  const editing = Boolean(record?._id);
  const [values, setValues] = useState(() => buildInitialValues(resource, record));

  const setValue = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    const payload = {};
    (resource.fields || []).forEach((field) => {
      if (field.createOnly && editing) return;
      if (field.type === 'headSub') {
        payload[field.name] = values[field.name] || undefined;
        payload[subFieldName(field)] = values[subFieldName(field)] || undefined;
        return;
      }
      let value = values[field.name];
      if (field.type === 'checkbox') {
        payload[field.name] = Boolean(value);
        return;
      }
      if (field.type === 'tags') {
        const tags = String(value || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        payload[field.name] = tags;
        return;
      }
      if (value === '' || value === null || value === undefined) {
        if (field.type === 'money' || field.type === 'number') return;
        payload[field.name] = undefined;
        return;
      }
      if (field.type === 'money' || field.type === 'number') {
        const n = Number(value);
        if (!Number.isFinite(n)) return;
        payload[field.name] = n;
        return;
      }
      payload[field.name] = value;
    });
    onSubmit(payload);
  };

  return (
    <form id="resource-form" onSubmit={handleSubmit}>
      {serverError && (
        <div className="mb-3 rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">
          {serverError}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        {(resource.fields || []).map((field) => {
          if (field.createOnly && editing) return null;
          const span = field.span === 2 || field.type === 'textarea' ? 'col-span-2' : 'col-span-1';
          const common = {
            key: field.name,
            label: field.label,
            required: field.required,
            hint: field.hint,
            className: span,
          };

          if (field.type === 'headSub') {
            const subName = subFieldName(field);
            return (
              <div key={field.name} className="col-span-2">
                <HeadAccountSelect
                  headLabel={field.label || 'Head of account'}
                  subLabel={field.subLabel || 'Sub account'}
                  headId={values[field.name] || ''}
                  subHeadId={values[subName] || ''}
                  onChange={(headId, subHeadId) =>
                    setValues((prev) => ({ ...prev, [field.name]: headId, [subName]: subHeadId }))
                  }
                />
              </div>
            );
          }

          if (field.type === 'unit') {
            return (
              <Input
                {...common}
                list="unit-options"
                value={values[field.name] ?? ''}
                onChange={(e) => setValue(field.name, e.target.value)}
                placeholder={field.placeholder || 'unit, kg, pcs...'}
              />
            );
          }

          if (field.type === 'textarea') {
            return (
              <Textarea
                {...common}
                value={values[field.name] ?? ''}
                onChange={(e) => setValue(field.name, e.target.value)}
              />
            );
          }

          if (field.type === 'checkbox') {
            return (
              <div key={field.name} className={span}>
                <Field label={field.label} hint={field.hint}>
                  <Checkbox
                    label={field.checkboxLabel || 'Enabled'}
                    checked={Boolean(values[field.name])}
                    onChange={(e) => setValue(field.name, e.target.checked)}
                  />
                </Field>
              </div>
            );
          }

          if (field.type === 'select') {
            return (
              <Select
                {...common}
                value={values[field.name] ?? ''}
                onChange={(e) => setValue(field.name, e.target.value)}
                options={field.options || []}
                placeholder={field.placeholder || 'Select...'}
              />
            );
          }

          if (field.type === 'relation') {
            const items = lookups[field.endpoint] || [];
            const options = items.map((item) => ({
              value: item._id,
              label:
                typeof field.optionLabel === 'function'
                  ? field.optionLabel(item)
                  : field.optionLabel === 'code'
                    ? `${item.code} · ${item.name}`
                    : item[field.optionLabel || 'name'] || item.name || item.title || item._id,
            }));
            return (
              <Select
                {...common}
                value={values[field.name] ?? ''}
                onChange={(e) => setValue(field.name, e.target.value)}
                options={options}
                placeholder={field.placeholder || 'Select...'}
              />
            );
          }

          if (field.type === 'date') {
            return (
              <DateInput
                {...common}
                value={values[field.name] ?? ''}
                onChange={(e) => setValue(field.name, e.target.value)}
              />
            );
          }

          const inputType =
            field.type === 'money' || field.type === 'number'
              ? 'number'
              : field.type === 'time'
                ? 'time'
                : field.type || 'text';

          return (
            <Input
              {...common}
              type={inputType}
              step={field.type === 'money' ? '0.01' : field.step}
              min={field.min}
              max={field.max}
              placeholder={field.placeholder}
              autoComplete={field.type === 'password' ? 'new-password' : undefined}
              value={values[field.name] ?? ''}
              onChange={(e) => setValue(field.name, e.target.value)}
            />
          );
        })}
      </div>
      <datalist id="unit-options">
        {UNIT_OPTIONS.map((unit) => (
          <option key={unit} value={unit} />
        ))}
      </datalist>
      <button type="submit" className="hidden" disabled={submitting} />
    </form>
  );
}
