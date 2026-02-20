import { Palette, Check } from 'lucide-react';
import { useThemeStore } from '../store/themeStore';

export function ThemeEditor() {
    const { currentTheme, presets, setTheme } = useThemeStore();

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
                <Palette className="w-5 h-5 text-sideline-primary" />
                <h3 className="text-sm font-semibold text-white">Theme</h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
                {presets.map(theme => (
                    <button
                        key={theme.id}
                        onClick={() => setTheme(theme.id)}
                        className={`relative rounded-xl border p-3 text-left transition-all ${currentTheme.id === theme.id
                                ? 'border-sideline-primary ring-1 ring-sideline-primary/30'
                                : 'border-white/10 hover:border-white/20'
                            }`}
                        style={{ backgroundColor: theme.darker }}
                    >
                        {currentTheme.id === theme.id && (
                            <div className="absolute top-2 right-2 w-5 h-5 bg-sideline-primary rounded-full flex items-center justify-center">
                                <Check className="w-3 h-3 text-white" />
                            </div>
                        )}
                        <div className="flex gap-1.5 mb-2">
                            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: theme.primary }} />
                            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: theme.accent }} />
                            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: theme.gray }} />
                        </div>
                        <p className="text-xs font-medium" style={{ color: theme.text }}>{theme.name}</p>
                        <div className="flex gap-0.5 mt-1.5">
                            <div className="h-1 flex-1 rounded-full" style={{ backgroundColor: theme.dark }} />
                            <div className="h-1 flex-1 rounded-full" style={{ backgroundColor: theme.gray }} />
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}
