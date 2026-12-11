import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Home,
  Printer,
  Smartphone,
} from "lucide-react";
import type { HostSheet } from "@/lib/hostSheet";
import {
  buildHostSheetText,
  clearHostSheet,
  downloadHostSheetText,
  loadHostSheet,
} from "@/lib/hostSheet";
import { formatTime } from "@/lib/store";
import type { Song } from "@/types";
import { cn } from "@/utils/cn";

interface HostSheetScreenProps {
  /** 從 URL hash 解出的靜態順序（手機 / 其他裝置用，不會即時同步） */
  hashSheet: { kind: HostSheet["kind"]; songIds: number[] } | null;
  allSongs: Song[];
  onClose: () => void;
}

/**
 * 主持人專用核對單：只顯示本局實際抽到的順序。
 * - 同台電腦開第二個視窗：讀 localStorage，並用 storage 事件即時同步題號。
 * - 手機開 #host= 連結：顯示靜態順序（沒有後端，所以不會即時同步）。
 * 請勿把這一頁投影到全班螢幕。
 */
export function HostSheetScreen({ hashSheet, allSongs, onClose }: HostSheetScreenProps) {
  const isHashMode = Boolean(hashSheet);
  const [liveSheet, setLiveSheet] = useState<HostSheet | null>(() =>
    isHashMode ? null : loadHostSheet()
  );
  const [copied, setCopied] = useState(false);
  // hash 模式下主持人可手動點選目前題號（手機無法即時同步）
  const [manualIndex, setManualIndex] = useState(0);

  // 同台電腦雙視窗：主視窗推進題號時，storage 事件會同步過來
  useEffect(() => {
    if (isHashMode) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === "songparty.host-sheet.v1") {
        setLiveSheet(loadHostSheet());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [isHashMode]);

  const sheet: HostSheet | null = useMemo(() => {
    if (hashSheet) {
      return {
        sessionId: "hash",
        kind: hashSheet.kind,
        createdAt: Date.now(),
        songIds: hashSheet.songIds,
        currentIndex: manualIndex,
        revealedIds: [],
      };
    }
    return liveSheet;
  }, [hashSheet, liveSheet, manualIndex]);

  const songsInOrder = useMemo(() => {
    if (!sheet) return [];
    return sheet.songIds
      .map((id) => allSongs.find((song) => song.id === id))
      .filter((song): song is Song => Boolean(song));
  }, [sheet, allSongs]);

  const currentIndex = sheet ? Math.min(sheet.currentIndex, Math.max(0, songsInOrder.length - 1)) : 0;
  const currentSong = songsInOrder[currentIndex];
  const revealedCount = sheet?.revealedIds.length ?? 0;

  const handleCopy = async () => {
    if (!sheet) return;
    const text = buildHostSheetText(sheet, songsInOrder);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard 不可用時改用下載
      downloadHostSheetText(text);
    }
  };

  const handleDownload = () => {
    if (!sheet) return;
    downloadHostSheetText(buildHostSheetText(sheet, songsInOrder));
  };

  const handleClear = () => {
    clearHostSheet();
    setLiveSheet(null);
  };

  if (!sheet || songsInOrder.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/5 text-white/40">
          <EyeOff className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-black text-cream">目前沒有進行中的核對單</h1>
        <p className="mt-2 text-sm text-white/50">
          請先在投影畫面按「開始遊戲」，系統會依本局實際抽到的順序自動產生核對單。
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-acid px-5 py-3 text-sm font-bold text-ink"
        >
          <Home className="h-4 w-4" /> 回到投影畫面
        </button>
      </div>
    );
  }

  const kindLabel =
    sheet.kind === "challenge" ? "全曲庫挑戰" : sheet.kind === "classic" ? "猜歌遊戲" : "班級派對";

  return (
    <div className="host-sheet-print mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-punch/30 bg-punch/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-punch">
              <Eye className="h-3.5 w-3.5" /> 主持人專用 · 請勿投影
            </div>
            <h1 className="mt-4 font-display text-3xl font-black text-cream sm:text-4xl">主持人核對單</h1>
            <p className="mt-2 text-sm text-white/50">
              {kindLabel} · 共 {songsInOrder.length} 題 · 依本局實際抽選順序（每次開局都會不同）
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-2xl font-black text-acid">
              {String(currentIndex + 1).padStart(2, "0")}
              <span className="text-white/25"> / {String(songsInOrder.length).padStart(2, "0")}</span>
            </p>
            <p className="mt-1 text-[11px] text-white/40">目前第 {currentIndex + 1} 題 · 已揭曉 {revealedCount} 題</p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-punch/25 bg-punch/[0.06] p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-punch" />
          <p className="text-xs leading-relaxed text-white/60">
            這一頁就是答案清單，<strong className="text-cream">絕對不要投影到全班螢幕</strong>。
            建議放在主持人自己的螢幕、手機，或印出來帶進教室。
            {isHashMode
              ? " 你現在是手機 / 其他裝置模式：此為靜態順序，不會即時同步，請點選下方題號自行對照。"
              : " 同台電腦的第二個視窗會自動同步題號；手機連結則是靜態順序。"}
          </p>
        </div>

        {currentSong && (
          <div className="mt-5 rounded-[24px] border border-acid/30 bg-acid/[0.06] p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-acid">
              {isHashMode ? "你點選的題目" : "目前題目（揭曉前先在這裡核對）"}
            </p>
            <h2 className="mt-2 font-display text-3xl font-black text-cream">{currentSong.title}</h2>
            <p className="mt-1 text-lg text-white/70">{currentSong.artist}</p>
            <p className="mt-2 text-xs text-white/40">
              {currentSong.languageLabel} · 副歌 {formatTime(currentSong.chorusStartTime)} · 前奏 {formatTime(currentSong.previewStartTime)}
            </p>
            {isHashMode && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-white/40">
                <Smartphone className="h-3.5 w-3.5" /> 手機模式：點下方任一題號切換目前題目
              </p>
            )}
          </div>
        )}

        <div className="host-sheet-actions mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2.5 text-xs font-bold text-ink transition hover:bg-white"
          >
            <Printer className="h-4 w-4" /> 列印核對單
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-xs font-semibold text-white/75 transition hover:border-white/30 hover:text-cream"
          >
            {copied ? <Check className="h-4 w-4 text-acid" /> : <Copy className="h-4 w-4" />}
            {copied ? "已複製" : "複製文字"}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-xs font-semibold text-white/75 transition hover:border-white/30 hover:text-cream"
          >
            <Download className="h-4 w-4" /> 下載 .txt
          </button>
          {!isHashMode && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2.5 text-xs font-semibold text-white/40 transition hover:border-punch/40 hover:text-punch"
            >
              清除本局核對單
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-xs font-semibold text-white/75 transition hover:border-white/30 hover:text-cream"
          >
            <Home className="h-4 w-4" /> 回到投影畫面
          </button>
        </div>

        <ol className="mt-6 space-y-2">
          {songsInOrder.map((song, index) => {
            const isCurrent = index === currentIndex;
            const isRevealed = sheet.revealedIds.includes(song.id);
            return (
              <li key={song.id}>
                <button
                  type={isHashMode ? "button" : undefined}
                  onClick={isHashMode ? () => setManualIndex(index) : undefined}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition sm:gap-4 sm:p-3.5",
                    isCurrent
                      ? "border-acid/50 bg-acid/[0.08]"
                      : isRevealed
                        ? "border-white/10 bg-white/[0.02] opacity-60"
                        : "border-white/8 bg-white/[0.02] hover:border-white/20"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-black",
                      isCurrent ? "bg-acid text-ink" : "bg-white/8 text-white/60"
                    )}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-cream">{song.title}</span>
                    <span className="block truncate text-[11px] text-white/40">
                      {song.artist} · {song.languageLabel} · 副歌 {formatTime(song.chorusStartTime)}
                    </span>
                  </span>
                  {isRevealed && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-acid/15 px-2.5 py-1 text-[10px] font-bold text-acid">
                      <Check className="h-3 w-3" /> 已揭曉
                    </span>
                  )}
                  {isCurrent && !isRevealed && (
                    <span className="shrink-0 rounded-full border border-acid/40 px-2.5 py-1 text-[10px] font-bold text-acid">
                      目前
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>

        <p className="mt-6 text-center text-[11px] leading-relaxed text-white/30">
          核對單由本局實際抽選順序自動產生，不需要後端資料庫。
          <br />
          同台電腦雙視窗會即時同步題號；手機連結為靜態順序，請依題號自行對照。
        </p>
      </motion.div>
    </div>
  );
}
