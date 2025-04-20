import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import prisma from '@/lib/prisma';
import { ObjectId } from 'bson';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb'
    }
  }
};

export async function GET(req: Request, { params }: { params: { boardId: string } }) {
  try {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!ObjectId.isValid(params.boardId)) {
      return NextResponse.json({ error: 'Invalid board ID' }, { status: 400 });
    }

    const board = await prisma.board.findUnique({
      where: {
        id: params.boardId,
        userId // Ensure user owns the board
      }
    });

    if (!board) {
      return NextResponse.json({ error: 'Board not found' }, { status: 404 });
    }

    return NextResponse.json(board);
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// export async function PUT(req: Request, { params }: { params: { boardId: string } }) {
//   try {
//     const { userId } = auth();
//     if (!userId) {
//       return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
//     }

//     if (!ObjectId.isValid(params.boardId)) {
//       return NextResponse.json({ error: 'Invalid board ID' }, { status: 400 });
//     }

//     const body = await req.json();
//     console.log('PUT: Received data:', JSON.stringify({
//       historyLength: body.data?.history?.length || 0,
//       firstItemSize: body.data?.history?.[0]?.data?.length || 0
//     }));

//     if (!body.data?.history || !Array.isArray(body.data.history)) {
//       return NextResponse.json({
//         error: 'Invalid data format',
//         details: 'Data must contain a history array'
//       }, { status: 400 });
//     }

//     // Get current board state
//     const board = await prisma.board.findUnique({
//       where: {
//         id: params.boardId,
//         userId
//       }
//     });

//     if (!board) {
//       return NextResponse.json({ error: 'Board not found or unauthorized' }, { status: 404 });
//     }

//     // Process and validate new history entries
//     const newHistory = body.data.history.map((item: any) => {
//       if (!item.data || !item.width || !item.height) {
//         throw new Error('Invalid history item structure');
//       }
//       return {
//         data: Array.from(item.data),
//         width: item.width,
//         height: item.height,
//         timestamp: item.timestamp || Date.now()
//       };
//     });

//     // Get existing history or initialize empty array
//     const existingHistory = Array.isArray((board.data as any)?.history) ?
//       (board.data as any).history : [];

//     console.log('PUT: Existing history length:', existingHistory.length);

//     // Merge histories, newest first
//     const mergedHistory = [
//       ...newHistory,
//       ...existingHistory
//     ].slice(0, 50); // Keep last 50 states

//     console.log('PUT: Merged history length:', mergedHistory.length);

//     // Update the board with correct structure
//     const updatedBoard = await prisma.board.update({
//       where: { id: params.boardId },
//       data: {
//         data: {
//           history: mergedHistory,
//           version: ((board.data as any)?.version || 1)
//         },
//         updatedAt: new Date()
//       }
//     });

//     console.log('PUT: Updated board history length:',
//       (updatedBoard.data as any)?.history?.length || 0);

//     return NextResponse.json(updatedBoard);
//   } catch (error) {
//     console.error('PUT error:', error);
//     return NextResponse.json({
//       error: 'Internal Server Error',
//       details: error instanceof Error ? error.message : String(error)
//     }, { status: 500 });
//   }
// }
export async function PUT(req: Request, { params }: { params: { boardId: string } }) {
    try {
      const { userId } = auth();
      if (!userId) {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
      }

      if (!ObjectId.isValid(params.boardId)) {
        return NextResponse.json({ error: 'Invalid board ID' }, { status: 400 });
      }

      const body = await req.json();
      console.log('PUT: Received data:', JSON.stringify({
        historyLength: body.data?.history?.length || 0,
        firstItemSize: body.data?.history?.[0]?.data?.length || 0
      }));

      if (!body.data?.history || !Array.isArray(body.data.history)) {
        return NextResponse.json({
          error: 'Invalid data format',
          details: 'Data must contain a history array'
        }, { status: 400 });
      }

      // Get current board state
      const board = await prisma.board.findUnique({
        where: {
          id: params.boardId,
          userId
        }
      });

      if (!board) {
        return NextResponse.json({ error: 'Board not found or unauthorized' }, { status: 404 });
      }

      // Process and validate new history entries
      const newHistory = body.data.history.map((item: any) => {
        if (!item.data || !item.width || !item.height) {
          throw new Error('Invalid history item structure');
        }
        return {
          data: Array.from(item.data),
          width: item.width,
          height: item.height,
          timestamp: item.timestamp || Date.now()
        };
      });

      // Log the actual board data structure for debugging
      console.log('PUT: Board data structure:', JSON.stringify({
        hasData: !!board.data,
        dataType: typeof board.data,
        historyExists: !!(board.data && (board.data as any)?.history),
        historyType: board.data ? typeof (board.data as any)?.history : 'undefined'
      }));

      // Get existing history or initialize empty array - more robust check
      let existingHistory = [];
      try {
        if (board.data &&
            typeof board.data === 'object' &&
            (board.data as any)?.history &&
            Array.isArray((board.data as any).history)) {
          existingHistory = (board.data as any).history;
        }
      } catch (e) {
        console.error('Error parsing existing history:', e);
      }

      console.log('PUT: Existing history length:', existingHistory.length);

      // Merge histories, newest first
      const mergedHistory = [
        ...newHistory,
        ...existingHistory
      ].slice(0, 50); // Keep last 50 states

      console.log('PUT: Merged history length:', mergedHistory.length);

      // Update the board with correct structure, forcing the data field to be an object
      const updatedData = {
        history: mergedHistory,
        version: ((board.data as any)?.version || 1)
      };

      console.log('PUT: Updating with structure:', JSON.stringify({
        historyLength: updatedData.history.length,
        version: updatedData.version
      }));

      // Update the board with correct structure
      const updatedBoard = await prisma.board.update({
        where: { id: params.boardId },
        data: {
          data: updatedData,
          updatedAt: new Date()
        }
      });

      // Verify the updated data
      console.log('PUT: Updated board data:', JSON.stringify({
        hasData: !!updatedBoard.data,
        historyLength: (updatedBoard.data as any)?.history?.length || 0
      }));

      return NextResponse.json(updatedBoard);
    } catch (error) {
      console.error('PUT error:', error);
      return NextResponse.json({
        error: 'Internal Server Error',
        details: error instanceof Error ? error.message : String(error)
      }, { status: 500 });
    }
  }
