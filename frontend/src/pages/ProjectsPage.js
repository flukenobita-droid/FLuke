import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { projectAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { Plus, MapPin, Calendar, DollarSign } from 'lucide-react';

const statusColors = {
  planning: 'badge-gray', active: 'badge-success', on_hold: 'badge-warning', completed: 'badge-info', cancelled: 'badge-danger'
};

export default function ProjectsPage() {
  const { t } = useLanguage();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', location: '', start_date: '', end_date: '', estimated_budget: '' });

  useEffect(() => {
    projectAPI.getProjects().then(r => setProjects(r.data.projects)).finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await projectAPI.createProject({ ...form, estimated_budget: parseFloat(form.estimated_budget) || 0 });
      setProjects([data.project, ...projects]);
      setShowModal(false);
      setForm({ name: '', description: '', location: '', start_date: '', end_date: '', estimated_budget: '' });
    } catch (err) {
      alert(err.response?.data?.error || 'Failed');
    }
  };

  const formatCurrency = (v) => v ? `฿${(v / 1000000).toFixed(1)}M` : '—';

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('projects.title')}</h1>
          <p className="text-gray-500 text-sm mt-1">{t('projects.subtitle')}</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={18} /> {t('projects.newProject')}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map(p => (
          <Link key={p.id} to={`/projects/${p.id}`} className="card hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold text-lg leading-tight">{p.name}</h3>
              <span className={statusColors[p.status] || 'badge-gray'}>{p.status?.replace('_', ' ')}</span>
            </div>
            <p className="text-sm text-gray-500 mb-4 line-clamp-2">{p.description}</p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-gray-500">
                <MapPin size={14} /> {p.location || t('projects.noLocation')}
              </div>
              <div className="flex items-center gap-2 text-gray-500">
                <Calendar size={14} /> {p.start_date || 'TBD'} — {p.end_date || 'TBD'}
              </div>
              <div className="flex items-center gap-2 text-gray-500">
                <DollarSign size={14} /> {formatCurrency(p.estimated_budget)}
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex justify-between text-sm">
              <span className="text-gray-500">{p.milestone_count || 0} {t('projects.milestonesCount')}</span>
              <span className="text-emerald-600 font-medium">{formatCurrency(p.total_paid)} {t('projects.paid')}</span>
            </div>
          </Link>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg">
            <h2 className="text-xl font-bold mb-4">{t('projects.newProject')}</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div><label className="label">{t('projects.projectName')}</label><input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
              <div><label className="label">{t('projects.description')}</label><textarea className="input-field" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div><label className="label">{t('projects.location')}</label><input className="input-field" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">{t('projects.startDate')}</label><input type="date" className="input-field" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
                <div><label className="label">{t('projects.endDate')}</label><input type="date" className="input-field" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
              </div>
              <div><label className="label">{t('projects.estimatedBudget')}</label><input type="number" className="input-field" value={form.estimated_budget} onChange={e => setForm({ ...form, estimated_budget: e.target.value })} /></div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">{t('common.cancel')}</button>
                <button type="submit" className="btn-primary">{t('common.create')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
