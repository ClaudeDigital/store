import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import BarcodeScanner from '../components/BarcodeScanner.jsx';
import { Plus, Search, Edit2, Trash2, Camera, Package, AlertTriangle, Filter, X } from 'lucide-react';

const UNITS = ['cope', 'kg', 'g', 'L', 'ml', 'paketë', 'kuti', 'karton'];

function ProductForm({ product, categories, onSave, onClose }) {
  const { toast } = useApp();
  const [form, setForm] = useState({
    category_id: '', barcode: '', name: '', description: '',
    unit: 'cope', buy_price: '', sell_price: '', stock: '', min_stock: '', active: 1,
    ...product
  });
  const [scannerOpen, setScannerOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function save() {
    if (!form.name) { toast('Emri nevojitet', 'error'); return; }
    setLoading(true);
    try {
      const data = { ...form, buy_price: parseFloat(form.buy_price) || 0, sell_price: parseFloat(form.sell_price) || 0, stock: parseFloat(form.stock) || 0, min_stock: parseFloat(form.min_stock) || 0 };
      const res = product?.id ? await api.updateProduct(product.id, data) : await api.createProduct(data);
      toast(product?.id ? 'Produkti u përditësua' : 'Produkti u shtua', 'success');
      onSave(res);
    } catch (e) {
      toast(e.message, 'error');
    }
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      {scannerOpen ? (
        <BarcodeScanner onScan={code => { setForm(f => ({...f, barcode: code})); setScannerOpen(false); }} onClose={() => setScannerOpen(false)} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="label">Emri i produktit *</label>
              <input className="input" placeholder="Emri..." value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} />
            </div>
            <div>
              <label className="label">Kategoria</label>
              <select className="input" value={form.category_id || ''} onChange={e => setForm(f => ({...f, category_id: e.target.value}))}>
                <option value="">Pa kategori</option>
                {categories.filter(c => c.active).map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Njësia</label>
              <select className="input" value={form.unit} onChange={e => setForm(f => ({...f, unit: e.target.value}))}>
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Barkodi</label>
              <div className="flex gap-2">
                <input className="input" placeholder="Shkruaj ose skano..." value={form.barcode} onChange={e => setForm(f => ({...f, barcode: e.target.value}))} />
                <button onClick={() => setScannerOpen(true)} className="btn-secondary px-3" title="Skano">
                  <Camera size={14} />
                </button>
              </div>
            </div>
            <div>
              <label className="label">Çmimi blerje (€)</label>
              <input className="input" type="number" step="0.01" min="0" placeholder="0.00" value={form.buy_price} onChange={e => setForm(f => ({...f, buy_price: e.target.value}))} />
            </div>
            <div>
              <label className="label">Çmimi shitje (€)</label>
              <input className="input" type="number" step="0.01" min="0" placeholder="0.00" value={form.sell_price} onChange={e => setForm(f => ({...f, sell_price: e.target.value}))} />
            </div>
            {!product?.id && (
              <div>
                <label className="label">Stoku fillestar</label>
                <input className="input" type="number" step="0.01" min="0" placeholder="0" value={form.stock} onChange={e => setForm(f => ({...f, stock: e.target.value}))} />
              </div>
            )}
            <div className={product?.id ? 'col-span-2' : ''}>
              <label className="label">Stoku minimal (alarm)</label>
              <input className="input" type="number" step="0.01" min="0" placeholder="0" value={form.min_stock} onChange={e => setForm(f => ({...f, min_stock: e.target.value}))} />
            </div>
            <div className="col-span-2">
              <label className="label">Përshkrimi (opsionale)</label>
              <textarea className="input resize-none" rows="2" placeholder="..." value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={onClose} className="btn-secondary flex-1 justify-center">Anulo</button>
            <button onClick={save} disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : null}
              {product?.id ? 'Ruaj' : 'Shto Produktin'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function Products() {
  const { toast } = useApp();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [modal, setModal] = useState(null); // null | 'add' | 'edit'
  const [editProduct, setEditProduct] = useState(null);
  const [scanModal, setScanModal] = useState(false);

  async function load() {
    const params = {};
    if (search) params.q = search;
    if (catFilter) params.category_id = catFilter;
    if (lowStockFilter) params.low_stock = '1';
    const [prods, cats] = await Promise.all([api.getProducts(params), api.getCategories()]);
    setProducts(prods);
    setCategories(cats);
    setLoading(false);
  }

  useEffect(() => { load(); }, [search, catFilter, lowStockFilter]);

  async function handleDelete(id) {
    if (!confirm('Fshi produktin?')) return;
    await api.deleteProduct(id);
    toast('Produkti u fshi', 'success');
    load();
  }

  function openEdit(p) { setEditProduct(p); setModal('edit'); }
  function openAdd() { setEditProduct(null); setModal('add'); }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Produktet</h1>
          <p className="text-slate-400 text-sm">{products.length} produkte</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setScanModal(true)} className="btn-secondary"><Camera size={14} /> Skano & Kërko</button>
          <button onClick={openAdd} className="btn-primary"><Plus size={14} /> Produkt i Ri</button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input className="input pl-8" placeholder="Kërko produkt..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input w-auto" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
          <option value="">Të gjitha kategoritë</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
        <button
          onClick={() => setLowStockFilter(f => !f)}
          className={`btn ${lowStockFilter ? 'bg-amber-600 text-white hover:bg-amber-500' : 'btn-secondary'}`}
        >
          <AlertTriangle size={13} /> Stok i Ulët
        </button>
      </div>

      {/* Table */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Produkti</th>
              <th>Kategoria</th>
              <th>Barkodi</th>
              <th>Çmimi Blerje</th>
              <th>Çmimi Shitje</th>
              <th>Stoku</th>
              <th>Gjendja</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="8" className="text-center py-8 text-slate-500">Duke ngarkuar...</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan="8" className="text-center py-12">
                <Package size={32} className="mx-auto mb-2 opacity-30 text-slate-500" />
                <p className="text-slate-500">Nuk ka produkte</p>
                <button onClick={openAdd} className="btn-primary mt-3 text-sm"><Plus size={12} /> Shto Produktin e Parë</button>
              </td></tr>
            ) : products.map(p => (
              <tr key={p.id}>
                <td>
                  <div className="font-medium text-slate-200">{p.name}</div>
                  {p.description && <div className="text-xs text-slate-500 truncate max-w-xs">{p.description}</div>}
                </td>
                <td>
                  {p.category_name ? <span className="badge badge-blue">{p.category_icon} {p.category_name}</span> : <span className="text-slate-600">—</span>}
                </td>
                <td><span className="font-mono text-xs text-slate-400">{p.barcode || '—'}</span></td>
                <td>€{p.buy_price.toFixed(2)}</td>
                <td className="font-medium text-emerald-400">€{p.sell_price.toFixed(2)}</td>
                <td>
                  <span className={`font-medium ${p.stock <= 0 ? 'text-red-400' : p.stock <= p.min_stock && p.min_stock > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
                    {p.stock} {p.unit}
                  </span>
                </td>
                <td>
                  {p.stock <= 0 ? <span className="badge badge-red">Mbaruar</span>
                   : p.stock <= p.min_stock && p.min_stock > 0 ? <span className="badge badge-yellow">Pak mbetur</span>
                   : <span className="badge badge-green">Në stok</span>}
                </td>
                <td>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(p)} className="btn-ghost p-1.5"><Edit2 size={13} /></button>
                    <button onClick={() => handleDelete(p.id)} className="btn-ghost p-1.5 hover:text-red-400"><Trash2 size={13} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal === 'edit' ? 'Ndrysho Produktin' : 'Produkt i Ri'} size="lg">
        <ProductForm
          product={editProduct}
          categories={categories}
          onSave={() => { setModal(null); load(); }}
          onClose={() => setModal(null)}
        />
      </Modal>

      {/* Quick scan modal */}
      <Modal open={scanModal} onClose={() => setScanModal(false)} title="Skano Barkodin" size="sm">
        <BarcodeScanner
          onScan={async (code) => {
            setScanModal(false);
            setSearch(code);
          }}
          onClose={() => setScanModal(false)}
        />
      </Modal>
    </div>
  );
}
