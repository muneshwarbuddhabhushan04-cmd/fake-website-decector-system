import { AlertCircle, Ban, Info, RefreshCw, Trash2, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EditorialImage } from '../components/EditorialImage';
import { getCachedPhotoDataUrl, PrivatePhotoPreview } from '../components/PrivatePhotoPreview';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';
import { saveTryOnJobRecord } from '../services/firestoreService';
import type { VirtualTryOnJob } from '../types/fitystyle';

interface CapabilitiesResponse {
  vtonProviderConfigured: boolean;
  geminiFitAssessmentAvailable: boolean;
  supportedCategories: string[];
  unsupportedCategories: string[];
  disclaimer: string;
}

interface CatalogGarment {
  id: string;
  name: string;
  category: string;
  recommendedColors: Array<{ name: string; hex: string }>;
  tryOnSupported: boolean;
  tryOnNote: string;
  editorialImage: string;
}

export default function VirtualTryOnStudioPage() {
  const { user, photos } = useAuth();
  const bodyPhotos = photos.filter((p) => p.photoType === 'body');

  const [capabilities, setCapabilities] = useState<CapabilitiesResponse | null>(null);
  const [garments, setGarments] = useState<CatalogGarment[]>([]);
  const [jobs, setJobs] = useState<VirtualTryOnJob[]>([]);

  const [selectedBodyPhotoId, setSelectedBodyPhotoId] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Blazers');
  const [selectedGarmentId, setSelectedGarmentId] = useState('');
  const [selectedColor, setSelectedColor] = useState('Warm Ivory');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (bodyPhotos.length > 0 && !selectedBodyPhotoId) {
      setSelectedBodyPhotoId(bodyPhotos[0].id);
    }
  }, [bodyPhotos, selectedBodyPhotoId]);

  const loadStudioState = async () => {
    try {
      const [capRes, catRes, jobsRes] = await Promise.all([
        apiRequest<CapabilitiesResponse>('/api/v1/tryon/capabilities'),
        apiRequest<{ garments: CatalogGarment[] }>('/api/v1/recommendations/catalog'),
        apiRequest<{ jobs: VirtualTryOnJob[] }>('/api/v1/tryon/jobs'),
      ]);
      setCapabilities(capRes);
      setGarments(catRes.garments);
      if (catRes.garments.length > 0 && !selectedGarmentId) {
        setSelectedGarmentId(catRes.garments[0].id);
      }
      setJobs(jobsRes.jobs);
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    void loadStudioState();
  }, []);

  // Poll active jobs only when queued/processing
  useEffect(() => {
    const hasActive = jobs.some((j) => j.status === 'queued' || j.status === 'processing');
    if (!hasActive) return;
    const timer = setInterval(() => {
      apiRequest<{ jobs: VirtualTryOnJob[] }>('/api/v1/tryon/jobs')
        .then((res) => setJobs(res.jobs))
        .catch(() => undefined);
    }, 1200);
    return () => clearInterval(timer);
  }, [jobs]);

  const activeGarment = garments.find((g) => g.id === selectedGarmentId) ?? garments[0];
  const isCategoryUnsupported = capabilities?.unsupportedCategories.includes(selectedCategory);

  const handleStartTryOn = async () => {
    if (!user) return;
    setError('');
    if (!selectedBodyPhotoId) {
      setError('Please upload and select a full-body photograph first.');
      return;
    }

    setSubmitting(true);
    try {
      const cachedBodyUrl = getCachedPhotoDataUrl(selectedBodyPhotoId);
      const res = await apiRequest<{ job: VirtualTryOnJob }>('/api/v1/tryon/jobs', {
        method: 'POST',
        body: JSON.stringify({
          jobType: 'virtual_tryon',
          bodyPhotoId: selectedBodyPhotoId,
          bodyImageDataUrl: cachedBodyUrl,
          garmentCategory: selectedCategory,
          garmentTitle: activeGarment?.name ?? selectedCategory,
          targetColor: selectedColor,
        }),
      });

      setJobs((prev) => [res.job, ...prev]);
      await saveTryOnJobRecord({
        id: res.job.id,
        uid: user.uid,
        jobType: res.job.jobType,
        bodyPhotoId: res.job.bodyPhotoId,
        garmentCategory: res.job.garmentCategory,
        garmentTitle: res.job.garmentTitle,
        targetColor: res.job.targetColor,
        status: 'queued',
        statusMessage: res.job.statusMessage,
      }).catch(() => undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start virtual try-on job.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = async (jobId: string) => {
    try {
      const res = await apiRequest<{ job: VirtualTryOnJob }>(
        `/api/v1/tryon/jobs/${encodeURIComponent(jobId)}/retry`,
        { method: 'POST' }
      );
      setJobs((prev) => prev.map((j) => (j.id === jobId ? res.job : j)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Retry failed.');
    }
  };

  const handleCancel = async (jobId: string) => {
    try {
      const res = await apiRequest<{ job: VirtualTryOnJob }>(
        `/api/v1/tryon/jobs/${encodeURIComponent(jobId)}/cancel`,
        { method: 'POST' }
      );
      setJobs((prev) => prev.map((j) => (j.id === jobId ? res.job : j)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancel failed.');
    }
  };

  const handleDelete = async (jobId: string) => {
    try {
      await apiRequest(`/api/v1/tryon/jobs/${encodeURIComponent(jobId)}`, { method: 'DELETE' });
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const latestJob = jobs[0];

  return (
    <AppShell
      title="Virtual Try-On Studio"
      subtitle="Garment silhouette evaluation, real-time job lifecycle, and VTON integration"
    >
      <div className="space-y-6">
        {/* Integration & Capability Disclosure Banner */}
        <div className="p-4 bg-[#F5EFE6] border border-[#D8CBB8] rounded-xl flex items-start gap-3 text-xs text-[#44403C]">
          <Info className="w-4 h-4 text-[#8B5E4B] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium text-[#1C1917]">
              Virtual Try-On Pipeline Status:{' '}
              {capabilities?.vtonProviderConfigured
                ? 'External IDM-VTON / FASHN VTON Worker Connected'
                : 'Gemini Vision Fit Evaluation Active · External Pixel VTON Worker Not Connected'}
            </p>
            <p className="leading-relaxed">
              {capabilities?.disclaimer ||
                'Virtual try-on is a visual simulation, not a guarantee of actual garment fit, size, or fabric texture.'}{' '}
              {!capabilities?.vtonProviderConfigured &&
                'When no GPU VTON worker (VTON_PROVIDER_URL) or paid image-edit key is attached, jobs evaluate your photo and garment proportions honestly and report the missing render configuration instead of fabricating fake overlays.'}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-[#FDF2F2] border border-[#E5B8B8] rounded-xl flex items-start gap-2.5 text-sm text-[#8C2D2D]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Controls Column */}
          <div className="lg:col-span-5 bg-white border border-[#E4DACB] rounded-xl p-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-[#44403C] mb-2">
                1. Saved Full-Body Photograph
              </p>
              {bodyPhotos.length === 0 ? (
                <div className="p-4 bg-[#FAF7F2] border border-dashed border-[#D8CBB8] rounded-lg text-xs text-[#57534E] space-y-2">
                  <p>No full-body photo found in your Photo Vault.</p>
                  <Link to="/photos" className="font-medium text-[#1C1917] underline">
                    Upload a full-body photo
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {bodyPhotos.map((bp) => (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => setSelectedBodyPhotoId(bp.id)}
                      className={`aspect-[3/4] rounded-lg overflow-hidden border-2 transition-colors ${
                        selectedBodyPhotoId === bp.id ? 'border-[#1C1917]' : 'border-transparent'
                      }`}
                    >
                      <PrivatePhotoPreview
                        photoId={bp.id}
                        alt={bp.fileName}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1.5">
                2. Clothing Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-sm"
              >
                {(capabilities?.supportedCategories ?? ['Blazers', 'Shirts', 'Oversized T-shirts', 'Straight kurtis']).map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {cat} (Supported)
                    </option>
                  )
                )}
                {(capabilities?.unsupportedCategories ?? ['Saree', 'Lehenga', 'Anarkali kurtis']).map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {cat} (Unsupported for pixel VTON)
                    </option>
                  )
                )}
              </select>
              {isCategoryUnsupported && (
                <p className="text-xs text-[#8C2D2D] mt-1.5">
                  {selectedCategory} is not currently available for automated try-on due to
                  multi-layer draping complexity.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#44403C] mb-1.5">
                3. Choose Garment
              </label>
              <select
                value={selectedGarmentId}
                onChange={(e) => {
                  setSelectedGarmentId(e.target.value);
                  const found = garments.find((g) => g.id === e.target.value);
                  if (found) {
                    setSelectedCategory(found.category);
                    if (found.recommendedColors[0]) {
                      setSelectedColor(found.recommendedColors[0].name);
                    }
                  }
                }}
                className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-sm"
              >
                {garments.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs font-medium text-[#44403C] mb-2">4. Color Variation</p>
              <div className="flex flex-wrap gap-2">
                {(
                  activeGarment?.recommendedColors ?? [
                    { name: 'Warm Ivory', hex: '#F3EDE2' },
                    { name: 'Muted Rose', hex: '#B98784' },
                    { name: 'Espresso', hex: '#4E3B31' },
                  ]
                ).map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border ${
                      selectedColor === c.name
                        ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                        : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-[#D8CBB8]"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={submitting || !selectedBodyPhotoId || Boolean(isCategoryUnsupported)}
              onClick={() => void handleStartTryOn()}
              className="w-full py-3 px-4 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] disabled:opacity-40 inline-flex items-center justify-center gap-2"
            >
              <Wand2 className="w-4 h-4" />
              <span>{submitting ? 'Submitting Job...' : 'Start Virtual Try-On'}</span>
            </button>
          </div>

          {/* Comparison & Job Output Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl text-[#1C1917]">Original vs Try-On Evaluation</h2>
                {latestJob && (
                  <span className="text-xs font-medium text-[#8B5E4B] capitalize">
                    Status: {latestJob.status}
                  </span>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs text-[#57534E]">Original Full-Body Photo</p>
                  <div className="aspect-[3/4] rounded-lg overflow-hidden border border-[#E4DACB] bg-[#FAF7F2]">
                    {selectedBodyPhotoId ? (
                      <PrivatePhotoPreview
                        photoId={selectedBodyPhotoId}
                        alt="Original full-body photograph"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="h-full flex items-center justify-center p-4 text-xs text-[#78716C] text-center">
                        Select a full-body photo on the left
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs text-[#57534E]">
                    Garment Target: {activeGarment?.name ?? selectedCategory}
                  </p>
                  <div className="aspect-[3/4] rounded-lg overflow-hidden border border-[#E4DACB] bg-[#FAF7F2]">
                    {latestJob?.resultDataUrl ? (
                      <img
                        src={latestJob.resultDataUrl}
                        alt="Virtual try-on generated result"
                        className="w-full h-full object-cover"
                      />
                    ) : activeGarment ? (
                      <EditorialImage
                        src={activeGarment.editorialImage}
                        alt={activeGarment.name}
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                  </div>
                </div>
              </div>

              {latestJob && (
                <div className="p-4 bg-[#FAF7F2] border border-[#E4DACB] rounded-lg space-y-2 text-xs">
                  <p className="font-medium text-[#1C1917]">
                    {latestJob.garmentTitle} ({latestJob.targetColor || 'Default'}) · State:{' '}
                    <span className="uppercase">{latestJob.status}</span>
                  </p>
                  {latestJob.fitGuidance && (
                    <p className="text-[#44403C] leading-relaxed">{latestJob.fitGuidance}</p>
                  )}
                  <p className="text-[#78716C] leading-relaxed">{latestJob.statusMessage}</p>
                </div>
              )}
            </div>

            {/* Job History */}
            <div className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-3">
              <h3 className="font-serif text-xl text-[#1C1917]">Try-On Job Queue & History</h3>
              {jobs.length === 0 ? (
                <p className="text-xs text-[#57534E]">No try-on jobs submitted yet.</p>
              ) : (
                <div className="divide-y divide-[#EFE8DC]">
                  {jobs.map((job) => (
                    <div key={job.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#1C1917] truncate">
                          {job.garmentTitle} · {job.targetColor || 'Standard'}
                        </p>
                        <p className="text-[11px] text-[#57534E]">
                          Status: {job.status} · {job.garmentCategory}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {(job.status === 'queued' || job.status === 'processing') && (
                          <button
                            type="button"
                            onClick={() => void handleCancel(job.id)}
                            className="p-1.5 text-[#57534E] hover:text-[#1C1917]"
                            title="Cancel job"
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        )}
                        {job.status === 'failed' && (
                          <button
                            type="button"
                            onClick={() => void handleRetry(job.id)}
                            className="p-1.5 text-[#57534E] hover:text-[#1C1917]"
                            title="Retry job"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDelete(job.id)}
                          className="p-1.5 text-[#8C2D2D] hover:bg-[#FDF2F2] rounded"
                          title="Delete job"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
