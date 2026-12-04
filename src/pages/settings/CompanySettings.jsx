import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormFields';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function CompanySettings() {
  const { hasPermission, refresh, company: sessionCompany } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [overview, setOverview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const canUpdate = hasPermission('companies:update');

  useEffect(() => {
    api
      .get('/company')
      .then(({ data }) => {
        const company = data.data;
        setForm({
          name: company.name || '',
          legalName: company.legalName || '',
          email: company.email || '',
          phone: company.phone || '',
          website: company.website || '',
          taxId: company.taxId || '',
          registrationNumber: company.registrationNumber || '',
          currency: company.currency || 'PKR',
          fiscalYearStartMonth: company.fiscalYearStartMonth || 1,
          brandColor: company.brandColor || '#800000',
          address: {
            line1: company.address?.line1 || '',
            line2: company.address?.line2 || '',
            city: company.address?.city || '',
            state: company.address?.state || '',
            country: company.address?.country || 'Pakistan',
            postalCode: company.address?.postalCode || '',
          },
        });
      })
      .catch((err) => setError(getErrorMessage(err)));
    api.get('/company/overview').then(({ data }) => setOverview(data.data)).catch(() => {});
  }, []);

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));
  const setAddress = (field) => (event) =>
    setForm((prev) => ({ ...prev, address: { ...prev.address, [field]: event.target.value } }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.put('/company', {
        ...form,
        fiscalYearStartMonth: Number(form.fiscalYearStartMonth),
      });
      toast.success('Company settings saved');
      refresh();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return (
      <div>
        <PageHeader title="Company Settings" description="Manage the legal and contact details of your company." />
        <div className="rounded border border-line bg-white px-4 py-6 text-center text-[12px] text-muted">
          {error || 'Loading company profile...'}
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Company Settings"
        description="Manage the legal and contact details of your company."
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Company</p>
          <p className="mt-1 text-[14px] font-medium text-ink">{sessionCompany?.name || form.name}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Valid until</p>
          <p className="mt-1 text-[13px] font-medium text-ink">{sessionCompany?.validUntil ? new Date(sessionCompany.validUntil).toLocaleDateString() : 'Not set'}</p>
          <p className="text-[11px] text-muted">{sessionCompany?.expired ? 'Expired' : sessionCompany?.status || ''}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Team members</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{overview?.userCount ?? '—'}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Projects</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{overview?.projectCount ?? '—'}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Invoices</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{overview?.invoiceCount ?? '—'}</p>
        </div>
      </div>
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">{error}</div>
        )}
        <section className="rounded border border-line bg-white">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <Building2 size={15} className="text-muted" />
            <h2 className="text-section text-ink">Company details</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 p-4 lg:grid-cols-3">
            <Input label="Display name" required value={form.name} onChange={set('name')} disabled={!canUpdate} />
            <Input label="Legal name" value={form.legalName} onChange={set('legalName')} disabled={!canUpdate} />
            <Input label="Currency" value={form.currency} onChange={set('currency')} disabled={!canUpdate} />
            <Input label="Email" type="email" value={form.email} onChange={set('email')} disabled={!canUpdate} />
            <Input label="Phone" value={form.phone} onChange={set('phone')} disabled={!canUpdate} />
            <Input label="Website" value={form.website} onChange={set('website')} disabled={!canUpdate} />
            <Input label="Tax ID / NTN" value={form.taxId} onChange={set('taxId')} disabled={!canUpdate} />
            <Input label="Registration number" value={form.registrationNumber} onChange={set('registrationNumber')} disabled={!canUpdate} />
            <Select
              label="Fiscal year starts"
              value={form.fiscalYearStartMonth}
              onChange={set('fiscalYearStartMonth')}
              disabled={!canUpdate}
              options={MONTHS.map((label, index) => ({ value: index + 1, label }))}
            />
          </div>
        </section>

        <section className="rounded border border-line bg-white">
          <div className="border-b border-line px-4 py-3">
            <h2 className="text-section text-ink">Registered address</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 p-4 lg:grid-cols-3">
            <Input label="Address line 1" value={form.address.line1} onChange={setAddress('line1')} disabled={!canUpdate} className="col-span-2" />
            <Input label="Address line 2" value={form.address.line2} onChange={setAddress('line2')} disabled={!canUpdate} />
            <Input label="City" value={form.address.city} onChange={setAddress('city')} disabled={!canUpdate} />
            <Input label="State / Province" value={form.address.state} onChange={setAddress('state')} disabled={!canUpdate} />
            <Input label="Country" value={form.address.country} onChange={setAddress('country')} disabled={!canUpdate} />
            <Input label="Postal code" value={form.address.postalCode} onChange={setAddress('postalCode')} disabled={!canUpdate} />
          </div>
        </section>

        {canUpdate && (
          <div className="flex justify-end gap-2">
            <Button type="submit" variant="primary" loading={saving}>
              Save settings
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}

