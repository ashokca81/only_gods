import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { readFile } from 'fs/promises';
import path from 'path';
import { getServerSupabase } from '@/lib/supabase/server';

export const runtime = 'nodejs';

// Social share card (WhatsApp / Facebook / X / Telegram): 1200×630 JPEG with the
// product photo, name, price and logo. JPEG because WhatsApp often skips WebP.
const W = 1200;
const H = 630;
const num = (n: number) => Math.round(n).toLocaleString('en-IN');

// Card fonts have no ₹ glyph → draw it (lucide "indian-rupee" path).
function Rupee({ size, color, stroke = 2.4 }: { size: number; color: string; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3h12" /><path d="M6 8h12" /><path d="m6 13 8.5 8" /><path d="M6 13h3" /><path d="M9 13c6.667 0 6.667-10 0-10" />
    </svg>
  );
}

async function toJpegDataUrl(buf: Buffer, w: number, h: number) {
  const out = await sharp(buf).resize(w, h, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82 }).toBuffer();
  return `data:image/jpeg;base64,${out.toString('base64')}`;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getServerSupabase();
  const { data } = supabase
    ? await supabase.from('products').select('name, price, original_price, image, images, category').eq('id', id).single()
    : { data: null };
  const p = data as { name: string; price: number; original_price: number | null; image: string; images: string[] | null; category: string | null } | null;
  if (!p) return new Response('Not found', { status: 404 });

  let photo: string | null = null;
  try {
    const src = p.images?.[0] || p.image;
    if (src) photo = await toJpegDataUrl(Buffer.from(await (await fetch(src)).arrayBuffer()), 630, 630);
  } catch { /* card still renders without the photo */ }
  const fontDir = path.join(process.cwd(), 'public', 'gill-sans-2');
  const fonts: { name: string; data: ArrayBuffer; weight: 500 | 700; style: 'normal' }[] = [];
  for (const [file, weight] of [['Gill Sans Medium.otf', 500], ['Gill Sans Bold.otf', 700]] as const) {
    try {
      const b = await readFile(path.join(fontDir, file));
      fonts.push({ name: 'Gill Sans', data: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, weight, style: 'normal' });
    } catch { /* fall back to the default font */ }
  }
  let logo: string | null = null;
  try {
    const l = await readFile(path.join(process.cwd(), 'public', 'dark_logo.png'));
    logo = `data:image/png;base64,${l.toString('base64')}`;
  } catch { /* ignore */ }

  p.name = p.name.replace(/\s+/g, ' ').trim();
  const price = Number(p.price) || 0;
  const mrp = p.original_price != null && Number(p.original_price) > price ? Number(p.original_price) : null;

  const png = new ImageResponse(
    (
      <div style={{ width: W, height: H, display: 'flex', background: '#ffffff', fontFamily: fonts.length ? 'Gill Sans' : undefined, fontWeight: 500 }}>
        <div style={{ width: 630, height: 630, display: 'flex', background: '#f2f2f2' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo && <img src={photo} width={630} height={630} alt="" style={{ objectFit: 'cover' }} />}
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '56px 52px' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo ? <img src={logo} height={64} alt="" style={{ objectFit: 'contain', alignSelf: 'flex-start' }} /> : <div style={{ fontSize: 28, fontWeight: 800 }}>ONLY GODS</div>}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {p.category && <div style={{ fontSize: 22, letterSpacing: 4, color: '#777', textTransform: 'uppercase', marginBottom: 14 }}>{p.category}</div>}
            <div style={{ fontSize: p.name.length > 34 ? 44 : 54, fontWeight: 700, lineHeight: 1.08, color: '#111', textTransform: 'uppercase', letterSpacing: 1 }}>{p.name}</div>
            <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 26 }}>
              <div style={{ display: 'flex', alignItems: 'center', fontSize: 50, fontWeight: 700, color: '#111' }}>
                <Rupee size={40} color="#111" stroke={2.6} />{num(price)}
              </div>
              {mrp && (
                <div style={{ display: 'flex', alignItems: 'center', fontSize: 30, color: '#999', textDecoration: 'line-through', marginLeft: 20 }}>
                  <Rupee size={24} color="#999" />{num(mrp)}
                </div>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: 24, color: '#555' }}>theonlygods.com</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#fff', background: '#111', padding: '12px 26px', borderRadius: 5 }}>SHOP NOW</div>
          </div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: fonts.length ? fonts : undefined },
  );

  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
