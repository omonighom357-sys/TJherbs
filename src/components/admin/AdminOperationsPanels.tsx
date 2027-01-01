import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Check, Plus, Printer, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatFirestoreTimestamp, formatNaira } from '../../lib/format';
import { NIGERIAN_STATES } from '../../lib/mediaAssets';
import {
  adminUpdateOrder,
  deleteCoupon,
  deleteDeliveryZone,
  deleteReview,
  moderateReview,
  saveCoupon,
  saveDeliveryZone,
  updateContactMessageStatus,
} from '../../lib/storeService';
import {
  ORDER_STATUSES,
  type ContactMessage,
  type Coupon,
  type DeliveryType,
  type DeliveryZone,
  type Order,
  type OrderStatus,
  type PaymentStatus,
  type Review,
  type UserProfile,
} from '../../types/store';

// ---- Orders Management ----
export const AdminOrdersPanel: React.FC<{ orders: Order[]; onRefresh: () => Promise<void> }> = ({
  orders,
  onRefresh,
}) => {
  const { toast } = useStore();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [editStatus, setEditStatus] = useState<OrderStatus>('Pending Payment');
  const [editPayStatus, setEditPayStatus] = useState<PaymentStatus>('Pending');
  const [editRef, setEditRef] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return `${o.orderNumber} ${o.customerName} ${o.customerEmail} ${o.customerPhone}`.toLowerCase().includes(q);
    });
  }, [orders, search, statusFilter]);

  const openOrder = (o: Order) => {
    setSelectedOrder(o);
    setEditStatus(o.status);
    setEditPayStatus(o.paymentStatus);
    setEditRef(o.paymentReference || '');
    setEditNotes(o.adminNotes || '');
  };

  const handleSave = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    try {
      await adminUpdateOrder(selectedOrder, {
        status: editStatus,
        paymentStatus: editPayStatus,
        paymentReference: editRef,
        adminNotes: editNotes,
      });
      await onRefresh();
      setSelectedOrder(null);
      toast('Order status updated.', 'success');
    } catch {
      toast('Unable to update order.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order number or customer..."
          className="min-h-[40px] flex-1 min-w-[220px] border border-[#D8CFC0] bg-white px-3 text-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[40px] border border-[#D8CFC0] bg-white px-3 text-sm"
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto border border-[#E4DDD0] bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-[#E4DDD0] bg-[#F3EFE6]/70 text-xs font-semibold text-[#525C55]">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">State</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4DDD0]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[#525C55]">
                  No orders found.
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#FBF9F4]">
                  <td className="tabular-nums px-4 py-3 font-medium text-[#143225]">{o.orderNumber}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#1B1E1B]">{o.customerName}</p>
                    <p className="text-xs text-[#525C55]">{o.customerPhone}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#525C55]">{o.deliveryState}</td>
                  <td className="tabular-nums px-4 py-3 font-semibold">{formatNaira(o.totalAmount)}</td>
                  <td className="px-4 py-3 text-xs text-[#525C55]">{o.paymentStatus}</td>
                  <td className="px-4 py-3 text-xs font-medium text-[#8E7039]">{o.status}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openOrder(o)}
                      className="border border-[#143225]/30 px-3 py-1.5 text-xs font-medium text-[#143225] hover:bg-[#143225] hover:text-[#FBF9F4]"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-[#FBF9F4] p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E4DDD0] pb-4">
              <div>
                <h3 className="tabular-nums font-serif text-2xl font-semibold text-[#143225]">
                  {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#525C55]">{formatFirestoreTimestamp(selectedOrder.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 border border-[#D8CFC0] px-3 py-1.5 text-xs text-[#525C55]"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>

            <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-[#525C55]">Customer</p>
                <p className="mt-1 font-medium">{selectedOrder.customerName}</p>
                <p className="text-xs text-[#525C55]">{selectedOrder.customerEmail}</p>
                <p className="text-xs text-[#525C55]">{selectedOrder.customerPhone}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#525C55]">Delivery Address</p>
                <p className="mt-1 text-xs text-[#1B1E1B]">{selectedOrder.deliveryAddress}</p>
                <p className="text-xs text-[#525C55]">
                  {selectedOrder.deliveryCity}, {selectedOrder.deliveryState} ({selectedOrder.deliveryZoneName})
                </p>
              </div>
            </div>

            <ul className="mt-5 divide-y divide-[#E4DDD0] border-y border-[#E4DDD0] py-2 text-sm">
              {selectedOrder.items.map((item, idx) => (
                <li key={idx} className="flex justify-between py-2">
                  <span>
                    {item.name} {item.sizeName ? `(${item.sizeName})` : ''} × {item.quantity}
                  </span>
                  <span className="tabular-nums font-medium">{formatNaira(item.lineTotal)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#143225]">Order Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                  className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] bg-white px-3 text-sm"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#143225]">Payment Status</label>
                <select
                  value={editPayStatus}
                  onChange={(e) => setEditPayStatus(e.target.value as PaymentStatus)}
                  className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] bg-white px-3 text-sm"
                >
                  {(['Pending', 'Verification Submitted', 'Paid', 'Failed', 'Refunded'] as PaymentStatus[]).map(
                    (ps) => (
                      <option key={ps} value={ps}>
                        {ps}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#143225]">Payment Reference</label>
                <input
                  value={editRef}
                  onChange={(e) => setEditRef(e.target.value)}
                  className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] bg-white px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#143225]">Internal Admin Notes</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="mt-1 w-full border border-[#D8CFC0] bg-white p-2.5 text-sm"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="border border-[#D8CFC0] px-5 py-2 text-sm text-[#525C55]"
              >
                Close
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="bg-[#143225] px-6 py-2 text-sm font-medium text-[#FBF9F4]"
              >
                {saving ? 'Saving...' : 'Save Order Update'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ---- Customers ----
export const AdminCustomersPanel: React.FC<{ customers: UserProfile[]; orders: Order[] }> = ({
  customers,
  orders,
}) => {
  const [search, setSearch] = useState('');
  const filtered = customers.filter((c) =>
    `${c.displayName} ${c.email} ${c.phone || ''}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="space-y-4">
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search registered customers..."
        className="min-h-[40px] w-full max-w-md border border-[#D8CFC0] bg-white px-3 text-sm"
      />
      <div className="overflow-x-auto border border-[#E4DDD0] bg-white">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-[#E4DDD0] bg-[#F3EFE6]/70 text-xs font-semibold text-[#525C55]">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Total Spend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4DDD0]">
            {filtered.map((c) => {
              const userOrders = orders.filter((o) => o.userId === c.uid);
              const spend = userOrders.reduce((s, o) => s + o.totalAmount, 0);
              return (
                <tr key={c.uid}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#1B1E1B]">{c.displayName}</p>
                    <p className="text-xs text-[#525C55]">{c.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#525C55]">{c.phone || '—'}</td>
                  <td className="tabular-nums px-4 py-3">{userOrders.length}</td>
                  <td className="tabular-nums px-4 py-3 font-medium">{formatNaira(spend)}</td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[#525C55]">
                  No registered customers found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ---- Delivery Zones ----
export const AdminDeliveryPanel: React.FC<{ zones: DeliveryZone[]; onRefresh: () => Promise<void> }> = ({
  zones,
  onRefresh,
}) => {
  const { toast } = useStore();
  const [name, setName] = useState('');
  const [type, setType] = useState<DeliveryType>('nationwide');
  const [fee, setFee] = useState('');
  const [freeAbove, setFreeAbove] = useState('');
  const [estimatedDays, setEstimatedDays] = useState('');
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveDeliveryZone({
        name,
        type,
        states: type === 'local' ? selectedStates : [],
        fee: Number(fee) || 0,
        freeAbove: freeAbove ? Number(freeAbove) : undefined,
        estimatedDays,
        notes,
        active: true,
      });
      setName('');
      setFee('');
      setFreeAbove('');
      setEstimatedDays('');
      setSelectedStates([]);
      setNotes('');
      await onRefresh();
      toast('Delivery zone saved.', 'success');
    } catch {
      toast('Could not save delivery zone.', 'error');
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-7">
        {zones.length === 0 ? (
          <p className="border border-[#E4DDD0] bg-white p-6 text-sm text-[#525C55]">
            No delivery zones configured yet. Add local, nationwide, pickup, or custom delivery options.
          </p>
        ) : (
          zones.map((z) => (
            <div key={z.id} className="flex items-start justify-between border border-[#E4DDD0] bg-white p-4">
              <div>
                <p className="font-semibold text-[#143225]">{z.name}</p>
                <p className="text-xs text-[#525C55]">
                  {z.type} · <span className="tabular-nums font-medium">{z.fee === 0 ? 'Free' : formatNaira(z.fee)}</span>
                  {z.estimatedDays ? ` · ${z.estimatedDays}` : ''}
                </p>
                {z.freeAbove ? (
                  <p className="text-xs text-[#8E7039]">Free above {formatNaira(z.freeAbove)}</p>
                ) : null}
                {z.states.length > 0 && (
                  <p className="mt-1 text-xs text-[#525C55]">States: {z.states.join(', ')}</p>
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  await deleteDeliveryZone(z.id);
                  await onRefresh();
                  toast('Zone removed.', 'info');
                }}
                className="p-1.5 text-[#525C55] hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleCreate} className="space-y-3 border border-[#E4DDD0] bg-white p-6 lg:col-span-5">
        <h3 className="font-serif text-2xl font-semibold text-[#143225]">Add Delivery Zone</h3>
        <input
          required
          placeholder="Zone name (e.g. Lagos Express)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value as DeliveryType)}
          className="min-h-[40px] w-full border border-[#D8CFC0] bg-white px-3 text-sm"
        >
          <option value="local">Local Delivery</option>
          <option value="nationwide">Nationwide Delivery</option>
          <option value="pickup">Store Pickup</option>
          <option value="custom">Custom Arrangement</option>
        </select>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min={0}
            required
            placeholder="Fee (₦)"
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            className="min-h-[40px] border border-[#D8CFC0] px-3 text-sm tabular-nums"
          />
          <input
            type="number"
            min={0}
            placeholder="Free above (₦)"
            value={freeAbove}
            onChange={(e) => setFreeAbove(e.target.value)}
            className="min-h-[40px] border border-[#D8CFC0] px-3 text-sm tabular-nums"
          />
        </div>
        <input
          placeholder="Est. delivery time (e.g. 2–4 business days)"
          value={estimatedDays}
          onChange={(e) => setEstimatedDays(e.target.value)}
          className="min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
        />
        {type === 'local' && (
          <div className="max-h-36 overflow-y-auto border border-[#D8CFC0] p-2">
            <p className="mb-1 text-[11px] font-medium text-[#525C55]">Select states for this local zone:</p>
            <div className="grid grid-cols-2 gap-1 text-xs">
              {NIGERIAN_STATES.map((st) => (
                <label key={st} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={selectedStates.includes(st)}
                    onChange={(e) =>
                      setSelectedStates((prev) =>
                        e.target.checked ? [...prev, st] : prev.filter((x) => x !== st),
                      )
                    }
                  />
                  {st}
                </label>
              ))}
            </div>
          </div>
        )}
        <textarea
          rows={2}
          placeholder="Notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full border border-[#D8CFC0] p-2.5 text-sm"
        />
        <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 bg-[#143225] py-2.5 text-sm font-medium text-[#FBF9F4]">
          <Plus className="h-4 w-4" />
          Save Zone
        </button>
      </form>
    </div>
  );
};

// ---- Promotions / Coupons ----
export const AdminPromotionsPanel: React.FC<{ coupons: Coupon[]; onRefresh: () => Promise<void> }> = ({
  coupons,
  onRefresh,
}) => {
  const { toast } = useStore();
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percent' | 'fixed'>('percent');
  const [value, setValue] = useState('');
  const [minOrder, setMinOrder] = useState('0');
  const [description, setDescription] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveCoupon({
        code: code.toUpperCase(),
        type,
        value: Number(value) || 0,
        minOrderAmount: Number(minOrder) || 0,
        usageCount: 0,
        description,
        active: true,
      });
      setCode('');
      setValue('');
      setMinOrder('0');
      setDescription('');
      await onRefresh();
      toast('Coupon created.', 'success');
    } catch {
      toast('Could not save coupon. Use uppercase letters/numbers only.', 'error');
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-7">
        {coupons.length === 0 ? (
          <p className="border border-[#E4DDD0] bg-white p-6 text-sm text-[#525C55]">
            No coupons created yet.
          </p>
        ) : (
          coupons.map((c) => (
            <div key={c.code} className="flex items-center justify-between border border-[#E4DDD0] bg-white p-4">
              <div>
                <p className="font-semibold tracking-wider text-[#143225]">{c.code}</p>
                <p className="tabular-nums text-xs text-[#525C55]">
                  {c.type === 'percent' ? `${c.value}% off` : `${formatNaira(c.value)} off`} · Min order{' '}
                  {formatNaira(c.minOrderAmount)}
                </p>
                {c.description && <p className="text-xs text-[#525C55]">{c.description}</p>}
              </div>
              <button
                type="button"
                onClick={async () => {
                  await deleteCoupon(c.code);
                  await onRefresh();
                  toast('Coupon deleted.', 'info');
                }}
                className="p-1.5 text-[#525C55] hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-3 border border-[#E4DDD0] bg-white p-6 lg:col-span-5">
        <h3 className="font-serif text-2xl font-semibold text-[#143225]">Create Coupon</h3>
        <input
          required
          placeholder="CODE (e.g. WELCOME10)"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          className="min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm uppercase"
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'percent' | 'fixed')}
            className="min-h-[40px] border border-[#D8CFC0] bg-white px-3 text-sm"
          >
            <option value="percent">Percentage (%)</option>
            <option value="fixed">Fixed Amount (₦)</option>
          </select>
          <input
            type="number"
            min={1}
            required
            placeholder="Discount value"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-[40px] border border-[#D8CFC0] px-3 text-sm tabular-nums"
          />
        </div>
        <input
          type="number"
          min={0}
          placeholder="Minimum order amount (₦)"
          value={minOrder}
          onChange={(e) => setMinOrder(e.target.value)}
          className="min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm tabular-nums"
        />
        <input
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
        />
        <button type="submit" className="w-full bg-[#143225] py-2.5 text-sm font-medium text-[#FBF9F4]">
          Save Coupon
        </button>
      </form>
    </div>
  );
};

// ---- Reviews Moderation ----
export const AdminReviewsPanel: React.FC<{ reviews: Review[]; onRefresh: () => Promise<void> }> = ({
  reviews,
  onRefresh,
}) => {
  const { toast } = useStore();
  return (
    <div className="space-y-3">
      {reviews.length === 0 ? (
        <p className="border border-[#E4DDD0] bg-white p-6 text-sm text-[#525C55]">No reviews submitted yet.</p>
      ) : (
        reviews.map((r) => (
          <div key={r.id} className="flex flex-wrap items-start justify-between gap-4 border border-[#E4DDD0] bg-white p-4">
            <div className="max-w-2xl">
              <p className="text-xs text-[#525C55]">
                <strong className="text-[#143225]">{r.authorName}</strong> · {r.rating}/5 · Status:{' '}
                <strong className="text-[#8E7039]">{r.status}</strong>
              </p>
              {r.title && <p className="mt-1 font-medium text-[#1B1E1B]">{r.title}</p>}
              <p className="mt-1 text-sm text-[#525C55]">{r.comment}</p>
            </div>
            <div className="flex items-center gap-2">
              {r.status !== 'approved' && (
                <button
                  type="button"
                  onClick={async () => {
                    await moderateReview(r, 'approved', r.verifiedPurchase);
                    await onRefresh();
                    toast('Review approved.', 'success');
                  }}
                  className="inline-flex items-center gap-1 bg-[#143225] px-3 py-1.5 text-xs text-[#FBF9F4]"
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await deleteReview(r.id);
                  await onRefresh();
                  toast('Review removed.', 'info');
                }}
                className="border border-[#D8CFC0] p-1.5 text-[#525C55] hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

// ---- Contact Messages ----
export const AdminMessagesPanel: React.FC<{
  messages: ContactMessage[];
  newsletterCount: number;
  onRefresh: () => Promise<void>;
}> = ({ messages, newsletterCount, onRefresh }) => {
  return (
    <div className="space-y-4">
      <div className="border border-[#E4DDD0] bg-[#F3EFE6]/60 px-4 py-3 text-xs text-[#143225]">
        Newsletter subscribers recorded: <strong className="tabular-nums">{newsletterCount}</strong>
      </div>
      {messages.length === 0 ? (
        <p className="border border-[#E4DDD0] bg-white p-6 text-sm text-[#525C55]">No contact enquiries yet.</p>
      ) : (
        messages.map((m) => (
          <div key={m.id} className="border border-[#E4DDD0] bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="font-semibold text-[#143225]">{m.subject}</p>
                <p className="text-xs text-[#525C55]">
                  {m.name} · {m.email} {m.phone ? `· ${m.phone}` : ''}
                </p>
              </div>
              <select
                value={m.status}
                onChange={async (e) => {
                  await updateContactMessageStatus(m.id, e.target.value as ContactMessage['status']);
                  await onRefresh();
                }}
                className="border border-[#D8CFC0] px-2.5 py-1 text-xs"
              >
                <option value="new">New</option>
                <option value="read">Read</option>
                <option value="replied">Replied</option>
              </select>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm text-[#525C55]">{m.message}</p>
          </div>
        ))
      )}
    </div>
  );
};

// ---- Reports ----
export const AdminReportsPanel: React.FC<{ orders: Order[] }> = ({ orders }) => {
  const byCategory = useMemo(() => {
    const totals: Record<string, number> = {
      herbal_medicine: 0,
      beauty_skincare: 0,
      perfumes_fragrances: 0,
    };
    for (const o of orders) {
      if (o.status === 'Cancelled') continue;
      for (const item of o.items) {
        totals[item.category] = (totals[item.category] || 0) + item.lineTotal;
      }
    }
    return [
      { name: 'Herbal Medicine', revenue: totals.herbal_medicine },
      { name: 'Beauty & Skincare', revenue: totals.beauty_skincare },
      { name: 'Perfumes', revenue: totals.perfumes_fragrances },
    ];
  }, [orders]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of orders) {
      if (o.status === 'Cancelled') continue;
      for (const item of o.items) {
        const cur = map.get(item.productId) || { name: item.name, qty: 0, revenue: 0 };
        cur.qty += item.quantity;
        cur.revenue += item.lineTotal;
        map.set(item.productId, cur);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 8);
  }, [orders]);

  return (
    <div className="space-y-8">
      <div className="border border-[#E4DDD0] bg-white p-6">
        <h3 className="font-serif text-2xl font-semibold text-[#143225]">Revenue by Category (₦)</h3>
        <div className="mt-5 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#525C55' }} />
              <YAxis tick={{ fontSize: 12, fill: '#525C55' }} />
              <Tooltip formatter={(val: unknown) => formatNaira(Number(val))} />
              <Bar dataKey="revenue" fill="#143225" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="border border-[#E4DDD0] bg-white p-6">
        <h3 className="font-serif text-2xl font-semibold text-[#143225]">Best-Selling Products</h3>
        {topProducts.length === 0 ? (
          <p className="mt-3 text-sm text-[#525C55]">No order data recorded yet.</p>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-[#E4DDD0] text-xs text-[#525C55]">
              <tr>
                <th className="py-2">Product</th>
                <th className="py-2 text-right">Units</th>
                <th className="py-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DDD0]">
              {topProducts.map((p) => (
                <tr key={p.name}>
                  <td className="py-2.5">{p.name}</td>
                  <td className="tabular-nums py-2.5 text-right">{p.qty}</td>
                  <td className="tabular-nums py-2.5 text-right font-medium">{formatNaira(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
