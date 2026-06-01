import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Lock, User, AtSign, MessageSquare, ArrowRight, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/auth.store';
import { Button, Input } from '../components/ui';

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
        'radial-gradient(ellipse 80% 50% at 50% -20%,rgba(99,102,241,0.15),transparent)',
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
            background: 'linear-gradient(135deg,var(--accent),var(--violet))',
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

const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Required'),
});

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const login = useAuthStore(s => s.login);
  const [show, setShow] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });
  const onSubmit = async (d: any) => {
    try {
      await login(d.email, d.password);
      navigate('/');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Invalid credentials');
    }
  };
  return (
    <Layout title="Welcome back" sub="Sign in to your Chat App account">
      <form
        onSubmit={handleSubmit(onSubmit)}
        style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
      >
        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          icon={<Mail size={15} />}
          error={errors.email?.message as string}
          {...register('email')}
        />
        <div style={{ position: 'relative' }}>
          <Input
            label="Password"
            type={show ? 'text' : 'password'}
            placeholder="••••••••"
            icon={<Lock size={15} />}
            error={errors.password?.message as string}
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            style={{
              position: 'absolute',
              right: 12,
              bottom: errors.password ? 28 : 10,
              color: 'var(--text-muted)',
              display: 'flex',
            }}
          >
            {show ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
        <div style={{ textAlign: 'right', marginTop: -8 }}>
          <Link to="/forgot-password" style={{ fontSize: 13, color: 'var(--accent-light)' }}>
            Forgot password?
          </Link>
        </div>
        <Button type="submit" loading={isSubmitting} size="lg" style={{ marginTop: 4 }}>
          Sign in <ArrowRight size={16} />
        </Button>
      </form>
      <p
        style={{ textAlign: 'center', marginTop: 24, fontSize: 13, color: 'var(--text-secondary)' }}
      >
        No account?{' '}
        <Link to="/register" style={{ color: 'var(--accent-light)', fontWeight: 600 }}>
          Create one
        </Link>
      </p>
    </Layout>
  );
};

const regSchema = z.object({
  displayName: z.string().min(2, 'At least 2 chars'),
  username: z
    .string()
    .min(3)
    .max(50)
    .regex(/^[a-zA-Z0-9_]+$/, 'Letters, numbers & underscores only'),
  email: z.string().email('Invalid email'),
  password: z
    .string()
    .min(8)
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Need upper, lower & number'),
});

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const reg = useAuthStore(s => s.register);
  const [show, setShow] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(regSchema) });
  const onSubmit = async (d: any) => {
    try {
      await reg(d);
      toast.success('Account created! Check email to verify.');
      navigate('/');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Registration failed');
    }
  };
  return (
    <Layout title="Create account" sub="Start chatting in seconds">
      <form
        onSubmit={handleSubmit(onSubmit)}
        style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        <Input
          label="Display Name"
          placeholder="Alice Dev"
          icon={<User size={15} />}
          error={errors.displayName?.message as string}
          {...register('displayName')}
        />
        <Input
          label="Username"
          placeholder="alice_dev"
          icon={<AtSign size={15} />}
          error={errors.username?.message as string}
          {...register('username')}
        />
        <Input
          label="Email"
          type="email"
          placeholder="alice@example.com"
          icon={<Mail size={15} />}
          error={errors.email?.message as string}
          {...register('email')}
        />
        <div style={{ position: 'relative' }}>
          <Input
            label="Password"
            type={show ? 'text' : 'password'}
            placeholder="Min 8 chars, upper+lower+number"
            icon={<Lock size={15} />}
            error={errors.password?.message as string}
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            style={{
              position: 'absolute',
              right: 12,
              bottom: errors.password ? 28 : 10,
              color: 'var(--text-muted)',
              display: 'flex',
            }}
          >
            {show ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
        <Button type="submit" loading={isSubmitting} size="lg" style={{ marginTop: 4 }}>
          Create account <ArrowRight size={16} />
        </Button>
      </form>
      <p
        style={{ textAlign: 'center', marginTop: 24, fontSize: 13, color: 'var(--text-secondary)' }}
      >
        Have an account?{' '}
        <Link to="/login" style={{ color: 'var(--accent-light)', fontWeight: 600 }}>
          Sign in
        </Link>
      </p>
    </Layout>
  );
};
