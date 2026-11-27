import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { MooseLogo } from './MooseLogo';

export type AppView = 'storefront' | 'login' | 'dashboard';

interface NavbarProps {
  activeView: AppView;
  onNavigateView: (view: AppView, sectionId?: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  unreadAdminKnocks?: number;
  isAdmin?: boolean;
  isSignedIn?: boolean;
  brandName?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigateView,
  cartCount,
  onOpenCart,
  unreadAdminKnocks = 0,
  isAdmin = false,
  isSignedIn = false,
  brandName = 'Moose',
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (view: AppView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigateView(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E5E0D8]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Lockup */}
        <button
          type="button"
          onClick={() => handleLinkClick('storefront', 'hero')}
          className="inline-flex items-center gap-2 font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-[#181715] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MooseLogo className="w-7 h-7" />
          <span>{brandName || 'Moose'}</span>
        </button>

        {/* Zone 2: 4 single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A564F]">
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'collection')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#181715] ${
              activeView === 'storefront' ? 'text-[#181715] border-b border-[#181715]' : ''
            }`}
          >
            Collection
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'gallery')}
            className="whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#181715] hover:border-b hover:border-[#181715]"
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('login')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#181715] ${
              activeView === 'login' ? 'text-[#181715] border-b border-[#181715]' : ''
            }`}
          >
            {isSignedIn ? 'Account' : 'Login'}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('dashboard')}
            className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#181715] ${
              activeView === 'dashboard' ? 'text-[#181715] border-b border-[#181715]' : ''
            }`}
          >
            Moderator
            {isAdmin && unreadAdminKnocks > 0 ? ` (${unreadAdminKnocks})` : ''}
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#181715] rounded-full hover:bg-[#D95D41] transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Bag ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#181715] hover:bg-[#EFECE6] rounded-lg transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E5E0D8] bg-[#FAF9F6] px-5 py-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'collection')}
            className="text-left py-2 text-sm font-medium text-[#181715]"
          >
            Collection
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('storefront', 'gallery')}
            className="text-left py-2 text-sm font-medium text-[#181715]"
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('login')}
            className="text-left py-2 text-sm font-medium text-[#181715]"
          >
            {isSignedIn ? 'Account' : 'Login'}
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('dashboard')}
            className="text-left py-2 text-sm font-medium text-[#181715]"
          >
            Moderator{isAdmin && unreadAdminKnocks > 0 ? ` (${unreadAdminKnocks})` : ''}
          </button>
        </div>
      )}
    </header>
  );
};
