import React, { useState, useEffect } from 'react';
import { dashboardAPI, paymentAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, DollarSign, AlertTriangle, Clock, CheckCircle, FolderOpen } from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function DashboardPage() {
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);
  const [financial, setFinancial] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardAPI.getStats().then(r => setStats(r.data)),
      paymentAPI.getSummary().then(r => setFinancial(r.data.summary)),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;

  const milestoneStatus = [
    { name: t('common.pending') || 'Pending', value: 2 },
    { name: 'In Progress', value: 2 },
    { name: 'Approved', value: 1 },
    { name: 'Paid', value: 0 },
  ];

  const cashflowData = [
    { month: 'Jan', income: 0, expense: 12000000 },
    { month: 'Feb', income: 0, expense: 8500000 },
    { month: 'Mar', income: 0, expense: 6200000 },
    { month: 'Apr', income: 127500000, expense: 15000000 },
    { month: 'May', income: 0, expense: 18000000 },
    { month: 'Jun', income: 165750000, expense: 22000000 },
  ];

  const formatCurrency = (val) => {
    if (!val) return '฿0';
    if (val >= 1000000) return `฿${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `฿${(val / 1000).toFixed(0)}K`;
    return `฿${val.toFixed(0)}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('dashboard.title')}</h1>
        <p className="text-gray-500 text-sm mt-1">{t('dashboard.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t('dashboard.activeProjects'), value: stats?.active_projects || 0, icon: FolderOpen, color: 'bg-blue-500' },
          { label: t('dashboard.activeMilestones'), value: stats?.active_milestones || 0, icon: Clock, color: 'bg-amber-500' },
          { label: t('dashboard.pendingPayments'), value: stats?.pending_payments || 0, icon: AlertTriangle, color: 'bg-orange-500', sub: formatCurrency(stats?.pending_payment_amount) },
          { label: t('dashboard.totalPaid'), value: formatCurrency(stats?.total_paid), icon: CheckCircle, color: 'bg-emerald-500' },
        ].map((s, i) => (
          <div key={i} className="card flex items-center gap-4">
            <div className={`${s.color} p-3 rounded-xl`}>
              <s.icon size={24} className="text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-500">{s.label}</p>
              <p className="text-2xl font-bold">{s.value}</p>
              {s.sub && <p className="text-xs text-gray-400">{s.sub}</p>}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <h3 className="font-semibold mb-4">{t('dashboard.cashFlow')}</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={cashflowData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `${(v/1000000).toFixed(0)}M`} />
              <Tooltip formatter={v => formatCurrency(v)} />
              <Bar dataKey="income" fill="#10b981" name={t('dashboard.income')} radius={[4,4,0,0]} />
              <Bar dataKey="expense" fill="#ef4444" name={t('dashboard.expense')} radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-4">{t('dashboard.milestoneStatus')}</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={milestoneStatus} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                {milestoneStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-4">
            {milestoneStatus.map((s, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }}></div>
                  <span>{s.name}</span>
                </div>
                <span className="font-medium">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {financial && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: t('dashboard.contractValue'), value: financial.total_contract_value, color: 'text-blue-600' },
            { label: t('dashboard.totalPaid'), value: financial.total_paid, color: 'text-emerald-600' },
            { label: t('dashboard.pending'), value: financial.total_pending, color: 'text-amber-600' },
            { label: t('dashboard.outstanding'), value: financial.outstanding_balance, color: 'text-red-600' },
          ].map((s, i) => (
            <div key={i} className="card text-center">
              <p className="text-sm text-gray-500">{s.label}</p>
              <p className={`text-2xl font-bold mt-1 ${s.color}`}>{formatCurrency(s.value)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <h3 className="font-semibold mb-4">{t('dashboard.recentActivity')}</h3>
        {stats?.recent_activity?.length > 0 ? (
          <div className="space-y-3">
            {stats.recent_activity.map((a, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="w-2 h-2 bg-primary-500 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <p className="text-sm font-medium">{a.action}</p>
                  <p className="text-xs text-gray-500">{a.user_email} &middot; {new Date(a.created_at).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-8">{t('dashboard.noActivity')}</p>
        )}
      </div>
    </div>
  );
}
