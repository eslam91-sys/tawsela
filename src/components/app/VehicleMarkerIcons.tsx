import React from 'react';
import type {
  VehicleMarkerIconId,
  VehicleMarkerStyle,
  VehicleRideCategory,
} from '../../types/tawseela.ts';
import ecoCompactImg from '../../assets/images/eco_compact_car_1796115015246.webp';
import cityCabImg from '../../assets/images/city_cab_car_1796115016346.webp';
import luxuryLimoImg from '../../assets/images/luxury_limo_car_1796115018659.webp';
import executiveSuvImg from '../../assets/images/executive_suv_car_1796115017439.webp';
import vipCoupeImg from '../../assets/images/vip_coupe_car_1796115018892.webp';

const VEHICLE_PHOTO_MAP: Record<
  VehicleMarkerIconId,
  {
    src: string;
    altAr: string;
    altEn: string;
    blendWhite: boolean;
    width: number;
    height: number;
  }
> = {
  'tawseela-sedan': {
    src: '/assets/tawseela-car.webp',
    altAr: 'سيدان توصيلة',
    altEn: 'Tawseela Sedan',
    blendWhite: false,
    width: 532,
    height: 244,
  },
  'eco-compact': {
    src: ecoCompactImg,
    altAr: 'هاتشباك اقتصادية',
    altEn: 'Eco Hatchback',
    blendWhite: true,
    width: 320,
    height: 215,
  },
  'city-cab': {
    src: cityCabImg,
    altAr: 'تاكسي المدينة',
    altEn: 'City Cab',
    blendWhite: true,
    width: 320,
    height: 215,
  },
  'luxury-sedan': {
    src: luxuryLimoImg,
    altAr: 'ليموزين فاخرة',
    altEn: 'Luxury Limousine',
    blendWhite: true,
    width: 320,
    height: 215,
  },
  'executive-suv': {
    src: executiveSuvImg,
    altAr: 'سيارة دفع رباعي فاخرة',
    altEn: 'Executive Luxury SUV',
    blendWhite: true,
    width: 320,
    height: 215,
  },
  'vip-coupe': {
    src: vipCoupeImg,
    altAr: 'كوبيه فاخرة VIP',
    altEn: 'VIP Grand Tourer Coupe',
    blendWhite: true,
    width: 320,
    height: 215,
  },
};

interface VehicleIconGlyphProps {
  iconId: VehicleMarkerIconId;
  accentColor?: string;
  isAr?: boolean;
  className?: string;
}

export const VehicleIconGlyph: React.FC<VehicleIconGlyphProps> = ({
  iconId,
  isAr = true,
  className = 'w-14 h-9',
}) => {
  const asset = VEHICLE_PHOTO_MAP[iconId] ?? VEHICLE_PHOTO_MAP['tawseela-sedan'];

  return (
    <img
      src={asset.src}
      alt={isAr ? asset.altAr : asset.altEn}
      width={asset.width}
      height={asset.height}
      loading="lazy"
      decoding="async"
      draggable={false}
      referrerPolicy="no-referrer"
      className={`${className} object-contain block select-none ${
        asset.blendWhite ? 'mix-blend-multiply brightness-[1.05] contrast-[1.08]' : ''
      }`}
    />
  );
};

interface VehicleMapPinProps {
  category: VehicleRideCategory;
  style: VehicleMarkerStyle;
  isAr: boolean;
  variant?: 'active' | 'fleet' | 'preview';
  bearingDeg?: number;
  testId?: string;
}

/**
 * Custom Google Maps AdvancedMarker visual pin using photorealistic vehicle imagery
 * for Economy vs Luxury rides. Reused across live Google Maps markers and AdminView preview.
 */
export const VehicleMapPin: React.FC<VehicleMapPinProps> = ({
  category,
  style,
  isAr,
  variant = 'active',
  bearingDeg,
  testId,
}) => {
  const isLuxury = category === 'luxury';
  const categoryShortLabel = isLuxury
    ? isAr
      ? 'فاخر'
      : 'VIP'
    : isAr
    ? 'اقتصادي'
    : 'Eco';

  const isPreview = variant === 'preview';
  const isActive = variant === 'active';

  return (
    <div
      data-testid={testId}
      data-vehicle-category={category}
      data-icon-id={style.iconId}
      data-accent-color={style.accentColor}
      data-bearing={typeof bearingDeg === 'number' ? Math.round(bearingDeg) : undefined}
      className="relative inline-flex flex-col items-center select-none"
    >
      {typeof bearingDeg === 'number' && !isPreview && (
        <div
          aria-hidden="true"
          className="mb-1 w-5 h-5 rounded-full bg-[#072E33]/90 border border-[#FBBF24] flex items-center justify-center shadow-sm transition-transform duration-300 ease-out"
          style={{ transform: `rotate(${Math.round(bearingDeg)}deg)` }}
        >
          <svg viewBox="0 0 16 16" className="w-3 h-3 text-[#FBBF24]" fill="currentColor">
            <path d="M8 1.5L13 13.5L8 10.5L3 13.5L8 1.5Z" />
          </svg>
        </div>
      )}
      <div
        className={`rounded-xl border-2 bg-white flex flex-col items-center justify-center transition-transform ${
          isPreview
            ? 'px-3 py-2 shadow-md'
            : isActive
            ? 'px-2 py-1.5 shadow-lg'
            : 'px-1.5 py-1 shadow-md hover:scale-105 cursor-pointer'
        }`}
        style={{
          borderColor: style.accentColor,
        }}
      >
        <VehicleIconGlyph
          iconId={style.iconId}
          accentColor={style.accentColor}
          isAr={isAr}
          className={
            isPreview
              ? 'w-20 h-12'
              : isActive
              ? 'w-14 h-9'
              : 'w-12 h-7'
          }
        />
        <span
          className="mt-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none text-white tracking-tight whitespace-nowrap"
          style={{ backgroundColor: style.accentColor }}
        >
          {categoryShortLabel}
        </span>
      </div>

      {/* Classic Google Maps marker bottom pointer (physical borders so rotate-45 always points down in RTL & LTR) */}
      <div
        className="w-2.5 h-2.5 -mt-1.5 rotate-45 border-r-2 border-b-2 bg-white"
        style={{ borderColor: style.accentColor }}
        aria-hidden="true"
      />
    </div>
  );
};
