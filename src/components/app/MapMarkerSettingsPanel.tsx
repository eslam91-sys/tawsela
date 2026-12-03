import React, { useEffect, useState } from 'react';
import { Check, MapPin, RotateCcw, Sparkles } from 'lucide-react';
import type {
  StudioLanguage,
  VehicleMarkerConfig,
  VehicleMarkerIconId,
  VehicleRideCategory,
} from '../../types/tawseela.ts';
import {
  DEFAULT_VEHICLE_MARKER_CONFIG,
  VEHICLE_MARKER_COLORS,
  VEHICLE_MARKER_PRESETS,
} from '../../utils/tawseela.ts';
import { VehicleIconGlyph, VehicleMapPin } from './VehicleMarkerIcons.tsx';

interface MapMarkerSettingsPanelProps {
  lang: StudioLanguage;
  markerConfig: VehicleMarkerConfig;
  onSaveMarkerConfig: (next: VehicleMarkerConfig) => void;
  onPreviewOnMap: () => void;
}

export const MapMarkerSettingsPanel: React.FC<MapMarkerSettingsPanelProps> = ({
  lang,
  markerConfig,
  onSaveMarkerConfig,
  onPreviewOnMap,
}) => {
  const isAr = lang === 'ar';
  const [draft, setDraft] = useState<VehicleMarkerConfig>(markerConfig);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(markerConfig);
  }, [markerConfig]);

  const handleSelectIcon = (
    category: VehicleRideCategory,
    iconId: VehicleMarkerIconId
  ) => {
    setDraft((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        iconId,
      },
    }));
  };

  const handleSelectColor = (
    category: VehicleRideCategory,
    accentColor: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        accentColor,
      },
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveMarkerConfig(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleReset = () => {
    setDraft(DEFAULT_VEHICLE_MARKER_CONFIG);
    onSaveMarkerConfig(DEFAULT_VEHICLE_MARKER_CONFIG);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const categories: Array<{
    key: VehicleRideCategory;
    title: string;
    subtitle: string;
    tiersNote: string;
  }> = [
    {
      key: 'economy',
      title: isAr ? 'الرحلات الاقتصادية' : 'Economy Rides',
      subtitle: isAr
        ? 'أيقونة Google Maps Marker لرحلات الفئة الاقتصادية اليومية.'
        : 'Google Maps Marker icon displayed for everyday economy trips.',
      tiersNote: isAr ? 'تُطبّق على فئة: اقتصادي' : 'Applies to tier: Standard',
    },
    {
      key: 'luxury',
      title: isAr ? 'الرحلات الفاخرة' : 'Luxury Rides',
      subtitle: isAr
        ? 'أيقونة Google Maps Marker للرحلات الفاخرة والتنفيذية.'
        : 'Google Maps Marker icon displayed for premium and VIP trips.',
      tiersNote: isAr
        ? 'تُطبّق على فئتي: مريح · فلاش'
        : 'Applies to tiers: Comfort · Flash',
    },
  ];

  return (
    <form
      onSubmit={handleSave}
      className="flex flex-col gap-6"
      data-testid="map-marker-settings-panel"
    >
      {/* Top Overview & Actions Bar */}
      <div className="bg-white border border-[#DCE5E3] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0E6B6D]">
            <MapPin className="w-4 h-4" />
            <span>
              {isAr
                ? 'Google Maps AdvancedMarker · تخصيص أيقونات الأسطول'
                : 'Google Maps AdvancedMarker · Fleet Icon Customization'}
            </span>
          </div>
          <h2 className="text-lg font-extrabold text-[#072E33] mt-1">
            {isAr
              ? 'أيقونات المركبات على الخريطة حسب نوع الرحلة'
              : 'Map Vehicle Markers by Ride Class'}
          </h2>
          <p className="text-xs text-[#537377] mt-1">
            {isAr
              ? 'اختر شكل ولون علامة السيارة التي تظهر على خريطة Google Maps لكل من الرحلات الاقتصادية والرحلات الفاخرة.'
              : 'Choose the vehicle icon and pin color rendered on Google Maps Markers for Economy and Luxury rides.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onPreviewOnMap}
          className="min-h-[40px] px-4 rounded-xl border border-[#0E6B6D] bg-[#F0F7F6] hover:bg-[#E1F0EE] text-xs font-bold text-[#072E33] inline-flex items-center justify-center gap-2 shrink-0"
        >
          <MapPin className="w-3.5 h-3.5 text-[#0E6B6D]" />
          <span>{isAr ? 'معاينة على الخريطة' : 'Preview on Live Map'}</span>
        </button>
      </div>

      {/* Economy & Luxury Marker Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {categories.map((cat) => {
          const currentStyle = draft[cat.key];
          return (
            <section
              key={cat.key}
              data-testid={`marker-card-${cat.key}`}
              className="bg-white border border-[#DCE5E3] rounded-2xl p-5 flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {cat.key === 'luxury' && (
                      <Sparkles className="w-4 h-4 text-[#B45309] shrink-0" />
                    )}
                    <h3 className="text-base font-extrabold text-[#072E33]">
                      {cat.title}
                    </h3>
                  </div>
                  <p className="text-xs text-[#537377] mt-1">{cat.subtitle}</p>
                  <p className="text-[11px] font-semibold text-[#0E6B6D] mt-1.5">
                    {cat.tiersNote}
                  </p>
                </div>
              </div>

              {/* Live Cartographic Google Maps Marker Preview Stage */}
              <div className="relative rounded-xl border border-[#DCE5E3] bg-[#EFECE3] p-5 flex items-center justify-center overflow-hidden min-h-[132px]">
                {/* Subtle road lines matching Google Maps aesthetic */}
                <svg
                  viewBox="0 0 360 120"
                  className="absolute inset-0 w-full h-full pointer-events-none opacity-60"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M-10 34 L370 18 M-10 86 L370 102 M72 -10 L108 130 M252 -10 L226 130"
                    stroke="#FFFFFF"
                    strokeWidth="6"
                    fill="none"
                  />
                  <path
                    d="M28 96 Q180 62 332 34"
                    stroke="#0E6B6D"
                    strokeWidth="4"
                    strokeDasharray="6 6"
                    fill="none"
                    opacity="0.65"
                  />
                </svg>

                <div className="relative z-10 flex flex-col items-center gap-1.5">
                  <VehicleMapPin
                    category={cat.key}
                    style={currentStyle}
                    isAr={isAr}
                    variant="preview"
                    testId={`marker-preview-${cat.key}`}
                  />
                </div>
              </div>

              {/* Vehicle Icon Selector Grid */}
              <div>
                <p className="text-xs font-bold text-[#476467] mb-2.5">
                  {isAr ? 'اختر أيقونة المركبة' : 'Select Vehicle Icon'}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {VEHICLE_MARKER_PRESETS.map((preset) => {
                    const selected = currentStyle.iconId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={selected}
                        data-testid={`select-icon-${cat.key}-${preset.id}`}
                        onClick={() => handleSelectIcon(cat.key, preset.id)}
                        className={`p-3 rounded-xl border text-start transition-colors flex flex-col items-center gap-1.5 ${
                          selected
                            ? 'border-[#072E33] bg-[#F0F7F6]'
                            : 'border-[#DCE5E3] bg-[#FAFBFB] hover:border-[#9EB8B5]'
                        }`}
                      >
                        <VehicleIconGlyph
                          iconId={preset.id}
                          accentColor={currentStyle.accentColor}
                          isAr={isAr}
                          className="w-20 h-12"
                        />
                        <span className="text-xs font-bold text-[#072E33] text-center leading-tight">
                          {isAr ? preset.labelAr : preset.labelEn}
                        </span>
                        <span className="text-[10px] text-[#537377] text-center leading-tight">
                          {isAr ? preset.subtitleAr : preset.subtitleEn}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Marker Pin Frame Color Selector */}
              <div>
                <p className="text-xs font-bold text-[#476467] mb-2">
                  {isAr ? 'لون إطار العلامة على الخريطة' : 'Map Marker Accent Color'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {VEHICLE_MARKER_COLORS.map((color) => {
                    const selected =
                      currentStyle.accentColor.toLowerCase() ===
                      color.hex.toLowerCase();
                    return (
                      <button
                        key={color.hex}
                        type="button"
                        aria-pressed={selected}
                        aria-label={`${isAr ? cat.title : cat.key} - ${
                          isAr ? color.labelAr : color.labelEn
                        }`}
                        data-testid={`select-color-${cat.key}-${color.hex.replace('#', '')}`}
                        onClick={() => handleSelectColor(cat.key, color.hex)}
                        className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
                          selected
                            ? 'border-[#072E33] bg-[#F0F7F6] text-[#072E33]'
                            : 'border-[#DCE5E3] bg-white text-[#537377] hover:border-[#9EB8B5]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-md border border-black/15 shrink-0 inline-flex items-center justify-center"
                          style={{ backgroundColor: color.hex }}
                        >
                          {selected && <Check className="w-3 h-3 text-white" />}
                        </span>
                        <span>{isAr ? color.labelAr : color.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Save / Reset Bar */}
      <div className="bg-white border border-[#DCE5E3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-semibold text-emerald-700 min-h-[20px] flex items-center gap-1.5">
          {savedNotice && (
            <>
              <Check className="w-4 h-4" />
              <span>
                {isAr
                  ? 'تم حفظ أيقونات المركبات وتطبيقها على خريطة Google Maps.'
                  : 'Vehicle marker icons saved and applied to Google Maps.'}
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            data-testid="reset-marker-config-btn"
            className="min-h-[42px] px-4 rounded-xl border border-[#D4E0DE] hover:border-[#0E6B6D] text-xs font-semibold text-[#476467] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'استعادة الافتراضي' : 'Reset Defaults'}</span>
          </button>

          <button
            type="submit"
            data-testid="save-marker-config-btn"
            className="min-h-[42px] px-5 rounded-xl bg-[#072E33] hover:bg-[#0D464D] text-white text-sm font-bold inline-flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>{isAr ? 'حفظ أيقونات الخريطة' : 'Save Map Markers'}</span>
          </button>
        </div>
      </div>
    </form>
  );
};
