import { useState, useRef, useEffect } from 'react';
import { Send, Hash, Users, Paperclip, Smile, Pin, Copy, Check } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useServerStore } from '../store/serverStore';
import { useChatStore } from '../store/chatStore';
import { useNotificationStore } from '../store/notificationStore';
import { db } from '../firebase';
import { ref, onValue, push, set as setFirebase, serverTimestamp } from 'firebase/database';

interface ChannelMessage {
    id: string;
    text: string;
    senderId: string;
    timestamp: number;
}

export function ServerChannelWindow() {
    const { user } = useAuthStore();
    const { servers, channels, activeServerId, activeChannelId } = useServerStore();
    const { users } = useChatStore();
    const { addToast } = useNotificationStore();

    const [messageText, setMessageText] = useState('');
    const [channelMessages, setChannelMessages] = useState<ChannelMessage[]>([]);
    const [copiedInvite, setCopiedInvite] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const activeServer = servers.find(s => s.id === activeServerId);
    const activeChannel = channels.find(c => c.id === activeChannelId);
    const memberCount = activeServer ? Object.keys(activeServer.members || {}).length : 0;

    // Listen to channel messages
    useEffect(() => {
        if (!activeServerId || !activeChannelId) {
            setChannelMessages([]);
            return;
        }
        const msgRef = ref(db, `serverMessages/${activeServerId}/${activeChannelId}`);
        const unsub = onValue(msgRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const msgs: ChannelMessage[] = Object.entries(data)
                    .map(([id, val]: [string, any]) => ({ id, ...val }))
                    .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
                setChannelMessages(msgs);
            } else {
                setChannelMessages([]);
            }
        });
        return () => unsub();
    }, [activeServerId, activeChannelId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [channelMessages]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!messageText.trim() || !activeServerId || !activeChannelId || !user) return;
        const text = messageText.trim();
        setMessageText('');

        const msgRef = push(ref(db, `serverMessages/${activeServerId}/${activeChannelId}`));
        await setFirebase(ref(db, `serverMessages/${activeServerId}/${activeChannelId}/${msgRef.key}`), {
            text,
            senderId: user.uid,
            timestamp: serverTimestamp()
        });
    };

    const handleCopyInvite = () => {
        if (activeServer?.inviteCode) {
            navigator.clipboard.writeText(activeServer.inviteCode);
            setCopiedInvite(true);
            setTimeout(() => setCopiedInvite(false), 2000);
        }
    };

    // No server selected
    if (!activeServerId) return null;

    // Server selected but no channel
    if (!activeChannelId) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center bg-sideline-dark/50 p-6">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-sideline-primary/20 to-indigo-600/20 flex items-center justify-center mb-4 border border-white/5">
                    <Hash className="w-10 h-10 text-sideline-primary/50" />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">{activeServer?.name}</h2>
                <p className="text-sideline-text-muted text-sm mb-4">Select a channel to start chatting</p>
                {activeServer?.inviteCode && (
                    <button
                        onClick={handleCopyInvite}
                        className="flex items-center gap-2 px-4 py-2 bg-sideline-gray/50 border border-white/10 rounded-xl text-sm text-sideline-text-muted hover:text-white hover:bg-sideline-gray transition-colors"
                    >
                        {copiedInvite ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                        {copiedInvite ? 'Copied!' : `Invite: ${activeServer.inviteCode}`}
                    </button>
                )}
                <p className="text-xs text-sideline-text-muted mt-2">{memberCount} members</p>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col h-full bg-sideline-dark/50">
            {/* Channel Header */}
            <div className="h-12 border-b border-white/5 bg-sideline-darker/80 backdrop-blur-xl px-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
                <div className="flex items-center gap-2">
                    <Hash className="w-5 h-5 text-sideline-text-muted" />
                    <h2 className="font-semibold text-white text-sm">{activeChannel?.name}</h2>
                    {activeChannel?.topic && (
                        <>
                            <div className="w-px h-5 bg-white/10 mx-2" />
                            <p className="text-xs text-sideline-text-muted truncate max-w-xs">{activeChannel.topic}</p>
                        </>
                    )}
                </div>
                <div className="flex items-center gap-1">
                    <button onClick={() => addToast({ title: 'Pinned Messages', body: 'Pinned messages coming soon.', type: 'system' })} className="p-2 text-sideline-text-muted hover:text-white rounded-md hover:bg-white/5 transition-colors">
                        <Pin className="w-4 h-4" />
                    </button>
                    <button onClick={() => addToast({ title: 'Channel Members', body: 'Member list coming soon.', type: 'system' })} className="p-2 text-sideline-text-muted hover:text-white rounded-md hover:bg-white/5 transition-colors">
                        <Users className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-1">
                {channelMessages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full">
                        <Hash className="w-16 h-16 text-sideline-text-muted/30 mb-3" />
                        <h3 className="text-xl font-bold text-white mb-1">Welcome to #{activeChannel?.name}</h3>
                        <p className="text-sideline-text-muted text-sm">This is the start of the channel.</p>
                    </div>
                )}

                {channelMessages.map((msg, idx) => {
                    const isFirstInGroup = idx === 0 || channelMessages[idx - 1].senderId !== msg.senderId;
                    const sender = users[msg.senderId];
                    const timeString = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

                    return (
                        <div key={msg.id} className={`flex gap-3 px-2 py-0.5 hover:bg-white/[0.02] rounded-md group ${isFirstInGroup ? 'mt-4' : ''}`}>
                            {isFirstInGroup ? (
                                <div className="w-10 h-10 rounded-full bg-sideline-gray flex items-center justify-center text-sm font-medium text-sideline-text shrink-0 mt-0.5">
                                    {sender?.photoURL ? (
                                        <img src={sender.photoURL} alt="" className="w-full h-full rounded-full object-cover" />
                                    ) : (
                                        <span>{(sender?.displayName || 'U').charAt(0).toUpperCase()}</span>
                                    )}
                                </div>
                            ) : (
                                <div className="w-10 shrink-0 flex items-center justify-center">
                                    <span className="text-[10px] text-sideline-text-muted opacity-0 group-hover:opacity-100 transition-opacity">{timeString}</span>
                                </div>
                            )}
                            <div className="min-w-0 flex-1">
                                {isFirstInGroup && (
                                    <div className="flex items-baseline gap-2 mb-0.5">
                                        <span className="text-sm font-semibold text-white hover:underline cursor-pointer">
                                            {sender?.displayName || 'Unknown'}
                                        </span>
                                        <span className="text-[10px] text-sideline-text-muted">{timeString}</span>
                                    </div>
                                )}
                                <p className="text-sm text-white/85 leading-relaxed break-words">{msg.text}</p>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="px-4 pb-4">
                <form onSubmit={handleSend} className="flex items-center bg-sideline-gray/40 border border-white/5 rounded-xl overflow-hidden">
                    <button type="button" onClick={() => addToast({ title: 'Attachments', body: 'File uploads coming soon to server channels.', type: 'system' })} className="p-3 text-sideline-text-muted hover:text-white transition-colors shrink-0">
                        <Paperclip className="w-5 h-5" />
                    </button>
                    <input
                        value={messageText}
                        onChange={e => setMessageText(e.target.value)}
                        placeholder={`Message #${activeChannel?.name || 'channel'}`}
                        className="flex-1 bg-transparent py-3 text-sm text-white placeholder-sideline-text-muted focus:outline-none"
                    />
                    <button type="button" onClick={() => addToast({ title: 'Emojis', body: 'Emoji picker coming soon to server channels.', type: 'system' })} className="p-3 text-sideline-text-muted hover:text-white transition-colors shrink-0">
                        <Smile className="w-5 h-5" />
                    </button>
                    {messageText.trim() && (
                        <button type="submit" className="p-3 text-sideline-primary hover:text-white transition-colors shrink-0">
                            <Send className="w-5 h-5" />
                        </button>
                    )}
                </form>
            </div>
        </div>
    );
}
