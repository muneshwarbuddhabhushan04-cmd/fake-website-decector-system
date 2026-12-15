import { Type } from '@google/genai';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../auth.ts';
import { formatGeminiError, GEMINI_TEXT_MULTIMODAL_MODEL, getGeminiClient } from '../gemini.ts';
import { parseDataUrl, readUserPhoto } from '../storage.ts';

const router = Router();

const photoRefSchema = z.object({
  photoId: z.string().min(1).max(128).optional(),
  imageDataUrl: z.string().max(12_000_000).optional(),
  consentConfirmed: z.boolean().refine((v) => v === true, {
    message: 'User consent is required prior to photograph analysis.',
  }),
  fashionCategory: z.enum(['mens', 'womens', 'unisex']).optional(),
  heightText: z.string().max(30).optional(),
  sampledHex: z.string().max(20).optional(),
  labSummary: z.string().max(160).optional(),
});

function resolveImageBytes(
  uid: string,
  photoId?: string,
  imageDataUrl?: string
): { base64: string; mimeType: string } {
  if (photoId) {
    const stored = readUserPhoto(uid, photoId);
    if (stored) {
      return {
        base64: stored.buffer.toString('base64'),
        mimeType: stored.meta.mimeType,
      };
    }
  }
  if (imageDataUrl) {
    const { buffer, mimeType } = parseDataUrl(imageDataUrl);
    return { base64: buffer.toString('base64'), mimeType };
  }
  throw new Error('No valid photo found. Please upload or re-select your photograph first.');
}

router.post('/face', requireAuth, async (req, res) => {
  const parsed = photoRefSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid request.' });
    return;
  }

  try {
    const { base64, mimeType } = resolveImageBytes(
      req.user!.uid,
      parsed.data.photoId,
      parsed.data.imageDataUrl
    );
    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MULTIMODAL_MODEL,
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64 } },
          {
            text: `Analyze visible facial geometry for fashion styling (spectacles, sunglasses, hairstyles). User fashion category preference: ${parsed.data.fashionCategory ?? 'unisex'}. Never claim exact millimeter measurements. Be honest about photo angle or lighting uncertainty.`,
          },
        ],
      },
      config: {
        systemInstruction:
          'You are a careful fashion styling vision analyst. Estimate visible face shape (Oval, Round, Square, Heart, Diamond, or Oblong) from proportions only. Never fabricate exact millimeter measurements or medical findings. Clearly communicate confidence or uncertainty based on lighting, hair occlusion, or head angle.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            faceShape: { type: Type.STRING },
            confidenceNote: { type: Type.STRING },
            visibleProportions: { type: Type.STRING },
            spectacleRecommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  frameStyle: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
              },
            },
            sunglassesRecommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  frameStyle: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
              },
            },
            hairstyleSuggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  styleName: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
              },
            },
            disclaimer: { type: Type.STRING },
          },
          required: [
            'faceShape',
            'confidenceNote',
            'visibleProportions',
            'spectacleRecommendations',
            'sunglassesRecommendations',
            'hairstyleSuggestions',
            'disclaimer',
          ],
        },
      },
    });

    const result = JSON.parse((response.text ?? '{}').trim());
    res.json({ analysis: result });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

router.post('/body', requireAuth, async (req, res) => {
  const parsed = photoRefSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid request.' });
    return;
  }

  try {
    const { base64, mimeType } = resolveImageBytes(
      req.user!.uid,
      parsed.data.photoId,
      parsed.data.imageDataUrl
    );
    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MULTIMODAL_MODEL,
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64 } },
          {
            text: `Analyze visible full-body styling proportions for ${parsed.data.fashionCategory ?? 'unisex'} wardrobe recommendations. User-provided height context: ${parsed.data.heightText ?? 'not specified'}. Remember: never estimate height from a photo, never claim exact body measurements, never diagnose posture medically, and treat body type strictly as a styling reference rather than a restriction.`,
          },
        ],
      },
      config: {
        systemInstruction:
          'You are an inclusive fashion silhouette analyst. Observe visible shoulder-to-hip balance, waist definition, and torso-leg proportions solely to suggest flattering cuts and silhouettes. Do not claim exact measurements or diagnose medical conditions.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            estimatedBodyType: { type: Type.STRING },
            shoulderProportion: { type: Type.STRING },
            waistHipRelationship: { type: Type.STRING },
            torsoLegBalance: { type: Type.STRING },
            postureObservations: { type: Type.STRING },
            fitSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            silhouetteRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            disclaimer: { type: Type.STRING },
          },
          required: [
            'estimatedBodyType',
            'shoulderProportion',
            'waistHipRelationship',
            'torsoLegBalance',
            'postureObservations',
            'fitSuggestions',
            'silhouetteRecommendations',
            'disclaimer',
          ],
        },
      },
    });

    const result = JSON.parse((response.text ?? '{}').trim());
    res.json({ analysis: result });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

router.post('/skin', requireAuth, async (req, res) => {
  const parsed = photoRefSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid request.' });
    return;
  }

  try {
    const { base64, mimeType } = resolveImageBytes(
      req.user!.uid,
      parsed.data.photoId,
      parsed.data.imageDataUrl
    );
    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MULTIMODAL_MODEL,
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64 } },
          {
            text: `Estimate visible skin tone depth (Fair, Light, Light-medium, Medium, Tan, Deep, Dark) and undertone (Warm, Cool, Neutral) from the face photo. Client K-Means LAB pixel sample reference: ${parsed.data.labSummary ?? 'not computed'} (${parsed.data.sampledHex ?? 'no hex'}). Generate a personalized 10-swatch color palette across Warm, Cool, Neutral, Pastels, Earth tones, Jewel tones, Deep, and Muted colors with exact HEX codes and garment combinations. Explain clearly that ambient lighting and camera white balance can shift the estimate.`,
          },
        ],
      },
      config: {
        systemInstruction:
          'You are a personal color draping stylist. Estimate skin tone depth and undertone thoughtfully and generate wearable garment palettes in Western and Indian fashion.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            skinToneDepth: { type: Type.STRING },
            undertone: { type: Type.STRING },
            colorDirection: { type: Type.STRING },
            lightingNote: { type: Type.STRING },
            palette: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  hex: { type: Type.STRING },
                  category: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  clothingPairing: { type: Type.STRING },
                },
              },
            },
            combinations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  colors: { type: Type.ARRAY, items: { type: Type.STRING } },
                  occasion: { type: Type.STRING },
                  note: { type: Type.STRING },
                },
              },
            },
          },
          required: ['skinToneDepth', 'undertone', 'colorDirection', 'lightingNote', 'palette', 'combinations'],
        },
      },
    });

    const result = JSON.parse((response.text ?? '{}').trim());
    res.json({
      analysis: {
        ...result,
        sampledHex: parsed.data.sampledHex ?? '#C9A489',
      },
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

export default router;
