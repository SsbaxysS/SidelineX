import { Bot, Terminal, Zap, ExternalLink, Plus } from 'lucide-react';
import { useNotificationStore } from '../store/notificationStore';

const SAMPLE_BOTS = [
    { id: '1', name: 'ModerationBot', desc: 'Auto-moderation, spam filter, word blacklist', avatar: '🛡️', commands: ['/ban', '/mute', '/warn', '/filter'] },
    { id: '2', name: 'MusicBot', desc: 'Play music in voice channels', avatar: '🎵', commands: ['/play', '/skip', '/queue', '/stop'] },
    { id: '3', name: 'PollBot', desc: 'Create interactive polls and votes', avatar: '📊', commands: ['/poll', '/vote', '/results'] },
    { id: '4', name: 'WelcomeBot', desc: 'Greet new members automatically', avatar: '👋', commands: ['/welcome', '/setrules', '/setgreeting'] },
];

export function BotDirectory() {
    const { addToast } = useNotificationStore();

    return (
        <div className="flex-1 flex flex-col h-full bg-sideline-dark/50 overflow-y-auto">
            <div className="sticky top-0 z-10 bg-sideline-darker/90 backdrop-blur-xl border-b border-white/5 px-6 py-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Bot className="w-5 h-5 text-sideline-primary" />
                        <h1 className="text-lg font-bold text-white">Bot Directory</h1>
                    </div>
                    <button
                        onClick={() => addToast({ title: 'Coming Soon', body: 'Bot creation portal will be available soon.', type: 'system' })}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-sideline-primary hover:bg-sideline-primary-hover text-white text-xs font-medium rounded-lg transition-colors"
                    >
                        <Plus className="w-3.5 h-3.5" /> Create Bot
                    </button>
                </div>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                {SAMPLE_BOTS.map(bot => (
                    <div key={bot.id} className="bg-sideline-darker/60 border border-white/5 rounded-xl p-4 hover:border-white/10 transition-colors group">
                        <div className="flex items-start gap-3">
                            <div className="w-12 h-12 rounded-xl bg-sideline-gray/50 flex items-center justify-center text-2xl">
                                {bot.avatar}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-semibold text-white">{bot.name}</h3>
                                    <div className="w-2 h-2 bg-green-500 rounded-full" />
                                </div>
                                <p className="text-xs text-sideline-text-muted mt-0.5">{bot.desc}</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-3">
                            {bot.commands.map(cmd => (
                                <span key={cmd} className="px-2 py-0.5 bg-black/20 rounded text-[10px] font-mono text-sideline-text-muted border border-white/5">
                                    {cmd}
                                </span>
                            ))}
                        </div>
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/5">
                            <button
                                onClick={() => addToast({ title: 'Bot Added', body: `${bot.name} has been added to your server!`, type: 'system' })}
                                className="flex-1 py-1.5 bg-sideline-primary/10 text-sideline-primary text-xs font-medium rounded-lg hover:bg-sideline-primary/20 transition-colors flex items-center justify-center gap-1.5"
                            >
                                <Zap className="w-3.5 h-3.5" /> Add to Server
                            </button>
                            <button
                                onClick={() => addToast({ title: 'Redirecting...', body: `Opening ${bot.name} dashboard in new tab...`, type: 'system' })}
                                className="p-1.5 text-sideline-text-muted hover:text-white rounded-lg hover:bg-white/5"
                            >
                                <ExternalLink className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Bot Command Reference */}
            <div className="px-6 pb-6">
                <div className="bg-sideline-darker/60 border border-white/5 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <Terminal className="w-4 h-4 text-sideline-primary" />
                        <h3 className="text-sm font-semibold text-white">How Bots Work</h3>
                    </div>
                    <p className="text-xs text-sideline-text-muted leading-relaxed">
                        Type <code className="bg-black/30 px-1.5 py-0.5 rounded text-[10px] font-mono text-sideline-primary">/command</code> in any channel to interact with bots.
                        Bots respond to slash commands and can also react to events like new members joining or messages being posted.
                    </p>
                </div>
            </div>
        </div>
    );
}
