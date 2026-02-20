import { useState } from 'react';
import { X, Server, Hash } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useServerStore } from '../store/serverStore';

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export function CreateServerModal({ isOpen, onClose }: Props) {
    const { user } = useAuthStore();
    const { createServer, setActiveServer, joinByInvite } = useServerStore();

    const [tab, setTab] = useState<'create' | 'join'>('create');
    const [serverName, setServerName] = useState('');
    const [inviteCode, setInviteCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    if (!isOpen || !user) return null;

    const handleCreate = async () => {
        if (!serverName.trim()) return;
        setLoading(true);
        setError('');
        try {
            const serverId = await createServer(serverName.trim(), user.uid);
            setActiveServer(serverId);
            setServerName('');
            onClose();
        } catch (err) {
            setError('Failed to create server');
        } finally {
            setLoading(false);
        }
    };

    const handleJoin = async () => {
        if (!inviteCode.trim()) return;
        setLoading(true);
        setError('');
        try {
            const serverId = await joinByInvite(inviteCode.trim(), user.uid);
            if (serverId) {
                setActiveServer(serverId);
                setInviteCode('');
                onClose();
            } else {
                setError('Invalid invite code');
            }
        } catch (err) {
            setError('Failed to join server');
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
                        <Server className="w-5 h-5 text-sideline-primary" />
                        <h2 className="text-lg font-semibold text-white">Add Server</h2>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 text-sideline-text-muted">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-white/5">
                    <button
                        onClick={() => { setTab('create'); setError(''); }}
                        className={`flex-1 py-3 text-sm font-medium transition-colors ${tab === 'create' ? 'text-sideline-primary border-b-2 border-sideline-primary' : 'text-sideline-text-muted hover:text-white'}`}
                    >
                        Create Server
                    </button>
                    <button
                        onClick={() => { setTab('join'); setError(''); }}
                        className={`flex-1 py-3 text-sm font-medium transition-colors ${tab === 'join' ? 'text-sideline-primary border-b-2 border-sideline-primary' : 'text-sideline-text-muted hover:text-white'}`}
                    >
                        Join Server
                    </button>
                </div>

                {/* Content */}
                <div className="p-6">
                    {tab === 'create' ? (
                        <div className="space-y-4">
                            <div className="w-20 h-20 rounded-2xl bg-sideline-gray/50 border-2 border-dashed border-white/10 mx-auto flex items-center justify-center">
                                <Hash className="w-8 h-8 text-sideline-text-muted" />
                            </div>
                            <input
                                value={serverName}
                                onChange={e => setServerName(e.target.value)}
                                placeholder="Server name..."
                                className="w-full bg-sideline-gray/50 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-sideline-text-muted focus:ring-2 focus:ring-sideline-primary/50 focus:outline-none text-sm"
                                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                            />
                            <p className="text-xs text-sideline-text-muted">A #general channel will be created automatically.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <p className="text-sm text-sideline-text-muted text-center">Enter an invite code to join an existing server.</p>
                            <input
                                value={inviteCode}
                                onChange={e => setInviteCode(e.target.value)}
                                placeholder="Invite code..."
                                className="w-full bg-sideline-gray/50 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-sideline-text-muted focus:ring-2 focus:ring-sideline-primary/50 focus:outline-none text-sm"
                                onKeyDown={e => e.key === 'Enter' && handleJoin()}
                            />
                        </div>
                    )}

                    {error && <p className="text-red-400 text-xs mt-2 text-center">{error}</p>}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-white/5 flex justify-end">
                    <button
                        onClick={tab === 'create' ? handleCreate : handleJoin}
                        disabled={loading || (tab === 'create' ? !serverName.trim() : !inviteCode.trim())}
                        className="px-6 py-2 bg-sideline-primary hover:bg-sideline-primary-hover text-white text-sm font-medium rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md shadow-sideline-primary/20"
                    >
                        {loading ? 'Loading...' : tab === 'create' ? 'Create' : 'Join'}
                    </button>
                </div>
            </div>
        </div>
    );
}
