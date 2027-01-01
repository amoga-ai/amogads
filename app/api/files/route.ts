// /api/files — GET view/download (?key=) or list (?list=1); POST get an upload link; DELETE one of your files
import { handleFileGet, handleFileList, handleUploadUrl, handleFileDelete } from '@/server/files.handler'

export const dynamic = 'force-dynamic'

export const GET = (req: Request) =>
    new URL(req.url).searchParams.has('list') ? handleFileList(req) : handleFileGet(req)
export const POST = handleUploadUrl
export const DELETE = handleFileDelete

export const runtime = 'nodejs'