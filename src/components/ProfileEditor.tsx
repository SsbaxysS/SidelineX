import { useState, useRef } from 'react';
import { X, Camera, Save, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { storage } from '../firebase';
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { updateProfile } from 'firebase/auth';
import { auth } from '../firebase';

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export function ProfileEditor({ isOpen, onClose }: Props) {
    const { user } = useAuthStore();
    const { users, updateUserProfile } = useChatStore();

    const profile = user ? users[user.uid] : null;

    const [displayName, setDisplayName] = useState(profile?.displayName || '');
    const [bio, setBio] = useState(profile?.bio || '');
    const [saving, setSaving] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [uploadingBanner, setUploadingBanner] = useState(false);

    const avatarInputRef = useRef<HTMLInputElement>(null);
    const bannerInputRef = useRef<HTMLInputElement>(null);

    if (!isOpen || !user) return null;

    const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingAvatar(true);
        try {
            const fileRef = storageRef(storage, `avatars/${user.uid}/${Date.now()}_${file.name}`);
            const task = uploadBytesResumable(fileRef, file);
            await new Promise<void>((resolve, reject) => {
                task.on('state_changed', null, reject, async () => {
                    const url = await getDownloadURL(task.snapshot.ref);
                    await updateUserProfile(user.uid, { photoURL: url });
                    await updateProfile(auth.currentUser!, { photoURL: url });
                    resolve();
                });
            });
        } catch (err) {
            console.error('Avatar upload failed:', err);
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingBanner(true);
        try {
            const fileRef = storageRef(storage, `banners/${user.uid}/${Date.now()}_${file.name}`);
            const task = uploadBytesResumable(fileRef, file);
            await new Promise<void>((resolve, reject) => {
                task.on('state_changed', null, reject, async () => {
                    const url = await getDownloadURL(task.snapshot.ref);
                    await updateUserProfile(user.uid, { bannerURL: url });
                    resolve();
                });
            });
        } catch (err) {
            console.error('Banner upload failed:', err);
        } finally {
            setUploadingBanner(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await updateUserProfile(user.uid, {
                displayName: displayName.trim(),
                bio: bio.trim()
            });
            if (displayName.trim() !== user.displayName) {
                await updateProfile(auth.currentUser!, { displayName: displayName.trim() });
            }
            onClose();
        } catch (err) {
            console.error('Save failed:', err);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-sideline-darker border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>

                {/* Banner */}
                <div className="relative h-36 bg-gradient-to-r from-sideline-primary/30 to-indigo-600/30 overflow-hidden group">
                    {profile?.bannerURL && (
                        <img src={profile.bannerURL} alt="Banner" className="w-full h-full object-cover" />
                    )}
                    <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" onChange={handleBannerUpload} />
                    <button
                        onClick={() => bannerInputRef.current?.click()}
                        className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                        {uploadingBanner ? <Loader2 className="w-6 h-6 text-white animate-spin" /> : <Camera className="w-6 h-6 text-white" />}
                    </button>
                </div>

                {/* Avatar overlay */}
                <div className="px-6 -mt-12 relative z-10 flex items-end gap-4">
                    <div className="relative group">
                        <div className="w-24 h-24 rounded-full border-4 border-sideline-darker bg-sideline-gray overflow-hidden shadow-xl">
                            {profile?.photoURL ? (
                                <img src={profile.photoURL} alt="Avatar" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-3xl text-sideline-text-muted font-bold bg-sideline-gray">
                                    {(profile?.displayName || 'U').charAt(0).toUpperCase()}
                                </div>
                            )}
                        </div>
                        <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                        <button
                            onClick={() => avatarInputRef.current?.click()}
                            className="absolute inset-0 rounded-full flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            {uploadingAvatar ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Camera className="w-5 h-5 text-white" />}
                        </button>
                    </div>
                    <div className="flex-1 flex justify-end pb-2">
                        <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 text-sideline-text-muted">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Form */}
                <div className="px-6 py-5 space-y-4">
                    <div>
                        <label className="text-xs font-semibold text-sideline-text-muted uppercase tracking-wider mb-1.5 block">Display Name</label>
                        <input
                            value={displayName}
                            onChange={e => setDisplayName(e.target.value)}
                            className="w-full bg-sideline-gray/50 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:ring-2 focus:ring-sideline-primary/50 focus:outline-none"
                            maxLength={32}
                        />
                    </div>

                    <div>
                        <label className="text-xs font-semibold text-sideline-text-muted uppercase tracking-wider mb-1.5 block">Bio</label>
                        <textarea
                            value={bio}
                            onChange={e => setBio(e.target.value)}
                            className="w-full bg-sideline-gray/50 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:ring-2 focus:ring-sideline-primary/50 focus:outline-none resize-none"
                            rows={3}
                            maxLength={160}
                            placeholder="Tell the world about yourself..."
                        />
                        <p className="text-right text-[10px] text-sideline-text-muted mt-1">{bio.length}/160</p>
                    </div>

                    <div className="text-xs text-sideline-text-muted">
                        <span className="font-medium">Email:</span> {profile?.email}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-white/5 flex justify-end">
                    <button
                        onClick={handleSave}
                        disabled={saving || !displayName.trim()}
                        className="px-6 py-2.5 bg-sideline-primary hover:bg-sideline-primary-hover text-white text-sm font-medium rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md shadow-sideline-primary/20 flex items-center gap-2"
                    >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
}
