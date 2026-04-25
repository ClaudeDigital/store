import React, { useState, useEffect } from 'react';
import { api } from '../api.js';
import { BarChart2, Package, TrendingUp, Printer, Download, Calendar } from 'lucide-react';

export default function Reports() {
  const [tab, setTab] = useState('sales');
  const [salesReport, setSalesReport] = useState(null);
  const [stockReport, setStockReport] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(false);
  const today = new Date().toISOString().split('T')[0];
  const monthStart = today.slice(0, 7) + '-01';
  const [dateFrom, setDateFrom] = useState(monthStart);
  const [dateTo, setDateTo] = useState(today);

  useEffect(() => {
    api.getSettings().then(setSettings);
    loadStockReport();
  }, []);

  async function loadSalesReport() {
    setLoading(true);
    const r = await api.getSalesReport({ date_from: dateFrom, date_to: dateTo });
    setSalesReport(r);
    setLoading(false);
  }

  async function loadStockReport() {
    const r = await api.getStockReport();
    setStockReport(r);
  }

  useEffect(() => {
    if (tab === 'sales') loadSalesReport();
    if (tab === 'stock') loadStockReport();
  }, [tab]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Raportet</h1>
          <p className="text-slate-400 text-sm">Analiza financiare dhe stoku</p>
        </div>
        <button onClick={() => window.print()} className="btn-secondary no-print">
          <Printer size={14} /> Printo
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-700 no-print">
        {[
          { id: 'sales', icon: TrendingUp, label: 'Raporti Shitjeve' },
          { id: 'stock', icon: Package, label: 'Raporti Stoku' },
        ].map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all -mb-px ${tab === id ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* Sales Report */}
      {tab === 'sales' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 items-end no-print">
            <div>
              <label className="label text-xs">Nga data</label>
              <input type="date" className="input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </div>
            <div>
              <label className="label text-xs">Deri data</label>
              <input type="date" className="input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </div>
            <button onClick={loadSalesReport} disabled={loading} className="btn-primary">
              {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <BarChart2 size={14} />}
              Gjenero Raportin
            </button>
          </div>

          {salesReport && (
            <div className="print-area space-y-4">
              {/* Print header */}
              <div className="hidden print:block text-center mb-6">
                <h2 className="text-2xl font-bold">{settings?.business_name}</h2>
                <h3 className="text-lg mt-1">RAPORT SHITJESH</h3>
                <p>Periudha: {salesReport.period?.from} — {salesReport.period?.to}</p>
              </div>

              {/* Summary cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="card text-center">
                  <div className="text-2xl font-bold text-white">{salesReport.summary?.total_sales || 0}</div>
                  <div className="text-xs text-slate-400 mt-1">Shitje Gjithsej</div>
                </div>
                <div className="card text-center">
                  <div className="text-2xl font-bold text-emerald-400">€{(salesReport.summary?.revenue || 0).toFixed(2)}</div>
                  <div className="text-xs text-slate-400 mt-1">Të Ardhura Totale</div>
                </div>
                <div className="card text-center">
                  <div className="text-2xl font-bold text-blue-400">€{(salesReport.summary?.avg_sale || 0).toFixed(2)}</div>
                  <div className="text-xs text-slate-400 mt-1">Mesatarja / Shitje</div>
                </div>
                <div className="card text-center">
                  <div className="text-2xl font-bold text-amber-400">€{(salesReport.summary?.total_discount || 0).toFixed(2)}</div>
                  <div className="text-xs text-slate-400 mt-1">Zbritje Totale</div>
                </div>
              </div>

              {/* By payment method */}
              {salesReport.byPayment?.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold text-slate-200 mb-3">Metodat e Pagesës</h3>
                  <div className="space-y-2">
                    {salesReport.byPayment.map(p => (
                      <div key={p.payment_method} className="flex items-center gap-3">
                        <span className="text-lg">{p.payment_method === 'cash' ? '💵' : '💳'}</span>
                        <span className="text-slate-300 capitalize flex-1">{p.payment_method === 'cash' ? 'Cash' : 'Kartë Bankare'}</span>
                        <span className="text-slate-400">{p.cnt} shitje</span>
                        <span className="font-bold text-emerald-400">€{p.revenue.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Daily breakdown */}
              {salesReport.daily?.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold text-slate-200 mb-3">Shitjet Ditore</h3>
                  <div className="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>Data</th>
                          <th className="text-right">Nr. Shitjeve</th>
                          <th className="text-right">Të Ardhurat</th>
                        </tr>
                      </thead>
                      <tbody>
                        {salesReport.daily.map(d => (
                          <tr key={d.date}>
                            <td>{new Date(d.date + 'T00:00:00').toLocaleDateString('sq-AL', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</td>
                            <td className="text-right">{d.cnt}</td>
                            <td className="text-right font-medium text-emerald-400">€{d.revenue.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td className="font-bold">GJITHSEJ</td>
                          <td className="text-right font-bold">{salesReport.summary?.total_sales}</td>
                          <td className="text-right font-bold text-emerald-300">€{salesReport.summary?.revenue.toFixed(2)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}

              {/* Top products */}
              {salesReport.topProducts?.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold text-slate-200 mb-3">Top 10 Produkte</h3>
                  <div className="table-container">
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Produkti</th>
                          <th>Barkodi</th>
                          <th className="text-right">Sasia</th>
                          <th className="text-right">Të Ardhurat</th>
                        </tr>
                      </thead>
                      <tbody>
                        {salesReport.topProducts.map((p, i) => (
                          <tr key={i}>
                            <td className="font-bold text-slate-400">{i + 1}</td>
                            <td className="font-medium text-slate-200">{p.name || 'I fshirë'}</td>
                            <td className="font-mono text-xs">{p.barcode || '—'}</td>
                            <td className="text-right">{p.qty?.toFixed(2)}</td>
                            <td className="text-right font-bold text-emerald-400">€{p.revenue.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Stock Report */}
      {tab === 'stock' && stockReport && (
        <div className="space-y-4 print-area">
          {/* Print header */}
          <div className="hidden print:block text-center mb-6">
            <h2 className="text-2xl font-bold">{settings?.business_name}</h2>
            <h3 className="text-lg mt-1">RAPORT STOKU</h3>
            <p>Data: {new Date().toLocaleDateString('sq-AL')}</p>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="card text-center">
              <div className="text-2xl font-bold text-white">{stockReport.summary?.total || 0}</div>
              <div className="text-xs text-slate-400 mt-1">Produkte Gjithsej</div>
            </div>
            <div className="card text-center">
              <div className="text-2xl font-bold text-emerald-400">€{(stockReport.summary?.total_value || 0).toFixed(2)}</div>
              <div className="text-xs text-slate-400 mt-1">Vlera Totale Stoku</div>
            </div>
            <div className="card text-center">
              <div className="text-2xl font-bold text-red-400">{stockReport.summary?.out_of_stock || 0}</div>
              <div className="text-xs text-slate-400 mt-1">Produkte të Mbaruara</div>
            </div>
            <div className="card text-center">
              <div className="text-2xl font-bold text-amber-400">{stockReport.summary?.low_stock || 0}</div>
              <div className="text-xs text-slate-400 mt-1">Stok i Ulët</div>
            </div>
          </div>

          {/* By category */}
          {stockReport.byCategory?.length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-slate-200 mb-3">Stoku sipas Kategorisë</h3>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Kategoria</th>
                      <th className="text-right">Produkte</th>
                      <th className="text-right">Sasia Totale</th>
                      <th className="text-right">Vlera</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockReport.byCategory.map((c, i) => (
                      <tr key={i}>
                        <td><span className="font-medium">{c.icon} {c.name || 'Pa kategori'}</span></td>
                        <td className="text-right">{c.products}</td>
                        <td className="text-right">{(c.total_qty || 0).toFixed(2)}</td>
                        <td className="text-right font-bold text-emerald-400">€{(c.value || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* All products */}
          <div className="card">
            <h3 className="font-semibold text-slate-200 mb-3">Lista e Plotë e Stoku</h3>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Produkti</th>
                    <th>Kategoria</th>
                    <th>Barkodi</th>
                    <th className="text-right">Njësia</th>
                    <th className="text-right">Stoku</th>
                    <th className="text-right">Çmimi Shitje</th>
                    <th className="text-right">Vlera</th>
                    <th>Gjendja</th>
                  </tr>
                </thead>
                <tbody>
                  {stockReport.products?.map(p => (
                    <tr key={p.id}>
                      <td className="font-medium text-slate-200">{p.name}</td>
                      <td><span className="text-xs">{p.category_icon} {p.category_name || '—'}</span></td>
                      <td className="font-mono text-xs text-slate-400">{p.barcode || '—'}</td>
                      <td className="text-right text-xs">{p.unit}</td>
                      <td className={`text-right font-medium ${p.stock <= 0 ? 'text-red-400' : p.stock <= p.min_stock && p.min_stock > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
                        {p.stock}
                      </td>
                      <td className="text-right text-emerald-400">€{p.sell_price.toFixed(2)}</td>
                      <td className="text-right font-bold text-emerald-400">€{(p.stock_value || 0).toFixed(2)}</td>
                      <td>
                        {p.stock <= 0 ? <span className="badge badge-red">Mbaruar</span>
                         : p.stock <= p.min_stock && p.min_stock > 0 ? <span className="badge badge-yellow">Pak</span>
                         : <span className="badge badge-green">OK</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan="6" className="font-bold text-slate-300 bg-slate-900/50">VLERA TOTALE E STOKU</td>
                    <td className="text-right font-bold text-emerald-300 bg-slate-900/50">€{(stockReport.summary?.total_value || 0).toFixed(2)}</td>
                    <td className="bg-slate-900/50" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
