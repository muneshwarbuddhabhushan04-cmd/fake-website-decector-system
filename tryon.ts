import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../auth.ts';
import { formatGeminiError, GEMINI_TEXT_MULTIMODAL_MODEL, getGeminiClient } from '../gemini.ts';
import { parseDataUrl, readUserPhoto } from '../storage.ts';

const router = Router();

export type TryOnJobStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface ServerTryOnJob {
  id: string;
  uid: string;
  jobType: 'virtual_tryon' | 'color_preview';
  bodyPhotoId: string;
  garmentCategory: string;
  garmentTitle: string;
  targetColor?: string;
  status: TryOnJobStatus;
  statusMessage: string;
  fitGuidance?: string;
  resultDataUrl?: string;
  createdAt: string;
  updatedAt: string;
}

const jobStore = new Map<string, ServerTryOnJob>();

const UNSUPPORTED_VTON_CATEGORIES = new Set([
  'Saree',
  'Lehenga',
  'Anarkali kurtis',
  'Salwar suits',
  'Sharara suits',
  'Gharara suits',
  'Patiala suits',
  'Sherwani',
]);

const createJobSchema = z.object({
  jobType: z.enum(['virtual_tryon', 'color_preview']).default('virtual_tryon'),
  bodyPhotoId: z.string().min(1).max(128),
  bodyImageDataUrl: z.string().max(12_000_000).optional(),
  garmentCategory: z.string().min(1).max(80),
  garmentTitle: z.string().min(1).max(140),
  garmentImageDataUrl: z.string().max(12_000_000).optional(),
  targetColor: z.string().max(60).optional(),
});

function isExternalVtonConfigured(): boolean {
  const url = process.env.VTON_PROVIDER_URL?.trim();
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function processJobAsync(
  jobId: string,
  uid: string,
  bodyPhotoId: string,
  bodyImageDataUrl?: string,
  garmentImageDataUrl?: string
) {
  const job = jobStore.get(jobId);
  if (!job || job.status === 'cancelled') return;

  job.status = 'processing';
  job.statusMessage = 'Running garment silhouette & color harmony evaluation against your photograph...';
  job.updatedAt = new Date().toISOString();

  try {
    let bodyBase64 = '';
    let bodyMime = 'image/jpeg';

    const stored = readUserPhoto(uid, bodyPhotoId);
    if (stored) {
      bodyBase64 = stored.buffer.toString('base64');
      bodyMime = stored.meta.mimeType;
    } else if (bodyImageDataUrl) {
      const parsed = parseDataUrl(bodyImageDataUrl);
      bodyBase64 = parsed.buffer.toString('base64');
      bodyMime = parsed.mimeType;
    }

    let fitGuidance = '';
    if (bodyBase64) {
      const ai = getGeminiClient();
      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [
        { inlineData: { mimeType: bodyMime, data: bodyBase64 } },
      ];
      if (garmentImageDataUrl) {
        try {
          const gp = parseDataUrl(garmentImageDataUrl);
          parts.push({ inlineData: { mimeType: gp.mimeType, data: gp.buffer.toString('base64') } });
        } catch {
          // ignore malformed garment preview
        }
      }
      parts.push({
        text: `Evaluate how "${job.garmentTitle}" (${job.garmentCategory}${job.targetColor ? `, target color: ${job.targetColor}` : ''}) would drape and harmonize with the person's pose, framing, and visible proportions in this photograph. Note pose readiness for virtual try-on, expected hem/shoulder balance, and color harmony. Keep response concise (4-5 sentences). Never claim virtual try-on guarantees exact real-world fabric fit.`,
      });

      const visionRes = await ai.models.generateContent({
        model: GEMINI_TEXT_MULTIMODAL_MODEL,
        contents: { parts },
      });
      fitGuidance = (visionRes.text ?? '').trim();
    }

    const latest = jobStore.get(jobId);
    if (!latest || latest.status === 'cancelled') return;

    latest.fitGuidance = fitGuidance;

    if (isExternalVtonConfigured()) {
      const workerRes = await fetch(process.env.VTON_PROVIDER_URL!.trim(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.VTON_API_KEY ? { Authorization: `Bearer ${process.env.VTON_API_KEY}` } : {}),
        },
        body: JSON.stringify({
          person_image_base64: bodyBase64,
          garment_title: latest.garmentTitle,
          garment_category: latest.garmentCategory,
          target_color: latest.targetColor,
        }),
      });
      if (!workerRes.ok) {
        throw new Error(`External VTON worker returned HTTP ${workerRes.status}.`);
      }
      const workerData = (await workerRes.json()) as { resultDataUrl?: string };
      if (!workerData.resultDataUrl) {
        throw new Error('External VTON worker completed without returning an image payload.');
      }
      latest.resultDataUrl = workerData.resultDataUrl;
      latest.status = 'completed';
      latest.statusMessage =
        'Virtual try-on render completed. Visual simulation only — not a guarantee of exact real-world size or drape.';
      latest.updatedAt = new Date().toISOString();
      return;
    }

    latest.status = 'failed';
    latest.statusMessage =
      'Photorealistic pixel try-on requires connecting an IDM-VTON / FASHN VTON GPU worker (VTON_PROVIDER_URL) or enabling a billing-enabled Gemini Image API key in Settings > Secrets. Your Gemini AI Fit & Color Drape Assessment above was generated directly from your photo without fabricating a fake composite.';
    latest.updatedAt = new Date().toISOString();
  } catch (err) {
    const latest = jobStore.get(jobId);
    if (!latest || latest.status === 'cancelled') return;
    const formatted = formatGeminiError(err);
    latest.status = 'failed';
    latest.statusMessage = formatted.message;
    latest.updatedAt = new Date().toISOString();
  }
}

router.get('/capabilities', requireAuth, (_req, res) => {
  res.json({
    vtonProviderConfigured: isExternalVtonConfigured(),
    geminiFitAssessmentAvailable: Boolean(process.env.GEMINI_API_KEY?.trim()),
    supportedCategories: [
      'Basic T-shirts',
      'Oversized T-shirts',
      'Polo T-shirts',
      'Shirts',
      'Blouses',
      'Hoodies',
      'Sweaters',
      'Blazers',
      'Jackets',
      'Coats',
      'Straight kurtis',
      'Kurta',
      'Nehru jacket',
      'Trousers',
      'Baggy jeans',
    ],
    unsupportedCategories: Array.from(UNSUPPORTED_VTON_CATEGORIES),
    disclaimer:
      'Virtual try-on is a visual simulation, not a guarantee of actual garment fit, size, fabric texture, or drape.',
  });
});

router.get('/jobs', requireAuth, (req, res) => {
  const jobs = Array.from(jobStore.values())
    .filter((j) => j.uid === req.user!.uid)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ jobs });
});

router.post('/jobs', requireAuth, (req, res) => {
  const parsed = createJobSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid try-on job payload.', details: parsed.error.flatten() });
    return;
  }

  const { garmentCategory, garmentTitle, bodyPhotoId, jobType, targetColor, bodyImageDataUrl, garmentImageDataUrl } =
    parsed.data;

  if (UNSUPPORTED_VTON_CATEGORIES.has(garmentCategory)) {
    res.status(422).json({
      error: `${garmentCategory} is not currently available for automated virtual try-on because multi-panel pleating and layered drapes require specialized garment parsing beyond verified upper/lower VTON categories.`,
      unsupportedCategory: garmentCategory,
    });
    return;
  }

  const now = new Date().toISOString();
  const job: ServerTryOnJob = {
    id: `try_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`,
    uid: req.user!.uid,
    jobType,
    bodyPhotoId,
    garmentCategory,
    garmentTitle,
    targetColor,
    status: 'queued',
    statusMessage: 'Queued for silhouette compatibility check and try-on dispatch.',
    createdAt: now,
    updatedAt: now,
  };

  jobStore.set(job.id, job);

  setTimeout(() => {
    void processJobAsync(job.id, req.user!.uid, bodyPhotoId, bodyImageDataUrl, garmentImageDataUrl);
  }, 150);

  res.status(202).json({ job });
});

router.post('/color-preview', requireAuth, (req, res) => {
  req.body = { ...req.body, jobType: 'color_preview' };
  const parsed = createJobSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid color preview payload.' });
    return;
  }

  const { garmentCategory, garmentTitle, bodyPhotoId, targetColor, bodyImageDataUrl } = parsed.data;
  const now = new Date().toISOString();
  const job: ServerTryOnJob = {
    id: `clr_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`,
    uid: req.user!.uid,
    jobType: 'color_preview',
    bodyPhotoId,
    garmentCategory,
    garmentTitle,
    targetColor,
    status: 'queued',
    statusMessage: 'Queued for color harmony evaluation and garment recoloring.',
    createdAt: now,
    updatedAt: now,
  };

  jobStore.set(job.id, job);

  setTimeout(() => {
    void processJobAsync(job.id, req.user!.uid, bodyPhotoId, bodyImageDataUrl);
  }, 150);

  res.status(202).json({ job });
});

router.get('/jobs/:jobId', requireAuth, (req, res) => {
  const job = jobStore.get(String(req.params.jobId ?? ''));
  if (!job || job.uid !== req.user!.uid) {
    res.status(404).json({ error: 'Try-on job not found.' });
    return;
  }
  res.json({ job });
});

router.post('/jobs/:jobId/retry', requireAuth, (req, res) => {
  const job = jobStore.get(String(req.params.jobId ?? ''));
  if (!job || job.uid !== req.user!.uid) {
    res.status(404).json({ error: 'Try-on job not found.' });
    return;
  }
  job.status = 'queued';
  job.statusMessage = 'Re-queued for try-on evaluation.';
  job.updatedAt = new Date().toISOString();

  setTimeout(() => {
    void processJobAsync(job.id, req.user!.uid, job.bodyPhotoId);
  }, 150);

  res.json({ job });
});

router.post('/jobs/:jobId/cancel', requireAuth, (req, res) => {
  const job = jobStore.get(String(req.params.jobId ?? ''));
  if (!job || job.uid !== req.user!.uid) {
    res.status(404).json({ error: 'Try-on job not found.' });
    return;
  }
  if (job.status === 'queued' || job.status === 'processing') {
    job.status = 'cancelled';
    job.statusMessage = 'Cancelled by user.';
    job.updatedAt = new Date().toISOString();
  }
  res.json({ job });
});

router.delete('/jobs/:jobId', requireAuth, (req, res) => {
  const job = jobStore.get(String(req.params.jobId ?? ''));
  if (!job || job.uid !== req.user!.uid) {
    res.status(404).json({ error: 'Try-on job not found.' });
    return;
  }
  jobStore.delete(job.id);
  res.json({ deleted: true, jobId: job.id });
});

export default router;
