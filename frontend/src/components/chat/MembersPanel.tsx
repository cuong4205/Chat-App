import React, { useEffect, useState } from 'react';
import { X, UserMinus, UserPlus, Crown } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/auth.store';
import { useChatStore } from '../../store/chat.store';
import { roomsApi, usersApi } from '../../api';
import { Avatar, Spinner } from '../ui';
import { User } from '../../types';

interface EnrichedMember {
  id: string;
  userId: string;
  roomId: string;
  role: 'admin' | 'member';
  lastReadAt: string | null;
  joinedAt: string;
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl?: string;
    status: string;
    isEmailVerified: boolean;
  } | null;
}

export const MembersPanel: React.FC<{ roomId: string; onClose: () => void }> = ({
  roomId,
  onClose,
}) => {
  const { user } = useAuthStore();
  const { loadRooms, removeMemberLocal, updateRoomMember } = useChatStore();

  const [members, setMembers] = useState<EnrichedMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);

  const myMembership = members.find(m => m.userId === user?.id);
  const isAdmin = myMembership?.role === 'admin';

  // ── Fetch enriched members from GET /rooms/:id/members ────────────────────
  const fetchMembers = async () => {
    setLoading(true);
    try {
      const data: EnrichedMember[] = await roomsApi.getMembers(roomId);
      setMembers(data);
      // Seed the chat store so sidebar + message bubbles also get user data
      data.forEach(m => {
        if (m.user) updateRoomMember(m.userId, m.user);
      });
    } catch (err: any) {
      toast.error('Could not load members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [roomId]); // eslint-disable-line

  // ── Search users to add ───────────────────────────────────────────────────
  useEffect(() => {
    if (!search.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const all = await usersApi.search(search);
        const existing = new Set(members.map(m => m.userId));
        setResults(all.filter((u: User) => !existing.has(u.id)));
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [search, members]);

  const handleRemove = async (userId: string) => {
    const isSelf = userId === user?.id;
    if (!window.confirm(isSelf ? 'Leave this room?' : 'Remove this member?')) return;
    setRemoving(userId);
    removeMemberLocal(roomId, userId); // optimistic store update
    setMembers(prev => prev.filter(m => m.userId !== userId)); // optimistic panel update
    try {
      await roomsApi.removeMember(roomId, userId);
      toast.success(isSelf ? 'You left the room' : 'Member removed');
      loadRooms();
    } catch (err: any) {
      // Rollback both
      await fetchMembers();
      loadRooms();
      toast.error(err?.response?.data?.message || 'Failed to remove member');
    } finally {
      setRemoving(null);
    }
  };

  const handleAdd = async (addUserId: string) => {
    setAdding(addUserId);
    try {
      await roomsApi.addMember(roomId, addUserId);
      toast.success('Member added');
      setSearch('');
      setResults([]);
      await fetchMembers(); // reload panel with new member
      loadRooms();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add member');
    } finally {
      setAdding(null);
    }
  };

  return (
    <div
      style={{
        width: 260,
        flexShrink: 0,
        background: 'var(--bg-elevated)',
        borderLeft: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        animation: 'slideIn 0.15s ease',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14 }}>
          Members · {members.length}
        </span>
        <button
          onClick={onClose}
          style={{
            color: 'var(--text-muted)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            padding: 4,
            borderRadius: 6,
          }}
        >
          <X size={16} />
        </button>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px 8px',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {/* Loading state */}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
            <Spinner size={18} />
          </div>
        )}

        {/* Member list */}
        {!loading &&
          members.map(member => {
            const mu = member.user;
            const name = mu?.displayName || mu?.username || member.userId.slice(0, 8) + '…';
            const isSelf = member.userId === user?.id;
            const online = mu?.status === 'online';

            return (
              <div
                key={member.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '7px 8px',
                  borderRadius: 'var(--radius)',
                }}
              >
                <Avatar
                  name={name}
                  src={mu?.avatarUrl}
                  size={32}
                  online={online}
                  id={member.userId}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {name}
                    {isSelf && (
                      <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> (you)</span>
                    )}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {member.role === 'admin' && (
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 3,
                          fontSize: 10,
                          color: 'var(--amber)',
                        }}
                      >
                        <Crown size={9} /> Admin
                      </span>
                    )}
                    <span
                      style={{
                        fontSize: 10,
                        color: online ? 'var(--emerald)' : 'var(--text-muted)',
                      }}
                    >
                      {online ? '● online' : 'offline'}
                    </span>
                  </div>
                </div>

                {/* Admin removes others */}
                {isAdmin && !isSelf && (
                  <button
                    onClick={() => handleRemove(member.userId)}
                    disabled={removing === member.userId}
                    title="Remove member"
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 7,
                      flexShrink: 0,
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all var(--transition)',
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.background = 'rgba(244,63,94,0.12)';
                      (e.currentTarget as HTMLElement).style.color = 'var(--rose)';
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.background = 'transparent';
                      (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                    }}
                  >
                    {removing === member.userId ? <Spinner size={12} /> : <UserMinus size={13} />}
                  </button>
                )}
              </div>
            );
          })}

        {/* Leave room button (self) */}
        {!loading && (
          <button
            onClick={() => handleRemove(user!.id)}
            disabled={removing === user?.id}
            style={{
              marginTop: 8,
              padding: '8px 12px',
              borderRadius: 'var(--radius)',
              border: '1px solid rgba(244,63,94,0.2)',
              background: 'rgba(244,63,94,0.06)',
              color: 'var(--rose)',
              cursor: 'pointer',
              fontSize: 13,
              fontFamily: 'var(--font-body)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              transition: 'all var(--transition)',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(244,63,94,0.14)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(244,63,94,0.06)')}
          >
            {removing === user?.id ? <Spinner size={13} /> : <UserMinus size={13} />} Leave room
          </button>
        )}

        {/* Add member — admins only */}
        {!loading && isAdmin && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <p
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: 8,
                paddingLeft: 4,
              }}
            >
              Add member
            </p>
            <div style={{ position: 'relative', marginBottom: 8 }}>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search users…"
                style={{
                  width: '100%',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  color: 'var(--text-primary)',
                  fontSize: 12,
                  padding: '7px 32px 7px 10px',
                  outline: 'none',
                  fontFamily: 'var(--font-body)',
                  boxSizing: 'border-box',
                }}
              />
              {searching && (
                <div
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                  }}
                >
                  <Spinner size={12} />
                </div>
              )}
            </div>
            {results.map(u => (
              <div
                key={u.id}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 4px' }}
              >
                <Avatar name={u.displayName || u.username} src={u.avatarUrl} size={28} id={u.id} />
                <p
                  style={{
                    flex: 1,
                    fontSize: 12,
                    fontWeight: 600,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {u.displayName || u.username}
                </p>
                <button
                  onClick={() => handleAdd(u.id)}
                  disabled={adding === u.id}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    flexShrink: 0,
                    background: 'var(--accent-glow)',
                    border: '1px solid var(--border-hover)',
                    cursor: 'pointer',
                    color: 'var(--accent-light)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {adding === u.id ? <Spinner size={11} /> : <UserPlus size={12} />}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
