import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { ServerConfig } from "../lib/config";

export const serverSettings = pgTable("server_settings", {
  id: serial("id").primaryKey(),
  publicHost: text("public_host").notNull().default(""),
  config: jsonb("config").$type<ServerConfig>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const convoys = pgTable("convoys", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  routeFrom: text("route_from").notNull(),
  routeTo: text("route_to").notNull(),
  cargo: text("cargo").notNull().default(""),
  organizer: text("organizer").notNull(),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const convoyRegistrations = pgTable(
  "convoy_registrations",
  {
    id: serial("id").primaryKey(),
    convoyId: integer("convoy_id")
      .notNull()
      .references(() => convoys.id, { onDelete: "cascade" }),
    nickname: text("nickname").notNull(),
    truck: text("truck").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("convoy_nick_unique").on(t.convoyId, t.nickname)],
);

export const statusChecks = pgTable("status_checks", {
  id: serial("id").primaryKey(),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
  online: boolean("online").notNull(),
  players: integer("players").notNull().default(0),
  maxPlayers: integer("max_players").notNull().default(0),
  name: text("name").notNull().default(""),
  map: text("map").notNull().default(""),
  pingMs: integer("ping_ms"),
});
