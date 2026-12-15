import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../auth.ts';
import { formatGeminiError, GEMINI_TEXT_MULTIMODAL_MODEL, getGeminiClient } from '../gemini.ts';

const router = Router();

const chatRequestSchema = z.object({
  message: z.string().min(1).max(3000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional(),
  userContext: z
    .object({
      fashionCategory: z.string().optional(),
      height: z.string().optional(),
      bodyType: z.string().optional(),
      skinToneDepth: z.string().optional(),
      undertone: z.string().optional(),
      faceShape: z.string().optional(),
      styles: z.array(z.string()).optional(),
      fits: z.array(z.string()).optional(),
      occasions: z.array(z.string()).optional(),
    })
    .optional(),
});

router.post('/messages', requireAuth, async (req, res) => {
  const parsed = chatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid chat message payload.' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const ctx = parsed.data.userContext ?? {};
    const systemInstruction = `You are the personal AI Stylist for AI FITYSTYLE ("Discover Your Style. Wear Your Confidence.").
User saved styling context (treat missing fields as not yet analyzed):
- Preferred category: ${ctx.fashionCategory ?? 'Not specified'}
- User-supplied height: ${ctx.height ?? 'Not supplied'}
- Body type reference: ${ctx.bodyType ?? 'Not analyzed'}
- Skin tone / undertone estimate: ${ctx.skinToneDepth ?? 'Not analyzed'} / ${ctx.undertone ?? 'Not analyzed'}
- Estimated face shape: ${ctx.faceShape ?? 'Not analyzed'}
- Preferred aesthetics: ${(ctx.styles ?? []).join(', ') || 'Open to suggestions'}
- Preferred fits: ${(ctx.fits ?? []).join(', ') || 'Open to suggestions'}
- Occasions: ${(ctx.occasions ?? []).join(', ') || 'Everyday'}

Strict styling guidelines:
1. NEVER invent facial measurements, body measurements, skin analysis results, or confidence scores that are not in the saved context above.
2. Never include shopping prices, checkout links, or purchasing calls-to-action.
3. Recommend both Western and Indian outfits when helpful, explain *why* color and silhouette combinations work, and never treat body type as a restriction.`;

    const formattedHistory = (parsed.data.history ?? []).map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content }],
    }));

    const chat = ai.chats.create({
      model: GEMINI_TEXT_MULTIMODAL_MODEL,
      history: formattedHistory,
      config: { systemInstruction },
    });

    const response = await chat.sendMessage({
      message: parsed.data.message,
    });

    res.json({
      reply: (response.text ?? 'I could not generate a styling response right now.').trim(),
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

export default router;
