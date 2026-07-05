import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { notificationAPI, subscriptionAPI } from '../../services/api';
import { Bell, Search, User, Globe, Crown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Header() {
  const { user } = useAuth();
  const { t, lang, setLang, languages, currentLang } = useLanguage();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [subscription, setSubscription] = useState(null);

  useEffect(() => {
    notificationAPI.getNotifications().then(({ data }) => setNotifications(data.notifications || [])).catch(() => {});
    subscriptionAPI.getStatus().then(({ data }) => setSubscription(data)).catch(() => {});
  }, []);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-3 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-4 flex-1">
        <div className="relative max-w-md w-full">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder={t('common.search') + '...'}
            className="input-field pl-10 text-sm"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Language Selector */}
        <div className="relative">
          <button
            onClick={() => { setShowLangMenu(!showLangMenu); setShowNotif(false); }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition text-sm font-medium"
          >
            <Globe size={16} className="text-gray-500" />
            <span>{currentLang?.flag} {currentLang?.label}</span>
          </button>

          {showLangMenu && (
            <div className="absolute right-0 top-12 w-44 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50">
              {languages.map(l => (
                <button
                  key={l.code}
                  onClick={() => { setLang(l.code); setShowLangMenu(false); }}
                  className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm transition hover:bg-gray-50 dark:hover:bg-gray-700 ${lang === l.code ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-600 font-medium' : ''}`}
                >
                  <span className="text-lg">{l.flag}</span>
                  <span>{l.label}</span>
                  {lang === l.code && <span className="ml-auto text-primary-600">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => { setShowNotif(!showNotif); setShowLangMenu(false); }}
            className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
          >
            <Bell size={20} className="text-gray-600 dark:text-gray-300" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotif && (
            <div className="absolute right-0 top-12 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50">
              <div className="p-3 border-b border-gray-200 dark:border-gray-700 font-semibold text-sm">{t('nav.notifications')}</div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="p-4 text-sm text-gray-500 text-center">{t('common.noData')}</p>
                ) : (
                  notifications.slice(0, 10).map(n => (
                    <div key={n.id} className={`p-3 border-b border-gray-100 dark:border-gray-700 ${!n.is_read ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}>
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Subscription Badge */}
        <button
          onClick={() => navigate('/subscription')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition ${
            subscription?.is_premium
              ? 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-yellow-900 hover:from-yellow-500 hover:to-yellow-600'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          <Crown size={14} className={subscription?.is_premium ? 'text-yellow-800' : ''} />
          <span>{subscription?.is_premium ? 'Premium' : 'Free'}</span>
        </button>

        {/* User Info */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
            <User size={16} className="text-primary-600 dark:text-primary-400" />
          </div>
          <div className="text-sm">
            <p className="font-medium">{user?.first_name} {user?.last_name}</p>
            <p className="text-xs text-gray-500">{t('roles.' + user?.role)}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
