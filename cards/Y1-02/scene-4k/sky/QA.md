# Y1-02 第39批｜SKY 與同源天空母版 QA

## 交付與來源
- [Y1-02-sky.png](Y1-02-sky.png)：4096×2048 8-bit RGB、不透明，主場景正式尺寸候選；不含固定煙火。
- [Y1-02-sky-no-lanterns.png](Y1-02-sky-no-lanterns.png)：同尺寸無天燈底板，供選配逐格升空；使用本版後不要再重複疊原本靜止天燈。
- [天空母版](sky-master-4096x2304.png)：4096×2304，與[夜空特寫](../../sky-wide/Y1-02-sky-wide.png)共用。
- 原圖：[左遠山](sources/mountain-left-original.png)、[右遠山](sources/mountain-right-original.png)、[採用薄雲](sources/cloud-wisp-original.png)、[拒用厚雲](sources/cloud-rejected-original.png)、[天燈](sources/lantern-original.png)。拒用圖保留原檔，不出現在正式畫面；源圖低alpha及隱藏RGB在使用時清理。
- [實際執行重建腳本](build_sky.py)、[數值量測](QA-metrics.json)。Python、Pillow、numpy；以同層 far/、mid/ 正式 PNG 為疊合來源，執行後寫入 out/。此腳本已在本地執行驗證，未修改正式遊戲。

## 品質
| 檢查 | 實測或目視結果 |
|---|---|
| 原生而非放大 | 4096×2304天空漸層、1330星、局部水波直接渲染；左右1983×793遠山用1:1像素，中央補同源裁片，邊緣羽化。雲原圖2172×724、天燈1024×1536，置入時只縮小。 |
| PNG回讀 | 此批四張正式候選/母版的RGB樣本差異0，完整SHA-256見JSON。 |
| 夜空合理性 | 目視無固定煙火，中央乾淨以供演出，薄雲只在外側局部；天燈暖紙、竹骨開口及內部光源合理，遠處按尺度縮小。 |
| 山線／水位 | 兩岸山巒高低相接，內緣羽化、水位y=1230與FAR/MID一致。底板水波不重畫橋或宮殿倒影；上層實際倒影保留。 |
| 共同來源 | 1,920,000重疊像素與正式特寫一致（5,760,000 RGB樣本差異0）；未用舊構圖放大。 |
| 動態／實機 | 此批是靜態圖層，非實際3D仰拍。NEAR/FULL、完整視差、動態水波/天燈、實際轉場、UPS/效能仍須驗收。 |

[SKY單層目視](QA-sky-only.png) · [SKY/FAR/MID三層實際疊合](QA-sky-far-mid.png)。目視確認橋與水線、反射、夜空；水波目前偏規律，後續動態可加細部擾動，勿宣稱實機已過。