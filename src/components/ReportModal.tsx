import { useState } from 'react';
import { X, Flag, ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { db } from '../firebase';
import { ref, push, set as setFirebase, serverTimestamp } from 'firebase/database';

interface ReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    targetUserId: string;
    targetType: 'user' | 'message' | 'post';
    targetId?: string;
}

const REPORT_REASONS = [
    'Spam or misleading',
    'Harassment or bullying',
    'Hate speech',
    'Violence or threats',
    'Inappropriate content',
    'Impersonation',
    'Other'
];

export function ReportModal({ isOpen, onClose, targetUserId, targetType, targetId }: ReportModalProps) {
    const { user } = useAuthStore();
    const [reason, setReason] = useState('');
    const [details, setDetails] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);

    if (!isOpen || !user) return null;

    const handleSubmit = async () => {
        if (!reason) return;
        setLoading(true);
        try {
            const reportRef = push(ref(db, 'reports'));
            await setFirebase(ref(db, `reports/${reportRef.key}`), {
                reporterId: user.uid,
                targetUserId,
                targetType,
                targetId: targetId || null,
                reason,
                details: details.trim() || null,
                status: 'pending',
                timestamp: serverTimestamp()
            });
            setSubmitted(true);
        } catch (err) {
            console.error('Report failed:', err);
        } finally {
            setLoading(false);
        }
    };

    if (submitted) {
        return (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
                <div className="bg-sideline-darker border border-white/10 rounded-2xl w-full max-w-sm p-8 text-center shadow-2xl" onClick={e => e.stopPropagation()}>
                    <ShieldAlert className="w-12 h-12 text-green-500 mx-auto mb-3" />
                    <h2 className="text-lg font-bold text-white mb-1">Report Submitted</h2>
                    <p className="text-sm text-sideline-text-muted mb-4">Thank you. Our moderation team will review this report.</p>
                    <button onClick={onClose} className="px-6 py-2 bg-sideline-primary text-white text-sm rounded-xl font-medium">Done</button>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-sideline-darker border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                    <div className="flex items-center gap-2">
                        <Flag className="w-5 h-5 text-red-400" />
                        <h2 className="text-base font-semibold text-white">Report {targetType}</h2>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 text-sideline-text-muted">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4 space-y-3">
                    {REPORT_REASONS.map(r => (
                        <button
                            key={r}
                            onClick={() => setReason(r)}
                            className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm transition-colors ${reason === r ? 'border-red-500/50 bg-red-500/10 text-white' : 'border-white/5 text-sideline-text-muted hover:bg-white/5 hover:text-white'
                                }`}
                        >
                            {r}
                        </button>
                    ))}
                    <textarea
                        value={details}
                        onChange={e => setDetails(e.target.value)}
                        placeholder="Additional details (optional)..."
                        className="w-full bg-sideline-gray/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-sideline-text-muted focus:ring-2 focus:ring-red-500/30 focus:outline-none resize-none h-20"
                    />
                </div>

                <div className="px-6 py-4 border-t border-white/5 flex justify-end">
                    <button
                        onClick={handleSubmit}
                        disabled={!reason || loading}
                        className="px-6 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors"
                    >
                        {loading ? 'Submitting...' : 'Submit Report'}
                    </button>
                </div>
            </div>
        </div>
    );
}

// Block user utility
export async function blockUser(currentUserId: string, targetUserId: string) {
    await setFirebase(ref(db, `blocks/${currentUserId}/${targetUserId}`), true);
}

export async function unblockUser(currentUserId: string, targetUserId: string) {
    const { remove } = await import('firebase/database');
    await remove(ref(db, `blocks/${currentUserId}/${targetUserId}`));
}
