import React, { useId } from 'react';
import type {
  ActiveRideStage,
  RideEstimate,
  VehicleMarkerStyle,
  VehicleRideCategory,
} from '../../types/tawseela.ts';
import type { LiveTripTelemetry } from '../../utils/routeSimulation.ts';
import { SimulatedRouteMap } from './SimulatedRouteMap.tsx';

interface LogoProps {
  lightBackground?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const TawseelaLogo: React.FC<LogoProps> = ({
  lightBackground = false,
  className = '',
  size = 'lg',
}) => {
  const uid = useId().replace(/:/g, '');
  const tealId = `tawvTeal-${uid}`;
  const boltId = `tawvBolt-${uid}`;
  const orangeId = `tawvOrange-${uid}`;

  const sizeClass =
    size === 'sm'
      ? 'h-8 w-[120px]'
      : size === 'md'
      ? 'h-10 w-[150px]'
      : size === 'xl'
      ? 'h-16 w-[240px] sm:h-20 sm:w-[300px]'
      : 'h-14 w-[210px]';

  return (
    <div
      dir="ltr"
      className={`inline-flex items-center justify-center select-none shrink-0 ${sizeClass} ${className}`}
      aria-label="Tawseela"
    >
      <svg
        viewBox="0 0 360 96"
        className="w-full h-full overflow-visible"
        role="img"
        aria-label="TawV⚡eela"
      >
        <defs>
          <linearGradient id={tealId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={lightBackground ? '#0B7D7F' : '#26EEF7'} />
            <stop offset="100%" stopColor={lightBackground ? '#0D8E8A' : '#0FC4CE'} />
          </linearGradient>
          <linearGradient id={boltId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFE44D" />
            <stop offset="55%" stopColor="#FFC014" />
            <stop offset="100%" stopColor="#F5820D" />
          </linearGradient>
          <linearGradient id={orangeId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={lightBackground ? '#73B346' : '#FFA81A'} />
            <stop offset="45%" stopColor="#FF8808" />
            <stop offset="100%" stopColor="#F96D08" />
          </linearGradient>
        </defs>

        <text
          x="156"
          y="64"
          textAnchor="end"
          fontFamily="Outfit, Plus Jakarta Sans, sans-serif"
          fontWeight="800"
          fontSize="54"
          letterSpacing="-1.5"
          fill={`url(#${tealId})`}
        >
          TawV
        </text>

        <path
          d="M174 8 L150 48 L168 48 L147 89 L188 41 L169 41 L192 8 Z"
          fill={`url(#${boltId})`}
        />

        <text
          x="185"
          y="64"
          textAnchor="start"
          fontFamily="Outfit, Plus Jakarta Sans, sans-serif"
          fontWeight="800"
          fontSize="54"
          letterSpacing="-1.2"
          fill={`url(#${orangeId})`}
        >
          eela
        </text>
      </svg>
    </div>
  );
};

export const TawseelaCarInner: React.FC = () => (
  <g>
    <ellipse cx="118" cy="103" rx="96" ry="11" fill="#020D10" opacity="0.55" />
    <image
      href="/assets/tawseela-car.webp"
      x="10"
      y="8"
      width="216"
      height="99"
      preserveAspectRatio="xMidYMid meet"
    />
  </g>
);

export const TawseelaCarSvg: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div className={`relative select-none ${className}`}>
    <div
      className="mx-auto w-[88%] h-3 rounded-full bg-[#020B0E]/70 blur-[5px] translate-y-[calc(100%-6px)] pointer-events-none"
      aria-hidden="true"
    />
    <img
      src="/assets/tawseela-car.webp"
      alt="Tawseela Sedan"
      width={532}
      height={244}
      decoding="async"
      draggable={false}
      className="relative w-full h-auto aspect-[532/244] block drop-shadow-[0_10px_16px_rgba(2,11,14,0.65)]"
    />
  </div>
);

export const CitySkylineScene: React.FC<{
  showCars?: boolean;
  className?: string;
}> = ({ showCars = true, className = 'w-full h-full block' }) => {
  const uid = useId().replace(/:/g, '');
  const skyId = `tawvNightSky-${uid}`;
  const horizonId = `tawvHorizon-${uid}`;
  const roadId = `tawvWetRoad-${uid}`;
  const sheenId = `tawvRoadSheen-${uid}`;

  return (
    <svg
      viewBox="0 0 800 500"
      className={className}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#04262A" />
          <stop offset="48%" stopColor="#0A5153" />
          <stop offset="76%" stopColor="#1D9884" />
          <stop offset="100%" stopColor="#0B474B" />
        </linearGradient>
        <radialGradient id={horizonId} cx="50%" cy="62%" r="48%">
          <stop offset="0%" stopColor="#3EE0B8" stopOpacity="0.48" />
          <stop offset="65%" stopColor="#178577" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#083A3F" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={roadId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#093238" />
          <stop offset="42%" stopColor="#062228" />
          <stop offset="100%" stopColor="#031519" />
        </linearGradient>
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#2CD4BF" stopOpacity="0" />
          <stop offset="50%" stopColor="#7DE8DF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#2CD4BF" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="800" height="500" fill={`url(#${skyId})`} />
      <rect width="800" height="390" fill={`url(#${horizonId})`} />

      {/* Atmospheric teal clouds */}
      <path
        d="M-20 82 Q75 45 170 72 Q265 40 380 78 Q490 48 610 74 Q715 44 820 80 L820 170 L-20 170 Z"
        fill="#0E5A5E"
        opacity="0.38"
      />
      <path
        d="M-10 135 Q120 105 240 132 Q420 110 590 135 Q710 108 820 135 L820 205 L-10 205 Z"
        fill="#136F6E"
        opacity="0.28"
      />

      {/* Far Skyline Towers */}
      <g fill="#0A4549" opacity="0.92">
        <rect x="14" y="138" width="66" height="218" rx="2" />
        <rect x="92" y="168" width="54" height="188" rx="2" />
        <rect x="160" y="96" width="72" height="260" rx="2" />
        <rect x="246" y="148" width="62" height="208" rx="2" />
        <rect x="322" y="112" width="78" height="244" rx="2" />
        <rect x="414" y="132" width="74" height="224" rx="2" />
        <rect x="502" y="110" width="72" height="246" rx="2" />
        <rect x="588" y="148" width="64" height="208" rx="2" />
        <rect x="666" y="122" width="72" height="234" rx="2" />
        <rect x="748" y="156" width="56" height="200" rx="2" />
      </g>

      {/* Midground Teal Towers */}
      <g fill="#073439">
        <rect x="58" y="192" width="68" height="168" rx="2" />
        <rect x="206" y="164" width="68" height="196" rx="2" />
        <rect x="372" y="176" width="74" height="184" rx="2" />
        <rect x="546" y="170" width="66" height="190" rx="2" />
        <rect x="640" y="184" width="72" height="176" rx="2" />
      </g>

      {/* Subtle lit cyan/teal skyscraper windows */}
      <g fill="#2CB5AF" opacity="0.34">
        <rect x="176" y="116" width="7" height="11" rx="1" />
        <rect x="192" y="116" width="7" height="11" rx="1" />
        <rect x="176" y="136" width="7" height="11" rx="1" />
        <rect x="342" y="132" width="7" height="11" rx="1" />
        <rect x="360" y="132" width="7" height="11" rx="1" />
        <rect x="520" y="128" width="7" height="11" rx="1" />
        <rect x="538" y="128" width="7" height="11" rx="1" />
        <rect x="684" y="142" width="7" height="11" rx="1" />
        <rect x="702" y="142" width="7" height="11" rx="1" />
      </g>

      {/* Terracotta Brick Foreground Houses with Warm Golden Windows */}
      <g>
        <polygon points="36,274 96,238 158,274 158,354 36,354" fill="#5A3024" />
        <polygon points="36,274 96,238 112,248 52,282" fill="#3B1D15" />
        <rect x="56" y="290" width="13" height="17" rx="1.5" fill="#FFB347" />
        <rect x="88" y="290" width="13" height="17" rx="1.5" fill="#FFB347" />
        <rect x="120" y="290" width="13" height="17" rx="1.5" fill="#FFB347" />

        <polygon points="636,274 696,238 758,274 758,354 636,354" fill="#5A3024" />
        <polygon points="696,238 758,274 742,282 680,248" fill="#3B1D15" />
        <rect x="658" y="290" width="13" height="17" rx="1.5" fill="#FFB347" />
        <rect x="690" y="290" width="13" height="17" rx="1.5" fill="#FFB347" />
        <rect x="722" y="290" width="13" height="17" rx="1.5" fill="#FFB347" />
      </g>

      {/* Dark Emerald Leafy Roadside Trees */}
      <g fill="#0A3A3D">
        <circle cx="172" cy="318" r="24" />
        <circle cx="195" cy="328" r="18" />
        <circle cx="24" cy="322" r="26" />
        <circle cx="622" cy="318" r="24" />
        <circle cx="598" cy="328" r="18" />
        <circle cx="776" cy="322" r="26" />
      </g>

      {/* Wet Reflective Night Road */}
      <path
        d="M-20 350 Q400 330 820 350 L820 500 L-20 500 Z"
        fill={`url(#${roadId})`}
      />
      <rect x="160" y="362" width="480" height="7" rx="3" fill={`url(#${sheenId})`} />
      <rect x="210" y="378" width="380" height="5" rx="2.5" fill={`url(#${sheenId})`} />
      <path
        d="M0 402 Q400 364 800 402"
        fill="none"
        stroke="#216C72"
        strokeWidth="3.5"
        strokeDasharray="24 20"
        opacity="0.55"
      />

      {showCars && (
        <g>
          <ellipse cx="400" cy="382" rx="116" ry="12" fill="#020D10" opacity="0.72" />
          <ellipse cx="340" cy="369" rx="52" ry="10" fill="#BDF8FF" opacity="0.18" />
          <image
            href="/assets/tawseela-car.png"
            x="284"
            y="276"
            width="232"
            height="106"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>
      )}
    </svg>
  );
};

export const TealMapGridSvg: React.FC = () => (
  <svg
    viewBox="0 0 420 620"
    className="w-full h-full block"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="tawvTealMap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0E555A" />
        <stop offset="68%" stopColor="#0B3F45" />
        <stop offset="100%" stopColor="#06262B" />
      </linearGradient>
    </defs>
    <rect width="420" height="620" fill="url(#tawvTealMap)" />
    <g
      stroke="#155B61"
      strokeWidth="8"
      strokeLinecap="round"
      fill="none"
      opacity="0.65"
    >
      <path d="M-20 70 L440 165" />
      <path d="M-20 190 L440 85" />
      <path d="M40 -20 L150 480" />
      <path d="M195 -20 L105 510" />
      <path d="M310 -20 L235 500" />
      <path d="M390 -20 L340 480" />
      <path d="M-20 320 L440 425" />
      <path d="M-20 440 L440 305" />
    </g>
    <path
      d="M95 92 Q205 220 315 360"
      fill="none"
      stroke="#F5820D"
      strokeWidth="3.5"
      strokeDasharray="8 8"
      opacity="0.75"
    />
    <g transform="translate(72, 54)">
      <path
        d="M20 0 C9 0 0 9 0 20 C0 34 20 52 20 52 C20 52 40 34 40 20 C40 9 31 0 20 0 Z"
        fill="#072F34"
      />
      <circle cx="20" cy="19" r="7.5" fill="#177B80" />
    </g>
    <g transform="translate(298, 330)">
      <path
        d="M20 0 C9 0 0 9 0 20 C0 34 20 52 20 52 C20 52 40 34 40 20 C40 9 31 0 20 0 Z"
        fill="#F5820D"
      />
      <circle cx="20" cy="19" r="7.5" fill="#072F34" />
    </g>
  </svg>
);

/**
 * Interactive warm-parchment city & river map inspired by Reference Image 2,
 * showing live origin/destination pins and moving vehicle indicator.
 */
export const InteractiveRouteMap: React.FC<{
  pickup: string;
  destination: string;
  hasActiveRoute: boolean;
  stage?: ActiveRideStage;
  rideId?: string;
  estimate?: Pick<RideEstimate, 'etaMinutes' | 'durationMinutes' | 'distanceKm'>;
  isAr: boolean;
  activeCategory?: VehicleRideCategory;
  markerStyle?: VehicleMarkerStyle;
  onTelemetryChange?: (telemetry: LiveTripTelemetry) => void;
  onDriverArrived?: () => void;
  onTripReachedDestination?: () => void;
}> = (props) => {
  return <SimulatedRouteMap {...props} />;
};
