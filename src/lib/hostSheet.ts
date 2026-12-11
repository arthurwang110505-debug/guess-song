import type { SessionKind, Song } from "@/types";

/**
 * 主持人核對單：不用後端資料庫。
 *
 * 每次開局的抽歌順序都是隨機的（見 store.startGame 的 shuffle），
 * 所以核對單不能用固定歌單，必須在開局當下把「實際抽到的順序」
 * 記下來。做法只有兩種，都不需要伺服器、不需要資料庫、不需要登入：
 *  1. 主持人視窗：開局時把 songIds 順序寫進 localStorage，同台電腦的
 *     第二個視窗用 storage 事件即時同步（雙螢幕：投影 + 主持人螢幕）。
 *  2. 手機核對連結：把順序編進 URL hash（#host=party:17,4,26,...），
 *     主持人複製連結到手機開啟即可——歌單資料本來就打包在前端 JS 裡，
 *     手機不需要連後端。
 */

export interface HostSheet {
  sessionId: string;
  kind: SessionKind;
  createdAt: number;
  /** 實際抽到的順序（不是資料庫的固定順序） */
  songIds: number[];
  currentIndex: number;
  revealedIds: number[];
}

const HOST_SHEET_KEY = "songparty.host-sheet.v1";

export function createHostSheet(kind: SessionKind, songs: Song[]): HostSheet {
  return {
    sessionId: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    createdAt: Date.now(),
    songIds: songs.map((song) => song.id),
    currentIndex: 0,
    revealedIds: [],
  };
}

export function saveHostSheet(sheet: HostSheet) {
  try {
    window.localStorage.setItem(HOST_SHEET_KEY, JSON.stringify(sheet));
  } catch {
    /* private mode 等情況忽略 */
  }
}

export function loadHostSheet(): HostSheet | null {
  try {
    const raw = window.localStorage.getItem(HOST_SHEET_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as HostSheet;
    if (!Array.isArray(parsed.songIds) || parsed.songIds.length === 0) return null;
    return {
      ...parsed,
      currentIndex: Number.isFinite(parsed.currentIndex) ? parsed.currentIndex : 0,
      revealedIds: Array.isArray(parsed.revealedIds) ? parsed.revealedIds : [],
    };
  } catch {
    return null;
  }
}

export function clearHostSheet() {
  try {
    window.localStorage.removeItem(HOST_SHEET_KEY);
  } catch {
    /* ignore */
  }
}

/** 把本局順序編進 URL hash，給手機 / 其他裝置開啟（靜態、不用後端）。 */
export function encodeHostSheetUrl(sheet: HostSheet): string {
  const hash = `#host=${sheet.kind}:${sheet.songIds.join(",")}`;
  return `${window.location.origin}${window.location.pathname}${hash}`;
}

export interface DecodedHostSheet {
  kind: SessionKind;
  songIds: number[];
}

/** 從 #host=party:17,4,26 解析出本局順序。 */
export function decodeHostSheetFromHash(hash: string): DecodedHostSheet | null {
  const match = hash.match(/#host=([a-z]+):([\d,]+)/);
  if (!match) return null;
  const kind = (["party", "challenge", "classic"].includes(match[1]) ? match[1] : "party") as SessionKind;
  const songIds = match[2]
    .split(",")
    .map((part) => Number(part))
    .filter((id) => Number.isInteger(id) && id > 0);
  if (!songIds.length) return null;
  return { kind, songIds };
}
