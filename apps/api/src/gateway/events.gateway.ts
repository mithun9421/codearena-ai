import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import {
  WsEvent,
  WsSubmissionUpdate,
  WsLeaderboardUpdate,
  WsContestTimer,
} from '@codearena/shared-types';

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(EventsGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers.authorization?.replace('Bearer ', '');

      if (token) {
        const payload = this.jwtService.verify(token, {
          secret: this.config.get('JWT_SECRET'),
        });
        client.data.userId = payload.sub;
        client.join(`user:${payload.sub}`);
        this.logger.debug(`Client connected: ${client.id} (user: ${payload.sub})`);
      }
    } catch {
      this.logger.debug(`Client connected without auth: ${client.id}`);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join:contest')
  handleJoinContest(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { contestId: string },
  ) {
    client.join(`contest:${data.contestId}`);
    return { success: true };
  }

  @SubscribeMessage('leave:contest')
  handleLeaveContest(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { contestId: string },
  ) {
    client.leave(`contest:${data.contestId}`);
    return { success: true };
  }

  // Called by submission result processor
  emitSubmissionUpdate(userId: string, update: WsSubmissionUpdate) {
    this.server.to(`user:${userId}`).emit(WsEvent.SUBMISSION_UPDATE, update);
  }

  emitLeaderboardUpdate(contestId: string, update: WsLeaderboardUpdate) {
    this.server.to(`contest:${contestId}`).emit(WsEvent.LEADERBOARD_UPDATE, update);
  }

  emitContestTimer(contestId: string, update: WsContestTimer) {
    this.server.to(`contest:${contestId}`).emit(WsEvent.CONTEST_TIMER, update);
  }

  emitContestStarted(contestId: string) {
    this.server.to(`contest:${contestId}`).emit(WsEvent.CONTEST_STARTED, { contestId });
  }

  emitContestEnded(contestId: string) {
    this.server.to(`contest:${contestId}`).emit(WsEvent.CONTEST_ENDED, { contestId });
  }
}
