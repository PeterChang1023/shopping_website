# 日本購物圖鑑 & 赴日採購路線規劃

行動版優先的繁體中文日本購物圖鑑，依商品種類分頁（美妝、伴手禮…）：挑色號／口味／規格、JPY⇄TWD 雙幣換算、建立跨分頁共用的「日本必買清單」，並一鍵產生 Google Maps 多站步行路線。

- React 18 + TypeScript + Vite + Tailwind CSS + lucide-react
- 純靜態，資料在 `public/data/`（`categories.json` ＋ 各分頁 JSON），使用者狀態（清單、匯率、起點）存在 `localStorage`
- 推送到 `main` 後由 GitHub Actions 自動部署到 GitHub Pages

## 本地開發

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # TypeScript 檢查 + 打包到 dist/
```

## 部署到 GitHub Pages

1. 建立 GitHub repo 並推送 `main` 分支。
2. Repo → **Settings → Pages → Build and deployment → Source** 選 **GitHub Actions**。
3. 之後每次 push 到 `main` 都會自動執行 `.github/workflows/deploy.yml`。

`vite.config.ts` 會在 CI 讀取 `GITHUB_REPOSITORY` 自動把 `base` 設為 `/<repo>/`；程式中所有 `public/` 資源都透過 `asset()`（`src/lib/utils.ts`）加上 `import.meta.env.BASE_URL` 前綴，所以部署在子路徑也不會破圖。

## 資料與分頁

```
public/data/categories.json   分頁設定（名稱、圖示、主要分類欄位、品項叫法…）
public/data/beauty.json       美妝：主要分類＝品項類型（type），次要＝品牌
public/data/souvenir.json     伴手禮：主要分類＝地區（regions），次要＝類型、品牌
```

- **新增分頁**：在 `categories.json` 加一筆並建立對應的 JSON 檔；`icon` 可用 `src/lib/icons.ts` 中的名稱。
- **新增商品**：加到對應分頁的 JSON（欄位見 `src/types.ts`）。`id` 需全站唯一。
- 品項（shades）可有自己的 `priceJpyTaxIn`（例如伴手禮 5 入／8 入不同價），未稅價可省略，會依商品本身的稅率比例換算（食品 8%、一般 10%）。
- `tags` 會顯示在卡片上（限定、需冷藏、個別包裝…）；`specs` 顯示在詳情彈窗（販售期間、購買須知…）。
- 封面為情境照時設 `"seriesImageFit": "cover"`，卡片會滿版裁切。

## 新增商品：「爬蟲抓日文 ➔ Claude 翻繁中」流程

不需要任何翻譯 API Key。

### 1. 執行爬蟲（在你自己的電腦上）

```bash
# CANMAKE 任一商品頁；第二個參數是商品 id（可省略，預設 canmake-<網址最後一段>）
node scripts/scrape-canmake.mjs https://www.canmake.com/item/detail/nail-oil/ canmake-nail-oil
```

- 解析頁面內嵌的 `colorGroups` 資料取得所有品項（色號／香味）、日文名稱與說明。
- 圖片帶 `User-Agent` 與 `Referer: https://www.canmake.com/` 下載到 `public/images/products/<id>/`：
  - `main.*` 系列主圖（第 1 個品項的商品照）
  - `variant-N.*` 各品項商品圖、`variant-N-2.*` 品項其他角度
  - `swatch-N.*` 各品項色票／縮圖、`detail-N.*` 官網共用細節圖
- 原始日文資料合併寫入 `scripts/raw-scraped.json`（同 id 覆蓋）。

> 若在有 proxy 的環境（例如 Claude 的沙盒）執行，Node 需要加 `NODE_USE_ENV_PROXY=1`；一般在自己電腦上直接執行即可。

### 2. 請 Claude 翻譯並合併

在 Claude（Claude Code / Cowork）中說：

> 讀取 `scripts/raw-scraped.json` 中的 `<id>`，翻成台灣繁體中文美妝用語，合併進對應分頁的 JSON（例如 `public/data/beauty.json`）。

翻譯規則：
- `name`／`category`／`description`／品項 `name`、`shortName`、`note` 使用自然的台灣美妝用語（ネイルオイル → 指緣油、リップ → 唇彩、チーク → 頰彩）。
- 保留 `jpName`（日文原名），方便在藥妝店對照包裝或出示給店員。
- 補上 `stores`（販售通路）與 `swatchHex`（沒有色票圖時的備援色）。
- 圖片欄位只放相對路徑（如 `images/products/<id>/variant-1.jpg`），不要以 `/` 開頭。

### Brulee Merize（伴手禮）

```bash
node scripts/scrape-bruleemerize.mjs
```

首頁即包含全部商品：每個系列的「入數／價格」視為品項。原圖存到 `.cache/`（不上線），網站使用 `sharp` 壓縮後的 WebP（封面為置中裁切的正方形情境照）。被官網註解掉（已下架）的商品不會被抓取。

### 岡田謹製 あんバタ屋／茶織屋（伴手禮）

```bash
node scripts/scrape-okada.mjs            # 兩個都抓
node scripts/scrape-okada.mjs anbataya   # 只抓 anbataya.jp
node scripts/scrape-okada.mjs chaoriya   # 只抓 chaoriya.jp
```

商品名稱是圖片，取自 `<img alt>`（alt 誤植成網址時改用包裝圖 alt）。各商品的限定門市、販售時間寫在 notes，翻譯時對應到 `stores`／`specs`。

### 色票代表色

```bash
node scripts/swatch-hex.mjs public/images/products/<id>/swatch-*.webp
```

由色票圖中央取平均色，填入 `swatchHex`（圖片載入失敗時的備用色）。

### 3. 其他品牌

複製 `scripts/scrape-canmake.mjs`，沿用 `scripts/scraper-utils.mjs` 的 `fetchHtml`／`downloadImage`／`saveRaw`，改寫解析部分即可。

## 資料結構

見 `src/types.ts`。若設 `sample: true`，卡片上會標示「範例」（示意資料用）。

## 注意

- `node_modules` 若是在別的作業系統安裝的（例如 Claude 的沙盒是 Linux），在 Mac 上第一次執行前請先 `rm -rf node_modules && npm install`。

- 商品圖片與文字版權屬各品牌所有；公開部署前請自行評估使用範圍。
- 免稅門檻顯示以「同一店家未稅滿 ¥5,000」估算，實際規定以店家與日本現行制度為準。
