// Chat attachment upload: gets a short-lived link from /api/files (area "chat") and uploads straight to MinIO with progress
import { getChatFileCategory } from '@/features/chattemplate/chat/services/chat-storage.service'

export interface UploadProgressCallback {
  (progress: number): void
}

/**
 * Uploads a chat attachment to the sender's MinIO chat folder and resolves with its view URL (/api/files?key=...).
 * The server decides the owner from the login session; the email arguments are kept only for caller compatibility.
 * Receivers can open the file because they own a chat message that links to it.
 */
export function uploadAttachment(
  file: File,
  _senderEmailOrOptions?: string | { senderEmail?: string; receiverEmail?: string },
  _receiverEmailParam?: string,
  onProgress?: UploadProgressCallback
): { xhr: XMLHttpRequest; promise: Promise<string> } {
  const xhr = new XMLHttpRequest()
  let cancelled = false
  const abort = xhr.abort.bind(xhr)
  xhr.abort = () => {
    cancelled = true
    abort()
  }

  const promise = (async () => {
    const category = getChatFileCategory(file) || 'Other'
    const contentType = file.type || 'application/octet-stream'

    // 1. Ask our server for an upload link into the sender's chat folder
    const res = await fetch('/api/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ area: 'chat', folder: category, fileName: file.name, contentType, size: file.size }),
    })
    const link = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(link.error || `Upload not allowed (${res.status})`)
    if (cancelled) throw new Error('Upload aborted')

    // 2. Upload the file straight to MinIO, reporting progress
    await new Promise<void>((resolve, reject) => {
      xhr.open('PUT', link.uploadUrl, true)
      xhr.setRequestHeader('Content-Type', link.contentType || contentType)
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) onProgress(Math.round((event.loaded / event.total) * 100))
      }
      xhr.onload = () =>
        xhr.status >= 200 && xhr.status < 300
          ? resolve()
          : reject(new Error(`Storage upload failed (${xhr.status})`))
      xhr.onerror = () => reject(new Error('Network error during upload'))
      xhr.onabort = () => reject(new Error('Upload aborted'))
      xhr.send(file)
    })

    return link.viewUrl as string
  })()

  return { xhr, promise }
}