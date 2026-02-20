import { useState, useRef, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Send, Phone, Video, MoreVertical, Paperclip, Smile, Image, Check, CheckCheck, Edit2, Trash2, CornerUpLeft, X, Loader2, Users, Pin, Forward } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useNotificationStore } from '../store/notificationStore';
import { storage } from '../firebase';
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { GroupInfoPanel } from './GroupInfoPanel';
import { ServerChannelWindow } from './ServerChannelWindow';
import { useServerStore } from '../store/serverStore';
import { EmojiPicker } from './EmojiPicker';
import { ForwardModal } from './ForwardModal';
import { VoiceRecorder } from './VoiceRecorder';

export function ChatWindow() {
    const { activeServerId } = useServerStore();

    // If a server is active, show channel window instead
    if (activeServerId) return <ServerChannelWindow />;

    return <DMChatWindow />;
}

function DMChatWindow() {
    const { chatId } = useParams();
    const { user } = useAuthStore();
    const { messages, chats, users, setActiveChat, sendMessage, markMessagesAsRead, setTyping, editMessage, deleteMessage, pinMessage, addReaction, removeReaction } = useChatStore();
    const { addToast } = useNotificationStore();

    const [messageText, setMessageText] = useState('');
    const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
    const [replyingToMsgId, setReplyingToMsgId] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [showGroupInfo, setShowGroupInfo] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [forwardingMsgId, setForwardingMsgId] = useState<string | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Set active chat when URL changes
    useEffect(() => {
        setActiveChat(chatId || null);
        return () => setActiveChat(null);
    }, [chatId, setActiveChat]);

    // Scroll to bottom when messages change
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
        // Mark as read whenever new messages load
        if (chatId && user) {
            markMessagesAsRead(chatId, user.uid);
        }
    }, [messages, chatId, user, markMessagesAsRead]);

    const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setMessageText(e.target.value);
        if (!chatId || !user) return;

        setTyping(chatId, user.uid, true);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

        typingTimeoutRef.current = setTimeout(() => {
            setTyping(chatId, user.uid, false);
        }, 2000);
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!messageText.trim() || !chatId || !user) return;

        const textToSend = messageText;
        setMessageText(''); // Optimistic clear
        setTyping(chatId, user.uid, false);

        try {
            if (editingMsgId) {
                await editMessage(chatId, editingMsgId, textToSend);
                setEditingMsgId(null);
            } else {
                await sendMessage(chatId, textToSend, user.uid, replyingToMsgId || undefined);
                setReplyingToMsgId(null);
            }
        } catch (error) {
            console.error('Failed to send message:', error);
            // Could add toast notification here
            setMessageText(textToSend); // Restore if failed
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !chatId || !user) return;

        setIsUploading(true);
        try {
            const fileRef = storageRef(storage, `chat_attachments/${chatId}/${Date.now()}_${file.name}`);
            const uploadTask = uploadBytesResumable(fileRef, file);

            uploadTask.on('state_changed',
                (_snapshot) => {
                    // Could add progress bar here
                },
                (error) => {
                    console.error('Upload failed:', error);
                    setIsUploading(false);
                },
                async () => {
                    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                    await sendMessage(chatId, '', user.uid, replyingToMsgId || undefined, downloadURL);
                    setReplyingToMsgId(null);
                    setIsUploading(false);
                }
            );
        } catch (error) {
            console.error('File processing failed:', error);
            setIsUploading(false);
        }
    };

    if (!chatId) {
        return (
            <div className="flex-1 flex items-center justify-center bg-sideline-darker/50">
                <div className="text-center">
                    <div className="w-20 h-20 bg-sideline-gray/50 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/5 shadow-inner">
                        <span className="text-3xl">💬</span>
                    </div>
                    <h2 className="text-xl font-semibold text-white/90 mb-2">Select a chat to start messaging</h2>
                    <p className="text-sideline-text-muted">Choose from your existing conversations or start a new one.</p>
                </div>
            </div>
        );
    }

    // Find info about the other participant
    const currentChat = chats.find(c => c.id === chatId);
    const isGroup = currentChat?.isGroup || false;
    const otherUserId = currentChat && !isGroup
        ? Object.keys(currentChat.participants).find(id => id !== user?.uid)
        : null;
    const otherUser = otherUserId ? users[otherUserId] : null;
    const memberCount = currentChat ? Object.keys(currentChat.participants || {}).length : 0;

    // For group typing: find who's typing (not me)
    const typingUsers = isGroup && currentChat?.typing
        ? Object.keys(currentChat.typing).filter(id => id !== user?.uid).map(id => users[id]?.displayName || 'Someone')
        : [];
    const typingText = typingUsers.length > 0
        ? typingUsers.length === 1 ? `${typingUsers[0]} is typing...` : `${typingUsers.length} people typing...`
        : null;

    const handleStartCall = (type: 'audio' | 'video') => {
        if (!chatId || !user) return;

        // ZegoCloud integration is in Phase 5 but currently stubbed in store. 
        // We show a toast to indicate it's working.
        addToast({ title: 'Calling...', body: `Starting ${type} call with ${otherUser?.displayName || 'Group'}`, type: 'system' });
        useChatStore.getState().startCall(chatId, type, user.uid);
    };

    return (
        <div className="flex-1 flex flex-col h-full bg-[#0a0f1d] relative">
            {/* Dynamic Background Pattern */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '32px 32px' }}></div>

            {/* Chat Header */}
            <div className="h-16 border-b border-white/5 bg-sideline-darker/80 backdrop-blur-xl px-6 flex items-center justify-between sticky top-0 z-10 shadow-sm">
                <div className="flex items-center gap-4 cursor-pointer" onClick={() => isGroup && setShowGroupInfo(true)}>
                    <div className="relative">
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-tr from-sideline-primary to-indigo-500 flex items-center justify-center text-white font-medium shadow-md">
                            {isGroup ? (
                                currentChat?.groupIcon ? <img src={currentChat.groupIcon} alt="Group" className="w-full h-full object-cover" /> : <Users className="w-5 h-5" />
                            ) : otherUser?.photoURL ? (
                                <img src={otherUser.photoURL} alt={otherUser.displayName} className="w-full h-full object-cover" />
                            ) : (
                                <span>{((isGroup ? currentChat?.groupName : otherUser?.displayName) || 'U').charAt(0).toUpperCase()}</span>
                            )}
                        </div>
                        {!isGroup && otherUser?.status === 'online' && (
                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-sideline-darker rounded-full shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>
                        )}
                    </div>
                    <div>
                        <h2 className="font-semibold text-white/90">{isGroup ? currentChat?.groupName : (otherUser?.displayName || 'Unknown User')}</h2>
                        {isGroup ? (
                            typingText ? (
                                <p className="text-xs text-sideline-primary font-medium tracking-wide animate-pulse">{typingText}</p>
                            ) : (
                                <p className="text-xs text-sideline-text-muted tracking-wide">{memberCount} members</p>
                            )
                        ) : (
                            currentChat?.typing && currentChat.typing[otherUserId!] ? (
                                <p className="text-xs text-sideline-primary font-medium tracking-wide animate-pulse">typing...</p>
                            ) : otherUser?.status === 'online' ? (
                                <p className="text-xs text-sideline-primary font-medium tracking-wide">Online</p>
                            ) : (
                                <p className="text-xs text-sideline-text-muted tracking-wide">
                                    {otherUser?.lastSeen ? new Date(otherUser.lastSeen).toLocaleDateString() : 'Offline'}
                                </p>
                            )
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button onClick={() => handleStartCall('audio')} className="p-2.5 rounded-full hover:bg-white/5 text-sideline-text-muted hover:text-white hover:shadow-inner transition-all duration-200">
                        <Phone className="w-5 h-5" />
                    </button>
                    <button onClick={() => handleStartCall('video')} className="p-2.5 rounded-full hover:bg-white/5 text-sideline-text-muted hover:text-sideline-accent hover:shadow-inner transition-all duration-200">
                        <Video className="w-5 h-5" />
                    </button>
                    <div className="w-px h-6 bg-white/10 mx-1"></div>
                    <button
                        onClick={() => addToast({ title: 'Menu', body: 'Chat options menu coming soon.', type: 'system' })}
                        className="p-2.5 rounded-full hover:bg-white/5 text-sideline-text-muted hover:text-white transition-all duration-200"
                    >
                        <MoreVertical className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {messages.map((msg, idx) => {
                    const isMe = msg.senderId === user?.uid;
                    const isFirstInGroup = idx === 0 || messages[idx - 1].senderId !== msg.senderId;
                    const timeString = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    const repliedMsg = msg.replyToId ? messages.find(m => m.id === msg.replyToId) : null;
                    const senderProfile = isGroup && !isMe ? users[msg.senderId] : null;

                    return (
                        <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} ${isFirstInGroup ? 'mt-4' : 'mt-1'} group relative`}>
                            {/* Actions Left (For my messages) */}
                            {isMe && !msg.isDeleted && (
                                <div className="hidden group-hover:flex items-center gap-1 mr-2 opacity-0 group-hover:opacity-100 transition-opacity absolute right-[calc(100%+0.5rem)] top-1/2 -translate-y-1/2">
                                    <button onClick={() => setReplyingToMsgId(msg.id)} className="p-1.5 text-sideline-text-muted hover:text-white rounded-full hover:bg-white/10" title="Reply">
                                        <CornerUpLeft className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => { setEditingMsgId(msg.id); setMessageText(msg.text); setReplyingToMsgId(null); }} className="p-1.5 text-sideline-text-muted hover:text-sideline-primary rounded-full hover:bg-white/10" title="Edit">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => pinMessage(chatId!, msg.id)} className="p-1.5 text-sideline-text-muted hover:text-yellow-500 rounded-full hover:bg-white/10" title="Pin">
                                        <Pin className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => setForwardingMsgId(msg.id)} className="p-1.5 text-sideline-text-muted hover:text-green-400 rounded-full hover:bg-white/10" title="Forward">
                                        <Forward className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => deleteMessage(chatId!, msg.id)} className="p-1.5 text-sideline-text-muted hover:text-red-500 rounded-full hover:bg-white/10" title="Delete">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            )}

                            <div
                                className={`max-w-[70%] rounded-2xl px-4 py-2.5 relative ${isMe
                                    ? 'bg-sideline-primary text-white shadow-md shadow-sideline-primary/20 rounded-br-sm'
                                    : 'bg-sideline-gray border border-white/5 text-white/90 shadow-sm rounded-bl-sm'
                                    }`}
                            >
                                {/* Sender name in groups */}
                                {isGroup && !isMe && isFirstInGroup && senderProfile && (
                                    <p className="text-xs font-semibold text-sideline-accent mb-1">{senderProfile.displayName}</p>
                                )}
                                {msg.replyToId && repliedMsg && (
                                    <div className="mb-2 pl-3 border-l-2 border-white/30 text-sm opacity-80 bg-black/10 p-1.5 rounded-r">
                                        <p className="font-semibold text-xs mb-0.5">{repliedMsg.senderId === user?.uid ? 'You' : otherUser?.displayName}</p>
                                        <p className="truncate text-xs">{repliedMsg.isDeleted ? 'Deleted message' : repliedMsg.text}</p>
                                    </div>
                                )}

                                {msg.attachmentUrl && !msg.isDeleted && (
                                    <div className="mb-2 rounded-lg overflow-hidden border border-white/10 max-w-[240px]">
                                        {msg.attachmentUrl.match(/\.(jpeg|jpg|gif|png|webp|svg)/i) || msg.attachmentUrl.includes('alt=media') ? (
                                            <img src={msg.attachmentUrl} alt="attachment" className="w-full h-auto object-cover cursor-pointer hover:opacity-90 transition-opacity" onClick={() => window.open(msg.attachmentUrl, '_blank')} />
                                        ) : (
                                            <a href={msg.attachmentUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 p-3 bg-black/20 hover:bg-black/30 transition-colors text-sm">
                                                <Paperclip className="w-4 h-4 text-sideline-primary" />
                                                <span className="truncate">View Attachment</span>
                                            </a>
                                        )}
                                    </div>
                                )}

                                {msg.voiceUrl && !msg.isDeleted && (
                                    <div className="my-1">
                                        <audio controls src={msg.voiceUrl} className="max-w-[240px] h-8" />
                                    </div>
                                )}

                                {msg.text && (
                                    <p className={`text-[15px] leading-relaxed break-words ${msg.isDeleted ? 'italic opacity-60' : ''}`}
                                        dangerouslySetInnerHTML={msg.isDeleted ? undefined : { __html: renderMarkdown(msg.text) }}
                                    >{msg.isDeleted ? msg.text : undefined}</p>
                                )}

                                <div className={`flex items-center justify-end gap-1 mt-1 ${isMe ? 'text-white/70' : 'text-sideline-text-muted'}`}>
                                    {msg.editedAt && !msg.isDeleted && <span className="text-[10px] italic mr-1">edited</span>}
                                    <span className="text-[11px] font-medium tracking-wider">{timeString}</span>
                                    {isMe && (
                                        msg.status === 'read' ? (
                                            <CheckCheck className="w-[14px] h-[14px] text-indigo-300" />
                                        ) : (
                                            <Check className="w-[14px] h-[14px]" />
                                        )
                                    )}
                                </div>
                            </div>

                            {/* Reactions */}
                            {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                                <div className={`flex flex-wrap gap-1 mt-1 max-w-[70%] ${isMe ? 'justify-end ml-auto' : 'justify-start'}`}>
                                    {Object.entries(msg.reactions).map(([emoji, userIds]) => {
                                        const reacted = userIds.includes(user?.uid || '');
                                        return (
                                            <button
                                                key={emoji}
                                                onClick={() => reacted ? removeReaction(chatId!, msg.id, emoji, user!.uid) : addReaction(chatId!, msg.id, emoji, user!.uid)}
                                                className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors ${reacted ? 'bg-sideline-primary/20 border-sideline-primary/40 text-white' : 'bg-white/5 border-white/10 text-sideline-text-muted hover:bg-white/10'
                                                    }`}
                                            >
                                                <span>{emoji}</span>
                                                <span className="font-medium">{userIds.length}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Actions Right (For their messages) */}
                            {!isMe && !msg.isDeleted && (
                                <div className="hidden group-hover:flex items-center gap-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity absolute left-[calc(100%+0.5rem)] top-1/2 -translate-y-1/2">
                                    <button onClick={() => setReplyingToMsgId(msg.id)} className="p-1.5 text-sideline-text-muted hover:text-white rounded-full hover:bg-white/10" title="Reply">
                                        <CornerUpLeft className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => setForwardingMsgId(msg.id)} className="p-1.5 text-sideline-text-muted hover:text-green-400 rounded-full hover:bg-white/10" title="Forward">
                                        <Forward className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}
                {messages.length === 0 && (
                    <div className="text-center text-sideline-text-muted my-10 text-sm">
                        This is the beginning of your chat with {otherUser?.displayName}.
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-sideline-darker/90 backdrop-blur-lg border-t border-white/5 flex flex-col">
                {(replyingToMsgId || editingMsgId) && (
                    <div className="max-w-4xl mx-auto w-full flex items-center justify-between bg-sideline-gray/30 px-4 py-2 rounded-t-xl border-x border-t border-white/5 text-sm text-sideline-text-muted mb-[-2px] z-10 relative">
                        <div className="flex items-center gap-2 overflow-hidden">
                            {editingMsgId ? <Edit2 className="w-4 h-4 text-sideline-primary shrink-0" /> : <CornerUpLeft className="w-4 h-4 text-sideline-primary shrink-0" />}
                            <div className="flex flex-col truncate">
                                <span className="font-semibold text-sideline-primary text-xs">
                                    {editingMsgId ? 'Edit Message' : 'Replying to...'}
                                </span>
                                <span className="truncate text-xs opacity-80">
                                    {editingMsgId ? messages.find(m => m.id === editingMsgId)?.text : messages.find(m => m.id === replyingToMsgId)?.text}
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => { setEditingMsgId(null); setReplyingToMsgId(null); if (editingMsgId) setMessageText(''); }}
                            className="p-1 hover:bg-white/10 rounded-full transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}
                <form onSubmit={handleSend} className={`max-w-4xl mx-auto w-full relative flex items-end gap-2 bg-sideline-gray/50 p-2 border border-white/5 shadow-inner transition-colors focus-within:bg-sideline-gray focus-within:border-white/10 ${replyingToMsgId || editingMsgId ? 'rounded-b-2xl rounded-t-sm' : 'rounded-2xl'}`}>
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={handleFileUpload}
                        accept="image/*,.pdf,.zip"
                    />
                    <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-2 text-sideline-text-muted hover:text-white transition-colors shrink-0 relative">
                        <Smile className="w-5 h-5" />
                        <EmojiPicker
                            isOpen={showEmojiPicker}
                            onClose={() => setShowEmojiPicker(false)}
                            onSelect={(emoji) => setMessageText(prev => prev + emoji)}
                        />
                    </button>
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className={`p-2 transition-colors shrink-0 ${isUploading ? 'text-sideline-primary animate-pulse' : 'text-sideline-text-muted hover:text-white'}`}
                    >
                        {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Paperclip className="w-5 h-5" />}
                    </button>

                    <textarea
                        value={messageText}
                        onChange={handleTextChange}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSend(e);
                            }
                        }}
                        placeholder="Type a message..."
                        className="flex-1 bg-transparent text-white placeholder-sideline-text-muted resize-none max-h-32 min-h-[40px] py-2.5 px-2 focus:outline-none text-[15px] leading-relaxed"
                        rows={1}
                    />

                    {messageText.trim() ? (
                        <button
                            type="submit"
                            className="p-3 bg-sideline-primary hover:bg-sideline-primary-hover text-white rounded-xl shadow-lg shadow-sideline-primary/30 transition-all duration-200 transform hover:scale-105 active:scale-95 shrink-0"
                        >
                            <Send className="w-5 h-5 ml-0.5" />
                        </button>
                    ) : (
                        <>
                            <VoiceRecorder chatId={chatId!} onSend={async (voiceUrl) => {
                                if (!chatId || !user) return;
                                await sendMessage(chatId, '', user.uid, undefined, voiceUrl);
                            }} />
                            <button type="button" onClick={() => fileInputRef.current?.click()} className="p-3 text-sideline-text-muted hover:text-white transition-colors shrink-0">
                                <Image className="w-5 h-5" />
                            </button>
                        </>
                    )}
                </form>
            </div>

            {/* Forward Modal */}
            {forwardingMsgId && chatId && (
                <ForwardModal
                    isOpen={!!forwardingMsgId}
                    onClose={() => setForwardingMsgId(null)}
                    messageId={forwardingMsgId}
                    chatId={chatId}
                />
            )}

            {/* Group Info Panel */}
            {isGroup && currentChat && (
                <GroupInfoPanel chat={currentChat} isOpen={showGroupInfo} onClose={() => setShowGroupInfo(false)} />
            )}
        </div>
    );
}

// Simple markdown renderer
function renderMarkdown(text: string): string {
    return text
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/~~(.+?)~~/g, '<del>$1</del>')
        .replace(/`(.+?)`/g, '<code class="bg-black/30 px-1.5 py-0.5 rounded text-[13px] font-mono">$1</code>')
        .replace(/\n/g, '<br/>');
}
