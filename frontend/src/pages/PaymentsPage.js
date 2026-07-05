import React, { useState, useEffect } from 'react';
import { paymentAPI, milestoneAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { CreditCard, CheckCircle, Clock, AlertTriangle, Send } from 'lucide-react';

const statusColors = { pending: 'badge-gray', submitted: 'badge-info', approved: 'badge-warning', processing: 'badge-info', paid: 'badge-success', rejected: 'badge-danger', overdue: 'badge-danger' };
const statusIcons = { pending: Clock, submitted: Send, approved: CheckCircle, paid: CheckCircle, overdue: AlertTriangle };

export default function PaymentsPage() {
  const { t } = useLanguage();
  const [payments, setPayments] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedMilestone, setSelectedMilestone] = useState('');

  useEffect(() => { Promise.all([paymentAPI.getPayments().then(r => setPayments(r.data.payments)), paymentAPI.getSummary().then(r => setSummary(r.data.summary)), milestoneAPI.getMilestones({}).then(r => setMilestones(r.data.milestones.filter(m => m.status === 'approved')))]).finally(() => setLoading(false)); }, []);

  const handleRequestPayment = async () => { if (!selectedMilestone) return; try { const { data } = await paymentAPI.requestPayment({ milestone_id: selectedMilestone }); setPayments([data.payment, ...payments]); setShowRequestModal(false); setSelectedMilestone(''); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const handleApprove = async (id) => { try { const { data } = await paymentAPI.approvePayment(id); setPayments(payments.map(p => p.id === id ? data.payment : p)); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const handleProcess = async (id) => { try { const { data } = await paymentAPI.processPayment(id, { payment_method: 'Bank Transfer', payment_reference: `REF-${Date.now()}` }); setPayments(payments.map(p => p.id === id ? data.payment : p)); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const formatCurrency = (v) => v ? `฿${parseFloat(v).toLocaleString()}` : '฿0';

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold">{t('payments.title')}</h1><p className="text-gray-500 text-sm mt-1">{t('payments.subtitle')}</p></div><button onClick={() => setShowRequestModal(true)} className="btn-primary flex items-center gap-2"><CreditCard size={18} /> {t('payments.requestPayment')}</button></div>
      {summary && (<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {[{ label: t('payments.contractValue'), value: summary.total_contract_value, color: 'text-blue-600' }, { label: t('payments.totalPaid'), value: summary.total_paid, color: 'text-emerald-600' }, { label: t('dashboard.pending'), value: summary.total_pending, color: 'text-amber-600' }, { label: t('dashboard.overdue'), value: summary.total_overdue, color: 'text-red-600' }, { label: t('payments.outstanding'), value: summary.outstanding_balance, color: 'text-purple-600' }].map((s, i) => (<div key={i} className="card text-center"><p className="text-xs text-gray-500">{s.label}</p><p className={`text-xl font-bold mt-1 ${s.color}`}>{formatCurrency(s.value)}</p></div>))}
      </div>)}
      <div className="card overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-gray-200 dark:border-gray-700">
        <th className="text-left p-3 font-medium text-gray-500">{t('payments.paymentNumber')}</th><th className="text-left p-3 font-medium text-gray-500">{t('payments.milestone')}</th><th className="text-left p-3 font-medium text-gray-500">{t('po.contractor')}</th><th className="text-right p-3 font-medium text-gray-500">{t('payments.amount')}</th><th className="text-right p-3 font-medium text-gray-500">{t('payments.tax')}</th><th className="text-right p-3 font-medium text-gray-500">{t('payments.retention')}</th><th className="text-right p-3 font-medium text-gray-500">{t('payments.netAmount')}</th><th className="text-center p-3 font-medium text-gray-500">{t('payments.status')}</th><th className="text-center p-3 font-medium text-gray-500">{t('payments.actions')}</th>
      </tr></thead><tbody>{payments.map(p => { const Icon = statusIcons[p.status] || Clock; return (
        <tr key={p.id} className="border-b border-gray-100 dark:border-gray-700/50">
          <td className="p-3 font-medium text-primary-600">{p.payment_number}</td><td className="p-3">{p.milestone_title}</td><td className="p-3 text-gray-500">{p.contractor_name}</td><td className="p-3 text-right">{formatCurrency(p.amount)}</td><td className="p-3 text-right text-gray-500">{formatCurrency(p.tax_amount)}</td><td className="p-3 text-right text-gray-500">{formatCurrency(p.retention_amount)}</td><td className="p-3 text-right font-semibold">{formatCurrency(p.net_amount)}</td>
          <td className="p-3 text-center"><span className={`${statusColors[p.status]} inline-flex items-center gap-1`}><Icon size={12} /> {p.status}</span></td>
          <td className="p-3 text-center"><div className="flex items-center justify-center gap-1">
            {p.status === 'submitted' && <button onClick={() => handleApprove(p.id)} className="text-emerald-600 hover:text-emerald-800 text-xs font-medium px-2 py-1 rounded bg-emerald-50">{t('po.approve')}</button>}
            {p.status === 'approved' && <button onClick={() => handleProcess(p.id)} className="text-blue-600 hover:text-blue-800 text-xs font-medium px-2 py-1 rounded bg-blue-50">{t('payments.process')}</button>}
          </div></td>
        </tr>); })}</tbody></table>{payments.length === 0 && <p className="text-center text-gray-500 py-8">{t('common.noData')}</p>}</div>
      {showRequestModal && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="card w-full max-w-md"><h2 className="text-xl font-bold mb-4">{t('payments.requestPayment')}</h2>
        <select className="input-field mb-4" value={selectedMilestone} onChange={e => setSelectedMilestone(e.target.value)}><option value="">{t('payments.selectMilestone')}</option>{milestones.map(m => <option key={m.id} value={m.id}>{m.title} — {formatCurrency(m.payment_amount)}</option>)}</select>
        {milestones.length === 0 && <p className="text-sm text-gray-500 mb-4">{t('payments.noApprovedMilestones')}</p>}
        <div className="flex justify-end gap-3"><button onClick={() => setShowRequestModal(false)} className="btn-secondary">{t('common.cancel')}</button><button onClick={handleRequestPayment} className="btn-primary" disabled={!selectedMilestone}>{t('common.create')}</button></div>
      </div></div>)}
    </div>
  );
}
