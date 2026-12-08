export type ServerConfig = {
  lobby_name: string;
  description: string;
  welcome_message: string;
  password: string;
  max_players: number;
  max_vehicles_total: number;
  max_ai_vehicles_player: number;
  max_ai_vehicles_player_spawn: number;
  connection_virtual_port: number;
  query_virtual_port: number;
  connection_dedicated_port: number;
  query_dedicated_port: number;
  player_damage: boolean;
  traffic: boolean;
  hide_in_company: boolean;
  hide_colliding: boolean;
  force_speed_limiter: boolean;
  mods_optioning: boolean;
  timezones: number;
  service_no_collision: boolean;
  in_menu_ghosting: boolean;
  name_tags: boolean;
  friends_only: boolean;
  show_server: boolean;
  moderator_list: string; // Steam ID64 через запятую
};

export const defaultConfig: ServerConfig = {
  lobby_name: "RU 24/7 Convoy | ETS2",
  description: "Круглосуточный сервер Euro Truck Simulator 2. Конвои каждый вечер!",
  welcome_message: "Добро пожаловать! Соблюдайте ПДД и уважайте других водителей.",
  password: "",
  max_players: 8,
  max_vehicles_total: 100,
  max_ai_vehicles_player: 50,
  max_ai_vehicles_player_spawn: 50,
  connection_virtual_port: 100,
  query_virtual_port: 101,
  connection_dedicated_port: 27015,
  query_dedicated_port: 27016,
  player_damage: true,
  traffic: true,
  hide_in_company: false,
  hide_colliding: true,
  force_speed_limiter: false,
  mods_optioning: false,
  timezones: 0,
  service_no_collision: false,
  in_menu_ghosting: false,
  name_tags: true,
  friends_only: false,
  show_server: true,
  moderator_list: "",
};

type FieldMeta = {
  key: keyof ServerConfig;
  label: string;
  hint?: string;
  min?: number;
  max?: number;
};

export const textFields: FieldMeta[] = [
  { key: "lobby_name", label: "Название лобби", hint: "Отображается в браузере серверов" },
  { key: "description", label: "Описание" },
  { key: "welcome_message", label: "Приветственное сообщение" },
  { key: "password", label: "Пароль", hint: "Оставьте пустым для открытого сервера" },
  { key: "moderator_list", label: "Модераторы (Steam ID64)", hint: "Через запятую: 7656119..., 7656119..." },
];

export const numberFields: FieldMeta[] = [
  { key: "max_players", label: "Макс. игроков", min: 1, max: 8, hint: "Лимит конвоя ETS2 — 8" },
  { key: "max_vehicles_total", label: "Всего машин трафика", min: 0, max: 500 },
  { key: "max_ai_vehicles_player", label: "AI-машин на игрока", min: 0, max: 500 },
  { key: "max_ai_vehicles_player_spawn", label: "Спавн AI на игрока", min: 0, max: 500 },
  { key: "connection_dedicated_port", label: "Порт подключения (UDP)", min: 1, max: 65535 },
  { key: "query_dedicated_port", label: "Query-порт (UDP)", min: 1, max: 65535 },
  { key: "connection_virtual_port", label: "Виртуальный порт подключения", min: 100, max: 200 },
  { key: "query_virtual_port", label: "Виртуальный query-порт", min: 100, max: 200 },
  { key: "timezones", label: "Часовые пояса", min: 0, max: 3, hint: "0 — выкл, 1 — реальное время, 2/3 — смещения" },
];

export const boolFields: FieldMeta[] = [
  { key: "player_damage", label: "Урон от игроков" },
  { key: "traffic", label: "AI-трафик" },
  { key: "hide_in_company", label: "Скрывать игроков на базах" },
  { key: "hide_colliding", label: "Скрывать застрявших (гостинг)" },
  { key: "force_speed_limiter", label: "Принудительный ограничитель скорости" },
  { key: "mods_optioning", label: "Опциональные моды" },
  { key: "service_no_collision", label: "Без коллизий на сервисах" },
  { key: "in_menu_ghosting", label: "Гостинг в меню" },
  { key: "name_tags", label: "Ники над машинами" },
  { key: "friends_only", label: "Только друзья" },
  { key: "show_server", label: "Показывать в списке серверов" },
];

function esc(v: string) {
  return v.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, " ");
}

/** Нормализует произвольный объект в корректный ServerConfig. */
export function sanitizeConfig(input: Partial<Record<keyof ServerConfig, unknown>>): ServerConfig {
  const out = { ...defaultConfig };
  for (const f of textFields) {
    const v = input[f.key];
    if (typeof v === "string") (out[f.key] as string) = v.slice(0, 300);
  }
  for (const f of numberFields) {
    const n = Number(input[f.key]);
    if (Number.isFinite(n)) {
      const clamped = Math.round(Math.min(f.max ?? n, Math.max(f.min ?? n, n)));
      (out[f.key] as number) = clamped;
    }
  }
  for (const f of boolFields) {
    const v = input[f.key];
    if (typeof v === "boolean") (out[f.key] as boolean) = v;
  }
  return out;
}

/** Генерирует содержимое server_config.sii для выделенного сервера ETS2. */
export function generateSii(cfg: ServerConfig, logonToken = ""): string {
  const mods = cfg.moderator_list
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => /^\d{17}$/.test(s));
  const b = (v: boolean) => (v ? "true" : "false");
  const lines = [
    "SiiNunit",
    "{",
    "server_config : _nameless.server.config {",
    ` lobby_name: "${esc(cfg.lobby_name)}"`,
    ` description: "${esc(cfg.description)}"`,
    ` welcome_message: "${esc(cfg.welcome_message)}"`,
    ` password: "${esc(cfg.password)}"`,
    ` max_players: ${cfg.max_players}`,
    ` max_vehicles_total: ${cfg.max_vehicles_total}`,
    ` max_ai_vehicles_player: ${cfg.max_ai_vehicles_player}`,
    ` max_ai_vehicles_player_spawn: ${cfg.max_ai_vehicles_player_spawn}`,
    ` connection_virtual_port: ${cfg.connection_virtual_port}`,
    ` query_virtual_port: ${cfg.query_virtual_port}`,
    ` connection_dedicated_port: ${cfg.connection_dedicated_port}`,
    ` query_dedicated_port: ${cfg.query_dedicated_port}`,
    ` server_logon_token: "${esc(logonToken)}"`,
    ` player_damage: ${b(cfg.player_damage)}`,
    ` traffic: ${b(cfg.traffic)}`,
    ` hide_in_company: ${b(cfg.hide_in_company)}`,
    ` hide_colliding: ${b(cfg.hide_colliding)}`,
    ` force_speed_limiter: ${b(cfg.force_speed_limiter)}`,
    ` mods_optioning: ${b(cfg.mods_optioning)}`,
    ` timezones: ${cfg.timezones}`,
    ` service_no_collision: ${b(cfg.service_no_collision)}`,
    ` in_menu_ghosting: ${b(cfg.in_menu_ghosting)}`,
    ` name_tags: ${b(cfg.name_tags)}`,
    ` friends_only: ${b(cfg.friends_only)}`,
    ` show_server: ${b(cfg.show_server)}`,
    ` moderator_list: ${mods.length}`,
    ...mods.map((id, i) => ` moderator_list[${i}]: ${id}`),
    "}",
    "",
    "}",
  ];
  return lines.join("\n");
}
