import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Ban,
  Check,
  ChevronRight,
  Clock3,
  Database,
  ExternalLink,
  Info,
  PencilLine,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import {
  LANGUAGES,
  LANGUAGE_CODES,
  TIMING_SOURCE_LABEL,
  confidenceLabel,
  extractVideoId,
  formatTime,
  thumbnail,
} from "@/lib/store";
import type { LanguageCode, Song, VideoOverride } from "@/types";
import { cn } from "@/utils/cn";

interface LibraryScreenProps {
  songs: Song[];
  overrides: Record<string, VideoOverride>;
  excludedSongIds: number[];
  onToggleExcluded: (songId: number, excluded: boolean) => void;
  onSaveOverride: (songId: number, videoId: string) => void;
  onRemoveOverride: (songId: number) => void;
  onBack: () => void;
  onStart: () => void;
}

type ConfidenceFilter = "all" | "verified" | "review";

export function LibraryScreen({
  songs,
  overrides,
  excludedSongIds,
  onToggleExcluded,
  onSaveOverride,
  onRemoveOverride,
  onBack,
  onStart,
}: LibraryScreenProps) {
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<LanguageCode | "all">("all");
  const [confidence, setConfidence] = useState<ConfidenceFilter>("all");
  const [selected, setSelected] = useState<Song | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const counts = useMemo(
    () =>
      LANGUAGE_CODES.reduce<Record<string, number>>((acc, code) => {
        acc[code] = songs.filter((song) => song.languageCode === code).length;
        return acc;
      }, {}),
    [songs]
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return songs.filter((song) => {
      if (language !== "all" && song.languageCode !== language) return false;
      if (confidence === "review" && song.confidence === "high") return false;
      if (confidence === "verified" && song.confidence !== "high") return false;
      if (!term) return true;
      return [song.title, song.artist, song.videoTitle, song.channel, String(song.id)]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [songs, query, language, confidence]);

  const highCount = songs.filter((song) => song.confidence === "high").length;
  const reviewCount = songs.length - highCount;
  const overrideCount = Object.keys(overrides).length;
  const excludedCount = songs.filter((song) => excludedSongIds.includes(song.id)).length;

  const openEditor = (song: Song) => {
    setSelected(song);
    setInput(overrides[String(song.id)]?.videoId ?? song.youtubeVideoId);
    setError(null);
  };

  const save = () => {
    if (!selected) return;
    const id = extractVideoId(input);
    if (!id) {
      setError("請輸入有效的 YouTube 網址或 11 位 Video ID。");
      return;
    }
    onSaveOverride(selected.id, id);
    setError(null);
    setSelected(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-[11px] font-semibold text-white/55 transition hover:border-white/20 hover:text-cream"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> 回到派對
      </button>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/45">
            <Database className="h-3 w-3 text-acid" /> {songs.length}-track database
          </div>
          <h1 className="mt-4 font-display text-4xl font-black leading-tight text-cream sm:text-5xl">
            歌曲資料庫
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/45">
            每一首都是實際的 YouTube 影片，透過搜尋與 oEmbed 驗證後寫入。
            副歌時間由同步歌詞的重複段落推算，少數無同步歌詞者標記為「估算」，不會隱藏來源。
            勾選「不出題」可將歌曲排除於之後的新遊戲，設定只保存在這台電腦。
          </p>
        </div>
        <button
          type="button"
          onClick={onStart}
          className="inline-flex items-center gap-2 rounded-full bg-acid px-5 py-3 text-sm font-bold text-ink transition hover:bg-[#f2c96e]"
        >
          <Sparkles className="h-4 w-4" /> 直接開始遊戲
        </button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {[
          { label: "收錄歌曲", value: `${songs.length}`, caption: "歌曲總數", icon: Database },
          { label: "高信心時間軸", value: `${highCount}`, caption: "同步歌詞判定", icon: ShieldCheck },
          { label: "需覆核／估算", value: `${reviewCount}`, caption: "已標示來源", icon: Info },
          { label: "已排除出題", value: `${excludedCount}`, caption: "不加入新遊戲", icon: Ban },
          { label: "本機替代影片", value: `${overrideCount}`, caption: "儲存在此瀏覽器", icon: Wand2 },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-white/8 bg-white/[0.025] p-4">
            <stat.icon className="h-4 w-4 text-acid/80" />
            <p className="mt-3 font-display text-2xl font-black text-cream">{stat.value}</p>
            <p className="text-[10px] font-medium text-white/45">{stat.label}</p>
            <p className="mt-0.5 text-[9px] text-white/22">{stat.caption}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="sticky top-[68px] z-20 mt-6 rounded-2xl border border-white/10 bg-[#16110d]/90 p-3 backdrop-blur-xl">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜尋歌名、歌手、頻道或編號…"
              className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-9 pr-9 text-sm text-cream outline-none transition placeholder:text-white/25 focus:border-acid/40 focus:bg-white/[0.05]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/30 hover:bg-white/10 hover:text-white/60"
                aria-label="清除搜尋"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex gap-1 overflow-x-auto pb-1 lg:pb-0">
            <FilterChip active={language === "all"} onClick={() => setLanguage("all")}>
              全部 <span className="text-[9px] text-white/30">{songs.length}</span>
            </FilterChip>
            {LANGUAGES.map((item) => (
              <FilterChip key={item.code} active={language === item.code} onClick={() => setLanguage(item.code)}>
                {item.label} <span className="text-[9px] text-white/30">{counts[item.code]}</span>
              </FilterChip>
            ))}
          </div>
          <div className="flex shrink-0 gap-1">
            <FilterChip active={confidence === "all"} onClick={() => setConfidence("all")} icon={Info}>全部</FilterChip>
            <FilterChip active={confidence === "verified"} onClick={() => setConfidence("verified")} icon={ShieldCheck}>高信心</FilterChip>
            <FilterChip active={confidence === "review"} onClick={() => setConfidence("review")} icon={Wand2}>需覆核</FilterChip>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between px-1 text-[10px] text-white/30">
        <span>顯示 {filtered.length} / {songs.length} 首</span>
        <span className="hidden items-center gap-1 sm:flex">
          點右側 <PencilLine className="h-3 w-3" /> 可替換成你驗證過的影片（僅本機）
        </span>
      </div>

      <div className="mt-2 space-y-2">
        {filtered.map((song) => {
          const original = overrides[String(song.id)];
          const isExcluded = excludedSongIds.includes(song.id);
          return (
            <motion.div
              key={song.id}
              layout="position"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={cn(
                "group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border p-2.5 transition sm:grid-cols-[auto_minmax(0,1.1fr)_minmax(0,1fr)_auto_auto] sm:gap-4 sm:p-3",
                isExcluded
                  ? "border-white/5 bg-white/[0.01] opacity-55"
                  : "border-white/8 bg-white/[0.018] hover:border-white/15 hover:bg-white/[0.035]"
              )}
            >
              <div className="flex items-center gap-3">
                <span className="hidden w-7 text-right font-mono text-[10px] text-white/22 sm:block">
                  {String(song.id).padStart(3, "0")}
                </span>
                <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-white/5 sm:h-11 sm:w-[76px]">
                  <img src={thumbnail(song.youtubeVideoId, "mq")} alt="" loading="lazy" className="h-full w-full object-cover" />
                  <span className="absolute bottom-0.5 right-0.5 rounded bg-black/75 px-1 font-mono text-[8px] text-white/75">
                    {formatTime(song.duration)}
                  </span>
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-[13px] font-semibold text-cream">{song.title}</p>
                  {isExcluded && <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-white/65">不參與遊戲</span>}
                  {original && <span className="shrink-0 rounded bg-punch/15 px-1 py-0.5 text-[8px] font-semibold text-punch">本機已替換</span>}
                </div>
                <p className="truncate text-[10px] text-white/35">{song.artist} · {song.languageLabel}</p>
                {song.originalVocalists?.length ? (
                  <p className="mt-0.5 truncate text-[9px] text-acid/45">原唱：{song.originalVocalists.join("、")}</p>
                ) : null}
              </div>

              <div className="col-span-3 min-w-0 sm:col-span-1">
                <p className="truncate text-[10px] text-white/30">{song.videoTitle}</p>
                <p className="mt-0.5 truncate text-[9px] text-white/20">{song.channel}</p>
              </div>

              <div className="hidden items-center gap-1.5 sm:flex">
                <span className="inline-flex items-center gap-1 rounded-full border border-white/8 bg-white/[0.03] px-2 py-1 font-mono text-[9px] text-white/45">
                  <Clock3 className="h-2.5 w-2.5" /> 副歌 {formatTime(song.chorusStartTime)}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-1 text-[9px] font-semibold",
                    song.confidence === "high"
                      ? "bg-acid/10 text-acid/80"
                      : song.confidence === "medium"
                        ? "bg-orange-400/10 text-orange-300/80"
                        : "bg-white/6 text-white/35"
                  )}
                  title={TIMING_SOURCE_LABEL[song.timingSource] ?? song.timingSource}
                >
                  {confidenceLabel(song.confidence)}
                </span>
                {song.manualReview && (
                  <span className="rounded-full bg-violet/10 px-2 py-1 text-[9px] font-semibold text-violet/90">人工</span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-1.5 py-2 text-[10px] font-semibold text-white/55 transition hover:bg-white/5 hover:text-cream">
                  <input
                    type="checkbox"
                    checked={isExcluded}
                    onChange={(event) => onToggleExcluded(song.id, event.target.checked)}
                    aria-label={`不讓《${song.title}》參與遊戲`}
                    className="h-4 w-4 cursor-pointer rounded border-white/20 bg-white/5 accent-acid focus-visible:outline-2 focus-visible:outline-acid"
                  />
                  <span>不出題</span>
                </label>
                <button
                  type="button"
                  onClick={() => openEditor(song)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/40 transition hover:border-violet/40 hover:text-violet"
                  aria-label={`編輯 ${song.title} 的影片`}
                >
                  <PencilLine className="h-3.5 w-3.5" />
                </button>
                <a
                  href={song.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/40 transition hover:border-acid/40 hover:text-acid"
                  aria-label={`在 YouTube 開啟 ${song.title}`}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <ChevronRight className="hidden h-4 w-4 text-white/15 sm:block" />
              </div>
            </motion.div>
          );
        })}
        {!filtered.length && (
          <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center">
            <Search className="mx-auto h-6 w-6 text-white/20" />
            <p className="mt-3 text-sm font-semibold text-white/60">找不到符合的歌</p>
            <p className="mt-1 text-xs text-white/30">試試其他關鍵字，或把語言篩選切回「全部」。</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ y: 30, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 28 }}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-white/10 bg-[#221a13] p-5 sm:rounded-[28px] sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet">Replace video · local only</p>
                  <h3 className="mt-1.5 font-display text-2xl font-black text-cream">替換影片來源</h3>
                  <p className="mt-1 text-xs text-white/40">{selected.title} — {selected.artist}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg border border-white/10 p-2 text-white/40 hover:text-cream"
                  aria-label="關閉"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.025] p-3">
                <img
                  src={thumbnail(extractVideoId(input) ?? selected.youtubeVideoId, "mq")}
                  alt=""
                  className="h-12 w-20 rounded-lg object-cover"
                />
                <div className="min-w-0">
                  <p className="text-[10px] text-white/35">目前使用</p>
                  <p className="truncate font-mono text-xs text-cream">{extractVideoId(input) ?? selected.youtubeVideoId}</p>
                  <p className="mt-0.5 truncate text-[9px] text-white/25">副歌 {formatTime(selected.chorusStartTime)} · 前奏 {formatTime(selected.previewStartTime)}</p>
                </div>
              </div>

              <label className="mt-4 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">
                YouTube URL 或 Video ID
                <input
                  value={input}
                  onChange={(event) => {
                    setInput(event.target.value);
                    setError(null);
                  }}
                  placeholder="https://www.youtube.com/watch?v=…"
                  className="mt-2 h-11 w-full rounded-xl border border-white/12 bg-white/[0.03] px-3 font-mono text-xs text-cream outline-none transition placeholder:text-white/20 focus:border-violet/50"
                />
              </label>
              {error && <p className="mt-2 text-[11px] text-punch">{error}</p>}

              {selected.candidates?.filter((candidate) => candidate.videoId !== selected.youtubeVideoId).length > 0 && (
                <div className="mt-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/30">研究時驗證過的備用影片</p>
                  <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1">
                    {selected.candidates.filter((candidate) => candidate.videoId !== selected.youtubeVideoId).map((candidate) => (
                      <button
                        key={candidate.videoId}
                        type="button"
                        onClick={() => setInput(candidate.videoId)}
                        className="flex w-full items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2 text-left transition hover:border-violet/30 hover:bg-violet/5"
                      >
                        <img src={thumbnail(candidate.videoId, "mq")} alt="" className="h-8 w-12 rounded object-cover" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[10px] font-medium text-white/60">{candidate.title}</span>
                          <span className="block truncate text-[9px] text-white/25">{candidate.channel} · {formatTime(candidate.duration)}</span>
                        </span>
                        {input === candidate.videoId && <Check className="h-3.5 w-3.5 shrink-0 text-acid" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${selected.title} ${selected.artist} lyrics`)}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold text-white/35 transition hover:text-acid"
              >
                <ExternalLink className="h-3 w-3" /> 在 YouTube 搜尋這首歌的其他版本
              </a>

              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={save}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-acid px-4 py-3 text-sm font-bold text-ink transition hover:bg-[#f2c96e]"
                >
                  <Check className="h-4 w-4" /> 套用到遊戲
                </button>
                {overrides[String(selected.id)] && (
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveOverride(selected.id);
                      setSelected(null);
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/12 px-4 py-3 text-sm font-semibold text-white/55 transition hover:border-punch/40 hover:text-punch"
                  >
                    <RotateCcw className="h-4 w-4" /> 還原預設
                  </button>
                )}
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-[9px] leading-relaxed text-white/25">
                <Info className="mt-0.5 h-3 w-3 shrink-0" />
                替代影片只會存在這台裝置的 LocalStorage，不會修改專案內的原始歌單與研究資料。時間軸仍沿用原研究結果；若替代版本長度不同，可在遊戲中直接對照副歌。
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterChip({
  children,
  active,
  onClick,
  icon: Icon,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-2 text-[10px] font-semibold transition",
        active
          ? "border-acid/40 bg-acid/10 text-cream"
          : "border-white/8 bg-white/[0.02] text-white/40 hover:border-white/20 hover:text-white/70"
      )}
    >
      {Icon && <Icon className="h-3 w-3" />}
      {children}
    </button>
  );
}
