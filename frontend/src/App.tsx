import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/auth.store';
import { useChatStore } from './store/chat.store';
import { useSocket } from './hooks/useSocket';
import { Sidebar } from './components/chat/Sidebar';
import { ChatWindow } from './components/chat/ChatWindow';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { ProfilePage } from './pages/ProfilePage';
import { Spinner } from './components/ui';

const SocketInit: React.FC = () => {
  useSocket();
  return null;
};

const ChatLayout: React.FC = () => {
  const { user } = useAuthStore();
  const { loadRooms } = useChatStore();
  useEffect(() => {
    if (user) loadRooms();
  }, [user?.id]);
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      <SocketInit />
      <Sidebar />
      <ChatWindow />
    </div>
  );
};

const AuthGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuthStore();
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
};

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuthStore();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const HydrationGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isHydrated, hydrate } = useAuthStore();
  useEffect(() => {
    hydrate();
  }, []);
  if (!isHydrated)
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: 'linear-gradient(135deg,var(--accent),var(--violet))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 32px var(--accent-glow)',
            fontSize: 24,
          }}
        >
          💬
        </div>
        <Spinner size={22} color="var(--accent)" />
      </div>
    );
  return <>{children}</>;
};

export default function App() {
  return (
    <BrowserRouter>
      <HydrationGate>
        <Routes>
          <Route path="/" element={<ChatLayout />} />
          <Route
            path="/login"
            element={
              <AuthGuard>
                <LoginPage />
              </AuthGuard>
            }
          />
          <Route
            path="/register"
            element={
              <AuthGuard>
                <RegisterPage />
              </AuthGuard>
            }
          />
          <Route
            path="/profile"
            element={
              <PrivateRoute>
                <ProfilePage />
              </PrivateRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HydrationGate>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            fontSize: 14,
            fontFamily: 'var(--font-body)',
          },
          success: { iconTheme: { primary: 'var(--emerald)', secondary: 'var(--bg-elevated)' } },
          error: { iconTheme: { primary: 'var(--rose)', secondary: 'var(--bg-elevated)' } },
        }}
      />
    </BrowserRouter>
  );
}
