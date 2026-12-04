import { jsPDF } from 'jspdf';
import type { ActiveRide, RideHistoryItem, StudioLanguage } from '../types/tawseela.ts';
import {
  formatCurrency,
  formatDistance,
  formatLocalDateTime,
  getMessages,
  normalizeIsoCurrency,
} from '../i18n/index.ts';
import type { DistanceUnit } from './countries.ts';

export interface RideInvoiceInput {
  id: string;
  code?: string;
  countryCode: string;
  pickup: string;
  destination: string;
  fareAmount: number;
  taxAmount?: number;
  currency: string;
  distanceKm: number;
  distanceUnit: DistanceUnit;
  tier: string;
  paymentMethod: string;
  driverName: string;
  vehicleModel?: string;
  vehiclePlate?: string;
  riderName?: string;
  timestamp: string;
  createdAtUtc: string;
  rating?: number;
}

export function buildRideInvoiceFilename(rideId: string): string {
  const safe = rideId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'trip';
  return `tawseela-invoice-${safe}.pdf`;
}

export function rideToInvoiceInput(
  ride: ActiveRide | RideHistoryItem,
  riderName?: string
): RideInvoiceInput {
  if ('estimate' in ride) {
    const createdAtUtc = ride.createdAtUtc || new Date().toISOString();
    return {
      id: ride.id,
      code: ride.code,
      countryCode: ride.countryCode || ride.estimate.countryCode || 'GLOBAL',
      pickup: ride.pickup,
      destination: ride.destination,
      fareAmount: ride.estimate.fareAmount,
      taxAmount: ride.estimate.taxAmount,
      currency: normalizeIsoCurrency(ride.estimate.currency),
      distanceKm: ride.estimate.distanceKm,
      distanceUnit: ride.estimate.distanceUnit || 'km',
      tier: ride.tier,
      paymentMethod: ride.paymentMethod,
      driverName: ride.driverName,
      vehicleModel: ride.vehicleModel,
      vehiclePlate: ride.vehiclePlate,
      riderName,
      timestamp: createdAtUtc,
      createdAtUtc,
      rating: ride.userRating,
    };
  }
  const createdAtUtc = ride.createdAtUtc || new Date().toISOString();
  return {
    id: ride.id,
    code: ride.code,
    countryCode: ride.countryCode || 'GLOBAL',
    pickup: ride.pickup,
    destination: ride.destination,
    fareAmount: ride.fareAmount,
    taxAmount: ride.taxAmount,
    currency: normalizeIsoCurrency(ride.currency),
    distanceKm: ride.distanceKm,
    distanceUnit: ride.distanceUnit || 'km',
    tier: ride.tier,
    paymentMethod: ride.paymentMethod,
    driverName: ride.driverName,
    vehicleModel: ride.vehicleModel,
    vehiclePlate: ride.vehiclePlate,
    riderName: riderName || ride.riderName,
    timestamp: ride.timestamp,
    createdAtUtc,
    rating: ride.rating,
  };
}

function toAsciiSafe(val: string, fallback: string): string {
  const cleaned = val.replace(/[^\x20-\x7E]/g, '').trim();
  return cleaned.length > 0 ? cleaned : fallback;
}

/**
 * Generates and downloads a branded A4 PDF multi-currency trip receipt using jsPDF.
 * Formats prices via Intl.NumberFormat in the ride's ISO 4217 currency and localizes UTC timestamps.
 */
export function downloadRideInvoicePdf(
  ride: ActiveRide | RideHistoryItem,
  lang: StudioLanguage = 'ar',
  riderName?: string,
  timeZone?: string
): string {
  const data = rideToInvoiceInput(ride, riderName);
  const filename = buildRideInvoiceFilename(data.code || data.id);
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const msgs = getMessages(lang).invoice;

  const formattedFare = formatCurrency(data.fareAmount, data.currency, lang);
  const formattedTax =
    typeof data.taxAmount === 'number' && data.taxAmount > 0
      ? formatCurrency(data.taxAmount, data.currency, lang)
      : formatCurrency(0, data.currency, lang);
  const formattedDist = formatDistance(data.distanceKm, data.distanceUnit, lang);
  const formattedLocalTime = formatLocalDateTime(data.createdAtUtc, lang, timeZone);

  const canUseCanvas =
    typeof document !== 'undefined' && typeof document.createElement === 'function';

  if (canUseCanvas) {
    const canvas = document.createElement('canvas');
    canvas.width = 1240;
    canvas.height = 1754;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      const isAr = lang === 'ar';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Header Banner
      ctx.fillStyle = '#072E33';
      ctx.fillRect(0, 0, canvas.width, 250);
      ctx.fillStyle = '#F5820D';
      ctx.fillRect(0, 240, canvas.width, 10);

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = isAr ? 'right' : 'left';
      const anchorX = isAr ? canvas.width - 80 : 80;
      const oppX = isAr ? 80 : canvas.width - 80;

      ctx.font = 'bold 50px Cairo, Arial, sans-serif';
      ctx.fillText(msgs.title, anchorX, 115);

      ctx.fillStyle = '#A8D0D2';
      ctx.font = '600 26px Cairo, Arial, sans-serif';
      ctx.fillText(msgs.subtitle, anchorX, 170);

      ctx.fillStyle = '#FBBF24';
      ctx.textAlign = isAr ? 'left' : 'right';
      ctx.font = 'bold 34px monospace';
      ctx.fillText(data.code || data.id.toUpperCase(), oppX, 125);

      ctx.fillStyle = '#DCECEB';
      ctx.font = '500 22px monospace';
      ctx.fillText(`${data.countryCode} · ${data.currency}`, oppX, 170);

      // Summary Box
      ctx.fillStyle = '#F3F8F7';
      ctx.fillRect(80, 310, canvas.width - 160, 200);
      ctx.strokeStyle = '#C9DFDC';
      ctx.lineWidth = 2;
      ctx.strokeRect(80, 310, canvas.width - 160, 200);

      ctx.textAlign = isAr ? 'right' : 'left';
      ctx.fillStyle = '#4B6B6F';
      ctx.font = '600 26px Cairo, Arial, sans-serif';
      ctx.fillText(msgs.totalPaid, anchorX - (isAr ? 30 : -30), 375);

      ctx.fillStyle = '#072E33';
      ctx.font = 'bold 58px Cairo, monospace';
      ctx.fillText(formattedFare, anchorX - (isAr ? 30 : -30), 460);

      ctx.textAlign = isAr ? 'left' : 'right';
      ctx.fillStyle = '#0E6B6D';
      ctx.font = 'bold 26px Cairo, Arial, sans-serif';
      ctx.fillText(
        `${formattedDist} · ${data.tier.toUpperCase()} · ${data.paymentMethod.toUpperCase()}`,
        oppX + (isAr ? 30 : -30),
        435
      );

      // Detail Rows
      const rows: Array<[string, string]> = [
        [msgs.tripRef, data.code || data.id],
        [msgs.country, `${data.countryCode} (${data.currency})`],
        [msgs.rider, data.riderName || (isAr ? 'عميل توصيلة' : 'Tawseela Rider')],
        [msgs.captain, data.driverName],
        [
          msgs.vehicle,
          [data.vehicleModel, data.vehiclePlate].filter(Boolean).join(' · ') || 'Tawseela Sedan',
        ],
        [msgs.pickup, data.pickup],
        [msgs.destination, data.destination],
        [msgs.distance, formattedDist],
        [msgs.tax, formattedTax],
        [msgs.paymentMethod, data.paymentMethod.toUpperCase()],
        [msgs.rating, data.rating ? `${data.rating} / 5 ★` : '—'],
        [msgs.localTime, formattedLocalTime],
      ];

      let y = 575;
      for (const [label, value] of rows) {
        ctx.fillStyle = '#557579';
        ctx.textAlign = isAr ? 'right' : 'left';
        ctx.font = '600 24px Cairo, Arial, sans-serif';
        ctx.fillText(label, anchorX, y);

        ctx.fillStyle = '#072E33';
        ctx.textAlign = isAr ? 'left' : 'right';
        ctx.font = 'bold 24px Cairo, Arial, sans-serif';
        ctx.fillText(value.slice(0, 62), oppX, y);

        ctx.strokeStyle = '#E5EEEC';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(80, y + 22);
        ctx.lineTo(canvas.width - 80, y + 22);
        ctx.stroke();

        y += 80;
      }

      // Footer
      ctx.fillStyle = '#537377';
      ctx.textAlign = 'center';
      ctx.font = '500 22px Cairo, Arial, sans-serif';
      ctx.fillText(msgs.footer, canvas.width / 2, 1665);

      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 0, 0, 210, 297);
      pdf.save(filename);
      return filename;
    }
  }

  // Fallback pure-vector PDF (for tests or non-canvas environments)
  pdf.setFillColor(7, 46, 51);
  pdf.rect(0, 0, 210, 36, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(20);
  pdf.text('Tawseela - Official Trip Invoice', 16, 18);
  pdf.setFontSize(10);
  pdf.text(
    `Zone: ${data.countryCode} | Currency: ${data.currency} | Ref: ${toAsciiSafe(data.code || data.id, data.id)}`,
    16,
    28
  );

  pdf.setTextColor(7, 46, 51);
  pdf.setFontSize(13);
  pdf.text(`Total Fare: ${toAsciiSafe(formattedFare, `${data.fareAmount} ${data.currency}`)}`, 16, 54);
  pdf.setFontSize(11);
  pdf.text(
    `Distance: ${toAsciiSafe(formattedDist, `${data.distanceKm} ${data.distanceUnit}`)} | Tax: ${toAsciiSafe(formattedTax, `${data.taxAmount ?? 0} ${data.currency}`)}`,
    16,
    64
  );
  pdf.text(`Pickup: ${toAsciiSafe(data.pickup, 'Global Pickup')}`, 16, 78);
  pdf.text(`Destination: ${toAsciiSafe(data.destination, 'Global Destination')}`, 16, 88);
  pdf.text(`Captain: ${toAsciiSafe(data.driverName, 'Tawseela Captain')}`, 16, 98);
  pdf.text(`Local Time: ${toAsciiSafe(formattedLocalTime, data.createdAtUtc)}`, 16, 108);
  pdf.save(filename);
  return filename;
}
