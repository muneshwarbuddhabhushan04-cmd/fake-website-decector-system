import { AlertCircle, RefreshCw, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EditorialImage } from '../components/EditorialImage';
import { useAuth } from '../contexts/AuthContext';
import { FIT_PREFERENCES, OCCASION_OPTIONS } from '../data/options';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';
import type { ClothingRecommendation } from '../types/fitystyle';

interface CatalogItem {
  id: string;
  name: string;
  category: string;
  section: string;
  genderTarget: string;
  aesthetics: string[];
  fits: string[];
  recommendedColors: Array<{ name: string; hex: string }>;
  occasions: string[];
  tryOnSupported: boolean;
  tryOnNote: string;
  stylingSummary: string;
  editorialImage: string;
}

export default function ClothingRecommendationsPage() {
  const { profile, faceAnalysis, bodyAnalysis, skinAnalysis } = useAuth();
  const [cultureFilter, setCultureFilter] = useState<'all' | 'western' | 'indian'>('all');
  const [fitFilter, setFitFilter] = useState('All');
  const [occasionFilter, setOccasionFilter] = useState('All');
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [aiPicks, setAiPicks] = useState<ClothingRecommendation[]>([]);
  const [loadingAi, setLoadingAi] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ garments: CatalogItem[] }>('/api/v1/recommendations/catalog')
      .then((res) => setCatalog(res.garments))
      .catch(() => undefined);
  }, []);

  const generatePersonalizedPicks = async () => {
    setError('');
    setLoadingAi(true);
    try {
      const res = await apiRequest<{ recommendations: ClothingRecommendation[] }>(
        '/api/v1/recommendations/clothing',
        {
          method: 'POST',
          body: JSON.stringify({
            section: 'clothing',
            cultureFilter,
            fitFilter: fitFilter === 'All' ? undefined : fitFilter,
            occasion: occasionFilter === 'All' ? undefined : occasionFilter,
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
              occasions: profile?.occasions,
            },
          }),
        }
      );
      setAiPicks(res.recommendations ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate clothing recommendations.');
    } finally {
      setLoadingAi(false);
    }
  };

  const filteredCatalog = catalog.filter((item) => {
    if (cultureFilter === 'western' && item.section.startsWith('indian')) return false;
    if (cultureFilter === 'indian' && !item.section.startsWith('indian')) return false;
    if (fitFilter !== 'All' && !item.fits.includes(fitFilter)) return false;
    if (occasionFilter !== 'All' && !item.occasions.includes(occasionFilter)) return false;
    return true;
  });

  return (
    <AppShell
      title="Clothing Recommendations"
      subtitle="Western & Indian garments curated for styling inspiration and virtual try-on"
      actions={
        <button
          type="button"
          disabled={loadingAi}
          onClick={() => void generatePersonalizedPicks()}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingAi ? 'animate-spin' : ''}`} />
          <span>{loadingAi ? 'Curating...' : 'Generate AI Picks'}</span>
        </button>
      }
    >
      <div className="space-y-8">
        {/* Filter bar */}
        <div className="bg-white border border-[#E4DACB] rounded-xl p-4 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#F2ECE1] rounded-lg">
            {[
              { id: 'all', label: 'All Wardrobes' },
              { id: 'western', label: 'Western' },
              { id: 'indian', label: 'Indian' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCultureFilter(tab.id as 'all' | 'western' | 'indian')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                  cultureFilter === tab.id
                    ? 'bg-[#1C1917] text-[#FAF7F2]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={fitFilter}
            onChange={(e) => setFitFilter(e.target.value)}
            className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-xs"
          >
            <option value="All">All Fits (Baggy, Slim, Regular...)</option>
            {FIT_PREFERENCES.map((f) => (
              <option key={f} value={f}>
                {f} Fit
              </option>
            ))}
          </select>

          <select
            value={occasionFilter}
            onChange={(e) => setOccasionFilter(e.target.value)}
            className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-xs"
          >
            <option value="All">All Occasions</option>
            {OCCASION_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="p-4 bg-[#FDF2F2] border border-[#E5B8B8] rounded-xl flex items-start gap-2.5 text-sm text-[#8C2D2D]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Gemini Personalized Picks */}
        {aiPicks.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-serif text-2xl text-[#1C1917]">AI-Curated For Your Profile</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {aiPicks.map((pick) => (
                <div
                  key={pick.id + pick.name}
                  className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <p className="text-xs text-[#8B5E4B]">
                      {pick.category} · {pick.style} · {pick.fit}
                    </p>
                    <h3 className="font-serif text-xl text-[#1C1917]">{pick.name}</h3>
                    <div className="flex items-center gap-2 text-xs text-[#44403C]">
                      <span
                        className="w-4 h-4 rounded-sm border border-[#D8CBB8]"
                        style={{ backgroundColor: pick.colorHex || '#D8C3A5' }}
                      />
                      <span>
                        {pick.suggestedColor} · {pick.occasion}
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] leading-relaxed">{pick.explanation}</p>
                  </div>
                  <Link
                    to="/try-on"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] underline pt-2"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Evaluate in Try-On Studio</span>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Structured Catalog */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl text-[#1C1917]">Atelier Wardrobe Index</h2>
            <p className="text-xs text-[#78716C] tabular-nums">
              {filteredCatalog.length} pieces shown
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCatalog.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-[#E4DACB] rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] bg-[#F2ECE1]">
                    <EditorialImage
                      src={item.editorialImage}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-2.5">
                    <p className="text-xs text-[#8B5E4B]">
                      {item.category} · {item.fits.slice(0, 2).join(' / ')}
                    </p>
                    <h3 className="font-serif text-xl text-[#1C1917]">{item.name}</h3>
                    <p className="text-xs text-[#57534E] leading-relaxed">{item.stylingSummary}</p>
                    <div className="flex items-center gap-2 pt-1">
                      {item.recommendedColors.map((c) => (
                        <span
                          key={c.hex}
                          className="w-4 h-4 rounded-sm border border-[#D8CBB8]"
                          style={{ backgroundColor: c.hex }}
                          title={c.name}
                        />
                      ))}
                      <span className="text-[11px] text-[#78716C]">
                        {item.occasions.slice(0, 2).join(' · ')}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-[#EFE8DC] flex items-center justify-between text-xs">
                  <span className="text-[#57534E]">
                    {item.tryOnSupported ? 'VTON Supported' : 'Styling Inspiration Only'}
                  </span>
                  <Link to="/try-on" className="font-medium text-[#1C1917] underline">
                    Try-On Studio
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
