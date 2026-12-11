# Song Party 唱猜派對

一個為班級派對設計的 **47 首歌曲盲聽猜歌網站**。主持人用電腦連接投影與教室喇叭，全班一起聽歌、舉手搶答；答案揭曉後由主持人把分數寫在黑板上。沒有後端、不需要登入，也不需要玩家拿手機。

畫面用 **18px CSS blur** 蓋住 YouTube 播放器（音訊照常播放）。主持人按下「揭曉答案」後，播放器會跳到副歌並解除模糊，顯示歌名與歌手；按「下一首」繼續。遊戲提供 10／20 題班級派對，以及 **全曲庫挑戰（預設 47 首）**。歌曲資料庫可勾選「不出題」，被排除的歌曲不會加入任何新遊戲。標準派對模式不做個人評分或網站計分，避免與黑板分數混淆；遊戲畫面支援全螢幕投影。

---

## 快速開始

需求：Node.js 20+，以及能連線 YouTube 的網路。

```bash
npm install
npm run dev       # 本機開發，終端機會顯示 Vite 網址
npm run build     # production build，輸出 dist/
npm run preview   # 預覽 production build
```

`npm run build` 使用 `vite-plugin-singlefile`，會把所有 CSS/JS（含 47 首資料）內嵌成單一 `dist/index.html`。直接把這個檔案放到任何靜態伺服器即可；YouTube IFrame API 與 Google Fonts 仍需要網路。

### 操作

- 首頁選擇語言、回合長度（10 題／20 題／全曲庫挑戰）與倒數（20／30／45 秒或無限）；全曲庫預設收錄的 47 首。
- 到歌曲資料庫勾選每首歌旁的「不出題」，可排除不適合班級播放的歌曲；勾選狀態存在這台電腦。
- 盲聽後由主持人按「揭曉答案」（快捷鍵 `R`）跳到副歌；倒數結束也會自動揭曉。
- **班級派對（10／20 題）**：全班舉手搶答，主持人依現場規則把分數寫在黑板上；網站不要求自我評分、不顯示個人得分。
- **全曲庫挑戰**：不計分，只記完成度；可隨時「結束並結算」。
- 按「下一首」（快捷鍵 `N`／`Enter`）繼續；遊戲中可切換全螢幕投影，按 `Esc` 離開全螢幕。最後一題會進入結算頁。
- 歌曲抽選紀錄、設定與影片替換存在這台電腦的 **LocalStorage**；班級分數由主持人記在黑板，不上傳也不存入網站。

### 主持人揭曉前核對（不用後端資料庫）

每次開局的抽歌順序都是隨機的，所以核對單不能用固定歌單——系統會在開局當下把「實際抽到的順序」自動記下來，產生一份主持人專用的核對單。主持人有四種方式核對，全部不需要後端、不需要登入：

| 方式 | 怎麼做 | 適合情境 |
| --- | --- | --- |
| **主持人視窗**（推薦） | 遊戲畫面按「主持人視窗」，在同台電腦開第二個視窗放在主持人螢幕；投影畫面維持模糊。題號會用 `storage` 事件即時同步。 | 雙螢幕：投影 + 主持人螢幕 |
| **手機核對連結** | 遊戲畫面按「手機核對連結」複製，傳到手機開啟。順序編在 URL 的 `#host=party:17,4,26,...` 裡，歌單資料本來就打包在前端，手機不用連後端。 | 主持人只有一台投影電腦 + 手機 |
| **列印 / 下載核對單** | 核對單頁按「列印核對單」或「下載 .txt」，印出來帶進教室。 | 想要紙本、或教室網路不穩 |
| **按住偷看** | 遊戲畫面按住「按住偷看」按鈕（或按住鍵盤 `H`），鬆開即隱藏；不揭曉、不跳副歌、不記分。 | 臨時快速確認（⚠️ 投影畫面也會同步顯示，請勿在全班注視時使用） |

> ⚠️ 核對單就是答案清單，**絕對不要投影到全班螢幕**。手機連結是靜態順序（沒有後端，所以不會即時同步），請依題號自行對照；同台電腦的第二個視窗才會即時同步題號。

### 計分

- 班級派對模式不由網站計分；主持人依班級規則在黑板記分。
- 全曲庫挑戰不計分，結算頁顯示完成度、覆蓋語言與聽過曲長。
- 過往版本的個人自我評分與計分流程不再用於一般 10／20 題派對。
- 一般局不會重複抽同一首歌；所選語言全部抽完後，該語言進度會自動重置。全曲庫挑戰則忽略聽過紀錄、每次給完整歌單，每揭曉一首才記入 `playedIds`。

---

## 歌曲資料

- 歌單來源：`scripts/song-list.json`（順序、語言碼、歌名、歌手）；資料檔：`src/data/songs.json`
- 共 **47 首、47 個不重複的 YouTube Video ID**
- **ID #6：最後一班車 — PPlin**（依清單中的 ID 指定）
- 語言分布：中文 13、台語 1、英文 11、日文 11、韓文 11
- 每筆資料欄位（另有研究輔助欄位）：

```json
{
  "id": 1,
  "title": "一萬公里外的你",
  "artist": "Juice Boy",
  "language": "Mandarin",
  "languageLabel": "中文",
  "languageCode": "中",
  "genre": "C-POP",
  "youtubeVideoId": "TNz8jlk3VsE",
  "youtubeUrl": "https://www.youtube.com/watch?v=TNz8jlk3VsE",
  "previewStartTime": 61,
  "chorusStartTime": 85,
  "status": "verified",
  "duration": 254,
  "timingSource": "lrclib-synced-lyrics",
  "confidence": "high",
  "candidates": []
}
```

`previewStartTime` 是副歌前的一段歌詞／前奏時間，`chorusStartTime` 是副歌開始時間。時間以秒為單位；版本差異較大的歌曲會標示人工覆核。

### 副歌時間信心

| 信心 | 數量 | 判定方式 |
| --- | ---: | --- |
| `high` | 41 | 同步歌詞與已選影片的時間軸可直接比對 |
| `medium` | 6 | 結構定位、時間軸版本差異或人工覆核；建議實際播放確認 |
| `estimated` | 0 | 本批歌單沒有標為純曲式估算的資料 |

所有 47 首都保留影片、候選及時間軸來源欄位。播放器版本／時長與歌詞來源差異較大的歌曲標示為中信心，不應把歌詞來源時間當成已在每個裝置實際播放測試。

---

## 自動化研究流程

研究腳本：`scripts/research.mjs`  
輸出報告：`scripts/research-report.json`（每首的影片、頻道、候選、時間來源、歌詞比對結果）  
研究快取：`scripts/.research-cache.json`（可中斷後續跑）  
人工覆核：`scripts/manual-overrides.json`

### 流程

1. **搜尋真實影片**：針對每首「歌名 + 歌手 + 歌詞／lyrics」透過 YouTube InnerTube 搜尋取得 Video ID、標題、頻道、長度；若 JSON API 失敗，改用 YouTube 搜尋頁 HTML。
2. **擴充候選**：從多組查詢收集候選，平均每首比較約 19 個搜尋結果；全部結果都參與評分，最終選用與備用候選會逐一做嵌入驗證，並把實際驗證過的影片寫入報告。
3. **過濾錯誤版本**：排除 cover／翻唱、remix／混音、live／演唱會、reaction、純音樂、伴奏、karaoke、鋼琴／吉他／歌ってみた、鈴聲、slowed、短版、剪輯、1 hour 等；也排除長度異常與標題不相關的結果。仍以原唱、官方頻道、歌詞動畫為優先。
4. **嵌入驗證**：逐一到 YouTube oEmbed 端點確認影片存在並可被嵌入；失敗就換下一個候選。
5. **同步歌詞**：優先讀取 [LRCLIB](https://lrclib.net/) 逐行時間軸，沒有可用資料時依序改用網易雲音樂與 QQ 音樂歌詞 API。會過濾製作名單與純文字（沒有 `[mm:ss]` 時間戳）的假同步資料，並比對標題、歌手、長度，避免同名不同歌的歌詞。
6. **偵測副歌**：在歌詞中尋找重複出現的 2–8 行段落，依「出現次數 × 40 + 段落長度 + 位置」評分，最高分段落第一次出現的時間即副歌；若只有單行重複，取得其第一次出現時間。前奏時間取副歌前的一段實際歌詞行。
7. **映射到影片**：依「YouTube 影片長度 ÷ 歌詞音源長度」等比例修正 MV 前奏造成的偏移。
8. **人工覆核**：自動結果若有明顯錯誤（抓錯歌、鋼琴翻奏、電視剪輯），寫入 `scripts/manual-overrides.json` 並重建。

### 重跑研究

需要網路。腳本會使用公開的 YouTube／LRCLIB／網易雲端點，不需要 API key。

```bash
# 分段執行（含進度快取，可重複執行）
node scripts/research.mjs --from=1 --to=15
node scripts/research.mjs --from=16 --to=30
node scripts/research.mjs --from=31 --to=47

# 只重跑被標記為 estimated 的歌曲（會重新搜尋影片）
node scripts/research.mjs --retry-estimated

# 保留已驗證影片，只重新抓歌詞並計算副歌時間
node scripts/research.mjs --retime
node scripts/research.mjs --retime --retry-estimated

# 不重新搜尋，只用快取重建 songs.json 並套用人工覆核
node scripts/research.mjs --from=1 --to=0

# 資料完整性驗證
node scripts/validate.mjs
```

目前資料檢查結果：**47 / 47 筆符合 `scripts/song-list.json`、47 個不重複 Video ID、0 項結構錯誤**。`node scripts/validate.mjs` 驗證歌單順序、語言碼、歌名、歌手、必填欄位、時間範圍與 ID 唯一性；它不會即時呼叫 YouTube，因此不把結構驗證描述成每個影片都經本機播放測試。時間軸來源與人工覆核理由記錄在 `scripts/research-report.json`、`scripts/manual-overrides.json`。

### 人工覆核的 6 首

| # | 歌曲 | 原因與處理 |
| ---: | --- | --- |
| 4 | 晴天 / 周杰倫 | 沿用人工核對的同步歌詞段落，副歌「從前從前有個人愛你很久」從 1:52 開始。 |
| 26 | 祝福 / YOASOBI | 同步歌詞沒有完全相同的重複段落；依 A 段／B 段／副歌結構定位，副歌從 2:14 開始。 |
| 27 | アイドル (Idol) / YOASOBI | 依 LRCLIB 同步歌詞，採首段副歌約 0:55、預聽約 0:35；副歌段落非完全重複，標為中信心。 |
| 31 | 紅蓮華 / LiSA | LRCLIB 長版條目有約 59 秒偏移，與所選官方 MUSIC CLIP 不同；按剪輯段落定位首副歌約 1:04，標為中信心。 |
| 32 | 炎 / LiSA | 同步歌詞音源與官方 MUSIC CLIP 時長不同；按影片／音源長度比例映射首段副歌，標為中信心。 |
| 43 | Bad / ATEEZ | LRCLIB 條目長 2:36、所選 MV 約 3:45，差異超出安全比例；採同步歌詞首副歌約 0:38，標為中信心，建議實際播放覆核。 |

---

## 遊戲與介面

- **首頁**：班級派對設定、47 首歌統計、玩法說明與專輯縮圖拼貼。
- **遊戲畫面**：適合投影的大字題號與倒數、18px blur、揭曉／下一首、全螢幕投影、音量與鍵盤快捷鍵；主持人可在揭曉前用「按住偷看（H）」或主持人核對單核對答案。
- **主持人核對單**：依本局實際抽選順序自動產生，可開主持人視窗（即時同步）、手機連結（URL hash）、列印或下載文字檔；不用後端資料庫，請勿投影。
- **結算畫面**：派對模式顯示已揭曉題數與歌單；不呈現個人正確率或網站分數。
- **歌曲資料庫**：搜尋 47 首歌、語言／信心篩選、勾選歌曲是否參與遊戲、影片與頻道、副歌時間、時間軸來源、YouTube 外連與本機替換影片。
- **研究說明**：從首頁導覽開啟，說明資料來源、過濾規則、信心分布與限制。

### 影片無法播放怎麼辦？

YouTube 的嵌入授權由權利人與地區決定，日後可能變更。網站已做兩層處理：

1. 播放器顯示錯誤代碼與「在 YouTube 開啟」按鈕；主持人可重試或前往下一題。
2. 到「歌曲資料庫」點該首歌的鉛筆圖示，貼上另一個 YouTube 網址或 11 位 Video ID，即可在**這台裝置**替換。替換存於 `localStorage`，不會改動專案原始資料。

### LocalStorage key

| Key | 內容 |
| --- | --- |
| `songparty.settings.v1` | 語言、回合、倒數、音量 |
| `songparty.progress.v2` | 新歌單的抽歌紀錄與已完成局數；舊歌單的 ID 索引紀錄不沿用 |
| `songparty.video-overrides.v2` | 本機替換的 YouTube Video ID（對應新歌單 ID） |
| `songparty.excluded-songs.v2` | 已勾選「不出題」的歌曲 ID；不加入一般回合或全曲庫挑戰 |
| `songparty.host-sheet.v1` | 主持人核對單：本局實際抽選順序、目前題號、已揭曉清單（同台電腦第二個視窗即時同步） |

更換歌單後，抽歌紀錄、排除清單及本機影片替換改用 v2 key，避免舊歌曲清單的 ID 被套用到不同歌曲；遊戲設定仍沿用原 key。

---

## 專案結構

```text
src/
├── App.tsx                  # 頁面切換、派對進度與本機設定
├── components/
│   ├── HomeScreen.tsx       # 派對首頁與設定
│   ├── GameScreen.tsx       # 模糊播放、倒數、揭曉／下一首與全螢幕投影、主持人偷看
│   ├── YouTubeStage.tsx     # YouTube IFrame Player API 封裝
│   ├── ResultsScreen.tsx    # 結算
│   ├── LibraryScreen.tsx    # 歌曲資料庫與影片替換
│   ├── HostSheetScreen.tsx  # 主持人核對單（本局實際順序，不用後端）
│   └── ResearchModal.tsx    # 研究方法與資料來源
├── data/songs.json          # 47 首交付資料
├── lib/
│   ├── store.ts             # 資料型別、抽歌、LocalStorage
│   ├── hostSheet.ts         # 主持人核對單：本局順序、URL hash、列印文字
│   └── youtube.ts           # IFrame API loader
├── index.css                # 視覺主題、字型、動畫
└── types.ts
scripts/
├── song-list.json           # 使用者指定的 47 首歌單與語言碼
├── research.mjs             # 批次研究（快取、搜尋、歌詞、副歌）
├── manual-overrides.json    # 人工覆核
├── research-report.json     # 研究報告（每首候選與來源）
└── validate.mjs             # 歌單與資料驗證
```

## 技術

React 19、TypeScript、Vite 7、Tailwind CSS 4、Framer Motion、YouTube IFrame Player API、LocalStorage、lucide-react。

## 已知限制

- 副歌時間來自公開同步歌詞與曲式規則，**不是**官方標記；同一首歌的不同上傳版本（MV、歌詞版、現場版）時間可能不同。專案已盡量選擇長度接近錄音室版本的歌詞影片，並以比例映射降低偏差。
- 少數歌曲的自動副歌判定可能落在 pre-chorus；資料庫已透明標示信心與來源，且所有時間都可直接編輯。
- YouTube 區域限制、版權封鎖或學校／公司網路政策可能阻止播放；網站提供外連與本機替換。
- 本專案不是 YouTube 官方產品，不提供影片下載。所有影片與歌詞版權屬原權利人。

## 驗證指令

```bash
npx tsc --noEmit     # TypeScript
node scripts/validate.mjs
npm run build
```

三個指令皆已通過。
