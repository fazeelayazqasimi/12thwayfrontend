import { useCallback, useEffect, useMemo, useState } from 'react';
import { Minus, Plus, RefreshCw, Search, ShoppingCart, Trash2, Banknote } from 'lucide-react';
import api, { getErrorMessage } from '../../lib/api';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormFields';
import { EmptyState, LoadingState } from '../../components/ui/Misc';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../lib/format';
import { computeDocumentTotals } from '../../lib/totals';
import useAccountHeads from '../../hooks/useAccountHeads';

export default function Pos() {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const canCheckout = hasPermission('pos:create');

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [headId, setHeadId] = useState('');
  const [subHeadId, setSubHeadId] = useState('');
  const { heads, childrenOf } = useAccountHeads();

  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [method, setMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.q = search;
      if (category) params.category = category;
      if (headId) params.headId = headId;
      if (subHeadId) params.subHeadId = subHeadId;
      const { data } = await api.get('/pos/products', { params });
      setProducts(data.data?.items || []);
      setCategories(data.data?.categories || []);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [search, category, headId, subHeadId, toast]);

  const loadSummary = useCallback(async () => {
    try {
      const { data } = await api.get('/pos/summary');
      setSummary(data.data);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    loadSummary();
    api
      .get('/clients', { params: { limit: 200 } })
      .then(({ data }) => setClients(data.data || []))
      .catch(() => {});
  }, [loadSummary]);

  const totals = useMemo(
    () =>
      computeDocumentTotals(
        cart.map((item) => ({ description: item.name, quantity: item.quantity, rate: item.price, taxRate: 0 })),
        discount
      ),
    [cart, discount]
  );

  const addToCart = (product) => {
    const existing = cart.find((item) => item.id === product.id);
    if (existing && existing.quantity >= product.quantity) {
      toast.error(`Only ${product.quantity} ${product.unit || 'unit'}(s) of ${product.name} in stock`);
      return;
    }
    if (!existing && product.quantity <= 0) {
      toast.error(`${product.name} is out of stock`);
      return;
    }
    setCart((prev) => {
      const found = prev.find((item) => item.id === product.id);
      if (found) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.unitPrice,
          quantity: 1,
          stock: product.quantity,
          unit: product.unit,
        },
      ];
    });
  };

  const setQuantity = (id, nextQuantity) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const value = Math.max(1, Math.min(Number(nextQuantity) || 1, item.stock));
        return { ...item, quantity: value };
      })
    );
  };

  const removeFromCart = (id) => setCart((prev) => prev.filter((item) => item.id !== id));

  const clearCart = () => {
    setCart([]);
    setDiscount(0);
    setNotes('');
    setCustomerId('');
    setMethod('cash');
  };

  const checkout = async () => {
    if (!cart.length) {
      toast.error('Add at least one product to the cart');
      return;
    }
    setCheckingOut(true);
    try {
      await api.post('/pos/checkout', {
        items: cart.map((item) => ({ inventoryId: item.id, quantity: item.quantity })),
        clientId: customerId || undefined,
        discount: Number(discount || 0),
        method,
        notes: notes || undefined,
      });
      toast.success(`Sale completed · ${formatCurrency(totals.total)}`);
      clearCart();
      loadProducts();
      loadSummary();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Point of Sale"
        description="Scan or search products, build a cart and take payment instantly."
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={() => { loadProducts(); loadSummary(); }}>
            Refresh
          </Button>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Sales today</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{formatCurrency(summary?.salesToday || 0)}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Receipts today</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{summary?.receiptsToday || 0}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Items sold</p>
          <p className="mt-1 text-[18px] font-semibold text-ink">{summary?.itemsSold || 0}</p>
        </div>
        <div className="rounded border border-line bg-white px-4 py-3">
          <p className="text-[11px] text-muted">Low stock items</p>
          <p className="mt-1 text-[18px] font-semibold text-danger">{summary?.lowStock || 0}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_370px]">
        <div className="rounded border border-line bg-white">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products by name or SKU..."
                className="input h-9 pl-8"
              />
            </div>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="input h-9 w-40">
              <option value="">All categories</option>
              {categories.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
            <select
              value={headId}
              onChange={(event) => {
                setHeadId(event.target.value);
                setSubHeadId('');
              }}
              className="input h-9 w-40"
            >
              <option value="">All heads</option>
              {heads.map((head) => (
                <option key={head._id} value={head._id}>{head.name}</option>
              ))}
            </select>
            <select
              value={subHeadId}
              onChange={(event) => setSubHeadId(event.target.value)}
              disabled={!headId}
              className="input h-9 w-40 disabled:opacity-60"
            >
              <option value="">All subs</option>
              {childrenOf(headId).map((sub) => (
                <option key={sub._id} value={sub._id}>{sub.name}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <LoadingState label="Loading products..." />
          ) : products.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title="No products available"
              message="Add active products to Inventory to start selling from POS."
            />
          ) : (
            <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => {
                const outOfStock = Number(product.quantity) <= 0;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addToCart(product)}
                    disabled={outOfStock}
                    className="flex flex-col rounded border border-line bg-white p-2.5 text-left transition-colors hover:border-primary hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="line-clamp-2 text-[13px] font-medium text-ink">{product.name}</span>
                    <span className="mt-0.5 text-[11px] text-muted">{product.sku}</span>
                    <span className="mt-auto pt-2 text-[13px] font-semibold text-ink">{formatCurrency(product.unitPrice)}</span>
                    <span className={`mt-0.5 text-[11px] ${outOfStock ? 'text-danger' : 'text-muted'}`}>
                      {outOfStock ? 'Out of stock' : `${product.quantity} ${product.unit || 'unit'} in stock`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col rounded border border-line bg-white lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <ShoppingCart size={15} className="text-muted" />
              <h2 className="text-section text-ink">Cart</h2>
            </div>
            {cart.length > 0 && (
              <button type="button" onClick={clearCart} className="text-[11px] font-medium text-danger hover:underline">
                Clear
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-2">
            {cart.length === 0 ? (
              <div className="px-2 py-10 text-center text-[12px] text-muted">
                Tap a product to add it to the cart.
              </div>
            ) : (
              <div className="space-y-2">
                {cart.map((item) => (
                  <div key={item.id} className="rounded border border-line px-2.5 py-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium text-ink">{item.name}</p>
                        <p className="text-[11px] text-muted">{formatCurrency(item.price)} each</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="text-muted hover:text-danger"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setQuantity(item.id, item.quantity - 1)}
                          className="flex h-6 w-6 items-center justify-center rounded border border-line text-muted hover:text-ink"
                        >
                          <Minus size={12} />
                        </button>
                        <input
                          type="number"
                          min="1"
                          max={item.stock}
                          value={item.quantity}
                          onChange={(event) => setQuantity(item.id, event.target.value)}
                          className="input h-6 w-12 px-1 text-center text-[12px]"
                        />
                        <button
                          type="button"
                          onClick={() => setQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= item.stock}
                          className="flex h-6 w-6 items-center justify-center rounded border border-line text-muted hover:text-ink disabled:opacity-40"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <span className="text-[12px] font-medium text-ink">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-line px-4 py-3">
            <div className="space-y-1.5 text-[12px]">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal</span>
                <span className="text-ink">{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Discount</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(event) => setDiscount(event.target.value)}
                  className="input h-7 w-24 text-right text-[12px]"
                />
              </div>
              <div className="flex justify-between border-t border-line pt-1.5">
                <span className="font-medium text-ink">Total</span>
                <span className="text-[15px] font-semibold text-ink">{formatCurrency(totals.total)}</span>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              <Select
                label="Customer"
                value={customerId}
                onChange={(event) => setCustomerId(event.target.value)}
                placeholder="Walk-in Customer"
                options={clients.map((client) => ({ value: client._id, label: client.name }))}
              />
              <Select
                label="Payment method"
                value={method}
                onChange={(event) => setMethod(event.target.value)}
                options={[
                  { value: 'cash', label: 'Cash' },
                  { value: 'card', label: 'Card' },
                  { value: 'bank_transfer', label: 'Bank transfer' },
                  { value: 'online', label: 'Online' },
                  { value: 'cheque', label: 'Cheque' },
                  { value: 'other', label: 'Other' },
                ]}
              />
              <Input
                label="Notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Optional note"
              />
              <Button
                variant="primary"
                icon={Banknote}
                className="w-full justify-center"
                onClick={checkout}
                loading={checkingOut}
                disabled={!canCheckout || cart.length === 0}
              >
                Charge {formatCurrency(totals.total)}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
