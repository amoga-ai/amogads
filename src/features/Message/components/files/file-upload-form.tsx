'use client'

// Files upload form: saves attachments (or a text note) to the signed-in user's MinIO folder via /api/files
import React from 'react'
import { FileUploadForm as DsFileUploadForm, AttachmentItem } from '@/design-system'
import { normalizeContactEmail } from '@/features/chattemplate/chat/services/chat-storage.service'
import { StorageFileItem, UserFolder, uploadUserFile, toStorageItem } from '../../services/user-storage-files.service'
import { toast } from 'sonner'

export interface FileUploadFormProps {
  userEmail?: string | null
  folders?: UserFolder[]
  onClose: () => void
  onUploadSuccess: (newItems?: StorageFileItem[]) => void
  onPreviewAttachment?: (attachment: { name: string; url?: string }) => void
}

export function FileUploadForm({
  userEmail,
  folders,
  onClose,
  onUploadSuccess,
  onPreviewAttachment,
}: FileUploadFormProps) {
  const handleSave = async (data: {
    subject: string
    folder: string
    subFolder: string
    remarks: string
    body: string
    attachments: AttachmentItem[]
  }) => {
    const displayEmail = normalizeContactEmail(userEmail)?.toLowerCase() || 'My files'
    const folder = [data.folder, data.subFolder].map((s) => (s || '').trim()).filter(Boolean).join('/')
    const saved: StorageFileItem[] = []
    const failed: string[] = []

    for (const att of data.attachments) {
      if (!att.fileObj) continue
      try {
        const { key, url } = await uploadUserFile(att.fileObj, { area: 'files', folder })
        att.url = url
        saved.push(toStorageItem({ key, url, name: att.fileObj.name, size: att.fileObj.size }, displayEmail))
      } catch (err) {
        failed.push(`${att.name}: ${err instanceof Error ? err.message : 'upload failed'}`)
      }
    }

    // No attachments but some text: save it as a plain-text note
    const hasText = Boolean(data.subject.trim() || data.remarks.trim() || data.body.trim())
    if (saved.length === 0 && failed.length === 0 && hasText) {
      const title = (data.subject || data.remarks || 'Note').replace(/[^\w-]/g, '_').slice(0, 80) || 'Note'
      const name = `${title}.txt`
      const blob = new Blob([`Title: ${data.subject}\nRemarks: ${data.remarks}\nNotes: ${data.body}`], { type: 'text/plain' })
      try {
        const { key, url } = await uploadUserFile(blob, { area: 'files', folder, fileName: name })
        saved.push(toStorageItem({ key, url, name, size: blob.size }, displayEmail))
      } catch (err) {
        failed.push(`${name}: ${err instanceof Error ? err.message : 'upload failed'}`)
      }
    }

    if (failed.length) toast.error(`Not saved: ${failed.join('; ')}`)
    if (saved.length) toast.success(`${saved.length} file${saved.length > 1 ? 's' : ''} saved`)

    // Close only when something was saved or there was nothing to save; keep the form open if everything failed
    if (saved.length || failed.length === 0) {
      onUploadSuccess(saved)
      onClose()
    }
  }

  return (
    <DsFileUploadForm
      userEmail={userEmail}
      folders={folders?.map((f) => ({ id: f.id, name: f.name }))}
      warningMessage={null}
      onClose={onClose}
      onSave={handleSave}
      onPreviewAttachment={onPreviewAttachment}
    />
  )
}