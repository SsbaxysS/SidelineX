import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MessageSquare, UserPlus, UserMinus, Calendar } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';

export function UserProfilePage() {
    const { uid } = useParams();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const { users, followUser, unfollowUser, startChatWithUser } = useChatStore();

    if (!uid || !user) return null;

    const profile = users[uid];
    if (!profile) {
        return (
            <div className="flex-1 flex items-center justify-center bg-sideline-darker/50">
                <p className="text-sideline-text-muted">User not found.</p>
            </div>
        );
    }

    const isMe = uid === user.uid;
    const isFollowing = profile.followers?.[user.uid] || false;
    const followerCount = Object.keys(profile.followers || {}).length;
    const followingCount = Object.keys(profile.following || {}).length;

    const handleFollow = async () => {
        if (isFollowing) {
            await unfollowUser(user.uid, uid);
        } else {
            await followUser(user.uid, uid);
        }
    };

    const handleMessage = async () => {
        const chatId = await startChatWithUser(user.uid, uid);
        navigate(`/chat/${chatId}`);
    };

    return (
        <div className="flex-1 flex flex-col h-full bg-[#0a0f1d] overflow-y-auto">
            {/* Banner */}
            <div className="relative h-48 bg-gradient-to-r from-sideline-primary/40 to-indigo-600/40 shrink-0">
                {profile.bannerURL && (
                    <img src={profile.bannerURL} alt="Banner" className="w-full h-full object-cover" />
                )}
                <button
                    onClick={() => navigate(-1)}
                    className="absolute top-4 left-4 p-2 rounded-full bg-black/40 hover:bg-black/60 text-white backdrop-blur-sm transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                </button>
            </div>

            {/* Profile Info */}
            <div className="px-6 -mt-14 relative z-10">
                <div className="flex items-end justify-between">
                    <div className="w-28 h-28 rounded-full border-4 border-[#0a0f1d] bg-sideline-gray overflow-hidden shadow-xl">
                        {profile.photoURL ? (
                            <img src={profile.photoURL} alt={profile.displayName} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-sideline-text-muted bg-sideline-gray">
                                {(profile.displayName || 'U').charAt(0).toUpperCase()}
                            </div>
                        )}
                    </div>

                    {!isMe && (
                        <div className="flex gap-2 pb-2">
                            <button
                                onClick={handleMessage}
                                className="p-2.5 rounded-full border border-white/10 hover:bg-white/5 text-white transition-colors"
                                title="Message"
                            >
                                <MessageSquare className="w-5 h-5" />
                            </button>
                            <button
                                onClick={handleFollow}
                                className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${isFollowing
                                    ? 'border border-white/20 text-white hover:border-red-400/50 hover:text-red-400'
                                    : 'bg-sideline-primary hover:bg-sideline-primary-hover text-white shadow-md shadow-sideline-primary/20'
                                    }`}
                            >
                                {isFollowing ? (
                                    <span className="flex items-center gap-1.5"><UserMinus className="w-4 h-4" /> Unfollow</span>
                                ) : (
                                    <span className="flex items-center gap-1.5"><UserPlus className="w-4 h-4" /> Follow</span>
                                )}
                            </button>
                        </div>
                    )}
                </div>

                <div className="mt-4">
                    <h1 className="text-2xl font-bold text-white">{profile.displayName}</h1>
                    <p className="text-sm text-sideline-text-muted">@{profile.displayName?.toLowerCase().replace(/\s+/g, '')}</p>

                    {profile.bio && (
                        <p className="text-sm text-white/80 mt-3 leading-relaxed">{profile.bio}</p>
                    )}

                    <div className="flex items-center gap-4 mt-3 text-sm text-sideline-text-muted">
                        <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> Joined {profile.lastSeen ? new Date(profile.lastSeen).toLocaleDateString() : 'recently'}</span>
                    </div>

                    <div className="flex gap-5 mt-4">
                        <span className="text-sm">
                            <span className="font-bold text-white">{followingCount}</span>{' '}
                            <span className="text-sideline-text-muted">Following</span>
                        </span>
                        <span className="text-sm">
                            <span className="font-bold text-white">{followerCount}</span>{' '}
                            <span className="text-sideline-text-muted">Followers</span>
                        </span>
                    </div>
                </div>
            </div>

            {/* Divider */}
            <div className="border-t border-white/5 mt-6" />

            {/* Placeholder for posts / shared media */}
            <div className="flex-1 flex items-center justify-center p-10">
                <div className="text-center">
                    <div className="w-16 h-16 bg-sideline-gray/50 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/5">
                        <MessageSquare className="w-7 h-7 text-sideline-text-muted" />
                    </div>
                    <p className="text-sideline-text-muted text-sm">Posts and shared media will appear here.</p>
                </div>
            </div>
        </div>
    );
}
