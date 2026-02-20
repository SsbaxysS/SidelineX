import { useState } from 'react';
import { X, ZoomIn, ZoomOut, Download, ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
    images: string[];
    initialIndex?: number;
    isOpen: boolean;
    onClose: () => void;
}

export function ImageLightbox({ images, initialIndex = 0, isOpen, onClose }: Props) {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [zoom, setZoom] = useState(1);

    if (!isOpen || images.length === 0) return null;

    const handlePrev = () => { setCurrentIndex(i => (i > 0 ? i - 1 : images.length - 1)); setZoom(1); };
    const handleNext = () => { setCurrentIndex(i => (i < images.length - 1 ? i + 1 : 0)); setZoom(1); };

    return (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[60] flex items-center justify-center" onClick={onClose}>
            {/* Controls */}
            <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
                <button onClick={(e) => { e.stopPropagation(); setZoom(z => Math.min(z + 0.5, 3)); }} className="p-2 bg-white/10 rounded-full hover:bg-white/20 text-white">
                    <ZoomIn className="w-5 h-5" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); setZoom(z => Math.max(z - 0.5, 0.5)); }} className="p-2 bg-white/10 rounded-full hover:bg-white/20 text-white">
                    <ZoomOut className="w-5 h-5" />
                </button>
                <a href={images[currentIndex]} download target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="p-2 bg-white/10 rounded-full hover:bg-white/20 text-white">
                    <Download className="w-5 h-5" />
                </a>
                <button onClick={onClose} className="p-2 bg-white/10 rounded-full hover:bg-white/20 text-white">
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Image */}
            <div className="max-w-[90vw] max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
                <img
                    src={images[currentIndex]}
                    alt=""
                    className="transition-transform duration-200 cursor-grab"
                    style={{ transform: `scale(${zoom})` }}
                />
            </div>

            {/* Navigation */}
            {images.length > 1 && (
                <>
                    <button onClick={(e) => { e.stopPropagation(); handlePrev(); }} className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 rounded-full hover:bg-white/20 text-white">
                        <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleNext(); }} className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 rounded-full hover:bg-white/20 text-white">
                        <ChevronRight className="w-6 h-6" />
                    </button>
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
                        {images.map((_, i) => (
                            <button key={i} onClick={(e) => { e.stopPropagation(); setCurrentIndex(i); }} className={`w-2 h-2 rounded-full transition-colors ${i === currentIndex ? 'bg-white' : 'bg-white/30'}`} />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
