# Song Party 唱猜派對

一個為班級派對設計的 **152 首歌曲盲聽猜歌網站**。主持人用電腦連接投影與教室喇叭，全班一起聽歌、舉手搶答；答案揭曉後由主持人把分數寫在黑板上。沒有後端、不需要登入，也不需要玩家拿手機。

畫面用 **18px CSS blur** 蓋住 YouTube 播放器（音訊照常播放）。主持人按下「揭曉答案」後，播放器會跳到副歌並解除模糊，顯示歌名與歌手；按「下一首」繼續。遊戲提供 10／20 題班級派對，以及 **全曲庫挑戰（預設 152 首）**。歌曲資料庫可勾選「不出題」，被排除的歌曲不會加入任何新遊戲。標準派對模式不做個人評分或網站計分，避免與黑板分數混淆；遊戲畫面支援全螢幕投影。

---

## 快速開始

需求：Node.js 20+，以及能連線 YouTube 的網路。

```bash
npm install
npm run dev       # 本機開發，終端機會顯示 Vite 網址
npm run build     # production build，輸出 dist/
npm run preview   # 預覽 production build
```

`npm run build` 使用 `vite-plugin-singlefile`，會把所有 CSS/JS（含 152 首資料）內嵌成單一 `dist/index.html`。直接把這個檔案放到任何靜態伺服器即可；YouTube IFrame API 與 Google Fonts 仍需要網路。

### 操作

- 首頁選擇語言、回合長度（10 題／20 題／全曲庫挑戰）與倒數（20／30／45 秒或無限）；全曲庫預設 152 首。
- 到歌曲資料庫勾選每首歌旁的「不出題」，可排除不適合班級播放的歌曲；勾選狀態存在這台電腦。
- 盲聽後由主持人按「揭曉答案」（快捷鍵 `R`）跳到副歌；倒數結束也會自動揭曉。
- **班級派對（10／20 題）**：全班舉手搶答，主持人依現場規則把分數寫在黑板上；網站不要求自我評分、不顯示個人得分。
- **全曲庫挑戰**：不計分，只記完成度；可隨時「結束並結算」。
- 按「下一首」（快捷鍵 `N`／`Enter`）繼續；遊戲中可切換全螢幕投影，按 `Esc` 離開全螢幕。最後一題會進入結算頁。
- 歌曲抽選紀錄、設定與影片替換存在這台電腦的 **LocalStorage**；班級分數由主持人記在黑板，不上傳也不存入網站。

### 計分

- 班級派對模式不由網站計分；主持人依班級規則在黑板記分。
- 全曲庫挑戰不計分，結算頁顯示完成度、覆蓋語言與聽過曲長。
- 過往版本的個人自我評分與計分流程不再用於一般 10／20 題派對。
- 一般局不會重複抽同一首歌；所選語言全部抽完後，該語言進度會自動重置。全曲庫挑戰則忽略聽過紀錄、每次給完整歌單，每揭曉一首才記入 `playedIds`。

---

## 歌曲資料

- 資料檔：`src/data/songs.json`
- 共 **152 首、152 個不重複的真實 YouTube Video ID**
- 語言分布：中文 87、台語 2、英文 46、日文 14、韓文 3
- 每筆資料欄位（另有研究輔助欄位）：

```json
{
  "id": 1,
  "title": "牧羊座的浪漫",
  "artist": "C.Y",
  "language": "Mandarin",
  "languageLabel": "中文",
  "languageCode": "中",
  "youtubeVideoId": "xlDw1Bv4VtY",
  "youtubeUrl": "https://www.youtube.com/watch?v=xlDw1Bv4VtY",
  "previewStartTime": 11,
  "chorusStartTime": 31,
  "status": "verified",
  "duration": 181,
  "timingSource": "netease-synced-lyrics",
  "confidence": "high",
  "candidates": []
}
```

`previewStartTime` 是副歌前的一段歌詞／前奏時間，`chorusStartTime` 是演算法定位到的副歌開始。時間以秒為單位。

### 副歌時間信心

| 信心 | 數量 | 判定方式 |
| --- | ---: | --- |
| `high` | 143 | 同步歌詞中重複次數最多、歌詞量足夠的段落；取第一次出現位置 |
| `medium` | 6 | 單行重複／跨版本等比例映射／人工依同步歌詞段落定位 |
| `estimated` | 3 | 找不到正確歌手的同步歌詞，使用曲式比例估算並明確標記 |

3 首估算歌曲（皆可在資料庫看到「估算」標籤）：

`#8 明信片 / PPlin`、`#139 Echoes of Longing / Mitsukiyo`、`#144 May Cat / ナナツカゼ`。

> 這 3 首不是隨機亂數，而是依照歌曲總長套用「第一次副歌約落在 31%」的曲式規則；但沒有正確歌手的同步歌詞就無法保證精準，因此不標示為高信心。若你有更準確的時間，可直接修改 `songs.json`。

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
node scripts/research.mjs --from=1 --to=40
node scripts/research.mjs --from=41 --to=80
node scripts/research.mjs --from=81 --to=152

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

目前驗證結果：**152 / 152 筆、152 個不重複 Video ID、0 錯誤**。最後一次交付前，已再對全部 152 個 Video ID 逐一呼叫 YouTube oEmbed，**152/152 通過、0 失敗**。時間軸來源：LRCLIB 94 首、網易雲 47 首、QQ 音樂 7 首；其餘 4 首為曲式估算（其中 #142 已人工改為中信心）。

### 人工覆核的 6 首

| # | 歌曲 | 原因與處理 |
| ---: | --- | --- |
| 31 | 晴天 / 周杰倫 | 自動重複段落評分落在 pre-chorus；人工核對同步歌詞後，副歌「從前從前有個人愛你很久」改從 1:52 開始。 |
| 69 | 我想見你一面 / 韋德 WADE | 自動比對抓到同歌手另一首歌《語音鈴聲》；改用官方 MV，副歌以網易雲同步歌詞計算。 |
| 80 | 一半一半 / 黃子弘凡 | 歌單指定黃子弘凡演出，該曲公開版本多為節目演唱；改用含雙方掛名與歌詞字幕的版本，時間依同步歌詞映射。 |
| 107 | Let Me Know / Jiandro / Salako | 自動結果是 edit 版；改用歌手官方 Topic 音源，時間由同步歌詞版本換算。 |
| 142 | 祝福 / YOASOBI | 同步歌詞沒有完全相同的重複段落；人工依 A 段／B 段／副歌結構定位，副歌從 2:14 開始。 |
| 144 | May Cat / ナナツカゼ | 自動結果是鋼琴翻奏；改用藝術家官方影片，時間改標為估算。 |

---

## 遊戲與介面

- **首頁**：班級派對設定、152 首歌統計、玩法說明與專輯縮圖拼貼。
- **遊戲畫面**：適合投影的大字題號與倒數、18px blur、揭曉／下一首、全螢幕投影、音量與鍵盤快捷鍵。
- **結算畫面**：派對模式顯示已揭曉題數與歌單；不呈現個人正確率或網站分數。
- **歌曲資料庫**：搜尋 152 首歌、語言／信心篩選、勾選歌曲是否參與遊戲、影片與頻道、副歌時間、時間軸來源、YouTube 外連與本機替換影片。
- **研究說明**：從首頁導覽開啟，說明資料來源、過濾規則、信心分布與限制。

### 影片無法播放怎麼辦？

YouTube 的嵌入授權由權利人與地區決定，日後可能變更。網站已做兩層處理：

1. 播放器顯示錯誤代碼與「在 YouTube 開啟」按鈕；主持人可重試或前往下一題。
2. 到「歌曲資料庫」點該首歌的鉛筆圖示，貼上另一個 YouTube 網址或 11 位 Video ID，即可在**這台裝置**替換。替換存於 `localStorage`，不會改動專案原始資料。

### LocalStorage key

| Key | 內容 |
| --- | --- |
| `songparty.settings.v1` | 語言、回合、倒數、音量 |
| `songparty.progress.v1` | 抽歌紀錄與已完成局數；保留舊版分數欄位以相容既有瀏覽器資料 |
| `songparty.video-overrides.v1` | 本機替換的 YouTube Video ID |
| `songparty.excluded-songs.v1` | 已勾選「不出題」的歌曲 ID；不加入一般回合或全曲庫挑戰 |

---

## 專案結構

```text
src/
├── App.tsx                  # 頁面切換、派對進度與本機設定
├── components/
│   ├── HomeScreen.tsx       # 派對首頁與設定
│   ├── GameScreen.tsx       # 模糊播放、倒數、揭曉／下一首與全螢幕投影
│   ├── YouTubeStage.tsx     # YouTube IFrame Player API 封裝
│   ├── ResultsScreen.tsx    # 結算
│   ├── LibraryScreen.tsx    # 152 首資料庫與影片替換
│   └── ResearchModal.tsx    # 研究方法與資料來源
├── data/songs.json          # 152 首交付資料
├── lib/
│   ├── store.ts             # 資料型別、抽歌、LocalStorage
│   └── youtube.ts           # IFrame API loader
├── index.css                # 視覺主題、字型、動畫
└── types.ts
scripts/
├── research.mjs             # 批次研究（快取、搜尋、歌詞、副歌）
├── manual-overrides.json    # 人工覆核
├── research-report.json     # 研究報告（每首候選與來源）
└── validate.mjs             # 資料驗證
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
