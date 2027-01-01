import React, { useEffect, useMemo, useState } from 'react';
import { Lock, ShieldCheck, Tag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatNaira, generateOrderNumber } from '../lib/format';
import { NIGERIAN_STATES } from '../lib/mediaAssets';
import { createOrderWithTracking, lookupCoupon } from '../lib/storeService';
import type { Coupon, DeliveryZone, OrderItem, PaymentMethod } from '../types/store';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    clearCart,
    deliveryZones,
    navigate,
    user,
    profile,
    paymentConfig,
    settings,
    toast,
    trackEvent,
  } = useStore();

  const [fullName, setFullName] = useState(profile?.displayName || user?.displayName || '');
  const [email, setEmail] = useState(profile?.email || user?.email || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState('');
  const [state, setState] = useState('Lagos');
  const [city, setCity] = useState('');
  const [instructions, setInstructions] = useState('');

  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    paymentConfig.paystackConfigured ? 'paystack' : 'manual_transfer',
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    trackEvent('begin_checkout', { value: cartSubtotal, items_count: cart.length });
  }, [cart.length, cartSubtotal, trackEvent]);

  useEffect(() => {
    if (profile && !fullName) setFullName(profile.displayName || '');
    if (profile && !email) setEmail(profile.email || '');
    if (profile && !phone && profile.phone) setPhone(profile.phone);
  }, [email, fullName, phone, profile]);

  // Match active delivery zones for selected state (pickup/nationwide/local/custom)
  const eligibleZones = useMemo<DeliveryZone[]>(() => {
    return deliveryZones.filter((z) => {
      if (!z.active) return false;
      if (z.type === 'pickup' || z.type === 'nationwide' || z.type === 'custom') return true;
      return z.states.length === 0 || z.states.some((s) => s.toLowerCase() === state.toLowerCase());
    });
  }, [deliveryZones, state]);

  useEffect(() => {
    if (eligibleZones.length > 0 && !eligibleZones.some((z) => z.id === selectedZoneId)) {
      setSelectedZoneId(eligibleZones[0].id);
    }
  }, [eligibleZones, selectedZoneId]);

  const activeZone = eligibleZones.find((z) => z.id === selectedZoneId) || null;

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (cartSubtotal < appliedCoupon.minOrderAmount) return 0;
    if (appliedCoupon.type === 'percent') {
      return Math.min(cartSubtotal, Math.round((cartSubtotal * appliedCoupon.value) / 100));
    }
    return Math.min(cartSubtotal, appliedCoupon.value);
  }, [appliedCoupon, cartSubtotal]);

  const deliveryFee = useMemo(() => {
    if (!activeZone) return 0;
    if (activeZone.freeAbove && cartSubtotal - discountAmount >= activeZone.freeAbove) {
      return 0;
    }
    return activeZone.fee;
  }, [activeZone, cartSubtotal, discountAmount]);

  const totalAmount = Math.max(0, cartSubtotal - discountAmount + deliveryFee);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponLoading(true);
    try {
      const found = await lookupCoupon(code);
      if (!found) {
        toast('Coupon code is invalid or inactive.', 'error');
        setAppliedCoupon(null);
        return;
      }
      if (cartSubtotal < found.minOrderAmount) {
        toast(`Minimum order of ${formatNaira(found.minOrderAmount)} required for ${found.code}.`, 'error');
        return;
      }
      if (found.maxUses && found.usageCount >= found.maxUses) {
        toast('This coupon has reached its usage limit.', 'error');
        return;
      }
      setAppliedCoupon(found);
      toast(`Applied coupon ${found.code}.`, 'success');
    } finally {
      setCouponLoading(false);
    }
  };

  const applySavedAddress = (addrId: string) => {
    const found = profile?.addresses.find((a) => a.id === addrId);
    if (!found) return;
    setFullName(found.fullName);
    setPhone(found.phone);
    setAddress(found.address);
    setCity(found.city);
    setState(found.state);
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#F5F0E6]">Nothing to check out yet</h1>
        <p className="mt-3 text-sm text-[#9FB0A6]">Add products to your shopping bag before proceeding to checkout.</p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop', category: 'all' })}
          className="mt-6 bg-[#F5F0E6] px-7 py-3 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D]"
        >
          Shop Collection
        </button>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (fullName.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please provide your full name and a valid email address.');
      return;
    }
    if (phone.trim().length < 7 || address.trim().length < 3 || city.trim().length < 2) {
      setErrorMsg('Please complete your phone number, street address, and city.');
      return;
    }

    setSubmitting(true);
    try {
      const orderNumber = generateOrderNumber();
      const orderItems: OrderItem[] = cart.map((item) => ({
        productId: item.productId,
        name: item.productName,
        category: item.category,
        variationId: item.variationId,
        sizeName: item.sizeName,
        measurement: item.measurement,
        sku: item.sku,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        lineTotal: item.unitPrice * item.quantity,
        imageUrl: item.imageUrl,
      }));

      const zoneName = activeZone?.name || 'To be confirmed with support';
      const zoneType = activeZone?.type || 'custom';

      const createdOrder = await createOrderWithTracking(
        {
          orderNumber,
          userId: user ? user.uid : 'guest',
          isGuest: !user,
          customerName: fullName.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim(),
          deliveryAddress: address.trim(),
          deliveryState: state,
          deliveryCity: city.trim(),
          deliveryInstructions: instructions.trim(),
          deliveryZoneName: zoneName,
          deliveryType: zoneType,
          items: orderItems,
          subtotal: cartSubtotal,
          discountAmount,
          couponCode: appliedCoupon?.code,
          deliveryFee,
          totalAmount,
          currency: 'NGN',
          paymentMethod,
        },
        activeZone?.estimatedDays,
      );

      if (paymentMethod === 'paystack') {
        const initRes = await fetch('/api/payments/paystack/initialize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderNumber: createdOrder.orderNumber,
            email: createdOrder.customerEmail,
            amountNaira: createdOrder.totalAmount,
            customerName: createdOrder.customerName,
            callbackPath: '/order-confirmation',
            items: orderItems.map((i) => ({
              productId: i.productId,
              name: i.name,
              sizeName: i.sizeName,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
            })),
          }),
        });

        const initData = (await initRes.json()) as {
          configured?: boolean;
          authorizationUrl?: string;
          error?: string;
        };

        if (initRes.ok && initData.authorizationUrl) {
          clearCart();
          window.location.assign(initData.authorizationUrl);
          return;
        }

        // Paystack is not configured or rejected — preserve the saved Pending Payment order & inform clearly
        clearCart();
        toast(initData.error || 'Order saved as Pending Payment. Complete payment confirmation next.', 'info');
        navigate({ page: 'order-confirmation', orderNumber: createdOrder.orderNumber });
        return;
      }

      clearCart();
      trackEvent('purchase_initiated', {
        order_number: createdOrder.orderNumber,
        value: createdOrder.totalAmount,
        payment_method: paymentMethod,
      });
      navigate({ page: 'order-confirmation', orderNumber: createdOrder.orderNumber });
    } catch {
      setErrorMsg('Unable to submit your order right now. Please verify your details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-[#07120D]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 border-b border-white/[0.09] pb-6">
          <h1 className="font-serif text-4xl font-semibold text-[#F5F0E6]">Checkout</h1>
          <p className="mt-1.5 text-sm text-[#9FB0A6]">
            Complete your delivery details and review your full order summary before confirming.
          </p>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid gap-10 lg:grid-cols-12">
          {/* Left: Form */}
          <div className="space-y-8 lg:col-span-7">
            {profile && profile.addresses.length > 0 && (
              <div className="border border-white/[0.09] bg-[#0B1C14] p-5">
                <label className="block text-xs font-semibold text-[#F5F0E6]">Use a Saved Address</label>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {profile.addresses.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => applySavedAddress(a.id)}
                      className="border border-white/15 bg-[#0B1C14] px-3 py-1.5 text-xs font-medium text-[#F5F0E6] hover:border-[#D6B97D]"
                    >
                      {a.label} ({a.city})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <section className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-[#F5F0E6]">1. Contact &amp; Delivery Details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#9FB0A6]">Full Name *</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 min-h-[44px] w-full border border-white/15 bg-[#0B1C14] px-3.5 text-sm focus:border-[#D6B97D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9FB0A6]">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 min-h-[44px] w-full border border-white/15 bg-[#0B1C14] px-3.5 text-sm focus:border-[#D6B97D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9FB0A6]">Phone Number *</label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 0803 000 0000"
                    className="mt-1 min-h-[44px] w-full border border-white/15 bg-[#0B1C14] px-3.5 text-sm focus:border-[#D6B97D] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#9FB0A6]">Delivery Address *</label>
                  <input
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street address, apartment, or landmark"
                    className="mt-1 min-h-[44px] w-full border border-white/15 bg-[#0B1C14] px-3.5 text-sm focus:border-[#D6B97D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9FB0A6]">State *</label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="mt-1 min-h-[44px] w-full border border-white/15 bg-[#0B1C14] px-3 text-sm focus:border-[#D6B97D] focus:outline-none"
                  >
                    {NIGERIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9FB0A6]">City / Town *</label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 min-h-[44px] w-full border border-white/15 bg-[#0B1C14] px-3.5 text-sm focus:border-[#D6B97D] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#9FB0A6]">
                    Additional Delivery Instructions (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    maxLength={500}
                    className="mt-1 w-full border border-white/15 bg-[#0B1C14] p-3 text-sm focus:border-[#D6B97D] focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* 2. Delivery Zone */}
            <section className="space-y-4 border-t border-white/[0.09] pt-8">
              <h2 className="font-serif text-2xl font-semibold text-[#F5F0E6]">2. Delivery Method</h2>
              {eligibleZones.length === 0 ? (
                <div className="border border-white/[0.09] bg-[#0B1C14] p-4 text-sm text-[#9FB0A6]">
                  Delivery charges are configured directly by TJ HERBS in the Admin Dashboard. None are active
                  yet, so your delivery fee is listed as <strong>₦0 (to be confirmed prior to dispatch)</strong>.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {eligibleZones.map((zone) => {
                    const isFree = Boolean(zone.freeAbove && cartSubtotal - discountAmount >= zone.freeAbove);
                    return (
                      <label
                        key={zone.id}
                        className={`flex cursor-pointer items-start justify-between gap-4 border p-4 transition-colors ${
                          selectedZoneId === zone.id
                            ? 'border-[#D6B97D] bg-[#0B1C14]'
                            : 'border-white/15 bg-[#0B1C14] hover:border-[#D6B97D]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="deliveryZone"
                            checked={selectedZoneId === zone.id}
                            onChange={() => setSelectedZoneId(zone.id)}
                            className="mt-1 h-4 w-4 accent-[#D6B97D]"
                          />
                          <div>
                            <p className="text-sm font-semibold text-[#F5F0E6]">{zone.name}</p>
                            <p className="text-xs text-[#9FB0A6]">
                              {zone.type}
                              {zone.estimatedDays ? ` · ${zone.estimatedDays}` : ''}
                            </p>
                            {zone.notes && <p className="mt-1 text-xs text-[#9FB0A6]">{zone.notes}</p>}
                          </div>
                        </div>
                        <span className="tabular-nums text-sm font-semibold text-[#F5F0E6] whitespace-nowrap">
                          {isFree || zone.fee === 0 ? 'Free' : formatNaira(zone.fee)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 3. Payment Method */}
            <section className="space-y-4 border-t border-white/[0.09] pt-8">
              <h2 className="font-serif text-2xl font-semibold text-[#F5F0E6]">3. Payment Method</h2>
              <div className="space-y-3">
                <label
                  className={`flex cursor-pointer items-start gap-3 border p-4 ${
                    paymentMethod === 'paystack'
                      ? 'border-[#D6B97D] bg-[#0B1C14]'
                      : 'border-white/15 bg-[#0B1C14]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'paystack'}
                    onChange={() => setPaymentMethod('paystack')}
                    className="mt-1 h-4 w-4 accent-[#D6B97D]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#F5F0E6]">Pay Online with Paystack</p>
                    <p className="mt-0.5 text-xs text-[#9FB0A6]">
                      {paymentConfig.paystackConfigured
                        ? `Secure server-verified payment (${paymentConfig.mode} mode) via card, transfer, or USSD.`
                        : 'Gateway pending activation: add PAYSTACK_SECRET_KEY in environment secrets to enable live card/USSD payments.'}
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 border p-4 ${
                    paymentMethod === 'manual_transfer'
                      ? 'border-[#D6B97D] bg-[#0B1C14]'
                      : 'border-white/15 bg-[#0B1C14]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'manual_transfer'}
                    onChange={() => setPaymentMethod('manual_transfer')}
                    className="mt-1 h-4 w-4 accent-[#D6B97D]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#F5F0E6]">Bank Transfer Confirmation</p>
                    <p className="mt-0.5 text-xs text-[#9FB0A6]">
                      {settings.bankTransferInstructions ||
                        'Place your order now and confirm bank transfer details directly with TJ HERBS.'}
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 border p-4 ${
                    paymentMethod === 'whatsapp_enquiry'
                      ? 'border-[#D6B97D] bg-[#0B1C14]'
                      : 'border-white/15 bg-[#0B1C14]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'whatsapp_enquiry'}
                    onChange={() => setPaymentMethod('whatsapp_enquiry')}
                    className="mt-1 h-4 w-4 accent-[#D6B97D]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#F5F0E6]">Save Order &amp; Finalize on WhatsApp</p>
                    <p className="mt-0.5 text-xs text-[#9FB0A6]">
                      Creates a formal order number in the database and prepares your full summary to send via WhatsApp.
                    </p>
                  </div>
                </label>
              </div>
            </section>
          </div>

          {/* Right: Order Summary */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 border border-white/[0.09] bg-[#0B1C14] p-6">
              <h2 className="font-serif text-2xl font-semibold text-[#F5F0E6]">Order Summary</h2>
              <ul className="mt-4 max-h-72 divide-y divide-white/[0.09] overflow-y-auto pr-1">
                {cart.map((item) => (
                  <li key={item.key} className="flex items-start justify-between gap-3 py-3 text-sm">
                    <div>
                      <p className="font-medium text-[#F5F0E6]">
                        {item.productName} <span className="text-[#9FB0A6]">× {item.quantity}</span>
                      </p>
                      {(item.sizeName || item.measurement) && (
                        <p className="text-xs text-[#9FB0A6]">
                          {[item.sizeName, item.measurement].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                    <span className="tabular-nums font-medium text-[#F5F0E6]">
                      {formatNaira(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Coupon */}
              <div className="mt-4 border-t border-white/15 pt-4">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#9FB0A6]">
                  <Tag className="h-3.5 w-3.5" />
                  Coupon Code
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    className="min-h-[40px] flex-1 border border-white/15 bg-[#0B1C14] px-3 text-xs uppercase tracking-wider"
                  />
                  <button
                    type="button"
                    disabled={couponLoading}
                    onClick={handleApplyCoupon}
                    className="border border-[#D6B97D] px-4 text-xs font-medium text-[#F5F0E6] hover:bg-[#D6B97D] hover:text-[#07120D]"
                  >
                    {couponLoading ? '...' : 'Apply'}
                  </button>
                </div>
                {appliedCoupon && (
                  <p className="mt-1.5 text-xs text-[#F5F0E6]">
                    Applied <strong>{appliedCoupon.code}</strong> (−{formatNaira(discountAmount)})
                  </p>
                )}
              </div>

              <div className="mt-5 space-y-2.5 border-t border-white/15 pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#9FB0A6]">Subtotal</span>
                  <span className="tabular-nums">{formatNaira(cartSubtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#D6B97D]">
                    <span>Discount</span>
                    <span className="tabular-nums">−{formatNaira(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#9FB0A6]">Delivery ({activeZone?.name || 'TBD'})</span>
                  <span className="tabular-nums">
                    {activeZone ? (deliveryFee === 0 ? 'Free' : formatNaira(deliveryFee)) : 'TBD'}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex justify-between border-t border-white/20 pt-4 text-lg font-semibold text-[#F5F0E6]">
                <span>Total Due</span>
                <span className="tabular-nums">{formatNaira(totalAmount)}</span>
              </div>

              {errorMsg && (
                <p className="mt-4 border border-red-300 bg-red-50 p-3 text-xs text-red-800">{errorMsg}</p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#F5F0E6] px-6 text-sm font-medium text-[#07120D] transition-colors hover:bg-[#D6B97D] disabled:opacity-60"
              >
                <Lock className="h-4 w-4" strokeWidth={1.6} />
                {submitting
                  ? 'Processing Order...'
                  : paymentMethod === 'paystack' && paymentConfig.paystackConfigured
                    ? `Pay ${formatNaira(totalAmount)} Securely`
                    : 'Place Order'}
              </button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#9FB0A6]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#D6B97D]" />
                All online payments are verified server-side.
              </p>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
};
