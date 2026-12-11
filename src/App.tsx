import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  AudioLines,
  Disc3,
  Home,
  Library,
  Menu,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { HomeScreen } from "@/components/HomeScreen";
import { GameScreen } from "@/components/GameScreen";
import { ResultsScreen } from "@/components/ResultsScreen";
import { LibraryScreen } from "@/components/LibraryScreen";
import { ResearchModal } from "@/components/ResearchModal";
import { HostSheetScreen } from "@/components/HostSheetScreen";
import {
  createHostSheet,
  decodeHostSheetFromHash,
  encodeHostSheetUrl,
  loadHostSheet,
  saveHostSheet,
} from "@/lib/hostSheet";
import {
  SONGS,
  applyOverrides,
  DEFAULT_PROGRESS,
  loadOverrides,
  loadExcludedSongIds,
  loadProgress,
  loadSettings,
  saveOverrides,
  saveExcludedSongIds,
  saveProgress,
  saveSettings,
  startGame,
} from "@/lib/store";
import type {
  AnswerRecord,
  GameProgress,
  GameSession,
  Settings,
  VideoOverride,
} from "@/types";
import { cn } from "@/utils/cn";
import christmasHorizontalLogo from "@/assets/christmas-horizontal-logo.png?inline";

type Screen = "home" | "game" | "results" | "library" | "host-sheet";

export default function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [progress, setProgress] = useState<GameProgress>(() => loadProgress());
  const [overrides, setOverrides] = useState<Record<string, VideoOverride>>(() => loadOverrides());
  const [excludedSongIds, setExcludedSongIds] = useState<number[]>(() => loadExcludedSongIds());
  const [screen, setScreen] = useState<Screen>("home");
  const [session, setSession] = useState<GameSession | null>(null);
  const [index, setIndex] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [researchOpen, setResearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // #host=... 是主持人手機 / 其他裝置的核對單連結（順序編在 URL 裡，不用後端）
  const [hashSheet, setHashSheet] = useState(() =>
    typeof window === "undefined" ? null : decodeHostSheetFromHash(window.location.hash)
  );
  const [hasHostSheet, setHasHostSheet] = useState<boolean>(() => Boolean(loadHostSheet()));

  const songs = useMemo(() => applyOverrides(SONGS, overrides), [overrides]);
  const currentSong = session?.songs[index];

  // 偵測 #host= 連結（手機開啟、或主持人視窗用 hash 開啟時）
  useEffect(() => {
    const onHashChange = () => setHashSheet(decodeHostSheetFromHash(window.location.hash));
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // 開局 / 推進題號 / 揭曉時，同步主持人核對單（同台電腦第二個視窗會即時跟上）
  useEffect(() => {
    if (!session) return;
    const existing = loadHostSheet();
    const sheet =
      existing && existing.songIds.length === session.songs.length
        ? {
            ...existing,
            currentIndex: index,
            revealedIds: session.answers.map((answer) => answer.songId),
          }
        : {
            ...createHostSheet(session.kind, session.songs),
            currentIndex: index,
            revealedIds: session.answers.map((answer) => answer.songId),
          };
    saveHostSheet(sheet);
    setHasHostSheet(true);
  }, [session, index]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveOverrides(overrides);
  }, [overrides]);

  useEffect(() => {
    saveExcludedSongIds(excludedSongIds);
  }, [excludedSongIds]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [screen, index]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    window.addEventListener("resize", close);
    return () => window.removeEventListener("resize", close);
  }, [menuOpen]);

  const start = () => {
    const isChallenge = settings.rounds === 0;
    const result = startGame(songs, settings, progress, {
      includeAll: isChallenge,
      excludedIds: excludedSongIds,
    });
    if (!result.sessionSongs.length) {
      setToast("目前選取語言的歌曲都已排除出題，請到歌曲資料庫調整。");
      return;
    }
    if (isChallenge) {
      // 全曲庫挑戰：不預先記入 playedIds，每揭曉一首才記一首。
      setProgress(result.progress);
    } else {
      const drawnIds = result.sessionSongs.map((song) => song.id);
      setProgress({
        ...result.progress,
        playedIds: Array.from(new Set([...result.progress.playedIds, ...drawnIds])),
      });
    }
    const kind = isChallenge ? "challenge" : "party";
    setSession({
      songs: result.sessionSongs,
      answers: [],
      score: 0,
      streak: 0,
      bestStreak: 0,
      kind,
    });
    // 開局當下就把實際抽到的順序寫成主持人核對單（不用後端）
    saveHostSheet(createHostSheet(kind, result.sessionSongs));
    setHasHostSheet(true);
    setNewBest(false);
    setIndex(0);
    setScreen("game");
    setMenuOpen(false);
    if (result.poolExhausted) {
      setToast("你已經聽過所選語言的全部歌曲，歌單已自動重置。");
    }
  };

  /** 在同台電腦開主持人視窗（雙螢幕：投影 + 主持人螢幕），題號會即時同步。 */
  const openHostWindow = () => {
    const sheet = loadHostSheet();
    if (!sheet) {
      setToast("請先開始遊戲，核對單會依本局順序自動產生。");
      return;
    }
    const url = encodeHostSheetUrl(sheet);
    window.open(url, "_blank", "noopener,noreferrer,width=480,height=800");
    setToast("已開啟主持人視窗：請勿投影此視窗。");
  };

  /** 在目前視窗切換到主持人核對單（適合主持人自己看，不適合投影）。 */
  const openHostSheetInPlace = () => {
    if (!loadHostSheet()) {
      setToast("請先開始遊戲，核對單會依本局順序自動產生。");
      return;
    }
    setScreen("host-sheet");
    setMenuOpen(false);
  };

  const handleReveal = (record: AnswerRecord) => {
    if (!session) return;
    const nextStreak = record.correct ? session.streak + 1 : 0;
    setSession({
      ...session,
      answers: [...session.answers, record],
      score: session.score + record.points,
      streak: nextStreak,
      bestStreak: Math.max(session.bestStreak, nextStreak),
    });
    setProgress((current) => {
      const next = {
        ...current,
        playedIds: current.playedIds.includes(record.songId)
          ? current.playedIds
          : [...current.playedIds, record.songId],
      };
      if (session.kind === "party") return next;
      return {
        ...next,
        totalScore: current.totalScore + record.points,
        correct: current.correct + (record.correct ? 1 : 0),
        revealed: current.revealed + (record.correct ? 0 : 1),
        bestStreak: Math.max(current.bestStreak, nextStreak),
      };
    });
  };

  const handleNext = () => {
    if (!session) return;
    if (index + 1 >= session.songs.length) {
      const isBest = session.score > progress.bestScore;
      setNewBest(isBest);
      setProgress((current) => ({
        ...current,
        games: current.games + 1,
        bestScore: Math.max(current.bestScore, session.score),
      }));
      setScreen("results");
      return;
    }
    setIndex((current) => current + 1);
  };

  const quitGame = () => {
    if (!session) return;
    if (session.kind === "challenge") {
      // 全曲庫挑戰的「中間暫停」= 結束並結算：把已完成的進度結成成績單。
      setNewBest(false);
      setProgress((current) => ({
        ...current,
        games: current.games + 1,
        bestScore: Math.max(current.bestScore, session.score),
      }));
      setScreen("results");
      return;
    }
    if (session.answers.length > 0) {
      setProgress((current) => ({
        ...current,
        games: current.games + 1,
        bestScore: Math.max(current.bestScore, session.score),
      }));
    }
    setSession(null);
    setIndex(0);
    setScreen("home");
  };

  const resetProgress = () => {
    setProgress(DEFAULT_PROGRESS);
    setToast("已重設聽歌進度與累積分數。");
  };

  const toggleSongExcluded = (songId: number, excluded: boolean) => {
    setExcludedSongIds((current) =>
      excluded
        ? current.includes(songId)
          ? current
          : [...current, songId]
        : current.filter((id) => id !== songId)
    );
  };

  const saveOverride = (songId: number, videoId: string) => {
    setOverrides((current) => ({
      ...current,
      [String(songId)]: { videoId, savedAt: Date.now() },
    }));
    setToast("已套用替代影片，下一題起使用。");
  };

  const removeOverride = (songId: number) => {
    setOverrides((current) => {
      const next = { ...current };
      delete next[String(songId)];
      return next;
    });
    setToast("已還原研究資料庫中的原始影片。");
  };

  const openScreen = (next: Screen) => {
    setScreen(next);
    setMenuOpen(false);
    if (next === "home" && screen === "game") {
      quitGame();
    }
  };

  const showHeader = screen !== "game" && !hashSheet;
  const navItems: { key: Screen; label: string; icon: typeof Home }[] = [
    { key: "home", label: "派對首頁", icon: Home },
    { key: "library", label: "歌曲資料庫", icon: Library },
  ];

  // 手機 / 其他裝置開啟 #host= 連結時，直接顯示核對單（不用後端）
  if (hashSheet) {
    return (
      <div className="min-h-screen bg-ink text-cream">
        <HostSheetScreen
          hashSheet={hashSheet}
          allSongs={songs}
          onClose={() => {
            window.location.hash = "";
            setHashSheet(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink text-cream">
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute -left-48 top-[-12%] h-[480px] w-[480px] rounded-full bg-punch/[0.07] blur-[130px]" />
        <div className="absolute -right-40 top-[18%] h-[460px] w-[460px] rounded-full bg-sage/[0.08] blur-[140px]" />
        <div className="absolute bottom-[-20%] left-[25%] h-[420px] w-[420px] rounded-full bg-acid/[0.04] blur-[150px]" />
        <div className="grain absolute inset-0 opacity-[0.5]" />
      </div>

      {showHeader && (
        <header className="sticky top-0 z-40 border-b border-white/8 bg-[#080908]/80 backdrop-blur-xl">
          <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
            <button
              type="button"
              onClick={() => openScreen("home")}
              className="group flex items-center gap-3"
              aria-label="回到十年愛班聖誕趴猜歌首頁"
            >
              <img
                src={christmasHorizontalLogo}
                alt=""
                aria-hidden="true"
                className="h-auto w-[clamp(138px,22vw,255px)] max-w-[54vw] shrink-0 object-contain"
              />
              <span className="hidden border-l border-white/12 pl-3 text-left lg:block">
                <span className="block text-[10px] font-bold tracking-[0.12em] text-cream">猜歌派對</span>
                <span className="mt-0.5 block text-[9px] font-medium tracking-wide text-white/35">{SONGS.length} 首 · 班級同樂</span>
              </span>
            </button>

            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => openScreen(item.key)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition",
                    screen === item.key
                      ? "bg-white/[0.07] text-cream"
                      : "text-white/45 hover:bg-white/[0.04] hover:text-cream"
                  )}
                >
                  <item.icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setResearchOpen(true)}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white/45 transition hover:bg-white/[0.04] hover:text-cream"
              >
                <Sparkles className="h-3.5 w-3.5" />
                資料研究方式
              </button>
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={start}
                className="hidden items-center gap-2 rounded-full bg-acid px-4 py-2.5 text-[11px] font-bold text-ink transition hover:bg-[#c4ffc9] sm:inline-flex"
              >
                <AudioLines className="h-3.5 w-3.5" /> 開始猜歌
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/55 md:hidden"
                aria-label="選單"
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden border-t border-white/8 bg-[#101310] md:hidden"
              >
                <div className="space-y-1 px-4 py-3">
                  {navItems.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => openScreen(item.key)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-white/60 hover:bg-white/5 hover:text-cream"
                    >
                      <item.icon className="h-4 w-4" /> {item.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setResearchOpen(true);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-white/60 hover:bg-white/5 hover:text-cream"
                  >
                    <Sparkles className="h-4 w-4" /> 資料研究方式
                  </button>
                  <button
                    type="button"
                    onClick={start}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-acid px-3 py-3 text-sm font-bold text-ink"
                  >
                    <AudioLines className="h-4 w-4" /> 開始猜歌
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>
      )}

      <main className="relative z-10">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={screen}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {screen === "home" && (
              <HomeScreen
                settings={settings}
                onSettingsChange={setSettings}
                onStart={start}
                onOpenLibrary={() => openScreen("library")}
                playedCount={progress.playedIds.length}
                onResetProgress={resetProgress}
                hasHostSheet={hasHostSheet}
                onOpenHostSheet={openHostSheetInPlace}
                onOpenHostWindow={openHostWindow}
              />
            )}

            {screen === "game" && currentSong && session && (
              <GameScreen
                song={currentSong}
                sessionSongs={session.songs}
                index={index}
                total={session.songs.length}
                score={session.score}
                streak={session.streak}
                kind={session.kind}
                settings={settings}
                onReveal={handleReveal}
                onNext={handleNext}
                onQuit={quitGame}
                onOpenHostSheet={openHostWindow}
              />
            )}

            {screen === "host-sheet" && (
              <HostSheetScreen
                hashSheet={null}
                allSongs={songs}
                onClose={() => setScreen(session ? "game" : "home")}
              />
            )}

            {screen === "results" && session && (
              <ResultsScreen
                session={session}
                allSongs={songs}
                isNewBest={newBest}
                onReplay={start}
                onHome={() => {
                  setSession(null);
                  setScreen("home");
                }}
                onOpenLibrary={() => setScreen("library")}
              />
            )}

            {screen === "library" && (
              <LibraryScreen
                songs={songs}
                overrides={overrides}
                excludedSongIds={excludedSongIds}
                onToggleExcluded={toggleSongExcluded}
                onSaveOverride={saveOverride}
                onRemoveOverride={removeOverride}
                onBack={() => setScreen("home")}
                onStart={start}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {showHeader && (
        <footer className="relative z-10 border-t border-white/8 bg-[#0b0d0b]/60">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-8 md:grid-cols-[1.3fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <Disc3 className="h-5 w-5 text-acid" />
                <span className="text-[12px] font-bold tracking-[0.14em] text-cream">十年愛班聖誕趴</span>
                <span className="rounded-full bg-white/8 px-2 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-white/40">Guess &amp; Reveal</span>
              </div>
              <p className="mt-3 max-w-xs text-[11px] leading-relaxed text-white/35">
                適合班級活動的猜歌遊戲。共收錄 {SONGS.length} 首歌曲、{new Set(SONGS.map((song) => song.languageCode)).size} 種語言，由主持人操作播放與揭曉。
              </p>
              <p className="mt-4 flex items-center gap-1.5 text-[10px] text-white/20">
                <RotateCcw className="h-3 w-3" /> 設定與進度儲存在此瀏覽器
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Explore</p>
              <div className="mt-3 space-y-2">
                <button onClick={() => setScreen("home")} className="block text-[11px] text-white/45 transition hover:text-cream">派對首頁</button>
                <button onClick={() => setScreen("library")} className="block text-[11px] text-white/45 transition hover:text-cream">{SONGS.length} 首歌曲資料庫</button>
                <button onClick={() => setResearchOpen(true)} className="block text-[11px] text-white/45 transition hover:text-cream">影片與副歌研究方法</button>
              </div>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Fine print</p>
              <p className="mt-3 text-[10px] leading-relaxed text-white/30">
                所有影片皆嵌入自 YouTube，版權屬原權利人所有。本站非 YouTube 官方產品，不提供下載。
                若影片因區域或版權限制無法播放，可至資料庫替換成其他版本。
              </p>
              <p className="mt-3 text-[9px] uppercase tracking-[0.16em] text-white/18">Built for one room · one speaker</p>
            </div>
          </div>
          <div className="border-t border-white/5">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-[9px] text-white/20 sm:px-8">
              <span>© 2026 Song Party. A locally-run guessing game.</span>
              <span className="flex items-center gap-1">{SONGS.length} songs · {new Set(SONGS.map((song) => song.languageCode)).size} languages · 18px blur <ArrowUpRight className="h-2.5 w-2.5" /></span>
            </div>
          </div>
        </footer>
      )}

      <ResearchModal
        open={researchOpen}
        onClose={() => setResearchOpen(false)}
        songs={songs}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            className="fixed bottom-5 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-white/12 bg-[#202520]/95 px-4 py-2.5 text-xs text-white/75 shadow-2xl backdrop-blur-xl"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-acid" />
            <span className="line-clamp-2">{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-1 rounded-full p-0.5 text-white/30 hover:text-white/70"
              aria-label="關閉通知"
            >
              <X className="h-3 w-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
