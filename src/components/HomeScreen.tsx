import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Check,
  Disc3,
  Eye,
  Headphones,
  Library,
  Monitor,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
} from "lucide-react";
import type { LanguageCode, Settings } from "@/types";
import { SONGS, LANGUAGES, languageCounts, thumbnail } from "@/lib/store";
import { cn } from "@/utils/cn";
import christmasRingsLogo from "@/assets/christmas-rings-logo.png?inline";

interface HomeScreenProps {
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
  onStart: () => void;
  onOpenLibrary: () => void;
  playedCount: number;
  onResetProgress: () => void;
  hasHostSheet?: boolean;
  onOpenHostSheet?: () => void;
  onOpenHostWindow?: () => void;
}

const roundOptions = [
  { value: 10, label: "快速 10 題", caption: "約 8 分鐘" },
  { value: 20, label: "標準 20 題", caption: "約 15 分鐘" },
  { value: 0, label: "全曲庫挑戰", caption: `${SONGS.length} 首 · 可中途結算` },
];

const timerOptions = [
  { value: 20, label: "20 秒" },
  { value: 30, label: "30 秒" },
  { value: 45, label: "45 秒" },
  { value: 0, label: "不限時" },
];

const albumPicks = [17, 4, 26, 37];

export function HomeScreen({
  settings,
  onSettingsChange,
  onStart,
  onOpenLibrary,
  playedCount,
  onResetProgress,
  hasHostSheet,
  onOpenHostSheet,
  onOpenHostWindow,
}: HomeScreenProps) {
  const counts = languageCounts(SONGS);
  const verifiedCount = SONGS.filter((song) => song.status === "verified").length;
  const albums = albumPicks
    .map((id) => SONGS.find((song) => song.id === id))
    .filter((song): song is (typeof SONGS)[number] => Boolean(song));
  const roundsForSettings = settings.rounds === 0 ? 0 : settings.rounds;
  const selectedArtists = SONGS.slice(0, 24).map((song) => song.artist.split("/")[0].trim());

  const toggleLanguage = (code: LanguageCode) => {
    const active = settings.languages.includes(code);
    if (active && settings.languages.length === 1) return;
    onSettingsChange({
      ...settings,
      languages: active
        ? settings.languages.filter((item) => item !== code)
        : [...settings.languages, code],
    });
  };

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative mx-auto max-w-7xl px-5 pb-16 pt-10 sm:px-8 lg:pb-24 lg:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55 backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-acid opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-acid" />
              </span>
              十年愛班 · 聖誕趴
            </div>

            <h1 className="font-display text-[clamp(2.9rem,6.3vw,5.2rem)] font-black leading-[1.04] tracking-[-0.03em] text-cream">
              猜歌遊戲，
              <br />
              <span className="relative inline-block text-acid">
                全班一起玩。
                <svg className="absolute -bottom-2 left-0 w-full" height="12" viewBox="0 0 300 12" fill="none" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 9C62 3 150 2 298 6" stroke="#fa5757" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <p className="mt-7 max-w-lg text-[15px] leading-relaxed text-white/58 sm:text-base">
              播放歌曲前奏，全班舉手猜歌；主持人揭曉答案並在黑板上記分。收錄 {SONGS.length} 首歌曲、{LANGUAGES.length} 種語言。
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onStart}
                className="group inline-flex items-center justify-center gap-3 rounded-full bg-acid px-7 py-4 text-[15px] font-bold text-ink shadow-[0_14px_45px_-12px_rgba(171,255,175,0.42)] transition hover:-translate-y-0.5 hover:bg-[#c4ffc9] active:translate-y-0"
              >
                <Play className="h-5 w-5 fill-ink" />
                開始遊戲
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                type="button"
                onClick={onOpenLibrary}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-6 py-4 text-[15px] font-semibold text-white/80 transition hover:border-white/25 hover:bg-white/[0.07]"
              >
                <Library className="h-4 w-4" />
                瀏覽歌曲清單
              </button>
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-4">
              {[
                { value: `${SONGS.length}`, label: "首歌收錄" },
                { value: `${verifiedCount}`, label: "影片已驗證" },
                { value: `${LANGUAGES.length}`, label: "語言分類" },
              ].map((stat) => (
                <div key={stat.label} className="px-4 first:pl-0">
                  <p className="font-display text-2xl font-black text-cream sm:text-3xl">{stat.value}</p>
                  <p className="mt-0.5 text-[11px] tracking-wide text-white/40">{stat.label}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Vinyl / album collage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, rotate: -2 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-[520px] lg:max-w-none"
          >
            <div className="relative aspect-[5/5.2] w-full">
              <div className="absolute inset-4 z-[1] rounded-[42px] border border-white/10 bg-gradient-to-br from-white/[0.09] via-white/[0.03] to-transparent backdrop-blur-sm" />
              <div className="absolute -right-6 top-4 h-32 w-32 rounded-full bg-punch/25 blur-3xl" />
              <div className="absolute -left-4 bottom-8 h-36 w-36 rounded-full bg-sage/25 blur-3xl" />

              <div className="absolute left-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2">
                <div className="vinyl relative h-full w-full rounded-full shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]">
                  <div className="absolute inset-[17%] overflow-hidden rounded-full bg-gradient-to-br from-punch via-punch to-acid">
                    <div className="flex h-full w-full flex-col items-center justify-center text-center">
                      <AudioLines className="h-6 w-6 text-ink/70" />
                      <p className="mt-2 font-display text-2xl font-black leading-none text-ink/85 sm:text-3xl">唱猜</p>
                      <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.36em] text-ink/55">Song Party</p>
                    </div>
                    <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_18px,rgba(0,0,0,0.12)_18px_19px)]" />
                  </div>
                  <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#080908] ring-4 ring-white/10" />
                </div>
              </div>

              {albums.map((song, index) => {
                const positions = [
                  "left-[1%] top-[8%] rotate-[-8deg]",
                  "right-[0%] top-[32%] rotate-[7deg]",
                  "left-[3%] bottom-[10%] rotate-[5deg]",
                  "right-[4%] bottom-[2%] rotate-[-6deg]",
                ];
                return (
                  <motion.div
                    key={song.id}
                    animate={{ y: [0, index % 2 === 0 ? -8 : 7, 0], rotate: [0, index % 2 === 0 ? 1.5 : -1.5, 0] }}
                    transition={{ duration: 6 + index, repeat: Infinity, ease: "easeInOut", delay: index * 0.5 }}
                    className={cn("absolute z-10 w-[27%] min-w-[104px] max-w-[148px]", positions[index])}
                  >
                    <div className="overflow-hidden rounded-2xl border border-white/15 bg-ink p-1.5 shadow-2xl">
                      <div className="relative aspect-square overflow-hidden rounded-xl">
                        <img
                          src={thumbnail(song.youtubeVideoId, "hq")}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
                      </div>
                      <div className="flex items-center justify-between gap-1 px-1 pb-0.5 pt-1.5">
                        <span className="truncate text-[9px] font-semibold uppercase tracking-wider text-white/45">
                          {song.languageCode} · {song.genre}
                        </span>
                        <Disc3 className="h-3 w-3 shrink-0 text-acid/70" />
                      </div>
                    </div>
                  </motion.div>
                );
              })}

              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute bottom-[30%] left-1/2 z-20 -translate-x-1/2 rounded-2xl border border-white/15 bg-[#121512]/90 px-4 py-3 shadow-2xl backdrop-blur-xl"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-acid/15 text-acid">
                    <Headphones className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[9px] font-semibold tracking-wide text-white/60">只播放音訊</p>
                    <p className="mt-0.5 text-xs font-semibold text-cream">畫面已模糊 · 副歌待解鎖</p>
                  </div>
                </div>
              </motion.div>

              <img
                src={christmasRingsLogo}
                alt="十年愛班聖誕趴標誌"
                className="pointer-events-none absolute right-[5%] top-[2%] z-20 aspect-[1.75] w-[34%] min-w-[148px] max-w-[188px] rounded-[14px] border border-white/60 bg-cream p-1 shadow-2xl"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Artist ticker */}
      <div className="border-y border-white/10 bg-white/[0.02] py-4">
        <div className="marquee flex w-max items-center gap-8">
          {[...selectedArtists, ...selectedArtists].map((artist, index) => (
            <span key={`${artist}-${index}`} className="flex items-center gap-8 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.22em] text-white/30">
              {artist}
              <Sparkles className="h-3 w-3 text-punch/50" />
            </span>
          ))}
        </div>
      </div>

      {/* Setup */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-punch">遊戲設定</p>
            <h2 className="mt-4 font-display text-4xl font-black leading-[1.15] text-cream sm:text-5xl">
              設定本輪
              <br />
              遊戲內容。
            </h2>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/50">
              選擇歌單和每題倒數，接上投影與教室喇叭就能開始。分數由主持人記在黑板，不需要大家拿手機。
            </p>
            <div className="mt-8 hidden max-w-md items-start gap-3 rounded-2xl border border-acid/20 bg-acid/[0.06] p-4 lg:flex">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-acid/10 text-acid">
                <Headphones className="h-5 w-5" />
              </span>
              <div className="text-sm leading-relaxed text-white/65">
                <p className="font-bold text-cream">不用拿手機，也不用登入</p>
                <p className="mt-1 text-xs text-white/45">同一個投影畫面出題，全班舉手搶答；主持人負責揭曉與黑板計分。</p>
              </div>
            </div>
          </div>

          <div className="relative rounded-[30px] border border-white/10 bg-[#151815]/80 p-5 shadow-[0_30px_80px_-50px_rgba(0,0,0,1)] backdrop-blur sm:p-7">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-acid" />
                <span className="text-[11px] font-semibold tracking-wide text-white/70">遊戲設定</span>
              </div>
              <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] font-medium text-white/40">設定存在這台電腦</span>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-cream">語言分類</h3>
                <span className="text-[11px] text-white/35">{settings.languages.length} / 5 已選</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {LANGUAGES.map((language) => {
                  const active = settings.languages.includes(language.code);
                  return (
                    <button
                      key={language.code}
                      type="button"
                      onClick={() => toggleLanguage(language.code)}
                      aria-pressed={active}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition",
                        active
                          ? "border-acid/40 bg-acid/[0.08]"
                          : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]"
                      )}
                    >
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-ink"
                        style={{ backgroundColor: active ? language.dot : "rgba(255,255,255,0.12)", color: active ? "#080908" : "rgba(255,255,255,0.4)" }}
                      >
                        {active ? <Check className="h-3.5 w-3.5" /> : language.code}
                      </span>
                      <span>
                        <span className={cn("block text-xs font-semibold", active ? "text-cream" : "text-white/65")}>{language.label}</span>
                        <span className="block text-[10px] text-white/30">{counts[language.code]} 首</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-cream">
                  <Trophy className="h-4 w-4 text-punch" /> 回合長度
                </div>
                <div className="mt-3 space-y-2">
                  {roundOptions.map((option) => {
                    const active = roundsForSettings === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => onSettingsChange({ ...settings, rounds: option.value })}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition",
                          active ? "border-punch/40 bg-punch/[0.08]" : "border-white/10 bg-white/[0.02] hover:border-white/20"
                        )}
                      >
                        <span className={cn("text-xs font-semibold", active ? "text-cream" : "text-white/60")}>{option.label}</span>
                        <span className="text-[10px] text-white/30">{active ? "已選" : option.caption}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-cream">
                  <Timer className="h-4 w-4 text-sage" /> 猜歌倒數
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {timerOptions.map((option) => {
                    const active = settings.timer === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => onSettingsChange({ ...settings, timer: option.value })}
                        className={cn(
                          "rounded-xl border px-3 py-2.5 text-xs font-semibold transition",
                          active ? "border-sage/50 bg-sage/15 text-cream" : "border-white/10 bg-white/[0.02] text-white/55 hover:border-white/20"
                        )}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5">
                  <p className="text-[10px] leading-relaxed text-white/35">
                    倒數從音訊開始播放時起算。時間到會自動揭曉，不扣分。
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onStart}
                className="group inline-flex flex-1 items-center justify-center gap-2.5 rounded-full bg-cream px-6 py-3.5 text-sm font-bold text-ink transition hover:bg-white"
              >
                <Play className="h-4 w-4 fill-ink" />
                開始 {roundsForSettings === 0 ? "全曲庫挑戰" : `${roundsForSettings} 題遊戲`}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <div className="flex items-center justify-between gap-4 text-[10px] text-white/35 sm:justify-end">
                <span className="inline-flex items-center gap-1.5"><Eye className="h-3 w-3" /> 18px blur</span>
                <span className="inline-flex items-center gap-1.5"><RotateCcw className="h-3 w-3" /> 不重複</span>
              </div>
            </div>
            {playedCount > 0 && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5">
                <p className="text-[10px] text-white/35">這台電腦已播過 {playedCount} 首；下一輪會優先抽未播歌曲。</p>
                <button
                  type="button"
                  onClick={onResetProgress}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/45 transition hover:text-punch"
                >
                  <RotateCcw className="h-3 w-3" /> 重設進度
                </button>
              </div>
            )}
            {hasHostSheet && (
              <div className="mt-4 rounded-xl border border-acid/25 bg-acid/[0.06] px-3 py-3">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-cream">
                  <Eye className="h-3.5 w-3.5 text-acid" /> 主持人核對單（本局實際順序）
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-white/45">
                  揭曉前先在這裡核對答案，不用後端資料庫。請勿投影核對單。
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {onOpenHostSheet && (
                    <button
                      type="button"
                      onClick={onOpenHostSheet}
                      className="inline-flex items-center gap-1.5 rounded-full bg-acid px-3 py-1.5 text-[11px] font-bold text-ink"
                    >
                      <Eye className="h-3 w-3" /> 開啟核對單
                    </button>
                  )}
                  {onOpenHostWindow && (
                    <button
                      type="button"
                      onClick={onOpenHostWindow}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-white/70"
                    >
                      <Monitor className="h-3 w-3" /> 開主持人視窗
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 lg:pb-24">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-sage">玩法說明</p>
            <h2 className="mt-3 font-display text-3xl font-black text-cream sm:text-4xl">遊戲流程</h2>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-white/35">
            主持人用電腦操作投影，大家聽歌舉手；揭曉時會跳到副歌，現場分數由主持人記在黑板。
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              number: "01",
              icon: Eye,
              title: "聽歌曲前奏",
              body: "影片畫面會模糊處理，隱藏歌名與歌手。大家可以根據聽到的音樂猜歌。",
              tint: "from-punch/15",
              iconColor: "text-punch",
            },
            {
              number: "02",
              icon: AudioLines,
              title: "舉手猜歌",
              body: "聽到答案後舉手，由主持人確認作答並控制揭曉時機。",
              tint: "from-acid/12",
              iconColor: "text-acid",
            },
            {
              number: "03",
              icon: Trophy,
              title: "揭曉答案並記分",
              body: "主持人揭曉歌名與歌手，並依班級規則將分數記在黑板上。",
              tint: "from-sage/15",
              iconColor: "text-sage",
            },
          ].map((step, index) => (
            <motion.article
              key={step.number}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.55, delay: index * 0.08 }}
              className={cn("group relative overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-br to-transparent p-6", step.tint)}
            >
              <div className="flex items-start justify-between">
                <span className="font-display text-4xl font-black text-white/10 transition group-hover:text-white/20">{step.number}</span>
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-ink/40">
                  <step.icon className={cn("h-4 w-4", step.iconColor)} />
                </span>
              </div>
              <h3 className="mt-6 font-display text-xl font-bold text-cream">{step.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-white/45">{step.body}</p>
            </motion.article>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-[24px] border border-white/10 bg-[#151815] p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-acid/10 text-acid">
              <Library className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-cream">每一筆資料都真的存在。</p>
              <p className="mt-1 text-xs leading-relaxed text-white/40">
                {SONGS.length} 個 YouTube Video ID、同步歌詞定位副歌，並對少數版本差異較大的曲目加註人工覆核。可在資料庫查看影片與時間軸來源。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-xs font-semibold text-white/70 transition hover:border-acid/40 hover:text-cream"
          >
            打開歌曲資料庫 <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
