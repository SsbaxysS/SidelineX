import { useState } from 'react';
import { X, Crown, UserMinus, UserPlus, Edit2, LogOut, Pin, Search, Check } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useChatStore, Chat } from '../store/chatStore';
import { useNavigate } from 'react-router-dom';

interface Props {
    chat: Chat;
    isOpen: boolean;
    onClose: () => void;
}

export function GroupInfoPanel({ chat, isOpen, onClose }: Props) {
    const { user } = useAuthStore();
    const { users, updateGroupInfo, addMember, removeMember, leaveGroup, messages } = useChatStore();
    const navigate = useNavigate();

    const [isEditing, setIsEditing] = useState(false);
    const [newName, setNewName] = useState(chat.groupName || '');
    const [showAddMember, setShowAddMember] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    if (!isOpen || !user) return null;

    const isAdmin = chat.admins?.[user.uid] || false;
    const memberIds = Object.keys(chat.participants || {});
    const pinnedMsgs = (chat.pinnedMessages || []).map(id => messages.find(m => m.id === id)).filter(Boolean);

    const handleSaveName = async () => {
        if (newName.trim() && newName.trim() !== chat.groupName) {
            await updateGroupInfo(chat.id, { groupName: newName.trim() });
        }
        setIsEditing(false);
    };

    const handleLeave = async () => {
        await leaveGroup(chat.id, user.uid);
        onClose();
        navigate('/');
    };

    const nonMembers = Object.values(users).filter(
        u => u.uid !== user.uid && !chat.participants[u.uid] && u.displayName?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-end" onClick={onClose}>
            <div className="w-full max-w-sm bg-sideline-darker h-full overflow-y-auto border-l border-white/10 shadow-2xl" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 sticky top-0 bg-sideline-darker/90 backdrop-blur-xl z-10">
                    <h2 className="text-lg font-semibold text-white">Group Info</h2>
                    <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 text-sideline-text-muted">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Group Avatar & Name */}
                <div className="flex flex-col items-center py-6 px-6">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-sideline-primary to-indigo-500 flex items-center justify-center text-3xl text-white font-bold mb-4 shadow-lg">
                        {(chat.groupName || 'G').charAt(0).toUpperCase()}
                    </div>

                    {isEditing ? (
                        <div className="flex items-center gap-2 w-full">
                            <input
                                value={newName}
                                onChange={e => setNewName(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleSaveName()}
                                className="flex-1 bg-sideline-gray/50 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:ring-2 focus:ring-sideline-primary/50 focus:outline-none"
                                autoFocus
                            />
                            <button onClick={handleSaveName} className="p-2 bg-sideline-primary rounded-xl text-white">
                                <Check className="w-4 h-4" />
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <h3 className="text-xl font-bold text-white">{chat.groupName}</h3>
                            {isAdmin && (
                                <button onClick={() => { setIsEditing(true); setNewName(chat.groupName || ''); }} className="p-1 text-sideline-text-muted hover:text-white rounded">
                                    <Edit2 className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    )}
                    <p className="text-xs text-sideline-text-muted mt-1">{memberIds.length} members</p>
                </div>

                {/* Pinned Messages */}
                {pinnedMsgs.length > 0 && (
                    <div className="px-6 pb-4">
                        <h4 className="text-xs font-semibold text-sideline-text-muted uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <Pin className="w-3.5 h-3.5" /> Pinned Messages
                        </h4>
                        <div className="space-y-2">
                            {pinnedMsgs.map(msg => msg && (
                                <div key={msg.id} className="bg-sideline-gray/30 border border-white/5 rounded-lg px-3 py-2 text-sm text-white/80 truncate">
                                    {msg.text || 'Attachment'}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Members */}
                <div className="px-6 pb-4">
                    <div className="flex items-center justify-between mb-3">
                        <h4 className="text-xs font-semibold text-sideline-text-muted uppercase tracking-wider">Members</h4>
                        {isAdmin && (
                            <button onClick={() => setShowAddMember(!showAddMember)} className="p-1.5 rounded-full hover:bg-white/10 text-sideline-primary">
                                <UserPlus className="w-4 h-4" />
                            </button>
                        )}
                    </div>

                    {/* Add member search */}
                    {showAddMember && (
                        <div className="mb-3">
                            <div className="relative mb-2">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-sideline-text-muted" />
                                <input
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    placeholder="Search users to add..."
                                    className="w-full bg-sideline-gray/50 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-white text-xs placeholder-sideline-text-muted focus:outline-none focus:ring-1 focus:ring-sideline-primary/50"
                                />
                            </div>
                            {nonMembers.slice(0, 5).map(u => (
                                <div
                                    key={u.uid}
                                    onClick={async () => { await addMember(chat.id, u.uid); }}
                                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer hover:bg-white/5 transition-colors"
                                >
                                    <div className="w-7 h-7 rounded-full bg-sideline-light-gray text-sideline-text flex items-center justify-center text-xs font-medium">
                                        {(u.displayName || 'U').charAt(0).toUpperCase()}
                                    </div>
                                    <span className="text-xs text-white/80 flex-1 truncate">{u.displayName}</span>
                                    <UserPlus className="w-3.5 h-3.5 text-sideline-primary" />
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Member list */}
                    <div className="space-y-1">
                        {memberIds.map(uid => {
                            const member = users[uid];
                            const memberIsAdmin = chat.admins?.[uid] || false;
                            const isMe = uid === user.uid;

                            return (
                                <div key={uid} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors group">
                                    <div className="relative shrink-0">
                                        <div className="w-9 h-9 rounded-full overflow-hidden bg-sideline-light-gray text-sideline-text flex items-center justify-center text-sm font-medium">
                                            {member?.photoURL ? (
                                                <img src={member.photoURL} alt={member.displayName} className="w-full h-full object-cover" />
                                            ) : (
                                                <span>{(member?.displayName || 'U').charAt(0).toUpperCase()}</span>
                                            )}
                                        </div>
                                        {member?.status === 'online' && (
                                            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-sideline-darker rounded-full"></div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-sm text-white/90 font-medium truncate">{member?.displayName || 'Unknown'}{isMe ? ' (You)' : ''}</span>
                                            {memberIsAdmin && <Crown className="w-3.5 h-3.5 text-yellow-500 shrink-0" />}
                                        </div>
                                        <p className="text-[10px] text-sideline-text-muted">{member?.status === 'online' ? 'Online' : 'Offline'}</p>
                                    </div>
                                    {isAdmin && !isMe && (
                                        <button
                                            onClick={() => removeMember(chat.id, uid)}
                                            className="hidden group-hover:block p-1.5 text-sideline-text-muted hover:text-red-400 rounded-full hover:bg-white/10"
                                            title="Remove member"
                                        >
                                            <UserMinus className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Leave Group */}
                <div className="px-6 py-4 border-t border-white/5">
                    <button
                        onClick={handleLeave}
                        className="w-full py-2.5 rounded-xl text-red-400 hover:bg-red-400/10 text-sm font-medium transition-colors flex items-center justify-center gap-2"
                    >
                        <LogOut className="w-4 h-4" />
                        Leave Group
                    </button>
                </div>
            </div>
        </div>
    );
}
