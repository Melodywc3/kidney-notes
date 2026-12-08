# CLAUDE.md

個人讀書用的腎臟生理互動講義。純靜態網頁，無建置步驟，用瀏覽器直接開 `index.html`。

## 檔案

| 路徑 | 內容 |
| --- | --- |
| `index.html` | 頁首、目錄容器、13 個章節（`<section class="sec" id="s0"…"s12">`）的內容與自繪 SVG |
| `css/style.css` | 全部樣式。顏色用 `:root` 的變數（`--pri` 深青、`--acc` 磚紅、`--m1/2/3` 標記色），亮暗主題用 `light-dark()` |
| `js/app.js` | 題目渲染與批改、標記、目錄、字體、共筆圖庫與放大檢視 |
| `data/questions.js` | 題庫 `window.QUESTIONS` |
| `data/figures.js` | 共筆圖清單 `window.FIGURES` |
| `assets/img/` | 圖（jpg）。共筆圖檔名 `<區塊 id>-<序號>.jpg`；網路文獻圖 `<區塊 id>-w<序號>.jpg`，`src` 寫 `Wikimedia Commons: 原檔名`，`cap` 末尾註明出處與授權 |
| `js/sim.js` | 第十二章（`#s12`）腎元溶質處理互動模型的計算與動畫；顏色用 `.simx` 上的 CSS 變數，支援亮暗主題 |
| `tests/check.py` | Playwright 檢查與截圖 |

## 內容結構

- 每個章節：`h2` → `.lead`（一段結論）→ 多個 `.blk.mk` 區塊 → `<div class="quiz" data-sec="sN">`（題目由 JS 填入）。
- 每個 `.blk` 必須有 `data-mk`（唯一 id，例：`s5-b`）與 `data-title`（標記清單顯示的名稱）。
- 重點標示：`<dfn>`（第一次出現的名詞，深青粗體）、`.note`（考點，磚紅）、`.clin`（臨床，深青）、`.k`（行內強調）、★ / ★★。
- 新增章節時，`id` 用 `sN`，`data-t` 為目錄顯示的短名稱；目錄自動產生。

## 題目格式（data/questions.js）

共同欄位：`id`（唯一，格式 `sN-序號`）、`sec`（所屬章節 id）、`type`、`src`（`自訂`／`國考型`／`Zuvio`／`考古（B12 期末）`／`考古改寫（B08 期末）`）、`q`（題幹）、`exp`（解析）。選填 `lv: '進階'`：考古題與綜合題，畫面多顯示一個「進階」標籤；題目用到的觀念必須先在該章內文解釋過。

| type | 額外欄位 |
| --- | --- |
| `mc` 單選 | `opts: [...]`、`ans: 索引` |
| `mm` 多選 | `opts`、`ans: [索引...]`（全對才算對） |
| `tf` 是非 | `ans: true/false` |
| `fill` 填空 | `ans: ['可接受答案', ...]`（比對時忽略大小寫、空白、連字號、括號） |
| `num` 計算 | `ans: 數字`、`tol: 容許誤差`、`unit` |
| `order` 排序 | `items: [依正確順序]`（畫面會打亂） |
| `match` 配對 | `pairs: [[左, 右], ...]` |
| `flash` 回想卡 | `ans: '答案文字'`（自評，不計入答對數） |

「考古改寫」是依校內期末考題改寫選項的題目（原題多數沒有官方答案，答案由解析推導）。「國考型」是依醫師國考常考點改寫的題目，不是歷屆原題；若加入歷屆原題，`src` 寫成 `國考 年份-次別`，並確認官方答案。

## 共筆圖（data/figures.js）

`{"blk": "s5-a", "file": "assets/img/s5-a-1.jpg", "cap": "說明", "src": "原 docx 檔名"}`。`blk` 對應 `.blk` 的 `data-mk`，圖會出現在該區塊底部的圖庫。新增圖：放進 `assets/img/`（寬度 ≤ 1400px，jpg），再加一筆。

## 不可破壞的規則

- **不要改已存在的 `data-mk` 與題目 `id`**：localStorage 的標記（`kmarks`）與作答紀錄（`kq`）用它們當 key，改了舊資料會對不上。要改名就同時寫遷移程式。
- localStorage 存取一律包 try/catch（`LS` 物件已處理）。
- 動態插入的文字一律經過 `esc()` 或 `textContent`。
- `js/app.js` 末尾的 `claude.use('db')` 區段只在 Claude artifact 環境生效（跨裝置同步標記），其他環境會自動略過，不要刪。

## 文字風格

- 白話、直接陳述；不用比喻、擬人或修辭（例如不要寫「打開水的門」「看激素臉色」）。
- 先寫結論，再寫機制；數字附單位。
- 專有名詞保留英文（NKCC2、TTKG），第一次出現附中文。

## 改完之後

執行 `python tests/check.py`，必須顯示錯誤 0、載入失敗 0，並看 `tests/out/` 的截圖確認版面。

部署後若改了 css/js/data，把 `index.html` 裡各檔案連結的 `?v=` 改成新的時間戳（例：`?v=202612090149`），否則瀏覽器可能沿用舊檔最多 10 分鐘。

## 給初學者的寫法

這份講義是給沒學過的人先修用。新觀念一律先用文字敘述串起來、解釋原因；表格只能放在文字之後當「整理」（`<p class="sumh">整理</p>`），不能當第一次說明。
