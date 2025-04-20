import { auth } from '@clerk/nextjs'
import Link from 'next/link'

export default async function Home() {
  const { userId } = auth()

  return (
    <main className="flex min-h-screen flex-col items-center justify-between p-24">
      <div className="z-10 max-w-5xl w-full items-center justify-between text-sm">
        <h1 className="text-4xl font-bold mb-8">Real-Time Collaborative Whiteboard</h1>
        {userId ? (
          <Link href="/board/new" className="bg-blue-500 text-white px-4 py-2 rounded">
            Create New Board
          </Link>
        ) : (
          <Link href="/sign-in" className="bg-blue-500 text-white px-4 py-2 rounded">
            Sign In to Start
          </Link>
        )}
      </div>
    </main>
  )
}
