# Y1-04 糖果王國｜三層104 BPM圓舞曲配樂

第32-B批：環境恢復後直接完成已生成的三份Sound原創錄音，非重新生成或既有歌曲。對應每月主題的音樂盒、圓舞曲節奏、輕手風琴／撥弦、亮麗鐵琴揭曉。三層同時起播，依開包場景增減音量。

## 正式資產及試聽
- [BASE](Y1-04-bgm-base.ogg) ／ [ENERGY](Y1-04-bgm-energy.ogg) ／ [REVEAL](Y1-04-bgm-reveal.ogg)：48 kHz stereo OGG Vorbis，104 BPM、3/4，64小節、110.769229秒，三層解碼後均5,316,923 samples。
- [原始BASE](sources/source-base.flac) ／ [原始ENERGY](sources/source-energy.flac) ／ [原始REVEAL](sources/source-reveal.flac)：保留原始55.4秒Sound PCM16，FLAC無損解碼驗證SHA-256相同。私有續作檔不公開。
- [逐層漸進試聽](QA-progressive-mix.ogg)：0–8秒base、8–16加energy、16–24再加reveal。[播放尾首8秒](QA-loop-joint.ogg)、[32小節中接點](QA-mid32-joint.ogg)。
- [數值驗收](QA-metrics.json)、[同步混音參數](mix-manifest.json)、[離線編譯](build_music.py)。正式OGG優先放入混音庫，原始規格允許WAV或OGG。腳本依來源FLAC可重建正式音訊。

## 製作與QA
- 每份獨立原始錄音55.4秒、32小節方向，依104 BPM/3/4精確時間網格微調至2,658,462 samples，再重複兩輪並修整總長至5,316,923 samples。能量／揭曉層有輕微長期週期音量曲線。**不是64小節全新旋律**。
- 原始脈衝接近104 BPM且三拍自相關對應；依頻譜脈衝平移後，三層全段平均相位估計差約0.089 ms（不是每個音符或實機同步精確值）；8小節分窗內估到最大層間相位差約24.4 ms。C/G/Am/F四小節的頻譜估計以base與energy對應明顯；reveal明亮敲擊及泛音使和弦音成分較低，未宣稱通過主觀樂句相容性。
- 解碼OGG三層true peak：base −4.620、energy −9.456、reveal −7.941 dBTP。全部七種疊合均安全，三層全開 −2.531 dBTP，最不利組合 base+reveal −2.489 dBTP。非用強烈壓縮掩飾爆音，另保留可檢查調音係數。
- 三層解碼取樣數完全相同；全開尾首接點−54.174 dBFS（開頭相鄰變化95百分位1.77%），中接點−64.718 dBFS（0.526%）。短12ms軟化源接點、保留節奏；此為數值驗收，不等於人耳已確認無任何感知接縫。
- 原始錄音與最終播放檔已建立試聽窗口及解碼檢查，但此模型環境無法實際聽取音訊輸入，主觀聽感、遊戲效能及畫面事件同步50ms內仍需Claude／教師驗收。不要自行改機率、費用或正式遊戲。

9件獨立音效已生成而尚待本地取回／正式WAV入庫，以[待續作狀態](../QA-pending.md)為準。
