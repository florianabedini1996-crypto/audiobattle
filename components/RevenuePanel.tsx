// components/RevenuePanel.tsx
"use client";
import { useCallback, useEffect, useState } from "react";
import { DollarSign, ChevronDown, RefreshCw } from "lucide-react";
import { getRevenue } from "@/lib/actions";
import { getSessionId } from "@/lib/session";
import { fmtUsd, KIND_LABEL, REVENUE_SPLIT } from "@/lib/pricing";
import type { PaymentKind } from "@/types/audiobattle";

type Revenue = Awaited<ReturnType<typeof getRevenue>>;
type RevenueData = Extract<Revenue, { ok: true }>["data"];

export function RevenuePanel({ code }: { code: string }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<RevenueData | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getRevenue(code, getSessionId());
    if (res.ok) setData(res.data);
    setLoading(false);
  }, [code]);

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [load]);

  const total = data?.totalCents ?? 0;

  return (
    <div className="ab-panel rounded-2xl overflow-hidden">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center gap-3 p-4 text-left">
        <div className="w-9 h-9 rounded-lg soft-gold flex items-center justify-center shrink-0"><DollarSign size={17} className="t-gold" /></div>
        <div className="flex-1 min-w-0">
          <div className="ab-mono text-[11px] ab-faint uppercase tracking-wider">Revenue</div>
          <div className="ab-h font-bold text-xl leading-none mt-0.5">{fmtUsd(total)}</div>
        </div>
        <div className="text-right mr-2 hidden sm:block">
          <div className="ab-mono text-[11px] ab-faint uppercase">Your share ({REVENUE_SPLIT.creatorPercent}%)</div>
          <div className="t-gold font-bold ab-h">{fmtUsd(data?.creatorCents ?? 0)}</div>
        </div>
        <ChevronDown size={18} className={`ab-dim transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <div className={`collapse-grid ${open ? "open" : ""}`}>
        <div className="collapse-inner">
          <div className="px-4 pb-4 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="ab-panel2 rounded-lg p-2.5"><div className="ab-faint text-[10px] ab-mono uppercase">Total</div><div className="ab-h font-bold">{fmtUsd(total)}</div></div>
              <div className="ab-panel2 rounded-lg p-2.5"><div className="ab-faint text-[10px] ab-mono uppercase">Creator 85%</div><div className="ab-h font-bold t-gold">{fmtUsd(data?.creatorCents ?? 0)}</div></div>
              <div className="ab-panel2 rounded-lg p-2.5"><div className="ab-faint text-[10px] ab-mono uppercase">Platform 15%</div><div className="ab-h font-bold ab-dim">{fmtUsd(data?.platformCents ?? 0)}</div></div>
            </div>

            {data && Object.keys(data.byKind).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(data.byKind).map(([k, cents]) => (
                  <span key={k} className="ab-mono text-[11px] ab-panel3 rounded-full px-2 py-0.5 ab-dim">{KIND_LABEL[k as PaymentKind] || k}: <span className="t-gold">{fmtUsd(cents)}</span></span>
                ))}
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="ab-mono text-[11px] ab-faint uppercase tracking-wider">Recent</div>
                <button onClick={load} className="ab-btn ab-faint hover:text-white text-xs flex items-center gap-1"><RefreshCw size={11} className={loading ? "animate-spin" : ""} /> Refresh</button>
              </div>
              {!data || data.recent.length === 0 ? (
                <div className="ab-faint text-xs">No revenue yet. Paid drops, Hype Bombs and Support show up here.</div>
              ) : (
                <div className="space-y-1">
                  {data.recent.map((p, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="ab-dim">{KIND_LABEL[p.kind as PaymentKind] || p.kind}{p.supporter_name ? ` · ${p.supporter_name}` : ""}</span>
                      <span className="t-gold ab-mono">{fmtUsd(p.amount_cents)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="ab-faint text-[10px]">Mock ledger — swap for Stripe later without changing this view.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
