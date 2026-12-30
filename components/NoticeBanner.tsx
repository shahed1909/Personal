"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Notice = { id: string; title: string; message: string; type: string };

const styles: Record<string, string> = {
  info: "bg-blue-50 border-blue-500 text-blue-900",
  success: "bg-green-50 border-green-500 text-green-900",
  warning: "bg-yellow-50 border-yellow-500 text-yellow-900",
  danger: "bg-red-50 border-red-500 text-red-900",
};

export default function NoticeBanner() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);

  useEffect(() => {
    supabase
      .from("notices")
      .select("id, title, message, type")
      .order("created_at", { ascending: false })
      .then(({ data }) => setNotices(data ?? []));
  }, []);

  const visible = notices.filter((n) => !hidden.includes(n.id));
  if (visible.length === 0) return null;

  return (
    <div className="space-y-2 p-3">
      {visible.map((n) => (
        <div
          key={n.id}
          className={`flex items-start justify-between gap-3 rounded-lg border-l-4 p-3 ${styles[n.type] ?? styles.info}`}
        >
          <div>
            <p className="font-bold">{n.title}</p>
            <p className="text-sm">{n.message}</p>
          </div>
          <button
            onClick={() => setHidden([...hidden, n.id])}
            className="text-lg leading-none opacity-60 hover:opacity-100"
            aria-label="বন্ধ করো"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
