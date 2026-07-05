import React, { useState, useEffect } from 'react';
import { dashboardAPI, projectAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { BarChart3, TrendingUp, DollarSign } from 'lucide-react';
import PremiumGuard from '../components/PremiumGuard';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function ReportsPage() {
  const { t } = useLanguage();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [reportType, setReportType] = useState('progress');
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { projectAPI.getProjects().then(r => { setProjects(r.data.projects); if (r.data.projects.length > 0) setSelectedProject(r.data.projects[0].id); }).finally(() => setLoading(false)); }, []);
  useEffect(() => { if (selectedProject) { dashboardAPI.getReports({ type: reportType, project_id: selectedProject }).then(r => setReportData(r.data.report || [])); } }, [selectedProject, reportType]);

  const formatCurrency = (v) => v ? `฿${(parseFloat(v) / 1000000).toFixed(1)}M` : '฿0';
  const milestoneStatusData = reportData.filter(r => r.title).reduce((acc, m) => { const status = m.status || 'unknown'; const existing = acc.find(a => a.name === status); if (existing) existing.value++; else acc.push({ name: status, value: 1 }); return acc; }, []);
  const paymentData = reportData.map(p => ({ name: p.payment_number || '—', amount: parseFloat(p.amount) || 0 }));

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;

  return (
    <PremiumGuard feature="advanced_reports">
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold">{t('reports.title')}</h1><p className="text-gray-500 text-sm mt-1">{t('reports.subtitle')}</p></div>
        <select className="input-field w-64" value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700">
        {[{ key: 'progress', label: t('reports.progressReport'), icon: BarChart3 }, { key: 'payment', label: t('reports.paymentReport'), icon: DollarSign }, { key: 'cashflow', label: t('reports.cashFlow'), icon: TrendingUp }].map(tp => (
          <button key={tp.key} onClick={() => setReportType(tp.key)} className={`px-4 py-2 text-sm font-medium border-b-2 transition flex items-center gap-2 ${reportType === tp.key ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500'}`}><tp.icon size={16} /> {tp.label}</button>
        ))}</div>
      {reportType === 'progress' && (<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card"><h3 className="font-semibold mb-4">{t('reports.milestoneStatus')}</h3><ResponsiveContainer width="100%" height={300}><PieChart><Pie data={milestoneStatusData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>{milestoneStatusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
        <div className="card"><h3 className="font-semibold mb-4">{t('reports.milestones')}</h3><div className="space-y-3">{reportData.filter(m => m.title).map((m, i) => (<div key={i} className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"><div className="flex items-center justify-between"><span className="font-medium text-sm">{m.title}</span><span className="badge-gray text-xs">{m.status}</span></div><div className="mt-2 w-full bg-gray-200 dark:bg-gray-600 rounded-full h-1.5"><div className="bg-primary-500 h-1.5 rounded-full" style={{ width: `${m.progress_percentage || 0}%` }}></div></div></div>))}</div></div>
      </div>)}
      {reportType === 'payment' && (<div className="card"><h3 className="font-semibold mb-4">{t('reports.paymentHistory')}</h3><ResponsiveContainer width="100%" height={350}><BarChart data={paymentData}><CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" /><XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} tickFormatter={v => `${(v/1000000).toFixed(0)}M`} /><Tooltip formatter={v => formatCurrency(v)} /><Bar dataKey="amount" fill="#3b82f6" radius={[4,4,0,0]} name={t('payments.amount')} /></BarChart></ResponsiveContainer></div>)}
      {reportType === 'cashflow' && (<div className="card"><h3 className="font-semibold mb-4">{t('reports.monthlyCashFlow')}</h3><ResponsiveContainer width="100%" height={400}><LineChart data={reportData.map(r => ({ month: r.month, amount: parseFloat(r.amount) }))}><CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" /><XAxis dataKey="month" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} tickFormatter={v => `${(v/1000000).toFixed(0)}M`} /><Tooltip formatter={v => formatCurrency(v)} /><Line type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} name={t('reports.paymentReceived')} /></LineChart></ResponsiveContainer></div>)}
    </div>
    </PremiumGuard>
  );
}
