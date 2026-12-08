# 腎臟生理互動講義（B12 生理 vol.15）

林水龍老師 Kidney 第 2–4 堂的互動講義：章節內容、自繪示意圖、共筆原圖、每段檢核題、段落與題目標記。

## 使用

直接用瀏覽器開啟 `index.html`，不需要安裝或建置。

- 作答紀錄、標記、字體大小存在瀏覽器的 localStorage（只在這台電腦、這個瀏覽器）。
- 放到 GitHub Pages：repo → Settings → Pages → Source 選 `main` 分支根目錄。

## 檢查

```
pip install playwright && playwright install chromium
python tests/check.py
```

輸出 JS 錯誤、圖片載入失敗、題目與圖片數量，截圖存到 `tests/out/`。
