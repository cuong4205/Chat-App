import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  User,
  Mail,
  AtSign,
  Lock,
  Check,
  Eye,
  EyeOff,
  LogOut,
  CheckCircle,
  Shield,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/auth.store';
import { authApi, usersApi } from '../api';
import { Avatar, Button, Input, Spinner } from '../components/ui';

// ── Profile edit schema ────────────────────────────────────────────────────────
const profileSchema = z.object({
  displayName: z.string().min(2, 'At least 2 characters').max(100),
  avatarUrl: z
    .string()
    .optional()
    .refine(v => !v || v === '' || /^https?:\/\/.+/.test(v), { message: 'Must be a valid URL' }),
});

// ── Password change schema ─────────────────────────────────────────────────────
const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Required'),
    newPassword: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Need uppercase, lowercase and a number'),
    confirmPassword: z.string(),
  })
  .refine(d => d.newPassword === d.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  // Profile form
  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: user?.displayName || '',
      avatarUrl: user?.avatarUrl || '',
    },
  });

  // Password form
  const passwordForm = useForm({ resolver: zodResolver(passwordSchema) });

  const onSaveProfile = async (data: any) => {
    try {
      await usersApi.update(user!.id, {
        displayName: data.displayName,
        avatarUrl: data.avatarUrl || undefined,
      });
      setProfileSaved(true);
      toast.success('Profile updated!');
      setTimeout(() => setProfileSaved(false), 2000);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Update failed');
    }
  };

  const onChangePassword = async (data: any) => {
    try {
      // Re-login to verify current password, then reset
      await authApi.login({ email: user!.email, password: data.currentPassword });
      await authApi.forgotPassword(user!.email); // triggers reset email
      toast.success('Password reset email sent — check your inbox');
      passwordForm.reset();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Current password is incorrect');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  const tabs = [
    { id: 'profile', label: 'Profile', icon: <User size={15} /> },
    { id: 'security', label: 'Security', icon: <Shield size={15} /> },
  ];

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--bg-base)',
        padding: '32px 20px',
        backgroundImage:
          'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(99,102,241,0.1), transparent)',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      <div style={{ maxWidth: 560, margin: '0 auto', animation: 'fadeIn 0.3s ease' }}>
        {/* Back button */}
        <button
          onClick={() => navigate('/')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: 'var(--text-secondary)',
            fontSize: 14,
            marginBottom: 32,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '6px 0',
          }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
        >
          <ArrowLeft size={16} /> Back to chat
        </button>

        {/* Header card */}
        <div
          style={{
            background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid var(--border)',
            padding: 28,
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <Avatar
            name={user.displayName || user.username}
            src={user.avatarUrl}
            size={72}
            online
            id={user.id}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 22,
                fontWeight: 800,
                marginBottom: 4,
              }}
            >
              {user.displayName || user.username}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 6 }}>
              @{user.username}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {user.isEmailVerified ? (
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 12,
                    color: 'var(--emerald)',
                  }}
                >
                  <CheckCircle size={13} /> Verified
                </span>
              ) : (
                <span style={{ fontSize: 12, color: 'var(--amber)' }}>⚠ Email not verified</span>
              )}
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Log out"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--border)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              background: 'transparent',
              fontSize: 13,
              fontFamily: 'var(--font-body)',
              transition: 'all var(--transition)',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(244,63,94,0.08)';
              (e.currentTarget as HTMLElement).style.color = 'var(--rose)';
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(244,63,94,0.3)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.background = 'transparent';
              (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)';
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
            }}
          >
            <LogOut size={14} /> Log out
          </button>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            gap: 4,
            marginBottom: 16,
            background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-lg)',
            padding: 6,
            border: '1px solid var(--border)',
          }}
        >
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                padding: '9px 0',
                borderRadius: 'var(--radius)',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'var(--font-display)',
                fontWeight: 600,
                fontSize: 13,
                background: activeTab === tab.id ? 'var(--bg-active)' : 'transparent',
                color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-muted)',
                transition: 'all var(--transition)',
              }}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div
          style={{
            background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid var(--border)',
            padding: 28,
          }}
        >
          {/* ── Profile tab ────────────────────────────────────────────────── */}
          {activeTab === 'profile' && (
            <form
              onSubmit={profileForm.handleSubmit(onSaveProfile)}
              style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
            >
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: 17,
                  marginBottom: 4,
                }}
              >
                Edit Profile
              </h2>

              {/* Read-only fields */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                  }}
                >
                  Username
                </label>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    background: 'var(--bg-base)',
                    borderRadius: 'var(--radius)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-muted)',
                    fontSize: 14,
                  }}
                >
                  <AtSign size={15} style={{ color: 'var(--text-muted)' }} />
                  {user.username}
                  <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>
                    Cannot be changed
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                  }}
                >
                  Email
                </label>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    background: 'var(--bg-base)',
                    borderRadius: 'var(--radius)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-muted)',
                    fontSize: 14,
                  }}
                >
                  <Mail size={15} style={{ color: 'var(--text-muted)' }} />
                  {user.email}
                </div>
              </div>

              {/* Editable fields */}
              <Input
                label="Display Name"
                placeholder="Your name"
                icon={<User size={15} />}
                error={profileForm.formState.errors.displayName?.message as string}
                {...profileForm.register('displayName')}
              />

              <Input
                label="Avatar URL"
                placeholder="https://example.com/avatar.jpg"
                error={profileForm.formState.errors.avatarUrl?.message as string}
                {...profileForm.register('avatarUrl')}
              />

              <Button type="submit" loading={profileForm.formState.isSubmitting} size="lg">
                {profileSaved ? (
                  <>
                    <Check size={16} /> Saved!
                  </>
                ) : (
                  'Save changes'
                )}
              </Button>
            </form>
          )}

          {/* ── Security tab ────────────────────────────────────────────────── */}
          {activeTab === 'security' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17 }}>
                Security
              </h2>

              {/* Email verification status */}
              <div
                style={{
                  padding: 16,
                  borderRadius: 'var(--radius)',
                  border: `1px solid ${user.isEmailVerified ? 'rgba(16,185,129,0.25)' : 'rgba(245,158,11,0.3)'}`,
                  background: user.isEmailVerified
                    ? 'rgba(16,185,129,0.06)'
                    : 'rgba(245,158,11,0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                {user.isEmailVerified ? (
                  <CheckCircle size={20} color="var(--emerald)" />
                ) : (
                  <span style={{ fontSize: 20 }}>⚠️</span>
                )}
                <div>
                  <p
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: user.isEmailVerified ? 'var(--emerald)' : 'var(--amber)',
                      marginBottom: 2,
                    }}
                  >
                    {user.isEmailVerified ? 'Email verified' : 'Email not verified'}
                  </p>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    {user.isEmailVerified
                      ? `${user.email} — your account is fully secured`
                      : 'Check your inbox for a verification link'}
                  </p>
                </div>
              </div>

              {/* Change password */}
              <div>
                <h3
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 600,
                    fontSize: 15,
                    marginBottom: 16,
                    paddingBottom: 12,
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  Change Password
                </h3>
                <form
                  onSubmit={passwordForm.handleSubmit(onChangePassword)}
                  style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
                >
                  <div style={{ position: 'relative' }}>
                    <Input
                      label="Current password"
                      type={showCurrent ? 'text' : 'password'}
                      placeholder="Your current password"
                      icon={<Lock size={15} />}
                      error={passwordForm.formState.errors.currentPassword?.message as string}
                      {...passwordForm.register('currentPassword')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrent(!showCurrent)}
                      style={{
                        position: 'absolute',
                        right: 12,
                        bottom: passwordForm.formState.errors.currentPassword ? 28 : 10,
                        color: 'var(--text-muted)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                      }}
                    >
                      {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>

                  <div style={{ position: 'relative' }}>
                    <Input
                      label="New password"
                      type={showNew ? 'text' : 'password'}
                      placeholder="Min 8 chars, upper + lower + number"
                      icon={<Lock size={15} />}
                      error={passwordForm.formState.errors.newPassword?.message as string}
                      {...passwordForm.register('newPassword')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew(!showNew)}
                      style={{
                        position: 'absolute',
                        right: 12,
                        bottom: passwordForm.formState.errors.newPassword ? 28 : 10,
                        color: 'var(--text-muted)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                      }}
                    >
                      {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>

                  <div style={{ position: 'relative' }}>
                    <Input
                      label="Confirm new password"
                      type={showConfirm ? 'text' : 'password'}
                      placeholder="Repeat your new password"
                      icon={<Lock size={15} />}
                      error={passwordForm.formState.errors.confirmPassword?.message as string}
                      {...passwordForm.register('confirmPassword')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      style={{
                        position: 'absolute',
                        right: 12,
                        bottom: passwordForm.formState.errors.confirmPassword ? 28 : 10,
                        color: 'var(--text-muted)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                      }}
                    >
                      {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>

                  <Button type="submit" loading={passwordForm.formState.isSubmitting} size="lg">
                    Update password
                  </Button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
