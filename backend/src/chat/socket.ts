import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { z } from 'zod';

import { isAllowedOrigin } from '../config/cors.js';
import { AppError } from '../errors/AppError.js';
import type { Infra } from '../modules/types.js';
import { access, canWrite, requireVerifiedChat, send, sendSchema } from './service.js';

const credentials = z.strictObject({ offerId: z.uuid(), token: z.string().min(1).max(4096) });
type Ack = (payload: { ok: boolean; id?: string; error?: string }) => void;

// Os eventos sinalizam mudanças. O conteúdo privado só sai via REST com sessão e aceite revalidados.
export function attachChat(server: HttpServer, { auth, env, prisma }: Infra) {
  const io = new Server(server, {
    transports: ['websocket'],
    maxHttpBufferSize: 8192,
    connectTimeout: 8000,
    allowRequest(req, done) {
      const origin = req.headers.origin;
      done(null, !!origin && isAllowedOrigin(origin, env));
    },
  });

  io.use(async (socket, next) => {
    try {
      const { offerId, token } = credentials.parse(socket.handshake.auth);
      const { id: userId } = await auth.authenticate(token);
      await requireVerifiedChat(prisma, userId, env.NODE_ENV);
      await access(prisma, userId, offerId);
      socket.data = { userId, offerId };
      next();
    } catch {
      next(new Error('Acesso ao chat indisponível.'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, offerId } = socket.data as { userId: string; offerId: string };
    const room = 'offer:' + offerId;
    const userRoom = 'user:' + userId;
    if ((io.sockets.adapter.rooms.get(userRoom)?.size ?? 0) >= 5) {
      socket.disconnect(true);
      return;
    }
    socket.join([room, userRoom]);
    const authenticate = async () => {
      await auth.authenticate(socket.handshake.auth.token);
      await requireVerifiedChat(prisma, userId, env.NODE_ENV);
    };
    const session = setInterval(() => {
      authenticate().catch(() => socket.disconnect(true));
    }, 60_000);
    socket.on('disconnect', () => clearInterval(session));

    let windowStart = Date.now();
    let packets = 0;
    let lastTyping = 0;

    socket.use(async (_packet, next) => {
      if (Date.now() - windowStart > 10_000) { windowStart = Date.now(); packets = 0; }
      if (++packets > 40) return void socket.disconnect(true);
      try {
        await authenticate();
        next();
      } catch {
        socket.disconnect(true);
      }
    });

    socket.on('typing', async () => {
      if (Date.now() - lastTyping < 1200) return;
      lastTyping = Date.now();
      try {
        await canWrite(prisma, userId, offerId);
        socket.to(room).except(userRoom).emit('typing');
      } catch {
        // Não divulga atividade em conversas encerradas ou bloqueadas.
      }
    });

    socket.on('read', async (input: unknown, ack?: Ack) => {
      if (typeof ack !== 'function') return;
      try {
        const id = z.uuid().parse(input);
        await access(prisma, userId, offerId);
        const message = await prisma.chatMessage.findUnique({ where: { id, offerId } });
        if (!message) return ack({ ok: false });
        const result = await prisma.chatMessage.updateMany({
          where: {
            offerId, readAt: null, senderId: { not: userId },
            OR: [
              { createdAt: { lt: message.createdAt } },
              { createdAt: message.createdAt, id: { lte: id } },
            ],
          },
          data: { readAt: new Date() },
        });
        if (result.count) socket.to(room).emit('changed');
        ack({ ok: true });
      } catch {
        ack({ ok: false });
      }
    });

    socket.on('send', async (input: unknown, ack?: Ack) => {
      if (typeof ack !== 'function') return;
      const parsed = sendSchema.safeParse(input);
      if (!parsed.success) return ack({ ok: false, error: 'Use até 1.000 caracteres e evite palavrões.' });
      try {
        const id = await send(prisma, userId, offerId, parsed.data);
        ack({ ok: true, id });
        io.to(room).emit('changed');
      } catch (err) {
        const error = err instanceof AppError ? err.message : 'Falha ao enviar. Tente novamente.';
        ack({ ok: false, error });
      }
    });
  });

  return io;
}
