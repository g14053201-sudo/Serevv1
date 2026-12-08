type Props = {
  title: string;
  routeFrom: string;
  routeTo: string;
  cargo: string;
  organizer: string;
  startAt: Date;
  count: number;
};

export function fmtDate(d: Date) {
  return d.toLocaleString("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Moscow",
  });
}

export function ConvoyHeader(p: Props) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">{p.title}</h3>
        <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
          {fmtDate(p.startAt)} МСК
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-300">
        📍 {p.routeFrom} <span className="text-amber-400">→</span> {p.routeTo}
        {p.cargo && <span className="text-slate-500"> • 📦 {p.cargo}</span>}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Организатор: {p.organizer} • Участников: {p.count}
      </p>
    </div>
  );
}
