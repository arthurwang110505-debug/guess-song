#!/usr/bin/env node
/**
 * Song Party research pipeline.
 *
 * For every track in the supplied 152-song set this script:
 *  1. Searches YouTube and collects several real candidates (video id, title, channel, duration).
 *  2. Filters out covers / remixes / live / karaoke / reaction / unrelated videos.
 *  3. Verifies the candidate through YouTube's oEmbed endpoint (real + embeddable).
 *  4. Finds synced lyrics via LRCLIB, falling back to NetEase Cloud Music.
 *  5. Detects the first repeated lyric block (the chorus) from the timed lyrics,
 *     and maps that timestamp onto the selected YouTube video.
 *
 * Results are cached in scripts/.research-cache.json so the run can be split into chunks.
 * Output: src/data/songs.json + scripts/research-report.json
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE_FILE = path.join(ROOT, "scripts/.research-cache.json");
const OUT_FILE = path.join(ROOT, "src/data/songs.json");
const REPORT_FILE = path.join(ROOT, "scripts/research-report.json");

export const SONGS = [
  ["中", "牧羊座的浪漫", "C.Y"],
  ["中", "玻璃", "Gareth.T"],
  ["中", "茱麗葉", "INHON"],
  ["中", "一萬公里外的你", "Juice Boy"],
  ["中", "瓶中信", "PIZZALI"],
  ["中", "最後一班車", "PPlin"],
  ["中", "我想我又想你了", "PPlin"],
  ["中", "明信片", "PPlin"],
  ["中", "零距離的思念", "tiny7"],
  ["中", "消散對白", "丁禹兮"],
  ["中", "人質寶貝", "丁程鑫"],
  ["中", "蝴蝶飛呀", "小虎隊"],
  ["中", "突然好想你", "五月天"],
  ["中", "任性", "五月天"],
  ["中", "如願", "王菲"],
  ["中", "隱形人", "白敬亭"],
  ["中", "童話", "光良"],
  ["中", "暮色回響", "吉星出租"],
  ["中", "不愛就不愛", "艾薇 Ivy"],
  ["中", "追光者", "岑寧兒"],
  ["中", "甲乙丙丁", "李佳薇"],
  ["中", "只為你著迷", "李秉成"],
  ["中", "Crush on", "李浩瑋"],
  ["中", "對等關係", "李榮浩/張惠妹"],
  ["中", "像晴天又像雨天", "汪蘇瀧"],
  ["中", "半島鐵盒", "周杰倫"],
  ["中", "簡單愛", "周杰倫"],
  ["中", "珊瑚海", "周杰倫/梁心頤"],
  ["中", "不該", "周杰倫/張惠妹"],
  ["中", "不能說的秘密", "周杰倫"],
  ["中", "晴天", "周杰倫"],
  ["中", "手寫的從前", "周杰倫"],
  ["中", "暗號", "周杰倫"],
  ["中", "青花瓷", "周杰倫"],
  ["中", "退後", "周杰倫"],
  ["中", "藉口", "周杰倫"],
  ["中", "說好的幸福呢", "周杰倫"],
  ["中", "安靜", "周杰倫"],
  ["中", "七里香", "周杰倫"],
  ["中", "白色風車", "周杰倫"],
  ["中", "蒲公英的約定", "周杰倫"],
  ["中", "楓", "周杰倫"],
  ["中", "等你下課", "周杰倫"],
  ["中", "聽見下雨的聲音", "周杰倫"],
  ["中", "畫沙", "周杰倫/袁詠琳"],
  ["中", "告白氣球", "周杰倫"],
  ["中", "夜曲", "周杰倫"],
  ["中", "黑色毛衣", "周杰倫"],
  ["中", "一路向北", "周杰倫"],
  ["中", "最長的電影", "周杰倫"],
  ["中", "摯友", "周興哲"],
  ["中", "想念你想我", "周興哲"],
  ["中", "離開你以後", "周興哲"],
  ["中", "我很快樂", "周興哲"],
  ["中", "如果雨之後", "周興哲"],
  ["中", "怎麼了", "周興哲"],
  ["中", "最後一堂課", "周興哲"],
  ["中", "在同一片氣候裡相愛", "房東的貓"],
  ["中", "不值得不適合", "承桓"],
  ["中", "我對緣分小心翼翼", "林俊傑"],
  ["中", "修煉愛情", "林俊傑"],
  ["中", "喜歡", "阿肆"],
  ["中", "關了燈", "青"],
  ["中", "別戀", "派偉俊"],
  ["中", "左轉燈", "派偉俊"],
  ["中", "單程票", "派偉俊"],
  ["中", "錯季", "秋原依"],
  ["中", "去有風的地方", "郁可唯"],
  ["中", "我想見你一面", "韋德 WADE"],
  ["中", "家家酒", "家家"],
  ["中", "膚淺", "翁祥"],
  ["中", "海嶼你", "馬也"],
  ["中", "連名帶姓", "張惠妹"],
  ["中", "就讓我再陪你", "8lak 張鈞"],
  ["中", "壞殺手", "探長"],
  ["中", "失眠飛行", "接個吻開一槍"],
  ["中", "慢冷", "梁靜茹"],
  ["中", "數到十", "曾沛慈"],
  ["中", "第五十七次取消發送", "菲菲公主"],
  ["中", "一半一半", "黃子弘凡"],
  ["中", "她", "劉宇寧"],
  ["中", "借名入局", "劉宇寧"],
  ["中", "幾分之幾", "盧廣仲"],
  ["中", "天外來物", "薛之謙"],
  ["中", "夏夜最美的煙火", "顏人中"],
  ["中", "嗜好", "顏人中"],
  ["中", "晚安", "顏人中"],
  ["台", "擱愛你一擺", "茄子蛋"],
  ["台", "浪子回頭", "茄子蛋"],
  ["英", "Faded", "Alan Walker"],
  ["英", "The Spectre", "Alan Walker"],
  ["英", "On My Way", "Alan Walker / Sabrina Carpenter / Farruko"],
  ["英", "Best Day of My Life", "American Authors"],
  ["英", "The Nights", "Avicii"],
  ["英", "Die with a Smile", "Bruno Mars / Lady Gaga"],
  ["英", "Just the Way You Are", "Bruno Mars"],
  ["英", "The Lazy Song", "Bruno Mars"],
  ["英", "Leave the Door Open", "Bruno Mars / Anderson.Paak / Silk Sonic"],
  ["英", "24K Magic", "Bruno Mars"],
  ["英", "Count on Me", "Bruno Mars"],
  ["英", "That's What I Like", "Bruno Mars"],
  ["英", "Call Me Maybe", "Carly Rae Jepsen"],
  ["英", "Hymn for the Weekend", "Coldplay"],
  ["英", "Perfect", "Ed Sheeran"],
  ["英", "November Rain", "Guns N' Roses"],
  ["英", "Sweet Child O' Mine", "Guns N' Roses"],
  ["英", "Let Me Know", "Jiandro / Salako"],
  ["英", "Eyes Closed", "Jisoo"],
  ["英", "Sorry", "Justin Bieber"],
  ["英", "That Should be Me", "Justin Bieber"],
  ["英", "Can't Stop the Feeling", "Justin Timberlake"],
  ["英", "The One That Got Away", "Katy Perry"],
  ["英", "dna", "LANY"],
  ["英", "I Like Me Better", "Lauv"],
  ["英", "Someone You Loved", "Lewis Capaldi"],
  ["英", "Free Bird", "Lynyrd Skynyrd"],
  ["英", "All I Want for Christmas is You", "Mariah Carey"],
  ["英", "Memories", "Maroon 5"],
  ["英", "Happier", "Marshmello / Bastille"],
  ["英", "Come as You Are", "Nirvana"],
  ["英", "Wyw My Sweetie", "nissi / 25Hzz"],
  ["英", "Wonderwall", "Oasis"],
  ["英", "drivers license", "Olivia Rodrigo"],
  ["英", "drop dead", "Olivia Rodrigo"],
  ["英", "What Makes You Beautiful", "One Direction"],
  ["英", "Stateside", "PinkPantheress"],
  ["英", "Forever Has Always Been", "Redoor"],
  ["英", "Never Gonna Give You Up", "Rick Astley"],
  ["英", "number one girl", "Rosé"],
  ["英", "toxic till the end", "Rosé"],
  ["英", "Good Enough", "Sasha Alex Sloan"],
  ["英", "Back to Friends", "sombr"],
  ["英", "Cruel Summer", "Taylor Swift"],
  ["英", "Nevada", "Vicetone"],
  ["英", "5th", "石衍愷"],
  ["日", "新時代", "Ado"],
  ["日", "Connect", "ClariS"],
  ["日", "GHOST", "星街すいせい"],
  ["日", "Echoes of Longing", "Mitsukiyo"],
  ["日", "花の塔", "Sayuri"],
  ["日", "晚餐歌", "tuki."],
  ["日", "祝福", "YOASOBI"],
  ["日", "空耳", "ナナツカゼ"],
  ["日", "May Cat", "ナナツカゼ"],
  ["日", "Dream Gravity", "ナナツカゼ"],
  ["日", "言って", "ヨルシカ"],
  ["日", "春泥棒", "ヨルシカ"],
  ["日", "Clear Morning", "小倉唯"],
  ["日", "無重力で(ね!)", "惑世いと"],
  ["韓", "Deserve", "BABYMONSTER"],
  ["韓", "Pink Venom", "BLACKPINK"],
  ["韓", "Dear my crazy soulmate", "IU"],
];

const LANG = {
  中: { english: "Mandarin", label: "中文", tag: "C-POP" },
  台: { english: "Taiwanese", label: "台語", tag: "TAI-POP" },
  英: { english: "English", label: "English", tag: "POP" },
  日: { english: "Japanese", label: "日文", tag: "J-POP" },
  韓: { english: "Korean", label: "韓文", tag: "K-POP" },
};

const UA = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36",
  "accept-language": "zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7,ja;q=0.6,ko;q=0.5",
};

const EXCLUDE = [
  "cover", "翻唱", "remix", "混音", "mashup", "nightcore", "slowed", "reverb", "8d",
  "live", "演唱會", "演唱会", "現場", "现场", "reaction", "反應", "反应",
  "instrumental", "伴奏", "karaoke", "卡拉ok", "ktv", "純音樂", "纯音乐", "off vocal",
  "piano", "ピアノ", "piano cover", "彈唱", "弹唱", "歌ってみた", "弾いてみた", "acoustic ver",
  "orchestral", "交響", "交响", "music box", "音樂盒", "音乐盒", "鈴聲", "铃声",
  "tutorial", "教學", "教学", "guitar cover", "dance practice", "舞蹈教學",
  "teaser", "預告", "预告", "1 hour", "一小時", "loop", "sped up", "加速", "ai ", "ai cover",
  "parody", "惡搞", "恶搞", "interview", "專訪", "专访", "making", "幕後", "花絮",
];

const LYRIC_WORDS = ["lyric", "lyrics", "歌詞", "歌词", "動態歌詞", "动态歌词", "lyric video", "字慕", "字幕"];
const OFFICIAL_WORDS = ["official", "官方", "topic", "vevo"];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) =>
  (s || "")
    .toLowerCase()
    .replace(/[’'`´]/g, "")
    .replace(/[\s\-_.,!?()[\]{}／/\\:;&*+=|~"“”‘’·、，。！？「」【】]/g, "");
const cover = (s) => norm(s).replace(/[^a-z0-9\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, "");

async function fetchText(url, opts = {}, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { ...UA, ...(opts.headers || {}) },
        signal: AbortSignal.timeout(opts.timeout || 20000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (i === retries) throw err;
      await sleep(500 * (i + 1));
    }
  }
}
async function fetchJson(url, opts = {}, retries = 2) {
  const txt = await fetchText(url, opts, retries);
  return JSON.parse(txt);
}

function parseDuration(s) {
  if (!s) return 0;
  if (/^\d+$/.test(s) && s.length > 2) return Number(s);
  const parts = String(s).split(":").map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((a, b) => a * 60 + b, 0);
}

function walkVideos(node, out) {
  if (!node || typeof node !== "object") return;
  if (node.videoRenderer?.videoId) {
    const v = node.videoRenderer;
    const title = v.title?.runs?.map((r) => r.text).join("") || v.title?.simpleText || "";
    const channel =
      v.ownerText?.runs?.[0]?.text ||
      v.longBylineText?.runs?.[0]?.text ||
      v.shortBylineText?.runs?.[0]?.text ||
      "";
    out.push({
      videoId: v.videoId,
      title,
      channel,
      duration: parseDuration(v.lengthText?.simpleText || ""),
      durationText: v.lengthText?.simpleText || "",
    });
    return;
  }
  for (const value of Object.values(node)) walkVideos(value, out);
}

async function youtubeCandidates(query) {
  // Primary: InnerTube JSON API — stable structured search results.
  try {
    const res = await fetch(
      "https://www.youtube.com/youtubei/v1/search?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8&prettyPrint=false",
      {
        method: "POST",
        headers: {
          ...UA,
          "content-type": "application/json",
          "x-youtube-client-name": "1",
          "x-youtube-client-version": "2.20250101.00.00",
        },
        body: JSON.stringify({
          context: { client: { clientName: "WEB", clientVersion: "2.20250101.00.00", hl: "zh-TW", gl: "TW" } },
          query,
        }),
        signal: AbortSignal.timeout(25000),
      }
    );
    if (res.ok) {
      const data = await res.json();
      const videos = [];
      walkVideos(data, videos);
      if (videos.length) return videos;
    }
  } catch {
    /* fall through to HTML search */
  }
  // Fallback: the public search HTML page.
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAQ%253D%253D`;
    const html = await fetchText(url);
    const marker = "var ytInitialData = ";
    const start = html.indexOf(marker);
    if (start < 0) return [];
    const from = start + marker.length;
    const end = html.indexOf(";</script>", from);
    if (end < 0) return [];
    let data;
    try {
      data = JSON.parse(html.slice(from, end));
    } catch {
      return [];
    }
    const videos = [];
    walkVideos(data, videos);
    return videos;
  } catch {
    return [];
  }
}

async function oembed(videoId) {
  try {
    return await fetchJson(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
      {},
      1
    );
  } catch {
    return null;
  }
}

function scoreCandidate(v, song, lyricDuration) {
  const t = `${v.title} ${v.channel}`.toLowerCase();
  if (EXCLUDE.some((w) => t.includes(w))) return -100;
  if (v.duration < 75 || v.duration > 660) return -100;
  if (!v.duration) return -90;
  let score = 0;
  const title = song[1].toLowerCase();
  const artistCore = song[2].split("/")[0].trim().toLowerCase();
  const hay = `${norm(v.title)} ${norm(v.channel)}`;
  const nTitle = norm(title);
  const nArtist = norm(artistCore);

  if (nTitle && norm(v.title).includes(nTitle)) score += 34;
  else if (nTitle && cover(v.title).includes(cover(title))) score += 22;
  if (nArtist && hay.includes(nArtist)) score += 18;
  if (LYRIC_WORDS.some((w) => t.includes(w))) score += 30;
  if (OFFICIAL_WORDS.some((w) => t.includes(w))) score += 14;
  if (/army|warner|sony|universal|avex|johnny|being|jvckenwood|egg|records|music/i.test(v.channel)) score += 3;
  // Clean audio-only lyric videos tend to have a duration close to the studio track.
  if (lyricDuration) {
    const diff = Math.abs(v.duration - lyricDuration);
    if (diff <= 3) score += 30;
    else if (diff <= 8) score += 22;
    else if (diff <= 16) score += 12;
    else if (diff <= 35) score += 2;
    else score -= 18;
  }
  if (/official video|official music video|mv/i.test(t) && !LYRIC_WORDS.some((w) => t.includes(w))) score += 4;
  if (/audio/i.test(t)) score += 8;
  return score;
}

/* ---------------- Lyrics ---------------- */

const CREDIT = /作词|作詞|作曲|编曲|編曲|制作人|製作人|监制|監製|混音|錄音|录音|和声|和聲|吉他|貝斯|贝斯|鼓|母帶|母带|出品|发行|發行|统筹|統籌|企划|企劃|词[:：]|詞[:：]|曲[:：]|演唱|原唱|op[:：]|sp[:：]|lyrics?\s*[:：]|composer|producer|arranger|written by|mixed|mastered|studio|label|©|℗|music by|作詞|作曲|音樂|音乐|製作|制作|監製|發行|词：|曲：|編：|编：|Arrangement|Recording|Engineer|Guitar|Bass|Drums|Vocal|Chorus|Keyboard|Synthesizer|Album|Album art/i;

function parseLrc(lrc) {
  if (!lrc) return [];
  const lines = [];
  for (const raw of lrc.split(/\r?\n/)) {
    const matches = [...raw.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    if (!matches.length) continue;
    const text = raw
      .replace(/\[[^\]]*\]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) continue;
    if (CREDIT.test(text)) continue;
    if (/^[\d\s:.\-]+$/.test(text)) continue;
    for (const m of matches) {
      const t = Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(m[3].padEnd(3, "0")) / 1000 : 0);
      lines.push({ t, text });
    }
  }
  lines.sort((a, b) => a.t - b.t);
  // De-duplicate identical timestamps, keep first.
  const seen = new Set();
  return lines.filter((l) => {
    const k = l.t.toFixed(2);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function blockKey(lines, i, n) {
  return lines
    .slice(i, i + n)
    .map((l) => norm(l.text))
    .join("|");
}

/**
 * Locate the chorus from repeated lyric blocks.
 *
 * Earlier revisions simply took the first repeated 2–4 line block, which could
 * mistake a pre-chorus for the real chorus. We now evaluate blocks of 2–8 lines
 * and score them by how often they recur + how much lyric material they contain.
 * Pop choruses almost always repeat more often than verses or pre-choruses.
 */
function detectChorus(lines, duration) {
  if (!lines || lines.length < 8) return null;
  const meaningful = lines.filter((l) => l.text.length > 1);
  const maxStart = Math.min(meaningful.length - 2, Math.floor(meaningful.length * 0.82));
  const results = [];
  for (let n = 8; n >= 2; n--) {
    for (let i = 2; i < Math.min(maxStart, meaningful.length - n); i++) {
      const t = meaningful[i].t;
      if (t < 22) continue;
      if (duration && t > duration * 0.6) continue;
      const key = blockKey(meaningful, i, n);
      if (key.includes("||") || key.length < 10) continue;
      const occurrences = [i];
      for (let j = i + n; j <= meaningful.length - n; j++) {
        if (blockKey(meaningful, j, n) === key) {
          occurrences.push(j);
          if (occurrences.length >= 4) break;
        }
      }
      if (occurrences.length < 2) continue;
      const blockLen = meaningful.slice(i, i + n).reduce((a, l) => a + l.text.length, 0);
      const position = duration ? t / duration : 0.3;
      const positionBonus = position >= 0.16 && position <= 0.55 ? 24 : position < 0.16 ? 4 : 10;
      const score =
        occurrences.length * 40 +
        Math.min(n, 6) * 8 +
        Math.min(blockLen, 160) * 0.08 +
        positionBonus;
      results.push({
        time: t,
        source: "lyrics-block-repeat",
        confidence: "high",
        detail: {
          lines: n,
          occurrences: occurrences.length,
          times: occurrences.map((index) => meaningful[index].t),
          score: Math.round(score),
        },
      });
    }
  }
  if (results.length) {
    results.sort((a, b) => b.detail.score - a.detail.score || a.time - b.time);
    return results[0];
  }
  // Second pass: the most frequently repeated single line (hook / chorus).
  const groups = new Map();
  for (let index = 0; index < meaningful.length; index++) {
    const key = norm(meaningful[index].text);
    if (key.length < 6) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(index);
  }
  const candidates = [...groups.values()]
    .filter((indexes) => indexes.length >= 2)
    .filter((indexes) => {
      const t = meaningful[indexes[0]].t;
      return t >= 24 && (!duration || t < duration * 0.6);
    })
    .sort((a, b) => b.length - a.length);
  if (candidates.length) {
    const first = meaningful[candidates[0][0]];
    return {
      time: first.t,
      source: "lyrics-line-repeat",
      confidence: "medium",
      detail: { occurrences: candidates[0].length },
    };
  }
  return null;
}

async function lrclibLyrics(title, artist, approxDuration) {
  const artistCore = artist.split("/")[0].trim();
  const urls = [
    `https://lrclib.net/api/search?track_name=${encodeURIComponent(title)}&artist_name=${encodeURIComponent(artistCore)}`,
    `https://lrclib.net/api/search?q=${encodeURIComponent(`${title} ${artistCore}`)}`,
  ];
  for (const url of urls) {
    try {
      const data = await fetchJson(url, { headers: { "user-agent": "SongPartyGame/1.0 (research)" } }, 1);
      if (!Array.isArray(data) || !data.length) continue;
      // Some LRCLIB records advertise syncedLyrics but contain no timestamps at all.
      const synced = data.filter(
        (d) => d.syncedLyrics && (d.syncedLyrics.match(/\[\d{1,3}:\d{2}/g) || []).length >= 8
      );
      if (!synced.length) continue;
      const titleMatch = (d) => norm(d.trackName || d.name).includes(norm(title)) || norm(title).includes(norm(d.trackName || d.name));
      const artistMatch = (d) => norm(d.artistName).includes(norm(artistCore)) || norm(artistCore).includes(norm(d.artistName));
      synced.sort((a, b) => {
        const s = (d) => (titleMatch(d) ? 20 : 0) + (artistMatch(d) ? 20 : 0) - Math.abs((d.duration || approxDuration || 300) - (approxDuration || 300)) / 4;
        return s(b) - s(a);
      });
      const best = synced[0];
      return { raw: best.syncedLyrics, duration: best.duration, api: "lrclib", matched: best.trackName, artist: best.artistName };
    } catch {
      /* next */
    }
  }
  return null;
}

const decodeEntities = (value) =>
  value
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

/** A few songs use a different public title or simplified Chinese characters. */
const LYRIC_QUERY_OVERRIDES = {
  像晴天又像雨天: { title: "像晴天像雨天", artist: "汪苏泷" },
  最長的電影: { title: "最长的电影", artist: "周杰伦" },
  "Echoes of Longing": { title: "憧れの残響", artist: "ミツキヨ" },
  "May Cat": { title: "五月猫", artist: "ナナツカゼ" },
  我想見你一面: { title: "我想再见你一面", artist: "韦德WADE" },
};

function charOverlap(a, b) {
  if (!a || !b) return 0;
  const setA = new Set([...a]);
  const setB = new Set([...b]);
  let hits = 0;
  for (const char of setB) if (setA.has(char)) hits++;
  return hits / Math.max(setA.size, setB.size, 1);
}

function textSimilarity(a, b) {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return 0;
  if (na.includes(nb) || nb.includes(na)) return 1;
  return charOverlap(na, nb);
}

async function qqLyrics(title, artist, approxDuration) {
  try {
    const headers = { referer: "https://y.qq.com/" };
    const override = LYRIC_QUERY_OVERRIDES[title];
    const titleVariants = [override?.title, title].filter(Boolean);
    const artists = [override?.artist, artist.split("/")[0].trim()].filter(Boolean);
    const queries = Array.from(
      new Set(titleVariants.flatMap((candidateTitle) => artists.map((candidateArtist) => `${candidateTitle} ${candidateArtist}`)))
    ).slice(0, 3);

    for (const query of queries) {
      const search = await fetchJson(
        `https://c.y.qq.com/soso/fcgi-bin/client_search_cp?p=1&n=8&w=${encodeURIComponent(query)}&format=json`,
        { headers },
        1
      );
      const list = search?.data?.song?.list || [];
      if (!list.length) continue;
      const scored = list.map((song) => {
        const singers = (song.singer || []).map((singer) => singer.name).join(" ");
        const titleScore = Math.max(...titleVariants.map((variant) => textSimilarity(song.songname, variant)));
        const artistScore = textSimilarity(singers, artist.split("/")[0].trim());
        const durationGap = Math.abs((song.interval || 0) - (approxDuration || 240));
        const durationClose = durationGap <= 9;
        const score = titleScore * 42 + artistScore * 26 + (durationClose ? 12 : 0) - durationGap / 10;
        return { song, score, titleScore, artistScore, durationClose };
      });
      scored.sort((a, b) => b.score - a.score);
      const best = scored[0];
      // Reject same-title songs by an unrelated artist, even when the title is exact.
      if (!best || best.titleScore < 0.72) continue;
      if (best.artistScore < 0.45 && !best.durationClose) continue;

      const raw = await fetchText(
        `https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?songmid=${best.song.songmid}&format=json&nobase64=1`,
        { headers },
        1
      );
      let lyric = "";
      try {
        lyric = JSON.parse(decodeEntities(raw))?.lyric || "";
      } catch {
        continue;
      }
      if ((lyric.match(/\[\d{1,3}:\d{2}/g) || []).length < 8) continue;
      return {
        raw: lyric,
        duration: best.song.interval || null,
        api: "qqmusic",
        matched: best.song.songname,
        artist: (best.song.singer || []).map((singer) => singer.name).join(" / "),
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function neteaseLyrics(title, artist, approxDuration, titleOnly = false) {
  try {
    const q = titleOnly ? title : `${title} ${artist.split("/")[0].trim()}`;
    const search = await fetchJson(
      `https://music.163.com/api/search/get?s=${encodeURIComponent(q)}&type=1&limit=12`,
      { headers: { referer: "https://music.163.com/" } },
      2
    );
    const songs = search?.result?.songs || [];
    if (!songs.length) {
      if (!titleOnly) return neteaseLyrics(title, artist, approxDuration, true);
      return null;
    }
    const nTitle = norm(title);
    const nArtist = norm(artist.split("/")[0]);
    const scored = songs.map((s) => {
      const names = (s.artists || []).map((a) => a.name).join(" ");
      let score = 0;
      if (norm(s.name).includes(nTitle) || nTitle.includes(norm(s.name))) score += 30;
      if (norm(names).includes(nArtist) || nArtist.includes(norm(names.split(" ")[0]))) score += 25;
      score -= Math.abs((s.duration || 0) / 1000 - (approxDuration || 240)) / 8;
      return { s, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const best = scored[0].s;
    const lyric = await fetchJson(
      `https://music.163.com/api/song/lyric?id=${best.id}&lv=1&kv=1&tv=1`,
      { headers: { referer: "https://music.163.com/" } },
      2
    );
    if (!lyric?.lrc?.lyric) return null;
    const duration = best.duration ? Math.round(best.duration / 1000) : null;
    return { raw: lyric.lrc.lyric, duration, api: "netease", matched: best.name, artist: (best.artists || []).map((a) => a.name).join(" / ") };
  } catch {
    return null;
  }
}

/**
 * Query up to three lyric providers. A high-confidence chorus from LRCLIB is
 * sufficient; otherwise we cross-check NetEase and QQ Music and keep the best.
 */
async function collectLyrics(title, artist, approxDuration) {
  let best = { lyrics: null, chorusLrc: null, lyricLines: [], rank: -1 };
  const consider = (candidate) => {
    if (!candidate) return;
    const lines = parseLrc(candidate.raw);
    const chorus = detectChorus(lines, candidate.duration || null);
    const rank = chorus
      ? (chorus.confidence === "high" ? 3 : 2) + (candidate.duration ? 0.1 : 0)
      : 0.05;
    if (rank > best.rank) {
      best = { lyrics: candidate, chorusLrc: chorus, lyricLines: lines, rank };
    }
  };

  consider(await lrclibLyrics(title, artist, approxDuration));
  if (best.rank < 3) consider(await neteaseLyrics(title, artist, approxDuration));
  if (best.rank < 3) consider(await qqLyrics(title, artist, approxDuration));
  return best;
}

/* ---------------- Orchestration ---------------- */

function readCache() {
  try {
    return JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
  } catch {
    return {};
  }
}
function writeCache(cache) {
  fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1));
}

async function researchOne(id, song, existing) {
  const [lang, title, artist] = song;
  const info = LANG[lang];
  const queryBase = `${title} ${artist}`.replace(/\//g, " ");
  const queries =
    lang === "英"
      ? [`${queryBase} lyrics`, `${queryBase} lyric video`, queryBase]
      : lang === "日"
        ? [`${queryBase} 歌詞`, `${queryBase} lyrics`, queryBase]
        : lang === "韓"
          ? [`${queryBase} lyrics 歌詞`, `${queryBase} lyrics`, queryBase]
          : [`${queryBase} 歌詞`, `${queryBase} lyrics`, `${queryBase} 動態歌詞`];

  // Collect candidates from up to 2 queries.
  const pool = new Map();
  for (const q of queries.slice(0, 2)) {
    try {
      const vids = await youtubeCandidates(q);
      for (const v of vids) if (!pool.has(v.videoId)) pool.set(v.videoId, v);
      if (pool.size >= 12) break;
    } catch {
      /* continue */
    }
    await sleep(350);
  }
  const all = [...pool.values()];

  // Rough duration from the most likely result is enough for lyric matching.
  const provisional = all
    .slice()
    .sort((a, b) => scoreCandidate(b, song, null) - scoreCandidate(a, song, null))[0];

  const { lyrics, chorusLrc, lyricLines } = await collectLyrics(
    title,
    artist,
    provisional?.duration
  );

  const ranked = all
    .map((v) => ({ ...v, score: scoreCandidate(v, song, lyrics?.duration) }))
    .filter((v) => v.score > -50)
    .sort((a, b) => b.score - a.score);

  // Try the best candidates until one is verified as embeddable and relevant.
  let chosen = null;
  let used = [];
  for (const cand of ranked.slice(0, 8)) {
    if (used.length >= 5) break;
    const meta = await oembed(cand.videoId);
    used.push({ videoId: cand.videoId, title: cand.title, channel: cand.channel, duration: cand.duration, score: Math.round(cand.score), embeddable: !!meta, oembedTitle: meta?.title });
    if (!meta) continue;
    const check = norm(`${meta.title} ${cand.channel}`);
    const titleOk = norm(title).length < 3 ? true : check.includes(norm(title)) || norm(meta.title).includes(norm(title));
    const artistOk = check.includes(norm(artist.split("/")[0]));
    if (!titleOk && !artistOk && !LYRIC_WORDS.some((w) => cand.title.toLowerCase().includes(w))) continue;
    chosen = { ...cand, oembedTitle: meta.title, channel: meta.author_name || cand.channel };
    break;
  }

  // Fallback: use any of the verified candidates even if relevance checks were strict.
  if (!chosen && used.length) {
    const fallback = used.find((u) => u.embeddable);
    if (fallback) chosen = { ...fallback, oembedTitle: fallback.oembedTitle, channel: fallback.channel };
  }

  if (!chosen) {
    return { id, lang, title, artist, error: "no_verified_video", candidates: used, query: queries[0] };
  }

  // Map lyric timeline onto the chosen video (music videos can add an intro).
  const lrcDuration = lyrics?.duration || null;
  let ratio = 1;
  if (lrcDuration && chosen.duration && lrcDuration > 60 && chosen.duration > 60) {
    ratio = chosen.duration / lrcDuration;
    if (ratio < 0.82 || ratio > 1.25) ratio = 1;
  }

  let chorusTime;
  let previewTime;
  let timingSource;
  let confidence;
  const dur = chosen.duration;
  if (chorusLrc) {
    chorusTime = Math.round(chorusLrc.time * ratio);
    // preview starts at the last lyric line before the chorus / late verse
    const target = chorusLrc.time - 20;
    const prior = lyricLines.filter((l) => l.t <= target && l.t >= 6).at(-1);
    previewTime = Math.round((prior ? Math.max(prior.t, target - 4) : Math.max(chorusLrc.time - 20, 8)) * ratio);
    timingSource = `${lyrics.api}-synced-lyrics`;
    confidence = chorusLrc.confidence;
  } else {
    // Structural fallback from track duration: first chorus typically lands at 28-34%.
    chorusTime = Math.round(dur * 0.31);
    previewTime = Math.round(dur * 0.14);
    timingSource = "structure-estimate";
    confidence = "estimated";
  }
  if (chorusTime <= previewTime) chorusTime = previewTime + 18;
  if (chorusTime >= dur - 12) chorusTime = Math.max(20, dur - 35);
  if (previewTime < 5) previewTime = Math.max(5, chorusTime - 24);

  return {
    id,
    title,
    artist,
    language: info.english,
    languageLabel: info.label,
    languageCode: lang,
    genre: info.tag,
    youtubeVideoId: chosen.videoId,
    youtubeUrl: `https://www.youtube.com/watch?v=${chosen.videoId}`,
    previewStartTime: previewTime,
    chorusStartTime: chorusTime,
    status: "verified",
    duration: dur,
    videoTitle: chosen.oembedTitle || chosen.title,
    channel: chosen.channel,
    timingSource,
    confidence,
    lyricsApi: lyrics?.api || null,
    lyricsMatched: lyrics ? `${lyrics.matched} — ${lyrics.artist}` : null,
    candidateCount: all.length,
    candidates: used.slice(0, 3),
  };
}

/**
 * Recompute only the lyric timings for already verified videos. Video IDs and
 * candidate lists are preserved, so this is safe to run after improving the
 * chorus detector.
 */
async function retimeOne(c) {
  const { lyrics, chorusLrc, lyricLines } = await collectLyrics(
    c.title,
    c.artist,
    c.duration
  );
  const lrcDuration = lyrics?.duration || null;
  let ratio = 1;
  if (lrcDuration && c.duration && lrcDuration > 60 && c.duration > 60) {
    ratio = c.duration / lrcDuration;
    if (ratio < 0.82 || ratio > 1.25) ratio = 1;
  }
  let previewStartTime;
  let chorusStartTime;
  let timingSource;
  let confidence;
  if (chorusLrc) {
    chorusStartTime = Math.round(chorusLrc.time * ratio);
    const target = chorusLrc.time - 20;
    const prior = lyricLines.filter((l) => l.t <= target && l.t >= 6).at(-1);
    previewStartTime = Math.round(
      (prior ? Math.max(prior.t, target - 4) : Math.max(chorusLrc.time - 20, 8)) * ratio
    );
    timingSource = `${lyrics.api}-synced-lyrics`;
    confidence = chorusLrc.confidence;
  } else {
    chorusStartTime = Math.round(c.duration * 0.31);
    previewStartTime = Math.round(c.duration * 0.14);
    timingSource = "structure-estimate";
    confidence = "estimated";
  }
  if (chorusStartTime <= previewStartTime) chorusStartTime = previewStartTime + 18;
  if (chorusStartTime >= c.duration - 12) chorusStartTime = Math.max(20, c.duration - 35);
  if (previewStartTime < 5) previewStartTime = Math.max(5, chorusStartTime - 24);
  return {
    ...c,
    previewStartTime,
    chorusStartTime,
    timingSource,
    confidence,
    lyricsApi: lyrics?.api || null,
    lyricsMatched: lyrics ? `${lyrics.matched} — ${lyrics.artist}` : null,
    retimedAt: new Date().toISOString(),
  };
}

async function retimeWorker(queue, cache, onDone) {
  const next = () => (queue.length ? queue.shift() : null);
  const runners = Array.from({ length: 4 }, async () => {
    while (true) {
      const item = next();
      if (!item) break;
      try {
        cache[item.id] = await retimeOne(item.song);
        writeCache(cache);
        onDone(cache[item.id]);
      } catch (err) {
        onDone({ ...item.song, id: item.id, error: String(err) });
      }
      await sleep(120);
    }
  });
  await Promise.all(runners);
}

async function worker(queue, cache, onDone) {
  const next = () => (queue.length ? queue.shift() : null);
  const runners = Array.from({ length: 3 }, async () => {
    while (true) {
      const item = next();
      if (!item) break;
      try {
        const result = await researchOne(item.id, item.song, cache[item.id]);
        cache[item.id] = result;
        writeCache(cache);
        onDone(result);
      } catch (err) {
        cache[item.id] = {
          id: item.id,
          lang: item.song[0],
          title: item.song[1],
          artist: item.song[2],
          error: String(err),
        };
        writeCache(cache);
        onDone(cache[item.id]);
      }
    }
  });
  await Promise.all(runners);
}

function buildOutput(cache) {
  let overrides = {};
  try {
    overrides = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/manual-overrides.json"), "utf8"));
  } catch {
    overrides = {};
  }
  const songs = [];
  const report = [];
  for (let i = 0; i < SONGS.length; i++) {
    const id = i + 1;
    const c = cache[id];
    if (!c) continue;
    if (c.error) {
      report.push({ id, title: SONGS[i][1], artist: SONGS[i][2], error: c.error, candidates: c.candidates || [] });
      continue;
    }
    const { lang, candidates, ...rest } = c;
    const override = overrides[String(id)];
    songs.push({
      ...rest,
      candidates: candidates || [],
      ...(override || {}),
      ...(override ? { manualReview: true } : {}),
      id,
    });
    report.push({ id, lang, title: c.title, artist: c.artist, videoId: c.youtubeVideoId, videoTitle: c.videoTitle, channel: c.channel, timingSource: c.timingSource, confidence: c.confidence, chorusStartTime: c.chorusStartTime, previewStartTime: c.previewStartTime, duration: c.duration, lyricsMatched: c.lyricsMatched, candidateCount: c.candidateCount, candidates });
  }
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(songs, null, 2));
  fs.writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));
  return { songs, report };
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const from = Number(args.find((a) => a.startsWith("--from="))?.split("=")[1] || 1);
  const to = Number(args.find((a) => a.startsWith("--to="))?.split("=")[1] || SONGS.length);
  const retryEstimated = args.includes("--retry-estimated");
  const retime = args.includes("--retime");
  const cache = force ? {} : readCache();
  const queue = [];

  if (retime) {
    const retimeQueue = [];
    for (let i = Math.max(1, from); i <= to; i++) {
      const cached = cache[i];
      if (!cached || cached.error) continue;
      if (retryEstimated && cached.confidence !== "estimated") continue;
      retimeQueue.push({ id: i, song: cached });
    }
    console.log(`Re-timing ${retimeQueue.length} verified videos (keeping existing video IDs)…`);
    let done = 0;
    await retimeWorker(retimeQueue, cache, (song) => {
      done++;
      console.log(
        `[${done}/${retimeQueue.length}] #${song.id} ${song.title} — chorus ${song.chorusStartTime}s ${song.timingSource}/${song.confidence}`
      );
    });
    buildOutput(cache);
    const all = Object.values(cache).filter((song) => !song.error);
    const estimated = all.filter((song) => song.confidence === "estimated").length;
    console.log(`\nRe-timed ${all.length} songs. estimated=${estimated}`);
    return;
  }
  for (let i = Math.max(1, from); i <= to; i++) {
    const id = i;
    const cached = cache[id];
    const needsWork =
      !cached ||
      cached.error === "no_verified_video" ||
      (retryEstimated && cached.confidence === "estimated");
    if (needsWork) queue.push({ id, song: SONGS[i - 1] });
  }
  console.log(`Processing ${queue.length} songs (${from}-${to}) with 4 workers...`);
  let done = 0;
  await worker(queue, cache, (r) => {
    done++;
    const label = r.error ? `ERROR ${r.error}` : `OK ${r.youtubeVideoId} ${r.chorusStartTime}s ${r.timingSource}`;
    console.log(`[${done}/${queue.length}] #${r.id} ${r.title} — ${label}`);
  });
  const { songs, report } = buildOutput(cache);
  const errors = report.filter((r) => r.error);
  const estimated = songs.filter((s) => s.confidence === "estimated").length;
  const high = songs.filter((s) => s.confidence === "high").length;
  console.log(`\nBuilt ${songs.length}/${SONGS.length} songs. high=${high} estimated=${estimated} errors=${errors.length}`);
  if (errors.length) console.log("Errors:", errors.map((e) => `#${e.id} ${e.title}: ${e.error}`).join("\n"));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
