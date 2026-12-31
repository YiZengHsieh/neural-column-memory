# 神經柱記憶互動體驗

看一次，就記住。彈一段旋律，由階層式位值神經柱（Hierarchical Place-Value Columns, HPVC）在瀏覽器裡即時記住、唱回來，並認出被弄亂的旋律。

Play a melody once and watch a hierarchical place-value column memory store it, recall it, and recognise distorted versions, live in the browser.

## 執行

網頁不需要編譯。在這個資料夾執行 `python3 -m http.server`，再用瀏覽器開啟 `http://localhost:8000`。需要連網載入 three.js 與字型。

## 檔案

| 檔案 | 內容 |
|---|---|
| `index.html` | 頁面 |
| `hpvc.js` | 記憶演算法：寫入、回憶、容錯比對 |
| `app.js` | 琴鍵、聲音與互動 |
| `brain.js` | three.js 立體大腦 |
| `brain.json`、`brain.jpg` | Blender 匯出的模型資料與備用圖片 |
| `blender/` | Blender 模型與匯出程式，執行方式：`python export.py`（需安裝 `bpy`） |

大腦模型是概念圖，發光位置表示正在運作的記憶單元，不代表真實腦區。

## 作者

蘇木春，國立中央大學資訊工程學系；謝易錚，國立臺灣科技大學電機工程系
