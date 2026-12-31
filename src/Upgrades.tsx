import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { House, PackageSearch, PlayCircle, UserRound } from 'lucide-react';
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
