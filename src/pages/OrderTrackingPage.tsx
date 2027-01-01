import React, { useEffect, useState } from 'react';
import { PackageSearch } from 'lucide-react';
import { formatFirestoreTimestamp, formatNaira } from '../lib/format';
import { fetchOrderTracking } from '../lib/storeService';
import type { OrderStatus, OrderTracking } from '../types/store';

const FULFILLMENT_STEPS: OrderStatus[] = [
  'Pending Payment',
  'Payment Confirmed',
  'Processing',
  'Ready for Dispatch',
  'Shipped',
  'Delivered',
];

export const OrderTrackingPage: React.FC<{ initialOrderNumber?: string }> = ({ initialOrderNumber = '' }) => {
  const [queryNum, setQueryNum] = useState(initialOrderNumber);
  const [result, setResult] = useState<OrderTracking | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const performLookup = async (num: string) => {
    const cleaned = num.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setSearched(true);
    try {
      const data = await fetchOrderTracking(cleaned);
      setResult(data);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderNumber) performLookup(initialOrderNumber);
  }, [initialOrderNumber]);

  const currentIdx = result ? FULFILLMENT_STEPS.indexOf(result.status) : -1;

  return (
    <div className="min-h-[70vh] bg-[#07120D] py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <PackageSearch className="h-7 w-7 text-[#D6B97D]" strokeWidth={1.5} />
          <h1 className="font-serif text-4xl font-semibold text-[#F5F0E6]">Track Your Order</h1>
        </div>
        <p className="mt-2 text-sm text-[#9FB0A6]">
          Enter your TJ HERBS order number (for example TJH-2027-AB12CD) to view fulfillment status. Personal
          contact details are hidden on this public lookup page for privacy.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            performLookup(queryNum);
          }}
          className="mt-8 flex flex-col gap-3 sm:flex-row"
        >
          <input
            required
            value={queryNum}
            onChange={(e) => setQueryNum(e.target.value.toUpperCase())}
            placeholder="Enter order number..."
            className="min-h-[48px] flex-1 border border-white/15 bg-[#0B1C14] px-4 text-sm uppercase tracking-wider focus:border-[#D6B97D] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="min-h-[48px] bg-[#F5F0E6] px-8 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D] disabled:opacity-60"
          >
            {loading ? 'Checking...' : 'Track Order'}
          </button>
        </form>

        {searched && !loading && !result && (
          <div className="mt-8 border border-white/[0.09] bg-[#0B1C14] p-6 text-sm text-[#9FB0A6]">
            No order was found matching <strong className="text-[#F5F0E6]">{queryNum}</strong>. Please check the
            exact order number on your confirmation summary.
          </div>
        )}

        {result && (
          <div className="mt-10 border border-white/[0.09] bg-[#0B1C14] p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/[0.09] pb-5">
              <div>
                <p className="text-xs text-[#9FB0A6]">Order Number</p>
                <h2 className="tabular-nums font-serif text-3xl font-semibold text-[#F5F0E6]">
                  {result.orderNumber}
                </h2>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#9FB0A6]">Current Status</p>
                <p className="text-base font-semibold text-[#D6B97D]">{result.status}</p>
              </div>
            </div>

            {result.status !== 'Cancelled' ? (
              <div className="mt-8 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {FULFILLMENT_STEPS.map((step, idx) => {
                  const done = idx <= currentIdx;
                  return (
                    <div
                      key={step}
                      className={`border-t-2 pt-2.5 text-xs ${
                        done ? 'border-[#D6B97D] font-semibold text-[#F5F0E6]' : 'border-white/[0.09] text-[#9FB0A6]/70'
                      }`}
                    >
                      {step}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-6 bg-red-50 p-4 text-sm text-red-900">This order has been cancelled.</p>
            )}

            <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-white/[0.09] pt-6 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-[#9FB0A6]">Payment</dt>
                <dd className="mt-1 font-medium text-[#F5F0E6]">{result.paymentStatus}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#9FB0A6]">Total</dt>
                <dd className="tabular-nums mt-1 font-semibold text-[#F5F0E6]">
                  {formatNaira(result.totalAmount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#9FB0A6]">Items</dt>
                <dd className="tabular-nums mt-1 font-medium">{result.itemCount}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#9FB0A6]">State</dt>
                <dd className="mt-1 font-medium">{result.deliveryState}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#9FB0A6]">Updated</dt>
                <dd className="mt-1 text-[#9FB0A6]">{formatFirestoreTimestamp(result.updatedAt)}</dd>
              </div>
              {result.estimatedDelivery && (
                <div>
                  <dt className="text-xs text-[#9FB0A6]">Est. Delivery</dt>
                  <dd className="mt-1 text-[#F5F0E6]">{result.estimatedDelivery}</dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>
    </div>
  );
};
