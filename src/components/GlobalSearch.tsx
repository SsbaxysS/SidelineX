import { useState, useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useServerStore } from '../store/serverStore';
import { useNavigate } from 'react-router-dom';

type SearchCategory = 'all' | 'messages' | 'users' | 'servers';

export function GlobalSearch() {
    useAuthStore(); // ensure auth
    const { users, messages } = useChatStore();
    const { servers } = useServerStore();
    const navigate = useNavigate();

    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState<SearchCategory>('all');
    const inputRef = useRef<HTMLInputElement>(null);

    // Keyboard shortcut: Ctrl+K
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                setIsOpen(true);
                setTimeout(() => inputRef.current?.focus(), 100);
            }
            if (e.key === 'Escape') setIsOpen(false);
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    if (!isOpen) return null;

    const q = query.toLowerCase().trim();

    const filteredUsers = q
        ? Object.values(users).filter(u => u.displayName?.toLowerCase().includes(q)).slice(0, 5)
        : [];

    const filteredServers = q
        ? servers.filter(s => s.name.toLowerCase().includes(q)).slice(0, 5)
        : [];

    const filteredMessages = q
        ? messages.filter(m => m.text?.toLowerCase().includes(q) && !m.isDeleted).slice(0, 10)
        : [];

    const hasResults = filteredUsers.length > 0 || filteredServers.length > 0 || filteredMessages.length > 0;

    return (
        <>
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" onClick={() => setIsOpen(false)} />
            <div className="fixed top-20 left-1/2 -translate-x-1/2 w-full max-w-lg z-50">
                <div className="bg-sideline-darker border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
                    {/* Search Input */}
                    <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
                        <Search className="w-5 h-5 text-sideline-text-muted shrink-0" />
                        <input
                            ref={inputRef}
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            placeholder="Search users, servers, messages..."
                            className="flex-1 bg-transparent text-white placeholder-sideline-text-muted focus:outline-none text-sm"
                            autoFocus
                        />
                        <kbd className="px-2 py-0.5 bg-white/5 border border-white/10 rounded text-[10px] text-sideline-text-muted font-mono">ESC</kbd>
                    </div>

                    {/* Category Tabs */}
                    <div className="flex px-4 pt-2 gap-2 border-b border-white/5 pb-2">
                        {(['all', 'users', 'servers', 'messages'] as const).map(cat => (
                            <button
                                key={cat}
                                onClick={() => setCategory(cat)}
                                className={`px-3 py-1 text-xs rounded-full font-medium transition-colors ${category === cat ? 'bg-sideline-primary/20 text-sideline-primary' : 'text-sideline-text-muted hover:text-white hover:bg-white/5'
                                    }`}
                            >
                                {cat.charAt(0).toUpperCase() + cat.slice(1)}
                            </button>
                        ))}
                    </div>

                    {/* Results */}
                    <div className="max-h-80 overflow-y-auto">
                        {!q && (
                            <div className="p-8 text-center text-sm text-sideline-text-muted">
                                Type to search...
                            </div>
                        )}

                        {q && !hasResults && (
                            <div className="p-8 text-center text-sm text-sideline-text-muted">
                                No results for "{query}"
                            </div>
                        )}

                        {/* Users */}
                        {(category === 'all' || category === 'users') && filteredUsers.length > 0 && (
                            <div className="py-2">
                                <p className="px-4 py-1 text-[10px] font-semibold text-sideline-text-muted uppercase tracking-wider">Users</p>
                                {filteredUsers.map(u => (
                                    <button
                                        key={u.uid}
                                        onClick={() => { navigate(`/profile/${u.uid}`); setIsOpen(false); }}
                                        className="w-full flex items-center gap-3 px-4 py-2 hover:bg-white/5 transition-colors"
                                    >
                                        <div className="w-8 h-8 rounded-full bg-sideline-gray flex items-center justify-center text-xs font-medium overflow-hidden">
                                            {u.photoURL ? <img src={u.photoURL} alt="" className="w-full h-full object-cover" /> : u.displayName?.charAt(0).toUpperCase()}
                                        </div>
                                        <span className="text-sm text-white">{u.displayName}</span>
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Servers */}
                        {(category === 'all' || category === 'servers') && filteredServers.length > 0 && (
                            <div className="py-2">
                                <p className="px-4 py-1 text-[10px] font-semibold text-sideline-text-muted uppercase tracking-wider">Servers</p>
                                {filteredServers.map(s => (
                                    <button
                                        key={s.id}
                                        onClick={() => { setIsOpen(false); }}
                                        className="w-full flex items-center gap-3 px-4 py-2 hover:bg-white/5 transition-colors"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-sideline-gray flex items-center justify-center text-xs font-bold">
                                            {s.name.slice(0, 2).toUpperCase()}
                                        </div>
                                        <span className="text-sm text-white">{s.name}</span>
                                        <span className="text-[10px] text-sideline-text-muted ml-auto">{Object.keys(s.members || {}).length} members</span>
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Messages */}
                        {(category === 'all' || category === 'messages') && filteredMessages.length > 0 && (
                            <div className="py-2">
                                <p className="px-4 py-1 text-[10px] font-semibold text-sideline-text-muted uppercase tracking-wider">Messages</p>
                                {filteredMessages.map(m => (
                                    <div key={m.id} className="px-4 py-2 hover:bg-white/5 transition-colors">
                                        <p className="text-xs text-white truncate">{m.text}</p>
                                        <p className="text-[10px] text-sideline-text-muted mt-0.5">{new Date(m.timestamp).toLocaleDateString()}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
