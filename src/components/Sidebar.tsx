import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Search, Settings, Plus, LogOut, Users } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useNotificationStore } from '../store/notificationStore';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { CreateGroupModal } from './CreateGroupModal';
import { ProfileEditor } from './ProfileEditor';
import { SettingsPage } from './SettingsPage';

export function Sidebar() {
    const { user } = useAuthStore();
    const { chats, users, initListeners } = useChatStore();
    const { addToast } = useNotificationStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [showCreateGroup, setShowCreateGroup] = useState(false);
    const [showProfileEditor, setShowProfileEditor] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (user?.uid) {
            const unsub = initListeners(user.uid);
            return () => unsub();
        }
    }, [user?.uid, initListeners]);

    const chatPreviews = chats.map(chat => {
        if (chat.isGroup) {
            const memberCount = Object.keys(chat.participants || {}).length;
            const typingUid = Object.keys(chat.typing || {}).find(id => id !== user?.uid);
            const typingUser = typingUid ? users[typingUid] : null;
            return {
                id: chat.id,
                name: chat.groupName || 'Group',
                photoURL: chat.groupIcon || null,
                lastMessage: chat.lastMessage || 'No messages yet',
                time: chat.lastMessageTime ? new Date(chat.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
                unread: chat.unreadCount?.[user?.uid || ''] || 0,
                isOnline: false,
                isGroup: true,
                memberCount,
                typing: typingUser ? `${typingUser.displayName} is typing...` : undefined
            };
        }

        const otherUserId = Object.keys(chat.participants || {}).find(id => id !== user?.uid);
        const otherUser = otherUserId ? users[otherUserId] : null;
        return {
            id: chat.id,
            name: otherUser?.displayName || 'Unknown User',
            photoURL: otherUser?.photoURL,
            lastMessage: chat.lastMessage || 'Start a conversation',
            time: chat.lastMessageTime ? new Date(chat.lastMessageTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
            unread: chat.unreadCount?.[user?.uid || ''] || 0,
            isOnline: otherUser?.status === 'online',
            isGroup: false,
            memberCount: 0,
            typing: otherUserId && chat.typing?.[otherUserId] ? 'typing...' : undefined
        };
    }).filter(preview =>
        preview.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        preview.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleStartChat = async (targetUserId: string) => {
        if (!user) return;
        const chatId = await useChatStore.getState().startChatWithUser(user.uid, targetUserId);
        setSearchQuery('');
        navigate(`/chat/${chatId}`);
    };

    const handleLogout = async () => {
        await signOut(auth);
        navigate('/login');
    };

    return (
        <aside className="w-80 flex-shrink-0 flex flex-col bg-sideline-darker border-r border-white/5 relative z-20 shadow-[4px_0_24px_-10px_rgba(0,0,0,0.5)]">
            {/* Header */}
            <div className="h-16 flex items-center justify-between px-4 border-b border-white/5 bg-sideline-darker/80 backdrop-blur-md sticky top-0 z-10">
                <div className="flex items-center gap-3 cursor-pointer" onClick={() => setShowProfileEditor(true)}>
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-sideline-primary to-indigo-500 p-[2px]">
                        <div className="w-full h-full rounded-full bg-sideline-darker border-2 border-sideline-darker overflow-hidden">
                            {user?.photoURL ? (
                                <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-sideline-gray text-sideline-text-muted font-medium text-sm">
                                    {user?.displayName?.charAt(0) || user?.email?.charAt(0)}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex flex-col">
                        <span className="text-sm font-semibold text-white/90 truncate max-w-[120px]">
                            {user?.displayName || 'Unknown User'}
                        </span>
                        <span className="text-[10px] text-sideline-text-muted font-medium uppercase tracking-wider">
                            Online
                        </span>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <button onClick={handleLogout} className="p-2 rounded-full hover:bg-white/5 text-sideline-text-muted hover:text-red-400 transition-colors" title="Log out">
                        <LogOut className="w-5 h-5" />
                    </button>
                    <button onClick={() => setShowSettings(true)} className="p-2 rounded-full hover:bg-white/5 text-sideline-text-muted hover:text-white transition-colors" title="Settings">
                        <Settings className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Search Bar */}
            <div className="p-4">
                <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-4 w-4 text-sideline-text-muted group-focus-within:text-sideline-primary transition-colors" />
                    </div>
                    <input
                        type="text"
                        className="block w-full pl-10 pr-3 py-2 border-none rounded-xl bg-sideline-gray/50 text-sm text-white placeholder-sideline-text-muted focus:ring-2 focus:ring-sideline-primary/50 focus:bg-sideline-gray transition-all shadow-inner"
                        placeholder="Search messages or users..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {/* Quick Filters */}
            <div className="px-4 pb-2 flex gap-2 overflow-x-auto no-scrollbar">
                <button onClick={() => addToast({ title: 'Filters', body: 'Chat filters coming soon.', type: 'system' })} className="px-3 py-1.5 rounded-full bg-sideline-primary/10 text-sideline-primary text-xs font-semibold whitespace-nowrap hover:bg-sideline-primary/20 transition-colors">
                    All Chats
                </button>
                <button onClick={() => addToast({ title: 'Filters', body: 'Unread filter coming soon.', type: 'system' })} className="px-3 py-1.5 rounded-full bg-white/5 text-sideline-text-muted text-xs font-medium whitespace-nowrap hover:bg-white/10 hover:text-white transition-colors">
                    Unread
                </button>
                <button onClick={() => addToast({ title: 'Filters', body: 'Groups filter coming soon.', type: 'system' })} className="px-3 py-1.5 rounded-full bg-white/5 text-sideline-text-muted text-xs font-medium whitespace-nowrap hover:bg-white/10 hover:text-white transition-colors">
                    Groups
                </button>
                <button
                    onClick={() => navigate('/feed')}
                    className="px-3 py-1.5 rounded-full bg-white/5 text-sideline-text-muted text-xs font-medium whitespace-nowrap hover:bg-white/10 hover:text-white transition-colors"
                >
                    Feed
                </button>
            </div>

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto">
                {chatPreviews.map((chat) => (
                    <NavLink
                        key={chat.id}
                        to={`/chat/${chat.id}`}
                        className={({ isActive }) =>
                            `flex items-center gap-3 p-3 mx-2 my-1 rounded-xl cursor-pointer transition-all duration-200 group relative ${isActive
                                ? 'bg-sideline-primary/[0.15] border border-sideline-primary/20 shadow-sm'
                                : 'hover:bg-white/5 border border-transparent'
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <>
                                {/* Avatar */}
                                <div className="relative shrink-0">
                                    <div className={`w-12 h-12 rounded-full overflow-hidden flex items-center justify-center text-lg font-medium shadow-sm transition-transform group-hover:scale-105 ${isActive ? 'bg-gradient-to-br from-sideline-primary to-indigo-500 text-white' : 'bg-sideline-light-gray text-sideline-text'}`}>
                                        {chat.photoURL ? (
                                            <img src={chat.photoURL} alt={chat.name} className="w-full h-full object-cover" />
                                        ) : chat.isGroup ? (
                                            <Users className="w-5 h-5" />
                                        ) : (
                                            <span className="mt-0.5">{chat.name.charAt(0).toUpperCase()}</span>
                                        )}
                                    </div>
                                    {chat.isOnline && (
                                        <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-sideline-darker rounded-full shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>
                                    )}
                                </div>

                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-baseline mb-1">
                                        <h3 className={`font-semibold text-sm truncate pr-2 ${isActive ? 'text-white' : 'text-white/90'}`}>
                                            {chat.name}
                                        </h3>
                                        <span className={`text-xs w-14 text-right flex-shrink-0 ${chat.unread > 0 ? 'text-sideline-primary font-medium' : 'text-sideline-text-muted'}`}>
                                            {chat.time}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <p className={`text-xs truncate pr-2 ${isActive ? 'text-white/80' : 'text-sideline-text-muted'}`}>
                                            {chat.typing ? (
                                                <span className="text-sideline-primary font-medium animate-pulse">{chat.typing}</span>
                                            ) : chat.lastMessage}
                                        </p>
                                        {chat.unread > 0 && (
                                            <span className="w-5 h-5 rounded-full bg-sideline-primary text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0 shadow-[0_0_12px_rgba(99,102,241,0.5)]">
                                                {chat.unread}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {isActive && (
                                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-sideline-primary rounded-r-full" />
                                )}
                            </>
                        )}
                    </NavLink>
                ))}

                {/* Global User Search Results */}
                {searchQuery && (() => {
                    const searchResults = Object.values(users)
                        .filter(u => u.uid !== user?.uid && u.displayName?.toLowerCase().includes(searchQuery.toLowerCase()))
                        .filter(u => !chats.some(c => c.participants[u.uid]));

                    return searchResults.length > 0 ? (
                        <>
                            <div className="px-4 pt-3 pb-1">
                                <span className="text-xs text-sideline-text-muted font-semibold uppercase tracking-wider">Global Search</span>
                            </div>
                            {searchResults.map(searchedUser => (
                                <div
                                    key={searchedUser.uid}
                                    onClick={() => handleStartChat(searchedUser.uid)}
                                    className="flex items-center gap-3 p-3 mx-2 my-1 rounded-xl cursor-pointer transition-all duration-200 group hover:bg-white/5 border border-transparent"
                                >
                                    <div className="relative shrink-0">
                                        <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center text-lg font-medium shadow-sm transition-transform group-hover:scale-105 bg-sideline-light-gray text-sideline-text">
                                            {searchedUser.photoURL ? (
                                                <img src={searchedUser.photoURL} alt={searchedUser.displayName} className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="mt-0.5">{(searchedUser.displayName || 'U').charAt(0).toUpperCase()}</span>
                                            )}
                                        </div>
                                        {searchedUser.status === 'online' && (
                                            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-sideline-darker rounded-full shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-semibold text-sm truncate pr-2 text-white/90">
                                            {searchedUser.displayName || 'Unknown User'}
                                        </h3>
                                        <p className="text-xs truncate pr-2 text-sideline-primary">
                                            Click to start chat
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </>
                    ) : null;
                })()}

                {chatPreviews.length === 0 && !searchQuery && (
                    <div className="p-4 text-center text-sm text-sideline-text-muted">
                        You have no chats yet. Search for a user to start chatting!
                    </div>
                )}
            </div>

            {/* Floating Action Button */}
            <button
                onClick={() => setShowCreateGroup(true)}
                className="absolute bottom-6 right-6 w-14 h-14 bg-sideline-primary hover:bg-sideline-primary-hover rounded-full flex items-center justify-center text-white shadow-lg shadow-sideline-primary/40 transition-transform hover:scale-105 active:scale-95 z-30"
                title="New group chat"
            >
                <Plus className="w-6 h-6" />
            </button>

            <CreateGroupModal isOpen={showCreateGroup} onClose={() => setShowCreateGroup(false)} />
            <ProfileEditor isOpen={showProfileEditor} onClose={() => setShowProfileEditor(false)} />
            <SettingsPage isOpen={showSettings} onClose={() => setShowSettings(false)} />
        </aside>
    );
}
