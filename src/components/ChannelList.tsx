import { useState } from 'react';
import { Hash, Volume2, Megaphone, Plus, Settings, ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useServerStore, Channel } from '../store/serverStore';
import { useNotificationStore } from '../store/notificationStore';

export function ChannelList() {
    const { user } = useAuthStore();
    const { servers, channels, categories, activeServerId, activeChannelId, setActiveChannel, createChannel, deleteChannel } = useServerStore();
    const { addToast } = useNotificationStore();

    const [showNewChannel, setShowNewChannel] = useState(false);
    const [newChannelName, setNewChannelName] = useState('');
    const [newChannelType, setNewChannelType] = useState<Channel['type']>('text');
    const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());

    const activeServer = servers.find(s => s.id === activeServerId);
    if (!activeServer || !user) return null;

    const serverChannels = channels.filter(c => c.serverId === activeServerId).sort((a, b) => a.position - b.position);
    const serverCategories = categories.filter(c => c.serverId === activeServerId).sort((a, b) => a.position - b.position);
    const isOwner = activeServer.ownerId === user.uid;

    const uncategorizedChannels = serverChannels.filter(c => !c.categoryId);
    const categorizedChannels = (catId: string) => serverChannels.filter(c => c.categoryId === catId);

    const toggleCategory = (catId: string) => {
        const next = new Set(collapsedCategories);
        if (next.has(catId)) next.delete(catId);
        else next.add(catId);
        setCollapsedCategories(next);
    };

    const handleCreateChannel = async () => {
        if (!newChannelName.trim() || !activeServerId) return;
        await createChannel(activeServerId, newChannelName.trim().toLowerCase().replace(/\s+/g, '-'), newChannelType);
        setNewChannelName('');
        setShowNewChannel(false);
    };

    const ChannelIcon = ({ type }: { type: Channel['type'] }) => {
        if (type === 'voice') return <Volume2 className="w-4 h-4 text-sideline-text-muted shrink-0" />;
        if (type === 'announcements') return <Megaphone className="w-4 h-4 text-sideline-text-muted shrink-0" />;
        return <Hash className="w-4 h-4 text-sideline-text-muted shrink-0" />;
    };

    const ChannelItem = ({ channel }: { channel: Channel }) => (
        <button
            onClick={() => setActiveChannel(channel.id)}
            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors group ${activeChannelId === channel.id
                ? 'bg-white/10 text-white'
                : 'text-sideline-text-muted hover:bg-white/5 hover:text-white/80'
                }`}
        >
            <ChannelIcon type={channel.type} />
            <span className="truncate flex-1 text-left">{channel.name}</span>
            {isOwner && (
                <button
                    onClick={(e) => { e.stopPropagation(); deleteChannel(activeServerId!, channel.id); }}
                    className="hidden group-hover:block p-0.5 text-sideline-text-muted hover:text-red-400 rounded"
                >
                    <Trash2 className="w-3 h-3" />
                </button>
            )}
        </button>
    );

    return (
        <div className="w-60 flex-shrink-0 flex flex-col bg-sideline-darker/70 border-r border-white/5">
            {/* Server Name Header */}
            <div className="h-12 flex items-center justify-between px-4 border-b border-white/5 bg-sideline-darker/80 backdrop-blur-sm shadow-sm">
                <h2 className="font-semibold text-white text-sm truncate">{activeServer.name}</h2>
                {isOwner && (
                    <button onClick={() => addToast({ title: 'Server Settings', body: 'Server settings portal coming soon.', type: 'system' })} className="p-1 text-sideline-text-muted hover:text-white rounded hover:bg-white/10">
                        <Settings className="w-4 h-4" />
                    </button>
                )}
            </div>

            {/* Channel Tree */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {/* Uncategorized channels */}
                {uncategorizedChannels.map(ch => (
                    <ChannelItem key={ch.id} channel={ch} />
                ))}

                {/* Categories with channels */}
                {serverCategories.map(cat => (
                    <div key={cat.id} className="mt-3">
                        <button
                            onClick={() => toggleCategory(cat.id)}
                            className="flex items-center gap-1 w-full text-xs font-semibold text-sideline-text-muted uppercase tracking-wider px-1 py-1 hover:text-white/80 transition-colors"
                        >
                            {collapsedCategories.has(cat.id) ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            {cat.name}
                        </button>
                        {!collapsedCategories.has(cat.id) && (
                            <div className="ml-1 space-y-0.5">
                                {categorizedChannels(cat.id).map(ch => (
                                    <ChannelItem key={ch.id} channel={ch} />
                                ))}
                            </div>
                        )}
                    </div>
                ))}

                {/* Add Channel */}
                {isOwner && (
                    <div className="mt-3">
                        {showNewChannel ? (
                            <div className="p-2 bg-sideline-gray/30 rounded-lg border border-white/5 space-y-2">
                                <input
                                    value={newChannelName}
                                    onChange={e => setNewChannelName(e.target.value)}
                                    placeholder="channel-name"
                                    className="w-full bg-sideline-gray/50 border border-white/10 rounded-lg px-3 py-1.5 text-white text-xs placeholder-sideline-text-muted focus:ring-1 focus:ring-sideline-primary/50 focus:outline-none"
                                    autoFocus
                                    onKeyDown={e => e.key === 'Enter' && handleCreateChannel()}
                                />
                                <div className="flex gap-1.5">
                                    {(['text', 'voice', 'announcements'] as const).map(t => (
                                        <button
                                            key={t}
                                            onClick={() => setNewChannelType(t)}
                                            className={`px-2 py-1 text-[10px] rounded-md font-medium transition-colors ${newChannelType === t ? 'bg-sideline-primary text-white' : 'bg-white/5 text-sideline-text-muted hover:bg-white/10'}`}
                                        >
                                            {t}
                                        </button>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={handleCreateChannel} className="flex-1 py-1 bg-sideline-primary text-white text-xs rounded-md font-medium">Create</button>
                                    <button onClick={() => setShowNewChannel(false)} className="flex-1 py-1 bg-white/5 text-sideline-text-muted text-xs rounded-md font-medium hover:bg-white/10">Cancel</button>
                                </div>
                            </div>
                        ) : (
                            <button
                                onClick={() => setShowNewChannel(true)}
                                className="flex items-center gap-1.5 text-xs text-sideline-text-muted hover:text-white px-2 py-1 transition-colors w-full"
                            >
                                <Plus className="w-3.5 h-3.5" /> Add Channel
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* User Panel at bottom */}
            <div className="h-13 flex items-center gap-2 px-3 py-2 bg-[#0b0f1a] border-t border-white/5">
                <div className="w-8 h-8 rounded-full bg-sideline-gray flex items-center justify-center text-xs font-bold text-sideline-text-muted">
                    {user?.displayName?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-white truncate">{user?.displayName}</p>
                    <p className="text-[10px] text-green-500 font-medium">Online</p>
                </div>
            </div>
        </div>
    );
}
