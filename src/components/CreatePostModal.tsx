import { useState, useRef } from 'react';
import { X, Image, Loader2, Globe } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useFeedStore } from '../store/feedStore';
import { storage } from '../firebase';
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export function CreatePostModal({ isOpen, onClose }: Props) {
    const { user } = useAuthStore();
    const { createPost } = useFeedStore();

    const [text, setText] = useState('');
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [posting, setPosting] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    if (!isOpen || !user) return null;

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
            const ref = storageRef(storage, `post_images/${user.uid}/${Date.now()}_${file.name}`);
            const task = uploadBytesResumable(ref, file);
            await new Promise<void>((resolve, reject) => {
                task.on('state_changed', null, reject, async () => {
                    const url = await getDownloadURL(task.snapshot.ref);
                    setImageUrl(url);
                    resolve();
                });
            });
        } catch (err) {
            console.error('Image upload failed:', err);
        } finally {
            setUploading(false);
        }
    };

    const handlePost = async () => {
        if (!text.trim() && !imageUrl) return;
        setPosting(true);
        try {
            await createPost(user.uid, text.trim(), imageUrl || undefined);
            setText('');
            setImageUrl(null);
            onClose();
        } catch (err) {
            console.error('Post failed:', err);
        } finally {
            setPosting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-start justify-center pt-20 p-4" onClick={onClose}>
            <div className="bg-sideline-darker border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
                    <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 text-sideline-text-muted">
                        <X className="w-5 h-5" />
                    </button>
                    <button
                        onClick={handlePost}
                        disabled={posting || (!text.trim() && !imageUrl)}
                        className="px-5 py-1.5 bg-sideline-primary hover:bg-sideline-primary-hover text-white text-sm font-semibold rounded-full disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md shadow-sideline-primary/20"
                    >
                        {posting ? 'Posting...' : 'Post'}
                    </button>
                </div>

                {/* Compose */}
                <div className="p-4">
                    <div className="flex gap-3">
                        <div className="w-10 h-10 rounded-full bg-sideline-gray overflow-hidden flex items-center justify-center text-sm font-medium text-sideline-text-muted shrink-0">
                            {user.photoURL ? (
                                <img src={user.photoURL} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <span>{(user.displayName || 'U').charAt(0).toUpperCase()}</span>
                            )}
                        </div>
                        <div className="flex-1">
                            <textarea
                                value={text}
                                onChange={e => setText(e.target.value)}
                                placeholder="What's happening?"
                                className="w-full bg-transparent text-white placeholder-sideline-text-muted resize-none focus:outline-none text-lg leading-relaxed min-h-[120px]"
                                autoFocus
                                maxLength={500}
                            />

                            {imageUrl && (
                                <div className="relative mt-2 rounded-xl overflow-hidden border border-white/10">
                                    <img src={imageUrl} alt="Preview" className="w-full max-h-60 object-cover" />
                                    <button
                                        onClick={() => setImageUrl(null)}
                                        className="absolute top-2 right-2 p-1 bg-black/60 rounded-full text-white hover:bg-black/80"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
                    <div className="flex items-center gap-2">
                        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                        <button
                            onClick={() => fileRef.current?.click()}
                            disabled={uploading}
                            className="p-2 text-sideline-primary hover:bg-sideline-primary/10 rounded-full transition-colors"
                        >
                            {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Image className="w-5 h-5" />}
                        </button>
                        <div className="flex items-center gap-1 text-xs text-sideline-text-muted">
                            <Globe className="w-3.5 h-3.5" /> Everyone can reply
                        </div>
                    </div>
                    <span className="text-xs text-sideline-text-muted">{text.length}/500</span>
                </div>
            </div>
        </div>
    );
}
