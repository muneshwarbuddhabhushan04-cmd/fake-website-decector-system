import { CheckCircle2, Save } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  FASHION_STYLES,
  FIT_PREFERENCES,
  HAIR_LENGTHS,
  HAIR_TEXTURES,
  MENS_BODY_TYPES,
  OCCASION_OPTIONS,
  SKIN_TONE_DEPTHS,
  UNDERTONES,
  WOMENS_BODY_TYPES,
} from '../data/options';
import { AppShell } from '../layouts/AppShell';
import { saveUserStyleProfile } from '../services/firestoreService';
import type { FashionCategory, HeightUnit } from '../types/fitystyle';

function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((i) => i !== value) : [...list, value];
}

export default function ProfilePage() {
  const { user, profile, refreshUserData } = useAuth();
  const [fashionCategory, setFashionCategory] = useState<FashionCategory>(
    profile?.fashionCategory ?? 'womens'
  );
  const [heightValue, setHeightValue] = useState(profile?.heightValue ?? '');
  const [heightUnit, setHeightUnit] = useState<HeightUnit>(profile?.heightUnit ?? 'cm');
  const [bodyType, setBodyType] = useState(profile?.bodyType ?? 'Hourglass');
  const [skinToneDepth, setSkinToneDepth] = useState(profile?.skinToneDepth ?? 'Medium');
  const [undertone, setUndertone] = useState(profile?.undertone ?? 'Neutral');
  const [hairTexture, setHairTexture] = useState(profile?.hairTexture ?? 'Wavy');
  const [hairLength, setHairLength] = useState(profile?.hairLength ?? 'Medium');
  const [styles, setStyles] = useState<string[]>(profile?.stylePreferences ?? []);
  const [fits, setFits] = useState<string[]>(profile?.fitPreferences ?? []);
  const [occasions, setOccasions] = useState<string[]>(profile?.occasions ?? []);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (profile) {
      setFashionCategory(profile.fashionCategory ?? 'womens');
      setHeightValue(profile.heightValue ?? '');
      setHeightUnit(profile.heightUnit ?? 'cm');
      setBodyType(profile.bodyType ?? 'Hourglass');
      setSkinToneDepth(profile.skinToneDepth ?? 'Medium');
      setUndertone(profile.undertone ?? 'Neutral');
      setHairTexture(profile.hairTexture ?? 'Wavy');
      setHairLength(profile.hairLength ?? 'Medium');
      setStyles(profile.stylePreferences ?? []);
      setFits(profile.fitPreferences ?? []);
      setOccasions(profile.occasions ?? []);
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setSavedBanner(false);
    try {
      await saveUserStyleProfile(user.uid, {
        ...(profile ?? { photoConsent: true, onboardingCompleted: true }),
        onboardingCompleted: profile?.onboardingCompleted ?? true,
        photoConsent: profile?.photoConsent ?? true,
        fashionCategory,
        heightValue: heightValue || undefined,
        heightUnit,
        bodyType,
        bodyTypeSource: 'manual',
        skinToneDepth,
        undertone,
        hairTexture,
        hairLength,
        stylePreferences: styles,
        fitPreferences: fits,
        occasions,
      });
      await refreshUserData();
      setSavedBanner(true);
    } finally {
      setSaving(false);
    }
  };

  const bodyOptions = Array.from(new Set([...WOMENS_BODY_TYPES, ...MENS_BODY_TYPES]));

  return (
    <AppShell
      title="Personal Style Profile"
      subtitle="Edit AI estimates, height, fits, and style direction anytime"
    >
      <form onSubmit={handleSave} className="space-y-6">
        {savedBanner && (
          <div className="p-4 bg-[#F2ECE1] border border-[#DED2C1] rounded-xl flex items-center gap-2 text-sm text-[#1C1917]">
            <CheckCircle2 className="w-4 h-4 text-[#8B5E4B]" />
            <span>Profile changes saved to your private account.</span>
          </div>
        )}

        <div className="bg-white border border-[#E4DACB] rounded-xl p-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1.5">
              Fashion Category
            </label>
            <select
              value={fashionCategory}
              onChange={(e) => setFashionCategory(e.target.value as FashionCategory)}
              className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-sm"
            >
              <option value="womens">Women's Fashion</option>
              <option value="mens">Men's Fashion</option>
              <option value="unisex">Unisex Fashion</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1.5">Height</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={heightValue}
                onChange={(e) => setHeightValue(e.target.value)}
                placeholder="170"
                className="flex-1 px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-sm tabular-nums"
              />
              <select
                value={heightUnit}
                onChange={(e) => setHeightUnit(e.target.value as HeightUnit)}
                className="px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-xs"
              >
                <option value="cm">cm</option>
                <option value="ft_in">ft/in</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1.5">
              Body Type Reference
            </label>
            <select
              value={bodyType}
              onChange={(e) => setBodyType(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-sm"
            >
              {bodyOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              <option value="Prefer not to answer">Prefer not to answer</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1.5">
              Skin Tone Depth
            </label>
            <select
              value={skinToneDepth}
              onChange={(e) => setSkinToneDepth(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-sm"
            >
              {SKIN_TONE_DEPTHS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1.5">Undertone</label>
            <select
              value={undertone}
              onChange={(e) => setUndertone(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-sm"
            >
              {UNDERTONES.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1.5">
              Hair Texture & Length
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={hairTexture}
                onChange={(e) => setHairTexture(e.target.value)}
                className="px-2.5 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-xs"
              >
                {HAIR_TEXTURES.map((ht) => (
                  <option key={ht} value={ht}>
                    {ht}
                  </option>
                ))}
              </select>
              <select
                value={hairLength}
                onChange={(e) => setHairLength(e.target.value)}
                className="px-2.5 py-2 bg-[#FAF7F2] border border-[#D8CBB8] rounded-lg text-xs"
              >
                {HAIR_LENGTHS.map((hl) => (
                  <option key={hl} value={hl}>
                    {hl}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-5">
          <div>
            <p className="text-xs font-medium text-[#44403C] mb-2">Fashion Aesthetics</p>
            <div className="flex flex-wrap gap-2">
              {FASHION_STYLES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStyles((prev) => toggle(prev, st))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    styles.includes(st)
                      ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                      : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#44403C] mb-2">Preferred Fits</p>
            <div className="flex flex-wrap gap-2">
              {FIT_PREFERENCES.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFits((prev) => toggle(prev, f))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    fits.includes(f)
                      ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                      : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#44403C] mb-2">Occasions</p>
            <div className="flex flex-wrap gap-2">
              {OCCASION_OPTIONS.map((occ) => (
                <button
                  key={occ}
                  type="button"
                  onClick={() => setOccasions((prev) => toggle(prev, occ))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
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

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </div>
      </form>
    </AppShell>
  );
}
