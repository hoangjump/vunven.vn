import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { ChatZonesService } from './chat-zones.service';
import { SendMessageDto } from './dto';

/**
 * Chat Zones Gateway
 * WebSocket gateway for real-time chat
 */
@WebSocketGateway({
  namespace: '/chat',
  cors: {
    // SECURITY (H10): Restrict WebSocket CORS to known origins
    // Mobile apps (iOS/Android) don't send Origin → allow no-origin requests
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      const allowed = [
        'https://vunven.vn',
        'https://www.vunven.vn',
        'https://admin.vunven.vn',
        'https://nhanvien.vunven.vn',
        'https://events.vunven.vn',
        'http://localhost:3001',
        'http://localhost:3002',
        'http://localhost:3003',
        'http://localhost:3004',
      ];
      if (!origin || allowed.includes(origin)) callback(null, true);
      else callback(null, false);
    },
    credentials: true,
  },
})
export class ChatZonesGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatZonesGateway.name);
  private subscriber: Redis;

  // Track which rooms each socket is in
  private socketRooms: Map<string, Set<number>> = new Map();

  constructor(
    private readonly chatZonesService: ChatZonesService,
    @InjectRedis() private readonly redis: Redis,
  ) {
    // Create a separate Redis connection for subscribing
    this.subscriber = redis.duplicate();
  }

  /**
   * Initialize gateway and set up Redis subscriptions
   */
  afterInit() {
    this.logger.log('Chat Zones Gateway initialized');

    // Subscribe to Redis channels for real-time updates
    this.subscriber.psubscribe('chat_room:*');

    this.subscriber.on('pmessage', (pattern, channel, message) => {
      this.handleRedisMessage(channel, message);
    });
  }

  /**
   * Handle Redis pub/sub messages
   */
  private handleRedisMessage(channel: string, message: string) {
    try {
      const data = JSON.parse(message);
      const parts = channel.split(':');

      if (parts.length >= 2) {
        const roomId = parts[1];

        if (channel === `chat_room:${roomId}`) {
          // New message
          this.server.to(`room:${roomId}`).emit('newMessage', data);
        } else if (channel.endsWith(':user_joined')) {
          this.server.to(`room:${roomId}`).emit('userJoined', data);
        } else if (channel.endsWith(':user_left')) {
          this.server.to(`room:${roomId}`).emit('userLeft', data);
        }
      }
    } catch (error) {
      this.logger.error(`Error handling Redis message: ${error.message}`);
    }
  }

  /**
   * Handle client connection
   */
  async handleConnection(client: Socket) {
    const token = client.handshake?.query?.token as string;

    if (!token) {
      this.logger.warn(
        `Client ${client.id} connected without token, disconnecting`,
      );
      client.emit('error', { message: 'Authentication required' });
      client.disconnect();
      return;
    }

    const user = await this.chatZonesService.validateToken(token);
    if (!user) {
      this.logger.warn(`Client ${client.id} has invalid token, disconnecting`);
      client.emit('error', { message: 'Invalid token' });
      client.disconnect();
      return;
    }

    client.data.user = user;
    this.socketRooms.set(client.id, new Set());

    this.logger.log(`Client ${client.id} connected as user ${user.userId}`);

    // Send list of available rooms
    const rooms = await this.chatZonesService.getAllRooms();
    client.emit('roomList', rooms);
  }

  /**
   * Handle client disconnection
   */
  async handleDisconnect(client: Socket) {
    const userId = client.data.user?.userId;
    const rooms = this.socketRooms.get(client.id);

    if (userId && rooms) {
      // Leave all rooms
      for (const roomId of rooms) {
        await this.chatZonesService.userLeaveRoom(roomId, userId);
      }
    }

    this.socketRooms.delete(client.id);
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  /**
   * Join a chat room
   */
  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: number },
  ) {
    const user = client.data.user;
    if (!user) {
      return { event: 'error', data: { message: 'Unauthorized' } };
    }

    try {
      // Verify room exists
      await this.chatZonesService.getRoomById(data.roomId);

      // Join socket room
      const roomName = `room:${data.roomId}`;
      client.join(roomName);

      // Track room membership
      const rooms = this.socketRooms.get(client.id) || new Set();
      rooms.add(data.roomId);
      this.socketRooms.set(client.id, rooms);

      // Mark user as online in Redis
      await this.chatZonesService.userJoinRoom(data.roomId, user.userId);

      // Broadcast to others in room
      client
        .to(roomName)
        .emit('userJoined', { userId: user.userId, roomId: data.roomId });

      // Get recent messages + transform to flat format (same as REST)
      const rawMessages = await this.chatZonesService.getMessageHistory(
        data.roomId,
        { limit: 50 },
      );
      const messages = rawMessages.map((msg) => ({
        id: msg.id,
        roomId: msg.roomId,
        userId: msg.userId,
        userName: msg.user?.fullName || 'Anonymous',
        userRole: msg.user?.role || 'user',
        userAvatar: msg.user?.avatar || null,
        content: msg.content,
        imageUrl: msg.imageUrl,
        createdAt: msg.createdAt,
      }));
      const onlineCount = await this.chatZonesService.getOnlineCount(
        data.roomId,
      );

      this.logger.debug(`User ${user.userId} joined room ${data.roomId}`);

      return {
        event: 'roomJoined',
        data: {
          roomId: data.roomId,
          messages,
          onlineCount,
        },
      };
    } catch (error) {
      return { event: 'error', data: { message: error.message } };
    }
  }

  /**
   * Leave a chat room
   */
  @SubscribeMessage('leaveRoom')
  async handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: number },
  ) {
    const user = client.data.user;
    if (!user) {
      return { event: 'error', data: { message: 'Unauthorized' } };
    }

    const roomName = `room:${data.roomId}`;
    client.leave(roomName);

    // Track room membership
    const rooms = this.socketRooms.get(client.id);
    if (rooms) {
      rooms.delete(data.roomId);
    }

    // Mark user as offline in Redis
    await this.chatZonesService.userLeaveRoom(data.roomId, user.userId);

    // Broadcast to others in room
    client
      .to(roomName)
      .emit('userLeft', { userId: user.userId, roomId: data.roomId });

    this.logger.debug(`User ${user.userId} left room ${data.roomId}`);

    return { event: 'leftRoom', data: { roomId: data.roomId } };
  }

  /**
   * Send a message
   */
  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: { roomId: number; content?: string; imageUrl?: string },
  ) {
    const user = client.data.user;
    if (!user) {
      return { event: 'error', data: { message: 'Unauthorized' } };
    }

    // Check if user is in the room
    const rooms = this.socketRooms.get(client.id);
    if (!rooms || !rooms.has(data.roomId)) {
      return { event: 'error', data: { message: 'Must join room first' } };
    }

    // Validate: must have content or image
    if (!data.content && !data.imageUrl) {
      return {
        event: 'error',
        data: { message: 'Message must have content or image' },
      };
    }

    // SECURITY (M12): Validate message length in WebSocket (bypasses REST DTO validation)
    if (data.content && data.content.length > 2000) {
      return {
        event: 'error',
        data: { message: 'Message too long (max 2000 characters)' },
      };
    }
    if (
      data.imageUrl &&
      (data.imageUrl.length > 2000 || !/^https?:\/\//i.test(data.imageUrl))
    ) {
      return { event: 'error', data: { message: 'Invalid image URL' } };
    }

    try {
      const message = await this.chatZonesService.createMessage(user.userId, {
        roomId: data.roomId,
        content: data.content,
        imageUrl: data.imageUrl,
      });

      this.logger.debug(
        `User ${user.userId} sent message in room ${data.roomId}`,
      );

      // Transform to flat format (same as REST + Redis broadcast)
      return {
        event: 'messageSent',
        data: {
          id: message.id,
          roomId: message.roomId,
          userId: message.userId,
          userName: message.user?.fullName || 'Anonymous',
          userRole: message.user?.role || 'user',
          userAvatar: message.user?.avatar || null,
          content: message.content,
          imageUrl: message.imageUrl,
          createdAt: message.createdAt,
        },
      };
    } catch (error) {
      return { event: 'error', data: { message: error.message } };
    }
  }

  /**
   * Get online users in a room
   */
  @SubscribeMessage('getOnlineUsers')
  async handleGetOnlineUsers(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: number },
  ) {
    try {
      const userIds = await this.chatZonesService.getOnlineUsers(data.roomId);
      const count = await this.chatZonesService.getOnlineCount(data.roomId);

      return {
        event: 'onlineUsers',
        data: { roomId: data.roomId, userIds, count },
      };
    } catch (error) {
      return { event: 'error', data: { message: error.message } };
    }
  }

  /**
   * Typing indicator - start
   */
  @SubscribeMessage('startTyping')
  handleStartTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: number },
  ) {
    const user = client.data.user;
    if (!user) return;

    client.to(`room:${data.roomId}`).emit('userTyping', {
      userId: user.userId,
      roomId: data.roomId,
      isTyping: true,
    });
  }

  /**
   * Typing indicator - stop
   */
  @SubscribeMessage('stopTyping')
  handleStopTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { roomId: number },
  ) {
    const user = client.data.user;
    if (!user) return;

    client.to(`room:${data.roomId}`).emit('userTyping', {
      userId: user.userId,
      roomId: data.roomId,
      isTyping: false,
    });
  }
}
