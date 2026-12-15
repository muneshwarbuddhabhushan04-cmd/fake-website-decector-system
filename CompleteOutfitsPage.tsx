import { AlertCircle, Bookmark, Check, Columns, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { OCCASION_OPTIONS } from '../data/options';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';
import { saveOutfitRecord } from '../services/firestoreService';
import type { OutfitItem } from '../types/fitystyle';

interface GeneratedOutfit {
  id: string;
  title: string;
  occasion: string;
  aesthetic: string;
  fashionCategory: string;
  colorPalette: string[];
  items: OutfitItem[];
  whyItWorks: string;
}

export default function CompleteOutfitsPage() {
  const { user, profile, faceAnalysis, bodyAnalysis, skinAnalysis, refreshUserData } = useAuth();
  const [occasion, setOccasion] = useState('Office');
  const [cultureFilter, setCultureFilter] = useState<'all' | 'western' | 'indian'>('all');
  const [outfits, setOutfits] = useState<GeneratedOutfit[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ outfits: GeneratedOutfit[] }>(
        '/api/v1/recommendations/outfits',
        {
          method: 'POST',
          body: JSON.stringify({
            section: 'outfits',
            occasion,
            cultureFilter,
            profile: {
              fashionCategory: profile?.fashionCategory,
              heightValue: profile?.heightValue,
              heightUnit: profile?.heightUnit,
              bodyType: bodyAnalysis?.estimatedBodyType ?? profile?.bodyType,
              skinToneDepth: skinAnalysis?.skinToneDepth ?? profile?.skinToneDepth,
              undertone: skinAnalysis?.undertone ?? profile?.undertone,
              faceShape: faceAnalysis?.faceShape,
              stylePreferences: profile?.stylePreferences,
              fitPreferences: profile?.fitPreferences,
            },
          }),
        }
      );
      setOutfits(res.outfits ?? []);
      setCompareIds([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate outfits.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (outfit: GeneratedOutfit) => {
    if (!user) return;
    const id = `out_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    await saveOutfitRecord({
      id,
      uid: user.uid,
      title: outfit.title,
      occasion: outfit.occasion || occasion,
      fashionCategory: outfit.fashionCategory || profile?.fashionCategory,
      aesthetic: outfit.aesthetic,
      whyItWorks: outfit.whyItWorks,
      items: outfit.items,
    });
    setSavedIds((prev) => [...prev, outfit.id]);
    await refreshUserData();
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id]
    );
  };

  const comparedOutfits = outfits.filter((o) => compareIds.includes(o.id));

  return (
    <AppShell
      title="Complete Outfit Generator"
      subtitle="Full head-to-toe Western & Indian outfit pairings with styling explanations"
    >
      <div className="space-y-6">
        <div className="bg-white border border-[#E4DACB] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="px-3.5 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-sm"
            >
              {OCCASION_OPTIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-[#F2ECE1] rounded-lg">
              {[
                { id: 'all', label: 'Western + Indian' },
                { id: 'western', label: 'Western' },
                { id: 'indian', label: 'Indian' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCultureFilter(t.id as 'all' | 'western' | 'indian')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                    cultureFilter === t.id ? 'bg-[#1C1917] text-[#FAF7F2]' : 'text-[#57534E]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGenerate()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Composing Outfits...' : outfits.length ? 'Regenerate Outfits' : 'Generate Complete Outfits'}</span>
          </button>
        </div>

        {error && (
          <div className="p-4 bg-[#FDF2F2] border border-[#E5B8B8] rounded-xl flex items-start gap-2.5 text-sm text-[#8C2D2D]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {comparedOutfits.length === 2 && (
          <div className="bg-[#F5EFE6] border border-[#D8CBB8] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-[#1C1917]">Side-by-Side Outfit Comparison</h2>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-xs underline text-[#57534E]"
              >
                Clear Comparison
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              {comparedOutfits.map((o) => (
                <div key={o.id} className="bg-white border border-[#E4DACB] rounded-lg p-5 space-y-3">
                  <h3 className="font-serif text-xl text-[#1C1917]">{o.title}</h3>
                  <p className="text-xs text-[#8B5E4B]">
                    {o.occasion} · {o.aesthetic}
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#44403C]">
                    {o.items.map((it, idx) => (
                      <li key={idx}>
                        <span className="font-medium text-[#1C1917]">{it.slot}:</span> {it.name} ({it.fit}, {it.color})
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-[#57534E] pt-1">{o.whyItWorks}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {outfits.length === 0 && !loading ? (
          <div className="bg-white border border-[#E4DACB] rounded-xl p-10 text-center space-y-3">
            <h2 className="font-serif text-2xl text-[#1C1917]">Ready to compose your outfits</h2>
            <p className="text-sm text-[#57534E] max-w-md mx-auto">
              Choose an occasion and click "Generate Complete Outfits" to receive 4 tailored
              combinations matched to your body proportions, skin tone palette, and fits.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {outfits.map((outfit) => {
              const isSaved = savedIds.includes(outfit.id);
              const isComparing = compareIds.includes(outfit.id);
              return (
                <article
                  key={outfit.id}
                  className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#8B5E4B]">
                          {outfit.occasion} · {outfit.aesthetic}
                        </p>
                        <h3 className="font-serif text-2xl text-[#1C1917] mt-0.5">{outfit.title}</h3>
                      </div>
                      <div className="flex gap-1">
                        {(outfit.colorPalette ?? []).slice(0, 4).map((hex) => (
                          <span
                            key={hex}
                            className="w-4 h-4 rounded-sm border border-[#D8CBB8]"
                            style={{ backgroundColor: hex.startsWith('#') ? hex : '#D8C3A5' }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-[#EFE8DC] border-y border-[#EFE8DC]">
                      {outfit.items.map((item, idx) => (
                        <div key={idx} className="py-2 flex items-center justify-between gap-3 text-xs">
                          <span className="text-[#78716C] w-24 shrink-0">{item.slot}</span>
                          <span className="font-medium text-[#1C1917] flex-1">{item.name}</span>
                          <span className="text-[#57534E] shrink-0">
                            {item.fit} · {item.color}
                          </span>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs text-[#57534E] leading-relaxed">{outfit.whyItWorks}</p>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCompare(outfit.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
                        isComparing
                          ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                          : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                      }`}
                    >
                      <Columns className="w-3.5 h-3.5" />
                      <span>{isComparing ? 'Selected to Compare' : 'Compare'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSaved}
                      onClick={() => void handleSave(outfit)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] disabled:opacity-60"
                    >
                      {isSaved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                      <span>{isSaved ? 'Saved' : 'Save Outfit'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
