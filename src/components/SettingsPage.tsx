import { useState } from 'react';
import { X, Moon, Sun, Bell, Shield, Globe, ChevronRight, LogOut } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { useThemeStore } from '../store/themeStore';
import { useI18nStore } from '../store/i18nStore';
import { useNotificationStore } from '../store/notificationStore';

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export function SettingsPage({ isOpen, onClose }: Props) {
    const { user } = useAuthStore();
    const { users } = useChatStore();
    const navigate = useNavigate();

    const { currentTheme, setTheme } = useThemeStore();
    const { locale, setLocale } = useI18nStore();
    const { addToast } = useNotificationStore();

    const [activeTab, setActiveTab] = useState<'general' | 'notifications' | 'privacy'>('general');

    // Local mock state for other settings
    const [notifSound, setNotifSound] = useState(true);
    const [notifDesktop, setNotifDesktop] = useState(false);
    const [showOnline, setShowOnline] = useState(true);
    const [readReceipts, setReadReceipts] = useState(true);

    const isDark = currentTheme.id !== 'light';

    const handleToggleSetting = (setter: (v: boolean) => void, val: boolean, name: string) => {
        setter(val);
        addToast({ title: 'Settings Saved', body: `${name} updated successfully.`, type: 'system' });
    };

    if (!isOpen || !user) return null;

    const profile = users[user.uid];

    const handleLogout = async () => {
        await signOut(auth);
        onClose();
        navigate('/login');
    };

    const tabs = [
        { id: 'general' as const, label: 'General', icon: Sun },
        { id: 'notifications' as const, label: 'Notifications', icon: Bell },
        { id: 'privacy' as const, label: 'Privacy', icon: Shield },
    ];

    const ToggleSwitch = ({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) => (
        <button
            onClick={() => onChange(!value)}
            className={`w-11 h-6 rounded-full relative transition-colors ${value ? 'bg-sideline-primary' : 'bg-white/10'}`}
        >
            <div className={`w-5 h-5 rounded-full bg-white shadow-md absolute top-0.5 transition-transform ${value ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
        </button>
    );

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-sideline-darker border border-white/10 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[85vh] flex" onClick={e => e.stopPropagation()}>

                {/* Left: Tabs */}
                <div className="w-52 bg-sideline-dark/50 border-r border-white/5 p-4 flex flex-col shrink-0">
                    {/* Profile mini */}
                    <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/5">
                        <div className="w-10 h-10 rounded-full bg-sideline-gray overflow-hidden">
                            {profile?.photoURL ? (
                                <img src={profile.photoURL} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-sm font-bold text-sideline-text-muted">
                                    {(profile?.displayName || 'U').charAt(0).toUpperCase()}
                                </div>
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-white truncate">{profile?.displayName}</p>
                            <p className="text-[10px] text-sideline-text-muted truncate">{profile?.email}</p>
                        </div>
                    </div>

                    {/* Tab buttons */}
                    <div className="space-y-1 flex-1">
                        {tabs.map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${activeTab === tab.id
                                    ? 'bg-sideline-primary/15 text-sideline-primary'
                                    : 'text-sideline-text-muted hover:bg-white/5 hover:text-white'
                                    }`}
                            >
                                <tab.icon className="w-4 h-4" />
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Logout */}
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:bg-red-400/10 transition-colors"
                    >
                        <LogOut className="w-4 h-4" /> Log Out
                    </button>
                </div>

                {/* Right: Content */}
                <div className="flex-1 overflow-y-auto">
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 sticky top-0 bg-sideline-darker/90 backdrop-blur-xl z-10">
                        <h2 className="text-lg font-semibold text-white">
                            {activeTab === 'general' && 'General Settings'}
                            {activeTab === 'notifications' && 'Notification Settings'}
                            {activeTab === 'privacy' && 'Privacy & Security'}
                        </h2>
                        <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 text-sideline-text-muted">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="p-6 space-y-6">
                        {activeTab === 'general' && (
                            <>
                                <div>
                                    <h3 className="text-sm font-semibold text-white mb-4">Appearance</h3>
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                {isDark ? <Moon className="w-5 h-5 text-sideline-primary" /> : <Sun className="w-5 h-5 text-yellow-500" />}
                                                <div>
                                                    <p className="text-sm text-white">Dark Mode</p>
                                                    <p className="text-xs text-sideline-text-muted">Use dark theme across the application</p>
                                                </div>
                                            </div>
                                            <ToggleSwitch value={isDark} onChange={(val) => setTheme(val ? 'default' : 'light')} />
                                        </div>
                                    </div>
                                </div>

                                <div className="border-t border-white/5 pt-6">
                                    <h3 className="text-sm font-semibold text-white mb-4">Language</h3>
                                    <button
                                        onClick={() => setLocale(locale === 'en' ? 'ru' : 'en')}
                                        className="w-full flex items-center justify-between p-3 bg-sideline-gray/30 rounded-xl border border-white/5 hover:bg-white/5 transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            <Globe className="w-5 h-5 text-sideline-text-muted" />
                                            <span className="text-sm text-white">{locale === 'en' ? 'English' : 'Русский'}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs text-sideline-primary">Tap to switch</span>
                                            <ChevronRight className="w-4 h-4 text-sideline-text-muted" />
                                        </div>
                                    </button>
                                </div>
                            </>
                        )}

                        {activeTab === 'notifications' && (
                            <>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm text-white">Sound Effects</p>
                                            <p className="text-xs text-sideline-text-muted">Play sounds for incoming messages</p>
                                        </div>
                                        <ToggleSwitch value={notifSound} onChange={(v) => handleToggleSetting(setNotifSound, v, 'Sound Effects')} />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm text-white">Desktop Notifications</p>
                                            <p className="text-xs text-sideline-text-muted">Show browser notifications for new messages</p>
                                        </div>
                                        <ToggleSwitch value={notifDesktop} onChange={(v) => handleToggleSetting(setNotifDesktop, v, 'Desktop Notifications')} />
                                    </div>
                                </div>
                            </>
                        )}

                        {activeTab === 'privacy' && (
                            <>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm text-white">Online Status</p>
                                            <p className="text-xs text-sideline-text-muted">Show when you are online to others</p>
                                        </div>
                                        <ToggleSwitch value={showOnline} onChange={(v) => handleToggleSetting(setShowOnline, v, 'Online Status')} />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm text-white">Read Receipts</p>
                                            <p className="text-xs text-sideline-text-muted">Let others know when you have read their messages</p>
                                        </div>
                                        <ToggleSwitch value={readReceipts} onChange={(v) => handleToggleSetting(setReadReceipts, v, 'Read Receipts')} />
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
