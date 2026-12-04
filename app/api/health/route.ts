import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Ping database
    await prisma.$queryRaw`SELECT 1`

    return NextResponse.json({
      status: 'ok',
      service: 'PayPlus SaaS',
      timestamp: new Date().toISOString(),
      database: 'connected',
    })
  } catch (error: any) {
    return NextResponse.json(
      {
        status: 'error',
        service: 'PayPlus SaaS',
        timestamp: new Date().toISOString(),
        database: 'disconnected',
        message: error.message,
      },
      { status: 503 }
    )
  }
}
