import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

type NoticeType = 'info' | 'success' | 'warning' | 'danger';
type Notice = {
  id: string;
  title: string;
  message: string;
  type: NoticeType;
  is_active: boolean;
  ends_at: string | null;
  created_at: string;
};

export default function AdminNotices({ user, ready }: { user: { id: string } | null; ready: boolean }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<NoticeType>('info');
  const [endsAt, setEndsAt] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data, error } = await supabase
      .from('notices')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setNotices((data as Notice[]) ?? []);
  }

  useEffect(() => {
    if (user) load();
  }, [user]);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error } = await supabase.from('notices').insert({
      title,
      message,
      type,
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setTitle('');
    setMessage('');
    setEndsAt('');
    load();
  }

  async function toggle(n: Notice) {
    await supabase.from('notices').update({ is_active: !n.is_active }).eq('id', n.id);
    load();
  }

  async function remove(id: string) {
    if (!confirm('এই নোটিশ মুছে ফেলবে?')) return;
    await supabase.from('notices').delete().eq('id', id);
    load();
  }

  if (!ready) return <main className="center-state"><div className="spinner" /></main>;

  if (!user)
    return (
      <main className="page-main wrap">
        <h1>Admin লগইন দরকার</h1>
        <Link className="button" to="/login?return=/admin/notices">লগইন করো</Link>
      </main>
    );

  return (
    <main className="page-main wrap">
      <h1>নোটিশ ম্যানেজ</h1>

      <form onSubmit={add} className="form-stack">
        <label>
          শিরোনাম
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="যেমন: ঈদ অফার" />
        </label>
        <label>
          নোটিশের লেখা
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} required rows={3} />
        </label>
        <label>
          ধরন
          <select value={type} onChange={(e) => setType(e.target.value as NoticeType)}>
            <option value="info">তথ্য (নীল)</option>
            <option value="success">সুখবর (সবুজ)</option>
            <option value="warning">সতর্কতা (হলুদ)</option>
            <option value="danger">জরুরি (লাল)</option>
          </select>
        </label>
        <label>
          শেষ হবে (ঐচ্ছিক)
          <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="button" disabled={busy}>
          {busy ? 'যোগ হচ্ছে…' : 'নোটিশ যোগ করো'}
        </button>
      </form>

      <div style={{ display: 'grid', gap: 12, marginTop: 32 }}>
        {notices.map((n) => (
          <article
            key={n.id}
            style={{
              border: '1px solid rgba(255,255,255,.15)',
              borderRadius: 12,
              padding: 14,
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div>
              <strong>{n.title}</strong> {!n.is_active && <small>(বন্ধ)</small>}
              <p style={{ margin: '6px 0 0', opacity: 0.85 }}>{n.message}</p>
              {n.ends_at && (
                <small>শেষ: {new Date(n.ends_at).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' })}</small>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
              <button className="button button-small button-outline" onClick={() => toggle(n)}>
                {n.is_active ? 'বন্ধ করো' : 'চালু করো'}
              </button>
              <button className="button button-small button-outline" onClick={() => remove(n.id)}>
                মুছো
              </button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
