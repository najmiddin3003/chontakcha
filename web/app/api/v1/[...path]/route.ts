import { handleApi } from '@/lib/api'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

type Ctx = { params: Promise<{ path: string[] }> }

export const GET = async (req: Request, { params }: Ctx) => handleApi('GET', (await params).path, req)
export const POST = async (req: Request, { params }: Ctx) => handleApi('POST', (await params).path, req)
