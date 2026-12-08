import { asc, desc, gte, lt } from "drizzle-orm";
import { db } from "@/db";
import { convoyRegistrations, convoys } from "@/db/schema";
import { ConvoyHeader } from "@/components/ConvoyCard";
import { CreateConvoyForm, RegisterForm } from "@/components/ConvoyForms";
import { deleteConvoy } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function ConvoysPage() {
  const cutoff = new Date(Date.now() - 2 * 3600_000);
  const [upcoming, past, regs] = await Promise.all([
    db.select().from(convoys).where(gte(convoys.startAt, cutoff)).orderBy(asc(convoys.startAt)),
    db.select().from(convoys).where(lt(convoys.startAt, cutoff)).orderBy(desc(convoys.startAt)).limit(10),
    db.select().from(convoyRegistrations).orderBy(asc(convoyRegistrations.createdAt)),
  ]);
  const byConvoy = new Map<number, typeof regs>();
  for (const r of regs) {
    const list = byConvoy.get(r.convoyId) ?? [];
    list.push(r);
    byConvoy.set(r.convoyId, list);
  }
  const adminRequired = Boolean(process.env.ADMIN_KEY);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <section className="space-y-4">
        <h1 className="text-3xl font-extrabold">Конвои</h1>
        {upcoming.length === 0 && (
          <div className="card text-sm text-slate-400">Пока нет запланированных конвоев — создайте первый справа.</div>
        )}
        {upcoming.map((c) => {
          const list = byConvoy.get(c.id) ?? [];
          return (
            <article key={c.id} className="card space-y-4">
              <ConvoyHeader {...c} count={list.length} />
              {c.description && <p className="whitespace-pre-line text-sm text-slate-300">{c.description}</p>}
              {list.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {list.map((r) => (
                    <span key={r.id} className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs">
                      🚚 <b>{r.nickname}</b>
                      {r.truck && <span className="text-slate-500"> · {r.truck}</span>}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4">
                <RegisterForm convoyId={c.id} />
                <form action={deleteConvoy} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={c.id} />
                  {adminRequired && (
                    <input name="adminKey" type="password" placeholder="Ключ админа" className="input max-w-[130px]" />
                  )}
                  <button className="text-xs text-slate-500 hover:text-red-400">Удалить</button>
                </form>
              </div>
            </article>
          );
        })}

        {past.length > 0 && (
          <div className="pt-4">
            <h2 className="mb-3 text-lg font-semibold text-slate-400">Прошедшие</h2>
            <div className="space-y-2">
              {past.map((c) => (
                <div key={c.id} className="rounded-xl border border-white/5 bg-white/[0.02] p-4 opacity-70">
                  <ConvoyHeader {...c} count={(byConvoy.get(c.id) ?? []).length} />
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <aside className="card h-fit lg:sticky lg:top-24">
        <h2 className="mb-4 text-lg font-bold">Новый конвой</h2>
        <CreateConvoyForm />
      </aside>
    </div>
  );
}
