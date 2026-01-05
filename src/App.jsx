import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  LayoutGrid, Calendar, ListTodo, CalendarDays, BarChart2, Target, Plus, ChevronRight,
  ChevronDown as LucideChevronDown, CheckCircle2, Circle, User, LogOut, Mail,
  HelpCircle, FileText, Trash2, X, Info, AlignLeft, Clock,
  Layers, Keyboard as LucideKeyboard, Search, Users, UserPlus
} from 'lucide-react';
import AuthModal from './AuthModal';
import { supabase } from './lib/supabase';

// --- 1. 定数とユーティリティ (エラー回避のため最上部に定義) ---

const STORAGE_KEY = 'task_tree_app_data_v1';
const TEAM_STORAGE_KEY = 'task_tree_team_data_v1';

const toLocalISO = (date) => {
  const d = new Date(date);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().split('T')[0];
};

const getTodayISO = () => toLocalISO(new Date());
const TODAY_ISO = getTodayISO();

const DEFAULT_TEAM = [
  { id: 'me', name: '自分', color: 'bg-slate-700', text: 'text-slate-700' },
  { id: 'm1', name: '田中', color: 'bg-blue-500', text: 'text-blue-500' },
  { id: 'm2', name: '佐藤', color: 'bg-emerald-500', text: 'text-emerald-500' },
  { id: 'm3', name: '鈴木', color: 'bg-amber-500', text: 'text-amber-500' },
];

const COLOR_OPTIONS = [
  { name: 'Slate', bg: 'bg-slate-700', text: 'text-slate-700' },
  { name: 'Blue', bg: 'bg-blue-500', text: 'text-blue-500' },
  { name: 'Emerald', bg: 'bg-emerald-500', text: 'text-emerald-500' },
  { name: 'Amber', bg: 'bg-amber-500', text: 'text-amber-500' },
  { name: 'Rose', bg: 'bg-rose-500', text: 'text-rose-500' },
  { name: 'Indigo', bg: 'bg-indigo-500', text: 'text-indigo-500' },
  { name: 'Cyan', bg: 'bg-cyan-500', text: 'text-cyan-500' },
];

const generateId = (pfx) => `${pfx}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const formatDateM = (iso) => {
  if (!iso || iso === 'none') return '未設定';
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

const getWeeklyDates = () => {
  const days = [];
  const labels = ['日', '月', '火', '水', '木', '金', '土'];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push({
      id: toLocalISO(d),
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      sub: labels[d.getDay()]
    });
  }
  return days;
};

const WEEKLY_DAYS = getWeeklyDates();

const getDefaultStart = (deadline) => {
  if (!deadline) return TODAY_ISO;
  const d = new Date(deadline);
  d.setDate(d.getDate() - 2);
  return toLocalISO(d);
};

// --- 2. 初期ツリーデータ ---

const initialTreeData = [
  {
    id: generateId('root'),
    text: '新規プロジェクト A',
    type: 'issue',
    completed: false,
    deadline: null,
    startDate: null,
    isRoot: true,
    collapsed: false,
    assignee: null,
    description: 'プロジェクト全体の課題定義とマイルストーン設定。',
    children: [
      {
        id: generateId('node'),
        text: 'どうすればA社の売り上げを改善できるか？',
        type: 'issue',
        completed: false,
        deadline: null,
        startDate: null,
        collapsed: false,
        assignee: null,
        children: [
          {
            id: generateId('node'),
            text: '既存顧客への追加提案資料作成',
            type: 'task',
            completed: false,
            deadline: TODAY_ISO,
            startDate: null,
            assignee: 'me',
            description: 'データに基づいたパーソナライズ提案書を作成する。',
            children: []
          }
        ]
      }
    ]
  }
];

// --- 3. UIコンポーネント: チーム編集 ---

const TeamEditorModal = ({ team, onClose, onUpdateTeam }) => {
  const [localTeam, setLocalTeam] = useState([...team]);
  const usedColors = useMemo(() => localTeam.map(m => m.color), [localTeam]);

  const addMember = () => {
    const availableColor = COLOR_OPTIONS.find(c => !usedColors.includes(c.bg)) || COLOR_OPTIONS[0];
    const newMember = {
      id: generateId('m'),
      name: '新規メンバー',
      color: availableColor.bg,
      text: availableColor.text
    };
    setLocalTeam([...localTeam, newMember]);
  };

  const removeMember = (id) => {
    if (id === 'me') return;
    setLocalTeam(localTeam.filter(m => m.id !== id));
  };

  const updateMember = (id, updates) => {
    setLocalTeam(localTeam.map(m => m.id === id ? { ...m, ...updates } : m));
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 animate-in fade-in duration-200">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 flex flex-col max-h-[85vh]">
        <div className="bg-slate-50 px-8 py-6 border-b flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 text-left">
            <div className="p-2 bg-slate-900 text-white rounded-xl"><Users size={20} /></div>
            <div>
              <h2 className="text-lg font-black text-slate-800 leading-none">Team Editor</h2>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Manage members</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={addMember} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition-all shadow-md active:scale-95"><UserPlus size={14} /> 追加</button>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20} /></button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2 no-scrollbar">
          {localTeam.map((member) => (
            <div key={member.id} className="flex items-center gap-3 p-2 bg-slate-50/50 rounded-2xl border border-slate-100 hover:bg-white transition-colors group">
              <div className={`w-10 h-10 rounded-xl ${member.color} text-white flex items-center justify-center shadow-sm shrink-0`}><User size={18} /></div>
              <div className="flex-1 min-w-0">
                <input value={String(member.name)} onChange={(e) => updateMember(member.id, { name: e.target.value })} className="w-full bg-transparent font-black text-sm text-slate-800 outline-none border-b border-transparent focus:border-blue-400 py-0.5" placeholder="名前..." />
                <div className="flex gap-1.5 mt-1">
                  {COLOR_OPTIONS.map(c => {
                    const isTaken = usedColors.includes(c.bg) && member.color !== c.bg;
                    return (
                      <button key={c.name} disabled={isTaken} onClick={() => updateMember(member.id, { color: c.bg, text: c.text })} className={`w-4 h-4 rounded-full ${c.bg} border transition-all ${member.color === c.bg ? 'ring-2 ring-blue-500 ring-offset-1 scale-110' : 'border-transparent opacity-60 hover:opacity-100 hover:scale-110'} ${isTaken ? 'opacity-10 cursor-not-allowed scale-75' : 'cursor-pointer'}`} />
                    );
                  })}
                </div>
              </div>
              {member.id !== 'me' && <button onClick={() => removeMember(member.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Trash2 size={16} /></button>}
            </div>
          ))}
        </div>
        <div className="p-6 bg-slate-50 border-t flex gap-3 shrink-0">
          <button onClick={() => { onUpdateTeam(localTeam); onClose(); }} className="flex-1 bg-slate-900 text-white py-3.5 rounded-2xl font-black text-sm hover:bg-blue-600 transition-all shadow-lg">変更を確定する</button>
          <button onClick={onClose} className="px-6 py-3.5 bg-white border border-slate-200 text-slate-500 rounded-2xl font-black text-sm hover:bg-slate-100">戻る</button>
        </div>
      </div>
    </div>
  );
};

const TeamLegend = ({ team, onOpenEditor }) => {
  const isClickable = typeof onOpenEditor === 'function' && onOpenEditor.name !== ''; // check if it's not a dummy function
  // Actually, a better way to check if it's intentionally disabled is to check if it's truthy
  const wrapperClass = "flex items-center gap-4 px-4 py-1.5 bg-slate-50 border rounded-xl shadow-inner transition-all group";

  const content = (
    <>
      {onOpenEditor && (
        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 border-r pr-3 mr-1 group-hover:text-blue-600">
          <Users size={12} /> TEAM
        </div>
      )}
      <div className="flex items-center gap-3">
        {team.map(m => (
          <div key={m.id} className="flex items-center gap-1.5 text-left">
            <div className={`w-2.5 h-2.5 rounded-full ${m.color} shadow-sm`} />
            <span className="text-[10px] font-bold text-slate-600">{String(m.name)}</span>
          </div>
        ))}
      </div>
    </>
  );

  if (onOpenEditor) {
    return (
      <button onClick={onOpenEditor} className={`${wrapperClass} hover:bg-slate-100`}>
        {content}
      </button>
    );
  }

  return (
    <div className={wrapperClass}>
      {content}
    </div>
  );
};

// --- 4. 共通UI: サイドバー & ポップアップ ---

const Sidebar = ({ current, onSet, onOpenHelp }) => {
  const items = [
    { id: 'tree', icon: <LayoutGrid size={20} />, label: '構造' },
    { id: 'list', icon: <Calendar size={20} />, label: 'パイプライン' },
    { id: 'gantt', icon: <BarChart2 size={20} />, label: 'タイムライン' },
  ];

  return (
    <div className="w-16 h-full bg-slate-900 flex flex-col items-center py-6 shrink-0 z-50">
      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg mb-8">
        <Target size={22} />
      </div>
      <div className="flex-1 flex flex-col gap-4">
        {items.map(item => (
          <button
            key={item.id}
            onClick={() => onSet(item.id)}
            className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all relative group ${current === item.id ? 'bg-slate-800 text-blue-400 shadow-xl' : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'}`}
          >
            {item.icon}
            {current === item.id && <div className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-blue-500 rounded-r shadow-[0_0_8px_rgba(59,130,246,0.8)]" />}
            <div className="absolute left-14 px-2 py-1 bg-slate-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity shadow-xl border border-slate-700 z-[60]">
              {item.label}
            </div>
          </button>
        ))}
      </div>
      <button
        onClick={onOpenHelp}
        className="mt-auto w-12 h-12 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-800 hover:text-white transition-all group relative border border-transparent hover:border-slate-700 shadow-inner"
        title="ショートカットキー一覧"
      >
        <HelpCircle size={22} />
        <div className="absolute left-14 px-2 py-1 bg-slate-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity shadow-xl border border-slate-700 z-[60]">
          ショートカット
        </div>
      </button>
    </div>
  );
};

const TaskDetailPopup = ({ task, team, onClose, onJump }) => {
  if (!task) return null;
  const isTask = task.type === 'task';
  const member = isTask ? (team.find(m => m.id === task.assignee) || team[0]) : null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95">
        <div className="bg-slate-50 px-8 py-6 border-b flex items-center justify-between text-left">
          <div className="flex items-center gap-3">
            {isTask ? (<div className={`w-10 h-10 ${member.color} text-white rounded-xl flex items-center justify-center shadow-lg`}><User size={20} /></div>) : (<div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center shadow-inner"><HelpCircle size={20} /></div>)}
            <div className="text-left"><span className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none">{isTask ? `${String(member.name)} 担当` : 'Issue Detail'}</span><h3 className="text-sm font-black text-slate-500 truncate mt-0.5">{String(task.parentText || "Project")}</h3></div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400"><X size={20} /></button>
        </div>
        <div className="p-8 space-y-6 text-left">
          <h2 className="text-xl font-black text-slate-800 leading-tight">{String(task.text)}</h2>
          {isTask && <div className="flex items-center gap-2 text-slate-400 text-xs font-bold mt-2"><Clock size={14} /><span>期限: {formatDateM(task.deadline)}</span></div>}
          <div className="space-y-3 text-left"><div className="flex items-center gap-2 text-blue-600 font-black text-[10px] uppercase tracking-widest"><FileText size={14} /> Description</div><div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 min-h-[120px]"><p className="text-sm text-slate-600 leading-relaxed font-medium">{String(task.description || "説明はありません。")}</p></div></div>
          <div className="pt-4 flex gap-3"><button onClick={() => onJump(task.id)} className="flex-1 bg-slate-900 text-white py-4 rounded-2xl font-black text-sm hover:bg-blue-600 transition-all flex items-center justify-center gap-2 shadow-lg"><AlignLeft size={18} /> アウトラインで編集</button><button onClick={onClose} className="px-6 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-sm hover:bg-slate-200 transition-all">閉じる</button></div>
        </div>
      </div>
    </div>
  );
};

// --- 5. アウトラインノード (A画面) ---

function OutlineNode({
  node, parentId, team, onToggle, onDelete, onUpdate, onToggleCollapse,
  onNodeClick, onAddChild, lastClickedId
}) {
  const [showDesc, setShowDesc] = useState(false);
  const isSelected = lastClickedId === node.id;
  const isTask = node.type === 'task';
  const member = isTask ? (team.find(m => m.id === node.assignee) || team[0]) : null;

  const handleKeyDown = (e) => {
    const inputValue = e.target.value || '';

    // Backspace: 空欄時に削除
    if (e.key === 'Backspace' && inputValue === '') {
      e.preventDefault();
      onDelete(node.id);
      return;
    }

    // Ctrl+Delete または Ctrl+Backspace: 強制削除
    if ((e.key === 'Delete' || e.key === 'Backspace') && e.ctrlKey) {
      e.preventDefault();
      onDelete(node.id);
      return;
    }

    // Space: タスクの完了/未完了トグル（入力中は無効）
    if (e.key === ' ' && e.ctrlKey && isTask) {
      e.preventDefault();
      onToggle(node.id);
      return;
    }

    // Enter: 同階層にノード追加
    if (e.key === 'Enter' && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      onAddChild(parentId);
      return;
    }

    // Ctrl+Enter: 子ノードを追加
    if (e.key === 'Enter' && e.ctrlKey) {
      e.preventDefault();
      onAddChild(node.id);
      return;
    }

    // Shift+Enter: 新規プロジェクト追加
    if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      onAddChild(null);
      return;
    }
  };

  return (
    <div className="flex flex-col text-left group" id={node.id}>
      <div
        onClick={(e) => { e.stopPropagation(); onNodeClick(node.id); }}
        className={`flex items-center gap-2 py-1.5 px-3 rounded-lg transition-all cursor-pointer border ${isSelected ? 'bg-blue-50 border-blue-200 shadow-sm' : 'border-transparent hover:bg-slate-50'}`}
      >
        <div className="flex items-center shrink-0">
          {node.children?.length > 0 ? (<button onClick={(e) => { e.stopPropagation(); onToggleCollapse(node.id); }} className="p-1 text-slate-400 hover:text-slate-700">{node.collapsed ? <ChevronRight size={14} /> : <LucideChevronDown size={14} />}</button>) : <div className="w-6" />}
          {isTask ? (<button onClick={(e) => { e.stopPropagation(); onToggle(node.id); }} className={`p-1 transition-all ${node.completed ? 'text-emerald-500' : 'text-slate-300 hover:text-slate-400'}`}>{node.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}</button>) : (<div className={`p-1 ${node.isRoot ? 'text-slate-900' : 'text-blue-500'}`}><HelpCircle size={18} /></div>)}
        </div>
        <div className="flex-1 flex items-center gap-2 overflow-hidden text-left">
          {isTask && (
            <button onClick={(e) => { e.stopPropagation(); const cur = team.findIndex(m => m.id === node.assignee); onUpdate(node.id, { assignee: team[(cur + 1) % team.length].id }); }} className={`w-6 h-6 rounded-lg ${member.color} text-white flex items-center justify-center shrink-0 shadow-sm hover:scale-110 transition-transform`} title={`担当: ${member.name}`}><User size={12} /></button>
          )}
          <input id={`input-${node.id}`} value={String(node.text || "")} onChange={(e) => onUpdate(node.id, { text: e.target.value })} onKeyDown={handleKeyDown} className={`flex-1 bg-transparent border-none outline-none text-sm font-bold truncate ${node.completed ? 'text-slate-400 line-through font-normal' : 'text-slate-700'} ${node.isRoot ? 'text-base font-black uppercase tracking-tight' : ''}`} placeholder={isTask ? "タスク名..." : "イシュー名..."} />
          {isTask && (<input type="date" value={node.deadline || TODAY_ISO} onChange={(e) => onUpdate(node.id, { deadline: e.target.value })} className="text-[10px] text-slate-400 bg-transparent border-none outline-none font-bold hover:text-blue-600 cursor-pointer w-28 text-right" />)}
          {!isTask && !node.isRoot && <span className="text-[8px] font-black text-blue-400 border border-blue-100 px-1.5 rounded uppercase bg-blue-50/50 tracking-tighter">Issue</span>}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button onClick={(e) => { e.stopPropagation(); setShowDesc(!showDesc); }} className={`p-1.5 rounded-lg transition-all ${showDesc || node.description ? 'text-blue-500 bg-blue-50' : 'text-slate-400 hover:bg-slate-100'}`} title="説明"><FileText size={16} /></button>
          <button onClick={(e) => { e.stopPropagation(); onUpdate(node.id, { type: isTask ? 'issue' : 'task', deadline: isTask ? null : TODAY_ISO, assignee: isTask ? null : 'me' }); }} className={`p-1.5 rounded-lg text-[10px] font-black transition-all ${isTask ? 'bg-slate-100 text-slate-500 shadow-inner' : 'bg-blue-600 text-white shadow-sm'}`} title="T/I変換">{isTask ? 'T' : 'I'}</button>
          <button onClick={(e) => { e.stopPropagation(); onAddChild(node.id); }} className="p-1.5 text-slate-400 hover:text-slate-600"><Plus size={16} /></button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(node.id); }} className="p-1.5 text-slate-300 hover:text-red-500"><Trash2 size={16} /></button>
        </div>
      </div>
      {showDesc && (<div className="ml-12 mr-3 my-1"><textarea value={String(node.description || "")} onChange={(e) => onUpdate(node.id, { description: e.target.value })} placeholder="詳細なメモ..." className="w-full text-xs p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-blue-400 h-24 resize-none font-medium text-slate-600 leading-relaxed" autoFocus /></div>)}
      {!node.collapsed && node.children?.length > 0 && (<div className="ml-6 pl-2 border-l border-slate-100 py-1 space-y-0.5">{node.children.map((child) => (<OutlineNode key={child.id} node={child} parentId={node.id} team={team} onToggle={onToggle} onDelete={onDelete} onUpdate={onUpdate} onToggleCollapse={onToggleCollapse} onNodeClick={onNodeClick} onAddChild={onAddChild} lastClickedId={lastClickedId} />))}</div>)}
    </div>
  );
}

// --- 6. 週間ビュー (B画面) ---

const WeeklyListView = ({ tasks, team, onPreviewTask, onUpdateTask }) => {
  const actionableTasks = useMemo(() => tasks.filter(t => t.type === 'task'), [tasks]);
  const handleDrop = (e, targetId) => { e.preventDefault(); const id = e.dataTransfer.getData('taskId'); if (id) onUpdateTask(id, { deadline: targetId }); };

  return (
    <div className="h-full flex flex-col p-6 bg-slate-100/50 overflow-hidden text-left">
      <div className="mb-4 flex items-center justify-between shrink-0"><div className="flex items-center gap-3"><div className="p-2 bg-slate-800 text-white rounded-xl shadow-lg"><ListTodo size={20} /></div><h2 className="text-xl font-black text-slate-800 tracking-tight">Weekly Pipeline</h2></div><TeamLegend team={team} onOpenEditor={null} /></div>
      <div className="flex-1 flex gap-2 w-full overflow-hidden text-left">
        {WEEKLY_DAYS.map(day => {
          const dayTasks = actionableTasks.filter(t => t.deadline === day.id);
          const isToday = day.id === TODAY_ISO;
          return (
            <div key={day.id} onDragOver={e => e.preventDefault()} onDrop={e => handleDrop(e, day.id)} className={`flex flex-col flex-1 min-w-0 rounded-2xl border transition-all ${isToday ? 'bg-white border-blue-400 shadow-xl ring-4 ring-blue-500/5 z-10' : 'bg-slate-50 border-slate-200'}`}>
              <div className="p-3 border-b flex items-center justify-between shrink-0 overflow-hidden"><div className="truncate text-left"><span className={`text-[9px] font-black uppercase ${isToday ? 'text-blue-600' : 'text-slate-400'}`}>{String(day.sub || "")}</span><br /><span className={`text-sm font-black ${isToday ? 'text-slate-800' : 'text-slate-500'}`}>{String(day.label || "")}</span></div><span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${isToday ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{dayTasks.length}</span></div>
              <div className="flex-1 p-2 space-y-1.5 overflow-y-auto no-scrollbar">
                {dayTasks.map(task => {
                  const member = team.find(m => m.id === task.assignee) || team[0];
                  return (
                    <div key={task.id} draggable onDragStart={e => e.dataTransfer.setData('taskId', task.id)} onClick={() => onPreviewTask(task)} className="group flex flex-col p-3 rounded-xl border transition-all cursor-grab hover:shadow-md bg-white border-slate-100 hover:border-blue-200 shadow-sm text-left">
                      <div className="flex justify-between items-start mb-1.5"><span className="text-[7px] font-black uppercase px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 truncate max-w-[80%]">{String(task.parentText || "Project")}</span><div className={`w-3 h-3 rounded-full ${member.color} shadow-sm shrink-0`} /></div>
                      <p className="text-[11px] font-bold text-slate-800 leading-tight line-clamp-3">{String(task.text || "")}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// --- 7. ガントチャートビュー (C画面) - 月別区切り・横スクロール対応 ---

const GanttView = ({ tasks, team, onPreviewTask, onUpdateTask }) => {
  const scrollContainerRef = useRef(null);
  const todayRef = useRef(null);

  // 6ヶ月分の日付データを生成（月別にグループ化）
  const { timelineDates, monthGroups } = useMemo(() => {
    const arr = [];
    const months = {};
    const today = new Date();
    const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
    const DAY_NAMES = ['日', '月', '火', '水', '木', '金', '土'];

    // 過去1ヶ月 + 未来5ヶ月 = 約180日分
    for (let i = -30; i < 150; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const iso = toLocalISO(d);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = `${d.getFullYear()}年${MONTH_NAMES[d.getMonth()]}`;
      const dayOfWeek = d.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

      if (!months[monthKey]) {
        months[monthKey] = { key: monthKey, label: monthLabel, days: [], startIndex: arr.length };
      }

      const dateInfo = {
        id: iso,
        date: d.getDate(),
        dayLabel: DAY_NAMES[dayOfWeek],
        isToday: iso === TODAY_ISO,
        isWeekend,
        monthKey,
        index: arr.length
      };

      arr.push(dateInfo);
      months[monthKey].days.push(dateInfo);
    }

    return { timelineDates: arr, monthGroups: Object.values(months) };
  }, []);

  // 今日の位置にスクロール
  useEffect(() => {
    if (scrollContainerRef.current && todayRef.current) {
      const container = scrollContainerRef.current;
      const todayElement = todayRef.current;
      const containerWidth = container.clientWidth;
      const todayOffset = todayElement.offsetLeft;
      // 今日を画面の左から1/4の位置に配置
      container.scrollLeft = todayOffset - containerWidth / 4;
    }
  }, []);

  const CELL_WIDTH = 40; // 各日のセル幅（px）
  const FIXED_COLS_WIDTH = 320 + 100 + 100; // タスク名 + Start + End

  return (
    <div className="h-full flex flex-col bg-white overflow-hidden text-left">
      {/* ヘッダー */}
      <div className="px-6 py-4 border-b flex items-center justify-between shrink-0 bg-gradient-to-r from-slate-50 to-white">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-xl shadow-lg">
            <BarChart2 size={22} />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Timeline</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Gantt Chart View</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (scrollContainerRef.current && todayRef.current) {
                const container = scrollContainerRef.current;
                const todayElement = todayRef.current;
                container.scrollTo({ left: todayElement.offsetLeft - container.clientWidth / 4, behavior: 'smooth' });
              }
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition-all shadow-md"
          >
            <CalendarDays size={14} /> 今日へ移動
          </button>
          <TeamLegend team={team} onOpenEditor={null} />
        </div>
      </div>

      {/* メインコンテンツ - 横スクロール対応 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 固定列（タスク名・日付） */}
        <div className="shrink-0 flex flex-col border-r-2 border-slate-200 bg-white z-10 shadow-md">
          {/* 固定列ヘッダー - 月行 */}
          <div className="h-10 border-b border-slate-200 flex bg-slate-100">
            <div className="w-80 px-4 flex items-center text-[11px] font-black text-slate-500 uppercase tracking-wide border-r border-slate-200">
              Task Name
            </div>
            <div className="w-[100px] flex items-center justify-center text-[11px] font-black text-slate-500 uppercase border-r border-slate-200">
              Start
            </div>
            <div className="w-[100px] flex items-center justify-center text-[11px] font-black text-slate-500 uppercase">
              End
            </div>
          </div>
          {/* 固定列ヘッダー - 日行 */}
          <div className="h-8 border-b-2 border-slate-300 flex bg-slate-50">
            <div className="w-80 border-r border-slate-200" />
            <div className="w-[100px] border-r border-slate-200" />
            <div className="w-[100px]" />
          </div>
          {/* 固定列ボディ */}
          <div className="flex-1 overflow-y-auto no-scrollbar">
            {tasks.map(t => {
              const isTask = t.type === 'task';
              const member = isTask ? (team.find(m => m.id === t.assignee) || team[0]) : null;
              const effectiveStart = isTask ? (t.startDate || getDefaultStart(t.deadline)) : null;

              return (
                <div key={t.id} className="h-12 flex border-b border-slate-100 hover:bg-blue-50/30 transition-colors group">
                  <div className="w-80 px-4 flex items-center gap-2 border-r border-slate-100 overflow-hidden" style={{ paddingLeft: `${16 + (t.level || 0) * 20}px` }}>
                    {isTask ? (
                      <div className={`w-3 h-3 rounded-full shrink-0 ${member.color} shadow-sm ring-2 ring-white`} />
                    ) : (
                      <div className="w-3 h-3 rounded shrink-0 bg-slate-300" />
                    )}
                    <input
                      value={String(t.text || "")}
                      onChange={(e) => onUpdateTask(t.id, { text: e.target.value })}
                      className={`text-[12px] font-semibold truncate bg-transparent border-none outline-none focus:ring-1 focus:ring-blue-400 rounded px-1 w-full ${t.completed ? 'text-slate-400 line-through' : isTask ? 'text-slate-700' : 'text-slate-500'}`}
                      placeholder={isTask ? "タスク名..." : "イシュー名..."}
                    />
                    {!isTask && <span className="text-[8px] font-black text-blue-500 bg-blue-50 px-1.5 py-0.5 rounded uppercase ml-1 shrink-0">Issue</span>}
                  </div>
                  <div className="w-[100px] flex items-center justify-center border-r border-slate-100">
                    {isTask && (
                      <input
                        type="date"
                        value={effectiveStart}
                        onChange={(e) => onUpdateTask(t.id, { startDate: e.target.value })}
                        className="text-[11px] font-semibold text-slate-600 bg-transparent border-none w-full text-center cursor-pointer hover:text-blue-600 transition-colors"
                      />
                    )}
                  </div>
                  <div className="w-[100px] flex items-center justify-center">
                    {isTask && (
                      <input
                        type="date"
                        value={t.deadline || TODAY_ISO}
                        onChange={(e) => onUpdateTask(t.id, { deadline: e.target.value })}
                        className="text-[11px] font-semibold text-slate-600 bg-transparent border-none w-full text-center cursor-pointer hover:text-blue-600 transition-colors"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* スクロール可能なタイムライン部分 */}
        <div ref={scrollContainerRef} className="flex-1 overflow-x-auto overflow-y-auto no-scrollbar">
          <div style={{ width: `${timelineDates.length * CELL_WIDTH}px`, minWidth: '100%' }}>
            {/* 月ヘッダー行 */}
            <div className="h-10 flex border-b border-slate-200 sticky top-0 bg-white z-10">
              {monthGroups.map((month, idx) => (
                <div
                  key={month.key}
                  className={`h-full flex items-center justify-center font-black text-[13px] border-r-2 ${idx % 2 === 0 ? 'bg-slate-100 text-slate-700' : 'bg-slate-50 text-slate-600'
                    } ${month.days.some(d => d.isToday) ? 'bg-blue-100 text-blue-700' : ''}`}
                  style={{ width: `${month.days.length * CELL_WIDTH}px` }}
                >
                  {month.label}
                </div>
              ))}
            </div>

            {/* 日付ヘッダー行 */}
            <div className="h-8 flex border-b-2 border-slate-300 sticky top-10 bg-white z-10">
              {timelineDates.map((d, idx) => {
                const isMonthStart = idx === 0 || timelineDates[idx - 1]?.monthKey !== d.monthKey;
                return (
                  <div
                    key={d.id}
                    ref={d.isToday ? todayRef : null}
                    className={`shrink-0 flex flex-col items-center justify-center text-[10px] font-bold border-r transition-all ${d.isToday
                      ? 'bg-blue-600 text-white border-blue-700 shadow-md z-20'
                      : d.isWeekend
                        ? 'bg-rose-50/50 text-rose-400 border-slate-100'
                        : 'text-slate-400 border-slate-100'
                      } ${isMonthStart ? 'border-l-2 border-l-slate-300' : ''}`}
                    style={{ width: `${CELL_WIDTH}px` }}
                  >
                    <span className={`text-[9px] ${d.isToday ? 'text-blue-100' : d.isWeekend ? 'text-rose-300' : 'text-slate-300'}`}>{d.dayLabel}</span>
                    <span className="font-black">{d.date}</span>
                  </div>
                );
              })}
            </div>

            {/* タスク行（バーを描画） */}
            {tasks.map(t => {
              const isTask = t.type === 'task';
              const member = isTask ? (team.find(m => m.id === t.assignee) || team[0]) : null;
              const effectiveStart = isTask ? (t.startDate || getDefaultStart(t.deadline)) : null;
              const startIdx = timelineDates.findIndex(d => d.id === effectiveStart);
              const endIdx = timelineDates.findIndex(d => d.id === t.deadline);

              return (
                <div key={t.id} className="h-12 flex relative border-b border-slate-50 group">
                  {/* 日付セル背景 */}
                  {timelineDates.map((d, idx) => {
                    const isMonthStart = idx === 0 || timelineDates[idx - 1]?.monthKey !== d.monthKey;
                    return (
                      <div
                        key={d.id}
                        className={`shrink-0 h-full border-r transition-colors ${d.isToday
                          ? 'bg-blue-50 border-blue-200'
                          : d.isWeekend
                            ? 'bg-rose-50/30 border-slate-50'
                            : 'border-slate-50'
                          } ${isMonthStart ? 'border-l border-l-slate-200' : ''} group-hover:bg-blue-50/20`}
                        style={{ width: `${CELL_WIDTH}px` }}
                      />
                    );
                  })}

                  {/* ガントバー */}
                  {isTask && startIdx !== -1 && endIdx !== -1 && startIdx <= endIdx && (
                    <div
                      onClick={() => onPreviewTask(t)}
                      className={`absolute top-2 h-8 rounded-lg shadow-md cursor-pointer transition-all hover:scale-[1.02] hover:shadow-lg flex items-center px-2 overflow-hidden ${t.completed
                        ? 'bg-gradient-to-r from-slate-300 to-slate-200'
                        : `${member.color} bg-gradient-to-r`
                        }`}
                      style={{
                        left: `${startIdx * CELL_WIDTH + 4}px`,
                        width: `${(endIdx - startIdx + 1) * CELL_WIDTH - 8}px`
                      }}
                      title={`${String(member.name)}: ${String(t.text)}`}
                    >
                      <span className="text-[10px] font-bold text-white truncate drop-shadow-sm">
                        {(endIdx - startIdx + 1) * CELL_WIDTH > 80 ? String(t.text || "") : ""}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- ショートカットキーヘルプモーダル ---

const ShortcutHelpModal = ({ onClose }) => {
  const categories = [
    {
      title: '作成と編集',
      items: [
        { keys: 'Enter', desc: '同じ階層にノードを追加' },
        { keys: 'Ctrl + Enter', desc: '選択中のノードに子を追加' },
        { keys: 'Shift + Enter', desc: '新しいプロジェクトを追加' },
        { keys: 'Ctrl + Space', desc: 'タスクの完了状態をトグル' },
      ]
    },
    {
      title: '削除と管理',
      items: [
        { keys: 'Backspace', desc: '空欄時にノードを削除' },
        { keys: 'Ctrl + Del', desc: '強制的にノードを削除' },
        { keys: 'Ctrl + Shift', desc: 'ビューの切り替え (Tree / List / Gantt)' },
      ]
    }
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-slate-900 text-white rounded-2xl shadow-lg">
              <LucideKeyboard size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight">ショートカットキー一覧</h2>
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Keyboard Shortcuts</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-xl transition-colors text-slate-400">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {categories.map((cat, i) => (
            <div key={i} className="space-y-4">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <span className="w-8 h-px bg-slate-200" />
                {cat.title}
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {cat.items.map((item, j) => (
                  <div key={j} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 group hover:border-blue-200 hover:bg-white transition-all">
                    <span className="text-sm font-bold text-slate-600 group-hover:text-slate-900 transition-colors">{item.desc}</span>
                    <div className="flex items-center gap-1.5">
                      {item.keys.split(' + ').map((key, idx) => (
                        <React.Fragment key={idx}>
                          {idx > 0 && <span className="text-slate-300 font-bold">+</span>}
                          <kbd className="px-2.5 py-1.5 bg-white border-2 border-slate-200 border-b-4 rounded-xl text-xs font-black text-slate-700 min-w-[32px] text-center shadow-sm">
                            {key}
                          </kbd>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="p-6 bg-blue-600 text-white flex items-center justify-center gap-3">
          <Info size={18} className="text-blue-200" />
          <p className="text-xs font-bold tracking-wide">
            ツリービュー（構造画面）でノードの入力欄にフォーカスしている時に有効です
          </p>
        </div>
      </div>
    </div>
  );
};

// --- ショートカットキーヘルプ（ツリービュー下部に固定表示） ---

const KeyboardShortcutsHelp = () => {
  const shortcuts = [
    { keys: 'Enter', desc: '追加' },
    { keys: 'Ctrl+Enter', desc: '子追加' },
    { keys: 'Shift+Enter', desc: '新規PJ' },
    { keys: 'Backspace', desc: '空欄削除', color: 'text-rose-300' },
    { keys: 'Ctrl+Del', desc: '強制削除', color: 'text-rose-300' },
    { keys: 'Ctrl+Space', desc: '完了切替', color: 'text-emerald-300' },
    { keys: 'Ctrl+Shift', desc: 'ビュー切替' },
  ];

  return (
    <div className="fixed bottom-0 left-16 right-0 bg-slate-900 border-t border-slate-700 px-6 py-2 z-40">
      <div className="flex items-center justify-center gap-6 flex-wrap">
        <div className="flex items-center gap-1.5 text-slate-400">
          <LucideKeyboard size={14} />
          <span className="text-[10px] font-bold uppercase">Shortcuts</span>
        </div>
        <div className="h-4 w-px bg-slate-700" />
        {shortcuts.map((s, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 bg-slate-700 text-slate-200 text-[10px] font-mono font-bold rounded border border-slate-600">
              {s.keys}
            </kbd>
            <span className={`text-[10px] ${s.color || 'text-slate-400'}`}>{s.desc}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- 8. メイン App ---

const App = () => {
  const [user, setUser] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [treeList, setTreeList] = useState(() => { try { const saved = localStorage.getItem(STORAGE_KEY); return saved ? JSON.parse(saved) : initialTreeData; } catch (e) { return initialTreeData; } });
  const [team, setTeam] = useState(() => { try { const saved = localStorage.getItem(TEAM_STORAGE_KEY); return saved ? JSON.parse(saved) : DEFAULT_TEAM; } catch (e) { return DEFAULT_TEAM; } });
  const [viewMode, setViewMode] = useState('tree');
  const [lastClickedId, setLastClickedId] = useState(null);
  const [previewTask, setPreviewTask] = useState(null);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [isShortcutModalOpen, setIsShortcutModalOpen] = useState(false);

  // Supabase Authentication
  useEffect(() => {
    if (!supabase) return;
    
    // Get current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load data from Supabase when user logs in
  useEffect(() => {
    if (!supabase || !user) return;

    const loadData = async () => {
      try {
        const { data, error } = await supabase
          .from('tasks')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (error && error.code !== 'PGRST116') throw error;
        if (data) {
          setTreeList(data.tree_data);
          setTeam(data.team_data || DEFAULT_TEAM);
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };

    loadData();
  }, [user]);

  // Save data to Supabase when it changes
  useEffect(() => {
    if (!supabase || !user) return;

    const saveData = async () => {
      try {
        const { error } = await supabase
          .from('tasks')
          .upsert({
            user_id: user.id,
            tree_data: treeList,
            team_data: team,
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'user_id'
          });

        if (error) throw error;
      } catch (error) {
        console.error('Failed to save data:', error);
      }
    };

    const timeoutId = setTimeout(saveData, 1000);
    return () => clearTimeout(timeoutId);
  }, [treeList, team, user]);

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
  };

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(treeList)), [treeList]);
  useEffect(() => localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify(team)), [team]);

  const handleUpdate = useCallback((id, updates) => { const upd = (nodes) => nodes.map(n => n.id === id ? { ...n, ...updates } : { ...n, children: n.children ? upd(n.children) : [] }); setTreeList(prev => upd(prev)); }, []);
  const toggleComplete = useCallback((id) => { const toggle = (nodes) => nodes.map(node => { if (node.id === id && node.type === 'task') { const nextStatus = !node.completed; return { ...node, completed: nextStatus, children: (node.children || []).map(c => ({ ...c, completed: nextStatus })) }; } return node.children ? { ...node, children: toggle(node.children) } : node; }); setTreeList(prev => toggle(prev)); }, []);
  const deleteNode = useCallback((id) => { const del = (nodes) => nodes.filter(n => n.id !== id).map(n => ({ ...n, children: n.children ? del(n.children) : [] })); setTreeList(prev => del(prev)); }, []);

  const addChild = useCallback((parentId) => {
    const newId = generateId('node');
    if (!parentId) { setTreeList(prev => [...prev, { id: newId, text: '', completed: false, deadline: null, startDate: null, type: 'issue', isRoot: true, collapsed: false, description: '', assignee: null, children: [] }]); }
    else { const add = (nodes) => nodes.map(n => n.id === parentId ? { ...n, collapsed: false, children: [...(n.children || []), { id: newId, text: '', completed: false, deadline: n.deadline || TODAY_ISO, startDate: null, type: 'task', description: '', assignee: 'me', children: [] }] } : { ...n, children: n.children ? add(n.children) : [] }); setTreeList(prev => add(prev)); }
    setLastClickedId(newId); setTimeout(() => document.getElementById(`input-${newId}`)?.focus(), 10);
  }, []);

  const hierarchicalFlatList = useMemo(() => {
    const list = [];
    const extract = (node, pText, level = 0) => { list.push({ ...node, parentText: pText, level }); if (node.children && !node.collapsed) { node.children.forEach(child => extract(child, node.text, level + 1)); } };
    treeList.forEach((root) => extract(root, "", 0));
    return list;
  }, [treeList]);

  const jump = (id) => { if (id) setLastClickedId(id); setPreviewTask(null); setViewMode('tree'); };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.shiftKey) { e.preventDefault(); setViewMode(p => p === 'tree' ? 'list' : p === 'list' ? 'gantt' : 'tree'); return; }
      if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') { if (e.key === 'Enter' && e.shiftKey && viewMode === 'tree') { e.preventDefault(); addChild(null); } return; }
      if (e.key === 'Enter' && viewMode === 'tree' && lastClickedId) { e.preventDefault(); addChild(lastClickedId); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lastClickedId, viewMode, addChild]);

  return (
    <div className="h-screen bg-white font-sans text-slate-900 flex overflow-hidden text-left">
      <Sidebar current={viewMode} onSet={setViewMode} onOpenHelp={() => setIsShortcutModalOpen(true)} />
      <div className="flex-1 flex flex-col overflow-hidden text-left">
        <header className="h-14 bg-white border-b flex items-center justify-between px-6 shrink-0 text-left">
          <div className="flex items-center gap-3"><Target size={20} className="text-slate-800" /><h1 className="text-base font-black italic tracking-tighter">Task Tree</h1></div>
          <div className="flex items-center gap-4 text-left">
            <TeamLegend team={team} onOpenEditor={() => setIsTeamModalOpen(true)} />
            <div className="h-4 w-px bg-slate-200 mx-1" />
            {supabase && (
              user ? (
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border rounded-xl">
                    <Mail size={14} className="text-slate-400" />
                    <span className="text-xs font-bold text-slate-600">{user.email}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-slate-500 hover:text-red-600 border border-transparent hover:border-red-200 rounded-xl transition-all"
                  >
                    <LogOut size={14} />
                    ログアウト
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                >
                  <User size={14} />
                  ログイン
                </button>
              )
            )}
          </div>
        </header>
        <main className="flex-1 overflow-auto bg-slate-50/50 text-left">
          {viewMode === 'tree' ? (
            <div className="p-10 pb-16 max-w-5xl mx-auto w-full text-left">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-1">
                {treeList.map(root => (
                  <OutlineNode
                    key={root.id}
                    node={root}
                    parentId={null}
                    team={team}
                    onToggle={toggleComplete}
                    onDelete={deleteNode}
                    onUpdate={handleUpdate}
                    onToggleCollapse={id => setTreeList(prev => {
                      const upd = d => d.id === id ? { ...d, collapsed: !d.collapsed } : { ...d, children: (d.children || []).map(upd) };
                      return prev.map(upd);
                    })}
                    onNodeClick={setLastClickedId}
                    onAddChild={addChild}
                    lastClickedId={lastClickedId}
                  />
                ))}
              </div>
              <button onClick={() => addChild(null)} className="ml-4 mt-8 flex items-center gap-2 text-slate-400 hover:text-slate-800 font-bold text-sm">
                <Plus size={18} /> プロジェクトを追加
              </button>
            </div>
          ) : viewMode === 'list' ? (
            <WeeklyListView tasks={hierarchicalFlatList} team={team} onPreviewTask={setPreviewTask} onUpdateTask={handleUpdate} />
          ) : (
            <GanttView tasks={hierarchicalFlatList} team={team} onPreviewTask={setPreviewTask} onUpdateTask={handleUpdate} />
          )}
        </main>
      </div>
      {/* ショートカットキーヘルプ - ツリービューのみ画面下部に固定表示 */}
      {viewMode === 'tree' && <KeyboardShortcutsHelp />}
      {isShortcutModalOpen && <ShortcutHelpModal onClose={() => setIsShortcutModalOpen(false)} />}
      {previewTask && <TaskDetailPopup task={previewTask} team={team} onClose={() => setPreviewTask(null)} onJump={jump} />}
      {isTeamModalOpen && (<TeamEditorModal team={team} onClose={() => setIsTeamModalOpen(false)} onUpdateTeam={setTeam} />)}
      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onAuthSuccess={(user) => {
            setUser(user);
            setIsAuthModalOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default App;
