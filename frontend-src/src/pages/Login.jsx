import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../App.jsx';
import { api } from '../api.js';
import { Store, LogIn } from 'lucide-react';

export default function Login() {
  const { setUser, toast } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.login(form);
      localStorage.setItem('store_token', res.token);
      setUser(res.user);
      navigate('/dashboard');
    } catch (e) {
      toast(e.message, 'error');
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-blue-900/50">
            <Store size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">StoreManager</h1>
          <p className="text-slate-400 text-sm mt-1">Hyr në sistemin tënd</p>
        </div>

        <form onSubmit={handleLogin} className="bg-slate-800 rounded-2xl border border-slate-700 p-6 shadow-2xl space-y-4">
          <div>
            <label className="label">Username</label>
            <input className="input" placeholder="Username" value={form.username} onChange={e => setForm(f => ({...f, username: e.target.value}))} autoFocus />
          </div>
          <div>
            <label className="label">Fjalëkalimi</label>
            <input className="input" type="password" placeholder="••••••••" value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))} />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-2.5 mt-2">
            {loading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <LogIn size={15} />}
            Hyr
          </button>
        </form>
      </div>
    </div>
  );
}
