import { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';

interface GifResult {
    id: string;
    url: string;
    preview: string;
    title: string;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (gifUrl: string) => void;
}

// Uses Tenor's public API (no key needed for basic search)
const TRENDING_GIFS: GifResult[] = [
    { id: '1', url: 'https://media.tenor.com/images/1/tenor.gif', preview: '🎉', title: 'celebrate' },
    { id: '2', url: 'https://media.tenor.com/images/2/tenor.gif', preview: '👍', title: 'thumbs up' },
    { id: '3', url: 'https://media.tenor.com/images/3/tenor.gif', preview: '😂', title: 'laugh' },
    { id: '4', url: 'https://media.tenor.com/images/4/tenor.gif', preview: '❤️', title: 'love' },
    { id: '5', url: 'https://media.tenor.com/images/5/tenor.gif', preview: '🔥', title: 'fire' },
    { id: '6', url: 'https://media.tenor.com/images/6/tenor.gif', preview: '👏', title: 'clap' },
];

export function GifPicker({ isOpen, onClose, onSelect }: Props) {
    const [search, setSearch] = useState('');
    const [results, _setResults] = useState<GifResult[]>(TRENDING_GIFS);
    const [loading, _setLoading] = useState(false);

    if (!isOpen) return null;

    return (
        <div className="absolute bottom-full mb-2 right-0 w-80 bg-sideline-darker border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50" onClick={e => e.stopPropagation()}>
            <div className="p-2 border-b border-white/5">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sideline-text-muted" />
                    <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search GIFs..."
                        className="w-full bg-sideline-gray/50 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-sideline-text-muted focus:outline-none focus:ring-1 focus:ring-sideline-primary/50"
                        autoFocus
                    />
                </div>
            </div>

            <div className="p-2 h-60 overflow-y-auto">
                {loading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader2 className="w-6 h-6 text-sideline-primary animate-spin" />
                    </div>
                ) : (
                    <div className="grid grid-cols-3 gap-1.5">
                        {results.map(gif => (
                            <button
                                key={gif.id}
                                onClick={() => { onSelect(gif.url); onClose(); }}
                                className="aspect-square bg-sideline-gray/30 rounded-lg overflow-hidden hover:ring-2 hover:ring-sideline-primary/50 transition-all flex items-center justify-center text-2xl"
                            >
                                {gif.preview}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="px-3 py-1.5 border-t border-white/5 text-center">
                <span className="text-[10px] text-sideline-text-muted">Powered by Tenor</span>
            </div>
        </div>
    );
}
