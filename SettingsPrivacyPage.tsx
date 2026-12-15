import { AlertCircle, CheckCircle2, ShieldAlert, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../layouts/AppShell';
import { apiRequest } from '../services/api';
import {
  deleteAllUserFirestoreData,
  deletePhotoMetadata,
  saveUserStyleProfile,
} from '../services/firestoreService';

export default function SettingsPrivacyPage() {
  const { user, profile, photos, refreshUserData, logout } = useAuth();
  const navigate = useNavigate();

  const [consent, setConsent] = useState(profile?.photoConsent ?? false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);

  const toggleConsent = async (checked: boolean) => {
    if (!user) return;
    setConsent(checked);
    setBusy(true);
    setNotice('');
    try {
      await saveUserStyleProfile(user.uid, {
        ...(profile ?? { fashionCategory: 'unisex', onboardingCompleted: false }),
        photoConsent: checked,
      });
      await refreshUserData();
      setNotice(
        checked
          ? 'Photo analysis consent enabled.'
          : 'Photo analysis consent withdrawn. New image analyses are paused.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePhotosOnly = async () => {
    if (!user) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/v1/uploads/all', { method: 'DELETE' });
      for (const ph of photos) {
        await deletePhotoMetadata(ph.id);
      }
      await refreshUserData();
      setNotice('All uploaded face, full-body, and garment photographs have been deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete photos.');
    } finally {
      setBusy(false);
    }
  };

  const handleWipeAllData = async () => {
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest('/api/v1/uploads/all', { method: 'DELETE' }).catch(() => undefined);
      await deleteAllUserFirestoreData(user.uid);
      await logout();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to erase account records.');
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="Settings & Privacy"
      subtitle="Manage photo consent, delete stored images, or erase all styling history"
    >
      <div className="max-w-3xl space-y-6">
        {notice && (
          <div className="p-4 bg-[#F2ECE1] border border-[#DED2C1] rounded-xl flex items-center gap-2 text-sm text-[#1C1917]">
            <CheckCircle2 className="w-4 h-4 text-[#8B5E4B]" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="p-4 bg-[#FDF2F2] border border-[#E5B8B8] rounded-xl flex items-center gap-2 text-sm text-[#8C2D2D]">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        <section className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-4">
          <h2 className="font-serif text-2xl text-[#1C1917]">Photograph Analysis Consent</h2>
          <p className="text-xs text-[#57534E] leading-relaxed">
            AI FITYSTYLE never analyzes photographs without explicit consent. You may pause or
            withdraw consent anytime.
          </p>
          <label className="flex items-center gap-3 p-4 bg-[#FAF7F2] border border-[#E4DACB] rounded-lg cursor-pointer">
            <input
              type="checkbox"
              disabled={busy}
              checked={consent}
              onChange={(e) => void toggleConsent(e.target.checked)}
              className="accent-[#1C1917]"
            />
            <span className="text-sm text-[#1C1917]">
              Allow private AI styling analysis on my uploaded photographs
            </span>
          </label>
        </section>

        <section className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-4">
          <h2 className="font-serif text-2xl text-[#1C1917]">Photo Deletion</h2>
          <p className="text-xs text-[#57534E] leading-relaxed">
            Permanently remove all {photos.length} stored photograph(s) from private server storage
            and metadata records while keeping your saved style preferences intact.
          </p>
          <button
            type="button"
            disabled={busy || photos.length === 0}
            onClick={() => void handleDeletePhotosOnly()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#8C2D2D] text-[#8C2D2D] text-xs font-medium rounded-lg hover:bg-[#FDF2F2] disabled:opacity-40"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete All Uploaded Photos ({photos.length})</span>
          </button>
        </section>

        <section className="bg-[#FDF8F6] border border-[#E5B8B8] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#8C2D2D]">
            <ShieldAlert className="w-5 h-5" />
            <h2 className="font-serif text-2xl">Erase Complete Styling Profile</h2>
          </div>
          <p className="text-xs text-[#57534E] leading-relaxed">
            This permanently deletes your uploaded photos, face/body/skin analyses, saved outfits,
            try-on jobs, stylist chat threads, and profile preferences from Firestore and signs you
            out.
          </p>
          {!confirmWipe ? (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              className="px-4 py-2.5 bg-[#8C2D2D] text-white text-xs font-medium rounded-lg hover:bg-[#702222]"
            >
              Delete All My Data
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleWipeAllData()}
                className="px-4 py-2.5 bg-[#8C2D2D] text-white text-xs font-medium rounded-lg hover:bg-[#702222]"
              >
                {busy ? 'Erasing...' : 'Confirm Permanent Deletion'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="px-4 py-2.5 bg-white border border-[#D8CBB8] text-xs font-medium rounded-lg"
              >
                Cancel
              </button>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
