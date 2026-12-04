import { useState } from 'react';
import { UserRound, KeyRound } from 'lucide-react';
import api, { getErrorMessage } from '../lib/api';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/FormFields';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime, initials } from '../lib/format';

export default function Profile() {
  const { user, company, refresh } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    designation: user?.designation || '',
    avatar: user?.avatar || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const setProfileField = (field) => (event) =>
    setProfile((prev) => ({ ...prev, [field]: event.target.value }));
  const setPasswordField = (field) => (event) =>
    setPasswords((prev) => ({ ...prev, [field]: event.target.value }));

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError('');
    try {
      await api.put('/auth/profile', {
        name: profile.name,
        phone: profile.phone || undefined,
        designation: profile.designation || undefined,
        avatar: profile.avatar || undefined,
      });
      toast.success('Profile updated');
      refresh();
    } catch (error) {
      setProfileError(getErrorMessage(error));
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    if (passwords.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success('Password updated');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      setPasswordError(getErrorMessage(error));
    } finally {
      setSavingPassword(false);
    }
  };

  const permissions = user?.permissions || [];

  return (
    <div>
      <PageHeader title="My Profile" description="Manage your personal details and password." />

      <div className="mb-4 flex flex-wrap items-center gap-4 rounded border border-line bg-white px-4 py-4">
        <div className="flex h-14 w-14 items-center justify-center rounded border border-line bg-subtle text-[18px] font-semibold text-ink">
          {initials(user?.name || 'User')}
        </div>
        <div className="flex-1">
          <p className="text-[15px] font-semibold text-ink">{user?.name}</p>
          <p className="text-[12px] text-muted">
            {user?.designation || 'Team member'} · {user?.roleId?.name || 'No role'}
          </p>
          <p className="text-[11px] text-muted">{user?.email}</p>
        </div>
        <div className="text-right text-[11px] text-muted">
          <p>Company: {company?.name}</p>
          <p>Last login: {formatDateTime(user?.lastLoginAt)}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded border border-line bg-white">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <UserRound size={15} className="text-muted" />
            <h2 className="text-section text-ink">Personal details</h2>
          </div>
          <form onSubmit={saveProfile} className="space-y-3 p-4">
            {profileError && (
              <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">{profileError}</div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Input label="Full name" required value={profile.name} onChange={setProfileField('name')} />
              <Input label="Designation" value={profile.designation} onChange={setProfileField('designation')} />
              <Input label="Phone" value={profile.phone} onChange={setProfileField('phone')} />
              <Input label="Avatar URL" value={profile.avatar} onChange={setProfileField('avatar')} placeholder="https://..." />
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={savingProfile}>
                Save profile
              </Button>
            </div>
          </form>
        </section>

        <section className="rounded border border-line bg-white">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <KeyRound size={15} className="text-muted" />
            <h2 className="text-section text-ink">Change password</h2>
          </div>
          <form onSubmit={changePassword} className="space-y-3 p-4">
            {passwordError && (
              <div className="rounded border border-danger/30 bg-red-50 px-3 py-2 text-[12px] text-danger">{passwordError}</div>
            )}
            <Input
              label="Current password"
              type="password"
              required
              value={passwords.currentPassword}
              onChange={setPasswordField('currentPassword')}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="New password"
                type="password"
                required
                value={passwords.newPassword}
                onChange={setPasswordField('newPassword')}
              />
              <Input
                label="Confirm password"
                type="password"
                required
                value={passwords.confirmPassword}
                onChange={setPasswordField('confirmPassword')}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={savingPassword}>
                Update password
              </Button>
            </div>
          </form>
        </section>
      </div>

      <section className="mt-4 rounded border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="text-section text-ink">Access</h2>
          <span className="text-[11px] text-muted">
            {permissions.includes('*') ? 'Full system access' : `${permissions.length} permissions`}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 p-4">
          {permissions.includes('*') ? (
            <span className="rounded border border-line bg-subtle px-2 py-1 text-[11px] text-ink">All modules · full access</span>
          ) : permissions.length ? (
            permissions.map((permission) => (
              <span key={permission} className="rounded border border-line bg-subtle px-2 py-1 font-mono text-[11px] text-muted">
                {permission}
              </span>
            ))
          ) : (
            <span className="text-[12px] text-muted">No permissions assigned.</span>
          )}
        </div>
      </section>
    </div>
  );
}
