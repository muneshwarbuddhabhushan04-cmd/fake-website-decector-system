import { Type } from '@google/genai';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../auth.ts';
import { HAIRSTYLE_CATALOG, SPECTACLE_CATALOG, STRUCTURED_FASHION_CATALOG } from '../data/catalog.ts';
import { formatGeminiError, GEMINI_TEXT_MULTIMODAL_MODEL, getGeminiClient } from '../gemini.ts';

const router = Router();

const recommendationRequestSchema = z.object({
  section: z
    .enum([
      'clothing',
      'tops',
      'bottoms',
      'outfits',
      'colors',
      'accessories',
      'spectacles',
      'sunglasses',
      'hairstyles',
      'makeup',
    ])
    .default('clothing'),
  occasion: z.string().max(60).optional(),
  cultureFilter: z.enum(['all', 'western', 'indian']).optional(),
  fitFilter: z.string().max(40).optional(),
  profile: z
    .object({
      fashionCategory: z.string().optional(),
      heightValue: z.string().optional(),
      heightUnit: z.string().optional(),
      bodyType: z.string().optional(),
      skinToneDepth: z.string().optional(),
      undertone: z.string().optional(),
      hairTexture: z.string().optional(),
      hairLength: z.string().optional(),
      stylePreferences: z.array(z.string()).optional(),
      fitPreferences: z.array(z.string()).optional(),
      clothingCategories: z.array(z.string()).optional(),
      occasions: z.array(z.string()).optional(),
      faceShape: z.string().optional(),
    })
    .optional(),
});

router.get('/catalog', (_req, res) => {
  res.json({
    garments: STRUCTURED_FASHION_CATALOG,
    spectacles: SPECTACLE_CATALOG,
    hairstyles: HAIRSTYLE_CATALOG,
  });
});

async function handleRecommendation(req: import('express').Request, res: import('express').Response, forcedSection?: string) {
  const parsed = recommendationRequestSchema.safeParse({
    ...req.body,
    section: forcedSection ?? req.body?.section ?? 'clothing',
  });

  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid recommendation parameters.' });
    return;
  }

  const { section, occasion, cultureFilter, fitFilter, profile } = parsed.data;

  try {
    const ai = getGeminiClient();
    const profileSummary = JSON.stringify({
      fashionCategory: profile?.fashionCategory ?? 'unisex',
      height: profile?.heightValue ? `${profile.heightValue} ${profile.heightUnit ?? 'cm'}` : 'not set',
      bodyType: profile?.bodyType ?? 'unspecified',
      skinToneDepth: profile?.skinToneDepth ?? 'medium',
      undertone: profile?.undertone ?? 'neutral',
      faceShape: profile?.faceShape ?? 'oval',
      hairTexture: profile?.hairTexture ?? 'wavy',
      hairLength: profile?.hairLength ?? 'medium',
      styles: profile?.stylePreferences ?? ['Minimalist', 'Smart casual'],
      fits: fitFilter ? [fitFilter] : (profile?.fitPreferences ?? ['Regular', 'Relaxed']),
      occasions: occasion ? [occasion] : (profile?.occasions ?? ['Everyday', 'Office']),
      cultureFilter: cultureFilter ?? 'all',
    });

    if (section === 'outfits') {
      const response = await ai.models.generateContent({
        model: GEMINI_TEXT_MULTIMODAL_MODEL,
        contents: `Generate 4 complete, wearable outfits tailored to this user profile: ${profileSummary}. Include a mix of Western and Indian outfits when cultureFilter is "all", or focus on the requested cultureFilter. Never use body type to exclude options; explain why the silhouette, proportions, and colors harmonize. No pricing or purchasing language.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              outfits: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    occasion: { type: Type.STRING },
                    aesthetic: { type: Type.STRING },
                    fashionCategory: { type: Type.STRING },
                    colorPalette: { type: Type.ARRAY, items: { type: Type.STRING } },
                    items: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          slot: { type: Type.STRING },
                          name: { type: Type.STRING },
                          fit: { type: Type.STRING },
                          color: { type: Type.STRING },
                        },
                      },
                    },
                    whyItWorks: { type: Type.STRING },
                  },
                },
              },
            },
            required: ['outfits'],
          },
        },
      });
      res.json(JSON.parse((response.text ?? '{"outfits":[]}').trim()));
      return;
    }

    if (section === 'makeup') {
      const response = await ai.models.generateContent({
        model: GEMINI_TEXT_MULTIMODAL_MODEL,
        contents: `Generate optional makeup and beauty direction for skin tone "${profile?.skinToneDepth ?? 'Medium'}" and undertone "${profile?.undertone ?? 'Neutral'}" across Everyday, Natural, Party, and Festive looks. Do NOT claim exact cosmetic product shade matches from a photograph; provide directional shade families and finishes.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              disclaimer: { type: Type.STRING },
              foundationDirection: { type: Type.STRING },
              concealerGuidance: { type: Type.STRING },
              looks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    styleName: { type: Type.STRING },
                    blushTone: { type: Type.STRING },
                    lipShade: { type: Type.STRING },
                    eyeshadowPalette: { type: Type.STRING },
                    stylingNote: { type: Type.STRING },
                  },
                },
              },
            },
            required: ['disclaimer', 'foundationDirection', 'concealerGuidance', 'looks'],
          },
        },
      });
      res.json(JSON.parse((response.text ?? '{}').trim()));
      return;
    }

    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MULTIMODAL_MODEL,
      contents: `Generate 6 curated "${section}" styling recommendations tailored to: ${profileSummary}. Include garment/item name, style aesthetic, suggested color + hex code, recommended fit, occasion, and styling explanation. Never include prices or buying links.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  style: { type: Type.STRING },
                  suggestedColor: { type: Type.STRING },
                  colorHex: { type: Type.STRING },
                  fit: { type: Type.STRING },
                  occasion: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
              },
            },
          },
          required: ['recommendations'],
        },
      },
    });

    res.json(JSON.parse((response.text ?? '{"recommendations":[]}').trim()));
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
}

router.post('/clothing', requireAuth, (req, res) => handleRecommendation(req, res));
router.post('/outfits', requireAuth, (req, res) => handleRecommendation(req, res, 'outfits'));
router.post('/tops', requireAuth, (req, res) => handleRecommendation(req, res, 'tops'));
router.post('/bottoms', requireAuth, (req, res) => handleRecommendation(req, res, 'bottoms'));
router.post('/colors', requireAuth, (req, res) => handleRecommendation(req, res, 'colors'));
router.post('/accessories', requireAuth, (req, res) => handleRecommendation(req, res, 'accessories'));
router.post('/spectacles', requireAuth, (req, res) => handleRecommendation(req, res, 'spectacles'));
router.post('/sunglasses', requireAuth, (req, res) => handleRecommendation(req, res, 'sunglasses'));
router.post('/hairstyles', requireAuth, (req, res) => handleRecommendation(req, res, 'hairstyles'));
router.post('/makeup', requireAuth, (req, res) => handleRecommendation(req, res, 'makeup'));

export default router;
