import React, { useState, useEffect } from 'react';
import { api } from '../api.js';
import Modal from '../components/Modal.jsx';
import { Search, Printer, Eye, Filter, TrendingUp } from 'lucide-react';

function Invoice({ sale }) {
  if (!sale) return null;
  return (
    <div>
      <div id="invoice-print" className="print-area bg-white rounded-xl p-6 text-slate-900 border border-slate-200 font-mono text-sm">
        <div className="text-center mb-4">
          <div className="text-xl font-bold">{sale.settings?.business_name}</div>
          {sale.settings?.address && <div className="text-slate-600 text-xs">{sale.settings.address}</div>}
          {sale.settings?.phone && <div className="text-slate-600 text-xs">Tel: {sale.settings.phone}</div>}
          {sale.settings?.tax_id && <div className="text-slate-600 text-xs">NUI: {sale.settings.tax_id}</div>}
          <div className="border-t border-dashed mt-3 mb-2" />
          <div className="text-xs">FATURA Nr: <strong>{sale.sale_number}</strong></div>
          <div className="text-xs text-slate-500">{new Date(sale.created_at).toLocaleString('sq-AL')}</div>
          {sale.customer_name && <div className="text-xs mt-1">Klienti: <strong>{sale.customer_name}</strong></div>}
        </div>

        <div className="border-t border-dashed my-3" />

        <div className="text-xs mb-2 grid grid-cols-12 text-slate-500 uppercase font-bold">
          <div className="col-span-6">Produkti</div>
          <div className="col-span-2 text-right">Çmimi</div>
          <div className="col-span-2 text-right">Sasia</div>
          <div className="col-span-2 text-right">Totali</div>
        </div>

        {sale.items?.map((item, i) => (
          <div key={i} className="grid grid-cols-12 text-xs py-1 border-b border-dashed border-slate-200">
            <div className="col-span-6 truncate">{item.product_name}</div>
            <div className="col-span-2 text-right">€{item.price.toFixed(2)}</div>
            <div className="col-span-2 text-right">{item.quantity} {item.unit}</div>
            <div className="col-span-2 text-right font-bold">€{item.subtotal.toFixed(2)}</div>
          </div>
        ))}

        <div className="border-t border-dashed mt-3 pt-3 space-y-1 text-xs">
          <div className="flex justify-between"><span>Nëntotali:</span><span>€{sale.subtotal?.toFixed(2)}</span></div>
          {sale.discount > 0 && <div className="flex justify-between text-red-500"><span>Zbritje:</span><span>-€{sale.discount.toFixed(2)}</span></div>}
          <div className="flex justify-between font-bold text-base pt-1 border-t border-dashed"><span>TOTALI:</span><span>€{sale.total.toFixed(2)}</span></div>
          <div className="flex justify-between"><span>Pagesa:</span><span>{sale.payment_method === 'cash' ? 'Cash' : 'Kartë Bankare'}</span></div>
        </div>

        <div className="border-t border-dashed mt-3 pt-3 text-center text-xs text-slate-400">
          {sale.settings?.receipt_footer}
        </div>
      </div>
      <button onClick={() => window.print()} className="btn-secondary w-full justify-center mt-4 no-print">
        <Printer size={14} /> Printo Faturën
      </button>
    </div>
  );
}

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState(null);
  const [invoiceModal, setInvoiceModal] = useState(false);
  const [filters, setFilters] = useState({ date_from: '', date_to: '', payment_method: '' });

  async function load() {
    setLoading(true);
    const params = {};
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to) params.date_to = filters.date_to;
    if (filters.payment_method) params.payment_method = filters.payment_method;
    const res = await api.getSales(params);
    setSales(res.sales);
    setTotal(res.total);
    setLoading(false);
  }

  useEffect(() => { load(); }, [filters]);

  async function openInvoice(sale) {
    const full = await api.getSale(sale.id);
    setSelectedSale(full);
    setInvoiceModal(true);
  }

  const totalRevenue = sales.reduce((s, sale) => s + sale.total, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Shitjet</h1>
          <p className="text-slate-400 text-sm">{total} shitje</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-900/30 border border-emerald-700/50 rounded-xl px-4 py-2">
          <TrendingUp size={16} className="text-emerald-400" />
          <span className="text-emerald-300 font-bold">€{totalRevenue.toFixed(2)}</span>
          <span className="text-slate-500 text-xs">filtri aktual</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div>
          <label className="label text-xs">Nga data</label>
          <input type="date" className="input" value={filters.date_from} onChange={e => setFilters(f => ({...f, date_from: e.target.value}))} />
        </div>
        <div>
          <label className="label text-xs">Deri data</label>
          <input type="date" className="input" value={filters.date_to} onChange={e => setFilters(f => ({...f, date_to: e.target.value}))} />
        </div>
        <div>
          <label className="label text-xs">Pagesa</label>
          <select className="input" value={filters.payment_method} onChange={e => setFilters(f => ({...f, payment_method: e.target.value}))}>
            <option value="">Të gjitha</option>
            <option value="cash">Cash</option>
            <option value="card">Kartë</option>
          </select>
        </div>
        {(filters.date_from || filters.date_to || filters.payment_method) && (
          <div className="flex items-end">
            <button onClick={() => setFilters({ date_from: '', date_to: '', payment_method: '' })} className="btn-ghost text-xs">
              ✕ Fshi filtrat
            </button>
          </div>
        )}
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Nr. Shitjes</th>
              <th>Data & Ora</th>
              <th>Klienti</th>
              <th>Zbritje</th>
              <th>Pagesa</th>
              <th className="text-right">Totali</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" className="text-center py-8 text-slate-500">Duke ngarkuar...</td></tr>
            ) : sales.length === 0 ? (
              <tr><td colSpan="7" className="text-center py-8 text-slate-500">Nuk ka shitje</td></tr>
            ) : sales.map(s => (
              <tr key={s.id}>
                <td><span className="font-mono text-blue-400 text-xs">{s.sale_number}</span></td>
                <td className="text-xs">{new Date(s.created_at).toLocaleString('sq-AL')}</td>
                <td>{s.customer_name || <span className="text-slate-600">—</span>}</td>
                <td>{s.discount > 0 ? <span className="text-red-400">-€{s.discount.toFixed(2)}</span> : <span className="text-slate-600">—</span>}</td>
                <td><span className={`badge ${s.payment_method === 'cash' ? 'badge-green' : 'badge-blue'}`}>{s.payment_method === 'cash' ? 'Cash' : 'Kartë'}</span></td>
                <td className="text-right font-bold text-emerald-400">€{s.total.toFixed(2)}</td>
                <td>
                  <button onClick={() => openInvoice(s)} className="btn-ghost p-1.5 text-xs flex items-center gap-1">
                    <Eye size={12} /> Fatura
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          {sales.length > 0 && (
            <tfoot>
              <tr>
                <td colSpan="5" className="font-bold text-slate-300 bg-slate-900/50">TOTALI ({sales.length} shitje)</td>
                <td className="text-right font-bold text-emerald-300 text-base bg-slate-900/50">€{totalRevenue.toFixed(2)}</td>
                <td className="bg-slate-900/50" />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <Modal open={invoiceModal} onClose={() => setInvoiceModal(false)} title={`Fatura ${selectedSale?.sale_number || ''}`} size="lg">
        <Invoice sale={selectedSale} />
      </Modal>
    </div>
  );
}
