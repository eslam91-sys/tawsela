import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Layers, MapPin, Navigation, TrafficCone } from 'lucide-react';
import type {
  ActiveRideStage,
  CaptainRecord,
  RideEstimate,
  RideTier,
  VehicleMarkerConfig,
  VehicleMarkerStyle,
  VehicleRideCategory,
} from '../../types/tawseela.ts';
import type { LiveTripTelemetry } from '../../utils/routeSimulation.ts';
import {
  DEFAULT_VEHICLE_MARKER_CONFIG,
  getCaptainVehicleCategory,
  getVehicleCategoryForTier,
  interpolateRoutePoint,
  resolveVehicleMarkerStyle,
  type LatLngPoint,
} from '../../utils/tawseela.ts';
import { InteractiveRouteMap } from './TawseelaArtwork.tsx';
import { VehicleMapPin } from './VehicleMarkerIcons.tsx';

const CAIRO_CENTER: LatLngPoint = { lat: 30.0444, lng: 31.2357 };

const CAIRO_CAPTAIN_OFFSETS: LatLngPoint[] = [
  { lat: 30.0561, lng: 31.2394 },
  { lat: 30.0609, lng: 31.2197 },
  { lat: 30.0285, lng: 31.2612 },
  { lat: 30.0772, lng: 31.2845 },
];

function toLatLngPoint(pt: unknown): LatLngPoint | null {
  if (!pt || typeof pt !== 'object') return null;
  const candidate = pt as {
    lat?: number | (() => number);
    lng?: number | (() => number);
  };
  const lat =
    typeof candidate.lat === 'function' ? candidate.lat() : candidate.lat;
  const lng =
    typeof candidate.lng === 'function' ? candidate.lng() : candidate.lng;
  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    return { lat, lng };
  }
  return null;
}

interface ComputedRouteEntry {
  createPolylines?: () => google.maps.Polyline[];
  distanceMeters?: number;
  durationMillis?: number;
  viewport?:
    | google.maps.LatLngBounds
    | google.maps.LatLngBoundsLiteral
    | { southwest?: LatLngPoint; northeast?: LatLngPoint };
  path?: unknown[];
}

interface RoutesLibraryWithStatic {
  Route: {
    computeRoutes: (request: {
      origin: string | LatLngPoint;
      destination: string | LatLngPoint;
      travelMode: string;
      fields: string[];
    }) => Promise<{ routes?: ComputedRouteEntry[] }>;
  };
}

export interface RouteComputedMetrics {
  distanceKm: number;
  durationMinutes: number;
  pickupCoords?: LatLngPoint;
  destCoords?: LatLngPoint;
}

interface GoogleRouteMapProps {
  pickup: string;
  destination: string;
  pickupCoords?: LatLngPoint;
  destCoords?: LatLngPoint;
  hasActiveRoute: boolean;
  stage?: ActiveRideStage;
  rideId?: string;
  estimate?: Pick<RideEstimate, 'etaMinutes' | 'durationMinutes' | 'distanceKm'>;
  activeTier?: RideTier;
  markerConfig?: VehicleMarkerConfig;
  isAr: boolean;
  captains?: CaptainRecord[];
  pickMode?: 'pickup' | 'destination' | null;
  hasApiKey: boolean;
  onPickLocation?: (
    target: 'pickup' | 'destination',
    coords: LatLngPoint,
    label: string
  ) => void;
  onRouteComputed?: (metrics: RouteComputedMetrics) => void;
  onTelemetryChange?: (telemetry: LiveTripTelemetry) => void;
  onDriverArrived?: () => void;
  onTripReachedDestination?: () => void;
}

const CaptainFleetMarker: React.FC<{
  captain: CaptainRecord;
  category: VehicleRideCategory;
  markerStyle: VehicleMarkerStyle;
  position: LatLngPoint;
  isAr: boolean;
  onSelect: (
    id: string,
    category: VehicleRideCategory,
    marker: google.maps.marker.AdvancedMarkerElement
  ) => void;
}> = ({ captain, category, markerStyle, position, isAr, onSelect }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const label = isAr ? captain.nameAr : captain.nameEn;
  const catLabel =
    category === 'luxury'
      ? isAr
        ? 'فاخرة'
        : 'Luxury'
      : isAr
      ? 'اقتصادية'
      : 'Economy';

  return (
    <AdvancedMarker
      ref={markerRef}
      position={position}
      title={`${label} · ${catLabel}`}
      onClick={() => {
        if (marker) {
          onSelect(captain.id, category, marker);
        }
      }}
    >
      <VehicleMapPin
        category={category}
        style={markerStyle}
        isAr={isAr}
        variant="fleet"
        testId={`fleet-marker-${captain.id}`}
      />
    </AdvancedMarker>
  );
};

const MapSceneController: React.FC<{
  pickup: string;
  destination: string;
  pickupCoords?: LatLngPoint;
  destCoords?: LatLngPoint;
  hasActiveRoute: boolean;
  stage?: ActiveRideStage;
  activeTier: RideTier;
  markerConfig: VehicleMarkerConfig;
  isAr: boolean;
  captains: CaptainRecord[];
  showTraffic: boolean;
  pickMode: 'pickup' | 'destination' | null;
  onPickLocation?: (
    target: 'pickup' | 'destination',
    coords: LatLngPoint,
    label: string
  ) => void;
  onRouteComputed?: (metrics: RouteComputedMetrics) => void;
  onRouteError: (msg: string | null) => void;
}> = ({
  pickup,
  destination,
  pickupCoords,
  destCoords,
  hasActiveRoute,
  stage,
  activeTier,
  markerConfig,
  isAr,
  captains,
  showTraffic,
  pickMode,
  onPickLocation,
  onRouteComputed,
  onRouteError,
}) => {
  const map = useMap();
  const markerLib = useMapsLibrary('marker');
  const routesLib = useMapsLibrary('routes');
  const placesLib = useMapsLibrary('places');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const trafficLayerRef = useRef<google.maps.TrafficLayer | null>(null);

  const [routePath, setRoutePath] = useState<LatLngPoint[]>([]);
  const [resolvedPickup, setResolvedPickup] = useState<LatLngPoint | null>(null);
  const [resolvedDest, setResolvedDest] = useState<LatLngPoint | null>(null);

  const [pickupMarkerRef, pickupMarker] = useAdvancedMarkerRef();
  const [destMarkerRef, destMarker] = useAdvancedMarkerRef();
  const [activeInfo, setActiveInfo] = useState<'pickup' | 'destination' | string | null>(null);
  const [selectedCaptainCategory, setSelectedCaptainCategory] =
    useState<VehicleRideCategory>('economy');
  const [captainAnchor, setCaptainAnchor] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);

  // Manage live TrafficLayer
  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps?.TrafficLayer) return;
    if (showTraffic) {
      if (!trafficLayerRef.current) {
        trafficLayerRef.current = new google.maps.TrafficLayer();
      }
      trafficLayerRef.current.setMap(map);
    } else if (trafficLayerRef.current) {
      trafficLayerRef.current.setMap(null);
    }
    return () => {
      if (trafficLayerRef.current) {
        trafficLayerRef.current.setMap(null);
      }
    };
  }, [map, showTraffic]);

  // Handle interactive map click when pickMode is active
  useEffect(() => {
    if (!map || !pickMode || !onPickLocation) return;

    const listener = map.addListener(
      'click',
      async (e: google.maps.MapMouseEvent) => {
        if (!e.latLng) return;
        const coords: LatLngPoint = {
          lat: e.latLng.lat(),
          lng: e.latLng.lng(),
        };
        let label = `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;

        if (placesLib?.Place?.searchNearby) {
          try {
            const { places } = await placesLib.Place.searchNearby({
              fields: ['displayName', 'formattedAddress'],
              locationRestriction: {
                center: coords,
                radius: 180,
              },
              maxResultCount: 1,
            });
            const top = places?.[0];
            if (top?.displayName || top?.formattedAddress) {
              label = top.displayName || top.formattedAddress || label;
            }
          } catch (err: unknown) {
            if (import.meta.env.DEV) {
              console.warn('Unable to resolve nearby place name:', err);
            }
          }
        }

        onPickLocation(pickMode, coords, label);
      }
    );

    return () => {
      google.maps.event.removeListener(listener);
    };
  }, [map, pickMode, placesLib, onPickLocation]);

  // Compute live route via modern Routes API (Route.computeRoutes)
  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (!map || !routesLib || !hasActiveRoute) {
      setRoutePath([]);
      setResolvedPickup(null);
      setResolvedDest(null);
      onRouteError(null);
      return;
    }

    const originInput = pickupCoords ?? pickup.trim();
    const destInput = destCoords ?? destination.trim();

    if (
      (typeof originInput === 'string' && originInput.length < 2) ||
      (typeof destInput === 'string' && destInput.length < 2)
    ) {
      return;
    }

    let cancelled = false;
    onRouteError(null);

    const routeClass = (routesLib as unknown as RoutesLibraryWithStatic).Route;
    if (!routeClass?.computeRoutes) return;

    routeClass
      .computeRoutes({
        origin: originInput,
        destination: destInput,
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
      })
      .then((res) => {
        if (cancelled) return;
        const primaryRoute = res.routes?.[0];
        if (!primaryRoute) {
          onRouteError(
            isAr
              ? 'تعذر العثور على مسار قيادة بين النقطتين.'
              : 'Unable to find a driving route between these locations.'
          );
          return;
        }

        const newPolylines = primaryRoute.createPolylines
          ? primaryRoute.createPolylines()
          : [];

        newPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#0E6B6D',
            strokeOpacity: 0.92,
            strokeWeight: 6,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        const extractedPath: LatLngPoint[] = [];
        if (primaryRoute.path && primaryRoute.path.length > 0) {
          primaryRoute.path.forEach((pt) => {
            const parsed = toLatLngPoint(pt);
            if (parsed) extractedPath.push(parsed);
          });
        }
        if (extractedPath.length === 0 && newPolylines[0]) {
          const pathArray = newPolylines[0].getPath().getArray();
          pathArray.forEach((pt) => {
            const parsed = toLatLngPoint(pt);
            if (parsed) extractedPath.push(parsed);
          });
        }

        setRoutePath(extractedPath);

        const startPt =
          pickupCoords ?? (extractedPath.length > 0 ? extractedPath[0] : null);
        const endPt =
          destCoords ??
          (extractedPath.length > 0
            ? extractedPath[extractedPath.length - 1]
            : null);

        setResolvedPickup(startPt);
        setResolvedDest(endPt);

        const fitPadding = { top: 56, right: 48, bottom: 96, left: 48 };
        let didFit = false;
        if (primaryRoute.viewport) {
          try {
            const vp = primaryRoute.viewport as {
              southwest?: LatLngPoint;
              northeast?: LatLngPoint;
              north?: number;
              south?: number;
              getNorthEast?: () => google.maps.LatLng;
            };
            if (typeof vp.getNorthEast === 'function') {
              map.fitBounds(
                primaryRoute.viewport as google.maps.LatLngBounds,
                fitPadding
              );
              didFit = true;
            } else if (
              typeof vp.north === 'number' &&
              typeof vp.south === 'number'
            ) {
              map.fitBounds(
                primaryRoute.viewport as google.maps.LatLngBoundsLiteral,
                fitPadding
              );
              didFit = true;
            } else if (vp.southwest && vp.northeast) {
              const bounds = new google.maps.LatLngBounds(
                vp.southwest,
                vp.northeast
              );
              map.fitBounds(bounds, fitPadding);
              didFit = true;
            }
          } catch {
            didFit = false;
          }
        }
        if (!didFit && extractedPath.length > 0 && typeof google !== 'undefined') {
          const bounds = new google.maps.LatLngBounds();
          extractedPath.forEach((pt) => bounds.extend(pt));
          map.fitBounds(bounds, fitPadding);
        }

        const rawDuration = (primaryRoute as { duration?: string }).duration;
        const durationMin =
          typeof primaryRoute.durationMillis === 'number'
            ? Math.max(3, Math.round(primaryRoute.durationMillis / 60000))
            : typeof rawDuration === 'string'
            ? Math.max(3, Math.round(parseFloat(rawDuration) / 60))
            : null;

        if (
          onRouteComputed &&
          typeof primaryRoute.distanceMeters === 'number' &&
          durationMin !== null &&
          Number.isFinite(durationMin)
        ) {
          onRouteComputed({
            distanceKm: Number((primaryRoute.distanceMeters / 1000).toFixed(1)),
            durationMinutes: durationMin,
            pickupCoords: startPt ?? undefined,
            destCoords: endPt ?? undefined,
          });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (import.meta.env.DEV) {
          console.warn('Route computation failed:', err);
        }
        onRouteError(
          isAr
            ? 'تعذر تحميل بيانات المسار الحية حالياً. يرجى التحقق من اتصال الشبكة أو حصة API.'
            : 'Unable to load live route data right now. Please check your network or API quota.'
        );
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [
    map,
    routesLib,
    hasActiveRoute,
    pickup,
    destination,
    pickupCoords,
    destCoords,
    isAr,
    onRouteComputed,
    onRouteError,
  ]);

  const liveVehiclePosition = useMemo(() => {
    if (!hasActiveRoute) return null;
    return (
      interpolateRoutePoint(routePath, stage) ??
      resolvedPickup ??
      pickupCoords ??
      CAIRO_CENTER
    );
  }, [hasActiveRoute, routePath, stage, resolvedPickup, pickupCoords]);

  const activeCaptains = useMemo(
    () => captains.filter((c) => c.status === 'active').slice(0, 4),
    [captains]
  );

  const selectedCaptain = useMemo(
    () => activeCaptains.find((c) => c.id === activeInfo) ?? null,
    [activeCaptains, activeInfo]
  );

  if (!map || !markerLib) {
    return null;
  }

  return (
    <>
      {/* Active Route Pins & Moving Tawseela Sedan */}
      {hasActiveRoute && resolvedPickup && (
        <AdvancedMarker
          ref={pickupMarkerRef}
          position={resolvedPickup}
          title={pickup}
          onClick={() => setActiveInfo('pickup')}
        >
          <Pin
            background="#072E33"
            borderColor="#1CB5AE"
            glyphColor="#1CB5AE"
          />
        </AdvancedMarker>
      )}

      {hasActiveRoute && resolvedDest && (
        <AdvancedMarker
          ref={destMarkerRef}
          position={resolvedDest}
          title={destination}
          onClick={() => setActiveInfo('destination')}
        >
          <Pin
            background="#F5820D"
            borderColor="#072E33"
            glyphColor="#072E33"
          />
        </AdvancedMarker>
      )}

      {hasActiveRoute && liveVehiclePosition && (() => {
        const activeCategory = getVehicleCategoryForTier(activeTier);
        const activeMarkerStyle = resolveVehicleMarkerStyle(activeTier, markerConfig);
        const vehicleTitle =
          activeCategory === 'luxury'
            ? isAr
              ? 'سيارة توصيلة · رحلة فاخرة'
              : 'Tawseela Vehicle · Luxury Ride'
            : isAr
            ? 'سيارة توصيلة · رحلة اقتصادية'
            : 'Tawseela Vehicle · Economy Ride';
        return (
          <AdvancedMarker
            position={liveVehiclePosition}
            title={vehicleTitle}
            zIndex={900}
          >
            <VehicleMapPin
              category={activeCategory}
              style={activeMarkerStyle}
              isAr={isAr}
              variant="active"
              testId="active-route-vehicle-marker"
            />
          </AdvancedMarker>
        );
      })()}

      {/* Idle Fleet Captains across Cairo */}
      {!hasActiveRoute &&
        activeCaptains.map((cap, idx) => {
          const pos = CAIRO_CAPTAIN_OFFSETS[idx % CAIRO_CAPTAIN_OFFSETS.length];
          const category = getCaptainVehicleCategory(cap, idx);
          const style = markerConfig[category];
          return (
            <CaptainFleetMarker
              key={cap.id}
              captain={cap}
              category={category}
              markerStyle={style}
              position={pos}
              isAr={isAr}
              onSelect={(id, cat, markerEl) => {
                setCaptainAnchor(markerEl);
                setSelectedCaptainCategory(cat);
                setActiveInfo(id);
              }}
            />
          );
        })}

      {activeInfo === 'pickup' && pickupMarker && (
        <InfoWindow
          anchor={pickupMarker}
          onCloseClick={() => setActiveInfo(null)}
        >
          <div className="text-xs font-semibold text-[#072E33] px-1">
            <p className="text-[#0E6B6D] font-bold">
              {isAr ? 'نقطة الانطلاق' : 'Pickup'}
            </p>
            <p className="mt-0.5">{pickup}</p>
          </div>
        </InfoWindow>
      )}

      {activeInfo === 'destination' && destMarker && (
        <InfoWindow
          anchor={destMarker}
          onCloseClick={() => setActiveInfo(null)}
        >
          <div className="text-xs font-semibold text-[#072E33] px-1">
            <p className="text-[#F5820D] font-bold">
              {isAr ? 'وجهة الوصول' : 'Destination'}
            </p>
            <p className="mt-0.5">{destination}</p>
          </div>
        </InfoWindow>
      )}

      {selectedCaptain && captainAnchor && (
        <InfoWindow
          anchor={captainAnchor}
          onCloseClick={() => setActiveInfo(null)}
        >
          <div className="text-xs text-[#072E33] px-1">
            <p className="font-bold">
              {isAr ? selectedCaptain.nameAr : selectedCaptain.nameEn} ·{' '}
              {selectedCaptain.rating} ★
            </p>
            <p className="text-[#537377] mt-0.5">
              {isAr ? selectedCaptain.vehicleAr : selectedCaptain.vehicleEn}
            </p>
            <p className="text-[11px] font-semibold text-[#0E6B6D] mt-0.5">
              {selectedCaptainCategory === 'luxury'
                ? isAr
                  ? 'الفئة: رحلة فاخرة'
                  : 'Class: Luxury Ride'
                : isAr
                ? 'الفئة: رحلة اقتصادية'
                : 'Class: Economy Ride'}
            </p>
            <p className="font-mono-tabular text-[#476467] mt-0.5">
              {selectedCaptain.plate}
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

const GoogleRouteMapLive: React.FC<Omit<GoogleRouteMapProps, 'hasApiKey'>> = ({
  pickup,
  destination,
  pickupCoords,
  destCoords,
  hasActiveRoute,
  stage,
  rideId,
  estimate,
  activeTier = 'flash',
  markerConfig = DEFAULT_VEHICLE_MARKER_CONFIG,
  isAr,
  captains = [],
  pickMode = null,
  onPickLocation,
  onRouteComputed,
  onTelemetryChange,
  onDriverArrived,
  onTripReachedDestination,
}) => {
  const apiStatus = useApiLoadingStatus();
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [showTraffic, setShowTraffic] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [preferGoogleLiveForTracking, setPreferGoogleLiveForTracking] =
    useState(false);

  const handleRouteError = useCallback((msg: string | null) => {
    setRouteError(msg);
  }, []);

  const isActiveTripTracking = hasActiveRoute && Boolean(stage);
  const activeCategory = getVehicleCategoryForTier(activeTier);
  const activeStyle = resolveVehicleMarkerStyle(activeTier, markerConfig);

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE ||
    (isActiveTripTracking && !preferGoogleLiveForTracking)
  ) {
    const canSwitchToGoogle =
      apiStatus !== APILoadingStatus.FAILED &&
      apiStatus !== APILoadingStatus.AUTH_FAILURE &&
      isActiveTripTracking;
    return (
      <div className="relative w-full h-full">
        <InteractiveRouteMap
          pickup={pickup}
          destination={destination}
          hasActiveRoute={hasActiveRoute}
          stage={stage}
          rideId={rideId}
          estimate={estimate}
          isAr={isAr}
          activeCategory={activeCategory}
          markerStyle={activeStyle}
          onTelemetryChange={onTelemetryChange}
          onDriverArrived={onDriverArrived}
          onTripReachedDestination={onTripReachedDestination}
        />
        {canSwitchToGoogle && (
          <button
            type="button"
            data-testid="toggle-map-renderer-btn"
            onClick={() => setPreferGoogleLiveForTracking(true)}
            className="absolute bottom-[78px] end-3 z-30 min-h-[34px] px-3 rounded-xl bg-white/95 hover:bg-white border border-[#D8D0BC] shadow-sm text-[11px] font-bold text-[#072E33] inline-flex items-center gap-1.5 transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-[#0E6B6D]" />
            <span>{isAr ? 'خريطة Google' : 'Google Map'}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative w-full h-full min-h-[380px] lg:min-h-[540px] rounded-2xl overflow-hidden border border-[#C7D8D6] bg-[#EAE5D8] shadow-sm"
    >
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={CAIRO_CENTER}
        defaultZoom={12}
        gestureHandling="greedy"
        mapTypeId={mapTypeId}
        disableDefaultUI={true}
        zoomControl={true}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%', minHeight: '380px' }}
      >
        <MapSceneController
          pickup={pickup}
          destination={destination}
          pickupCoords={pickupCoords}
          destCoords={destCoords}
          hasActiveRoute={hasActiveRoute}
          stage={stage}
          activeTier={activeTier}
          markerConfig={markerConfig}
          isAr={isAr}
          captains={captains}
          showTraffic={showTraffic}
          pickMode={pickMode}
          onPickLocation={onPickLocation}
          onRouteComputed={onRouteComputed}
          onRouteError={handleRouteError}
        />
      </GoogleMap>

      {/* Top Map Controls: Map Type, Live Traffic & Interactive Route Switcher */}
      <div className="absolute top-3 start-3 z-20 flex flex-wrap items-center gap-2">
        {isActiveTripTracking && (
          <button
            type="button"
            data-testid="toggle-map-renderer-btn"
            onClick={() => setPreferGoogleLiveForTracking(false)}
            className="min-h-[36px] px-3 rounded-xl bg-[#072E33] hover:bg-[#0D464D] border border-[#072E33] shadow-sm text-xs font-bold text-[#FBBF24] inline-flex items-center gap-1.5"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>{isAr ? 'تتبع المسار التفاعلي' : 'Interactive Tracker'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            setMapTypeId((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'))
          }
          aria-pressed={mapTypeId === 'hybrid'}
          className="min-h-[36px] px-3 rounded-xl bg-white/95 hover:bg-white border border-[#D4E0DE] shadow-sm text-xs font-semibold text-[#072E33] inline-flex items-center gap-1.5"
        >
          <Layers className="w-3.5 h-3.5 text-[#0E6B6D]" />
          <span>
            {mapTypeId === 'hybrid'
              ? isAr
                ? 'خريطة الشوارع'
                : 'Map View'
              : isAr
              ? 'قمر صناعي'
              : 'Satellite'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowTraffic((prev) => !prev)}
          aria-pressed={showTraffic}
          className={`min-h-[36px] px-3 rounded-xl border shadow-sm text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            showTraffic
              ? 'bg-[#072E33] border-[#072E33] text-[#FBBF24]'
              : 'bg-white/95 hover:bg-white border-[#D4E0DE] text-[#072E33]'
          }`}
        >
          <TrafficCone className="w-3.5 h-3.5" />
          <span>{isAr ? 'حركة المرور' : 'Traffic'}</span>
        </button>
      </div>

      {/* Pick-on-Map Active Instruction Banner */}
      {pickMode && (
        <div className="absolute top-14 inset-x-3 z-20 rounded-xl bg-[#072E33]/95 text-white px-3.5 py-2 text-xs font-semibold flex items-center gap-2 shadow-md">
          <MapPin className="w-4 h-4 text-[#FBBF24] shrink-0" />
          <span>
            {pickMode === 'pickup'
              ? isAr
                ? 'اضغط على أي مكان في الخريطة لتحديد نقطة الانطلاق'
                : 'Click anywhere on the map to set Pickup location'
              : isAr
              ? 'اضغط على أي مكان في الخريطة لتحديد وجهة الوصول'
              : 'Click anywhere on the map to set Destination'}
          </span>
        </div>
      )}

      {/* Route Error Notice (if any) */}
      {routeError && (
        <div className="absolute top-14 inset-x-3 z-20 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2 text-xs font-medium shadow-sm">
          {routeError}
        </div>
      )}

      {/* Bottom Route Overlay */}
      {hasActiveRoute && (
        <div className="absolute bottom-7 left-3 right-14 z-20 bg-white/95 backdrop-blur-sm border border-[#D4E0DE] rounded-xl px-3.5 py-2.5 flex flex-col gap-1 text-xs shadow-md">
          <div className="flex items-center gap-2 text-[#072E33]">
            <MapPin className="w-3.5 h-3.5 text-[#0E6B6D] shrink-0" />
            <span className="font-semibold truncate">{pickup}</span>
          </div>
          <div className="flex items-center gap-2 text-[#476467]">
            <Navigation className="w-3.5 h-3.5 text-[#F5820D] shrink-0" />
            <span className="truncate">{destination}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export const GoogleRouteMap: React.FC<GoogleRouteMapProps> = (props) => {
  const {
    hasApiKey,
    pickup,
    destination,
    hasActiveRoute,
    stage,
    rideId,
    estimate,
    activeTier = 'flash',
    markerConfig = DEFAULT_VEHICLE_MARKER_CONFIG,
    isAr,
    onTelemetryChange,
    onDriverArrived,
    onTripReachedDestination,
    ...rest
  } = props;

  if (!hasApiKey) {
    const activeCategory = getVehicleCategoryForTier(activeTier);
    const activeStyle = resolveVehicleMarkerStyle(activeTier, markerConfig);
    return (
      <InteractiveRouteMap
        pickup={pickup}
        destination={destination}
        hasActiveRoute={hasActiveRoute}
        stage={stage}
        rideId={rideId}
        estimate={estimate}
        isAr={isAr}
        activeCategory={activeCategory}
        markerStyle={activeStyle}
        onTelemetryChange={onTelemetryChange}
        onDriverArrived={onDriverArrived}
        onTripReachedDestination={onTripReachedDestination}
      />
    );
  }

  return (
    <GoogleRouteMapLive
      pickup={pickup}
      destination={destination}
      hasActiveRoute={hasActiveRoute}
      stage={stage}
      rideId={rideId}
      estimate={estimate}
      activeTier={activeTier}
      markerConfig={markerConfig}
      isAr={isAr}
      onTelemetryChange={onTelemetryChange}
      onDriverArrived={onDriverArrived}
      onTripReachedDestination={onTripReachedDestination}
      {...rest}
    />
  );
};
