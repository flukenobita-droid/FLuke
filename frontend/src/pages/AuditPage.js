import React, { useState, useEffect } from 'react';
import { dashboardAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { Filter } from 'lucide-react';

export default function AuditPage() {
  const { t } = useLanguage();
  const [auditTrail, setAuditTrail] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ entity_type: '' });

  useEffect(() => { setLoading(true); dashboardAPI.getAuditTrail(filter).then(r => setAuditTrail(r.data.audit_trail)).finally(() => setLoading(false)); }, [filter]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">{t('audit.title')}</h1><p className="text-gray-500 text-sm mt-1">{t('audit.subtitle')}</p></div>
      <div className="card">
        <div className="flex items-center gap-3 mb-4"><Filter size={16} className="text-gray-400" />
          <select className="input-field w-48 text-sm" value={filter.entity_type} onChange={e => setFilter({ ...filter, entity_type: e.target.value })}>
            <option value="">{t('audit.allEntities')}</option><option value="projects">{t('nav.projects')}</option><option value="purchase-orders">{t('nav.purchaseOrders')}</option><option value="milestones">{t('nav.milestones')}</option><option value="payments">{t('nav.payments')}</option></select></div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-gray-200 dark:border-gray-700">
          <th className="text-left p-3 font-medium text-gray-500">{t('audit.time')}</th><th className="text-left p-3 font-medium text-gray-500">{t('audit.user')}</th><th className="text-left p-3 font-medium text-gray-500">{t('audit.action')}</th><th className="text-left p-3 font-medium text-gray-500">{t('audit.entity')}</th><th className="text-left p-3 font-medium text-gray-500">{t('audit.details')}</th>
        </tr></thead><tbody>{auditTrail.map((a) => (<tr key={a.id} className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
          <td className="p-3 text-gray-500 whitespace-nowrap">{new Date(a.created_at).toLocaleString()}</td>
          <td className="p-3"><div><p className="font-medium">{a.user_name || 'System'}</p><p className="text-xs text-gray-500">{a.user_email}</p></div></td>
          <td className="p-3"><span className="badge-info">{a.action}</span></td>
          <td className="p-3 text-gray-500">{a.entity_type}/{a.entity_id?.slice(0, 8)}</td>
          <td className="p-3">{a.new_value && <pre className="text-xs text-gray-500 max-w-xs overflow-hidden text-ellipsis">{typeof a.new_value === 'string' ? a.new_value : JSON.stringify(a.new_value).slice(0, 100)}</pre>}</td>
        </tr>))}</tbody></table>{auditTrail.length === 0 && <p className="text-center text-gray-500 py-8">{t('audit.noRecords')}</p>}</div>
      </div>
    </div>
  );
}
