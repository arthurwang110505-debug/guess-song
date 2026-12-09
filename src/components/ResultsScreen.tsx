import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Clock3,
  Disc3,
  Flame,
  Home,
  Library,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  X,
} from "lucide-react";
import type { GameSession, Song } from "@/types";
import { formatTime, thumbnail } from "@/lib/store";
import { cn } from "@/utils/cn";

interface ResultsScreenProps {
  session: GameSession;
  allSongs: Song[];
  isNewBest: boolean;
  onReplay: () => void;
  onHome: () => void;
  onOpenLibrary: () => void;
}

export function ResultsScreen({ session, allSongs, isNewBest, onReplay, onHome, onOpenLibrary }: ResultsScreenProps) {
  const total = session.answers.length;
  const correct = session.answers.filter((answer) => answer.correct).length;
  const accuracy = total ? Math.round((correct / total) * 100) : 0;
  const score = session.score;
  const isChallenge = session.kind === "challenge";
  const isParty = session.kind === "party";
  // 派對模式只統計已揭曉題數，不虛構個人正確率或分數。
  const target = session.songs.length;
  const completedPct = target ? Math.round((total / target) * 100) : 0;
  const answerSongs = session.answers
    .map((answer) => allSongs.find((song) => song.id === answer.songId))
    .filter((song): song is Song => Boolean(song));
  const languageSpread = new Set(answerSongs.map((song) => song.languageCode)).size;
  const minutesPlayed = Math.round(answerSongs.reduce((sum, song) => sum + song.duration, 0) / 60);
  const verdict = isParty
    ? { title: "這輪派對完成！", note: "大家舉手搶答的分數，由主持人記在黑板上。" }
    : isChallenge
      ? completedPct >= 100
        ? { title: "全曲庫制霸", note: "整批唱片都聽過一輪了。" }
        : completedPct >= 50
          ? { title: "挑戰過半", note: "這批唱片已經聽過一大半。" }
          : completedPct >= 15
            ? { title: "挑戰有成", note: "完成幾首算幾首，隨時可以再來一輪。" }
            : { title: "開了個頭", note: "先歇口氣，下次再戰這批唱片。" }
      : accuracy >= 90
        ? { title: "絕對音感級派對動物", note: "副歌才剛下，你已經寫完答案。" }
        : accuracy >= 70
          ? { title: "今晚的派對 MVP", note: "耳朵很利，歌單很對你的胃口。" }
          : accuracy >= 40
            ? { title: "副歌偵探養成中", note: "再多聽幾輪，你會開始預判前奏。" }
            : { title: "明天再戰一局", note: "至少畫面已經不再模糊了，對吧？" };
  const resultPercent = isParty || isChallenge ? completedPct : accuracy;

  return (
    <div className="mx-auto max-w-5xl px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#1f1812] p-6 sm:p-10"
      >
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-acid/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-punch/15 blur-3xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/45">
              <Sparkles className="h-3 w-3 text-acid" />
              {isParty ? "班級派對結束" : isChallenge ? "Challenge settled" : "Session complete"}
            </div>
            <h1 className="mt-4 font-display text-4xl font-black leading-[1.1] text-cream sm:text-5xl">
              {isParty ? (
                <>
                  這輪猜歌，
                  <br />
                  <span className="text-acid">大家辛苦了！</span>
                </>
              ) : isChallenge ? (
                completedPct >= 100 ? (
                  <>
                    這批唱片，
                    <br />
                    <span className="text-acid">全部聽完。</span>
                  </>
                ) : (
                  <>
                    挑戰先到這，
                    <br />
                    <span className="text-acid">下次繼續。</span>
                  </>
                )
              ) : (
                <>
                  今晚的耳朵，
                  <br />
                  <span className="text-acid">很可以。</span>
                </>
              )}
            </h1>
            <p className="mt-3 text-sm text-white/50">
              {verdict.title} · {verdict.note}
            </p>
          </div>

          <div className="relative shrink-0">
            <svg viewBox="0 0 140 140" className="h-32 w-32 -rotate-90 sm:h-36 sm:w-36">
              <circle cx="70" cy="70" r="58" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="9" />
              <motion.circle
                cx="70"
                cy="70"
                r="58"
                fill="none"
                stroke="#e9b44c"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 58}
                initial={{ strokeDashoffset: 2 * Math.PI * 58 }}
                animate={{
                  strokeDashoffset:
                    2 * Math.PI * 58 * (1 - resultPercent / 100),
                }}
                transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-3xl font-black text-cream">
                {resultPercent}%
              </span>
              <span className="mt-0.5 text-[9px] uppercase tracking-[0.18em] text-white/35">
                {isParty ? "已揭曉" : isChallenge ? "completed" : "accuracy"}
              </span>
            </div>
          </div>
        </div>

        <div className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(isParty
            ? [
                { label: "已揭曉題目", value: `${total} / ${target}`, icon: Target, tint: "text-acid" },
                { label: "本輪語言", value: `${languageSpread} 種`, icon: Sparkles, tint: "text-punch" },
                { label: "播放時長", value: `${minutesPlayed} 分`, icon: Clock3, tint: "text-violet" },
                { label: "派對計分", value: "黑板記錄", icon: Disc3, tint: "text-orange-300" },
              ]
            : isChallenge
              ? [
                  { label: "完成歌曲", value: `${total} / ${target}`, icon: Target, tint: "text-acid" },
                  { label: "覆蓋語言", value: `${languageSpread} 種`, icon: Sparkles, tint: "text-punch" },
                  { label: "聽過曲長", value: `${minutesPlayed} 分`, icon: Clock3, tint: "text-violet" },
                  { label: "剩餘歌曲", value: `${Math.max(0, target - total)} 首`, icon: Disc3, tint: "text-orange-300" },
                ]
              : [
                { label: "本局得分", value: score.toLocaleString(), icon: Trophy, tint: "text-acid" },
                { label: "答對歌曲", value: `${correct} / ${total}`, icon: Target, tint: "text-punch" },
                { label: "最長連勝", value: `${session.bestStreak} 首`, icon: Flame, tint: "text-orange-300" },
                {
                  label: "平均作答",
                  value: `${total ? Math.round(session.answers.reduce((sum, answer) => sum + answer.secondsLeft, 0) / total) : 0} 秒`,
                  icon: Clock3,
                  tint: "text-violet",
                },
              ]
          ).map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-white/8 bg-white/[0.025] px-4 py-3.5">
              <stat.icon className={cn("h-4 w-4", stat.tint)} />
              <p className="mt-3 font-display text-2xl font-black text-cream">{stat.value}</p>
              <p className="mt-0.5 text-[10px] tracking-wide text-white/35">{stat.label}</p>
            </div>
          ))}
        </div>

        {isNewBest && (
          <div className="relative mt-4 inline-flex items-center gap-2 rounded-full border border-acid/25 bg-acid/[0.08] px-3 py-1.5 text-[10px] font-semibold text-acid">
            <Sparkles className="h-3 w-3" /> 新的本局最高分！派對紀錄已更新
          </div>
        )}

        <div className="relative mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onReplay}
            className="group inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-acid px-6 py-3.5 text-sm font-bold text-ink transition hover:bg-[#f2c96e]"
          >
            <RotateCcw className="h-4 w-4" />
            {isParty ? "再開一輪猜歌" : isChallenge ? "再挑戰一次全曲庫" : "再玩一局（不會重複歌單）"}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
          <button
            type="button"
            onClick={onHome}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/12 px-5 py-3.5 text-sm font-semibold text-white/65 transition hover:border-white/25 hover:text-cream"
          >
            <Home className="h-4 w-4" /> 回首頁
          </button>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/12 px-5 py-3.5 text-sm font-semibold text-white/65 transition hover:border-white/25 hover:text-cream"
          >
            <Library className="h-4 w-4" /> 資料庫
          </button>
        </div>
      </motion.div>

      <div className="mt-8">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-2xl font-black text-cream">本局歌單</h2>
          <span className="text-[11px] text-white/35">依出題順序</span>
        </div>
        <div className="mt-4 space-y-2">
          {session.answers.map((answer, index) => {
            const song = allSongs.find((item) => item.id === answer.songId) ?? session.songs[index];
            if (!song) return null;
            return (
              <motion.div
                key={`${answer.songId}-${index}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.04 }}
                className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.02] p-2.5 sm:gap-4 sm:p-3"
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl sm:h-14 sm:w-14">
                  <img src={thumbnail(song.youtubeVideoId, "mq")} alt="" loading="lazy" className="h-full w-full object-cover" />
                  <span className="absolute left-1 top-1 rounded bg-black/65 px-1 font-mono text-[8px] text-white/70">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-cream">{song.title}</p>
                  <p className="truncate text-[11px] text-white/40">{song.artist} · {song.languageLabel}</p>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  <p className="font-mono text-[10px] text-white/30">副歌 {formatTime(song.chorusStartTime)}</p>
                  {!isChallenge && !isParty && (
                    <p className="mt-0.5 text-[10px] text-white/25">{answer.secondsLeft}s 剩餘</p>
                  )}
                </div>
                <div className="flex w-[88px] shrink-0 items-center justify-end gap-2">
                  {answer.points > 0 && <span className="font-mono text-[11px] font-semibold text-acid">+{answer.points}</span>}
                  {isChallenge ? (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/8 text-white/45">
                      <Disc3 className="h-3.5 w-3.5" />
                    </span>
                  ) : isParty ? (
                    <span className="rounded-full bg-acid/10 px-3 py-1 text-[10px] font-semibold text-acid">已揭曉</span>
                  ) : (
                    <span
                      className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-full",
                        answer.correct ? "bg-acid/15 text-acid" : "bg-white/8 text-white/35"
                      )}
                    >
                      {answer.correct ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
