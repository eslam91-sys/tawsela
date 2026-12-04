import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { Crosshair, Loader2, MapPin } from 'lucide-react';
import type { StudioLanguage } from '../../types/tawseela.ts';
import type { LatLngPoint } from '../../utils/tawseela.ts';
import {
  buildDynamicLocationBias,
  extractCountryCodeFromAddressComponents,
  type AddressComponentLike,
} from '../../utils/geolocation.ts';
import { inferCountryCodeFromCoords } from '../../utils/countries.ts';

interface PlacesAutocompleteInputProps {
  id: string;
  lang: StudioLanguage;
  value: string;
  placeholder: string;
  hasError?: boolean;
  icon: React.ReactNode;
  isPickingOnMap?: boolean;
  showGpsButton?: boolean;
  locationBiasCenter?: LatLngPoint | null;
  onChangeText: (value: string) => void;
  onSelectPlace: (address: string, coords?: LatLngPoint, countryCode?: string) => void;
  onTogglePickOnMap?: () => void;
}

export const PlacesAutocompleteInput: React.FC<PlacesAutocompleteInputProps> = ({
  id,
  lang,
  value,
  placeholder,
  hasError = false,
  icon,
  isPickingOnMap = false,
  showGpsButton = false,
  locationBiasCenter = null,
  onChangeText,
  onSelectPlace,
  onTogglePickOnMap,
}) => {
  const isAr = lang === 'ar';
  const placesLib = useMapsLibrary('places');
  const geocodingLib = useMapsLibrary('geocoding');

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldFetchRef = useRef(false);

  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    setSuggestions([]);
    setIsOpen(false);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!shouldFetchRef.current) {
      return;
    }

    const trimmed = value.trim();
    if (!placesLib || trimmed.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setIsLoading(true);
      const dynamicBias = buildDynamicLocationBias(locationBiasCenter, 50_000);
      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        // Global search: ZERO country restrictions; only soft locationBias near user's live GPS/IP
        ...(dynamicBias ? { locationBias: dynamicBias } : {}),
        language: isAr ? 'ar' : 'en',
      })
        .then((res) => {
          const list = res.suggestions ?? [];
          setSuggestions(list);
          setIsOpen(list.length > 0 && shouldFetchRef.current);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          setIsLoading(false);
          setSuggestions([]);
          if (import.meta.env.DEV) {
            console.warn('Autocomplete suggestions unavailable:', err);
          }
        });
    }, 280);

    return () => window.clearTimeout(timer);
  }, [placesLib, value, isAr, locationBiasCenter]);

  const handleChooseSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!suggestion.placePrediction) return;

    const fallbackLabel = suggestion.placePrediction.text.text;
    shouldFetchRef.current = false;

    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ['location', 'displayName', 'formattedAddress', 'addressComponents'],
      });

      const resolvedText =
        place.displayName && place.formattedAddress
          ? `${place.displayName} — ${place.formattedAddress}`
          : place.formattedAddress || place.displayName || fallbackLabel;

      const coords = place.location
        ? { lat: place.location.lat(), lng: place.location.lng() }
        : undefined;

      const countryCode =
        extractCountryCodeFromAddressComponents(
          (place as unknown as { addressComponents?: AddressComponentLike[] })
            .addressComponents
        ) ?? (coords ? inferCountryCodeFromCoords(coords) : undefined);

      onSelectPlace(resolvedText, coords, countryCode);
    } catch (err: unknown) {
      if (import.meta.env.DEV) {
        console.warn('Place details fetch failed:', err);
      }
      onSelectPlace(fallbackLabel);
    } finally {
      resetSession();
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords: LatLngPoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        let label = isAr
          ? `موقعي الحالي (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
          : `Current GPS (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`;

        let resolvedViaGeocoder = false;
        let resolvedCountryCode: string | undefined;
        if (geocodingLib?.Geocoder) {
          try {
            const geocoder = new geocodingLib.Geocoder();
            const geoRes = await geocoder.geocode({
              location: coords,
              language: isAr ? 'ar' : 'en',
            });
            const topResult = geoRes?.results?.[0];
            if (topResult?.formatted_address) {
              label = topResult.formatted_address;
              resolvedViaGeocoder = true;
            }
            resolvedCountryCode = extractCountryCodeFromAddressComponents(
              topResult?.address_components as AddressComponentLike[] | undefined
            );
          } catch (err: unknown) {
            if (import.meta.env.DEV) {
              console.warn('Reverse geocoding failed:', err);
            }
          }
        }

        if (!resolvedViaGeocoder && placesLib?.Place?.searchNearby) {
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
              console.warn('Nearby place lookup failed:', err);
            }
          }
        }

        shouldFetchRef.current = false;
        onSelectPlace(
          label,
          coords,
          resolvedCountryCode ?? inferCountryCodeFromCoords(coords)
        );
        setIsLocating(false);
        setIsOpen(false);
      },
      () => {
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex items-center gap-2 px-3.5 min-h-[50px] rounded-2xl bg-[#072F34] border transition-colors ${
          hasError
            ? 'border-red-400'
            : isPickingOnMap
            ? 'border-[#FBBF24] ring-1 ring-[#FBBF24]/50'
            : 'border-[#165960] focus-within:border-[#F5820D]'
        }`}
      >
        {icon}
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          value={value}
          onChange={(e) => {
            shouldFetchRef.current = true;
            onChangeText(e.target.value);
          }}
          onFocus={() => {
            if (suggestions.length > 0) setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setIsOpen(false);
            }
          }}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm font-medium text-[#F2F6F4] placeholder:text-[#7DA4A7] focus:outline-none min-w-0"
        />

        {isLoading && (
          <Loader2 className="w-4 h-4 text-[#9DC5C7] animate-spin shrink-0" />
        )}

        {showGpsButton && (
          <button
            type="button"
            onClick={handleUseCurrentGps}
            disabled={isLocating}
            aria-label={isAr ? 'استخدام موقعي الحالي GPS' : 'Use current GPS location'}
            title={isAr ? 'موقعي الحالي GPS' : 'Use my GPS'}
            className="min-w-[34px] min-h-[34px] rounded-xl bg-[#0B3F45] hover:bg-[#0E6B6D] text-[#A9CCCE] hover:text-white flex items-center justify-center shrink-0 transition-colors"
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Crosshair className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        {onTogglePickOnMap && (
          <button
            type="button"
            onClick={onTogglePickOnMap}
            aria-pressed={isPickingOnMap}
            aria-label={
              isAr ? 'تحديد الموقع من الخريطة' : 'Pick location on map'
            }
            title={isAr ? 'تحديد من الخريطة' : 'Pick on map'}
            className={`min-h-[34px] px-2.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors whitespace-nowrap ${
              isPickingOnMap
                ? 'bg-[#F5820D] text-[#072E33]'
                : 'bg-[#0B3F45] hover:bg-[#0E6B6D] text-[#CBE0E0]'
            }`}
          >
            <MapPin className="w-3 h-3" />
            <span className="hidden sm:inline">
              {isPickingOnMap
                ? isAr
                  ? 'انقر الخريطة'
                  : 'Tap map'
                : isAr
                ? 'من الخريطة'
                : 'Map'}
            </span>
          </button>
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-40 mt-1.5 inset-x-0 rounded-2xl bg-[#072F34] border border-[#1E6A72] shadow-2xl overflow-hidden max-h-60 overflow-y-auto divide-y divide-[#0F4950]"
        >
          {suggestions.map((suggestion, idx) => {
            const label = suggestion.placePrediction?.text.text ?? '';
            if (!label) return null;
            return (
              <li key={`${label}-${idx}`} role="option" aria-selected={false}>
                <button
                  type="button"
                  onClick={() => void handleChooseSuggestion(suggestion)}
                  className="w-full text-start px-3.5 py-2.5 hover:bg-[#0E6B6D] text-xs text-[#F2F6F4] flex items-center gap-2.5 transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#F5820D] shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
