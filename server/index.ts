import { Server } from 'socket.io';
import { createServer } from 'http';
import { PrismaClient } from '@prisma/client';

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

const prisma = new PrismaClient();

interface RoomUser {
  userId: string;
  username: string;
  cursor: { x: number; y: number };
}

const rooms = new Map<string, Set<RoomUser>>();

io.on('connection', (socket) => {
  socket.on('join-room', async ({ roomId, userId, username }) => {
    socket.join(roomId);
    const user: RoomUser = { userId, username, cursor: { x: 0, y: 0 } };

    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Set());
    }
    rooms.get(roomId)?.add(user);

    io.to(roomId).emit('user-joined', Array.from(rooms.get(roomId) || []));
  });

  socket.on('draw', ({ roomId, imageData }) => {
    socket.to(roomId).emit('draw', imageData);
  });

  socket.on('cursor-move', ({ roomId, userId, cursor }) => {
    const roomUsers = rooms.get(roomId);
    if (roomUsers) {
      const user = Array.from(roomUsers).find(u => u.userId === userId);
      if (user) {
        user.cursor = cursor;
        io.to(roomId).emit('cursors-update', Array.from(roomUsers));
      }
    }
  });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`WebSocket server running on port ${PORT}`);
});
