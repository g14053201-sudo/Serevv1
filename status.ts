import { desc, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { statusChecks } from "@/db/schema";
import { queryA2S } from "@/lib/a2s";
import { getSettings } from "@/lib/settings";

const CHECK_INTERVAL_MS = 30_000;

export type ServerStatus = {
  configured: boolean;
  host: string;
  queryPort: number;
  connectPort: number;
  online: boolean;
  players: number;
  maxPlayers: number;
  name: string;
  map: string;
  pingMs: number | null;
  checkedAt: string | null;
  uptime24h: number | null;
  uptime7d: number | null;
  history: { t: string; online: boolean; players: number }[];
};

async function uptimeSince(ms: number) {
  const since = new Date(Date.now() - ms);
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      up: sql<number>`count(*) filter (where ${statusChecks.online})::int`,
    })
    .from(statusChecks)
    .where(gte(statusChecks.checkedAt, since));
  if (!row || row.total === 0) return null;
  return Math.round((row.up / row.total) * 1000) / 10;
}

export async function getServerStatus(force = false): Promise<ServerStatus> {
  const settings = await getSettings();
  const host = settings.publicHost.trim();
  const queryPort = settings.config.query_dedicated_port;
  const connectPort = settings.config.connection_dedicated_port;

  let [last] = await db.select().from(statusChecks).orderBy(desc(statusChecks.id)).limit(1);

  if (host && (force || !last || Date.now() - last.checkedAt.getTime() > CHECK_INTERVAL_MS)) {
    let values: typeof statusChecks.$inferInsert;
    try {
      const info = await queryA2S(host, queryPort);
      values = {
        online: true,
        players: info.players,
        maxPlayers: info.maxPlayers,
        name: info.name,
        map: info.map,
        pingMs: info.pingMs,
      };
    } catch {
      values = { online: false, players: 0, maxPlayers: settings.config.max_players };
    }
    [last] = await db.insert(statusChecks).values(values).returning();
    // чистим историю старше 30 дней
    await db
      .delete(statusChecks)
      .where(lt(statusChecks.checkedAt, new Date(Date.now() - 30 * 86400_000)));
  }

  const historyRows = await db
    .select()
    .from(statusChecks)
    .orderBy(desc(statusChecks.id))
    .limit(48);

  return {
    configured: Boolean(host),
    host,
    queryPort,
    connectPort,
    online: host ? Boolean(last?.online) : false,
    players: last?.players ?? 0,
    maxPlayers: last?.maxPlayers || settings.config.max_players,
    name: last?.name || settings.config.lobby_name,
    map: last?.map ?? "",
    pingMs: last?.pingMs ?? null,
    checkedAt: last?.checkedAt.toISOString() ?? null,
    uptime24h: await uptimeSince(86400_000),
    uptime7d: await uptimeSince(7 * 86400_000),
    history: historyRows
      .reverse()
      .map((r) => ({ t: r.checkedAt.toISOString(), online: r.online, players: r.players })),
  };
}
