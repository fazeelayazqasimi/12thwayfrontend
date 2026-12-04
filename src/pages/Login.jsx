import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Input } from '../components/ui/FormFields';
import Button from '../components/ui/Button';
import AuthShell from '../components/layout/AuthShell';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/api';

const demoAccounts = [
  { label: 'Owner', email: 'admin@12thway.com', password: 'Admin@123' },
  { label: 'Accountant', email: 'accountant@12thway.com', password: 'Accountant@123' },
  { label: 'Manager', email: 'manager@12thway.com', password: 'Manager@123' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(form.email.trim(), form.password);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      subtitle="Access your company workspace."
    >
      <form onSubmit={submit} className="space-y-3">
        {error && (
          <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">
            {error}
          </div>
        )}
        <Input
          label="Email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@company.com"
          value={form.email}
          onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
        />
        <Input
          label="Password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          value={form.password}
          onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
        />
        <Button variant="primary" type="submit" className="w-full" loading={loading}>
          Sign in
        </Button>
      </form>

      <div className="mt-5 border-t border-line pt-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Demo accounts</p>
        <div className="mt-2 space-y-1">
          {demoAccounts.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => setForm({ email: account.email, password: account.password })}
              className="flex w-full items-center justify-between rounded border border-line px-2.5 py-1.5 text-left text-[11px] hover:bg-subtle"
            >
              <span className="font-medium text-ink">{account.label}</span>
              <span className="text-muted">{account.email}</span>
            </button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
