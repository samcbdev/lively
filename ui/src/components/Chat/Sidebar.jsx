import React, { useState } from 'react';
import { Plus, Hash, User, MessageSquare, Search, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const Sidebar = ({ chats, currentChatId, onSelectChat, onCreateChat, loading }) => {
  const { user, logout } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
  const [newChatName, setNewChatName] = useState('chatzero');
  const [newChatType, setNewChatType] = useState('private');

  const handleCreate = (e) => {
    e.preventDefault();
    onCreateChat(newChatName, newChatType);
    setShowCreate(false);
  };

  return (
    <div className="w-80 border-r border-white/10 flex flex-col glass-panel">
      {/* User info */}
      <div className="p-4 border-bottom border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center font-bold text-white">
            {user?.email?.[0].toUpperCase()}
          </div>
          <div className="overflow-hidden">
            <h3 className="font-semibold text-white truncate">{user?.email?.split('@')[0]}</h3>
            <p className="text-xs text-slate-400 truncate">ID: {user?.userId}</p>
          </div>
        </div>
        <button 
          onClick={logout}
          className="p-2 text-slate-400 hover:text-rose-400 transition-colors"
          title="Logout"
        >
          <LogOut size={18} />
        </button>
      </div>

      {/* Create Chat */}
      <div className="p-4">
        {showCreate ? (
          <form onSubmit={handleCreate} className="space-y-3 p-3 glass-panel rounded-xl">
            <input
              type="text"
              value={newChatName}
              onChange={(e) => setNewChatName(e.target.value)}
              className="glass-input w-full p-2 text-sm rounded-lg text-white"
              placeholder="Chat name"
              autoFocus
            />
            <select
              value={newChatType}
              onChange={(e) => setNewChatType(e.target.value)}
              className="glass-input w-full p-2 text-sm rounded-lg text-white"
            >
              <option value="private">Private</option>
              <option value="public">Public</option>
            </select>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1 py-1.5 rounded-lg text-xs font-semibold">Create</button>
              <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary flex-1 py-1.5 rounded-lg text-xs font-semibold">Cancel</button>
            </div>
          </form>
        ) : (
          <button 
            onClick={() => setShowCreate(true)}
            className="w-full btn-primary py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold"
          >
            <Plus size={18} /> New Chat
          </button>
        )}
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 px-2">Messages</div>
        {loading ? (
             <div className="text-center py-10">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-accent mx-auto"></div>
             </div>
        ) : chats?.length === 0 ? (
          <div className="text-center text-slate-500 py-10 text-sm">No chats found.</div>
        ) : (
          chats.map((chat, index) => (
            <button
              key={chat.chat_id || chat.id || index}
              onClick={() => onSelectChat(chat.chat_id || chat.id)}
              className={`w-full p-3 rounded-xl flex items-center gap-3 transition-all ${
                currentChatId === (chat.chat_id || chat.id)
                  ? 'bg-accent text-white shadow-lg shadow-accent/20'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent hover:border-white/10'
              }`}
            >
              <div className={`p-2 rounded-lg ${currentChatId === (chat.chat_id || chat.id) ? 'bg-white/20' : 'bg-slate-800'}`}>
                {chat.type === 'public' ? <Hash size={18} /> : <User size={18} />}
              </div>
              <div className="text-left overflow-hidden">
                <div className="font-semibold truncate text-sm">{chat.name}</div>
                <div className={`text-[10px] uppercase tracking-tighter ${currentChatId === chat.chat_id ? 'text-white/70' : 'text-slate-500'}`}>
                    {chat.type}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export default Sidebar;
