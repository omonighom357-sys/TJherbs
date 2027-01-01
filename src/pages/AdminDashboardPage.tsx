import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  ClipboardCheck,
  Edit3,
  FileText,
  LayoutDashboard,
  Mail,
  Package,
  Plus,
  Settings,
  ShoppingCart,
  Star,
  Tag,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import { AdminContentSettingsPanel } from '../components/admin/AdminContentSettingsPanel';
import {
  AdminCustomersPanel,
  AdminDeliveryPanel,
  AdminMessagesPanel,
  AdminOrdersPanel,
  AdminPromotionsPanel,
  AdminReportsPanel,
  AdminReviewsPanel,
} from '../components/admin/AdminOperationsPanels';
import { AdminSuggestionsPanel } from '../components/admin/AdminSuggestionsPanel';
import { ProductEditorModal } from '../components/admin/ProductEditorModal';
import { SmartImage } from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { SUGGESTED_CATALOGUE } from '../data/suggestedCatalogue';
import { formatNaira, getProductPriceRange } from '../lib/format';
import {
  deleteProduct,
  fetchAllCouponsAdmin,
  fetchAllCustomersAdmin,
  fetchAllDeliveryZonesAdmin,
  fetchAllOrdersAdmin,
  fetchAllReviewsAdmin,
  fetchContactMessagesAdmin,
  fetchNewsletterCountAdmin,
  loadDemoCatalogue,
  removeAllDemoProducts,
} from '../lib/storeService';
import {
  CATEGORY_META,
  type ContactMessage,
  type Coupon,
  type DeliveryZone,
  type Order,
  type Product,
  type Review,
  type UserProfile,
} from '../types/store';

type AdminTab =
  | 'overview'
  | 'suggestions'
  | 'products'
  | 'orders'
  | 'customers'
  | 'promotions'
  | 'delivery'
  | 'content'
  | 'reviews'
  | 'messages'
  | 'settings'
  | 'reports';

export const AdminDashboardPage: React.FC<{ initialTab?: AdminTab }> = ({ initialTab = 'overview' }) => {
  const {
    authReady,
    user,
    isAdmin,
    signInWithGoogle,
    allProductsAdmin,
    refreshProducts,
    refreshDeliveryZones,
    refreshReviews,
    navigate,
    toast,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [newsletterCount, setNewsletterCount] = useState(0);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [busyDemo, setBusyDemo] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    const [o, c, z, cp, r, m, n] = await Promise.all([
      fetchAllOrdersAdmin().catch(() => []),
      fetchAllCustomersAdmin().catch(() => []),
      fetchAllDeliveryZonesAdmin().catch(() => []),
      fetchAllCouponsAdmin().catch(() => []),
      fetchAllReviewsAdmin().catch(() => []),
      fetchContactMessagesAdmin().catch(() => []),
      fetchNewsletterCountAdmin().catch(() => 0),
    ]);
    setOrders(o);
    setCustomers(c);
    setZones(z);
    setCoupons(cp);
    setReviews(r);
    setMessages(m);
    setNewsletterCount(n);
  }, [isAdmin]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const kpis = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalSales = activeOrders.reduce((s, o) => s + o.totalAmount, 0);
    const pendingOrders = orders.filter((o) =>
      ['Pending Payment', 'Payment Confirmed', 'Processing', 'Ready for Dispatch'].includes(o.status),
    ).length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;
    const inStock = allProductsAdmin.filter((p) => p.totalStock > 5).length;
    const lowStock = allProductsAdmin.filter((p) => p.totalStock > 0 && p.totalStock <= 5).length;
    const outOfStock = allProductsAdmin.filter((p) => p.totalStock === 0).length;
    return {
      totalSales,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      totalCustomers: customers.length,
      inStock,
      lowStock,
      outOfStock,
    };
  }, [allProductsAdmin, customers.length, orders]);

  if (!authReady) {
    return (
      <div className="py-24 text-center text-sm text-[#525C55]">Checking authorization...</div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[70vh] bg-[#FBF9F4] py-20">
        <div className="mx-auto max-w-md border border-[#E4DDD0] bg-white p-8 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#143225]">Admin Sign In</h1>
          <p className="mt-3 text-sm text-[#525C55]">
            Sign in with your authorized TJ HERBS administrator Google account to manage products, orders, and
            store settings.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="mt-6 min-h-[46px] w-full bg-[#143225] text-sm font-medium text-[#FBF9F4] hover:bg-[#1E4735]"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] bg-[#FBF9F4] py-20">
        <div className="mx-auto max-w-md border border-[#E4DDD0] bg-white p-8 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#143225]">Restricted Area</h1>
          <p className="mt-3 text-sm text-[#525C55]">
            Your account ({user.email}) does not have administrator permissions for TJ HERBS.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="mt-6 bg-[#143225] px-6 py-2.5 text-sm font-medium text-[#FBF9F4]"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  const demoCount = allProductsAdmin.filter((p) => p.isDemo).length;
  const savedSuggestionIds = new Set(allProductsAdmin.map((p) => p.id));
  const pendingSuggestionsCount = SUGGESTED_CATALOGUE.filter((s) => !savedSuggestionIds.has(s.id)).length;

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'suggestions',
      label: pendingSuggestionsCount > 0 ? `Review Queue (${pendingSuggestionsCount})` : 'Review Queue',
      icon: ClipboardCheck,
    },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'promotions', label: 'Promotions', icon: Tag },
    { id: 'delivery', label: 'Delivery Zones', icon: Truck },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'messages', label: 'Enquiries', icon: Mail },
    { id: 'content', label: 'Website Content', icon: FileText },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleLoadDemo = async () => {
    setBusyDemo(true);
    try {
      const count = await loadDemoCatalogue();
      await refreshProducts();
      toast(`Loaded ${count} clearly labelled demonstration products.`, 'success');
    } catch {
      toast('Could not load demonstration products.', 'error');
    } finally {
      setBusyDemo(false);
    }
  };

  const handleClearDemo = async () => {
    setBusyDemo(true);
    try {
      const count = await removeAllDemoProducts();
      await refreshProducts();
      toast(`Removed ${count} demonstration products.`, 'info');
    } catch {
      toast('Could not remove demonstration products.', 'error');
    } finally {
      setBusyDemo(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3EFE6]/55">
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="border-b border-[#E4DDD0] bg-[#143225] text-[#FBF9F4] lg:min-h-screen lg:w-64 lg:shrink-0 lg:border-b-0">
          <div className="flex items-center justify-between border-b border-[#FBF9F4]/15 px-5 py-5">
            <div>
              <p className="font-serif text-xl font-semibold tracking-wide">TJ HERBS</p>
              <p className="text-[11px] text-[#E5CFA0]">Admin Dashboard</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="border border-[#FBF9F4]/30 px-2.5 py-1 text-[11px] hover:bg-[#1E4735]"
            >
              Store
            </button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 py-3 lg:flex-col lg:space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    navigate({ page: 'admin', tab: item.id });
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#B59457] text-[#143225]'
                      : 'text-[#FBF9F4]/80 hover:bg-[#1E4735] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 p-5 sm:p-8">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-[#D8CFC0] pb-5">
            <div>
              <h1 className="font-serif text-3xl font-semibold text-[#143225] sm:text-4xl">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
              <p className="mt-1 text-xs text-[#525C55]">Signed in as {user.email}</p>
            </div>
            {tab === 'products' && (
              <div className="flex flex-wrap gap-2">
                {demoCount > 0 ? (
                  <button
                    type="button"
                    disabled={busyDemo}
                    onClick={handleClearDemo}
                    className="border border-[#8E7039] px-4 py-2 text-xs font-medium text-[#8E7039] hover:bg-[#8E7039] hover:text-white"
                  >
                    Remove {demoCount} Demo Items
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyDemo}
                    onClick={handleLoadDemo}
                    className="border border-[#143225]/30 px-4 py-2 text-xs font-medium text-[#143225] hover:bg-white"
                  >
                    Load Demo Catalogue
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#143225] px-4 py-2 text-xs font-medium text-[#FBF9F4] hover:bg-[#1E4735]"
                >
                  <Plus className="h-4 w-4" />
                  Add Product
                </button>
              </div>
            )}
          </div>

          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Sales', value: formatNaira(kpis.totalSales) },
                  { label: 'Total Orders', value: kpis.totalOrders },
                  { label: 'Pending Orders', value: kpis.pendingOrders },
                  { label: 'Completed Orders', value: kpis.completedOrders },
                  { label: 'Registered Customers', value: kpis.totalCustomers },
                  { label: 'Products In Stock', value: kpis.inStock },
                  { label: 'Low-Stock Products', value: kpis.lowStock },
                  { label: 'Out of Stock', value: kpis.outOfStock },
                ].map((stat) => (
                  <div key={stat.label} className="border border-[#E4DDD0] bg-white p-5">
                    <p className="text-xs text-[#525C55]">{stat.label}</p>
                    <p className="tabular-nums mt-2 font-serif text-3xl font-semibold text-[#143225]">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border border-[#E4DDD0] bg-white p-6">
                <h2 className="font-serif text-2xl font-semibold text-[#143225]">Quick Setup Checklist</h2>
                <ul className="mt-4 space-y-2.5 text-sm text-[#525C55]">
                  <li>• Review, edit, approve, or reject the {SUGGESTED_CATALOGUE.length} researched Nigerian-market products in <strong>Review Queue</strong>.</li>
                  <li>• Add your real products, images, custom sizes, prices, and stock in <strong>Products</strong>.</li>
                  <li>• Configure local, nationwide, or pickup delivery fees in <strong>Delivery Zones</strong>.</li>
                  <li>• Enter your WhatsApp number, contact email, and store policies in <strong>Settings</strong>.</li>
                  <li>• Add <code className="bg-[#F3EFE6] px-1.5 py-0.5 text-xs">PAYSTACK_SECRET_KEY</code> in environment secrets to enable live Paystack payments.</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'suggestions' && (
            <AdminSuggestionsPanel
              existingProducts={allProductsAdmin}
              onEditSuggestion={(suggestion) => {
                setEditingProduct(suggestion);
                setEditorOpen(true);
              }}
              onChanged={refreshProducts}
            />
          )}

          {tab === 'products' && (
            <div className="overflow-x-auto border border-[#E4DDD0] bg-white">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-[#E4DDD0] bg-[#F3EFE6]/70 text-xs font-semibold text-[#525C55]">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Variations</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DDD0]">
                  {allProductsAdmin.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-[#525C55]">
                        No products yet. Click <strong>Add Product</strong> to create your real catalogue, or{' '}
                        <strong>Load Demo Catalogue</strong> to test the storefront immediately.
                      </td>
                    </tr>
                  ) : (
                    allProductsAdmin.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FBF9F4]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-12 shrink-0 overflow-hidden bg-[#F3EFE6]">
                              <SmartImage src={p.images[0]} alt={p.name} />
                            </div>
                            <div>
                              <p className="font-medium text-[#1B1E1B]">{p.name}</p>
                              <p className="text-xs text-[#525C55]">
                                {p.sku}
                                {p.isDemo ? ' · Temporary Demo' : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#525C55]">{CATEGORY_META[p.category].label}</td>
                        <td className="tabular-nums px-4 py-3 font-medium text-[#143225]">
                          {getProductPriceRange(p).display}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-xs text-[#525C55]">
                          {p.variations.length > 0 ? `${p.variations.length} sizes` : 'Single'}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-xs">{p.totalStock}</td>
                        <td className="px-4 py-3 text-xs font-medium capitalize text-[#8E7039]">{p.status}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(p);
                                setEditorOpen(true);
                              }}
                              aria-label="Edit product"
                              className="border border-[#D8CFC0] p-1.5 text-[#143225] hover:border-[#143225]"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await deleteProduct(p.id);
                                  await refreshProducts();
                                  toast('Product deleted.', 'info');
                                } catch {
                                  toast('Could not delete product.', 'error');
                                }
                              }}
                              aria-label="Delete product"
                              className="border border-[#D8CFC0] p-1.5 text-[#525C55] hover:border-red-700 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'orders' && <AdminOrdersPanel orders={orders} onRefresh={loadAdminData} />}
          {tab === 'customers' && <AdminCustomersPanel customers={customers} orders={orders} />}
          {tab === 'promotions' && <AdminPromotionsPanel coupons={coupons} onRefresh={loadAdminData} />}
          {tab === 'delivery' && (
            <AdminDeliveryPanel
              zones={zones}
              onRefresh={async () => {
                await loadAdminData();
                await refreshDeliveryZones();
              }}
            />
          )}
          {tab === 'reviews' && (
            <AdminReviewsPanel
              reviews={reviews}
              onRefresh={async () => {
                await loadAdminData();
                await refreshReviews();
              }}
            />
          )}
          {tab === 'messages' && (
            <AdminMessagesPanel
              messages={messages}
              newsletterCount={newsletterCount}
              onRefresh={loadAdminData}
            />
          )}
          {tab === 'content' && <AdminContentSettingsPanel mode="content" />}
          {tab === 'settings' && <AdminContentSettingsPanel mode="settings" />}
          {tab === 'reports' && <AdminReportsPanel orders={orders} />}
        </main>
      </div>

      {editorOpen && (
        <ProductEditorModal
          existing={editingProduct}
          onClose={() => setEditorOpen(false)}
          onSaved={refreshProducts}
        />
      )}
    </div>
  );
};
