import rawSongs from "@/data/songs.json";
import type {
  GameProgress,
  LanguageCode,
  Settings,
  Song,
  SongCandidate,
  VideoOverride,
} from "@/types";

export const SONGS = rawSongs as Song[];

export const LANGUAGES: { code: LanguageCode; label: string; english: string; dot: string; accent: string }[] = [
  { code: "中", label: "中文", english: "Mandarin", dot: "#e4572e", accent: "from-punch/30" },
  { code: "台", label: "台語", english: "Taiwanese", dot: "#f0a35e", accent: "from-orange-400/30" },
  { code: "英", label: "英文", english: "English", dot: "#e9b44c", accent: "from-acid/30" },
  { code: "日", label: "日文", english: "Japanese", dot: "#5f9e8f", accent: "from-violet/30" },
  { code: "韓", label: "韓文", english: "Korean", dot: "#7d93a6", accent: "from-sky-400/30" },
];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);

export const DEFAULT_SETTINGS: Settings = {
  languages: [...LANGUAGE_CODES],
  rounds: 10,
  timer: 30,
  volume: 72,
};

export const DEFAULT_PROGRESS: GameProgress = {
  playedIds: [],
  totalScore: 0,
  games: 0,
  correct: 0,
  revealed: 0,
  bestStreak: 0,
  bestScore: 0,
};

const SETTINGS_KEY = "songparty.settings.v1";
const PROGRESS_KEY = "songparty.progress.v1";
const OVERRIDES_KEY = "songparty.video-overrides.v1";
const EXCLUDED_SONGS_KEY = "songparty.excluded-songs.v1";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return { ...fallback, ...parsed } as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage can be unavailable in private mode */
  }
}

export function loadSettings(): Settings {
  const settings = read<Settings>(SETTINGS_KEY, DEFAULT_SETTINGS);
  const validLanguages = settings.languages?.filter((code) =>
    LANGUAGE_CODES.includes(code as LanguageCode)
  ) as LanguageCode[];
  return {
    ...settings,
    languages: validLanguages?.length ? validLanguages : [...LANGUAGE_CODES],
    rounds: [10, 20, 0].includes(settings.rounds) ? settings.rounds : 10,
    timer: [20, 30, 45, 0].includes(settings.timer) ? settings.timer : 30,
    volume: Math.min(100, Math.max(0, Number(settings.volume) || 0)),
  };
}

export function saveSettings(settings: Settings) {
  write(SETTINGS_KEY, settings);
}

export function loadProgress(): GameProgress {
  const progress = read<GameProgress>(PROGRESS_KEY, DEFAULT_PROGRESS);
  return {
    playedIds: Array.isArray(progress.playedIds)
      ? progress.playedIds.filter((id) => typeof id === "number")
      : [],
    totalScore: Number(progress.totalScore) || 0,
    games: Number(progress.games) || 0,
    correct: Number(progress.correct) || 0,
    revealed: Number(progress.revealed) || 0,
    bestStreak: Number(progress.bestStreak) || 0,
    bestScore: Number(progress.bestScore) || 0,
  };
}

export function saveProgress(progress: GameProgress) {
  write(PROGRESS_KEY, progress);
}

export function loadOverrides(): Record<string, VideoOverride> {
  return read<Record<string, VideoOverride>>(OVERRIDES_KEY, {});
}

export function saveOverrides(overrides: Record<string, VideoOverride>) {
  write(OVERRIDES_KEY, overrides);
}

export function loadExcludedSongIds(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(EXCLUDED_SONGS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((id): id is number => Number.isInteger(id)))];
  } catch {
    return [];
  }
}

export function saveExcludedSongIds(ids: number[]) {
  write(EXCLUDED_SONGS_KEY, [...new Set(ids)]);
}

/** Merge locally verified replacement videos into the researched database. */
export function applyOverrides(
  songs: Song[],
  overrides: Record<string, VideoOverride>
): Song[] {
  return songs.map((song) => {
    const override = overrides[String(song.id)];
    if (!override?.videoId) return song;
    return {
      ...song,
      youtubeVideoId: override.videoId,
      youtubeUrl: `https://www.youtube.com/watch?v=${override.videoId}`,
      videoTitle: "本機替換的影片",
      channel: "本機驗證",
      status: "locally-verified",
    };
  });
}

export function extractVideoId(input: string): string | null {
  const value = input.trim();
  if (/^[\w-]{11}$/.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.hostname.includes("youtu.be")) {
      const id = url.pathname.replace("/", "").slice(0, 11);
      return /^[\w-]{11}$/.test(id) ? id : null;
    }
    const id = url.searchParams.get("v");
    if (id && /^[\w-]{11}$/.test(id)) return id;
    const embed = url.pathname.match(/\/(?:embed|shorts|live|v)\/([\w-]{11})/);
    if (embed) return embed[1];
  } catch {
    return null;
  }
  return null;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function thumbnail(videoId: string, size: "mq" | "hq" | "max" = "mq") {
  return `https://i.ytimg.com/vi/${videoId}/${size}default.jpg`;
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function languageMeta(code: LanguageCode) {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

export function languageCounts(songs: Song[]) {
  return LANGUAGE_CODES.reduce<Record<string, number>>((counts, code) => {
    counts[code] = songs.filter((song) => song.languageCode === code).length;
    return counts;
  }, {});
}

export interface StartGameResult {
  sessionSongs: Song[];
  progress: GameProgress;
  poolExhausted: boolean;
}

/**
 * Picks only enabled songs that haven't been used yet. Once every enabled song
 * in the selected language set has been played, that language's history resets.
 */
export function startGame(
  songs: Song[],
  settings: Settings,
  progress: GameProgress,
  options?: { includeAll?: boolean; excludedIds?: number[] }
): StartGameResult {
  const languages = settings.languages.length ? settings.languages : LANGUAGE_CODES;
  const excluded = new Set(options?.excludedIds ?? []);
  const filtered = songs.filter(
    (song) => languages.includes(song.languageCode) && !excluded.has(song.id)
  );
  if (!filtered.length) {
    return { sessionSongs: [], progress, poolExhausted: false };
  }

  const played = new Set(progress.playedIds);
  // 全曲庫挑戰：忽略聽過紀錄，把整批歌單完整交出來。
  let pool = options?.includeAll
    ? filtered
    : filtered.filter((song) => !played.has(song.id));
  let poolExhausted = false;
  let nextPlayed = [...progress.playedIds];

  if (!pool.length) {
    poolExhausted = true;
    const languageSet = new Set(languages);
    nextPlayed = progress.playedIds.filter((id) => {
      const song = songs.find((s) => s.id === id);
      return song ? !languageSet.has(song.languageCode) : true;
    });
    pool = filtered;
  }

  const count = settings.rounds === 0 ? pool.length : Math.min(settings.rounds, pool.length);
  return {
    sessionSongs: shuffle(pool).slice(0, count),
    progress: { ...progress, playedIds: nextPlayed },
    poolExhausted,
  };
}

export const TIMING_SOURCE_LABEL: Record<string, string> = {
  "lrclib-synced-lyrics": "LRCLIB 同步歌詞",
  "netease-synced-lyrics": "網易雲同步歌詞",
  "qqmusic-synced-lyrics": "QQ 音樂同步歌詞",
  "structure-estimate": "曲式估算",
};

export function confidenceLabel(confidence: string) {
  if (confidence === "high") return "高信心";
  if (confidence === "medium") return "中信心";
  return "估算";
}

export function candidateLabel(candidate: SongCandidate) {
  return `${candidate.channel} · ${formatTime(candidate.duration)}`;
}
