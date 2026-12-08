import type { ReactNode } from "react";
import { headers } from "next/headers";
import { CodeBlock } from "@/components/CodeBlock";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const APP_ID = 1948160; // Euro Truck Simulator 2 Dedicated Server

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="card space-y-3">
      <h2 className="flex items-center gap-3 text-lg font-bold">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-500 text-sm text-black">{n}</span>
        {title}
      </h2>
      <div className="space-y-3 text-sm text-slate-300">{children}</div>
    </section>
  );
}

export default async function GuidePage() {
  const s = await getSettings();
  const c = s.config;
  const p1 = c.connection_dedicated_port;
  const p2 = c.query_dedicated_port;
  const h = await headers();
  const panelUrl = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host") ?? "ваша-панель"}`;

  const firewall = `sudo ufw allow ${p1}/udp comment "ETS2 connection"
sudo ufw allow ${p2}/udp comment "ETS2 query"
sudo ufw reload`;

  const install = `# Ubuntu / Debian
sudo dpkg --add-architecture i386
sudo add-apt-repository multiverse -y && sudo apt update
sudo apt install -y steamcmd lib32gcc-s1

# Отдельный пользователь для сервера
sudo useradd -m -s /bin/bash ets2
sudo -iu ets2

# Установка выделенного сервера (App ID ${APP_ID})
/usr/games/steamcmd +force_install_dir /home/ets2/server \\
  +login anonymous +app_update ${APP_ID} validate +quit

# Библиотека Steam для сервера
mkdir -p ~/.steam/sdk64
cp ~/.local/share/Steam/steamcmd/linux64/steamclient.so ~/.steam/sdk64/ 2>/dev/null \\
  || cp ~/.steam/steamcmd/linux64/steamclient.so ~/.steam/sdk64/`;

  const files = `# На сервере (от пользователя ets2)
mkdir -p "/home/ets2/.local/share/Euro Truck Simulator 2"
# Скопируйте туда 3 файла:
#   server_config.sii      — со страницы «Конфиг сервера»
#   server_packages.sii    — экспорт из игры
#   server_packages.dat    — экспорт из игры
scp server_config.sii server_packages.sii server_packages.dat \\
  ets2@SERVER_IP:"/home/ets2/.local/share/Euro Truck Simulator 2/"`;

  const unit = `# /etc/systemd/system/ets2-server.service
[Unit]
Description=Euro Truck Simulator 2 Dedicated Server (24/7)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=ets2
WorkingDirectory=/home/ets2/server/bin/linux_x64
# Автообновление при каждом (пере)запуске
ExecStartPre=/usr/games/steamcmd +force_install_dir /home/ets2/server +login anonymous +app_update ${APP_ID} +quit
ExecStart=/home/ets2/server/bin/linux_x64/server_launch.sh
Restart=always
RestartSec=10
TimeoutStartSec=900
LimitNOFILE=100000

[Install]
WantedBy=multi-user.target`;

  const enable = `sudo systemctl daemon-reload
sudo systemctl enable --now ets2-server
sudo systemctl status ets2-server
journalctl -u ets2-server -f   # живые логи`;

  const cron = `# sudo crontab -e
# Ежедневный рестарт в 05:00 МСК (с автообновлением через ExecStartPre)
0 5 * * * /bin/systemctl restart ets2-server

# Watchdog: каждые 5 минут спрашиваем эту панель, жив ли сервер, и перезапускаем, если нет
*/5 * * * * curl -fs "${panelUrl}/api/status?force=1" | grep -q '"online":true' || /bin/systemctl restart ets2-server`;

  const dockerfile = `# Dockerfile
FROM steamcmd/steamcmd:ubuntu-22
RUN steamcmd +force_install_dir /server +login anonymous +app_update ${APP_ID} validate +quit \\
 && mkdir -p /root/.steam/sdk64 \\
 && cp /root/.local/share/Steam/steamcmd/linux64/steamclient.so /root/.steam/sdk64/ || true
WORKDIR /server/bin/linux_x64
ENTRYPOINT ["./server_launch.sh"]`;

  const compose = `# docker-compose.yml
services:
  ets2:
    build: .
    container_name: ets2-server
    restart: unless-stopped        # 24/7: поднимется после краша и ребута
    ports:
      - "${p1}:${p1}/udp"
      - "${p2}:${p2}/udp"
    volumes:
      - ./data:/root/.local/share/Euro Truck Simulator 2
# Положите server_config.sii и server_packages.* в ./data, затем:
#   docker compose up -d --build`;

  const bat = `@echo off
title ETS2 Dedicated Server 24/7
:loop
echo [%date% %time%] Обновление сервера...
C:\\steamcmd\\steamcmd.exe +force_install_dir C:\\ets2server +login anonymous +app_update ${APP_ID} +quit
cd /d C:\\ets2server\\bin\\win_x64
echo [%date% %time%] Запуск сервера...
start /wait "" eurotrucks2_server.exe
echo [%date% %time%] Сервер остановлен, перезапуск через 10 сек...
timeout /t 10 /nobreak
goto loop`;

  const winFw = `netsh advfirewall firewall add rule name="ETS2 Server" dir=in action=allow protocol=UDP localport=${p1},${p2}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Как запустить сервер ETS2 24/7</h1>
        <p className="mt-1 max-w-3xl text-slate-400">
          Пошаговая инструкция для VPS/выделенного сервера. Все скрипты ниже уже подставлены с вашими портами
          (UDP {p1} и {p2}). Рекомендуемый минимум: 2 vCPU, 2–4 ГБ RAM, Ubuntu 22.04+, стабильный канал.
        </p>
      </div>

      <Step n={1} title="Откройте порты">
        <CodeBlock code={firewall} />
        <p className="text-slate-400">Если у хостера есть внешний файрвол, откройте те же UDP-порты и там.</p>
      </Step>

      <Step n={2} title="Установите SteamCMD и выделенный сервер">
        <CodeBlock code={install} />
      </Step>

      <Step n={3} title="Экспортируйте server_packages из игры">
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            В файле <code className="text-amber-300">Документы\Euro Truck Simulator 2\config.cfg</code> включите консоль:{" "}
            <code className="text-amber-300">uset g_developer &quot;1&quot;</code> и <code className="text-amber-300">uset g_console &quot;1&quot;</code>.
          </li>
          <li>Запустите игру, загрузите профиль с нужными DLC/модами (их будут требовать от игроков).</li>
          <li>
            Откройте консоль (<kbd className="rounded bg-white/10 px-1">~</kbd>) и введите{" "}
            <code className="text-amber-300">export_server_packages</code>.
          </li>
          <li>
            В папке документов появятся <b>server_packages.sii</b> и <b>server_packages.dat</b>.
          </li>
        </ol>
      </Step>

      <Step n={4} title="Загрузите конфиг и пакеты на сервер">
        <CodeBlock code={files} />
      </Step>

      <Step n={5} title="Автозапуск и автоперезапуск через systemd">
        <CodeBlock code={unit} title="ets2-server.service" />
        <CodeBlock code={enable} />
        <p className="text-slate-400">
          <code className="text-amber-300">Restart=always</code> перезапустит сервер через 10 секунд после любого падения, а
          после ребута машины он поднимется сам.
        </p>
      </Step>

      <Step n={6} title="Ежедневный рестарт и watchdog">
        <CodeBlock code={cron} title="crontab" />
        <p className="text-slate-400">
          Watchdog использует мониторинг этой панели (<code className="text-amber-300">/api/status</code>): если сервер не
          отвечает на Steam Query, он будет перезапущен.
        </p>
      </Step>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card space-y-3">
          <h2 className="text-lg font-bold">🐳 Вариант: Docker</h2>
          <CodeBlock code={dockerfile} title="Dockerfile" />
          <CodeBlock code={compose} title="docker-compose.yml" />
        </section>
        <section className="card space-y-3">
          <h2 className="text-lg font-bold">🪟 Вариант: Windows</h2>
          <p className="text-sm text-slate-400">
            Файлы конфига кладите в <code className="text-amber-300">Документы\Euro Truck Simulator 2\</code> пользователя,
            от которого запускается сервер.
          </p>
          <CodeBlock code={bat} title="start-ets2-247.bat" />
          <CodeBlock code={winFw} title="cmd (администратор)" />
          <p className="text-sm text-slate-400">
            Для автозапуска добавьте .bat в Планировщик заданий: триггер «При запуске системы», «Выполнять вне зависимости от
            входа пользователя».
          </p>
        </section>
      </div>

      <section className="card text-sm text-slate-300">
        <h2 className="mb-2 text-lg font-bold">Частые проблемы</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li><b>Сервера нет в списке</b> — проверьте <code className="text-amber-300">show_server: true</code>, открытые UDP-порты и логи (journalctl).</li>
          <li><b>«Missing packages» у игроков</b> — у игроков должны быть те же DLC/моды, что были при экспорте server_packages.</li>
          <li><b>Сервер меняет ID после рестарта</b> — укажите server_logon_token (App ID 227300).</li>
          <li><b>После обновления игры не пускает</b> — версия сервера должна совпадать с игрой: перезапустите сервис (обновится через ExecStartPre).</li>
        </ul>
      </section>
    </div>
  );
}
