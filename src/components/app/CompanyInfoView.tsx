import React, { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  FileText,
  Globe,
  Headphones,
  Landmark,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { CompanyBranch, CompanyInfoConfig, StudioLanguage } from '../../types/tawseela.ts';
import {
  addCompanyBranch,
  removeCompanyBranch,
  updateCompanyBranch,
  validateCompanyBranchInput,
  validateCompanyInfo,
} from '../../utils/tawseela.ts';
import {
  downloadCompanyProfilePdf,
  renderCompanyProfilePdfPages,
} from '../../utils/companyProfilePdf.ts';

interface CompanyInfoViewProps {
  lang: StudioLanguage;
  companyInfo: CompanyInfoConfig;
  mode: 'admin' | 'public';
  onSaveCompanyInfo?: (next: CompanyInfoConfig) => void;
  onContactSupport?: () => void;
  onOpenAdminEditor?: () => void;
}

export const CompanyInfoView: React.FC<CompanyInfoViewProps> = ({
  lang,
  companyInfo,
  mode,
  onSaveCompanyInfo,
  onContactSupport,
  onOpenAdminEditor,
}) => {
  const isAr = lang === 'ar';
  const isAdmin = mode === 'admin' && Boolean(onSaveCompanyInfo);

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<CompanyInfoConfig>(companyInfo);
  const [formError, setFormError] = useState<string | null>(null);
  const [branchError, setBranchError] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [pdfPreviewPages, setPdfPreviewPages] = useState<string[] | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Inline add-branch fields inside Edit mode
  const [newBranchNameAr, setNewBranchNameAr] = useState('');
  const [newBranchCityAr, setNewBranchCityAr] = useState('');
  const [newBranchAddressAr, setNewBranchAddressAr] = useState('');
  const [newBranchPhone, setNewBranchPhone] = useState('');
  const [newBranchManager, setNewBranchManager] = useState('');

  // Inline edit-branch fields inside Edit mode
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [editBranchNameAr, setEditBranchNameAr] = useState('');
  const [editBranchCityAr, setEditBranchCityAr] = useState('');
  const [editBranchAddressAr, setEditBranchAddressAr] = useState('');
  const [editBranchPhone, setEditBranchPhone] = useState('');
  const [editBranchManager, setEditBranchManager] = useState('');
  const [editBranchIsHq, setEditBranchIsHq] = useState(false);
  const [editBranchError, setEditBranchError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(companyInfo);
  }, [companyInfo]);

  useEffect(() => {
    if (!pdfPreviewPages) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPdfPreviewPages(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pdfPreviewPages]);

  const activeData = isEditing ? draft : companyInfo;

  const handleExportProfile = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    setPdfError(null);
    try {
      await downloadCompanyProfilePdf(companyInfo, lang);
    } catch {
      setPdfError(
        isAr
          ? 'تعذر إنشاء ملف PDF الرسمي حالياً، يرجى المحاولة مرة أخرى.'
          : 'Unable to generate the official PDF right now. Please try again.'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handlePreviewPdf = async () => {
    if (isPreviewLoading) return;
    setIsPreviewLoading(true);
    setPdfError(null);
    try {
      const pages = await renderCompanyProfilePdfPages(companyInfo, lang);
      setPdfPreviewPages(pages);
    } catch {
      setPdfError(
        isAr
          ? 'تعذر معاينة مستند PDF حالياً.'
          : 'Unable to preview the official PDF right now.'
      );
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleStartEditing = () => {
    setDraft(companyInfo);
    setFormError(null);
    setBranchError(null);
    setEditingBranchId(null);
    setEditBranchError(null);
    setIsEditing(true);
  };

  const handleCancelEditing = () => {
    setDraft(companyInfo);
    setFormError(null);
    setBranchError(null);
    setEditingBranchId(null);
    setEditBranchError(null);
    setIsEditing(false);
  };

  const handleStartEditBranch = (branch: CompanyBranch) => {
    setEditingBranchId(branch.id);
    setEditBranchNameAr(isAr ? branch.nameAr : branch.nameEn);
    setEditBranchCityAr(isAr ? branch.cityAr : branch.cityEn);
    setEditBranchAddressAr(isAr ? branch.addressAr : branch.addressEn);
    setEditBranchPhone(branch.phone);
    setEditBranchManager(branch.managerName);
    setEditBranchIsHq(Boolean(branch.isHeadquarters));
    setEditBranchError(null);
    setBranchError(null);
  };

  const handleCancelEditBranch = () => {
    setEditingBranchId(null);
    setEditBranchError(null);
  };

  const handleSaveBranchEdit = (): CompanyInfoConfig | null => {
    if (!editingBranchId) return draft;
    const check = validateCompanyBranchInput(
      {
        nameAr: editBranchNameAr,
        cityAr: editBranchCityAr,
        addressAr: editBranchAddressAr,
        phone: editBranchPhone,
        managerName: editBranchManager,
      },
      lang
    );
    if (!check.valid) {
      setEditBranchError(check.error ?? null);
      return null;
    }
    const nextDraft = updateCompanyBranch(draft, editingBranchId, {
      nameAr: editBranchNameAr,
      nameEn: isAr ? undefined : editBranchNameAr,
      cityAr: editBranchCityAr,
      cityEn: isAr ? undefined : editBranchCityAr,
      addressAr: editBranchAddressAr,
      addressEn: isAr ? undefined : editBranchAddressAr,
      phone: editBranchPhone,
      managerName: editBranchManager,
      isHeadquarters: editBranchIsHq,
    });
    setDraft(nextDraft);
    setEditingBranchId(null);
    setEditBranchError(null);
    return nextDraft;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveCompanyInfo) return;

    let finalDraft = draft;
    if (editingBranchId) {
      const updated = handleSaveBranchEdit();
      if (!updated) return;
      finalDraft = updated;
    }

    const check = validateCompanyInfo(finalDraft, lang);
    if (!check.valid) {
      setFormError(check.error ?? null);
      return;
    }
    setFormError(null);
    onSaveCompanyInfo({
      ...finalDraft,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setIsEditing(false);
  };

  const handleAddBranch = () => {
    const check = validateCompanyBranchInput(
      {
        nameAr: newBranchNameAr,
        cityAr: newBranchCityAr,
        addressAr: newBranchAddressAr,
        phone: newBranchPhone,
        managerName: newBranchManager,
      },
      lang
    );
    if (!check.valid) {
      setBranchError(check.error ?? null);
      return;
    }
    setBranchError(null);
    const { info: nextDraft } = addCompanyBranch(draft, {
      nameAr: newBranchNameAr,
      cityAr: newBranchCityAr,
      addressAr: newBranchAddressAr,
      phone: newBranchPhone,
      managerName: newBranchManager,
    });
    setDraft(nextDraft);
    setNewBranchNameAr('');
    setNewBranchCityAr('');
    setNewBranchAddressAr('');
    setNewBranchPhone('');
    setNewBranchManager('');
  };

  const handleRemoveBranch = (branchId: string) => {
    if (editingBranchId === branchId) {
      setEditingBranchId(null);
      setEditBranchError(null);
    }
    setDraft((prev) => removeCompanyBranch(prev, branchId));
  };

  return (
    <div className="flex flex-col gap-6" data-testid="company-info-page">
      {/* Executive Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0E6B6D]">
            {isAr ? (
              <>
                الملف التعريفي الرسمي · آخر تحديث{' '}
                <span dir="ltr" className="inline-block font-mono-tabular">
                  {companyInfo.updatedAt}
                </span>
              </>
            ) : (
              <>
                Official Corporate Profile · Updated{' '}
                <span dir="ltr" className="inline-block font-mono-tabular">
                  {companyInfo.updatedAt}
                </span>
              </>
            )}
          </p>
          <h1
            data-testid="company-brand-heading"
            className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 tracking-tight text-balance"
          >
            {isAr ? `معلومات الشركة — ${activeData.brandNameAr}` : `Company Information — ${activeData.brandNameEn}`}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {isAr ? activeData.taglineAr : activeData.taglineEn}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdmin ? (
            <>
              <div
                className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                role="tablist"
                aria-label={isAr ? 'وضع عرض معلومات الشركة' : 'Company info view mode'}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isEditing}
                  data-testid="company-view-mode-btn"
                  onClick={handleCancelEditing}
                  className={`min-h-[34px] px-3 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    !isEditing
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{isAr ? 'البطاقة الرسمية' : 'Profile View'}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isEditing}
                  data-testid="company-edit-mode-btn"
                  onClick={handleStartEditing}
                  className={`min-h-[34px] px-3 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    isEditing
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تعديل البيانات' : 'Edit Profile'}</span>
                </button>
              </div>

              <button
                type="button"
                data-testid="company-preview-pdf-btn"
                disabled={isPreviewLoading}
                onClick={handlePreviewPdf}
                className="min-h-[40px] px-3.5 rounded-lg border border-slate-300 bg-white hover:border-slate-900 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
              >
                {isPreviewLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-[#0E6B6D]" />
                )}
                <span>{isAr ? 'معاينة PDF' : 'Preview PDF'}</span>
              </button>

              <button
                type="button"
                data-testid="company-export-btn"
                disabled={isExportingPdf}
                onClick={handleExportProfile}
                className="min-h-[40px] px-3.5 rounded-lg bg-[#072F34] hover:bg-[#0B454C] text-white text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
              >
                {isExportingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>
                  {isExportingPdf
                    ? isAr
                      ? 'جاري تجهيز PDF...'
                      : 'Generating PDF...'
                    : isAr
                    ? 'تصدير ملف PDF الرسمي'
                    : 'Export Official PDF'}
                </span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                data-testid="company-preview-pdf-btn"
                disabled={isPreviewLoading}
                onClick={handlePreviewPdf}
                className="min-h-[40px] px-3.5 rounded-lg border border-slate-300 bg-white hover:border-slate-900 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
              >
                {isPreviewLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-[#0E6B6D]" />
                )}
                <span>{isAr ? 'معاينة المستند' : 'Preview PDF'}</span>
              </button>
              <button
                type="button"
                data-testid="company-export-btn"
                disabled={isExportingPdf}
                onClick={handleExportProfile}
                className="min-h-[40px] px-3.5 rounded-lg bg-[#072F34] hover:bg-[#0B454C] text-white text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
              >
                {isExportingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>
                  {isExportingPdf
                    ? isAr
                      ? 'جاري تجهيز PDF...'
                      : 'Generating PDF...'
                    : isAr
                    ? 'تحميل ملف الشركة PDF'
                    : 'Download PDF Profile'}
                </span>
              </button>
              {onContactSupport && (
                <button
                  type="button"
                  data-testid="company-contact-support-btn"
                  onClick={onContactSupport}
                  className="min-h-[40px] px-4 rounded-lg bg-[#0E6B6D] hover:bg-[#0B5456] text-white text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تواصل مع الدعم' : 'Contact Support'}</span>
                </button>
              )}
              {onOpenAdminEditor && (
                <button
                  type="button"
                  onClick={onOpenAdminEditor}
                  className="min-h-[40px] px-3.5 rounded-lg border border-slate-300 bg-white hover:border-slate-900 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0E6B6D]" />
                  <span>{isAr ? 'تحديث من الإدارة' : 'Edit in Admin'}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {pdfError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 flex items-center justify-between gap-3"
        >
          <span>{pdfError}</span>
          <button
            type="button"
            onClick={() => setPdfError(null)}
            aria-label={isAr ? 'إغلاق التنبيه' : 'Dismiss error'}
            className="p-1 text-red-600 hover:text-red-800"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column Corporate Fact Strip */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        data-testid="company-kpi-strip"
      >
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'السجل التجاري' : 'Commercial Register'}</span>
            <FileCheck2 className="w-4 h-4 text-[#0E6B6D]" />
          </div>
          <p
            data-testid="company-cr-value"
            className="text-lg font-extrabold text-slate-900 text-start"
          >
            <span dir="ltr" className="inline-block font-mono-tabular">
              {activeData.commercialRegister}
            </span>
          </p>
          <p className="text-xs text-slate-500">
            {isAr ? 'كيان قانوني مسجل ومعتمد' : 'Verified Legal Entity'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'البطاقة الضريبية والترخيص' : 'Tax ID & License'}</span>
            <Landmark className="w-4 h-4 text-slate-600" />
          </div>
          <p
            data-testid="company-tax-value"
            className="text-lg font-extrabold text-slate-900 text-start"
          >
            <span dir="ltr" className="inline-block font-mono-tabular">
              {activeData.taxCardNumber}
            </span>
          </p>
          <p className="text-xs text-slate-500 text-start truncate">
            <span dir="ltr" className="inline-block font-mono-tabular">
              {activeData.licenseNumber}
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'الخط الساخن الموحد' : 'Unified Hotline'}</span>
            <Phone className="w-4 h-4 text-[#0E6B6D]" />
          </div>
          <p
            data-testid="company-hotline-value"
            className="text-2xl font-extrabold text-slate-900 text-start"
          >
            <span dir="ltr" className="inline-block font-mono-tabular">
              {activeData.hotline}
            </span>
          </p>
          <p className="text-xs text-slate-500 text-start truncate">
            <span dir="ltr" className="inline-block font-mono-tabular">
              {activeData.supportEmail}
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isAr ? 'الفروع وسنة التأسيس' : 'Branches & Founded'}</span>
            <Building2 className="w-4 h-4 text-slate-600" />
          </div>
          <p
            data-testid="company-branches-count"
            className="text-2xl font-extrabold text-slate-900 tabular-nums"
          >
            {activeData.branches.length}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {isAr
              ? `فروع عاملة · تأسست عام ${activeData.foundedYear}`
              : `Active hubs · Founded ${activeData.foundedYear}`}
          </p>
        </div>
      </div>

      {/* Mode 1: Executive Profile View */}
      {!isEditing && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Corporate Identity & About (7 cols) */}
            <section
              aria-labelledby="company-identity-heading"
              className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <h2
                  id="company-identity-heading"
                  className="text-base font-bold text-slate-900"
                >
                  {isAr ? 'الهوية المؤسسية والكيان القانوني' : 'Corporate Identity & Legal Profile'}
                </h2>
                <p className="text-sm font-semibold text-[#0E6B6D] mt-2">
                  {isAr ? companyInfo.legalNameAr : companyInfo.legalNameEn}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 text-start">
                  <span dir="ltr" className="inline-block">
                    {isAr ? companyInfo.legalNameEn : companyInfo.legalNameAr}
                  </span>
                </p>
                <p className="text-sm text-slate-600 leading-relaxed mt-4">
                  {isAr ? companyInfo.aboutAr : companyInfo.aboutEn}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-xs">
                <div>
                  <p className="text-slate-500 font-medium">
                    {isAr ? 'المدير التنفيذي / الممثل القانوني' : 'Chief Executive Officer'}
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-1 inline-flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-[#0E6B6D] shrink-0" />
                    <span>{isAr ? companyInfo.ceoNameAr : companyInfo.ceoNameEn}</span>
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">
                    {isAr ? 'ترخيص النقل الذكي' : 'Mobility Operating License'}
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-1 text-start">
                    <span dir="ltr" className="inline-block font-mono-tabular">
                      {companyInfo.licenseNumber}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">
                    {isAr ? 'سنة التأسيس والنشاط' : 'Founded & Sector'}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 mt-1 tabular-nums">
                    {isAr
                      ? `تأسست ${companyInfo.foundedYear} · النقل الذكي وتوجيه الأساطيل`
                      : `Est. ${companyInfo.foundedYear} · Smart Mobility & Fleet Dispatch`}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 font-medium">
                    {isAr ? 'رقم التسجيل الضريبي' : 'Tax Registration ID'}
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-1 text-start">
                    <span dir="ltr" className="inline-block font-mono-tabular">
                      {companyInfo.taxCardNumber}
                    </span>
                  </p>
                </div>
              </div>
            </section>

            {/* Official Contact & HQ (5 cols) */}
            <section
              aria-labelledby="company-contact-heading"
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <h2
                  id="company-contact-heading"
                  className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100"
                >
                  {isAr ? 'المقر الرئيسي وقنوات التواصل الرسمية' : 'Headquarters & Official Channels'}
                </h2>

                <dl className="divide-y divide-slate-100 text-xs mt-1">
                  <div className="py-3 flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#0E6B6D] shrink-0 mt-0.5" />
                    <div>
                      <dt className="text-slate-500 font-medium">
                        {isAr ? 'عنوان المقر الرئيسي' : 'Headquarters Address'}
                      </dt>
                      <dd className="text-slate-900 font-semibold mt-0.5 leading-relaxed">
                        {isAr ? companyInfo.headquartersAr : companyInfo.headquartersEn}
                      </dd>
                    </div>
                  </div>

                  <div className="py-3 flex items-start gap-3">
                    <Phone className="w-4 h-4 text-[#0E6B6D] shrink-0 mt-0.5" />
                    <div>
                      <dt className="text-slate-500 font-medium">
                        {isAr ? 'الخط الساخن وخدمة العملاء' : 'Hotline & Support'}
                      </dt>
                      <dd className="text-slate-900 font-bold mt-0.5 text-start">
                        <span dir="ltr" className="inline-block font-mono-tabular">
                          {companyInfo.hotline}
                        </span>
                      </dd>
                    </div>
                  </div>

                  <div className="py-3 flex items-start gap-3">
                    <Mail className="w-4 h-4 text-[#0E6B6D] shrink-0 mt-0.5" />
                    <div>
                      <dt className="text-slate-500 font-medium">
                        {isAr ? 'البريد الإلكتروني الرسمي' : 'Official Email'}
                      </dt>
                      <dd className="text-slate-900 font-semibold mt-0.5 text-start">
                        <span dir="ltr" className="inline-block font-mono-tabular">
                          {companyInfo.supportEmail}
                        </span>
                      </dd>
                    </div>
                  </div>

                  <div className="py-3 flex items-start gap-3">
                    <Globe className="w-4 h-4 text-[#0E6B6D] shrink-0 mt-0.5" />
                    <div>
                      <dt className="text-slate-500 font-medium">
                        {isAr ? 'الموقع الإلكتروني' : 'Official Website'}
                      </dt>
                      <dd className="text-slate-900 font-semibold mt-0.5 text-start">
                        <span dir="ltr" className="inline-block font-mono-tabular">
                          {companyInfo.website}
                        </span>
                      </dd>
                    </div>
                  </div>

                  <div className="py-3 flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#0E6B6D] shrink-0 mt-0.5" />
                    <div>
                      <dt className="text-slate-500 font-medium">
                        {isAr ? 'ساعات العمل' : 'Operating Hours'}
                      </dt>
                      <dd className="text-slate-900 font-medium mt-0.5 leading-relaxed">
                        {isAr ? companyInfo.workingHoursAr : companyInfo.workingHoursEn}
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>
            </section>
          </div>

          {/* Vision & Mission Editorial Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <p className="text-xs font-bold text-[#0E6B6D]">
                {isAr ? '01. الرؤية المؤسسية' : '01. Corporate Vision'}
              </p>
              <p className="text-sm text-slate-800 leading-relaxed mt-2 font-medium">
                {isAr ? companyInfo.visionAr : companyInfo.visionEn}
              </p>
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <p className="text-xs font-bold text-[#0E6B6D]">
                {isAr ? '02. الرسالة والقيم التشغيلية' : '02. Mission & Standards'}
              </p>
              <p className="text-sm text-slate-800 leading-relaxed mt-2 font-medium">
                {isAr ? companyInfo.missionAr : companyInfo.missionEn}
              </p>
            </section>
          </div>

          {/* Regional Branches & Operational Hubs Table */}
          <section
            aria-labelledby="company-branches-heading"
            data-testid="company-branches-section"
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2
                  id="company-branches-heading"
                  className="text-base font-bold text-slate-900"
                >
                  {isAr ? 'الفروع ومراكز التشغيل الإقليمية' : 'Branches & Regional Hubs'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isAr
                    ? 'قائمة مقرات الشركة المعتمدة وبيانات مديري الفروع للتواصل الإداري والميداني.'
                    : 'Registered offices, branch managers, and direct operational phone numbers.'}
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleStartEditing}
                  className="text-xs font-semibold text-[#0E6B6D] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  {isAr ? 'إضافة أو تعديل فرع' : 'Manage Branches'}
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2.5 px-3 text-start">{isAr ? 'الفرع / المقر' : 'Branch'}</th>
                    <th className="py-2.5 px-3 text-start">{isAr ? 'المدينة والعنوان' : 'City & Address'}</th>
                    <th className="py-2.5 px-3 text-start">{isAr ? 'مدير الفرع' : 'Manager'}</th>
                    <th className="py-2.5 px-3 text-end">{isAr ? 'الهاتف المباشر' : 'Direct Phone'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {companyInfo.branches.map((branch) => (
                    <tr
                      key={branch.id}
                      data-testid={`company-branch-row-${branch.id}`}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-3">
                        <p className="font-bold text-slate-900">
                          {isAr ? branch.nameAr : branch.nameEn}
                        </p>
                        {branch.isHeadquarters && (
                          <p className="text-[11px] font-semibold text-[#0E6B6D] mt-0.5">
                            {isAr ? 'المقر الرئيسي' : 'Headquarters'}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-700">
                        <span className="font-semibold text-slate-900">
                          {isAr ? branch.cityAr : branch.cityEn}
                        </span>
                        {branch.addressAr && (
                          <span className="text-slate-500">
                            {' '}
                            · {isAr ? branch.addressAr : branch.addressEn}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-medium">
                        {branch.managerName}
                      </td>
                      <td dir="ltr" className="py-3 px-3 text-end font-mono-tabular text-slate-800 font-semibold">
                        {branch.phone}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Mode 2: Full-Width Admin Corporate Editor */}
      {isEditing && isAdmin && (
        <form
          onSubmit={handleSave}
          data-testid="company-editor-form"
          className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isAr ? 'تحديث بيانات الشركة الرسمية' : 'Edit Official Company Profile'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAr
                  ? 'أي تعديل هنا ينعكس تلقائياً في صفحة معلومات الشركة للركاب والكباتن ويُسجّل في سجل الرقابة.'
                  : 'Changes saved here sync live to the rider/captain app and are recorded in the audit log.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCancelEditing}
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 hover:border-slate-400 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <X className="w-3.5 h-3.5" />
              <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
            </button>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-semibold text-red-700">
              {formError}
            </p>
          )}

          {/* Section 1: Legal & Brand Identity */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4">
              <label htmlFor="company-brand-ar" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'الاسم التجاري (عربي)' : 'Brand Name (AR)'}
              </label>
              <input
                id="company-brand-ar"
                type="text"
                data-testid="company-brand-ar-input"
                value={draft.brandNameAr}
                onChange={(e) => setDraft({ ...draft, brandNameAr: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="company-brand-en" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'الاسم التجاري (إنجليزي)' : 'Brand Name (EN)'}
              </label>
              <input
                id="company-brand-en"
                type="text"
                dir="ltr"
                value={draft.brandNameEn}
                onChange={(e) => setDraft({ ...draft, brandNameEn: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="company-ceo-ar" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'المدير التنفيذي' : 'CEO / Legal Rep'}
              </label>
              <input
                id="company-ceo-ar"
                type="text"
                value={draft.ceoNameAr}
                onChange={(e) => setDraft({ ...draft, ceoNameAr: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-6">
              <label htmlFor="company-legal-ar" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'الاسم القانوني الكامل (عربي)' : 'Full Legal Name (AR)'}
              </label>
              <input
                id="company-legal-ar"
                type="text"
                data-testid="company-legal-ar-input"
                value={draft.legalNameAr}
                onChange={(e) => setDraft({ ...draft, legalNameAr: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-6">
              <label htmlFor="company-legal-en" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'الاسم القانوني (إنجليزي)' : 'Full Legal Name (EN)'}
              </label>
              <input
                id="company-legal-en"
                type="text"
                dir="ltr"
                value={draft.legalNameEn}
                onChange={(e) => setDraft({ ...draft, legalNameEn: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="company-cr" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'رقم السجل التجاري' : 'Commercial Register'}
              </label>
              <input
                id="company-cr"
                type="text"
                dir="ltr"
                data-testid="company-cr-input"
                value={draft.commercialRegister}
                onChange={(e) => setDraft({ ...draft, commercialRegister: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-mono-tabular text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="company-tax" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'البطاقة الضريبية' : 'Tax Card ID'}
              </label>
              <input
                id="company-tax"
                type="text"
                dir="ltr"
                value={draft.taxCardNumber}
                onChange={(e) => setDraft({ ...draft, taxCardNumber: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-mono-tabular text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="company-license" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'رقم الترخيص التشغيلي' : 'Operating License'}
              </label>
              <input
                id="company-license"
                type="text"
                dir="ltr"
                value={draft.licenseNumber}
                onChange={(e) => setDraft({ ...draft, licenseNumber: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-mono-tabular text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="company-founded" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'سنة التأسيس' : 'Founded Year'}
              </label>
              <input
                id="company-founded"
                type="number"
                min={1950}
                max={2100}
                value={draft.foundedYear}
                onChange={(e) =>
                  setDraft({ ...draft, foundedYear: Number(e.target.value) || 2021 })
                }
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-mono-tabular text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>
          </div>

          {/* Section 2: Official Contact & HQ */}
          <div className="pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-3">
              <label htmlFor="company-hotline" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'الخط الساخن الموحد' : 'Official Hotline'}
              </label>
              <input
                id="company-hotline"
                type="text"
                dir="ltr"
                data-testid="company-hotline-input"
                value={draft.hotline}
                onChange={(e) => setDraft({ ...draft, hotline: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-mono-tabular text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="company-email" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'البريد الإلكتروني الرسمي' : 'Official Email'}
              </label>
              <input
                id="company-email"
                type="email"
                dir="ltr"
                data-testid="company-email-input"
                value={draft.supportEmail}
                onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-mono-tabular text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-5">
              <label htmlFor="company-website" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'الموقع الإلكتروني' : 'Official Website'}
              </label>
              <input
                id="company-website"
                type="text"
                dir="ltr"
                value={draft.website}
                onChange={(e) => setDraft({ ...draft, website: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs font-mono-tabular text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-6">
              <label htmlFor="company-hq-ar" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'عنوان المقر الرئيسي' : 'Headquarters Address'}
              </label>
              <input
                id="company-hq-ar"
                type="text"
                value={draft.headquartersAr}
                onChange={(e) => setDraft({ ...draft, headquartersAr: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-6">
              <label htmlFor="company-hours-ar" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'ساعات العمل الرسمية' : 'Working Hours'}
              </label>
              <input
                id="company-hours-ar"
                type="text"
                value={draft.workingHoursAr}
                onChange={(e) => setDraft({ ...draft, workingHoursAr: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-12">
              <label htmlFor="company-about-ar" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'نبذة عن الشركة' : 'About Company'}
              </label>
              <textarea
                id="company-about-ar"
                rows={2}
                value={draft.aboutAr}
                onChange={(e) => setDraft({ ...draft, aboutAr: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-200 text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-6">
              <label htmlFor="company-vision-ar" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'الرؤية المؤسسية' : 'Vision'}
              </label>
              <textarea
                id="company-vision-ar"
                rows={2}
                value={draft.visionAr}
                onChange={(e) => setDraft({ ...draft, visionAr: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-200 text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>

            <div className="md:col-span-6">
              <label htmlFor="company-mission-ar" className="block text-xs font-semibold text-slate-700 mb-1">
                {isAr ? 'الرسالة' : 'Mission'}
              </label>
              <textarea
                id="company-mission-ar"
                rows={2}
                value={draft.missionAr}
                onChange={(e) => setDraft({ ...draft, missionAr: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-200 text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
              />
            </div>
          </div>

          {/* Section 3: Manage Regional Branches */}
          <div className="pt-5 border-t border-slate-100 flex flex-col gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isAr ? 'إدارة الفروع والمقرات' : 'Manage Branches & Hubs'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAr
                  ? 'أضف فرعاً جديداً، أو عدّل بيانات أي فرع حالي، أو احذفه (يجب الإبقاء على مقر واحد على الأقل).'
                  : 'Add, edit, or remove operational branches (at least one branch must remain).'}
              </p>
            </div>

            <div className="bg-slate-50/80 border border-slate-200/70 rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-3">
                <label htmlFor="new-branch-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  {isAr ? 'اسم الفرع' : 'Branch Name'}
                </label>
                <input
                  id="new-branch-name"
                  type="text"
                  data-testid="company-new-branch-name-input"
                  value={newBranchNameAr}
                  onChange={(e) => setNewBranchNameAr(e.target.value)}
                  placeholder={isAr ? 'مثال: فرع المنصورة' : 'e.g. Mansoura Hub'}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="new-branch-city" className="block text-xs font-semibold text-slate-700 mb-1">
                  {isAr ? 'المدينة' : 'City'}
                </label>
                <input
                  id="new-branch-city"
                  type="text"
                  data-testid="company-new-branch-city-input"
                  value={newBranchCityAr}
                  onChange={(e) => setNewBranchCityAr(e.target.value)}
                  placeholder={isAr ? 'الدقهلية' : 'Dakahlia'}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-3">
                <label htmlFor="new-branch-address" className="block text-xs font-semibold text-slate-700 mb-1">
                  {isAr ? 'العنوان' : 'Address'}
                </label>
                <input
                  id="new-branch-address"
                  type="text"
                  data-testid="company-new-branch-address-input"
                  value={newBranchAddressAr}
                  onChange={(e) => setNewBranchAddressAr(e.target.value)}
                  placeholder={isAr ? 'شارع الجمهورية' : 'El Gomhouria St.'}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="new-branch-manager" className="block text-xs font-semibold text-slate-700 mb-1">
                  {isAr ? 'مدير الفرع' : 'Manager'}
                </label>
                <input
                  id="new-branch-manager"
                  type="text"
                  data-testid="company-new-branch-manager-input"
                  value={newBranchManager}
                  onChange={(e) => setNewBranchManager(e.target.value)}
                  placeholder={isAr ? 'أ. كريم نبيل' : 'Karim Nabil'}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="new-branch-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                  {isAr ? 'الهاتف' : 'Phone'}
                </label>
                <input
                  id="new-branch-phone"
                  type="text"
                  dir="ltr"
                  data-testid="company-new-branch-phone-input"
                  value={newBranchPhone}
                  onChange={(e) => setNewBranchPhone(e.target.value)}
                  placeholder="+20 50 221 9000"
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-mono-tabular text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                />
              </div>

              <div className="md:col-span-12 flex justify-end">
                <button
                  type="button"
                  data-testid="company-add-branch-btn"
                  onClick={handleAddBranch}
                  className="min-h-[38px] px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إضافة فرع' : 'Add Branch'}</span>
                </button>
              </div>
            </div>

            {branchError && (
              <p role="alert" className="text-xs font-semibold text-red-700">
                {branchError}
              </p>
            )}

            <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl bg-white px-4">
              {draft.branches.map((branch) => {
                const isRowEditing = editingBranchId === branch.id;

                if (isRowEditing) {
                  return (
                    <div
                      key={branch.id}
                      data-testid={`company-branch-edit-form-${branch.id}`}
                      className="py-4 flex flex-col gap-3 bg-[#F6FAFA] -mx-4 px-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#0E6B6D]">
                          {isAr ? 'تعديل بيانات الفرع' : 'Edit Branch Details'}
                        </p>
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            data-testid="company-edit-branch-hq-checkbox"
                            checked={editBranchIsHq}
                            onChange={(e) => setEditBranchIsHq(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 accent-[#0E6B6D]"
                          />
                          <span>{isAr ? 'تعيين كمقر رئيسي' : 'Set as Headquarters'}</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        <div className="md:col-span-4">
                          <label
                            htmlFor={`edit-branch-name-${branch.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            {isAr ? 'اسم الفرع' : 'Branch Name'}
                          </label>
                          <input
                            id={`edit-branch-name-${branch.id}`}
                            type="text"
                            data-testid="company-edit-branch-name-input"
                            value={editBranchNameAr}
                            onChange={(e) => setEditBranchNameAr(e.target.value)}
                            className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label
                            htmlFor={`edit-branch-city-${branch.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            {isAr ? 'المدينة' : 'City'}
                          </label>
                          <input
                            id={`edit-branch-city-${branch.id}`}
                            type="text"
                            data-testid="company-edit-branch-city-input"
                            value={editBranchCityAr}
                            onChange={(e) => setEditBranchCityAr(e.target.value)}
                            className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-6">
                          <label
                            htmlFor={`edit-branch-address-${branch.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            {isAr ? 'العنوان التفصيلي' : 'Detailed Address'}
                          </label>
                          <input
                            id={`edit-branch-address-${branch.id}`}
                            type="text"
                            data-testid="company-edit-branch-address-input"
                            value={editBranchAddressAr}
                            onChange={(e) => setEditBranchAddressAr(e.target.value)}
                            className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-6">
                          <label
                            htmlFor={`edit-branch-manager-${branch.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            {isAr ? 'مدير الفرع' : 'Branch Manager'}
                          </label>
                          <input
                            id={`edit-branch-manager-${branch.id}`}
                            type="text"
                            data-testid="company-edit-branch-manager-input"
                            value={editBranchManager}
                            onChange={(e) => setEditBranchManager(e.target.value)}
                            className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-6">
                          <label
                            htmlFor={`edit-branch-phone-${branch.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            {isAr ? 'الهاتف المباشر' : 'Direct Phone'}
                          </label>
                          <input
                            id={`edit-branch-phone-${branch.id}`}
                            type="text"
                            dir="ltr"
                            data-testid="company-edit-branch-phone-input"
                            value={editBranchPhone}
                            onChange={(e) => setEditBranchPhone(e.target.value)}
                            className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono-tabular text-slate-900 focus:border-[#0E6B6D] focus:outline-none"
                          />
                        </div>
                      </div>

                      {editBranchError && (
                        <p role="alert" className="text-xs font-semibold text-red-700">
                          {editBranchError}
                        </p>
                      )}

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          data-testid="company-cancel-branch-edit-btn"
                          onClick={handleCancelEditBranch}
                          className="min-h-[36px] px-3.5 rounded-lg border border-slate-300 bg-white hover:border-slate-900 text-slate-700 text-xs font-semibold"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                        <button
                          type="button"
                          data-testid="company-save-branch-edit-btn"
                          onClick={handleSaveBranchEdit}
                          className="min-h-[36px] px-4 rounded-lg bg-[#0E6B6D] hover:bg-[#0B5456] text-white text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isAr ? 'حفظ تعديل الفرع' : 'Save Branch'}</span>
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={branch.id}
                    data-testid={`company-branch-editor-row-${branch.id}`}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex flex-col gap-0.5">
                      <p className="font-bold text-slate-900">
                        {isAr ? branch.nameAr : branch.nameEn}{' '}
                        <span className="font-normal text-slate-500">
                          · {isAr ? branch.cityAr : branch.cityEn}
                        </span>
                        {branch.isHeadquarters && (
                          <span className="font-semibold text-[#0E6B6D] ms-2">
                            ({isAr ? 'المقر الرئيسي' : 'HQ'})
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {isAr ? branch.addressAr : branch.addressEn} · {branch.managerName}
                      </p>
                      <p className="text-[11px] text-slate-600 text-start">
                        <span dir="ltr" className="inline-block font-mono-tabular">
                          {branch.phone}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        data-testid={`company-edit-branch-btn-${branch.id}`}
                        onClick={() => handleStartEditBranch(branch)}
                        aria-label={isAr ? `تعديل ${branch.nameAr}` : `Edit ${branch.nameEn}`}
                        className="min-h-[34px] px-3 rounded-lg border border-slate-200 bg-white hover:border-[#0E6B6D] hover:text-[#0E6B6D] text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`company-delete-branch-btn-${branch.id}`}
                        disabled={draft.branches.length <= 1}
                        onClick={() => handleRemoveBranch(branch.id)}
                        aria-label={isAr ? `حذف ${branch.nameAr}` : `Remove ${branch.nameEn}`}
                        className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-200 bg-white hover:border-red-300 hover:text-red-700 text-slate-500 inline-flex items-center justify-center disabled:opacity-40 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCancelEditing}
              className="min-h-[42px] px-4 rounded-lg border border-slate-300 bg-white hover:border-slate-900 text-slate-700 text-xs font-semibold"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              data-testid="company-save-btn"
              className="min-h-[42px] px-5 rounded-lg bg-[#0E6B6D] hover:bg-[#0B5456] text-white text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>{isAr ? 'حفظ معلومات الشركة' : 'Save Company Profile'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Branded Official PDF Preview Modal */}
      {pdfPreviewPages && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'معاينة الملف الرسمي للشركة (PDF)' : 'Official Company Profile PDF Preview'}
          data-testid="company-pdf-preview-modal"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6"
          onClick={() => setPdfPreviewPages(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] bg-[#F2F6F5] border border-slate-300 rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#072F34] text-white px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">
                  {isAr
                    ? `معاينة الملف الرسمي للشركة (PDF) — ${companyInfo.brandNameAr}`
                    : `Official Company Profile PDF Preview — ${companyInfo.brandNameEn}`}
                </p>
                <p className="text-xs text-[#8CF2F6] tabular-nums">
                  {isAr
                    ? `مقاس A4 احترافي · ${pdfPreviewPages.length} صفحة · جاهز للتحميل والطباعة`
                    : `Executive A4 Format · ${pdfPreviewPages.length} page(s) · Print-ready`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="company-pdf-modal-download-btn"
                  disabled={isExportingPdf}
                  onClick={handleExportProfile}
                  className="min-h-[38px] px-4 rounded-lg bg-[#F5820D] hover:bg-[#DF7206] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-60"
                >
                  {isExportingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{isAr ? 'تحميل ملف PDF' : 'Download PDF'}</span>
                </button>
                <button
                  type="button"
                  data-testid="company-pdf-modal-close-btn"
                  onClick={() => setPdfPreviewPages(null)}
                  aria-label={isAr ? 'إغلاق المعاينة' : 'Close preview'}
                  className="min-w-[38px] min-h-[38px] rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-4 sm:p-6 flex flex-col items-center gap-5">
              {pdfPreviewPages.map((pageSrc, idx) => (
                <img
                  key={idx}
                  src={pageSrc}
                  width={740}
                  height={1047}
                  loading="lazy"
                  decoding="async"
                  data-testid={`company-pdf-preview-page-${idx + 1}`}
                  alt={
                    isAr
                      ? `صفحة ${idx + 1} من الملف الرسمي لشركة ${companyInfo.brandNameAr}`
                      : `Page ${idx + 1} of ${companyInfo.brandNameEn} Official Corporate Profile`
                  }
                  className="w-full max-w-[740px] aspect-[210/297] h-auto rounded-lg border border-slate-300 shadow-lg bg-white"
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
