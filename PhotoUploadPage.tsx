import { AlertCircle, Camera, CheckCircle2, Trash2, Upload } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PrivatePhotoPreview, setCachedPhotoDataUrl } from '../components/PrivatePhotoPreview';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';
import { deletePhotoMetadata, savePhotoMetadata } from '../services/firestoreService';
import type { PhotoType, UserPhotoRecord } from '../types/fitystyle';
import { analyzeImageLocally, readFileAsDataUrl } from '../utils/imageVision';

export default function PhotoUploadPage() {
  const { user, photos, refreshUserData } = useAuth();
  const [uploadingType, setUploadingType] = useState<PhotoType | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleUpload = async (photoType: PhotoType, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setError('');
    setMessage('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Unsupported file format. Please upload JPG, JPEG, PNG, or WEBP.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Image exceeds the 8 MB limit.');
      return;
    }

    setUploadingType(photoType);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const { quality } = await analyzeImageLocally(dataUrl, photoType);

      const res = await apiRequest<{ photo: UserPhotoRecord }>(`/api/v1/uploads/${photoType}`, {
        method: 'POST',
        body: JSON.stringify({
          dataUrl,
          fileName: file.name,
          qualityStatus: quality.qualityStatus,
          qualityNotes: quality.qualityNotes,
        }),
      });

      setCachedPhotoDataUrl(res.photo.id, dataUrl);
      await savePhotoMetadata({
        id: res.photo.id,
        uid: user.uid,
        photoType,
        mimeType: res.photo.mimeType,
        fileName: res.photo.fileName,
        sizeBytes: res.photo.sizeBytes,
        qualityStatus: quality.qualityStatus,
        qualityNotes: quality.qualityNotes,
      });

      await refreshUserData();
      setMessage(`${photoType.toUpperCase()} photograph uploaded and verified.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingType(null);
      e.target.value = '';
    }
  };

  const handleDelete = async (photoId: string) => {
    setError('');
    try {
      await apiRequest(`/api/v1/uploads/${encodeURIComponent(photoId)}`, { method: 'DELETE' }).catch(
        () => undefined
      );
      await deletePhotoMetadata(photoId);
      await refreshUserData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete photo.');
    }
  };

  const sections: Array<{
    type: PhotoType;
    title: string;
    instructions: string;
  }> = [
    {
      type: 'face',
      title: 'Face Photograph',
      instructions:
        'Look straight into the camera in soft natural daylight without heavy filters or sunglasses.',
    },
    {
      type: 'body',
      title: 'Full-Body Photograph',
      instructions:
        'Stand naturally from head to toe against an uncluttered backdrop wearing fitted everyday clothing.',
    },
    {
      type: 'garment',
      title: 'Garment Reference Photos',
      instructions:
        'Upload clothing inspiration or garment flatlays to evaluate in the Virtual Try-On Studio.',
    },
  ];

  return (
    <AppShell
      title="Private Photo Vault"
      subtitle="Encrypted per-user photo storage · JPG, PNG, WEBP up to 8 MB"
      actions={
        <Link
          to="/analysis"
          className="px-4 py-2 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] whitespace-nowrap"
        >
          Run AI Analysis
        </Link>
      }
    >
      <div className="space-y-6">
        {error && (
          <div className="p-4 bg-[#FDF2F2] border border-[#E5B8B8] rounded-xl flex items-start gap-2.5 text-sm text-[#8C2D2D]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="p-4 bg-[#F2ECE1] border border-[#DED2C1] rounded-xl flex items-center gap-2.5 text-sm text-[#1C1917]">
            <CheckCircle2 className="w-4 h-4 text-[#8B5E4B]" />
            <span>{message}</span>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {sections.map((sec) => {
            const matching = photos.filter((p) => p.photoType === sec.type);
            return (
              <div
                key={sec.type}
                className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl text-[#1C1917]">{sec.title}</h2>
                    <Camera className="w-4 h-4 text-[#8B5E4B]" />
                  </div>
                  <p className="text-xs text-[#57534E] leading-relaxed">{sec.instructions}</p>
                </div>

                <div className="space-y-3">
                  {matching.map((photo) => (
                    <div
                      key={photo.id}
                      className="border border-[#E4DACB] rounded-lg overflow-hidden bg-[#FAF7F2]"
                    >
                      <div className="aspect-[4/3]">
                        <PrivatePhotoPreview
                          photoId={photo.id}
                          alt={photo.fileName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#1C1917] truncate">
                            {photo.fileName}
                          </p>
                          <p className="text-[11px] text-[#57534E] mt-0.5">
                            Quality: {photo.qualityStatus} ·{' '}
                            {Math.round(photo.sizeBytes / 1024)} KB
                          </p>
                          {photo.qualityNotes && (
                            <p className="text-[11px] text-[#78716C] mt-1">{photo.qualityNotes}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDelete(photo.id)}
                          className="p-1.5 text-[#8C2D2D] hover:bg-[#FDF2F2] rounded"
                          aria-label={`Delete ${photo.fileName}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <label className="w-full py-2.5 px-4 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {uploadingType === sec.type
                      ? 'Uploading & checking quality...'
                      : matching.length > 0
                        ? `Upload New ${sec.type} Photo`
                        : `Upload ${sec.type} Photo`}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingType !== null}
                    className="hidden"
                    onChange={(e) => void handleUpload(sec.type, e)}
                  />
                </label>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
