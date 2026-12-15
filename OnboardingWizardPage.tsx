import { AlertCircle, Camera, Check, ChevronLeft, ChevronRight, Trash2, Upload } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { setCachedPhotoDataUrl } from '../components/PrivatePhotoPreview';
import { useAuth } from '../contexts/AuthContext';
import {
  ACCESSORY_OPTIONS,
  AGE_RANGES,
  BODY_TYPE_META_OPTIONS,
  CLOTHING_CATEGORY_GROUPS,
  FASHION_STYLES,
  FIT_PREFERENCES,
  FOOTWEAR_OPTIONS,
  FRAME_STYLES,
  GENDER_OPTIONS,
  HAIR_LENGTHS,
  HAIR_TEXTURES,
  MENS_BODY_TYPES,
  OCCASION_OPTIONS,
  SKIN_TONE_DEPTHS,
  SPECTACLE_USAGE_OPTIONS,
  UNDERTONES,
  WOMENS_BODY_TYPES,
} from '../data/options';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';
import {
  saveBodyAnalysis,
  saveFaceAnalysis,
  savePhotoMetadata,
  saveSkinAnalysis,
  saveUserStyleProfile,
} from '../services/firestoreService';
import type { FashionCategory, HeightUnit, UserPhotoRecord } from '../types/fitystyle';
import { analyzeImageLocally, readFileAsDataUrl } from '../utils/imageVision';

const TOTAL_STEPS = 11;

function toggleArrayItem(arr: string[], item: string): string[] {
  return arr.includes(item) ? arr.filter((i) => i !== item) : [...arr, item];
}

export default function OnboardingWizardPage() {
  const { user, profile, refreshUserData } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Step 1: Photos + Consent
  const [photoConsent, setPhotoConsent] = useState(profile?.photoConsent ?? false);
  const [facePreview, setFacePreview] = useState<{
    photoId?: string;
    dataUrl: string;
    qualityNotes: string;
    qualityStatus: 'good' | 'fair' | 'needs_retake';
    sampledHex?: string;
    labSummary?: string;
  } | null>(null);
  const [bodyPreview, setBodyPreview] = useState<{
    photoId?: string;
    dataUrl: string;
    qualityNotes: string;
    qualityStatus: 'good' | 'fair' | 'needs_retake';
  } | null>(null);

  // Step 2: Personal Info
  const [ageRange, setAgeRange] = useState(profile?.ageRange ?? '');
  const [gender, setGender] = useState(profile?.gender ?? '');
  const [fashionCategory, setFashionCategory] = useState<FashionCategory>(
    profile?.fashionCategory ?? 'womens'
  );
  const [heightValue, setHeightValue] = useState(profile?.heightValue ?? '');
  const [heightUnit, setHeightUnit] = useState<HeightUnit>(profile?.heightUnit ?? 'cm');

  // Step 3: Body type
  const [bodyType, setBodyType] = useState(profile?.bodyType ?? 'Let AI estimate');
  const [bodyTypeSource, setBodyTypeSource] = useState<'manual' | 'ai_estimated' | 'skipped'>(
    profile?.bodyTypeSource ?? 'ai_estimated'
  );

  // Step 4: Skin tone & hair
  const [skinToneDepth, setSkinToneDepth] = useState(profile?.skinToneDepth ?? 'Medium');
  const [undertone, setUndertone] = useState(profile?.undertone ?? 'Not sure');
  const [hairTexture, setHairTexture] = useState(profile?.hairTexture ?? 'Wavy');
  const [hairLength, setHairLength] = useState(profile?.hairLength ?? 'Medium');

  // Step 5–10
  const [stylePreferences, setStylePreferences] = useState<string[]>(
    profile?.stylePreferences ?? ['Minimalist', 'Smart casual']
  );
  const [fitPreferences, setFitPreferences] = useState<string[]>(
    profile?.fitPreferences ?? ['Regular', 'Relaxed']
  );
  const [clothingCategories, setClothingCategories] = useState<string[]>(
    profile?.clothingCategories ?? ['Shirts', 'Blazers', 'Trousers', 'Straight kurtis']
  );
  const [spectaclesUsage, setSpectaclesUsage] = useState(
    profile?.spectaclesUsage ?? 'Everyday spectacles'
  );
  const [frameStyles, setFrameStyles] = useState<string[]>(
    profile?.frameStyles ?? ['Geometric', 'Wayfarer']
  );
  const [accessories, setAccessories] = useState<string[]>(
    profile?.accessories ?? ['Watches', 'Bags']
  );
  const [footwear, setFootwear] = useState<string[]>(
    profile?.footwear ?? ['Sneakers', 'Loafers']
  );
  const [occasions, setOccasions] = useState<string[]>(
    profile?.occasions ?? ['Everyday', 'Office', 'Casual outing']
  );

  useEffect(() => {
    if (profile) {
      setPhotoConsent(profile.photoConsent);
      setAgeRange(profile.ageRange ?? '');
      setGender(profile.gender ?? '');
      setFashionCategory(profile.fashionCategory ?? 'womens');
      setHeightValue(profile.heightValue ?? '');
      setHeightUnit(profile.heightUnit ?? 'cm');
      if (profile.bodyType) setBodyType(profile.bodyType);
      if (profile.skinToneDepth) setSkinToneDepth(profile.skinToneDepth);
      if (profile.undertone) setUndertone(profile.undertone);
      if (profile.hairTexture) setHairTexture(profile.hairTexture);
      if (profile.hairLength) setHairLength(profile.hairLength);
      if (profile.stylePreferences?.length) setStylePreferences(profile.stylePreferences);
      if (profile.fitPreferences?.length) setFitPreferences(profile.fitPreferences);
      if (profile.clothingCategories?.length) setClothingCategories(profile.clothingCategories);
      if (profile.spectaclesUsage) setSpectaclesUsage(profile.spectaclesUsage);
      if (profile.frameStyles?.length) setFrameStyles(profile.frameStyles);
      if (profile.accessories?.length) setAccessories(profile.accessories);
      if (profile.footwear?.length) setFootwear(profile.footwear);
      if (profile.occasions?.length) setOccasions(profile.occasions);
    }
  }, [profile]);

  const handleFileUpload = async (
    kind: 'face' | 'body',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPG, JPEG, PNG, or WEBP photograph.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Image must be 8 MB or smaller.');
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const localCheck = await analyzeImageLocally(dataUrl, kind);

      const uploadRes = await apiRequest<{
        photo: UserPhotoRecord;
        qualityStatus: 'good' | 'fair' | 'needs_retake';
        qualityNotes: string;
      }>(`/api/v1/uploads/${kind}`, {
        method: 'POST',
        body: JSON.stringify({
          dataUrl,
          fileName: file.name,
          qualityStatus: localCheck.quality.qualityStatus,
          qualityNotes: localCheck.quality.qualityNotes,
        }),
      });

      setCachedPhotoDataUrl(uploadRes.photo.id, dataUrl);
      await savePhotoMetadata({
        id: uploadRes.photo.id,
        uid: user.uid,
        photoType: kind,
        mimeType: uploadRes.photo.mimeType,
        fileName: uploadRes.photo.fileName,
        sizeBytes: uploadRes.photo.sizeBytes,
        qualityStatus: localCheck.quality.qualityStatus,
        qualityNotes: localCheck.quality.qualityNotes,
      });

      if (kind === 'face') {
        setFacePreview({
          photoId: uploadRes.photo.id,
          dataUrl,
          qualityNotes: localCheck.quality.qualityNotes,
          qualityStatus: localCheck.quality.qualityStatus,
          sampledHex: localCheck.labSample?.sampledHex,
          labSummary: localCheck.labSample?.summary,
        });
      } else {
        setBodyPreview({
          photoId: uploadRes.photo.id,
          dataUrl,
          qualityNotes: localCheck.quality.qualityNotes,
          qualityStatus: localCheck.quality.qualityStatus,
        });
      }
      await refreshUserData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image.');
    }
  };

  const persistProgress = async (completed = false) => {
    if (!user) return;
    setSaving(true);
    try {
      await saveUserStyleProfile(user.uid, {
        onboardingCompleted: completed,
        ageRange: ageRange || undefined,
        gender: gender || undefined,
        fashionCategory,
        heightValue: heightValue || undefined,
        heightUnit,
        bodyType,
        bodyTypeSource,
        skinToneDepth,
        undertone,
        hairTexture,
        hairLength,
        stylePreferences,
        fitPreferences,
        clothingCategories,
        spectaclesUsage,
        frameStyles,
        accessories,
        footwear,
        occasions,
        photoConsent,
      });
      await refreshUserData();
    } finally {
      setSaving(false);
    }
  };

  const handleFinishAndAnalyze = async () => {
    if (!user) return;
    setError('');
    setAnalyzing(true);
    try {
      await persistProgress(true);

      if (photoConsent && facePreview) {
        setStatusMessage('Analyzing face proportions and skin tone palette...');
        const faceRes = await apiRequest<{ analysis: Record<string, unknown> }>(
          '/api/v1/analysis/face',
          {
            method: 'POST',
            body: JSON.stringify({
              photoId: facePreview.photoId,
              imageDataUrl: facePreview.dataUrl,
              consentConfirmed: true,
              fashionCategory,
            }),
          }
        );
        const fa = faceRes.analysis as {
          faceShape: string;
          confidenceNote: string;
          visibleProportions: string;
          spectacleRecommendations: Array<{ frameStyle: string; reason: string }>;
          sunglassesRecommendations: Array<{ frameStyle: string; reason: string }>;
          hairstyleSuggestions: Array<{ styleName: string; reason: string }>;
          disclaimer: string;
        };
        await saveFaceAnalysis({
          id: `fa_${Date.now()}`,
          uid: user.uid,
          photoId: facePreview.photoId ?? 'local',
          ...fa,
        });

        const skinRes = await apiRequest<{ analysis: Record<string, unknown> }>(
          '/api/v1/analysis/skin',
          {
            method: 'POST',
            body: JSON.stringify({
              photoId: facePreview.photoId,
              imageDataUrl: facePreview.dataUrl,
              consentConfirmed: true,
              sampledHex: facePreview.sampledHex,
              labSummary: facePreview.labSummary,
            }),
          }
        );
        const sa = skinRes.analysis as {
          skinToneDepth: string;
          undertone: string;
          colorDirection: string;
          sampledHex: string;
          lightingNote: string;
          palette: Array<{
            name: string;
            hex: string;
            category: string;
            explanation: string;
            clothingPairing: string;
          }>;
          combinations: Array<{
            title: string;
            colors: string[];
            occasion: string;
            note: string;
          }>;
        };
        await saveSkinAnalysis({
          id: `sa_${Date.now()}`,
          uid: user.uid,
          photoId: facePreview.photoId,
          ...sa,
        });
      }

      if (photoConsent && bodyPreview) {
        setStatusMessage('Analyzing full-body styling proportions...');
        const bodyRes = await apiRequest<{ analysis: Record<string, unknown> }>(
          '/api/v1/analysis/body',
          {
            method: 'POST',
            body: JSON.stringify({
              photoId: bodyPreview.photoId,
              imageDataUrl: bodyPreview.dataUrl,
              consentConfirmed: true,
              fashionCategory,
              heightText: heightValue ? `${heightValue} ${heightUnit}` : undefined,
            }),
          }
        );
        const ba = bodyRes.analysis as {
          estimatedBodyType: string;
          shoulderProportion: string;
          waistHipRelationship: string;
          torsoLegBalance: string;
          postureObservations: string;
          fitSuggestions: string[];
          silhouetteRecommendations: string[];
          disclaimer: string;
        };
        await saveBodyAnalysis({
          id: `ba_${Date.now()}`,
          uid: user.uid,
          photoId: bodyPreview.photoId ?? 'local',
          ...ba,
        });
      }

      await refreshUserData();
      navigate('/analysis');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete analysis.');
    } finally {
      setAnalyzing(false);
      setStatusMessage('');
    }
  };

  const availableBodyTypes =
    fashionCategory === 'mens'
      ? MENS_BODY_TYPES
      : fashionCategory === 'womens'
        ? WOMENS_BODY_TYPES
        : Array.from(new Set([...WOMENS_BODY_TYPES, ...MENS_BODY_TYPES]));

  const progressPct = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <AppShell
      title="Personal Style Onboarding"
      subtitle={`Step ${step} of ${TOTAL_STEPS} · Your preferences remain editable anytime`}
      actions={
        <button
          type="button"
          disabled={saving}
          onClick={() => void persistProgress(false)}
          className="px-4 py-2 text-xs font-medium bg-white border border-[#DED2C1] rounded-lg hover:bg-[#F2ECE1] transition-colors whitespace-nowrap"
        >
          {saving ? 'Saving...' : 'Save Progress'}
        </button>
      }
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#57534E] tabular-nums">
            <span>Onboarding Progress</span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-2 bg-[#EAE1D3] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1C1917] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {error && (
          <div className="p-4 bg-[#FDF2F2] border border-[#E5B8B8] rounded-xl flex items-start gap-2.5 text-sm text-[#8C2D2D]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="bg-white border border-[#E4DACB] rounded-xl p-6 sm:p-8 space-y-6">
          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="font-serif text-2xl text-[#1C1917]">01. Upload Photographs</h2>
                <p className="text-sm text-[#57534E]">
                  Use natural front lighting, keep your face unobstructed for face/skin analysis, and
                  stand naturally against a plain background for full-body styling insights.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                {/* Face upload */}
                <div className="border border-[#E4DACB] rounded-xl p-5 space-y-4 bg-[#FAF7F2]">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-[#1C1917]">Face Photograph</p>
                    {facePreview && (
                      <button
                        type="button"
                        onClick={() => setFacePreview(null)}
                        className="text-xs text-[#8C2D2D] inline-flex items-center gap-1 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>
                  {facePreview ? (
                    <div className="space-y-3">
                      <img
                        src={facePreview.dataUrl}
                        alt="Uploaded face preview"
                        className="w-full h-56 object-cover rounded-lg border border-[#DED2C1]"
                      />
                      <p className="text-xs text-[#57534E]">{facePreview.qualityNotes}</p>
                      {facePreview.sampledHex && (
                        <div className="flex items-center gap-2 text-xs text-[#44403C]">
                          <span
                            className="w-4 h-4 rounded-sm border border-[#D8CBB8]"
                            style={{ backgroundColor: facePreview.sampledHex }}
                          />
                          <span>LAB Skin Sample: {facePreview.sampledHex}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <label className="h-56 border border-dashed border-[#CBBBA6] rounded-lg flex flex-col items-center justify-center p-4 text-center cursor-pointer hover:bg-[#F2ECE1] transition-colors">
                      <Camera className="w-6 h-6 text-[#8B5E4B] mb-2" />
                      <span className="text-sm font-medium text-[#1C1917]">Upload Face Photo</span>
                      <span className="text-xs text-[#78716C] mt-1">JPG, PNG, WEBP up to 8 MB</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => void handleFileUpload('face', e)}
                      />
                    </label>
                  )}
                </div>

                {/* Full body upload */}
                <div className="border border-[#E4DACB] rounded-xl p-5 space-y-4 bg-[#FAF7F2]">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-[#1C1917]">Full-Body Photograph</p>
                    {bodyPreview && (
                      <button
                        type="button"
                        onClick={() => setBodyPreview(null)}
                        className="text-xs text-[#8C2D2D] inline-flex items-center gap-1 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>
                  {bodyPreview ? (
                    <div className="space-y-3">
                      <img
                        src={bodyPreview.dataUrl}
                        alt="Uploaded full-body preview"
                        className="w-full h-56 object-cover rounded-lg border border-[#DED2C1]"
                      />
                      <p className="text-xs text-[#57534E]">{bodyPreview.qualityNotes}</p>
                    </div>
                  ) : (
                    <label className="h-56 border border-dashed border-[#CBBBA6] rounded-lg flex flex-col items-center justify-center p-4 text-center cursor-pointer hover:bg-[#F2ECE1] transition-colors">
                      <Upload className="w-6 h-6 text-[#8B5E4B] mb-2" />
                      <span className="text-sm font-medium text-[#1C1917]">
                        Upload Full-Body Photo
                      </span>
                      <span className="text-xs text-[#78716C] mt-1">
                        Needed for silhouette analysis & Try-On Studio
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => void handleFileUpload('body', e)}
                      />
                    </label>
                  )}
                </div>
              </div>

              <label className="flex items-start gap-3 p-4 bg-[#F5EFE6] border border-[#E4DACB] rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={photoConsent}
                  onChange={(e) => setPhotoConsent(e.target.checked)}
                  className="mt-0.5 accent-[#1C1917]"
                />
                <span className="text-xs text-[#44403C] leading-relaxed">
                  I explicitly consent to AI FITYSTYLE processing my uploaded photographs solely for
                  personal styling, color palette, and try-on analysis. I understand I can delete
                  my photos at any time.
                </span>
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl text-[#1C1917]">02. Personal Information</h2>
                <p className="text-sm text-[#57534E]">
                  Optional demographics help tailor silhouettes; exact height is never estimated from
                  photographs.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-2">
                    Preferred Fashion Category
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'womens', label: "Women's" },
                      { id: 'mens', label: "Men's" },
                      { id: 'unisex', label: 'Unisex' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFashionCategory(cat.id as FashionCategory)}
                        className={`py-2.5 px-3 text-xs font-medium rounded-lg border transition-colors ${
                          fashionCategory === cat.id
                            ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                            : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-2">
                    Height (Optional)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={heightValue}
                      onChange={(e) => setHeightValue(e.target.value)}
                      placeholder={heightUnit === 'cm' ? 'e.g. 168' : 'e.g. 5\'7"'}
                      className="flex-1 px-3.5 py-2 bg-white border border-[#D8CBB8] rounded-lg text-sm tabular-nums"
                    />
                    <select
                      value={heightUnit}
                      onChange={(e) => setHeightUnit(e.target.value as HeightUnit)}
                      className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-xs font-medium"
                    >
                      <option value="cm">cm</option>
                      <option value="ft_in">ft / in</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-2">
                    Age Range (Optional)
                  </label>
                  <select
                    value={ageRange}
                    onChange={(e) => setAgeRange(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#D8CBB8] rounded-lg text-sm"
                  >
                    <option value="">Skip / Prefer not to answer</option>
                    {AGE_RANGES.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-2">
                    Gender Identity (Optional)
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#D8CBB8] rounded-lg text-sm"
                  >
                    <option value="">Skip / Prefer not to answer</option>
                    {GENDER_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-serif text-2xl text-[#1C1917]">03. Body Type Reference</h2>
                <p className="text-sm text-[#57534E]">
                  Used strictly as a silhouette reference—never as a restriction on what you can
                  wear.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {[...availableBodyTypes, ...BODY_TYPE_META_OPTIONS].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setBodyType(opt);
                      setBodyTypeSource(
                        opt === 'Let AI estimate'
                          ? 'ai_estimated'
                          : BODY_TYPE_META_OPTIONS.includes(opt)
                            ? 'skipped'
                            : 'manual'
                      );
                    }}
                    className={`px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                      bodyType === opt
                        ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                        : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl text-[#1C1917]">
                  04. Skin Tone, Undertone & Hair
                </h2>
                <p className="text-sm text-[#57534E]">
                  Select your best estimate or let AI refine this from your face photograph.
                </p>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-[#44403C] mb-2">Skin Tone Depth</p>
                  <div className="flex flex-wrap gap-2">
                    {SKIN_TONE_DEPTHS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSkinToneDepth(d)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                          skinToneDepth === d
                            ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                            : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#44403C] mb-2">Undertone</p>
                  <div className="flex flex-wrap gap-2">
                    {UNDERTONES.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUndertone(u)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                          undertone === u
                            ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                            : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <p className="text-xs font-medium text-[#44403C] mb-2">Hair Texture</p>
                    <div className="flex flex-wrap gap-2">
                      {HAIR_TEXTURES.map((ht) => (
                        <button
                          key={ht}
                          type="button"
                          onClick={() => setHairTexture(ht)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                            hairTexture === ht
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
                    <p className="text-xs font-medium text-[#44403C] mb-2">Hair Length</p>
                    <div className="flex flex-wrap gap-2">
                      {HAIR_LENGTHS.map((hl) => (
                        <button
                          key={hl}
                          type="button"
                          onClick={() => setHairLength(hl)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                            hairLength === hl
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
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-2xl text-[#1C1917]">05. Fashion Aesthetics</h2>
                <p className="text-sm text-[#57534E]">
                  Choose all aesthetics you enjoy exploring.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {FASHION_STYLES.map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setStylePreferences((prev) => toggleArrayItem(prev, style))}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      stylePreferences.includes(style)
                        ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                        : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-2xl text-[#1C1917]">06. Clothing Fit Preferences</h2>
                <p className="text-sm text-[#57534E]">
                  Select every silhouette comfort zone you prefer wearing.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {FIT_PREFERENCES.map((fit) => (
                  <button
                    key={fit}
                    type="button"
                    onClick={() => setFitPreferences((prev) => toggleArrayItem(prev, fit))}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      fitPreferences.includes(fit)
                        ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                        : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                    }`}
                  >
                    {fit}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-serif text-2xl text-[#1C1917]">07. Clothing Categories</h2>
                <p className="text-sm text-[#57534E]">
                  Select Western, Indian, bottom wear, and outerwear categories you want curated.
                </p>
              </div>
              <div className="space-y-5 max-h-[420px] overflow-y-auto pr-1">
                {CLOTHING_CATEGORY_GROUPS.map((group) => (
                  <div key={group.label} className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#8B5E4B]">
                      {group.label}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() =>
                            setClothingCategories((prev) => toggleArrayItem(prev, item))
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                            clothingCategories.includes(item)
                              ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                              : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-serif text-2xl text-[#1C1917]">08. Spectacles & Sunglasses</h2>
                <p className="text-sm text-[#57534E]">
                  Tell us how you wear eyewear and which frame silhouettes appeal to you.
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#44403C] mb-2">Eyewear Usage</p>
                <div className="flex flex-wrap gap-2">
                  {SPECTACLE_USAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSpectaclesUsage(opt)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                        spectaclesUsage === opt
                          ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                          : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-[#44403C] mb-2">Preferred Frame Styles</p>
                <div className="flex flex-wrap gap-2">
                  {FRAME_STYLES.map((frame) => (
                    <button
                      key={frame}
                      type="button"
                      onClick={() => setFrameStyles((prev) => toggleArrayItem(prev, frame))}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                        frameStyles.includes(frame)
                          ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                          : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                      }`}
                    >
                      {frame}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 9 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-serif text-2xl text-[#1C1917]">09. Accessories & Footwear</h2>
                <p className="text-sm text-[#57534E]">
                  Select finishing pieces to include in complete outfit pairings.
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#44403C] mb-2">Accessories</p>
                <div className="flex flex-wrap gap-2">
                  {ACCESSORY_OPTIONS.map((acc) => (
                    <button
                      key={acc}
                      type="button"
                      onClick={() => setAccessories((prev) => toggleArrayItem(prev, acc))}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                        accessories.includes(acc)
                          ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                          : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                      }`}
                    >
                      {acc}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-[#44403C] mb-2">Footwear</p>
                <div className="flex flex-wrap gap-2">
                  {FOOTWEAR_OPTIONS.map((fw) => (
                    <button
                      key={fw}
                      type="button"
                      onClick={() => setFootwear((prev) => toggleArrayItem(prev, fw))}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                        footwear.includes(fw)
                          ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                          : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                      }`}
                    >
                      {fw}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 10 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-serif text-2xl text-[#1C1917]">10. Occasions You Dress For</h2>
                <p className="text-sm text-[#57534E]">
                  Pick your everyday and special occasions for outfit generation.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {OCCASION_OPTIONS.map((occ) => (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => setOccasions((prev) => toggleArrayItem(prev, occ))}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border ${
                      occasions.includes(occ)
                        ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                        : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                    }`}
                  >
                    {occ}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 11 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl text-[#1C1917]">11. Review & Begin Analysis</h2>
                <p className="text-sm text-[#57534E]">
                  Verify your profile before saving. Click any section to jump back and edit.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                {[
                  {
                    stepNum: 1,
                    label: 'Photos & Consent',
                    value: `${facePreview ? 'Face uploaded' : 'No face photo'} · ${
                      bodyPreview ? 'Body uploaded' : 'No body photo'
                    } · Consent: ${photoConsent ? 'Granted' : 'Pending'}`,
                  },
                  {
                    stepNum: 2,
                    label: 'Personal Info',
                    value: `${fashionCategory} · Height: ${
                      heightValue ? `${heightValue} ${heightUnit}` : 'Skipped'
                    }`,
                  },
                  {
                    stepNum: 3,
                    label: 'Body Type & Hair',
                    value: `${bodyType} · Hair: ${hairTexture} (${hairLength})`,
                  },
                  {
                    stepNum: 4,
                    label: 'Skin Tone & Undertone',
                    value: `${skinToneDepth} · ${undertone}`,
                  },
                  {
                    stepNum: 5,
                    label: 'Aesthetics & Fits',
                    value: `${stylePreferences.slice(0, 4).join(', ')} (${fitPreferences
                      .slice(0, 3)
                      .join(', ')})`,
                  },
                  {
                    stepNum: 10,
                    label: 'Occasions & Categories',
                    value: `${occasions.slice(0, 4).join(', ')} · ${clothingCategories.length} garment types`,
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="p-4 bg-[#FAF7F2] border border-[#E4DACB] rounded-lg flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-medium text-[#8B5E4B]">{row.label}</p>
                      <p className="text-xs text-[#1C1917] mt-1">{row.value}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(row.stepNum)}
                      className="text-xs font-medium text-[#1C1917] underline shrink-0"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>

              {analyzing && (
                <div className="p-4 bg-[#F2ECE1] border border-[#DED2C1] rounded-lg text-sm text-[#1C1917]">
                  {statusMessage || 'Saving your profile and running AI styling analysis...'}
                </div>
              )}
            </div>
          )}

          {/* Wizard Navigation Footer */}
          <div className="pt-6 border-t border-[#E4DACB] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={step === 1 || analyzing}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#D8CBB8] rounded-lg text-xs font-medium text-[#1C1917] hover:bg-[#F2ECE1] disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>

            <div className="flex items-center gap-2.5">
              {step < TOTAL_STEPS && [2, 3, 4, 8, 9].includes(step) && (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
                  className="px-4 py-2.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917]"
                >
                  Skip optional step
                </button>
              )}

              {step < TOTAL_STEPS ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A]"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => void handleFinishAndAnalyze()}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  {analyzing ? 'Analyzing...' : 'Save & Generate My Style Analysis'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
