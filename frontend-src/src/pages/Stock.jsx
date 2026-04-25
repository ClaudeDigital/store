import React, { useState, useEffect } from 'react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import { Plus, Package, TrendingUp, TrendingDown, Layers, Search } from 'lucide-react';

const TYPE_LABELS = { hyrje: 'Hyrje', dalje: 'Dalje', shitje: 'Shitje', korrigjim: 'Korrigjim' };
const TYPE_COLORS = { hyrje: 'badge-green', dalje: 'badge-red', shitje: 'badge-blue', korrigjim: 'badge-yellow' };
const TYPE_ICONS = { hyrje: '↑', dalje: '↓', shitje: '🛒', korrigjim: '⚙️' };

function AdjustmentForm({ products, onSave, onClose }) {
  const { toast } = useApp();
  const [form, setForm] = useState({ product_id: '', type: 'hyrje', quantity: '', price: '', notes: '' });
  const [loading, setLoading] = useState(false);
  const selected = products.find(p => p.id === parseInt(form.product_id));

  async function save() {
    if (!form.product_id || !form.quantity) { toast('Zgjedh produktin dhe sasisë', 'error'); return; }
    setLoading(true);
    try {
      await api.stockAdjustment({ ...form, product_id: parseInt(form.product_id), quantity: parseFloat(form.quantity), price: parseFloat(form.price) || 0 });
      toast('Stoku u përditësua', 'success');
      onSave();
    } catch (e) { toast(e.message, 'error'); }
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="label">Produkti *</label>
        <select className="input" value={form.product_id} onChange={e => setForm(f => ({...f, product_id: e.target.value}))}>
          <option value="">Zgjedh produktin...</option>
          {products.map(p => <option key={p.id} value={p.id}>{p.name} (stok: {p.stock} {p.unit})</option>)}
        </select>
      </div>

      <div>
        <label className="label">Lloji i lëvizjes *</label>
        <div className="grid grid-cols-3 gap-2">
          {['hyrje', 'dalje', 'korrigjim'].map(t => (
            <button
              key={t}
              onClick={() => setForm(f => ({...f, type: t}))}
              className={`py-2 px-3 rounded-lg text-sm font-medium border transition-all ${form.type === t ? 'border-blue-500 bg-blue-900/30 text-blue-300' : 'border-slate-600 text-slate-400 hover:border-slate-500'}`}
            >
              {TYPE_ICONS[t]} {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
        {form.type === 'korrigjim' && (
          <p className="text-xs text-amber-400 mt-1">⚠️ Korrigjimi vendos sasisë e re direkt (jo +/-)</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Sasia *</label>
          <input type="number" step="0.01" min="0.01" className="input" placeholder={form.type === 'korrigjim' ? 'Stoku i ri' : 'Sasia...'} value={form.quantity} onChange={e => setForm(f => ({...f, quantity: e.target.value}))} />
          {selected && form.type !== 'korrigjim' && (
            <p className="text-xs text-slate-500 mt-1">Stoku aktual: {selected.stock} {selected.unit}</p>
          )}
        </div>
        <div>
          <label className="label">Çmimi (€) <span className="text-slate-500">opsionale</span></label>
          <input type="number" step="0.01" min="0" className="input" placeholder="0.00" value={form.price} onChange={e => setForm(f => ({...f, price: e.target.value}))} />
        </div>
      </div>

      <div>
        <label className="label">Shënimet</label>
        <input className="input" placeholder="Arsyeja, furnizuesi, etj..." value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} />
      </div>

      <div className="flex gap-2">
        <button onClick={onClose} className="btn-secondary flex-1 justify-center">Anulo</button>
        <button onClick={save} disabled={loading} className="btn-primary flex-1 justify-center">
          {loading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
          Regjistro
        </button>
      </div>
    </div>
  );
}

export default function Stock() {
  const { toast } = useApp();
  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [filters, setFilters] = useState({ product_id: '', type: '', date_from: '', date_to: '' });

  async function load() {
    setLoading(true);
    const params = {};
    if (filters.product_id) params.product_id = filters.product_id;
    if (filters.type) params.type = filters.type;
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to) params.date_to = filters.date_to;
    const [mvs, prods] = await Promise.all([api.getStockMovements({ ...params, limit: 200 }), api.getProducts()]);
    setMovements(mvs);
    setProducts(prods);
    setLoading(false);
  }

  useEffect(() => { load(); }, [filters]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Stoku & Lëvizjet</h1>
          <p className="text-slate-400 text-sm">{movements.length} lëvizje</p>
        </div>
        <button onClick={() => setModal(true)} className="btn-primary">
          <Plus size={14} /> Regjistro Lëvizje
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select className="input w-auto" value={filters.product_id} onChange={e => setFilters(f => ({...f, product_id: e.target.value}))}>
          <option value="">Të gjithë produktet</option>
          {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="input w-auto" value={filters.type} onChange={e => setFilters(f => ({...f, type: e.target.value}))}>
          <option value="">Të gjitha llojet</option>
          <option value="hyrje">Hyrje</option>
          <option value="dalje">Dalje</option>
          <option value="shitje">Shitje</option>
          <option value="korrigjim">Korrigjim</option>
        </select>
        <input type="date" className="input w-auto" value={filters.date_from} onChange={e => setFilters(f => ({...f, date_from: e.target.value}))} />
        <input type="date" className="input w-auto" value={filters.date_to} onChange={e => setFilters(f => ({...f, date_to: e.target.value}))} />
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Produkti</th>
              <th>Lloji</th>
              <th>Sasia</th>
              <th>Çmimi</th>
              <th>Referenca</th>
              <th>Shënimi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" className="text-center py-8 text-slate-500">Duke ngarkuar...</td></tr>
            ) : movements.length === 0 ? (
              <tr><td colSpan="7" className="text-center py-12">
                <Layers size={32} className="mx-auto mb-2 opacity-30 text-slate-500" />
                <p className="text-slate-500">Nuk ka lëvizje stoku</p>
              </td></tr>
            ) : movements.map(m => (
              <tr key={m.id}>
                <td className="text-xs">{new Date(m.created_at).toLocaleString('sq-AL')}</td>
                <td>
                  <div className="font-medium text-slate-200">{m.product_name}</div>
                  {m.barcode && <div className="font-mono text-xs text-slate-500">{m.barcode}</div>}
                </td>
                <td>
                  <span className={`badge ${TYPE_COLORS[m.type] || 'badge-gray'}`}>
                    {TYPE_ICONS[m.type]} {TYPE_LABELS[m.type] || m.type}
                  </span>
                </td>
                <td className={`font-medium ${m.type === 'hyrje' ? 'text-emerald-400' : m.type === 'dalje' || m.type === 'shitje' ? 'text-red-400' : 'text-slate-300'}`}>
                  {m.type === 'hyrje' ? '+' : m.type === 'dalje' || m.type === 'shitje' ? '-' : ''}{m.quantity}
                </td>
                <td>{m.price > 0 ? `€${m.price.toFixed(2)}` : '—'}</td>
                <td className="font-mono text-xs text-slate-400">{m.reference || '—'}</td>
                <td className="text-xs text-slate-400">{m.notes || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Regjistro Lëvizje Stoku" size="md">
        <AdjustmentForm products={products} onSave={() => { setModal(false); load(); }} onClose={() => setModal(false)} />
      </Modal>
    </div>
  );
}
