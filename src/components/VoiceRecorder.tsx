import { useState, useRef } from 'react';
import { Mic, Send, X, Loader2 } from 'lucide-react';
import { storage } from '../firebase';
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

interface Props {
    chatId: string;
    onSend: (voiceUrl: string) => void;
}

export function VoiceRecorder({ chatId, onSend }: Props) {
    const [isRecording, setIsRecording] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [duration, setDuration] = useState(0);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunksRef.current.push(e.data);
            };

            mediaRecorder.onstop = async () => {
                stream.getTracks().forEach(t => t.stop());
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                await uploadVoice(blob);
            };

            mediaRecorder.start();
            setIsRecording(true);
            setDuration(0);
            timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
        } catch (err) {
            console.error('Mic access denied:', err);
        }
    };

    const stopRecording = () => {
        mediaRecorderRef.current?.stop();
        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);
    };

    const cancelRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop());
            mediaRecorderRef.current = null;
        }
        setIsRecording(false);
        setDuration(0);
        if (timerRef.current) clearInterval(timerRef.current);
        chunksRef.current = [];
    };

    const uploadVoice = async (blob: Blob) => {
        setIsUploading(true);
        try {
            const fileRef = storageRef(storage, `voice_messages/${chatId}/${Date.now()}.webm`);
            const task = uploadBytesResumable(fileRef, blob);
            await new Promise<void>((resolve, reject) => {
                task.on('state_changed', null, reject, async () => {
                    const url = await getDownloadURL(task.snapshot.ref);
                    onSend(url);
                    resolve();
                });
            });
        } catch (err) {
            console.error('Voice upload failed:', err);
        } finally {
            setIsUploading(false);
            setDuration(0);
        }
    };

    const formatDuration = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

    if (isUploading) {
        return (
            <div className="flex items-center gap-2 px-3 py-2 bg-sideline-primary/10 rounded-xl">
                <Loader2 className="w-4 h-4 text-sideline-primary animate-spin" />
                <span className="text-xs text-sideline-primary font-medium">Sending voice...</span>
            </div>
        );
    }

    if (isRecording) {
        return (
            <div className="flex items-center gap-3 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-xl">
                <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
                <span className="text-sm text-red-400 font-mono font-medium">{formatDuration(duration)}</span>
                <div className="flex-1" />
                <button onClick={cancelRecording} className="p-1.5 text-sideline-text-muted hover:text-white rounded-full hover:bg-white/10">
                    <X className="w-4 h-4" />
                </button>
                <button onClick={stopRecording} className="p-1.5 bg-sideline-primary text-white rounded-full hover:bg-sideline-primary-hover">
                    <Send className="w-4 h-4" />
                </button>
            </div>
        );
    }

    return (
        <button
            onClick={startRecording}
            className="p-3 text-sideline-text-muted hover:text-sideline-primary transition-colors shrink-0"
            title="Record voice message"
        >
            <Mic className="w-5 h-5" />
        </button>
    );
}
