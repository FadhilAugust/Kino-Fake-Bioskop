import { FormEvent, useState } from 'react';
import { Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import {
  PaymentMethod,
  PromoDeal,
  PromoDiscountType,
  PromoImageKey,
} from '../../types';
import { formatIdr } from '../../utils/format';
import {
  formatPromoValueLabel,
  isPromoExpired,
  normalizePromoCode,
} from '../../utils/promos';

interface PromosTabProps {
  promos: PromoDeal[];
  onSavePromo: (promo: PromoDeal) => void;
  onTogglePromoActive: (promoId: string) => void;
  onDeletePromo: (promoId: string) => void;
}

const IMAGE_KEYS: Array<{ value: PromoImageKey; label: string }> = [
  { value: 'qris', label: 'Obsidian Lounge (QRIS)' },
  { value: 'weekend', label: 'Premiere Hall (Weekend)' },
  { value: 'student', label: '35mm Reel (Student)' },
  { value: 'gopay', label: 'Midnight Corridor (GoPay)' },
];

const PAYMENT_OPTIONS: Array<PaymentMethod | 'Any'> = [
  'Any',
  'QRIS',
  'GoPay',
  'Card',
];

export function PromosTab({
  promos,
  onSavePromo,
  onTogglePromoActive,
  onDeletePromo,
}: PromosTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [badge, setBadge] = useState('QRIS');
  const [partner, setPartner] = useState('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<PromoDiscountType>('fixed');
  const [discountValue, setDiscountValue] = useState('12000');
  const [maxDiscountIdr, setMaxDiscountIdr] = useState('25000');
  const [minSpendIdr, setMinSpendIdr] = useState('50000');
  const [requiredPaymentMethod, setRequiredPaymentMethod] = useState<
    PaymentMethod | 'Any'
  >('Any');
  const [validUntil, setValidUntil] = useState('2027-03-31');
  const [imageKey, setImageKey] = useState<PromoImageKey>('qris');
  const [notice, setNotice] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setBadge('QRIS');
    setPartner('');
    setTitle('');
    setSubtitle('');
    setCode('');
    setDiscountType('fixed');
    setDiscountValue('12000');
    setMaxDiscountIdr('25000');
    setMinSpendIdr('50000');
    setRequiredPaymentMethod('Any');
    setValidUntil('2027-03-31');
    setImageKey('qris');
  };

  const handleEdit = (promo: PromoDeal) => {
    setEditingId(promo.id);
    setBadge(promo.badge);
    setPartner(promo.partner);
    setTitle(promo.title);
    setSubtitle(promo.subtitle);
    setCode(promo.code);
    setDiscountType(promo.discountType);
    setDiscountValue(String(promo.discountValue));
    setMaxDiscountIdr(String(promo.maxDiscountIdr || 25000));
    setMinSpendIdr(String(promo.minSpendIdr));
    setRequiredPaymentMethod(promo.requiredPaymentMethod);
    setValidUntil(promo.validUntil);
    setImageKey(promo.imageKey);
    setNotice(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanCode = normalizePromoCode(code);
    if (!cleanTitle || !cleanCode) return;

    const existing = editingId
      ? promos.find((p) => p.id === editingId)
      : undefined;

    const numericDiscount =
      discountType === 'percent'
        ? Math.max(1, Math.min(90, Math.round(Number(discountValue) || 0)))
        : Math.max(1000, Math.round(Number(discountValue) || 0));

    const numericMinSpend = Math.max(0, Math.round(Number(minSpendIdr) || 0));
    const numericMaxCap =
      discountType === 'percent'
        ? Math.max(5000, Math.round(Number(maxDiscountIdr) || 0))
        : undefined;

    const saved: PromoDeal = {
      id: editingId || `promo-${Date.now()}`,
      badge: badge.trim() || 'Promo',
      partner: partner.trim() || 'KINO Partner',
      title: cleanTitle,
      subtitle:
        subtitle.trim() ||
        'Direct checkout savings across participating KINO theaters.',
      code: cleanCode,
      discountType,
      discountValue: numericDiscount,
      maxDiscountIdr: numericMaxCap,
      minSpendIdr: numericMinSpend,
      requiredPaymentMethod,
      validUntil: validUntil || '2027-03-31',
      terms:
        existing?.terms && existing.terms.length > 0
          ? existing.terms
          : [
              `Valid with promo code ${cleanCode} on KINO online checkout.`,
              numericMinSpend > 0
                ? `Minimum transaction subtotal of ${formatIdr(numericMinSpend)}.`
                : 'No minimum transaction required.',
              requiredPaymentMethod === 'Any'
                ? 'Valid for QRIS, GoPay, and Card payments.'
                : `Valid exclusively for ${requiredPaymentMethod} payments.`,
            ],
      imageKey,
      customImageUrl: existing?.customImageUrl,
      isActive: existing ? existing.isActive : true,
    };

    onSavePromo(saved);
    setNotice(
      editingId
        ? `Promo ${cleanCode} updated and synced live to Discovery Home & Checkout.`
        : `Promo ${cleanCode} published to Partner Deals.`
    );
    resetForm();
  };

  const activeCount = promos.filter(
    (p) => p.isActive && !isPromoExpired(p.validUntil)
  ).length;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Add / Edit Promo Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7]">
              {editingId ? 'Edit Partner Promo' : 'Create Partner Promo'}
            </h3>
            <p className="text-xs text-[#9CA3AF] mt-0.5">
              Changes sync immediately to the Partner Deals carousel and Checkout validation.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <label className="space-y-1.5 text-xs text-[#9CA3AF] sm:col-span-2">
            <span>Headline</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Save Rp 12.000 via QRIS"
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] placeholder:text-[#9CA3AF]/50 focus:border-white/30 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Promo Code</span>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. KINOQRIS12"
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm font-mono uppercase text-[#F5F5F7] placeholder:text-[#9CA3AF]/50 focus:border-white/30 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Badge Label</span>
            <input
              type="text"
              required
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="QRIS / VISA / Limited"
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Partner Name</span>
            <input
              type="text"
              value={partner}
              onChange={(e) => setPartner(e.target.value)}
              placeholder="e.g. BCA Visa"
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] placeholder:text-[#9CA3AF]/50 focus:border-white/30 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Discount Type</span>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as PromoDiscountType)
              }
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
            >
              <option value="fixed">Fixed Amount (IDR)</option>
              <option value="percent">Percentage (%)</option>
            </select>
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>
              {discountType === 'percent' ? 'Discount (%)' : 'Discount Amount (IDR)'}
            </span>
            <input
              type="number"
              required
              min={discountType === 'percent' ? 1 : 1000}
              max={discountType === 'percent' ? 90 : undefined}
              step={discountType === 'percent' ? 1 : 1000}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] tabular-nums focus:border-white/30 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Valid Until</span>
            <input
              type="date"
              required
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] tabular-nums focus:border-white/30 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Min. Spend (IDR)</span>
            <input
              type="number"
              min={0}
              step={5000}
              value={minSpendIdr}
              onChange={(e) => setMinSpendIdr(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] tabular-nums focus:border-white/30 focus:outline-none"
            />
          </label>

          {discountType === 'percent' ? (
            <label className="space-y-1.5 text-xs text-[#9CA3AF]">
              <span>Max Discount Cap (IDR)</span>
              <input
                type="number"
                min={5000}
                step={5000}
                value={maxDiscountIdr}
                onChange={(e) => setMaxDiscountIdr(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] tabular-nums focus:border-white/30 focus:outline-none"
              />
            </label>
          ) : (
            <label className="space-y-1.5 text-xs text-[#9CA3AF]">
              <span>Banner Visual</span>
              <select
                value={imageKey}
                onChange={(e) => setImageKey(e.target.value as PromoImageKey)}
                className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
              >
                {IMAGE_KEYS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Payment Requirement</span>
            <select
              value={requiredPaymentMethod}
              onChange={(e) =>
                setRequiredPaymentMethod(e.target.value as PaymentMethod | 'Any')
              }
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
            >
              {PAYMENT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'Any' ? 'Any Method' : opt}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? 'Save Promo' : 'Add Promo'}</span>
            </button>
          </div>
        </div>

        <label className="block space-y-1.5 text-xs text-[#9CA3AF]">
          <span>Short Summary (optional)</span>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Concise description shown in deal detail modal"
            className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] placeholder:text-[#9CA3AF]/50 focus:border-white/30 focus:outline-none"
          />
        </label>

        {notice && (
          <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3.5 py-2">
            {notice}
          </p>
        )}
      </form>

      {/* Promos Table */}
      <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Tag className="w-4 h-4 text-[#E5A93C]" />
            <h3 className="font-display text-sm font-semibold text-[#F5F5F7]">
              Partner Promos ({promos.length})
            </h3>
          </div>
          <span className="text-xs text-[#9CA3AF] tabular-nums">
            {activeCount} active on homepage
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/8 text-[#9CA3AF]">
              <tr>
                <th className="py-3 px-5 font-medium">Campaign</th>
                <th className="py-3 px-3 font-medium">Code</th>
                <th className="py-3 px-3 font-medium">Discount</th>
                <th className="py-3 px-3 font-medium">Valid Until</th>
                <th className="py-3 px-3 font-medium text-center">Status</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {promos.map((promo) => {
                const expired = isPromoExpired(promo.validUntil);
                return (
                  <tr
                    key={promo.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-[#F5F5F7]">{promo.title}</p>
                      <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                        {promo.badge} · {promo.partner} ·{' '}
                        {promo.requiredPaymentMethod === 'Any'
                          ? 'All payments'
                          : promo.requiredPaymentMethod}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 font-mono font-medium text-[#F5F5F7] whitespace-nowrap">
                      {promo.code}
                    </td>
                    <td className="py-3.5 px-3 text-[#E5A93C] font-medium tabular-nums whitespace-nowrap">
                      {formatPromoValueLabel(promo)}
                    </td>
                    <td className="py-3.5 px-3 text-[#D1D5DB] tabular-nums whitespace-nowrap">
                      <span>{promo.validUntil}</span>
                      {expired && (
                        <span className="ml-2 text-red-300 text-[11px]">Expired</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onTogglePromoActive(promo.id)}
                        aria-label={`Toggle ${promo.code} status`}
                        className={`px-3 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                          promo.isActive
                            ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                            : 'bg-white/[0.05] border-white/12 text-[#9CA3AF] hover:text-white'
                        }`}
                      >
                        {promo.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(promo)}
                          aria-label={`Edit promo ${promo.code}`}
                          className="p-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-[#D1D5DB] hover:text-white hover:bg-white/[0.12] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePromo(promo.id)}
                          aria-label={`Delete promo ${promo.code}`}
                          className="p-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-[#9CA3AF] hover:text-red-300 hover:border-red-500/30 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
