import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import BarcodeScanner from '../components/BarcodeScanner.jsx';
import { Search, Camera, Plus, Minus, Trash2, ShoppingCart, Printer, Check, X, ChevronDown } from 'lucide-react';

function CartItem({ item, onQty, onRemove }) {
  return (
    <div className="flex items-center gap-2 py-2 border-b border-slate-700/50 last:border-0">
      <div className="flex-1 min-w-0">
        <div className="text-sm text-slate-200 truncate">{item.product_name}</div>
        <div className="text-xs text-slate-500">€{item.price.toFixed(2)} / {item.unit}</div>
      </div>
      <div className="flex items-center gap-1">
        <button onClick={() => onQty(item.id, item.quantity - 1)} className="w-6 h-6 rounded bg-slate-700 hover:bg-slate-600 flex items-center justify-center">
          <Minus size={10} />
        </button>
        <input
          type="number"
          value={item.quantity}
          min="0.01"
          step="1"
          onChange={e => onQty(item.id, parseFloat(e.target.value) || 1)}
          className="w-12 text-center bg-slate-700 rounded text-sm text-slate-200 py-0.5 border border-slate-600"
        />
        <button onClick={() => onQty(item.id, item.quantity + 1)} className="w-6 h-6 rounded bg-slate-700 hover:bg-slate-600 flex items-center justify-center">
          <Plus size={10} />
        </button>
      </div>
      <div className="w-16 text-right text-sm font-medium text-emerald-400">€{(item.price * item.quantity).toFixed(2)}</div>
      <button onClick={() => onRemove(item.id)} className="text-red-400 hover:text-red-300 w-5">
        <Trash2 size={13} />
      </button>
    </div>
  );
}

export default function POS() {
  const { toast } = useApp();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState(null);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [discount, setDiscount] = useState(0);
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [receiptModal, setReceiptModal] = useState(false);
  const [lastSale, setLastSale] = useState(null);
  const [loading, setLoading] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const searchRef = useRef(null);
  const barcodeRef = useRef(null);

  useEffect(() => {
    Promise.all([
      api.getProducts({ active: 'active' }),
      api.getCategories(),
      api.getSettings()
    ]).then(([prods, cats, s]) => {
      setProducts(prods);
      setCategories(cats);
      setSettings(s);
    });
  }, []);

  const addToCart = useCallback((product) => {
    setCart(prev => {
      const existing = prev.find(i => i.product_id === product.id);
      if (existing) {
        return prev.map(i => i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, {
        id: Date.now(),
        product_id: product.id,
        product_name: product.name,
        product_barcode: product.barcode,
        unit: product.unit,
        price: product.sell_price,
        quantity: 1,
      }];
    });
  }, []);

  async function handleBarcodeInput(code) {
    if (!code.trim()) return;
    setBarcodeInput('');
    try {
      const p = await api.getProductByBarcode(code.trim());
      addToCart(p);
      toast(`${p.name} shtuar`, 'success');
    } catch {
      toast('Produkti nuk u gjet për barkodin: ' + code, 'error');
    }
  }

  async function handleScan(code) {
    setScannerOpen(false);
    await handleBarcodeInput(code);
  }

  function updateQty(id, qty) {
    if (qty <= 0) { setCart(prev => prev.filter(i => i.id !== id)); return; }
    setCart(prev => prev.map(i => i.id === id ? { ...i, quantity: qty } : i));
  }

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const total = subtotal - (discount || 0);

  async function checkout() {
    if (!cart.length) { toast('Shporta është bosh', 'error'); return; }
    setLoading(true);
    try {
      const sale = await api.createSale({
        customer_name: customerName,
        items: cart,
        discount: discount || 0,
        payment_method: paymentMethod,
      });
      setLastSale(sale);
      setCart([]);
      setDiscount(0);
      setCustomerName('');
      setReceiptModal(true);
      toast('Shitja u regjistrua me sukses!', 'success');
      // Refresh products for updated stock
      api.getProducts({ active: 'active' }).then(setProducts);
    } catch (e) {
      toast(e.message, 'error');
    }
    setLoading(false);
  }

  const filteredProducts = products.filter(p => {
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.barcode && p.barcode.includes(search));
    const matchCat = activeCategory === 'all' || p.category_id === parseInt(activeCategory);
    return matchSearch && matchCat;
  });

  function printReceipt() { window.print(); }

  return (
    <div className="flex h-[calc(100vh-7rem)] gap-4">
      {/* Products panel */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Search bar */}
        <div className="flex gap-2 mb-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              ref={searchRef}
              className="input pl-8"
              placeholder="Kërko produkt..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-1">
            <input
              ref={barcodeRef}
              className="input w-40"
              placeholder="Barcode manual..."
              value={barcodeInput}
              onChange={e => setBarcodeInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleBarcodeInput(barcodeInput)}
            />
            <button onClick={() => setScannerOpen(true)} className="btn-secondary px-3" title="Skano me kamerë">
              <Camera size={15} />
            </button>
          </div>
        </div>

        {/* Categories */}
        <div className="flex gap-2 mb-3 overflow-x-auto pb-1 flex-shrink-0">
          <button
            onClick={() => setActiveCategory('all')}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeCategory === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'}`}
          >
            Të gjitha
          </button>
          {categories.filter(c => c.active).map(c => (
            <button
              key={c.id}
              onClick={() => setActiveCategory(String(c.id))}
              className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeCategory === String(c.id) ? 'text-white' : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'}`}
              style={activeCategory === String(c.id) ? { background: c.color } : {}}
            >
              <span>{c.icon}</span> {c.name}
            </button>
          ))}
        </div>

        {/* Products grid */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
            {filteredProducts.map(p => (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                disabled={p.stock <= 0}
                className={`bg-slate-800 border rounded-xl p-3 text-left transition-all hover:border-blue-500 hover:shadow-lg active:scale-95 ${p.stock <= 0 ? 'opacity-40 cursor-not-allowed border-slate-700' : 'border-slate-700'}`}
              >
                <div className="text-xl mb-2 text-center">{p.category_icon || '📦'}</div>
                <div className="text-xs font-medium text-slate-200 line-clamp-2 leading-tight">{p.name}</div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="text-sm font-bold text-emerald-400">€{p.sell_price.toFixed(2)}</div>
                  <div className={`text-xs ${p.stock <= p.min_stock && p.min_stock > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
                    {p.stock}{p.unit !== 'cope' ? ' '+p.unit : ''}
                  </div>
                </div>
              </button>
            ))}
            {filteredProducts.length === 0 && (
              <div className="col-span-full text-center py-12 text-slate-500">
                <Package size={32} className="mx-auto mb-2 opacity-30" />
                <p>Nuk u gjet produkt</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cart panel */}
      <div className="w-72 xl:w-80 flex flex-col bg-slate-800 rounded-2xl border border-slate-700 flex-shrink-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
          <h2 className="font-semibold text-white flex items-center gap-2">
            <ShoppingCart size={16} /> Shporta
          </h2>
          {cart.length > 0 && (
            <button onClick={() => setCart([])} className="text-xs text-red-400 hover:text-red-300">Fshi të gjitha</button>
          )}
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto px-4 py-2">
          {cart.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <ShoppingCart size={28} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">Shto produkte duke klikuar</p>
            </div>
          ) : (
            cart.map(item => (
              <CartItem key={item.id} item={item} onQty={updateQty} onRemove={id => setCart(prev => prev.filter(i => i.id !== id))} />
            ))
          )}
        </div>

        {/* Totals & checkout */}
        <div className="border-t border-slate-700 p-4 space-y-3">
          <input
            className="input py-1.5 text-sm"
            placeholder="Emri klientit (opsionale)"
            value={customerName}
            onChange={e => setCustomerName(e.target.value)}
          />

          <div className="flex gap-2">
            <button
              onClick={() => setPaymentMethod('cash')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-all ${paymentMethod === 'cash' ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-600 text-slate-400 hover:border-slate-500'}`}
            >
              💵 Cash
            </button>
            <button
              onClick={() => setPaymentMethod('card')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-all ${paymentMethod === 'card' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-600 text-slate-400 hover:border-slate-500'}`}
            >
              💳 Kartë
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 flex-shrink-0">Zbritje €</span>
            <input
              type="number"
              min="0"
              step="0.01"
              className="input py-1 text-sm flex-1"
              value={discount || ''}
              placeholder="0.00"
              onChange={e => setDiscount(parseFloat(e.target.value) || 0)}
            />
          </div>

          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-slate-400">
              <span>Nëntotali</span>
              <span>€{subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-red-400">
                <span>Zbritje</span>
                <span>-€{discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-white text-base pt-1 border-t border-slate-700 mt-1">
              <span>TOTALI</span>
              <span className="text-emerald-400">€{total.toFixed(2)}</span>
            </div>
          </div>

          <button
            onClick={checkout}
            disabled={cart.length === 0 || loading}
            className="btn-success w-full justify-center py-3 text-base font-bold"
          >
            {loading ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Check size={16} />}
            Konfirmo Shitjen
          </button>
        </div>
      </div>

      {/* Barcode Scanner Modal */}
      <Modal open={scannerOpen} onClose={() => setScannerOpen(false)} title="Skano Barkodin" size="sm">
        <BarcodeScanner onScan={handleScan} onClose={() => setScannerOpen(false)} />
      </Modal>

      {/* Receipt Modal */}
      <Modal open={receiptModal} onClose={() => setReceiptModal(false)} title="Shitja u regjistrua!" size="md">
        {lastSale && (
          <div>
            <div className="print-area" id="receipt">
              {/* Receipt content */}
              <div className="text-center mb-4">
                <div className="font-bold text-lg text-white">{lastSale.settings?.business_name}</div>
                {lastSale.settings?.address && <div className="text-slate-400 text-xs">{lastSale.settings.address}</div>}
                {lastSale.settings?.phone && <div className="text-slate-400 text-xs">Tel: {lastSale.settings.phone}</div>}
                {lastSale.settings?.tax_id && <div className="text-slate-400 text-xs">NUI: {lastSale.settings.tax_id}</div>}
                <div className="border-t border-dashed border-slate-600 my-3" />
                <div className="text-xs text-slate-400">Nr: <span className="font-mono text-slate-200">{lastSale.sale_number}</span></div>
                <div className="text-xs text-slate-400">{new Date(lastSale.created_at).toLocaleString('sq-AL')}</div>
                {lastSale.customer_name && <div className="text-xs text-slate-300 mt-1">Klienti: {lastSale.customer_name}</div>}
              </div>

              <div className="border-t border-dashed border-slate-600 mb-3" />

              <div className="space-y-1.5">
                {lastSale.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <div>
                      <div className="text-slate-200">{item.product_name}</div>
                      <div className="text-slate-500 text-xs">{item.quantity} x €{item.price.toFixed(2)}</div>
                    </div>
                    <div className="text-slate-200 font-medium">€{item.subtotal.toFixed(2)}</div>
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-slate-600 mt-3 pt-3 space-y-1">
                {lastSale.discount > 0 && (
                  <div className="flex justify-between text-sm text-red-400"><span>Zbritje:</span><span>-€{lastSale.discount.toFixed(2)}</span></div>
                )}
                <div className="flex justify-between font-bold text-white">
                  <span>TOTALI:</span>
                  <span className="text-emerald-400">€{lastSale.total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-400">
                  <span>Pagesa:</span>
                  <span>{lastSale.payment_method === 'cash' ? '💵 Cash' : '💳 Kartë'}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-slate-600 mt-3 pt-3 text-center">
                <p className="text-xs text-slate-400">{lastSale.settings?.receipt_footer || 'Faleminderit për blerjen!'}</p>
              </div>
            </div>

            <div className="flex gap-2 mt-4">
              <button onClick={printReceipt} className="btn-secondary flex-1 justify-center">
                <Printer size={14} /> Printo
              </button>
              <button onClick={() => setReceiptModal(false)} className="btn-primary flex-1 justify-center">
                <Check size={14} /> Vazhdo
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
