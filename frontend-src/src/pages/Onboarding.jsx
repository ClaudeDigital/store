import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../App.jsx';
import { api } from '../api.js';
import { Store, ChevronRight, ChevronLeft, Check, Plus, Trash2 } from 'lucide-react';

const BUSINESS_TYPES = [
  { id: 'food', label: 'Dyqan Ushqimor', emoji: '🛒', desc: 'Pije, ushqime, të mira' },
  { id: 'hardware', label: 'Dyqan Mjete', emoji: '🔧', desc: 'Mjete, ndërtim, hidrolik' },
  { id: 'pharmacy', label: 'Farmaci', emoji: '💊', desc: 'Ilaçe, suplemente, kozmetikë' },
  { id: 'clothing', label: 'Veshmbathje', emoji: '👕', desc: 'Rroba, këpucë, aksesorë' },
  { id: 'electronics', label: 'Elektronikë', emoji: '📱', desc: 'Telefona, kompjuterë, elektrikë' },
  { id: 'other', label: 'Tjetër', emoji: '🏪', desc: 'Lloj tjetër biznesi' },
];

const DEFAULT_CATEGORIES = {
  food: [
    { name: 'Pije', icon: '🥤', color: '#3B82F6' },
    { name: 'Pije të Gazuara', icon: '🫧', color: '#06B6D4' },
    { name: 'Alkool', icon: '🍺', color: '#F59E0B' },
    { name: 'Duhan', icon: '🚬', color: '#6B7280' },
    { name: 'Ëmbëlsira', icon: '🍫', color: '#EC4899' },
    { name: 'Të Njelmëta', icon: '🥨', color: '#F97316' },
    { name: 'Bulmetore', icon: '🥛', color: '#E2E8F0' },
    { name: 'Fruta & Perime', icon: '🍎', color: '#10B981' },
    { name: 'Mish & Delikatesa', icon: '🥩', color: '#EF4444' },
    { name: 'Bukë & Pastiçeri', icon: '🍞', color: '#D97706' },
    { name: 'Detergjente', icon: '🧴', color: '#8B5CF6' },
    { name: 'Tjera', icon: '📦', color: '#64748B' },
  ],
  hardware: [
    { name: 'Mjete Dore', icon: '🔨', color: '#F59E0B' },
    { name: 'Mjete Elektrike', icon: '🔌', color: '#F97316' },
    { name: 'Material Ndërtimi', icon: '🧱', color: '#92400E' },
    { name: 'Hidraulikë', icon: '🚿', color: '#06B6D4' },
    { name: 'Elektrikë', icon: '⚡', color: '#FBBF24' },
    { name: 'Siguri & Mbrojtje', icon: '🦺', color: '#EF4444' },
    { name: 'Ngjyra & Llak', icon: '🎨', color: '#8B5CF6' },
    { name: 'Tjera', icon: '📦', color: '#64748B' },
  ],
  pharmacy: [
    { name: 'Ilaçe', icon: '💊', color: '#3B82F6' },
    { name: 'Suplemente', icon: '💉', color: '#10B981' },
    { name: 'Higjienë', icon: '🧼', color: '#06B6D4' },
    { name: 'Kozmetikë', icon: '💄', color: '#EC4899' },
    { name: 'Mjete Mjekësore', icon: '🩺', color: '#EF4444' },
    { name: 'Beba & Fëmijë', icon: '🍼', color: '#F59E0B' },
    { name: 'Tjera', icon: '📦', color: '#64748B' },
  ],
  clothing: [
    { name: 'Meshkuj', icon: '👔', color: '#3B82F6' },
    { name: 'Femra', icon: '👗', color: '#EC4899' },
    { name: 'Fëmijë', icon: '🧒', color: '#F59E0B' },
    { name: 'Këpucë', icon: '👟', color: '#8B5CF6' },
    { name: 'Aksesorë', icon: '👜', color: '#10B981' },
    { name: 'Çanta', icon: '🎒', color: '#F97316' },
    { name: 'Tjera', icon: '📦', color: '#64748B' },
  ],
  electronics: [
    { name: 'Telefona', icon: '📱', color: '#3B82F6' },
    { name: 'Kompjuterë & Laptop', icon: '💻', color: '#6366F1' },
    { name: 'Aksesorë', icon: '🎧', color: '#06B6D4' },
    { name: 'Shtëpiake', icon: '📺', color: '#10B981' },
    { name: 'Fotografi & Video', icon: '📷', color: '#F59E0B' },
    { name: 'Tjera', icon: '📦', color: '#64748B' },
  ],
  other: [
    { name: 'Kategoria 1', icon: '📦', color: '#3B82F6' },
    { name: 'Kategoria 2', icon: '📦', color: '#10B981' },
    { name: 'Tjera', icon: '📦', color: '#64748B' },
  ],
};

export default function Onboarding() {
  const { setUser, setSetupDone, toast } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    business_name: '', business_type: '', owner_name: '',
    address: '', phone: '', email: '', tax_id: '', currency: 'EUR',
    admin_username: '', admin_password: '', admin_name: '',
    categories: []
  });

  function selectType(type) {
    setForm(f => ({ ...f, business_type: type, categories: [...DEFAULT_CATEGORIES[type]] }));
  }

  function removeCategory(i) {
    setForm(f => ({ ...f, categories: f.categories.filter((_, idx) => idx !== i) }));
  }

  function addCategory() {
    setForm(f => ({ ...f, categories: [...f.categories, { name: '', icon: '📦', color: '#3B82F6' }] }));
  }

  function updateCategory(i, field, val) {
    setForm(f => {
      const cats = [...f.categories];
      cats[i] = { ...cats[i], [field]: val };
      return { ...f, categories: cats };
    });
  }

  async function finish() {
    if (!form.admin_username || !form.admin_password) { toast('Plotëso username dhe fjalëkalimin', 'error'); return; }
    setLoading(true);
    try {
      const res = await api.setup(form);
      localStorage.setItem('store_token', res.token);
      setUser(res.user);
      setSetupDone(true);
      navigate('/dashboard');
    } catch (e) {
      toast(e.message, 'error');
    }
    setLoading(false);
  }

  const COLORS = ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#06B6D4','#F97316','#64748B','#92400E'];
  const ICONS = ['📦','🛒','🔧','💊','👕','📱','🍎','🥤','🍫','🧴','💡','🏷️','⭐','🎯','🔑'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-blue-900/50">
            <Store size={28} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">StoreManager</h1>
          <p className="text-slate-400 mt-1">Sistemi i menaxhimit të dyqanit</p>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1,2,3,4].map(s => (
            <React.Fragment key={s}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
                s < step ? 'bg-blue-600 border-blue-600 text-white' :
                s === step ? 'border-blue-500 text-blue-400 bg-slate-800' :
                'border-slate-600 text-slate-600 bg-slate-800'
              }`}>
                {s < step ? <Check size={14} /> : s}
              </div>
              {s < 4 && <div className={`w-12 h-0.5 ${s < step ? 'bg-blue-600' : 'bg-slate-700'}`} />}
            </React.Fragment>
          ))}
        </div>

        <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 shadow-2xl">
          {/* Step 1: Business type */}
          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Çfarë lloj biznesi ke?</h2>
              <p className="text-slate-400 text-sm mb-5">Kjo do të personalizojë kategorite dhe cilësimet e dyqanit tuaj</p>
              <div className="grid grid-cols-2 gap-3">
                {BUSINESS_TYPES.map(bt => (
                  <button
                    key={bt.id}
                    onClick={() => selectType(bt.id)}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      form.business_type === bt.id
                        ? 'border-blue-500 bg-blue-900/20'
                        : 'border-slate-700 hover:border-slate-500 bg-slate-900/50'
                    }`}
                  >
                    <div className="text-2xl mb-2">{bt.emoji}</div>
                    <div className="font-semibold text-white text-sm">{bt.label}</div>
                    <div className="text-slate-400 text-xs mt-0.5">{bt.desc}</div>
                  </button>
                ))}
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => form.business_type && setStep(2)}
                  disabled={!form.business_type}
                  className="btn-primary"
                >
                  Vazhdо <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Business info */}
          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Informacioni i biznesit</h2>
              <p className="text-slate-400 text-sm mb-5">Këto të dhëna do të shfaqen në faturat tuaja</p>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Emri i dyqanit *</label>
                    <input className="input" placeholder="p.sh. Dyqani im" value={form.business_name} onChange={e => setForm(f => ({...f, business_name: e.target.value}))} />
                  </div>
                  <div>
                    <label className="label">Pronari / Kontakti</label>
                    <input className="input" placeholder="Emri dhe mbiemri" value={form.owner_name} onChange={e => setForm(f => ({...f, owner_name: e.target.value}))} />
                  </div>
                </div>
                <div>
                  <label className="label">Adresa</label>
                  <input className="input" placeholder="Rruga, qyteti" value={form.address} onChange={e => setForm(f => ({...f, address: e.target.value}))} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Telefoni</label>
                    <input className="input" placeholder="+383..." value={form.phone} onChange={e => setForm(f => ({...f, phone: e.target.value}))} />
                  </div>
                  <div>
                    <label className="label">NUI / Numri Fiskal</label>
                    <input className="input" placeholder="Opsionale" value={form.tax_id} onChange={e => setForm(f => ({...f, tax_id: e.target.value}))} />
                  </div>
                </div>
                <div>
                  <label className="label">Monedha</label>
                  <select className="input" value={form.currency} onChange={e => setForm(f => ({...f, currency: e.target.value}))}>
                    <option value="EUR">EUR (€) - Euro</option>
                    <option value="USD">USD ($) - Dollar</option>
                    <option value="CHF">CHF (Fr) - Frank Zviceran</option>
                    <option value="ALL">ALL (L) - Lek Shqiptar</option>
                    <option value="MKD">MKD - Denar Maqedonas</option>
                  </select>
                </div>
              </div>
              <div className="mt-6 flex justify-between">
                <button onClick={() => setStep(1)} className="btn-secondary"><ChevronLeft size={14} /> Mbrapa</button>
                <button onClick={() => form.business_name && setStep(3)} disabled={!form.business_name} className="btn-primary">Vazdho <ChevronRight size={14} /></button>
              </div>
            </div>
          )}

          {/* Step 3: Categories */}
          {step === 3 && (
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Kategoritë e produkteve</h2>
              <p className="text-slate-400 text-sm mb-4">Kemi sugjeruar kategoritë bazuar në llojin e biznesit. Mund t'i modifikosh.</p>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {form.categories.map((cat, i) => (
                  <div key={i} className="flex items-center gap-2 bg-slate-900/50 rounded-lg p-2">
                    <select
                      value={cat.icon}
                      onChange={e => updateCategory(i, 'icon', e.target.value)}
                      className="w-14 text-center input px-1 py-1 text-base"
                    >
                      {ICONS.map(ic => <option key={ic} value={ic}>{ic}</option>)}
                    </select>
                    <input
                      className="input flex-1 py-1.5"
                      value={cat.name}
                      onChange={e => updateCategory(i, 'name', e.target.value)}
                      placeholder="Emri kategorisë"
                    />
                    <div className="flex gap-1">
                      {COLORS.map(c => (
                        <button
                          key={c}
                          onClick={() => updateCategory(i, 'color', c)}
                          className={`w-4 h-4 rounded-full flex-shrink-0 ${cat.color === c ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-900' : ''}`}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                    <button onClick={() => removeCategory(i)} className="text-red-400 hover:text-red-300 p-1 flex-shrink-0">
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
              <button onClick={addCategory} className="btn-ghost mt-3 w-full justify-center border border-dashed border-slate-600 hover:border-blue-500">
                <Plus size={14} /> Shto Kategori
              </button>
              <div className="mt-5 flex justify-between">
                <button onClick={() => setStep(2)} className="btn-secondary"><ChevronLeft size={14} /> Mbrapa</button>
                <button onClick={() => setStep(4)} className="btn-primary">Vazdho <ChevronRight size={14} /></button>
              </div>
            </div>
          )}

          {/* Step 4: Admin account */}
          {step === 4 && (
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Krijo llogarinë e administratorit</h2>
              <p className="text-slate-400 text-sm mb-5">Kjo do të jetë llogaria kryesore për hyrje</p>
              <div className="space-y-4">
                <div>
                  <label className="label">Emri i plotë</label>
                  <input className="input" placeholder="Emri dhe mbiemri" value={form.admin_name} onChange={e => setForm(f => ({...f, admin_name: e.target.value}))} />
                </div>
                <div>
                  <label className="label">Username *</label>
                  <input className="input" placeholder="p.sh. admin" value={form.admin_username} onChange={e => setForm(f => ({...f, admin_username: e.target.value}))} />
                </div>
                <div>
                  <label className="label">Fjalëkalimi *</label>
                  <input className="input" type="password" placeholder="Minimum 6 karaktere" value={form.admin_password} onChange={e => setForm(f => ({...f, admin_password: e.target.value}))} />
                </div>

                <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-700">
                  <h3 className="text-sm font-semibold text-slate-300 mb-2">📋 Përmbledhje</h3>
                  <div className="text-xs text-slate-400 space-y-1">
                    <div>🏪 <span className="text-slate-300">{form.business_name}</span></div>
                    <div>🏷️ <span className="text-slate-300">{BUSINESS_TYPES.find(t => t.id === form.business_type)?.label}</span></div>
                    <div>📂 <span className="text-slate-300">{form.categories.length} kategori</span></div>
                    <div>💰 <span className="text-slate-300">{form.currency}</span></div>
                  </div>
                </div>
              </div>
              <div className="mt-6 flex justify-between">
                <button onClick={() => setStep(3)} className="btn-secondary"><ChevronLeft size={14} /> Mbrapa</button>
                <button onClick={finish} disabled={loading || !form.admin_username || !form.admin_password} className="btn-success">
                  {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Check size={14} />}
                  Fillo!
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
