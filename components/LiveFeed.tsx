// components/LiveFeed.tsx
import { Activity, Flame, Trophy, Crown, ChevronsRight, AlertCircle, Mic2, Users, Vote, X } from "lucide-react";
import type { FeedEvent, FeedType } from "@/types/audiobattle";
import { relTime } from "@/lib/format";

const ICON: Record<string, [typeof Activity, string]> = {
  battle_started: [Flame, "t-coral"], winner: [Trophy, "t-gold"], champion: [Crown, "t-gold"],
  bye: [ChevronsRight, "t-cyan"], round: [ChevronsRight, "t-cyan"], tie: [AlertCircle, "t-coral"],
  submission: [Mic2, "t-cyan"], guest: [Users, "ab-dim"], vote: [Vote, "ab-dim"], removed: [X, "t-danger"], room: [Activity, "ab-dim"],
};

function Row({ item }: { item: FeedEvent }) {
  const [Icon, col] = ICON[item.type as FeedType] || [Activity, "ab-dim"];
  return (
    <div className="text-xs flex items-center gap-2 anim-feedIn">
      <Icon size={12} className={`${col} shrink-0`} />
      <span className="ab-dim flex-1 truncate">{item.text}</span>
      <span className="ab-faint ab-mono shrink-0">{relTime(item.created_at)}</span>
    </div>
  );
}

export function LiveFeed({ feed }: { feed: FeedEvent[] }) {
  return (
    <div className="ab-panel rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <Activity size={15} className="t-coral" />
        <div className="ab-h font-extrabold">Live feed</div>
        <span className="w-2 h-2 rounded-full bg-coral anim-pulse" />
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1.5 max-h-44 overflow-y-auto">
        {feed.length === 0 ? (
          <div className="ab-faint text-sm">Activity will show here as the event runs.</div>
        ) : (
          feed.slice(0, 20).map((it) => <Row key={it.id} item={it} />)
        )}
      </div>
    </div>
  );
}
