import { useEffect, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { Phone, PhoneOff, Video } from 'lucide-react';
import { ZegoUIKitPrebuilt } from '@zegocloud/zego-uikit-prebuilt';

// NOTE: Ideally these should be in a .env file
const ZEGO_APP_ID = 1927574965;
const ZEGO_SERVER_SECRET = "0b6641b2f522fea7f6d2f68644580863";

export function CallOverlay() {
    const { user } = useAuthStore();
    const { chats, acceptCall, rejectCall, endCall, users } = useChatStore();

    const activeChatWithCall = chats.find(c => c.activeCall && c.activeCall.status !== 'ended');

    if (!activeChatWithCall || !user) return null;

    const activeCall = activeChatWithCall.activeCall!;
    const isCaller = activeCall.callerId === user.uid;

    // Find info about the other participant
    const otherUserId = Object.keys(activeChatWithCall.participants).find(id => id !== user.uid);
    const otherUser = otherUserId ? users[otherUserId] : null;
    const otherUserName = otherUser?.displayName || 'Unknown User';

    if (activeCall.status === 'ringing') {
        return (
            <div className="fixed inset-0 bg-[#0a0f1d]/95 backdrop-blur-xl z-50 flex flex-col items-center justify-center text-white">

                {/* User Avatar */}
                <div className="w-32 h-32 mb-8 rounded-full overflow-hidden bg-gradient-to-tr from-sideline-primary to-indigo-500 flex items-center justify-center shadow-[0_0_40px_rgba(99,102,241,0.3)] animate-pulse">
                    {otherUser?.photoURL ? (
                        <img src={otherUser.photoURL} alt={otherUserName} className="w-full h-full object-cover" />
                    ) : (
                        <span className="text-5xl font-medium">{otherUserName.charAt(0).toUpperCase()}</span>
                    )}
                </div>

                <h2 className="text-3xl font-bold mb-2">{otherUserName}</h2>
                <p className="text-sideline-text-muted mb-12 text-lg">
                    {isCaller ? 'Calling...' : `Incoming ${activeCall.type} call...`}
                </p>

                <div className="flex items-center gap-8 shadow-2xl">
                    {isCaller ? (
                        <button
                            onClick={() => endCall(activeChatWithCall.id)}
                            className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95"
                        >
                            <PhoneOff className="w-8 h-8 text-white" />
                        </button>
                    ) : (
                        <>
                            <button
                                onClick={() => rejectCall(activeChatWithCall.id)}
                                className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95"
                            >
                                <PhoneOff className="w-8 h-8 text-white" />
                            </button>
                            <button
                                onClick={() => acceptCall(activeChatWithCall.id)}
                                className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 animate-bounce"
                            >
                                {activeCall.type === 'video' ? <Video className="w-8 h-8 text-white" /> : <Phone className="w-8 h-8 text-white" />}
                            </button>
                        </>
                    )}
                </div>
            </div>
        );
    }

    if (activeCall.status === 'accepted') {
        return (
            <ZegoRoom
                callId={activeCall.callId}
                isVideo={activeCall.type === 'video'}
                onLeave={() => endCall(activeChatWithCall.id)}
            />
        );
    }

    return null;
}

function ZegoRoom({ callId, isVideo, onLeave }: { callId: string, isVideo: boolean, onLeave: () => void }) {
    const { user } = useAuthStore();
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!containerRef.current || !user) return;

        const myMeeting = async (element: HTMLDivElement) => {
            // Generate Kit Token
            const kitToken = ZegoUIKitPrebuilt.generateKitTokenForTest(
                ZEGO_APP_ID,
                ZEGO_SERVER_SECRET,
                callId,
                user.uid,
                user.displayName || 'User'
            );

            // Create instance object from Kit Token.
            const zp = ZegoUIKitPrebuilt.create(kitToken);

            // Start the call
            zp.joinRoom({
                container: element,
                scenario: {
                    mode: ZegoUIKitPrebuilt.OneONoneCall,
                },
                turnOnMicrophoneWhenJoining: true,
                turnOnCameraWhenJoining: isVideo,
                showPreJoinView: false,
                layout: "Auto",
                onLeaveRoom: () => {
                    onLeave(); // Trigger callback which updates firebase
                }
            });
        };

        myMeeting(containerRef.current);

        return () => {
            // Optional cleanup if component unmounts unexpectedly before onLeaveRoom is visually triggered
        };
    }, [callId, isVideo, user, onLeave]);

    return (
        <div className="fixed inset-0 z-50 bg-[#0a0f1d] flex flex-col">
            <div ref={containerRef} className="w-full h-full" />
        </div>
    );
}
