import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { projectAPI, milestoneAPI, paymentAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { ArrowLeft, Calendar, DollarSign, MapPin, Users, Target, CreditCard } from 'lucide-react';

const statusColors = {
  pending: 'badge-gray', in_progress: 'badge-info', inspection_requested: 'badge-warning',
  under_review: 'badge-warning', approved: 'badge-success', rejected: 'badge-danger', paid: 'badge-success'
};

export default function ProjectDetailPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      projectAPI.getProject(id).then(r => setProject(r.data.project)),
      milestoneAPI.getMilestones({ project_id: id }).then(r => setMilestones(r.data.milestones)),
      paymentAPI.getPayments({ project_id: id }).then(r => setPayments(r.data.payments)),
    ]).finally(() => setLoading(false));
  }, [id]);

  const formatCurrency = (v) => v ? `฿${(parseFloat(v) / 1000000).toFixed(1)}M` : '—';

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;
  if (!project) return <p className="text-center py-8">{t('common.noData')}</p>;

  return (
    <div className="space-y-6">
      <Link to="/projects" className="inline-flex items-center gap-2 text-gray-500 hover:text-primary-600 text-sm">
        <ArrowLeft size={16} /> {t('common.back')}
      </Link>

      <div className="card">
        <div className="flex items-start justify-between">
          <div><h1 className="text-2xl font-bold">{project.name}</h1><p className="text-gray-500 mt-1">{project.description}</p></div>
          <span className={statusColors[project.status] || 'badge-gray'}>{project.status?.replace('_', ' ')}</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="flex items-center gap-2 text-sm text-gray-500"><MapPin size={16} /> {project.location || '—'}</div>
          <div className="flex items-center gap-2 text-sm text-gray-500"><Calendar size={16} /> {project.start_date} — {project.end_date}</div>
          <div className="flex items-center gap-2 text-sm text-gray-500"><DollarSign size={16} /> {formatCurrency(project.estimated_budget)}</div>
          <div className="flex items-center gap-2 text-sm text-gray-500"><Users size={16} /> {project.members?.length || 0} {t('projects.members')}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><Target size={18} /> {t('nav.milestones')}</h2>
          <div className="space-y-3">
            {milestones.map(m => (
              <div key={m.id} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="flex items-start justify-between">
                  <div><p className="font-medium">{m.title}</p><p className="text-sm text-gray-500 mt-0.5">{m.phase} &middot; {m.payment_percentage}%</p></div>
                  <span className={statusColors[m.status]}>{m.status?.replace('_', ' ')}</span>
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1"><span>{t('milestones.progress')}</span><span>{parseFloat(m.progress_percentage || 0).toFixed(0)}%</span></div>
                  <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2"><div className="bg-primary-500 h-2 rounded-full transition-all" style={{ width: `${m.progress_percentage || 0}%` }}></div></div>
                </div>
                <p className="text-sm text-gray-500 mt-2">{t('milestones.amount')}: {formatCurrency(m.payment_amount)}</p>
              </div>
            ))}
            {milestones.length === 0 && <p className="text-sm text-gray-500 text-center py-4">{t('common.noData')}</p>}
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><CreditCard size={18} /> {t('nav.payments')}</h2>
          <div className="space-y-3">
            {payments.map(p => (
              <div key={p.id} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex items-center justify-between">
                <div><p className="font-medium">{p.payment_number}</p><p className="text-sm text-gray-500">{p.milestone_title}</p></div>
                <div className="text-right"><p className="font-semibold">{formatCurrency(p.amount)}</p><span className={statusColors[p.status] || 'badge-gray'}>{p.status}</span></div>
              </div>
            ))}
            {payments.length === 0 && <p className="text-sm text-gray-500 text-center py-4">{t('common.noData')}</p>}
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold mb-4 flex items-center gap-2"><Users size={18} /> {t('projects.teamMembers')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {project.members?.map(m => (
            <div key={m.id} className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <p className="font-medium text-sm">{m.first_name} {m.last_name}</p>
              <p className="text-xs text-gray-500 capitalize">{m.user_role?.replace('_', ' ')}</p>
              <p className="text-xs text-gray-400">{m.company}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
