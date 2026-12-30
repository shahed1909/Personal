"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Notice = {
  id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "danger";
  is_active: boolean;
  ends_at: string | null;
  created_at: string;
};

export default function NoticesAdminPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [notices, setNotices] = useState<Notice[]>([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<Notice["type"]>("info");
  const [endsAt, setEndsAt] = useState("");
  const [error, setError] = useState("");

  async function loadNotices() {
    const { data, error } = await supabase
      .from("notices")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setNotices(data ?? []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setIsLoggedIn(!!data.session);
      if (data.session) loadNotices();
    });
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setLoginError(error.message);
      return;
    }
    setIsLoggedIn(true);
    loadNotices();
  }

  async function addNotice(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const { error } = await supabase.from("notices").insert({
      title,
      message,
      type,
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
    });
    if (error) {
      setError(error.message);
      return;
    }
    setTitle("");
    setMessage("");
    setEndsAt("");
    loadNotices();
  }

  async function toggleActive(n: Notice) {
    await supabase.from("notices").update({ is_active: !n.is_active }).eq("id", n.id);
    loadNotices();
  }

  async function deleteNotice(id: string) {
    if (!confirm("এই নোটিশ মুছে ফেলবে?")) return;
    await supabase.from("notices").delete().eq("id", id);
    loadNotices();
  }

  if (!isLoggedIn) {
    return (
      <main className="mx-auto max-w-sm p-6">
        <h1 className="mb-4 text-xl font-bold">Admin লগইন</h1>
        <form onSubmit={login} className="space-y-3">
          <input
            className="w-full rounded border p-2"
            type="email"
            placeholder="ইমেইল"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="w-full rounded border p-2"
            type="password"
            placeholder="পাসওয়ার্ড"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {loginError && <p className="text-sm text-red-600">{loginError}</p>}
          <button className="w-full rounded bg-black p-2 text-white">লগইন</button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl space-y-8 p-6">
      <h1 className="text-2xl font-bold">নোটিশ ম্যানেজ</h1>

      <form onSubmit={addNotice} className="space-y-3 rounded-lg border p-4">
        <input
          className="w-full rounded border p-2"
          placeholder="শিরোনাম"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <textarea
          className="w-full rounded border p-2"
          placeholder="নোটিশের লেখা"
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
        />
        <div className="flex flex-wrap gap-3">
          <select
            className="rounded border p-2"
            value={type}
            onChange={(e) => setType(e.target.value as Notice["type"])}
          >
            <option value="info">তথ্য (নীল)</option>
            <option value="success">সুখবর (সবুজ)</option>
            <option value="warning">সতর্কতা (হলুদ)</option>
            <option value="danger">জরুরি (লাল)</option>
          </select>
          <label className="flex items-center gap-2 text-sm">
            শেষ হবে:
            <input
              className="rounded border p-2"
              type="datetime-local"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
            />
          </label>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="rounded bg-black px-4 py-2 text-white">নোটিশ যোগ করো</button>
      </form>

      <ul className="space-y-3">
        {notices.map((n) => (
          <li key={n.id} className="flex items-start justify-between gap-3 rounded-lg border p-4">
            <div>
              <p className="font-semibold">
                {n.title}{" "}
                {!n.is_active && <span className="text-xs text-gray-500">(বন্ধ)</span>}
              </p>
              <p className="text-sm">{n.message}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                onClick={() => toggleActive(n)}
                className="rounded border px-3 py-1 text-sm"
              >
                {n.is_active ? "বন্ধ করো" : "চালু করো"}
              </button>
              <button
                onClick={() => deleteNotice(n.id)}
                className="rounded border border-red-500 px-3 py-1 text-sm text-red-600"
              >
                মুছো
              </button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
