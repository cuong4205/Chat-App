import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Mail,
  Lock,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle,
  MessageSquare,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../api';
import { Button, Input, Spinner } from '../components/ui';

// ── Shared layout (mirrors AuthPages) ─────────────────────────────────────────
const Layout: React.FC<{ children: React.ReactNode; title: string; sub: string }> = ({
  children,
  title,
  sub,
}) => (
  <div
    style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-base)',
      padding: 20,
      backgroundImage:
        'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(99,102,241,0.15), transparent)',
    }}
  >
    <div style={{ width: '100%', maxWidth: 420, animation: 'fadeIn 0.4s ease' }}>
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 14,
            margin: '0 auto 16px',
            background: 'linear-gradient(135deg, var(--accent), var(--violet))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 32px var(--accent-glow)',
          }}
        >
          <MessageSquare size={26} color="#fff" />
        </div>
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 28,
            fontWeight: 800,
            marginBottom: 6,
            letterSpacing: '-0.5px',
          }}
        >
          {title}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{sub}</p>
      </div>
      <div
        style={{
          background: 'var(--bg-elevated)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--border)',
          padding: 32,
          boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
        }}
      >
        {children}
      </div>
    </div>
  </div>
);

// ── Forgot Password ────────────────────────────────────────────────────────────
const schema = z.object({ email: z.string().email('Invalid email address') });

export const ForgotPasswordPage: React.FC = () => {
  const [sent, setSent] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: any) => {
    try {
      await authApi.forgotPassword(data.email);
      setSentTo(data.email);
      setSent(true);
    } catch {
      // Always show success to prevent email enumeration
      setSentTo(data.email);
      setSent(true);
    }
  };

  if (sent)
    return (
      <Layout title="Check your inbox" sub="We sent you a reset link">
        <div
          style={{
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'rgba(16,185,129,0.12)',
              border: '1px solid rgba(16,185,129,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CheckCircle size={30} color="var(--emerald)" />
          </div>
          <div>
            <p style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 8 }}>
              Email sent!
            </p>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>
              If <strong style={{ color: 'var(--text-primary)' }}>{sentTo}</strong> is registered,
              you'll receive a reset link shortly.
            </p>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
            Didn't get it? Check your spam folder or{' '}
            <span
              style={{ color: 'var(--accent-light)', cursor: 'pointer' }}
              onClick={() => setSent(false)}
            >
              try again
            </span>
            .
          </p>
          <Link
            to="/login"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginTop: 8,
              color: 'var(--accent-light)',
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            <ArrowLeft size={15} /> Back to login
          </Link>
        </div>
      </Layout>
    );

  return (
    <Layout title="Forgot password?" sub="Enter your email and we'll send a reset link">
      <form
        onSubmit={handleSubmit(onSubmit)}
        style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
      >
        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          icon={<Mail size={15} />}
          error={errors.email?.message as string}
          {...register('email')}
        />
        <Button type="submit" loading={isSubmitting} size="lg">
          Send reset link <ArrowRight size={16} />
        </Button>
      </form>
      <div style={{ textAlign: 'center', marginTop: 24 }}>
        <Link
          to="/login"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            color: 'var(--text-secondary)',
          }}
        >
          <ArrowLeft size={14} /> Back to login
        </Link>
      </div>
    </Layout>
  );
};

// ── Reset Password ─────────────────────────────────────────────────────────────
const resetSchema = z
  .object({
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

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [done, setDone] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const token = searchParams.get('token');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetSchema),
  });

  if (!token)
    return (
      <Layout title="Invalid link" sub="This password reset link is not valid">
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
            The link may have expired or already been used. Request a new one.
          </p>
          <Link to="/forgot-password">
            <Button>Request new reset link</Button>
          </Link>
        </div>
      </Layout>
    );

  if (done)
    return (
      <Layout title="Password reset!" sub="Your new password is ready">
        <div
          style={{
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'rgba(16,185,129,0.12)',
              border: '1px solid rgba(16,185,129,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CheckCircle size={30} color="var(--emerald)" />
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Your password has been updated. You can now sign in with your new password.
          </p>
          <Button
            onClick={() => navigate('/login')}
            size="lg"
            style={{ marginTop: 8, width: '100%' }}
          >
            Sign in <ArrowRight size={16} />
          </Button>
        </div>
      </Layout>
    );

  const onSubmit = async (data: any) => {
    try {
      await authApi.resetPassword(token, data.newPassword);
      setDone(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Reset link expired or invalid');
    }
  };

  return (
    <Layout title="Set new password" sub="Choose a strong password for your account">
      <form
        onSubmit={handleSubmit(onSubmit)}
        style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        <div style={{ position: 'relative' }}>
          <Input
            label="New password"
            type={showNew ? 'text' : 'password'}
            placeholder="Min 8 chars, upper + lower + number"
            icon={<Lock size={15} />}
            error={errors.newPassword?.message as string}
            {...register('newPassword')}
          />
          <button
            type="button"
            onClick={() => setShowNew(!showNew)}
            style={{
              position: 'absolute',
              right: 12,
              bottom: errors.newPassword ? 28 : 10,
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
            label="Confirm password"
            type={showConfirm ? 'text' : 'password'}
            placeholder="Repeat your new password"
            icon={<Lock size={15} />}
            error={errors.confirmPassword?.message as string}
            {...register('confirmPassword')}
          />
          <button
            type="button"
            onClick={() => setShowConfirm(!showConfirm)}
            style={{
              position: 'absolute',
              right: 12,
              bottom: errors.confirmPassword ? 28 : 10,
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
        <Button type="submit" loading={isSubmitting} size="lg" style={{ marginTop: 4 }}>
          Reset password <ArrowRight size={16} />
        </Button>
      </form>
    </Layout>
  );
};
