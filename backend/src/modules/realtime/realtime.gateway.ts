import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/realtime',
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        this.logger.warn(`Socket connection rejected: No auth token provided [ID: ${client.id}]`);
        client.disconnect();
        return;
      }

      const secret = this.configService.get<string>('jwt.accessSecret');
      const payload = await this.jwtService.verifyAsync(token, { secret });

      (client as any).user = payload;

      // Join user specific private room
      const userRoom = `user:${payload.sub}`;
      client.join(userRoom);

      // Join organization specific room if applicable
      if (payload.organizationId) {
        const orgRoom = `org:${payload.organizationId}`;
        client.join(orgRoom);
      }

      this.logger.log(`⚡ Socket client connected: ${client.id} (User: ${payload.sub})`);
    } catch (err) {
      this.logger.warn(`Socket auth failed: ${err.message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Socket disconnected: ${client.id}`);
  }

  @SubscribeMessage('course:join')
  handleJoinCourse(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { courseId: string },
  ) {
    if (data?.courseId) {
      const room = `course:${data.courseId}`;
      client.join(room);
      return { status: 'joined', room };
    }
  }

  @SubscribeMessage('course:leave')
  handleLeaveCourse(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { courseId: string },
  ) {
    if (data?.courseId) {
      const room = `course:${data.courseId}`;
      client.leave(room);
      return { status: 'left', room };
    }
  }

  sendNotificationToUser(userId: string, notification: any) {
    this.server.to(`user:${userId}`).emit('notification:new', notification);
  }

  broadcastToCourse(courseId: string, event: string, payload: any) {
    this.server.to(`course:${courseId}`).emit(event, payload);
  }

  broadcastToOrganization(organizationId: string, event: string, payload: any) {
    this.server.to(`org:${organizationId}`).emit(event, payload);
  }
}
