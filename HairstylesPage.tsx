import { RefreshCw, Scissors } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { HAIR_LENGTHS, HAIR_TEXTURES } from '../data/options';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';
import type { ClothingRecommendation } from '../types/fitystyle';

interface HairItem {
  id: string;
  name: string;
  length: string;
  textures: string[];
  bestFaceShapes: string[];
  description: string;
}

export default function HairstylesPage() {
  const { profile, faceAnalysis } = useAuth();
  const [texture, setTexture] = useState(profile?.hairTexture ?? 'Wavy');
  const [lengthPref, setLengthPref] = useState('All');
  const [catalog, setCatalog] = useState<HairItem[]>([]);
  const [aiHair, setAiHair] = useState<ClothingRecommendation[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest<{ hairstyles: HairItem[] }>('/api/v1/recommendations/catalog')
      .then((res) => setCatalog(res.hairstyles ?? []))
      .catch(() => undefined);
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ recommendations: ClothingRecommendation[] }>(
        '/api/v1/recommendations/hairstyles',
        {
          method: 'POST',
          body: JSON.stringify({
            section: 'hairstyles',
            profile: {
              faceShape: faceAnalysis?.faceShape ?? 'Oval',
              hairTexture: texture,
              hairLength: lengthPref === 'All' ? profile?.hairLength : lengthPref,
              fashionCategory: profile?.fashionCategory,
              stylePreferences: profile?.stylePreferences,
            },
          }),
        }
      );
      setAiHair(res.recommendations ?? []);
    } finally {
      setLoading(false);
    }
  };

  const filtered = catalog.filter((h) => {
    if (texture !== 'Not sure' && !h.textures.includes(texture)) return false;
    if (lengthPref !== 'All' && lengthPref !== 'Open to change' && h.length !== lengthPref) {
      return false;
    }
    return true;
  });

  return (
    <AppShell
      title="Hairstyle Recommendations"
      subtitle={`Tailored to ${faceAnalysis?.faceShape || 'your face geometry'} and ${texture} texture`}
      actions={
        <button
          type="button"
          disabled={loading}
          onClick={() => void handleGenerate()}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Curating...' : 'Generate AI Hairstyles'}</span>
        </button>
      }
    >
      <div className="space-y-6">
        <div className="bg-white border border-[#E4DACB] rounded-xl p-5 grid sm:grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-[#44403C] mb-2">Hair Texture</p>
            <div className="flex flex-wrap gap-2">
              {HAIR_TEXTURES.map((ht) => (
                <button
                  key={ht}
                  type="button"
                  onClick={() => setTexture(ht)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    texture === ht
                      ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                      : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                  }`}
                >
                  {ht}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#44403C] mb-2">Length Preference</p>
            <div className="flex flex-wrap gap-2">
              {['All', ...HAIR_LENGTHS].map((hl) => (
                <button
                  key={hl}
                  type="button"
                  onClick={() => setLengthPref(hl)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    lengthPref === hl
                      ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                      : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                  }`}
                >
                  {hl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {aiHair.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-serif text-2xl text-[#1C1917]">AI Personalized Haircuts</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {aiHair.map((item) => (
                <div
                  key={item.id + item.name}
                  className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-2"
                >
                  <p className="text-xs text-[#8B5E4B]">
                    {item.fit} · {item.style}
                  </p>
                  <h3 className="font-serif text-xl text-[#1C1917]">{item.name}</h3>
                  <p className="text-xs text-[#57534E] leading-relaxed">{item.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs text-[#8B5E4B]">
                <span>{item.length} Length</span>
                <Scissors className="w-3.5 h-3.5" />
              </div>
              <h3 className="font-serif text-xl text-[#1C1917]">{item.name}</h3>
              <p className="text-xs text-[#57534E] leading-relaxed">{item.description}</p>
              <p className="text-[11px] text-[#78716C]">
                Textures: {item.textures.join(', ')} · Best for: {item.bestFaceShapes.join(', ')}
              </p>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
