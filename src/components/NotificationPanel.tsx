import { useState } from 'react';
import { Bell, CheckCheck, Trash2, X, MessageCircle, Heart, UserPlus, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useNotificationStore, Notification } from '../store/notificationStore';

export function NotificationPanel() {
    const { user } = useAuthStore();
    const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useNotificationStore();
    const [isOpen, setIsOpen] = useState(false);

    if (!user) return null;

    const getIcon = (type: Notification['type']) => {
        switch (type) {
            case 'message': return <MessageCircle className="w-4 h-4 text-blue-400" />;
            case 'follow': return <UserPlus className="w-4 h-4 text-green-400" />;
            case 'like': return <Heart className="w-4 h-4 text-pink-500" />;
            case 'mention': return <Bell className="w-4 h-4 text-yellow-400" />;
            case 'system': return <AlertCircle className="w-4 h-4 text-sideline-primary" />;
        }
    };

    const timeAgo = (ts: number) => {
        const diff = Date.now() - ts;
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return 'now';
        if (mins < 60) return `${mins}m`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h`;
        return `${Math.floor(hrs / 24)}d`;
    };

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2.5 rounded-full hover:bg-white/5 text-sideline-text-muted hover:text-white transition-all"
            >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-80 max-h-96 bg-sideline-darker border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden">
                        {/* Header */}
                        <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-white">Notifications</h3>
                            <div className="flex items-center gap-1">
                                {unreadCount > 0 && (
                                    <button onClick={() => markAllAsRead(user.uid)} className="p-1 text-sideline-text-muted hover:text-white rounded hover:bg-white/10 text-xs" title="Mark all read">
                                        <CheckCheck className="w-4 h-4" />
                                    </button>
                                )}
                                <button onClick={() => clearAll(user.uid)} className="p-1 text-sideline-text-muted hover:text-red-400 rounded hover:bg-white/10" title="Clear all">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* List */}
                        <div className="max-h-72 overflow-y-auto">
                            {notifications.length === 0 ? (
                                <div className="p-8 text-center text-sm text-sideline-text-muted">
                                    <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                                    No notifications yet
                                </div>
                            ) : (
                                notifications.map(n => (
                                    <div
                                        key={n.id}
                                        onClick={() => !n.read && markAsRead(user.uid, n.id)}
                                        className={`px-4 py-3 flex items-start gap-3 hover:bg-white/[0.03] transition-colors cursor-pointer border-b border-white/[0.03] ${!n.read ? 'bg-sideline-primary/5' : ''}`}
                                    >
                                        <div className="mt-0.5 shrink-0">{getIcon(n.type)}</div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-medium text-white">{n.title}</p>
                                            <p className="text-[11px] text-sideline-text-muted mt-0.5 truncate">{n.body}</p>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <span className="text-[10px] text-sideline-text-muted">{timeAgo(n.timestamp)}</span>
                                            {!n.read && <div className="w-2 h-2 bg-sideline-primary rounded-full" />}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

// Toast container — render at app root level
export function ToastContainer() {
    const { toasts, removeToast } = useNotificationStore();

    return (
        <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
            {toasts.map(toast => (
                <div
                    key={toast.id}
                    className="pointer-events-auto bg-sideline-darker/95 border border-white/10 rounded-xl shadow-2xl px-4 py-3 min-w-[280px] max-w-sm flex items-start gap-3 animate-slide-in backdrop-blur-xl"
                >
                    <div className="mt-0.5 shrink-0">
                        {toast.type === 'message' && <MessageCircle className="w-4 h-4 text-blue-400" />}
                        {toast.type === 'like' && <Heart className="w-4 h-4 text-pink-500" />}
                        {toast.type === 'follow' && <UserPlus className="w-4 h-4 text-green-400" />}
                        {(toast.type === 'mention' || toast.type === 'system') && <Bell className="w-4 h-4 text-sideline-primary" />}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white">{toast.title}</p>
                        <p className="text-[11px] text-sideline-text-muted truncate mt-0.5">{toast.body}</p>
                    </div>
                    <button onClick={() => removeToast(toast.id)} className="shrink-0 p-0.5 text-sideline-text-muted hover:text-white rounded-full">
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            ))}
        </div>
    );
}
