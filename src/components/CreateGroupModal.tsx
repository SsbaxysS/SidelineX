import { useState } from 'react';
import { X, Search, Users, Check } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useNavigate } from 'react-router-dom';

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export function CreateGroupModal({ isOpen, onClose }: Props) {
    const { user } = useAuthStore();
    const { users, createGroupChat } = useChatStore();
    const navigate = useNavigate();

    const [groupName, setGroupName] = useState('');
    const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);

    if (!isOpen || !user) return null;

    const availableUsers = Object.values(users).filter(
        u => u.uid !== user.uid && u.displayName?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const toggleMember = (uid: string) => {
        setSelectedMembers(prev =>
            prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
        );
    };

    const handleCreate = async () => {
        if (!groupName.trim() || selectedMembers.length === 0) return;
        setLoading(true);
        try {
            const chatId = await createGroupChat(user.uid, selectedMembers, groupName.trim());
            onClose();
            setGroupName('');
            setSelectedMembers([]);
            setSearchQuery('');
            navigate(`/chat/${chatId}`);
        } catch (err) {
            console.error('Failed to create group:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-sideline-darker border border-white/10 rounded-2xl w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                    <div className="flex items-center gap-3">
                        <Users className="w-5 h-5 text-sideline-primary" />
                        <h2 className="text-lg font-semibold text-white">New Group</h2>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 text-sideline-text-muted">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Group Name */}
                <div className="px-6 py-4">
                    <input
                        type="text"
                        value={groupName}
                        onChange={e => setGroupName(e.target.value)}
                        placeholder="Group name..."
                        className="w-full bg-sideline-gray/50 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-sideline-text-muted focus:ring-2 focus:ring-sideline-primary/50 focus:outline-none text-sm"
                    />
                </div>

                {/* Member Search */}
                <div className="px-6 pb-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sideline-text-muted" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            placeholder="Search users to add..."
                            className="w-full bg-sideline-gray/50 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-white placeholder-sideline-text-muted focus:ring-2 focus:ring-sideline-primary/50 focus:outline-none text-sm"
                        />
                    </div>
                </div>

                {/* Selected Members Chips */}
                {selectedMembers.length > 0 && (
                    <div className="px-6 pb-3 flex flex-wrap gap-2">
                        {selectedMembers.map(uid => {
                            const u = users[uid];
                            return (
                                <span
                                    key={uid}
                                    onClick={() => toggleMember(uid)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-sideline-primary/20 text-sideline-primary text-xs font-medium rounded-full cursor-pointer hover:bg-sideline-primary/30 transition-colors"
                                >
                                    {u?.displayName || 'User'}
                                    <X className="w-3 h-3" />
                                </span>
                            );
                        })}
                    </div>
                )}

                {/* User List */}
                <div className="max-h-60 overflow-y-auto border-t border-white/5">
                    {availableUsers.length === 0 ? (
                        <div className="p-6 text-center text-sm text-sideline-text-muted">No users found.</div>
                    ) : (
                        availableUsers.map(u => {
                            const isSelected = selectedMembers.includes(u.uid);
                            return (
                                <div
                                    key={u.uid}
                                    onClick={() => toggleMember(u.uid)}
                                    className={`flex items-center gap-3 px-6 py-3 cursor-pointer transition-colors ${isSelected ? 'bg-sideline-primary/10' : 'hover:bg-white/5'}`}
                                >
                                    <div className="w-10 h-10 rounded-full overflow-hidden bg-sideline-light-gray text-sideline-text flex items-center justify-center text-sm font-medium shrink-0">
                                        {u.photoURL ? (
                                            <img src={u.photoURL} alt={u.displayName} className="w-full h-full object-cover" />
                                        ) : (
                                            <span>{(u.displayName || 'U').charAt(0).toUpperCase()}</span>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-white/90 truncate">{u.displayName}</p>
                                        <p className="text-xs text-sideline-text-muted truncate">{u.email}</p>
                                    </div>
                                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${isSelected ? 'bg-sideline-primary border-sideline-primary' : 'border-white/20'}`}>
                                        {isSelected && <Check className="w-3 h-3 text-white" />}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-white/5 flex items-center justify-between">
                    <span className="text-xs text-sideline-text-muted">{selectedMembers.length} members selected</span>
                    <button
                        onClick={handleCreate}
                        disabled={!groupName.trim() || selectedMembers.length === 0 || loading}
                        className="px-6 py-2 bg-sideline-primary hover:bg-sideline-primary-hover text-white text-sm font-medium rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md shadow-sideline-primary/20"
                    >
                        {loading ? 'Creating...' : 'Create Group'}
                    </button>
                </div>
            </div>
        </div>
    );
}
