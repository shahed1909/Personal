import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Row = { id: string; user_id: string | null; display_name: string; title: string | null; body: string; rating: number; created_at: string };

function Stars({ value }: { value: number }) {
  return <div className="stars">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={14} fill={i < value ? 'currentColor' : 'none'} />)}</div>;
}

export default function ReviewsPage({ userId, ready }: { userId: string | null; ready: boolean }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [canReview, setCanReview] = useState<boolean | null>(null);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  async function load() {
    const { data, error } = await supabase.from('reviews')
      .select('id,user_id,display_name,title,body,rating,created_at')
      .eq('is_approved', true).order('created_at', { ascending: false }).limit(100);
    if (error) setLoadError('Reviews could not be loaded. Please try again later.');
    else { setRows((data ?? []) as Row[]); setLoadError(''); }
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);
  useEffect(() => {
    setCanReview(null);
    if (!userId) return;
    supabase.rpc('dhbd_can_review').then(({ data, error }) => setCanReview(!error && data === true));
  }, [userId]);

  const mine = rows.find(r => r.user_id === userId);
  useEffect(() => { if (mine) { setRating(mine.rating); setBody(mine.body); } }, [mine?.id]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(''); setDone('');
    const { error } = await supabase.rpc('dhbd_submit_review', { p_rating: rating, p_body: body });
    if (error) setError(error.message);
    else { setDone('Thank you! Your review has been saved.'); await load(); }
    setBusy(false);
  }

  const average = rows.length ? (rows.reduce((sum, r) => sum + r.rating, 0) / rows.length).toFixed(1) : null;

  return <main className="page-main wrap">
    <div className="page-kicker">PLAYER FEEDBACK</div>
    <h1>Customer <em>reviews.</em></h1>
    {average && <p><Star size={15} fill="currentColor" /> {average} average from {rows.length} review{rows.length > 1 ? 's' : ''}</p>}

    <section className="form-panel" style={{ margin: '20px 0 28px' }}>
      {!ready ? <p>Loading…</p>
        : !userId ? <><p>Sign in to write a review.</p><Link className="button" to="/login?return=/reviews">Sign in</Link></>
        : canReview === null ? <p>Checking your orders…</p>
        : !canReview ? <><p>You can write a review after one of your orders is completed.</p><Link className="button" to="/packages">See packages</Link></>
        : <form className="form-stack" onSubmit={submit}>
            <b>{mine ? 'Update your review' : 'Write a review'}</b>
            <div style={{ display: 'flex', gap: 4, margin: '10px 0' }}>
              {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" aria-label={`${n} star`} aria-pressed={rating === n} onClick={() => setRating(n)}
                style={{ background: 'none', border: 0, padding: 4, cursor: 'pointer', color: 'var(--gold)' }}>
                <Star size={28} fill={n <= rating ? 'currentColor' : 'none'} /></button>)}
            </div>
            <textarea rows={4} required minLength={3} maxLength={500} value={body} onChange={e => setBody(e.target.value)} placeholder="Tell others about your experience" />
            <small>Your first name and package name will be shown with the review.</small>
            {error && <div className="form-error" role="alert">{error}</div>}
            {done && <div className="form-success" role="status">{done}</div>}
            <button className="button" disabled={busy}>{busy ? 'Saving…' : 'Submit review'}</button>
          </form>}
    </section>

    {loading ? <p>Loading reviews…</p>
      : loadError ? <div className="form-error">{loadError}</div>
      : !rows.length ? <p>No reviews yet.</p>
      : <div className="review-grid">{rows.map(r => <article className="review-card" key={r.id}>
          <Stars value={r.rating} /><p>“{r.body}”</p><b>{r.display_name}</b>{r.title && <small>{r.title}</small>}
        </article>)}</div>}
  </main>;
}
