"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { convoyRegistrations, convoys, serverSettings } from "@/db/schema";
import { sanitizeConfig, type ServerConfig } from "@/lib/config";
import { getSettings } from "@/lib/settings";

export type ActionResult = { ok: boolean; message: string };

function checkAdmin(key: string | undefined | null) {
  const expected = process.env.ADMIN_KEY;
  if (!expected) return true;
  return key === expected;
}

export async function adminRequired() {
  return Boolean(process.env.ADMIN_KEY);
}

export async function saveSettings(input: {
  publicHost: string;
  config: Partial<ServerConfig>;
  adminKey?: string;
}): Promise<ActionResult> {
  if (!checkAdmin(input.adminKey)) return { ok: false, message: "Неверный ключ администратора" };
  const host = String(input.publicHost ?? "").trim().slice(0, 255);
  if (host && !/^[a-zA-Z0-9.\-:]+$/.test(host)) {
    return { ok: false, message: "Некорректный адрес сервера" };
  }
  const config = sanitizeConfig(input.config);
  const current = await getSettings();
  await db
    .update(serverSettings)
    .set({ publicHost: host, config, updatedAt: new Date() })
    .where(eq(serverSettings.id, current.id));
  revalidatePath("/", "layout");
  return { ok: true, message: "Настройки сохранены" };
}

export async function createConvoy(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const title = get("title");
  const routeFrom = get("routeFrom");
  const routeTo = get("routeTo");
  const organizer = get("organizer");
  const startRaw = get("startAt");
  if (!title || !routeFrom || !routeTo || !organizer || !startRaw) {
    return { ok: false, message: "Заполните все обязательные поля" };
  }
  const startAt = new Date(startRaw);
  if (Number.isNaN(startAt.getTime())) return { ok: false, message: "Некорректная дата" };
  if (startAt.getTime() < Date.now() - 60_000) return { ok: false, message: "Дата должна быть в будущем" };

  await db.insert(convoys).values({
    title: title.slice(0, 120),
    description: get("description").slice(0, 1000),
    routeFrom: routeFrom.slice(0, 80),
    routeTo: routeTo.slice(0, 80),
    cargo: get("cargo").slice(0, 80),
    organizer: organizer.slice(0, 40),
    startAt,
  });
  revalidatePath("/convoys");
  revalidatePath("/");
  return { ok: true, message: "Конвой создан!" };
}

export async function registerForConvoy(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const convoyId = Number(fd.get("convoyId"));
  const nickname = String(fd.get("nickname") ?? "").trim().slice(0, 40);
  const truck = String(fd.get("truck") ?? "").trim().slice(0, 60);
  if (!convoyId || !nickname) return { ok: false, message: "Укажите ник" };
  const [c] = await db.select().from(convoys).where(eq(convoys.id, convoyId)).limit(1);
  if (!c) return { ok: false, message: "Конвой не найден" };
  const inserted = await db
    .insert(convoyRegistrations)
    .values({ convoyId, nickname, truck })
    .onConflictDoNothing()
    .returning();
  if (inserted.length === 0) return { ok: false, message: "Этот ник уже записан" };
  revalidatePath("/convoys");
  revalidatePath("/");
  return { ok: true, message: "Вы записаны!" };
}

export async function deleteConvoy(fd: FormData) {
  if (!checkAdmin(String(fd.get("adminKey") ?? ""))) return;
  const id = Number(fd.get("id"));
  if (id) await db.delete(convoys).where(eq(convoys.id, id));
  revalidatePath("/convoys");
  revalidatePath("/");
}
