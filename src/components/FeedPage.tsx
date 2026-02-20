import { useState, useEffect } from 'react';
import { Plus, TrendingUp } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useFeedStore } from '../store/feedStore';
import { useChatStore } from '../store/chatStore';
import { PostCard } from './PostCard';
import { CreatePostModal } from './CreatePostModal';

export function FeedPage() {
    const { user } = useAuthStore();
    const { posts, loading, initFeedListeners } = useFeedStore();
    const { users } = useChatStore();
    const [showCreatePost, setShowCreatePost] = useState(false);

    useEffect(() => {
        const unsub = initFeedListeners();
        return () => unsub();
    }, [initFeedListeners]);

    if (loading) {
        return (
            <div className="flex-1 flex items-center justify-center bg-sideline-dark/50">
                <div className="animate-pulse text-sideline-text-muted">Loading feed...</div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col h-full bg-sideline-dark/50 overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-sideline-darker/90 backdrop-blur-xl border-b border-white/5 px-6 py-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-sideline-primary" />
                        <h1 className="text-lg font-bold text-white">Feed</h1>
                    </div>
                </div>
            </div>

            {/* Compose Box */}
            <div className="border-b border-white/5 px-6 py-4">
                <div
                    onClick={() => setShowCreatePost(true)}
                    className="flex items-center gap-3 cursor-pointer"
                >
                    <div className="w-10 h-10 rounded-full bg-sideline-gray overflow-hidden flex items-center justify-center text-sm font-medium text-sideline-text-muted shrink-0">
                        {user?.photoURL ? (
                            <img src={user.photoURL} alt="" className="w-full h-full object-cover" />
                        ) : (
                            <span>{(user?.displayName || 'U').charAt(0).toUpperCase()}</span>
                        )}
                    </div>
                    <div className="flex-1 bg-sideline-gray/30 border border-white/5 rounded-2xl px-4 py-2.5 text-sm text-sideline-text-muted hover:bg-sideline-gray/50 transition-colors">
                        What's happening?
                    </div>
                </div>
            </div>

            {/* Posts */}
            <div className="divide-y divide-white/5">
                {posts.length === 0 ? (
                    <div className="p-10 text-center">
                        <div className="w-16 h-16 bg-sideline-gray/30 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/5">
                            <TrendingUp className="w-7 h-7 text-sideline-text-muted" />
                        </div>
                        <p className="text-sideline-text-muted text-sm">No posts yet. Be the first!</p>
                    </div>
                ) : (
                    posts.map(post => (
                        <PostCard key={post.id} post={post} author={users[post.authorId]} />
                    ))
                )}
            </div>

            {/* FAB */}
            <button
                onClick={() => setShowCreatePost(true)}
                className="fixed bottom-6 right-6 w-14 h-14 bg-sideline-primary hover:bg-sideline-primary-hover rounded-full flex items-center justify-center text-white shadow-lg shadow-sideline-primary/40 transition-transform hover:scale-105 active:scale-95 z-30"
            >
                <Plus className="w-6 h-6" />
            </button>

            <CreatePostModal isOpen={showCreatePost} onClose={() => setShowCreatePost(false)} />
        </div>
    );
}
