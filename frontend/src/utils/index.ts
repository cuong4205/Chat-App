import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns';
import { clsx, ClassValue } from 'clsx';
export const cn = (...a: ClassValue[]) => clsx(a);
export const formatMessageTime = (d: string) => {
  const dt = new Date(d);
  if (isToday(dt)) return format(dt, 'HH:mm');
  if (isYesterday(dt)) return `Yesterday ${format(dt, 'HH:mm')}`;
  return format(dt, 'dd MMM HH:mm');
};
export const formatSidebarTime = (d: string) => {
  const dt = new Date(d);
  if (isToday(dt)) return format(dt, 'HH:mm');
  if (isYesterday(dt)) return 'Yesterday';
  return format(dt, 'dd/MM/yy');
};
export const getRoomName = (
  room: { name: string | null; type: string; members: any[] },
  uid: string,
) => {
  if (room.name) return room.name;
  if (room.type === 'direct') {
    const o = room.members.find((m: any) => m.userId !== uid);
    return o?.user?.displayName || o?.user?.username || 'Unknown';
  }
  return 'Group Chat';
};
export const getRoomAvatar = (room: { type: string; members: any[] }, uid: string) => {
  if (room.type === 'direct') {
    const o = room.members.find((m: any) => m.userId !== uid);
    return o?.user?.avatarUrl || null;
  }
  return null;
};
export const getInitials = (n: string) =>
  n
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
export const generateAvatarColor = (id: string) => {
  const c = [
    '#6366f1',
    '#8b5cf6',
    '#ec4899',
    '#10b981',
    '#f59e0b',
    '#ef4444',
    '#06b6d4',
    '#84cc16',
  ];
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h << 5) - h + id.charCodeAt(i);
  return c[Math.abs(h) % c.length];
};
export const truncate = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
