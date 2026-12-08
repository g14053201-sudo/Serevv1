import { asc } from "drizzle-orm";
import { db } from "@/db";
import { serverSettings } from "@/db/schema";
import { defaultConfig, sanitizeConfig } from "@/lib/config";

export async function getSettings() {
  const rows = await db.select().from(serverSettings).orderBy(asc(serverSettings.id)).limit(1);
  if (rows[0]) {
    return { ...rows[0], config: sanitizeConfig({ ...defaultConfig, ...rows[0].config }) };
  }
  const [created] = await db
    .insert(serverSettings)
    .values({ publicHost: "", config: defaultConfig })
    .returning();
  return created;
}
