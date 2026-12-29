# 進度

最後更新：2026-12-04（影片照片滑開翻頁、停留 0.75 秒已發布；影片模板 A～E 示意圖給使用者選中；影片照片改相片紙效果已發布、待 iPhone 實測；軌跡圖頁讀取很久修正已發布、待 iPhone 實測；軌跡影片照片停在拍的地方、每張 2／3／5 秒，已發布，待 iPhone 實測；2026-12-03 路線沒貼齊馬路修好，在工作分支 `claude/stoic-ride-a7pxe9`，2026-12-03 經使用者同意推到預設分支發布，待 iPhone 實測；照片空間快滿提醒已發布；從記帳點手繪路線＋兩個記帳點自動連線已發布；使用者回報後修好「局部修改變成整條只剩畫的那段」、加路線「上一步／下一步」（2026-11-24 已發布）；「從 4:00 開始自動生成路線」＝中途關掉 Overland 造成，已改成定位中斷就切開並發布；主畫面圖示改像素風已發布、主畫面上的圖示要重新加入才會換；中型小工具「七日回顧」黑板風已發布，等使用者重新貼腳本；小工具改成昨日回顧，等使用者重新貼腳本；軌跡影片放照片＋自動判斷長度、路線「選點切出一段」完成，等使用者實測；小工具復古紙張＋古地圖放大鏡版已發布）

## ⚠️ 給接手者的教訓（使用者特別交代，務必銘記）

第 2 階段花了很久，**主要原因是引導使用者設定外部服務時，給了很多過時的資訊**，讓使用者一直卡關：
- 叫使用者改 Supabase 登入信範本 → 新的免費專案從 2026 年 6 月起不能改（要先設自訂 SMTP），只好改成密碼登入。
- 教學寫「打開這個網址複製內容」→ 使用者把網址本身貼進 SQL Editor。
- 叫使用者在 iPhone 上貼程式碼到 Cloudflare 編輯器 → 手機上貼不了；改成從 GitHub 部署，又遇到介面上找不到 branch／root directory、Worker 名稱猜錯、Root directory 和 `-c` 路徑重複、在 Cloudflare 後台加的變數沒生效等問題，來回好幾輪。
- iOS Safari 的 IndexedDB Blob 限制沒事先考慮到，實機同步才出錯。

**接手時請做到：**
1. 叫使用者操作任何第三方後台（Supabase、Cloudflare、Apple 捷徑、Scriptable、Overland／OwnTracks…）之前，**先上網查最新的官方文件與限制**，不要憑記憶寫步驟；不確定的地方直接說不確定。
2. 使用者**只用 iPhone**（沒有電腦）：避免「在網頁編輯器貼程式碼」「複製長網址內容」這類手機上難做的步驟；能用設定檔、GitHub 自動部署、或直接把要貼的內容放在對話裡給他複製，就那樣做。
3. 能由程式／設定檔處理的（例如 Worker 變數寫進 `wrangler.toml`），就不要叫使用者去後台手動設定。
4. 一次只給一小段步驟，並說明「成功時會看到什麼」，讓使用者能自己判斷有沒有做對。

## 目前狀態

**2026-12-29 記帳「在地圖上調整」顯示當天軌跡（工作分支，還沒發布）：** 使用者說名字顯示正常了；要求記帳時在地圖上調整看得到今天的軌跡比較好選。`MapPicker` 加 `date`／`time`：畫當天路線（`drawnDayRoute(date, { offline: true })`，沒有就連原始點）＋藍色定位點（點一下地圖移過去＝大頭針對準）＋橘色「HH:MM 在這裡」（最接近紀錄時間的定位點，2 小時內才標）。用 canvas renderer（點多也不卡）。Playwright 看過畫面。

**2026-12-26 修：待在家被叫成「Qburger」（已發布）：** 發布後使用者截圖「Qburger → 惠群」：家附近 100 m 內有記住的早餐店。記住的店只用在像是去店裡的停留：不是一天的開頭／結尾（`fromDayStart`／`toDayEnd`，多半是家或住宿）、不超過 3 小時、60 m 內（原本 100 m）。這種停留之後用查到的地名。

**2026-12-26 修：「惠群 → 惠群」（已發布）：** 使用者記完帳後截圖：時間軸「移動 · 惠群 → 惠群」，家就在店旁約 100 m，兩個停留都在紀錄 150 m 內，都被叫成惠群。使用者也說名谷那筆紀錄的地點「老早改完了」＝正是上面修的情況（店沒跟著搬），發布後啟動修正會搬好。改 `stayNames.ts`：`namesFromLocal(stays, entries, places)`，一筆紀錄只替 150 m 內最近的一個停留取名（時間差超過 30 分鐘扣 60 m）；記住的店名當天已用在別的停留就不再用。測試 1 項（全部 170）。

**2026-12-26 發布：** 使用者說「發布」→ 先 revert 四首合成音樂那個 commit（39bb645，使用者嫌難聽；內建音樂回到已上線的單首「內建輕音樂」），再把「存紀錄失敗」修正與下面的店位置修正一起發布。Kevin MacLeod 內建配樂仍待使用者選。

**2026-12-26 修：停留地點被叫成記過的店名，但位置不對（已發布）：** 使用者截圖地圖卡片「名谷 → 目前位置」（當天 0 筆紀錄），說當初記帳的位置不在那。名字來源：`stayNames.ts` 先找當天附近的紀錄、再找**記住去過的店（100 m 內）**、再用查地名（Nominatim 的名字會是「文聖里 · 新北市」這種格式）→「名谷」一定是記住的店。原因：`rememberPlace` 只在第一次存檔時記店的位置，之後編輯那筆紀錄改地點（例如回家才記帳、再把地點改到店），店的位置不會跟著改。修：編輯同一筆紀錄（同 placeId）時店的位置跟著改；`repairPlaceLocations()` 啟動時跑一次（meta `fix.placeLocations1`），店離所有用到它的紀錄都超過 150 m 就搬到最近一筆紀錄的地點。測試 2 項（全部 169）。**如果那筆「名谷」紀錄本身的地點就在那裡**（存檔時 GPS 抓錯、沒改過），修正不會動它，要使用者把那筆紀錄的地點改到店（改了之後店會跟著搬）。

**2026-12-16 速度量測（沒改程式）：** 使用者轉述「工程師說網頁可以快 10 倍」，後來說只是隨口說說。量過（正式版、iPhone 13 模擬、CPU 慢 4 倍、60 天×每天 2000 點＋8 筆）：平常打開 0.3～0.4 秒、更新後第一次模擬 4G 約 1.6 秒、換頁幾乎立刻、統計頁最慢約 0.8 秒長任務。可做但沒做：拆分程式碼（主程式 1.8 MB 一個檔）、統計頁快取計算結果。

**2026-12-13 修：iPhone 存紀錄失敗「The database connection is closing」：** App 放背景一陣子後 Safari 會把 IndexedDB 連線關掉，但 `getDB()` 一直回傳快取的舊連線 → 開交易就丟 InvalidStateError。改成 `getDB()` 每次先試開一個 `meta` 唯讀交易，開不了就丟掉快取重連（最多試兩次）；`openDB` 加 `terminated`（瀏覽器自己關掉連線）與 `blocking`（別的分頁要升級）時清掉快取。加測試「連線被關掉後還是存得進去」（沒修之前會失敗）。（2026-12-26 已發布）

**2026-12-09 配樂改用 Kevin MacLeod 真人錄製的曲子（進行中）：** 使用者聽了四首合成音樂說「都很難聽，要適合旅行的輕快音樂」→ 程式合成的音色做不好，改用真的音樂。FreePD（CC0）已關站；使用者選了 Kevin MacLeod（incompetech.com，CC BY 4.0，條件是標出處：「曲名」Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0）。雲端環境新建了個人環境「App」，網路多開 incompetech.com（曲目清單 `https://incompetech.com/music/royalty-free/pieces.json`，mp3 在 `/music/royalty-free/mp3-royaltyfree/<曲名>.mp3`）。給使用者試聽 6 首（各開頭 30 秒）：Carefree、Life of Riley、Happy Alley、Carpe Diem、Beachfront Celebration、Montauk Point，**等使用者選**。之後要做：選中的曲子壓成 m4a 放進 `public/music/`（用到才下載，不要預先快取）、內建音樂改成載入這些檔案、影片結尾在出處那行加「音樂：曲名 by Kevin MacLeod（CC BY 4.0）」、拿掉合成的四首。

**2026-12-09 內建音樂改成四首輕快的（工作分支 `claude/stoic-ride-a7pxe9`，還沒發布，等使用者聽過說好聽）：** 使用者「給點輕快的音樂來聽聽」→ `music.ts` 改成 `MUSIC_TRACKS` 四首：晴天小跳步（118 BPM，烏克麗麗刷弦＋拍手＋沙鈴）、公路兜風（112 BPM，四拍大鼓＋八分音符低音＋方波旋律）、海邊口哨（100 BPM 微搖擺，口哨顫音＋電鋼琴＋邊擊）、彈跳鋼琴（128 BPM，鋼琴＋小鼓）。每首 4 小節和弦＋兩組旋律輪流，前 2 小節前奏；合成後把最大聲調到 −1 dB、頭尾淡入淡出。影片超過 60 秒只合成前奏＋整數段，`loopStart` 從前奏後接回去重複播（手機上算太久）。畫面：配樂「內建音樂」下多一排「曲子」2×2 選擇。試聽檔在對話裡給使用者（m4a）。

**2026-12-04 純路線影片＋配樂（已發布）：** 使用者說「我想生成純路線影片，配個音樂」→ 影片選項加「放照片」開關（關掉＝不放照片，長度依天數：開場 1.5＋每天 3＋結尾 3 秒）與「配樂」：無／內建輕音樂／選音樂檔。內建輕音樂在 `src/lib/music.ts` 用 OfflineAudioContext 現場合成（C→G→Am→F、84 BPM、和弦鋪底＋低音＋撥弦琶音＋回音，頭尾淡入淡出，沒有版權問題）；音樂檔從「檔案」App 選（Apple Music 的歌有保護選不到），比影片短就重複播。`recordVideo(hooks.music)` 把音樂接到 MediaStreamDestination 的音軌加進 canvas 串流一起錄（手機本身不出聲），`pickMime(audio)` 優先 `avc1,mp4a.40.2`。AudioContext 一定要在按「錄製」那一刻、第一個 await 之前建立並 resume（iPhone 規定），所以 `record()` 先建再呼叫 `recordWith(actx)`。Chromium 實測錄出的檔案有音軌。**待 iPhone 實測**：Safari 錄出來有沒有聲音、靜音開關會不會影響。

**2026-12-04 翻頁四種給使用者選 → 定案滑開（已發布）：** 使用者看了掛曆版說「算了回到翻頁，給幾個比較絲滑的版本」→ 掛曆（`calendarBlow`／`drawBinding`）拿掉，`poster.ts` 的 `turnPage` 依 `turnStyle`（`setTurnStyle`，預設 book，等使用者選定後只留一種）：1 corner 角落捲頁、2 book 書本翻頁（右緣偏下被拉往左、微微往上弧）——兩者共用 `foldTurn`（摺線處加圓弧光影、還沒翻的部分摺線旁變暗、底下陰影，都裁在頁面內；第一次漏裁出現橫跨地圖的陰影帶已修）；3 flip3d 立體翻頁（繞左緣轉 180 度，直切 48 條畫透視，過 90 度畫紙背）；4 slide 滑開（往左上滑出、微轉、帶陰影）。使用者說「滑開再滑順一點」→ 滑開改成先輕輕拿起（影子從原本的小影子慢慢變大、放大 3%），再沿弧線滑走、旋轉後段才加；底下暗度與影子都從 0 漸變（原本第一格會突然變暗、影子突然出現，看起來會跳），翻頁時間滑開用 `min(1.5 秒, 每張 × 0.45)`。接著使用者說「不用拿起來，滑快點」→ 拿起（放大、影子變大）拿掉，影子固定跟原頁面一樣，底下暗度 `0.18·sin(πp)`，滑開時間改 `min(0.8 秒, 每張 × 0.3)`。再來「改 0.6 秒，照片不用放大，直接定型」→ 滑開 `min(0.6 秒, 每張 × 0.25)`；照片停留時的慢慢放大 6%＋平移拿掉（zoom=1、pan=0，上一張也用同樣大小），預設翻頁改成 slide。接著「照片停留時間抓 1.5 秒」→ `photoSec` 改成「照片定住不動的秒數」，預設 1.5（可選 1.5／3／5，畫面上叫「照片停留」）；飛出來 `PHOTO_IN` 0.45、滑開 `PHOTO_TURN` 0.6、縮回 `PHOTO_OUT` 0.45 另外加（`photoSlot`）。同一個地方的分組改在 `placeGroups` 算、`planVideo(opts.group)` 標 `first／last`，`recordVideo` 直接用計畫裡的分組（不再自己用 samePlace 算）。再改「0.75 秒」→ 預設 `AUTO_PHOTO_SEC = 0.75`，選項 0.75／1.5／3。翻頁時間 `min(1.2 秒, 每張 × 0.4)`、緩動 `easeInOutSine`。範例影片改用**固定 30 fps 一格一格畫**（`design/video-templates/record-fixed-fps.cjs`：頁面裡把 performance.now／requestAnimationFrame 換成外部推進，ffmpeg 合成），以前即時錄的範例在 headless 會掉格、看起來不順。
- （以下是掛曆版的紀錄，已拿掉） 第一版從右下角翻（下面說明），使用者看了說「像掛曆一樣被吹走」→ 改成掛曆：相簿紙上緣有裝訂條＋金屬環（`drawBinding`），上面那頁先畫到一張暫存畫布（`liftCanvas`），`calendarBlow` 繞上緣轉、橫切 40 條各自依透視縮放畫出來（超過 90 度畫紙背），前 6 成先被風撐起、晃一下、掀到約 115 度，後 5 成被吹離往上往旁邊飛出畫面、邊轉邊抖、最後淡出；底下那頁有掀起的陰影。翻頁時間 `min(1.6 秒, 每張 × 0.5)`。從角落翻的 `pageTurn` 已拿掉。以下是第一版的說明（其餘照舊）： 看過模板後使用者說要的是「一樣在地圖按路徑移動，到有照片的地點圖片會像被翻頁一樣」（模板 B～E、C 模擬片先不做）。`poster.ts`：
- 路線畫到拍照的地方 → 一頁相簿紙從那個點飛到畫面中間（封面頁：大字地點＋時間，從 caption「店名　時間」拆）→ **從右下角翻起來**（`pageTurn`：摺線＝角落與被拉到的位置的中垂線；剩下的部分用半平面裁切、翻起來的部分鏡射過摺線畫成紙背，摺線附近有陰影與光）露出相片紙 → 停住時照片慢慢放大 6%。
- **同一個地方拍的好幾張**（同一天、相距 100 m 內，`posterTimeline.ts` 的 `samePlace`；`photoFractions` 讓它們停在同一點，中間不畫路線）：上一張照片頁翻過去露出下一張，不收回；最後一張停完才縮回拍的地方變小圓圖。`Media.same`。
- 相片紙照參考圖（米白紙、白邊下緣較寬、左下淡灰細字），底下多墊一張紙像一疊相簿頁；同一個地方整疊歪同一個角度（−3～3 度）。原本四種進場（旋轉、掉下、翻牌、滑入）拿掉。
- 測試加 1 項（全部 166）；Playwright（Chromium）用參考圖裁的照片錄了範例（6 張：七星潭 2 張、扁食店 1 張、清水斷崖 3 張）。

**2026-12-04 影片模板（只有示意圖，等使用者選）：** 使用者要「幾個幻燈片模板」。用 HTML／CSS 做了 9:16 靜態示意圖（照片用使用者給的參考圖裁的），還沒寫進 App：A 相片紙地圖（現在的）、B 旅行手帳（牛皮紙、紙膠帶貼照片、郵戳、車票寫公里與花費、撕紙小地圖、手寫字＝日記）、C 底片膠卷（黑底直式底片、中間亮、橘色日期戳 '26 12 03、ROLL 03＝第幾天）、D 明信片（GREETINGS FROM 地名、照片＋手寫日記、郵票裡畫當天路線、郵戳）、E 雜誌大圖（滿版照片慢慢放大、DAY 03 大字＋襯線中文標題、公里／照片／地點／花費、右上小地圖）。手寫字型示意用霞鶩文楷 TC（Google Fonts）。
- 使用者要 **C 的模擬片** → `design/video-templates/film-C.html`（獨立 canvas 1080×1920 畫法，`window.render(t)` 畫第 t 秒）＋`film-C-record.cjs`（Playwright 一格一格畫、ffmpeg 30 fps 輸出 MP4；用 `page.route` 供檔，file:// 會讓 canvas 不能匯出）。內容：開場片頭（ROLL 01–09＋旅程名）→ 每天先一格「片頭倒數圈 DAY 03」（扇形掃一圈）→ 照片一格一格往上捲（緩入緩出 0.75 秒），正中間那格亮、其他變暗，停住 0.4 秒後橘色日期戳閃一下亮起，照片慢慢放大 6%；上方「ROLL 03 · 日期」＋當天標題，下方「地點　時間」「Day 3 / 9」；換天時右邊掃過一道橘紅漏光；整體顆粒、輕微晃動（gate weave）、閃爍；最後一格 FIN＋天數、公里、照片數。示範照片（參考圖裁的）沒放進 repo。模板 B～E 靜態示意 `templates-B-E.html`。待使用者決定要不要做進 App。

**2026-12-04 影片照片變花樣（工作分支 `claude/stoic-ride-a7pxe9`，2026-12-04 經使用者同意推到預設分支發布；待 iPhone 實測）：** 使用者覺得照片彈出「太普通」。第一版做了拍立得＋膠帶，使用者給了一張真的相片紙照片當參考（白邊、下緣較寬、左下淡灰細字「捷克最知名的溫泉鄉　Karlovy Vary」），要「圖中照片的效果，不要手」→ 改成 `poster.ts` 的 `drawPolaroid`：
- 霧面米白相片紙（`#FBFAF7`、細紙紋 `paperTexture`、左上亮右下暗一點）、四邊白邊（紙寬 6.5%）、下緣較寬（20%）；照片裁成 4:5～5:4、有一點光澤與很淡的內框線；兩層陰影（貼近的＋散開的，像放在桌上）；**沒有膠帶**。
- 下緣左邊淡灰細字（300 字重、字距拉開）「店名　12/3 14:20」（紀錄標題，沒有就地區名第一段；`tripPhotos` 的 `caption`）。
- 每張歪 −5～5 度（`photoStyle(index)`，固定）；**進場輪流四種**：從拍的地方旋轉放大＋閃光、從上面掉下來彈兩下、翻牌、從旁邊滑進來。停住時照片在框裡慢慢放大 8%、平移；最後縮回拍的地方變小圓圖。
- 用 Playwright（Chromium）以參考圖裁出的照片錄了範例影片與截圖給使用者看。測試 165 項通過。
- 使用者問「圖片都會變糊嗎」：範例糊是因為來源是 600 px 參考圖裁小塊再放大 3 倍。真的錄影用顯示版（長邊 2048，解碼到 1080，畫在約 630 px 寬的框裡），不會糊；但**顯示版拿不到時會改用 400 px 縮圖**（以前沒說），現在錄之前提示「n 張照片拿不到大圖，先用縮圖（會比較糊）」。另外超過 60 秒的影片位元率 4 Mbps，照片慢慢放大時可能有一點壓縮感，待實機看。

**2026-12-04 軌跡圖頁「讀取很久」（工作分支 `claude/stoic-ride-a7pxe9`，2026-12-04 經使用者同意推到預設分支發布；待 iPhone 實測）：** 使用者回報：生成影片時預覽一直轉圈、「錄製影片」按不下去。軌跡圖／旅程頁要等 `useDrawnRoutes` 把每天的路線都貼齊道路完才出預覽；原因：
1. 12/03 快取 key 改 `snap4.`，以前存的貼齊結果全部要重算（9 天每段都要問 Valhalla，每次間隔 1.1 秒）——只有第一次。
2. **離開頁面後舊的計算還在背景繼續排隊**（只擋住 setState），旅程頁 → 軌跡圖頁 → 回來 → 再進去，好幾份一起搶同一個排隊，越等越久。改：離開就不再算下一天；`snapLeg` 同一段正在算時共用同一個 Promise（`inflight`）。
3. Valhalla 沒回應時沒有逾時，後面全部卡住。改：每次請求最多等 25 秒（`FETCH_TIMEOUT_MS`）。
- 預覽框顯示「路線貼齊道路中 n / 9 天／第一次比較久，算過的會存起來」。測試加 1 項（全部 165）。

**2026-12-04 軌跡影片：照片停在拍的地方、停久一點（工作分支 `claude/stoic-ride-a7pxe9`，2026-12-04 經使用者同意推到預設分支發布；待 iPhone 實測）：** 使用者要把 9 天的「環島」旅程做成影片，覺得原本太快（照片 1.2 秒一張、一天 1.5 秒），要「路線到那個點播放一下照片」。原本每天的路線依照片張數**平均切**，照片不是在拍的地方跳出來。
- `posterTimeline.ts`：`photoFractions(routes, photos)` 算每張照片在那天路線上的位置（路線上離拍照地點最近處，照路線長度 0～1；同一天只往前不往回，同一個地方經過兩次不會跳回早上那次；沒地點或那天沒路線＝null）。`planVideo(..., { photoSec, at })`，`VideoPlan.photos[].at`。`schedule` 改成畫到照片位置就停、彈出照片、再接著畫，一天之內路線速度固定；沒位置的照片平均排在前後兩張之間。`FrameState.photo.sec`。
- 自動判斷：照片預設 **3 秒**（畫面上「每張照片 2／3／5 秒」，只在「自動判斷」時出現）、每天畫路線 **3 秒**，最長仍 600 秒（超過就平均挑照片）。固定 10／15／20 秒不變。
- `poster.ts` 的 `drawPhotos`：放大、縮回各約 0.45 秒（短的最多各 2 成），中間停住。
- 測試改 2 項、加 2 項（全部 164）。**沒有用 Playwright 實際錄過**，要 iPhone 實測。

**2026-12-03 路線沒貼齊馬路（工作分支 `claude/stoic-ride-a7pxe9`，2026-12-03 經使用者同意推到預設分支 `claude/confident-babbage-8nlxkb` 發布；待使用者 iPhone 實測）：** 使用者回報「路線未對齊馬路」，貼了 12/03 花蓮→宜蘭的原始定位點。看資料找到兩個原因：
1. **Valhalla 比對中間斷開後，只用了第一段**：官方文件（valhalla/valhalla `docs/docs/api/map-matching.md`）寫 trace_route 遇到接不起來的地方（discontinuity，例如隧道裡沒定位、兩點相距超過 `breakage_distance` 預設 2000 m）會切成幾段，第一段放 `trip`、後面的段依序放 `alternates`。我們只讀 `trip`，所以第 4 段（11:27–13:02 蘇花公路）貼齊結果只有開頭 29 點、到 24.2063 就停了，後面 150 多個點都是點對點直線；第 2 段也只有 2 點。修正（`snap.ts`）：`valhallaPieces` 讀 `trip`＋`alternates`，`traceChunk` 把幾段依序接起來，中間用 `bridge`（`/route` 兩點沿道路規劃，長度 ≤ max(直線 × 2, 直線 + 1 km) 才用，否則直線）。快取 key 改 `snap4.`（`SNAP_KEY`），以前存的不完整結果會重算。
2. **第 1 段（09:58–10:31 台9線）整段「不貼齊」**：自動判斷「最高時速 > 90 km/h＝火車／高鐵」，這段最快 90.1 km/h（途中多次停紅綠燈，確定是道路）。`RAIL_MIN_KMH` 改成 120。
- 測試加 1 項（斷開的兩段＋隧道接起來，全部 162 項通過）。開發環境連不到 Valhalla，**真的結果要 iPhone 確認**；手機上以前手動把交通方式選成「不貼齊」的段不會自動變。

**2026-11-25 照片空間快滿提醒（工作分支 `claude/nifty-wozniak-21c2bx`，2026-11-25 經使用者同意推到預設分支 `claude/confident-babbage-8nlxkb` 發布；待使用者 iPhone 確認）：** 使用者問 R2 有沒有上限預警。查過 Cloudflare：預算提醒看的是「花了多少錢」（新帳號預設 10 美元）、單一產品用量提醒要 Professional 以上方案、真的會擋的花費上限要用指令列設定 → 改由 App 自己提醒。
- `src/lib/photoQuota.ts`：同步完成後（有照片伺服器才查）距離上次查超過 1 天就呼叫 Worker `GET /usage`，結果存 meta `photoQuota`；8 GB 以上「快用完了」、9.5 GB 以上「就快到 10 GB」、超過 10 GB「開始收費」。跳通知（toast 6 秒）一天最多一次（meta `photoQuota.notifiedAt`）。使用狀況頁查到的數字也會更新它。
- 一直顯示的地方：新增／編輯紀錄的照片區上方紅框（點了到使用狀況）、設定頁「使用狀況」入口的小字、使用狀況頁照片區。
- 測試 `src/lib/photoQuota.test.ts` 4 項（全部 161）；Playwright 模擬 iPhone 13、假資料 9.6 GB 看過紀錄頁與設定頁。Worker 不用改。

**2026-11-24 從記帳點手繪路線／自動連線（工作分支 `claude/fervent-volta-e3xxlx`，2026-11-24 經使用者同意推到預設分支 `claude/confident-babbage-8nlxkb` 發布；待使用者 iPhone 實測）：** 使用者要求「可以從我的記帳點手繪路線」，接著「兩個記帳點連接就能生成路線」。
- 操作：時間軸點一筆有地點的紀錄 → 右邊多「畫路線」（畫過顯示「路線」）→ 上方卡片「09:00 早餐 → 11:00 午餐」：選交通方式、**自動連線**（Valhalla `/route` 從這筆紀錄沿道路規劃到下一個地點，遵守單行道，`snap.ts` 的 `planRoute`；選「不貼齊」就連直線）、**手繪路線**（一根手指畫，貼齊道路開著就 `snapDrawn` 照選的交通方式貼齊；畫過再畫＝局部修改 `spliceLine`）、刪除。地圖上點那條線也會打開卡片。
- 「下一個地點」：沒有背景定位移動的日子＝下一筆有地點的紀錄或手動定位（背景定位停著飄移的點跳過）；有背景定位移動的日子＝下一筆有地點的紀錄，線另外畫一條（不改一段一段的移動）。當天最後一個地點沒有下一個，手繪的線照畫的停住，不能自動連線。
- 存 meta `route.entryEdits`（key 日期/紀錄 id，存畫的線；畫在地圖上頭尾自動接上紀錄和下一個地點），**只存在手機、不同步**，已加進設定頁的本機設定備份。`src/lib/entryRoute.ts`（`routeWithEntryEdits`、`nextAnchor`、`entryEditLine`），測試 4 項（全部 153）。
- 沒有背景定位移動的日子：面板公里數改用畫的線算；旅程地圖、軌跡圖／影片也用（`drawnDayRoute`）。有背景定位移動的日子，旅程／影片不含記帳點的線（只在地圖頁）。
- Playwright（iPhone 13，Valhalla 用假回應）試過：打開卡片、自動連線、再手繪一段、兩個標記都在畫面內。**開發環境連不到 Valhalla，真的規劃結果要 iPhone 確認。**
- 使用者實測回報（2026-11-24）：
  1. **「整條線只變成我畫的那一小段」**（路段的手繪修改、記帳點的路線都會）：`spliceLine` 以前頭或尾離原本的線 > 80 m 就整段換掉，而且用貼齊道路後的頭尾找位置（貼齊會把頭尾移走）。改成一律只換中間（離很遠也接到最近的位置、前後保留），用手指實際畫的頭尾找位置；同一條路去回時選換掉範圍最短的接回點。測試改 1 項、加 2 項。
  2. **上一步／下一步**（使用者要求「可以回溯我的操作」）：`src/lib/routeHistory.ts`，每次改路線（手繪、自動連線、刪除、還原自動路線、切段、合併、選交通方式）前把 `route.legEdits`／`route.entryEdits`／`route.legCuts`／`route.legModes` 整份記下來（`routeStep`），上一步／下一步換回來；只記在這次打開的 App 裡、最多 50 步。按鈕：打開路段或記帳點卡片時在卡片標題列（↶ ↷ 小圖示），沒開卡片時浮在地圖左下角；手繪、選點切段時藏起來。測試 1 項（全部 156）；Playwright 試過自動連線 → 局部手繪（前後保留）→ 上一步兩次 → 下一步兩次。
  3. **「為何從 4:00 開始自動生成路線，不應該是我操作」**：截圖是背景定位的移動「全家 → 通西里 04:36–11:32、52.9 km」，跟記帳點路線無關。使用者**中途不小心關掉 Overland**：04:36 在住宿（最後一點）、10:35 恢復時已在 4.8 km 外，`computeLegs` 把中間接成一段，貼齊道路補了一段沒走過的路。修正（2026-11-24 發布）：`splitAtNoData`——相鄰兩點相隔 > 20 分鐘（`NO_DATA_MS`）**而且**相距 > 2 km（`NO_DATA_MOVE_M`）＝定位中斷，切開、中間不畫線不算時間，切開後的段標「定位中斷後」／「定位中斷」。只看時間不行：待在家時 iPhone 暫停定位、出門幾百公尺才恢復是正常的（原本的測試「今天從家出發」）。用使用者的真實點跑：移動變成 10:35–11:34、46.8 km。使用者要自己從記帳點（全家 09:33＝出門時間、加油站）畫那段。測試加 1 項（全部 157）。
     - 曾誤以為是「畫到一半線不見」去改手繪操作，使用者說不是，已還原。

**2026-11-24 主畫面圖示改成像素風（已發布）：** `public/icon-512.png`、`icon-192.png`、`apple-touch-icon.png`（`favicon.svg` 沒改）。72×72 格：黑色像素宇宙（星雲、星星、十字閃星）＋原圖的地球（陸地、小島照原圖位置，藍綠配色、左上亮右下暗、深藍框＋淡藍大氣光暈、左上反光）＋常見配色鉛筆（粉紅橡皮擦、灰環、黃筆身、木頭、黑筆芯）＋紅色地圖大頭針（照直立形狀轉 45 度，針尖跟鉛筆尖左右對稱）＋錢袋（金幣堆、外翻袋口、繩子、袋身金色 $）。產生方式：`cd design/icon && python3 build-icon.py`（用原圖 `original-icon-512.png` 的自動像素化 `grid.npy`、區塊編號 `cream-labels.npy`，錢袋在 `bag5.py`）。過程中試過台灣（照真實比例裝不下，使用者決定放棄）。
- **已知：iPhone 主畫面上已加入的圖示不會自動換**；要刪掉再從 Safari 重新加入主畫面，但刪掉可能清掉只存在手機上的資料（非官方來源：主畫面網頁 App 的儲存空間跟著圖示刪除）。只存在手機、沒同步的：雲端設定與登入（`cloud.config`／`cloud.session`）、**自動化金鑰**（`auto.key`，雲端只存雜湊；沒了要重新產生，Overland、捷徑、小工具都要換）、路線手繪修改／切段／交通方式、路線設定、地圖樣式、預算。備份檔（`backup.ts`）不含這些。→ 已做「本機設定備份／還原」（2026-11-24）：`src/lib/localSettings.ts`（`LOCAL_KEYS` 清單：cloud.config、cloud.session、cloud.settings、auto.key、auto.budget、route.settings、route.legModes、route.legEdits、route.legCuts、mapStyle、lastCurrency），設定頁「資料與備份」→「匯出本機設定」（JSON，iOS 分享面板存到檔案）／「匯入本機設定」（只寫清單裡的 key，寫完重新載入）。測試 2 項（全部 149）；Playwright 試過匯出→清掉→匯入→設定回來。檔案含金鑰與登入狀態，提醒使用者不要外流。

**2026-11-23 中型小工具「七日回顧」黑板風（已實作、發布；腳本版本 2026-11-23.2，使用者要重新貼腳本）：** 實作：Worker `/widget?date=今天&week=1` 回傳 `buildWeek`（8 天前～2 天前每天支出、weekday 1～7、合計、日均；測試 20 項）；`public/widget/chalk-glyphs.json`＝辰宇落雁體子集轉成字形（`python3 scriptable/make-widget-art.py --chalk`，字在腳本 `CHALK_GLYPH_SET`）；腳本 `chalkWeekWidget` 用 DrawContext 照預覽一格一格畫（固定亂數、描邊寬度×2 跟預覽一樣粗），中型沒填參數就用它、只在隔天 00:10 更新；參數「昨天」／「今天」／「一年前」照舊；小型、鎖定畫面仍是昨日回顧。字形檔下載不到時用系統字。用瀏覽器模擬 Scriptable 的畫圖 API 跑過真的腳本，畫面跟預覽一致。以下是設計： 黑板粉筆像素風「七日回顧」，只做中型，小型／鎖定畫面以後再說。
- 為什麼：小工具更新慢是 iOS 不重畫（Scriptable 裡執行是新資料），改成不需要即時更新的內容。**不顯示今天、昨天**，只用「8 天前～2 天前」這 7 天（資料已定案）。一天更新 1～2 次就好。
- 風格照使用者之前請 Claude 做的捷徑按鈕小工具（使用者提供的備份 zip，畫法存在 `scriptable/design/ref-chalk.py`、`ref-chalk-README.txt`、`ref-chalk-widget.png`）：黑板底色 (38,66,52)＋稀疏亮點、3 格寬木框（斜木紋、圓角）、粉筆框線＝實線隨機斷 15%＋顏色微抖、粉筆字＝**辰宇落雁體 Thin**（OFL，`scriptable/design/ChenYuluoyan-Thin-subset.ttf` 是子集）加細描邊、92% 不透明、隨機小洞。
- 版面（112×52 格，一格 3 點）：左上黃框＝硬幣圖示＋「七日支出」＋總額（$ 和數字都用辰宇落雁體，字距拉開、依實際墨跡置中，放得下 5 位數）；左下藍框＝「日均 $xxx」（4 位數）；右邊**白框**＝「每天」柱狀圖，**固定星期一到星期日**排（7 天剛好每個星期幾各一天），比日均高黃色、低藍色，下面寫「一二三四五六七」（使用者要一到七），每個字用實際墨跡置中對齊柱子。**只看開銷，不放步數**；用「$」不用「元」。
- 數字：使用者試過各種挖洞、重畫、變細後，決定**照字型原本的數字，不改任何字形**。（9 有點像 7，使用者接受。）
- 預覽產生方式：`python3 scriptable/design/week-medium-preview.py <字型子集> <輸出前綴>`（Pillow、numpy），結果 `scriptable/design/week-medium-preview.png`。實作時 Scriptable 不能用自訂字體：中文與數字都要先做成字形檔（像 `glyphs.json`）或整張在伺服器／App 畫好。Worker 要加七日資料（8～2 天前每天支出、合計、日均）。

**2026-11-23 小工具改成「昨日回顧」（工作分支 `claude/keen-ptolemy-aofvox`，腳本版本 2026-11-23.1）：** 使用者發現小工具更新慢（實測：Scriptable 裡執行是新資料、主畫面的小工具還是舊的＝iOS 沒重畫；查 Apple／Scriptable 文件與論壇：`refreshAfterDate` 只是最早時間，iOS 一天約給 40～70 次、看電量與使用情況，沒有辦法從腳本強制重畫）。討論後使用者選「不需要一直更新」的昨日回顧。改法：預設看**昨天**（`SHOW_DATE`；向 `/widget?date=昨天` 要資料，Worker 不用改）：草寫日期是昨天、金額＝昨天支出、小字「昨日支出　共 N 件」、紙片「昨天走了 x km／昨天在此／昨天未留足印」、不顯示最後定位時間、昨天是上個月時「本月」改「上月」、鎖定畫面「昨日 $…」。更新只排 00:10、09:00、13:00、19:00（`nextRefresh`，昨天的步數要等捷徑隔天送）。參數填「今天」＝舊的今天畫面（15 分鐘）；「一年前」照舊（看今天的一年前）。手寫字形加「昨上」（只重新產生 `glyphs.json`，其他圖不動），`ART_VER` 12。setup-automation.md D 節已改。**使用者要重新複製腳本貼到 Scriptable。** 沒有在模擬的 Scriptable 上跑過畫面（只檢查語法），等使用者看預覽。

**2026-11-22 小工具美化（工作分支 `claude/nice-pasteur-6gt4nv`，腳本版本 2026-11-22.14；2026-11-22 經使用者同意發布（.8、.12、.14 三次））：** 使用者一路調整：要美術設計 → 奶茶色系、文青風、**不要奶茶（珍珠杯）裝飾** → **復古紙張**（不要髒污、要逼真；參考圖：米灰舊紙、細顆粒、四周焦褐燒邊，**紋路要淡**）→ 地圖那側要**真實的放大鏡看地圖**（放大鏡外模糊；沒有地圖也要放一張地圖做同樣效果）→ **字體偏草書** → 右下角標示要融入主題 → **地圖要老舊地圖效果、路線像用筆畫的、紙紋要明顯（不是變淡）** → 老地圖要像**古地圖**（給參考圖：羊皮紙、褐色墨線、斜體地名，沒有彩色色塊）→ 左下步數圖示換**腳底板腳印 👣**（不是鞋印；使用者給了參考圖。`footprints()` 用 DrawContext 貝茲曲線畫：前寬、內側足弓凹、圓腳跟的整塊腳掌＋五根腳趾弧形排列、大拇趾在內側；左腳左上、右腳右下各往外撇約 17°）。目前做法：
- **圖片素材**（`scriptable/make-widget-art.py`，numpy＋Pillow 程式生成，不用網路素材）→ `public/widget/`：`paper-medium.jpg`、`paper-small.jpg`（舊紙）、`magnifier.png`（跟地圖卡片一樣大 140×132 點的 3 倍，透明背景：環形斷面光影的銅框、木紋木柄、銅套、影子，鏡片處挖空）、`glass.png`（鏡片邊緣暗圈、內緣亮邊、左上弧形反光）、`oldmap.png`（老地圖濾鏡：半透明泛黃斑駁、細顆粒、一直一橫摺痕、小斑點、四周變褐，跟卡片一樣大）。紙紋已調回明顯。跟 App 一起發布到 GitHub Pages；`vite.config.ts` 的 workbox `globIgnores: ['widget/**']`，App 不預先快取這些圖。腳本 `loadArt` 從 `APP_URL + widget/…` 下載一次存在 Scriptable 的 documentsDirectory（檔名含 `ART_VER`，換圖時加 1）；紙下載不到用 DrawContext 畫的米灰底，放大鏡下載不到就只有地圖。**要先發布 App，小工具才下載得到圖**。
- **古地圖（向量）**：`drawAntique` 抓 OpenFreeMap 向量圖磚（TileJSON `https://tiles.openfreemap.org/planet`，存一天；圖磚 `.pbf` 存在 cacheDirectory `ledger-vt/` 30 天，最細 14 層，更近就放大畫），腳本內建最小的 protobuf／MVT 解碼器（`decodeVT`，只讀 water、waterway、transportation、boundary、place、park；用 vt-pbf＋geojson-vt 產生的測試圖磚跟 @mapbox/vector-tile 比對 8443 個圖徵全部一致），自己畫：羊皮紙底、水面稍深＋海岸線往外淡掉的陰影、河、深褐墨水道路（大路雙線、遠看只畫大路）、斜體襯線地名（`name:zh` → `name`）。鏡片外是糊版本（線又粗又淡、地名錯開畫幾次）。向量抓不到就退回 OSM 圖片圖磚。OpenFreeMap 官網在開發環境連不到，**使用規定沒能讀官方文件確認**（App 本身已經用 OpenFreeMap 的樣式）。
- 地圖卡片（`rightCard`）：底圖＝**模糊的地圖**（DrawContext 不能模糊，用「低 4 層的 OSM 圖磚放大 16 倍」，範圍是鏡片的 4 倍）＋鏡片外也畫一條糊糊的路線（`blurryRoute`，幾層淡粗線）＋老地圖濾鏡（`ageMap`，鏡片裡用同一張濾鏡對齊位置）＋放大鏡圖＋右下角撕邊舊紙片（`drawTag`，DrawContext 畫）；鏡片＝圓形 stack（`LENS` r 38，比挖空的洞大 1 點蓋住接縫），裡面是清楚的地圖（放大 1.25 倍）＋**鋼筆路線**（`inkRoute`：原始點先微微手抖再 Chaikin 平滑，主線＋淡的第二筆、起點墨點、終點手畫圈）或目前位置手畫圈（`inkCircle`）＋玻璃反光圖。沒有任何定位時鏡片看台灣（`DEFAULT_VIEW` z7），紙片寫「今天／還沒有足跡」。放大鏡位置（CARD、LENS）在 Python 和腳本裡要一致。
- 字：日期與金額用 iPhone 內建草寫體 `SnellRoundhand-Bold`（`script()`，只有英文與數字）；日期「Sunday, Nov 22」；「今日支出　今天記了 N 筆」合成一行；中文用系統字。**iPhone 沒有內建中文草書字體，Scriptable 也不能下載字體**；給使用者三個方案（固定字做成圖片／在 iPhone 安裝字體／Worker 即時畫字），使用者選 2。查到的資料：iOS 13 起其他 App 要有「使用已安裝字體」權限才看得到字體 App 裝的字體，描述檔裝的字體有些 App 看得到；Scriptable 看不看得到**沒有確定的資料**，要實測。**採用霞鶩文楷 TC**（`CN_FONT = 'LXGWWenKaiTC-Regular'`，OFL，繁體 2.5 萬字、台灣常用地名字都有；志莽行書缺「記筆還帳莊區」等太多繁體字不用）。腳本所有中文都用 `cn()`，沒裝時 iOS 自動用系統字。給使用者的下載網址：`https://raw.githubusercontent.com/lxgw/LxgwWenkaiTC/main/fonts/TTF/LXGWWenKaiTC-Regular.ttf`（約 15 MB），安裝用 iFont（描述檔方式；App 的價格與目前畫面沒能從官網確認）。**等使用者回報 Scriptable 有沒有吃到字體。**
- 開發環境用 Playwright＋假的 Scriptable API（scratchpad）＋假圖磚＋相近的草寫字（Pinyon Script）看過；真的 OSM 模糊效果、Snell Roundhand 實際寬度、圓形 stack 跟放大鏡圖對不對得齊要在 iPhone 上確認。之前做過的版本（漸層膠囊、珍珠杯、文青米白＋拍立得、牛皮紙、金黃斑駁紙、DrawContext 畫的卡通放大鏡）都被使用者換掉，不要再提。
- **2026-11-22.8 實測：霞鶩文楷用 iFont（描述檔）裝了，Scriptable 抓不到（字體沒變）。** 改成**只做固定出現的字**（使用者的主意）：腳本 `GLYPH_SET` 列出固定字（＋數字、$ , . km），`make-widget-art.py <霞鶩文楷 ttf>` 把這些字的外形轉成簡化折線存 `public/widget/glyphs.json`（約 30 KB，48 字；授權 `LXGW-WenKai-OFL.txt` 一起放），腳本 `cnText` 下載後用 DrawContext 畫成圖片；字不在清單裡就用系統字。**不寫地名了**（使用者說不用地名）：紙片改「今天／在這裡」「今天／走了 X km」「今天／還沒有足跡」，`placeName` 拿掉。字體檔 15 MB 不放 repo，要重產 glyphs.json 時從 `https://raw.githubusercontent.com/lxgw/LxgwWenkaiTC/main/fonts/TTF/LXGWWenKaiTC-Regular.ttf` 下載。
- **地圖邊框要撕邊舊紙效果**（使用者給參考圖）：`mapframe.png`（卡片大小）＝撕邊輪廓（鋸齒＋偶爾缺口、右上左下捲角）外面畫上背景紙 `paper-medium` 對應位置那一塊（`CARD_POS` 338×158 裡的 (184, 14)，要跟腳本 mediumWidget 的 padding 一致；小工具大小不同時背景紙會等比縮放，計算過誤差 1～2 點）＋撕邊投影；裡面邊緣焦黃變深、一圈淺色毛邊。卡片改方形（拿掉 cornerRadius），順序：地圖 → 老地圖濾鏡 → 撕邊框 → 放大鏡 → 紙片（紙片往內移）。`oldmap.png` 的兩條摺痕改成 14 條揉紙皺褶。
- **右下角標籤要符合主題**：改成古地圖的**卷軸標籤** `tag.png`（104×28 點：舊羊皮紙、兩端圓柱光影的紙卷、雙線墨框、焦黃邊、影子），字一行置中寫在紙卷之間：「今天在這裡」「今天走了 X km」「今天還沒有足跡」（手寫字形，10.5 點）。下載不到用舊的撕邊紙片 `drawTag`。
- **字體改南構無恙行書**（使用者比較了十幾套行書、草書、楷書後選的；比較圖用 npm `@fontpkg/*` 的字體檔做）：只有簡體字，使用者要繁體 → **固定字句全部改用繁簡同形的字**：「今日支出　今天共 N 件」「今日支出　今日尚未支出」、紙片「今天在此」「今天走了 X km」「今天未留足印」、離線只留圖示、錯誤畫面標題用系統字。`GLYPH_SET` 跟著改，`glyphs.json` 42 字約 21 KB（加了 `asc` 欄位；字形較小所以 `CN_SCALE` 1.3、`CN_TRACK` 0.88）。授權：查不到這套字體自己的授權頁，同一家（南構字庫）其他字體寫「個人非商業免費、商用要買授權」；本 App 是自用，但字形檔放在公開網站，**已請使用者決定能否接受**。霞鶩文楷的 OFL 檔移除。字體檔不放 repo，從 npm `@fontpkg/nangouwuyangxingshu` 取得。
- **右下角標籤改成揉皺的舊紙片**（使用者給參考圖、說之前「太醜要認真描繪」）：`crumpled_tag()` 用 4 倍解析度、120 條 V 形折痕組成的高度圖＋左上低角度光照算明暗（`blur_np` 浮點模糊），紙色泛白偏米、撕邊有半透明纖維毛邊、越靠邊越黃、邊上幾塊焦斑、零星黃斑、影子。`TAG` 106×30。
- 2026-11-22.13～.14（2026-11-22 經使用者同意發布）：左下角步數、定位時間的數字改用英文草寫體 Snell Roundhand（`numText`，比中文大 3 點；使用者先要改數字、看了行書數字後說要英文字體）；「剩／超出」後面的金額也改草寫體。`GLYPH_SET` 多了冒號（43 字，目前用不到但無妨）。
- 已發布 2026-11-22.14（.12 時使用者接受無恙行書的授權狀況）。發布前預設分支多了另一個工作階段的兩個提交（旅程影片、路線切段），已 merge 進工作分支、測試 146 項通過才推。**待使用者：設每月預算、到設定頁重新複製腳本貼到 Scriptable（版本 2026-11-22.14），回報實機樣子**——古地圖（真的 OpenFreeMap 資料畫得怎樣、會不會太密）、模糊效果、放大鏡跟鏡片對不對齊、Snell Roundhand 寬度、腳印大小，以及**霞鶩文楷有沒有生效**（使用者已用 iFont 裝好字體；沒生效就改方案 1：固定字做成圖片）。

**2026-11-21～22 路線與耗電調整（工作分支 `claude/affectionate-maxwell-xwwddl`，每次都經使用者同意推到預設分支發布；最後版本 11/22 01:08）。使用者說「先這樣」暫停。細節見下方「路線改善」底下 2026-11-21 起的條目。待使用者實測：**
- 局部手繪修改路線（只畫錯的那一小段）、兩指縮放能不能用、修改後畫面不跳。
- 騎車停車後走路會切成兩段（停車處）。
- 迴轉不繞街區（Valhalla 已開 ignore_oneways／ignore_restrictions）。
- 小工具：今天還沒有點時顯示「今天在 ○○」（Worker 改了，腳本不用重貼）；小工具路線縮圖加地圖底圖（腳本 2026-11-21.2，使用者已貼上）。
- **還沒決定**：Overland Min Time 30s → 10s（使用者要「點多一點」，我建議 10s，等使用者改並觀察耗電）；耗電目標「一天 10% 以下」——電池頁的 14% 是占比不是整顆電池，換算約 9%，建議先把送出間隔 5 → 15 分鐘試，Auto-Stop 會漏短距離走路（使用者還沒回覆）。
- 地圖頁面板固定顯示「版本 MM/DD HH:MM」（建置時間），使用者用它確認有沒有更新。
- 已知：手繪修改只存在手機上不同步；面板公里數沒算短的走路段；停留地名只到「里」。

**第 4 階段（日曆、統計、旅程、軌跡圖、使用狀況）程式完成（2026-11-19），在工作分支 `claude/eloquent-faraday-9t5s59`，已合併到預設分支發布，等使用者到使用狀況頁執行 phase4.sql、在 iPhone 實測。細節見下方「第 4 階段」。**

**第 3 階段實測完成（2026-11-19）：背景定位存進雲端、地圖路線與「抵達／離開」、步數、小工具都正常；耗電可接受（見下方）。下一步：使用者決定是否進第 4 階段。**

第 3 階段（自動化）程式已完成（2026-11-18），工作分支 `claude/funny-carson-raa0uu`，經使用者同意已 fast-forward 合併到預設分支 `claude/confident-babbage-8nlxkb`（App 與照片伺服器都從預設分支自動部署）。下一步：使用者照 `docs/setup-automation.md` 一步一步設定並實測（A1、A2 已完成；B Overland 已設定：一鍵設定成功、Send Now 後 QUEUED 變 0。設定：Standard、100m、Min Distance 10m、Min Time 30s、送出間隔 5 分鐘、Show Background Location Indicator Yes。C1 快速記一筆已完成並測試成功（曾出現「網路連線中斷」，原因是標頭多了兩行空白，刪掉就好）；C2 步數已完成並測試成功；23:55 自動化已教；D Scriptable 預覽成功（等使用者放到主畫面、重新複製新版腳本）；C3 記下位置可選；隔天看 Overland 耗電，太耗再開 Pause Updates＋Resume with Geofence 200m）。**

### 第 3 階段的做法

- **認證**：背景定位 App、捷徑、小工具不能用帳號密碼，改用 App 產生的「自動化金鑰」（`ld_` 開頭、32 bytes 亂數）。Supabase 的 `api_keys` 只存 sha256 雜湊＋時區；金鑰本身存在手機 meta `auto.key`。每人一把，重新產生舊的就失效。
- **接收端**：掛在照片伺服器同一個 Worker（`worker/auto.js`，由 `photos.js` 轉給 `/auto/…`）。Worker 帶著金鑰用 publishable key 呼叫 Supabase 的 `auto_key_info`／`auto_write`／`auto_read`（`supabase/automation.sql`，security definer，只能碰固定幾張表）→ **不需要 service role key 或任何秘密**，Cloudflare 後台不用加設定。
  - `POST /auto/overland`（Bearer 金鑰，回 `{"result":"ok"}`，其他回應 Overland 會保留下次重送）、`POST /auto/owntracks`（Basic 密碼或 `?key=`，回 `[]`）、`POST /auto/location`、`POST /auto/entry`、`POST /auto/steps`、`GET /auto/widget?date=`、`GET /auto/photo/<id>`（小工具用縮圖）、`GET /auto/check`。
  - 軌跡點 id＝`auto-<毫秒>`，重送不會重複；步數只會變多（鎖定時讀到 0 不會蓋掉）。
  - 日期：Overland 的時間字串有時區就用它；其他用 `api_keys.tz`（App 每次同步後發現時區變了就更新）。手機同步下來時，`source:'auto'` 的軌跡點與 `source:'shortcut'` 的紀錄會用手機時區重算 `date`（`withLocalDate`）。
- **Overland 一鍵設定**：App 產生 `overland://setup?url=…&token=…&device_id=iphone`（Overland README 記載的設定網址）。
- **App 端**：
  - IndexedDB 升到第 3 版：新增 `steps`（每日步數，對應雲端 `daily_steps`）。雲端還沒建這張表時下載會跳過，不影響其他同步。備份 zip 多了 `steps`（舊備份沒有也能匯入）。
  - 時間軸與地圖（`src/lib/stays.ts`、`day.ts`）：背景定位的點不逐一列出，精確度 > 100 m 的點不用；路線去掉小於精確度（至少 25 m）的飄移；150 m 內待超過 10 分鐘＝停留 → 時間軸顯示灰字「抵達／離開 ○○」，地圖只標起點和停留。地點數＝停留＋手動定位＋有地點的紀錄。
  - 地圖首頁：有背景定位資料時，標出「最後位置」並在面板顯示「背景定位 HH:MM」（還沒停留滿 10 分鐘、也還沒移動時，至少看得出資料有進來；使用者 2026-11-18 第一次測試時畫面什麼都沒有，分不出有沒有收到）。
  - 停留的名稱（`stayNames.ts`）：附近的紀錄（記過的店名或地名）→ 記住去過的店 → 手機上的快取（meta `stay.names`）→ Nominatim。
  - 捷徑記的帳沒有地名，同步後自動補（每次最多 5 筆）。
  - 設定頁「自動化」區塊（`AutomationSection.tsx`）：複製設定 SQL、產生／重新產生金鑰、測試連線、一鍵設定 Overland、OwnTracks 網址、捷徑要貼的授權與網址、每月預算＋複製 Scriptable 腳本。
- **Scriptable**：範本 `scriptable/ledger-widget.js`，App 複製時填入網址、金鑰、預算、App 網址。中型（今日支出、本月預算進度、步數、最後地點、今天路線縮圖）、小型（今日支出＋預算；參數「一年前」→ 一年前的今天，有照片就當背景）、鎖定畫面長方形。沒網路時顯示上次的資料。
- **使用者回饋（2026-11-18）**：
  - 小工具：今天還沒離開起點 200 公尺時，右邊不畫路線，改顯示「今天在 ○○」（用 Scriptable 的 `Location.reverseGeocode` 查地名，查不到用最後一筆紀錄的地名）；沒有任何軌跡顯示「今天還沒有軌跡」。改了要使用者重新複製腳本貼上。
  - 點小工具打開主畫面的 App（不是 Safari）：捷徑「打開 URL」`webapp://d22967106-sudo.github.io/App/` 可以打開 App（Apple 沒有文件，網友回報、使用者實測；含 https:// 的寫法不行）。但 Scriptable 的 `widget.url` 和小工具設定的 Open URL 用 webapp:// 或 shortcuts:// 都會停在 Scriptable，所以腳本改成 `widget.url = URLScheme.forRunningScript() + '?open=1'`（Scriptable 自己的網址一定開得了），腳本收到 `open=1` 就 `Safari.open('shortcuts://run-shortcut?name=打開記帳日記')`，由捷徑（內容：打開 URL webapp://…）打開 App。使用者要建立同名捷徑。腳本版本 2026-11-18.6，使用者實測成功（Scriptable → 捷徑 → App）。也試過在 Scriptable 腳本裡直接 `Safari.open('webapp://…')`：沒反應，所以無法省掉捷徑那一跳；完全不經過 Scriptable 只有原生 App 小工具做得到（需要 Mac＋付費帳號，不在前提內）。
  - 設定頁「自動化」多了「檢查雲端收到的資料」：先同步，再顯示雲端最後收到的背景定位／步數（含伺服器收到時間）、手機上今天的背景定位點數與精確度範圍。用來遠端除錯（開發環境連不到 Supabase）。
  - 精確度門檻 100 → 200 公尺（Overland 設 Desired Accuracy 100m，室內可能超過 100）；地圖「最後位置」不看精確度。
  - 2026-11-19 00:43 使用者回報 23:55 步數自動化沒送到（雲端最後是 16:30 手動那筆）。查到手機鎖定時捷徑讀健康資料會失敗（Protected health data is inaccessible），所以改成：`/auto/steps` 的 `date` 可以填 `yesterday`；捷徑每次執行同時送今天和昨天；觸發改成「打開常用 App（LINE／Facebook）時」，那時一定解鎖。教學 C2 已改。使用者決定：捷徑只送「昨天」的步數（調整日期減 1 天 → 尋找健康樣本 開始日期 是 調整後的日期 → 總和 → JSON 加 date=yesterday），自動化改成「打開 Facebook 時」執行，23:55 那個刪掉。當天的步數要隔天才會出現。**2026-11-23 使用者說後來已改成今天、昨天都送**（捷徑同時送今天＝不填 date、昨天＝date=yesterday；Worker 兩種都支援），所以今天的步數在打開 Facebook、捷徑執行後就會上雲端，小工具再等 iOS 重畫。
  - 同時回報背景定位雲端最後一點是 11/18 15:54；但 Overland 畫面顯示 00:49 時 QUEUED 0、LAST SENT 3 分鐘前、最後位置在約 2 km 外 → Overland 有送、伺服器回了 ok，但沒存進雲端（懷疑格式解析失敗被當成無效點，資料可能已遺失）。處理：Worker 把最近一次 Overland 請求摘要存在 R2 `<user>/_debug/overland.json`，`GET /auto/debug` 可讀，App「檢查雲端收到的資料」會顯示；時間格式多支援 epoch 數字與 Date.parse；整批都看不懂時回 422（Overland 會保留資料重送）。待使用者回報 debug 內容（2026-11-19 01:xx 確認 Worker 已是新版；使用者明天移動後再測）。
  - 金額沒填按儲存＝0 元（輸入框提示本來就是 0）。
  - Scriptable 腳本第一行有版本（`版本 2026-11-18.2`），App 設定頁顯示目前版本（`SCRIPT_VERSION` 從範本讀出），改腳本時要改版本號，使用者才知道要重新貼上。
  - 0 元也能記帳：App 的金額可以填 0（`parseAmount` 允許 0，列表顯示「0」不加正負號）；捷徑金額填 0 記成 0 元的帳，留空才當日記。
- **實測結果（2026-11-19）**：
  - 背景定位：雲端有收到，路線與「抵達／離開」正常（11/18 沒存進去的問題已不再出現）。
  - 步數：使用者改成**按小工具時**順便送今天＋昨天的步數（小工具 → Scriptable → 捷徑「打開記帳日記」，使用者在這個捷徑裡加了記步數；那時一定解鎖），實測正常。
  - 小工具「今天在／路線」切換、點小工具打開 App 正常。
  - 耗電：到 21:56 全天用 53%（iOS 說與平常相似）；Overland 背景 21 時 18 分，占 7%（約全部電量的 4%）。使用者體感待機 12 小時約掉 30%。不需要開 Pause Updates／Geofence，維持現在的設定。
- **與規劃不同的地方**（技術限制）：iOS 捷徑「特定時間」自動化沒有每小時，「每小時補一個點」改成可選的幾個固定時間；已記在 plan.md。
- **測試**：`worker/auto.test.js` 15 項（格式解析、金鑰、重送、步數只增不減、小工具資料）；`supabase/automation.sql` 在本機 PostgreSQL 16 模擬 Supabase 的 auth／角色跑過（金鑰驗證、anon 不能直接讀表、不能呼叫 auto_user、不支援的表會拒絕）；停留偵測 4 項、同步 2 項；全部單元測試 88 項。Playwright 模擬 iPhone 13 看過地圖、回顧頁、設定頁；Scriptable 腳本用假的 Scriptable API 跑過中型與「一年前」。
- **沒辦法在開發環境確認的**：Overland 目前的設定畫面（官方文件網站連不到，只看了 GitHub 上的 README）、捷徑動作的繁中名稱、Scriptable 實機外觀、健康資料在鎖定時能不能讀。

### 第 2 階段（已完成）

**第 2 階段完成（2026-11-17），使用者已在 iPhone 實測：同步、照片上傳到 R2、大圖從雲端下載、離線補傳、刪除同步都正常。下一步：第 3 階段「自動化」，開新的工作階段來做。**

- 大圖畫質：使用者曾覺得從雲端下載的大圖「像素變低」，查證後是設計如此（顯示版長邊 2048、JPEG 80%，例如 1179×2556 的截圖變 945×2048），使用者接受，不改。
- 第 2 階段工作分支：`claude/start-phase-two-wqljng`（deploy.yml 已加入這個分支，使用者也已在 Settings → Environments → github-pages 開放這個分支；push 就會發布到 GitHub Pages）。
- **GitHub repo 的預設分支是 `claude/confident-babbage-8nlxkb`**，目前內容和 `claude/start-phase-two-wqljng` 相同（經使用者同意 fast-forward 合併過）。照片伺服器由 Cloudflare 從預設分支的 `worker/` 自動部署，所以**改 `worker/` 時要同步推到預設分支**（推到工作分支以外的分支前要先問使用者）。
- **Cloudflare 的 Production branch 原本是 `claude/start-phase-two-wqljng`（不是預設分支），第 3 階段推到預設分支時沒有自動部署；2026-11-18 使用者已改成 `claude/confident-babbage-8nlxkb`。** 注意：Cloudflare 的「Retry build」會重新部署那筆紀錄當時的舊程式，不會抓最新的。
- 照片伺服器：Cloudflare Worker `ledger-photos`，網址 https://ledger-photos.d22967106.workers.dev（`/health` 顯示 ok 表示設定正確）。Cloudflare Build 設定：Root directory＝`worker`，Build command＝`echo ok`，Deploy command＝`npx wrangler deploy`。R2 bucket `ledger-photos`。
- Supabase 專案網址 https://ouyvyqcfesoguhkjebsj.supabase.co，publishable key 已寫在 `worker/wrangler.toml` 的 [vars]（公開值）；App 裡的雲端設定由使用者自己貼上。Confirm email 已關閉。
- Supabase 的 **Allow new users to sign up** 已關閉（使用者 2026-11-17 確認）。
- 開發環境連不到 workers.dev、github.io、supabase.co（代理擋掉），只能靠使用者回報或 GitHub Actions 的結果確認。
- 第 3 階段開始前要知道：背景定位 App（Overland／OwnTracks）要能把軌跡送進 Supabase 的 `track_points` 表（格式見下面「資料表」）；可能需要一個接收端（Supabase Edge Function 或在現有 Worker 加路由）把它們的格式轉成 `{id, updated_at, deleted, data}`。Scriptable 小工具可用 `entries` 的 `date` 欄位查當天資料。**動手前先查這些 App 目前的最新版本與設定方式**。

### 第 2 階段的做法

- **登入**：Supabase **電子郵件＋密碼**（建立帳號／登入兩個按鈕；Supabase 要關閉 Confirm email）。原本做的是信箱數字驗證碼，但 Supabase 從 2026 年 6 月起新的免費專案**不能改登入信範本**（要先設定自訂 SMTP），預設信裡只有連結，連結又會開到 Safari 而不是主畫面 App（儲存空間分開），所以改成密碼。不用 supabase-js，自己呼叫 REST（`src/lib/cloud.ts`），session 存在 IndexedDB meta（`cloud.session`），快過期自動 refresh，refresh 失敗就要求重新登入。
- **雲端設定**（Supabase 網址、公開金鑰、照片伺服器網址）在 App 裡輸入，存在 meta（`cloud.config`），沒有寫死在程式裡。
- **資料表**（`supabase/schema.sql`）：entries、summaries、track_points、places、photos 五張表格式相同：`user_id, id, updated_at(毫秒), deleted, data(jsonb＝App 的整筆資料), server_updated_at`；主鍵 (user_id, id)；RLS 只能讀寫自己的；trigger 設 server_updated_at，且「比較舊的 updated_at 不會蓋掉比較新的」。entries／track_points 另有由 data 產生的 `date` 欄位，給第 3 階段小工具查詢用。每日總結的 id＝日期。
- **同步**（`src/lib/sync.ts`）：
  - IndexedDB 升到第 2 版：新增 `outbox`（待上傳佇列，只記「哪張表哪一筆改過」）與 `displayCache`（大圖暫存）。升版時把第 1 階段的舊資料全部排進佇列。
  - 所有本地寫入（saveEntry、deleteEntry、saveSummary、track、putPlace、restoreAll）在同一個交易裡排進佇列。上傳時讀最新內容 upsert；本地已不存在就送 `deleted=true`。
  - 下載：每張表記住上次的 `server_updated_at`（meta `sync.cursor.<user>.<table>`），只拉之後改過的。本地還有沒上傳的修改就保留本地；雲端標成刪除就刪；否則雲端 updated_at 比較新才覆蓋。
  - 觸發時機：App 開啟、本地修改後 3 秒、回到前景、恢復網路、開著時每 5 分鐘；設定頁有「立即同步」。
- **照片**：上傳時先把縮圖、顯示版傳到 Worker，成功後才寫 photos 資料表，並把手機上的顯示版移到「大圖暫存」（不再永久佔空間）。其他裝置同步下來只有照片資料，縮圖會自動下載存在手機；大圖點開才下載並放暫存。暫存上限預設 200 MB（可選 100 MB～2 GB），超過刪最久沒看的；可手動清除。「暫停照片上傳」開關（iOS 偵測不到 Wi-Fi）。
- **備份匯出**仍是 ledger-diary-backup v1：縮圖＋手機上有的大圖（含暫存）；登入後可勾「包含雲端上的大圖」逐張下載放進 zip。照片資訊多了 `uploaded`，thumbFile 可能是 null。
- **測試**：`src/lib/sync.test.ts` 用假的 Supabase＋照片伺服器測 8 項（舊資料升級排隊、登入／建立帳號錯誤訊息、上傳＋另一台裝置下載、刪除同步、衝突處理、暫停照片上傳、token 換新／過期、暫存上限）。全部單元測試 67 項。設定頁用 Playwright 模擬 iPhone 13 走過設定→建立帳號→同步流程。

### 第 1 階段（已完成，使用者已在 iPhone 實測確認）

- 程式在分支 `claude/confident-babbage-8nlxkb`（React + TypeScript + Vite，Leaflet、idb、fflate、vite-plugin-pwa）。
- 注意：從 Safari 網址列開是網頁介面；「加入主畫面」後從圖示開才是全螢幕。
- 發布：`.github/workflows/deploy.yml` 會在 push 時 build 並發布到 GitHub Pages。
  已上線（repo 已公開、Pages Source 已設為 GitHub Actions）：https://d22967106-sudo.github.io/App/
- 下一步：使用者實測回饋 → 修正 → 進第 2 階段（雲端）。

### 實測回饋修正（第 1 輪）

- 地圖顏色不好看 → 新增 4 種地圖樣式（地圖右側「樣式」按鈕或「統計」分頁切換，選擇存在 IndexedDB，`src/lib/mapStyles.ts`）：
  - **奶茶淡色（預設）**：OpenFreeMap 向量地圖（positron），由 `src/lib/vectorStyle.ts` 依圖層種類重新上色成焦糖奶茶配色，地名中文優先
  - 清爽彩色：OpenFreeMap liberty，地名中文優先
  - OSM 原版、OSM 奶茶（點陣圖磚）
  - 向量地圖用 MapLibre GL（透過 @maplibre/maplibre-gl-leaflet 掛在 Leaflet 上，Leaflet 架構不變）；載入失敗時自動改用 OSM 奶茶。
  - 原本用的 CARTO 圖磚實測顯示「API key required」（現在要金鑰），已移除。
- 店名搜尋看起來不能用 → ① 店名欄可打字篩選附近店家，按放大鏡或鍵盤「搜尋」查 2 公里內的店名 ② 顯示查詢中／查不到／失敗可重試的狀態 ③ Overpass 三台伺服器輪流（overpass-api.de → overpass.kumi.systems → overpass.private.coffee），每台 9 秒逾時 ④ 附近範圍 150 → 200 公尺。
- 實測「搜尋失敗」（Overpass 用名字搜尋太慢／太忙）→ 打字搜尋改成依序：**Nominatim search**（限定附近 2 公里方框）→ **Photon**（photon.komoot.io）→ Overpass；逾時改用自己的 AbortController（不依賴 AbortSignal.any）。失敗時在狀態列用小字列出每個服務的失敗原因（例如「nominatim：HTTP 429」），方便截圖回報。
- 使用者決定**不需要自動列出附近店家** → 已移除（新增紀錄時不再自動查 Overpass）。保留「記住去過的店」（手機本地資料，附近 300 公尺內記過的店）與打字搜尋。plan.md 第 8 節已更新。
- 「時間要能調整」（常常事後補記）→ 新增紀錄頁的時間改成看得到的日期＋時間兩個欄位，加上「現在／1 小時前／3 小時前／昨天」快速按鈕；存檔後地圖跳到那一天。
- 「搜尋範圍 2 公里太小」（常常到家才記帳）→ 店名搜尋改成約 30 公里內、近的排前面，連鎖店的不同分店都會列出（Overpass 備案最多 8 公里，太大會逾時）。點選搜尋結果後，紀錄的地點改成那家店的位置並重新查地名（不會記成家裡）。
- 「地區＋店名」搜尋（`src/lib/areaQuery.ts`）：「嘉義幸福」→ 在嘉義市＋嘉義縣找「幸福」；「嘉義市東區幸福」→ 只找東區（查不到區就退回整個縣市）；「京都 抹茶」→ 空格隔開，前面可以是任何地名；開頭不是縣市就照舊搜附近 30 公里。地區範圍用 Nominatim 查 boundingbox（快取），再在範圍內依序用 Nominatim → Photon → Overpass 找店。誤判時可按「不是地區？整串當店名搜尋」。沒有定位時也能用地區搜尋。
- App 圖示換成使用者選定的設計：焦糖色底、手繪線條地球（亞洲／大洋洲這一面，自己畫的）、地球下方一個錢袋（形狀照使用者給的參考圖描出，面積＝地球的 10%，底部離地球下緣 14px）、左上鉛筆、右上大頭針插在地球上。原始檔 `public/favicon.svg`，PNG（180／192／512）由它產生。iPhone 主畫面要刪掉再重新「加入主畫面」才會換圖示（刪掉主畫面 App 可能連資料一起刪，要先匯出備份）。

### iPhone 實測回饋（第 2 輪）

- 實測結果：照片 4～5 張不會慢；加入主畫面、離線、匯出／匯入都正常。
- 找不到店（OSM 在台灣很多小店沒有資料，任何免費搜尋都找不到）→
  - **地點可以改**：新增紀錄頁「地點」區塊可「輸入地址」，用 Nominatim 查座標（門牌查不到就去掉門牌改找那條路，並提示「先定在那條路上」）；地點下方顯示地址。
  - **選搜尋到的店會自動帶入地址**（reverse geocode zoom 18，台灣地址格式「嘉義市東區中山路123號」）。
  - **從 Google 地圖／Apple 地圖「分享 → 複製」貼到店名欄**：自動拆出店名＋地址並定位（`src/lib/sharedPlace.ts`）。貼上時讀剪貼簿原文保留換行；換行被吃掉時從縣市名切開。只有短網址讀不到內容（瀏覽器不能跨網域讀 maps.app.goo.gl），會提示改用分享→複製或輸入地址。
- 金額輸入時自動加千分位逗號。
- 「打卡」改名「定位」（按鈕圖示改成定位準星）。

### iPhone 實測回饋（第 3 輪）

- 「定位不用記錄」→ 地圖首頁的「定位」按鈕改成只把地圖移到目前位置、顯示藍色圓點，不寫入 track（舊資料裡的定位點仍會顯示）。`addTrackPoint` 目前沒有地方呼叫，第 3 階段背景定位會用到。
- 「600嘉義市東區芳草里芳安路3號」找不到 → `parseTwAddress` 拆出縣市／區／路／門牌，去掉郵遞區號、村里、鄰；`geocodeAddress` 依序試：完整地址 → Nominatim 結構化查詢（路＋門牌、縣市）→ 路＋區＋縣市 → 路＋縣市 → Photon。門牌查不到時定在那條路上並提示。
- 在店名欄貼上「只有地址」的文字（有縣市＋門牌號）→ 直接拿去定位，不當店名。
- 「能手動拖動嗎」→ 新增紀錄頁「地點」多了「在地圖上調整」：全螢幕地圖、大頭針固定在中間，拖動地圖對準後按「確定位置」，再自動查地名與地址（`src/components/MapPicker.tsx`）。底圖邏輯抽成 `useBaseLayer`，跟首頁地圖共用樣式。注意：`useBaseLayer` 必須寫在「建立地圖」的 effect 之後（effect 依順序執行），否則地圖還沒建好、底圖加不上去（實測「拖動時看不到地圖」就是這個 bug，已修）。

### 程式結構

- `src/lib/`：資料與邏輯（`db.ts` IndexedDB、`types.ts` 資料模型、`currency.ts`／`rates.ts` 多幣別、`geocode.ts` 地名與附近店家、`places.ts` 記住去過的店、`photos.ts` 壓縮與 EXIF、`backup.ts` 匯出入、`day.ts` 路線與統計）
- 第 2 階段新增：`src/lib/cloud.ts`（雲端設定、登入、Supabase REST、照片伺服器）、`src/lib/sync.ts`（同步與大圖暫存）、`src/pages/CloudSection.tsx`（設定頁的雲端同步區塊）、`supabase/schema.sql`、`worker/photos.js`、`docs/setup-cloud.md`
- `src/pages/`：`MapPage` 地圖首頁、`EntryPage` 新增／編輯紀錄、`DayPage` 一天的完整回顧、`CalendarPage` 日曆、`StatsPage` 統計、`TripPages` 旅程／軌跡圖、`SettingsPage` 設定與備份、`UsagePage` 使用狀況（第 4 階段）
- 測試：`npm test`（單元測試 39 項）；瀏覽器端對端測試用 Playwright 模擬 iPhone 13，所有外部服務都用假資料（腳本沒放進 repo）

### 第 1 階段的做法與決定

- 路線＝當天「打卡點」＋「有地點的紀錄」依時間連直線；第 3 階段背景定位的軌跡點也寫進同一個 `track` 資料表。
- 地圖圖磚加上褐色濾鏡接近焦糖奶茶色；去過的圖磚由 Service Worker 暫存（最多 3000 張、60 天）。
- 匯率來源：open.er-api.com（主要）、jsDelivr 的 fawazahmed0 currency-api（備用），一天抓一次存在 IndexedDB；抓不到時可手動輸入。
- 照片：縮圖長邊 400px、顯示版長邊 2048px，優先 WebP，瀏覽器輸出不了就用 JPEG 80%（第 1 階段兩種都存在手機上）。
- 地點數：120 公尺內算同一個地點。記住去過的店：同名且 150 公尺內算同一家。
- 底部「統計」分頁暫時放本月合計＋資料備份（匯出／匯入 zip）。

## 討論與設計（已完成）

- [x] 功能與架構討論（見 `docs/plan.md`）
- [x] 介面預覽圖 6 張：https://claude.ai/artifact/MoLY5v8m1ALEKzBC1dL9Ff
- [x] 配色定案：B 焦糖奶茶，已套用到預覽圖
- [x] 「怎麼實現」資料流圖與功能表（在同一份預覽裡）
- [x] 日曆頁、統計頁的預覽圖（2026-11-19 補上，第 5 列：7 日曆、8 統計、9 旅程列表、10 建立旅程、11 生成旅遊軌跡圖）

## 第 1 階段：核心 App

- [x] 專案骨架（PWA manifest、Service Worker、GitHub Pages 發布）
- [x] 地圖首頁（Leaflet＋OSM、當天路線、標記、下方時間軸面板）
- [x] 日期切換
- [x] 新增紀錄（支出／收入／只寫日記、金額、分類、日記、時間）
- [x] 自動定位＋地名
- [x] 店名搜尋＋記住去過的店（自動列出附近店家已依使用者要求移除）
- [x] 多幣別與匯率
- [x] 照片選取與壓縮（暫存本地）
- [x] 一天的完整回顧（每日總結＋時間軸）
- [x] 定位按鈕（原「打卡」；使用者決定：不記錄，只把地圖移到目前位置並顯示圓點）
- [x] 本地資料庫（IndexedDB）
- [x] 匯出備份
- [x] 使用者在 iPhone 上實測（搜尋、照片、加入主畫面、離線、匯出匯入、地址與拖動調整位置都確認過）

## 第 2 階段：雲端

- [x] Supabase 資料表、RLS（`supabase/schema.sql`）、電子郵件＋密碼登入
- [x] 同步與離線佇列
- [x] R2 照片上傳（`worker/photos.js`，Worker＋R2 綁定）、縮圖／顯示版、大圖暫存
- [x] 設定教學 `docs/setup-cloud.md`
- [x] 使用者註冊 Supabase／Cloudflare 並設定（2026-11-17；照片已確認存到 R2）
- [x] 使用者在 iPhone 上實測（登入、同步、照片上傳與大圖下載、離線後補傳、刪除同步）

## 第 3 階段：自動化

- [x] 背景定位接收入口（Overland／OwnTracks）— `worker/auto.js`、`supabase/automation.sql`
- [x] 捷徑教學：快速記一筆、每晚步數、記下位置（`docs/setup-automation.md`）
- [x] Scriptable 小工具（`scriptable/ledger-widget.js`，App 設定頁複製）
- [x] 時間軸「抵達／離開」、步數顯示
- [x] 部署：已推到預設分支（App 由 GitHub Actions、照片伺服器由 Cloudflare 自動部署；照片伺服器是否部署成功要使用者按「測試連線」確認）
- [x] 使用者執行 automation.sql、產生金鑰、設定 Overland／捷徑（記一筆、記步數）／Scriptable（2026-11-18）
- [x] 使用者在 iPhone 上實測一整天：出門的路線與「抵達／離開」、步數（改成按小工具時送）、Overland 耗電、小工具「今天在／路線」切換（2026-11-19）
- [ ] （可選）C3 記下位置捷徑
- [x] App 名稱改「摳摳手帳」（2026-11-19）：標題、manifest、設定頁底部、備份檔名、小工具標題（腳本版本 2026-11-19.1，要重新貼上）。**捷徑名稱「打開記帳日記」與 Scriptable 腳本名稱當時沒改**（2026-11-21 使用者已把捷徑改成「打開摳摳手帳」，範本已跟著改）。程式碼註解、repo 名稱、備份格式 `ledger-diary-backup` 不變。在工作分支 `claude/eloquent-faraday-9t5s59`，要合併到預設分支才會發布。

## 第 4 階段：進階

使用者 2026-11-19 決定：做日曆、統計、旅程、旅遊軌跡圖、使用狀況頁（照示意圖第 5 列；設定搬到統計頁右上齒輪、旅程自動建議「離家超過 50 公里的連續幾天」都同意）。掃發票先不做；停留提醒不做；軌跡精簡不做（使用者一天約 71 個背景定位點，一年約 10～15 MB，500 MB 夠用 30 年以上，使用狀況頁會顯示實際用量）。

- [x] 日曆（`src/pages/CalendarPage.tsx`，`#/calendar?m=YYYY-MM&d=日期`）：每天支出、第一張照片小縮圖、日記小圓點、旅程橫條；點一天顯示摘要（支出、步數、地點、照片、日記開頭）→「打開這一天」到地圖。
- [x] 統計（`src/pages/StatsPage.tsx`，`#/stats?p=YYYY-MM` 或 `YYYY`）：月／年切換、支出收入結餘、跟上個月同期（本月）或整個上個月比、每日（年：每月）支出長條＋平均線（點長條跳到那天／那個月）、分類（點開看明細，最多 30 筆）、平均步數／移動距離／地點／照片。計算在 `src/lib/stats.ts`。
- [x] 設定搬到 `#/settings`（統計頁右上齒輪，原本的 `OtherPages.tsx` 改名 `SettingsPage.tsx`），多了「使用狀況」入口。
- [x] 旅程（`src/pages/TripPages.tsx`、`src/lib/trips.ts`）：
  - 資料：IndexedDB 升第 4 版新增 `trips`（`Trip`：name、start、end、dayTitles、coverPhotoId），同步到雲端 `trips` 表（`supabase/phase4.sql`）；雲端還沒建表時旅程留在手機（佇列不清掉），旅程頁會顯示「旅程還沒同步到雲端」→ 點了到使用狀況頁複製 SQL。備份 zip 多了 `trips`。
  - 列表 `#/trip`：封面（有選照片用照片，否則軌跡縮圖）、日期、花費、公里、照片數。
  - 自動建議：家＝最常過夜的地方（每天最早／最晚的位置，約 2 km 一格，至少 3 次）；某天任何一點離家 > 50 km 就算外地；連續 ≥ 2 天、已經回家（最後位置不在外地、結束日 < 今天）、沒跟現有旅程重疊、沒按過「不用」（meta `trip.dismissed`）才建議；名稱取紀錄地名裡最常出現的縣市（去掉市／縣）。
  - 建立／編輯 `#/trip/new?s=&e=&n=`、`#/trip/<id>/edit`：名稱、日期（最多 60 天）、每天小標題、封面照片、刪除（不刪紀錄）。
  - 旅程地圖 `#/trip/<id>`：每天一種顏色的路線（`MapView` 多了 `routes`）、總花費／公里／照片／紀錄、外幣合計、總步數、每天花費長條（點了到那天的回顧頁）。
- [x] 旅遊軌跡圖（`src/lib/poster.ts`，`#/trip/<id>/poster`）：canvas 畫 1080×1350（4:5）或 1080×1920（9:16）PNG；底圖（使用者 2026-11-19 要求把「只有路線」換掉）：**奶茶淡色地圖（預設）**＝跟地圖首頁一樣的 OpenFreeMap 向量地圖，用 MapLibre 在畫面外（opacity 0 的 div、preserveDrawingBuffer、pixelRatio 1、zoom 減 1 因為 512 px 圖磚）畫好、等 idle 再貼進 canvas，右下標 © OpenFreeMap © OpenStreetMap；**淡色地圖**＝OSM 圖磚＋米色 multiply＋淡底色。失敗時依序退到淡色地圖 → 只有路線並提示（圖磚全部載入失敗也算失敗）。開發環境用假的樣式（geojson 方塊）確認過貼上的位置和路線對得上；顯示花費（關掉改顯示步數）、顯示地名（每天離起點最遠、有地名的紀錄，同名或太近的不重複標）。按「分享／儲存到照片」叫出 iOS 分享選單。
- [x] 使用狀況（`src/pages/UsagePage.tsx`，`#/usage`）：雲端資料庫大小（`usage_stats()`＝`pg_database_size`，含固定開銷）＋各表筆數與大小、照片空間（Worker `GET /usage` 列 R2 `<user>/` 加總，最多 10 萬個檔）、照現在的速度還能用幾年（資料滿 14 天才估）、手機上的空間與筆數。流量不顯示（要管理金鑰）。
- [x] 測試：`src/lib/phase4.test.ts` 10 項、`worker/usage.test.js` 2 項，全部 102 項；`phase4.sql` 在本機 PostgreSQL 16 模擬 Supabase 跑過（可重複執行、別人看不到、anon 不能呼叫 usage_stats）；Playwright 模擬 iPhone 13 用假資料看過日曆、統計（月／年／展開分類）、設定、使用狀況、旅程列表／建議／新增／編輯／地圖、軌跡圖預覽與輸出的 PNG，沒有錯誤。
- [x] 發布：已合併到預設分支 `claude/confident-babbage-8nlxkb`（App 與照片伺服器都從那裡自動部署）。使用者 2026-11-19 同意：**以後功能做完、測試通過就可以直接合併到預設分支發布**（fast-forward）。
- [ ] 使用者要做：發布後到「統計 → 齒輪 → 使用狀況」按「複製設定 SQL」，在 Supabase SQL Editor 執行（建立 trips 表與 usage_stats）。
- [ ] 使用者 iPhone 實測：日曆、統計、旅程建議、旅程地圖、軌跡圖（特別是「淡色地圖」能不能出圖、分享選單能不能存進相簿）、使用狀況的數字。
- 沒辦法在開發環境確認的：OSM 圖磚實機能不能畫進 canvas（開發環境連不到）、iOS 分享選單存圖、Supabase 上 `pg_database_size` 的實際數字、Cloudflare 免費方案列 R2 的速度。
- [x] 2026-11-19 使用者實測：奶茶淡色地圖軌跡圖成功。
- [x] 每天顏色：使用者看過示意圖（介面預覽 15、16）後選「**咖啡色 10 色 × 實線／虛線**」（2026-11-19）：濃縮、肉桂、燕麥奶、杏桃奶茶、紅茶磚、黑糖、玫瑰可可、蜂蜜拿鐵、摩卡、焦糖（`DAY_COLORS`，順序排過讓隔天兩色 CIEDE2000 ≥ 15、任兩色 ≥ 12；使用者覺得第一版的前 3 個深咖啡太像，改成深色只留 1 個）；第 11–20 天同色虛線（`dayDashed`），超過 20 天才重複。地圖（Leaflet dashArray）、軌跡圖（setLineDash，圖例也畫虛線）、旅程縮圖、每天的小圓點（虛線圈）都有。原本 plan.md 的藍橘綠紫黃已不用。
- [x] 地圖出處：使用者選「可以關掉、出處寫在貼文裡」，要求先查清楚。開發環境連不到 osmfoundation.org／openstreetmap.org／openfreemap.org，只能用搜尋結果（多為草稿與第三方整理）：OSMF 2021 指引對靜態圖片的豁免只有「少於 100 個圖徵或面積小於 1 萬平方公尺」，旅遊軌跡圖不符合；較大的靜態圖片看起來要標在圖上，「寫在貼文裡」是否可以**沒有查到明確的官方允許**。OpenFreeMap 要求的完整字樣是「OpenFreeMap © OpenMapTiles © OpenStreetMap」。做法：出處改小、改淡（15px、75% 不透明），字樣補上 OpenMapTiles；加「顯示地圖出處」開關（預設開），關掉時提示「只自己留存可以關；要發到網路上建議打開」。
- [x] 軌跡影片（2026-11-19，照示意圖 12、13）：`poster.ts` 拆成 `prepare`（底圖只畫一次到 `base` 畫布、路線先投影並算累積長度）＋`drawFrame`（一格畫面）；圖片＝最後一格。影片時間軸 `videoFrameAt`：開場 1.5 秒（標題 0.8 秒淡入、地圖空的、數字 0）→ 一天一天畫（路線照長度畫出來、左上角「Day n · 小標題或日期」標籤、公里／照片／花費／步數照每天累加，地點數照比例）→ 最後 3 秒定格、地名出現。`recordVideo`：canvas.captureStream(30)＋MediaRecorder（優先 video/mp4 avc1，否則 webm，8 Mbps），錄的時候畫布放在預覽框裡邊錄邊看，requestAnimationFrame 畫，離開頁面就取消。軌跡圖頁上方切換「圖片／影片」；影片可選 9:16（預設）／4:5、10／15／20 秒；錄好可播放、分享／儲存、重新錄製。瀏覽器不支援 MediaRecorder 時提示只能輸出圖片。Playwright（Chromium）錄出 10 秒 1080×1920 MP4 約 650 KB。**iPhone 實機還沒測**（Safari 的 MediaRecorder 輸出、存相簿、錄影時螢幕不能關）。
  - **影片放照片＋自動判斷長度**（2026-11-22 使用者要求：依照片量生成更久，選項叫「自動判斷」，最長 600 秒，錄之前先問照片量與預估容量）：長度多「自動判斷」（預設）＝開場 1.5＋結尾 3＋每天 1.5 秒＋每張照片 1.2 秒，至少 10、最多 600 秒，超過就平均挑（`posterTimeline.ts` 的 `planVideo`／`pickEvenly`）；10／15／20 秒時照片最多占畫路線時間 6 成、每張 1～1.5 秒。時間軸：每天的路線依那天的照片張數切幾份，畫完一份路線停住、照片從拍的地方放大到地圖中間（白框、陰影、地圖變暗）停一下再縮回去，播過的照片在拍的地方留小圓圖（沒有地點的照片只在中間彈出）。照片＝旅程日期裡紀錄的全部照片照時間排；用**顯示版**（`loadDisplay`：手機上→暫存→雲端下載），拿不到用縮圖，都沒有就不放並提示。錄之前 `confirm` 顯示：照片幾張（全部放／平均挑幾張）、影片長度、預估大小（`estimateVideoBytes`：不動的部分 0.6 Mbps＋照片部分位元率的一半）、要從雲端下載幾張與流量（每張約 375 KB）。記憶體：大圖邊錄邊解碼（只留正在播＋接下來 3 張，縮到長邊 1080），小圓圖錄之前先做好。超過 60 秒位元率 8 → 4 Mbps；錄影時要求螢幕不關（Wake Lock，不支援就算了）。Playwright（Chromium）實錄：8 張 17 秒 4.3 MB（預估 5.1）、60 張 80 秒 16.4 MB（預估 17.7）；600 秒照片全滿估計約 150 MB。測試加 4 項（全部 146）。**iPhone 實機待測**：Safari 錄長影片會不會中斷、檔案實際大小、存相簿。
  - 2026-11-22 使用者回報：**改過的路線沒有用在影片裡**（旅程的路線是 `summarizeTrip` 用 `buildRoute` 從原始點連的）。新增 `src/lib/dayRoute.ts` 的 `drawnDayRoute(date)`：跟地圖頁同樣的規則（延續點 → 停留 → 切段 `applyCuts` → 交通方式（手動優先）→ 手繪修改的線優先，否則貼齊道路（`snapLeg`，有快取就不用連網），再不然原始點），一段一段接成一天的線；沒有背景定位移動的日子照舊。`TripPages` 的 `useDrawnRoutes`：**旅程地圖**與**軌跡圖／影片**都改用它（算好之前軌跡圖預覽顯示轉圈、不能錄）；旅程列表的小縮圖不改（不想為了縮圖去連貼齊服務）。地圖頁本身的程式沒動，**之後改地圖頁畫線規則時，`dayRoute.ts` 要一起改**。已知：公里數仍是原始點算的（手繪修改後地圖頁卡片的距離會變，但旅程統計與軌跡圖上的公里不變）。Playwright 試過：手繪修改成繞一大圈，旅程地圖與軌跡圖都照修改後的線畫。使用者再要求「生成旅程也要修改後路線」→ 旅程列表的小縮圖也改用 `drawnDayRoute(date, { offline: true })`（貼齊道路只用存過的結果 `snapLegCached`，不連網；沒存過的段畫原始點）。
- [x] 旅程可以由好幾段不連續的日期組成（2026-11-19，照示意圖 14）：`Trip.segments`（好幾段 start/end；只有一段時不存，舊資料相容）、`start`/`end`＝最早／最晚；小標題改存 `titles`（key 是日期，日期增減不會對錯天；舊的 `dayTitles` 照順序對應，儲存時轉成 titles）。`trips.ts`：`normalizeSegments`（排序、重疊或相連就合併）、`tripSegments`、`tripDates`（只算有出門的日子）、`tripDaysText`（「7 天（3 段）」）、`mergeTrips`。統計只算旅程裡的日子（中間沒出門的日子的紀錄不算）；自動建議檢查每一段有沒有重疊。編輯頁：每段一列（第 n 段 ✕＋兩個日期）、「＋ 加一段日期」（預設接在最後一段後一天）、「＋ 併入其他旅程」（勾選，儲存時把被併入的旅程刪掉，紀錄照片不動，小標題與封面帶過來）；最多 90 天。旅程地圖與編輯頁每段之間有虛線分隔；日曆每段各一條橫條。
- 注意：`poster.ts` 會載入 `mapStyles.ts`，它一載入就讀 IndexedDB；單元測試只能 import 不碰資料庫的檔案（影片時間軸因此放在 `posterTimeline.ts`）。2026-11-19 曾因此讓 GitHub Actions 的測試失敗、發布中斷一次，已修。
- [x] 路線改善（2026-11-19 討論後使用者確認開工；騎**機車**，來回同一條路畫成兩條線，原因是 Overland 30 秒一點、時速 30～40 km 時點距 250～330 m，直線連接抄捷徑。不做：更耗電的設定、自動認出家、更嚴的過濾）：
  - **接上前一天的最後位置**（`legs.ts` 的 `carryPoint`／`withCarry`，`db.getTrackBefore` 看前 14 天）：前一天最後一個可用的背景定位點，變成今天 0 點的「延續點」（`TrackPoint.carriedFrom`，不存檔、只在地圖頁用）。今天沒收到點時地圖顯示「整天在這裡（最後更新 11/16 22:10）」，面板寫「背景定位 11/16 22:10」；今天有出門時路線從那裡開始、「出發」標記用第一段的出發時間。
  - **一天切成好幾段移動**（`computeLegs`）：停留之間的空檔是一段，少於 200 m 不算；每段有距離、時間、平均／最高時速（最高時速只看相隔 20 秒以上的兩點）。時間軸多了「移動 · A → B（距離 · 時間 · 交通方式）」那一列，「離開 ○○」併進去。點那一列或點地圖上的線（`MapView` 的 `routes` 可以帶 id、看不見的粗線好點）就只亮那段（深咖啡、其他變淡）、地圖對準那段（`focus`）、面板收到 150 px，上方卡片：時間、距離、花了、平均、交通方式、上一段／下一段／看全天。
  - **交通方式**：自動判斷（`guessMode`：平均 < 7 km/h＝走路、最高 > 90 km/h＝不貼齊、其他＝預設）；卡片上可手動改（存 meta `route.legModes`，key＝日期/段 id＝`leg-<出發毫秒>`）；設定頁「路線」：貼齊道路開關、預設交通方式（預設機車），存 meta `route.settings`。
  - **貼齊道路**（`snap.ts`）：GET `https://valhalla1.openstreetmap.de/trace_route?json=`（`encoded_polyline` 6 位小數、`shape_match: map_snap`、costing：機車 motor_scooter／汽車 auto／走路 pedestrian／公車 bus），每次間隔 1.1 秒、一次最多 250 點（太長切開）；結果存 meta `snap.<mode>.<點的雜湊>`，同樣的點不再送；失敗記下來 1 小時內不重試、畫原本的直線；貼齊後比原本長 2.5 倍以上＝比對錯了，不用。地圖左上角小標籤：已貼齊道路（機車）／貼齊道路中…／部分路段沒有貼齊。
  - 測試：`src/lib/legs.test.ts` 7 項（切段、飄移不算、猜交通方式、延續點、polyline 編解碼、Valhalla 假伺服器＋快取＋失敗），全部 116 項；Playwright 用假的 Valhalla 回應看過切段、選一段、改交通方式、延續點、設定頁。
  - 2026-11-19 使用者 iPhone 實測：**貼齊道路成功，路線「準確多了」**（Valhalla 從 iPhone 連得到）。
- [ ] 2026-11-21 使用者回報兩個問題（第 1 個已修改待實測、第 2 個待使用者回覆）：
  1. **短距離走路沒畫進路線**：截圖是 11/21 09:57，面板「背景定位 07:59」、0.2 km。App 端可能吃掉短距離的地方：停留半徑 150 m（家附近 150 m 內走來走去整段都算在「停留」裡，沒有移動段）、一段少於 200 m 不算（`MIN_LEG_M`）、移動距離小於精確度的點不畫（`cleanPath`，Overland 精確度設 100m 時走路的點常是 ±30～65 m）。Overland 端可能根本沒記到。為了分辨，加了設定頁「路線」→「顯示原始定位點」（`RouteSettings.rawPoints`，`MapView` 的 `dots`：藍點＝收到的點、灰點＝精確度 > 200 m 不採用，點一下看時間與精確度）。**等使用者打開看那段走路有沒有藍點**，再決定改 App 的過濾（有點）或改 Overland 設定（沒點）。
     - 使用者判斷是 App 過濾掉（有路線就表示 Overland 有在送），**已放寬**（2026-11-21）：
       - 停留半徑改成看每個點的精確度：`stayRadiusFor`＝精確度 × 1.5，夾在 50～150 m（以前固定 150 m）。準的 GPS 點離開 50 m 就算走開。
       - 同一個地方被飄出去的點切成兩段停留時合回一段（`mergeSameSpot`：兩段中心 ≤ 50 m，中間走遠的點少於兩個）。
       - 一段最短從 200 m 改 80 m；80～200 m 的短段要通過 `reallyMoved`（有點離出發／抵達處 ≥ 60 m 且 ≥ 精確度 × 1.5，最高時速 ≥ 2.5 km/h），擋掉在家的飄移。
       - 切好的段裡飄移門檻從「精確度（至少 25 m）」改成「精確度，夾在 15～40 m」（`cleanPath` 的 maxStep／minStep），走路時 ±30～65 m 的點不會整段被丟光。整天的公里數（`buildRoute`）仍用舊門檻，避免在家飄移灌水 → **面板的公里數可能沒有包含短的走路段**，看使用者在不在意。
       - 測試加 3 項（巷口來回 150 m 停 3 分鐘＝一段走路；在家 ±65 m 飄移不算出門；單一點飄到 70 m 外不切成兩段），全部 119 項。
       - 待使用者實測：短距離走路有沒有出現；在家有沒有冒出假的「移動」段。
       - 2026-11-21 經使用者同意 fast-forward 合併到預設分支 `claude/confident-babbage-8nlxkb`，GitHub Actions 發布成功。使用者用 11/21 早上的軌跡實測（App 打開時用手機上的點重算，不用重新收資料）。
     - 使用者實測（11/21）：走路段出現了，但**只有點到點的直線，沒有貼齊道路**。原因（Valhalla 官方文件，從 GitHub 原始碼 docs/docs/api 讀）：map matching 要 1～10 秒一點，Overland 是 30 秒一點、走路點又 ±30～65 m，而我們沒給精確度（Valhalla 預設當成很準），比對失敗就畫直線。改法（`snap.ts`）：
       - trace_route 加 `trace_options`：`gps_accuracy`＝點的精確度中位數（5～100）、`search_radius`＝1.5 倍（30～100，文件說最大 100）、走路且精確度 > 20 m 時 `turn_penalty_factor: 500`（文件建議減少走路來回抖）；另附 `begin_time`／`durations`。
       - 比對失敗的備案：`/route` 把點（最多 20 個，`thin` 平均挑、留頭尾）當途經點沿道路規劃；中間點用 `via`（可迴轉、不分段，走去巷口再走回來畫得出來）。結果一樣要通過「不比原本長 2.5 倍以上」的檢查。
       - 快取 key 改 `snap2.`，以前失敗記錄的段會重試。
       - 開發環境連不到 Valhalla，只用假伺服器測（加 2 項，全部 121 項）。待使用者實測。
     - 使用者實測：機車段「已貼齊道路」，**走路那段只有原始點、沒有線**（＝還是沒被算成一段移動，被停留或短段檢查吃掉）。加了除錯按鈕：開「顯示原始定位點」時，地圖面板上方「複製這天的原始定位點」（每行 時間,緯度,經度,精確度），請使用者貼過來用真實資料調整規則。
     - 用使用者貼來的 11/21 原始點（44 點）找到原因並修好（`src/lib/realday.test.ts`，座標整體平移到假位置，不含真實位置）：早上 07:18 從家往西走約 90 m 到早餐店、待到 07:56、走回家。停留半徑會把走路中的點吃進停留裡，兩個停留之間只剩 1～2 個點、距離 < 80 m → 被丟掉。改法（`legs.ts`）：
       - 移動段頭尾接上停留的中心（`stayPoint`），從哪出發、到哪都接得起來。
       - `distinctStays`：前後兩個停留相距 ≥ 60 m 且換算時速 ≥ 0.5 km/h（擋掉慢慢飄移）＝一定是一段移動，不受 80 m 最短距離限制。
       - `guessMode`：最快時速 < 12 km/h＝走路（點少的短段平均時速會被灌高，07:17 那段兩點算成 8.6 km/h 被當成機車）；平均 < 7 但最快 ≥ 25＝騎車中間有等，不當走路。
       - 結果：早上兩段走路＋晚上 22:16 騎車一段。全部 123 項。
       - 也看到：07:59～22:14 Overland 完全沒送點（在家不動，Min Distance 10m 把點丟掉），但定位一直開著——跟耗電有關。
  - 小工具路線縮圖加地圖底圖（2026-11-21，使用者回報「只顯示路線沒有地圖」）：腳本版本 2026-11-21.1，`routeImage` 改成 async，用 OSM 圖磚（`tile.openstreetmap.org`，跟 App 的 OSM 奶茶同來源）：找放得下整條路線的最大縮放層級（最多 17）、256 px 圖磚畫成 128 點（3 倍螢幕清楚）、蓋一層半透明奶茶色（DrawContext 沒有 multiply）、路線加白邊、右下「© OpenStreetMap」。圖磚存在 Scriptable 的 cacheDirectory `ledger-tiles/`，14 天內不重抓，載不到就用舊的，都沒有就只畫路線。User-Agent 設成 `KoukouLedgerWidget/1.0`。開發環境連不到 OSM，用 Playwright＋假的 Scriptable API＋假圖磚看過位置正確（一段 1.4 km 的路線用 z14、2 塊圖磚）。**使用者要重新複製腳本貼到 Scriptable**。
  - 2026-11-21 使用者已把捷徑改名「打開摳摳手帳」，並自己改了 Scriptable 腳本（**我漏改，使用者說下不為例**）。範本 `OPEN_SHORTCUT` 改成「打開摳摳手帳」，腳本版本 2026-11-21.2，setup-automation.md 一起改。**教訓：改到 Scriptable 腳本或捷徑相關的東西時，先確認使用者手機上現在的名稱（捷徑名稱、腳本名稱），範本要跟著改。**
  - 2026-11-21 使用者實測：早上兩段走路出現了（07:18、07:58 各一段 0.1 km 走路）。但晚上 22:22 騎過頭在路中迴轉，貼齊道路（機車）**繞街區一圈**（Valhalla 不允許路中迴轉）。改法：`snap.ts` 的 `fixDetours`——貼齊後離實際的點（折線）超過 50 m 的幾段（中間只隔 60 m 以內正常線的併成一段），**而且**那段貼齊的長度 > 照實際的點走 × 1.5 + 100 m（真的繞一圈；30 秒一點時兩點之間本來就彎的路不改），改成照實際的點畫；繞路結束點只往後找（迴轉去回同一條路）。快取裡的舊結果讀出來時也套用，不用重新送 Valhalla。測試加 3 項（繞街區、沒繞路不動、彎路不算繞路），全部 126 項。
   - 使用者回報還是繞圈（「那段沒有原始點，應該很好判斷」）。從截圖量，那個街區只有約 47 × 55 m，剛好在 50 m 門檻邊緣、長度條件也太嚴。改成：離實際路線 > 25 m 算偏離、長度條件 × 1.5 + 40 m；而且依序沿著實際路線比對（只往後找，去回同一條路時取較早那段，`SAME_ROAD_M` 10 m），以前迴轉處會被算到回程、實際長度算錯。加測試（47 × 55 m 小街區），全部 127 項。「複製原始定位點」也會附上每段畫出的線（貼齊後的點），之後可用真實貼齊結果測。
   - 使用者第二次貼的資料沒有「畫出的線」＝手機還是舊版（主畫面 PWA 很少自己檢查新版，要冷啟動兩次，GitHub Pages 還有約 10 分鐘快取）。之後使用者回報「更新了／沒事」。改善：`main.tsx` 每次回到 App（visibilitychange）與每 30 分鐘呼叫 `registration.update()`，新的 Service Worker 接手（controllerchange）就自動重新載入（`#/entry` 新增／編輯紀錄時不重載）；設定頁底部的建置時間改成台灣時間到分鐘（`__BUILD_DATE__`），用來確認手機是不是新版。
   - 換成新版後繞圈消掉，但迴轉處還有**小三角**。使用者貼了實際畫出的線：繞街區剩下最後一個點 25.040082,121.452549 離實際路線只有約 18 m（< 25 m 門檻）被留下。加 `removeSpikes`：線在某點折回（夾角 < 60°）且那點離實際路線 > 10 m 就拿掉（一般路口約 90° 不受影響），`tidySnapped`＝修繞路＋拿尖刺，快取的結果讀出來也套用。`realday.test.ts` 加入那條實際的線（平移）：三角形的點不見、前 60 點不動、迴轉後沒有點偏東 > 12 m。全部 128 項。
   - 23:09–23:34 找停車位繞一圈（往西到 121.4481、往北到 25.0543 再繞回家），**整圈沒畫出來**：是我加的 `fixDetours` 造成的——沿實際路線依序比對時，第一次經過家附近的貼齊點離「第二次經過家」那段更近，位置一下跳到結尾，中間整圈都被當成繞路換掉。修正：每個點最多只能往前推進「貼齊的線走過的距離 × 1.5 + 100 m」（`maxSeg`）。用使用者的原始點（平移）重現並加測試，全部 129 項。**教訓：改貼齊後處理要用「同一個地方經過兩次」的資料測。**
   - **使用者定的原則（2026-11-21）：實際收到的定位點是事實，路線一定要經過每一個點、一個都不能丟；貼齊道路只用來補兩點之間怎麼走。不能為了好看把事實改掉。** 之前的 `fixDetours`／`removeSpikes`（先貼齊再東補西補）會把真的點丟在路線外，已整段拿掉，改成 `alignToRaw`（`tidySnapped`）：依序找每個點在貼齊線上的位置（容許距離＝精確度 × 1.5，夾在 20～50 m，只往後找、最多往前「跟上一點直線距離 × 3 + 150 m」）；輸出＝每個實際的點原封不動，相鄰兩點都被經過、而且那段貼齊線長度 ≤ max(直線 × 1.4, 直線 + 40 m) 才插入貼齊線的中間點，否則直線連（迴轉繞街區自然變成照實際的點折返）。測試：每個實際的點都在路線上、迴轉不繞街區、彎路照貼齊、漏掉的點會經過；真實資料（晚上那段）超過 7 成仍沿貼齊道路畫。全部 129 項。
   - 使用者提的迴轉判斷：「下一個點在上一個點後面就是迴轉」。加進 `alignToRaw`：前後兩段方向夾角 > 135°（兩段都 ≥ 5 m）＝迴轉點，迴轉點前後那段貼齊線要 ≤ 直線 × 1.15 + 15 m 才用（一般段維持 × 1.4／+40 m，免得把正常彎路拉直）。加測試（迴轉處只多繞 30 m 的小圈也照實際的點折返），全部 130 項。
   - 2026-11-22 使用者手繪 11/21 23:20～23:34 的實際路線。把原始點疊上去（用中信街、北63-1、中榮街、家校正比例）：**原始點幾乎都在手繪路線上**，差異在點和點之間（30 秒一點）與走路回家時 32:56、33:30 兩點飄到中港路對面（誤差圈 14～19 m 跨過馬路）。使用者另外指出「同一條路直線往返多出突出的折線」（上一版硬畫在點的正中心）。修正：
     - `alignToRaw`：貼齊線在點的誤差範圍內經過 → 畫在路上的位置（點本來就有誤差，不算改事實）；沒經過的點照原位置。相鄰兩點之間的貼齊線長度上限改成 max(直線 × 1.4, 直線 + 40, 這段時間 × 前後最快速度 × 1.3)（30 秒內繞進巷子也照貼齊畫）；迴轉點前後仍是 × 1.15 + 15。
     - `dropWobble`（legs.ts，切段時套用）：點離前後連線偏 5 m 以上、但 ≤ 自己精確度（最多 25 m）＝飄移，畫線時跳過；之前跳過、夾在中間的點也要還在新連線的誤差範圍內（避免連續跳點把轉角削掉）。原始點本身不改（除錯點照樣顯示）。
     - 測試加 5 項（實際走路那段 32:56 被跳過、轉彎不跳、直線往返沒有折線、30 秒內繞巷子照貼齊），全部 134 項。
   - 使用者回報：還是沒照手繪路線，而且開始出現不貼齊地圖的線。**我連續幾版在看不到真實貼齊結果的情況下調規則，越改越亂。** 改做法：「複製原始定位點」多附每段「這段用的點」（含時間、精確度）與「貼齊服務原始回傳」（`getSnapCache`，存在手機 meta 的 Valhalla 結果），之後在開發環境用使用者手繪路線當標準答案離線調好再發布。iPhone Safari 剪貼簿要在按下當下開始寫，改用 `ClipboardItem` 傳 Promise。
   - 使用者要求：地圖頁面板固定顯示 App 版本，放在「背景定位」後面 → 加「版本 11/22 00:39」（`APP_VERSION`，由建置時間 `__BUILD_DATE__` 台灣時間來），每次更新後看這行就知道有沒有換成新版。
   - 使用者回報：小工具在「今天只有昨天最後一點」時不顯示現在位置（顯示「今天還沒有軌跡」）。`worker/auto.js` 的 `/widget`：今天沒有可用的點時，讀前 7 天的 track_points，取最後一個可用的點（`carryFrom`）當目前位置放進 route → 小工具顯示「今天在 ○○」。跟 App 地圖頁的延續點一樣。Worker 測試加 1 項（19 項）。Worker 由 Cloudflare 從預設分支自動部署，**腳本不用重貼**。
   - 拿到 11/21 的 Valhalla 原始回傳，疊在使用者手繪路線上比對：中榮街、中信街、北63-1、中港路大致對；**錯在家附近**（25:14～26:47）同一個小圈繞兩次、走到更西邊的斜路（單行道／禁止迴轉逼出來的）。App 的後處理遇到怪繞路就改直線，反而出現不貼齊地圖的線（例：23:11→23:20 停了 8 分鐘，Valhalla 往北繞一圈被拒，畫成 250 m 直線）。修正：trace_route 與 route 的機動車 costing 加 `costing_options.<costing> = { ignore_oneways, ignore_restrictions, ignore_access }`（官方文件說特別適合 GPS 軌跡比對；pedestrian 不加），快取 key 改 `snap3.` 全部重算。開發環境連不到 Valhalla，要等使用者再貼一次比對。
   - 使用者第二次貼（開了 ignore_* 之後）：第 3 段迴轉處 Valhalla 直接原路折返（有效）；第 4 段 Valhalla 回傳完全一樣，家附近仍繞圈 → 是 30 秒一點太稀，不是單行道。使用者提三件事，都做了：
     1. **騎車中途停車走路要切開**（`splitByMode`，legs.ts）：同一段移動裡連續 ≥ 3 個間隔走路速度（< 7 km/h）、合計 ≥ 90 秒、≥ 60 m，且這段別處有騎車速度（≥ 15 km/h）就切開；相隔 > 90 秒的間隔（停著等）不算。切點名稱「停車處」／「取車處」（`Leg.fromLabel/toLabel`）。真實資料測試：23:09–23:30 機車＋23:30–23:34 走路；23:25 家附近巷子裡慢騎（只有 2 個慢的間隔）不切。
     2. **點多一點**：要改 Overland 的 Min Time Between Points（選項 1s／5s／10s／30s…，從 Overland 原始碼確認）。建議 10 秒（Valhalla 文件說 1～10 秒一點最好）。定位本來就一直開著，Min Time 只是丟掉多的點，預期耗電增加不多，但要使用者觀察。
     3. **使用者自己修改路線**：路段卡片「手繪修改路線」→ 卡片縮成一行提示＋取消，一根手指在地圖上畫（`MapView` 的 `drawMode`／`onDrawEnd`，capture 攔 pointer 事件；兩指照樣縮放，畫到一半第二根手指放上來就取消這一筆）→ `snapDrawn`：8 m 內的點去掉，trace_route（gps_accuracy 15、search_radius 40）貼齊，失敗或繞太遠就用畫的線 → 存 meta `route.legEdits`（key 日期/段 id，**只存在手機上、不同步**，跟手動交通方式一樣）。有修改時卡片顯示「重新手繪」「還原自動路線」，距離改用畫的線算。Playwright（iPhone 13）用 11/21 的點試過：切成兩段、按手繪、畫線、取代路線、出現還原；兩指縮放沒辦法在 Playwright 測，要實機確認。
     - 全部 137 項測試。
   - 使用者：「讓路線的斷點增加，不然手繪路線要好長一條」→ 改成**局部手繪**（`spliceLine`）：畫的線頭尾各找目前路線上最近的位置，只換掉中間；頭尾離目前路線 > 80 m 才整段換；反方向畫也可以。可以一段一段改（每次接在目前的線上），按鈕改「再修改一段」。地圖對焦改看這段的定位點（`focus={pickedLeg.points}`），`MapView` 有對焦目標時只有目標換了才重新縮放（`lastFit`），修改後使用者放大的畫面不會被重設。測試加 3 項（全部 140）；Playwright 試過局部修改（前後保留、中間換掉）與修改後畫面不跳。
   - 2026-11-22 使用者要求「自己從原始點到另一個原始點切出一段路線，還要可以選交通方式」→ **選點切段**：路段卡片「選點切出一段」→ 卡片縮成提示＋取消，地圖上這段用到的每個點變成可以點的藍點（標記先藏起來）→ 點起點（變橘）→ 點終點 → 中間切成單獨一段並自動選取，可以選交通方式、手繪修改，貼齊道路照那段的交通方式重算。切點存 meta `route.legCuts`（key 日期，值＝切點時間；**只存在手機上、不同步**，跟手動交通方式一樣）。`legs.ts` 的 `applyCuts`：每個切點找段裡時間最近（2 分鐘內、不是頭尾）的點切開，切點兩段共用；切出來的段頭尾名稱顯示時間（例：「家 → 08:14」），`cutStart`／`cutEnd` 標記。有手動切點的段卡片多「合併回前後段」。切開或合併時，原本那段的手繪修改會拿掉（線對不上）；原本手動選的交通方式留給第一段。測試加 2 項（全部 142）；Playwright（iPhone 13）試過切出、選取、合併。待使用者實測。
   - 已知：時間軸的停留地名只到「中信里 · 新北市」（iOS／Nominatim 反查到里），早上兩段都寫「中信里 → 中信里」。使用者還沒提。
  - 耗電（第 2 點）使用者目標：**一天 10% 以下、而且不影響程式運作**（短距離走路還要抓得到）。Overland 的 Auto-Stop 是 2026-10-29 才加進原始碼（在 1.4 版號之後），App Store 版本有沒有還不確定（開發環境連不到 apps.apple.com）。待討論。
  2. **Overland 21 小時耗電 14%**（11/19 量到的是背景 21 時 18 分占 7%）。Overland 官網（overland.p3k.app）在開發環境連不到，改看 GitHub 原始碼（aaronpk/Overland-iOS，1.4 版，2026-11-12）：「Standard」模式＋不暫停＝整天開著定位，連在家睡覺也是，這是主要耗電來源；Min Distance／Min Time／Discard points while stationary 只是丟掉點、不會關定位，不省電。新版有 **Auto-Stop Radius／Auto-Stop After**（在半徑內待滿設定時間就關掉定位，靠「重大位置變更」或 Resume with Geofence 的圍欄離開時再開），這是省電的正解，但代價是離開時要走出圍欄（最小 100 m，iOS 圍欄偵測常常更晚）才恢復，**短距離走路會更容易漏掉**，和問題 1 互相衝突，要使用者選。App Store 上的版本有沒有 Auto-Stop 還沒確認（請使用者看設定頁有沒有這兩項）。
- 掃發票先不做；停留提醒、軌跡精簡不做（見上）。

## 已知問題

- iOS Safari 不能把「從 IndexedDB 讀出來的 Blob」或「網路下載的 Blob」直接再存回 IndexedDB（Error preparing Blob/File data to be stored in object store）。已改成：再存之前用 `freshBlob()` 複製成新 Blob；大圖暫存改存 ArrayBuffer。之後新增寫入照片的程式都要注意這點。

- 匯入舊備份會把資料排進上傳佇列；如果雲端有比較新的版本，伺服器會保留新的，但手機上會留著匯入的舊版本（單一裝置使用時不會發生）。
- 「下載這趟旅程的照片離線看」要等第 4 階段做旅程時一起做。
- 照片在第 1 階段原本兩種尺寸都存在手機上，登入後上傳完會把大圖移到暫存，暫存超過上限就會刪掉（雲端還有）。

- 在這個開發環境連不到 OSM、Nominatim、Overpass、匯率 API，這些只用假資料測過，要在 iPhone 上確認真的能用。
- iOS Safari 的 canvas 可能無法輸出 WebP，會自動改用 JPEG（計畫中的 WASM 編碼器還沒做，看實測檔案大小再決定）。
- Nominatim／Photon／Overpass 是免費公共服務，有速率限制；查不到時店名可手動輸入。
- 圖磚暫存只會存「看過的區域」；「出國前預先下載旅遊地區」還沒做。
- 向量地圖的實際外觀（OpenFreeMap 真實資料）在開發環境看不到，只驗證過背景色與上色邏輯，要在 iPhone 上確認。
- MapLibre 讓 App 大了約 1 MB（第一次開啟下載，之後由 Service Worker 暫存）。
