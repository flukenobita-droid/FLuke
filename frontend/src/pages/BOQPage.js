import React, { useState, useEffect } from 'react';
import { boqAPI, projectAPI } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { Plus, Upload, Download, Trash2, FileText } from 'lucide-react';

export default function BOQPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState([]);
  const [drawings, setDrawings] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [tab, setTab] = useState('boq');
  const [loading, setLoading] = useState(true);
  const [showItemModal, setShowItemModal] = useState(false);
  const [form, setForm] = useState({ item_number: '', description: '', unit: '', quantity: '', unit_price: '', category: '' });
  const [drawForm, setDrawForm] = useState({ title: '', drawing_number: '', revision: '', notes: '' });

  useEffect(() => { projectAPI.getProjects().then(r => { setProjects(r.data.projects); if (r.data.projects.length > 0) setSelectedProject(r.data.projects[0].id); }).finally(() => setLoading(false)); }, []);

  useEffect(() => { if (selectedProject) { boqAPI.getItems({ project_id: selectedProject }).then(r => setItems(r.data.boq_items)); boqAPI.getDrawings({ project_id: selectedProject }).then(r => setDrawings(r.data.drawings)); } }, [selectedProject]);

  const handleAddItem = async (e) => { e.preventDefault(); try { const { data } = await boqAPI.createItem({ ...form, project_id: selectedProject, quantity: parseFloat(form.quantity), unit_price: parseFloat(form.unit_price) }); setItems([...items, data.boq_item]); setShowItemModal(false); setForm({ item_number: '', description: '', unit: '', quantity: '', unit_price: '', category: '' }); } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const handleDeleteItem = async (id) => { if (!window.confirm(t('common.confirm'))) return; try { await boqAPI.deleteItem(id); setItems(items.filter(i => i.id !== id)); } catch (err) { alert('Failed'); } };
  const handleUploadDrawing = async (e) => { e.preventDefault(); const fileInput = document.getElementById('drawing-file'); const file = fileInput?.files[0]; if (!file) return; const formData = new FormData(); formData.append('file', file); formData.append('project_id', selectedProject); formData.append('title', drawForm.title); formData.append('drawing_number', drawForm.drawing_number); formData.append('revision', drawForm.revision); formData.append('notes', drawForm.notes); try { const { data } = await boqAPI.uploadDrawing(formData); setDrawings([data.drawing, ...drawings]); setDrawForm({ title: '', drawing_number: '', revision: '', notes: '' }); fileInput.value = ''; } catch (err) { alert(err.response?.data?.error || 'Failed'); } };
  const totalValue = items.reduce((s, i) => s + (parseFloat(i.total_price) || 0), 0);
  const formatCurrency = (v) => `฿${parseFloat(v).toLocaleString()}`;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">{t('boq.title')}</h1><p className="text-gray-500 text-sm mt-1">{t('boq.subtitle')}</p></div>
        <select className="input-field w-64" value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      </div>
      <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700">
        <button onClick={() => setTab('boq')} className={`px-4 py-2 text-sm font-medium border-b-2 transition ${tab === 'boq' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500'}`}>{t('boq.billOfQuantities')}</button>
        <button onClick={() => setTab('drawings')} className={`px-4 py-2 text-sm font-medium border-b-2 transition ${tab === 'drawings' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500'}`}>{t('boq.drawings')}</button>
      </div>
      {tab === 'boq' && (<>
        <div className="flex justify-between items-center"><p className="text-sm text-gray-500">{items.length} items &middot; Total: <span className="font-semibold text-primary-600">{formatCurrency(totalValue)}</span></p><button onClick={() => setShowItemModal(true)} className="btn-primary flex items-center gap-2"><Plus size={16} /> {t('boq.addItem')}</button></div>
        <div className="card overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-gray-200 dark:border-gray-700">
          <th className="text-left p-3 font-medium text-gray-500">{t('boq.itemNo')}</th><th className="text-left p-3 font-medium text-gray-500">{t('projects.description')}</th><th className="text-left p-3 font-medium text-gray-500">{t('boq.unit')}</th><th className="text-right p-3 font-medium text-gray-500">{t('boq.quantity')}</th><th className="text-right p-3 font-medium text-gray-500">{t('boq.unitPrice')}</th><th className="text-right p-3 font-medium text-gray-500">{t('boq.total')}</th><th className="text-left p-3 font-medium text-gray-500">{t('boq.category')}</th><th className="text-center p-3 font-medium text-gray-500"></th>
        </tr></thead><tbody>{items.map(item => (<tr key={item.id} className="border-b border-gray-100 dark:border-gray-700/50">
          <td className="p-3 font-medium">{item.item_number}</td><td className="p-3">{item.description}</td><td className="p-3 text-gray-500">{item.unit}</td><td className="p-3 text-right">{parseFloat(item.quantity).toLocaleString()}</td><td className="p-3 text-right">{formatCurrency(item.unit_price)}</td><td className="p-3 text-right font-medium">{formatCurrency(item.total_price)}</td><td className="p-3"><span className="badge-gray">{item.category}</span></td><td className="p-3 text-center"><button onClick={() => handleDeleteItem(item.id)} className="text-red-500 hover:text-red-700 p-1"><Trash2 size={14} /></button></td>
        </tr>))}</tbody></table></div>
      </>)}
      {tab === 'drawings' && (<>
        <form onSubmit={handleUploadDrawing} className="card space-y-4"><h3 className="font-semibold">{t('boq.uploadDrawing')}</h3>
          <div className="grid grid-cols-2 gap-3"><div><label className="label">{t('projects.projectName')}</label><input className="input-field" value={drawForm.title} onChange={e => setDrawForm({ ...drawForm, title: e.target.value })} required /></div><div><label className="label">{t('boq.drawingNumber')}</label><input className="input-field" value={drawForm.drawing_number} onChange={e => setDrawForm({ ...drawForm, drawing_number: e.target.value })} /></div></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="label">{t('boq.revision')}</label><input className="input-field" value={drawForm.revision} onChange={e => setDrawForm({ ...drawForm, revision: e.target.value })} /></div><div><label className="label">{t('boq.file')}</label><input type="file" id="drawing-file" className="input-field" /></div></div>
          <div><label className="label">{t('boq.notes')}</label><input className="input-field" value={drawForm.notes} onChange={e => setDrawForm({ ...drawForm, notes: e.target.value })} /></div>
          <button type="submit" className="btn-primary flex items-center gap-2"><Upload size={16} /> {t('boq.uploadDrawing')}</button>
        </form>
        <div className="space-y-3">{drawings.map(d => (<div key={d.id} className="card flex items-center justify-between"><div className="flex items-center gap-3"><FileText size={20} className="text-primary-600" /><div><p className="font-medium">{d.title}</p><p className="text-xs text-gray-500">{d.drawing_number} Rev.{d.revision} &middot; {d.uploaded_by_name}</p></div></div>{d.file_url && <a href={d.file_url} className="btn-secondary text-sm py-1.5 px-3 flex items-center gap-1"><Download size={14} /> {t('boq.download')}</a>}</div>))}{drawings.length === 0 && <div className="card text-center py-8 text-gray-500">{t('boq.noDrawings')}</div>}</div>
      </>)}
      {showItemModal && (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="card w-full max-w-md"><h2 className="text-xl font-bold mb-4">{t('boq.addItem')}</h2><form onSubmit={handleAddItem} className="space-y-4">
        <div className="grid grid-cols-2 gap-3"><div><label className="label">{t('boq.itemNo')}</label><input className="input-field" value={form.item_number} onChange={e => setForm({ ...form, item_number: e.target.value })} required /></div><div><label className="label">{t('boq.unit')}</label><input className="input-field" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} /></div></div>
        <div><label className="label">{t('projects.description')}</label><input className="input-field" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required /></div>
        <div className="grid grid-cols-2 gap-3"><div><label className="label">{t('boq.quantity')}</label><input type="number" step="0.01" className="input-field" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} /></div><div><label className="label">{t('boq.unitPrice')}</label><input type="number" step="0.01" className="input-field" value={form.unit_price} onChange={e => setForm({ ...form, unit_price: e.target.value })} /></div></div>
        <div><label className="label">{t('boq.category')}</label><input className="input-field" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} /></div>
        <div className="flex justify-end gap-3"><button type="button" onClick={() => setShowItemModal(false)} className="btn-secondary">{t('common.cancel')}</button><button type="submit" className="btn-primary">{t('boq.addItem')}</button></div>
      </form></div></div>)}
    </div>
  );
}
