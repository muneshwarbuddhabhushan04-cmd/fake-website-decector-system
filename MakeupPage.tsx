import { Heart, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';

interface MakeupDirection {
  disclaimer: string;
  foundationDirection: string;
  concealerGuidance: string;
  looks: Array<{
    styleName: string;
    blushTone: string;
    lipShade: string;
    eyeshadowPalette: string;
    stylingNote: string;
  }>;
}

export default function MakeupPage() {
  const { profile, skinAnalysis } = useAuth();
  const [data, setData] = useState<MakeupDirection | null>(null);
  const [loading, setLoading] = useState(false);

  const generateMakeup = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<MakeupDirection>('/api/v1/recommendations/makeup', {
        method: 'POST',
        body: JSON.stringify({
          section: 'makeup',
          profile: {
            skinToneDepth: skinAnalysis?.skinToneDepth ?? profile?.skinToneDepth ?? 'Medium',
            undertone: skinAnalysis?.undertone ?? profile?.undertone ?? 'Neutral',
          },
        }),
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell
      title="Makeup & Beauty Direction"
      subtitle="Optional shade direction grounded in skin tone & undertone estimates"
      actions={
        <button
          type="button"
          disabled={loading}
          onClick={() => void generateMakeup()}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Generating...' : 'Generate Beauty Guide'}</span>
        </button>
      }
    >
      <div className="space-y-6">
        <div className="p-4 bg-[#F5EFE6] border border-[#E4DACB] rounded-xl text-xs text-[#57534E]">
          {data?.disclaimer ||
            'Optional styling module: directional shade guidance only. Exact cosmetic product matches cannot be guaranteed from a photograph due to lighting and camera white balance.'}
        </div>

        {data ? (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8B5E4B]">
                  Foundation Shade Direction
                </p>
                <p className="text-sm text-[#1C1917] leading-relaxed">
                  {data.foundationDirection}
                </p>
              </div>
              <div className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8B5E4B]">
                  Concealer Guidance
                </p>
                <p className="text-sm text-[#1C1917] leading-relaxed">{data.concealerGuidance}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {data.looks.map((look) => (
                <div
                  key={look.styleName}
                  className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-xl text-[#1C1917]">{look.styleName}</h3>
                    <Heart className="w-4 h-4 text-[#A96E6B]" />
                  </div>
                  <p className="text-xs text-[#44403C]">
                    <span className="font-medium">Blush:</span> {look.blushTone}
                  </p>
                  <p className="text-xs text-[#44403C]">
                    <span className="font-medium">Lip Shade:</span> {look.lipShade}
                  </p>
                  <p className="text-xs text-[#44403C]">
                    <span className="font-medium">Eyeshadow:</span> {look.eyeshadowPalette}
                  </p>
                  <p className="text-xs text-[#57534E] pt-1">{look.stylingNote}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-[#E4DACB] rounded-xl p-10 text-center space-y-3">
            <h2 className="font-serif text-2xl text-[#1C1917]">Optional Beauty & Color Guidance</h2>
            <p className="text-sm text-[#57534E] max-w-md mx-auto">
              Click "Generate Beauty Guide" to explore Everyday, Natural, Party, and Festive
              blush, lip, and eyeshadow directions matched to your undertone.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
