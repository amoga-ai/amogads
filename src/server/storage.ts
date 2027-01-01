// MinIO (S3) helper for server code: save, read, stream, check and delete files, and create short-lived upload links.
import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    HeadObjectCommand,
    DeleteObjectCommand,
    ListObjectsV2Command,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

export class StorageError extends Error {
    constructor(message: string, readonly status = 500, readonly cause?: unknown) {
        super(message)
        this.name = 'StorageError'
    }
}

function env(name: string) {
    const value = process.env[name]
    if (!value) throw new StorageError(`Storage is not configured (missing ${name})`)
    return value
}

let client: S3Client | null = null

function s3() {
    client ??= new S3Client({
        endpoint: env('MINIO_ENDPOINT'),
        region: 'us-east-1',
        forcePathStyle: true,
        credentials: {
            accessKeyId: env('MINIO_ACCESS_KEY'),
            secretAccessKey: env('MINIO_SECRET_KEY'),
        },
        maxAttempts: 3, // retries temporary network/server errors
        requestHandler: { connectionTimeout: 5_000, requestTimeout: 60_000 },
        // MinIO and browser uploads don't need the SDK's extra checksums
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
    })
    return client
}

const bucket = () => env('MINIO_BUCKET')

// Blocks empty, absolute or "../" keys so a request can't reach outside its folder
function checkKey(key: string) {
    if (!key || key.length > 1024 || key.startsWith('/') || key.split('/').includes('..')) {
        throw new StorageError('Invalid file key', 400)
    }
}

function isNotFound(err: unknown) {
    const e = err as { name?: string; $metadata?: { httpStatusCode?: number } }
    return e?.name === 'NotFound' || e?.name === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404
}

function fail(action: string, key: string, err: unknown): never {
    if (err instanceof StorageError) throw err
    if (isNotFound(err)) throw new StorageError('File not found', 404, err)
    console.error(`[storage] ${action} failed for ${key}:`, err)
    throw new StorageError(`Could not ${action} file`, 502, err)
}

export async function putFile(key: string, body: Uint8Array, contentType: string) {
    checkKey(key)
    try {
        await s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: body, ContentType: contentType }))
    } catch (err) {
        fail('save', key, err)
    }
}

// Streams a file (for download/view routes) without loading it into memory
export async function streamFile(key: string) {
    checkKey(key)
    try {
        const res = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }))
        if (!res.Body) throw new StorageError('File is empty', 404)
        return {
            stream: res.Body.transformToWebStream(),
            contentType: res.ContentType ?? 'application/octet-stream',
            size: res.ContentLength ?? 0,
        }
    } catch (err) {
        fail('read', key, err)
    }
}

// Reads a whole file into memory (for workflow steps that need the bytes)
export async function getFileBytes(key: string) {
    checkKey(key)
    try {
        const res = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }))
        if (!res.Body) throw new StorageError('File is empty', 404)
        return await res.Body.transformToByteArray()
    } catch (err) {
        fail('read', key, err)
    }
}

// Returns null if the file doesn't exist; real errors still throw
export async function headFile(key: string) {
    checkKey(key)
    try {
        const res = await s3().send(new HeadObjectCommand({ Bucket: bucket(), Key: key }))
        return { size: res.ContentLength ?? 0, contentType: res.ContentType ?? '' }
    } catch (err) {
        if (isNotFound(err)) return null
        fail('check', key, err)
    }
}

// Deleting a file that's already gone is treated as success
export async function deleteFile(key: string) {
    checkKey(key)
    try {
        await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }))
    } catch (err) {
        if (isNotFound(err)) return
        fail('delete', key, err)
    }
}

// Lists files under a folder prefix (pages through MinIO, stops at `max` items)
export async function listFiles(prefix: string, max = 1000) {
    checkKey(prefix)
    const items: { key: string; size: number; updatedAt: string | null }[] = []
    let token: string | undefined
    try {
        do {
            const res = await s3().send(
                new ListObjectsV2Command({
                    Bucket: bucket(),
                    Prefix: prefix,
                    ContinuationToken: token,
                    MaxKeys: Math.min(1000, max - items.length),
                }),
            )
            for (const o of res.Contents ?? []) {
                if (o.Key) items.push({ key: o.Key, size: o.Size ?? 0, updatedAt: o.LastModified?.toISOString() ?? null })
            }
            token = res.IsTruncated ? res.NextContinuationToken : undefined
        } while (token && items.length < max)
        return items
    } catch (err) {
        fail('list', prefix, err)
    }
}

// Short-lived link the browser uses to upload one file straight to MinIO
export async function createUploadUrl(key: string, contentType: string, expiresIn = 300) {
    checkKey(key)
    try {
        return await getSignedUrl(
            s3(),
            new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: contentType }),
            { expiresIn },
        )
    } catch (err) {
        fail('prepare upload for', key, err)
    }
}

// Reads only the first bytes of a file (e.g. to check it's really a PDF) without downloading all of it
export async function readFileStart(key: string, length: number) {
    checkKey(key)
    try {
        const res = await s3().send(
            new GetObjectCommand({ Bucket: bucket(), Key: key, Range: `bytes=0-${Math.max(length, 1) - 1}` }),
        )
        return res.Body ? await res.Body.transformToByteArray() : new Uint8Array()
    } catch (err) {
        fail('read', key, err)
    }
}

// Safe folder name for a user id/email, used in every file path
export const userSegment = (userId: string) => userId.replace(/[^\w.-]/g, '_')