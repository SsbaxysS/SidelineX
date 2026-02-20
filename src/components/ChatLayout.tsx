import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { CallOverlay } from './CallOverlay';

export function ChatLayout() {
    return (
        <div className="flex h-screen bg-sideline-darker overflow-hidden">
            <Sidebar />
            <main className="flex-1 flex flex-col min-w-0 bg-sideline-dark border-l border-white/5 relative z-10 shadow-2xl shadow-black">
                <Outlet />
            </main>
            <CallOverlay />
        </div>
    );
}
