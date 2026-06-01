# 💬 Chat App — Full-Stack Microservices

Production-ready real-time chat application with React frontend and 4 independent NestJS microservices, orchestrated by Docker Compose.

---

## Architecture

```
Browser (React)
     │
     ▼
Nginx :80  ──── rate limiting, reverse proxy, WebSocket upgrade
     │
     ├── /api/auth/*    ──►  auth-service     :3003  (JWT, login, register)
     ├── /api/users/*   ──►  user-service     :3002  (profiles, search)
     ├── /api/rooms/*   ──►  message-service  :3004  (rooms CRUD)
     ├── /api/messages/*──►  message-service  :3004  (history, send, delete)
     └── /ws            ──►  message-service  :3004  (Socket.IO real-time)
                                   │
                              Kafka :9092
                                   │
                              notification-service :3005
                              (email via SMTP/Nodemailer)
```

---

## Services

| Service | Port | DB | Description |
|---|---|---|---|
| **frontend** | 3000 | — | React SPA (served by nginx inside container) |
| **auth-service** | 3003 | stateless | JWT issuance, login, refresh, password reset |
| **user-service** | 3002 | `user_service_db` | Users table, bcrypt password, refresh token hash |
| **message-service** | 3004 | `message_service_db` | Rooms, messages, Socket.IO gateway, Redis cache |
| **notification-service** | 3005 | — | Kafka consumer → Nodemailer → SMTP |
| **postgres** | 5432 | — | One logical DB per service |
| **redis** | 6379 | — | Message page cache + Socket.IO multi-instance adapter |
| **kafka** | 9092 | — | Async events between services |
| **nginx** | 80 | — | API gateway, load balancer, rate limiter |

---

## Quick Start

### 1. Configure environment
```bash
cp .env .env.local
# Edit .env — set JWT_SECRET, JWT_REFRESH_SECRET (min 32 chars each)
# Set SMTP_USER + SMTP_PASS for email (Gmail App Password works)
```

### 2. Start everything
```bash
docker compose up --build
```

Startup order (enforced by healthchecks):
```
postgres + kafka → user-service → auth-service → message-service → nginx
kafka ──────────────────────────────────────────────────────► notification-service
```

### 3. Open in browser
```
http://localhost
```

### 4. Verify health
```bash
curl http://localhost/health/auth
curl http://localhost/health/users
curl http://localhost/health/messages
curl http://localhost/health/notifications
```

---

## Frontend Features

- **Auth**: Register, login, logout, JWT auto-refresh, email verification
- **Real-time chat**: WebSocket via Socket.IO, instant message delivery
- **Rooms**: Direct messages (1-on-1) and group chats
- **Messages**: Send, delete (soft), read receipts (✓ / ✓✓), pagination, infinite scroll
- **Typing indicators**: Live "Alice is typing…" with auto-timeout
- **Online presence**: Green dot for online users, offline detection on disconnect
- **Search**: Find users by username or display name to start new conversations
- **Dark theme**: Indigo/violet gradient aesthetic, custom CSS variables

---

## API Endpoints

### Auth `/api/auth`
| Method | Path | Description |
|---|---|---|
| POST | `/register` | Create account → sends verification email |
| POST | `/login` | Returns `{ accessToken, refreshToken, user }` |
| POST | `/logout` | Revokes refresh token |
| POST | `/refresh` | Rotates token pair |
| GET | `/verify-email?token=` | Confirm email |
| POST | `/forgot-password` | Send reset email |
| POST | `/reset-password` | Set new password |
| GET | `/me` | Current user (JWT required) |

### Users `/api/users`
| Method | Path | Description |
|---|---|---|
| GET | `/search?q=alice` | Search users |
| GET | `/:id` | Get profile |

### Rooms `/api/rooms`
| Method | Path | Description |
|---|---|---|
| GET | `/` | List my rooms |
| GET | `/:id` | Room with members |
| POST | `/direct` | Start/get direct chat |
| POST | `/group` | Create group room |
| POST | `/:id/members` | Add member (admin) |
| DELETE | `/:id/members/:uid` | Remove member |

### Messages `/api/messages`
| Method | Path | Description |
|---|---|---|
| POST | `/` | Send message |
| GET | `/?roomId=&page=&limit=` | Paginated history |
| GET | `/:roomId/unread` | Unread count |
| POST | `/:roomId/read` | Mark all read |
| DELETE | `/:messageId` | Soft delete |

### WebSocket `ws://localhost/ws`
| Event (→ server) | Payload | Description |
|---|---|---|
| `message:send` | `{roomId, content}` | Send message |
| `message:delete` | `{messageId}` | Delete message |
| `message:read` | `{roomId}` | Mark room read |
| `typing:start` | `{roomId}` | Start typing |
| `typing:stop` | `{roomId}` | Stop typing |
| `room:join` | `{roomId}` | Join room channel |

| Event (← server) | Payload | Description |
|---|---|---|
| `message:new` | Message | New message in room |
| `message:deleted` | `{messageId, roomId}` | Message deleted |
| `message:read` | `{roomId, userId}` | Read receipt |
| `typing:start` | `{roomId, userId, username}` | User typing |
| `typing:stop` | `{roomId, userId}` | Stopped typing |
| `user:online` | `{userId}` | User connected |
| `user:offline` | `{userId}` | User disconnected |

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `JWT_SECRET` | — | Access token key (min 32 chars) **CHANGE THIS** |
| `JWT_EXPIRES_IN` | `15m` | Access token TTL |
| `JWT_REFRESH_SECRET` | — | Refresh token key **CHANGE THIS** |
| `JWT_REFRESH_EXPIRES_IN` | `30d` | Refresh TTL |
| `POSTGRES_USER` | `chatuser` | DB user |
| `POSTGRES_PASSWORD` | `chatpassword` | DB password |
| `REDIS_PASSWORD` | `redispassword` | Redis auth |
| `SMTP_HOST` | `smtp.gmail.com` | SMTP host |
| `SMTP_PORT` | `587` | SMTP port |
| `SMTP_USER` | — | Your email address |
| `SMTP_PASS` | — | App password (Gmail) |
| `SMTP_FROM` | `"Chat App <…>"` | From header in emails |
| `FRONTEND_URL` | `http://localhost` | Used in email links |

---

## Project Structure

```
chat-app/
├── docker-compose.yml
├── .env
├── docker/init.sql              Creates user_service_db + message_service_db
├── nginx/
│   ├── nginx.conf
│   └── conf.d/default.conf     Upstream routing, rate limiting, WS proxy
├── frontend/                   React TypeScript SPA
│   └── src/
│       ├── api/                Axios client with auto-refresh
│       ├── store/              Zustand (auth + chat stores)
│       ├── hooks/useSocket.ts  Socket.IO lifecycle
│       ├── components/
│       │   ├── ui/             Avatar, Button, Input, Spinner, Empty
│       │   └── chat/           Sidebar, ChatWindow, MessageBubble
│       └── pages/AuthPages.tsx Login + Register
└── services/
    ├── shared/                 Kafka topic constants (synced to all services)
    ├── user-service/           :3002 — owns users table, bcrypt, RPC server
    ├── auth-service/           :3003 — JWT, stateless, calls user-service via Kafka RPC
    ├── message-service/        :3004 — rooms, messages, Socket.IO + Redis adapter
    └── notification-service/   :3005 — Kafka consumer → HTML emails via Nodemailer
```
