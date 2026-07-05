import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  LayoutDashboard, FileText, FolderOpen, Target, CreditCard,
  ClipboardCheck, BarChart3, MessageSquare, Users, LogOut,
  ChevronLeft, ChevronRight, Moon, Sun, Crown
} from 'lucide-react';

export default function Sidebar({ collapsed, onToggle }) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(localStorage.getItem('darkMode') === 'true');

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem('darkMode', next);
    document.documentElement.classList.toggle('dark', next);
  };

  const handleLogout = () => { logout(); navigate('/login'); };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: t('nav.dashboard') },
    { to: '/projects', icon: FolderOpen, label: t('nav.projects') },
    { to: '/purchase-orders', icon: FileText, label: t('nav.purchaseOrders') },
    { to: '/milestones', icon: Target, label: t('nav.milestones') },
    { to: '/boq', icon: ClipboardCheck, label: t('nav.boq') },
    { to: '/payments', icon: CreditCard, label: t('nav.payments') },
    { to: '/progress', icon: BarChart3, label: t('nav.progress') },
    { to: '/reports', icon: BarChart3, label: t('nav.reports') },
    { to: '/messages', icon: MessageSquare, label: t('nav.messages') },
    { to: '/audit', icon: Users, label: t('nav.audit') },
    { to: '/subscription', icon: Crown, label: t('nav.premium', 'Premium') },
  ];

  return (
    <aside className={`fixed left-0 top-0 h-full bg-primary-900 text-white transition-all duration-300 z-50 flex flex-col ${collapsed ? 'w-[70px]' : 'w-[260px]'}`}>
      <div className="flex items-center justify-between p-4 border-b border-primary-700/50">
        {!collapsed && <span className="text-lg font-bold tracking-tight">{t('app.name')}</span>}
        <button onClick={onToggle} className="p-1.5 rounded-lg hover:bg-primary-700/50 transition">
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      <nav className="flex-1 py-3 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive ? 'bg-primary-700 text-white shadow-md' : 'text-primary-200 hover:bg-primary-800 hover:text-white'
              }`
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon size={20} />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-primary-700/50 space-y-1">
        <button
          onClick={toggleDarkMode}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-primary-200 hover:bg-primary-800 hover:text-white transition"
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          {!collapsed && <span>{darkMode ? t('nav.lightMode') : t('nav.darkMode')}</span>}
        </button>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-primary-200 hover:bg-red-600 hover:text-white transition"
        >
          <LogOut size={18} />
          {!collapsed && <span>{t('nav.logout')}</span>}
        </button>
      </div>
    </aside>
  );
}
