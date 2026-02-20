import { useState } from 'react';
import { X, Send, Search } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    messageId: string;
    chatId: string;
}

export function ForwardModal({ isOpen, onClose, messageId, chatId }: Props) {
    const { user } = useAuthStore();
    const { chats, users, forwardMessage } = useChatStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [forwarding, setForwarding] = useState(false);

    if (!isOpen || !user) return null;

    const availableChats = chats
        .filter(c => c.id !== chatId)
        .map(c => {
            if (c.isGroup) {
                return { id: c.id, name: c.groupName || 'Group', photoURL: c.groupIcon || null, isGroup: true };
            }
            const otherUid = Object.keys(c.participants).find(id => id !== user.uid);
            const otherUser = otherUid ? users[otherUid] : null;
            return { id: c.id, name: otherUser?.displayName || 'Unknown', photoURL: otherUser?.photoURL || null, isGroup: false };
        })
        .filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const handleForward = async (toChatId: string) => {
        setForwarding(true);
        try {
            await forwardMessage(chatId, messageId, toChatId, user.uid);
            onClose();
        } catch (err) {
            console.error('Forward failed:', err);
        } finally {
            setForwarding(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-sideline-darker border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                    <div className="flex items-center gap-2">
                        <Send className="w-4 h-4 text-sideline-primary" />
                        <h2 className="text-base font-semibold text-white">Forward to...</h2>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 text-sideline-text-muted">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4">
                    <div className="relative mb-3">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sideline-text-muted" />
                        <input
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            placeholder="Search chats..."
                            className="w-full bg-sideline-gray/50 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-white text-sm placeholder-sideline-text-muted focus:ring-2 focus:ring-sideline-primary/50 focus:outline-none"
                        />
                    </div>
                </div>

                <div className="max-h-64 overflow-y-auto border-t border-white/5">
                    {availableChats.length === 0 ? (
                        <p className="p-6 text-center text-sm text-sideline-text-muted">No chats found.</p>
                    ) : (
                        availableChats.map(chat => (
                            <button
                                key={chat.id}
                                onClick={() => handleForward(chat.id)}
                                disabled={forwarding}
                                className="w-full flex items-center gap-3 px-6 py-3 hover:bg-white/5 transition-colors text-left disabled:opacity-50"
                            >
                                <div className="w-10 h-10 rounded-full bg-sideline-light-gray flex items-center justify-center text-sm font-medium text-sideline-text overflow-hidden">
                                    {chat.photoURL ? (
                                        <img src={chat.photoURL} alt="" className="w-full h-full object-cover" />
                                    ) : (
                                        <span>{chat.name.charAt(0).toUpperCase()}</span>
                                    )}
                                </div>
                                <span className="text-sm text-white/90 truncate">{chat.name}</span>
                            </button>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
