// types/audiobattle.ts
// Domain types. Column names are snake_case to match the Postgres schema and
// what supabase-js returns, so rows map straight onto these interfaces.

export type SubmissionType = "both" | "uploads" | "links";
export type SubmissionTier = "standard" | "priority" | "featured" | "super";
export type PaymentKind = "priority" | "featured" | "super" | "support" | "hype" | "battle_pass";
export type PaymentProvider = "mock" | "stripe";
export type SourceType = "upload" | "link";
export type SubmissionMode = "limited" | "open_pool";
export type SelectionMode = "random" | "oldest_first" | "manual";
export type TieBehavior = "host_decides" | "sudden_death_vote" | "random_winner";
export type RoomStatus = "collecting" | "closed" | "battling" | "paused" | "finished";
export type SubmissionStatus =
  | "in_pool"
  | "active"
  | "eliminated"
  | "disqualified"
  | "winner";
export type BattleStatus =
  | "listening"
  | "active"
  | "tie_pending"
  | "winner_revealed"
  | "skipped"
  | "finished";
export type VoterType = "host" | "guest";
export type RoomMode = "tournament"; // future: king_of_the_hill | blind | genre | team

export type FeedType =
  | "room"
  | "guest"
  | "submission"
  | "battle_started"
  | "vote"
  | "tie"
  | "winner"
  | "bye"
  | "round"
  | "removed"
  | "champion";

export interface Room {
  id: string;
  code: string;
  slug: string;
  host_session_id: string;
  title: string;
  theme: string | null;
  description: string | null;
  mode: RoomMode;
  min_submissions: number;
  max_submissions: number;
  submission_mode: SubmissionMode;
  allow_uploads: boolean;
  allow_links: boolean;
  one_submission_per_guest: boolean;
  voting_duration_seconds: number;
  host_vote_weight: number;
  guest_vote_weight: number;
  tie_behavior: TieBehavior;
  selection_mode: SelectionMode;
  blind_mode: boolean;
  submissions_open: boolean;
  status: RoomStatus;
  paused: boolean;
  paused_remaining_ms: number | null;
  current_round: number;
  current_battle_id: string | null;
  battle_number: number;
  final_winner_id: string | null;
  version: number;
  killed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Submission {
  id: string;
  room_id: string;
  guest_session_id: string;
  title: string;
  submitter_name: string;
  social_handle: string | null;
  source_type: SourceType;
  audio_url: string;
  status: SubmissionStatus;
  pinned: boolean;
  tier: SubmissionTier;
  round_number: number;
  created_at: string;
}

export interface Payment {
  id: string;
  room_id: string;
  session_id: string;
  kind: PaymentKind;
  amount_cents: number;
  creator_cents: number;
  platform_cents: number;
  currency: string;
  provider: PaymentProvider;
  submission_id: string | null;
  supporter_name: string | null;
  note: string | null;
  created_at: string;
}

export interface Battle {
  id: string;
  room_id: string;
  round_number: number;
  battle_number: number;
  left_submission_id: string;
  right_submission_id: string;
  winner_submission_id: string | null;
  status: BattleStatus;
  tie_rounds: number;
  started_at: string | null;
  voting_started_at: string | null;
  voting_ends_at: string | null;
  ended_at: string | null;
  created_at: string;
}

export interface Vote {
  id: string;
  room_id: string;
  battle_id: string;
  voter_session_id: string;
  voter_type: VoterType;
  selected_submission_id: string;
  vote_weight: number;
  created_at: string;
}

export interface FeedEvent {
  id: string;
  room_id: string;
  type: FeedType;
  text: string;
  created_at: string;
}

export interface Guest {
  id: string;
  room_id: string;
  session_id: string;
  display_name: string;
  created_at: string;
}

/** Composite state the realtime hook assembles for the UI. */
export interface RoomSnapshot {
  room: Room;
  submissions: Submission[];
  battles: Battle[];
  votes: Vote[];
  feed: FeedEvent[];
}

/** Mutable working state the pure battle engine operates on (server-side). */
export interface EngineState {
  room: Room;
  submissions: Submission[];
  battles: Battle[];
  votes: Vote[];
  newFeed: { type: FeedType; text: string }[];
  deleteVotesForBattles: string[];
}

/** Form payload from the Create Room screen. */
export interface CreateRoomInput {
  title: string;
  theme: string;
  maxSubmissions: number;
  subType: SubmissionType;
  minSubmissions: number;
  submissionMode: SubmissionMode;
  oneSubmissionPerGuest: boolean;
  votingDurationSeconds: number;
  hostVoteWeight: number;
  guestVoteWeight: number;
  tieBehavior: TieBehavior;
  selectionMode: SelectionMode;
  blindMode: boolean;
}

export type HostActionType =
  | "start_battle"
  | "start_manual"
  | "open_voting"
  | "next_battle"
  | "resolve"
  | "pick_winner"
  | "disqualify_in_battle"
  | "disqualify"
  | "skip"
  | "pause"
  | "resume"
  | "toggle_submissions"
  | "toggle_blind"
  | "set_selection_mode"
  | "block_session"
  | "kill_room"
  | "pin";
