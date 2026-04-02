import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login, Register } from './components/Auth/AuthForms';
import Sidebar from './components/Chat/Sidebar';
import ChatWindow from './components/Chat/ChatWindow';
import { useChat } from './hooks/useChat';
import { AnimatePresence, motion } from 'framer-motion';

const MainApp = () => {
  const { user, loading: authLoading } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  
  const { 
    chats, 
    currentChatId, 
    messages, 
    members,
    memberCount,
    loadingChats, 
    loadingMessages, 
    loadingMembers,
    selectChat, 
    sendMessage, 
    createChat, 
    addMember,
    typingUsers,
    sendTyping
  } = useChat(user);

  if (authLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-accent"></div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex overflow-hidden">
      <AnimatePresence mode="wait">
        {!user ? (
          <motion.div 
            key="auth"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex items-center justify-center p-4 bg-slate-950"
          >
            {isLogin ? (
              <Login onToggle={() => setIsLogin(false)} />
            ) : (
              <Register onToggle={() => setIsLogin(true)} />
            )}
          </motion.div>
        ) : (
          <motion.div 
            key="chat"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex"
          >
            <Sidebar 
                chats={chats} 
                currentChatId={currentChatId} 
                onSelectChat={selectChat} 
                onCreateChat={createChat}
                loading={loadingChats}
            />
            <ChatWindow 
                chatId={currentChatId} 
                messages={messages} 
                members={members}
                memberCount={memberCount}
                onSendMessage={sendMessage}
                onAddMember={addMember}
                loading={loadingMessages}
                loadingMembers={loadingMembers}
                typingUsers={typingUsers}
                onSendTyping={sendTyping}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
};

export default App;
