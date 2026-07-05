import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { poAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { ArrowLeft, FileText, CheckCircle, PenTool } from 'lucide-react';

const statusColors = { draft: 'badge-gray', pending_approval: 'badge-warning', approved: 'badge-info', active: 'badge-success', completed: 'badge-info', cancelled: 'badge-danger' };

export default function PODetailPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const [po, setPO] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { poAPI.getPO(id).then(r => setPO(r.data.purchase_order)).finally(() => setLoading(false)); }, [id]);

  const handleStatus = async (status) => { try { const { data } = await poAPI.updatePO(id, { status }); setPO(data.purchase_order); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const handleSign = async (signatory) => { try { const { data } = await poAPI.signPO(id, { signatory }); setPO(data.purchase_order); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const formatCurrency = (v) => v ? `฿${parseFloat(v).toLocaleString()}` : '—';

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;
  if (!po) return <p className="text-center py-8">{t('common.noData')}</p>;

  return (
    <div className="space-y-6">
      <Link to="/purchase-orders" className="inline-flex items-center gap-2 text-gray-500 hover:text-primary-600 text-sm"><ArrowLeft size={16} /> {t('common.back')}</Link>
      <div className="card">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3"><FileText size={24} className="text-primary-600" /><div><h1 className="text-2xl font-bold">{po.po_number}</h1><p className="text-gray-500">{po.title}</p></div></div>
          <span className={statusColors[po.status]}>{po.status?.replace('_', ' ')}</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div><p className="text-xs text-gray-500">{t('common.selectProject')}</p><p className="font-medium">{po.project_name}</p></div>
          <div><p className="text-xs text-gray-500">{t('po.contractor')}</p><p className="font-medium">{po.contractor_name}</p></div>
          <div><p className="text-xs text-gray-500">{t('po.contractValue')}</p><p className="font-medium text-primary-600">{formatCurrency(po.contract_value)}</p></div>
          <div><p className="text-xs text-gray-500">{t('po.taxRate')} / {t('po.retentionRate')}</p><p className="font-medium">{po.tax_rate}% / {po.retention_rate}%</p></div>
        </div>
        <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg"><p className="text-xs text-gray-500 mb-1">{t('po.description')}</p><p className="text-sm">{po.description || '—'}</p></div>
        <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg"><p className="text-xs text-gray-500 mb-1">{t('po.paymentTerms')}</p><p className="text-sm">{po.payment_terms || '—'}</p></div>
        <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <p className="text-xs text-gray-500 mb-2">{t('po.digitalSignatures')}</p>
          <div className="flex gap-4">
            <div className={`flex items-center gap-2 p-3 rounded-lg border ${po.signed_by_owner ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-100 border-gray-200'}`}><CheckCircle size={16} className={po.signed_by_owner ? 'text-emerald-600' : 'text-gray-400'} /><span className="text-sm">{po.signed_by_owner ? t('po.ownerSigned') : t('po.ownerPending')}</span></div>
            <div className={`flex items-center gap-2 p-3 rounded-lg border ${po.signed_by_contractor ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-100 border-gray-200'}`}><PenTool size={16} className={po.signed_by_contractor ? 'text-emerald-600' : 'text-gray-400'} /><span className="text-sm">{po.signed_by_contractor ? t('po.contractorSigned') : t('po.contractorPending')}</span></div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {po.status === 'draft' && <button onClick={() => handleStatus('pending_approval')} className="btn-primary">{t('po.submitForApproval')}</button>}
          {po.status === 'pending_approval' && <button onClick={() => handleStatus('approved')} className="btn-success">{t('po.approve')}</button>}
          {po.status === 'approved' && <button onClick={() => handleStatus('active')} className="btn-primary">{t('po.activate')}</button>}
          {!po.signed_by_owner && <button onClick={() => handleSign('owner')} className="btn-secondary flex items-center gap-2"><PenTool size={16} /> {t('po.signAsOwner')}</button>}
          {!po.signed_by_contractor && <button onClick={() => handleSign('contractor')} className="btn-secondary flex items-center gap-2"><PenTool size={16} /> {t('po.signAsContractor')}</button>}
        </div>
      </div>
    </div>
  );
}
