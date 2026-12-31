# Y1-02 第41批｜除夕港口
![合成預覽](preview.webp)

[NEAR](Y1-02-near.png) 4096×2048 RGBA，與 b04934d 的 [SKY](../sky/Y1-02-sky.png)、[FAR](../far/Y1-02-far.png)、[MID](../mid/Y1-02-mid.png) 依序由遠到近合成 [FULL](Y1-02-full.png)。FULL 僅供靜態模式，勿再疊分層。

沿用 225249c 的 ImageGen [原生部件](props.png)，燈柱鏡像配對，紅漆台座原尺寸置於程式繪製碼頭。初次 1.08 倍視差裁切切到柱腳，兩側各內移 160 px 後重測。[左中右預覽](parallax.webp) 遠中近水平各 ±12、24、64 px，裁出 3792×1896。燈柱保留在畫面內，前景燈籠局部遮橋。中央 40% 在 y<1490 全透明。前景 alpha 範圍 0–255。FULL 讀回與四層重組逐像素一致。

本目錄以 Pillow、NumPy 執行 python build.py 及 sha256sum -c SHA256SUMS。人工美術、實機 300% 仰拍、低閃光、動態水紋仍待驗。下一批續作 Sound 配樂及音效，卡包、核心、特效與標題仍缺。八秒循環待必要項完成後評估。
