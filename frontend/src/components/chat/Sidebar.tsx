import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, MessageSquare, Users, LogOut, X, Check, Settings } from 'lucide-react';
import toast from 'react-hot-toast';
import { useChatStore } from '../../store/chat.store';
import { useAuthStore } from '../../store/auth.store';
import { useUserCache } from '../../hooks/useUserCache';
import { usersApi, roomsApi } from '../../api';
import { Room, User } from '../../types';
import { Avatar, Spinner } from '../ui';
import { getRoomName, getRoomAvatar, formatSidebarTime, truncate } from '../../utils';

// ── Room list item ─────────────────────────────────────────────────────────────
const RoomItem: React.FC<{
  room: Room;
  active: boolean;
  uid: string;
  onSelect: () => void;
}> = ({ room, active, uid, onSelect }) => {
  const name = getRoomName(room, uid);
  const avatar = getRoomAvatar(room, uid);
  const other = room.members.find(m => m.userId !== uid);
  const online = other?.user?.status === 'online';
  const last = (room as any).lastMessage;

  return (
    <button
      onClick={onSelect}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 14px',
        borderRadius: 'var(--radius)',
        border: 'none',
        cursor: 'pointer',
        background: active ? 'var(--bg-active)' : 'transparent',
        transition: 'background var(--transition)',
        textAlign: 'left',
      }}
      onMouseEnter={e => {
        if (!active) (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)';
      }}
      onMouseLeave={e => {
        if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent';
      }}
    >
      <Avatar
        name={name}
        src={avatar}
        size={42}
        online={room.type === 'direct' ? online : undefined}
        id={other?.userId || room.id}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 2,
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
              fontSize: 14,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: 140,
            }}
          >
            {name}
          </span>
          {last && (
            <span
              style={{
                fontSize: 11,
                color: 'var(--text-muted)',
                flexShrink: 0,
                marginLeft: 8,
              }}
            >
              {formatSidebarTime(last.createdAt)}
            </span>
          )}
        </div>
        <p
          style={{
            fontSize: 12,
            color: 'var(--text-muted)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {last ? (last.isDeleted ? '🗑 Deleted' : truncate(last.content, 40)) : 'No messages yet'}
        </p>
      </div>
    </button>
  );
};

// ── New conversation modal ─────────────────────────────────────────────────────
const NewModal: React.FC<{
  onClose: () => void;
  onCreated: (id: string) => void;
}> = ({ onClose, onCreated }) => {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [selected, setSelected] = useState<User[]>([]);
  const [isGroup, setIsGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const { addRoom } = useChatStore();

  useEffect(() => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        setResults(await usersApi.search(q));
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const toggle = (u: User) =>
    setSelected(s => (s.find(x => x.id === u.id) ? s.filter(x => x.id !== u.id) : [...s, u]));

  const create = async () => {
    if (!selected.length) return;
    setLoading(true);
    try {
      let room;
      if (selected.length === 1 && !isGroup) {
        room = await roomsApi.createDirect(selected[0].id);
      } else {
        if (!groupName.trim()) {
          toast.error('Group name required');
          return;
        }
        room = await roomsApi.createGroup(
          groupName,
          selected.map(u => u.id),
        );
      }
      addRoom(room);
      onCreated(room.id);
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create conversation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: 20,
      }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--bg-elevated)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--border)',
          width: '100%',
          maxWidth: 440,
          boxShadow: 'var(--shadow-lg)',
          animation: 'fadeIn 0.2s ease',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 24px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: 17,
            }}
          >
            New conversation
          </h2>
          <button
            onClick={onClose}
            style={{
              color: 'var(--text-muted)',
              display: 'flex',
              padding: 4,
              borderRadius: 6,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {/* Direct / Group toggle */}
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { l: 'Direct', v: false },
              { l: 'Group', v: true },
            ].map(({ l, v }) => (
              <button
                key={l}
                onClick={() => setIsGroup(v)}
                style={{
                  flex: 1,
                  padding: '8px 0',
                  borderRadius: 'var(--radius)',
                  border: `1px solid ${isGroup === v ? 'var(--accent)' : 'var(--border)'}`,
                  background: isGroup === v ? 'var(--accent-glow)' : 'transparent',
                  color: isGroup === v ? 'var(--accent-light)' : 'var(--text-muted)',
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                  transition: 'all var(--transition)',
                }}
              >
                {l}
              </button>
            ))}
          </div>

          {isGroup && (
            <input
              placeholder="Group name…"
              value={groupName}
              onChange={e => setGroupName(e.target.value)}
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                color: 'var(--text-primary)',
                fontSize: 14,
                padding: '10px 12px',
                outline: 'none',
                fontFamily: 'var(--font-body)',
                width: '100%',
              }}
            />
          )}

          {selected.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {selected.map(u => (
                <span
                  key={u.id}
                  onClick={() => toggle(u)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 10px',
                    background: 'var(--accent-glow)',
                    border: '1px solid var(--border-hover)',
                    borderRadius: 99,
                    fontSize: 12,
                    color: 'var(--accent-light)',
                    cursor: 'pointer',
                  }}
                >
                  {u.displayName || u.username}
                  <X size={11} />
                </span>
              ))}
            </div>
          )}

          {/* Search */}
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              placeholder="Search users…"
              value={q}
              onChange={e => setQ(e.target.value)}
              style={{
                width: '100%',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                color: 'var(--text-primary)',
                fontSize: 14,
                padding: '10px 12px 10px 36px',
                outline: 'none',
                fontFamily: 'var(--font-body)',
              }}
            />
            {searching && (
              <div
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              >
                <Spinner size={14} />
              </div>
            )}
          </div>

          <div
            style={{
              maxHeight: 200,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            {results.map(u => {
              const sel = !!selected.find(s => s.id === u.id);
              return (
                <button
                  key={u.id}
                  onClick={() => toggle(u)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 'var(--radius)',
                    border: 'none',
                    cursor: 'pointer',
                    width: '100%',
                    textAlign: 'left',
                    background: sel ? 'var(--bg-active)' : 'transparent',
                    transition: 'background var(--transition)',
                  }}
                  onMouseEnter={e => {
                    if (!sel) (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)';
                  }}
                  onMouseLeave={e => {
                    if (!sel) (e.currentTarget as HTMLElement).style.background = 'transparent';
                  }}
                >
                  <Avatar
                    name={u.displayName || u.username}
                    src={u.avatarUrl}
                    size={32}
                    id={u.id}
                  />
                  <div style={{ flex: 1 }}>
                    <p
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {u.displayName || u.username}
                    </p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>@{u.username}</p>
                  </div>
                  {sel && <Check size={15} color="var(--accent-light)" />}
                </button>
              );
            })}
          </div>

          <button
            onClick={create}
            disabled={selected.length === 0 || loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '10px 20px',
              borderRadius: 'var(--radius)',
              background: 'linear-gradient(135deg,var(--accent),var(--violet))',
              color: '#fff',
              border: 'none',
              cursor: selected.length === 0 ? 'not-allowed' : 'pointer',
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
              fontSize: 14,
              opacity: selected.length === 0 ? 0.5 : 1,
              boxShadow: '0 0 20px var(--accent-glow)',
            }}
          >
            {loading ? (
              <Spinner size={14} color="#fff" />
            ) : isGroup ? (
              <Users size={15} />
            ) : (
              <MessageSquare size={15} />
            )}
            {isGroup ? 'Create group' : 'Open chat'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Sidebar
export const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const { rooms, activeRoomId, setActiveRoom, loadingRooms } = useChatStore();
  const { user, logout } = useAuthStore();
  const { prefetchUsers } = useUserCache();

  const [search, setSearch] = useState('');
  const [showNew, setShowNew] = useState(false);

  // Prefetch user profiles for all room members when rooms load
  useEffect(() => {
    if (!rooms.length) return;
    const allUserIds = Array.from(new Set(rooms.flatMap(r => r.members.map(m => m.userId))));
    prefetchUsers(allUserIds);
  }, [rooms.length]);

  const filtered = rooms.filter(
    r =>
      !search ||
      getRoomName(r, user?.id || '')
        .toLowerCase()
        .includes(search.toLowerCase()),
  );

  return (
    <>
      <aside
        style={{
          width: 300,
          flexShrink: 0,
          background: 'var(--bg-elevated)',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
        }}
      >
        {/* Top bar */}
        <div
          style={{
            padding: '16px 14px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Avatar
                name={user?.displayName || user?.username || ''}
                src={user?.avatarUrl}
                size={36}
                online
                id={user?.id}
              />
              <div>
                <p
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: 14,
                    lineHeight: 1.2,
                  }}
                >
                  {user?.displayName || user?.username}
                </p>
                <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>@{user?.username}</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                onClick={() => setShowNew(true)}
                title="New conversation"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-light)',
                  cursor: 'pointer',
                  background: 'var(--accent-glow)',
                  border: 'none',
                }}
              >
                <Plus size={16} />
              </button>
              <button
                onClick={() => navigate('/profile')}
                title="Profile & Settings"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  background: 'transparent',
                  border: 'none',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <Settings size={15} />
              </button>
              <button
                onClick={logout}
                title="Log out"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  background: 'transparent',
                  border: 'none',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <LogOut size={15} />
              </button>
            </div>
          </div>

          {/* Search */}
          <div style={{ position: 'relative' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              placeholder="Search conversations…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                color: 'var(--text-primary)',
                fontSize: 13,
                padding: '8px 10px 8px 32px',
                outline: 'none',
                fontFamily: 'var(--font-body)',
              }}
            />
          </div>
        </div>

        {/* Room list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 8px' }}>
          {loadingRooms ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
              <Spinner />
            </div>
          ) : filtered.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '32px 16px',
                color: 'var(--text-muted)',
                fontSize: 13,
              }}
            >
              {search ? (
                'No conversations match'
              ) : (
                <>
                  <MessageSquare size={28} style={{ margin: '0 auto 10px', opacity: 0.3 }} />
                  <p>No conversations yet</p>
                  <p style={{ fontSize: 12, marginTop: 4 }}>Click + to start chatting</p>
                </>
              )}
            </div>
          ) : (
            filtered.map(r => (
              <RoomItem
                key={r.id}
                room={r}
                active={r.id === activeRoomId}
                uid={user?.id || ''}
                onSelect={() => setActiveRoom(r.id)}
              />
            ))
          )}
        </div>
      </aside>

      {showNew && (
        <NewModal onClose={() => setShowNew(false)} onCreated={id => setActiveRoom(id)} />
      )}
    </>
  );
};
