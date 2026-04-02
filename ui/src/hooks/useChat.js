import { useState, useEffect, useCallback } from 'react';
import socket from '../socket';
import api from '../api';

export const useChat = (user) => {
  const [chats, setChats] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [members, setMembers] = useState([]);
  const [memberCount, setMemberCount] = useState(0);
  const [loadingChats, setLoadingChats] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [typingUsers, setTypingUsers] = useState({}); // { chatId: [userIds] }

  const fetchChats = useCallback(async () => {
    if (!user) return;
    setLoadingChats(true);
    try {
      const { data } = await api.get('/chat/list');
      setChats(data.result);
    } catch (err) {
      console.error('Error fetching chats:', err);
    } finally {
      setLoadingChats(false);
    }
  }, [user]);

  const fetchMessages = useCallback(async (chatId) => {
    if (!chatId) return;
    setLoadingMessages(true);
    try {
      const { data } = await api.get(`/chat/get-messages/${chatId}`);
      setMessages(data.result);
    } catch (err) {
      console.error('Error fetching messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const fetchMembers = useCallback(async (chatId) => {
    if (!chatId) return;
    setLoadingMembers(true);
    try {
      const { data } = await api.post('/chat/list/members', { chatId });
      setMembers(data.result);
      setMemberCount(data.result.length);
    } catch (err) {
      console.error('Error fetching members:', err);
    } finally {
      setLoadingMembers(false);
    }
  }, []);

  const selectChat = (chatId) => {
    if (currentChatId === chatId) return;
    setCurrentChatId(chatId);
    fetchMessages(chatId);
    fetchMembers(chatId);
    socket.emit('join_chat', { chatId });
  };

  const sendMessage = (text) => {
    if (!currentChatId || !text.trim()) return;
    socket.emit('send_message', {
      chatId: currentChatId,
      text: text,
    });
  };

  const sendTyping = (isTyping) => {
    if (!currentChatId) return;
    socket.emit(isTyping ? 'typing' : 'stop_typing', { chatId: currentChatId });
  };

  const createChat = async (name, type) => {
    try {
      await api.post('/chat/create-chat', { name, type });
      fetchChats();
    } catch (err) {
      console.error('Error creating chat:', err);
    }
  };

  const addMember = async (userId, role) => {
    if (!currentChatId) return;
    try {
      await api.post('/chat/add-member', { userId: Number(userId), chatId: Number(currentChatId), role });
      fetchMembers(currentChatId); // Refresh member list/
    } catch (err) {
      console.error('Error adding member:', err);
    }
  };

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  useEffect(() => {
    const handleReceiveMessage = (data) => {
      // data: { chatId, senderId, name, content }
      if (String(data.chatId) === String(currentChatId)) {
        setMessages((prev) => [...prev, data]);
      }
    };

    const handleUserTyping = ({ userId, chatId }) => {
        if (String(userId) === String(user?.userId)) return;
        setTypingUsers((prev) => {
            const users = prev[chatId] || [];
            if (!users.includes(userId)) {
                return { ...prev, [chatId]: [...users, userId] };
            }
            return prev;
        });
    };

    const handleUserStopTyping = ({ userId, chatId }) => {
        setTypingUsers((prev) => {
            const users = prev[chatId] || [];
            return { ...prev, [chatId]: users.filter(id => id !== userId) };
        });
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('user_typing', handleUserTyping);
    socket.on('user_stop_typing', handleUserStopTyping);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('user_typing', handleUserTyping);
      socket.off('user_stop_typing', handleUserStopTyping);
    };
  }, [currentChatId, user?.userId]);

  return {
    chats,
    currentChatId,
    messages,
    members,
    memberCount,
    loadingChats,
    loadingMessages,
    loadingMembers,
    typingUsers: typingUsers[currentChatId] || [],
    selectChat,
    sendMessage,
    sendTyping,
    createChat,
    addMember,
    refreshChats: fetchChats,
    refreshMembers: () => fetchMembers(currentChatId),
  };
};
