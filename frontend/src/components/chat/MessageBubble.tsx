import React from 'react';
import { Trash2, Check, CheckCheck } from 'lucide-react';
import { Message } from '../../types';
import { Avatar } from '../ui';
import { formatMessageTime, generateAvatarColor } from '../../utils';
import { messagesApi } from '../../api';
import { useChatStore } from '../../store/chat.store';
import toast from 'react-hot-toast';

interface Props {
  message: Message;
  isOwn: boolean;
  senderName: string;
  senderAvatar?: string | null;
  senderId: string;
  showAvatar: boolean;
  showName: boolean;
  currentUserId: string;
}

export const MessageBubble: React.FC<Props> = ({
  message,
  isOwn,
  senderName,
  senderAvatar,
  senderId,
  showAvatar,
  showName,
  currentUserId,
}) => {
  const { deleteMessage } = useChatStore();
  const [hovered, setHovered] = React.useState(false);
  const isRead = message.readBy.length > 1;

  const handleDelete = async () => {
    if (!window.confirm('Delete this message?')) return;
    try {
      await messagesApi.delete(message.id);
      deleteMessage(message.id, message.roomId);
    } catch {
      toast.error('Could not delete');
    }
  };

  if (message.isDeleted)
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: isOwn ? 'flex-end' : 'flex-start',
          padding: '2px 16px',
        }}
      >
        <span
          style={{
            fontSize: 12,
            color: 'var(--text-muted)',
            fontStyle: 'italic',
            padding: '6px 12px',
            background: 'var(--bg-surface)',
            borderRadius: 8,
          }}
        >
          🗑 Message deleted
        </span>
      </div>
    );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: isOwn ? 'row-reverse' : 'row',
        alignItems: 'flex-end',
        gap: 8,
        padding: '2px 16px',
        animation: 'msgIn 0.2s ease',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div style={{ width: 32, flexShrink: 0 }}>
        {showAvatar && !isOwn && (
          <Avatar name={senderName} src={senderAvatar} size={32} id={senderId} />
        )}
      </div>
      <div
        style={{
          maxWidth: '68%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: isOwn ? 'flex-end' : 'flex-start',
          gap: 3,
        }}
      >
        {showName && !isOwn && (
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: generateAvatarColor(senderId),
              paddingLeft: 4,
              letterSpacing: '0.03em',
            }}
          >
            {senderName}
          </span>
        )}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 6,
            flexDirection: isOwn ? 'row-reverse' : 'row',
          }}
        >
          <div
            style={{
              padding: '9px 13px',
              background: isOwn
                ? 'linear-gradient(135deg,var(--accent),var(--violet))'
                : 'var(--bg-surface)',
              borderRadius: isOwn ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
              color: isOwn ? '#fff' : 'var(--text-primary)',
              fontSize: 14,
              lineHeight: 1.55,
              border: isOwn ? 'none' : '1px solid var(--border)',
              boxShadow: isOwn ? '0 2px 12px var(--accent-glow)' : 'none',
              wordBreak: 'break-word',
            }}
          >
            {message.content}
          </div>
          {hovered && isOwn && (
            <button
              onClick={handleDelete}
              style={{
                padding: 5,
                borderRadius: 6,
                background: 'rgba(244,63,94,0.1)',
                border: '1px solid rgba(244,63,94,0.2)',
                cursor: 'pointer',
                color: 'var(--rose)',
                display: 'flex',
                opacity: 0.8,
              }}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            paddingLeft: isOwn ? 0 : 4,
            paddingRight: isOwn ? 4 : 0,
          }}
        >
          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
            {formatMessageTime(message.createdAt)}
          </span>
          {isOwn &&
            (isRead ? (
              <CheckCheck size={12} color="var(--accent-light)" />
            ) : (
              <Check size={12} color="var(--text-muted)" />
            ))}
        </div>
      </div>
    </div>
  );
};
