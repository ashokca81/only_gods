'use client';

import { useEffect, useRef, useState } from 'react';
import { Share2, Link2, Check, X } from 'lucide-react';
import { toast } from 'sonner';

const WA = 'M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3M12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4c-1-1.6-1.5-3.4-1.5-5.2C2.2 6.6 6.6 2.2 12 2.2c2.6 0 5.1 1 6.9 2.9 1.8 1.8 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8M20.5 3.5C18.2 1.2 15.2 0 12 0 5.4 0 .1 5.3.1 11.9c0 2.1.5 4.1 1.6 5.9L0 24l6.3-1.7c1.7.9 3.7 1.4 5.7 1.4 6.6 0 11.9-5.3 11.9-11.9 0-3.2-1.2-6.2-3.4-8.3';

/** Share a product: phone → native share sheet; computer → WhatsApp/Facebook/X/Telegram/Copy. */
export default function ShareProduct({
  name, price, className = '', align = 'right', variant = 'floating',
}: {
  name: string; price?: string; className?: string; align?: 'left' | 'right';
  variant?: 'floating' | 'row'; // floating = round button on a photo · row = square button beside ❤️
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [up, setUp] = useState(false); // open the menu upwards when there is no room below
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const url = () => {
    const u = new URL(window.location.href);
    u.search = ''; u.hash = '';
    return u.toString();
  };
  const text = `${name}${price ? ` — ${price}` : ''} | ONLY GODS`;

  const share = async () => {
    // Touch devices: the OS share sheet (WhatsApp, Instagram, Telegram…).
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: text, text, url: url() }); } catch { /* cancelled */ }
      return;
    }
    const r = box.current?.getBoundingClientRect();
    if (r) { const below = window.innerHeight - r.bottom, above = r.top - 64; setUp(below < 250 && above > below); }
    setOpen((o) => !o);
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(url()); setCopied(true); toast.success('Link copied'); setTimeout(() => setCopied(false), 1800); }
    catch { toast.error('Could not copy'); }
  };

  const links = () => {
    const u = encodeURIComponent(url());
    const t = encodeURIComponent(text);
    return [
      { label: 'WhatsApp', href: `https://wa.me/?text=${t}%20${u}`, color: '#25D366', icon: <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d={WA} /></svg> },
      { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, color: '#1877F2', icon: <span className="font-black text-base leading-none">f</span> },
      { label: 'X', href: `https://twitter.com/intent/tweet?text=${t}&url=${u}`, color: '#000000', icon: <span className="font-black text-sm leading-none">𝕏</span> },
      { label: 'Telegram', href: `https://t.me/share/url?url=${u}&text=${t}`, color: '#229ED9', icon: <span className="font-black text-sm leading-none">✈</span> },
    ];
  };

  return (
    <div ref={box} className={className || "relative"}>
      <button
        type="button"
        onClick={share}
        title="Share this product"
        aria-label="Share this product"
        className={variant === 'row'
          ? 'w-10 h-10 lg:w-11 lg:h-12 shrink-0 border border-border rounded-xl flex items-center justify-center hover:bg-secondary transition-colors'
          : 'w-10 h-10 rounded-full bg-white/90 text-black shadow-md backdrop-blur-md flex items-center justify-center hover:bg-white hover:scale-105 transition-all'}
      >
        <Share2 size={variant === 'row' ? 17 : 18} />
      </button>
      {open && (
        <div className={`absolute ${align === 'left' ? 'left-0' : 'right-0'} ${up ? 'bottom-full mb-2' : 'top-full mt-2'} z-40 w-60 rounded-[5px] border border-border bg-background text-foreground shadow-xl p-2`}>
          <div className="flex items-center justify-between px-1 pb-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Share</span>
            <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground" aria-label="Close"><X size={14} /></button>
          </div>
          {links().map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-[5px] px-2 py-1.5 text-sm hover:bg-secondary">
              <span className="w-7 h-7 rounded-full flex items-center justify-center text-white" style={{ background: l.color }}>{l.icon}</span>
              {l.label}
            </a>
          ))}
          <button onClick={copy} className="w-full flex items-center gap-3 rounded-[5px] px-2 py-1.5 text-sm hover:bg-secondary">
            <span className="w-7 h-7 rounded-full flex items-center justify-center bg-secondary">{copied ? <Check size={15} /> : <Link2 size={15} />}</span>
            {copied ? 'Copied!' : 'Copy link'}
          </button>
        </div>
      )}
    </div>
  );
}
