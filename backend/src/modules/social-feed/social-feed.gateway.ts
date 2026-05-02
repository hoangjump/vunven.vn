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
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { SocialFeedService } from './social-feed.service';
import { CreateCommentDto } from './dto';

/**
 * Social Feed Gateway
 * WebSocket gateway for real-time social feed updates
 */
@WebSocketGateway({
  namespace: '/social-feed',
  cors: {
    // Allow mobile apps (no Origin header) + known web origins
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
export class SocialFeedGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(SocialFeedGateway.name);
  private subscriber: Redis;

  constructor(
    private readonly socialFeedService: SocialFeedService,
    private readonly jwtService: JwtService,
    @InjectRedis() private readonly redis: Redis,
  ) {
    // Create a separate Redis connection for subscribing
    this.subscriber = redis.duplicate();
  }

  /**
   * Initialize gateway and set up Redis subscriptions
   */
  afterInit() {
    this.logger.log('Social Feed Gateway initialized');

    // Subscribe to Redis channels for real-time updates
    this.subscriber.psubscribe('post:*', 'feed:*');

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

      if (channel.startsWith('post:') && channel.endsWith(':new_comment')) {
        const postId = channel.split(':')[1];
        this.server.to(`post:${postId}`).emit('newComment', data);
      } else if (
        channel.startsWith('post:') &&
        channel.endsWith(':like_updated')
      ) {
        const postId = channel.split(':')[1];
        this.server.to(`post:${postId}`).emit('likeUpdated', data);
      } else if (
        channel.startsWith('post:') &&
        channel.endsWith(':poll_vote')
      ) {
        const postId = channel.split(':')[1];
        this.server.to(`post:${postId}`).emit('pollVote', data);
      } else if (
        channel.startsWith('post:') &&
        channel.endsWith(':comment_deleted')
      ) {
        const postId = channel.split(':')[1];
        this.server.to(`post:${postId}`).emit('commentDeleted', data);
      } else if (channel === 'feed:new_post') {
        this.server.to('feed').emit('newPost', data);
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
      this.logger.warn(`Client ${client.id} connected without token`);
      // Allow connection but mark as unauthenticated
      client.data.authenticated = false;
      return;
    }

    try {
      // Validate token using injected JwtService
      const payload = this.jwtService.verify(token);

      client.data.user = { userId: payload.sub };
      client.data.authenticated = true;

      this.logger.log(
        `Client ${client.id} authenticated as user ${payload.sub}`,
      );
    } catch (error) {
      this.logger.warn(`Client ${client.id} has invalid token`);
      client.data.authenticated = false;
    }
  }

  /**
   * Handle client disconnection
   */
  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  /**
   * Subscribe to feed updates
   */
  @SubscribeMessage('subscribeFeed')
  handleSubscribeFeed(@ConnectedSocket() client: Socket) {
    client.join('feed');
    this.logger.debug(`Client ${client.id} subscribed to feed`);
    return { event: 'subscribed', data: { channel: 'feed' } };
  }

  /**
   * Unsubscribe from feed updates
   */
  @SubscribeMessage('unsubscribeFeed')
  handleUnsubscribeFeed(@ConnectedSocket() client: Socket) {
    client.leave('feed');
    this.logger.debug(`Client ${client.id} unsubscribed from feed`);
    return { event: 'unsubscribed', data: { channel: 'feed' } };
  }

  /**
   * Subscribe to a specific post (for comments, likes)
   */
  @SubscribeMessage('subscribePost')
  handleSubscribePost(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { postId: number },
  ) {
    const room = `post:${data.postId}`;
    client.join(room);
    this.logger.debug(`Client ${client.id} subscribed to post ${data.postId}`);
    return { event: 'subscribed', data: { channel: room } };
  }

  /**
   * Unsubscribe from a specific post
   */
  @SubscribeMessage('unsubscribePost')
  handleUnsubscribePost(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { postId: number },
  ) {
    const room = `post:${data.postId}`;
    client.leave(room);
    this.logger.debug(
      `Client ${client.id} unsubscribed from post ${data.postId}`,
    );
    return { event: 'unsubscribed', data: { channel: room } };
  }

  /**
   * Real-time comment creation via WebSocket
   */
  @SubscribeMessage('createComment')
  async handleCreateComment(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { postId: number; content: string; parentId?: number },
  ) {
    if (!client.data.authenticated || !client.data.user) {
      return { event: 'error', data: { message: 'Unauthorized' } };
    }
    if (data.content && data.content.length > 2000) {
      return {
        event: 'error',
        data: { message: 'Comment too long (max 2000 characters)' },
      };
    }

    try {
      const comment = await this.socialFeedService.createComment(
        data.postId,
        client.data.user.userId,
        { content: data.content, parentId: data.parentId },
      );
      return { event: 'commentCreated', data: comment };
    } catch (error) {
      return { event: 'error', data: { message: error.message } };
    }
  }

  /**
   * Real-time like toggle via WebSocket
   */
  @SubscribeMessage('toggleLike')
  async handleToggleLike(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { postId: number },
  ) {
    if (!client.data.authenticated || !client.data.user) {
      return { event: 'error', data: { message: 'Unauthorized' } };
    }

    try {
      const result = await this.socialFeedService.toggleLike(
        data.postId,
        client.data.user.userId,
      );
      return { event: 'likeToggled', data: result };
    } catch (error) {
      return { event: 'error', data: { message: error.message } };
    }
  }
}
