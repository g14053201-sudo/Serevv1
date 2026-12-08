"use client";

import { useActionState, useEffect, useRef } from "react";
import { createConvoy, registerForConvoy, type ActionResult } from "@/app/actions";

function Msg({ s }: { s: ActionResult | null }) {
  if (!s) return null;
  return <p className={`text-sm ${s.ok ? "text-emerald-400" : "text-red-400"}`}>{s.message}</p>;
}

export function CreateConvoyForm() {
  const [state, action, pending] = useActionState(createConvoy, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form
      ref={ref}
      action={(fd) => {
        const v = String(fd.get("startAt") ?? "");
        if (v) {
          const d = new Date(v); // браузер трактует как локальное время
          if (!Number.isNaN(d.getTime())) fd.set("startAt", d.toISOString());
        }
        action(fd);
      }}
      className="space-y-3"
    >
      <input name="title" required placeholder="Название *  (напр. «Вечерний рейс по Скандинавии»)" className="input" />
      <div className="grid grid-cols-2 gap-3">
        <input name="routeFrom" required placeholder="Откуда * (Берлин)" className="input" />
        <input name="routeTo" required placeholder="Куда * (Осло)" className="input" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <input name="cargo" placeholder="Груз (опц.)" className="input" />
        <input name="organizer" required placeholder="Организатор *" className="input" />
      </div>
      <label className="block text-xs text-slate-400">
        Старт (ваше местное время) *
        <input name="startAt" type="datetime-local" required className="input mt-1" />
      </label>
      <textarea name="description" rows={3} placeholder="Описание: требования к DLC, тягачу, точка сбора…" className="input" />
      <div className="flex items-center gap-3">
        <button className="btn" disabled={pending}>{pending ? "Создание…" : "Создать конвой"}</button>
        <Msg s={state} />
      </div>
    </form>
  );
}

export function RegisterForm({ convoyId }: { convoyId: number }) {
  const [state, action, pending] = useActionState(registerForConvoy, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="convoyId" value={convoyId} />
      <input name="nickname" required placeholder="Ваш ник" className="input max-w-[180px]" />
      <input name="truck" placeholder="Тягач (Scania S…)" className="input max-w-[200px]" />
      <button className="btn" disabled={pending}>{pending ? "…" : "Записаться"}</button>
      <Msg s={state} />
    </form>
  );
}
