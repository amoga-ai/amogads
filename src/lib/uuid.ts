// stringToUuid: turns a string (Google id or email) into the same UUID every time; shared by browser and server code
import crypto from 'crypto'

/**
 * Converts any string (like a Google numeric ID or email) into a deterministic, valid UUID string.
 * Leaves string untouched if it is already a valid UUID v4 format.
 */
export function stringToUuid(str: string): string {
  if (!str) return crypto.randomUUID()
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  if (uuidRegex.test(str)) {
    return str
  }
  const hash = crypto.createHash('md5').update(str).digest('hex')
  return `${hash.substring(0, 8)}-${hash.substring(8, 12)}-4${hash.substring(13, 16)}-a${hash.substring(17, 20)}-${hash.substring(20, 32)}`
}