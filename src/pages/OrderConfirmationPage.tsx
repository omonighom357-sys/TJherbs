import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, MessageCircle, Printer } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, formatNaira } from '../lib/format';
import { fetchOrderTracking } from '../lib/storeService';
import type { OrderTracking } from '../types/store';

interface OrderConfirmationPageProps {
  orderNumber: string;
  reference?: string;
}

export const OrderConfirmationPage: React.FC<OrderConfirmationPageProps> = ({ orderNumber, reference }) => {
  const { navigate, settings, paymentConfig } = useStore();
  const [tracking, setTracking] = useState<OrderTracking | null>(null);
  const [verifyState, setVerifyState] = useState<'idle' | 'verifying' | 'verified' | 'failed'>('idle');
  const [verifyMessage, setVerifyMessage] = useState('');

  useEffect(() => {
    if (orderNumber) {
      fetchOrderTracking(orderNumber).then(setTracking).catch(() => {});
    }
  }, [orderNumber]);

  useEffect(() => {
    if (!reference || !orderNumber) return;
    setVerifyState('verifying');
    fetch('/api/payments/paystack/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference, orderNumber }),
    })
      .then(async (res) => {
        const data = (await res.json()) as { verified?: boolean; error?: string; transaction?: { amountKobo: number } };
        if (res.ok && data.verified) {
          setVerifyState('verified');
          setVerifyMessage(
            `Payment verified by server for ${formatNaira((data.transaction?.amountKobo || 0) / 100)}.`,
          );
        } else {
          setVerifyState('failed');
          setVerifyMessage(data.error || 'Payment could not be confirmed automatically.');
        }
      })
      .catch(() => {
        setVerifyState('failed');
        setVerifyMessage('Unable to reach server payment verification right now.');
      });
  }, [orderNumber, reference]);

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber || paymentConfig.whatsappDefault,
    `Hello ${(settings.brandName || 'TJ HERBS').replace(/^TJ Herbs$/i, 'TJ HERBS')}, I have placed Order ${orderNumber}.${
      reference ? `\nPayment reference: ${reference}` : ''
    }${tracking ? `\nOrder total: ${formatNaira(tracking.totalAmount)}` : ''}\nPlease confirm next steps.`,
  );

  return (
    <div className="min-h-[70vh] bg-[#07120D] py-16">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <div className="border border-white/[0.09] bg-[#0B1C14] p-8 sm:p-10">
          <div className="flex items-center gap-3 text-[#F5F0E6]">
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              {verifyState === 'verified' ? (
                <CheckCircle2 className="h-8 w-8 text-[#F5F0E6]" strokeWidth={1.6} />
              ) : (
                <Clock className="h-8 w-8 text-[#D6B97D]" strokeWidth={1.6} />
              )}
            </motion.div>
            <div>
              <h1 className="font-serif text-3xl font-semibold">Order Recorded</h1>
              <p className="text-xs text-[#9FB0A6]">
                Order Number:{' '}
                <span className="tabular-nums font-semibold text-[#F5F0E6]">{orderNumber || '—'}</span>
              </p>
            </div>
          </div>

          {verifyState === 'verifying' && (
            <div className="mt-6 border border-white/[0.09] bg-[#10241B] p-4 text-sm text-[#F5F0E6]">
              Verifying payment reference with Paystack on our server...
            </div>
          )}
          {verifyState === 'verified' && (
            <div className="mt-6 border border-[#D6B97D]/45 bg-[#D6B97D]/10 p-4 text-sm text-[#F5F0E6]">
              <strong>Payment Verified.</strong> {verifyMessage} Reference:{' '}
              <span className="tabular-nums font-medium">{reference}</span>
            </div>
          )}
          {verifyState === 'failed' && (
            <div className="mt-6 border border-[#D6B97D]/45 bg-[#2A200D]/70 p-4 text-sm text-[#F0D9A0]">
              {verifyMessage} Your order remains saved with status <strong>Pending Payment</strong>.
            </div>
          )}

          {tracking && (
            <dl className="mt-8 grid grid-cols-2 gap-4 border-y border-white/[0.09] py-6 text-sm">
              <div>
                <dt className="text-xs text-[#9FB0A6]">Order Status</dt>
                <dd className="mt-1 font-semibold text-[#F5F0E6]">{tracking.status}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#9FB0A6]">Payment Status</dt>
                <dd className="mt-1 font-semibold text-[#D6B97D]">{tracking.paymentStatus}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#9FB0A6]">Items Count</dt>
                <dd className="tabular-nums mt-1 font-medium text-[#F5F0E6]">{tracking.itemCount}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#9FB0A6]">Total Amount</dt>
                <dd className="tabular-nums mt-1 font-semibold text-[#F5F0E6]">
                  {formatNaira(tracking.totalAmount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#9FB0A6]">Delivery State</dt>
                <dd className="mt-1 font-medium text-[#F5F0E6]">{tracking.deliveryState}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#9FB0A6]">Delivery Type</dt>
                <dd className="mt-1 font-medium capitalize text-[#F5F0E6]">{tracking.deliveryType}</dd>
              </div>
            </dl>
          )}

          {verifyState !== 'verified' && settings.bankTransferInstructions && (
            <div className="mt-6 bg-[#10241B] p-4 text-xs leading-relaxed text-[#9FB0A6]">
              <strong className="text-[#F5F0E6]">Next Steps:</strong> {settings.bankTransferInstructions}
            </div>
          )}

          <div className="no-print mt-8 flex flex-wrap gap-3">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] items-center gap-2 bg-[#F5F0E6] px-5 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D]"
              >
                <MessageCircle className="h-4 w-4 text-[#D6B97D]" />
                Share Order on WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() => navigate({ page: 'track-order', orderNumber })}
              className="flex min-h-[44px] items-center border border-[#D6B97D] px-5 text-sm font-medium text-[#F5F0E6] hover:bg-[#10241B]"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex min-h-[44px] items-center gap-2 border border-white/15 px-4 text-sm text-[#9FB0A6] hover:border-[#D6B97D]"
            >
              <Printer className="h-4 w-4" />
              Print
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
