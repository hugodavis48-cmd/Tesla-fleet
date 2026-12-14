import React, { useEffect, useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { WonPrizeItem } from '../types';
import { Trophy, Globe, Plus, Truck, CheckCircle2, Trash2, ShieldCheck, ShieldAlert, RefreshCw } from 'lucide-react';
import { getMemorySessionToken } from '../lib/sessionMemory';
import { sanitizeDisplayUrl } from '../lib/sanitizeUrl';

interface SecurityAuditRow {
  id: string;
  userId: string;
  category: string;
  amountUsd: number;
  depositConsumedUsd: number;
  freeWinConsumedUsd: number;
  depositRecordIdsUsed: string[];
  verifiedDepositBeforeUsd: number;
  verifiedDepositAfterUsd: number;
  outcome: 'approved' | 'rejected';
  rejectionCode?: string;
  reason: string;
  createdAt: string;
  signature: string;
}

export const AdminWonPrizesManager: React.FC = () => {
  const {
    wonPrizes,
    updateWonPrizeItem,
    saveWonPrizeAdminUpdate,
    approveWonPrizeShipment,
    createWonPrizeItem,
    deleteWonPrizeItem,
    allUsers,
  } = useApp();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [audits, setAudits] = useState<SecurityAuditRow[]>([]);
  const [loadingAudits, setLoadingAudits] = useState(false);

  const loadAudits = useCallback(async () => {
    setLoadingAudits(true);
    try {
      const tok = getMemorySessionToken();
      const res = await fetch('/api/security/transaction-audits?limit=25', {
        credentials: 'include',
        headers: tok ? { Authorization: `Bearer ${tok}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.audits)) {
          setAudits(data.audits);
        }
      }
    } catch {
      // ignore offline
    } finally {
      setLoadingAudits(false);
    }
  }, []);

  useEffect(() => {
    void loadAudits();
  }, [loadAudits]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTracking, setEditTracking] = useState('');
  const [editCarrier, setEditCarrier] = useState('');
  const [editStatus, setEditStatus] = useState<WonPrizeItem['shippingStatus']>('awaiting_details');
  const [editProcessingFee, setEditProcessingFee] = useState('450');
  const [editDocFee, setEditDocFee] = useState('320');
  const [editFreightFee, setEditFreightFee] = useState('1150');

  const [showGrantForm, setShowGrantForm] = useState(false);
  const [grantForm, setGrantForm] = useState({
    userId: allUsers[0]?.id || 'usr-alex-001',
    prizeType: 'vehicle' as 'vehicle' | 'product',
    title: '2026 Tesla Cybertruck Cyberbeast',
    estimatedValueUsd: 99990,
    processingFeeUsd: 450,
    shippingDocFeeUsd: 350,
    shippingFreightFeeUsd: 1200,
    source: 'Wheel Spin' as 'Wheel Spin' | 'Scratch & Win',
  });

  const [editApproved, setEditApproved] = useState(false);

  const handleOpenEdit = (prize: WonPrizeItem) => {
    setEditingId(prize.id);
    setEditTracking(prize.trackingNumber || '');
    setEditCarrier(prize.carrierName || 'Apex Bonded Enclosed EV Carrier');
    setEditStatus(prize.shippingStatus ?? 'awaiting_details');
    setEditProcessingFee(String(prize.processingFeeUsd ?? 0));
    setEditDocFee(String(prize.shippingDocFeeUsd ?? 0));
    setEditFreightFee(String(prize.shippingFreightFeeUsd ?? 0));
    setEditApproved(
      Boolean(prize.adminApprovedForShipment) ||
        prize.shippingStatus === 'approved' ||
        prize.shippingStatus === 'documentation_ready' ||
        prize.shippingStatus === 'shipped' ||
        prize.shippingStatus === 'delivered'
    );
  };

  const handleSaveEdit = async (id: string) => {
    const p = Number(editProcessingFee) || 0;
    const d = Number(editDocFee) || 0;
    const f = Number(editFreightFee) || 0;
    const approvedByStatus =
      editStatus === 'approved' ||
      editStatus === 'documentation_ready' ||
      editStatus === 'shipped' ||
      editStatus === 'delivered';
    await saveWonPrizeAdminUpdate(id, {
      trackingNumber: editTracking.trim() || undefined,
      carrierName: editCarrier,
      shippingStatus: editStatus,
      adminApprovedForShipment: editApproved || approvedByStatus,
      paymentVerifiedByAdmin: editApproved,
      feesPaid: editApproved ? true : undefined,
      processingFeeUsd: p,
      shippingDocFeeUsd: d,
      shippingFreightFeeUsd: f,
      totalFeesUsd: Number((p + d + f).toFixed(2)),
    });
    setEditingId(null);
  };

  const handleApproveShipment = async (prize: WonPrizeItem) => {
    setApprovingId(prize.id);
    try {
      await approveWonPrizeShipment(prize.id, {
        trackingNumber: prize.trackingNumber || undefined,
        carrierName: prize.carrierName || 'Apex Bonded Enclosed EV Carrier',
        shippingStatus: 'approved',
        confirmPaymentVerified: true,
      });
    } finally {
      setApprovingId(null);
    }
  };

  const handleGrantPrize = (e: React.FormEvent) => {
    e.preventDefault();
    const targetUser = allUsers.find((u) => u.id === grantForm.userId) || allUsers[0];
    const totalFees = Number(
      (grantForm.processingFeeUsd + grantForm.shippingDocFeeUsd + grantForm.shippingFreightFeeUsd).toFixed(2)
    );
    createWonPrizeItem({
      userId: targetUser?.id || 'usr-alex-001',
      userName: targetUser?.name || 'Alex Vance',
      userEmail: targetUser?.email || 'alex.vance@aptfleet.store',
      prizeType: grantForm.prizeType,
      title: grantForm.title,
      modelOrSku: grantForm.prizeType === 'vehicle' ? 'TSLA-PRIZE-2026' : 'APEX-HW-2026',
      image: '/promo-cyberbeast.jpg',
      estimatedValueUsd: grantForm.estimatedValueUsd,
      source: grantForm.source,
      vinAssigned:
        grantForm.prizeType === 'vehicle'
          ? `7G2CEHED${Math.floor(100000 + Math.random() * 899999)}`
          : undefined,
      processingFeeUsd: grantForm.processingFeeUsd,
      shippingDocFeeUsd: grantForm.shippingDocFeeUsd,
      shippingFreightFeeUsd: grantForm.shippingFreightFeeUsd,
      totalFeesUsd: totalFees,
      feesPaid: false,
      shippingStatus: 'awaiting_details',
    });
    setShowGrantForm(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 text-xs">
      <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="font-heading font-bold text-lg text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            Won Vehicles &amp; Hardware International Shipping Desk
          </h4>
          <p className="text-zinc-400 text-xs mt-0.5">
            Adjust processing, export documentation, and freight invoices, dispatch tracking numbers, or award a Tesla vehicle/product prize to a member.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowGrantForm((v) => !v)}
          className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showGrantForm ? 'Close Form' : 'Award Won Prize to User'}</span>
        </button>
      </div>

      {showGrantForm && (
        <form onSubmit={handleGrantPrize} className="p-5 rounded-3xl bg-zinc-950 border border-amber-500/30 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">Member Account</label>
            <select
              value={grantForm.userId ?? ''}
              onChange={(e) => setGrantForm({ ...grantForm, userId: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white"
            >
              {allUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">Prize Category</label>
            <select
              value={grantForm.prizeType ?? 'vehicle'}
              onChange={(e) => setGrantForm({ ...grantForm, prizeType: e.target.value as 'vehicle' | 'product' })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white"
            >
              <option value="vehicle">Tesla Vehicle</option>
              <option value="product">Hardware / Accessory Product</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">Prize Title</label>
            <input
              type="text"
              required
              value={grantForm.title ?? ''}
              onChange={(e) => setGrantForm({ ...grantForm, title: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white"
            />
          </div>
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">Estimated Value (USD)</label>
            <input
              type="number"
              value={grantForm.estimatedValueUsd ?? 0}
              onChange={(e) => setGrantForm({ ...grantForm, estimatedValueUsd: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">Processing + Doc Fees (USD)</label>
            <input
              type="number"
              value={(grantForm.processingFeeUsd ?? 0) + (grantForm.shippingDocFeeUsd ?? 0)}
              onChange={(e) =>
                setGrantForm({
                  ...grantForm,
                  processingFeeUsd: Math.round(Number(e.target.value) * 0.55),
                  shippingDocFeeUsd: Math.round(Number(e.target.value) * 0.45),
                })
              }
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white font-mono"
            />
          </div>
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">Intl Carrier Freight Fee (USD)</label>
            <input
              type="number"
              value={grantForm.shippingFreightFeeUsd ?? 0}
              onChange={(e) => setGrantForm({ ...grantForm, shippingFreightFeeUsd: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white font-mono"
            />
          </div>
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer">
              Confirm &amp; Dispatch Prize to User Dashboard
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {wonPrizes.map((prize) => {
          const isEditing = editingId === prize.id;
          const totalFees =
            (Number(prize.processingFeeUsd) || 0) +
            (Number(prize.shippingDocFeeUsd) || 0) +
            (Number(prize.shippingFreightFeeUsd) || 0);
          const safeTitle = prize.title || 'Tesla Promotional Prize';
          const safeUserName = prize.userName || prize.userId || 'Apex Member';
          const safeUserEmail = prize.userEmail || 'N/A';
          const safeEstimatedValue = Number(prize.estimatedValueUsd || 0);
          const safeShippingStatus = (prize.shippingStatus || 'awaiting_details').replace(/_/g, ' ');
          const safeImage = prize.image || '/promo-plaid.jpg';
          const isApproved =
            Boolean(prize.adminApprovedForShipment) ||
            prize.shippingStatus === 'approved' ||
            prize.shippingStatus === 'documentation_ready' ||
            prize.shippingStatus === 'shipped' ||
            prize.shippingStatus === 'delivered';
          const hasAddress = Boolean(prize.addressConfirmed ?? prize.shippingAddress?.street);

          return (
            <div key={prize.id} className="p-5 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src={sanitizeDisplayUrl(safeImage, '/promo-plaid.jpg')}
                    alt={safeTitle}
                    className="w-20 h-14 rounded-xl object-cover border border-zinc-800 shrink-0"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading font-bold text-base text-white">{safeTitle}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                          prize.feesPaid
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                            : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                        }`}
                      >
                        {prize.feesPaid ? 'FEES PAID' : 'FEES UNPAID'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                          isApproved
                            ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                            : prize.feesPaid
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                            : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                        }`}
                      >
                        {isApproved
                          ? `VERIFIED & TRACKABLE (${prize.trackingNumber || 'TRACKING SET'})`
                          : prize.feesPaid
                          ? 'PENDING ADMIN VERIFICATION'
                          : hasAddress
                          ? 'ADDRESS SAVED'
                          : 'NO ADDRESS'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-[10px] font-mono text-zinc-300 uppercase">
                        {safeShippingStatus}
                      </span>
                    </div>
                    <p className="text-zinc-400 font-mono text-[11px] mt-0.5">
                      Winner: <strong className="text-white">{safeUserName}</strong> ({safeUserEmail}) • Value: ${safeEstimatedValue.toLocaleString()}
                    </p>
                    {prize.shippingAddress && (
                      <p className="text-cyan-400 text-[11px] mt-1 flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Destination: {prize.shippingAddress.street ? `${prize.shippingAddress.street}, ` : ''}
                          {prize.shippingAddress.city || 'N/A'}, {prize.shippingAddress.country || 'N/A'} ({prize.shippingAddress.deliveryMethod || 'Standard Freight'})
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 font-mono text-right">
                    <span className="text-[10px] text-zinc-500 block">Required Fees (Deposit-Only)</span>
                    <span className="font-bold text-white tabular-nums">${totalFees.toLocaleString()} USD</span>
                  </div>
                  {!isApproved && (
                    <button
                      type="button"
                      disabled={approvingId === prize.id}
                      onClick={() => void handleApproveShipment(prize)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold cursor-pointer flex items-center gap-1.5"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>
                        {approvingId === prize.id
                          ? 'Approving...'
                          : 'Verify Payment & Approve Shipment'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateWonPrizeItem(prize.id, { feesPaid: !prize.feesPaid })}
                    className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-semibold cursor-pointer"
                  >
                    {prize.feesPaid ? 'Mark Unpaid' : 'Mark Paid'}
                  </button>
                  <button
                    type="button"
                    onClick={() => (isEditing ? setEditingId(null) : handleOpenEdit(prize))}
                    className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer flex items-center gap-1"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>{isEditing ? 'Close' : 'Manage Logistics'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmDeleteId === prize.id) {
                        deleteWonPrizeItem(prize.id);
                        setConfirmDeleteId(null);
                      } else {
                        setConfirmDeleteId(prize.id);
                      }
                    }}
                    className={`px-2.5 py-2 rounded-xl border font-bold cursor-pointer flex items-center gap-1 ${
                      confirmDeleteId === prize.id
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : 'bg-zinc-900 hover:bg-rose-950/60 border-zinc-700 text-rose-400'
                    }`}
                    title="Delete won prize entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {confirmDeleteId === prize.id && <span>Confirm</span>}
                  </button>
                </div>
              </div>

              {isEditing && (
                <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Shipping Pipeline Status</label>
                    <select
                      value={editStatus ?? 'awaiting_details'}
                      onChange={(e) => setEditStatus(e.target.value as WonPrizeItem['shippingStatus'])}
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white"
                    >
                      <option value="awaiting_details">Awaiting Shipping Details</option>
                      <option value="fees_paid_processing">Fees Paid &amp; Processing</option>
                      <option value="approved">Approved</option>
                      <option value="documentation_ready">Export Documentation Ready</option>
                      <option value="shipped">Shipped / In Transit</option>
                      <option value="delivered">Delivered to Winner</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Tracking Number</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={editTracking ?? ''}
                        onChange={(e) => setEditTracking(e.target.value)}
                        placeholder="APX-EXP-..."
                        className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setEditTracking(`APX-EXP-${Date.now().toString(36).toUpperCase()}`)}
                        className="px-2.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-cyan-300 font-mono text-[10px] font-bold shrink-0 cursor-pointer"
                        title="Generate Tracking #"
                      >
                        Gen #
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Assigned Carrier</label>
                    <input
                      type="text"
                      value={editCarrier ?? ''}
                      onChange={(e) => setEditCarrier(e.target.value)}
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Processing Fee (USD)</label>
                    <input
                      type="number"
                      value={editProcessingFee ?? '0'}
                      onChange={(e) => setEditProcessingFee(e.target.value)}
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Documentation Fee (USD)</label>
                    <input
                      type="number"
                      value={editDocFee ?? '0'}
                      onChange={(e) => setEditDocFee(e.target.value)}
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-zinc-400 uppercase block mb-1">Carrier Freight Fee (USD)</label>
                    <input
                      type="number"
                      value={editFreightFee ?? '0'}
                      onChange={(e) => setEditFreightFee(e.target.value)}
                      className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editApproved)}
                        onChange={(e) => setEditApproved(e.target.checked)}
                        className="rounded border-zinc-700 bg-zinc-950 text-emerald-500"
                      />
                      <span>Payment Verified &amp; Approved for Delivery/Tracking</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(prize.id)}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Save Logistics &amp; Fee Invoice
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Server-Side Deposit Cross-Reference & Anti-Manipulation Audit Log */}
      <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h5 className="font-heading font-bold text-base text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Server Deposit Cross-Reference &amp; Anti-Manipulation Audits
            </h5>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Live HMAC-signed ledger verifying every spin payment, scratch card purchase, and won-vehicle shipping fee against actual user deposit records.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadAudits()}
            disabled={loadingAudits}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAudits ? 'animate-spin' : ''}`} />
            <span>Refresh Audits</span>
          </button>
        </div>

        {audits.length === 0 ? (
          <p className="text-zinc-500 text-xs font-mono py-4 text-center">
            No validated deposit cross-reference events recorded yet in this session.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 font-mono uppercase">
                  <th className="py-2 pr-3">Outcome</th>
                  <th className="py-2 pr-3">User ID</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2 pr-3">Deposit Consumed</th>
                  <th className="py-2 pr-3">Deposit Records</th>
                  <th className="py-2">Reason / Signature</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {audits.map((row) => (
                  <tr key={row.id} className="hover:bg-zinc-900/40">
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {row.outcome === 'approved' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-mono font-bold">
                          <ShieldCheck className="w-3 h-3" /> APPROVED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-400 font-mono font-bold">
                          <ShieldAlert className="w-3 h-3" /> {row.rejectionCode || 'REJECTED'}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-zinc-200">{row.userId || 'N/A'}</td>
                    <td className="py-2.5 pr-3 font-mono text-amber-300 uppercase">{(row.category || 'transaction').replace(/_/g, ' ')}</td>
                    <td className="py-2.5 pr-3 font-mono text-white font-bold tabular-nums">${Number(row.amountUsd || 0).toLocaleString()}</td>
                    <td className="py-2.5 pr-3 font-mono text-emerald-300 tabular-nums">
                      ${Number(row.depositConsumedUsd || 0).toLocaleString()} <span className="text-zinc-500">({Number(row.freeWinConsumedUsd || 0) > 0 ? `+$${Number(row.freeWinConsumedUsd || 0).toLocaleString()} fw` : 'dep-only'})</span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-zinc-400 max-w-[160px] truncate" title={(row.depositRecordIdsUsed || []).join(', ')}>
                      {(row.depositRecordIdsUsed || []).length > 0 ? row.depositRecordIdsUsed.join(', ') : '—'}
                    </td>
                    <td className="py-2.5 text-zinc-300">
                      <div>{row.reason || 'Verified'}</div>
                      <div className="text-[10px] font-mono text-zinc-500">sig: {(row.signature || '').slice(0, 14)}…</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
