import { AlertCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getCachedPhotoDataUrl } from '../components/PrivatePhotoPreview';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';
import { saveBodyAnalysis, saveFaceAnalysis, saveSkinAnalysis } from '../services/firestoreService';
import { analyzeImageLocally } from '../utils/imageVision';

export default function AnalysisPage() {
  const { user, profile, photos, faceAnalysis, bodyAnalysis, skinAnalysis, refreshUserData } =
    useAuth();
  const [running, setRunning] = useState<'face' | 'body' | 'all' | null>(null);
  const [consentChecked, setConsentChecked] = useState(profile?.photoConsent ?? true);
  const [error, setError] = useState('');

  const facePhoto = photos.find((p) => p.photoType === 'face');
  const bodyPhoto = photos.find((p) => p.photoType === 'body');

  const runFaceAndSkin = async () => {
    if (!user || !facePhoto) return;
    if (!consentChecked) {
      setError('Please confirm consent before running photo analysis.');
      return;
    }
    setError('');
    setRunning('face');
    try {
      const cachedUrl = getCachedPhotoDataUrl(facePhoto.id);
      let sampledHex: string | undefined;
      let labSummary: string | undefined;
      if (cachedUrl) {
        const local = await analyzeImageLocally(cachedUrl, 'face');
        sampledHex = local.labSample?.sampledHex;
        labSummary = local.labSample?.summary;
      }

      const [faceRes, skinRes] = await Promise.all([
        apiRequest<{ analysis: Record<string, unknown> }>('/api/v1/analysis/face', {
          method: 'POST',
          body: JSON.stringify({
            photoId: facePhoto.id,
            imageDataUrl: cachedUrl,
            consentConfirmed: true,
            fashionCategory: profile?.fashionCategory ?? 'unisex',
          }),
        }),
        apiRequest<{ analysis: Record<string, unknown> }>('/api/v1/analysis/skin', {
          method: 'POST',
          body: JSON.stringify({
            photoId: facePhoto.id,
            imageDataUrl: cachedUrl,
            consentConfirmed: true,
            sampledHex,
            labSummary,
          }),
        }),
      ]);

      await saveFaceAnalysis({
        id: `fa_${Date.now()}`,
        uid: user.uid,
        photoId: facePhoto.id,
        ...(faceRes.analysis as any),
      });
      await saveSkinAnalysis({
        id: `sa_${Date.now()}`,
        uid: user.uid,
        photoId: facePhoto.id,
        ...(skinRes.analysis as any),
      });
      await refreshUserData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Face analysis failed.');
    } finally {
      setRunning(null);
    }
  };

  const runBody = async () => {
    if (!user || !bodyPhoto) return;
    if (!consentChecked) {
      setError('Please confirm consent before running photo analysis.');
      return;
    }
    setError('');
    setRunning('body');
    try {
      const cachedUrl = getCachedPhotoDataUrl(bodyPhoto.id);
      const bodyRes = await apiRequest<{ analysis: Record<string, unknown> }>(
        '/api/v1/analysis/body',
        {
          method: 'POST',
          body: JSON.stringify({
            photoId: bodyPhoto.id,
            imageDataUrl: cachedUrl,
            consentConfirmed: true,
            fashionCategory: profile?.fashionCategory ?? 'unisex',
            heightText: profile?.heightValue
              ? `${profile.heightValue} ${profile.heightUnit ?? 'cm'}`
              : undefined,
          }),
        }
      );

      await saveBodyAnalysis({
        id: `ba_${Date.now()}`,
        uid: user.uid,
        photoId: bodyPhoto.id,
        ...(bodyRes.analysis as any),
      });
      await refreshUserData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Body analysis failed.');
    } finally {
      setRunning(null);
    }
  };

  return (
    <AppShell
      title="AI Appearance & Proportion Analysis"
      subtitle="Transparent visual estimates for styling inspiration—never rigid measurements"
      actions={
        <Link
          to="/photos"
          className="px-4 py-2 bg-white border border-[#DED2C1] text-xs font-medium rounded-lg hover:bg-[#F2ECE1] whitespace-nowrap"
        >
          Manage Photos
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="bg-[#F5EFE6] border border-[#E4DACB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <label className="flex items-center gap-2.5 text-xs text-[#44403C] cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="accent-[#1C1917]"
            />
            <ShieldCheck className="w-4 h-4 text-[#8B5E4B] shrink-0" />
            <span>
              I confirm consent to analyze my stored photographs for face shape, body silhouette,
              and color direction estimates.
            </span>
          </label>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!facePhoto || running !== null}
              onClick={() => void runFaceAndSkin()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] disabled:opacity-40 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${running === 'face' ? 'animate-spin' : ''}`} />
              <span>{running === 'face' ? 'Analyzing Face...' : 'Analyze Face & Skin'}</span>
            </button>
            <button
              type="button"
              disabled={!bodyPhoto || running !== null}
              onClick={() => void runBody()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#1C1917] text-[#1C1917] text-xs font-medium rounded-lg hover:bg-[#F2ECE1] disabled:opacity-40 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${running === 'body' ? 'animate-spin' : ''}`} />
              <span>{running === 'body' ? 'Analyzing Body...' : 'Analyze Body'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-[#FDF2F2] border border-[#E5B8B8] rounded-xl flex items-start gap-2.5 text-sm text-[#8C2D2D]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Face Geometry */}
          <section className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFE8DC] pb-3">
              <div>
                <p className="text-xs text-[#8B5E4B]">Facial Geometry Estimate</p>
                <h2 className="font-serif text-2xl text-[#1C1917]">
                  {faceAnalysis?.faceShape || 'Not Analyzed Yet'}
                </h2>
              </div>
              <Link to="/spectacles" className="text-xs font-medium text-[#1C1917] underline">
                View Frames
              </Link>
            </div>

            {faceAnalysis ? (
              <div className="space-y-4 text-sm text-[#44403C]">
                <p className="leading-relaxed">{faceAnalysis.visibleProportions}</p>
                <div className="p-3.5 bg-[#FAF7F2] border border-[#E4DACB] rounded-lg text-xs">
                  <span className="font-medium text-[#1C1917]">Confidence & Lighting Note: </span>
                  {faceAnalysis.confidenceNote}
                </div>
                {faceAnalysis.spectacleRecommendations?.length ? (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#8B5E4B]">
                      Recommended Eyewear Shapes
                    </p>
                    {faceAnalysis.spectacleRecommendations.map((s) => (
                      <p key={s.frameStyle} className="text-xs text-[#44403C]">
                        <span className="font-medium text-[#1C1917]">{s.frameStyle}:</span>{' '}
                        {s.reason}
                      </p>
                    ))}
                  </div>
                ) : null}
                <p className="text-[11px] text-[#78716C] border-t border-[#EFE8DC] pt-3">
                  {faceAnalysis.disclaimer}
                </p>
              </div>
            ) : (
              <p className="text-sm text-[#57534E]">
                {facePhoto
                  ? 'Click "Analyze Face & Skin" above to run Gemini geometry estimation.'
                  : 'Upload a face photograph in the Photo Vault to unlock face & eyewear estimates.'}
              </p>
            )}
          </section>

          {/* Body Proportion */}
          <section className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFE8DC] pb-3">
              <div>
                <p className="text-xs text-[#8B5E4B]">Silhouette Reference</p>
                <h2 className="font-serif text-2xl text-[#1C1917]">
                  {bodyAnalysis?.estimatedBodyType || profile?.bodyType || 'Not Analyzed Yet'}
                </h2>
              </div>
              <Link to="/profile" className="text-xs font-medium text-[#1C1917] underline">
                Override Manually
              </Link>
            </div>

            {bodyAnalysis ? (
              <div className="space-y-3 text-xs text-[#44403C]">
                <p>
                  <span className="font-medium text-[#1C1917]">Shoulder Proportion: </span>
                  {bodyAnalysis.shoulderProportion}
                </p>
                <p>
                  <span className="font-medium text-[#1C1917]">Waist & Hip Balance: </span>
                  {bodyAnalysis.waistHipRelationship}
                </p>
                <p>
                  <span className="font-medium text-[#1C1917]">Torso & Leg Proportions: </span>
                  {bodyAnalysis.torsoLegBalance}
                </p>
                <p>
                  <span className="font-medium text-[#1C1917]">Posture Note: </span>
                  {bodyAnalysis.postureObservations}
                </p>
                {bodyAnalysis.fitSuggestions?.length ? (
                  <div className="pt-2 space-y-1">
                    <p className="font-semibold uppercase tracking-wider text-[#8B5E4B]">
                      Silhouette & Fit Ideas
                    </p>
                    <ul className="list-disc pl-4 space-y-1">
                      {bodyAnalysis.fitSuggestions.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <p className="text-[11px] text-[#78716C] border-t border-[#EFE8DC] pt-3">
                  {bodyAnalysis.disclaimer}
                </p>
              </div>
            ) : (
              <p className="text-sm text-[#57534E]">
                {bodyPhoto
                  ? 'Click "Analyze Body" above to run Gemini silhouette estimation.'
                  : 'Upload a full-body photograph in the Photo Vault to estimate proportions.'}
              </p>
            )}
          </section>
        </div>

        {/* Skin Tone Summary Strip */}
        <section className="bg-white border border-[#E4DACB] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#8B5E4B]">Skin Tone & Undertone Estimate</p>
            <h2 className="font-serif text-2xl text-[#1C1917]">
              {skinAnalysis
                ? `${skinAnalysis.skinToneDepth} · ${skinAnalysis.undertone} Undertone`
                : 'Awaiting Skin Color Analysis'}
            </h2>
            <p className="text-xs text-[#57534E]">
              {skinAnalysis?.lightingNote ||
                'Lighting and camera white balance can shift color results; you can manually adjust anytime.'}
            </p>
          </div>
          <Link
            to="/colors"
            className="px-4 py-2.5 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] shrink-0"
          >
            Explore Color Palette
          </Link>
        </section>
      </div>
    </AppShell>
  );
}
