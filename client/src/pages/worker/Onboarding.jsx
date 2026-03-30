// src/pages/worker/Onboarding.jsx — Landing/Login/Register page

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';

export default function Onboarding() {
  const [mode, setMode]     = useState('login'); // 'login' | 'register'
  const [form, setForm]     = useState({ name: '', email: '', phone: '', password: '', platform: 'ZOMATO' });
  const { login, register, loading } = useAuth();
  const navigate             = useNavigate();

  /** handleSubmit — Dispatches login or register action */
  const handleSubmit = async (e) => {
    e.preventDefault();
    const action = mode === 'login' ? login(form) : register(form);
    const result = await action;
    if (result.meta?.requestStatus === 'fulfilled') {
      toast.success(mode === 'login' ? 'Welcome back! 👋' : 'Account created! 🎉');
      navigate(result.payload.user?.role === 'ADMIN' ? '/admin' : '/dashboard');
    } else {
      toast.error(result.payload || 'Something went wrong');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 px-4">
      <div className="card w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-orange-400">🛡️ GigShield</h1>
          <p className="text-slate-400 mt-2 text-sm">Parametric Income Insurance for Gig Workers</p>
        </div>

        {/* Toggle */}
        <div className="flex rounded-xl overflow-hidden border border-slate-700 mb-6">
          {['login', 'register'].map((m) => (
            <button key={m} onClick={() => setMode(m)}
              className={`flex-1 py-2 text-sm font-medium transition ${mode === m ? 'bg-orange-500 text-white' : 'text-slate-400 hover:text-white'}`}>
              {m === 'login' ? 'Login' : 'Register'}
            </button>
          ))}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <input className="input" placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <input className="input" placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
              <select className="input" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
                <option value="ZOMATO">Zomato</option>
                <option value="SWIGGY">Swiggy</option>
                <option value="BOTH">Both</option>
              </select>
            </>
          )}
          <input className="input" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input className="input" type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
