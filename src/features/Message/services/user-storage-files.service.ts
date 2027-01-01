// Files service: lists and uploads the signed-in user's files through /api/files (MinIO); the server decides whose files
import {
  normalizeContactEmail,
  getChatFileCategory,
  ChatFileCategory,
} from '@/features/chattemplate/chat/services/chat-storage.service'

export interface StorageFileItem {
  id: string // MinIO key (or voucher id)
  key?: string // MinIO key, used for delete
  fileName: string
  fileUrl: string
  fileSize?: number
  updatedAt?: string
  category: ChatFileCategory
  section: string // e.g. 'Chat'
  folderPath: string // e.g. 'Chat/john@company.com/Images'
  senderName?: string
  senderAvatar?: string
  version?: string // File version e.g. 'v1.0'
  editedJson?: any
}

export interface UserFolder {
  id: string
  name: string
  path: string
  section: string
  category?: ChatFileCategory
  fileCount: number
  parentId?: string | null
  level: number // 0 root, 1 user, 2 category
}

export const DEFAULT_USER_FOLDERS: UserFolder[] = [
  { id: 'Chat', name: 'Chat', path: 'Chat', section: 'Chat', fileCount: 0, level: 0 },
  { id: 'user-email', name: 'My files', path: 'Chat/user', section: 'Chat', parentId: 'Chat', fileCount: 0, level: 1 },
]

export type FileArea = 'files' | 'chat' | 'email'

type ListedFile = { key: string; name: string; size: number; updatedAt: string | null; url: string }

const categoryOf = (name: string): ChatFileCategory => getChatFileCategory({ name }) || 'Other'

// Builds a list item the same way for uploads and listings
export function toStorageItem(f: { key: string; name: string; url: string; size?: number; updatedAt?: string | null }, displayEmail: string): StorageFileItem {
  const category = categoryOf(f.name)
  return {
    id: f.key,
    key: f.key,
    fileName: f.name,
    fileUrl: f.url,
    fileSize: f.size,
    updatedAt: f.updatedAt ?? new Date().toISOString(),
    category,
    section: 'Chat',
    folderPath: `Chat/${displayEmail}/${category}`,
    version: 'v1.0',
  }
}

// Uploads one file to the signed-in user's MinIO folder via a short-lived server link
export async function uploadUserFile(
  file: Blob & { name?: string },
  opts: { area?: FileArea; folder?: string; fileName?: string } = {}
): Promise<{ key: string; url: string }> {
  const fileName = opts.fileName || file.name || 'file'
  const res = await fetch('/api/files', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      area: opts.area ?? 'files',
      folder: opts.folder ?? '',
      fileName,
      contentType: file.type || 'application/octet-stream',
      size: file.size,
    }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || `Upload not allowed (${res.status})`)

  const put = await fetch(body.uploadUrl, { method: 'PUT', headers: { 'Content-Type': body.contentType }, body: file })
  if (!put.ok) throw new Error(`Upload failed (${put.status})`)
  return { key: body.key, url: body.viewUrl }
}

// Deletes one of the signed-in user's files
export async function deleteUserFile(key: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/files?key=${encodeURIComponent(key)}`, { method: 'DELETE' })
    return res.ok
  } catch (err) {
    console.error('[files] delete failed:', err)
    return false
  }
}

/**
 * Lists the signed-in user's files and builds the explorer tree: Chat -> {user} -> {category}.
 * userEmail is only used as the folder label; the server decides whose files are returned.
 */
export async function getUserStorageFilesAndFolders(userEmail?: string | null): Promise<{
  files: StorageFileItem[]
  folders: UserFolder[]
}> {
  const displayEmail = normalizeContactEmail(userEmail)?.toLowerCase() || 'My files'
  const filesMap = new Map<string, StorageFileItem>()

  // 1. Files from MinIO (all the user's areas: files, chat, email)
  try {
    const res = await fetch('/api/files?list=1', { cache: 'no-store' })
    if (res.ok) {
      const { files } = (await res.json()) as { files: ListedFile[] }
      for (const f of files) filesMap.set(f.key, toStorageItem(f, displayEmail))
    } else {
      console.warn('[getUserStorageFilesAndFolders] list failed:', res.status)
    }
  } catch (err) {
    console.warn('[getUserStorageFilesAndFolders] list error:', err)
  }

  // 2. Merge with Database Vouchers API (/api/vouchers) for complete file coverage
  try {
    const res = await fetch('/api/vouchers')
    if (res.ok) {
      const json = await res.json()
      if (json.data && Array.isArray(json.data)) {
        for (const v of json.data) {
          const url = v.edited_file_url || v.original_file_url
          const name = v.file_name || 'Voucher Document'
          if (!url) continue

          const category = getChatFileCategory({ name })
          const realUuid = v.id || `vch-${Date.now()}`
          const key = `voucher-${v.id}-${name}`

          if (!filesMap.has(key)) {
            filesMap.set(key, {
              id: realUuid,
              fileName: name,
              fileUrl: url,
              updatedAt: v.created_at,
              category,
              section: 'Chat',
              folderPath: `Chat/${displayEmail}/${category}`,
              senderName: v.vendor_name || v.user_name || 'System User',
              version: v.version ? `v${v.version}` : 'v1.0',
              editedJson: v.edited_json || null,
            })
          }
        }
      }
    }
  } catch (err) {
    console.warn('[getUserStorageFilesAndFolders] Database vouchers fetch warning:', err)
  }

  const allFiles = Array.from(filesMap.values()).sort(
    (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
  )

  // 3. Compute file counts for categories
  const categoryCounts: Record<ChatFileCategory, number> = {
    Images: 0,
    Pdf: 0,
    Doc: 0,
    Xls: 0,
    Videos: 0,
    Ppt: 0,
    Txt: 0,
    Csv: 0,
    Zip: 0,
    Other: 0,
  }

  for (const f of allFiles) {
    if (categoryCounts[f.category] !== undefined) {
      categoryCounts[f.category]++
    }
  }

  // 4. Build File Explorer Nested Tree:
  const userFolderId = `user-${displayEmail}`

  const folders: UserFolder[] = [
    {
      id: 'Chat',
      name: 'Chat',
      path: 'Chat',
      section: 'Chat',
      fileCount: allFiles.length,
      level: 0,
    },
    {
      id: userFolderId,
      name: displayEmail,
      path: `Chat/${displayEmail}`,
      section: 'Chat',
      parentId: 'Chat',
      fileCount: allFiles.length,
      level: 1,
    },
  ]

  // Add category subfolders that have files (fileCount > 0)
  const categoryList: { cat: ChatFileCategory; label: string }[] = [
    { cat: 'Images', label: 'Images' },
    { cat: 'Pdf', label: 'Pdf' },
    { cat: 'Doc', label: 'Doc' },
    { cat: 'Xls', label: 'Xls' },
    { cat: 'Videos', label: 'Videos' },
    { cat: 'Ppt', label: 'Ppt' },
    { cat: 'Txt', label: 'Txt' },
    { cat: 'Csv', label: 'Csv' },
    { cat: 'Zip', label: 'Zip' },
    { cat: 'Other', label: 'Other' },
  ]

  for (const item of categoryList) {
    const count = categoryCounts[item.cat] || 0
    if (count > 0) {
      folders.push({
        id: `${userFolderId}-${item.cat}`,
        name: item.label,
        path: `Chat/${displayEmail}/${item.cat}`,
        section: 'Chat',
        category: item.cat,
        parentId: userFolderId,
        fileCount: count,
        level: 2,
      })
    }
  }

  // If no files exist at all, include standard fallback category subfolders
  if (folders.length === 2) {
    const fallbackCats: ChatFileCategory[] = ['Images', 'Pdf', 'Doc', 'Xls', 'Videos']
    for (const cat of fallbackCats) {
      folders.push({
        id: `${userFolderId}-${cat}`,
        name: cat,
        path: `Chat/${displayEmail}/${cat}`,
        section: 'Chat',
        category: cat,
        parentId: userFolderId,
        fileCount: 0,
        level: 2,
      })
    }
  }

  return { files: allFiles, folders }
}
