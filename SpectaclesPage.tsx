import { Columns, Eye, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EditorialImage } from '../components/EditorialImage';
import { useAuth } from '../contexts/AuthContext';
import { EDITORIAL_IMAGES } from '../data/options';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';

interface SpectacleItem {
  id: string;
  name: string;
  frameStyle: string;
  usage: string;
  bestFaceShapes: string[];
  whyItWorks: string;
}

export default function SpectaclesPage() {
  const { faceAnalysis, profile } = useAuth();
  const [frames, setFrames] = useState<SpectacleItem[]>([]);
  const [usageFilter, setUsageFilter] = useState('All');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [aiEyewearNote, setAiEyewearNote] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);

  useEffect(() => {
    apiRequest<{ spectacles: SpectacleItem[] }>('/api/v1/recommendations/catalog')
      .then((res) => setFrames(res.spectacles ?? []))
      .catch(() => undefined);
  }, []);

  const refreshAiFrames = async () => {
    setLoadingAi(true);
    try {
      const res = await apiRequest<{ recommendations: Array<{ name: string; explanation: string }> }>(
        '/api/v1/recommendations/spectacles',
        {
          method: 'POST',
          body: JSON.stringify({
            section: 'spectacles',
            profile: {
              faceShape: faceAnalysis?.faceShape ?? 'Oval',
              fashionCategory: profile?.fashionCategory,
              stylePreferences: profile?.stylePreferences,
            },
          }),
        }
      );
      if (res.recommendations?.length) {
        setAiEyewearNote(
          res.recommendations.map((r) => `${r.name}: ${r.explanation}`).join(' | ')
        );
      }
    } finally {
      setLoadingAi(false);
    }
  };

  const filtered = frames.filter((f) => usageFilter === 'All' || f.usage === usageFilter);
  const compared = frames.filter((f) => compareIds.includes(f.id));

  return (
    <AppShell
      title="Spectacles & Sunglasses"
      subtitle={`Face geometry reference: ${faceAnalysis?.faceShape || 'Oval (default estimate)'}`}
      actions={
        <button
          type="button"
          disabled={loadingAi}
          onClick={() => void refreshAiFrames()}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingAi ? 'animate-spin' : ''}`} />
          <span>{loadingAi ? 'Refreshing...' : 'AI Eyewear Advice'}</span>
        </button>
      }
    >
      <div className="space-y-6">
        <div className="bg-white border border-[#E4DACB] rounded-xl overflow-hidden grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 bg-[#F2ECE1] min-h-[220px]">
            <EditorialImage
              src={EDITORIAL_IMAGES.eyewearAccessories}
              alt="Tortoiseshell and champagne gold eyewear styling"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 space-y-3 flex flex-col justify-center">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#8B5E4B]">
              <Eye className="w-4 h-4" />
              <span>Facial Balance Guidance</span>
            </div>
            <h2 className="font-serif text-2xl text-[#1C1917]">
              Balanced frames for {faceAnalysis?.faceShape || 'your facial proportions'}
            </h2>
            <p className="text-xs text-[#57534E] leading-relaxed">
              Eyewear recommendations balance contrast against cheekbones, brow width, and jawlines.
              Frame fit depends on bridge width and personal comfort—no frame is guaranteed to suit
              everyone without trying physical proportions.
            </p>
            {aiEyewearNote && (
              <p className="text-xs text-[#1C1917] bg-[#F5EFE6] p-3 rounded-lg border border-[#E4DACB]">
                {aiEyewearNote}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', 'Everyday spectacles', 'Fashion spectacles', 'Sunglasses'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setUsageFilter(tab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                usageFilter === tab
                  ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                  : 'bg-white text-[#44403C] border-[#DED2C1]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {compared.length === 2 && (
          <div className="bg-[#F5EFE6] border border-[#D8CBB8] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl text-[#1C1917]">Frame Comparison</h3>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-xs underline text-[#57534E]"
              >
                Clear
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {compared.map((f) => (
                <div key={f.id} className="bg-white border border-[#E4DACB] rounded-lg p-4 space-y-1.5">
                  <p className="text-xs text-[#8B5E4B]">{f.frameStyle} · {f.usage}</p>
                  <p className="font-serif text-lg text-[#1C1917]">{f.name}</p>
                  <p className="text-xs text-[#57534E]">{f.whyItWorks}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((frame) => {
            const isComparing = compareIds.includes(frame.id);
            return (
              <div
                key={frame.id}
                className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <p className="text-xs text-[#8B5E4B]">
                    {frame.frameStyle} · {frame.usage}
                  </p>
                  <h3 className="font-serif text-xl text-[#1C1917]">{frame.name}</h3>
                  <p className="text-xs text-[#57534E] leading-relaxed">{frame.whyItWorks}</p>
                  <p className="text-[11px] text-[#78716C]">
                    Works well with: {frame.bestFaceShapes.join(', ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCompareIds((prev) =>
                      prev.includes(frame.id)
                        ? prev.filter((x) => x !== frame.id)
                        : prev.length < 2
                          ? [...prev, frame.id]
                          : [prev[1], frame.id]
                    )
                  }
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium border ${
                    isComparing
                      ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                      : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                  }`}
                >
                  <Columns className="w-3.5 h-3.5" />
                  <span>{isComparing ? 'Comparing' : 'Compare Frame'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
