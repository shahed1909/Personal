import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

type Notice = { id: string; title: string; message: string; type: 'info' | 'success' | 'warning' | 'danger' };

const colors: Record<Notice['type'], { bg: string; border: string }> = {
  info: { bg: '#0f2a44', border: '#3b82f6' },
  success: { bg: '#0f3322', border: '#22c55e' },
  warning: { bg: '#3a2e0a', border: '#eab308' },
  danger: { bg: '#3a0f14', border: '#ef4444' },
};

export default function NoticeBanner() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [hidden, setHidden] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem('dhbd-hidden-notices') || '[]')
  );

  useEffect(() => {
    supabase
      .from('notices')
      .select('id, title, message, type')
      .order('created_at', { ascending: false })
      .then(({ data }) => setNotices((data as Notice[]) ?? []));
  }, []);

  function close(id: string) {
    const next = [...hidden, id];
    setHidden(next);
    localStorage.setItem('dhbd-hidden-notices', JSON.stringify(next));
  }

  const visible = notices.filter((n) => !hidden.includes(n.id));
  if (!visible.length) return null;

  return (
    <div style={{ padding: '12px 16px', display: 'grid', gap: 8 }}>
      {visible.map((n) => {
        const c = colors[n.type] ?? colors.info;
        return (
          <div
            key={n.id}
            role="status"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 12,
              background: c.bg,
              borderLeft: `4px solid ${c.border}`,
              color: '#fff',
              borderRadius: 10,
              padding: '12px 14px',
            }}
          >
            <div>
              <strong style={{ display: 'block' }}>{n.title}</strong>
              <span style={{ fontSize: 14, opacity: 0.9 }}>{n.message}</span>
            </div>
            <button
              onClick={() => close(n.id)}
              aria-label="বন্ধ করো"
              style={{ background: 'none', border: 0, color: '#fff', fontSize: 20, cursor: 'pointer', opacity: 0.7 }}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
