import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../auth.ts';
import {
  deleteAllUserPhotos,
  deleteUserPhoto,
  listUserPhotos,
  parseDataUrl,
  readUserPhoto,
  saveUserPhoto,
  type PhotoType,
} from '../storage.ts';

const router = Router();

const uploadBodySchema = z.object({
  dataUrl: z.string().min(32).max(12_000_000),
  fileName: z.string().min(1).max(180).optional(),
  qualityStatus: z.enum(['good', 'fair', 'needs_retake']).optional(),
  qualityNotes: z.string().max(400).optional(),
});

function handlePhotoUpload(photoType: PhotoType) {
  return async (req: import('express').Request, res: import('express').Response) => {
    const parsed = uploadBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid upload payload.', details: parsed.error.flatten() });
      return;
    }

    try {
      const { buffer, mimeType } = parseDataUrl(parsed.data.dataUrl);
      const meta = saveUserPhoto(
        req.user!.uid,
        photoType,
        parsed.data.fileName ?? `${photoType}.jpg`,
        buffer,
        mimeType
      );
      res.status(201).json({
        photo: meta,
        qualityStatus: parsed.data.qualityStatus ?? 'good',
        qualityNotes: parsed.data.qualityNotes ?? 'Image validated and stored privately.',
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to validate uploaded image.',
      });
    }
  };
}

router.post('/face', requireAuth, handlePhotoUpload('face'));
router.post('/body', requireAuth, handlePhotoUpload('body'));
router.post('/garment', requireAuth, handlePhotoUpload('garment'));

router.get('/', requireAuth, (req, res) => {
  const photos = listUserPhotos(req.user!.uid);
  res.json({ photos });
});

router.get('/:photoId', requireAuth, (req, res) => {
  const photoId = String(req.params.photoId ?? '');
  const found = readUserPhoto(req.user!.uid, photoId);
  if (!found) {
    res.status(404).json({ error: 'Photo not found.' });
    return;
  }
  const dataUrl = `data:${found.meta.mimeType};base64,${found.buffer.toString('base64')}`;
  res.json({ photo: found.meta, dataUrl });
});

router.delete('/:photoId', requireAuth, (req, res) => {
  const photoId = String(req.params.photoId ?? '');
  if (photoId === 'all') {
    const count = deleteAllUserPhotos(req.user!.uid);
    res.json({ deletedCount: count });
    return;
  }
  const ok = deleteUserPhoto(req.user!.uid, photoId);
  if (!ok) {
    res.status(404).json({ error: 'Photo not found.' });
    return;
  }
  res.json({ deleted: true, photoId });
});

export default router;
