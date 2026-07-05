import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Building2, Eye, EyeOff, Globe } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { t, lang, setLang, languages, currentLang } = useLanguage();
  const navigate = useNavigate();
  const [showLangMenu, setShowLangMenu] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || t('auth.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (em) => {
    setEmail(em);
    setPassword('demo123');
    setError('');
    setLoading(true);
    try {
      await login(em, 'demo123');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || t('auth.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Language Selector Top Right */}
        <div className="flex justify-end mb-4">
          <div className="relative">
            <button onClick={() => setShowLangMenu(!showLangMenu)} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-white text-sm transition">
              <Globe size={14} /> {currentLang?.flag} {currentLang?.label}
            </button>
            {showLangMenu && (
              <div className="absolute right-0 top-10 w-40 bg-white rounded-xl shadow-xl overflow-hidden z-50">
                {languages.map(l => (
                  <button key={l.code} onClick={() => { setLang(l.code); setShowLangMenu(false); }}
                    className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 ${lang === l.code ? 'bg-primary-50 text-primary-600 font-medium' : ''}`}>
                    <span className="text-lg">{l.flag}</span> {l.label}
                    {lang === l.code && <span className="ml-auto text-primary-600">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
            <Building2 size={32} className="text-primary-600" />
          </div>
          <h1 className="text-3xl font-bold text-white">{t('app.name')}</h1>
          <p className="text-primary-200 mt-2">{t('app.tagline')}</p>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold mb-6">{t('auth.login')}</h2>
          {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">{t('auth.email')}</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="input-field" placeholder="your@email.com" required />
            </div>
            <div>
              <label className="label">{t('auth.password')}</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} className="input-field pr-10" placeholder="••••••" required />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? t('auth.signingIn') : t('auth.login')}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-xs text-gray-500 text-center mb-3">{t('auth.quickDemo')}</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { email: 'owner@demo.com', label: t('roles.owner') },
                { email: 'contractor@demo.com', label: t('roles.contractor') },
                { email: 'engineer@demo.com', label: t('roles.engineer') },
                { email: 'pm@demo.com', label: t('roles.project_manager') },
                { email: 'finance@demo.com', label: t('roles.finance') },
              ].map(d => (
                <button key={d.email} onClick={() => quickLogin(d.email)} className="text-xs px-3 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded-lg transition font-medium">
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-sm text-gray-500 mt-4">
            {t('auth.noAccount')} <Link to="/register" className="text-primary-600 hover:underline font-medium">{t('auth.register')}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
