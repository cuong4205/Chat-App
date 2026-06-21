import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Loader, MessageSquare } from 'lucide-react';
import { authApi } from '../api';
import { useAuthStore } from '../store/auth.store';
import { Button } from '../components/ui';

type Status = 'loading' | 'success' | 'error' | 'missing';

export const VerifyEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [status, setStatus] = useState<Status>('loading');
  const [message, setMessage] = useState('');
  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setStatus('missing');
      return;
    }

    authApi
      .verifyEmail(token)
      .then(() => {
        setStatus('success');
        setMessage('Your email has been verified successfully!');
      })
      .catch((err: any) => {
        setStatus('error');
        setMessage(err?.response?.data?.message || 'This link is invalid or has expired.');
      });
  }, [token]);

  const statusConfig = {
    loading: {
      icon: (
        <Loader
          size={36}
          color="var(--accent-light)"
          style={{ animation: 'spin 1s linear infinite' }}
        />
      ),
      bg: 'rgba(99,102,241,0.08)',
      border: 'rgba(99,102,241,0.2)',
      title: 'Verifying your email…',
      sub: 'Just a moment',
    },
    success: {
      icon: <CheckCircle size={36} color="var(--emerald)" />,
      bg: 'rgba(16,185,129,0.08)',
      border: 'rgba(16,185,129,0.25)',
      title: 'Email verified!',
      sub: message,
    },
    error: {
      icon: <XCircle size={36} color="var(--rose)" />,
      bg: 'rgba(244,63,94,0.08)',
      border: 'rgba(244,63,94,0.25)',
      title: 'Verification failed',
      sub: message,
    },
    missing: {
      icon: <XCircle size={36} color="var(--rose)" />,
      bg: 'rgba(244,63,94,0.08)',
      border: 'rgba(244,63,94,0.25)',
      title: 'Invalid link',
      sub: 'No verification token found in this URL.',
    },
  };

  const cfg = statusConfig[status];

  return (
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
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      <div style={{ width: '100%', maxWidth: 420, animation: 'fadeIn 0.4s ease' }}>
        {/* Logo */}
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
              letterSpacing: '-0.5px',
            }}
          >
            Chat App
          </h1>
        </div>

        {/* Card */}
        <div
          style={{
            background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid var(--border)',
            padding: '40px 32px',
            boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 20,
          }}
        >
          {/* Status icon */}
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              background: cfg.bg,
              border: `1px solid ${cfg.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {cfg.icon}
          </div>

          <div>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 22,
                fontWeight: 700,
                marginBottom: 10,
              }}
            >
              {cfg.title}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>
              {cfg.sub}
            </p>
          </div>

          {/* CTAs */}
          {status === 'success' && (
            <Button
              onClick={() => navigate(user ? '/' : '/login')}
              size="lg"
              style={{ width: '100%', marginTop: 8 }}
            >
              {user ? 'Go to Chat' : 'Sign in now'}
            </Button>
          )}

          {status === 'error' && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                width: '100%',
                marginTop: 8,
              }}
            >
              <Link to="/login">
                <Button size="lg" style={{ width: '100%' }}>
                  Sign in
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="outline" size="lg" style={{ width: '100%' }}>
                  Create new account
                </Button>
              </Link>
            </div>
          )}

          {status === 'missing' && (
            <Link to="/login">
              <Button size="lg" style={{ marginTop: 8 }}>
                Go to login
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
