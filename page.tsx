import { ConfigEditor } from "@/components/ConfigEditor";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function ConfigPage() {
  const s = await getSettings();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">Конфиг выделенного сервера</h1>
        <p className="mt-1 text-slate-400">Настройте параметры и скачайте готовый server_config.sii для ETS2 Dedicated Server.</p>
      </div>
      <ConfigEditor initialConfig={s.config} initialHost={s.publicHost} adminRequired={Boolean(process.env.ADMIN_KEY)} />
    </div>
  );
}
