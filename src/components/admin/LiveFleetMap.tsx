import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Car,
  Compass,
  MapPin,
  Navigation,
  Radio,
  RefreshCw,
  Star,
} from 'lucide-react';
import { FleetVehicleStatus, type FleetVehiclePin } from '../../types.ts';
import { fleetApi, resolveSocketEndpointUrl } from '../../services/api.ts';
import { platformApi } from '../../services/platformApi.ts';

export interface LiveFleetMapProps {
  /** Optional externally synced active driver count */
  onFleetSummaryChange?: (onlineCount: number) => void;
}

type FleetFilter = 'ALL' | FleetVehicleStatus;

const STATUS_META: Record<
  FleetVehicleStatus,
  { label: string; textClass: string; fillHex: string; ringHex: string }
> = {
  [FleetVehicleStatus.AVAILABLE]: {
    label: 'متاح للطلبات',
    textClass: 'text-emerald-400',
    fillHex: '#10b981',
    ringHex: 'rgba(16, 185, 129, 0.28)',
  },
  [FleetVehicleStatus.ON_TRIP]: {
    label: 'في رحلة حالية',
    textClass: 'text-sky-400',
    fillHex: '#38bdf8',
    ringHex: 'rgba(56, 189, 248, 0.28)',
  },
  [FleetVehicleStatus.EN_ROUTE_PICKUP]: {
    label: 'في الطريق للعميل',
    textClass: 'text-amber-400',
    fillHex: '#fbbf24',
    ringHex: 'rgba(251, 191, 36, 0.28)',
  },
  [FleetVehicleStatus.SURGE_ZONE]: {
    label: 'منطقة ذروة',
    textClass: 'text-orange-400',
    fillHex: '#fb923c',
    ringHex: 'rgba(251, 146, 60, 0.28)',
  },
  [FleetVehicleStatus.OFFLINE]: {
    label: 'غير متصل',
    textClass: 'text-zinc-500',
    fillHex: '#52525b',
    ringHex: 'rgba(82, 82, 91, 0.2)',
  },
};

export const LiveFleetMap: React.FC<LiveFleetMapProps> = ({
  onFleetSummaryChange,
}) => {
  const [vehicles, setVehicles] = useState<FleetVehiclePin[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState<'api' | 'ws' | 'fallback'>('fallback');
  const [wsConnected, setWsConnected] = useState(false);
  const [statusFilter, setStatusFilter] = useState<FleetFilter>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refreshLockRef = useRef(false);

  const wsUrl = useMemo(() => resolveSocketEndpointUrl('/ws/fleet'), []);

  const applyVehiclesUpdate = (list: FleetVehiclePin[], source: 'api' | 'ws' | 'fallback') => {
    setVehicles(list);
    setDataSource(source);
    setSelectedId((prev) =>
      prev && list.some((v) => v.id === prev) ? prev : list[0]?.id ?? null
    );
    const online = list.filter((v) => v.status !== FleetVehicleStatus.OFFLINE).length;
    onFleetSummaryChange?.(online);
  };

  const loadFleet = async () => {
    if (refreshLockRef.current) return;
    refreshLockRef.current = true;
    setIsRefreshing(true);
    try {
      const liveRes = await platformApi.getLiveFleet();
      if (liveRes.ok && Array.isArray(liveRes.data) && liveRes.data.length > 0) {
        applyVehiclesUpdate(liveRes.data, 'api');
      } else {
        const response = await fleetApi.getLiveVehicles();
        applyVehiclesUpdate(response.data, response.source);
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      refreshLockRef.current = false;
    }
  };

  useEffect(() => {
    void loadFleet();
  }, []);

  // Live WebSocket stream for Cairo fleet coordinates & bearings (/ws/fleet)
  useEffect(() => {
    if (typeof WebSocket === 'undefined') return;
    let closed = false;
    let reconnectTimer: number | null = null;
    let ws: WebSocket | null = null;

    const connect = () => {
      if (closed) return;
      try {
        ws = new WebSocket(wsUrl);
      } catch {
        return;
      }

      ws.onopen = () => {
        if (!closed) setWsConnected(true);
      };

      ws.onmessage = (event) => {
        if (closed) return;
        try {
          const msg = JSON.parse(String(event.data)) as Record<string, unknown>;
          if (
            (msg.type === 'fleet:snapshot' || msg.type === 'fleet:tick') &&
            Array.isArray(msg.vehicles)
          ) {
            applyVehiclesUpdate(msg.vehicles as FleetVehiclePin[], 'ws');
            setLoading(false);
          } else if (msg.type === 'fleet:update' && msg.vehicle) {
            const updated = msg.vehicle as FleetVehiclePin;
            setVehicles((prev) => {
              const exists = prev.some((v) => v.id === updated.id);
              const next = exists
                ? prev.map((v) => (v.id === updated.id ? updated : v))
                : [updated, ...prev];
              const online = next.filter((v) => v.status !== FleetVehicleStatus.OFFLINE).length;
              onFleetSummaryChange?.(online);
              return next;
            });
            setDataSource('ws');
          }
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onclose = () => {
        if (closed) return;
        setWsConnected(false);
        reconnectTimer = window.setTimeout(connect, 3000);
      };
    };

    connect();
    return () => {
      closed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        ws.close();
      }
    };
  }, [wsUrl]);

  const filteredVehicles = useMemo(() => {
    if (statusFilter === 'ALL') return vehicles;
    return vehicles.filter((v) => v.status === statusFilter);
  }, [vehicles, statusFilter]);

  const selectedVehicle = useMemo(() => {
    return (
      filteredVehicles.find((v) => v.id === selectedId) ??
      filteredVehicles[0] ??
      null
    );
  }, [filteredVehicles, selectedId]);

  const counts = useMemo(() => {
    let available = 0;
    let onTrip = 0;
    let enRoute = 0;
    let surge = 0;
    for (const v of vehicles) {
      if (v.status === FleetVehicleStatus.AVAILABLE) available += 1;
      else if (v.status === FleetVehicleStatus.ON_TRIP) onTrip += 1;
      else if (v.status === FleetVehicleStatus.EN_ROUTE_PICKUP) enRoute += 1;
      else if (v.status === FleetVehicleStatus.SURGE_ZONE) surge += 1;
    }
    return { available, onTrip, enRoute, surge };
  }, [vehicles]);

  return (
    <div className="space-y-5" data-testid="admin-tab-fleet">
      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="تصفية حالة مركبات الأسطول"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800"
        >
          {(
            [
              { id: 'ALL', label: `الكل (${vehicles.length})` },
              {
                id: FleetVehicleStatus.AVAILABLE,
                label: `متاح (${counts.available})`,
              },
              {
                id: FleetVehicleStatus.ON_TRIP,
                label: `في رحلة (${counts.onTrip})`,
              },
              {
                id: FleetVehicleStatus.EN_ROUTE_PICKUP,
                label: `للعميل (${counts.enRoute})`,
              },
              {
                id: FleetVehicleStatus.SURGE_ZONE,
                label: `ذروة (${counts.surge})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              data-testid={`fleet-filter-${tab.id}`}
              aria-selected={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-zinc-400">
          <span className="inline-flex items-center gap-1.5 font-mono-tabular" dir="ltr">
            <Radio className={`w-3.5 h-3.5 ${wsConnected ? 'text-emerald-400 animate-pulse' : 'text-zinc-500'}`} />
            {wsUrl}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {wsConnected || dataSource === 'ws'
              ? 'بث حي عبر WebSocket'
              : dataSource === 'api'
              ? 'متصل بخادم توصيلة'
              : 'محاكاة محلية'}
          </span>
          <button
            type="button"
            data-testid="fleet-refresh-btn"
            onClick={() => void loadFleet()}
            disabled={isRefreshing}
            className="min-h-[36px] px-3 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-200 font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>تحديث المواقع</span>
          </button>
        </div>
      </div>

      {/* Main Split: Fleet Radar Map + Selected Driver Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Interactive Vector Fleet Map */}
        <section className="xl:col-span-8 bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-zinc-100">
                خريطة توزيع الأسطول المباشرة
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                اضغط على أي مركبة لعرض بيانات السائق والإحداثيات والسرعة الحالية
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-zinc-400">
              <span className="text-emerald-400">● متاح</span>
              <span className="text-sky-400">● في رحلة</span>
              <span className="text-amber-400">● متجه للعميل</span>
            </div>
          </div>

          <div className="relative rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden aspect-[16/9]">
            {loading ? (
              <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500">
                جارٍ تحميل إحداثيات الأسطول...
              </div>
            ) : (
              <svg
                viewBox="0 0 800 450"
                className="w-full h-full block"
                role="img"
                aria-label="خريطة توزيع مركبات توصيلة"
                data-testid="live-fleet-map-svg"
              >
                <defs>
                  <pattern
                    id="fleetGrid"
                    width="40"
                    height="40"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke="#18181b"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect width="800" height="450" fill="url(#fleetGrid)" />

                {/* Major Highway Corridors */}
                <path
                  d="M 40 120 Q 260 95 450 185 T 770 155"
                  fill="none"
                  stroke="#27272a"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path
                  d="M 110 410 Q 290 280 460 220 T 720 65"
                  fill="none"
                  stroke="#27272a"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M 160 40 C 210 190 360 310 640 390"
                  fill="none"
                  stroke="#27272a"
                  strokeWidth="4"
                  strokeDasharray="6 6"
                />

                {/* Surge Heatmap Zone */}
                <circle
                  cx="195"
                  cy="320"
                  r="68"
                  fill="rgba(251, 146, 60, 0.08)"
                  stroke="rgba(251, 146, 60, 0.25)"
                  strokeDasharray="4 4"
                />

                {/* Cairo District Labels */}
                <text x="240" y="210" fill="#52525b" fontSize="11">
                  وسط البلد · التحرير
                </text>
                <text x="190" y="160" fill="#52525b" fontSize="11">
                  الزمالك
                </text>
                <text x="275" y="395" fill="#52525b" fontSize="11">
                  المعادي
                </text>
                <text x="505" y="175" fill="#52525b" fontSize="11">
                  مدينة نصر · مصر الجديدة
                </text>
                <text x="615" y="295" fill="#fb923c" fontSize="11">
                  التجمع الخامس (ذروة)
                </text>

                {/* Clickable Vehicle Markers */}
                {filteredVehicles.map((vehicle) => {
                  const cx = (vehicle.xPct / 100) * 800;
                  const cy = (vehicle.yPct / 100) * 450;
                  const meta = STATUS_META[vehicle.status];
                  const isSelected = selectedVehicle?.id === vehicle.id;

                  return (
                    <g
                      key={vehicle.id}
                      transform={`translate(${cx}, ${cy})`}
                      onClick={() => setSelectedId(vehicle.id)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`${vehicle.driverName} - ${meta.label}`}
                      data-testid={`fleet-pin-${vehicle.id}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(vehicle.id);
                        }
                      }}
                    >
                      <circle
                        r={isSelected ? 22 : 14}
                        fill={meta.ringHex}
                        stroke={isSelected ? meta.fillHex : 'transparent'}
                        strokeWidth={isSelected ? 1.5 : 0}
                      />
                      <g transform={`rotate(${vehicle.headingDeg})`}>
                        <polygon
                          points="0,-9 7,7 0,3 -7,7"
                          fill={meta.fillHex}
                          stroke="#09090b"
                          strokeWidth="1.5"
                        />
                      </g>
                      <text
                        y="24"
                        textAnchor="middle"
                        fill={isSelected ? '#f4f4f5' : '#a1a1aa'}
                        fontSize="10"
                        fontWeight={isSelected ? '700' : '500'}
                      >
                        {vehicle.driverName.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </section>

        {/* Right Inspector + Vehicle Directory */}
        <aside className="xl:col-span-4 bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-5">
          {selectedVehicle ? (
            <div className="space-y-4" data-testid="fleet-selected-inspector">
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-zinc-800">
                <div>
                  <p className="text-xs text-zinc-500">تفاصيل المركبة المحددة</p>
                  <h3 className="text-base font-bold text-zinc-50 mt-1">
                    {selectedVehicle.driverName}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {selectedVehicle.vehicleModel} ·{' '}
                    <span className="font-mono-tabular text-zinc-300">
                      {selectedVehicle.plate}
                    </span>
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    STATUS_META[selectedVehicle.status].textClass
                  }`}
                >
                  {STATUS_META[selectedVehicle.status].label}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800/80">
                  <dt className="text-zinc-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    المنطقة الحالية
                  </dt>
                  <dd className="text-zinc-200 font-semibold mt-1.5 truncate">
                    {selectedVehicle.zone}
                  </dd>
                </div>

                <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800/80">
                  <dt className="text-zinc-500 flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5" />
                    السرعة والاتجاه
                  </dt>
                  <dd className="text-zinc-200 font-semibold font-mono-tabular mt-1.5" dir="ltr">
                    {selectedVehicle.speedKmh} km/h · {selectedVehicle.headingDeg}°
                  </dd>
                </div>

                <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800/80">
                  <dt className="text-zinc-500 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    الإحداثيات (PostGIS)
                  </dt>
                  <dd className="text-zinc-300 font-mono-tabular mt-1.5" dir="ltr">
                    {selectedVehicle.lat.toFixed(4)}, {selectedVehicle.lng.toFixed(4)}
                  </dd>
                </div>

                <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800/80">
                  <dt className="text-zinc-500 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-400" />
                    التقييم والرحلة
                  </dt>
                  <dd className="text-zinc-200 font-semibold font-mono-tabular mt-1.5">
                    {selectedVehicle.rating.toFixed(2)} ★
                    {selectedVehicle.activeRideCode
                      ? ` · ${selectedVehicle.activeRideCode}`
                      : ''}
                  </dd>
                </div>
              </dl>

              <p className="text-[11px] text-zinc-500">
                آخر تحديث للإحداثيات: {selectedVehicle.lastPingLabel}
              </p>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-zinc-500">
              لا توجد مركبات مطابقة للتصفية الحالية.
            </div>
          )}

          {/* Compact Vehicle Selector List */}
          <div className="border-t border-zinc-800 pt-4 space-y-2">
            <p className="text-xs font-semibold text-zinc-400">
              المركبات النشطة ({filteredVehicles.length})
            </p>
            <div className="max-h-44 overflow-y-auto space-y-1.5">
              {filteredVehicles.map((v) => {
                const isSelected = selectedVehicle?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedId(v.id)}
                    className={`w-full px-3 py-2 rounded-lg text-right text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-zinc-800 text-zinc-50'
                        : 'bg-zinc-950/60 text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Car className="w-3.5 h-3.5 shrink-0 text-zinc-500" />
                      <span className="truncate font-medium">{v.driverName}</span>
                    </span>
                    <span className={`shrink-0 ${STATUS_META[v.status].textClass}`}>
                      {STATUS_META[v.status].label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
