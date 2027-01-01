import React, { useEffect, useState } from 'react';
import { LogOut, Plus, Trash2 } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { formatFirestoreTimestamp, formatNaira, generateDocId } from '../lib/format';
import { NIGERIAN_STATES } from '../lib/mediaAssets';
import { fetchCustomerOrders, updateUserProfile } from '../lib/storeService';
import type { Order, SavedAddress } from '../types/store';

type AccountTab = 'profile' | 'orders' | 'addresses' | 'wishlist';

export const AccountPage: React.FC<{ initialTab?: AccountTab }> = ({ initialTab = 'profile' }) => {
  const {
    user,
    profile,
    isAdmin,
    signInWithGoogle,
    signOutUser,
    refreshProfile,
    navigate,
    products,
    wishlistIds,
    toast,
  } = useStore();

  const [tab, setTab] = useState<AccountTab>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    address: '',
    city: '',
    state: 'Lagos',
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    setOrdersLoading(true);
    fetchCustomerOrders(user.uid)
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setOrdersLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-[70vh] bg-[#07120D] py-20">
        <div className="mx-auto max-w-md border border-white/[0.09] bg-[#0B1C14] p-8 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#F5F0E6]">My Account</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#9FB0A6]">
            Sign in securely with Google to view your order history, manage saved delivery addresses, sync your
            wishlist, or access the Admin Dashboard if authorized.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="mt-7 min-h-[46px] w-full bg-[#F5F0E6] text-sm font-medium text-[#07120D] hover:bg-[#D6B97D]"
          >
            Sign In with Google
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'track-order' })}
            className="mt-3 w-full py-2 text-xs font-medium text-[#9FB0A6] underline hover:text-[#F5F0E6]"
          >
            Or track a guest order
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateUserProfile(user.uid, { displayName, phone });
      await refreshProfile();
      toast('Profile updated.', 'success');
    } catch {
      toast('Unable to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (profile.addresses.length >= 5) {
      toast('You can save up to 5 delivery addresses.', 'error');
      return;
    }
    const addr: SavedAddress = { id: generateDocId('addr'), ...newAddr };
    try {
      await updateUserProfile(user.uid, { addresses: [...profile.addresses, addr] });
      await refreshProfile();
      setNewAddr({ label: 'Home', fullName: '', phone: '', address: '', city: '', state: 'Lagos' });
      toast('Delivery address saved.', 'success');
    } catch {
      toast('Could not save address.', 'error');
    }
  };

  const handleDeleteAddress = async (addrId: string) => {
    if (!profile) return;
    try {
      await updateUserProfile(user.uid, { addresses: profile.addresses.filter((a) => a.id !== addrId) });
      await refreshProfile();
      toast('Address removed.', 'info');
    } catch {
      toast('Could not remove address.', 'error');
    }
  };

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="min-h-[75vh] bg-[#07120D] py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.09] pb-6">
          <div>
            <h1 className="font-serif text-4xl font-semibold text-[#F5F0E6]">My Account</h1>
            <p className="mt-1 text-sm text-[#9FB0A6]">{user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate({ page: 'admin' })}
                className="bg-[#D6B97D] px-4 py-2 text-xs font-semibold text-[#07120D] hover:bg-[#E3C992]"
              >
                Open Admin Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={signOutUser}
              className="flex items-center gap-1.5 border border-white/15 px-4 py-2 text-xs font-medium text-[#9FB0A6] hover:border-[#D6B97D] hover:text-[#F5F0E6]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-b border-white/[0.09] pb-4">
          {(
            [
              { id: 'profile', label: 'Profile' },
              { id: 'orders', label: 'Order History' },
              { id: 'addresses', label: 'Saved Addresses' },
              { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})` },
            ] as { id: AccountTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-xs font-medium transition-colors ${
                tab === t.id
                  ? 'bg-[#F5F0E6] text-[#07120D]'
                  : 'border border-white/15 bg-[#0B1C14] text-[#9FB0A6] hover:text-[#F5F0E6]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="max-w-lg space-y-4 border border-white/[0.09] bg-[#0B1C14] p-6">
              <h2 className="font-serif text-2xl font-semibold text-[#F5F0E6]">Profile Details</h2>
              <div>
                <label className="block text-xs font-medium text-[#9FB0A6]">Full Name</label>
                <input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1 min-h-[42px] w-full border border-white/15 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9FB0A6]">Email Address</label>
                <input
                  disabled
                  value={user.email || ''}
                  className="mt-1 min-h-[42px] w-full border border-white/[0.09] bg-[#10241B] px-3 text-sm text-[#9FB0A6]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#9FB0A6]">Phone Number</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 min-h-[42px] w-full border border-white/15 px-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="bg-[#F5F0E6] px-6 py-2.5 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D] disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              {ordersLoading ? (
                <p className="text-sm text-[#9FB0A6]">Loading your orders...</p>
              ) : orders.length === 0 ? (
                <div className="border border-white/[0.09] bg-[#0B1C14] p-8 text-center text-sm text-[#9FB0A6]">
                  You have not placed any orders under this account yet.
                </div>
              ) : (
                orders.map((order) => (
                  <article key={order.id} className="border border-white/[0.09] bg-[#0B1C14] p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-white/[0.09] pb-4">
                      <div>
                        <p className="tabular-nums font-serif text-2xl font-semibold text-[#F5F0E6]">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-[#9FB0A6]">
                          {formatFirestoreTimestamp(order.createdAt)} · {order.deliveryState}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-[#D6B97D]">{order.status}</p>
                        <p className="tabular-nums text-xs text-[#9FB0A6]">
                          Payment: {order.paymentStatus} · Total: {formatNaira(order.totalAmount)}
                        </p>
                      </div>
                    </div>
                    <ul className="mt-4 space-y-1.5 text-sm text-[#9FB0A6]">
                      {order.items.map((item, idx) => (
                        <li key={`${item.productId}_${idx}`} className="flex justify-between">
                          <span>
                            {item.name}
                            {item.sizeName ? ` (${item.sizeName})` : ''} × {item.quantity}
                          </span>
                          <span className="tabular-nums">{formatNaira(item.lineTotal)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 pt-3">
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'track-order', orderNumber: order.orderNumber })}
                        className="text-xs font-medium text-[#F5F0E6] underline hover:text-[#D6B97D]"
                      >
                        Track Fulfillment Status
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                {profile?.addresses.length === 0 ? (
                  <p className="border border-white/[0.09] bg-[#0B1C14] p-6 text-sm text-[#9FB0A6]">
                    No saved addresses yet.
                  </p>
                ) : (
                  profile?.addresses.map((addr) => (
                    <div key={addr.id} className="flex items-start justify-between border border-white/[0.09] bg-[#0B1C14] p-5">
                      <div className="text-sm">
                        <p className="font-semibold text-[#F5F0E6]">{addr.label}</p>
                        <p className="mt-1">{addr.fullName}</p>
                        <p className="text-[#9FB0A6]">{addr.address}</p>
                        <p className="text-[#9FB0A6]">
                          {addr.city}, {addr.state}
                        </p>
                        <p className="text-[#9FB0A6]">{addr.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="p-1.5 text-[#9FB0A6] hover:text-red-700"
                        aria-label="Delete address"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddAddress} className="space-y-3 border border-white/[0.09] bg-[#0B1C14] p-6 lg:col-span-6">
                <h2 className="font-serif text-2xl font-semibold text-[#F5F0E6]">Add Address</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Label (e.g. Home)"
                    value={newAddr.label}
                    onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                    className="min-h-[40px] border border-white/15 px-3 text-sm"
                  />
                  <input
                    required
                    placeholder="Recipient full name"
                    value={newAddr.fullName}
                    onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })}
                    className="min-h-[40px] border border-white/15 px-3 text-sm"
                  />
                  <input
                    required
                    placeholder="Phone number"
                    value={newAddr.phone}
                    onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                    className="min-h-[40px] border border-white/15 px-3 text-sm sm:col-span-2"
                  />
                  <input
                    required
                    placeholder="Street address"
                    value={newAddr.address}
                    onChange={(e) => setNewAddr({ ...newAddr, address: e.target.value })}
                    className="min-h-[40px] border border-white/15 px-3 text-sm sm:col-span-2"
                  />
                  <input
                    required
                    placeholder="City"
                    value={newAddr.city}
                    onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                    className="min-h-[40px] border border-white/15 px-3 text-sm"
                  />
                  <select
                    value={newAddr.state}
                    onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                    className="min-h-[40px] border border-white/15 bg-[#0B1C14] px-3 text-sm"
                  >
                    {NIGERIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 bg-[#F5F0E6] px-5 py-2.5 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D]"
                >
                  <Plus className="h-4 w-4" />
                  Save Address
                </button>
              </form>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
              {wishlistProducts.length === 0 && (
                <p className="text-sm text-[#9FB0A6]">Your wishlist is empty.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
