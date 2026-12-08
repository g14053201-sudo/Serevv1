"use client";

import { useState } from "react";

export function CodeBlock({ code, title }: { code: string; title?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative">
      <div className="flex items-center justify-between rounded-t-xl border border-b-0 border-white/10 bg-white/5 px-4 py-1.5 text-xs text-slate-400">
        <span className="font-mono">{title ?? "bash"}</span>
        <button
          className="hover:text-amber-300"
          onClick={() => {
            navigator.clipboard?.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? "✓ скопировано" : "копировать"}
        </button>
      </div>
      <pre className="code !rounded-t-none">{code}</pre>
    </div>
  );
}
