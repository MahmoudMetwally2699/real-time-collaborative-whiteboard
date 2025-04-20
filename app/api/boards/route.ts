import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import prisma from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const board = await prisma.board.create({
      data: {
        name: 'Untitled Board',
        userId,
        data: {
          history: [],
          version: 1  // Add version for future compatibility
        }
      }
    });

    return NextResponse.json(board);
  } catch (error) {
    console.error('Error creating board:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const { userId } = auth();
    if (!userId) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const boards = await prisma.board.findMany({
      where: { userId }
    });

    return NextResponse.json(boards);
  } catch (error) {
    return new NextResponse('Internal Error', { status: 500 });
  }
}
