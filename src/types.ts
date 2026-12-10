export type LanguageCode = "中" | "台" | "英" | "日" | "韓";

export interface SongCandidate {
  videoId: string;
  title: string;
  channel: string;
  duration: number;
  score?: number;
  embeddable?: boolean;
  oembedTitle?: string;
}

export interface Song {
  id: number;
  title: string;
  artist: string;
  originalVocalists?: string[];
  language: string;
  languageLabel: string;
  languageCode: LanguageCode;
  genre: string;
  youtubeVideoId: string;
  youtubeUrl: string;
  previewStartTime: number;
  chorusStartTime: number;
  status: string;
  duration: number;
  videoTitle: string;
  channel: string;
  timingSource: string;
  confidence: "high" | "medium" | "estimated" | string;
  lyricsApi: string | null;
  lyricsMatched: string | null;
  candidateCount: number;
  candidates: SongCandidate[];
  manualReview?: boolean;
  reason?: string;
}

export interface Settings {
  languages: LanguageCode[];
  rounds: number; // 0 = all
  timer: number; // seconds, 0 = off
  volume: number; // 0-100
}

export interface GameProgress {
  playedIds: number[];
  totalScore: number;
  games: number;
  correct: number;
  revealed: number;
  bestStreak: number;
  bestScore: number;
}

export type RevealMode = "guess" | "reveal" | "timeout";

export interface AnswerRecord {
  songId: number;
  correct: boolean;
  mode: RevealMode;
  points: number;
  secondsLeft: number;
}

export type SessionKind = "classic" | "party" | "challenge";

export interface GameSession {
  songs: Song[];
  answers: AnswerRecord[];
  score: number;
  streak: number;
  bestStreak: number;
  /** party = 班級舉手搶答；classic = 舊版自評；challenge = 全曲庫挑戰 */
  kind: SessionKind;
}

export interface VideoOverride {
  videoId: string;
  savedAt: number;
}
