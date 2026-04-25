import React, { useState, useEffect } from 'react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';
import { Save, Settings as SettingsIcon, Building2 } from 'lucide-react';

export default function Settings() {
  const { toast } = useApp();
  const [form, setForm] = useState({
    business_name: '', owner_name: '', address: '', phone: '',
    email: '', tax_id: '', currency: 'EUR', receipt_footer: 'Faleminderit për blerjen!'
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getSettings().then(s => {
      if (s) setForm({ ...form, ...s });
    });
  }, []);

  async function save() {
    setLoading(true);
    try {
      await api.updateSettings(form);
      toast('Cilësimet u ruajtën', 'success');
    } catch (e) { toast(e.message, 'error'); }
    setLoading(false);
  }

  const field = (key, label, opts = {}) => (
    <div>
      <label className="label">{label}</label>
      {opts.textarea
        ? <textarea className="input resize-none" rows="2" value={form[key] || ''} onChange={e => setForm(f => ({...f, [key]: e.target.value}))} placeholder={opts.placeholder} />
        : opts.select
        ? <select className="input" value={form[key] || ''} onChange={e => setForm(f => ({...f, [key]: e.target.value}))}>
            {opts.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        : <input className="input" type={opts.type || 'text'} value={form[key] || ''} onChange={e => setForm(f => ({...f, [key]: e.target.value}))} placeholder={opts.placeholder} />
      }
    </div>
  );

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2"><SettingsIcon size={18} /> Cilësimet</h1>
        <p className="text-slate-400 text-sm">Konfigurimet e dyqanit dhe faturave</p>
      </div>

      <div className="card space-y-4">
        <h2 className="font-semibold text-slate-200 flex items-center gap-2 pb-2 border-b border-slate-700">
          <Building2 size={15} /> Informacioni i Biznesit
        </h2>

        <div className="grid grid-cols-2 gap-4">
          {field('business_name', 'Emri i dyqanit *', { placeholder: 'Emri...' })}
          {field('owner_name', 'Pronari / Kontakti', { placeholder: 'Emri dhe mbiemri' })}
          {field('address', 'Adresa', { placeholder: 'Rruga, qyteti' })}
          {field('phone', 'Telefoni', { placeholder: '+383...' })}
          {field('email', 'Email', { type: 'email', placeholder: 'email@example.com' })}
          {field('tax_id', 'NUI / Numri Fiskal', { placeholder: 'Opsionale' })}
        </div>

        {field('currency', 'Monedha', {
          select: true,
          options: [['EUR', 'EUR (€) - Euro'], ['USD', 'USD ($) - Dollar'], ['CHF', 'CHF (Fr) - Frank Zviceran'], ['ALL', 'ALL (L) - Lek'], ['MKD', 'MKD - Denar']]
        })}

        {field('receipt_footer', 'Teksti fundor i faturës', { textarea: true, placeholder: 'Faleminderit...' })}

        {/* Preview */}
        <div className="bg-slate-900/50 rounded-xl border border-slate-700 p-4">
          <p className="text-xs text-slate-500 mb-3 uppercase tracking-wider">Pamja e faturës:</p>
          <div className="font-mono text-xs text-slate-300 text-center space-y-1">
            <div className="font-bold text-sm">{form.business_name || 'Emri Dyqanit'}</div>
            {form.address && <div className="text-slate-400">{form.address}</div>}
            {form.phone && <div className="text-slate-400">Tel: {form.phone}</div>}
            {form.tax_id && <div className="text-slate-400">NUI: {form.tax_id}</div>}
            <div className="border-t border-dashed border-slate-700 my-2" />
            <div className="text-slate-400">{form.receipt_footer}</div>
          </div>
        </div>

        <button onClick={save} disabled={loading} className="btn-primary">
          {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save size={14} />}
          Ruaj Cilësimet
        </button>
      </div>
    </div>
  );
}
