# 神經柱記憶互動體驗

看一次，就記住。彈一段旋律，由階層式位值神經柱（Hierarchical Place-Value Columns, HPVC）在瀏覽器裡即時記住、唱回來，並認出被弄亂的旋律。

Play a melody once and watch a hierarchical place-value column memory store it, recall it, and recognise distorted versions, live in the browser.

- 中文版 `index.html`
- English version: `en.html`

## 執行 / Run

網頁不需要編譯。在這個資料夾執行 `python3 -m http.server`，再用瀏覽器開啟 `http://localhost:8000`。需要連網載入 three.js 與字型。

No build step. Run `python3 -m http.server` in this folder and open `http://localhost:8000/en.html`. An internet connection is needed for three.js and the fonts.

## 檔案

| 檔案 | 內容 |
|---|---|
| `index.html`、`en.html` | 中文與英文頁面 |
| `style.css` | 兩個頁面共用的樣式 |
| `hpvc.js` | 記憶演算法：寫入、回憶、容錯比對 |
| `app.js` | 琴鍵、聲音與互動，以及中英文提示文字 |
| `brain.js` | three.js 立體大腦 |
| `brain.json`、`brain.jpg` | Blender 匯出的模型資料與備用圖片 |
| `blender/` | Blender 模型與匯出程式，執行方式：`python export.py`（需安裝 `bpy`） |

大腦模型是概念圖，發光位置表示正在運作的記憶單元，不代表真實腦區。

## 作者

蘇木春，國立中央大學資訊工程學系；謝易錚，國立臺灣科技大學電機工程系

Mu-Chun Su, National Central University; Yi-Zeng Hsieh, National Taiwan University of Science and Technology

## 引用 / Citation

論文 / Paper: [arXiv:2612.50076](https://arxiv.org/abs/2612.50076)

```bibtex
@misc{su2026hpvc,
  author        = {Su, Mu-Chun and Hsieh, Yi-Zeng},
  title         = {Hierarchical Place-Value Columns: {One}-Shot Sequence Memory with Provable Finite-Precision Recall},
  year          = {2026},
  month         = dec,
  howpublished  = {arXiv:2612.50076},
  eprint        = {2612.50076},
  archivePrefix = {arXiv},
  primaryClass  = {cs.CV},
  url           = {https://arxiv.org/abs/2612.50076}
}
```

## 授權 / License

MIT，見 [LICENSE](LICENSE)。

論文程式碼 / Research code: https://github.com/YiZengHsieh/hpvc-sequence-memory
