import React, { useState, useEffect, useRef } from 'react';
import { messageAPI, projectAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Send, MessageSquare } from 'lucide-react';

const roleColors = { owner: 'bg-blue-100 text-blue-700', contractor: 'bg-emerald-100 text-emerald-700', engineer: 'bg-amber-100 text-amber-700', project_manager: 'bg-purple-100 text-purple-700', finance: 'bg-pink-100 text-pink-700' };

export default function MessagesPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [messages, setMessages] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => { projectAPI.getProjects().then(r => { setProjects(r.data.projects); if (r.data.projects.length > 0) setSelectedProject(r.data.projects[0].id); }).finally(() => setLoading(false)); }, []);
  useEffect(() => { if (selectedProject) { messageAPI.getMessages({ project_id: selectedProject }).then(r => setMessages(r.data.messages || [])); } }, [selectedProject]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleSend = async (e) => { e.preventDefault(); if (!newMessage.trim() || !selectedProject) return; try { const { data } = await messageAPI.sendMessage({ project_id: selectedProject, content: newMessage }); setMessages([...messages, data.message]); setNewMessage(''); } catch (err) { alert('Failed'); } };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold">{t('messages.title')}</h1><p className="text-gray-500 text-sm mt-1">{t('messages.subtitle')}</p></div>
        <select className="input-field w-64" value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      <div className="card p-0 overflow-hidden" style={{ height: 'calc(100vh - 250px)' }}>
        <div className="flex items-center gap-2 p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"><MessageSquare size={18} className="text-primary-600" /><span className="font-semibold text-sm">{t('messages.projectDiscussion')}</span><span className="text-xs text-gray-500 ml-auto">{messages.length} {t('messages.messages')}</span></div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ height: 'calc(100% - 120px)' }}>
          {messages.length === 0 && <div className="flex flex-col items-center justify-center h-full text-gray-500"><MessageSquare size={48} className="mb-3 opacity-30" /><p>{t('messages.noMessages')}</p></div>}
          {messages.map((msg) => { const isOwn = msg.sender_id === user?.id; return (
            <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[70%] ${isOwn ? 'order-2' : ''}`}>
              {!isOwn && <div className="flex items-center gap-2 mb-1"><span className="text-xs font-medium text-gray-700 dark:text-gray-300">{msg.sender_name}</span><span className={`text-[10px] px-1.5 py-0.5 rounded-full ${roleColors[msg.sender_role] || 'bg-gray-100 text-gray-600'}`}>{msg.sender_role?.replace('_', ' ')}</span></div>}
              <div className={`p-3 rounded-2xl text-sm ${isOwn ? 'bg-primary-600 text-white rounded-br-md' : 'bg-gray-100 dark:bg-gray-700 rounded-bl-md'}`}><p className="whitespace-pre-wrap">{msg.content}</p>{msg.file_url && <a href={msg.file_url} className={`block mt-2 text-xs underline ${isOwn ? 'text-primary-200' : 'text-primary-600'}`}>📎 {msg.file_name || t('messages.attachment')}</a>}</div>
              <p className={`text-[10px] text-gray-400 mt-1 ${isOwn ? 'text-right' : ''}`}>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
            </div></div>); })}
          <div ref={messagesEndRef} /></div>
        <form onSubmit={handleSend} className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"><div className="flex items-center gap-2">
          <input type="text" value={newMessage} onChange={e => setNewMessage(e.target.value)} placeholder={t('messages.typeMessage')} className="input-field flex-1" /><button type="submit" disabled={!newMessage.trim()} className="btn-primary p-2.5 rounded-full"><Send size={18} /></button></div></form>
      </div>
    </div>
  );
}
