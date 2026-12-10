import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Database,
  FileSearch,
  Headphones,
  Music2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { Song } from "@/types";
import { LANGUAGES, formatTime } from "@/lib/store";

interface ResearchModalProps {
  open: boolean;
  onClose: () => void;
  songs: Song[];
}

export function ResearchModal({ open, onClose, songs }: ResearchModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const high = songs.filter((song) => song.confidence === "high").length;
  const medium = songs.filter((song) => song.confidence === "medium").length;
  const estimated = songs.filter((song) => song.confidence === "estimated").length;
  const manual = songs.filter((song) => song.manualReview).length;
  const verified = songs.filter((song) => song.status === "verified").length;
  const candidates = songs.reduce((sum, song) => sum + (song.candidateCount || song.candidates?.length || 0), 0);
  const avgChorus = songs.length
    ? Math.round(songs.reduce((sum, song) => sum + song.chorusStartTime, 0) / songs.length)
    : 0;
  const sourceCounts = songs.reduce<Record<string, number>>((acc, song) => {
    acc[song.timingSource] = (acc[song.timingSource] ?? 0) + 1;
    return acc;
  }, {});

  const sourceLabel: Record<string, string> = {
    "lrclib-synced-lyrics": "LRCLIB 同步歌詞",
    "netease-synced-lyrics": "網易雲同步歌詞",
    "qqmusic-synced-lyrics": "QQ 音樂同步歌詞",
    "structure-estimate": "曲式比例估算",
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="歌曲與時間軸研究方法"
        >
          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 30 }}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] border border-white/10 bg-[#1f1812] p-5 shadow-2xl sm:rounded-[28px] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-acid/20 bg-acid/[0.06] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-acid">
                  <FileSearch className="h-3 w-3" /> Research notes
                </div>
                <h2 className="mt-3 font-display text-3xl font-black leading-tight text-cream">這 {songs.length} 首，怎麼來的？</h2>
                <p className="mt-2 text-xs leading-relaxed text-white/40">
                  不是隨機抓搜尋頁，也不是手打假 ID。每首歌都經過影片搜尋、候選比較、嵌入驗證與歌詞時間軸分析。
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-xl border border-white/10 p-2 text-white/40 transition hover:border-white/25 hover:text-cream"
                aria-label="關閉研究說明"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { label: "歌曲總數", value: `${songs.length}`, icon: Music2 },
                { label: "搜尋候選", value: `${candidates}`, icon: FileSearch },
                { label: "影片已驗證", value: `${verified}`, icon: ShieldCheck },
                { label: "人工覆核", value: `${manual}`, icon: Check },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-white/8 bg-white/[0.025] px-3 py-3">
                  <stat.icon className="h-3.5 w-3.5 text-acid/80" />
                  <p className="mt-2 font-display text-xl font-black text-cream">{stat.value}</p>
                  <p className="text-[9px] text-white/35">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-3">
              {[
                {
                  step: "01",
                  title: "逐首搜尋 YouTube 影片",
                  body: "以「歌名 + 歌手 + 歌詞／lyrics」為查詢，透過 YouTube InnerTube 搜尋取得真實 Video ID、標題、頻道與長度。每首評分比較多個候選（平均約 19 個搜尋結果），優先找歌詞動畫版本，並保留已驗證的備用影片。",
                },
                {
                  step: "02",
                  title: "排除翻唱、Remix、Live 與錯誤版本",
                  body: "過濾 cover、翻唱、remix、live、karaoke、伴奏、reaction、鋼琴／吉他翻奏、剪輯與長度異常的影片，再用 YouTube oEmbed 確認影片存在且可被嵌入。",
                },
                {
                  step: "03",
                  title: "比對同步歌詞，定位重複的副歌段落",
                  body: "優先讀取 LRCLIB 的逐行時間軸，找不到時改用網易雲或 QQ 音樂同步歌詞。解析歌詞後，依重複次數與段落長度評分 2–8 行區塊；最高分段落第一次出現的位置即為副歌，前奏時間則取副歌前的實際歌詞行。",
                },
                {
                  step: "04",
                  title: "把歌詞時間映射到所選影片",
                  body: "依影片長度與原始音源長度等比例校正，避免 MV 前奏造成偏移。無法取得同步歌詞的歌曲會以曲式比例估算，並在資料庫明確標記「估算」，不冒充精準時間。",
                },
              ].map((item) => (
                <div key={item.step} className="flex gap-3 rounded-2xl border border-white/8 bg-white/[0.02] p-4">
                  <span className="font-display text-2xl font-black leading-none text-white/12">{item.step}</span>
                  <div>
                    <h3 className="text-[13px] font-semibold text-cream">{item.title}</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-white/40">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-2xl border border-white/8 bg-white/[0.02] p-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-[13px] font-semibold text-cream">
                  <Database className="h-4 w-4 text-violet" /> 目前資料庫的時間軸來源
                </h3>
                <span className="font-mono text-[9px] text-white/30">平均副歌 {formatTime(avgChorus)}</span>
              </div>
              <div className="mt-3 space-y-2">
                {Object.entries(sourceCounts).map(([source, count]) => (
                  <div key={source} className="flex items-center gap-3">
                    <span className="w-32 shrink-0 text-[10px] text-white/40">{sourceLabel[source] ?? source}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/6">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet to-acid"
                        style={{ width: `${(count / Math.max(songs.length, 1)) * 100}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono text-[10px] text-white/45">{count}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-acid/10 px-2.5 py-1 text-[9px] font-semibold text-acid">高信心 {high}</span>
                <span className="rounded-full bg-orange-400/10 px-2.5 py-1 text-[9px] font-semibold text-orange-300">中信心 {medium}</span>
                <span className="rounded-full bg-white/6 px-2.5 py-1 text-[9px] font-semibold text-white/40">估算 {estimated}</span>
                {LANGUAGES.map((language) => (
                  <span key={language.code} className="rounded-full border border-white/8 px-2.5 py-1 text-[9px] text-white/35">
                    {language.label} {songs.filter((song) => song.languageCode === language.code).length}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex gap-2.5 rounded-2xl border border-orange-400/15 bg-orange-400/[0.04] p-4">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-300/80" />
              <p className="text-[10px] leading-relaxed text-white/40">
                影片與地區授權由 YouTube 與權利人決定，之後仍可能失效或禁止嵌入。若遇到無法播放的影片，
                可至「歌曲資料庫」用鉛筆圖示貼上另一個 YouTube 網址，替換結果會存在你的瀏覽器。
                少數沒有公開同步歌詞的歌曲（目前 {estimated} 首）以曲式比例估算，已在列表標記。
              </p>
            </div>

            <div className="mt-4 rounded-2xl border border-white/8 p-4">
              <h3 className="text-[11px] font-semibold text-white/60">研究流程與可重現性</h3>
              <p className="mt-1.5 text-[10px] leading-relaxed text-white/35">
                批次研究腳本保存在 <code className="rounded bg-white/6 px-1 py-0.5 font-mono text-[9px] text-white/60">scripts/research.mjs</code>，
                原始影片、候選與時間軸報告保存在 <code className="rounded bg-white/6 px-1 py-0.5 font-mono text-[9px] text-white/60">scripts/research-report.json</code>，
                最終資料寫入 <code className="rounded bg-white/6 px-1 py-0.5 font-mono text-[9px] text-white/60">src/data/songs.json</code>。
                詳細指令與資料格式請見 README。
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-acid px-4 py-3 text-sm font-bold text-ink transition hover:bg-[#f2c96e]"
            >
              <Headphones className="h-4 w-4" /> 回去靠耳朵贏一局
            </button>
            <p className="mt-3 flex items-center justify-center gap-1 text-center text-[9px] text-white/20">
              <Sparkles className="h-2.5 w-2.5" /> {songs.length} 首、{LANGUAGES.length} 種語言、{songs.length} 個 YouTube Video ID
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
