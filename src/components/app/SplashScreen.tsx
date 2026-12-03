import React from 'react';
import type { StudioLanguage } from '../../types/tawseela.ts';
import { CitySkylineScene, TawseelaLogo } from './TawseelaArtwork.tsx';

interface SplashScreenProps {
  onSelectLanguage: (lang: StudioLanguage) => void;
  onOpenAdminPortal?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onSelectLanguage,
  onOpenAdminPortal,
}) => {
  return (
    <div
      data-testid="tawseela-splash"
      className="relative min-h-screen w-full bg-[#052328] flex flex-col items-center justify-between overflow-hidden"
    >
      {/* Atmospheric Night Skyline + Tawseela Hero Cars */}
      <div className="absolute inset-0 pointer-events-none">
        <CitySkylineScene showCars className="w-full h-full object-cover" />
      </div>

      {/* Subtle gradient scrim preserving the emerald horizon glow while keeping text crisp */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#042428]/55 via-transparent to-[#04181D]/85 pointer-events-none"
        aria-hidden="true"
      />

      {/* Brand Mark Top */}
      <header className="relative z-10 pt-12 sm:pt-16 px-6 flex flex-col items-center">
        <TawseelaLogo size="xl" />
      </header>

      {/* Bilingual Language Choice CTAs matching the reference splash */}
      <main className="relative z-10 w-full max-w-sm px-6 pb-8 sm:pb-12 flex flex-col gap-3.5">
        <button
          type="button"
          onClick={() => onSelectLanguage('ar')}
          className="w-full min-h-[56px] rounded-2xl bg-[#0D9488] hover:bg-[#10A89B] text-white font-bold text-lg shadow-xl transition-transform active:scale-[0.98]"
        >
          اللغة العربية
        </button>

        <button
          type="button"
          onClick={() => onSelectLanguage('en')}
          className="w-full min-h-[56px] rounded-2xl bg-[#0D9488] hover:bg-[#10A89B] text-white font-semibold text-lg shadow-xl transition-transform active:scale-[0.98]"
        >
          English
        </button>

        {onOpenAdminPortal && (
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              data-testid="splash-admin-portal-link"
              onClick={onOpenAdminPortal}
              className="min-h-[34px] px-3 rounded-lg text-[11px] font-medium text-[#8AB3B6]/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              بوابة الإدارة
            </button>
          </div>
        )}
      </main>
    </div>
  );
};
