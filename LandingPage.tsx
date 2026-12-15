import { ArrowRight, CheckCircle2, Lock, Palette, ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EditorialImage } from '../components/EditorialImage';
import { useAuth } from '../contexts/AuthContext';
import { EDITORIAL_IMAGES } from '../data/options';

const PREVIEW_TABS = [
  {
    id: 'color',
    label: 'Color & Skin Draping',
    heading: 'LAB Color Space & Undertone Harmony',
    body: 'Samples cheek and jawline lighting regions using K-Means clustering to estimate skin tone depth and warm, cool, or neutral undertones—building an everyday and festive swatch guide.',
    items: ['Champagne Ivory · #F2EAD9', 'Muted Rose · #A96E6B', 'Espresso Umber · #524139', 'Olive Sage · #838C78'],
    image: EDITORIAL_IMAGES.colorStudio,
  },
  {
    id: 'eyewear',
    label: 'Face Geometry & Eyewear',
    heading: 'Balanced Frames & Hair Silhouettes',
    body: 'Evaluates visible forehead, cheekbone, and jawline balance to suggest geometric, round, cat-eye, or wayfarer frames alongside layered hairstyles tailored to your natural hair texture.',
    items: ['Geometric Tortoiseshell', 'Champagne Wire Round', 'Textured Collarbone Lob', 'Classic Taper Crop'],
    image: EDITORIAL_IMAGES.eyewearAccessories,
  },
  {
    id: 'tryon',
    label: 'Virtual Try-On Studio',
    heading: 'Real-Job Garment & Color Evaluation',
    body: 'Select your saved full-body photograph, pick a verified upper or lower garment category, and evaluate silhouette balance and drape with transparent job states and zero fake overlays.',
    items: ['Queued -> Processing -> Result', 'Side-by-side Original Comparison', 'Honest Category Support Disclosure'],
    image: EDITORIAL_IMAGES.koreanStreetwear,
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [activePreview, setActivePreview] = useState<'color' | 'eyewear' | 'tryon'>('color');
  const currentTab = PREVIEW_TABS.find((t) => t.id === activePreview) ?? PREVIEW_TABS[0];

  const primaryCtaPath = user ? '/dashboard' : '/signup';
  const primaryCtaLabel = user ? 'Open My Atelier' : 'Start Your Style Journey';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917]">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E4DACB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            AI FITYSTYLE
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]">
            <a href="#how-it-works" className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#analysis-preview" className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0">
              Style Studio
            </a>
            <a href="#wardrobe" className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0">
              Wardrobe
            </a>
            <a href="#privacy" className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0">
              Privacy
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={primaryCtaPath}
              className="px-4 py-2 bg-[#1C1917] text-[#FAF7F2] text-xs sm:text-sm font-medium rounded-lg hover:bg-[#332E2A] transition-colors whitespace-nowrap shrink-0"
            >
              {primaryCtaLabel}
            </Link>
          </div>
        </div>
      </header>

      {/* Split Editorial Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-10 pb-16 lg:py-16">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium tracking-widest uppercase text-[#8B5E4B]">
              Discover Your Style · Wear Your Confidence
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-[#1C1917] leading-[1.08] text-balance">
              Your Personal AI Fashion Stylist
            </h1>
            <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-xl">
              An intelligent styling atelier for men, women, and unisex wardrobes. Upload your
              photographs with full consent to explore face and body proportion insights, skin-tone
              color palettes, eyewear, hairstyles, and curated Western and Indian outfits.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={primaryCtaPath}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#1C1917] text-[#FAF7F2] text-sm font-medium rounded-lg hover:bg-[#332E2A] transition-colors whitespace-nowrap"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="px-5 py-3.5 border border-[#D8CBB8] text-[#1C1917] text-sm font-medium rounded-lg hover:bg-[#F2ECE1] transition-colors whitespace-nowrap"
                >
                  Member Sign In
                </Link>
              )}
            </div>

            <div className="pt-4 border-t border-[#E4DACB] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#78716C]">
              <span>Inspiration & Virtual Try-On Only</span>
              <span aria-hidden="true">·</span>
              <span>Western & Indian Fashion</span>
              <span aria-hidden="true">·</span>
              <span>Private Consent-First Photos</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[420px] lg:min-h-[540px] rounded-xl overflow-hidden border border-[#E4DACB] bg-[#F2ECE1]">
              <EditorialImage
                src={EDITORIAL_IMAGES.heroAtelier}
                alt="Editorial portrait in tailored ivory blazer"
                className="w-full h-full object-cover"
                fallbackLabel="AI FITYSTYLE Atelier"
              />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-[#E4DACB] bg-[#F5EFE6] py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium tracking-widest uppercase text-[#8B5E4B]">The Atelier Process</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917]">
              Three thoughtful steps to your signature wardrobe
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-[#FAF7F2] border border-[#E4DACB] rounded-xl p-6 space-y-3">
              <p className="text-xs font-medium text-[#8B5E4B] tabular-nums">01. Private Onboarding</p>
              <h3 className="font-serif text-2xl text-[#1C1917]">Share Photos & Preferences</h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Upload a clear face and full-body photograph with explicit consent, select your
                height, preferred fits from baggy to tailored, and pick your favorite aesthetics.
              </p>
            </div>
            <div className="bg-[#FAF7F2] border border-[#E4DACB] rounded-xl p-6 space-y-3">
              <p className="text-xs font-medium text-[#8B5E4B] tabular-nums">02. AI Appearance Insights</p>
              <h3 className="font-serif text-2xl text-[#1C1917]">Face, Silhouette & Color Analysis</h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Receive honest visual estimates of face shape, visible body proportions, and CIELAB
                skin undertone—always editable by you and never used to restrict your choices.
              </p>
            </div>
            <div className="bg-[#FAF7F2] border border-[#E4DACB] rounded-xl p-6 space-y-3">
              <p className="text-xs font-medium text-[#8B5E4B] tabular-nums">03. Curated Styling & Try-On</p>
              <h3 className="font-serif text-2xl text-[#1C1917]">Outfits, Eyewear & Studio Preview</h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Explore complete outfits for office, college, dates, or weddings, consult the AI
                Stylist, and evaluate garments in the Virtual Try-On Studio.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* AI Analysis & Studio Interactive Preview */}
      <section id="analysis-preview" className="py-16 max-w-6xl mx-auto px-4 sm:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#8B5E4B]">Interactive Preview</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917]">
              Inside the AI FITYSTYLE Studio
            </h2>
          </div>

          <div className="inline-flex flex-wrap gap-1 p-1 bg-[#F2ECE1] border border-[#E4DACB] rounded-lg">
            {PREVIEW_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePreview(tab.id as 'color' | 'eyewear' | 'tryon')}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activePreview === tab.id
                    ? 'bg-[#1C1917] text-[#FAF7F2]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#E4DACB] rounded-xl overflow-hidden">
          <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#8B5E4B]">
              <Palette className="w-4 h-4" />
              <span>{currentTab.label}</span>
            </div>
            <h3 className="font-serif text-3xl text-[#1C1917]">{currentTab.heading}</h3>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">{currentTab.body}</p>
            <ul className="space-y-2 pt-2">
              {currentTab.items.map((item) => (
                <li key={item} className="flex items-center gap-2.5 text-sm text-[#1C1917]">
                  <CheckCircle2 className="w-4 h-4 text-[#8B5E4B] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link
                to={primaryCtaPath}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#1C1917] underline underline-offset-4 hover:text-[#8B5E4B]"
              >
                <span>Try this in your personal workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[320px] bg-[#F2ECE1]">
            <EditorialImage
              src={currentTab.image}
              alt={currentTab.heading}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Western & Indian Wardrobe Examples */}
      <section id="wardrobe" className="border-t border-[#E4DACB] bg-[#F5EFE6] py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium tracking-widest uppercase text-[#8B5E4B]">
              Global Wardrobe Intelligence
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917]">
              Curated across Western, Korean & Indian silhouettes
            </h2>
            <p className="text-sm text-[#57534E]">
              All garments are presented strictly for styling inspiration, outfit pairing, and
              virtual try-on evaluation—with zero commercial storefronts or purchasing distractions.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <article className="bg-[#FAF7F2] border border-[#E4DACB] rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[3/4] bg-[#EAE1D3]">
                <EditorialImage
                  src={EDITORIAL_IMAGES.menswear}
                  alt="Men's tailored wool overshirt and charcoal trousers"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-2">
                <p className="text-xs text-[#8B5E4B]">Men's Smart Casual · Tailored Fit</p>
                <h3 className="font-serif text-2xl text-[#1C1917]">Taupe Overshirt & Knit Polo</h3>
                <p className="text-sm text-[#57534E] leading-relaxed">
                  Structured shoulder seams paired with warm ivory knitwear and relaxed charcoal
                  pleated trousers.
                </p>
              </div>
            </article>

            <article className="bg-[#FAF7F2] border border-[#E4DACB] rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[3/4] bg-[#EAE1D3]">
                <EditorialImage
                  src={EDITORIAL_IMAGES.indianFestive}
                  alt="Indian festive ivory Chanderi Anarkali with dusty rose dupatta"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-2">
                <p className="text-xs text-[#8B5E4B]">Indian Festive · Heritage Drape</p>
                <h3 className="font-serif text-2xl text-[#1C1917]">Chanderi Anarkali & Organza</h3>
                <p className="text-sm text-[#57534E] leading-relaxed">
                  Luminous ivory zari embroidery balanced by a muted dusty-rose dupatta for warm
                  and neutral undertones.
                </p>
              </div>
            </article>

            <article className="bg-[#FAF7F2] border border-[#E4DACB] rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[3/4] bg-[#EAE1D3]">
                <EditorialImage
                  src={EDITORIAL_IMAGES.koreanStreetwear}
                  alt="Korean minimalist oatmeal wool coat and wide-leg trousers"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-2">
                <p className="text-xs text-[#8B5E4B]">Unisex Korean · Oversized Column</p>
                <h3 className="font-serif text-2xl text-[#1C1917]">Oatmeal Coat & Wide Pleats</h3>
                <p className="text-sm text-[#57534E] leading-relaxed">
                  Monochromatic cream and sand layering creating clean vertical proportions for
                  campus or travel.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Privacy & Photo Security */}
      <section id="privacy" className="py-16 max-w-6xl mx-auto px-4 sm:px-8">
        <div className="bg-[#1C1917] text-[#FAF7F2] rounded-xl p-8 sm:p-12 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-[#D4BC94]">
              <ShieldCheck className="w-4 h-4" />
              <span>Privacy & Photo Security</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium">
              Your photographs remain strictly yours
            </h2>
            <p className="text-sm sm:text-base text-[#D6CEC2] leading-relaxed">
              Every face and full-body image is stored privately under your authenticated account,
              analyzed only after explicit consent, and can be permanently wiped with one click at
              any time.
            </p>
          </div>
          <div className="lg:col-span-5 grid sm:grid-cols-2 lg:grid-cols-1 gap-4">
            <div className="bg-[#292524] border border-[#3F3A36] rounded-lg p-4 flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#D4BC94] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">Owner-Only Firestore Rules</p>
                <p className="text-xs text-[#A8A29E] mt-0.5">
                  Profiles, saved outfits, and chats are isolated per verified user ID.
                </p>
              </div>
            </div>
            <div className="bg-[#292524] border border-[#3F3A36] rounded-lg p-4 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-[#D4BC94] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">Transparent AI Estimates</p>
                <p className="text-xs text-[#A8A29E] mt-0.5">
                  Proportions and tones are styling guides—never medical claims or rigid rules.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E4DACB] py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#78716C]">
          <div className="flex items-center gap-3">
            <span className="font-serif text-base font-semibold text-[#1C1917]">AI FITYSTYLE</span>
            <span aria-hidden="true">·</span>
            <span>Discover Your Style. Wear Your Confidence.</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:text-[#1C1917]">
              Sign In
            </Link>
            <Link to="/signup" className="hover:text-[#1C1917]">
              Create Account
            </Link>
            <Link to="/dashboard" className="hover:text-[#1C1917]">
              Studio Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
