import { Server } from 'socket.io';
import { verifyToken } from './utils/jwt.js';
import User from './models/User.js';
import Conversation from './models/Conversation.js';
import Message from './models/Message.js';
import { createNotification, setSocketIO } from './services/notificationService.js';

const onlineUsers = new Map(); // userId -> Set<socketId>

const getId = (v) => v?._id?.toString?.() || v?.toString?.();

const canAccessConversation = (conversation, userId) =>
  conversation &&
  (getId(conversation.tenantId) === userId || getId(conversation.landlordId) === userId);

export const initSocketIO = (httpServer, allowedOrigins = []) => {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
    pingTimeout: 30000,
    pingInterval: 20000,
  });

  setSocketIO(io);

  // Authenticate every socket handshake via JWT
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

      if (!token) return next(new Error('Authentication required'));
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.userId).select('_id name role');
      if (!user) return next(new Error('User not found'));

      socket.userId = user._id.toString();
      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;

    // Personal room for notifications & inbox updates
    socket.join(`user:${userId}`);

    // Track online presence
    if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
    onlineUsers.get(userId).add(socket.id);
    io.emit('presence:update', { userId, online: true });

    socket.on('presence:check', (targetIds = [], callback) => {
      if (typeof callback !== 'function') return;
      const result = {};
      (Array.isArray(targetIds) ? targetIds.slice(0, 50) : []).forEach((id) => {
        result[id] = onlineUsers.has(String(id));
      });
      callback(result);
    });

    socket.on('conversation:join', async (conversationId, callback) => {
      try {
        const conv = await Conversation.findById(conversationId);
        if (!canAccessConversation(conv, userId)) {
          if (typeof callback === 'function') callback({ ok: false, message: 'Not authorized' });
          return;
        }
        socket.join(`conv:${conversationId}`);
        if (typeof callback === 'function') callback({ ok: true });
      } catch {
        if (typeof callback === 'function') callback({ ok: false, message: 'Invalid conversation' });
      }
    });

    socket.on('conversation:leave', (conversationId) => {
      socket.leave(`conv:${conversationId}`);
    });

    socket.on('typing:start', async ({ conversationId }) => {
      if (!conversationId) return;
      if (socket.rooms.has(`conv:${conversationId}`)) {
        socket.to(`conv:${conversationId}`).emit('typing:update', {
          conversationId,
          userId,
          typing: true,
        });
      }
    });

    socket.on('typing:stop', ({ conversationId }) => {
      if (!conversationId) return;
      if (socket.rooms.has(`conv:${conversationId}`)) {
        socket.to(`conv:${conversationId}`).emit('typing:update', {
          conversationId,
          userId,
          typing: false,
        });
      }
    });

    socket.on('message:send', async ({ conversationId, body }, callback) => {
      try {
        const text = String(body || '').trim();
        if (!text || text.length > 2000) {
          if (typeof callback === 'function') callback({ ok: false, message: 'Message must be 1–2000 characters' });
          return;
        }

        const conversation = await Conversation.findById(conversationId);
        if (!canAccessConversation(conversation, userId)) {
          if (typeof callback === 'function') callback({ ok: false, message: 'Not authorized' });
          return;
        }

        const message = await Message.create({
          conversationId: conversation._id,
          senderId: userId,
          body: text,
          readBy: [userId],
        });

        conversation.lastMessage = message.body;
        conversation.lastMessageAt = message.createdAt;
        await conversation.save();

        const populated = await Message.findById(message._id).populate('senderId', 'name email role');
        const recipientId =
          getId(conversation.tenantId) === userId
            ? getId(conversation.landlordId)
            : getId(conversation.tenantId);

        io.to(`conv:${conversationId}`).emit('message:new', populated);
        io.to(`user:${recipientId}`).emit('inbox:updated', {
          conversationId,
          lastMessage: text,
          lastMessageAt: message.createdAt,
        });

        await createNotification({
          userId: recipientId,
          type: 'message',
          title: `New message from ${socket.user.name}`,
          body: text.slice(0, 120),
          link: `/messages?conversation=${conversationId}`,
          metadata: { conversationId, senderId: userId },
        });

        if (typeof callback === 'function') callback({ ok: true, message: populated });
      } catch (err) {
        if (typeof callback === 'function') callback({ ok: false, message: err.message });
      }
    });

    socket.on('message:read', async ({ conversationId }) => {
      try {
        const conversation = await Conversation.findById(conversationId);
        if (!canAccessConversation(conversation, userId)) return;

        await Message.updateMany(
          { conversationId, readBy: { $ne: userId } },
          { $addToSet: { readBy: userId } }
        );
        socket.to(`conv:${conversationId}`).emit('message:read', { conversationId, userId });
      } catch {
        // Silent failure for non-critical receipt update
      }
    });

    socket.on('disconnect', () => {
      const set = onlineUsers.get(userId);
      if (set) {
        set.delete(socket.id);
        if (set.size === 0) {
          onlineUsers.delete(userId);
          io.emit('presence:update', { userId, online: false });
        }
      }
    });
  });

  return io;
};
