import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { poAPI, projectAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { Plus, ExternalLink } from 'lucide-react';

const statusColors = { draft: 'badge-gray', pending_approval: 'badge-warning', approved: 'badge-info', active: 'badge-success', completed: 'badge-info', cancelled: 'badge-danger' };

export default function POPage() {
  const { t } = useLanguage();
  const [pos, setPOs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ project_id: '', title: '', description: '', contract_value: '', tax_rate: '7', retention_rate: '5', payment_terms: '' });

  useEffect(() => { Promise.all([poAPI.getPOs().then(r => setPOs(r.data.purchase_orders)), projectAPI.getProjects().then(r => setProjects(r.data.projects))]).finally(() => setLoading(false)); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try { const { data } = await poAPI.createPO({ ...form, contract_value: parseFloat(form.contract_value), tax_rate: parseFloat(form.tax_rate), retention_rate: parseFloat(form.retention_rate) }); setPOs([data.purchase_order, ...pos]); setShowModal(false); } catch (err) { alert(err.response?.data?.error || 'Failed'); }
  };

  const formatCurrency = (v) => v ? `฿${(parseFloat(v) / 1000000).toFixed(1)}M` : '—';

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">{t('po.title')}</h1><p className="text-gray-500 text-sm mt-1">{t('po.subtitle')}</p></div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><Plus size={18} /> {t('po.newPO')}</button>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-gray-200 dark:border-gray-700">
            <th className="text-left p-3 font-medium text-gray-500">{t('po.poNumber')}</th>
            <th className="text-left p-3 font-medium text-gray-500">{t('projects.description')}</th>
            <th className="text-left p-3 font-medium text-gray-500">{t('common.selectProject')}</th>
            <th className="text-left p-3 font-medium text-gray-500">{t('po.contractor')}</th>
            <th className="text-right p-3 font-medium text-gray-500">{t('po.contractValue')}</th>
            <th className="text-center p-3 font-medium text-gray-500">{t('payments.status')}</th>
            <th className="text-center p-3 font-medium text-gray-500"></th>
          </tr></thead>
          <tbody>{pos.map(po => (
            <tr key={po.id} className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
              <td className="p-3 font-medium text-primary-600">{po.po_number}</td>
              <td className="p-3">{po.title}</td>
              <td className="p-3 text-gray-500">{po.project_name}</td>
              <td className="p-3 text-gray-500">{po.contractor_name}</td>
              <td className="p-3 text-right font-medium">{formatCurrency(po.contract_value)}</td>
              <td className="p-3 text-center"><span className={statusColors[po.status]}>{po.status?.replace('_', ' ')}</span></td>
              <td className="p-3 text-center"><Link to={`/purchase-orders/${po.id}`} className="text-primary-600 hover:text-primary-800"><ExternalLink size={16} /></Link></td>
            </tr>
          ))}</tbody>
        </table>
        {pos.length === 0 && <p className="text-center text-gray-500 py-8">{t('common.noData')}</p>}
      </div>
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">{t('po.newPO')}</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div><label className="label">{t('common.selectProject')}</label><select className="input-field" value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })} required><option value="">{t('common.selectProject')}</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
              <div><label className="label">{t('projects.projectName')}</label><input className="input-field" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
              <div><label className="label">{t('projects.description')}</label><textarea className="input-field" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div><label className="label">{t('po.contractValue')}</label><input type="number" className="input-field" value={form.contract_value} onChange={e => setForm({ ...form, contract_value: e.target.value })} required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">{t('po.taxRate')}</label><input type="number" step="0.01" className="input-field" value={form.tax_rate} onChange={e => setForm({ ...form, tax_rate: e.target.value })} /></div>
                <div><label className="label">{t('po.retentionRate')}</label><input type="number" step="0.01" className="input-field" value={form.retention_rate} onChange={e => setForm({ ...form, retention_rate: e.target.value })} /></div>
              </div>
              <div><label className="label">{t('po.paymentTerms')}</label><textarea className="input-field" rows={2} value={form.payment_terms} onChange={e => setForm({ ...form, payment_terms: e.target.value })} /></div>
              <div className="flex justify-end gap-3"><button type="button" onClick={() => setShowModal(false)} className="btn-secondary">{t('common.cancel')}</button><button type="submit" className="btn-primary">{t('common.create')}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
