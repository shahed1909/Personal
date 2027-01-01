import { useEffect, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from './lib/supabase';

const defaultNumber = '01616859151';
const taka = (value: number) => `৳${Number(value).toLocaleString('en-US')}`;
const englishDigits = (value: string) => value.replace(/[০-৯]/g, d => String(d.charCodeAt(0) - 0x09e6));
const tooOld = 'এই অংশ চালু করতে Supabase-এ নতুন SQL কোডটি চালান।';

async function readSetting(key: string) {
  const { data, error } = await supabase.from('site_settings').select('value').eq('key', key).maybeSingle();
  if (error) throw error;
  return (data?.value ?? null) as Record<string, unknown> | null;
}
async function writeSetting(key: string, value: Record<string, unknown>) {
  const { error } = await supabase.from('site_settings').upsert({ key, value, is_public: true, updated_at: new Date().toISOString() });
  if (error) throw error;
}

// ---- Payment numbers -------------------------------------------------------
export type PayNumbers = { bkash: string; nagad: string; state: 'loading' | 'ok' | 'error' };

export function usePayNumbers(): PayNumbers {
  const [numbers, setNumbers] = useState<PayNumbers>({ bkash: '', nagad: '', state: 'loading' });
  useEffect(() => {
    let active = true;
    readSetting('payment').then(value => {
      const base = String(value?.number || defaultNumber);
      if (active) setNumbers({ bkash: String(value?.bkash || base), nagad: String(value?.nagad || base), state: 'ok' });
    }).catch(() => { if (active) setNumbers({ bkash: '', nagad: '', state: 'error' }); });
    return () => { active = false; };
  }, []);
  return numbers;
}

export function payText(numbers: PayNumbers) {
  if (numbers.state !== 'ok') return '(চেকআউট পেজে দেখানো)';
  return numbers.bkash === numbers.nagad ? numbers.bkash : `bKash ${numbers.bkash} / Nagad ${numbers.nagad}`;
}

// ---- Shop open or closed ---------------------------------------------------
const statusPaths = ['/', '/packages', '/weekly-membership', '/monthly-membership', '/weekly-lite', '/level-up-pass', '/checkout'];

export function StoreStatus() {
  const { pathname } = useLocation();
  const [status, setStatus] = useState<{ open: boolean; message: string } | null>(null);
  useEffect(() => {
    readSetting('store_status').then(value => setStatus(value ? { open: value.open !== false, message: String(value.message || '') } : null)).catch(() => setStatus(null));
  }, [pathname]);
  if (!status || !statusPaths.includes(pathname)) return null;
  return <div className={`store-status wrap ${status.open ? 'open' : 'closed'}`}>
    <i /><div><b>{status.open ? 'দোকান এখন খোলা' : 'দোকান এখন বন্ধ'}</b><small>{status.message || (status.open ? 'অর্ডার দিন, দ্রুত ডেলিভারি পাবেন।' : 'অর্ডার দিয়ে রাখতে পারেন, দোকান খুললে ডেলিভারি পাবেন।')}</small></div>
  </div>;
}

// ---- Page titles for browsers and search engines ----------------------------
const titles: Record<string, string> = {
  '/': 'Diamond Hub BD — Free Fire ডায়মন্ড টপ-আপ (bKash, Nagad)',
  '/packages': 'Free Fire ডায়মন্ড টপ-আপ BD — Diamond Hub BD',
  '/weekly-membership': 'Free Fire Weekly Membership BD — Diamond Hub BD',
  '/monthly-membership': 'Free Fire Monthly Membership BD — Diamond Hub BD',
  '/weekly-lite': 'Free Fire Weekly Lite BD — Diamond Hub BD',
  '/level-up-pass': 'Free Fire Level Up Pass BD — Diamond Hub BD',
  '/tutorial': 'কীভাবে অর্ডার করবেন — Diamond Hub BD',
  '/reviews': 'কাস্টমার রিভিউ — Diamond Hub BD',
  '/contact': 'যোগাযোগ ও সাপোর্ট — Diamond Hub BD',
};
export function PageTitle() {
  const { pathname } = useLocation();
  useEffect(() => { document.title = titles[pathname] || titles['/']; }, [pathname]);
  return null;
}

// ---- Admin tools ------------------------------------------------------------
function StatusTool() {
  const [open, setOpen] = useState(true);
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => { readSetting('store_status').then(v => { if (v) { setOpen(v.open !== false); setMessage(String(v.message || '')); } }).catch(() => setNote(tooOld)); }, []);
  async function save(next: boolean) {
    setNote('সেভ হচ্ছে…');
    try { await writeSetting('store_status', { open: next, message: message.trim() }); setOpen(next); setNote(next ? 'দোকান খোলা দেখাচ্ছে।' : 'দোকান বন্ধ দেখাচ্ছে।'); }
    catch (e) { setNote(String((e as { message?: string }).message)); }
  }
  return <section className="tool">
    <h3>দোকান খোলা / বন্ধ</h3>
    <label>কাস্টমারকে যা জানাতে চান (ঐচ্ছিক)<input value={message} maxLength={120} onChange={e => setMessage(e.target.value)} placeholder="যেমন: সকাল ৯টায় ডেলিভারি শুরু হবে" /></label>
    <div className="tool-row">
      <button type="button" className={open ? 'choice on' : 'choice'} onClick={() => void save(true)}>খোলা</button>
      <button type="button" className={!open ? 'choice off' : 'choice'} onClick={() => void save(false)}>বন্ধ</button>
    </div>
    {note && <p className="tool-note">{note}</p>}
  </section>;
}

function NumberTool() {
  const current = usePayNumbers();
  const [bkash, setBkash] = useState('');
  const [nagad, setNagad] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => { if (current.state === 'ok') { setBkash(current.bkash); setNagad(current.nagad); } }, [current]);
  async function save(e: FormEvent) {
    e.preventDefault();
    const b = englishDigits(bkash).replace(/\D/g, ''), n = englishDigits(nagad).replace(/\D/g, '');
    if (!/^01\d{9}$/.test(b) || !/^01\d{9}$/.test(n)) { setNote('নম্বর ১১ সংখ্যার হতে হবে, 01 দিয়ে শুরু।'); return; }
    if (!window.confirm(`কাস্টমার এই নম্বরে টাকা পাঠাবে:\n\nbKash: ${b}\nNagad: ${n}\n\nঠিক আছে?`)) return;
    try { await writeSetting('payment', { methods: ['bkash', 'nagad'], type: 'manual', number: b, bkash: b, nagad: n }); setNote('নতুন নম্বর সেভ হয়েছে।'); }
    catch (err) { setNote(String((err as { message?: string }).message)); }
  }
  return <form className="tool" onSubmit={save}>
    <h3>পেমেন্ট নম্বর</h3>
    <label>bKash নম্বর<input inputMode="numeric" value={bkash} onChange={e => setBkash(e.target.value)} required /></label>
    <label>Nagad নম্বর<input inputMode="numeric" value={nagad} onChange={e => setNagad(e.target.value)} required /></label>
    <button className="button" disabled={current.state !== 'ok'}>নম্বর সেভ করুন</button>
    {note && <p className="tool-note">{note}</p>}
  </form>;
}

type Day = { report_day: string; order_count: number; done_count: number; sales: number; profit: number; unknown_cost: number };

function ReportTool({ reload }: { reload: number }) {
  const [days, setDays] = useState<Day[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    supabase.rpc('dhbd_admin_sales_report').then(({ data, error }) => { if (error) setError(tooOld); else { setDays((data ?? []) as Day[]); setError(''); } });
  }, [reload]);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
  const since = (count: number) => { const d = new Date(`${today}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - count + 1); return d.toISOString().slice(0, 10); };
  const total = (count: number) => (days ?? []).filter(d => d.report_day >= since(count)).reduce((sum, d) => ({
    orders: sum.orders + Number(d.order_count), done: sum.done + Number(d.done_count), sales: sum.sales + Number(d.sales), profit: sum.profit + Number(d.profit), unknown: sum.unknown + Number(d.unknown_cost),
  }), { orders: 0, done: 0, sales: 0, profit: 0, unknown: 0 });
  return <section className="tool">
    <h3>বিক্রি ও লাভের হিসাব</h3>
    {error && <p className="tool-note">{error}</p>}
    {days && <div className="report">{([['আজ', 1], ['৭ দিন', 7], ['৩০ দিন', 30]] as const).map(([label, count]) => {
      const t = total(count);
      return <div key={label} className="report-card"><b>{label}</b><span>অর্ডার <em>{t.orders}</em></span><span>সম্পন্ন <em>{t.done}</em></span><span>বিক্রি <em>{taka(t.sales)}</em></span><span className="profit">লাভ <em>{taka(t.profit)}</em></span>
        {t.unknown > 0 && <small>{t.unknown}টি অর্ডারের কেনা দাম দেওয়া নেই, তাই লাভে ধরা হয়নি।</small>}</div>;
    })}</div>}
  </section>;
}

type Item = { id: string; name: string; price: number };

function CostTool({ products, onSaved }: { products: Item[]; onSaved: () => void }) {
  const [costs, setCosts] = useState<Record<string, string>>({});
  const [changed, setChanged] = useState<Record<string, string>>({});
  const [note, setNote] = useState('');
  useEffect(() => {
    supabase.from('product_pricing').select('product_id,base_cost').then(({ data, error }) => {
      if (error) { setNote(error.message); return; }
      setCosts(Object.fromEntries((data ?? []).map(r => [r.product_id as string, String(r.base_cost)])));
    });
  }, []);
  async function save() {
    const rows = Object.entries(changed).filter(([, v]) => v !== '' && Number(v) >= 0).map(([product_id, v]) => ({ product_id, base_cost: Number(v) }));
    if (!rows.length) { setNote('কোনো দাম বদলাননি।'); return; }
    const { error } = await supabase.from('product_pricing').upsert(rows, { onConflict: 'product_id' });
    if (error) { setNote(error.message); return; }
    setCosts(c => ({ ...c, ...changed })); setChanged({}); setNote(`${rows.length}টি কেনা দাম সেভ হয়েছে।`); onSaved();
  }
  return <details className="tool">
    <summary>প্যাকেজের কেনা দাম দিন</summary>
    <p className="tool-note">প্রতিটি প্যাকেজ আপনার কত টাকায় পড়ে সেটা লিখুন। কাস্টমার এটা দেখতে পায় না।</p>
    <div className="cost-list">{products.filter(p => !p.id.startsWith('demo-')).map(p => <label key={p.id}><span>{p.name}<small>বিক্রি {taka(p.price)}</small></span>
      <input type="number" inputMode="decimal" min="0" step="0.01" aria-label={`${p.name} কেনা দাম`} placeholder="কেনা দাম" value={changed[p.id] ?? (Number(costs[p.id]) > 0 && Number(costs[p.id]) !== Number(p.price) ? costs[p.id] : '')} onChange={e => setChanged(c => ({ ...c, [p.id]: e.target.value }))} /></label>)}</div>
    <button type="button" className="button" onClick={() => void save()}>কেনা দাম সেভ করুন</button>
    {note && <p className="tool-note">{note}</p>}
  </details>;
}

type Blocked = { mobile: string; note: string };

function BlockTool() {
  const [list, setList] = useState<Blocked[]>([]);
  const [number, setNumber] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const load = () => supabase.from('blocked_numbers').select('mobile,note').order('created_at', { ascending: false }).then(({ data, error }) => { if (error) setNote(tooOld); else setList((data ?? []) as Blocked[]); });
  useEffect(() => { void load(); }, []);
  async function block(e: FormEvent) {
    e.preventDefault();
    const digits = englishDigits(number).replace(/\D/g, '');
    if (!/^(88)?01\d{9}$/.test(digits)) { setNote('১১ সংখ্যার মোবাইল নম্বর দিন।'); return; }
    const { error } = await supabase.from('blocked_numbers').insert({ mobile: digits.slice(-10), note: reason.trim() });
    if (error) { setNote(error.message.includes('duplicate') ? 'এই নম্বর আগে থেকেই ব্লক আছে।' : error.message); return; }
    setNumber(''); setReason(''); setNote('নম্বরটি ব্লক হয়েছে।'); await load();
  }
  async function unblock(mobile: string) {
    const { error } = await supabase.from('blocked_numbers').delete().eq('mobile', mobile);
    if (error) { setNote(error.message); return; }
    setNote('ব্লক তুলে দেওয়া হয়েছে।'); await load();
  }
  return <form className="tool" onSubmit={block}>
    <h3>ভুয়া নম্বর ব্লক</h3>
    <label>মোবাইল নম্বর<input inputMode="numeric" value={number} onChange={e => setNumber(e.target.value)} required placeholder="01XXXXXXXXX" /></label>
    <label>কারণ (ঐচ্ছিক)<input value={reason} maxLength={100} onChange={e => setReason(e.target.value)} /></label>
    <button className="button">ব্লক করুন</button>
    {note && <p className="tool-note">{note}</p>}
    {list.map(b => <div key={b.mobile} className="blocked"><span>0{b.mobile}{b.note && <small>{b.note}</small>}</span><button type="button" className="text-button" onClick={() => void unblock(b.mobile)}>Unblock</button></div>)}
  </form>;
}

type BannerRow = { id: string; title: string; image_url: string | null; cta_url: string | null; is_active: boolean; sort_order: number };
const bannerLinks = [
  ['', 'কোথাও যাবে না'], ['/packages', 'ডায়মন্ড প্যাকেজ'], ['/weekly-membership', 'উইকলি'], ['/monthly-membership', 'মান্থলি'],
  ['/weekly-lite', 'উইকলি লাইট'], ['/level-up-pass', 'লেভেল আপ পাস'], ['/tutorial', 'টিউটোরিয়াল'], ['other', 'অন্য লিংক (https://)'],
];

// Phone photos are large, so shrink them before uploading.
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / image.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
  const paint = canvas.getContext('2d')!;
  paint.fillStyle = '#080d14'; paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('ছবিটি পড়া যায়নি।')), 'image/jpeg', 0.85));
}

function BannerTool() {
  const [list, setList] = useState<BannerRow[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('/packages');
  const [custom, setCustom] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => supabase.from('promo_banners').select('id,title,image_url,cta_url,is_active,sort_order').order('sort_order')
    .then(({ data, error }) => { if (error) setNote(tooOld); else setList((data ?? []) as BannerRow[]); });
  useEffect(() => { void load(); }, []);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!file) { setNote('আগে একটি ছবি বাছুন।'); return; }
    const url = link === 'other' ? custom.trim() : link;
    if (link === 'other' && !url.startsWith('https://')) { setNote('লিংকটি https:// দিয়ে শুরু হতে হবে।'); return; }
    setBusy(true); setNote('আপলোড হচ্ছে…');
    try {
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const upload = await supabase.storage.from('banners').upload(path, await shrink(file), { contentType: 'image/jpeg' });
      if (upload.error) throw upload.error;
      const image_url = supabase.storage.from('banners').getPublicUrl(path).data.publicUrl;
      const { error } = await supabase.from('promo_banners').insert({
        title: title.trim(), body: '', cta_label: url ? 'দেখুন' : null, cta_url: url || null, image_url,
        sort_order: list.reduce((max, b) => Math.max(max, b.sort_order), 0) + 1,
      });
      if (error) { await supabase.storage.from('banners').remove([path]); throw error; }
      form.reset(); setFile(null); setTitle(''); setCustom(''); setNote('ব্যানার যোগ হয়েছে।'); await load();
    } catch (err) {
      const message = String((err as { message?: string }).message);
      setNote(/bucket|row-level|relation/i.test(message) ? tooOld : message);
    } finally { setBusy(false); }
  }
  async function toggle(b: BannerRow) {
    const { error } = await supabase.from('promo_banners').update({ is_active: !b.is_active }).eq('id', b.id);
    if (error) { setNote(error.message); return; }
    await load();
  }
  async function remove(b: BannerRow) {
    if (!window.confirm('এই ব্যানারটি মুছে ফেলবেন?')) return;
    const { error } = await supabase.from('promo_banners').delete().eq('id', b.id);
    if (error) { setNote(error.message); return; }
    const path = b.image_url?.split('/object/public/banners/')[1];
    if (path) await supabase.storage.from('banners').remove([path]);
    setNote('ব্যানার মুছে ফেলা হয়েছে।'); await load();
  }
  return <form className="tool" onSubmit={add}>
    <h3>অফার ব্যানার</h3>
    <p className="tool-note">চওড়া ছবি দিন (যেমন ১২০০×৬০০)। অফারের লেখা ছবির ভেতরে থাকলে নিচের লেখার ঘর খালি রাখুন।</p>
    <label>ছবি<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
    <label>ছবির ওপর লেখা (ঐচ্ছিক)<input value={title} maxLength={60} onChange={e => setTitle(e.target.value)} /></label>
    <label>ব্যানারে চাপ দিলে যাবে<select value={link} onChange={e => setLink(e.target.value)}>{bannerLinks.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    {link === 'other' && <label>লিংক<input value={custom} onChange={e => setCustom(e.target.value)} placeholder="https://" /></label>}
    <button className="button" disabled={busy}>{busy ? 'অপেক্ষা করুন…' : 'ব্যানার যোগ করুন'}</button>
    {note && <p className="tool-note">{note}</p>}
    {list.map(b => <div key={b.id} className={`banner-row${b.is_active ? '' : ' hidden'}`}>
      {b.image_url ? <img src={b.image_url} alt="" /> : <span className="banner-empty" />}
      <span>{b.title || 'ছবির ব্যানার'}<small>{b.is_active ? 'দেখাচ্ছে' : 'লুকানো'}</small></span>
      <button type="button" className="text-button" onClick={() => void toggle(b)}>{b.is_active ? 'লুকান' : 'দেখান'}</button>
      <button type="button" className="text-button" onClick={() => void remove(b)}>মুছুন</button>
    </div>)}
  </form>;
}

export function StoreTools({ products }: { products: Item[] }) {
  const [reload, setReload] = useState(0);
  return <div className="tools"><StatusTool /><BannerTool /><ReportTool reload={reload} /><CostTool products={products} onSaved={() => setReload(n => n + 1)} /><NumberTool /><BlockTool /></div>;
}
