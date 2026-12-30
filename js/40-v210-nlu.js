/* ===== v2.1.0 看懂中文說明（離線、純規則） =====
   1. 正規化：簡轉繁（只含本領域用字）、錯別字、全形、否定句
   2. 逐句找「機構」和「動作」：同一支的後續描述合併，「另一支、兩支」才算新的
   3. 逐句找「條件」（斷電、斷氣、中途停、怕壓傷…），掛到所屬的機構
   4. 每個機構依條件選迴路；動作依敘述先後排成順序，並補齊回程
   改規則時請跑 scripts/nlu-test.mjs。 */
(function () {
  "use strict";
  /* ---------- 1. 正規化 ---------- */
  var S = "气缸电磁阀组压动状态断伸缩头杆顶升夹紧开关真盘产线输送带块挡转轴针点胶体载货个两双侧边顺时间关锁钉钻铆纸软薄贵轻长进给铁尘厂过设备机构执导轨负边达对应检测确认节奏费旧张发连续单层叠汇总传递让门闩气囊滚轮维弹簧调试变换术业员脚踏纯种类圆环轴鉴质量东备运搬扩废离还这没后来须与从义丝", T = "氣缸電磁閥組壓動狀態斷伸縮頭桿頂升夾緊開關真盤產線輸送帶塊擋轉軸針點膠體載貨個兩雙側邊順時間關鎖釘鑽鉚紙軟薄貴輕長進給鐵塵廠過設備機構執導軌負邊達對應檢測確認節奏費舊張發連續單層疊匯總傳遞讓門閂氣囊滾輪維彈簧調試變換術業員腳踏純種類圓環軸鑑質量東備運搬擴廢離還這沒後來須與從義絲", MAP = {};
  for (var i = 0; i < S.length; i++) if (S[i] !== T[i]) MAP[S[i]] = T[i];
  function norm(t) {
    t = String(t || "").replace(/[\uFF01-\uFF5E]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/\u3000/g, " ");
    t = t.replace(/[\u4e00-\u9fff]/g, function (c) { return MAP[c] || c; });
    return t.replace(/汽缸|氣壓缸|空壓缸|油壓缸/g, "氣缸").replace(/夾抓|夾瓜|夾具爪|手指氣缸|手指缸|夾頭|gripper/gi, "夾爪").replace(/吸杯|吸嘴|吸頭|suction cup|vacuum pad/gi, "吸盤").replace(/cylinder/gi, "氣缸").replace(/沒電|失電|掉電|沒有電源|電力中斷|斷了電|電斷掉|斷電源|電源(?:關閉|關掉|斷掉|斷了|中斷)|跳電/g, "停電").replace(/沒氣|失氣|掉氣|掉壓|氣源[^，。；]{0,3}(?:中斷|斷了|斷掉|消失|沒了|沒有了|不見|斷)|氣壓[^，。；]{0,2}不足|氣壓不夠|氣不夠|氣壓(?:掉了|不見|消失)|停氣/g, "斷氣").replace(/公斤|KG|Kg|kgs?/g, "kg").replace(/毫米|公釐|MM/g, "mm").replace(/(\d+(?:\.\d+)?)\s*(?:公分|cm|CM)/g, function (m, n) { return n * 10 + "mm"; }).replace(/緊急停止|緊急停機|E-?stop/gi, "急停").replace(/升降缸|昇降/g, "升降").replace(/推杆/g, "推桿").replace(/膠水|膠液|環氧|矽膠液|UV膠|熱熔膠/g, "膠").replace(/[(（]/g, "，").replace(/[)）]/g, "，").replace(/[!?]/g, "。").replace(/,/g, "，").replace(/;/g, "；").replace(/:/g, "：");
  }
  /* ---------- 2. 機構與動作 ----------
     [說法, 機構, 方向(+/-), 子類, 名稱]；名詞方向留空。前面的優先，已被佔用的字不再比 */
  var LEX = [
    [/取放(?!手臂|頭)|抓料放料|抓放|撿料|拾取放置|pick\s*(?:and|&)?\s*place/i, "pp"],
    [/雙手|兩手|[兩二]個按鈕|兩隻手|雙按鈕/, "two"], [/腳踏板?|踏板|用腳踩|腳踩/, "foot"],
    [/滾輪(?=壓)|壓輥|膠輥|氣囊(?:缸|氣缸)?|壓輪|張力輪?|浮動輪/, "bel"], [/下吸上放|下取上放|低位取|高位放/, "z"], [/吹氣破真空|破真空/, "rel", "-"], [/[兩二不](?:個|同|處)[^，。；]{0,3}(?:位置|地方|處|邊)[^，。；]{0,5}(?:按|操作|控制|啟動)/, "or"], [/氣動馬達/, "motor"],
    [/一次(?:只)?(?:讓|能過|放|掉|送|出|過)(?:下來?)?一[個顆件片支]|每次(?:只)?(?:放|掉|送|出|過)一[個顆件片支]|一[個顆件]一[個顆件](?:放|送|掉|出|分|過)|一次過一[個件]|單件分離|分料|逐[一個件](?:放|送)|隔料|(?:一[個顆件片支])(?:一[個顆件片支])?(?:分開|拆開|落下|往下掉|排出)|逐[一個件片]|隔開[^，。；]{0,4}一[個顆件]|一[個顆件]一[個顆件](?:來|進|過)|(?:來料|物料|工件)[^，。；]{0,4}(?:擠在一起|連在一起)/, "sep"],
    [/定位銷|插銷|銷子|定位梢|定位插梢/, "pin", "+"],
    [/真空吸盤|吸盤|真空吸附|吸附|吸取|吸起來?|吸住|吸走|吸料|真空(?!泵|幫浦|壓力|度|錶|過濾)|(?<!呼)吸(?!到就關|到後?就關)/, "pad", "+"],
    [/夾爪|三爪|角度爪|夾子|撐開/, "grip"], [/抓取|抓起來?|抓住|抓料|抓到|夾取|夾起來?|抓(?=[^，。；]{1,6})/, "grip", "+"], [/抓/, "grip", "+"],
    [/翻轉|翻面|翻轉缸|翻身|翻\s*\d+\s*度|倒過來|反過來|翻(?=[一個面])/, "rot", "+", "", "翻轉"], [/翻回來?|轉回來?|轉正|轉回去/, "rot", "-"], [/迴轉台?|轉台|轉盤|旋轉台|傾倒|翻倒|倒料|倒出來?|倒掉|倒水|旋轉缸|擺動缸|擺缸|旋轉|擺動|轉向|分度盤?(?:轉動?|旋轉)?|轉(?:動)?\s*\d+\s*度|轉到|轉過去|手臂轉|轉緊|旋緊|轉鬆|旋蓋|轉開/, "rot", "+", "", "旋轉"],
    [/擋停|擋料|擋板|阻擋|止動|擋塊|擋下來?|擋住|攔住|攔下來?/, "stop", "+"], [/放行/, "stop", "-"],
    [/壓入|壓裝|壓進去?|塞入|塞進/, "press", "+", "", "壓入"], [/壓合|壓接|鉚合|鉚接|沖壓|鉚/, "press", "+", "", "壓合"],
    [/滴膠|點膠|推膠|塗膠|擠膠|出膠|打膠|灌膠|上膠|注膠|膠[^，。；]{0,4}(?:針頭|出來|擠出|流出)/, "glue"],
    [/吹[氣掉走乾塵屑料離]?|噴氣/, "blow"],
    [/夾緊|鎖緊|夾持|夾固|夾住|(?<!中途)夾到(?!人|手)|夾好|夾著|夾牢|壓緊|壓上去?|壓到底|壓住|壓牢|壓著|壓好|壓板|固定住|固定(?=治具|工件|產品)/, "clamp", "+"], [/夾具/, "clamp"], [/夾(?!到人|到手|管|力|傷|痕|壞|具|層)/, "gc", "+"],
    [/頂出|頂掉/, "h", "+", "eject", "頂出"], [/頂升|頂起來?|頂上來?|頂上去|往上頂|向上頂|頂料|頂高|舉升|舉起來?|往上推|向上推|抬升|托起來?|往上舉|上舉|舉高|托住|撐起來?|墊高|抬高|升高|頂著(?!門)/, "lift", "+"],
    [/下切|沖切|刀片[^，。；]{0,3}切|剪斷|剪切|剪刀|切掉|切開|切割/, "z", "+", "tool", "刀具"], [/起子(?:要)?(?:下壓|下降|往下|下來)?/, "z", "+", "tool", "起子"], [/(?:切刀|裁刀|(?<!換|夾)刀(?!裝置|具庫|庫|柄)|裁切(?=[^，。；]{0,4}下)|切斷|沖頭|壓頭|鋸片(?=[^，。；]{0,4}下)|蓋章|印章|打印頭)[^，。；]{0,4}?(?:往下壓|下壓|下降|往下|下來)?/, "z", "+", "tool", "刀具"], [/鑽[孔頭][^，。；]{0,3}(?:下壓|下降|往下|下來|進給)/, "z", "+", "tool", "鑽孔"], [/鎖附|鎖螺絲/, "skip"],
    [/升降|垂直|直立|上下|[zZ]\s*(?:軸|向)/, "z"], [/往下(?!滑|掉|游)|下降|下壓|(?<!衝|掉|滑|按|停)下去|降下來?|向下|下探|下來(?=[吸抓夾取壓])|會下來/, "z", "+"], [/上升|升起來?|往上|升上去|提起來?|抬起來?|回升|拉上來|向上|升回/, "z", "-"],
    [/退料/, "h", "+", "push", "退料"], [/門栓|安全栓|鎖門|門閂/, "h", "+", "latch", "門栓"], [/自動門|安全門|前門|後門|開關門|門[^，。；]{0,4}(?:打開|關閉|關起來|關上|開啟)|閘門|[落出下入]料口|擋門|開門關門|開門|關門|門(?=[要的]?(?:氣缸|用))/, "h", "+", "door", "門"], [/門(?=$|關著|打開|平常)/, "h", "+", "door", "門"],
    [/敲擊|敲打|震落/, "h", "+", "push", "敲擊"], [/推料|送料(?!機|站|爪|口)|推出去?|推送|推到|推進去?|推桿|推走|推開|推(?!力|薦|車|高機)|送出去?|排出/, "h", "+", "push", "推料"],
    [/[yY]\s*(?:軸|向)|前後(?=移動|走|用|動)(?:移動|走|用|動)/, "h", "+", "y", "Y 橫移"], [/橫移|移載|搬移|搬運|搬到|搬(?!不)|平移|左右(?:移動|走|用|滑台)|[xX]\s*(?:軸|向)|移到|移動到|移過去|送到|帶到|走到|往[左右][邊移走]?走?|[左右]移|從左[^，。；]{0,3}到右|從右[^，。；]{0,3}到左/, "h", "+", "x", "X 橫移"],
    [/縮回來?|退回來?|退出來?|往後縮|往後拉|拉回來?|拉出來?|往後退|回原位|回原點|退開|後退|退後|返回|回到原|移回/, "h", "-", "back"], [/伸縮/, "h", "", "x", "橫移"], [/前進|伸出|伸入|伸進去?|往前/, "h", "+", "go"],
    [/(?<!升降|垂直)滑台|無桿缸|無桿氣缸|水平/, "h", "", "", ""], [/放開|鬆開|放掉|放下來?|放到|放料|放置|放件|釋放|破真空|放(?=在|進|回)|放$/, "rel", "-"],
    [/按鈕|手動閥|手拉閥|手動/, "hand"], [/來回|往復|自動往返|滾輪閥|機械式?觸發/, "recip"],
    [/單動缸|雙動缸|導桿缸|筆型缸|薄型缸|雙桿缸|[大小]缸|氣缸|缸(?!徑)/, "cyl"]
  , [/壓(?!力|缸|床|機|台|差|傷|痕|壞|板|頭|縮|差|損|錶|克)/, "bare", "+"]].map(function (r) { return { re: new RegExp(r[0].source, "g" + r[0].flags.replace("g", "")), f: r[1], d: r[2] || "", s: r[3] || "", n: r[4] || "" }; });

  /* ---------- 3. 條件 ---------- */
  var OFF = "(?:斷電|停電)", NO = "(?:不(?:能|可以?|會|要|得|准|許)?|別|勿|禁止|絕對不能|也不)[^，。；]{0,3}?";
  var AT = {
    offhold: new RegExp(OFF + "[^。；]{0,12}?(?:" + NO + "(?:動|掉|落|鬆|滑|下|放|張|打開|開|縮|退|回|伸)|停住|保持|撐[住著]|頂[住著]|維持|停在|原地|夾住|吸住|吸著|夾著)"),
    offrel: new RegExp(OFF + "[^。；不別勿禁]{0,8}?(?:要|會|就|讓|可以|能|自動)?[^，。；不別勿禁]{0,4}(?:放開|鬆開|張開|打開|放行|過去|通過|流過|縮回|退回|回到?原|歸位|回來|復歸|放掉)"),
    offext: new RegExp(OFF + "[^。；不別勿禁]{0,8}?(?:伸出|擋住|頂出|卡住|鎖住)"),
    offclamp: new RegExp(OFF + "[^。；]{0,8}?(?:夾住|夾緊|夾著|不[能會可]*鬆)"),
    airhold: /防止?斷氣|斷氣[^。；]{0,10}?(?:不|保持|夾住|維持|撐住|停住)|保壓|(?:氣|壓力)掉[^，。]{0,4}不/,
    keep: new RegExp(NO + "(?:掉|落|鬆|滑|墜)|滑掉|會掉|掉件|打滑|怕掉|防落|防墜|防掉|貴重|危險|很貴|昂貴"),
    mid: /停[^，。；]{0,3}[兩二三四五3-9]個[^，。；]{0,4}(?:位置|高度|點)|中間[^，。；]{0,4}(?:停|等)|停[^，。；]{0,3}中間|中途[^，。；]{0,8}停|一半[^，。；]{0,4}停|任意(?:位置|高度)|任何(?:位置|高度)|停[^，。；]{0,3}(?:每一?[層格段]|各層)|[三四五多幾3-9]段(?:高度|位置|停)?|停(?![^，。；]{0,3}(?:最後|原))[^，。；]{0,4}(?:高度|位置)|能停(?!住|留)|停得下來|寸動|隨時[^，。；]{0,2}停|一層一層|逐層|[三四3-9]個(?:高度|位置)/,
    estop: /急停|馬上(?:停|鎖)|立刻(?:停|鎖)|立即(?:停|鎖)/, person: /人員|有人|人會|人在|人要|人手|手會伸|站在下|作業員(?:會|在|要)?(?:進|伸|站)|維修[^，。；]{0,4}下/, longhold: /長時間(?:停|保持|撐)|整晚|過夜/,
    soft: /不能有[刮壓夾]痕|怕[^，。；]{0,3}(?:壓|夾|變形|傷|破|裂|刮)|不[能可會][^，。；]{0,2}(?:夾|壓)?[破傷壞碎裂]|玻璃[瓶管]|易碎|脆弱|薄件|薄板|薄片|很薄|太薄|比較薄|(?:夾|壓)(?:力|持力)?[^，。；]{0,3}(?:小|輕)|輕輕|夾傷|壓傷|夾痕|壓痕|痕跡|留痕|軟的|塑膠薄|壓壞|夾壞/,
    adj: /(?:力|力道|壓力|夾持力)[^，。；]{0,5}(?:可調|可以調|要調|能調|調整|調節|不同|不一樣)|調壓|換(?:夾持)?力|壓力[^，。；]{0,8}(?:可以?|能|要)?設定|\d\s*MPa/, confirm: /確認|知道[^，。；]{0,4}有?沒?有?(?:夾|吸)|偵測|檢知|檢測|有沒有(?:夾|吸)|是否(?:夾|吸)|(?:夾|吸)到[^，。；]{0,3}(?:訊號|才)|壓力開關|訊號/,
    prop: /比例閥|(?:人機|HMI|觸控|螢幕)[^，。；]{0,4}(?:改|設|調)|PLC[^，。；]{0,6}(?:設定|控制|調|改)|(?:設定|控制|調整)[^，。；]{0,3}壓力|壓力[^，。；]{0,8}(?:設定|程式|追溯|可控|變化|記錄)|控力|多機種|力控|張力/, step: /先小後大|先低[壓]?[^，。；]{0,4}(?:再|後|然後)?[^，。；]{0,2}高|低壓[^，。；]{0,4}高壓|先輕|輕[輕]?(?:壓|接觸|碰)|低壓接觸|兩段壓|二段壓|先[^，。；]{0,4}(?:接觸|碰到)|再(?:加壓|出力|用力)|兩段式?(?:下)?壓/,
    save: /省氣|節能|省電?氣|浪費氣?|耗氣|吸到(?:後)?就關|到壓(?:後)?[^，。；]{0,2}關|省空氣/, lowret: /回程[^，。；]{0,4}(?:不用力|不出力|低壓|省)|退回[^，。；]{0,3}(?:不用力|低壓)/,
    fback: /(?:回程|縮回來?|退回來?)的?速度[^，。；]{0,8}快|快[速點]?[^，。；]{0,2}(?:回|縮|退)|(?:回程|縮回|退回|回來|退)[^，。；]{0,4}快|快速?(?:縮回|退回|回程|退)|快回/, fout: /敲擊|敲打|震落|(?:伸出|推出)[^，。；回]{0,8}(?:最快|很快|越快|彈)|彈射|速度[^，。；慢]{0,3}(?:越快|要快|很快|最快)|(?:推出|伸出|推|出去)(?!完)[^，。；慢完回]{0,3}快|快速?(?:推出|推|伸出|頂出|彈出)|衝擊|敲/, soften: /末端[^，。；]{0,2}(?:減速|慢)|到位[^，。；]{0,4}(?:柔|慢|輕)|先快後慢|兩段速|二段速|快到[^，。；]{0,5}(?:慢|減速)|減速|慢慢(?:接近|靠近|到位)|到位[^，。；]{0,3}(?:不要|不能)?撞/,
    rodless: /無桿/, slide: /滑台/, guide: /導桿|側向力|抗側|防轉/, single: /單動/, pen: /筆型|迷你缸|φ(?:6|8|10|12|16)(?!\d)/, dbl: /雙桿/, nc: /常開/, longs: /長行程|很長/,
    man: /手動|手拉閥|手拉|扳(?:一下)?閥|不(?:接|用|經過?)\s*PLC|沒有\s*PLC|放開就(?:回|縮|鬆|停)|按下去就|按住|按下?按鈕|按鈕(?:直接)?控制/, sync: /同步|同時(?:動|頂|推|夾|壓)|一起(?:動|頂|推|夾|壓)|一閥|共用一?個?閥/, noelec: /不通電|不用插電|不需要?電|機械式?觸發|滾輪閥|純氣動|沒有電|不用電|無電|沒有插電|不插電|不能用電|防爆/,
    porous: /透氣|紙箱|瓦楞|多孔|木板|布料?|海綿|泡棉|洩漏/, vary: /(?:尺寸|大小|規格)[^，。；]{0,4}(?:變|不同|不一|不固定|很多)|落空|沒蓋到|吸不到|蓋不到/, soften2: /軟的?吸盤|風琴|波紋|曲面|軟袋|袋子|包裝袋|不平|高低差|弧面/, pump: /真空泵|真空幫浦|集中(?:供應|真空)/, mod: /一體式|省空間|空間小|集成|整合型/, multi: /多個吸盤|很多吸盤|吸盤很多|大面積|大面板/,
    strong: /強力|瞬間|脈衝|爆發|用力吹|很強/, light: /吹力|輕薄|控制吹|輕輕吹|不要太強/, exact: /穩定|精準|準確|精確|一致|膠[^，。；]{0,4}(?:準|控)|很準|要準/, tank: /壓力桶|大量|連續點膠|點膠閥/, tri: /三爪|三點(?:夾|抓)|鋼棒|棒材|管件|圓管|圓形|圓棒|圓柱|圓環|軸承類/, ang: /角度夾?爪|張角|大開口/, up: /桿朝上|頂|舉|托|(?:往上|向上)(?:推|頂|送)/, bigf: /增壓|出力不夠|力不夠|力量不夠|力道不夠/, lowp: /(?:緩慢|緩緩)[^，。；]{0,3}(?:下降|往下|下來)|下降(?:要)?(?:慢|柔|輕)|(?:慢慢|緩緩|輕輕)[^，。；]{0,2}(?:下降|往下|放下|下來)|負載[^，。；]{0,3}(?:較|很|比較)?重|下降[^，。；]{0,3}衝|負載重|很重/
  };
  function attrs(t, o) { for (var k in AT) if (!o[k]) { var m = AT[k].exec(t); if (m) o[k] = m[0]; } return o; }
  /* 否定：「不要用真空」「夾爪不要」「不需要很準」整段拿掉；「不能掉」「不要鬆開」是條件，留著 */
  var KEEPNEG = /掉|落|鬆|動|滑|墜|停|PLC|電|太強|用力|下來|傷|變形|痕|壞|破|刮|撞|晃/;
  function dropNeg(t) {
    var out = []; t = t.replace(/([^，。；、\s]{1,6}?)(?:就?不要了?|不用了?|不需要|不必)(?=[，。；]|$)/g, function (m, a) { if (/也|絕對|千萬|力$/.test(a)) return m; out.push(m); return ""; });
    t = t.replace(/(?:不需要|不用|不必|不要用|不要|不使用|別用|沒有要|免用|改掉|避免|防止|以免)([^，。；]{0,10})/g, function (m, a) { if (KEEPNEG.test(a) || !a) return m; out.push(m); return ""; });
    return t;
  }
  var CN = { "一": 1, "二": 2, "兩": 2, "雙": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8 }, NUM = "(\\d+|[一二兩雙三四五六七八])", UNIT = "(?:支|個|顆|組|隻|點|台|座|只|片|瓶|罐|盒|塊|根|條)";
  function toN(x) { return CN[x] || Math.max(1, Math.min(16, +x)); }
  /* 這個詞前後的數量；沒有量詞的數字是尺寸 */
  function count(c, a, b, prevEnd, nextStart) {
    var L = c.slice(prevEnd, a), R = c.slice(b, nextStart), m;
    if ((m = new RegExp(NUM + "\\s*" + UNIT + "[^，]{0,8}$").exec(L)) || (m = /([二兩雙三四])(?!段|點|處)[^，\d個支段點]{0,2}$/.exec(L)) || (m = new RegExp("^\\s*(?:共|要|有|各)?\\s*" + NUM + "\\s*" + UNIT + "(?!吸|夾|推|氣|水|垂)").exec(R))) return { n: toN(m[1]), x: 1 };
    if (!/[兩雙]邊都/.test(c) && /左右各|兩側|兩邊|前後各|左右兩|左右(?=[壓夾])/.test(L + R)) return { n: 2, x: 1 }; if (/四(?:個)?角|四周|四邊|四個點/.test(L + R)) return { n: 4, x: 1 };
    return { n: 1, x: 0 };
  }
  function params(t, u) {
    var m; if (!u.kg) { if ((m = /(\d+(?:\.\d+)?)\s*kg/.exec(t))) u.kg = +m[1]; else if ((m = /(\d+(?:\.\d+)?)\s*(?:g|公克|克)(?![a-z])/.exec(t))) u.kg = +m[1] / 1000; else if ((m = /(\d+(?:\.\d+)?)\s*(?:噸)/.exec(t))) u.kg = m[1] * 1000; }
    if (!u.bore && ((m = /(?:缸徑|[φΦøØ]|直徑|內徑)\s*(?:是|為)?\s*(\d+)/.exec(t)) || (m = /(\d+)\s*(?:mm)?\s*缸徑/.exec(t)))) u.bore = +m[1];
    if (!u.stroke && ((m = /行程\s*(?:約|為|是|大約|要)?\s*(\d+)/.exec(t)) || (m = /(\d+)\s*(?:mm)?\s*(?:的)?\s*行程/.exec(t)) || (m = /(?:移動|走|推|升|下降|橫移|伸出)\s*(\d+)\s*mm/.exec(t)))) u.stroke = +m[1];
    if (!u.t && (m = /(?<!等\D{0,3}|停\D{0,3})(\d+(?:\.\d+)?)\s*秒(?!後|鐘後)/.exec(t))) u.t = +m[1];
    if (!u.dir) { if (/桿朝下|朝下|吊著|倒吊/.test(t)) u.dir = "vd"; else if (/桿朝上|朝上/.test(t)) u.dir = "vu"; }
  }

  /* ---------- 4. 選迴路 ---------- */
  function choose(u, G) {
    var a = u.a, n = u.n, hold = a.offhold || a.keep;
    switch (u.f) {
      case "pad": if (a.mod) return n > 1 ? "VA11" : "VA10"; if (a.pump || a.porous) return n > 1 || a.multi ? "VA16" : "VA08"; if (n >= 3 || a.multi) return a.vary ? "VA07" : "VA06"; if (n === 2) return a.soften2 ? "VA14" : a.save ? "VA15" : "VA05"; return a.offhold ? "VA12" : a.save || a.airhold ? "VA04" : a.soften2 ? "VA14" : a.confirm ? "VA02" : "VA03";
      case "grip": if (a.tri) return "G06"; if (a.ang) return "G07"; if (a.offrel) return "G02"; if (a.prop) return "G08"; if (a.airhold || hold) return a.soft || a.adj ? "G09" : "G04"; return a.soft || a.adj ? "G05" : "G01";
      case "rot": return a.mid ? (a.keep || a.offhold ? "R04" : "R03") : a.offrel ? "R02" : "R01";
      case "sep": return "T03"; case "pin": return "T05"; case "stop": return a.offrel ? "T02" : "T01"; case "motor": return "R05";
      case "lift": if (a.person || a.longhold) return "V06"; if (a.mid) return "V03"; if (a.estop) return "V09"; if (a.offhold) return "V07"; if (a.sync && n > 1) return "H25"; return u.cyl ? "V02" : "T04";
      case "clamp": if (a.bigf) return "C04"; if (a.confirm) return a.soft || a.adj || a.airhold ? "C10" : "C07"; if (a.step) return "C05"; if (a.prop && /壓/.test(u.w.join())) return "C06"; if (a.soft || a.adj || a.prop) return "C03"; if (a.airhold) return "C02"; if (n >= 2) return "C09"; if (a.man) return "X07"; return a.single ? "C08" : "C01";
      case "press": return a.step ? "C05" : a.bigf ? "C04" : "C06"; case "glue": return a.tank ? "B06" : a.exact || a.prop ? "B05" : "B04"; case "blow": return a.strong ? "B03" : a.light || a.adj ? "B02" : "B01";
      case "bel": return a.prop ? "B08" : "B07"; case "two": return "X01"; case "or": return "X02"; case "foot": return "X06"; case "recip": return "X05";
      case "z": if (a.step && !a.mid) return "C05"; if (a.person || a.longhold) return "V06"; if (a.mid) return "V03"; if (a.estop) return "V09"; if (a.offhold) return "V07"; if (a.lowp) return "V05"; return a.up && !u.s ? "V02" : "V01";
      default: if (a.noelec && u.recip) return "X05"; if (a.offext) return "H23"; if (a.man) return a.single ? "X07" : "H22"; if (a.mid) return a.rodless ? "H10" : "H08"; if (a.rodless || a.longs || u.stroke >= 500) return "H11"; if (a.fback) return "H04"; if (a.soften) return "H15"; if (a.fout) return "H05"; if (a.save || a.lowret) return "H14"; if (a.single) return "H16"; if (a.sync && n === 2) return "H25"; if (a.slide) return a.offhold || !a.offrel ? "H12" : "H12"; if (a.guide) return "H13"; if (a.dbl) return "H19"; if (a.offhold) return "H02"; if (a.pen) return "H20"; return /^[xy]$/.test(u.s) ? "H02" : "H01";
    }
  }
  var NAME = { pad: "吸盤", grip: "夾爪", rot: "旋轉", sep: "分料", stop: "擋停", lift: "頂升", pin: "定位銷", clamp: "夾緊", press: "壓入", glue: "點膠", blow: "吹氣", bel: "壓輪", two: "壓缸", or: "推缸", foot: "夾緊", recip: "往復", z: "Z 升降", h: "推缸", cyl: "推缸", motor: "馬達" };
  var MULTI1 = { pad: 1, glue: 1, blow: 1, sep: 1, two: 1, or: 1, foot: 1, recip: 1 };   /* 一個迴路就含多個 */
  var MOVE = { pad: 1, grip: 1, rot: 1, stop: 1, lift: 1, pin: 1, clamp: 1, press: 1, z: 1, h: 1, cyl: 1, foot: 1, two: 1, or: 1 };

  /* 自訂說法：每行「說法=迴路代號」 */
  function terms() { var t = ""; try { t = localStorage.getItem("pt210_terms") || ""; } catch (e) {} return t.split("\n").map(function (l) { var m = /^\s*(.{1,12}?)\s*[=＝]\s*([A-Za-z]{1,2}\d{2})/.exec(l); return m ? { w: norm(m[1]), m: m[2].toUpperCase() } : null; }).filter(function (x) { return x && window.__t2d.mods().some(function (q) { return q.id === x.m; }); }).sort(function (a, b) { return b.w.length - a.w.length; }); }
  function parse(text) {
    var T0 = norm(text), title = "", G = {}, U = [], EV = [], unk = [], m;
    if ((m = /^\s*([^，。；\n：]{2,16}(?:站|機|台|區|設備|機構|治具|檢查|工位|單元)?)\s*：(?!\s*$)/.exec(T0)) && !/順序|流程|步驟/.test(m[1])) { title = m[1].trim(); T0 = T0.slice(m[0].length); }
    else if ((m = /^\s*([^，。；\n：]{2,14}(?:站|機|(?<!滑)台|設備|工位|單元))\s*(?=[，。；\n])/.exec(T0))) { title = m[1].trim(); if (!LEX.some(function (r) { r.re.lastIndex = 0; return r.f !== "pp" && r.re.test(title); })) T0 = T0.slice(m[0].length); }
    var sm = /(?:動作順序|動作流程|順序|流程|步驟|動作)\s*(?:是|為)?\s*：\s*([\s\S]+)$/.exec(T0), raw = sm ? sm[1] : "", body = sm ? T0.slice(0, sm.index) : T0;
    if (/[+]/.test(raw)) { var typed = raw.replace(/[。\n，]/g, " ").trim(); raw = ""; }
    if (/安全|LOTO|上鎖|殘壓|緩啟動|慢啟動|衝出來|開機/i.test(T0 + title)) G.safe = 1;
    body = dropNeg(body);
    var cust = terms(), famOf = function (id) { return { H: "h", V: "z", C: "clamp", G: "grip", R: "rot", VA: "pad", B: "blow", X: "cust", T: { T01: "stop", T02: "stop", T03: "sep", T04: "lift", T05: "pin" }[id] }[id.replace(/\d+$/, "")] || "cust"; };
    /* 條件常跟機構隔一個逗號，所以先記住目前的機構 */
    var LT = {}, addN = 0, cur = null, pend = {}, sep = "[。；\\n，、]|然後|接著|之後|以後|最後|完成後|做完後?|(?<!不)再(?!加)|並且|以及|還有|還要(?=[一兩二三有加])|搭配|而且";
    function units(f, s) { return U.filter(function (u) { return u.f === f && (s == null || u.s === s); }); }
    function add(f, s, name, n) { var u = { f: f, s: s, name: name, n: n || 1, a: {}, w: [] }; U.push(u); return u; }
    function ev(u, d) { if (u && d) EV.push([u, d]); }
    function clause(c, isSeq) {
      var H = [], used = []; c = c.trim(); if (!c) return;
      if ((m = /(?:等|停|保持|維持)[^，\d]{0,4}(\d+(?:\.\d+)?)\s*秒/.exec(c)) && (isSeq || !/行程/.test(c))) EV.push(["T", m[1]]);
      LEX.forEach(function (r) { r.re.lastIndex = 0; var x; while ((x = r.re.exec(c))) { var a = x.index, b = a + x[0].length; if (!x[0].length) { r.re.lastIndex++; continue; } if (used.some(function (q) { return a < q[1] && b > q[0]; })) continue; used.push([a, b]); H.push({ a: a, b: b, f: r.f, d: r.d, s: r.s, n: r.n, w: x[0] }); } });
      H.sort(function (p, q) { return p.a - q.a; }); if (cust.length) { cust.forEach(function (t) { var a = c.indexOf(t.w); if (a < 0) return; H = H.filter(function (h) { return h.b <= a || h.a >= a + t.w.length; }); var fam = famOf(t.m); H.push({ a: a, b: a + t.w.length, f: fam, d: "+", s: "u" + t.m, n: t.w, w: t.w, fix: t.m }); }); H.sort(function (p, q) { return p.a - q.a; }); }
      var has = function (f) { return H.some(function (h) { return h.f === f; }); }, newOne = /另|其他|還有[^，]{0,2}支|再加|又[^，]{0,2}支|加[一兩二]支/.test(c) || /^\s*[一兩二三四\d]\s*支/.test(c), A = attrs(c, {});
      /* 「夾」單獨出現：已有夾爪就是夾爪動作；提到治具、工件固定、加工是夾緊；否則看有沒有搬移 */
      var main0 = H.filter(function (h) { return !/^(cyl|rel|recip)$/.test(h.f); });
      /* 推＋橫移方向詞在同一句：是同一支 */
      if (H.some(function (h) { return h.f === "h" && h.s === "push"; }) && H.some(function (h) { return h.f === "h" && /^[xy]$/.test(h.s) && /左右|前後|往[左右]|從/.test(h.w); }) && !/[兩二]\s*支|另/.test(c)) { var pu = H.filter(function (h) { return h.f === "h" && h.s === "push"; })[0]; H = H.filter(function (h) { return h === pu || h.f !== "h"; }); }
      H.forEach(function (h) {
        if (h.f === "gc" || (h.f === "clamp" && /夾(?:住|到|好|著|持)/.test(h.w))) h.f = units("grip").length || has("grip") ? "grip" : units("clamp").length || /治具|加工|焊|鎖|鑽|固定|踏|剪|切|按下去|壓力|(?:知道|確認)[^，。；]{0,6}夾/.test(T0) || (h.f === "clamp" && !/爪/.test(T0)) || /對中|中間|一左一右/.test(c) ? "clamp" : "grip";
        if (h.f === "clamp" && (has("bel") || units("bel").length && !newOne)) h.f = "skip"; if (h.f === "rot" && /旋轉[^，。；]{0,2}夾緊/.test(c)) h.f = "skip"; if (h.f === "z" && !h.d && /一支|缸/.test(c) && has("h") && false) h.f = "skip"; if (h.f === "cyl" && /用氣缸/.test(c) && main0.length) h.f = "skip"; if (h.f === "clamp" && has("foot")) h.f = "skip";
        if (h.f === "z" && /刀|起子/.test(h.n) && has("two")) h.f = "skip"; if ((h.f === "z" || h.f === "press" || h.f === "clamp" || h.f === "cyl") && (has("two") || units("two").length)) h.f = "skip"; if ((h.f === "clamp" || h.f === "cyl") && units("foot").length && !newOne) h.f = "skip";
        if (h.f === "two" || h.f === "foot") { var pv = U[U.length - 1]; if (pv && pv.f !== h.f && /^(z|press|clamp|cyl|h)$/.test(pv.f) && !newOne) { U.pop(); EV = EV.filter(function (e) { return e[0] !== pv; }); pv.f = h.f; pv.name = h.f === "two" ? "壓缸" : "夾緊"; U.push(pv); } }
        if (h.f === "grip" && /^抓/.test(h.w) && !/爪|夾/.test(T0) && /吸盤|真空/.test(T0)) h.f = "pad";
        if (h.f === "rot" && has("recip")) h.f = "skip"; if (h.f === "h" && units("foot").length && !newOne && !/推|橫/.test(h.w)) h.f = "skip"; if (h.f === "h" && h.s === "push" && H.some(function (g) { return g.s === "door"; })) h.f = "skip"; if (h.f === "pin" && has("press")) h.f = "skip"; if (h.f === "stop" && /推動?擋/.test(c)) h.f = "skip";
        if (h.f === "z" && h.d && has("pin")) h.f = "skip"; if (h.f === "clamp" && ((has("pad") && /真空|固定/.test(c)) || (/鎖緊/.test(h.w) && /起子|螺絲/.test(T0)))) h.f = "skip";
        if (h.f === "bare") h.f = has("two") || units("two").length ? "skip" : /板|台面/.test(c) && units("clamp").length ? "skip" : units("z").some(function (u) { return !u.s; }) || H.some(function (g) { return g.f === "z" && !g.s; }) ? "z" : has("clamp") || has("press") || units("clamp").length || units("press").length || has("bel") || units("bel").length || has("two") || units("two").length ? "skip" : "clamp";
        if (h.f === "z" && (has("stop") || units("stop").length) && !units("z").length && !/缸|軸|頭|起子/.test(c)) h.f = "skip"; if (h.f === "stop" && units("sep").length || h.f === "stop" && has("sep")) h.f = "skip";
        if (/^搬/.test(h.w) && /導桿|推/.test(T0) && !G.pp && !has("pad") && !has("grip") && /怕|時|重物/.test(c)) h.f = "skip"; if (h.f === "h" && has("foot")) h.f = "skip"; if (h.f === "hand" || (units("recip").length && /^(h|cyl)$/.test(h.f) && !newOne)) h.f = "skip"; if (h.f === "z" && h.d && !h.s && has("clamp") && /壓板/.test(c)) h.f = "skip"; if (/^搬(?!到)/.test(h.w) && (has("pad") || has("grip"))) h.f = "skip"; if (h.f === "cyl" && units("sep").length && /料管/.test(c)) h.f = "skip";
        if (h.f === "h" && h.w === "水平" && /水平[^，]{0,2}放/.test(c)) h.f = "skip";
        /* 頂升／推，配上氣缸字眼和負載時當成垂直頂升缸 */
        if (h.f === "lift") h.cyl = /往上推|向上推|舉/.test(h.w) || /(?:雙動|垂直)?缸[^，]{0,20}(?:往上|向上)/.test(c);
      });
      H = H.filter(function (h) { return h.f !== "skip"; });
      /* 「A 缸…，B 缸…」：不同字母是不同支，同字母是同一支 */
      var lm = /(?:^|[^A-Za-z])([A-H])\s*氣?缸/.exec(c), lt = lm ? lm[1] : "", lu = lt && LT[lt]; if (lt && !lu && Object.keys(LT).length) newOne = true; if (lu) { cur = lu; newOne = false; }
      if (H.some(function (h) { return h.f === "lift"; })) H = H.filter(function (h) { return h.f !== "z" || h.d === "-"; });
      /* 「氣缸」是補語：句子裡有更明確的機構就只拿它的數量 */
      var cyl = H.filter(function (h) { return h.f === "cyl"; }), main = H.filter(function (h) { return !/^(cyl|rel|recip)$/.test(h.f); }), noun = {};
      if (main.length) H = H.filter(function (h) { return h.f !== "cyl"; });
      /* 同一句裡同一個機構講兩次（Z 軸一支垂直缸）只算一次 */
      H = H.filter(function (h, i) { return !H.some(function (g, j) { return j < i && g.f === h.f && h.f === "z" && !h.d && g.s === h.s; }); });
      if (has("z") && H.some(function (h) { return h.f === "h" && h.w === "水平"; })) H = H.filter(function (h) { return h.w !== "水平"; });
      var plain = H.filter(function (h) { return h.f === "h" && !h.s; }); if (plain.length && H.some(function (h) { return h.f === "h" && h.s && !/^(back|go)$/.test(h.s); })) H = H.filter(function (h) { return plain.indexOf(h) < 0; });
      if (!H.length) {
        if ((m = /^(?:左|右|前|後|上|下)[邊側面]?\s*([一兩二三四\d])\s*支$/.exec(c))) { addN += toN(m[1]); return; }
        var any = Object.keys(A).length, tgt = cur; params(c, tgt || pend);
        if (any) { if (A.save && units("pad").length) tgt = units("pad")[0]; if (A.person || A.offhold || A.keep || A.estop) tgt = tgt && /^(z|lift|grip|pad|clamp|h|cyl)$/.test(tgt.f) ? tgt : units("z")[0] || tgt; if (tgt) { attrs(c, tgt.a); tgt.w.push(c); } else { attrs(c, pend); } }
        else if (!/\d/.test(c) && c.replace(/\s/g, "").length > 3 && !/我要|需要|幫我|氣壓|迴路|機台|產品|工件|設計|畫/.test(c)) unk.push(c); return;
      }
      H.forEach(function (h, i) {
        var pe = i ? H[i - 1].b : 0, ns = i + 1 < H.length ? H[i + 1].a : c.length, seg = H.length === 1 ? c : c.slice(pe, ns), q = count(c, h.a, h.b, pe, ns), f = h.f, u = null;
        if (/^(grip|rot|pin)$/.test(f) && /[三四]點/.test(c)) q = { n: 1, x: 0 };
        if (cyl.length && main.length === 1 && !q.x) q = count(c, cyl[0].a, cyl[0].b, 0, c.length); if (/四(?:個)?角|兩側|兩邊|左右各|左右(?=[壓夾])|一左一右/.test(c) && f === "clamp" && q.n < 2) q = { n: /四/.test(c) ? 4 : 2, x: 1 };
        if (f === "pp") { G.pp = 1; attrs(c, pend); params(c, pend); return; }
        if (f === "rel") { var hd = cur && /^(pad|grip|clamp)$/.test(cur.f) ? cur : units("pad")[0] || units("grip")[0] || units("clamp")[0]; if (hd) ev(hd, "-"); else if (!cur && !U.length) attrs(c, pend); else G.rel = 1; if (cur && H.length === 1) attrs(c, cur.a); return; }
        if (f === "recip") { if (units("recip").length) return; u = cur && /^(h|cyl)$/.test(cur.f) ? cur : units("cyl")[0]; if (AT.noelec.test(T0)) { if (u) { u.f = "recip"; u.name = "往復"; } else { u = add("recip", "", "往復"); } cur = u; } else if (!u) cur = add("cyl", "", "推缸"); return; }
        if (h.fix) { u = U.filter(function (x) { return x.fix === h.fix && x.name === h.n; })[0]; if (!u) { u = add(f, h.s, h.n, q.n); u.fix = h.fix; } attrs(seg, u.a); params(seg, u); u.w.push(h.w); ev(u, "+"); cur = u; return; }
        if (lu && /^(h|cyl)$/.test(f) && /^(h|cyl)$/.test(lu.f) || lu && f === lu.f) { attrs(c, lu.a); params(c, lu); if (h.d) ev(lu, h.d); return; }
        var same = units(f), sub = f === "h" ? h.s : null;
        if (f === "h" && h.s === "go" && (has("stop") || has("pin"))) return;
        if (f === "h" && h.s === "go" && cur && /^(stop|pin|lift|z|clamp)$/.test(cur.f) && i > 0) { attrs(c, cur.a); return; }
        if (f === "h" && /^(back|go)$/.test(h.s)) { u = lt && newOne ? add("h", "", "推缸") : cur && cur.f === "h" ? cur : same[same.length - 1] || units("cyl").pop() || null; if (!u) { if (h.s === "back" && !isSeq && !(cur && /^(grip|pad|rot)$/.test(cur.f) && /後退|後拉|退/.test(h.w))) { if (cur) attrs(c, cur.a); return; } u = add("h", "", "推缸"); } ev(u, h.d); attrs(seg, u.a); params(seg, u); cur = u; if (lt && !LT[lt]) LT[lt] = u; return; }
        if (f === "h" && !h.s) sub = /滑台|無桿/.test(h.w) ? "x" : "";
        if (f === "cyl" && cur && U.length === 1 && q.n === 1 && /^\s*(?:只)?(?:用|由|靠)/.test(c)) { attrs(c, cur.a); params(c, cur); return; }
        if (f === "cyl") { same = U.filter(function (x) { return /^(cyl|h|z|lift)$/.test(x.f); }); if (!q.x && !newOne && cur && !same.length && /^(clamp|press|stop|pin|sep)$/.test(cur.f)) u = cur; else if (same.length && !q.x && !newOne) u = cur && same.indexOf(cur) >= 0 ? cur : same[same.length - 1]; }
        else if (f === "z") { var lf = units("lift"); if (h.s) u = same.filter(function (x) { return x.s === h.s; })[0]; else u = same[0] || (h.d && lf[0]) || null; if (!u && !h.s && units("cyl").length && !q.x) { u = units("cyl")[0]; u.f = "z"; u.name = NAME.z; } if (u && (newOne || (q.x && !h.d)) && !h.s && u.w.length && same.length) u = null; if (!u && !q.x && !newOne && h.d && !h.s && units("press").length) u = units("press")[0]; }
        else if (f === "h") { u = same.filter(function (x) { return x.s === sub || (x.s === "door" && sub === "push" && !q.x) || (!x.s && sub === "push") || (x.s === "push" && !sub); })[0] || null; if (!u && sub === "x" && !q.x && units("rot").length && /放|另/.test(c) && !/橫移|平移|左右|軸/.test(h.w)) { return; } if (!u && units("cyl").length && !units("cyl")[0].gen && !newOne && (!q.x || cur === units("cyl")[0])) { u = units("cyl")[0]; u.f = "h"; u.s = sub; if (h.n) u.name = h.n; } if (u && newOne) u = null; if (u && q.x && q.n > 1 && u.n === 1 && u.w.length) u = null; }
        else { u = same[0] || null; if (!u && units("cyl").length && !units("cyl")[0].gen && !newOne && /^(clamp|press|stop|lift|pin)$/.test(f) && !cyl.length) { u = units("cyl")[0]; u.f = f; u.s = ""; u.name = h.n || NAME[f]; } if (u && !MULTI1[f] && (newOne || (q.x && !isSeq && u.w.length && !/同/.test(c)))) u = null; if (f === "clamp" && u && u.f === "clamp" && q.x && u.n === 1 && !newOne) u.n = q.n; }
        if (!u && !q.x && noun[f + "/" + sub]) u = noun[f + "/" + sub];   /* 同一句講兩次是同一支 */
        if (!u && /一[個支][^，。；]{1,6}一[個支]/.test(c)) u = same.filter(function (x) { return x.n > 1; })[0] || null;   /* 「一個抓料一個放料」是在說前面那兩個 */
        if (!u && q.n === 1 && !units("rot").length && /每[一個]?[段站區工排]/.test(c)) { var ev0 = /([二兩三四五六\d])\s*個?[段站區工排]/.exec(T0); if (ev0) q = { n: toN(ev0[1]), x: 1 }; }   /* 「分三段，每段一個」 */
        if (addN) { q = { n: q.n + addN, x: 1 }; addN = 0; } if (/[和跟與]/.test(c) && /各[一1][支個]/.test(c) && q.n === 1 && !MULTI1[f] && main.length === H.length && H.every(function (g) { return g.f === f; })) q = { n: 2, x: 1 };
        var fresh = !u; if (fresh) { u = add(f, f === "h" ? sub : h.s, h.n || (f === "h" && sub === "x" ? "X 橫移" : NAME[f]), q.n); if (h.cyl) u.cyl = 1; if (f === "cyl" && q.n > 1 && !used.some(function (g) { return g[0] > h.b; }) && !/依序|輪流|同步|同時|一起/.test(c)) u.gen = 1; if (f === "h" && sub === "x" && /移/.test(h.w) === false && h.w === "滑台") u.a.slide = "滑台"; Object.keys(pend).forEach(function (k) { if (/^(kg|bore|stroke|t|dir)$/.test(k)) u[k] = pend[k]; else u.a[k] = pend[k]; }); pend = {}; noun[f + "/" + sub] = u; }
        else if (q.x && q.n > u.n && MULTI1[f]) u.n = q.n;
        attrs(main.length <= 1 ? c : seg, u.a); params(main.length <= 1 ? c : seg, u); u.w.push(h.w); cur = u; if (lt && !LT[lt]) LT[lt] = u;
        if (h.d) ev(u, u.f === "lift" || (u.f === "z" && u.a.up && !u.s) ? (h.f === "z" ? (h.d === "+" ? "-" : "+") : h.d) : h.d); else if (/^(stop|pin)$/.test(u.f)) ev(u, "+");
      });
      /* 一句裡多個機構時，句尾的條件給最後一個；安全條件給垂直軸和夾持 */
      if (main.length > 1 && (A.offhold || A.keep)) U.forEach(function (x) { if (/^(pad|grip)$/.test(x.f) && main.some(function (h) { return h.f === x.f; })) { ["offhold", "keep", "airhold"].forEach(function (k) { if (A[k]) x.a[k] = x.a[k] || A[k]; }); } });
    }
    body.split(new RegExp(sep)).forEach(function (c) { clause(c || "", false); });
    var narr = /先|然後|接著|再|最後|之後|以後|完成後/.test(body) || EV.length >= 4, n0 = EV.length; if (raw) { EV = []; raw.split(new RegExp(sep + "|[→>]")).forEach(function (c) { clause(c || "", true); }); }
    /* 「點膠機：Z 軸下降…」：名稱裡的製程，內文沒再提也要有 */
    if (title && U.length) [["glue", /[點推塗灌]膠/], ["blow", /吹氣|清潔站/], ["rot", /翻轉|旋轉/]].forEach(function (p) { if (p[1].test(title) && !units(p[0]).length) add(p[0], "", p[0] === "rot" && /翻/.test(title) ? "翻轉" : NAME[p[0]], 1); });
    /* 取放：沒寫的補齊 */
    if (G.pp) {
      if (!units("h").length) U.unshift(Object.assign({ f: "h", s: "x", name: "X 橫移", n: 1, a: { slide: "" }, w: ["取放"] })), U[0].a.slide = "取放";
      if (!units("z").length && !units("lift").length) U.splice(1, 0, { f: "z", s: "", name: "Z 升降", n: 1, a: {}, w: ["取放"] }); if (!units("pad").length && !units("grip").length) U.push({ f: "pad", s: "", name: "吸盤", n: 1, a: {}, w: ["取放"] });
      Object.keys(pend).forEach(function (k) { var z = units("z")[0]; if (!z) return; if (/^(kg|bore|stroke|t|dir)$/.test(k)) { if (!z[k]) z[k] = pend[k]; } else U.forEach(function (x) { if (/^(z|pad|grip)$/.test(x.f)) x.a[k] = x.a[k] || pend[k]; }); }); if (n0 < 4 && !raw) EV = [];
    }
    var gen = U.filter(function (u) { return u.gen; })[0]; if (gen) { var others = U.filter(function (u) { return u !== gen && MOVE[u.f] && !/^(pad|grip)$/.test(u.f); }).reduce(function (s, u) { return s + u.n; }, 0); if (others) { if (gen.n <= others + (gen.w.length > 1 ? gen.n : 0)) { U.splice(U.indexOf(gen), 1); EV = EV.filter(function (e) { return e[0] !== gen; }); } else gen.n -= others; } }
    /* 順序用代號寫（A+ B+ B- A-）：代號依序給還沒有代號的致動器，不夠就補氣缸 */
    if (typed) {
      var tk = []; typed.replace(/([^\s&+\-]+)\s*[+\-]/g, function (m0, k) { k = k.toUpperCase(); if (tk.indexOf(k) < 0) tk.push(k); return m0; });
      if (tk.length && tk.every(function (k) { return /^[A-Z]\d?$/.test(k); })) { var act = U.filter(function (u) { return MOVE[u.f] || u.f === "recip"; }), ex = []; act.forEach(function (u) { for (var j = 0; j < u.n; j++) ex.push(j || u.n > 1 ? Object.assign({}, u, { n: 1 }) : u); }); U = U.filter(function (u) { return act.indexOf(u) < 0; }).concat(ex); while (ex.length < tk.length) { var nu = { f: "h", s: "", name: "", n: 1, a: {}, w: ["順序"] }; ex.push(nu); U.push(nu); } tk.forEach(function (k, i) { ex[i].name = k; }); }
    }
    if (!U.length && /手動|按鈕|按一下|按下/.test(T0) && /氣動門|開|關|缸/.test(T0)) U.push({ f: "h", s: "door", name: /門/.test(T0) ? "門" : "推缸", n: 1, a: { man: "手動" }, w: ["手動"] });
    if (!U.length) return title && !parse.deep ? (function () { parse.deep = 1; try { return parse(title); } finally { parse.deep = 0; } })() : null;
    /* 純氣動：兩缸順序、延時回程、按鈕記憶 */
    if (AT.noelec.test(T0)) {
      var ac = U.filter(function (u) { return u.f === "h" || u.f === "cyl"; }), an = ac.reduce(function (t, u) { return t + u.n; }, 0), fx = "";
      if (ac.length === U.length) { if (an === 2 && /順序|依序|先|再|然後/.test(T0)) fx = "X10"; else if (an === 1 && /延時|延遲|自動(?:縮|退|回)|停[^。]{0,10}(?:再|自動)?[縮退回]/.test(T0)) fx = "X09"; else if (an === 1 && /按鈕|按一下|按下/.test(T0) && !/放開就/.test(T0)) fx = "X08"; }
      if (fx) { U = [{ f: "cust", s: "", name: "氣缸", n: 1, a: {}, w: ["純氣動"], fix: fx }]; EV = []; }
    }
    if (U.length === 1) attrs(body, U[0].a);   /* 只有一個機構：條件寫在哪一句都算它的 */
    var hit = []; LEX.forEach(function (r) { r.re.lastIndex = 0; var x; while ((x = r.re.exec(T0))) { if (!x[0]) { r.re.lastIndex++; continue; } if (r.f !== "bare" && r.f !== "gc" || true) hit.push([x.index, x.index + x[0].length]); } });
    for (var ak in AT) { var am = AT[ak].exec(T0); if (am && am[0]) hit.push([am.index, am.index + am[0].length]); }
    T0.replace(/\d+(?:\.\d+)?\s*(?:kg|mm|秒|支|個|顆)?|φ\s*\d+/g, function (w, p) { hit.push([p, p + w.length]); return w; });
    last = { T0: T0, hit: hit, EV: EV, raw: raw, narr: narr, typed: typed };
    return finish(U, EV, { T0: T0, title: title, G: G, raw: raw, narr: narr, typed: typed, unk: unk });
  }
  /* 展開數量、選迴路、排順序（規則和本機 AI 共用） */
  function finish(U, EV, x) {
    var T0 = x.T0, title = x.title || "", G = x.G || {}, unk = x.unk || [], raw = x.raw, narr = x.narr, typed = x.typed;
    var out = [], ref = [], note = [], why = [];
    U.forEach(function (u) {
      var id = u.fix || choose(u, G), k = MULTI1[u.f] || /^(C09|H25|T03)$/.test(id) ? 1 : u.n; if (id === "C09" && u.n >= 3) k = Math.ceil(u.n / 2); if (u.f === "pad" && u.n >= 5 && id !== "VA16") k = Math.ceil(u.n / 4); if (u.f === "clamp" && id !== "C09" && u.n > 2) k = 1;
      for (var j = 0; j < k; j++) { var r = { m: id, name: u.name }; ["kg", "bore", "stroke", "t", "dir"].forEach(function (f) { if (u[f]) r[f] = u[f]; }); if (/^V02|^T04/.test(id) && r.kg) r.dir = "vu"; ref.push(u); out.push(r); }
      if (u.f === "pad" && u.n === 3) note.push("沒有剛好三個吸盤的迴路，用四吸盤代替；不用的那個可以刪掉並塞住"); if (u.f === "clamp" && u.a.soft && u.n > 1) note.push("「" + u.name + "」怕壓傷，用一個可調壓的迴路；要多點夾緊時把缸並聯在同一個閥後面");
    });
    var all = T0 + title, sup = G.safe || /急停/.test(all) || out.length >= 4 ? "full" : U.some(function (u) { return u.f === "pad" || u.f === "glue"; }) || /潔淨|無塵|無油|食品|光學/.test(all) ? "clean" : "basic";
    var o = window.__t2d.normalize({ name: title, supply: sup, units: out, seq: "" });
    o.note = note; o.why = o.units.map(function (r, i) { var u = ref[i], w = []; Object.keys(u.a).forEach(function (k) { var t = String(u.a[k]).replace(/^[要會的]/, ""); if (t && w.join("|").indexOf(t) < 0) w.push(t); }); return w.slice(0, 3); });
    if (o.units.some(function (u) { return u.kg && !u.bore; })) note.push("有寫負載、沒寫缸徑的氣缸，會依 5 bar 自動選缸徑");
    if(U.some(function(u){return u.a.offhold||u.a.airhold||u.a.keep||u.a.person||u.a.estop}))note.push("保位／防墜要求尚未驗證。記憶閥只可能保持閥位，不保證停止或夾持；須依負載、洩漏及安全機構另行驗證");
    var ns = U.filter(function (u) { return /^(z|lift|grip|pad)$/.test(u.f) && !["offhold", "offrel", "airhold", "keep", "estop", "person", "longhold"].some(function (k) { return u.a[k]; }); }).map(function (u) { return "「" + u.name + "」"; }).filter(function (n, i, A) { return A.indexOf(n) === i; });
    if (ns.length) note.push(ns.join("") + "沒有讀到停電或斷氣時的要求。如果不能掉、不能鬆，請寫出來，或直接改選迴路");
    if (U.some(function (u) { return u.f === "z" && !u.kg; })) note.push("垂直軸沒有寫負載，缸徑先用 20，請補上重量"); if (unk.length) note.push("這幾句沒有看懂，請確認是否需要：" + unk.slice(0, 4).map(function (t) { return "「" + t.slice(0, 20) + "」"; }).join(""));
    o.seq = typed || ((raw || narr) && EV.length > 1 ? order(o, ref, EV) : "") || window.__t2d.defSeq(o); return o;
  }
  /* ---------- 5. 動作順序：照敘述排，略過重複，放料前先下降，最後全部回原位 ---------- */
  function order(o, ref, EV) {
    var A = window.__t2d.acts(o), mv = window.__t2d.mv, st = new Map(), out = [], hist = [], nm = function (u) { var L = []; ref.forEach(function (r, i) { if (r === u && A[i]) L = L.concat(A[i]); }); return L.join("&"); };
    var z = null; EV.forEach(function (e) { if (e[0].f === "z" && !e[0].s) z = e[0]; }); if (!z) z = ref.filter(function (r) { return r.f === "z" && !r.s; })[0] || null;
    function go(u, d) { var n = nm(u); if (!n || (st.get(u) || "-") === d) return; if (u.f === "sep") return; out.push(mv(n, d)); st.set(u, d); hist = hist.filter(function (x) { return x !== u; }); if (d === "+") hist.push(u); }
    var hold = function (u) { return u.f === "pad" || u.f === "grip"; };
    EV.forEach(function (e) {
      if (e[0] === "T") { if (out.length) out.push("T" + e[1]); return; } var u = e[0], d = e[1];
      if (z && hold(u) && nm(z) && (st.get(u) || "-") !== d && ref.some(function (r) { return r.f === "h" || r.f === "rot"; })) go(z, "+");
      if (z && u !== z && /^(h|rot)$/.test(u.f) && st.get(z) === "+" && EV.some(function (q) { return hold(q[0]); })) go(z, "-"); go(u, d);
    });
    ref.forEach(function (u) { if (nm(u) && !st.has(u) && (MOVE[u.f] || u.fix)) go(u, "+"); });
    var rest = hist.slice().reverse(); rest.sort(function (a, b) { var r = function (x) { return hold(x) ? 0 : x === z ? 1 : 2; }; return r(a) - r(b); }); rest.forEach(function (u) { go(u, "-"); }); return out.join(" ");
  }
  /* ---------- 6. 本機 AI 只負責「有哪些機構、什麼條件」，迴路由 choose() 決定 ---------- */
  var AF = { push: ["h", "push", "推料", "水平推、送、頂出、推開關門"], move: ["h", "x", "X 橫移", "水平軸：帶著夾爪或吸盤左右、前後移動"], updown: ["z", "", "Z 升降", "垂直軸：帶著夾爪、吸盤、工具上下，或刀具、壓頭往下"], lift: ["lift", "", "頂升", "從下面把載具、平台、工件往上頂"], clamp: ["clamp", "", "夾緊", "把工件、治具壓住或夾住固定，不搬走"], gripper: ["grip", "", "夾爪", "夾起工件搬走的夾爪"], suction: ["pad", "", "吸盤", "真空吸盤"], rotate: ["rot", "", "旋轉", "旋轉、翻轉、轉台"], stopper: ["stop", "", "擋停", "輸送線上擋住載具或工件"], separate: ["sep", "", "分料", "一次只放一個"], pin: ["pin", "", "定位銷", "插銷定位"], press: ["press", "", "壓入", "壓入、壓合、鉚合，要控制力量"], glue: ["glue", "", "點膠", "點膠、灌膠"], blow: ["blow", "", "吹氣", "吹氣清潔、吹走"], bellows: ["bel", "", "壓輪", "氣囊、張力"], twohand: ["two", "", "壓缸", "雙手同時按才動的壓缸（已含氣缸）"], foot: ["foot", "", "夾緊", "腳踏控制的夾緊（已含氣缸）"], auto: ["recip", "", "往復", "不用電的純氣動自動往復（已含氣缸）"] };
  var AC = { poweroff_hold: ["offhold", "說明寫了停電／斷電時不能動、不能掉、不能鬆"], poweroff_release: ["offrel", "說明寫了停電／斷電時要放開、打開、縮回、放行"], airoff_hold: ["airhold", "說明寫了沒氣、斷氣時也要保持"], no_drop: ["keep", "說明寫了不能掉、不能鬆"], stop_midway: ["mid", "要能停在中間、多段或任意高度"], estop_lock: ["estop", "急停要立刻鎖住"], person_under: ["person", "人會進到下面"], fragile: ["soft", "工件怕壓、怕夾、易碎、很薄、不能有痕"], force_adjustable: ["adj", "力量或壓力要可以調"], confirm: ["confirm", "要確認有夾到、有吸到"], save_air: ["save", "要省氣"], fast_return: ["fback", "回程要快"], fast_out: ["fout", "伸出要快"], soft_landing: ["soften", "到位要慢、要減速"], long_stroke: ["longs", "長行程或無桿缸"], manual: ["man", "用手動閥操作，不接 PLC"], porous: ["porous", "紙箱等會透氣的工件"], size_varies: ["vary", "工件大小會變"], strong_blow: ["strong", "要瞬間強力吹"], precise: ["exact", "膠量要準、要穩定"], two_stage: ["step", "先輕輕碰到再加壓"], single_acting: ["single", "單動缸"], sync: ["sync", "兩支要同步"] };
  function aiPrompt(text) {
    return "你負責讀懂自動化設備的說明，列出裡面會動的機構。只勾選說明有寫到的，不要自己加機構或條件。\n\n機構 type：\n" + Object.keys(AF).map(function (k) { return k + "＝" + AF[k][3]; }).join("\n") + "\n\n條件 cond（沒寫就留空）：\n" + Object.keys(AC).map(function (k) { return k + "＝" + AC[k][1]; }).join("\n") +
      "\n\n規則：同一個機構講很多次只列一次，去和回（推進去再拉回來、下降再上升）是同一個；n 是氣缸或吸盤的數量，不是工位數或物品數；相機、噴碼、機械手本身不是氣壓機構，不列；說「兩支、三個」時填 n；說「不要、不用」的不要列；name 用說明裡的詞，6 字內；kg、bore、stroke 有寫數字才填。\n\n例：「兩支缸壓住工件，停電不能鬆，再用一支缸推出去」\n" + '{"units":[{"type":"clamp","name":"壓住","n":2,"cond":["poweroff_hold"]},{"type":"push","name":"推出","n":1,"cond":[]}]}' + "\n例：「滑台移過去，下降吸料，再上升移回」\n" + '{"units":[{"type":"move","name":"滑台","n":1,"cond":[]},{"type":"updown","name":"升降","n":1,"cond":[]},{"type":"suction","name":"吸料","n":1,"cond":[]}]}' + "\n\n說明：\n" + text;
  }
  function aiSchema() { var n = { type: "number" }; return { type: "object", properties: { units: { type: "array", maxItems: 12, items: { type: "object", properties: { type: { type: "string", enum: Object.keys(AF) }, name: { type: "string", maxLength: 8 }, n: { type: "integer", minimum: 1, maximum: 8 }, cond: { type: "array", maxItems: 5, items: { type: "string", enum: Object.keys(AC) } }, kg: n, bore: n, stroke: n }, required: ["type", "name", "n", "cond"] } } }, required: ["units"] }; }
  var last = null;
  function fromAI(o, text) {
    last = null; try { parse(text); } catch (e) {} var L = last || { EV: [] };
    var U = []; (o && Array.isArray(o.units) ? o.units : []).forEach(function (q) { var d = AF[q && q.type]; if (!d) return; var u = { f: d[0], s: d[1], name: String(q.name || d[2]).slice(0, 8), n: Math.max(1, Math.min(8, q.n | 0 || 1)), a: {}, w: [] }; (Array.isArray(q.cond) ? q.cond : []).forEach(function (c) { if (AC[c]) u.a[AC[c][0]] = AC[c][1].replace(/^說明寫了/, ""); }); ["kg", "bore", "stroke"].forEach(function (k) { if (q[k] > 0) u[k] = +q[k]; }); U.push(u); });
    if (!U.length) return null; var T = norm(text);
    /* 防呆：說明沒提到的安全條件不採用；去和回被拆成兩支時併回一支；只有一個機構時補上規則讀到的條件 */
    var NEED = { offhold: /停電|斷電/, offrel: /停電|斷電/, airhold: /斷氣|保壓/, estop: /急停|馬上|立刻|立即/, person: /人|維修/, man: /手動|按|扳|PLC/, save: /省|浪費|耗/, step: /先|兩段|二段/, sync: /同|一起/, prop: /./ };
    U.forEach(function (u) { for (var k in u.a) if (NEED[k] && !NEED[k].test(T)) delete u.a[k]; });
    if (!/另|又|再加|各|[兩二雙三四五六\d]\s*[支個組隻]/.test(T)) U = U.filter(function (u, i) { return !U.some(function (v, j) { return j < i && v.f === u.f && v.s === u.s; }); }); if (U.length === 1) attrs(T, U[0].a);
    /* 動作先後仍用規則讀到的，對到 AI 列出的同類機構 */
    var ev = L.EV.map(function (e) { if (e[0] === "T") return e; var c = U.filter(function (u) { return u.f === e[0].f; }), t = c.filter(function (u) { return u.s === e[0].s; })[0] || c[0]; return t ? [t, e[1]] : null; }).filter(Boolean);
    return finish(U, ev, { T0: norm(text), raw: L.raw, narr: L.narr, typed: L.typed && !U.some(function (u) { return !/^[A-Z]\d?$/.test(u.name); }) ? L.typed : "" });
  }
  window.__nlu210 = { marks: function () { if (!last || !last.hit) return null; var on = []; last.hit.forEach(function (h) { for (var i = h[0]; i < h[1]; i++) on[i] = 1; }); var out = []; for (var i = 0; i < last.T0.length; i++) { var b = !!on[i], q = out[out.length - 1]; if (q && q[0] === b) q[1] += last.T0[i]; else out.push([b, last.T0[i]]); } return out; }, aiPrompt: aiPrompt, aiSchema: aiSchema, fromAI: fromAI, parse: parse, norm: norm, attrs: AT, lex: LEX };
})();
