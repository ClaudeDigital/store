import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { ShoppingCart, Package, TrendingUp, AlertTriangle, ArrowRight, Calendar } from 'lucide-react';

function StatCard({ icon: Icon, label, value, sub, color, onClick }) {
  return (
    <div onClick={onClick} className={`card cursor-pointer hover:border-slate-600 transition-all ${onClick ? 'hover:shadow-lg' : ''}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {sub && <p className="text-slate-500 text-xs mt-0.5">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={18} className="text-white" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.getDashboard(), api.getSettings()])
      .then(([d, s]) => { setData(d); setSettings(s); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const fmt = (n) => `${settings?.currency || 'EUR'} ${(n || 0).toFixed(2)}`;

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const maxRevenue = data?.salesChart?.reduce((m, d) => Math.max(m, d.revenue), 0) || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{settings?.business_name || 'Dashboard'}</h1>
          <p className="text-slate-400 text-sm mt-0.5">{new Date().toLocaleDateString('sq-AL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
        <button onClick={() => navigate('/pos')} className="btn-primary">
          <ShoppingCart size={15} /> Hap Kasën
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={ShoppingCart} label="Shitje Sot" value={data?.todaySales?.cnt || 0} sub={fmt(data?.todaySales?.revenue)} color="bg-blue-600" onClick={() => navigate('/sales')} />
        <StatCard icon={TrendingUp} label="Të Ardhura Muaji" value={fmt(data?.monthSales?.revenue)} sub={`${data?.monthSales?.cnt || 0} shitje`} color="bg-emerald-600" />
        <StatCard icon={Package} label="Produkte Totale" value={data?.totalProducts || 0} color="bg-purple-600" onClick={() => navigate('/products')} />
        <StatCard icon={AlertTriangle} label="Stok i Ulët" value={data?.lowStock || 0} color="bg-amber-600" onClick={() => navigate('/products?low_stock=1')} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-200 flex items-center gap-2"><Calendar size={15} /> Shitjet 7 Ditët e Fundit</h3>
          </div>
          {data?.salesChart?.length > 0 ? (
            <div className="flex items-end gap-2 h-32">
              {data.salesChart.map(d => (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                  <div className="text-xs text-slate-500">{d.revenue > 0 ? `€${d.revenue.toFixed(0)}` : ''}</div>
                  <div
                    className="w-full bg-blue-600 rounded-t-sm transition-all hover:bg-blue-500 min-h-1"
                    style={{ height: `${Math.max(4, (d.revenue / maxRevenue) * 100)}%` }}
                    title={`${d.date}: €${d.revenue.toFixed(2)}`}
                  />
                  <div className="text-xs text-slate-500 text-center">
                    {new Date(d.date + 'T00:00:00').toLocaleDateString('sq-AL', { day: 'numeric', month: 'short' })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-32 flex items-center justify-center text-slate-500 text-sm">Nuk ka shitje ende</div>
          )}
        </div>

        {/* Top products */}
        <div className="card">
          <h3 className="font-semibold text-slate-200 mb-4">🏆 Top Produkte (muaji)</h3>
          {data?.topProducts?.length > 0 ? (
            <div className="space-y-3">
              {data.topProducts.map((p, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? 'bg-amber-500 text-amber-900' : i === 1 ? 'bg-slate-400 text-slate-900' : i === 2 ? 'bg-amber-700 text-amber-100' : 'bg-slate-700 text-slate-400'}`}>
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-slate-300 truncate">{p.name}</div>
                    <div className="text-xs text-slate-500">{p.qty?.toFixed(0)} njësi</div>
                  </div>
                  <div className="text-sm font-medium text-emerald-400">€{p.revenue?.toFixed(2)}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-slate-500 text-sm text-center py-4">Nuk ka shitje ende</div>
          )}
        </div>
      </div>

      {/* Recent sales */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-200">🕒 Shitjet e Fundit</h3>
          <button onClick={() => navigate('/sales')} className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1">
            Të gjitha <ArrowRight size={12} />
          </button>
        </div>
        {data?.recentSales?.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Nr. Shitjes</th>
                  <th>Data</th>
                  <th>Klienti</th>
                  <th>Pagesa</th>
                  <th className="text-right">Totali</th>
                </tr>
              </thead>
              <tbody>
                {data.recentSales.map(s => (
                  <tr key={s.id} className="cursor-pointer" onClick={() => navigate('/sales')}>
                    <td className="font-mono text-blue-400">{s.sale_number}</td>
                    <td>{new Date(s.created_at).toLocaleString('sq-AL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                    <td>{s.customer_name || <span className="text-slate-600">—</span>}</td>
                    <td><span className={`badge ${s.payment_method === 'cash' ? 'badge-green' : 'badge-blue'}`}>{s.payment_method === 'cash' ? 'Cash' : 'Kartë'}</span></td>
                    <td className="text-right font-medium text-emerald-400">€{s.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-slate-500">
            <ShoppingCart size={32} className="mx-auto mb-2 opacity-30" />
            <p>Nuk ka shitje ende. <button onClick={() => navigate('/pos')} className="text-blue-400">Hap kasën →</button></p>
          </div>
        )}
      </div>
    </div>
  );
}
