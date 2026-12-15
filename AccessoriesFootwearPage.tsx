import { RefreshCw, Watch } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { OCCASION_OPTIONS } from '../data/options';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';
import type { ClothingRecommendation } from '../types/fitystyle';

export default function AccessoriesFootwearPage() {
  const { profile, skinAnalysis } = useAuth();
  const [occasion, setOccasion] = useState('Office');
  const [items, setItems] = useState<ClothingRecommendation[]>([]);
  const [loading, setLoading] = useState(false);

  const generatePicks = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ recommendations: ClothingRecommendation[] }>(
        '/api/v1/recommendations/accessories',
        {
          method: 'POST',
          body: JSON.stringify({
            section: 'accessories',
            occasion,
            profile: {
              fashionCategory: profile?.fashionCategory,
              skinToneDepth: skinAnalysis?.skinToneDepth ?? profile?.skinToneDepth,
              undertone: skinAnalysis?.undertone ?? profile?.undertone,
              stylePreferences: profile?.stylePreferences,
            },
          }),
        }
      );
      setItems(res.recommendations ?? []);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell
      title="Accessories & Footwear"
      subtitle="Watches, bags, jewelry, scarves, sneakers, loafers, and ethnic footwear"
    >
      <div className="space-y-6">
        <div className="bg-white border border-[#E4DACB] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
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
          <button
            type="button"
            disabled={loading}
            onClick={() => void generatePicks()}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Curating...' : 'Curate Accessories & Footwear'}</span>
          </button>
        </div>

        {items.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => (
              <div
                key={item.id + item.name}
                className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs text-[#8B5E4B]">
                  <span>{item.category} · {item.style}</span>
                  <Watch className="w-3.5 h-3.5" />
                </div>
                <h3 className="font-serif text-xl text-[#1C1917]">{item.name}</h3>
                <div className="flex items-center gap-2 text-xs text-[#44403C]">
                  <span
                    className="w-4 h-4 rounded-sm border border-[#D8CBB8]"
                    style={{ backgroundColor: item.colorHex || '#8B5E4B' }}
                  />
                  <span>{item.suggestedColor} · {item.occasion}</span>
                </div>
                <p className="text-xs text-[#57534E] leading-relaxed">{item.explanation}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E4DACB] rounded-xl p-10 text-center space-y-3">
            <h2 className="font-serif text-2xl text-[#1C1917]">Finishing Touches</h2>
            <p className="text-sm text-[#57534E] max-w-md mx-auto">
              Select an occasion above to curate watches, earrings, bags, loafers, sneakers, and
              ethnic footwear matched to your color palette.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
