'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useCollections } from '@/hooks/useCollections';
import { useRunwaySelection } from '@/hooks/useRunwaySelection';

interface RunwayLook { image: string; title: string; description?: string; href: string; }

const RunwayCard = ({ look, className = "" }: { look: RunwayLook, className?: string }) => (
    <div className={`relative group ${className}`}>
        <Link href={look.href} className="block relative w-full h-full overflow-hidden">
            <img
                src={look.image}
                alt={look.title}
                className="w-full h-full object-cover transition-transform duration-[1.5s] group-hover:scale-110"
                loading="lazy"
            />

            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover:opacity-60 transition-opacity duration-500" />

            {/* Floating Action Button */}
            <div className="absolute top-4 right-4 md:top-6 md:right-6 w-10 h-10 md:w-12 md:h-12 rounded-full border border-white/20 backdrop-blur-md flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-all duration-500 rotate-0 lg:rotate-45 lg:group-hover:rotate-0 bg-white/10 lg:bg-transparent">
                <ArrowUpRight size={20} className="text-white" />
            </div>

            {/* Content */}
            <div className="absolute bottom-6 left-6 md:bottom-8 md:left-8 translate-y-0 lg:translate-y-4 lg:group-hover:translate-y-0 transition-transform duration-500">
                <span className="text-3xl md:text-4xl font-black uppercase font-display tracking-tight block mb-2 text-white">{look.title}</span>
                {look.description ? (
                    <span className="text-[10px] md:text-xs tracking-[0.2em] font-bold text-white/70 uppercase border border-white/30 px-3 py-1 rounded-full">{look.description}</span>
                ) : null}
            </div>
        </Link>
    </div>
);

// Deck geometry (desktop), in vw.
const CARD_W_VW = 24;
const DECK_LEFT_VW = 3;
const ROW_START_VW = 31;
const GAP_VW = 4;
const TILTS = [-3, 2.5, -1.5, 3, -2.5, 1.5];

function DeckCard({ look, index, count, vw, progress }: {
    look: RunwayLook; index: number; count: number; vw: number; progress: MotionValue<number>;
}) {
    const px = (v: number) => (v * vw) / 100;
    const step = px(CARD_W_VW + GAP_VW);
    const rowStart = px(ROW_START_VW);
    const deckX = px(DECK_LEFT_VW) + (index + 1) * px(0.45);
    const tilt = TILTS[index % TILTS.length];
    const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    // s < 0: waiting in the row · 0..1: flying + folding · > 1: on the deck
    const s = useTransform(progress, (p) => Math.min(count, Math.max(0, p * count * 1.05)) - index);
    const x = useTransform(s, (v) => (v <= 0 ? rowStart - v * step : v >= 1 ? deckX : rowStart + (deckX - rowStart) * ease(v)));
    const rotateY = useTransform(s, (v) => (v > 0 && v < 1 ? -Math.sin(Math.PI * v) * 38 : 0));
    const rotate = useTransform(s, (v) => (v <= 0 ? 0 : tilt * Math.min(1, ease(Math.min(1, v)))));
    const scale = useTransform(s, (v) => (v > 0 && v < 1 ? 1 + Math.sin(Math.PI * v) * 0.04 : 1));
    return (
        <motion.div
            className="absolute top-1/2 left-0 rounded-[5px] overflow-hidden shadow-xl will-change-transform"
            style={{
                x, rotateY, rotate, scale, y: '-50%',
                width: `${CARD_W_VW}vw`, height: `${CARD_W_VW * 1.5}vw`, maxHeight: '78vh',
                zIndex: 10 + index, transformOrigin: 'left center',
            }}
        >
            <RunwayCard look={look} className="h-full w-full" />
        </motion.div>
    );
}

const Runway = () => {
    const collections = useCollections();
    const selected = useRunwaySelection();
    const chosen = selected.length ? collections.filter((c) => selected.includes(c.title)) : collections;
    const looks: RunwayLook[] = chosen.map((c) => ({
        image: c.image,
        title: c.title,
        href: `/shop?collection=${encodeURIComponent(c.title)}`,
    }));
    // Desktop: deck animation — progress over the pinned section.
    const targetRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: targetRef });
    const [vw, setVw] = useState(1280);
    useEffect(() => {
        const on = () => setVw(window.innerWidth);
        on();
        window.addEventListener('resize', on);
        return () => window.removeEventListener('resize', on);
    }, []);
    const n = looks.length;

    return (
        <>
            {/* MOBILE LAYOUT: Native Horizontal Scroll (Snap) */}
            <section className="lg:hidden pt-2 pb-2 bg-white text-black dark:bg-neutral-950 dark:text-white overflow-hidden">
                {/* Horizontal Scroll Container */}
                <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar px-4 gap-4 pb-4">
                    {looks.map((look, i) => (
                        <div key={i} className="snap-center shrink-0 w-[85vw] mx-auto">
                            <RunwayCard look={look} className="aspect-[3/4] rounded-none" />
                        </div>
                    ))}
                </div>
            </section>

            {/* DESKTOP LAYOUT: cards fold one by one onto a fixed "Obsession of GODS" card */}
            <section
                ref={targetRef}
                className="hidden lg:block relative bg-white text-black dark:bg-neutral-950 dark:text-white"
                style={{ height: `${100 + Math.max(1, n) * 45}vh` }}
            >
                <div className="sticky top-0 h-screen overflow-hidden" style={{ perspective: '1800px' }}>
                    <div className="absolute inset-0 bg-white dark:bg-neutral-950 -z-10" />

                    {/* Fixed base card of the deck */}
                    <div
                        className="absolute top-1/2 -translate-y-1/2 rounded-[5px] bg-black text-white flex flex-col items-center justify-center text-center shadow-2xl dark:ring-1 dark:ring-white/15"
                        style={{ left: `${DECK_LEFT_VW}vw`, width: `${CARD_W_VW}vw`, height: `${CARD_W_VW * 1.5}vw`, maxHeight: '78vh', zIndex: 1 }}
                    >
                        <span className="text-[1.1vw] font-bold tracking-[0.45em] uppercase text-white/60 mb-[1vw]">Obsession of</span>
                        <span className="text-[5.2vw] font-black uppercase font-display leading-none tracking-wide">GODS</span>
                        <span className="mt-[1.4vw] h-px w-[5vw] bg-white/40" />
                    </div>

                    {/* Cards: slide left, fold (rotateY) and land on the deck; reverse on scroll up */}
                    {looks.map((look, i) => (
                        <DeckCard key={look.title + i} look={look} index={i} count={n} vw={vw} progress={scrollYProgress} />
                    ))}

                    {/* Scroll Progress Indicator */}
                    <div className="absolute bottom-10 left-20 right-20 flex items-center gap-8">
                        <span className="text-xs font-bold tracking-widest uppercase text-black/40 dark:text-white/40">Scroll to Explore</span>
                        <div className="h-[1px] bg-black/10 dark:bg-white/10 flex-1 relative overflow-hidden">
                            <motion.div style={{ width: scrollYProgress, scaleX: scrollYProgress }} className="absolute inset-0 bg-red-500 origin-left" />
                        </div>
                        <span className="text-xs font-bold tracking-widest uppercase text-black/40 dark:text-white/40">01 — {String(looks.length).padStart(2, '0')}</span>
                    </div>
                </div>
            </section>
        </>
    );
};

export default Runway;
