import {
  ArrowRight,
  Bookmark,
  Camera,
  Eye,
  Layers,
  MessageSquare,
  Palette,
  Scissors,
  Shirt,
  Sparkles,
  User,
  Wand2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PrivatePhotoPreview } from '../components/PrivatePhotoPreview';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../layouts/AppShell';

export default function DashboardPage() {
  const { user, profile, photos, faceAnalysis, bodyAnalysis, skinAnalysis, savedOutfits } = useAuth();

  const facePhoto = photos.find((p) => p.photoType === 'face');
  const bodyPhoto = photos.find((p) => p.photoType === 'body');

  const quickCards = [
    {
      to: '/recommendations',
      title: 'Clothing Recommendations',
      desc: 'Western & Indian garments tailored to your fits and occasions.',
      icon: Shirt,
    },
    {
      to: '/outfits',
      title: 'Complete Outfit Generator',
      desc: 'Full head-to-toe combinations with styling rationale.',
      icon: Layers,
    },
    {
      to: '/spectacles',
      title: 'Spectacles & Sunglasses',
      desc: 'Frame silhouettes balanced for your estimated face geometry.',
      icon: Eye,
    },
    {
      to: '/hairstyles',
      title: 'Hairstyle Curation',
      desc: 'Cuts and layers matched to your hair texture and face shape.',
      icon: Scissors,
    },
    {
      to: '/try-on',
      title: 'Virtual Try-On Studio',
      desc: 'Evaluate garments on your full-body photo with real job tracking.',
      icon: Wand2,
    },
    {
      to: '/stylist',
      title: 'AI Stylist Chat',
      desc: 'Ask styling, color harmony, or occasion questions anytime.',
      icon: MessageSquare,
    },
  ];

  return (
    <AppShell
      title={`Welcome, ${user?.displayName || 'Style Member'}`}
      subtitle="Your personal AI fashion studio · Discover Your Style. Wear Your Confidence."
      actions={
        <Link
          to={profile?.onboardingCompleted ? '/analysis' : '/onboarding'}
          className="px-4 py-2 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] whitespace-nowrap"
        >
          {profile?.onboardingCompleted ? 'View AI Analysis' : 'Complete Onboarding'}
        </Link>
      }
    >
      <div className="space-y-8">
        {!profile?.onboardingCompleted && (
          <div className="p-6 bg-[#F2ECE1] border border-[#D8CBB8] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8B5E4B]">
                Start Here
              </p>
              <h2 className="font-serif text-2xl text-[#1C1917]">
                Complete your 11-step style onboarding
              </h2>
              <p className="text-sm text-[#57534E]">
                Upload your photographs with consent and pick your preferred fits, aesthetics, and
                occasions to unlock personalized AI analysis.
              </p>
            </div>
            <Link
              to="/onboarding"
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] shrink-0"
            >
              <span>Launch Onboarding</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Analysis & Profile Summary Strip */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/profile"
            className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-2 hover:border-[#8B5E4B] transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#8B5E4B]">
              <span>Style Profile</span>
              <User className="w-4 h-4" />
            </div>
            <p className="font-serif text-2xl text-[#1C1917] capitalize">
              {profile?.fashionCategory || 'Not set'}
            </p>
            <p className="text-xs text-[#57534E] truncate">
              {profile?.stylePreferences?.slice(0, 3).join(' · ') || 'Configure preferences'}
            </p>
          </Link>

          <Link
            to="/analysis"
            className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-2 hover:border-[#8B5E4B] transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#8B5E4B]">
              <span>Face Estimate</span>
              <Eye className="w-4 h-4" />
            </div>
            <p className="font-serif text-2xl text-[#1C1917]">
              {faceAnalysis?.faceShape || 'Pending'}
            </p>
            <p className="text-xs text-[#57534E] truncate">
              {faceAnalysis ? 'Eyewear & hair ready' : 'Upload face photo to analyze'}
            </p>
          </Link>

          <Link
            to="/analysis"
            className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-2 hover:border-[#8B5E4B] transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#8B5E4B]">
              <span>Silhouette Reference</span>
              <Sparkles className="w-4 h-4" />
            </div>
            <p className="font-serif text-2xl text-[#1C1917]">
              {bodyAnalysis?.estimatedBodyType || profile?.bodyType || 'Pending'}
            </p>
            <p className="text-xs text-[#57534E] truncate">
              {profile?.fitPreferences?.slice(0, 2).join(' · ') || 'Fit suggestions ready'}
            </p>
          </Link>

          <Link
            to="/colors"
            className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-2 hover:border-[#8B5E4B] transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#8B5E4B]">
              <span>Skin & Undertone</span>
              <Palette className="w-4 h-4" />
            </div>
            <p className="font-serif text-2xl text-[#1C1917]">
              {skinAnalysis?.undertone || profile?.undertone || 'Pending'}
            </p>
            <p className="text-xs text-[#57534E] truncate">
              {skinAnalysis?.skinToneDepth || profile?.skinToneDepth || 'Open color studio'}
            </p>
          </Link>
        </div>

        {/* Palette & Photo Vault Row */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E4DACB] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl text-[#1C1917]">Personal Color Palette</h2>
                <p className="text-xs text-[#57534E]">
                  {skinAnalysis?.colorDirection ||
                    'Run skin analysis or adjust undertone manually to generate custom swatches.'}
                </p>
              </div>
              <Link to="/colors" className="text-xs font-medium text-[#1C1917] underline">
                Open Studio
              </Link>
            </div>

            {skinAnalysis?.palette?.length ? (
              <div className="grid grid-cols-5 sm:grid-cols-8 gap-2.5 pt-1">
                {skinAnalysis.palette.slice(0, 8).map((swatch) => (
                  <div key={swatch.hex + swatch.name} className="space-y-1">
                    <div
                      className="h-12 rounded-lg border border-[#E4DACB]"
                      style={{ backgroundColor: swatch.hex }}
                      title={`${swatch.name} (${swatch.hex})`}
                    />
                    <p className="text-[11px] text-[#44403C] truncate">{swatch.name}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 bg-[#FAF7F2] border border-dashed border-[#D8CBB8] rounded-lg text-center space-y-2">
                <p className="text-sm text-[#57534E]">No personal color palette saved yet.</p>
                <Link
                  to="/colors"
                  className="inline-block text-xs font-medium text-[#1C1917] underline"
                >
                  Generate your palette
                </Link>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E4DACB] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-[#1C1917]">Private Photo Vault</h2>
              <Link to="/photos" className="text-xs font-medium text-[#1C1917] underline">
                Manage
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="aspect-[3/4] rounded-lg overflow-hidden border border-[#E4DACB] bg-[#FAF7F2]">
                  {facePhoto ? (
                    <PrivatePhotoPreview
                      photoId={facePhoto.id}
                      alt="Face photograph"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center p-3 text-center text-xs text-[#78716C]">
                      <Camera className="w-5 h-5 mb-1 text-[#8B5E4B]" />
                      <span>No face photo</span>
                    </div>
                  )}
                </div>
                <p className="text-xs text-[#57534E]">Face Photo</p>
              </div>

              <div className="space-y-1.5">
                <div className="aspect-[3/4] rounded-lg overflow-hidden border border-[#E4DACB] bg-[#FAF7F2]">
                  {bodyPhoto ? (
                    <PrivatePhotoPreview
                      photoId={bodyPhoto.id}
                      alt="Full-body photograph"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center p-3 text-center text-xs text-[#78716C]">
                      <Camera className="w-5 h-5 mb-1 text-[#8B5E4B]" />
                      <span>No full-body photo</span>
                    </div>
                  )}
                </div>
                <p className="text-xs text-[#57534E]">Full-Body Photo</p>
              </div>
            </div>
          </div>
        </div>

        {/* Studio Modules */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl text-[#1C1917]">Styling Modules</h2>
            <Link
              to="/saved"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] tabular-nums"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{savedOutfits.length} Saved Outfits</span>
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.to}
                  to={card.to}
                  className="bg-white border border-[#E4DACB] rounded-xl p-5 space-y-2 hover:border-[#1C1917] transition-colors flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <Icon className="w-5 h-5 text-[#8B5E4B]" />
                    <h3 className="font-serif text-xl text-[#1C1917]">{card.title}</h3>
                    <p className="text-xs text-[#57534E] leading-relaxed">{card.desc}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1C1917] pt-3">
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
