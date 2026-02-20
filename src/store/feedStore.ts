import { create } from 'zustand';
import { db } from '../firebase';
import { ref, onValue, push, set as setFirebase, serverTimestamp, update, remove } from 'firebase/database';

export interface Post {
    id: string;
    authorId: string;
    text: string;
    imageUrl?: string | null;
    timestamp: number;
    likes: Record<string, boolean>;
    reposts: Record<string, boolean>;
    commentCount: number;
}

export interface Comment {
    id: string;
    postId: string;
    authorId: string;
    text: string;
    timestamp: number;
    likes: Record<string, boolean>;
}

interface FeedState {
    posts: Post[];
    comments: Record<string, Comment[]>; // postId -> comments
    loading: boolean;

    initFeedListeners: () => () => void;
    createPost: (authorId: string, text: string, imageUrl?: string) => Promise<string>;
    deletePost: (postId: string) => Promise<void>;
    likePost: (postId: string, userId: string) => Promise<void>;
    unlikePost: (postId: string, userId: string) => Promise<void>;
    repost: (postId: string, userId: string) => Promise<void>;
    unrepost: (postId: string, userId: string) => Promise<void>;
    addComment: (postId: string, authorId: string, text: string) => Promise<void>;
    deleteComment: (postId: string, commentId: string) => Promise<void>;
    likeComment: (postId: string, commentId: string, userId: string) => Promise<void>;
    loadComments: (postId: string) => () => void;
}

export const useFeedStore = create<FeedState>((set, get) => ({
    posts: [],
    comments: {},
    loading: true,

    initFeedListeners: () => {
        const postsRef = ref(db, 'posts');
        const unsub = onValue(postsRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const allPosts: Post[] = Object.entries(data)
                    .map(([id, val]: [string, any]) => ({
                        id,
                        authorId: val.authorId,
                        text: val.text || '',
                        imageUrl: val.imageUrl || null,
                        timestamp: val.timestamp || 0,
                        likes: val.likes || {},
                        reposts: val.reposts || {},
                        commentCount: val.commentCount || 0
                    }))
                    .sort((a, b) => b.timestamp - a.timestamp);
                set({ posts: allPosts, loading: false });
            } else {
                set({ posts: [], loading: false });
            }
        });
        return unsub;
    },

    createPost: async (authorId, text, imageUrl) => {
        const newRef = push(ref(db, 'posts'));
        await setFirebase(ref(db, `posts/${newRef.key}`), {
            authorId,
            text,
            imageUrl: imageUrl || null,
            timestamp: serverTimestamp(),
            likes: {},
            reposts: {},
            commentCount: 0
        });
        return newRef.key!;
    },

    deletePost: async (postId) => {
        await remove(ref(db, `posts/${postId}`));
        await remove(ref(db, `postComments/${postId}`));
    },

    likePost: async (postId, userId) => {
        await setFirebase(ref(db, `posts/${postId}/likes/${userId}`), true);
    },

    unlikePost: async (postId, userId) => {
        await remove(ref(db, `posts/${postId}/likes/${userId}`));
    },

    repost: async (postId, userId) => {
        await setFirebase(ref(db, `posts/${postId}/reposts/${userId}`), true);
    },

    unrepost: async (postId, userId) => {
        await remove(ref(db, `posts/${postId}/reposts/${userId}`));
    },

    addComment: async (postId, authorId, text) => {
        const cmtRef = push(ref(db, `postComments/${postId}`));
        await setFirebase(ref(db, `postComments/${postId}/${cmtRef.key}`), {
            authorId,
            text,
            timestamp: serverTimestamp(),
            likes: {}
        });
        // Increment comment count
        const state = get();
        const post = state.posts.find(p => p.id === postId);
        if (post) {
            await update(ref(db, `posts/${postId}`), { commentCount: (post.commentCount || 0) + 1 });
        }
    },

    deleteComment: async (postId, commentId) => {
        await remove(ref(db, `postComments/${postId}/${commentId}`));
        const state = get();
        const post = state.posts.find(p => p.id === postId);
        if (post && post.commentCount > 0) {
            await update(ref(db, `posts/${postId}`), { commentCount: post.commentCount - 1 });
        }
    },

    likeComment: async (postId, commentId, userId) => {
        const state = get();
        const comments = state.comments[postId] || [];
        const comment = comments.find(c => c.id === commentId);
        if (comment?.likes[userId]) {
            await remove(ref(db, `postComments/${postId}/${commentId}/likes/${userId}`));
        } else {
            await setFirebase(ref(db, `postComments/${postId}/${commentId}/likes/${userId}`), true);
        }
    },

    loadComments: (postId) => {
        const cmtRef = ref(db, `postComments/${postId}`);
        const unsub = onValue(cmtRef, (snapshot) => {
            const data = snapshot.val();
            const cmts: Comment[] = data
                ? Object.entries(data).map(([id, val]: [string, any]) => ({
                    id,
                    postId,
                    authorId: val.authorId,
                    text: val.text || '',
                    timestamp: val.timestamp || 0,
                    likes: val.likes || {}
                })).sort((a, b) => a.timestamp - b.timestamp)
                : [];
            set(state => ({ comments: { ...state.comments, [postId]: cmts } }));
        });
        return unsub;
    }
}));
