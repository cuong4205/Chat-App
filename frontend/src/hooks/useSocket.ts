import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/auth.store';
import { useChatStore } from '../store/chat.store';
import { Message } from '../types';

const WS_URL = process.env.REACT_APP_WS_URL || 'http://localhost';
let sock: Socket | null = io(WS_URL, {
  transports: ['websocket'], // Ép dùng luôn websocket, bỏ qua polling cho nhanh
  withCredentials: true,
});
export function useSocket() {
  const { user, accessToken } = useAuthStore();
  const {
    addMessage,
    deleteMessage,
    setUserOnline,
    setUserOffline,
    setTyping,
    clearTyping,
    markRoomRead,
    loadRooms,
  } = useChatStore();
  const ttRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    if (!user || !accessToken) {
      sock?.disconnect();
      sock = null;
      return;
    }
    if (sock?.connected) return;
    sock = io(`${WS_URL}/ws`, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });
    const s = sock;
    s.on('connect', () => console.log('[WS] connected'));
    s.on('disconnect', r => console.log('[WS] disconnected', r));
    s.on('connect_error', e => console.error('[WS]', e.message));
    s.on('message:new', (msg: Message) => addMessage(msg));
    s.on('message:deleted', ({ messageId, roomId }: { messageId: string; roomId: string }) =>
      deleteMessage(messageId, roomId),
    );
    s.on('message:read', ({ roomId, userId }: { roomId: string; userId: string }) =>
      markRoomRead(roomId, userId),
    );
    s.on(
      'typing:start',
      ({ roomId, userId, username }: { roomId: string; userId: string; username: string }) => {
        if (userId === user.id) return;
        setTyping(roomId, userId, username);
        clearTimeout(ttRef.current[`${roomId}:${userId}`]);
        ttRef.current[`${roomId}:${userId}`] = setTimeout(() => clearTyping(roomId, userId), 4000);
      },
    );
    s.on('typing:stop', ({ roomId, userId }: { roomId: string; userId: string }) => {
      clearTimeout(ttRef.current[`${roomId}:${userId}`]);
      clearTyping(roomId, userId);
    });
    s.on('user:online', ({ userId }: { userId: string }) => setUserOnline(userId));
    s.on('user:offline', ({ userId }: { userId: string }) => setUserOffline(userId));
    s.on('room:created', () => loadRooms());
    return () => {
      s.off('message:new');
      s.off('message:deleted');
      s.off('message:read');
      s.off('typing:start');
      s.off('typing:stop');
      s.off('user:online');
      s.off('user:offline');
      s.off('room:created');
    };
  }, [user?.id, accessToken]); // eslint-disable-line
  return sock;
}

export const getSocket = () => sock;
export const sendMessage = (roomId: string, content: string) =>
  sock?.emit('message:send', { roomId, content });
export const sendTypingStart = (roomId: string) => sock?.emit('typing:start', { roomId });
export const sendTypingStop = (roomId: string) => sock?.emit('typing:stop', { roomId });
export const sendMarkRead = (roomId: string) => sock?.emit('message:read', { roomId });
