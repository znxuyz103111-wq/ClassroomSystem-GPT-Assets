# Y1-01 生肖瑞獸｜第14批 4K中景浮島與橋樑

狀態：**獨立中景已交付，4K合成全場景待其他圖層及整組實機驗收。**

## 檔案
- Y1-01-mid.png：4096×2048、8-bit sRGB RGBA，共同座標。
- originals/left-native.png、right-native.png：各1774×887，獨立重繪左右島群，等比例縮為1500×750，未放大；位置左 (150,500)、右 (2446,500)，共同 MID 運動。
- QA-layer.jpg：中景獨立透明輪廓。
- QA-bridge-before-after.jpg：上為淘汰候選（懸空橋墩），下為修正版（單跨雙橋台承重）；淘汰版不作為遊戲素材。
- QA-context.jpg：新 FAR + MID 疊合，舊 sky 只供構圖對照。
- QA-context-old-near.jpg：搭配舊 near，供未來近景定位；舊 sky/near 低解析上採樣僅供比較，絕非正式4K。
- QA-parallax-static.jpg：FAR -28px，MID +58px/15px，舊 near +100px/28px，橋體仍連貫。舊近景直接平移會露出矩形邊界，需預留 overscan；不是整體過關。
- QA-parallax-overscan.jpg：同測試近景以約1.08倍 overscan 示意，在測試位移內遮住矩形邊緣。此舊 near 不是正式素材，正式視差與選擇 overscan 方式由實機確認。

## 驗收
- Alpha 最小0、最大254/255，島群間中央透明；沒有把另一層的天宮、台座畫進本層。
- 原候選的橋中央直柱懸空，已淘汰；新兩座橋均為單拱橋，端部橋台嵌入兩岸岩體；兩側可見路徑、階梯和落腳平台，沒有石頭、樹幹橫越橋面；瀑布位於島崖沿外側。
- 左右不是鏡像貼圖，岩形、水流、亭閣及樹木排列有差別。中景與 FAR 層局部遮疊以營造遠近層次；沒有以中景橋架接 FAR 島體，避免各層位移時造成斷裂。
- 暖金色與玉綠統一。中心天門入口及未來卡包台座留空，側亭保留後景遮擋關係。
- 透明霧邊在灰藍底、天空上未見明顯方形邊界；實際圖層互動與 300% 實機細節仍待驗收。過度視差時遮疊與構圖需再測。

## 後續
下一批 sky 4K 天空底板或 near 高細節分件、整組合成。等所有場景層完成後更新完整場景驗收及推鏡特寫。勿把任何 QA context 圖當正式 full。
ed3e18196b83ef7e602da01aeba8ef8c02a90490a016888ceaee434f1dac99b9  y101-scene4k/mid/Y1-01-mid.png
e8335499b76dda901b53ddf402c9e8bac40ca31058b00accedc62140e9d33cd6  y101-scene4k/mid/originals/left-native.png
4fbbfb84fb03e7aab95388924318cec4b8ffc33080534f7b9ce6753cbe8f290a  y101-scene4k/mid/originals/right-native.png
