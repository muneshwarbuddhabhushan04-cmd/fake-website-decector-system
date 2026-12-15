import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const BASE_UPLOAD_DIR = path.resolve('/tmp', 'fitystyle_uploads');
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

export type AllowedMimeType = 'image/jpeg' | 'image/png' | 'image/webp';
export type PhotoType = 'face' | 'body' | 'garment';

export interface StoredPhotoMeta {
  id: string;
  uid: string;
  photoType: PhotoType;
  mimeType: AllowedMimeType;
  fileName: string;
  sizeBytes: number;
  createdAt: string;
}

function ensureUserDir(uid: string): string {
  if (!SAFE_ID_REGEX.test(uid)) {
    throw new Error('Invalid user identifier.');
  }
  const userDir = path.resolve(BASE_UPLOAD_DIR, uid);
  if (!userDir.startsWith(BASE_UPLOAD_DIR + path.sep)) {
    throw new Error('Invalid storage path.');
  }
  fs.mkdirSync(userDir, { recursive: true });
  return userDir;
}

export function detectImageMimeFromBuffer(buf: Buffer): AllowedMimeType | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function parseDataUrl(dataUrl: string): { buffer: Buffer; mimeType: AllowedMimeType } {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Invalid image format. Only JPG, PNG, and WEBP images are supported.');
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('Image size must be between 1 byte and 8 MB.');
  }
  const detectedMime = detectImageMimeFromBuffer(buffer);
  if (!detectedMime) {
    throw new Error('Uploaded file failed image signature verification. Please upload a valid JPG, PNG, or WEBP.');
  }
  return { buffer, mimeType: detectedMime };
}

export function saveUserPhoto(
  uid: string,
  photoType: PhotoType,
  fileName: string,
  buffer: Buffer,
  mimeType: AllowedMimeType
): StoredPhotoMeta {
  const userDir = ensureUserDir(uid);
  const id = `ph_${crypto.randomUUID().replace(/-/g, '')}`;
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const imgPath = path.resolve(userDir, `${id}.${ext}`);
  const metaPath = path.resolve(userDir, `${id}.meta.json`);

  if (!imgPath.startsWith(userDir + path.sep) || !metaPath.startsWith(userDir + path.sep)) {
    throw new Error('Invalid file destination.');
  }

  const cleanName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || `${photoType}.${ext}`;
  const meta: StoredPhotoMeta = {
    id,
    uid,
    photoType,
    mimeType,
    fileName: cleanName,
    sizeBytes: buffer.length,
    createdAt: new Date().toISOString(),
  };

  fs.writeFileSync(imgPath, buffer);
  fs.writeFileSync(metaPath, JSON.stringify(meta));
  return meta;
}

export function readUserPhoto(
  uid: string,
  photoId: string
): { meta: StoredPhotoMeta; buffer: Buffer } | null {
  if (!SAFE_ID_REGEX.test(photoId)) return null;
  const userDir = ensureUserDir(uid);
  const metaPath = path.resolve(userDir, `${photoId}.meta.json`);
  if (!metaPath.startsWith(userDir + path.sep) || !fs.existsSync(metaPath)) {
    return null;
  }
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as StoredPhotoMeta;
  if (meta.uid !== uid) return null;
  const ext = meta.mimeType === 'image/png' ? 'png' : meta.mimeType === 'image/webp' ? 'webp' : 'jpg';
  const imgPath = path.resolve(userDir, `${photoId}.${ext}`);
  if (!imgPath.startsWith(userDir + path.sep) || !fs.existsSync(imgPath)) {
    return null;
  }
  return { meta, buffer: fs.readFileSync(imgPath) };
}

export function listUserPhotos(uid: string): StoredPhotoMeta[] {
  const userDir = ensureUserDir(uid);
  const files = fs.readdirSync(userDir);
  const metas: StoredPhotoMeta[] = [];
  for (const file of files) {
    if (file.endsWith('.meta.json')) {
      try {
        const meta = JSON.parse(
          fs.readFileSync(path.resolve(userDir, file), 'utf-8')
        ) as StoredPhotoMeta;
        if (meta.uid === uid) metas.push(meta);
      } catch {
        // skip corrupted metadata
      }
    }
  }
  return metas.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function deleteUserPhoto(uid: string, photoId: string): boolean {
  if (!SAFE_ID_REGEX.test(photoId)) return false;
  const userDir = ensureUserDir(uid);
  const metaPath = path.resolve(userDir, `${photoId}.meta.json`);
  if (!metaPath.startsWith(userDir + path.sep) || !fs.existsSync(metaPath)) {
    return false;
  }
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as StoredPhotoMeta;
  if (meta.uid !== uid) return false;
  const ext = meta.mimeType === 'image/png' ? 'png' : meta.mimeType === 'image/webp' ? 'webp' : 'jpg';
  const imgPath = path.resolve(userDir, `${photoId}.${ext}`);
  if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
  fs.unlinkSync(metaPath);
  return true;
}

export function deleteAllUserPhotos(uid: string): number {
  const userDir = ensureUserDir(uid);
  const files = fs.readdirSync(userDir);
  let deleted = 0;
  for (const file of files) {
    const target = path.resolve(userDir, file);
    if (target.startsWith(userDir + path.sep)) {
      fs.unlinkSync(target);
      if (file.endsWith('.meta.json')) deleted += 1;
    }
  }
  return deleted;
}
