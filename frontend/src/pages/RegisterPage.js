import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Building2, Globe } from 'lucide-react';

const roleOptions = ['owner', 'contractor', 'engineer', 'project_manager', 'finance'];

export default function RegisterPage() {
  const { login } = useAuth();
  const { t, lang, setLang, languages, currentLang } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', first_name: '', last_name: '', role: 'owner', company: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try { const { authAPI } = await import('../services/api'); await authAPI.register(form); await login(form.email, form.password); navigate('/dashboard'); } catch (err) { setError(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-end mb-4"><div className="relative">
          <button onClick={() => setShowLangMenu(!showLangMenu)} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-white text-sm transition"><Globe size={14} /> {currentLang?.flag} {currentLang?.label}</button>
          {showLangMenu && <div className="absolute right-0 top-10 w-40 bg-white rounded-xl shadow-xl overflow-hidden z-50">{languages.map(l => (<button key={l.code} onClick={() => { setLang(l.code); setShowLangMenu(false); }} className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 ${lang === l.code ? 'bg-primary-50 text-primary-600 font-medium' : ''}`}><span className="text-lg">{l.flag}</span> {l.label}{lang === l.code && <span className="ml-auto text-primary-600">✓</span>}</button>))}</div>}
        </div></div>
        <div className="text-center mb-8"><div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4"><Building2 size={32} className="text-primary-600" /></div><h1 className="text-3xl font-bold text-white">{t('app.name')}</h1><p className="text-primary-200 mt-2">{t('auth.register')}</p></div>
        <div className="card"><h2 className="text-xl font-bold mb-6">{t('auth.register')}</h2>
          {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3"><div><label className="label">{t('auth.firstName')}</label><input type="text" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} className="input-field" required /></div><div><label className="label">{t('auth.lastName')}</label><input type="text" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} className="input-field" required /></div></div>
            <div><label className="label">{t('auth.email')}</label><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="input-field" required /></div>
            <div><label className="label">{t('auth.password')}</label><input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="input-field" minLength={6} required /></div>
            <div><label className="label">{t('auth.role')}</label><select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="input-field">{roleOptions.map(r => <option key={r} value={r}>{t('roles.' + r)}</option>)}</select></div>
            <div><label className="label">{t('auth.company')}</label><input type="text" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} className="input-field" /></div>
            <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? t('auth.creatingAccount') : t('auth.createAccount')}</button>
          </form>
          <p className="text-center text-sm text-gray-500 mt-4">{t('auth.hasAccount')} <Link to="/login" className="text-primary-600 hover:underline font-medium">{t('auth.login')}</Link></p>
        </div>
      </div>
    </div>
  );
}
