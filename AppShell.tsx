import {
  Bookmark,
  Camera,
  Eye,
  Heart,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Palette,
  Scissors,
  Settings,
  Shirt,
  Sparkles,
  User,
  Wand2,
  Watch,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const NAV_GROUPS = [
  {
    label: 'Atelier',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/onboarding', label: 'Style Onboarding', icon: Sparkles },
      { to: '/photos', label: 'Photo Vault', icon: Camera },
      { to: '/analysis', label: 'AI Analysis', icon: Eye },
      { to: '/profile', label: 'My Profile', icon: User },
    ],
  },
  {
    label: 'Curation',
    items: [
      { to: '/colors', label: 'Color & Skin Palette', icon: Palette },
      { to: '/recommendations', label: 'Clothing Picks', icon: Shirt },
      { to: '/outfits', label: 'Complete Outfits', icon: Layers },
      { to: '/spectacles', label: 'Spectacles & Shades', icon: Eye },
      { to: '/hairstyles', label: 'Hairstyles', icon: Scissors },
      { to: '/makeup', label: 'Beauty & Makeup', icon: Heart },
      { to: '/accessories', label: 'Accessories & Shoes', icon: Watch },
    ],
  },
  {
    label: 'Studio',
    items: [
      { to: '/try-on', label: 'Virtual Try-On', icon: Wand2 },
      { to: '/stylist', label: 'AI Stylist Chat', icon: MessageSquare },
      { to: '/saved', label: 'Saved Outfits', icon: Bookmark },
      { to: '/settings', label: 'Settings & Privacy', icon: Settings },
    ],
  },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#F5EFE6] border-r border-[#E4DACB]">
      <div className="px-6 py-5 border-b border-[#E4DACB] flex items-center justify-between">
        <Link to="/" className="font-serif text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap">
          AI FITYSTYLE
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-[#57534E] hover:text-[#1C1917]"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-2 text-[11px] font-medium tracking-wider uppercase text-[#78716C]">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#1C1917] text-[#FAF7F2] font-medium'
                          : 'text-[#44403C] hover:bg-[#EAE1D3] hover:text-[#1C1917]'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-[#E4DACB] space-y-3">
        <div className="px-2">
          <p className="text-xs font-medium text-[#1C1917] truncate">
            {user?.displayName || 'Style Member'}
          </p>
          <p className="text-xs text-[#78716C] truncate">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#44403C] bg-[#FAF7F2] border border-[#DED2C1] rounded-lg hover:bg-[#EAE1D3] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full relative z-10">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E4DACB] px-4 sm:px-8 py-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 -ml-2 text-[#1C1917] hover:bg-[#EFE8DC] rounded-lg"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#1C1917] truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-[#57534E] truncate">{subtitle}</p>
                )}
              </div>
            </div>
            {actions && <div className="flex items-center gap-3 shrink-0">{actions}</div>}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
