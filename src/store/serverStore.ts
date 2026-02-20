import { create } from 'zustand';
import { db } from '../firebase';
import { ref, onValue, push, set as setFirebase, serverTimestamp, update, remove } from 'firebase/database';

export interface ServerRole {
    id: string;
    name: string;
    color: string;
    permissions: number; // bitfield
}

export interface Channel {
    id: string;
    serverId: string;
    name: string;
    type: 'text' | 'voice' | 'announcements';
    topic?: string;
    categoryId?: string;
    position: number;
}

export interface Category {
    id: string;
    serverId: string;
    name: string;
    position: number;
}

export interface Server {
    id: string;
    name: string;
    iconUrl?: string | null;
    ownerId: string;
    createdAt: number;
    members: Record<string, string>; // userId: roleId
    inviteCode?: string;
}

// Permission bits
export const Permissions = {
    SEND_MESSAGES: 1 << 0,
    MANAGE_MESSAGES: 1 << 1,
    MANAGE_CHANNELS: 1 << 2,
    MANAGE_ROLES: 1 << 3,
    KICK_MEMBERS: 1 << 4,
    BAN_MEMBERS: 1 << 5,
    MANAGE_SERVER: 1 << 6,
    ADMIN: 0xFF, // all permissions
};

interface ServerState {
    servers: Server[];
    channels: Channel[];
    categories: Category[];
    roles: Record<string, ServerRole[]>; // serverId: roles[]
    activeServerId: string | null;
    activeChannelId: string | null;

    setActiveServer: (serverId: string | null) => void;
    setActiveChannel: (channelId: string | null) => void;

    // Server CRUD
    createServer: (name: string, ownerId: string) => Promise<string>;
    updateServer: (serverId: string, updates: Partial<Pick<Server, 'name' | 'iconUrl'>>) => Promise<void>;
    deleteServer: (serverId: string) => Promise<void>;
    joinServer: (serverId: string, userId: string) => Promise<void>;
    leaveServer: (serverId: string, userId: string) => Promise<void>;

    // Channel CRUD
    createChannel: (serverId: string, name: string, type: Channel['type'], categoryId?: string) => Promise<string>;
    updateChannel: (serverId: string, channelId: string, updates: Partial<Pick<Channel, 'name' | 'topic'>>) => Promise<void>;
    deleteChannel: (serverId: string, channelId: string) => Promise<void>;

    // Category CRUD
    createCategory: (serverId: string, name: string) => Promise<string>;
    deleteCategory: (serverId: string, categoryId: string) => Promise<void>;

    // Invite
    generateInviteCode: (serverId: string) => Promise<string>;
    joinByInvite: (inviteCode: string, userId: string) => Promise<string | null>;

    // Listeners
    initServerListeners: (currentUserId: string) => () => void;
}

export const useServerStore = create<ServerState>((set, get) => ({
    servers: [],
    channels: [],
    categories: [],
    roles: {},
    activeServerId: null,
    activeChannelId: null,

    setActiveServer: (serverId) => set({ activeServerId: serverId, activeChannelId: null }),
    setActiveChannel: (channelId) => set({ activeChannelId: channelId }),

    // ──────────── Server CRUD ────────────

    createServer: async (name, ownerId) => {
        const newRef = push(ref(db, 'servers'));
        const serverId = newRef.key!;

        // Create server
        await setFirebase(ref(db, `servers/${serverId}`), {
            name,
            iconUrl: null,
            ownerId,
            createdAt: serverTimestamp(),
            members: { [ownerId]: 'owner' },
            inviteCode: serverId.slice(0, 8)
        });

        // Create default "general" text channel
        const channelRef = push(ref(db, `serverChannels/${serverId}`));
        await setFirebase(ref(db, `serverChannels/${serverId}/${channelRef.key}`), {
            name: 'general',
            type: 'text',
            topic: 'General discussion',
            position: 0
        });

        return serverId;
    },

    updateServer: async (serverId, updates) => {
        await update(ref(db, `servers/${serverId}`), updates);
    },

    deleteServer: async (serverId) => {
        await remove(ref(db, `servers/${serverId}`));
        await remove(ref(db, `serverChannels/${serverId}`));
        await remove(ref(db, `serverCategories/${serverId}`));
        await remove(ref(db, `serverMessages/${serverId}`));
        const state = get();
        if (state.activeServerId === serverId) {
            set({ activeServerId: null, activeChannelId: null });
        }
    },

    joinServer: async (serverId, userId) => {
        await setFirebase(ref(db, `servers/${serverId}/members/${userId}`), 'member');
    },

    leaveServer: async (serverId, userId) => {
        await remove(ref(db, `servers/${serverId}/members/${userId}`));
        const state = get();
        if (state.activeServerId === serverId) {
            set({ activeServerId: null, activeChannelId: null });
        }
    },

    // ──────────── Channel CRUD ────────────

    createChannel: async (serverId, name, type, categoryId) => {
        const channelRef = push(ref(db, `serverChannels/${serverId}`));
        const channelData: Record<string, any> = {
            name,
            type,
            position: get().channels.filter(c => c.serverId === serverId).length
        };
        if (categoryId) channelData.categoryId = categoryId;
        await setFirebase(ref(db, `serverChannels/${serverId}/${channelRef.key}`), channelData);
        return channelRef.key!;
    },

    updateChannel: async (serverId, channelId, updates) => {
        await update(ref(db, `serverChannels/${serverId}/${channelId}`), updates);
    },

    deleteChannel: async (serverId, channelId) => {
        await remove(ref(db, `serverChannels/${serverId}/${channelId}`));
        await remove(ref(db, `serverMessages/${serverId}/${channelId}`));
        const state = get();
        if (state.activeChannelId === channelId) {
            set({ activeChannelId: null });
        }
    },

    // ──────────── Category CRUD ────────────

    createCategory: async (serverId, name) => {
        const catRef = push(ref(db, `serverCategories/${serverId}`));
        await setFirebase(ref(db, `serverCategories/${serverId}/${catRef.key}`), {
            name,
            position: get().categories.filter(c => c.serverId === serverId).length
        });
        return catRef.key!;
    },

    deleteCategory: async (serverId, categoryId) => {
        await remove(ref(db, `serverCategories/${serverId}/${categoryId}`));
    },

    // ──────────── Invite ────────────

    generateInviteCode: async (serverId) => {
        const code = Math.random().toString(36).substring(2, 10);
        await update(ref(db, `servers/${serverId}`), { inviteCode: code });
        return code;
    },

    joinByInvite: async (inviteCode, userId) => {
        const state = get();
        const server = state.servers.find(s => s.inviteCode === inviteCode);
        if (server) {
            await setFirebase(ref(db, `servers/${server.id}/members/${userId}`), 'member');
            return server.id;
        }
        return null;
    },

    // ──────────── Listeners ────────────

    initServerListeners: (currentUserId) => {
        const unsubs: (() => void)[] = [];

        // Listen to all servers where user is a member
        const serversRef = ref(db, 'servers');
        const unsubServers = onValue(serversRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const allServers: Server[] = Object.entries(data)
                    .map(([id, val]: [string, any]) => ({ id, ...val }))
                    .filter((s: Server) => s.members && s.members[currentUserId]);
                set({ servers: allServers });

                // Listen to channels for each server
                allServers.forEach(server => {
                    const chRef = ref(db, `serverChannels/${server.id}`);
                    const unsubCh = onValue(chRef, (snap) => {
                        const chData = snap.val();
                        const serverChannels: Channel[] = chData
                            ? Object.entries(chData).map(([id, val]: [string, any]) => ({ id, serverId: server.id, ...val }))
                            : [];

                        set(state => ({
                            channels: [
                                ...state.channels.filter(c => c.serverId !== server.id),
                                ...serverChannels
                            ]
                        }));
                    });
                    unsubs.push(unsubCh);

                    // Listen to categories
                    const catRef = ref(db, `serverCategories/${server.id}`);
                    const unsubCat = onValue(catRef, (snap) => {
                        const catData = snap.val();
                        const serverCategories: Category[] = catData
                            ? Object.entries(catData).map(([id, val]: [string, any]) => ({ id, serverId: server.id, ...val }))
                            : [];

                        set(state => ({
                            categories: [
                                ...state.categories.filter(c => c.serverId !== server.id),
                                ...serverCategories
                            ]
                        }));
                    });
                    unsubs.push(unsubCat);
                });
            } else {
                set({ servers: [] });
            }
        });
        unsubs.push(unsubServers);

        return () => unsubs.forEach(u => u());
    }
}));
