# Y1-04 糖果王國｜完整 4K 場景（第24批）

## 正式尺寸與重現
- [Y1-04-full.png](Y1-04-full.png)：4096×2048、8-bit RGB、sRGB、PNG、12,078,018 bytes，四個已交付圖層逐像素合成；非插值放大、非近似量化版本。
- [實圖縮小預覽](QA-full.png)：1024×512，只供快速檢視，不用於正式上線。
- [四層與完整圖的識別碼](full-manifest.json)：Git blob SHA-1（含 Git blob header）。MID/NEAR因讀回連接器大小限制以原始分件與既有組裝碼重建，所得 PNG 位元組雜湊與 GitHub 交付版一致。
- [離線精確重建](tools/full-composite.mjs)（Node.js，非遊戲程式）：從此目錄執行 `node tools/full-composite.mjs`，先核對四層與 FULL 的識別碼，再寫出 `Y1-04-full.rebuilt.png`，不覆蓋正式圖。合成每層 alpha-over 後各通道四捨五入，依 SKY→FAR→MID→NEAR。
- 8,388,608 像素、25,165,824 RGB 樣本，PNG 編碼後重解碼差異 0。FULL Git blob SHA：`948e9b6360fc92967b4dffccbb7be4c3087edfd6`。

## 四層原檔
- [SKY](sky/Y1-04-sky.png)：RGB，不透明；6,056,590 bytes；`9573d25b912c690bca63b24963c403b9ce956fdf`。
- [FAR](far/Y1-04-far.png)：RGBA，透明；4,352,612 bytes；`9cb6a5b67dfd2aed12617bbb88ea3fb8d2b99c4e`。
- [MID](mid/Y1-04-mid.png)：RGBA，透明；8,481,369 bytes；`6323835158ca8949cba48af4258de18dbe5a8cc2`。
- [NEAR](near/Y1-04-near.png)：RGBA，透明；9,411,068 bytes；`8e8b5b05f1ba1edfbd5197e8070fecd17643344e`。

## 視覺與合理性檢查
| 檢查 | 結果 |
|---|---|
| 同畫布、門中心對齊與四層像素合成 | 通過靜態 |
| 主路徑 | 中央糖石路連接蛋糕基座與城門平台；沒有石塊擋路；台座前方為正常操作區，非可通行遊戲關卡 |
| 側橋 | 靜態可見支撐、與兩岸相接；視差變化下的路緣需獨立運鏡驗收 |
| 城門 | 開口位於中央，門柱有承重平台；遠景與未來近景使用同一門框分件 |
| 中心卡牌可見區 | 近景中央矩形 x1229–2866、y450–1149 無 alpha 遮擋，前景柱子位在兩側 |
| 移除 NEAR | [無台座／柱欄殘影](near/QA-no-near.png) |
| 1.08× overscan | [三組靜態底部無露空測試](near/QA-near-overscan.png)，不等於完整動畫驗收 |
| 推鏡 | [FAR 300% 靜態檢查](far/QA-gate-300percent.png)；3.6×完整運鏡、門特寫與淡入仍待驗收 |

## 待辦
② 同源城門穿越特寫、③卡包、④糖果核心、⑤特效序列、⑦原創音樂與音效、⑧標題仍待交付；⑥⑨選配另行處理。正式遊戲的互動遮擋、動效時序、效能與手機響應式不能由靜態圖證明。不得將本批當成整月已通過上市驗收。
