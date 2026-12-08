import { useEffect, useId, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ExternalLink,
  Headphones,
  Pause,
  Play,
  ScanEye,
  Volume2,
  VolumeX,
} from "lucide-react";
import { loadYouTubeAPI, type YTPlayer } from "@/lib/youtube";
import type { Song } from "@/types";
import { formatTime } from "@/lib/store";
import { cn } from "@/utils/cn";

interface YouTubeStageProps {
  song: Song;
  revealed: boolean;
  volume: number;
  muted: boolean;
  onMutedChange: (muted: boolean) => void;
  onPlayingChange: (playing: boolean) => void;
  onError?: (videoId: string) => void;
  replaySignal?: number;
}

export function YouTubeStage({
  song,
  revealed,
  volume,
  muted,
  onMutedChange,
  onPlayingChange,
  onError,
  replaySignal = 0,
}: YouTubeStageProps) {
  const rawId = useId();
  const elementId = `yt-${rawId.replace(/[:]/g, "")}`;
  const hostId = `host-${rawId.replace(/[:]/g, "")}`;
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);
  const revealedRef = useRef(revealed);
  const callbacks = useRef({ onPlayingChange, onError });
  callbacks.current = { onPlayingChange, onError };

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [errorCode, setErrorCode] = useState<number | null>(null);
  const [showVolume, setShowVolume] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    revealedRef.current = revealed;
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    if (revealed) {
      setBlocked(false);
      player.seekTo(song.chorusStartTime, true);
      player.playVideo();
    }
    // Only react to the reveal transition; loading a new song is handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed]);

  useEffect(() => {
    let cancelled = false;
    loadYouTubeAPI()
      .then((YT) => {
        if (cancelled) return;
        const host = document.getElementById(hostId);
        if (!host) return;
        // The IFrame API replaces its mount node with an iframe, so give it a
        // node that React does not own. This keeps re-mounts (StrictMode) safe.
        host.innerHTML = "";
        const mount = document.createElement("div");
        mount.id = elementId;
        host.appendChild(mount);
        playerRef.current = new YT.Player(mount, {
          videoId: song.youtubeVideoId,
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            start: song.previewStartTime,
          },
          events: {
            onReady: ({ target }) => {
              readyRef.current = true;
              setReady(true);
              target.setVolume(volume);
              if (muted) target.mute();
              target.playVideo();
              window.setTimeout(() => {
                const state = target.getPlayerState();
                if (state !== 1 && state !== 3) setBlocked(true);
              }, 1800);
            },
            onStateChange: ({ data }) => {
              const isPlaying = data === 1;
              setPlaying(isPlaying);
              callbacks.current.onPlayingChange(isPlaying);
              if (data === 1) setBlocked(false);
            },
            onError: ({ data }) => {
              setErrorCode(data);
              setBlocked(false);
              callbacks.current.onError?.(song.youtubeVideoId);
            },
          },
        });
      })
      .catch(() => {
        setBlocked(true);
        setErrorCode(-1);
      });

    return () => {
      cancelled = true;
      readyRef.current = false;
      try {
        playerRef.current?.destroy?.();
      } catch {
        /* player may already be detached */
      }
      playerRef.current = null;
      const host = document.getElementById(hostId);
      if (host) host.innerHTML = "";
    };
    // The player is created once per stage instance; song changes load in place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hostId]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    setErrorCode(null);
    setPlaying(false);
    setBlocked(false);
    player.loadVideoById({ videoId: song.youtubeVideoId, startSeconds: song.previewStartTime });
    // Some browsers do not emit a fresh PLAYING event when switching videos on
    // an existing player. Poll briefly so the question timer always starts once
    // audio is actually running.
    const poll = window.setInterval(() => {
      try {
        if (player.getPlayerState() === 1) {
          setPlaying(true);
          callbacks.current.onPlayingChange(true);
          window.clearInterval(poll);
        }
      } catch {
        window.clearInterval(poll);
      }
    }, 400);
    const stopPoll = window.setTimeout(() => window.clearInterval(poll), 6000);
    window.setTimeout(() => {
      const state = player.getPlayerState();
      if (state !== 1 && state !== 3) setBlocked(true);
    }, 2400);
    return () => {
      window.clearInterval(poll);
      window.clearTimeout(stopPoll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.youtubeVideoId]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    player.setVolume(volume);
    if (muted) player.mute();
    else player.unMute();
  }, [volume, muted]);

  useEffect(() => {
    if (!replaySignal) return;
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    player.seekTo(song.chorusStartTime, true);
    player.playVideo();
    setBlocked(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replaySignal]);

  useEffect(() => {
    if (!ready) return;
    const interval = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(interval);
  }, [ready]);

  const togglePlay = () => {
    const player = playerRef.current;
    if (!player) return;
    if (playing) player.pauseVideo();
    else player.playVideo();
    setBlocked(false);
  };

  const currentTime = playerRef.current?.getCurrentTime?.() ?? 0;
  const progress = Math.min(100, Math.max(0, (currentTime / Math.max(song.duration, 1)) * 100));

  return (
    <div className="relative overflow-hidden rounded-[26px] border border-white/10 bg-black shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
      <div className="relative aspect-video w-full overflow-hidden bg-[#100c09]">
        {/* Blur is applied instantly when leaving the revealed state (i.e. on a
            song switch) so the next video's poster never flashes through; the
            transition only runs while revealing, where the smooth blur-in is
            desired. */}
        <div
          className={cn("absolute inset-0 ease-out", revealed && "transition-all duration-[800ms]")}
          style={{ filter: `blur(${revealed ? 0 : 18}px)`, transform: `scale(${revealed ? 1 : 1.06})` }}
        >
          <div id={hostId} className="yt-host h-full w-full" />
        </div>

        {/* Colour wash keeps the blurred frame from looking flat. */}
        <div
          className={cn(
            "pointer-events-none absolute inset-0 transition-opacity duration-700",
            revealed ? "opacity-0" : "opacity-100"
          )}
          style={{
            background:
              "radial-gradient(ellipse at 30% 20%, rgba(228,87,46,0.35), transparent 55%), radial-gradient(ellipse at 80% 80%, rgba(95,158,143,0.32), transparent 55%)",
          }}
        />

        <AnimatePresence>
          {!revealed && (
            <motion.div
              key="mask"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.35 } }}
              className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-black/25 px-6 text-center"
            >
              <div className="flex items-end gap-1.5" aria-hidden="true">
                {[18, 32, 24, 46, 28, 38, 20, 44, 26, 34, 16, 30].map((height, index) => (
                  <motion.span
                    key={index}
                    className="w-1.5 rounded-full bg-gradient-to-t from-punch to-acid"
                    animate={{ height: [height * 0.5, height, height * 0.4] }}
                    transition={{
                      duration: 0.9 + (index % 4) * 0.16,
                      repeat: Infinity,
                      repeatType: "mirror",
                      ease: "easeInOut",
                      delay: index * 0.05,
                    }}
                  />
                ))}
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-white/55">
                  Audio only · Video hidden
                </p>
                <h2 className="mt-2 font-display text-2xl font-black text-cream sm:text-3xl">
                  這是哪一首歌？
                </h2>
                <p className="mt-1 text-sm text-white/60">副歌藏在後面，先從前奏找線索。</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 sm:p-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75 backdrop-blur-md">
            <ScanEye className="h-3.5 w-3.5 text-punch" />
            {revealed ? "Revealed" : "Blurred · 18px"}
          </span>
          <span className="rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70 backdrop-blur-md">
            {revealed ? "Chorus unlocked" : `Preview · ${formatTime(song.previewStartTime)}`}
          </span>
        </div>

        <AnimatePresence>
          {revealed && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ delay: 0.35, duration: 0.5 }}
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/65 to-transparent p-5 pt-20 sm:p-6 sm:pt-24"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-acid">
                Now playing · chorus
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-black leading-tight text-white sm:text-4xl">
                {song.title}
              </h2>
              <p className="mt-1 text-sm text-white/70">{song.artist}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "暫停" : "播放"}
          className="absolute inset-0 cursor-pointer"
        />

        <AnimatePresence>
          {(blocked || !ready) && !errorCode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 flex items-center justify-center bg-black/55 backdrop-blur-sm"
            >
              <button
                type="button"
                onClick={() => {
                  playerRef.current?.playVideo();
                  setBlocked(false);
                }}
                className="group flex flex-col items-center gap-3 rounded-3xl border border-white/15 bg-white/5 px-8 py-6 text-center transition hover:border-acid/50 hover:bg-white/10"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-acid text-ink shadow-[0_0_40px_rgba(233,180,76,0.4)]">
                  {ready ? <Play className="h-6 w-6 fill-ink" /> : <Headphones className="h-6 w-6 animate-pulse" />}
                </span>
                <span className="font-semibold text-cream">
                  {ready ? "點一下開始播放" : "正在連線 YouTube…"}
                </span>
                <span className="text-xs text-white/50">瀏覽器需要一次點擊才能開啟音訊</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {errorCode !== null && errorCode !== -1 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-[#17120d]/95 p-6 text-center"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-400/15 text-orange-300">
                <AlertTriangle className="h-6 w-6" />
              </span>
              <p className="font-display text-xl font-bold text-cream">這段影片無法嵌入播放</p>
              <p className="max-w-sm text-sm text-white/55">
                可能是版權或地區限制（錯誤代碼 {errorCode}）。你可以在 YouTube 開啟，或到資料庫改成其他已驗證影片。
              </p>
              <div className="mt-1 flex flex-wrap justify-center gap-2">
                <a
                  href={song.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2 text-sm font-semibold text-ink"
                >
                  <ExternalLink className="h-4 w-4" /> 在 YouTube 開啟
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setErrorCode(null);
                    playerRef.current?.loadVideoById({
                      videoId: song.youtubeVideoId,
                      startSeconds: song.previewStartTime,
                    });
                  }}
                  className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-white/75 hover:bg-white/5"
                >
                  再試一次
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {errorCode === -1 && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 p-6 text-center">
            <p className="text-sm text-white/60">YouTube 播放器載入失敗，請確認網路後重新整理。</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 bg-[#1c1610] px-3 py-2.5 sm:gap-3 sm:px-4">
        <button
          type="button"
          onClick={togglePlay}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-cream transition hover:bg-acid hover:text-ink"
          aria-label={playing ? "暫停" : "播放"}
        >
          {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 translate-x-px fill-current" />}
        </button>
        <button
          type="button"
          onClick={() => onMutedChange(!muted)}
          className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-cream"
          aria-label={muted ? "取消靜音" : "靜音"}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowVolume((value) => !value)}
            className="hidden h-8 items-center gap-1 rounded-full px-2 text-[10px] font-semibold uppercase tracking-wider text-white/45 transition hover:text-cream sm:flex"
          >
            Vol
          </button>
          <AnimatePresence>
            {showVolume && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="absolute bottom-10 left-0 z-30 rounded-xl border border-white/10 bg-[#241d15] p-3 shadow-xl"
              >
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={volume}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    const player = playerRef.current;
                    player?.setVolume(next);
                    if (next > 0 && muted) onMutedChange(false);
                  }}
                  className="h-1.5 w-28 accent-[#e9b44c]"
                  aria-label="音量"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mx-1 hidden h-1.5 flex-1 overflow-hidden rounded-full bg-white/10 sm:block" aria-hidden="true">
          <div
            className="h-full rounded-full bg-gradient-to-r from-punch via-violet to-acid transition-[width] duration-500"
            style={{ width: `${progress}%`, opacity: revealed ? 1 : 0.35 }}
          />
        </div>
        <span className="ml-auto rounded-full bg-white/5 px-2.5 py-1 font-mono text-[10px] text-white/45" aria-label={`目前播放時間，第 ${tick} 秒更新`}>
          {revealed ? "副歌播放中" : `從 ${formatTime(song.previewStartTime)} 開始`}
        </span>
        <a
          href={song.youtubeUrl}
          target="_blank"
          rel="noreferrer"
          className="flex h-8 items-center gap-1 rounded-full px-2 text-[10px] font-semibold uppercase tracking-wider text-white/40 transition hover:text-cream"
        >
          YouTube <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
