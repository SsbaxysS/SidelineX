import { useState } from 'react';

const EMOJI_CATEGORIES = {
    'Smileys': ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '😊', '😇', '🥰', '😍', '🤩', '😘', '😋', '😛', '😜', '🤪', '😝', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '😮‍💨', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🥴', '😵', '🤯', '🥳', '🥸', '😎', '🤓', '🧐'],
    'Gestures': ['👍', '👎', '👊', '✊', '🤛', '🤜', '🤝', '👏', '🙌', '👐', '🤲', '🙏', '✌️', '🤞', '🤟', '🤘', '👌', '🤌', '🤏', '👈', '👉', '👆', '👇', '☝️', '✋', '🤚', '🖐️', '🖖', '👋', '🤙', '💪', '🦾', '🖕'],
    'Hearts': ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟'],
    'Objects': ['🔥', '⭐', '✨', '💫', '🌟', '💥', '💢', '💯', '🎉', '🎊', '🎈', '🎁', '🏆', '🥇', '🥈', '🥉', '⚽', '🏀', '🎮', '🎵', '🎶', '🔔', '📌', '💡', '📎', '✏️', '📝', '💻', '📱', '⏰'],
    'Nature': ['🌸', '🌺', '🌻', '🌹', '🌷', '🌴', '🌳', '🍀', '🌿', '🍁', '🍂', '🌊', '🌈', '☀️', '🌙', '⭐', '🌍', '💧', '❄️', '🌪️']
};

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥', '👏', '🎉'];

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (emoji: string) => void;
    position?: 'above' | 'below';
}

export function EmojiPicker({ isOpen, onClose, onSelect, position = 'above' }: Props) {
    const [activeCategory, setActiveCategory] = useState<string>('Smileys');
    const [search, setSearch] = useState('');

    if (!isOpen) return null;

    const categories = Object.keys(EMOJI_CATEGORIES);
    const currentEmojis = EMOJI_CATEGORIES[activeCategory as keyof typeof EMOJI_CATEGORIES] || [];

    return (
        <div
            className={`absolute z-50 ${position === 'above' ? 'bottom-full mb-2' : 'top-full mt-2'} right-0 w-80 bg-sideline-darker border border-white/10 rounded-xl shadow-2xl overflow-hidden`}
            onClick={e => e.stopPropagation()}
        >
            {/* Search */}
            <div className="p-2 border-b border-white/5">
                <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search emoji..."
                    className="w-full bg-sideline-gray/50 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-sideline-text-muted focus:outline-none focus:ring-1 focus:ring-sideline-primary/50"
                    autoFocus
                />
            </div>

            {/* Category Tabs */}
            <div className="flex px-2 pt-1 gap-1 border-b border-white/5 pb-1 overflow-x-auto no-scrollbar">
                {categories.map(cat => (
                    <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={`px-2 py-1 text-[10px] rounded-md font-medium whitespace-nowrap transition-colors ${activeCategory === cat ? 'bg-sideline-primary/20 text-sideline-primary' : 'text-sideline-text-muted hover:text-white hover:bg-white/5'}`}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Emoji Grid */}
            <div className="p-2 h-48 overflow-y-auto">
                <div className="grid grid-cols-8 gap-0.5">
                    {currentEmojis.map(emoji => (
                        <button
                            key={emoji}
                            onClick={() => { onSelect(emoji); onClose(); }}
                            className="w-8 h-8 flex items-center justify-center text-xl hover:bg-white/10 rounded-md transition-colors"
                        >
                            {emoji}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

// Quick reaction bar shown on message hover
export function QuickReactionBar({ onReact }: { onReact: (emoji: string) => void }) {
    return (
        <div className="flex items-center gap-0.5 bg-sideline-darker/95 border border-white/10 rounded-full px-1 py-0.5 shadow-lg">
            {QUICK_REACTIONS.map(emoji => (
                <button
                    key={emoji}
                    onClick={() => onReact(emoji)}
                    className="w-7 h-7 flex items-center justify-center text-sm hover:bg-white/10 rounded-full transition-colors"
                >
                    {emoji}
                </button>
            ))}
        </div>
    );
}
