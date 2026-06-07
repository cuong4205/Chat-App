import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/auth.store';
import { useChatStore } from '../store/chat.store';
import { clearAuth } from '../api';
import { Message } from '../types';

const WS_URL = process.env.REACT_APP_WS_URL || 'http://localhost';

// One socket for the whole app lifetime — survives component remounts
let sock: Socket | null = null;

export function useSocket() {
  const { user, accessToken } = useAuthStore();
  const store = useChatStore();

  // Stable ref so handlers always call the latest store actions
  // without needing to re-register on every render
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  });

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  });

  const ttRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    // Disconnect when logged out
    if (!user || !accessToken) {
      if (sock) {
        sock.disconnect();
        sock = null;
      }
      return;
    }

    // Already connected — do nothing (handlers use refs so stay fresh)
    if (sock?.connected) return;

    // Clean up stale disconnected socket before reconnecting
    if (sock) {
      sock.disconnect();
      sock = null;
    }

    const socket = io(`${WS_URL}/ws`, {
      path: '/socket.io',
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 15,
      timeout: 10000,
    });
    sock = socket;

    // ── Lifecycle ──────────────────────────────────────────────────────────
    socket.on('connect', () => console.log('[WS] connected', socket.id));
    socket.on('disconnect', reason => console.log('[WS] disconnected:', reason));
    socket.on('connect_error', err => console.error('[WS] error:', err.message));
    socket.on('reconnect', attempts => console.log('[WS] reconnected after', attempts, 'attempts'));

    // ── Messages ───────────────────────────────────────────────────────────
    socket.on('message:new', (msg: Message) => {
      storeRef.current.addMessage(msg);
    });

    socket.on('message:deleted', ({ messageId, roomId }: { messageId: string; roomId: string }) => {
      console.log('DELETE RECEIVED');

      storeRef.current.deleteMessage(messageId, roomId);
    });

    socket.on('message:read', ({ roomId, userId }: { roomId: string; userId: string }) => {
      storeRef.current.markRoomRead(roomId, userId);
    });

    // ── Typing ─────────────────────────────────────────────────────────────
    socket.on(
      'typing:start',
      ({ roomId, userId, username }: { roomId: string; userId: string; username: string }) => {
        if (userId === userRef.current?.id) return;
        storeRef.current.setTyping(roomId, userId, username);
        clearTimeout(ttRef.current[`${roomId}:${userId}`]);
        ttRef.current[`${roomId}:${userId}`] = setTimeout(() => {
          storeRef.current.clearTyping(roomId, userId);
        }, 4000);
      },
    );

    socket.on('typing:stop', ({ roomId, userId }: { roomId: string; userId: string }) => {
      clearTimeout(ttRef.current[`${roomId}:${userId}`]);
      storeRef.current.clearTyping(roomId, userId);
    });

    // ── Presence ───────────────────────────────────────────────────────────
    socket.on('user:online', ({ userId }: { userId: string }) =>
      storeRef.current.setUserOnline(userId),
    );
    socket.on('user:offline', ({ userId }: { userId: string }) =>
      storeRef.current.setUserOffline(userId),
    );

    // ── Profile update (display name / avatar changed) ─────────────────────
    socket.on('user:updated', ({ userId, changes }: { userId: string; changes: any }) => {
      storeRef.current.updateRoomMember(userId, changes);
    });

    // ── Room membership ─────────────────────────────────────────────────────
    socket.on('room:created', () => storeRef.current.loadRooms());
    socket.on('room:member_joined', () => storeRef.current.loadRooms());
    socket.on('room:member_left', () => storeRef.current.loadRooms());

    // ── Force logout (password changed / admin revoke) ─────────────────────
    socket.on('force:disconnect', ({ reason }: { reason: string }) => {
      console.warn('[WS] force:disconnect reason=', reason);
      sock?.disconnect();
      sock = null;
      clearAuth();
      window.location.href = '/login';
    });

    // Cleanup: remove listeners but KEEP the connection alive across remounts
    return () => {
      socket.off('message:new');
      socket.off('message:deleted');
      socket.off('message:read');
      socket.off('typing:start');
      socket.off('typing:stop');
      socket.off('user:online');
      socket.off('user:offline');
      socket.off('user:updated');
      socket.off('room:created');
      socket.off('room:member_joined');
      socket.off('room:member_left');
      socket.off('force:disconnect');
    };
  }, [user?.id, accessToken]); // eslint-disable-line react-hooks/exhaustive-deps

  return sock;
}

// ── Imperative helpers ────────────────────────────────────────────────────────
export const getSocket = () => sock;
export const sendMessage = (roomId: string, content: string) =>
  sock?.emit('message:send', { roomId, content });
export const sendDeleteMessage = (messageId: string, roomId: string) =>
  sock?.emit('message:delete', { messageId, roomId });
export const sendTypingStart = (roomId: string) => sock?.emit('typing:start', { roomId });
export const sendTypingStop = (roomId: string) => sock?.emit('typing:stop', { roomId });
export const sendMarkRead = (roomId: string) => sock?.emit('message:read', { roomId });
