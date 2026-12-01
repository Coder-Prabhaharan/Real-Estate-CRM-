import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  CalendarClock,
  KeyRound,
  Mail,
  ShieldCheck,
  Smartphone,
  UserRound
} from 'lucide-react';
import { authApi } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSubmit } from '../hooks/useQuery';
import {
  Avatar,
  Field,
  PageHeader,
  StatusBadge
} from '../components/ui';
import { formatDateTime, titleCase } from '../utils/format';

const ROLE_COPY = {
  SUPER_ADMIN: 'Full control over data, users, settings and reports.',
  ADMIN: 'Manage the portfolio, team, pipeline and reporting.',
  SALES_AGENT: 'Work your assigned leads, visits, follow-ups and tasks.'
};

export default function Profile() {
  const { user, refreshUser, hasRole } = useAuth();
  const toast = useToast();
  const profileSubmit = useSubmit();
  const passwordSubmit = useSubmit();

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    avatar: user?.avatar || ''
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    setProfile({
      fullName: user?.fullName || '',
      phone: user?.phone || '',
      avatar: user?.avatar || ''
    });
  }, [user]);

  const saveProfile = async (event) => {
    event.preventDefault();
    const result = await profileSubmit.submit(
      () =>
        authApi.updateProfile({
          fullName: profile.fullName,
          phone: profile.phone ? profile.phone : null,
          avatar: profile.avatar ? profile.avatar : null
        }),
      {
        onSuccess: async () => {
          await refreshUser();
          toast.success('Profile updated', 'Your details have been saved.');
        }
      }
    );
    if (!result) toast.error('Could not update profile');
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('The new passwords do not match.');
      return;
    }
    if (passwords.newPassword.length < 8) {
      setPasswordError('Use at least 8 characters for the new password.');
      return;
    }
    const result = await passwordSubmit.submit(
      () =>
        authApi.changePassword({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword
        }),
      {
        onSuccess: () => {
          toast.success('Password changed', 'Use your new password the next time you sign in.');
          setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
        }
      }
    );
    if (!result) toast.error('Could not change password');
  };

  return (
    <>
      <PageHeader
        title="My profile"
        subtitle="Keep your contact details and sign-in credentials current."
        breadcrumb={['Account', 'Profile']}
        actions={<StatusBadge value={user?.status || 'ACTIVE'} />}
      />

      <div className="detail-grid">
        <div className="flex-col gap-4">
          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <UserRound size={16} /> Personal details
              </div>
            </div>
            <div className="card-body">
              <div className="profile-summary">
                <Avatar name={user?.fullName} size="lg" />
                <div>
                  <h2>{user?.fullName}</h2>
                  <p className="tiny muted">
                    {user?.employeeCode || '—'} · {titleCase(user?.role)}
                  </p>
                  <div className="flex gap-2 wrap mt-2">
                    <span className="badge badge-blue plain">
                      <Mail size={12} /> {user?.email}
                    </span>
                    {user?.phone ? (
                      <span className="badge badge-gray plain">
                        <Smartphone size={12} /> {user.phone}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="divider" />

              {profileSubmit.error ? (
                <div className="alert alert-error mb-4">{profileSubmit.error}</div>
              ) : null}

              <form onSubmit={saveProfile}>
                <div className="form-grid">
                  <Field label="Full name" required error={profileSubmit.fieldErrors.fullName}>
                    <input
                      className="input"
                      value={profile.fullName}
                      onChange={(event) => setProfile((prev) => ({ ...prev, fullName: event.target.value }))}
                      required
                    />
                  </Field>
                  <Field label="Phone" error={profileSubmit.fieldErrors.phone}>
                    <input
                      className="input"
                      value={profile.phone}
                      onChange={(event) => setProfile((prev) => ({ ...prev, phone: event.target.value }))}
                      placeholder="+91 98765 43210"
                    />
                  </Field>
                  <Field label="Email" hint="Contact an administrator to change your sign-in email." full>
                    <input className="input" value={user?.email || ''} disabled />
                  </Field>
                  <Field
                    label="Avatar URL"
                    hint="Paste a hosted image URL, or leave blank to use your initials."
                    full
                  >
                    <input
                      className="input"
                      value={profile.avatar}
                      onChange={(event) => setProfile((prev) => ({ ...prev, avatar: event.target.value }))}
                      placeholder="https://…"
                    />
                  </Field>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                  <button type="submit" className="btn btn-primary" disabled={profileSubmit.busy}>
                    {profileSubmit.busy ? <span className="spinner sm light" /> : null}
                    Save profile
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <KeyRound size={16} /> Change password
              </div>
            </div>
            <div className="card-body">
              <p className="tiny muted mb-4">
                Choose a strong password with at least 8 characters. You will stay signed in on this device.
              </p>
              {passwordSubmit.error || passwordError ? (
                <div className="alert alert-error mb-4">{passwordError || passwordSubmit.error}</div>
              ) : null}
              <form onSubmit={changePassword}>
                <div className="form-grid">
                  <Field label="Current password" required error={passwordSubmit.fieldErrors.currentPassword} full>
                    <input
                      className="input"
                      type="password"
                      autoComplete="current-password"
                      value={passwords.currentPassword}
                      onChange={(event) =>
                        setPasswords((prev) => ({ ...prev, currentPassword: event.target.value }))
                      }
                      required
                    />
                  </Field>
                  <Field label="New password" required error={passwordSubmit.fieldErrors.newPassword}>
                    <input
                      className="input"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={passwords.newPassword}
                      onChange={(event) =>
                        setPasswords((prev) => ({ ...prev, newPassword: event.target.value }))
                      }
                      required
                    />
                  </Field>
                  <Field label="Confirm new password" required>
                    <input
                      className="input"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={passwords.confirmPassword}
                      onChange={(event) =>
                        setPasswords((prev) => ({ ...prev, confirmPassword: event.target.value }))
                      }
                      required
                    />
                  </Field>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                  <button type="submit" className="btn btn-primary" disabled={passwordSubmit.busy}>
                    {passwordSubmit.busy ? <span className="spinner sm light" /> : null}
                    Update password
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <aside className="flex-col gap-4">
          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <ShieldCheck size={16} /> Role & access
              </div>
            </div>
            <div className="card-body">
              <div className="flex items-center gap-3 mb-3">
                <span className="stat-icon purple">
                  <BadgeCheck size={20} />
                </span>
                <div>
                  <StatusBadge value={user?.role} />
                  <p className="tiny muted mt-1" style={{ marginBottom: 0 }}>
                    {ROLE_COPY[user?.role] || 'Role-based access is applied to every screen.'}
                  </p>
                </div>
              </div>
              <div className="detail-list">
                <div className="detail-row">
                  <span>Role</span>
                  <span>{titleCase(user?.role)}</span>
                </div>
                <div className="detail-row">
                  <span>Employee code</span>
                  <span>{user?.employeeCode || '—'}</span>
                </div>
                <div className="detail-row">
                  <span>Account status</span>
                  <span>{titleCase(user?.status)}</span>
                </div>
                <div className="detail-row">
                  <span>Admin access</span>
                  <span>{hasRole('ADMIN', 'SUPER_ADMIN') ? 'Yes' : 'No'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">
                <CalendarClock size={16} /> Session
              </div>
            </div>
            <div className="card-body">
              <div className="detail-list">
                <div className="detail-row">
                  <span>Last sign-in</span>
                  <span>{user?.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'This is your first session'}</span>
                </div>
                <div className="detail-row">
                  <span>Authentication</span>
                  <span>JWT · BCrypt</span>
                </div>
                <div className="detail-row">
                  <span>Token storage</span>
                  <span>Local browser storage</span>
                </div>
              </div>
              <div className="alert alert-info mt-3">
                <ShieldCheck size={16} /> Sessions expire automatically. Sign out on shared devices.
              </div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
