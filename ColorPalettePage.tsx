import { AlertCircle, CheckCircle2, Palette, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { SKIN_TONE_DEPTHS, UNDERTONES } from '../data/options';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';
import { saveSkinAnalysis, saveUserStyleProfile } from '../services/firestoreService';
import type { ColorSwatch } from '../types/fitystyle';

const DEFAULT_SWATCHES: ColorSwatch[] = [
  {
    name: 'Champagne Ivory',
    hex: '#EFE5D5',
    category: 'Neutral colors',
    explanation: 'Soft warm cream brightens the face without harsh contrast.',
    clothingPairing: 'Silk blouse, linen blazer, or Chanderi kurta',
  },
  {
    name: 'Muted Dusty Rose',
    hex: '#B37B78',
    category: 'Muted colors',
    explanation: 'Balanced rose adds natural warmth to neutral and warm undertones.',
    clothingPairing: 'Organza dupatta, fine knitwear, or pleated midi skirt',
  },
  {
    name: 'Olive Sage',
    hex: '#7C846E',
    category: 'Earth tones',
    explanation: 'Organic green harmonizes across casual and smart-casual layers.',
    clothingPairing: 'Utility overshirt, tailored trousers, or cotton kurti',
  },
  {
    name: 'Espresso Umber',
    hex: '#4E3B31',
    category: 'Deep colors',
    explanation: 'Richer alternative to stark black for coats and footwear.',
    clothingPairing: 'Wool overcoat, leather loafers, or Nehru jacket',
  },
  {
    name: 'Deep Emerald',
    hex: '#244A3D',
    category: 'Jewel tones',
    explanation: 'Creates refined evening contrast for festive and formal events.',
    clothingPairing: 'Evening blazer, silk saree, or velvet kurta',
  },
  {
    name: 'Powder Periwinkle',
    hex: '#8E9BB5',
    category: 'Pastels',
    explanation: 'Cool-leaning dusty blue refreshes crisp daytime shirting.',
    clothingPairing: 'Oxford shirt, wide-leg co-ord, or summer linen',
  },
];

export default function ColorPalettePage() {
  const { user, profile, photos, skinAnalysis, refreshUserData } = useAuth();
  const [depthOverride, setDepthOverride] = useState(
    skinAnalysis?.skinToneDepth || profile?.skinToneDepth || 'Medium'
  );
  const [undertoneOverride, setUndertoneOverride] = useState(
    skinAnalysis?.undertone || profile?.undertone || 'Neutral'
  );
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [savingOverride, setSavingOverride] = useState(false);
  const [selectedColor, setSelectedColor] = useState<ColorSwatch>(
    skinAnalysis?.palette?.[0] ?? DEFAULT_SWATCHES[0]
  );
  const [tryOnCategory, setTryOnCategory] = useState('Blazers');
  const [colorPreviewNote, setColorPreviewNote] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [runningPreview, setRunningPreview] = useState(false);

  const palette = skinAnalysis?.palette?.length ? skinAnalysis.palette : DEFAULT_SWATCHES;
  const categories = ['All', ...Array.from(new Set(palette.map((p) => p.category)))];
  const filteredPalette =
    categoryFilter === 'All' ? palette : palette.filter((p) => p.category === categoryFilter);

  const bodyPhoto = photos.find((p) => p.photoType === 'body');

  const handleManualOverride = async () => {
    if (!user) return;
    setSavingOverride(true);
    try {
      await saveUserStyleProfile(user.uid, {
        ...(profile ?? { fashionCategory: 'womens', onboardingCompleted: true, photoConsent: true }),
        skinToneDepth: depthOverride,
        undertone: undertoneOverride,
      });
      await saveSkinAnalysis({
        id: skinAnalysis?.id || `sa_${Date.now()}`,
        uid: user.uid,
        photoId: skinAnalysis?.photoId,
        skinToneDepth: depthOverride,
        undertone: undertoneOverride,
        colorDirection: `${undertoneOverride} & ${depthOverride} Balanced Spectrum`,
        sampledHex: skinAnalysis?.sampledHex || '#C9A489',
        lightingNote:
          'Updated manually by user. Camera lighting can alter photo tone estimates.',
        palette,
        combinations: skinAnalysis?.combinations ?? [],
      });
      await refreshUserData();
    } finally {
      setSavingOverride(false);
    }
  };

  const handleColorTryOnPreview = async () => {
    setPreviewError('');
    setColorPreviewNote('');
    if (!bodyPhoto) {
      setPreviewError('Upload a full-body photo in the Photo Vault to preview garment colors.');
      return;
    }
    setRunningPreview(true);
    try {
      const res = await apiRequest<{ job: { id: string } }>('/api/v1/tryon/color-preview', {
        method: 'POST',
        body: JSON.stringify({
          bodyPhotoId: bodyPhoto.id,
          garmentCategory: tryOnCategory,
          garmentTitle: `${selectedColor.name} ${tryOnCategory}`,
          targetColor: `${selectedColor.name} (${selectedColor.hex})`,
        }),
      });
      setTimeout(async () => {
        try {
          const statusRes = await apiRequest<{
            job: { fitGuidance?: string; statusMessage?: string };
          }>(`/api/v1/tryon/jobs/${res.job.id}`);
          setColorPreviewNote(
            statusRes.job.fitGuidance ||
              statusRes.job.statusMessage ||
              'Color compatibility evaluation complete.'
          );
        } catch (err) {
          setPreviewError(err instanceof Error ? err.message : 'Unable to check color preview.');
        } finally {
          setRunningPreview(false);
        }
      }, 1500);
    } catch (err) {
      setPreviewError(err instanceof Error ? err.message : 'Color preview failed.');
      setRunningPreview(false);
    }
  };

  return (
    <AppShell
      title="Skin Tone & Color Palette"
      subtitle="LAB color estimation, manual adjustment, and garment color matching"
    >
      <div className="space-y-8">
        {/* Manual Skin Tone / Undertone Adjustment */}
        <section className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl text-[#1C1917]">
                Estimated Tone: {skinAnalysis?.skinToneDepth || depthOverride} ·{' '}
                {skinAnalysis?.undertone || undertoneOverride}
              </h2>
              <p className="text-xs text-[#57534E]">
                Ambient lighting and camera white balance can shift estimates—adjust manually below
                anytime.
              </p>
            </div>
            {skinAnalysis?.sampledHex && (
              <div className="flex items-center gap-2 text-xs text-[#44403C]">
                <span
                  className="w-5 h-5 rounded border border-[#D8CBB8]"
                  style={{ backgroundColor: skinAnalysis.sampledHex }}
                />
                <span className="tabular-nums">Sampled {skinAnalysis.sampledHex}</span>
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1.5">
                Skin Tone Depth
              </label>
              <select
                value={depthOverride}
                onChange={(e) => setDepthOverride(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-sm"
              >
                {SKIN_TONE_DEPTHS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1.5">Undertone</label>
              <select
                value={undertoneOverride}
                onChange={(e) => setUndertoneOverride(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-sm"
              >
                {UNDERTONES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={savingOverride}
              onClick={() => void handleManualOverride()}
              className="px-4 py-2.5 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A]"
            >
              {savingOverride ? 'Updating...' : 'Apply Manual Correction'}
            </button>
          </div>
        </section>

        {/* Personalized Palette Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl text-[#1C1917]">Curated Color Swatches</h2>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    categoryFilter === cat
                      ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                      : 'bg-white text-[#44403C] border-[#DED2C1]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPalette.map((swatch) => (
              <button
                key={swatch.name + swatch.hex}
                type="button"
                onClick={() => setSelectedColor(swatch)}
                className={`text-left bg-white border rounded-xl overflow-hidden transition-colors ${
                  selectedColor.hex === swatch.hex
                    ? 'border-[#1C1917] ring-1 ring-[#1C1917]'
                    : 'border-[#E4DACB] hover:border-[#8B5E4B]'
                }`}
              >
                <div className="h-24 w-full" style={{ backgroundColor: swatch.hex }} />
                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-xl text-[#1C1917]">{swatch.name}</h3>
                    <span className="text-xs font-mono text-[#78716C] tabular-nums">
                      {swatch.hex}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8B5E4B]">{swatch.category}</p>
                  <p className="text-xs text-[#57534E] leading-relaxed">{swatch.explanation}</p>
                  <p className="text-xs text-[#1C1917] pt-1">
                    <span className="font-medium">Pair with: </span>
                    {swatch.clothingPairing}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Color Matching & Color Try-On Evaluation */}
        <section className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-[#8B5E4B]">
                <Palette className="w-4 h-4" />
                <span>Color Matching & Garment Evaluation</span>
              </div>
              <h2 className="font-serif text-2xl text-[#1C1917]">
                Evaluate {selectedColor.name} ({selectedColor.hex}) on Your Photo
              </h2>
            </div>
            <Link to="/try-on" className="text-xs font-medium text-[#1C1917] underline">
              Open Full Try-On Studio
            </Link>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1.5">
                Clothing Category
              </label>
              <select
                value={tryOnCategory}
                onChange={(e) => setTryOnCategory(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-sm"
              >
                {['Blazers', 'Shirts', 'Blouses', 'Oversized T-shirts', 'Straight kurtis', 'Coats'].map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  )
                )}
              </select>
            </div>
            <div className="flex items-center gap-3 p-2.5 bg-[#FAF7F2] border border-[#E4DACB] rounded-lg">
              <span
                className="w-7 h-7 rounded border border-[#D8CBB8] shrink-0"
                style={{ backgroundColor: selectedColor.hex }}
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#1C1917] truncate">{selectedColor.name}</p>
                <p className="text-[11px] text-[#78716C] tabular-nums">{selectedColor.hex}</p>
              </div>
            </div>
            <button
              type="button"
              disabled={runningPreview}
              onClick={() => void handleColorTryOnPreview()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] disabled:opacity-60"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>{runningPreview ? 'Evaluating...' : 'Evaluate Color on Photo'}</span>
            </button>
          </div>

          {previewError && (
            <div className="p-3.5 bg-[#FDF2F2] border border-[#E5B8B8] rounded-lg flex items-start gap-2 text-xs text-[#8C2D2D]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{previewError}</span>
            </div>
          )}

          {colorPreviewNote && (
            <div className="p-4 bg-[#F5EFE6] border border-[#DED2C1] rounded-lg space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#1C1917]">
                <CheckCircle2 className="w-4 h-4 text-[#8B5E4B]" />
                <span>Gemini Color Harmony & Drape Evaluation</span>
              </div>
              <p className="text-xs text-[#44403C] leading-relaxed">{colorPreviewNote}</p>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
