import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { House, PackageSearch, PlayCircle, RefreshCw, UserRound, X } from 'lucide-react';
import { supabase } from './lib/supabase';
import { payText, usePayNumbers } from './StoreTools';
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
      {slides.map(s => {
        const internal = !!s.cta_url && s.cta_url.startsWith('/');
        const external = !!s.cta_url && /^https:\/\//.test(s.cta_url);
        // A picture with no text of its own fills the slide, and the whole picture is the button.
        if (s.image_url && !s.title && !s.body) {
          const picture = <img src={s.image_url} alt="অফার" />;
          return internal ? <Link key={s.id} className="offer-slide pic" to={s.cta_url!}>{picture}</Link>
            : external ? <a key={s.id} className="offer-slide pic" href={s.cta_url!} target="_blank" rel="noopener noreferrer">{picture}</a>
            : <div key={s.id} className="offer-slide pic">{picture}</div>;
        }
        return <div className="offer-slide" key={s.id} style={s.image_url ? { backgroundImage: `linear-gradient(90deg,rgba(8,13,20,.85),rgba(8,13,20,.2)),url("${s.image_url}")` } : undefined}>
          <strong>{s.title}</strong><span>{s.body}</span>
          {internal ? <Link className="button button-small" to={s.cta_url!}>{s.cta_label || 'দেখুন'}</Link>
            : external && <a className="button button-small" href={s.cta_url!} target="_blank" rel="noopener noreferrer">{s.cta_label || 'দেখুন'}</a>}
        </div>;
      })}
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
  const pay = usePayNumbers();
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
    <ol className="tutorial-steps">{steps.map(([title, text]) => <li key={title}><b>{title}</b><p>{text.replace('01616859151', payText(pay))}</p></li>)}</ol>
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

// Original artwork in the site's colours. Put your own square picture at public/tile-<key>.jpg to replace a tile.
const categories = [
  { key: 'uid', category: 'diamonds', to: '/packages', top: 'DIAMOND', bottom: 'TOP UP', art: 'ডায়মন্ড', sub: 'টপ-আপ', name: 'FF UID ডায়মন্ড' },
  { key: 'weekly', category: 'weekly', to: '/weekly-membership', top: 'WEEKLY', bottom: 'MEMBERSHIP', art: 'উইকলি', sub: 'মেম্বারশিপ', name: 'উইকলি মেম্বারশিপ' },
  { key: 'monthly', category: 'monthly', to: '/monthly-membership', top: 'MONTHLY', bottom: 'MEMBERSHIP', art: 'মান্থলি', sub: 'মেম্বারশিপ', name: 'মান্থলি মেম্বারশিপ' },
  { key: 'weekly-lite', category: 'weekly_lite', to: '/weekly-lite', top: 'WEEKLY LITE', bottom: 'MEMBERSHIP', art: 'উইকলি', sub: 'লাইট', name: 'উইকলি লাইট' },
  { key: 'levelup', category: 'levelup', to: '/level-up-pass', top: 'LEVEL UP', bottom: 'PASS', art: 'লেভেল আপ', sub: 'পাস', name: 'লেভেল আপ পাস' },
];
type CategoryInfo = typeof categories[number];

const gem = (x: number, y: number, size: number, turn = 0) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
  <path d="M-10-10h20l9 10L0 20-19 0z" fill="#1d6fe0" stroke="#d9fbff" strokeWidth=".9" strokeLinejoin="round" />
  <path d="M-10-10h20L6 0H-6z" fill="#c9f8ff" />
  <path d="M-19 0l9-10 4 10zM19 0l-9-10-4 10z" fill="#6fe3ff" />
  <path d="M-19 0h13L0 20z" fill="#2fb8f0" />
  <path d="M-6 0H6L0 20z" fill="#59d8ff" />
</g>;

const gemPile = <>
  {gem(14, 76, .34, -18)}{gem(86, 76, .34, 18)}{gem(25, 80, .42, 8)}{gem(76, 80, .42, -10)}
  {gem(38, 82, .3, -6)}{gem(62, 83, .3, 12)}{gem(8, 82, .22, 20)}{gem(93, 83, .22, -24)}
</>;

// A membership card standing next to a supply crate.
function membership(letter: string, label: string, main: string, dark: string, edge: string) {
  return <>
    <g transform="rotate(-8 30 55)">
      <rect x="11" y="37" width="36" height="37" rx="3" fill={dark} stroke={edge} strokeWidth="1.400" />
      <path d="M11 46h36" stroke={edge} strokeWidth=".6" />
      <text x="29" y="66" textAnchor="middle" fontSize="23" fontWeight="900" fill="#fff">{letter}</text>
      <text x="29" y="43.500" textAnchor="middle" fontSize="4.500" fontWeight="800" fill={edge}>{label}</text>
    </g>
    <path d="M43 53l7-9h35l-7 9z" fill={main} stroke={edge} strokeWidth="1" strokeLinejoin="round" />
    <path d="M78 53l7-9v27l-7 9z" fill={dark} stroke={edge} strokeWidth="1" strokeLinejoin="round" />
    <rect x="43" y="53" width="35" height="27" rx="1.500" fill={dark} stroke={edge} strokeWidth="1.200" />
    <rect x="43" y="53" width="35" height="7" fill={main} />
    <path d="M49 53v27M72 53v27" stroke={edge} strokeWidth="2" />
    <rect x="56" y="56" width="9" height="10" rx="2" fill={edge} />
    {gem(56, 44, .36, -15)}{gem(68, 42, .42, 8)}{gem(77, 46, .3, 22)}
    {gemPile}
    {gem(60, 76, .5, 6)}
  </>;
}

function artObject(kind: string) {
  if (kind === 'weekly') return membership('W', 'MEMBERSHIP', '#2f80ff', '#10295c', '#59e5ff');
  if (kind === 'monthly') return membership('M', 'MEMBERSHIP', '#e9b95c', '#5a3a06', '#ffd76a');
  if (kind === 'weekly-lite') return membership('W', 'LITE', '#19b8a6', '#0b3b45', '#7df4e2');
  if (kind === 'levelup') return <>
    {[6, 10, 15, 20, 25, 30].map((level, i) => <g key={level} transform={`translate(${i % 2 ? 52 : 8} ${36 + Math.floor(i / 2) * 16})`}>
      <path d="M4 0h36l-4 13H0z" fill="#10295c" stroke="#59e5ff" strokeWidth=".9" strokeLinejoin="round" />
      {gem(11, 5, .3)}
      <text x="26" y="9.500" textAnchor="middle" fontSize="8.500" fontWeight="900" fontStyle="italic" fill="#ffd76a">LV.{level}</text>
    </g>)}
  </>;
  return <>
    <ellipse cx="50" cy="80" rx="34" ry="5" fill="#59e5ff" opacity=".22" />
    {gemPile}
    {gem(28, 56, .62, -14)}{gem(72, 56, .62, 14)}{gem(50, 53, 1.55)}
  </>;
}

// Light burst and sparks behind every object.
const backdrop = <>
  <g fill="#59e5ff" opacity=".08">{Array.from({ length: 12 }, (_, i) => <path key={i} d="M50 56L40-30h20z" transform={`rotate(${i * 30} 50 56)`} />)}</g>
  <path d="M9 45l-6 11 6 11M91 45l6 11-6 11" fill="none" stroke="#59e5ff" strokeWidth="1.800" strokeOpacity=".7" />
  <g fill="#ffd76a"><circle cx="9" cy="30" r=".9" /><circle cx="17" cy="68" r=".7" /><circle cx="90" cy="34" r="1.100" /><circle cx="84" cy="66" r=".7" /><circle cx="33" cy="33" r=".6" /><circle cx="68" cy="32" r=".6" /></g>
</>;

const heading = (text: string, y: number, size: number, width: number, fill: string) =>
  <text className="art-heading" x="50" y={y} textAnchor="middle" fontSize={size} textLength={width} lengthAdjust="spacingAndGlyphs" fill={fill}>{text}</text>;

function Poster({ c }: { c: CategoryInfo }) {
  return <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {backdrop}
    {artObject(c.key)}
    {heading(c.top, 15, 14, c.top.length > 8 ? 86 : c.top.length * 9.5, '#fff')}
    {heading(c.bottom, 28, 13, c.bottom.length > 8 ? 84 : c.bottom.length * 9.5, '#ffd76a')}
    <path d="M8 93h18M74 93h18" stroke="#e9b95c" strokeWidth=".8" />
    {heading('DIAMOND HUB', 96, 8, 44, '#59e5ff')}
  </svg>;
}

export function ProductArt({ category, diamonds }: { category: string; diamonds: number | null }) {
  const c = categories.find(item => item.category === category) ?? categories[0];
  const amount = category === 'diamonds' && diamonds ? diamonds.toLocaleString('bn-BD') : '';
  return <div className="card-art art-bg">
    <svg viewBox="8 27 84 84" aria-hidden="true">{backdrop}{artObject(c.key)}</svg>
    <span className="art-title"><b>{amount || c.art}</b><small>{amount ? 'ডায়মন্ড' : c.sub}</small></span>
  </div>;
}

export function CategoryTiles() {
  return <section className="tiles wrap">
    <h2 className="bar-title">টপ-আপ <em>বেছে নিন</em></h2>
    <div className="tile-grid">{categories.map(c => <Link key={c.key} to={c.to} className="tile">
      <div className="tile-art art-bg">
        <Poster c={c} />
        <img src={`/tile-${c.key}.jpg`} alt="" onError={e => { e.currentTarget.style.display = 'none'; }} />
      </div>
      <span>{c.name}</span>
    </Link>)}</div>
  </section>;
}

// Compact "pick a package" page used by Weekly Lite and Level Up Pass.
type Pack = { id: string; slug: string; name: string; price: number; is_available: boolean };

export function PackPage({ category, title, products }: { category: string; title: string; products: Pack[] }) {
  const c = categories.find(item => item.category === category) ?? categories[0];
  return <main className="page-main wrap">
    <div className="page-kicker"><Link to="/">হোম</Link><span>/</span>{title}</div>
    <div className="pack-banner">
      <div className="pack-thumb art-bg"><Poster c={c} /></div>
      <div><h1>{title}</h1><p><span>১০–৩০ মিনিটে ডেলিভারি</span><span>BD সার্ভার</span></p></div>
    </div>
    {category === 'levelup' && <p className="pack-note">আপনার আইডির লেভেল যত, সেই লেভেল পর্যন্ত পাস নেওয়া যাবে। যেমন আইডি লেভেল ১৫ হলে লেভেল ৬, ১০ ও ১৫ নিতে পারবেন। <b>একই লেভেলের পাস একবারই নেওয়া যায়।</b></p>}
    <div className="pack-step"><i>১</i><div><h2>প্যাকেজ বেছে নিন</h2><small>যেটা চান তাতে চাপ দিন</small></div></div>
    {products.length ? <div className="pack-grid">{products.map(p => p.is_available
      ? <Link key={p.id} className="pack" to={`/checkout?product=${encodeURIComponent(p.id.startsWith('demo-') ? p.slug : p.id)}`}><b>{p.name}</b><strong>৳{Number(p.price).toLocaleString('en-US')}</strong></Link>
      : <div key={p.id} className="pack sold"><b>{p.name}</b><strong>স্টক নেই</strong></div>)}</div>
      : <p className="pack-note">এখনো কোনো প্যাকেজ যোগ করা হয়নি।</p>}
  </main>;
}

// Admin: add a new package without writing any SQL.
export function AddProductForm({ onDone }: { onDone: (message: string) => void }) {
  const [category, setCategory] = useState('weekly_lite');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get('name') || '').trim();
    setBusy(true); setError('');
    const { error } = await supabase.rpc('dhbd_admin_add_product', {
      p_name: name, p_category: category, p_price: Number(form.get('price')),
      p_diamonds: category === 'diamonds' ? Number(form.get('diamonds')) || null : null,
    });
    setBusy(false);
    if (error) { setError(error.message); return; }
    onDone(`${name} যোগ হয়েছে।`);
  }
  return <form className="add-product" onSubmit={submit}>
    <h3>নতুন প্যাকেজ যোগ করুন</h3>
    <label>ক্যাটাগরি<select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c.category} value={c.category}>{c.name}</option>)}</select></label>
    <label>প্যাকেজের নাম<input name="name" required minLength={2} maxLength={80} /></label>
    <label>দাম (টাকা)<input name="price" type="number" inputMode="decimal" min="1" step="0.01" required /></label>
    {category === 'diamonds' && <label>কত ডায়মন্ড<input name="diamonds" type="number" inputMode="numeric" min="1" step="1" required /></label>}
    {error && <div className="form-error" role="alert">{error}</div>}
    <button className="button" disabled={busy}>{busy ? 'যোগ হচ্ছে…' : 'প্যাকেজ যোগ করুন'}</button>
  </form>;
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
