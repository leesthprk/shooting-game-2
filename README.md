# 腐朽迴廊：1999 (3D)

結合經典第一代《DOOM》射擊節奏與《Cry of Fear》（GoldSrc 風格）真 3D 渲染模式的網頁恐怖射擊遊戲。

## 特色
- **真 3D 復古渲染**：使用 Three.js 搭配 `NearestFilter` 低解析度點陣貼圖、暗黃綠色指數迷霧（`FogExp2`）與 CRT 掃描線濾鏡。
- **心理恐怖氛圍**：整合《Silent Hill》靜電收音機距離警報、《惡靈古堡》心電圖（ECG）HUD 與動態閃爍手電筒。
- **實時合成音效**：透過 Web Audio API 即時產生工業低頻底噪、收音機雜訊、槍聲、換彈與受擊音效。

## 操作方式
- **W / A / S / D**：移動
- **滑鼠**：自由轉向（點擊畫面鎖定游標）
- **左鍵 / 空白鍵**：射擊
- **R**：裝填子彈
- **F**：開關手電筒
- **Shift**：奔跑

## 上傳至 GitHub 並開啟 GitHub Pages
1. 在 GitHub 建立一個新的 Repository（例如 `dead-ward-3d`）。
2. 解壓縮此檔案後，將資料夾內的**所有檔案**（`index.html`、`css/`、`js/`、`README.md`）上傳到該 Repository 的根目錄。
3. 前往 Repository 的 **Settings → Pages**。
4. 在 **Branch** 選擇 `main`（資料夾選擇 `/ (root)`）並點擊 **Save**。
5. 等待約 1 分鐘後，即可透過 GitHub 提供的網址直接線上遊玩！
