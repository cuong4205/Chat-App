import React from 'react';
import { getInitials, generateAvatarColor } from '../../utils';

// ── Avatar ────────────────────────────────────────────────────────────────────
interface AvatarProps {
  name: string;
  src?: string | null;
  size?: number;
  online?: boolean;
  id?: string;
}
export const Avatar: React.FC<AvatarProps> = ({ name, src, size = 36, online, id }) => {
  const bg = generateAvatarColor(id || name);
  return (
    <div style={{ position: 'relative', flexShrink: 0, width: size, height: size }}>
      {src ? (
        <img
          src={src}
          alt={name}
          style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }}
        />
      ) : (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: size * 0.36,
            userSelect: 'none',
          }}
        >
          {getInitials(name)}
        </div>
      )}
      {online !== undefined && (
        <span
          style={{
            position: 'absolute',
            bottom: 1,
            right: 1,
            width: size * 0.28,
            height: size * 0.28,
            borderRadius: '50%',
            background: online ? 'var(--emerald)' : 'var(--text-muted)',
            border: '2px solid var(--bg-surface)',
          }}
        />
      )}
    </div>
  );
};

// ── Button ────────────────────────────────────────────────────────────────────
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}
export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading,
  children,
  disabled,
  ...p
}) => {
  const base: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    fontFamily: 'var(--font-display)',
    fontWeight: 600,
    borderRadius: 'var(--radius)',
    transition: 'all var(--transition)',
    cursor: disabled || loading ? 'not-allowed' : 'pointer',
    opacity: disabled || loading ? 0.5 : 1,
    border: 'none',
    whiteSpace: 'nowrap',
  };
  const sizes: Record<string, string> = { sm: '7px 14px', md: '10px 20px', lg: '13px 28px' };
  const fs: Record<string, number> = { sm: 13, md: 14, lg: 15 };
  const vars: Record<string, React.CSSProperties> = {
    primary: {
      background: 'linear-gradient(135deg,var(--accent),var(--violet))',
      color: '#fff',
      boxShadow: '0 0 20px var(--accent-glow)',
    },
    ghost: { background: 'transparent', color: 'var(--text-secondary)' },
    danger: {
      background: 'rgba(244,63,94,0.12)',
      color: 'var(--rose)',
      border: '1px solid rgba(244,63,94,0.25)',
    },
    outline: {
      background: 'transparent',
      color: 'var(--text-primary)',
      border: '1px solid var(--border)',
    },
  };
  return (
    <button
      style={{ ...base, ...vars[variant], padding: sizes[size], fontSize: fs[size] }}
      disabled={disabled || loading}
      {...p}
    >
      {loading && <Spinner size={14} />}
      {children}
    </button>
  );
};

// ── Input ─────────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}
export const Input: React.FC<InputProps> = ({ label, error, icon, ...p }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
    {label && (
      <label
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--text-secondary)',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
        }}
      >
        {label}
      </label>
    )}
    <div style={{ position: 'relative' }}>
      {icon && (
        <span
          style={{
            position: 'absolute',
            left: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)',
            display: 'flex',
          }}
        >
          {icon}
        </span>
      )}
      <input
        style={{
          width: '100%',
          background: 'var(--bg-surface)',
          border: `1px solid ${error ? 'var(--rose)' : 'var(--border)'}`,
          borderRadius: 'var(--radius)',
          color: 'var(--text-primary)',
          fontSize: 14,
          padding: icon ? '10px 12px 10px 38px' : '10px 12px',
          outline: 'none',
          transition: 'border-color var(--transition)',
          fontFamily: 'var(--font-body)',
        }}
        onFocus={e => {
          if (!error) e.target.style.borderColor = 'var(--accent)';
        }}
        onBlur={e => {
          if (!error) e.target.style.borderColor = 'var(--border)';
        }}
        {...p}
      />
    </div>
    {error && <span style={{ fontSize: 12, color: 'var(--rose)' }}>{error}</span>}
  </div>
);

// ── Spinner ───────────────────────────────────────────────────────────────────
export const Spinner: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = 'currentColor',
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      border: '2px solid transparent',
      borderTopColor: color,
      borderRightColor: color,
      animation: 'spin 0.7s linear infinite',
      flexShrink: 0,
    }}
  />
);

// ── Empty ─────────────────────────────────────────────────────────────────────
export const Empty: React.FC<{ icon: React.ReactNode; title: string; subtitle?: string }> = ({
  icon,
  title,
  subtitle,
}) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      padding: 48,
      textAlign: 'center',
      color: 'var(--text-muted)',
    }}
  >
    <div style={{ fontSize: 40, opacity: 0.4 }}>{icon}</div>
    <div>
      <p
        style={{
          fontFamily: 'var(--font-display)',
          fontWeight: 600,
          color: 'var(--text-secondary)',
          marginBottom: 4,
        }}
      >
        {title}
      </p>
      {subtitle && <p style={{ fontSize: 13 }}>{subtitle}</p>}
    </div>
  </div>
);
