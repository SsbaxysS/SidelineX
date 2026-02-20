import { create } from 'zustand';

export interface ThemeConfig {
    id: string;
    name: string;
    primary: string;
    primaryHover: string;
    dark: string;
    darker: string;
    gray: string;
    text: string;
    textMuted: string;
    accent: string;
}

const PRESET_THEMES: ThemeConfig[] = [
    {
        id: 'default', name: 'SidelineX Dark',
        primary: '#6366f1', primaryHover: '#818cf8',
        dark: '#0f1729', darker: '#0a0f1e',
        gray: '#1e293b', text: '#e2e8f0', textMuted: '#64748b', accent: '#22d3ee'
    },
    {
        id: 'oled', name: 'OLED Black',
        primary: '#6366f1', primaryHover: '#818cf8',
        dark: '#000000', darker: '#000000',
        gray: '#111111', text: '#ffffff', textMuted: '#555555', accent: '#22d3ee'
    },
    {
        id: 'light', name: 'Light Mode',
        primary: '#6366f1', primaryHover: '#4f46e5',
        dark: '#f8fafc', darker: '#f1f5f9',
        gray: '#e2e8f0', text: '#0f172a', textMuted: '#64748b', accent: '#06b6d4'
    },
    {
        id: 'midnight', name: 'Midnight Blue',
        primary: '#3b82f6', primaryHover: '#60a5fa',
        dark: '#0c1929', darker: '#071224',
        gray: '#152238', text: '#e2e8f0', textMuted: '#5b7a9e', accent: '#38bdf8'
    },
    {
        id: 'rose', name: 'Rosé Gold',
        primary: '#f43f5e', primaryHover: '#fb7185',
        dark: '#1c0f14', darker: '#140a0f',
        gray: '#2d1a22', text: '#fce7f3', textMuted: '#9f6578', accent: '#fda4af'
    },
    {
        id: 'emerald', name: 'Emerald Forest',
        primary: '#10b981', primaryHover: '#34d399',
        dark: '#0a1f15', darker: '#061210',
        gray: '#1a3028', text: '#d1fae5', textMuted: '#6b8f7e', accent: '#6ee7b7'
    },
];

interface ThemeState {
    currentTheme: ThemeConfig;
    presets: ThemeConfig[];
    setTheme: (themeId: string) => void;
    setCustomTheme: (theme: ThemeConfig) => void;
    applyTheme: (theme: ThemeConfig) => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
    currentTheme: PRESET_THEMES[0],
    presets: PRESET_THEMES,

    setTheme: (themeId) => {
        const theme = PRESET_THEMES.find(t => t.id === themeId);
        if (theme) {
            set({ currentTheme: theme });
            get().applyTheme(theme);
            localStorage.setItem('sidelinex-theme', themeId);
        }
    },

    setCustomTheme: (theme) => {
        set({ currentTheme: theme });
        get().applyTheme(theme);
    },

    applyTheme: (theme) => {
        const root = document.documentElement;
        root.style.setProperty('--color-primary', theme.primary);
        root.style.setProperty('--color-primary-hover', theme.primaryHover);
        root.style.setProperty('--color-dark', theme.dark);
        root.style.setProperty('--color-darker', theme.darker);
        root.style.setProperty('--color-gray', theme.gray);
        root.style.setProperty('--color-text', theme.text);
        root.style.setProperty('--color-text-muted', theme.textMuted);
        root.style.setProperty('--color-accent', theme.accent);
    }
}));
