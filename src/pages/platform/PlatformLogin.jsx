import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../../components/layout/AuthShell';
import { Input } from '../../components/ui/FormFields';
import Button from '../../components/ui/Button';
import { usePlatformAuth } from '../../context/PlatformAuthContext';
import { getErrorMessage } from '../../lib/platformApi';

export default function PlatformLogin() {
  const { login } = usePlatformAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(form.email.trim(), form.password);
      navigate(location.state?.from || '/platform/companies', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Super Admin" subtitle="Platform access for managing companies.">
      <form onSubmit={submit} className="space-y-3">
        {error && <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">{error}</div>}
        <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
        <Input label="Password" type="password" required value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
        <Button variant="primary" type="submit" className="w-full" loading={loading}>Sign in</Button>
      </form>
    </AuthShell>
  );
}