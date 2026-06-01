import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_TOPICS } from '../shared/events/kafka-topics';
import { RoomsService } from '../rooms/rooms.service';
import { ChatGateway } from '../gateway/chat.gateway';

/**
 * Processes all inbound Kafka events for message-service.
 *
 * Responsibility matrix:
 *  user.updated           → invalidate room list cache (display name / avatar changed)
 *  auth.session.revoked   → force-disconnect user's WebSocket sessions
 *  room.member.joined     → make new member join the Socket.IO room channel
 *  room.member.left       → make user leave the Socket.IO room channel
 *  message.deleted        → broadcast deletion to WebSocket room (already done inline,
 *                           but this handles cross-instance delivery via Kafka)
 */
@Controller()
export class MessagesKafkaController {
  private readonly logger = new Logger(MessagesKafkaController.name);

  constructor(
    private readonly roomsService: RoomsService,
    private readonly gateway: ChatGateway,
  ) {}

  // ─── User profile changed ──────────────────────────────────────────────────

  /**
   * When a user's displayName or avatarUrl changes, any cached room list that
   * includes that user is now stale.  We find all rooms they belong to and
   * bust every member's room-list cache so the next sidebar load is fresh.
   */
  @EventPattern(KAFKA_TOPICS.USER_UPDATED)
  async onUserUpdated(
    @Payload() payload: { userId: string; changes: Record<string, any>; updatedAt: string },
  ) {
    const { userId, changes } = payload;

    // Only worth busting cache if visible fields changed
    const visibleFields = ['displayName', 'avatarUrl', 'status'];
    const hasVisibleChange = visibleFields.some(f => f in changes);
    if (!hasVisibleChange) return;

    this.logger.debug(`[Event] user.updated → bust room caches for userId=${userId}`);

    try {
      // Get all rooms this user is in and invalidate each member's cache
      const rooms = await this.roomsService.getRoomsForUser(userId);
      await Promise.all(rooms.map(r => this.roomsService.invalidateRoomCache(r.id)));

      // Broadcast the updated status/profile to all connected clients
      // so sidebars and headers update in real time without a reload
      this.gateway.broadcastUserUpdated(userId, changes);
    } catch (err: any) {
      this.logger.error(`onUserUpdated failed: ${err.message}`);
    }
  }

  // ─── Session revoked (logout / password change) ────────────────────────────

  /**
   * When auth-service revokes a session, disconnect the user's WebSocket
   * so they can't keep chatting with an invalidated token.
   */
  @EventPattern(KAFKA_TOPICS.AUTH_SESSION_REVOKED)
  async onSessionRevoked(
    @Payload()
    payload: {
      userId: string;
      reason: 'logout' | 'token_rotation' | 'admin';
      revokedAt: string;
    },
  ) {
    this.logger.log(
      `[Event] auth.session.revoked reason=${payload.reason} userId=${payload.userId}`,
    );

    // Only force-disconnect on logout or admin revocation, not routine token rotation
    if (payload.reason === 'token_rotation') return;

    this.gateway.disconnectUser(payload.userId, payload.reason);
  }

  // ─── Room membership ────────────────────────────────────────────────────────

  /**
   * A new member was added to a group room.
   * Make sure their active WebSocket connection joins the room channel
   * so they immediately start receiving messages.
   */
  @EventPattern(KAFKA_TOPICS.ROOM_MEMBER_JOINED)
  async onMemberJoined(@Payload() payload: { roomId: string; userId: string; joinedAt: string }) {
    this.logger.debug(
      `[Event] room.member.joined roomId=${payload.roomId} userId=${payload.userId}`,
    );

    // Join the user's active sockets to the new room channel
    this.gateway.joinUserToRoom(payload.userId, payload.roomId);

    // Notify everyone already in the room that a new member joined
    this.gateway.emitToRoom(payload.roomId, 'room:member_joined', {
      roomId: payload.roomId,
      userId: payload.userId,
      joinedAt: payload.joinedAt,
    });
  }

  /**
   * A member left or was removed from a group room.
   * Remove them from the Socket.IO room channel and notify remaining members.
   */
  @EventPattern(KAFKA_TOPICS.ROOM_MEMBER_LEFT)
  async onMemberLeft(@Payload() payload: { roomId: string; userId: string; leftAt: string }) {
    this.logger.debug(`[Event] room.member.left roomId=${payload.roomId} userId=${payload.userId}`);

    // Remove from Socket.IO room channel
    this.gateway.leaveUserFromRoom(payload.userId, payload.roomId);

    // Notify remaining members
    this.gateway.emitToRoom(payload.roomId, 'room:member_left', {
      roomId: payload.roomId,
      userId: payload.userId,
      leftAt: payload.leftAt,
    });
  }

  // ─── Message events ────────────────────────────────────────────────────────

  /**
   * message.sent: emitted by messages.service after every DB save.
   * In a single-instance setup the gateway already broadcasts inline.
   * In multi-instance setups (2+ message-service containers) this consumer
   * ensures the other instance also broadcasts to its connected clients
   * via the Redis Socket.IO adapter — so this is the cross-instance safety net.
   */
  @EventPattern(KAFKA_TOPICS.MESSAGE_SENT)
  async onMessageSent(
    @Payload()
    payload: {
      messageId: string;
      roomId: string;
      senderId: string;
      content: string;
      createdAt: string;
    },
  ) {
    this.logger.debug(`[Event] message.sent msgId=${payload.messageId} roomId=${payload.roomId}`);
    // Redis adapter on the gateway already handles cross-instance broadcasting.
    // Nothing extra needed here unless Redis is down (fallback log only).
  }

  /**
   * message.deleted: broadcast deletion event to the room via WebSocket.
   * The inline handler in gateway already does this for the originating instance;
   * this Kafka consumer handles other instances in a multi-replica deploy.
   */
  @EventPattern(KAFKA_TOPICS.MESSAGE_DELETED)
  async onMessageDeleted(
    @Payload() payload: { messageId: string; roomId: string; deletedBy: string; deletedAt: string },
  ) {
    this.logger.debug(`[Event] message.deleted msgId=${payload.messageId}`);
    // Redis adapter handles cross-instance broadcasting; no extra action needed.
    // If you remove Redis, uncomment the line below:
    // this.gateway.emitToRoom(payload.roomId, 'message:deleted', { messageId: payload.messageId, roomId: payload.roomId });
  }

  /**
   * message.read: another service or instance marked messages as read.
   * Broadcast the read receipt to the room so all clients update their UI.
   */
  @EventPattern(KAFKA_TOPICS.MESSAGE_READ)
  async onMessageRead(@Payload() payload: { roomId: string; userId: string; readAt: string }) {
    this.logger.debug(`[Event] message.read roomId=${payload.roomId} userId=${payload.userId}`);
    // Redis adapter handles cross-instance; no extra action needed.
  }

  @EventPattern(KAFKA_TOPICS.ROOM_CREATED)
  async onRoomCreated(
    @Payload()
    payload: {
      roomId: string;
      type: 'direct' | 'group';
      createdBy: string;
      memberIds: string[];
      createdAt: string;
    },
  ) {
    this.logger.debug(`[Event] room.created roomId=${payload.roomId} type=${payload.type}`);

    // Join all members to the Socket.IO room channel
    for (const userId of payload.memberIds) {
      this.gateway.joinUserToRoom(userId, payload.roomId);
    }

    // Notify all members so their sidebar refreshes
    this.gateway.emitToRoom(payload.roomId, 'room:created', {
      roomId: payload.roomId,
      type: payload.type,
    });
  }
}

/**
 * A new room was created (direct or group).
 * Make all member sockets join the new Socket.IO room channel
 * so they immediately receive messages — critical for the non-creating members.
 */
