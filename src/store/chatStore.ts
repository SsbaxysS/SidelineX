import { create } from 'zustand';
import { db } from '../firebase';
import { ref, onValue, push, set as setFirebase, serverTimestamp, update, remove } from 'firebase/database';

export interface Message {
    id: string;
    text: string;
    senderId: string;
    timestamp: number;
    status: 'sent' | 'delivered' | 'read';
    editedAt?: number;
    isDeleted?: boolean;
    replyToId?: string;
    attachmentUrl?: string;
    voiceUrl?: string;
    reactions?: Record<string, string[]>; // emoji: [userId, ...]
}

export interface ActiveCallData {
    callId: string;
    callerId: string;
    type: 'video' | 'audio';
    status: 'ringing' | 'accepted' | 'ended';
    timestamp: number;
}

export interface Chat {
    id: string;
    participants: Record<string, boolean>; // userId: true
    lastMessage?: string;
    lastMessageTime?: number;
    unreadCount?: Record<string, number>; // userId: count
    activeCall?: ActiveCallData;
    typing?: Record<string, number>; // userId: timestamp
    // Group chat fields
    isGroup?: boolean;
    groupName?: string;
    groupIcon?: string | null;
    admins?: Record<string, boolean>; // userId: true
    createdBy?: string;
    pinnedMessages?: string[]; // message IDs
}

export interface UserProfile {
    uid: string;
    displayName: string;
    email: string;
    photoURL: string | null;
    bannerURL?: string | null;
    bio?: string;
    status: string;
    lastSeen?: number;
    followers?: Record<string, boolean>;
    following?: Record<string, boolean>;
}

interface ChatState {
    chats: Chat[];
    activeChatId: string | null;
    messages: Message[];
    users: Record<string, UserProfile>;
    setActiveChat: (chatId: string | null) => void;
    sendMessage: (chatId: string, text: string, senderId: string, replyToId?: string, attachmentUrl?: string) => Promise<void>;
    startChatWithUser: (currentUserId: string, targetUserId: string) => Promise<string>;
    initListeners: (currentUserId: string) => () => void;

    // Profile
    updateUserProfile: (uid: string, updates: Partial<Pick<UserProfile, 'displayName' | 'bio' | 'photoURL' | 'bannerURL'>>) => Promise<void>;
    followUser: (currentUserId: string, targetUserId: string) => Promise<void>;
    unfollowUser: (currentUserId: string, targetUserId: string) => Promise<void>;

    // Call functionality
    startCall: (chatId: string, type: 'video' | 'audio', callerId: string) => Promise<void>;
    acceptCall: (chatId: string) => Promise<void>;
    rejectCall: (chatId: string) => Promise<void>;
    endCall: (chatId: string) => Promise<void>;

    // Advanced features
    markMessagesAsRead: (chatId: string, currentUserId: string) => Promise<void>;
    setTyping: (chatId: string, currentUserId: string, isTyping: boolean) => Promise<void>;
    editMessage: (chatId: string, messageId: string, newText: string) => Promise<void>;
    deleteMessage: (chatId: string, messageId: string) => Promise<void>;

    // Reactions & Forward
    addReaction: (chatId: string, messageId: string, emoji: string, userId: string) => Promise<void>;
    removeReaction: (chatId: string, messageId: string, emoji: string, userId: string) => Promise<void>;
    forwardMessage: (fromChatId: string, messageId: string, toChatId: string, senderId: string) => Promise<void>;

    // Group chat
    createGroupChat: (currentUserId: string, memberIds: string[], groupName: string) => Promise<string>;
    updateGroupInfo: (chatId: string, updates: { groupName?: string; groupIcon?: string | null }) => Promise<void>;
    pinMessage: (chatId: string, messageId: string) => Promise<void>;
    unpinMessage: (chatId: string, messageId: string) => Promise<void>;
    addMember: (chatId: string, userId: string) => Promise<void>;
    removeMember: (chatId: string, userId: string) => Promise<void>;
    leaveGroup: (chatId: string, currentUserId: string) => Promise<void>;
}

export const useChatStore = create<ChatState>((set, get) => ({
    chats: [],
    activeChatId: null,
    messages: [],
    users: {},

    setActiveChat: (chatId) => {
        set({ activeChatId: chatId });
        // NOTE: we will call markMessagesAsRead separately in the component when chat is active
    },

    sendMessage: async (chatId, text, senderId, replyToId, attachmentUrl) => {
        const messagesRef = ref(db, `messages/${chatId}`);
        const newMessageRef = push(messagesRef);

        const messageData: Partial<Message> = {
            text,
            senderId,
            timestamp: serverTimestamp() as any, // Firebase placeholder
            status: 'sent'
        };

        if (replyToId) messageData.replyToId = replyToId;
        if (attachmentUrl) messageData.attachmentUrl = attachmentUrl;

        await setFirebase(ref(db, `messages/${chatId}/${newMessageRef.key}`), messageData);

        // Update chat metadata
        const chatRef = ref(db, `chats/${chatId}`);
        await update(chatRef, {
            lastMessage: text || (attachmentUrl ? 'Attachment' : ''),
            lastMessageTime: serverTimestamp()
        });
    },

    startChatWithUser: async (currentUserId: string, targetUserId: string) => {
        // Check if chat already exists
        const state = get();
        const existingChat = state.chats.find(chat =>
            chat.participants[targetUserId] && chat.participants[currentUserId]
        );

        if (existingChat) {
            return existingChat.id;
        }

        // Create new chat
        const chatsRef = ref(db, 'chats');
        const newChatRef = push(chatsRef);

        const participants = {
            [currentUserId]: true,
            [targetUserId]: true
        };

        await setFirebase(ref(db, `chats/${newChatRef.key}`), {
            participants,
            createdAt: serverTimestamp()
        });

        return newChatRef.key as string;
    },

    initListeners: (currentUserId: string) => {
        // 1. Listen to all users (for development simplicity, in prod would paginate/search)
        const usersRef = ref(db, 'users');
        const usersUnsub = onValue(usersRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const parsedUsers: Record<string, UserProfile> = {};
                Object.keys(data).forEach(uid => {
                    parsedUsers[uid] = { uid, ...data[uid] };
                });
                set({ users: parsedUsers });
            }
        });

        // 2. Listen to user's chats
        const chatsRef = ref(db, 'chats');
        const chatsUnsub = onValue(chatsRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const userChats: Chat[] = [];
                Object.keys(data).forEach(chatId => {
                    const chat = data[chatId];
                    if (chat.participants && chat.participants[currentUserId]) {
                        userChats.push({ id: chatId, ...chat });
                    }
                });
                // Sort by last message time
                userChats.sort((a, b) => (b.lastMessageTime || 0) - (a.lastMessageTime || 0));
                set({ chats: userChats });
            } else {
                set({ chats: [] });
            }
        });

        // 3. Listen to active chat messages dynamically
        let messagesUnsub = () => { };

        // Create a subscriber pattern within the store to update messages when activeChatId changes
        const unsubSubscribe = useChatStore.subscribe((state, prevState) => {
            if (state.activeChatId !== prevState.activeChatId) {
                // Unsub from old messages
                messagesUnsub();

                if (state.activeChatId) {
                    const messagesRef = ref(db, `messages/${state.activeChatId}`);
                    messagesUnsub = onValue(messagesRef, (snapshot) => {
                        const data = snapshot.val();
                        if (data) {
                            const chatMessages: Message[] = Object.keys(data).map(msgId => ({
                                id: msgId,
                                ...data[msgId]
                            }));
                            set({ messages: chatMessages });
                        } else {
                            set({ messages: [] });
                        }
                    });
                } else {
                    set({ messages: [] });
                }
            }
        });

        // Initial check if activeChatId is already set
        const initialState = get();
        if (initialState.activeChatId) {
            const messagesRef = ref(db, `messages/${initialState.activeChatId}`);
            messagesUnsub = onValue(messagesRef, (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    const chatMessages: Message[] = Object.keys(data).map(msgId => ({
                        id: msgId,
                        ...data[msgId]
                    }));
                    set({ messages: chatMessages });
                } else {
                    set({ messages: [] });
                }
            });
        }

        return () => {
            usersUnsub();
            chatsUnsub();
            messagesUnsub();
            unsubSubscribe();
        };
    },

    startCall: async (chatId, type, callerId) => {
        const callId = Math.random().toString(36).substring(7);
        const callData: ActiveCallData = {
            callId,
            callerId,
            type,
            status: 'ringing',
            timestamp: Date.now()
        };
        await setFirebase(ref(db, `chats/${chatId}/activeCall`), callData);
    },

    acceptCall: async (chatId) => {
        await update(ref(db, `chats/${chatId}/activeCall`), {
            status: 'accepted'
        });
    },

    rejectCall: async (chatId) => {
        await remove(ref(db, `chats/${chatId}/activeCall`));
    },

    endCall: async (chatId) => {
        await remove(ref(db, `chats/${chatId}/activeCall`));
    },

    markMessagesAsRead: async (chatId, currentUserId) => {
        const state = get();
        const unreadMessages = state.messages.filter(m => m.senderId !== currentUserId && m.status !== 'read');

        if (unreadMessages.length > 0) {
            const updates: Record<string, any> = {};
            unreadMessages.forEach(msg => {
                updates[`messages/${chatId}/${msg.id}/status`] = 'read';
            });
            await update(ref(db), updates);
        }

        // Also reset chat unread count if it exists
        // await setFirebase(ref(db, `chats/${chatId}/unreadCount/${currentUserId}`), 0);
    },

    setTyping: async (chatId, currentUserId, isTyping) => {
        const typingRef = ref(db, `chats/${chatId}/typing/${currentUserId}`);
        if (isTyping) {
            await setFirebase(typingRef, serverTimestamp());
        } else {
            await remove(typingRef);
        }
    },

    editMessage: async (chatId, messageId, newText) => {
        await update(ref(db, `messages/${chatId}/${messageId}`), {
            text: newText,
            editedAt: serverTimestamp()
        });
    },

    deleteMessage: async (chatId, messageId) => {
        await update(ref(db, `messages/${chatId}/${messageId}`), {
            text: 'This message was deleted',
            isDeleted: true,
            attachmentUrl: null
        });
    },

    // ──────────── Reactions & Forward ────────────

    addReaction: async (chatId, messageId, emoji, userId) => {
        const state = get();
        const msg = state.messages.find(m => m.id === messageId);
        const currentReactions = msg?.reactions || {};
        const emojiUsers = currentReactions[emoji] || [];
        if (!emojiUsers.includes(userId)) {
            const updated = { ...currentReactions, [emoji]: [...emojiUsers, userId] };
            await update(ref(db, `messages/${chatId}/${messageId}`), { reactions: updated });
        }
    },

    removeReaction: async (chatId, messageId, emoji, userId) => {
        const state = get();
        const msg = state.messages.find(m => m.id === messageId);
        const currentReactions = msg?.reactions || {};
        const emojiUsers = (currentReactions[emoji] || []).filter(id => id !== userId);
        const updated = { ...currentReactions };
        if (emojiUsers.length === 0) {
            delete updated[emoji];
        } else {
            updated[emoji] = emojiUsers;
        }
        await update(ref(db, `messages/${chatId}/${messageId}`), { reactions: Object.keys(updated).length > 0 ? updated : null });
    },

    forwardMessage: async (_fromChatId, messageId, toChatId, senderId) => {
        const state = get();
        const msg = state.messages.find(m => m.id === messageId);
        if (!msg) return;

        const messagesRef = ref(db, `messages/${toChatId}`);
        const newMsgRef = push(messagesRef);
        await setFirebase(ref(db, `messages/${toChatId}/${newMsgRef.key}`), {
            text: msg.text ? `↪ Forwarded: ${msg.text}` : '',
            senderId,
            timestamp: serverTimestamp(),
            status: 'sent',
            attachmentUrl: msg.attachmentUrl || null
        });
        await update(ref(db, `chats/${toChatId}`), {
            lastMessage: msg.text ? `↪ ${msg.text}` : 'Forwarded attachment',
            lastMessageTime: serverTimestamp()
        });
    },

    // ──────────── Group Chat ────────────

    createGroupChat: async (currentUserId, memberIds, groupName) => {
        const chatsRef = ref(db, 'chats');
        const newChatRef = push(chatsRef);

        const participants: Record<string, boolean> = { [currentUserId]: true };
        memberIds.forEach(id => { participants[id] = true; });

        const admins: Record<string, boolean> = { [currentUserId]: true };

        await setFirebase(ref(db, `chats/${newChatRef.key}`), {
            participants,
            isGroup: true,
            groupName,
            groupIcon: null,
            admins,
            createdBy: currentUserId,
            pinnedMessages: [],
            createdAt: serverTimestamp()
        });

        return newChatRef.key as string;
    },

    updateGroupInfo: async (chatId, updates) => {
        const payload: Record<string, any> = {};
        if (updates.groupName !== undefined) payload.groupName = updates.groupName;
        if (updates.groupIcon !== undefined) payload.groupIcon = updates.groupIcon;
        await update(ref(db, `chats/${chatId}`), payload);
    },

    pinMessage: async (chatId, messageId) => {
        const state = get();
        const chat = state.chats.find(c => c.id === chatId);
        const pins = chat?.pinnedMessages || [];
        if (!pins.includes(messageId)) {
            await update(ref(db, `chats/${chatId}`), {
                pinnedMessages: [...pins, messageId]
            });
        }
    },

    unpinMessage: async (chatId, messageId) => {
        const state = get();
        const chat = state.chats.find(c => c.id === chatId);
        const pins = (chat?.pinnedMessages || []).filter(id => id !== messageId);
        await update(ref(db, `chats/${chatId}`), { pinnedMessages: pins });
    },

    addMember: async (chatId, userId) => {
        await setFirebase(ref(db, `chats/${chatId}/participants/${userId}`), true);
    },

    removeMember: async (chatId, userId) => {
        await remove(ref(db, `chats/${chatId}/participants/${userId}`));
    },

    leaveGroup: async (chatId, currentUserId) => {
        await remove(ref(db, `chats/${chatId}/participants/${currentUserId}`));
        const state = get();
        if (state.activeChatId === chatId) {
            set({ activeChatId: null, messages: [] });
        }
    },

    // ──────────── Profile ────────────

    updateUserProfile: async (uid, updates) => {
        await update(ref(db, `users/${uid}`), updates);
    },

    followUser: async (currentUserId, targetUserId) => {
        const updates: Record<string, any> = {};
        updates[`users/${currentUserId}/following/${targetUserId}`] = true;
        updates[`users/${targetUserId}/followers/${currentUserId}`] = true;
        await update(ref(db), updates);
    },

    unfollowUser: async (currentUserId, targetUserId) => {
        const updates: Record<string, any> = {};
        updates[`users/${currentUserId}/following/${targetUserId}`] = null;
        updates[`users/${targetUserId}/followers/${currentUserId}`] = null;
        await update(ref(db), updates);
    }
}));
