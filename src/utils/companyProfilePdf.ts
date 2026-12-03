import { jsPDF } from 'jspdf';
import type { CompanyBranch, CompanyInfoConfig, StudioLanguage } from '../types/tawseela.ts';

export const COMPANY_PDF_PAGE_WIDTH_PX = 1654; // ISO A4 @ 200 DPI
export const COMPANY_PDF_PAGE_HEIGHT_PX = 2339; // ISO A4 @ 200 DPI

export interface CompanyPdfBrandPalette {
  deepPetrol: string;
  petrolMid: string;
  primaryTeal: string;
  brightCyan: string;
  boltYellow: string;
  boltAmber: string;
  boltOrange: string;
  pageBgTop: string;
  pageBgMid: string;
  pageBgBottom: string;
  surfaceWhite: string;
  surfaceTint: string;
  borderHairline: string;
  borderStrong: string;
  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
}

export function getCompanyPdfBrandPalette(): CompanyPdfBrandPalette {
  return {
    deepPetrol: '#072F34',
    petrolMid: '#0C474E',
    primaryTeal: '#0E6B6D',
    brightCyan: '#26EEF7',
    boltYellow: '#FFE44D',
    boltAmber: '#FFC014',
    boltOrange: '#F5820D',
    pageBgTop: '#EDF6F5',
    pageBgMid: '#F8FCFB',
    pageBgBottom: '#EAF4F3',
    surfaceWhite: '#FFFFFF',
    surfaceTint: '#EAF4F4',
    borderHairline: '#D4E6E5',
    borderStrong: '#BBD6D5',
    inkPrimary: '#0B2226',
    inkSecondary: '#2C474B',
    inkMuted: '#5C777B',
  };
}

export function buildCompanyPdfFilename(info: CompanyInfoConfig): string {
  const safeCr = (info.commercialRegister || 'tawseela')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `company-profile-${safeCr || 'official'}.pdf`;
}

export interface CompanyPdfMetadata {
  title: string;
  subject: string;
  author: string;
  creator: string;
  keywords: string;
}

export function buildCompanyPdfMetadata(
  info: CompanyInfoConfig,
  lang: StudioLanguage
): CompanyPdfMetadata {
  const isAr = lang === 'ar';
  return {
    title: isAr
      ? `الملف الرسمي للشركة — ${info.brandNameAr}`
      : `Official Corporate Profile — ${info.brandNameEn}`,
    subject: isAr ? info.legalNameAr : info.legalNameEn,
    author: info.brandNameEn || 'Tawseela',
    creator: 'Tawseela Management System',
    keywords: `Tawseela, ${info.commercialRegister}, ${info.taxCardNumber}, ${info.licenseNumber}`,
  };
}

export interface CompanyPdfContentModel {
  isAr: boolean;
  documentBadge: string;
  brandTitle: string;
  legalPrimary: string;
  legalSecondary: string;
  tagline: string;
  issueDateLabel: string;
  facts: Array<{
    label: string;
    value: string;
    subtext: string;
    accentColor: string;
    isLtrValue: boolean;
    isLtrSubtext: boolean;
  }>;
  aboutHeading: string;
  aboutBody: string;
  credentials: Array<{
    label: string;
    value: string;
    isLtr: boolean;
  }>;
  contactHeading: string;
  contacts: Array<{
    label: string;
    value: string;
    isLtr: boolean;
  }>;
  visionHeading: string;
  visionBody: string;
  missionHeading: string;
  missionBody: string;
  branchesHeading: string;
  branchesSubtitle: string;
  branchColumns: [string, string, string, string];
  branches: CompanyBranch[];
  footerLeft: string;
  footerRightBase: string;
}

export function buildCompanyPdfContentModel(
  info: CompanyInfoConfig,
  lang: StudioLanguage
): CompanyPdfContentModel {
  const isAr = lang === 'ar';
  const palette = getCompanyPdfBrandPalette();

  return {
    isAr,
    documentBadge: isAr
      ? 'الملف التعريفي الرسمي المعتمد · OFFICIAL CORPORATE PROFILE'
      : 'OFFICIAL CORPORATE PROFILE · VERIFIED ENTITY',
    brandTitle: isAr
      ? `شركة ${info.brandNameAr} — ${info.brandNameEn}`
      : `${info.brandNameEn} — ${info.brandNameAr}`,
    legalPrimary: isAr ? info.legalNameAr : info.legalNameEn,
    legalSecondary: isAr ? info.legalNameEn : info.legalNameAr,
    tagline: isAr ? info.taglineAr : info.taglineEn,
    issueDateLabel: isAr
      ? `آخر تحديث: ${info.updatedAt}  |  تأسست عام ${info.foundedYear}`
      : `Updated: ${info.updatedAt}  |  Established ${info.foundedYear}`,
    facts: [
      {
        label: isAr ? 'السجل التجاري' : 'Commercial Register',
        value: info.commercialRegister,
        subtext: isAr ? 'كيان قانوني مسجل' : 'Verified Legal Entity',
        accentColor: palette.primaryTeal,
        isLtrValue: true,
        isLtrSubtext: false,
      },
      {
        label: isAr ? 'البطاقة الضريبية' : 'Tax Registration ID',
        value: info.taxCardNumber,
        subtext: isAr ? 'تسجيل ضريبي معتمد' : 'Active Tax Profile',
        accentColor: palette.petrolMid,
        isLtrValue: true,
        isLtrSubtext: false,
      },
      {
        label: isAr ? 'ترخيص النقل الذكي' : 'Operating License',
        value: info.licenseNumber,
        subtext: isAr ? 'ترخيص تشغيل سارٍ' : 'Active Mobility Permit',
        accentColor: palette.boltOrange,
        isLtrValue: true,
        isLtrSubtext: false,
      },
      {
        label: isAr ? 'الخط الساخن الموحد' : 'Unified Hotline',
        value: info.hotline,
        subtext: info.supportEmail,
        accentColor: palette.primaryTeal,
        isLtrValue: true,
        isLtrSubtext: true,
      },
    ],
    aboutHeading: isAr ? 'الهوية المؤسسية والنبذة التعريفية' : 'Corporate Identity & Overview',
    aboutBody: isAr ? info.aboutAr : info.aboutEn,
    credentials: [
      {
        label: isAr ? 'المدير التنفيذي / الممثل القانوني' : 'Chief Executive Officer',
        value: isAr ? info.ceoNameAr : info.ceoNameEn,
        isLtr: false,
      },
      {
        label: isAr ? 'سنة التأسيس والنشاط' : 'Founded & Sector',
        value: isAr
          ? `${info.foundedYear} · تقنيات النقل الذكي`
          : `${info.foundedYear} · Smart Mobility`,
        isLtr: false,
      },
      {
        label: isAr ? 'عدد المقرات والفروع' : 'Active Branches',
        value: isAr
          ? `${info.branches.length} مقرات تشغيلية معتمدة`
          : `${info.branches.length} Active Operational Hubs`,
        isLtr: false,
      },
      {
        label: isAr ? 'حالة التوثيق' : 'Verification Status',
        value: isAr ? 'معتمد وسارٍ رسمياً' : 'Officially Verified & Active',
        isLtr: false,
      },
    ],
    contactHeading: isAr ? 'المقر الرئيسي وقنوات التواصل' : 'Headquarters & Channels',
    contacts: [
      {
        label: isAr ? 'عنوان المقر الرئيسي' : 'Headquarters Address',
        value: isAr ? info.headquartersAr : info.headquartersEn,
        isLtr: false,
      },
      {
        label: isAr ? 'الخط الساخن وخدمة العملاء' : 'Unified Hotline',
        value: info.hotline,
        isLtr: true,
      },
      {
        label: isAr ? 'البريد الإلكتروني الرسمي' : 'Official Email',
        value: info.supportEmail,
        isLtr: true,
      },
      {
        label: isAr ? 'الموقع الإلكتروني' : 'Official Website',
        value: info.website,
        isLtr: true,
      },
      {
        label: isAr ? 'ساعات العمل الرسمية' : 'Operating Hours',
        value: isAr ? info.workingHoursAr : info.workingHoursEn,
        isLtr: false,
      },
    ],
    visionHeading: isAr ? '01. الرؤية المؤسسية' : '01. Corporate Vision',
    visionBody: isAr ? info.visionAr : info.visionEn,
    missionHeading: isAr ? '02. الرسالة والقيم التشغيلية' : '02. Mission & Standards',
    missionBody: isAr ? info.missionAr : info.missionEn,
    branchesHeading: isAr ? 'الفروع ومراكز التشغيل الإقليمية' : 'Branches & Regional Hubs',
    branchesSubtitle: isAr
      ? 'مقرات الشركة المعتمدة وبيانات مديري الفروع للتواصل الإداري والميداني.'
      : 'Registered regional offices, managers, and direct phone numbers.',
    branchColumns: isAr
      ? ['الفرع / المقر', 'المدينة والعنوان', 'مدير الفرع', 'الهاتف المباشر']
      : ['Branch / Hub', 'City & Address', 'Manager', 'Direct Phone'],
    branches: info.branches,
    footerLeft: isAr
      ? `${info.legalNameAr} · وثيقة رسمية صادرة من نظام إدارة ${info.brandNameAr}`
      : `${info.legalNameEn} · Official Corporate Dossier`,
    footerRightBase: info.website,
  };
}

/**
 * Pure word-wrapping helper usable in both unit tests and Canvas2D rendering.
 */
export function wrapCanvasTextLines(
  text: string,
  maxWidth: number,
  measureWidth: (candidate: string) => number,
  maxLines = 6
): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const words = normalized.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureWidth(candidate) <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) {
        break;
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (current && lines.length === maxLines) {
    const lastIdx = lines.length - 1;
    let truncated = `${lines[lastIdx]}…`;
    while (measureWidth(truncated) > maxWidth && truncated.length > 4) {
      truncated = `${truncated.slice(0, -2)}…`;
    }
    lines[lastIdx] = truncated;
  }

  return lines;
}

// ---------------------------------------------------------------------------
// Canvas Drawing Helpers (Browser Runtime)
// ---------------------------------------------------------------------------

function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawTawseelaBoltPath(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  scale: number
) {
  const pts: Array<[number, number]> = [
    [174, 8],
    [150, 48],
    [168, 48],
    [147, 89],
    [188, 41],
    [169, 41],
    [192, 8],
  ];
  ctx.beginPath();
  pts.forEach(([px, py], idx) => {
    const sx = originX + px * scale;
    const sy = originY + py * scale;
    if (idx === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  });
  ctx.closePath();
}

/**
 * Draws the official TawV⚡eela brand logo directly with exact brand gradients.
 */
function drawTawseelaBrandLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  ctx.save();
  ctx.direction = 'ltr';

  // Refined dark-glass crest card behind the logo
  fillRoundedRect(ctx, x, y, width, height, 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(38, 238, 247, 0.28)';
  ctx.stroke();

  // Map viewBox 360x96 cleanly inside the emblem box
  const innerPadX = 28;
  const innerPadY = 18;
  const availW = width - innerPadX * 2;
  const availH = height - innerPadY * 2;
  const scale = Math.min(availW / 360, availH / 96);
  const logoW = 360 * scale;
  const logoH = 96 * scale;
  const ox = x + (width - logoW) / 2;
  const oy = y + (height - logoH) / 2;

  const fontSize = Math.round(54 * scale);
  ctx.font = `800 ${fontSize}px "Outfit", "Plus Jakarta Sans", sans-serif`;
  ctx.textBaseline = 'alphabetic';

  // "TawV" with brand cyan-teal gradient
  const tealGrad = ctx.createLinearGradient(ox, oy, ox + 160 * scale, oy);
  tealGrad.addColorStop(0, '#26EEF7');
  tealGrad.addColorStop(1, '#0FC4CE');
  ctx.fillStyle = tealGrad;
  ctx.textAlign = 'right';
  ctx.fillText('TawV', ox + 156 * scale, oy + 64 * scale);

  // Lightning bolt with brand gold-amber-orange gradient
  const boltGrad = ctx.createLinearGradient(ox, oy + 8 * scale, ox, oy + 89 * scale);
  boltGrad.addColorStop(0, '#FFE44D');
  boltGrad.addColorStop(0.55, '#FFC014');
  boltGrad.addColorStop(1, '#F5820D');
  drawTawseelaBoltPath(ctx, ox, oy, scale);
  ctx.fillStyle = boltGrad;
  ctx.fill();

  // "eela" with brand warm amber-orange gradient
  const orangeGrad = ctx.createLinearGradient(ox + 185 * scale, oy, ox + 350 * scale, oy);
  orangeGrad.addColorStop(0, '#FFA81A');
  orangeGrad.addColorStop(0.45, '#FF8808');
  orangeGrad.addColorStop(1, '#F96D08');
  ctx.fillStyle = orangeGrad;
  ctx.textAlign = 'left';
  ctx.fillText('eela', ox + 185 * scale, oy + 64 * scale);

  ctx.restore();
}

function drawBrandedPageBackdrop(
  ctx: CanvasRenderingContext2D,
  palette: CompanyPdfBrandPalette,
  w: number,
  h: number
) {
  // Subtle cool-teal branded paper background gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, palette.pageBgTop);
  bg.addColorStop(0.45, palette.pageBgMid);
  bg.addColorStop(1, palette.pageBgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft geometric route rings in background (very subtle, 5% alpha)
  ctx.save();
  ctx.strokeStyle = 'rgba(14, 107, 109, 0.055)';
  ctx.lineWidth = 2;
  [360, 520, 680].forEach((r) => {
    ctx.beginPath();
    ctx.arc(w - 110, 480, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  [280, 430].forEach((r) => {
    ctx.beginPath();
    ctx.arc(140, h - 220, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Subtle centered Tawseela lightning watermark
  ctx.save();
  ctx.globalAlpha = 0.035;
  ctx.fillStyle = palette.primaryTeal;
  const wmScale = 6.2;
  const wmOriginX = w / 2 - 169 * wmScale;
  const wmOriginY = h / 2 - 48 * wmScale + 120;
  drawTawseelaBoltPath(ctx, wmOriginX, wmOriginY, wmScale);
  ctx.fill();
  ctx.restore();

  // Outer editorial hairline frame
  ctx.strokeStyle = 'rgba(14, 107, 109, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.restore();
}

function drawBrandedHeroBanner(
  ctx: CanvasRenderingContext2D,
  model: CompanyPdfContentModel,
  palette: CompanyPdfBrandPalette,
  w: number
): number {
  const bannerH = 382;
  const padX = 76;

  // Deep Tawseela Petrol Teal header gradient
  const grad = ctx.createLinearGradient(0, 0, w, bannerH);
  grad.addColorStop(0, '#052226');
  grad.addColorStop(0.55, palette.deepPetrol);
  grad.addColorStop(1, '#0D4E55');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, bannerH);

  // Architectural diagonal luminous glow accents inside header
  ctx.save();
  const glowLeft = ctx.createRadialGradient(220, 90, 10, 220, 90, 420);
  glowLeft.addColorStop(0, 'rgba(38, 238, 247, 0.14)');
  glowLeft.addColorStop(1, 'rgba(38, 238, 247, 0)');
  ctx.fillStyle = glowLeft;
  ctx.fillRect(0, 0, w, bannerH);

  const glowRight = ctx.createRadialGradient(w - 180, bannerH - 40, 10, w - 180, bannerH - 40, 360);
  glowRight.addColorStop(0, 'rgba(245, 130, 13, 0.13)');
  glowRight.addColorStop(1, 'rgba(245, 130, 13, 0)');
  ctx.fillStyle = glowRight;
  ctx.fillRect(0, 0, w, bannerH);

  // Subtle decorative route grid curves in header
  ctx.strokeStyle = 'rgba(38, 238, 247, 0.08)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, bannerH - 64);
  ctx.bezierCurveTo(w * 0.3, bannerH - 170, w * 0.68, bannerH + 20, w, bannerH - 110);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, bannerH - 30);
  ctx.bezierCurveTo(w * 0.35, bannerH - 125, w * 0.72, bannerH + 35, w, bannerH - 72);
  ctx.stroke();
  ctx.restore();

  // Signature brand gradient accent ribbon at bottom of header
  const ribbonGrad = ctx.createLinearGradient(0, bannerH - 7, w, bannerH - 7);
  ribbonGrad.addColorStop(0, palette.brightCyan);
  ribbonGrad.addColorStop(0.5, palette.boltAmber);
  ribbonGrad.addColorStop(1, palette.boltOrange);
  ctx.fillStyle = ribbonGrad;
  ctx.fillRect(0, bannerH - 7, w, 7);

  // Place Official TawV⚡eela Brand Logo
  const logoBoxW = 360;
  const logoBoxH = 122;
  const logoX = model.isAr ? padX : w - padX - logoBoxW;
  const logoY = 66;
  drawTawseelaBrandLogo(ctx, logoX, logoY, logoBoxW, logoBoxH);

  // Small official emblem caption underneath logo box
  ctx.save();
  ctx.direction = model.isAr ? 'rtl' : 'ltr';
  ctx.font = '600 17px "Cairo", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(242, 246, 244, 0.72)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(
    model.isAr ? 'الهوية الرسمية المعتمدة' : 'Verified Brand Identity',
    logoX + logoBoxW / 2,
    logoY + logoBoxH + 14
  );
  ctx.restore();

  // Primary Company Name & Identity Text Block
  const textAnchorX = model.isAr ? w - padX : padX;
  const textMaxW = w - padX * 2 - logoBoxW - 56;
  const align: CanvasTextAlign = model.isAr ? 'right' : 'left';

  ctx.save();
  ctx.direction = model.isAr ? 'rtl' : 'ltr';
  ctx.textAlign = align;
  ctx.textBaseline = 'top';

  // Badge eyebrow
  ctx.font = '700 18px "Cairo", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.boltYellow;
  ctx.fillText(model.documentBadge, textAnchorX, 58);

  // Hero Company Brand Name
  ctx.font = '800 50px "Cairo", "Outfit", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  const titleLines = wrapCanvasTextLines(
    model.brandTitle,
    textMaxW,
    (s) => ctx.measureText(s).width,
    2
  );
  let cursorY = 98;
  for (const line of titleLines) {
    ctx.fillText(line, textAnchorX, cursorY);
    cursorY += 64;
  }

  // Legal Entity Name Primary
  ctx.font = '700 25px "Cairo", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#8CF2F6';
  ctx.fillText(model.legalPrimary, textAnchorX, cursorY + 4);
  cursorY += 40;

  // Legal Entity Name Secondary (Latin / Opposite Language)
  ctx.save();
  ctx.direction = model.isAr ? 'ltr' : 'rtl';
  ctx.textAlign = align;
  ctx.font = '600 19px "Plus Jakarta Sans", "Cairo", sans-serif';
  ctx.fillStyle = 'rgba(242, 246, 244, 0.72)';
  ctx.fillText(model.legalSecondary, textAnchorX, cursorY + 2);
  ctx.restore();
  cursorY += 36;

  // Tagline
  ctx.font = '500 20px "Cairo", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(242, 246, 244, 0.88)';
  const taglineLines = wrapCanvasTextLines(
    model.tagline,
    textMaxW,
    (s) => ctx.measureText(s).width,
    2
  );
  for (const line of taglineLines) {
    ctx.fillText(line, textAnchorX, cursorY + 2);
    cursorY += 30;
  }

  // Metadata strip near bottom of banner
  ctx.font = '600 17px "Cairo", "JetBrains Mono", sans-serif';
  ctx.fillStyle = 'rgba(255, 228, 77, 0.9)';
  ctx.fillText(model.issueDateLabel, textAnchorX, bannerH - 46);

  ctx.restore();

  return bannerH;
}

function drawBrandedFooter(
  ctx: CanvasRenderingContext2D,
  model: CompanyPdfContentModel,
  palette: CompanyPdfBrandPalette,
  w: number,
  h: number,
  pageNum: number,
  totalPages: number
) {
  const footerH = 92;
  const y = h - footerH;
  const padX = 76;

  ctx.save();
  ctx.fillStyle = palette.deepPetrol;
  ctx.fillRect(0, y, w, footerH);

  // Subtle amber top accent rule
  const ruleGrad = ctx.createLinearGradient(0, y, w, y);
  ruleGrad.addColorStop(0, palette.primaryTeal);
  ruleGrad.addColorStop(0.5, palette.boltOrange);
  ruleGrad.addColorStop(1, palette.brightCyan);
  ctx.fillStyle = ruleGrad;
  ctx.fillRect(0, y, w, 4);

  const pageLabel = model.isAr
    ? `صفحة ${pageNum} من ${totalPages}`
    : `Page ${pageNum} of ${totalPages}`;

  ctx.textBaseline = 'middle';
  const midY = y + footerH / 2 + 2;

  // Primary footer text
  ctx.direction = model.isAr ? 'rtl' : 'ltr';
  ctx.font = '600 18px "Cairo", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(242, 246, 244, 0.9)';
  ctx.textAlign = model.isAr ? 'right' : 'left';
  ctx.fillText(model.footerLeft, model.isAr ? w - padX : padX, midY);

  // End side: URL + page number
  ctx.font = '600 18px "JetBrains Mono", "Cairo", sans-serif';
  ctx.fillStyle = '#8CF2F6';
  ctx.textAlign = model.isAr ? 'left' : 'right';
  ctx.fillText(`${model.footerRightBase}   ·   ${pageLabel}`, model.isAr ? padX : w - padX, midY);
  ctx.restore();
}

function drawContinuationHeader(
  ctx: CanvasRenderingContext2D,
  model: CompanyPdfContentModel,
  palette: CompanyPdfBrandPalette,
  w: number
): number {
  const headerH = 152;
  const padX = 76;

  const grad = ctx.createLinearGradient(0, 0, w, headerH);
  grad.addColorStop(0, '#052226');
  grad.addColorStop(1, palette.deepPetrol);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, headerH);

  const ribbonGrad = ctx.createLinearGradient(0, headerH - 5, w, headerH - 5);
  ribbonGrad.addColorStop(0, palette.brightCyan);
  ribbonGrad.addColorStop(1, palette.boltOrange);
  ctx.fillStyle = ribbonGrad;
  ctx.fillRect(0, headerH - 5, w, 5);

  const logoW = 240;
  const logoH = 82;
  const logoX = model.isAr ? padX : w - padX - logoW;
  drawTawseelaBrandLogo(ctx, logoX, 34, logoW, logoH);

  ctx.save();
  ctx.direction = model.isAr ? 'rtl' : 'ltr';
  ctx.textAlign = model.isAr ? 'right' : 'left';
  ctx.textBaseline = 'top';
  const anchorX = model.isAr ? w - padX : padX;

  ctx.font = '800 30px "Cairo", "Outfit", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(model.brandTitle, anchorX, 36);

  ctx.font = '600 20px "Cairo", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#8CF2F6';
  ctx.fillText(
    model.isAr
      ? 'تابع — الفروع ومراكز التشغيل الإقليمية'
      : 'Continued — Branches & Regional Hubs',
    anchorX,
    84
  );
  ctx.restore();

  return headerH;
}

function drawBranchesTableCard(
  ctx: CanvasRenderingContext2D,
  model: CompanyPdfContentModel,
  palette: CompanyPdfBrandPalette,
  branches: CompanyBranch[],
  x: number,
  y: number,
  w: number,
  showSectionHeading: boolean
): number {
  const pad = 34;
  const headerHeight = showSectionHeading ? 82 : 12;
  const tableHeaderH = 54;
  const rowH = 74;
  const cardH = pad * 2 + headerHeight + tableHeaderH + Math.max(1, branches.length) * rowH;

  // White card with hairline border
  ctx.save();
  ctx.shadowColor = 'rgba(7, 47, 52, 0.06)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  fillRoundedRect(ctx, x, y, w, cardH, 20);
  ctx.fillStyle = palette.surfaceWhite;
  ctx.fill();
  ctx.restore();

  fillRoundedRect(ctx, x, y, w, cardH, 20);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = palette.borderHairline;
  ctx.stroke();

  const innerX = x + pad;
  const innerW = w - pad * 2;
  let cursorY = y + pad;

  if (showSectionHeading) {
    ctx.save();
    ctx.direction = model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = model.isAr ? 'right' : 'left';
    ctx.textBaseline = 'top';
    const hx = model.isAr ? innerX + innerW : innerX;

    ctx.font = '800 26px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkPrimary;
    ctx.fillText(model.branchesHeading, hx, cursorY);

    ctx.font = '500 18px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkMuted;
    ctx.fillText(model.branchesSubtitle, hx, cursorY + 38);
    ctx.restore();
    cursorY += headerHeight;
  } else {
    cursorY += headerHeight;
  }

  // Table header band
  fillRoundedRect(ctx, innerX, cursorY, innerW, tableHeaderH, 12);
  ctx.fillStyle = palette.deepPetrol;
  ctx.fill();

  // Column proportions: Branch 27%, City/Address 35%, Manager 19%, Phone 19%
  const colWidths = [innerW * 0.27, innerW * 0.35, innerW * 0.19, innerW * 0.19];

  const getColBounds = (colIndex: number): { left: number; width: number } => {
    if (!model.isAr) {
      let left = innerX;
      for (let i = 0; i < colIndex; i += 1) left += colWidths[i];
      return { left, width: colWidths[colIndex] };
    }
    let right = innerX + innerW;
    for (let i = 0; i < colIndex; i += 1) right -= colWidths[i];
    return { left: right - colWidths[colIndex], width: colWidths[colIndex] };
  };

  ctx.save();
  ctx.font = '700 18px "Cairo", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  const thMidY = cursorY + tableHeaderH / 2;

  model.branchColumns.forEach((colLabel, idx) => {
    const col = getColBounds(idx);
    const isPhoneCol = idx === 3;
    ctx.direction = model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = isPhoneCol
      ? model.isAr
        ? 'left'
        : 'right'
      : model.isAr
      ? 'right'
      : 'left';
    const tx =
      ctx.textAlign === 'right' ? col.left + col.width - 18 : col.left + 18;
    ctx.fillText(colLabel, tx, thMidY);
  });
  ctx.restore();

  cursorY += tableHeaderH;

  // Table rows
  branches.forEach((branch, rowIndex) => {
    const rowTop = cursorY + rowIndex * rowH;

    if (rowIndex % 2 === 1) {
      ctx.fillStyle = '#F5FAFA';
      ctx.fillRect(innerX, rowTop, innerW, rowH);
    }

    // Bottom hairline divider
    ctx.strokeStyle = palette.borderHairline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(innerX, rowTop + rowH);
    ctx.lineTo(innerX + innerW, rowTop + rowH);
    ctx.stroke();

    const branchName = model.isAr ? branch.nameAr : branch.nameEn;
    const branchCity = model.isAr ? branch.cityAr : branch.cityEn;
    const branchAddress = model.isAr ? branch.addressAr : branch.addressEn;

    // Col 0: Branch Name + HQ tag
    const c0 = getColBounds(0);
    ctx.save();
    ctx.direction = model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = model.isAr ? 'right' : 'left';
    ctx.textBaseline = 'top';
    const x0 = model.isAr ? c0.left + c0.width - 18 : c0.left + 18;
    ctx.font = '700 19px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkPrimary;
    const nameLine = wrapCanvasTextLines(
      branchName,
      c0.width - 32,
      (s) => ctx.measureText(s).width,
      1
    )[0] || branchName;
    ctx.fillText(nameLine, x0, rowTop + (branch.isHeadquarters ? 14 : 24));

    if (branch.isHeadquarters) {
      ctx.font = '700 15px "Cairo", "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = palette.primaryTeal;
      ctx.fillText(model.isAr ? '★ المقر الرئيسي' : '★ Headquarters', x0, rowTop + 44);
    }
    ctx.restore();

    // Col 1: City & Address
    const c1 = getColBounds(1);
    ctx.save();
    ctx.direction = model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = model.isAr ? 'right' : 'left';
    ctx.textBaseline = 'top';
    const x1 = model.isAr ? c1.left + c1.width - 18 : c1.left + 18;
    ctx.font = '700 17px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkPrimary;
    ctx.fillText(branchCity, x1, rowTop + 14);
    ctx.font = '500 16px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkMuted;
    const addrLine = wrapCanvasTextLines(
      branchAddress,
      c1.width - 32,
      (s) => ctx.measureText(s).width,
      1
    )[0] || branchAddress;
    ctx.fillText(addrLine, x1, rowTop + 42);
    ctx.restore();

    // Col 2: Manager
    const c2 = getColBounds(2);
    ctx.save();
    ctx.direction = model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = model.isAr ? 'right' : 'left';
    ctx.textBaseline = 'middle';
    const x2 = model.isAr ? c2.left + c2.width - 18 : c2.left + 18;
    ctx.font = '600 18px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkSecondary;
    ctx.fillText(branch.managerName, x2, rowTop + rowH / 2);
    ctx.restore();

    // Col 3: Direct Phone (always LTR number order)
    const c3 = getColBounds(3);
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = model.isAr ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    const x3 = model.isAr ? c3.left + 18 : c3.left + c3.width - 18;
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillStyle = palette.inkPrimary;
    ctx.fillText(branch.phone, x3, rowTop + rowH / 2);
    ctx.restore();
  });

  return cardH;
}

/**
 * Renders the branded Company Profile into high-DPI A4 page PNG data URLs
 * using native browser Arabic/English font shaping (Cairo + Outfit + JetBrains Mono).
 */
export async function renderCompanyProfilePdfPages(
  info: CompanyInfoConfig,
  lang: StudioLanguage
): Promise<string[]> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas PDF rendering requires a browser environment.');
  }

  // Ensure web fonts (Cairo, Outfit, JetBrains Mono) are fully loaded before drawing
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const palette = getCompanyPdfBrandPalette();
  const model = buildCompanyPdfContentModel(info, lang);
  const W = COMPANY_PDF_PAGE_WIDTH_PX;
  const H = COMPANY_PDF_PAGE_HEIGHT_PX;
  const padX = 76;
  const contentW = W - padX * 2;

  const firstPageBranches = model.branches.slice(0, 5);
  const overflowBranches = model.branches.slice(5);
  const overflowChunks: CompanyBranch[][] = [];
  for (let i = 0; i < overflowBranches.length; i += 20) {
    overflowChunks.push(overflowBranches.slice(i, i + 20));
  }
  const totalPages = 1 + overflowChunks.length;

  const pages: string[] = [];

  // ----- PAGE 1 -----
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize 2D canvas context for PDF export.');

  drawBrandedPageBackdrop(ctx, palette, W, H);
  const bannerH = drawBrandedHeroBanner(ctx, model, palette, W);

  // 1) 4-Column Corporate Registry Fact Strip
  const kpiTop = bannerH + 34;
  const kpiGap = 24;
  const kpiCardW = (contentW - kpiGap * 3) / 4;
  const kpiCardH = 164;

  model.facts.forEach((fact, idx) => {
    const colIndex = model.isAr ? 3 - idx : idx;
    const cx = padX + colIndex * (kpiCardW + kpiGap);

    ctx.save();
    ctx.shadowColor = 'rgba(7, 47, 52, 0.06)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
    fillRoundedRect(ctx, cx, kpiTop, kpiCardW, kpiCardH, 18);
    ctx.fillStyle = palette.surfaceWhite;
    ctx.fill();
    ctx.restore();

    fillRoundedRect(ctx, cx, kpiTop, kpiCardW, kpiCardH, 18);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.borderHairline;
    ctx.stroke();

    // Top color accent bar
    ctx.save();
    fillRoundedRect(ctx, cx + 18, kpiTop, kpiCardW - 36, 5, 3);
    ctx.fillStyle = fact.accentColor;
    ctx.fill();
    ctx.restore();

    const tx = model.isAr ? cx + kpiCardW - 24 : cx + 24;
    const align: CanvasTextAlign = model.isAr ? 'right' : 'left';

    // Label
    ctx.save();
    ctx.direction = model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.font = '700 17px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkMuted;
    ctx.fillText(fact.label, tx, kpiTop + 26);

    // Value (LTR-safe for codes/numbers)
    ctx.direction = fact.isLtrValue ? 'ltr' : model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = align;
    ctx.font = fact.isLtrValue
      ? '700 24px "JetBrains Mono", monospace'
      : '800 24px "Cairo", sans-serif';
    ctx.fillStyle = palette.inkPrimary;
    const valLine = wrapCanvasTextLines(
      fact.value,
      kpiCardW - 48,
      (s) => ctx.measureText(s).width,
      1
    )[0] || fact.value;
    ctx.fillText(valLine, tx, kpiTop + 66);

    // Subtext
    ctx.direction = fact.isLtrSubtext ? 'ltr' : model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = align;
    ctx.font = fact.isLtrSubtext
      ? '500 16px "JetBrains Mono", monospace'
      : '500 16px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkMuted;
    const subLine = wrapCanvasTextLines(
      fact.subtext,
      kpiCardW - 48,
      (s) => ctx.measureText(s).width,
      1
    )[0] || fact.subtext;
    ctx.fillText(subLine, tx, kpiTop + 114);
    ctx.restore();
  });

  // 2) Two-Column Executive Overview + Official Channels
  const midTop = kpiTop + kpiCardH + 34;
  const colGap = 28;
  const primaryW = Math.round(contentW * 0.59);
  const secondaryW = contentW - primaryW - colGap;
  const midH = 548;

  const primaryX = model.isAr ? padX + secondaryW + colGap : padX;
  const secondaryX = model.isAr ? padX : padX + primaryW + colGap;

  // Primary Card: Corporate Identity & About
  ctx.save();
  ctx.shadowColor = 'rgba(7, 47, 52, 0.06)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  fillRoundedRect(ctx, primaryX, midTop, primaryW, midH, 20);
  ctx.fillStyle = palette.surfaceWhite;
  ctx.fill();
  ctx.restore();

  fillRoundedRect(ctx, primaryX, midTop, primaryW, midH, 20);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.borderHairline;
  ctx.stroke();

  const pPad = 36;
  const pTextX = model.isAr ? primaryX + primaryW - pPad : primaryX + pPad;
  const pAlign: CanvasTextAlign = model.isAr ? 'right' : 'left';

  ctx.save();
  ctx.direction = model.isAr ? 'rtl' : 'ltr';
  ctx.textAlign = pAlign;
  ctx.textBaseline = 'top';

  ctx.font = '800 26px "Cairo", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.inkPrimary;
  ctx.fillText(model.aboutHeading, pTextX, midTop + pPad);

  // Thin teal rule under heading
  const ruleW = 76;
  ctx.fillStyle = palette.primaryTeal;
  ctx.fillRect(
    model.isAr ? primaryX + primaryW - pPad - ruleW : primaryX + pPad,
    midTop + pPad + 42,
    ruleW,
    4
  );

  // About body paragraph
  ctx.font = '500 21px "Cairo", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.inkSecondary;
  const aboutLines = wrapCanvasTextLines(
    model.aboutBody,
    primaryW - pPad * 2,
    (s) => ctx.measureText(s).width,
    5
  );
  let aboutY = midTop + pPad + 66;
  for (const line of aboutLines) {
    ctx.fillText(line, pTextX, aboutY);
    aboutY += 36;
  }

  // Divider before 2x2 Credentials Grid
  const credTop = midTop + midH - 210;
  ctx.strokeStyle = palette.borderHairline;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(primaryX + pPad, credTop);
  ctx.lineTo(primaryX + primaryW - pPad, credTop);
  ctx.stroke();

  const credColW = (primaryW - pPad * 2 - 28) / 2;
  model.credentials.forEach((cred, idx) => {
    const row = Math.floor(idx / 2);
    const col = idx % 2;
    const cx = model.isAr
      ? primaryX + primaryW - pPad - col * (credColW + 28)
      : primaryX + pPad + col * (credColW + 28);
    const cy = credTop + 22 + row * 86;

    ctx.direction = model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = pAlign;
    ctx.font = '600 16px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkMuted;
    ctx.fillText(cred.label, cx, cy);

    ctx.direction = cred.isLtr ? 'ltr' : model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = pAlign;
    ctx.font = '700 20px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkPrimary;
    const cLine = wrapCanvasTextLines(
      cred.value,
      credColW,
      (s) => ctx.measureText(s).width,
      1
    )[0] || cred.value;
    ctx.fillText(cLine, cx, cy + 28);
  });
  ctx.restore();

  // Secondary Card: Headquarters & Official Channels (Brand-tinted)
  fillRoundedRect(ctx, secondaryX, midTop, secondaryW, midH, 20);
  ctx.fillStyle = palette.surfaceTint;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = palette.borderStrong;
  ctx.stroke();

  const sPad = 32;
  const sTextX = model.isAr ? secondaryX + secondaryW - sPad : secondaryX + sPad;
  const sAlign: CanvasTextAlign = model.isAr ? 'right' : 'left';

  ctx.save();
  ctx.direction = model.isAr ? 'rtl' : 'ltr';
  ctx.textAlign = sAlign;
  ctx.textBaseline = 'top';

  ctx.font = '800 24px "Cairo", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.deepPetrol;
  ctx.fillText(model.contactHeading, sTextX, midTop + sPad);

  let contactY = midTop + sPad + 54;
  model.contacts.forEach((item, idx) => {
    if (idx > 0) {
      ctx.strokeStyle = 'rgba(14, 107, 109, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(secondaryX + sPad, contactY - 12);
      ctx.lineTo(secondaryX + secondaryW - sPad, contactY - 12);
      ctx.stroke();
    }

    ctx.direction = model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = sAlign;
    ctx.font = '700 16px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.primaryTeal;
    ctx.fillText(item.label, sTextX, contactY);

    ctx.direction = item.isLtr ? 'ltr' : model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = sAlign;
    ctx.font = item.isLtr
      ? '600 18px "JetBrains Mono", monospace'
      : '600 18px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkPrimary;
    const valLines = wrapCanvasTextLines(
      item.value,
      secondaryW - sPad * 2,
      (s) => ctx.measureText(s).width,
      2
    );
    let vy = contactY + 26;
    for (const vl of valLines) {
      ctx.fillText(vl, sTextX, vy);
      vy += 26;
    }
    contactY = vy + 22;
  });
  ctx.restore();

  // 3) Vision & Mission Editorial Row
  const vmTop = midTop + midH + 30;
  const vmW = (contentW - colGap) / 2;
  const vmH = 216;
  const vmItems = [
    {
      heading: model.visionHeading,
      body: model.visionBody,
      accent: palette.primaryTeal,
    },
    {
      heading: model.missionHeading,
      body: model.missionBody,
      accent: palette.boltOrange,
    },
  ];

  vmItems.forEach((item, idx) => {
    const colIdx = model.isAr ? 1 - idx : idx;
    const vx = padX + colIdx * (vmW + colGap);

    ctx.save();
    ctx.shadowColor = 'rgba(7, 47, 52, 0.05)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    fillRoundedRect(ctx, vx, vmTop, vmW, vmH, 18);
    ctx.fillStyle = palette.surfaceWhite;
    ctx.fill();
    ctx.restore();

    fillRoundedRect(ctx, vx, vmTop, vmW, vmH, 18);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.borderHairline;
    ctx.stroke();

    // Start-edge vertical brand accent strip
    const barX = model.isAr ? vx + vmW - 10 : vx;
    fillRoundedRect(ctx, barX, vmTop + 22, 6, vmH - 44, 3);
    ctx.fillStyle = item.accent;
    ctx.fill();

    ctx.save();
    ctx.direction = model.isAr ? 'rtl' : 'ltr';
    ctx.textAlign = model.isAr ? 'right' : 'left';
    ctx.textBaseline = 'top';
    const tx = model.isAr ? vx + vmW - 34 : vx + 34;

    ctx.font = '800 20px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = item.accent;
    ctx.fillText(item.heading, tx, vmTop + 28);

    ctx.font = '600 19px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.inkSecondary;
    const lines = wrapCanvasTextLines(
      item.body,
      vmW - 64,
      (s) => ctx.measureText(s).width,
      4
    );
    let ly = vmTop + 68;
    for (const line of lines) {
      ctx.fillText(line, tx, ly);
      ly += 33;
    }
    ctx.restore();
  });

  // 4) Branches Table on Page 1
  const branchesTop = vmTop + vmH + 30;
  drawBranchesTableCard(
    ctx,
    model,
    palette,
    firstPageBranches,
    padX,
    branchesTop,
    contentW,
    true
  );

  drawBrandedFooter(ctx, model, palette, W, H, 1, totalPages);
  pages.push(canvas.toDataURL('image/jpeg', 0.94));

  // ----- OVERFLOW PAGES (if > 5 branches) -----
  overflowChunks.forEach((chunk, chunkIdx) => {
    const pCanvas = document.createElement('canvas');
    pCanvas.width = W;
    pCanvas.height = H;
    const pCtx = pCanvas.getContext('2d');
    if (!pCtx) return;

    drawBrandedPageBackdrop(pCtx, palette, W, H);
    const miniH = drawContinuationHeader(pCtx, model, palette, W);
    drawBranchesTableCard(pCtx, model, palette, chunk, padX, miniH + 40, contentW, false);
    drawBrandedFooter(pCtx, model, palette, W, H, chunkIdx + 2, totalPages);
    pages.push(pCanvas.toDataURL('image/jpeg', 0.94));
  });

  return pages;
}

export async function generateCompanyProfilePdfBlob(
  info: CompanyInfoConfig,
  lang: StudioLanguage
): Promise<{ blob: Blob; filename: string; pageDataUrls: string[] }> {
  const pageDataUrls = await renderCompanyProfilePdfPages(info, lang);
  const metadata = buildCompanyPdfMetadata(info, lang);
  const filename = buildCompanyPdfFilename(info);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.setProperties({
    title: metadata.title,
    subject: metadata.subject,
    author: metadata.author,
    creator: metadata.creator,
    keywords: metadata.keywords,
  });

  pageDataUrls.forEach((dataUrl, idx) => {
    if (idx > 0) pdf.addPage('a4', 'portrait');
    pdf.addImage(dataUrl, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  });

  const blob = pdf.output('blob');
  return { blob, filename, pageDataUrls };
}

export async function downloadCompanyProfilePdf(
  info: CompanyInfoConfig,
  lang: StudioLanguage
): Promise<{ filename: string; pageDataUrls: string[] }> {
  const { blob, filename, pageDataUrls } = await generateCompanyProfilePdfBlob(info, lang);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { filename, pageDataUrls };
}
