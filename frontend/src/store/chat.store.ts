import { create } from 'zustand';
import { Room, Message } from '../types';
import { roomsApi, messagesApi } from '../api';

interface TypingUser {
  userId: string;
  username: string;
}
interface ChatState {
  rooms: Room[];
  activeRoomId: string | null;
  messages: Record<string, Message[]>;
  hasMore: Record<string, boolean>;
  pages: Record<string, number>;
  onlineUsers: Set<string>;
  typing: Record<string, TypingUser[]>;
  loadingRooms: boolean;
  loadingMsgs: boolean;

  loadRooms: () => Promise<void>;
  setActiveRoom: (id: string) => void;
  loadMessages: (roomId: string, page?: number) => Promise<void>;
  addMessage: (msg: Message) => void;
  deleteMessage: (msgId: string, roomId: string) => void;
  setUserOnline: (uid: string) => void;
  setUserOffline: (uid: string) => void;
  setTyping: (roomId: string, uid: string, username: string) => void;
  clearTyping: (roomId: string, uid: string) => void;
  markRoomRead: (roomId: string, uid: string) => void;
  addRoom: (room: Room) => void;
  updateRoomLastMsg: (msg: Message) => void;
  updateRoomMember: (userId: string, changes: any) => void;

  removeMemberLocal: (roomId: string, userId: string) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  rooms: [],
  activeRoomId: null,
  messages: {},
  hasMore: {},
  pages: {},
  onlineUsers: new Set(),
  typing: {},
  loadingRooms: false,
  loadingMsgs: false,

  loadRooms: async () => {
    set({ loadingRooms: true });
    try {
      const r = await roomsApi.list();
      set({ rooms: r });
    } finally {
      set({ loadingRooms: false });
    }
  },

  setActiveRoom: id => set({ activeRoomId: id }),

  loadMessages: async (roomId, page = 1) => {
    set({ loadingMsgs: true });
    try {
      const d = await messagesApi.history(roomId, page);
      set(s => ({
        messages: {
          ...s.messages,
          [roomId]: page === 1 ? d.messages : [...d.messages, ...(s.messages[roomId] || [])],
        },
        hasMore: { ...s.hasMore, [roomId]: page < d.pages },
        pages: { ...s.pages, [roomId]: page },
      }));
    } finally {
      set({ loadingMsgs: false });
    }
  },

  addMessage: msg => {
    set(s => ({
      messages: { ...s.messages, [msg.roomId]: [...(s.messages[msg.roomId] || []), msg] },
    }));
    get().updateRoomLastMsg(msg);
  },

  deleteMessage: (msgId, roomId) =>
    set(s => ({
      messages: {
        ...s.messages,
        [roomId]: (s.messages[roomId] || []).map(m =>
          m.id === msgId ? { ...m, isDeleted: true, content: '[deleted]' } : m,
        ),
      },
    })),

  setUserOnline: uid =>
    set(s => {
      const n = new Set(s.onlineUsers);
      n.add(uid);
      return { onlineUsers: n };
    }),
  setUserOffline: uid =>
    set(s => {
      const n = new Set(s.onlineUsers);
      n.delete(uid);
      return { onlineUsers: n };
    }),

  setTyping: (roomId, userId, username) =>
    set(s => {
      const ex = (s.typing[roomId] || []).filter(t => t.userId !== userId);
      return { typing: { ...s.typing, [roomId]: [...ex, { userId, username }] } };
    }),
  clearTyping: (roomId, userId) =>
    set(s => ({
      typing: { ...s.typing, [roomId]: (s.typing[roomId] || []).filter(t => t.userId !== userId) },
    })),

  markRoomRead: (roomId, uid) =>
    set(s => ({
      messages: {
        ...s.messages,
        [roomId]: (s.messages[roomId] || []).map(m =>
          m.readBy.includes(uid) ? m : { ...m, readBy: [...m.readBy, uid] },
        ),
      },
    })),

  addRoom: room => set(s => ({ rooms: [room, ...s.rooms.filter(r => r.id !== room.id)] })),

  updateRoomLastMsg: msg =>
    set(s => ({
      rooms: s.rooms
        .map(r => (r.id === msg.roomId ? { ...r, lastMessage: msg, updatedAt: msg.createdAt } : r))
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    })),

  updateRoomMember: (userId, changes) =>
    set(s => ({
      rooms: s.rooms.map(r => ({
        ...r,
        members: r.members.map(m =>
          m.userId === userId ? { ...m, user: m.user ? { ...m.user, ...changes } : m.user } : m,
        ),
      })),
    })),

  // Instant UI update before server confirms — rollback via loadRooms() on error
  removeMemberLocal: (roomId, userId) =>
    set(s => ({
      rooms: s.rooms.map(r =>
        r.id === roomId ? { ...r, members: r.members.filter(m => m.userId !== userId) } : r,
      ),
    })),
}));
