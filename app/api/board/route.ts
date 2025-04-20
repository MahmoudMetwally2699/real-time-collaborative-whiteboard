import { NextResponse } from 'next/server'
import clientPromise from '@/lib/db'
import { auth } from '@clerk/nextjs'

export async function POST(req: Request) {
  try {
    const { userId } = auth()
    if (!userId) {
      return new NextResponse('Unauthorized', { status: 401 })
    }

    const client = await clientPromise
    const db = client.db('whiteboard')
    const { name, isPublic } = await req.json()

    const board = await db.collection('boards').insertOne({
      name,
      isPublic,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      data: {},
      roomCode: Math.random().toString(36).substring(7),
      members: [userId]
    })

    return NextResponse.json(board)
  } catch (error) {
    return new NextResponse('Internal Error', { status: 500 })
  }
}

export async function GET(req: Request) {
  try {
    const { userId } = auth()
    if (!userId) {
      return new NextResponse('Unauthorized', { status: 401 })
    }

    const client = await clientPromise
    const db = client.db('whiteboard')

    const boards = await db.collection('boards')
      .find({ members: userId })
      .toArray()

    return NextResponse.json(boards)
  } catch (error) {
    return new NextResponse('Internal Error', { status: 500 })
  }
}
