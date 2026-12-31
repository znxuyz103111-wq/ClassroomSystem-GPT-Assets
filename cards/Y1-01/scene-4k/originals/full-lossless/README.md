# 完全無損 FULL 4K 原檔

兩個分割檔均是真實原始 PNG 的一半，依順序二進位合併。單檔 16858918 bytes，SHA-256 `721dc14573faaeb497dc2ce4969f4fb95a83076d3204d39675a464731850a882`。

Windows cmd:

```cmd
copy /b Y1-01-full-lossless.png.part01+Y1-01-full-lossless.png.part02 Y1-01-full-lossless.png
```

macOS/Linux:

```sh
cat Y1-01-full-lossless.png.part01 Y1-01-full-lossless.png.part02 > Y1-01-full-lossless.png
```

這是直接四層Alpha合成原圖；不是經色彩量化的可直接下載版。另見[完整驗收](../../README.md)。
