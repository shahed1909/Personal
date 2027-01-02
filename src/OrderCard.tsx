import { useState, type ReactNode } from 'react';
import { Box, CalendarDays, Check, Clock3, Copy, CreditCard, RefreshCw, User, X } from 'lucide-react';
import type { StoreOrder } from './lib/data';

const done = ['completed'];
const moving = ['payment_verified', 'processing'];
const stopped = ['rejected', 'cancelled', 'refunded'];

function Stamp({ icon, label, value }: { icon: ReactNode; label: string; value?: string }) {
  const date = value ? new Date(value) : null;
  return <div className="oc-stamp">
    <span className="oc-circle">{icon}</span>
    <div>
      <small>{label}</small>
      <b>{date ? date.toLocaleDateString('en-GB').replace(/\//g, '-') : '—'}</b>
      <small>{date ? date.toLocaleTimeString('en-US') : ''}</small>
    </div>
  </div>;
}

export function OrderRow({ icon, label, children }: { icon?: ReactNode; label: string; children: ReactNode }) {
  return <div className="oc-row"><span>{icon}{label}</span><b>{children}</b></div>;
}

export function CopyText({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1500); } catch { /* the number stays selectable */ }
  }
  return <button type="button" className="oc-copy" onClick={copy} aria-label={`${text} কপি করুন`}>{copied ? <Check size={14} /> : <Copy size={14} />}</button>;
}

export function OrderCard({ order, statusLabel, highlight, playerExtra, children }: { order: StoreOrder; statusLabel: string; highlight?: boolean; playerExtra?: ReactNode; children?: ReactNode }) {
  const tone = done.includes(order.status) ? 'done' : moving.includes(order.status) ? 'moving' : stopped.includes(order.status) ? 'stopped' : 'waiting';
  const Icon = tone === 'done' ? Check : tone === 'moving' ? RefreshCw : tone === 'stopped' ? X : Clock3;
  const updated = (order as StoreOrder & { updated_at?: string }).updated_at || order.created_at;
  return <article className={`order-card${highlight ? ' is-new' : ''}`}>
    <header className="oc-head">
      <span className="oc-box"><Box size={20} /></span>
      <h3><small>Order</small>#{order.order_number}</h3>
      <span className={`oc-badge ${tone}`}><Icon size={14} />{statusLabel}</span>
    </header>
    <div className="oc-times">
      <Stamp icon={<CalendarDays size={17} />} label="অর্ডারের সময়" value={order.created_at} />
      <Stamp icon={<RefreshCw size={17} />} label="আপডেট" value={updated} />
    </div>
    <div className="oc-rows">
      <OrderRow icon={<Box size={17} />} label="প্যাকেজ">{order.product_name}{order.quantity > 1 ? ` × ${order.quantity}` : ''}</OrderRow>
      <OrderRow icon={<CreditCard size={17} />} label="মোট দাম">৳{Number(order.total_amount).toFixed(2)}</OrderRow>
      <OrderRow icon={<User size={17} />} label="Player ID">{order.player_id}{playerExtra}</OrderRow>
      {children}
    </div>
  </article>;
}
