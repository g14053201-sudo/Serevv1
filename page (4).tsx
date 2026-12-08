import Link from "next/link";
import { asc, count, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { convoyRegistrations, convoys } from "@/db/schema";
import { getServerStatus } from "@/lib/status";
import { getSettings } from "@/lib/settings";
import { StatusPanel } from "@/components/StatusPanel";
import { ConvoyHeader } from "@/components/ConvoyCard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [status, settings] = await Promise.all([getServerStatus(), getSettings()]);
  const upcoming = await db
    .select({
      id: convoys.id,
      title: convoys.title,
      routeFrom: convoys.routeFrom,
      routeTo: convoys.routeTo,
      cargo: convoys.cargo,
      organizer: convoys.organizer,
      startAt: convoys.startAt,
      count: count(convoyRegistrations.id),
    })
    .from(convoys)
    .leftJoin(convoyRegistrations, eq(convoyRegistrations.convoyId, convoys.id))
    .where(gte(convoys.startAt, new Date(Date.now() - 2 * 3600_000)))
    .groupBy(convoys.id)
    .orderBy(asc(convoys.startAt))
    .limit(3);

  const c = settings.config;
  const rules = [
    { k: "Трафик", v: c.traffic ? "Вкл" : "Выкл" },
    { k: "Урон", v: c.player_damage ? "Вкл" : "Выкл" },
    { k: "Ограничитель", v: c.force_speed_limiter ? "Обязателен" : "Нет" },
    { k: "Пароль", v: c.password ? "Да" : "Открытый" },
    { k: "Гостинг", v: c.hide_colliding ? "Вкл" : "Выкл" },
    { k: "Слоты", v: String(c.max_players) },
  ];

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Сервер <span className="text-amber-400">24/7</span> в Euro Truck Simulator 2
        </h1>
        <p className="mt-2 max-w-2xl text-slate-400">{c.description}</p>
      </section>

      <StatusPanel initial={status} />

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">Ближайшие конвои</h2>
            <Link href="/convoys" className="text-sm text-amber-400 hover:underline">Все конвои →</Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500">
              Запланированных конвоев нет. <Link href="/convoys" className="text-amber-400 underline">Создайте первый!</Link>
            </p>
          ) : (
            <div className="space-y-3">
              {upcoming.map((u) => (
                <div key={u.id} className="rounded-xl border border-white/10 bg-black/20 p-4">
                  <ConvoyHeader {...u} />
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card">
          <h2 className="mb-4 text-xl font-bold">Правила сессии</h2>
          <dl className="grid grid-cols-2 gap-2">
            {rules.map((r) => (
              <div key={r.k} className="rounded-lg bg-black/30 p-2.5">
                <dt className="text-[11px] uppercase text-slate-500">{r.k}</dt>
                <dd className="font-semibold">{r.v}</dd>
              </div>
            ))}
          </dl>
          {c.welcome_message && (
            <p className="mt-4 rounded-lg border-l-2 border-amber-400 bg-amber-500/5 p-3 text-sm italic text-slate-300">
              «{c.welcome_message}»
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
