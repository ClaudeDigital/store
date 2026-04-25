import React, { useState, useEffect } from 'react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import { Plus, Edit2, Trash2, Tag, GripVertical } from 'lucide-react';

const COLORS = ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#06B6D4','#F97316','#64748B','#92400E','#0EA5E9','#14B8A6','#84CC16','#A855F7'];
const ICONS = ['📦','🛒','🔧','💊','👕','📱','🍎','🥤','🍫','🧴','💡','🏷️','⭐','🎯','🔑','🧸','🎮','🏠','🚗','🌿','🐟','🍕','☕','🧊','🍰','🥗','🧃','🍾','🚬','🎁','📋','💼','🔩','🪣','🎨','📚','🏋️','💎','🌸'];

function CategoryForm({ category, onSave, onClose }) {
  const { toast } = useApp();
  const [form, setForm] = useState({ name: '', icon: '📦', color: '#3B82F6', active: 1, ...category });
  const [loading, setLoading] = useState(false);

  async function save() {
    if (!form.name) { toast('Emri nevojitet', 'error'); return; }
    setLoading(true);
    try {
      const res = category?.id ? await api.updateCategory(category.id, form) : await api.createCategory(form);
      toast(category?.id ? 'Kategoria u përditësua' : 'Kategoria u shtua', 'success');
      onSave(res);
    } catch (e) { toast(e.message, 'error'); }
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="label">Emri i kategorisë *</label>
        <input className="input" placeholder="Emri..." value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} autoFocus />
      </div>

      <div>
        <label className="label">Ikona</label>
        <div className="grid grid-cols-10 gap-1 max-h-28 overflow-y-auto p-2 bg-slate-900 rounded-lg border border-slate-700">
          {ICONS.map(ic => (
            <button key={ic} onClick={() => setForm(f => ({...f, icon: ic}))}
              className={`w-8 h-8 text-xl rounded-md flex items-center justify-center transition-all ${form.icon === ic ? 'bg-blue-600 ring-2 ring-blue-400' : 'hover:bg-slate-700'}`}>
              {ic}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label">Ngjyra</label>
        <div className="flex flex-wrap gap-2">
          {COLORS.map(c => (
            <button key={c} onClick={() => setForm(f => ({...f, color: c}))}
              className={`w-8 h-8 rounded-lg transition-all ${form.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-800 scale-110' : 'hover:scale-105'}`}
              style={{ background: c }} />
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg" style={{ background: form.color }} />
          <input className="input flex-1" value={form.color} onChange={e => setForm(f => ({...f, color: e.target.value}))} placeholder="#3B82F6" />
        </div>
      </div>

      {/* Preview */}
      <div className="bg-slate-900/50 rounded-xl p-3 border border-slate-700">
        <p className="text-xs text-slate-500 mb-2">Pamja paraprake:</p>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium text-white" style={{ background: form.color }}>
          {form.icon} {form.name || 'Emri i kategorisë'}
        </div>
      </div>

      <div className="flex gap-2">
        <button onClick={onClose} className="btn-secondary flex-1 justify-center">Anulo</button>
        <button onClick={save} disabled={loading} className="btn-primary flex-1 justify-center">
          {loading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
          {category?.id ? 'Ruaj' : 'Shto'}
        </button>
      </div>
    </div>
  );
}

export default function Categories() {
  const { toast } = useApp();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editCat, setEditCat] = useState(null);

  async function load() {
    const cats = await api.getCategories();
    setCategories(cats);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function toggleActive(cat) {
    await api.updateCategory(cat.id, { ...cat, active: cat.active ? 0 : 1 });
    toast(cat.active ? 'Kategoria u çaktivizua' : 'Kategoria u aktivizua', 'success');
    load();
  }

  async function handleDelete(id) {
    if (!confirm('Fshi kategorinë? Produktet do të mbeten pa kategori.')) return;
    await api.deleteCategory(id);
    toast('Kategoria u fshi', 'success');
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Kategoritë</h1>
          <p className="text-slate-400 text-sm">{categories.filter(c => c.active).length} aktive, {categories.length} gjithsej</p>
        </div>
        <button onClick={() => { setEditCat(null); setModal(true); }} className="btn-primary">
          <Plus size={14} /> Kategori e Re
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {loading ? (
          <div className="col-span-full text-center py-8 text-slate-500">Duke ngarkuar...</div>
        ) : categories.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <Tag size={32} className="mx-auto mb-2 opacity-30 text-slate-500" />
            <p className="text-slate-500">Nuk ka kategori. Shto kategorinë e parë.</p>
            <button onClick={() => setModal(true)} className="btn-primary mt-3 text-sm"><Plus size={12} /> Shto Kategorinë</button>
          </div>
        ) : categories.map(cat => (
          <div key={cat.id} className={`card flex items-center gap-4 transition-all ${!cat.active ? 'opacity-50' : ''}`}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0 shadow-lg" style={{ background: cat.color + '22', border: `2px solid ${cat.color}` }}>
              {cat.icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-slate-200">{cat.name}</div>
              <div className="text-xs mt-0.5">
                {cat.active ? <span className="badge badge-green">Aktive</span> : <span className="badge badge-gray">Joaktive</span>}
              </div>
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <button onClick={() => { setEditCat(cat); setModal(true); }} className="btn-ghost p-2"><Edit2 size={13} /></button>
              <button onClick={() => toggleActive(cat)} className={`btn-ghost p-2 ${cat.active ? 'text-amber-400' : 'text-emerald-400'}`} title={cat.active ? 'Çaktivizo' : 'Aktivizo'}>
                {cat.active ? '👁️' : '👁️‍🗨️'}
              </button>
              <button onClick={() => handleDelete(cat.id)} className="btn-ghost p-2 hover:text-red-400"><Trash2 size={13} /></button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editCat ? 'Ndrysho Kategorinë' : 'Kategori e Re'} size="md">
        <CategoryForm category={editCat} onSave={() => { setModal(false); load(); }} onClose={() => setModal(false)} />
      </Modal>
    </div>
  );
}
