import { useState, useEffect } from 'react';
import { Plus, Compass } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useServerStore } from '../store/serverStore';
import { useNotificationStore } from '../store/notificationStore';
import { CreateServerModal } from './CreateServerModal';

export function ServerSidebar() {
    const { user } = useAuthStore();
    const { servers, activeServerId, setActiveServer, setActiveChannel, initServerListeners } = useServerStore();
    const { addToast } = useNotificationStore();
    const [showCreateServer, setShowCreateServer] = useState(false);

    useEffect(() => {
        if (user?.uid) {
            const unsub = initServerListeners(user.uid);
            return () => unsub();
        }
    }, [user?.uid, initServerListeners]);

    const handleServerClick = (serverId: string | null) => {
        setActiveServer(serverId);
        setActiveChannel(null);
    };

    return (
        <div className="w-[72px] flex-shrink-0 flex flex-col items-center py-3 gap-2 bg-[#0b0f1a] border-r border-white/5 overflow-y-auto no-scrollbar">
            {/* Home / DMs button */}
            <button
                onClick={() => handleServerClick(null)}
                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200 group relative ${activeServerId === null
                    ? 'bg-sideline-primary rounded-xl'
                    : 'bg-sideline-gray hover:bg-sideline-primary/30 hover:rounded-xl'
                    }`}
                title="Direct Messages"
            >
                <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                {activeServerId === null && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-[2px] w-1 h-8 bg-white rounded-r-full" />
                )}
            </button>

            {/* Divider */}
            <div className="w-8 h-[2px] bg-white/10 rounded-full my-1" />

            {/* Server Icons */}
            {servers.map(server => (
                <button
                    key={server.id}
                    onClick={() => handleServerClick(server.id)}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200 group relative overflow-hidden ${activeServerId === server.id
                        ? 'rounded-xl ring-2 ring-sideline-primary'
                        : 'hover:rounded-xl'
                        }`}
                    title={server.name}
                >
                    {server.iconUrl ? (
                        <img src={server.iconUrl} alt={server.name} className="w-full h-full object-cover" />
                    ) : (
                        <div className={`w-full h-full flex items-center justify-center text-sm font-bold transition-colors ${activeServerId === server.id
                            ? 'bg-sideline-primary text-white'
                            : 'bg-sideline-gray text-sideline-text-muted hover:bg-sideline-primary/30 hover:text-white'
                            }`}>
                            {server.name.slice(0, 2).toUpperCase()}
                        </div>
                    )}
                    {activeServerId === server.id && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-[2px] w-1 h-8 bg-white rounded-r-full" />
                    )}
                </button>
            ))}

            {/* Add Server */}
            <button
                onClick={() => setShowCreateServer(true)}
                className="w-12 h-12 rounded-2xl bg-sideline-gray hover:bg-green-600 text-green-500 hover:text-white flex items-center justify-center transition-all duration-200 hover:rounded-xl"
                title="Add a Server"
            >
                <Plus className="w-6 h-6" />
            </button>

            {/* Discover (placeholder) */}
            <button
                onClick={() => addToast({ title: 'Explore Servers', body: 'Server discovery coming soon.', type: 'system' })}
                className="w-12 h-12 rounded-2xl bg-sideline-gray hover:bg-green-600 text-green-500 hover:text-white flex items-center justify-center transition-all duration-200 hover:rounded-xl"
                title="Explore Servers"
            >
                <Compass className="w-5 h-5" />
            </button>

            <CreateServerModal isOpen={showCreateServer} onClose={() => setShowCreateServer(false)} />
        </div>
    );
}
