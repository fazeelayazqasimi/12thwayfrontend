import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '../components/ui/FormFields';
import Button from '../components/ui/Button';
import AuthShell from '../components/layout/AuthShell';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/api';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', companyName: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register({
        name: form.name.trim(),
        companyName: form.companyName.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your company"
      subtitle="Set up a new isolated workspace with its own books."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        {error && (
          <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">
            {error}
          </div>
        )}
        <Input label="Your name" required value={form.name} onChange={set('name')} placeholder="Full name" />
        <Input
          label="Company name"
          required
          value={form.companyName}
          onChange={set('companyName')}
          placeholder="e.g. 12thway"
        />
        <Input
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={set('email')}
          placeholder="you@company.com"
          autoComplete="email"
        />
        <Input
          label="Password"
          type="password"
          required
          minLength={6}
          value={form.password}
          onChange={set('password')}
          placeholder="Minimum 6 characters"
          autoComplete="new-password"
        />
        <Button variant="primary" type="submit" className="w-full" loading={loading}>
          Create workspace
        </Button>
      </form>
    </AuthShell>
  );
}
