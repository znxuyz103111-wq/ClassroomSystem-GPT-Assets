# Y1-02 第42批｜九件單次事件音效

Sound 原創錄音候選見 source，遊戲候選使用本目錄 Y1-02-sfx-*.wav，48 kHz 立體聲 PCM16，不循環。依演出觸發，勿一次齊播。

| 檔名尾碼 | 事件 |
|---|---|
| open | 紅漆卡包撕封 |
| fuse | 引信點燃 |
| rocket | 單支火箭起飛 |
| gather | 五支火箭匯聚 |
| small / medium / large | 小、中、大煙火各一件 |
| crackers | 爆竹連響 |
| reveal | 揭曉鑼聲 |

執行 python build.py（NumPy、SciPy）再以 sha256sum -c SHA256SUMS 驗證。28 Hz 高通，保留起音前最多 5 ms，首尾淡入淡出。小煙火原左右相關約 −0.37，縮窄立體聲後 +0.58。九件讀回首尾為零、左右相關皆正，四倍取樣估峰最高 −9 dBTP，九件同起疊加約 −5.43 dBTP。詳細樣本數與電平見 metrics.json。單聲多次重疊和背景音樂仍須另測。

未經人工聽感、實機 50 ms 對位或裝置驗收。下一批仍需 112 BPM 三層 Sound 配樂，另有卡包、核心、特效、標題待交。
