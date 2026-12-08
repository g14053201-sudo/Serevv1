"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { ServerStatus } from "@/lib/status";

function fmtTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function StatusPanel({ initial }: { initial: ServerStatus }) {
  const [s, setS] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const refresh = useCallback(async (force = false) => {
    setLoading(true);
    try {
      const r = await fetch(`/api/status${force ? "?force=1" : ""}`, { cache: "no-store" });
      if (r.ok) setS(await r.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setInterval(() => refresh(), 30_000);
    return () => clearInterval(id);
  }, [refresh]);

  const address = s.host ? `${s.host}:${s.connectPort}` : "";
  const state = !s.configured ? "unset" : s.online ? "online" : "offline";
  const badge = {
    online: { text: "ONLINE", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30", dot: "bg-emerald-400" },
    offline: { text: "OFFLINE", cls: "bg-red-500/15 text-red-300 border-red-500/30", dot: "bg-red-400" },
    unset: { text: "НЕ НАСТРОЕН", cls: "bg-slate-500/15 text-slate-300 border-slate-500/30", dot: "bg-slate-400" },
  }[state];
  const fill = s.maxPlayers ? Math.min(100, (s.players / s.maxPlayers) * 100) : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="card lg:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold tracking-wider ${badge.cls}`}>
              <span className={`h-2 w-2 rounded-full ${badge.dot} ${state === "online" ? "animate-pulse" : ""}`} />
              {badge.text}
            </div>
            <h2 className="mt-3 text-2xl font-bold">{s.name}</h2>
            {s.map && <p className="text-sm text-slate-400">Карта: {s.map}</p>}
          </div>
          <button className="btn-ghost" onClick={() => refresh(true)} disabled={loading}>
            {loading ? "Проверка…" : "↻ Проверить сейчас"}
          </button>
        </div>

        {!s.configured ? (
          <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            Укажите публичный IP/домен сервера на странице{" "}
            <Link href="/config" className="font-semibold underline">«Конфиг сервера»</Link>, чтобы включить мониторинг
            через Steam Query (UDP {s.queryPort}).
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs uppercase text-slate-500">Игроки</p>
              <p className="text-3xl font-bold">
                {s.players}
                <span className="text-lg text-slate-500">/{s.maxPlayers}</span>
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${fill}%` }} />
              </div>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Пинг (от панели)</p>
              <p className="text-3xl font-bold">{s.pingMs != null && s.online ? `${s.pingMs} мс` : "—"}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Адрес</p>
              <button
                className="mt-1 truncate rounded-md bg-black/40 px-2 py-1 font-mono text-sm text-amber-300 hover:bg-black/60"
                onClick={() => {
                  navigator.clipboard?.writeText(address);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                title="Скопировать"
              >
                {copied ? "Скопировано ✓" : address}
              </button>
            </div>
          </div>
        )}

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
            <span>История проверок (последние {s.history.length})</span>
            <span>Обновлено: {fmtTime(s.checkedAt)}</span>
          </div>
          <div className="flex h-10 items-end gap-[3px]">
            {s.history.length === 0 && <p className="text-xs text-slate-600">Пока нет данных</p>}
            {s.history.map((h, i) => (
              <div
                key={i}
                title={`${new Date(h.t).toLocaleString("ru-RU")} — ${h.online ? `онлайн, ${h.players} игр.` : "оффлайн"}`}
                className={`flex-1 rounded-sm ${h.online ? "bg-emerald-400/80" : "bg-red-500/70"}`}
                style={{ height: h.online ? `${30 + Math.min(70, h.players * 9)}%` : "100%" }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="card flex flex-col gap-4">
        <h3 className="font-semibold">Аптайм</h3>
        {[
          { label: "24 часа", v: s.uptime24h },
          { label: "7 дней", v: s.uptime7d },
        ].map((u) => (
          <div key={u.label}>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">{u.label}</span>
              <span className="font-bold">{u.v == null ? "—" : `${u.v}%`}</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full ${u.v != null && u.v >= 99 ? "bg-emerald-400" : u.v != null && u.v >= 90 ? "bg-amber-400" : "bg-red-400"}`}
                style={{ width: `${u.v ?? 0}%` }}
              />
            </div>
          </div>
        ))}
        <div className="mt-auto rounded-xl bg-black/30 p-3 text-xs text-slate-400">
          Как подключиться: ETS2 → <b className="text-slate-200">Конвой</b> → <b className="text-slate-200">Найти сессию</b> →
          найдите «{s.name}» в списке выделенных серверов.
        </div>
      </div>
    </div>
  );
}
