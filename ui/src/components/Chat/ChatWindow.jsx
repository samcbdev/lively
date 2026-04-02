import React, { useState, useEffect, useRef } from 'react';
import { Send, Users, Info, Hash, User as UserIcon, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

const ChatWindow = ({ chatId, messages, members, memberCount, onSendMessage, onAddMember, onSendTyping, typingUsers, loading, loadingMembers }) => {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [memberId, setMemberId] = useState('');
  const [memberRole, setMemberRole] = useState('member');
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const scrollRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSendMessage(text);
    setText('');
    handleStopTyping();
  };

  const handleTyping = (e) => {
    setText(e.target.value);
    
    if (!typingTimeoutRef.current) {
        onSendTyping(true);
    } else {
        clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
        handleStopTyping();
    }, 3000);
  };

  const handleStopTyping = () => {
    if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
        onSendTyping(false);
    }
  };

  const handleAddMember = (e) => {
    e.preventDefault();
    if (!memberId) return;
    onAddMember(memberId, memberRole);
    setMemberId('');
    setMemberRole('member');
    setShowMemberForm(false);
  };

  if (!chatId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-500 bg-black/20">
        <div className="p-6 rounded-full bg-accent/10 mb-4">
            <Send size={48} className="text-accent opacity-50" />
        </div>
        <h2 className="text-xl font-semibold text-white">Your Messages</h2>
        <p>Send and receive messages with your contacts.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-black/20 relative">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between glass-panel sticky top-0 z-10">
        <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent/20 text-accent">
                <Hash size={20} />
            </div>
          <div>
            <h3 className="font-bold text-white">Chat #{chatId}</h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
                <Users size={12} className="text-accent" />
                {memberCount} Members
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
            <button 
                onClick={() => setShowMembers(!showMembers)}
                className={`p-2 transition-colors flex items-center gap-2 text-sm font-medium ${showMembers ? 'text-accent' : 'text-slate-400 hover:text-white'}`}
                title="View Members"
            >
                <Users size={18} />
            </button>
            <button 
                onClick={() => setShowMemberForm(!showMemberForm)}
                className={`p-2 transition-colors flex items-center gap-2 text-sm font-medium ${showMemberForm ? 'text-accent' : 'text-slate-400 hover:text-white'}`}
            >
                <Plus size={18} /> Add Member
            </button>
            <button className="p-2 text-slate-400 hover:text-white transition-colors">
                <Info size={20} />
            </button>
        </div>
      </div>

       {/* Add Member Dropdown */}
       <AnimatePresence>
        {showMemberForm && (
            <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-16 right-4 z-20 w-72 p-4 glass-panel rounded-xl shadow-2xl"
            >
                <form onSubmit={handleAddMember} className="space-y-3">
                    <h4 className="text-sm font-semibold text-white">Add Member to Chat</h4>
                    <input
                        type="text"
                        value={memberId}
                        onChange={(e) => setMemberId(e.target.value)}
                        className="glass-input w-full p-2.5 rounded-lg text-sm text-white"
                        placeholder="User ID"
                    />
                    <select
                        value={memberRole}
                        onChange={(e) => setMemberRole(e.target.value)}
                        className="glass-input w-full p-2.5 rounded-lg text-sm text-white"
                    >
                        <option value="member">Member</option>
                        <option value="admin">Admin</option>
                    </select>
                    <button type="submit" className="btn-primary w-full py-2 rounded-lg text-sm font-semibold">
                        Add to Group
                    </button>
                </form>
            </motion.div>
        )}
       </AnimatePresence>

       {/* Member List Overlay */}
       <AnimatePresence>
        {showMembers && (
            <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="absolute top-16 right-4 bottom-24 z-20 w-72 p-4 glass-panel rounded-xl shadow-2xl flex flex-col"
            >
                <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                        <Users size={16} className="text-accent" />
                        Chat Members ({memberCount})
                    </h4>
                    <button onClick={() => setShowMembers(false)} className="text-slate-500 hover:text-white">
                        <Plus size={18} className="rotate-45" />
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {loadingMembers ? (
                        <div className="flex justify-center py-4">
                            <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-accent"></div>
                        </div>
                    ) : members.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-4">No members found</p>
                    ) : (
                        members.map((m) => (
                            <div key={m.user_id} className="p-2 rounded-lg bg-white/5 border border-white/5 flex items-center justify-between">
                                <div className="flex items-center gap-2 overflow-hidden">
                                    <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-accent text-xs font-bold shrink-0">
                                        {m.name?.[0].toUpperCase() || 'U'}
                                    </div>
                                    <div className="overflow-hidden">
                                        <div className="text-sm text-white font-medium truncate">{m.name || `User ${m.user_id}`}</div>
                                        <div className="text-[10px] text-slate-500 truncate">ID: {m.user_id}</div>
                                    </div>
                                </div>
                                <div className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold ${
                                    m.role === 'admin' ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                                }`}>
                                    {m.role}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </motion.div>
        )}
       </AnimatePresence>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-4"
      >
        {loading ? (
             <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-accent"></div>
             </div>
        ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full opacity-20 pointer-events-none">
                 <Plus size={64} className="text-white mb-4" />
                 <p className="text-lg">No messages yet</p>
            </div>
        ) : (
            messages.map((msg, idx) => {
                const isMe = String(msg.sender_id || msg.senderId) === String(user?.userId);
                return (
                    <motion.div
                        key={`msg-${idx}`}
                        initial={{ opacity: 0, x: isMe ? 20 : -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                        <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${
                            isMe 
                            ? 'bg-accent text-white rounded-br-none shadow-accent/20' 
                            : 'bg-white/10 text-slate-100 rounded-bl-none border border-white/10'
                        }`}>
                            {!isMe && (
                                <div className="text-[10px] font-bold text-accent mb-1 flex items-center gap-1 opacity-80 uppercase tracking-widest">
                                    <UserIcon size={8} /> {msg.name || 'Member'}
                                </div>
                            )}
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                        </div>
                        <span className="text-[9px] text-slate-500 mt-1 uppercase tracking-tighter">
                            {isMe ? 'Sent' : `From ${msg.name || msg.senderId}`}
                        </span>
                    </motion.div>
                );
            })
        )}
      </div>

       {/* Typing Indicator */}
       {typingUsers.length > 0 && (
           <div className="px-6 py-2 text-[10px] text-accent animate-pulse font-medium flex items-center gap-2">
               <div className="flex gap-1">
                   <div className="w-1 h-1 rounded-full bg-accent animate-bounce" style={{ animationDelay: '0ms' }}></div>
                   <div className="w-1 h-1 rounded-full bg-accent animate-bounce" style={{ animationDelay: '150ms' }}></div>
                   <div className="w-1 h-1 rounded-full bg-accent animate-bounce" style={{ animationDelay: '300ms' }}></div>
               </div>
               {typingUsers.map(id => members.find(m => String(m.user_id) === String(id))?.name || `User ${id}`).join(', ')} is typing...
           </div>
       )}

      {/* Input */}
      <div className="p-4 glass-panel m-4 mt-0 rounded-2xl shadow-xl">
        <form onSubmit={handleSend} className="flex gap-4">
          <input
            type="text"
            value={text}
            onChange={handleTyping}
            className="flex-1 glass-input p-3 rounded-xl text-white outline-none focus:ring-0"
            placeholder="Type your message..."
          />
          <button 
            type="submit" 
            className="btn-primary p-3 rounded-xl text-white transition-all active:scale-95"
          >
            <Send size={24} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatWindow;
