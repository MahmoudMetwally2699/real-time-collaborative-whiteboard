import Canvas from '@/components/board/Canvas';
import Toolbar from '@/components/board/Toolbar';
import RoomControls from '@/components/board/RoomControls';
import UserCursors from '@/components/board/UserCursors';
import LayerControls from '@/components/board/LayerControls';
import { auth } from '@clerk/nextjs';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { ObjectId } from 'bson';

async function getBoardData(boardId: string, userId: string) {
  if (boardId === 'new') {
    return { id: 'new', userId, isPublic: false };
  }

  // Validate ObjectId for existing boards
  if (!ObjectId.isValid(boardId)) {
    return null;
  }

  // Get existing board
  const board = await prisma.board.findUnique({
    where: { id: boardId }
  });

  if (!board || (board.userId !== userId && !board.isPublic)) {
    return null;
  }

  return board;
}

export default async function BoardPage({ params }: { params: { boardId: string } }) {
  const { userId } = auth();
  if (!userId) {
    redirect('/sign-in');
  }

  // Allow new board creation to pass through
  const board = await getBoardData(params.boardId, userId);
  if (!board && params.boardId !== 'new') {
    redirect('/');
  }

  return (
    <div className="h-screen w-screen relative">
      <Toolbar />
      <RoomControls />
      <Canvas />
      <UserCursors roomId={params.boardId === 'new' ? 'new' : params.boardId} />
      <LayerControls />
    </div>
  );
}
