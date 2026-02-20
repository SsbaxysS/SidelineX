import { useState, useEffect } from 'react';
import { Heart, MessageCircle, Repeat2, Share, Trash2, MoreHorizontal } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useFeedStore, Post } from '../store/feedStore';
import { useChatStore, UserProfile } from '../store/chatStore';
import { useNotificationStore } from '../store/notificationStore';
import { useNavigate } from 'react-router-dom';

interface Props {
    post: Post;
    author?: UserProfile;
}

export function PostCard({ post, author }: Props) {
    const { user } = useAuthStore();
    const { likePost, unlikePost, repost, unrepost, deletePost, addComment, loadComments, comments } = useFeedStore();
    const { users } = useChatStore();
    const { addToast } = useNotificationStore();
    const navigate = useNavigate();

    const [showComments, setShowComments] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [showMenu, setShowMenu] = useState(false);

    const isLiked = user ? !!post.likes[user.uid] : false;
    const isReposted = user ? !!post.reposts[user.uid] : false;
    const likeCount = Object.keys(post.likes || {}).length;
    const repostCount = Object.keys(post.reposts || {}).length;
    const isOwner = user?.uid === post.authorId;
    const postComments = comments[post.id] || [];

    useEffect(() => {
        if (showComments) {
            const unsub = loadComments(post.id);
            return () => unsub();
        }
    }, [showComments, post.id, loadComments]);

    const handleLike = () => {
        if (!user) return;
        isLiked ? unlikePost(post.id, user.uid) : likePost(post.id, user.uid);
    };

    const handleRepost = () => {
        if (!user) return;
        isReposted ? unrepost(post.id, user.uid) : repost(post.id, user.uid);
    };

    const handleComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!commentText.trim() || !user) return;
        await addComment(post.id, user.uid, commentText.trim());
        setCommentText('');
    };

    const handleShare = () => {
        const url = `${window.location.origin}/feed?post=${post.id}`;
        navigator.clipboard.writeText(url);
        addToast({ title: 'Link Copied', body: 'Post link copied to clipboard', type: 'system' });
    };

    const timeAgo = (ts: number) => {
        const diff = Date.now() - ts;
        const mins = Math.floor(diff / 60000);
        if (mins < 1) return 'now';
        if (mins < 60) return `${mins}m`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h`;
        const days = Math.floor(hrs / 24);
        return `${days}d`;
    };

    return (
        <article className="px-6 py-4 hover:bg-white/[0.015] transition-colors">
            <div className="flex gap-3">
                {/* Avatar */}
                <div
                    className="w-10 h-10 rounded-full bg-sideline-gray overflow-hidden flex items-center justify-center text-sm font-medium text-sideline-text shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => navigate(`/profile/${post.authorId}`)}
                >
                    {author?.photoURL ? (
                        <img src={author.photoURL} alt="" className="w-full h-full object-cover" />
                    ) : (
                        <span>{(author?.displayName || 'U').charAt(0).toUpperCase()}</span>
                    )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-sm text-white truncate cursor-pointer hover:underline" onClick={() => navigate(`/profile/${post.authorId}`)}>
                                {author?.displayName || 'Unknown'}
                            </span>
                            <span className="text-xs text-sideline-text-muted">@{(author?.displayName || 'user').toLowerCase().replace(/\s+/g, '')}</span>
                            <span className="text-xs text-sideline-text-muted">· {timeAgo(post.timestamp)}</span>
                        </div>
                        {isOwner && (
                            <div className="relative">
                                <button onClick={() => setShowMenu(!showMenu)} className="p-1 text-sideline-text-muted hover:text-white rounded-full hover:bg-white/10">
                                    <MoreHorizontal className="w-4 h-4" />
                                </button>
                                {showMenu && (
                                    <div className="absolute right-0 top-full mt-1 bg-sideline-darker border border-white/10 rounded-xl shadow-xl z-20 py-1 min-w-[120px]">
                                        <button onClick={() => { deletePost(post.id); setShowMenu(false); }} className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-white/5 flex items-center gap-2">
                                            <Trash2 className="w-4 h-4" /> Delete
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Text */}
                    <p className="text-sm text-white/90 leading-relaxed mt-1 whitespace-pre-wrap break-words">{post.text}</p>

                    {/* Image */}
                    {post.imageUrl && (
                        <div className="mt-3 rounded-xl overflow-hidden border border-white/10 max-h-80">
                            <img src={post.imageUrl} alt="" className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity" onClick={() => window.open(post.imageUrl!, '_blank')} />
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-6 mt-3 -ml-2">
                        <button onClick={() => setShowComments(!showComments)} className="flex items-center gap-1.5 text-sideline-text-muted hover:text-sideline-primary text-xs transition-colors group">
                            <div className="p-1.5 rounded-full group-hover:bg-sideline-primary/10 transition-colors">
                                <MessageCircle className="w-4 h-4" />
                            </div>
                            <span>{post.commentCount || ''}</span>
                        </button>
                        <button onClick={handleRepost} className={`flex items-center gap-1.5 text-xs transition-colors group ${isReposted ? 'text-green-400' : 'text-sideline-text-muted hover:text-green-400'}`}>
                            <div className={`p-1.5 rounded-full transition-colors ${isReposted ? 'bg-green-400/10' : 'group-hover:bg-green-400/10'}`}>
                                <Repeat2 className="w-4 h-4" />
                            </div>
                            <span>{repostCount || ''}</span>
                        </button>
                        <button onClick={handleLike} className={`flex items-center gap-1.5 text-xs transition-colors group ${isLiked ? 'text-pink-500' : 'text-sideline-text-muted hover:text-pink-500'}`}>
                            <div className={`p-1.5 rounded-full transition-colors ${isLiked ? 'bg-pink-500/10' : 'group-hover:bg-pink-500/10'}`}>
                                <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                            </div>
                            <span>{likeCount || ''}</span>
                        </button>
                        <button onClick={handleShare} className="flex items-center gap-1.5 text-sideline-text-muted hover:text-sideline-primary text-xs transition-colors group">
                            <div className="p-1.5 rounded-full group-hover:bg-sideline-primary/10 transition-colors">
                                <Share className="w-4 h-4" />
                            </div>
                        </button>
                    </div>

                    {/* Comments */}
                    {showComments && (
                        <div className="mt-3 border-t border-white/5 pt-3 space-y-3">
                            {postComments.map(cmt => {
                                const cmtAuthor = users[cmt.authorId];
                                return (
                                    <div key={cmt.id} className="flex gap-2">
                                        <div className="w-7 h-7 rounded-full bg-sideline-gray overflow-hidden flex items-center justify-center text-[10px] font-medium shrink-0">
                                            {cmtAuthor?.photoURL ? <img src={cmtAuthor.photoURL} alt="" className="w-full h-full object-cover" /> : (cmtAuthor?.displayName || 'U').charAt(0).toUpperCase()}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-xs font-semibold text-white">{cmtAuthor?.displayName || 'Unknown'}</span>
                                                <span className="text-[10px] text-sideline-text-muted">{timeAgo(cmt.timestamp)}</span>
                                            </div>
                                            <p className="text-xs text-white/80 mt-0.5">{cmt.text}</p>
                                        </div>
                                    </div>
                                );
                            })}
                            <form onSubmit={handleComment} className="flex gap-2">
                                <input
                                    value={commentText}
                                    onChange={e => setCommentText(e.target.value)}
                                    placeholder="Reply..."
                                    className="flex-1 bg-sideline-gray/30 border border-white/5 rounded-full px-3 py-1.5 text-xs text-white placeholder-sideline-text-muted focus:ring-1 focus:ring-sideline-primary/50 focus:outline-none"
                                />
                                {commentText.trim() && (
                                    <button type="submit" className="px-3 py-1 bg-sideline-primary text-white text-xs font-medium rounded-full hover:bg-sideline-primary-hover">Reply</button>
                                )}
                            </form>
                        </div>
                    )}
                </div>
            </div>
        </article>
    );
}
