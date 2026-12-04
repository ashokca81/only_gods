import type { Metadata } from 'next';
import { getServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const supabase = await getServerSupabase();
  if (!supabase) return {};

  const { data } = await supabase
    .from('products')
    .select('name, description, price, original_price, category')
    .eq('id', id)
    .single();

  const p = data as { name?: string; description?: string; price?: number; original_price?: number | null; category?: string | null } | null;
  if (!p?.name) return {};

  // Absolute www URLs (apex redirects; crawlers like WhatsApp prefer no hops).
  const site = (process.env.NEXT_PUBLIC_SHARE_URL || 'https://www.theonlygods.com').replace(/\/$/, '');
  const url = `${site}/product/${id}`;
  const card = `${site}/api/og/product/${id}`; // 1200×630 JPEG share card
  const price = Number(p.price) || 0;
  const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
  const mrp = p.original_price != null && Number(p.original_price) > price ? Number(p.original_price) : null;
  const priceLine = price ? `${inr(price)}${mrp ? ` (MRP ${inr(mrp)})` : ''}` : '';
  const title = `${p.name}${priceLine ? ` — ${inr(price)}` : ''} | ONLY GODS`;
  const body = (p.description ?? '').replace(/\s+/g, ' ').trim() || `Shop ${p.name} at ONLY GODS — premium, limited-edition pieces.`;
  const desc = `${priceLine ? `${priceLine} · ` : ''}${body}`.slice(0, 200);

  return {
    title,
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: 'ONLY GODS',
      title,
      description: desc,
      url,
      images: [{ url: card, secureUrl: card, width: 1200, height: 630, type: 'image/jpeg', alt: p.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: desc,
      images: [card],
    },
  };
}

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return children;
}
