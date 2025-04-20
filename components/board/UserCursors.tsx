'use client';

import { useEffect, useState } from 'react';
import { getSocket } from '@/lib/socket';

interface Cursor {
  userId: string;
  username: string;
  cursor: { x: number; y: number };
}

export default function UserCursors({ roomId }: { roomId: string }) {
  const [cursors, setCursors] = useState<Cursor[]>([]);

  useEffect(() => {
    const socket = getSocket();

    socket.on('cursors-update', (users) => {
      setCursors(users.filter(user => user.userId !== socket.id));
    });

    return () => {
      socket.off('cursors-update');
    };
  }, []);

  return (
    <>
      {cursors.map((user) => (
        <div
          key={user.userId}
          className="absolute pointer-events-none"
          style={{
            left: user.cursor.x,
            top: user.cursor.y,
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full">
            {user.username}
          </div>
        </div>
      ))}
    </>
  );
}
