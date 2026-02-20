import { create } from 'zustand';
import { db } from '../firebase';
import { ref, onValue, push, set as setFirebase, serverTimestamp, update, remove } from 'firebase/database';

export interface Notification {
    id: string;
    type: 'message' | 'follow' | 'like' | 'mention' | 'system';
    title: string;
    body: string;
    fromUserId?: string;
    link?: string;
    read: boolean;
    timestamp: number;
}

interface NotificationState {
    notifications: Notification[];
    unreadCount: number;
    toasts: Array<{ id: string; title: string; body: string; type: Notification['type'] }>;

    initNotificationListeners: (userId: string) => () => void;
    pushNotification: (userId: string, notification: Omit<Notification, 'id' | 'read' | 'timestamp'>) => Promise<void>;
    markAsRead: (userId: string, notificationId: string) => Promise<void>;
    markAllAsRead: (userId: string) => Promise<void>;
    clearAll: (userId: string) => Promise<void>;
    addToast: (toast: Omit<NotificationState['toasts'][0], 'id'>) => void;
    removeToast: (id: string) => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
    notifications: [],
    unreadCount: 0,
    toasts: [],

    initNotificationListeners: (userId) => {
        const notiRef = ref(db, `notifications/${userId}`);
        const unsub = onValue(notiRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const notis: Notification[] = Object.entries(data)
                    .map(([id, val]: [string, any]) => ({ id, ...val }))
                    .sort((a, b) => b.timestamp - a.timestamp);
                const unreadCount = notis.filter(n => !n.read).length;
                set({ notifications: notis, unreadCount });
            } else {
                set({ notifications: [], unreadCount: 0 });
            }
        });
        return unsub;
    },

    pushNotification: async (userId, notification) => {
        const newRef = push(ref(db, `notifications/${userId}`));
        await setFirebase(ref(db, `notifications/${userId}/${newRef.key}`), {
            ...notification,
            read: false,
            timestamp: serverTimestamp()
        });
        // Also show toast
        get().addToast({ title: notification.title, body: notification.body, type: notification.type });
    },

    markAsRead: async (userId, notificationId) => {
        await update(ref(db, `notifications/${userId}/${notificationId}`), { read: true });
    },

    markAllAsRead: async (userId) => {
        const state = get();
        const updates: Record<string, boolean> = {};
        state.notifications.forEach(n => {
            if (!n.read) updates[`notifications/${userId}/${n.id}/read`] = true;
        });
        if (Object.keys(updates).length > 0) {
            await update(ref(db), updates);
        }
    },

    clearAll: async (userId) => {
        await remove(ref(db, `notifications/${userId}`));
    },

    addToast: (toast) => {
        const id = Date.now().toString();
        set(state => ({ toasts: [...state.toasts, { ...toast, id }] }));
        setTimeout(() => get().removeToast(id), 4000);
    },

    removeToast: (id) => {
        set(state => ({ toasts: state.toasts.filter(t => t.id !== id) }));
    }
}));
