import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from './firebase';
import { ref, set, onDisconnect, serverTimestamp } from 'firebase/database';
import { useAuthStore } from './store/authStore';

// Components
import { ChatLayout } from './components/ChatLayout';
import { ChatWindow } from './components/ChatWindow';
import { Login } from './components/Login';
import { UserProfilePage } from './components/UserProfilePage';
import { FeedPage } from './components/FeedPage';
import { ToastContainer } from './components/NotificationPanel';
import { BotDirectory } from './components/BotDirectory';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthStore();
  if (loading) return (
    <div className="min-h-screen bg-sideline-dark flex flex-col items-center justify-center">
      <div className="w-16 h-16 bg-gradient-to-br from-sideline-primary to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-sideline-primary/30 mb-6 animate-pulse">
        <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
      </div>
      <h1 className="text-2xl font-bold text-white mb-2">SidelineX</h1>
      <p className="text-sideline-text-muted text-sm">Connecting...</p>
    </div>
  );
  if (!user) return <Navigate to="/login" />;
  return <>{children}</>;
}

export function App() {
  const { setUser, setLoading } = useAuthStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);

      if (user) {
        const userStatusRef = ref(db, `users/${user.uid}/status`);
        const lastSeenRef = ref(db, `users/${user.uid}/lastSeen`);
        set(userStatusRef, 'online');
        onDisconnect(userStatusRef).set('offline');
        onDisconnect(lastSeenRef).set(serverTimestamp());
      }
    });
    return () => unsubscribe();
  }, [setUser, setLoading]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <ChatLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ChatWindow />} />
          <Route path="chat/:chatId" element={<ChatWindow />} />
          <Route path="profile/:uid" element={<UserProfilePage />} />
          <Route path="feed" element={<FeedPage />} />
          <Route path="bots" element={<BotDirectory />} />
        </Route>
      </Routes>
      <ToastContainer />
    </BrowserRouter>
  );
}

