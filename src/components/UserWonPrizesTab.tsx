import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { WonPrizeItem } from '../types';
import {
  Trophy,
  Globe,
  Truck,
  FileText,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Wallet,
  Plus,
  Package,
  MapPin,
  Maximize2,
  Clock,
  Copy,
  Check,
} from 'lucide-react';
import { ImageLightbox } from './ImageLightbox';
import { ShipmentProgressBar } from './ShipmentProgressBar';
import { isWonPrizeAdminVerified } from '../lib/wonShipmentTracking';

interface UserWonPrizesTabProps {
  onOpenDeposit: () => void;
  onOpenTracking?: (trackingNumber?: string) => void;
}

const COUNTRY_OPTIONS = [
  'United States',
  'Canada',
  'United Kingdom',
  'Germany',
  'United Arab Emirates',
  'Australia',
  'Japan',
  'France',
  'Netherlands',
  'Switzerland',
  'Singapore',
  'Nigeria',
  'South Africa',
  'Other International Destination',
];

const DELIVERY_METHODS = [
  { id: 'enclosed_carrier', label: 'Enclosed Climate-Controlled Carrier (US / EU)' },
  { id: 'air_freight_intl', label: 'Priority International Air Freight (7-12 Days)' },
  { id: 'ocean_roro_intl', label: 'Insured Ocean RoRo / Containerized Vessel' },
  { id: 'delivery_hub_pickup', label: 'Apex Regional Delivery Center Pickup' },
];

export const UserWonPrizesTab: React.FC<UserWonPrizesTabProps> = ({ onOpenDeposit, onOpenTracking }) => {
  const {
    currentUser,
    wonPrizes,
    activeDepositBalanceUsd,
    freeWinBalanceUsd,
    submitWonPrizeShippingAndPayFees,
    formatCurrency,
    selectedCurrencyCode,
    showToast,
    requireVerifiedBenefitsForAction,
  } = useApp();

  // Filter prizes belonging to current user (fallback cleanly for demo Alex Vance)
  const myPrizes = wonPrizes.filter((p) => {
    if (!currentUser) return false;
    return (
      p.userId === currentUser.id ||
      p.userEmail?.toLowerCase() === currentUser.email?.toLowerCase() ||
      (currentUser.id === 'usr-alex-001' && p.userId === 'usr-apex-001')
    );
  });

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [formsByPrize, setFormsByPrize] = useState<
    Record<string, NonNullable<WonPrizeItem['shippingAddress']>>
  >({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const getForm = (prize: WonPrizeItem): NonNullable<WonPrizeItem['shippingAddress']> => {
    const defaults: NonNullable<WonPrizeItem['shippingAddress']> = {
      fullName: currentUser?.name || '',
      country: 'United States',
      street: '',
      apartmentOrSuite: '',
      city: '',
      state: '',
      zipCode: '',
      phone: currentUser?.phone || '',
      deliveryMethod: prize.prizeType === 'vehicle' ? 'ocean_roro_intl' : 'air_freight_intl',
      deliveryNotes: '',
    };
    const existing = formsByPrize[prize.id] ?? prize.shippingAddress;
    if (!existing) return defaults;
    return {
      fullName: existing.fullName ?? defaults.fullName,
      country: existing.country ?? defaults.country,
      street: existing.street ?? '',
      apartmentOrSuite: existing.apartmentOrSuite ?? '',
      city: existing.city ?? '',
      state: existing.state ?? '',
      zipCode: existing.zipCode ?? '',
      phone: existing.phone ?? defaults.phone,
      deliveryMethod: existing.deliveryMethod ?? defaults.deliveryMethod,
      deliveryNotes: existing.deliveryNotes ?? '',
    };
  };

  const updateFormField = (
    prize: WonPrizeItem,
    field: keyof NonNullable<WonPrizeItem['shippingAddress']>,
    value: string
  ) => {
    const current = getForm(prize);
    setFormsByPrize((prev) => ({
      ...prev,
      [prize.id]: { ...current, [field]: value },
    }));
  };

  const handlePayAndShip = async (prize: WonPrizeItem, method: 'wallet_usd' | 'deposit') => {
    if (!requireVerifiedBenefitsForAction('Free Vehicle Shipment & Fee Activation')) {
      return;
    }
    const form = getForm(prize);
    if (!form.fullName.trim() || !form.country.trim() || !form.street.trim() || !form.city.trim() || !form.zipCode.trim() || !form.phone.trim()) {
      showToast('Please complete all required international shipping & contact fields first.', 'error');
      return;
    }

    if (method === 'deposit') {
      showToast('Complete your crypto deposit first, then return here to settle shipping & documentation fees.', 'info');
      onOpenDeposit();
      return;
    }

    const totalFees = Number(
      ((prize.processingFeeUsd || 0) + (prize.shippingDocFeeUsd || 0) + (prize.shippingFreightFeeUsd || 0)).toFixed(2)
    );
    if (activeDepositBalanceUsd < totalFees) {
      showToast(
        `Verified deposit balance ($${activeDepositBalanceUsd.toFixed(2)}) is insufficient for the $${totalFees.toLocaleString()} vehicle shipping & documentation fees. Free promotional winnings ($${freeWinBalanceUsd.toFixed(2)}) cannot be used for vehicle fee settlement.`,
        'error'
      );
      onOpenDeposit();
      return;
    }

    setSubmittingId(prize.id);
    try {
      await submitWonPrizeShippingAndPayFees(prize.id, form, 'deposit');
    } finally {
      setSubmittingId(null);
    }
  };

  const isPrizeApproved = (prize: WonPrizeItem) => isWonPrizeAdminVerified(prize);

  const handleCopyTracking = (id: string, trackNum: string) => {
    navigator.clipboard?.writeText(trackNum).catch(() => {});
    setCopiedId(id);
    showToast(`Copied tracking number ${trackNum}`, 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h3 className="font-heading font-black text-xl sm:text-2xl text-white">
              Won Tesla Vehicles &amp; Hardware Prizes
            </h3>
          </div>
          <p className="text-xs text-zinc-400 max-w-2xl">
            Manage international &amp; domestic delivery for Tesla vehicles or products won via Spin-the-Wheel and Scratch Cards. Submit your destination details and settle required processing, export documentation, and carrier freight fees strictly from your <strong className="text-emerald-400">Verified Deposit Balance</strong> (free promo/win cash balances cannot be applied).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-4 py-2.5 rounded-2xl bg-zinc-900 border border-emerald-500/35 text-right">
            <span className="text-[10px] font-mono text-zinc-400 block uppercase">Verified Deposit Balance</span>
            <span className="font-heading font-black text-lg text-emerald-400 tabular-nums">
              {formatCurrency(activeDepositBalanceUsd, { includeCode: true })}
            </span>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-right">
            <span className="text-[10px] font-mono text-zinc-500 block uppercase">Free Win Balance (Excl.)</span>
            <span className="font-heading font-bold text-base text-amber-400 tabular-nums">
              {formatCurrency(freeWinBalanceUsd, { includeCode: true })}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenDeposit}
            className="px-4 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-red-950/40 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Deposit Funds</span>
          </button>
        </div>
      </div>

      {/* Prizes List */}
      {myPrizes.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-zinc-950 border border-zinc-800 space-y-3">
          <Package className="w-12 h-12 text-zinc-600 mx-auto" />
          <h4 className="font-heading font-bold text-lg text-white">No Vehicle or Product Prizes Yet</h4>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Win a Cybertruck Cyberbeast, Model S Plaid, or Apex Hardware Upgrade on the Spin-and-Win Wheel or Scratch Cards—your won items will appear right here for international shipping management.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {myPrizes.map((prize) => {
            const form = getForm(prize);
            const totalFees = Number(
              ((prize.processingFeeUsd || 0) + (prize.shippingDocFeeUsd || 0) + (prize.shippingFreightFeeUsd || 0)).toFixed(2)
            );
            const hasEnoughBalance = activeDepositBalanceUsd >= totalFees;

            return (
              <div
                key={prize.id}
                className="rounded-3xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Left Summary Column */}
                  <div className="lg:col-span-5 bg-zinc-900/50 border-b lg:border-b-0 lg:border-r border-zinc-800 p-6 flex flex-col justify-between space-y-5">
                    <div className="space-y-4">
                      <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-black border border-zinc-800 group">
                        <img
                          src={prize.image || '/promo-plaid.jpg'}
                          alt={prize.title || 'Tesla Won Prize'}
                          onClick={() => setLightboxIndex(myPrizes.findIndex((item) => item.id === prize.id))}
                          className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition duration-500"
                        />
                        <div className="absolute top-3 left-3 flex items-center gap-1.5 pointer-events-none">
                          <span className="px-2.5 py-1 rounded-full bg-amber-500 text-black text-[10px] font-mono font-black uppercase">
                            {prize.prizeType === 'vehicle' ? 'Tesla Vehicle Jackpot' : 'Hardware Prize'}
                          </span>
                        </div>
                        <div className="absolute top-3 right-3 pointer-events-none">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border ${
                              prize.feesPaid
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                : 'bg-red-600/25 text-red-300 border-red-500/40'
                            }`}
                          >
                            {prize.feesPaid ? 'FEES SETTLED' : 'FEES DUE'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(myPrizes.findIndex((item) => item.id === prize.id))}
                          className="absolute bottom-3 right-3 p-2 rounded-xl bg-black/75 hover:bg-red-600 border border-zinc-700 hover:border-red-500 text-white backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer"
                          title="Inspect prize photo"
                          aria-label={`Inspect ${prize.title || 'prize'} photo`}
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                          <span>Won via {prize.source || 'Wheel Spin'}</span>
                          <span>{prize.wonAt || ''}</span>
                        </div>
                        <h4 className="font-heading font-black text-xl text-white mt-1">{prize.title || 'Tesla Won Prize'}</h4>
                        <p className="text-xs text-zinc-400 font-mono mt-0.5">
                          {prize.vinAssigned ? `Allocated VIN: ${prize.vinAssigned}` : `SKU: ${prize.modelOrSku || prize.id}`}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
                        <span className="text-xs text-zinc-400">Estimated Prize Value</span>
                        <span className="font-heading font-black text-lg text-emerald-400 tabular-nums">
                          {formatCurrency(Number(prize.estimatedValueUsd || 0), { includeCode: true })}
                        </span>
                      </div>

                      {/* Itemized Processing & Shipping Documentation Cost Invoice */}
                      <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2 text-xs font-mono">
                        <div className="flex items-center gap-1.5 text-zinc-300 font-bold border-b border-zinc-800 pb-2 mb-1">
                          <FileText className="w-3.5 h-3.5 text-red-400" />
                          <span>Required Processing &amp; Export Invoice</span>
                        </div>
                        <div className="flex justify-between text-zinc-400">
                          <span>Title / Prize Processing Fee:</span>
                          <span className="text-white tabular-nums">{formatCurrency(Number(prize.processingFeeUsd || 0))}</span>
                        </div>
                        <div className="flex justify-between text-zinc-400">
                          <span>Shipping Documentation &amp; Customs:</span>
                          <span className="text-white tabular-nums">{formatCurrency(Number(prize.shippingDocFeeUsd || 0))}</span>
                        </div>
                        <div className="flex justify-between text-zinc-400">
                          <span>International Carrier Freight:</span>
                          <span className="text-white tabular-nums">{formatCurrency(Number(prize.shippingFreightFeeUsd || 0))}</span>
                        </div>
                        <div className="flex justify-between items-center border-t border-zinc-800 pt-2 text-sm font-bold">
                          <span className="text-zinc-200">Total Required Fees:</span>
                          <div className="text-right">
                            <span className="text-red-400 font-black tabular-nums block">
                              {formatCurrency(totalFees, { includeCode: true })}
                            </span>
                            {selectedCurrencyCode !== 'USD' && (
                              <span className="text-[10px] text-zinc-500">(${totalFees.toFixed(2)} USD base)</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <ShipmentProgressBar
                      prize={prize}
                      compact
                      onOpenTrackingMap={(trackNum) => onOpenTracking?.(trackNum)}
                    />
                  </div>

                  {/* Right Shipping Form or Paid Tracking Column */}
                  <div className="lg:col-span-7 p-6 flex flex-col justify-between space-y-5">
                    {prize.feesPaid ? (
                      <div className="space-y-5">
                        {isPrizeApproved(prize) ? (
                          <div className="p-5 rounded-2xl bg-emerald-950/25 border border-emerald-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                              <div className="space-y-1">
                                <h5 className="font-heading font-bold text-base text-white">
                                  Payment Verified &amp; Approved for Shipment
                                </h5>
                                <p className="text-xs text-zinc-300 leading-relaxed">
                                  Admin has verified your required deposit settlement and approved delivery. Use your assigned tracking number below for live transit telemetry.
                                </p>
                              </div>
                            </div>
                            {prize.trackingNumber && onOpenTracking && (
                              <button
                                type="button"
                                onClick={() => onOpenTracking(prize.trackingNumber)}
                                className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition"
                              >
                                <Truck className="w-4 h-4" />
                                <span>Track Shipment</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="p-5 rounded-2xl bg-cyan-950/25 border border-cyan-500/35 flex items-start gap-3">
                            <Clock className="w-6 h-6 text-cyan-400 shrink-0 mt-0.5" />
                            <div className="space-y-1">
                              <h5 className="font-heading font-bold text-base text-white">
                                Payment Submitted ({prize.paidAt ? String(prize.paidAt).slice(0, 10) : 'Today'}) — Pending Admin Verification
                              </h5>
                              <p className="text-xs text-zinc-300 leading-relaxed">
                                Your destination shipping address and deposit-funded fee payment have been received. Your official tracking number will be assigned and unlocked here as soon as Admin confirms and approves your shipment for dispatch.
                              </p>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-2">
                            <div>
                              <span className="text-[10px] text-zinc-500 block uppercase">Tracking Number</span>
                              {isPrizeApproved(prize) && prize.trackingNumber ? (
                                <span className="text-emerald-400 font-bold">{prize.trackingNumber}</span>
                              ) : (
                                <span className="text-cyan-300 font-semibold">Pending Admin Approval</span>
                              )}
                            </div>
                            {isPrizeApproved(prize) && prize.trackingNumber && (
                              <button
                                type="button"
                                onClick={() => handleCopyTracking(prize.id, prize.trackingNumber!)}
                                className="p-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 cursor-pointer"
                                title="Copy tracking number"
                              >
                                {copiedId === prize.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                              </button>
                            )}
                          </div>
                          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800">
                            <span className="text-[10px] text-zinc-500 block uppercase">Assigned Carrier</span>
                            <span className="text-white font-bold">{prize.carrierName || 'Apex Bonded Enclosed EV Carrier'}</span>
                          </div>
                          <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 sm:col-span-2">
                            <span className="text-[10px] text-zinc-500 block uppercase">Confirmed Destination Address</span>
                            <span className="text-zinc-200">
                              {prize.shippingAddress?.fullName} • {prize.shippingAddress?.street}
                              {prize.shippingAddress?.apartmentOrSuite ? `, ${prize.shippingAddress.apartmentOrSuite}` : ''},{' '}
                              {prize.shippingAddress?.city}, {prize.shippingAddress?.state} {prize.shippingAddress?.zipCode} —{' '}
                              <strong className="text-cyan-400">{prize.shippingAddress?.country}</strong>
                            </span>
                          </div>
                        </div>

                        {prize.notes && (
                          <div className="p-3.5 rounded-2xl bg-zinc-900/60 border border-zinc-800 text-xs text-zinc-300">
                            <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">Logistics Desk Notes</span>
                            {prize.notes}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                          <div className="flex items-center gap-2">
                            <Globe className="w-4 h-4 text-cyan-400" />
                            <h5 className="font-heading font-bold text-base text-white">
                              Complete Destination Shipping Details
                            </h5>
                          </div>
                          <span className="text-[10px] font-mono text-zinc-400 uppercase">Worldwide Delivery Supported</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="text-[11px] text-zinc-400 block mb-1">Full Legal Name (For Title &amp; Customs)*</label>
                            <input
                              type="text"
                              value={form.fullName ?? ''}
                              onChange={(e) => updateFormField(prize, 'fullName', e.target.value)}
                              placeholder="Alex Vance"
                              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white focus:border-red-500 outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] text-zinc-400 block mb-1">Destination Country*</label>
                            <select
                              value={form.country ?? 'United States'}
                              onChange={(e) => updateFormField(prize, 'country', e.target.value)}
                              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white focus:border-red-500 outline-none"
                            >
                              {COUNTRY_OPTIONS.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="text-[11px] text-zinc-400 block mb-1">Street Address / Port Delivery Street*</label>
                            <input
                              type="text"
                              value={form.street ?? ''}
                              onChange={(e) => updateFormField(prize, 'street', e.target.value)}
                              placeholder="Street number, road name, district"
                              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white focus:border-red-500 outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] text-zinc-400 block mb-1">City*</label>
                            <input
                              type="text"
                              value={form.city ?? ''}
                              onChange={(e) => updateFormField(prize, 'city', e.target.value)}
                              placeholder="City / Metro"
                              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white focus:border-red-500 outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] text-zinc-400 block mb-1">State / Province / Region</label>
                            <input
                              type="text"
                              value={form.state ?? ''}
                              onChange={(e) => updateFormField(prize, 'state', e.target.value)}
                              placeholder="State / Province"
                              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white focus:border-red-500 outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] text-zinc-400 block mb-1">Postal / ZIP Code*</label>
                            <input
                              type="text"
                              value={form.zipCode ?? ''}
                              onChange={(e) => updateFormField(prize, 'zipCode', e.target.value)}
                              placeholder="ZIP / Postal"
                              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white focus:border-red-500 outline-none"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] text-zinc-400 block mb-1">Contact Phone (Carrier SMS)*</label>
                            <input
                              type="text"
                              value={form.phone ?? ''}
                              onChange={(e) => updateFormField(prize, 'phone', e.target.value)}
                              placeholder="+1 555-000-0000"
                              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white focus:border-red-500 outline-none"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="text-[11px] text-zinc-400 block mb-1">Freight &amp; Customs Delivery Method</label>
                            <select
                              value={form.deliveryMethod ?? 'air_freight_intl'}
                              onChange={(e) => updateFormField(prize, 'deliveryMethod', e.target.value)}
                              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white focus:border-red-500 outline-none"
                            >
                              {DELIVERY_METHODS.map((dm) => (
                                <option key={dm.id} value={dm.id}>
                                  {dm.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="text-[11px] text-zinc-400 block mb-1">Customs / Gate Access Notes (Optional)</label>
                            <input
                              type="text"
                              value={form.deliveryNotes || ''}
                              onChange={(e) => updateFormField(prize, 'deliveryNotes', e.target.value)}
                              placeholder="Preferred clearance port, receiver ID details, delivery window..."
                              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-xl text-white focus:border-red-500 outline-none"
                            />
                          </div>
                        </div>

                        {!hasEnoughBalance && (
                          <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-500/40 flex items-start gap-2 text-xs text-amber-200">
                            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                            <span>
                              Verified Deposit Balance is short by{' '}
                              <strong>{formatCurrency(Math.max(0, totalFees - activeDepositBalanceUsd), { includeCode: true })}</strong>. Free promotional winnings ({formatCurrency(freeWinBalanceUsd, { includeCode: true })}) cannot be used for won-vehicle processing, documentation, or shipping fees — make a wallet deposit to proceed.
                            </span>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                          <button
                            type="button"
                            disabled={submittingId === prize.id || !hasEnoughBalance}
                            onClick={() => handlePayAndShip(prize, 'wallet_usd')}
                            className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-white font-heading font-bold text-xs shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-2 transition cursor-pointer"
                          >
                            <Wallet className="w-4 h-4" />
                            <span>
                              {submittingId === prize.id
                                ? 'Processing Shipment...'
                                : `Pay ${formatCurrency(totalFees)} from Verified Deposits & Ship`}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handlePayAndShip(prize, 'deposit')}
                            className="py-3 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                          >
                            <Truck className="w-4 h-4" />
                            <span>Deposit Funds to Pay Fees</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>All shipments include marine/transit insurance &amp; notarized title export packet.</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {/* Prize Lightbox */}
      <ImageLightbox
        isOpen={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        initialIndex={lightboxIndex ?? 0}
        images={myPrizes.map((p) => ({
          url: p.image || '/promo-plaid.jpg',
          title: p.title || 'Tesla Won Prize',
          subtitle: `Won via ${p.source || 'Wheel Spin'} • Estimated Value ${formatCurrency(Number(p.estimatedValueUsd || 0), { includeCode: true })}`,
          badge: p.prizeType === 'vehicle' ? 'Vehicle Prize' : 'Hardware Prize',
        }))}
      />
    </div>
  );
};
