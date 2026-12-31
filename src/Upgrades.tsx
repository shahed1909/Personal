import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { House, PackageSearch, PlayCircle, RefreshCw, UserRound, X } from 'lucide-react';
import { supabase } from './lib/supabase';
import './upgrades.css';

type Banner = { id: string; title: string; body: string; cta_label: string | null; cta_url: string | null; image_url: string | null };

// Shown only while the promo_banners table has no active banner.
const fallback: Banner[] = [
  { id: 'a', title: 'ফ্রি ফায়ার ডায়মন্ড টপ-আপ', body: 'প্যাকেজ বেছে নিন, bKash বা Nagad-এ পেমেন্ট করুন', cta_label: 'প্যাকেজ দেখুন', cta_url: '/packages', image_url: null },
  { id: 'b', title: 'কীভাবে অর্ডার করবেন?', body: 'ধাপে ধাপে নিয়ম দেখে নিন', cta_label: 'টিউটোরিয়াল', cta_url: '/tutorial', image_url: null },
  { id: 'c', title: 'অর্ডারের অবস্থা দেখুন', body: 'অর্ডার আইডি দিয়ে যেকোনো সময় ট্র্যাক করুন', cta_label: 'ট্র্যাক করুন', cta_url: '/track', image_url: null },
];

export function OfferSlider() {
  const [slides, setSlides] = useState<Banner[]>(fallback);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    supabase.from('promo_banners').select('id,title,body,cta_label,cta_url,image_url').eq('is_active', true).order('sort_order')
      .then(({ data }) => { if (data?.length) { setSlides(data as Banner[]); setIndex(0); } });
  }, []);
  useEffect(() => {
    if (slides.length < 2) return;
    const timer = setTimeout(() => setIndex((index + 1) % slides.length), 4000);
    return () => clearTimeout(timer);
  }, [index, slides.length]);
  return <section className="offer wrap" aria-label="অফার">
    <div className="offer-window"><div className="offer-track" style={{ transform: `translateX(-${index * 100}%)` }}>
      {slides.map(s => <div className="offer-slide" key={s.id} style={s.image_url ? { backgroundImage: `linear-gradient(90deg,rgba(8,13,20,.85),rgba(8,13,20,.2)),url("${s.image_url}")` } : undefined}>
        <strong>{s.title}</strong><span>{s.body}</span>
        {s.cta_url && (s.cta_url.startsWith('/')
          ? <Link className="button button-small" to={s.cta_url}>{s.cta_label || 'দেখুন'}</Link>
          : /^https:\/\//.test(s.cta_url) && <a className="button button-small" href={s.cta_url} target="_blank" rel="noopener noreferrer">{s.cta_label || 'দেখুন'}</a>)}
      </div>)}
    </div></div>
    <div className="offer-dots">{slides.map((s, i) => <button key={s.id} type="button" aria-label={`অফার ${i + 1}`} className={i === index ? 'on' : ''} onClick={() => setIndex(i)} />)}</div>
  </section>;
}

export function BottomNav({ signedIn }: { signedIn: boolean }) {
  return <nav className="bottom-nav" aria-label="নিচের মেনু">
    <NavLink to="/" end><House /><span>হোম</span></NavLink>
    <NavLink to="/tutorial"><PlayCircle /><span>টিউটোরিয়াল</span></NavLink>
    <NavLink to="/track"><PackageSearch /><span>অর্ডার ট্র্যাক</span></NavLink>
    <NavLink to={signedIn ? '/dashboard' : '/login'}><UserRound /><span>{signedIn ? 'অ্যাকাউন্ট' : 'লগইন'}</span></NavLink>
  </nav>;
}

const steps = [
  ['অ্যাকাউন্ট খুলুন', 'নাম, মোবাইল নম্বর, ইমেইল ও পাসওয়ার্ড দিয়ে অ্যাকাউন্ট খুলুন বা লগইন করুন।'],
  ['প্যাকেজ বেছে নিন', 'ডায়মন্ড বা মেম্বারশিপ থেকে পছন্দের প্যাকেজে “এখনই কিনুন” চাপুন।'],
  ['Free Fire UID লিখুন', 'গেমের প্রোফাইল থেকে UID কপি করে বসান এবং ভালো করে মিলিয়ে নিন।'],
  ['Send Money করুন', 'bKash বা Nagad থেকে 01616859151 নম্বরে মোট টাকা Send Money করুন।'],
  ['তথ্য জমা দিন', 'যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি ও Transaction ID লিখে জমা দিন।'],
  ['অর্ডার ট্র্যাক করুন', 'পেমেন্ট যাচাইয়ের পর ডায়মন্ড দেওয়া হয়। অ্যাকাউন্টে অর্ডারের অবস্থা দেখতে পারবেন।'],
];

export function TutorialPage() {
  const [video, setVideo] = useState('');
  useEffect(() => {
    supabase.from('site_settings').select('value').eq('key', 'tutorial_video').maybeSingle().then(({ data }) => {
      const id = String((data?.value as { youtube_id?: string } | undefined)?.youtube_id || '');
      if (/^[A-Za-z0-9_-]{11}$/.test(id)) setVideo(id);
    });
  }, []);
  return <main className="page-main wrap">
    <h1>অর্ডার করার <em>নিয়ম</em></h1>
    {video && <iframe className="tutorial-video" src={`https://www.youtube-nocookie.com/embed/${video}`} title="টিউটোরিয়াল ভিডিও" allow="encrypted-media; picture-in-picture" allowFullScreen />}
    <ol className="tutorial-steps">{steps.map(([title, text]) => <li key={title}><b>{title}</b><p>{text}</p></li>)}</ol>
    <Link className="button" to="/packages">প্যাকেজ দেখুন</Link>
  </main>;
}

type Notice = { id: string; title: string; message: string };

export function NoticeBar() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [hidden, setHidden] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('dhbd-hidden-notices') || '[]'); } catch { return []; }
  });
  useEffect(() => {
    supabase.from('notices').select('id,title,message').eq('is_active', true).order('created_at', { ascending: false })
      .then(({ data }) => setNotices((data as Notice[]) ?? []));
  }, []);
  const visible = notices.filter(n => !hidden.includes(n.id));
  if (!visible.length) return null;
  const text = visible.map(n => [n.title, n.message].filter(Boolean).join(': ')).join('   •   ');
  function close() {
    const next = [...hidden, ...visible.map(n => n.id)];
    setHidden(next);
    localStorage.setItem('dhbd-hidden-notices', JSON.stringify(next));
  }
  return <div className="notice-bar wrap" role="status">
    <span className="notice-label"><i />NOTICE</span>
    <div className="notice-window"><span style={{ animationDuration: `${Math.max(12, text.length / 5)}s` }}>{text}</span></div>
    <button type="button" aria-label="নোটিশ বন্ধ করুন" onClick={close}><X size={18} /></button>
  </div>;
}

// Original battle-royale style artwork. Put your own picture at public/tile-<key>.jpg to replace it.
const categories = [
  { key: 'uid', to: '/packages', art: 'ডায়মন্ড', sub: 'UID টপ-আপ', name: 'FF UID ডায়মন্ড', sky: '#0c4a6e' },
  { key: 'weekly', to: '/weekly-membership', art: 'উইকলি', sub: 'মেম্বারশিপ', name: 'উইকলি মেম্বারশিপ', sky: '#4c1d95' },
  { key: 'monthly', to: '/monthly-membership', art: 'মান্থলি', sub: 'মেম্বারশিপ', name: 'মান্থলি মেম্বারশিপ', sky: '#7f1d1d' },
  { key: 'weekly-lite', to: '/weekly-lite', art: 'উইকলি', sub: 'লাইট', name: 'উইকলি লাইট', sky: '#064e3b' },
  { key: 'levelup', to: '/level-up-pass', art: 'লেভেল আপ', sub: 'পাস', name: 'লেভেল আপ পাস', sky: '#831843' },
];

const gem = (x: number, y: number, size: number) => <g transform={`translate(${x} ${y}) scale(${size})`}>
  <path d="M-10-10h20l9 10L0 20-19 0z" fill="#67e8f9" />
  <path d="M-19 0h38L0 20z" fill="#0ea5e9" />
  <path d="M-10-10l4 10 6-10 6 10 4-10M-6 0l6 20 6-20M-19 0h38" fill="none" stroke="#ecfeff" strokeWidth=".9" />
</g>;

const badge = (label: string) => <g>
  <path d="M74 4l11 6v13l-11 6-11-6V10z" fill="#fbbf24" stroke="#7c2d12" strokeWidth="2" />
  <text x="74" y="21" textAnchor="middle" fontSize="12" fontWeight="800" fill="#2a1000">{label}</text>
</g>;

function tileObject(kind: string) {
  if (kind === 'uid') return <>{gem(45, 39, 1.45)}{gem(19, 61, .55)}{gem(72, 60, .6)}</>;
  if (kind === 'weekly') return <>
    <path d="M14 31C14 6 76 6 76 31q-8-7-15.5 0-8-7-15.5 0-8-7-15.5 0-8-7-15.5 0z" fill="#fb923c" stroke="#fff7ed" strokeWidth="1" />
    <path d="M14 31l20 18M29.500 31L40 49M60.500 31L50 49M76 31L56 49" stroke="#fed7aa" strokeWidth=".8" />
    <rect x="29" y="48" width="32" height="23" rx="2" fill="#a16207" stroke="#fde68a" strokeWidth="1.5" />
    <path d="M29 48l32 23M61 48L29 71" stroke="#713f12" strokeWidth="2.5" />
    {gem(45, 58, .45)}{badge('7')}
  </>;
  if (kind === 'monthly') return <>
    <path d="M17 45l5-20h46l5 20z" fill="#78350f" stroke="#fbbf24" strokeWidth="1.500" />
    {gem(29, 42, .6)}{gem(61, 42, .6)}{gem(45, 36, .85)}
    <rect x="17" y="45" width="56" height="26" rx="3" fill="#92400e" stroke="#fbbf24" strokeWidth="1.500" />
    <path d="M28 45v26M62 45v26M17 53h56" stroke="#fbbf24" strokeWidth="2" />
    <rect x="40" y="49" width="10" height="11" rx="2" fill="#fde047" />
    {badge('30')}
  </>;
  if (kind === 'weekly-lite') return <>
    <path d="M45 16l26 13v28L45 71 19 57V29z" fill="#14532d" stroke="#86efac" strokeWidth="1.500" />
    <path d="M19 29l26 13 26-13M45 42v29" fill="none" stroke="#86efac" strokeWidth="1" />
    <path d="M51 20L33 46h11l-6 22 21-31H47z" fill="#fde047" stroke="#7c2d12" strokeWidth="1.500" strokeLinejoin="round" />
    {gem(18, 66, .45)}{gem(73, 65, .45)}
  </>;
  return <>
    <path d="M45 11l28 10v20c0 16-12 25-28 32-16-7-28-16-28-32V21z" fill="#881337" stroke="#fbbf24" strokeWidth="2.500" />
    <path d="M32 36l13-11 13 11M32 48l13-11 13 11M32 60l13-11 13 11" fill="none" stroke="#fde047" strokeWidth="5" strokeLinejoin="round" />
  </>;
}

function TileArt({ kind, sky }: { kind: string; sky: string }) {
  return <svg viewBox="0 0 90 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id={`sky-${kind}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={sky} /><stop offset=".65" stopColor="#170b08" /><stop offset="1" stopColor="#7c2d12" />
      </linearGradient>
      <radialGradient id={`glow-${kind}`}>
        <stop offset="0" stopColor="#fdba74" stopOpacity=".7" /><stop offset="1" stopColor="#f97316" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="90" height="120" fill={`url(#sky-${kind})`} />
    <circle cx="45" cy="43" r="42" fill={`url(#glow-${kind})`} />
    <path d="M45 6v10M45 72v8M6 43h10M74 43h10M45 11a32 32 0 1 1-.1 0" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth=".8" />
    <path d="M0 120V101q7 3 7-8 9 8 7 17 7-3 6-14 11 9 9 18 6-2 8-11 9 8 6 13 9-4 7-18 12 10 9 20 7-2 7-12 9 7 7 14 6-1 7-9 5 6 5 10l5-4v23z" fill="#ea580c" />
    <path d="M0 120v-9q8 1 9-7 7 7 6 11 8-1 9-9 8 7 6 11 8 0 11-10 9 9 6 13 8-1 10-9 8 7 6 10 9 0 11-10 7 6 6 11l10-5v13z" fill="#facc15" />
    <g fill="#fdba74"><circle cx="9" cy="30" r="1" /><circle cx="15" cy="74" r=".8" /><circle cx="80" cy="50" r="1.200" /><circle cx="73" cy="80" r=".8" /><circle cx="22" cy="12" r=".7" /></g>
    <g transform="translate(4.5 1) scale(.9)">{tileObject(kind)}</g>
  </svg>;
}

export function CategoryTiles() {
  return <section className="tiles wrap">
    <h2 className="bar-title">টপ-আপ <em>বেছে নিন</em></h2>
    <div className="tile-grid">{categories.map(c => <Link key={c.key} to={c.to} className="tile">
      <div className="tile-art">
        <TileArt kind={c.key} sky={c.sky} />
        <b>{c.art}</b><small>{c.sub}</small>
        <img src={`/tile-${c.key}.jpg`} alt="" onError={e => { e.currentTarget.style.display = 'none'; }} />
      </div>
      <span>{c.name}</span>
    </Link>)}</div>
  </section>;
}

type Recent = { id: string; name: string; product: string; quantity: number; total: number; done: boolean };

export function RecentOrders() {
  const [rows, setRows] = useState<Recent[] | null>(null);
  const load = () => supabase.rpc('dhbd_recent_orders').then(({ data, error }) => { if (!error) setRows((data ?? []) as Recent[]); });
  useEffect(() => {
    void load();
    const timer = setInterval(() => { if (!document.hidden) void load(); }, 20000);
    return () => clearInterval(timer);
  }, []);
  if (!rows) return null;
  return <section className="recent wrap">
    <header>
      <div><h2>সাম্প্রতিক অর্ডার</h2><span className="live"><i />লাইভ</span></div>
      <button type="button" aria-label="রিফ্রেশ" onClick={() => void load()}><RefreshCw size={17} /></button>
    </header>
    {!rows.length ? <p>এখনো কোনো অর্ডার নেই।</p> : <ul>{rows.map(r => <li key={r.id}>
      <span className="avatar">{r.name.charAt(0).toUpperCase()}</span>
      <div><b>{r.name}</b><small>{r.product}{r.quantity > 1 ? ` × ${r.quantity}` : ''} - ৳{Number(r.total)}</small></div>
      <span className={r.done ? 'state done' : 'state'}>{r.done ? '✓ সম্পন্ন' : 'চলছে'}</span>
    </li>)}</ul>}
  </section>;
}
