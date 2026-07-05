import React, { useState, useEffect } from 'react';
import { workAPI, projectAPI, milestoneAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { Plus, Camera, MapPin, Eye } from 'lucide-react';

const statusColors = { draft: 'badge-gray', submitted: 'badge-info', verified: 'badge-success', rejected: 'badge-danger' };

export default function ProgressPage() {
  const { t } = useLanguage();
  const [reports, setReports] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [tab, setTab] = useState('progress');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showInspectionModal, setShowInspectionModal] = useState(false);
  const [form, setForm] = useState({ milestone_id: '', project_id: '', report_date: '', progress_percentage: '', description: '', work_done: '', issues: '', weather: '', manpower_count: '' });
  const [inspForm, setInspForm] = useState({ milestone_id: '', project_id: '', scheduled_date: '', type: 'milestone_review' });

  useEffect(() => { Promise.all([workAPI.getProgress({}).then(r => setReports(r.data.progress_reports)), workAPI.getInspections({}).then(r => setInspections(r.data.inspections)), projectAPI.getProjects().then(r => {}), milestoneAPI.getMilestones({}).then(r => setMilestones(r.data.milestones))]).finally(() => setLoading(false)); }, []);

  const handleSubmitProgress = async (e) => { e.preventDefault(); try { const { data } = await workAPI.submitProgress({ ...form, progress_percentage: parseFloat(form.progress_percentage), manpower_count: parseInt(form.manpower_count) || 0 }); setReports([data.progress, ...reports]); setShowModal(false); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const handleVerify = async (id) => { try { const { data } = await workAPI.verifyProgress(id, { status: 'verified', verification_notes: 'Approved' }); setReports(reports.map(r => r.id === id ? data.progress : r)); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const handleCreateInspection = async (e) => { e.preventDefault(); try { const { data } = await workAPI.createInspection(inspForm); setInspections([data.inspection, ...inspections]); setShowInspectionModal(false); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold">{t('progress.title')}</h1><p className="text-gray-500 text-sm mt-1">{t('progress.subtitle')}</p></div>
        <div className="flex gap-2">{tab === 'progress' && <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2"><Plus size={18} /> {t('progress.submitProgress')}</button>}
          {tab === 'inspections' && <button onClick={() => setShowInspectionModal(true)} className="btn-primary flex items-center gap-2"><Plus size={18} /> {t('progress.scheduleInspection')}</button>}</div></div>
      <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => setTab('progress')} className={`px-4 py-2 text-sm font-medium border-b-2 transition ${tab === 'progress' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500'}`}>{t('progress.progressReports')} ({reports.length})</button>
        <button onClick={() => setTab('inspections')} className={`px-4 py-2 text-sm font-medium border-b-2 transition ${tab === 'inspections' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500'}`}>{t('progress.inspections')} ({inspections.length})</button></div>
      {tab === 'progress' && (<div className="space-y-4">{reports.map(r => (<div key={r.id} className="card"><div className="flex items-start justify-between"><div className="flex items-start gap-3"><div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg"><Camera size={18} className="text-blue-600" /></div>
        <div><p className="font-medium">{r.milestone_title}</p><p className="text-sm text-gray-500">{t('progress.reportedBy')} {r.reporter_name} {t('progress.on')} {r.report_date}</p>
          {r.description && <p className="text-sm mt-2">{r.description}</p>}{r.work_done && <p className="text-sm text-gray-600 mt-1"><strong>{t('progress.workDone')}:</strong> {r.work_done}</p>}
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">{r.weather && <span>{t('progress.weather')}: {r.weather}</span>}{r.manpower_count > 0 && <span>{t('progress.manpower')}: {r.manpower_count}</span>}{r.latitude && <span className="flex items-center gap-1"><MapPin size={12} /> {t('progress.gpsRecorded')}</span>}</div></div></div>
        <div className="flex items-center gap-2"><span className={statusColors[r.status]}>{r.status}</span>{r.status === 'submitted' && <button onClick={() => handleVerify(r.id)} className="text-emerald-600 hover:text-emerald-800 text-xs font-medium px-2 py-1 rounded bg-emerald-50">{t('progress.verify')}</button>}</div></div>
        {r.progress_percentage > 0 && <div className="mt-3"><div className="flex items-center justify-between text-xs text-gray-500 mb-1"><span>{t('milestones.progress')}</span><span>{r.progress_percentage}%</span></div><div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-1.5"><div className="bg-primary-500 h-1.5 rounded-full" style={{ width: `${r.progress_percentage}%` }}></div></div></div>}</div>))}{reports.length === 0 && <div className="card text-center py-8 text-gray-500">{t('common.noData')}</div>}</div>)}
      {tab === 'inspections' && (<div className="space-y-4">{inspections.map(i => (<div key={i.id} className="card flex items-center justify-between"><div className="flex items-center gap-3"><div className="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-lg"><Eye size={18} className="text-amber-600" /></div>
        <div><p className="font-medium">{i.milestone_title}</p><p className="text-sm text-gray-500">{t('progress.inspector')}: {i.inspector_name || '—'}</p><p className="text-xs text-gray-400 mt-0.5">{t('progress.type')}: {i.type?.replace('_', ' ')}</p></div></div>
        <span className={statusColors[i.status] || 'badge-gray'}>{i.status}</span></div>))}{inspections.length === 0 && <div className="card text-center py-8 text-gray-500">{t('common.noData')}</div>}</div>)}
      {showModal && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto"><h2 className="text-xl font-bold mb-4">{t('progress.submitProgress')}</h2>
        <form onSubmit={handleSubmitProgress} className="space-y-4"><div><label className="label">{t('payments.milestone')}</label><select className="input-field" value={form.milestone_id} onChange={e => setForm({ ...form, milestone_id: e.target.value })} required><option value="">{t('payments.selectMilestone')}</option>{milestones.filter(m => m.status === 'in_progress').map(m => <option key={m.id} value={m.id}>{m.title}</option>)}</select></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="label">{t('projects.startDate')}</label><input type="date" className="input-field" value={form.report_date} onChange={e => setForm({ ...form, report_date: e.target.value })} /></div><div><label className="label">{t('milestones.paymentPct')}</label><input type="number" min="0" max="100" className="input-field" value={form.progress_percentage} onChange={e => setForm({ ...form, progress_percentage: e.target.value })} /></div></div>
          <div><label className="label">{t('projects.description')}</label><textarea className="input-field" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
          <div><label className="label">{t('progress.workDone')}</label><textarea className="input-field" rows={2} value={form.work_done} onChange={e => setForm({ ...form, work_done: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="label">{t('progress.weather')}</label><input className="input-field" value={form.weather} onChange={e => setForm({ ...form, weather: e.target.value })} /></div><div><label className="label">{t('progress.manpower')}</label><input type="number" className="input-field" value={form.manpower_count} onChange={e => setForm({ ...form, manpower_count: e.target.value })} /></div></div>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setShowModal(false)} className="btn-secondary">{t('common.cancel')}</button><button type="submit" className="btn-primary">{t('common.create')}</button></div></form></div></div>)}
      {showInspectionModal && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="card w-full max-w-md"><h2 className="text-xl font-bold mb-4">{t('progress.scheduleInspection')}</h2>
        <form onSubmit={handleCreateInspection} className="space-y-4"><div><label className="label">{t('payments.milestone')}</label><select className="input-field" value={inspForm.milestone_id} onChange={e => setInspForm({ ...inspForm, milestone_id: e.target.value })} required><option value="">{t('payments.selectMilestone')}</option>{milestones.filter(m => ['inspection_requested', 'in_progress', 'under_review'].includes(m.status)).map(m => <option key={m.id} value={m.id}>{m.title}</option>)}</select></div>
          <div><label className="label">{t('progress.scheduledDate')}</label><input type="datetime-local" className="input-field" value={inspForm.scheduled_date} onChange={e => setInspForm({ ...inspForm, scheduled_date: e.target.value })} required /></div>
          <div className="flex justify-end gap-3"><button type="button" onClick={() => setShowInspectionModal(false)} className="btn-secondary">{t('common.cancel')}</button><button type="submit" className="btn-primary">{t('common.create')}</button></div></form></div></div>)}
    </div>
  );
}
