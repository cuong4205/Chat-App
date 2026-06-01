export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  status: 'online' | 'offline' | 'away';
  isEmailVerified: boolean;
  createdAt: string;
}
export interface Message {
  id: string;
  content: string;
  senderId: string;
  roomId: string;
  isDeleted: boolean;
  readBy: string[];
  createdAt: string;
  updatedAt: string;
}
export interface RoomMember {
  id: string;
  userId: string;
  roomId: string;
  role: 'admin' | 'member';
  lastReadAt: string | null;
  joinedAt: string;
  user?: User;
}
export interface Room {
  id: string;
  name: string | null;
  type: 'direct' | 'group';
  description: string | null;
  createdById: string;
  avatarUrl?: string;
  members: RoomMember[];
  lastMessage?: Message;
  createdAt: string;
  updatedAt: string;
}
export interface PaginatedMessages {
  messages: Message[];
  total: number;
  page: number;
  pages: number;
}
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
export interface AuthResponse extends AuthTokens {
  user: User;
}
