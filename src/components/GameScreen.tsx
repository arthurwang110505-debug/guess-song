import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Copy,
  Disc3,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Headphones,
  Lightbulb,
  Maximize2,
  Minimize2,
  Monitor,
  Music2,
  Printer,
  RotateCcw,
  Smartphone,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { YouTubeStage } from "@/components/YouTubeStage";
import {
  LANGUAGES,
  confidenceLabel,
  formatTime,
  languageMeta,
} from "@/lib/store";
import {
  buildHostSheetText,
  createHostSheet,
  downloadHostSheetText,
  encodeHostSheetUrl,
  loadHostSheet,
} from "@/lib/hostSheet";
import type { AnswerRecord, SessionKind, Settings, Song } from "@/types";
import { cn } from "@/utils/cn";
import christmasHorizontalLogo from "@/assets/christmas-horizontal-logo.png?inline";

interface GameScreenProps {
  song: Song;
  sessionSongs: Song[];
  index: number;
  total: number;
  score: number;
  streak: number;
  kind: SessionKind;
  settings: Settings;
  onReveal: (record: AnswerRecord) => void;
  onNext: () => void;
  onQuit: () => void;
  onOpenHostSheet: () => void;
}

export function GameScreen({
  song,
  sessionSongs,
  index,
  total,
  score,
  streak,
  kind,
  settings,
  onReveal,
  onNext,
  onQuit,
  onOpenHostSheet,
}: GameScreenProps) {
  // Track WHICH song was revealed instead of a bare boolean: when the next
  // song arrives, `revealed` is already false on the very first commit, so the
  // answer panel never renders the new song's title — no flash frame.
  const [revealedSongId, setRevealedSongId] = useState<number | null>(null);
  const revealed = revealedSongId === song.id;
  /** How the answer came out: manual REVEAL or the timer running out. */
  const [revealCause, setRevealCause] = useState<"reveal" | "timeout" | null>(null);
  /** Classic mode self-grade: null = waiting for the player to answer. */
  const [gradeResult, setGradeResult] = useState<boolean | null>(null);
  const [points, setPoints] = useState(0);
  const [timeLeft, setTimeLeft] = useState(settings.timer);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [replaySignal, setReplaySignal] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  /** 主持人按住偷看：只顯示文字答案，不揭曉、不跳副歌、不記分。 */
  const [peeking, setPeeking] = useState(false);
  const [hostLinkCopied, setHostLinkCopied] = useState(false);
  const resolvedRef = useRef(false);
  const gameRef = useRef<HTMLDivElement>(null);

  const isChallenge = kind === "challenge";
  const isParty = kind === "party";
  const isUnscored = isChallenge || isParty;
  /** Legacy classic mode still needs self-grading; class party mode does not. */
  const waitingForGrade = revealed && !isUnscored && gradeResult === null;

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === gameRef.current);
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement === gameRef.current) await document.exitFullscreen();
      else await gameRef.current?.requestFullscreen();
    } catch {
      // Fullscreen may be unavailable in embedded or restricted browsers.
    }
  };

  const resetForSong = useCallback(() => {
    setRevealedSongId(null);
    setRevealCause(null);
    setGradeResult(null);
    setPoints(0);
    setTimeLeft(settings.timer);
    setStarted(false);
    setPlaying(false);
    setPeeking(false);
    resolvedRef.current = false;
  }, [settings.timer]);

  useLayoutEffect(() => {
    resetForSong();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.id]);

  useEffect(() => {
    if (!started || !playing || revealed || settings.timer === 0) return;
    const interval = window.setInterval(() => {
      setTimeLeft((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [started, playing, revealed, settings.timer]);

  const handleReveal = useCallback(
    (cause: "reveal" | "timeout") => {
      if (resolvedRef.current) return;
      resolvedRef.current = true;
      setRevealedSongId(song.id);
      setRevealCause(cause);
      setGradeResult(null);
      setPoints(0);
      if (isUnscored) {
        // 班級派對由主持人按黑板計分；網站只記錄題目已揭曉。
        onReveal({ songId: song.id, correct: false, mode: cause, points: 0, secondsLeft: timeLeft });
      }
    },
    [isUnscored, onReveal, song.id, timeLeft]
  );

  /** Classic mode: the player honestly self-grades after seeing the answer. */
  const grade = useCallback(
    (correct: boolean) => {
      if (!revealed || gradeResult !== null || isChallenge) return;
      const timeBonus = settings.timer > 0 ? timeLeft * 8 : 100;
      const earned = correct ? Math.max(50, Math.round(100 + timeBonus + streak * 20)) : 0;
      setGradeResult(correct);
      setPoints(earned);
      onReveal({
        songId: song.id,
        correct,
        mode: correct ? "guess" : revealCause ?? "reveal",
        points: earned,
        secondsLeft: timeLeft,
      });
    },
    [revealed, gradeResult, isChallenge, onReveal, revealCause, settings.timer, song.id, streak, timeLeft]
  );

  useEffect(() => {
    if (!started || revealed || settings.timer === 0 || timeLeft > 0) return;
    if (resolvedRef.current) return;
    handleReveal("timeout");
  }, [timeLeft, started, revealed, settings.timer, handleReveal]);

  const reveal = () => {
    if (revealed) return;
    handleReveal("reveal");
  };

  // 主持人核對單連結：順序直接來自本局實際抽到的 sessionSongs，不用後端。
  const hostSheetUrl = (() => {
    const existing = loadHostSheet();
    const sheet =
      existing && existing.songIds.length === sessionSongs.length
        ? existing
        : createHostSheet(kind, sessionSongs);
    return encodeHostSheetUrl(sheet);
  })();

  const copyHostLink = async () => {
    try {
      await navigator.clipboard.writeText(hostSheetUrl);
      setHostLinkCopied(true);
      window.setTimeout(() => setHostLinkCopied(false), 2000);
    } catch {
      window.prompt("請複製以下主持人核對連結到手機開啟：", hostSheetUrl);
    }
  };

  const printHostSheet = () => {
    const existing = loadHostSheet();
    const sheet =
      existing && existing.songIds.length === sessionSongs.length
        ? existing
        : createHostSheet(kind, sessionSongs);
    downloadHostSheetText(buildHostSheetText(sheet, sessionSongs));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes((event.target as HTMLElement)?.tagName)) return;
      // 按住 H 偷看答案，鬆開即隱藏（不揭曉、不記分）
      if ((event.key === "h" || event.key === "H") && !revealed && !event.repeat) {
        event.preventDefault();
        setPeeking(true);
        return;
      }
      if ((event.key === "r" || event.key === "R") && !revealed) {
        event.preventDefault();
        reveal();
        return;
      }
      if (waitingForGrade) {
        // 必須先自我評分才能進下一題。
        if (event.key === "1" || event.key === "y" || event.key === "Y") {
          event.preventDefault();
          grade(true);
        } else if (event.key === "2") {
          event.preventDefault();
          grade(false);
        }
        return;
      }
      if ((event.key === "n" || event.key === "N" || event.key === "Enter") && revealed) {
        event.preventDefault();
        onNext();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === "h" || event.key === "H") setPeeking(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed, waitingForGrade, onNext, grade, reveal]);

  const language = languageMeta(song.languageCode);
  const timeRatio = settings.timer > 0 ? Math.max(0, timeLeft / settings.timer) : 1;
  const urgent = settings.timer > 0 && timeLeft <= 8;
  const precision =
    song.confidence === "high" ? "副歌由同步歌詞重複段落定位" : song.confidence === "medium" ? "副歌由歌詞或等比例時間軸推定" : "此曲採用曲式比例估算";

  return (
    <div
      ref={gameRef}
      className={cn(
        "mx-auto w-full max-w-7xl px-4 pb-10 pt-3 sm:px-6 lg:px-8",
        isParty && "party-game-screen"
      )}
    >
      {/* Session header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
        <button
          type="button"
          onClick={onQuit}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-[11px] font-semibold text-white/55 transition hover:border-white/20 hover:text-cream"
        >
          <ArrowLeft className="h-4 w-4" /> {isChallenge ? "結束並結算" : "結束本輪"}
        </button>
        <img
          src={christmasHorizontalLogo}
          alt="十年愛班聖誕趴"
          className="hidden h-auto w-[155px] object-contain opacity-90 lg:block"
        />

        <div className="order-3 flex w-full items-center gap-3 sm:order-none sm:w-auto">
          <span className="text-xs font-bold text-white/65">題目</span>
          <div className="flex flex-1 items-center gap-1 sm:flex-none">
            {Array.from({ length: Math.min(total, 20) }).map((_, dot) => (
              <span
                key={dot}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  dot === index ? "w-6 bg-acid" : dot < index ? "w-1.5 bg-white/35" : "w-1.5 bg-white/10"
                )}
              />
            ))}
            {total > 20 && <span className="ml-1 font-mono text-[10px] text-white/30">+{total - 20}</span>}
          </div>
          <span className="font-mono text-[11px] font-semibold text-white/60">
            {String(index + 1).padStart(2, "0")}<span className="text-white/25"> / {String(total).padStart(2, "0")}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isChallenge && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-acid/25 bg-acid/[0.08] px-3 py-2 text-sm font-bold text-acid sm:text-base">
              <Disc3 className="h-4 w-4" />
              已完成 {index}/{total}
            </span>
          )}
          {isParty && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-acid/25 bg-acid/[0.08] px-3 py-2 text-sm font-bold text-acid sm:text-base">
              <Headphones className="h-4 w-4" />
              第 {index + 1} 題 · 舉手搶答
            </span>
          )}
          {!isUnscored && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] font-semibold text-white/60">
                <Flame className={cn("h-3.5 w-3.5", streak > 1 ? "text-punch" : "text-white/30")} />
                {streak} 連勝
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-acid/25 bg-acid/[0.08] px-3 py-2 text-xs font-bold text-acid">
                <Trophy className="h-3.5 w-3.5" />
                {score.toLocaleString()}
              </span>
            </>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition hover:border-acid/50 hover:text-acid sm:h-auto sm:w-auto sm:gap-2 sm:px-3.5 sm:py-2"
            aria-label={isFullscreen ? "離開全螢幕" : "全螢幕投影"}
            title={isFullscreen ? "離開全螢幕" : "全螢幕投影"}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            <span className="hidden text-xs font-semibold sm:inline">{isFullscreen ? "離開全螢幕" : "全螢幕投影"}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)] lg:items-start lg:gap-5">
        <div className="space-y-3">
          <YouTubeStage
            song={song}
            revealed={revealed}
            volume={settings.volume}
            muted={muted}
            onMutedChange={setMuted}
            onPlayingChange={(nextPlaying) => {
              setPlaying(nextPlaying);
              if (nextPlaying) setStarted(true);
            }}
            replaySignal={replaySignal}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-3">
            <div className="flex items-center gap-2 text-[11px] text-white/40">
              <Headphones className="h-3.5 w-3.5 text-punch" />
              {isParty
                ? "聽出答案就舉手！分數由主持人記在黑板上。"
                : isChallenge
                  ? "全曲庫挑戰不計分：盲聽、揭曉、完成度就是成績。"
                  : "只聽得到聲音。按下揭曉前，答案不會出現在畫面上。"}
            </div>
            <div className="flex items-center gap-3">
              <span className={cn("inline-flex items-center gap-1.5 text-[10px] font-semibold", playing ? "text-acid" : "text-white/35")}>
                <span className={cn("h-1.5 w-1.5 rounded-full", playing ? "animate-pulse bg-acid" : "bg-white/25")} />
                {playing ? "音訊播放中" : started ? "已暫停" : "等待播放"}
              </span>
              <button
                type="button"
                onClick={() => setMuted((value) => !value)}
                className="text-white/35 transition hover:text-cream"
                aria-label={muted ? "取消靜音" : "靜音"}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="hidden items-center justify-between rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-2.5 lg:flex">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/25">Shortcuts</span>
              {(isUnscored
                ? [
                    ["H（按住）", "主持人偷看"],
                    ["R", "揭曉答案"],
                    ["N", "下一首"],
                  ]
                : [
                    ["H（按住）", "主持人偷看"],
                    ["R", "揭曉答案"],
                    ["1 / 2", "自我評分"],
                    ["N", "下一首"],
                  ]
              ).map(([key, label]) => (
                <span key={key} className="inline-flex items-center gap-1.5 text-[10px] text-white/35">
                  <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-white/55">{key}</kbd>
                  {label}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={onQuit}
              className="text-[10px] font-semibold text-white/30 transition hover:text-cream"
            >
              {isChallenge ? "結束並結算" : "結束這一局"}
            </button>
          </div>
        </div>

        {/* Guess panel */}
        <div className="lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-[26px] border border-white/10 bg-[#151815]/90 shadow-[0_30px_80px_-50px_rgba(0,0,0,1)] backdrop-blur">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 p-5">
              <div>
                <p className="text-xs font-bold tracking-wide text-punch sm:text-sm">
                  {revealed ? "答案揭曉" : isParty ? "全班一起猜" : "這是哪一首歌？"}
                </p>
                <h2 className="mt-1.5 font-display text-3xl font-black text-cream sm:text-4xl">
                  {revealed ? "答案揭曉" : "盲聽中"}
                </h2>
              </div>
              <div className={cn("relative shrink-0", isParty ? "h-24 w-24 sm:h-32 sm:w-32" : "h-[84px] w-[84px]")}>
                <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
                  <circle cx="42" cy="42" r="34" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
                  <circle
                    cx="42"
                    cy="42"
                    r="34"
                    fill="none"
                    stroke={urgent ? "#fa5757" : "#abffaf"}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 34}
                    strokeDashoffset={2 * Math.PI * 34 * (1 - timeRatio)}
                    className="transition-[stroke-dashoffset,stroke] duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  {settings.timer === 0 ? (
                    <span className="text-lg font-bold text-cream">∞</span>
                  ) : (
                    <motion.span
                      key={timeLeft}
                      initial={{ scale: 1.18, opacity: 0.6 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className={cn("font-mono font-black leading-none", isParty ? "text-4xl sm:text-5xl" : "text-2xl", urgent ? "text-punch" : "text-cream")}
                    >
                      {timeLeft}
                    </motion.span>
                  )}
                  <span className="mt-1 text-[10px] font-semibold text-white/55">
                    {settings.timer === 0 ? "不限時" : "秒"}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] font-semibold text-white/50">
                  <Music2 className="h-3 w-3" style={{ color: language.dot }} /> {song.languageLabel} · {language.english}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/40">
                  <Sparkles className="h-3 w-3 text-sage" />
                  {isParty ? "舉手搶答 · 黑板計分" : isChallenge ? "不計分 · 完成度就是成績" : "猜中 +時間 × 8"}
                </span>
              </div>

              {/* 主持人按住偷看：鬆開即隱藏，不揭曉、不記分 */}
              {peeking && !revealed && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-3 rounded-2xl border-2 border-punch/60 bg-punch/[0.08] p-4"
                >
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-punch">
                    <Eye className="h-3.5 w-3.5" /> 主持人偷看中 · 鬆開即隱藏
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-black text-cream">{song.title}</h3>
                  <p className="mt-1 text-sm text-white/70">{song.artist}</p>
                  <p className="mt-2 text-[10px] leading-relaxed text-punch/80">
                    ⚠️ 投影畫面也會同步顯示答案，請確認全班視線不在螢幕上；正式核對請改用下方主持人視窗 / 手機核對單。
                  </p>
                </motion.div>
              )}

              <AnimatePresence mode="wait">
                {!revealed ? (
                  <motion.div key="guess-actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <button
                      type="button"
                      onClick={reveal}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-punch/30 bg-punch/[0.08] px-4 py-3 text-sm font-semibold text-punch transition hover:border-punch/60 hover:bg-punch/[0.14]"
                    >
                      <Lightbulb className="h-5 w-5" />
                      {isParty ? "揭曉答案" : "REVEAL · 揭曉答案"}
                    </button>
                    <p className="mt-2 text-center text-xs text-white/55">
                      {isParty
                        ? "猜到就舉手，主持人會把分數記在黑板上。"
                        : isChallenge
                          ? `${total} 首挑戰不計分，揭曉就算完成一首。`
                          : "揭曉後自行評分，剩餘秒數越多分數越高。"}
                    </p>

                    {/* 主持人核對工具：不用後端，順序來自本局實際抽選 */}
                    <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-3">
                      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
                        <Eye className="h-3.5 w-3.5 text-acid" /> 主持人核對（揭曉前）
                      </p>
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onPointerDown={() => setPeeking(true)}
                          onPointerUp={() => setPeeking(false)}
                          onPointerLeave={() => setPeeking(false)}
                          onPointerCancel={() => setPeeking(false)}
                          onContextMenu={(event) => event.preventDefault()}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/12 px-2 py-2.5 text-[11px] font-semibold text-white/70 transition hover:border-acid/50 hover:text-cream select-none"
                          title="按住不放才顯示答案，鬆開即隱藏（投影畫面也會顯示）"
                        >
                          {peeking ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          按住偷看 (H)
                        </button>
                        <button
                          type="button"
                          onClick={onOpenHostSheet}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/12 px-2 py-2.5 text-[11px] font-semibold text-white/70 transition hover:border-acid/50 hover:text-cream"
                          title="在主持人自己的螢幕開啟完整核對單（請勿投影）"
                        >
                          <Monitor className="h-3.5 w-3.5" /> 主持人視窗
                        </button>
                        <button
                          type="button"
                          onClick={copyHostLink}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/12 px-2 py-2.5 text-[11px] font-semibold text-white/70 transition hover:border-acid/50 hover:text-cream"
                          title="複製連結到手機開啟（不用後端）"
                        >
                          {hostLinkCopied ? <Check className="h-3.5 w-3.5 text-acid" /> : <Smartphone className="h-3.5 w-3.5" />}
                          {hostLinkCopied ? "已複製" : "手機核對連結"}
                        </button>
                        <button
                          type="button"
                          onClick={printHostSheet}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/12 px-2 py-2.5 text-[11px] font-semibold text-white/70 transition hover:border-acid/50 hover:text-cream"
                          title="下載本局順序文字檔，印出來帶進教室"
                        >
                          <Printer className="h-3.5 w-3.5" /> 列印 / 下載核對單
                        </button>
                      </div>
                      <p className="mt-2 text-[10px] leading-relaxed text-white/35">
                        核對單依本局實際抽選順序自動產生（每次開局不同），不用後端資料庫。
                        「按住偷看」會同步出現在投影上，請勿在全班注視時使用。
                      </p>
                      <button
                        type="button"
                        onClick={copyHostLink}
                        className="mt-2 hidden"
                        aria-hidden="true"
                        tabIndex={-1}
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="revealed-actions"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    transition={{ delay: 0.25, duration: 0.4 }}
                    className="mt-4"
                  >
                    <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-transparent p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            {gradeResult === true ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-acid px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-ink">
                                <Check className="h-3 w-3" /> 猜中
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2 py-0.5 text-xs font-bold text-white/70 sm:px-3 sm:py-1.5 sm:text-sm">
                                {isParty ? "全班一起看答案" : revealCause === "timeout" ? "時間到" : "已揭曉"}
                              </span>
                            )}
                            <span className="text-[9px] uppercase tracking-wider text-white/30">{song.languageLabel}</span>
                          </div>
                          <h3 className={cn("mt-2 font-display font-black leading-tight text-cream", isParty ? "text-4xl sm:text-5xl" : "text-2xl")}>{song.title}</h3>
                          <p className={cn("mt-1 text-white/70", isParty ? "text-xl sm:text-2xl" : "text-sm text-white/55")}>{song.artist}</p>
                          {song.originalVocalists?.length ? (
                            <p className="mt-1 text-[10px] text-white/40">原唱：{song.originalVocalists.join("、")}</p>
                          ) : null}
                          {!isParty && <p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-white/30">{song.videoTitle}</p>}
                        </div>
                        {gradeResult === true && points > 0 && (
                          <motion.div
                            initial={{ scale: 0.5, rotate: -8, opacity: 0 }}
                            animate={{ scale: 1, rotate: 0, opacity: 1 }}
                            className="shrink-0 rounded-xl bg-acid/15 px-3 py-2 text-center"
                          >
                            <p className="font-mono text-lg font-black leading-none text-acid">+{points}</p>
                            <p className="mt-0.5 text-[8px] uppercase tracking-wider text-acid/60">points</p>
                          </motion.div>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-acid/25 bg-acid/[0.06] px-2.5 py-1 text-[10px] font-semibold text-acid">
                          <Clock3 className="h-3 w-3" /> 副歌 {formatTime(song.chorusStartTime)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-white/40">
                          {confidenceLabel(song.confidence)} · {precision}
                        </span>
                      </div>

                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setReplaySignal((value) => value + 1)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-2.5 py-1.5 text-[10px] font-semibold text-white/55 transition hover:border-white/25 hover:text-cream"
                        >
                          <RotateCcw className="h-3 w-3" /> 再聽副歌
                        </button>
                        <a
                          href={song.youtubeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 px-2.5 py-1.5 text-[10px] font-semibold text-white/55 transition hover:border-white/25 hover:text-cream"
                        >
                          YouTube <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>

                    {waitingForGrade ? (
                      <motion.div
                        key="grading"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15, duration: 0.35 }}
                        className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-punch">Honest check</p>
                        <h4 className="mt-1.5 font-display text-lg font-black text-cream">你剛剛有猜到嗎？</h4>
                        <div className="mt-3 grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => grade(true)}
                            className="flex items-center justify-center gap-2 rounded-xl bg-acid px-4 py-3 text-sm font-bold text-ink transition hover:bg-[#c4ffc9]"
                          >
                            <Check className="h-4 w-4" /> 猜中了
                          </button>
                          <button
                            type="button"
                            onClick={() => grade(false)}
                            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-4 py-3 text-sm font-semibold text-white/70 transition hover:border-white/30 hover:text-cream"
                          >
                            <X className="h-4 w-4" /> 沒有
                          </button>
                        </div>
                        <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[10px] text-white/30">
                          <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-white/55">1</kbd>
                          猜中 ·
                          <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-white/55">2</kbd>
                          沒有
                        </p>
                      </motion.div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={onNext}
                          className={cn(
                            "group mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-acid px-4 font-bold text-ink transition hover:bg-[#c4ffc9]",
                            isParty ? "py-5 text-xl sm:text-2xl" : "py-3.5 text-sm"
                          )}
                        >
                          {index + 1 >= total
                            ? isChallenge
                              ? "查看挑戰成績"
                              : "查看本局成績"
                            : "下一首"}
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </button>
                        <p className="mt-2 text-center text-[10px] text-white/25">
                          按下 NEXT 後會重新套用 18px 模糊，答案立即隱藏。
                        </p>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center justify-between border-t border-white/8 px-5 py-3">
              <span className="flex items-center gap-1.5 text-[10px] text-white/25">
                <Clock3 className="h-3 w-3" /> 副歌時間軸已鎖定
              </span>
              <button
                type="button"
                onClick={() => setMuted((value) => !value)}
                className="text-[10px] text-white/25 transition hover:text-white/55"
              >
                {muted ? "開啟音訊" : "靜音模式"}
              </button>
            </div>
          </div>

          <div className="mt-3 hidden items-center justify-center gap-1.5 text-[10px] text-white/20 lg:flex">
            {LANGUAGES.find((item) => item.code === song.languageCode)?.english ?? song.language}
            <span>·</span>
            <span>所有影片皆為實際 YouTube 收錄</span>
          </div>
        </div>
      </div>
    </div>
  );
}
