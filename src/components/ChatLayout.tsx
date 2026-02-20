import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { CallOverlay } from './CallOverlay';
import { ServerSidebar } from './ServerSidebar';
import { ChannelList } from './ChannelList';
import { GlobalSearch } from './GlobalSearch';
import { useServerStore } from '../store/serverStore';

export function ChatLayout() {
    const { activeServerId } = useServerStore();

    return (
        <div className="flex h-screen bg-sideline-darker overflow-hidden">
            {/* Discord-like server icon strip */}
            <ServerSidebar />

            {/* Show ChannelList if a server is active, otherwise show DM Sidebar */}
            {activeServerId ? (
                <ChannelList />
            ) : (
                <Sidebar />
            )}

            {/* Main content area */}
            <main className="flex-1 flex flex-col min-w-0 bg-sideline-dark border-l border-white/5 relative z-10 shadow-2xl shadow-black">
                <Outlet />
            </main>

            <CallOverlay />
            <GlobalSearch />
        </div>
    );
}
