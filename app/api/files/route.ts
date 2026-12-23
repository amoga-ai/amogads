// Views or downloads one of the user's own files from the private bucket
import { handleFileGet } from '@/server/files.handler'

export const runtime = 'nodejs'
export const GET = handleFileGet