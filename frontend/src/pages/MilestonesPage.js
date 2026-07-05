import React, { useState, useEffect } from 'react';
import { milestoneAPI, projectAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { Plus, Target, Send, CheckCircle, XCircle, Clock } from 'lucide-react';

const statusColors = { pending: 'badge-gray', in_progress: 'badge-info', inspection_requested: 'badge-warning', under_review: 'badge-warning', approved: 'badge-success', rejected: 'badge-danger', paid: 'badge-success' };
const statusIcons = { pending: Clock, in_progress: Target, inspection_requested: Send, under_review: Clock, approved: CheckCircle, rejected: XCircle, paid: CheckCircle };

export default function MilestonesPage() {
  const { t } = useLanguage();
  const [milestones, setMilestones] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ project_id: '', title: '', description: '', phase: '', payment_percentage: '', payment_amount: '', planned_start_date: '', planned_end_date: '' });

  useEffect(() => { Promise.all([milestoneAPI.getMilestones().then(r => setMilestones(r.data.milestones)), projectAPI.getProjects().then(r => setProjects(r.data.projects))]).finally(() => setLoading(false)); }, []);

  const handleCreate = async (e) => { e.preventDefault(); try { const { data } = await milestoneAPI.createMilestone({ ...form, payment_percentage: parseFloat(form.payment_percentage), payment_amount: parseFloat(form.payment_amount) }); setMilestones([data.milestone, ...milestones]); setShowModal(false); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const handleSubmit = async (id) => { try { const { data } = await milestoneAPI.submitForInspection(id); setMilestones(milestones.map(m => m.id === id ? data.milestone : m)); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const handleReview = async (id, status) => { try { const { data } = await milestoneAPI.reviewMilestone(id, { status }); setMilestones(milestones.map(m => m.id === id ? data.milestone : m)); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const formatCurrency = (v) => v ? `฿${(parseFloat(v) / 1000000).toFixed(1)}M` : '—';

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">{t('milestones.title')}</h1><p className="text-gray-500 text-sm mt-1">{t('milestones.subtitle')}</p></div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><Plus size={18} /> {t('milestones.newMilestone')}</button>
      </div>
      <div className="space-y-4">
        {milestones.map(m => { const Icon = statusIcons[m.status] || Clock; return (
          <div key={m.id} className="card">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4"><div className="p-2 bg-primary-50 dark:bg-primary-900/30 rounded-lg"><Icon size={20} className="text-primary-600" /></div>
                <div><h3 className="font-semibold text-lg">{m.title}</h3><p className="text-sm text-gray-500 mt-0.5">{m.phase} &middot; {t('milestones.paymentPct')}: {m.payment_percentage}%</p>
                  {m.description && <p className="text-sm text-gray-500 mt-1">{m.description}</p>}
                  <div className="flex items-center gap-4 mt-2 text-sm text-gray-500"><span>{t('milestones.plannedDate')}: {m.planned_start_date} — {m.planned_end_date}</span><span>{t('milestones.amount')}: {formatCurrency(m.payment_amount)}</span></div>
                </div></div>
              <span className={statusColors[m.status]}>{m.status?.replace('_', ' ')}</span>
            </div>
            <div className="mt-4"><div className="flex items-center justify-between text-xs text-gray-500 mb-1"><span>{t('milestones.progress')}</span><span>{parseFloat(m.progress_percentage || 0).toFixed(0)}%</span></div>
              <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2"><div className="bg-primary-500 h-2 rounded-full transition-all" style={{ width: `${m.progress_percentage || 0}%` }}></div></div></div>
            <div className="mt-4 flex flex-wrap gap-2">
              {m.status === 'in_progress' && <button onClick={() => handleSubmit(m.id)} className="btn-primary text-sm py-1.5 px-3 flex items-center gap-1"><Send size={14} /> {t('milestones.submitForInspection')}</button>}
              {(m.status === 'inspection_requested' || m.status === 'under_review') && <>
                <button onClick={() => handleReview(m.id, 'approved')} className="btn-success text-sm py-1.5 px-3 flex items-center gap-1"><CheckCircle size={14} /> {t('po.approve')}</button>
                <button onClick={() => handleReview(m.id, 'rejected')} className="btn-danger text-sm py-1.5 px-3 flex items-center gap-1"><XCircle size={14} /> Reject</button>
              </>}
            </div>
          </div>
        ); })}
        {milestones.length === 0 && <div className="card text-center py-8 text-gray-500">{t('common.noData')}</div>}
      </div>
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">{t('milestones.newMilestone')}</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div><label className="label">{t('common.selectProject')}</label><select className="input-field" value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })} required><option value="">{t('common.selectProject')}</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
              <div><label className="label">{t('projects.projectName')}</label><input className="input-field" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
              <div><label className="label">{t('projects.description')}</label><textarea className="input-field" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div><label className="label">{t('milestones.phase')}</label><input className="input-field" value={form.phase} onChange={e => setForm({ ...form, phase: e.target.value })} placeholder="Phase 1" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">{t('milestones.paymentPct')}</label><input type="number" step="0.01" className="input-field" value={form.payment_percentage} onChange={e => setForm({ ...form, payment_percentage: e.target.value })} /></div>
                <div><label className="label">{t('milestones.paymentAmount')}</label><input type="number" className="input-field" value={form.payment_amount} onChange={e => setForm({ ...form, payment_amount: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="label">{t('projects.startDate')}</label><input type="date" className="input-field" value={form.planned_start_date} onChange={e => setForm({ ...form, planned_start_date: e.target.value })} /></div>
                <div><label className="label">{t('projects.endDate')}</label><input type="date" className="input-field" value={form.planned_end_date} onChange={e => setForm({ ...form, planned_end_date: e.target.value })} /></div>
              </div>
              <div className="flex justify-end gap-3"><button type="button" onClick={() => setShowModal(false)} className="btn-secondary">{t('common.cancel')}</button><button type="submit" className="btn-primary">{t('common.create')}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
