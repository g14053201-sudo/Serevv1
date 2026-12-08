"use client";

import { useMemo, useState, useTransition } from "react";
import { saveSettings } from "@/app/actions";
import { boolFields, generateSii, numberFields, textFields, type ServerConfig } from "@/lib/config";

export function ConfigEditor({
  initialConfig,
  initialHost,
  adminRequired,
}: {
  initialConfig: ServerConfig;
  initialHost: string;
  adminRequired: boolean;
}) {
  const [cfg, setCfg] = useState(initialConfig);
  const [host, setHost] = useState(initialHost);
  const [token, setToken] = useState("");
  const [adminKey, setAdminKey] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState(false);

  const sii = useMemo(() => generateSii(cfg, token), [cfg, token]);
  const preview = useMemo(() => generateSii(cfg, token ? "••••••••" : ""), [cfg, token]);

  const set = <K extends keyof ServerConfig>(k: K, v: ServerConfig[K]) => setCfg((c) => ({ ...c, [k]: v }));

  const download = () => {
    const blob = new Blob([sii], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "server_config.sii";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        <div className="card space-y-3">
          <h2 className="font-semibold">Мониторинг</h2>
          <label className="block text-sm">
            <span className="text-slate-400">Публичный IP или домен сервера</span>
            <input className="input mt-1" value={host} onChange={(e) => setHost(e.target.value)} placeholder="123.45.67.89 или ets2.example.ru" />
          </label>
          <p className="text-xs text-slate-500">Панель опрашивает сервер по Steam Query (A2S) на UDP-порт {cfg.query_dedicated_port}.</p>
        </div>

        <div className="card space-y-3">
          <h2 className="font-semibold">Основное</h2>
          {textFields.map((f) => (
            <label key={f.key} className="block text-sm">
              <span className="text-slate-400">{f.label}</span>
              <input
                className="input mt-1"
                value={cfg[f.key] as string}
                onChange={(e) => set(f.key, e.target.value as never)}
              />
              {f.hint && <span className="text-xs text-slate-500">{f.hint}</span>}
            </label>
          ))}
          <label className="block text-sm">
            <span className="text-slate-400">Steam server_logon_token</span>
            <input className="input mt-1 font-mono" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Не сохраняется — только для скачивания" />
            <span className="text-xs text-slate-500">
              Создайте на{" "}
              <a className="text-amber-400 underline" href="https://steamcommunity.com/dev/managegameservers" target="_blank" rel="noreferrer">
                steamcommunity.com/dev/managegameservers
              </a>{" "}
              с App ID <b>227300</b>. Без токена сервер получает временный ID при каждом рестарте.
            </span>
          </label>
        </div>

        <div className="card">
          <h2 className="mb-3 font-semibold">Лимиты и порты</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {numberFields.map((f) => (
              <label key={f.key} className="block text-sm">
                <span className="text-slate-400">{f.label}</span>
                <input
                  type="number"
                  min={f.min}
                  max={f.max}
                  className="input mt-1"
                  value={cfg[f.key] as number}
                  onChange={(e) => set(f.key, Number(e.target.value) as never)}
                />
                {f.hint && <span className="text-xs text-slate-500">{f.hint}</span>}
              </label>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="mb-3 font-semibold">Правила</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {boolFields.map((f) => {
              const on = cfg[f.key] as boolean;
              return (
                <button
                  type="button"
                  key={f.key}
                  onClick={() => set(f.key, !on as never)}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition ${
                    on ? "border-amber-400/50 bg-amber-500/10" : "border-white/10 bg-black/20"
                  }`}
                >
                  <span>{f.label}</span>
                  <span className={`relative h-5 w-9 rounded-full transition ${on ? "bg-amber-500" : "bg-slate-700"}`}>
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-4 lg:sticky lg:top-24 lg:h-fit">
        <div className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">server_config.sii</h2>
            <div className="flex gap-2">
              <button
                className="btn-ghost"
                onClick={() => {
                  navigator.clipboard?.writeText(sii);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? "✓ Скопировано" : "Копировать"}
              </button>
              <button className="btn" onClick={download}>⬇ Скачать</button>
            </div>
          </div>
          <pre className="code max-h-[460px]">{preview}</pre>
        </div>
        <div className="card space-y-3">
          {adminRequired && (
            <input className="input" type="password" placeholder="Ключ администратора" value={adminKey} onChange={(e) => setAdminKey(e.target.value)} />
          )}
          <div className="flex items-center gap-3">
            <button
              className="btn"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setMsg(await saveSettings({ publicHost: host, config: cfg, adminKey }));
                })
              }
            >
              {pending ? "Сохранение…" : "💾 Сохранить настройки"}
            </button>
            {msg && <span className={`text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.message}</span>}
          </div>
          <p className="text-xs text-slate-500">
            Сохранённые настройки используются на главной и в скриптах на странице «Запуск 24/7». Положите файл в{" "}
            <code className="text-amber-300">~/.local/share/Euro Truck Simulator 2/</code> (Linux) или{" "}
            <code className="text-amber-300">Документы\Euro Truck Simulator 2\</code> (Windows).
          </p>
        </div>
      </div>
    </div>
  );
}
