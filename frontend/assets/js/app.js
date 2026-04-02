document.addEventListener('DOMContentLoaded', () => {
    const BASE_URL = 'http://localhost:3000/api';

    // --- Token Management ---
    const getAuthToken = () => localStorage.getItem('payout_fin_token');
    const setAuthToken = (token) => {
        if (token) localStorage.setItem('payout_fin_token', token);
        else localStorage.removeItem('payout_fin_token');
    };
    // --- Route Protection ---
    const currentPath = window.location.pathname;
    const token = getAuthToken();

    // Check if the current page is an authentication page (in the /auth/ folder)
    const isAuthPage = currentPath.includes('/auth/');

    // All other pages are considered inner (protected) pages
    // (Except for the root path which is handled separately)
    const isInnerPage = !isAuthPage && currentPath !== '/' && !currentPath.endsWith('/') && !currentPath.endsWith('index.html');

    // Redirect guests (no token) to login
    if (isInnerPage && !token) {
        window.location.href = 'auth/login.html';
        return;
    }

    // Redirect authenticated users away from auth pages
    if (isAuthPage && token) {
        window.location.href = '../dashboard.html';
        return;
    }

    // Default redirect for root
    if (currentPath === '/' || currentPath.endsWith('/') || currentPath.endsWith('index.html')) {
        const query = window.location.search;
        window.location.href = token ? `dashboard.html${query}` : 'auth/login.html';
        return;
    }

    // --- Modal Toggle Logic ---
    const openModal = (modalId) => {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    };

    const closeModal = (modalId) => {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    };

    // Event Delegation for modal triggers & Logout
    document.addEventListener('click', (e) => {
        const trigger = e.target.closest('[data-modal-target]');
        if (trigger) {
            e.preventDefault();
            openModal(trigger.dataset.modalTarget);
        }

        const closeBtn = e.target.closest('[data-modal-close]');
        if (closeBtn) {
            e.preventDefault();
            const modal = closeBtn.closest('.modal-overlay');
            if (modal) closeModal(modal.id);
        }

        if (e.target.classList.contains('modal-overlay')) {
            closeModal(e.target.id);
        }

        // Logout
        if (e.target.closest('#logout-btn')) {
            e.preventDefault();
            setAuthToken(null);
            window.location.href = isAuthPage ? 'login.html' : 'auth/login.html';
        }
    });

    // --- API Helper ---
    const apiCall = async (endpoint, method = 'GET', data = null) => {
        const token = getAuthToken();
        const headers = {
            'Content-Type': 'application/json',
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const options = {
            method,
            headers,
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        try {
            const response = await fetch(`${BASE_URL}/${endpoint}`, options);
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                // Auto-logout on 401 Unauthorized
                if (response.status === 401) {
                    setAuthToken(null);
                    if (!isAuthPage) {
                        window.location.href = 'auth/login.html';
                    }
                }
                throw new Error(errorData.message || `API Error: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error(`Error during API call to ${endpoint}:`, error);
            alert(`Error: ${error.message}`);
            throw error;
        }
    };

    // --- Form Handlers ---

    // 1. Register
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(registerForm);
            const data = Object.fromEntries(formData.entries());

            try {
                const response = await apiCall('auth/register', 'POST', data);
                if (response.token) setAuthToken(response.token);
                alert('Registration successful! Redirecting to login...');
                window.location.href = 'login.html';
            } catch (err) { }
        });
    }

    // 2. Login
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(loginForm);
            const data = Object.fromEntries(formData.entries());

            try {
                const response = await apiCall('auth/login', 'POST', data);
                if (response.token) {
                    setAuthToken(response.token);
                    if (response.user) localStorage.setItem('payout_fin_user', JSON.stringify(response.user));
                    window.location.href = '../dashboard.html';
                }
            } catch (err) { }
        });
    }

    // 3. Create Chat
    const createChatForm = document.getElementById('create-chat-form');
    if (createChatForm) {
        createChatForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(createChatForm);
            const data = Object.fromEntries(formData.entries());

            try {
                await apiCall('chat/create', 'POST', data);
                closeModal('create-chat-modal');
                createChatForm.reset();
                alert('Chat created successfully!');
            } catch (err) { }
        });
    }

    // 4. Add Member
    const addMemberForm = document.getElementById('add-member-form');
    if (addMemberForm) {
        addMemberForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(addMemberForm);
            const data = Object.fromEntries(formData.entries());

            try {
                await apiCall('chat/add-member', 'POST', data);
                closeModal('add-member-modal');
                addMemberForm.reset();
                alert('Member added successfully!');
            } catch (err) { }
        });
    }

    // --- Dynamic Chat & Member Loading ---
    const chatListContainer = document.getElementById('chat-list-container');
    const activeChatName = document.getElementById('active-chat-name');
    const activeChatAvatar = document.getElementById('active-chat-avatar');
    const chatMembersHeader = document.getElementById('chat-members-header');
    const memberCountBadge = document.getElementById('member-count-badge');
    const currentChatIdInput = document.getElementById('current-chat-id');
    const msgsContainer = document.querySelector('.messages-container');
    const modalMemberList = document.getElementById('modal-member-list');
    const welcomeScreen = document.getElementById('welcome-screen');
    const chatScreen = document.getElementById('chat-screen');
    const messageInput = document.getElementById('message-input');
    const sendBtn = document.getElementById('send-btn');

    const loadChats = async () => {
        if (!chatListContainer) return;

        try {
            let chats = await apiCall('chat/list');

            // Normalize response (handle { chats: [...] } or { data: [...] })
            if (chats && !Array.isArray(chats)) {
                chats = chats.chats || chats.data || chats.list || chats.result || [];
            }
            if (!Array.isArray(chats)) chats = [];

            // User requested members as count, so we fetch members for each chat
            const chatsWithCounts = await Promise.all(chats.map(async (chat) => {
                try {
                    const members = await apiCall(`chat/list/members?chatId=${chat.id}`);
                    console.log(members);

                    const memberList = Array.isArray(members) ? members : (members.result || members.members || members.data || []);
                    return { ...chat, membersCount: memberList.length, members: memberList };
                } catch (err) {
                    return { ...chat, membersCount: 0, members: [] };
                }
            }));
            renderChats(chatsWithCounts);

            // Handle initial selection from URL
            const handleInitialSelection = () => {
                const urlParams = new URLSearchParams(window.location.search);
                const chatId = urlParams.get('id');
                if (chatId) {
                    const selectedChat = chatsWithCounts.find(c => c.id == chatId);
                    if (selectedChat) {
                        document.querySelectorAll('.chat-item').forEach(i => i.classList.remove('active'));
                        const chatItem = document.querySelector(`.chat-item[data-chat-id="${selectedChat.id}"]`);
                        if (chatItem) chatItem.classList.add('active');
                        selectChat(selectedChat);
                    }
                }
            };

            if ((window.location.pathname.includes('dashboard.html') || window.location.pathname.endsWith('/'))) {
                handleInitialSelection();
                window.onpopstate = handleInitialSelection;
            }
        } catch (err) {
            console.error('Failed to load chats:', err);
            chatListContainer.innerHTML = '<div style="padding: 1.5rem; color: #ff4444; text-align: center;">Failed to load chats.</div>';
        }
    };

    const renderChats = (chats) => {
        // Keep the search input if it exists
        const searchInput = chatListContainer.querySelector('.form-group');
        chatListContainer.innerHTML = '';
        if (searchInput) chatListContainer.appendChild(searchInput);

        if (chats.length === 0) {
            chatListContainer.innerHTML += '<div style="padding: 2rem; text-align: center; color: var(--text-muted);">No chats found.</div>';
            return;
        }

        chats.forEach(chat => {
            const chatItem = document.createElement('a');
            const initials = chat.name ? chat.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : '??';

            chatItem.href = '#';
            chatItem.className = 'chat-item';
            chatItem.dataset.chatId = chat.id;

            chatItem.innerHTML = `
                <div class="avatar">${initials}</div>
                <div class="chat-info">
                    <h4>${chat.name || 'Unnamed Chat'}</h4>
                    <p>${chat.membersCount} members • Secure</p>
                </div>
            `;

            chatItem.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('.chat-item').forEach(i => i.classList.remove('active'));
                chatItem.classList.add('active');
                selectChat(chat);

                // Update URL without reloading
                const newUrl = `${window.location.pathname}?id=${chat.id}`;
                window.history.pushState({ path: newUrl }, '', newUrl);
            });

            chatListContainer.appendChild(chatItem);
        });
    };

    const selectChat = (chat) => {
        if (welcomeScreen) welcomeScreen.style.display = 'none';
        if (chatScreen) {
            chatScreen.style.display = 'flex';
            chatScreen.classList.add('animate-fade');
        }

        if (currentChatIdInput) currentChatIdInput.value = chat.id;
        if (activeChatName) activeChatName.textContent = chat.name || 'Unnamed Chat';
        if (activeChatAvatar) activeChatAvatar.textContent = chat.name ? chat.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : '??';

        loadChatMembers(chat.id);
        loadMessages(chat.id);
    };

    const loadChatMembers = async (chatId) => {
        if (!chatMembersHeader) return;

        try {
            const result = await apiCall(`chat/list/members?chatId=${chatId}`);
            console.log(result);
            const members = Array.isArray(result) ? result : (result.result || result.members || result.data || []);
            renderMembers(members);
        } catch (err) {
            chatMembersHeader.textContent = 'Error loading members';
        }
    };

    const renderMembers = (members) => {
        if (!chatMembersHeader) return;

        const names = (members || []).map(m => m.username || m.name || m.user_id);
        const displayLimit = 3;
        let displayText = names.slice(0, displayLimit).join(', ');
        if (names.length > displayLimit) {
            displayText += ` and ${names.length - displayLimit} others`;
        }

        chatMembersHeader.innerHTML = `<span style="opacity: 0.8; font-weight: 400;">${displayText || 'No members'}</span>`;

        if (modalMemberList) {
            modalMemberList.innerHTML = '';
            (members || []).forEach(member => {
                const initials = (member.name || member.username || '??').split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
                const item = document.createElement('div');
                item.className = 'chat-item';
                item.style.cursor = 'default';
                item.style.marginBottom = '0.5rem';
                item.innerHTML = `
                    <div class="avatar" style="width: 35px; height: 35px; font-size: 0.8rem;">${initials}</div>
                    <div class="chat-info">
                        <h4 style="font-size: 0.9rem;">${member.name || member.username || 'Unknown'}</h4>
                        <p style="font-size: 0.75rem;">${member.role || 'Member'}</p>
                    </div>
                `;
                modalMemberList.appendChild(item);
            });
            if (members.length === 0) {
                modalMemberList.innerHTML = '<div style="padding: 1rem; text-align: center; color: var(--text-muted);">No members found.</div>';
            }
        }

        if (memberCountBadge) {
            memberCountBadge.textContent = `${(members || []).length} Members`;
            memberCountBadge.style.display = 'block';
        }
    };

    const loadMessages = async (chatId) => {
        if (!msgsContainer) return;

        try {
            const result = await apiCall(`chat/get-messages/${chatId}`);
            const messages = Array.isArray(result) ? result : (result.chatHistory || result.messages || result.data || []);
            renderMessages(messages);
        } catch (err) {
            msgsContainer.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 2rem;">No messages yet. Start the conversation!</div>';
        }
    };

    const renderMessages = (messages) => {
        if (!msgsContainer) return;
        msgsContainer.innerHTML = '';

        const user = JSON.parse(localStorage.getItem('payout_fin_user') || '{}');
        const currentUserId = user.id;

        (messages || []).forEach(msg => {
            const isSent = msg.sender_id === currentUserId;
            const msgEl = document.createElement('div');
            msgEl.className = `message ${isSent ? 'sent' : 'received'}`;
            msgEl.innerHTML = `
                ${msg.content || msg.text || ''}
                <div class="message-meta">${isSent ? 'You' : (msg.username || msg.name || 'User')} • ${msg.created_at ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</div>
            `;
            msgsContainer.appendChild(msgEl);
        });

        msgsContainer.scrollTop = msgsContainer.scrollHeight;
    };

    const handleSendMessage = async () => {
        if (!messageInput || !messageInput.value.trim()) return;
        const chatId = currentChatIdInput ? currentChatIdInput.value : null;
        const user = JSON.parse(localStorage.getItem('payout_fin_user') || '{}');
        const senderId = user.id;

        if (!chatId || !senderId) {
            alert('Selection error. Please re-select the chat.');
            return;
        }

        try {
            await apiCall('chat/send-message', 'POST', {
                chat_id: chatId,
                sender_id: senderId,
                content: messageInput.value.trim()
            });
            messageInput.value = '';
            loadMessages(chatId);
        } catch (err) {
            console.error('Failed to send message:', err);
        }
    };

    if (sendBtn) {
        sendBtn.addEventListener('click', handleSendMessage);
    }
    if (messageInput) {
        messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleSendMessage();
        });
    }

    const loadUserProfile = async () => {
        if (!token) return;
        try {
            const response = await apiCall('auth/me');
            if (response.user) {
                localStorage.setItem('payout_fin_user', JSON.stringify(response.user));
                const usernameEl = document.querySelector('.username');
                if (usernameEl) usernameEl.textContent = response.user.name;
                const avatarEl = document.querySelector('footer .avatar');
                if (avatarEl) avatarEl.textContent = response.user.name[0].toUpperCase();
            }
        } catch (err) {
            console.error('Failed to load user profile:', err);
        }
    };

    const connectSocket = () => {

        const socket = io("http://localhost:3000");
        console.log(socket);
    
        socket.on("connect", () => {
            console.log("Connected:", socket.id);
        });
    }

    // Initialize sidebar
    loadChats();
    loadUserProfile();

    // connect to your server
    connectSocket();

});
