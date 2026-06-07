import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Send, ChevronDown, Users } from 'lucide-react';
import { useChatStore } from '../../store/chat.store';
import { useAuthStore } from '../../store/auth.store';
import { MessageBubble } from './MessageBubble';
import { Avatar, Spinner, Empty } from '../ui';
import {
  sendMessage,
  sendTypingStart,
  sendTypingStop,
  sendMarkRead,
  sendDeleteMessage,
} from '../../hooks/useSocket';
import { getRoomName, getRoomAvatar } from '../../utils';

export const ChatWindow: React.FC = () => {
  const { user } = useAuthStore();
  const { activeRoomId, rooms, messages, hasMore, pages, typing, loadingMsgs, loadMessages } =
    useChatStore();
  const room = rooms.find(r => r.id === activeRoomId);
  const roomMsgs = activeRoomId ? messages[activeRoomId] || [] : [];
  const typingUsers = activeRoomId
    ? (typing[activeRoomId] || []).filter(t => t.userId !== user?.id)
    : [];
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    if (!activeRoomId) return;
    loadMessages(activeRoomId, 1);
    sendMarkRead(activeRoomId);
  }, [activeRoomId]); // eslint-disable-line

  useEffect(() => {
    if (!showScrollBtn) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMsgs.length]); // eslint-disable-line

  const handleScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 300);
    if (el.scrollTop < 80 && hasMore[activeRoomId!] && !loadingMore) {
      const next = (pages[activeRoomId!] || 1) + 1;
      setLoadingMore(true);
      const prev = el.scrollHeight;
      loadMessages(activeRoomId!, next).finally(() => {
        setLoadingMore(false);
        requestAnimationFrame(() => {
          el.scrollTop = el.scrollHeight - prev;
        });
      });
    }
  }, [activeRoomId, hasMore, loadingMore, pages]); // eslint-disable-line

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (!activeRoomId) return;
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      sendTypingStart(activeRoomId);
    }
    clearTimeout(typingTimer.current!);
    typingTimer.current = setTimeout(() => {
      isTypingRef.current = false;
      sendTypingStop(activeRoomId);
    }, 2000);
  };

  const handleSend = async () => {
    const content = input.trim();
    if (!content || !activeRoomId || sending) return;
    setInput('');
    setSending(true);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      sendTypingStop(activeRoomId);
      clearTimeout(typingTimer.current!);
    }
    try {
      sendMessage(activeRoomId, content);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!room || !activeRoomId)
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-base)',
        }}
      >
        <Empty
          icon="💬"
          title="Select a conversation"
          subtitle="Choose from the sidebar or start a new one"
        />
      </div>
    );

  const roomName = getRoomName(room, user?.id || '');
  const roomAvatar = getRoomAvatar(room, user?.id || '');
  const other = room.members.find(m => m.userId !== user?.id);
  const isOnline = other?.user?.status === 'online';
  const memberMap = Object.fromEntries(room.members.map(m => [m.userId, m.user]));

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-base)',
        position: 'relative',
        minWidth: 0,
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '12px 20px',
          background: 'var(--bg-elevated)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          flexShrink: 0,
        }}
      >
        <Avatar
          name={roomName}
          src={roomAvatar}
          size={40}
          online={room.type === 'direct' ? isOnline : undefined}
          id={other?.userId || room.id}
        />
        <div style={{ flex: 1 }}>
          <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>
            {roomName}
          </p>
          <p
            style={{
              fontSize: 12,
              color:
                room.type === 'direct'
                  ? isOnline
                    ? 'var(--emerald)'
                    : 'var(--text-muted)'
                  : 'var(--text-muted)',
            }}
          >
            {room.type === 'direct'
              ? isOnline
                ? '● Online'
                : 'Offline'
              : `${room.members.length} members`}
          </p>
        </div>
        {room.type === 'group' && (
          <button
            style={{
              color: 'var(--text-muted)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              padding: 6,
              borderRadius: 8,
            }}
          >
            <Users size={17} />
          </button>
        )}
      </div>

      {/* Messages */}
      <div
        ref={listRef}
        onScroll={handleScroll}
        style={{
          flex: 1,
          overflowY: 'auto',
          paddingTop: 12,
          paddingBottom: 8,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {loadingMore && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 12 }}>
            <Spinner size={16} />
          </div>
        )}
        {hasMore[activeRoomId] && !loadingMore && (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <span
              style={{ fontSize: 12, color: 'var(--text-muted)', cursor: 'pointer' }}
              onClick={() => {
                const n = (pages[activeRoomId] || 1) + 1;
                setLoadingMore(true);
                loadMessages(activeRoomId, n).finally(() => setLoadingMore(false));
              }}
            >
              Load earlier messages
            </span>
          </div>
        )}
        {loadingMsgs && roomMsgs.length === 0 ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
            <Spinner />
          </div>
        ) : roomMsgs.length === 0 ? (
          <Empty icon="👋" title="No messages yet" subtitle="Be the first to say hello!" />
        ) : (
          roomMsgs.map((msg, i) => {
            const prev = roomMsgs[i - 1];
            const isOwn = msg.senderId === user?.id;
            const su = memberMap[msg.senderId];
            const senderName = su?.displayName || su?.username || 'Unknown';
            const showAvatar = !isOwn && (i === 0 || prev?.senderId !== msg.senderId);
            return (
              <MessageBubble
                key={msg.id}
                message={msg}
                isOwn={isOwn}
                senderName={senderName}
                senderAvatar={su?.avatarUrl}
                senderId={msg.senderId}
                showAvatar={showAvatar}
                showName={room.type === 'group' && showAvatar}
                currentUserId={user?.id || ''}
              />
            );
          })
        )}
        {typingUsers.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '4px 24px',
              animation: 'fadeIn 0.2s ease',
            }}
          >
            <div
              style={{
                display: 'flex',
                gap: 3,
                padding: '8px 12px',
                background: 'var(--bg-surface)',
                borderRadius: '16px 16px 16px 4px',
                border: '1px solid var(--border)',
              }}
            >
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: 'var(--text-muted)',
                    animation: 'pulse 1.2s ease infinite',
                    animationDelay: `${i * 0.2}s`,
                  }}
                />
              ))}
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {typingUsers.map(t => t.username).join(', ')}{' '}
              {typingUsers.length === 1 ? 'is' : 'are'} typing…
            </span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {showScrollBtn && (
        <button
          onClick={() => {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
            setShowScrollBtn(false);
          }}
          style={{
            position: 'absolute',
            bottom: 90,
            right: 24,
            width: 38,
            height: 38,
            borderRadius: '50%',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'var(--text-secondary)',
            boxShadow: 'var(--shadow)',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <ChevronDown size={18} />
        </button>
      )}

      {/* Input */}
      <div
        style={{
          padding: '12px 16px',
          background: 'var(--bg-elevated)',
          borderTop: '1px solid var(--border)',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: 10,
            alignItems: 'flex-end',
            background: 'var(--bg-surface)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border)',
            padding: '8px 8px 8px 14px',
            transition: 'border-color var(--transition)',
          }}
          onFocusCapture={e => (e.currentTarget.style.borderColor = 'var(--border-hover)')}
          onBlurCapture={e => (e.currentTarget.style.borderColor = 'var(--border)')}
        >
          <textarea
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Message…"
            rows={1}
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontSize: 14,
              resize: 'none',
              fontFamily: 'var(--font-body)',
              lineHeight: 1.55,
              padding: '2px 0',
              maxHeight: 120,
              overflowY: 'auto',
            }}
            onInput={e => {
              const t = e.target as HTMLTextAreaElement;
              t.style.height = 'auto';
              t.style.height = Math.min(t.scrollHeight, 120) + 'px';
            }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              flexShrink: 0,
              background: input.trim()
                ? 'linear-gradient(135deg,var(--accent),var(--violet))'
                : 'var(--bg-hover)',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: input.trim() ? 'pointer' : 'not-allowed',
              transition: 'all var(--transition)',
              color: input.trim() ? '#fff' : 'var(--text-muted)',
              boxShadow: input.trim() ? '0 2px 12px var(--accent-glow)' : 'none',
            }}
          >
            {sending ? <Spinner size={14} color="currentColor" /> : <Send size={15} />}
          </button>
        </div>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6, textAlign: 'center' }}>
          Enter to send · Shift+Enter for newline
        </p>
      </div>
    </div>
  );
};
