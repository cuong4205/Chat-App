"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MSG_PATTERNS = exports.KAFKA_TOPICS = void 0;
exports.KAFKA_TOPICS = {
    USER_CREATED: 'user.created',
    USER_UPDATED: 'user.updated',
    USER_DELETED: 'user.deleted',
    AUTH_SESSION_CREATED: 'auth.session.created',
    AUTH_SESSION_REVOKED: 'auth.session.revoked',
    AUTH_PASSWORD_CHANGED: 'auth.password.changed',
    EMAIL_VERIFICATION: 'email.verification',
    EMAIL_PASSWORD_RESET: 'email.password-reset',
    MESSAGE_SENT: 'message.sent',
    MESSAGE_DELETED: 'message.deleted',
    MESSAGE_READ: 'message.read',
    ROOM_CREATED: 'room.created',
    ROOM_MEMBER_JOINED: 'room.member.joined',
    ROOM_MEMBER_LEFT: 'room.member.left',
    NOTIFY_NEW_MESSAGE: 'notify.new-message',
};
exports.MSG_PATTERNS = {
    USER_FIND_BY_ID: 'user.find.by-id',
    USER_FIND_BY_EMAIL: 'user.find.by-email',
    USER_CREATE: 'user.create',
    USER_UPDATE: 'user.update',
    USER_UPDATE_STATUS: 'user.update.status',
    USER_SET_REFRESH: 'user.set-refresh',
    USER_VERIFY_EMAIL: 'user.verify-email',
    USER_SEARCH: 'user.search',
    USER_RESET_PASSWORD: 'user.reset-password',
    USER_SET_RESET_TOKEN: 'user.set-reset-token',
    MSG_SEND: 'msg.send',
    MSG_GET_HISTORY: 'msg.get-history',
    MSG_DELETE: 'msg.delete',
    MSG_MARK_READ: 'msg.mark-read',
    ROOM_CREATE_DIRECT: 'room.create-direct',
    ROOM_CREATE_GROUP: 'room.create-group',
    ROOM_GET_BY_ID: 'room.get-by-id',
    ROOM_GET_FOR_USER: 'room.get-for-user',
    ROOM_ADD_MEMBER: 'room.add-member',
    ROOM_REMOVE_MEMBER: 'room.remove-member',
};
//# sourceMappingURL=kafka-topics.js.map