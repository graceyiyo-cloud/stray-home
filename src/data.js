// 七個通報、十八隻貓狗、五十四位想領養的人。要改文字或難度，改這一份就好
import { rng } from './util.js';

const L = (hair, top, ext = [], o = {}) => ({ hair, top, bot: ['pants', '#7c8791'], shoes: ['sneaker', '#ece5d8'], ext, ...o });
export const ME = { hair: ['bob', '#6b5548'], top: ['stripe', '#f5efe3', '#9fb6c4'], bot: ['pants', '#8296a8'], shoes: ['sneaker', '#d98f78'], ext: ['bucket', 'vest', 'straps'] };
export const VET = L(['bun', '#4f423b'], ['jacket', '#fbfaf5', '#a9c6bd'], ['glasses']);
export const NPC = {
  boss: { n: '老闆娘', look: L(['perm', '#4c423e'], ['tee', '#e3a99b'], ['apron:#f0dfc6'], { bot: ['pants', '#6f7f8c'], shoes: ['slipper'], fat: 1.16 }) },
  chen: { n: '陳伯伯', look: L(['bald', '#c9c5bd'], ['tank', '#f6f3ea'], [], { bot: ['shorts', '#8b9a86'], shoes: ['slipper'], old: 1, fat: 1.12, skin: '#e3b08a' }) },
  guard: { n: '停車場管理員', look: L(['crop', '#55504c'], ['shirt', '#a9c0d0', '#f2efe6'], ['cap:#5f7f98'], { bot: ['pants', '#6a7480'], shoes: ['sneaker', '#5c5652'] }) },
  fish: { n: '魚攤老闆', look: L(['short', '#3f3836'], ['tee', '#f0e9dc'], ['apron:#5f7d96', 'towel'], { bot: ['pants', '#59636e'], shoes: ['boot', '#8a9f92'], fat: 1.1, skin: '#d29a74' }) }, auntie: { n: '菜攤阿姨', look: L(['bun', '#6a5a50'], ['long', '#c9b0bd'], ['apron:#a9c0a4', 'straw'], { shoes: ['boot', '#c08a7a'], old: 1 }) },
  runner: { n: '跑步的人', look: L(['pony', '#5a4539'], ['tank', '#e0a08c'], [], { bot: ['shorts', '#5e6b78'], shoes: ['sneaker', '#ecc06a'] }) },
  temple: { n: '廟公', look: L(['short', '#d8d5ce'], ['shirt', '#faf6ec', '#d8cfbe'], ['glasses', 'vest:#c4675a'], { bot: ['pants', '#7a7168'], shoes: ['sneaker', '#4e4843'], old: 1 }) }, oyster: { n: '蚵仔煎老闆', look: L(['crop', '#4a413c'], ['tee', '#e8d9b8'], ['apron:#c97868', 'towel'], { fat: 1.12, skin: '#d29a74' }) },
  arcade: { n: '娃娃機台主', look: L(['curly', '#4a3f3b'], ['hoodie', '#a9b79c'], ['glasses', 'capb:#e0a57e'], { bot: ['pants', '#5f6873'] }) },
};
export const CASES = [
  { k: 'shop', by: 'boss', when: '清晨', line: '車底下有貓，叫一早上了。', thx: '牠吃了我三份蛋餅，就叫蛋餅吧。', pets: ['danbing'] },
  { k: 'park', by: 'chen', when: '下午', line: '草叢會動，我孫子說有兩隻。', thx: '那隻小狗咬走我一隻拖鞋。送牠啦。', pets: ['liuliu', 'digua'] },
  { k: 'lot', by: 'guard', when: '傍晚', line: '發動前|先敲敲引擎蓋。', thx: '好，現在可以發動了。', pets: ['beitai', 'zuodian'] },
  { k: 'market', by: 'fish', when: '收攤前', line: '魚少了三條。', thx: '那三條魚算我請的。', pets: ['xizhuang', 'zhima', 'tuoxie'] },
  { k: 'river', by: 'runner', when: '黃昏', line: '水管裡有小狗。', thx: '草叢裡好安靜。明天跑步要不習慣了。', pets: ['heitang', 'heidou', 'huasheng'] },
  { k: 'temple', by: 'temple', when: '入夜', line: '供桌底下有尾巴。', thx: '我擲筊問過了，土地公說好。', pets: ['shengjiao', 'shishi', 'xiangyou', 'facai'] },
  { k: 'claw', by: 'arcade', when: '雨夜', line: '有一隻娃娃|會眨眼睛。', thx: '我要貼公告：會眨眼的那隻，已經被夾走了。', pets: ['baojia', 'shuini', 'yuxie'] },
];

// ring 警戒圈(公尺)、greed 貪吃、play 愛玩、nerve 緊張、warm 多快放心、cap 最多信任到哪裡
const A = (n, id, look, o, t) => ({ id, n, ...look, ...o, ...t });
export const PETS = Object.fromEntries([
  A('蛋餅', 'danbing', { sp: 'cat', body: 'fat', coat: 'orange', sex: 'm', age: '3 歲', kg: 6.2 }, { at: 'car2', ring: 1.7, greed: 1, play: 0.2, nerve: 0.35, warm: 1.7 }, {
    tell: '肚子叫得比喵聲還大。', tags: ['貪吃', '親人'], ads: ['一天三餐，絕不挑食', '體溫三十八度半，冬天很好用', '會聽袋子的聲音'], home: 'sofa',
    ask: [['護理師許小姐', '我連自己的便當都會秤重。牠的飯我也會秤。', L(['bob', '#4a3d37'], ['jacket', '#f4efe4', '#b7cfc6'])], ['隔壁阿嬤', '太瘦了啦，來我家，一天吃五餐。', L(['perm', '#d5d0c8'], ['longstripe', '#ecd5c4', '#b98a80'], ['glasses'], { old: 1 }), '兩個禮拜胖了一公斤，醫生打電話來了。'], ['工廠的王先生', '倉庫老鼠多，放著給牠自己抓就好。', L(['crop', '#4a4541'], ['shirt', '#b9c4c9', '#f1ece1']), '家訪時只看到倉庫和一個空碗，我們把牠帶回來了。']],
    letter: '體重降到 5.4 公斤了。代價是每天早上五點，牠會坐在我臉上叫我起床。' }),
  A('溜溜', 'liuliu', { sp: 'cat', body: 'slim', coat: 'calico', sex: 'f', age: '1 歲', kg: 3.4 }, { at: 'tree1', ring: 2, greed: 0.2, play: 1, nerve: 0.5, warm: 1.25 }, {
    tell: '一片葉子掉下來，牠看了三分鐘。', tags: ['愛玩', '愛爬高'], ads: ['會幫忙整理桌面', '每天練習從櫃子起飛', '不需要電池'], home: 'tower',
    ask: [['插畫家小高', '我在家工作，窗戶都裝好防墜網了。跳台買三座會太多嗎？', L(['pony', '#7a5a48'], ['hoodie', '#e6c9b4'])], ['十二樓的林先生', '公寓十二樓，風景很好。陽台沒有網子，貓應該不會跳吧？', L(['short', '#4b413b'], ['long', '#a9bdc6']), '第二天牠就站上欄杆了。林先生嚇到腿軟。'], ['周太太', '想幫女兒挑生日禮物，她膩了再說。', L(['long', '#5b463b'], ['longstripe', '#f3e9da', '#c79a88']), '三天就膩了。']],
    letter: '三座跳台都裝好了。牠最喜歡的是裝跳台的紙箱。' }),
  A('地瓜', 'digua', { sp: 'dog', body: 'pup', coat: 'yellow', sex: 'm', age: '4 個月', kg: 5.1 }, { at: ['bu4', 'bu6', 'bu3'], ring: 1.9, greed: 0.6, play: 1, nerve: 0.45, warm: 1.35, pup: 1 }, {
    tell: '尾巴搖到草叢一直晃。', tags: ['愛玩', '愛咬東西'], ads: ['咬過的都還能用', '尾巴一分鐘搖兩百下', '會長大，大多少不知道'], home: 'slippers',
    ask: [['陳伯伯', '我退休了，時間很多。拖鞋也很多，咬壞沒關係。', NPC.chen.look], ['上班族小吳', '平日早上八點出門，晚上十點回家，假日會陪牠。', L(['short', '#3f3836'], ['shirt', '#e9eef0', '#c9d6dc'], ['glasses']), '牠一個人在家十四個小時，沙發剩一半。'], ['頂樓的房東', '養在頂樓就好，狗不用進屋子。', L(['crop', '#8a8580'], ['tee', '#c7b59b'], [], { old: 1 }), '頂樓沒有遮陰，水盆是乾的。我們沒有把牠留下。']],
    letter: '拖鞋剩下三隻，都是左腳。' }),
  A('備胎', 'beitai', { sp: 'cat', body: 'cat', coat: 'black', sex: 'm', age: '4 歲', kg: 4.6 }, { at: ['car4', 'car7', 'car3'], ring: 3.2, greed: 0.75, play: 0.1, nerve: 1, warm: 0.4, cap: 0.42 }, {
    tell: '你走一步，牠就退一步。', tags: ['怕人', '慢熟'], ads: ['適合有耐心的人', '關燈就會消失', '牠在看你，你沒發現'], home: 'sofa',
    ask: [['圖書館的方先生', '我之前那隻，躲了半年才出來。半年而已，我可以等。', L(['short', '#6a5b50'], ['long', '#b9c4ae'], ['glasses'])], ['小羅', '想要一隻會撒嬌、可以抱著睡的。什麼時候可以接？', L(['curly', '#6b4d3d'], ['hoodie', '#d9b0a6']), '牠在床底下住了一個禮拜。'], ['五金行老闆', '黑貓可以避邪，放店門口。', L(['bald', '#9a948b'], ['tee', '#a9b6bd'], ['towel'], { fat: 1.12 }), '家訪時，牠被繫在店門口的招牌上。']],
    letter: '第 97 天，牠在我腳邊睡著了。我憋尿憋了兩個小時。' }),
  A('坐墊', 'zuodian', { sp: 'cat', body: 'cat', coat: 'tabby', sex: 'f', age: '2 歲', kg: 4.1 }, { at: ['sc2', 'sc3'], ring: 2, greed: 0.6, play: 0.5, nerve: 0.6, warm: 1, nap: 1 }, {
    tell: '睡得很熟，尾巴還在騎車。', tags: ['愛睡', '愛曬太陽'], ads: ['附贈恆溫坐墊功能', '一天營業四小時', '隨車附貓毛'], home: 'window',
    ask: [['樓下的蔡奶奶', '我家有一張沒人坐的椅子，曬得到太陽。', L(['bun', '#cfcac2'], ['jacket', '#c2a5b0', '#f4ecdf'], ['glasses'], { old: 1 })], ['音樂教室的老師', '家裡開音樂教室，白天學生比較多。', L(['long', '#4f413a'], ['tee', '#dfc27e']), '學生打鼓，牠一個禮拜沒睡好。'], ['洪先生', '可以換一隻小一點的嗎？大了就不可愛了。', L(['short', '#54483f'], ['stripe', '#f3ede0', '#8fa6b2'])]],
    letter: '那張椅子，現在真的沒人能坐了。' }),
  A('西裝', 'xizhuang', { sp: 'cat', body: 'cat', coat: 'tux', sex: 'm', age: '5 歲', kg: 5 }, { at: ['st2', 'st6', 'box2'], ring: 2.7, greed: 0.95, play: 0.35, nerve: 0.8, warm: 0.5, cap: 0.6, thief: 'st3' }, {
    tell: '嘴邊有魚鱗，眼神很鎮定。', tags: ['聰明', '會開門'], ads: ['穿著正式，隨時可以面試', '會開兩種鎖', '不承認任何事'], home: 'fridge',
    ask: [['大學生小葉', '冰箱我會加鎖。其實我哥也會半夜偷吃，剛好一起鎖。', L(['bob', '#5a463b'], ['stripe', '#f5efe3', '#d59a86'], ['bow'])], ['養魚的游先生', '家裡有養一缸魚，牠應該只會看看吧？', L(['short', '#4a4440'], ['shirt', '#c5d6d2', '#f4efe4']), '魚都沒事，但是牠整隻掉進魚缸。'], ['戴墨鏡的先生', '有品種證書嗎？沒有的話，可以便宜一點嗎？', L(['crop', '#3b3533'], ['jacket', '#8d8478', '#f3ead9'], ['glasses'])]],
    letter: '鎖被牠打開了。我們現在用兩道。' }),
  A('芝麻', 'zhima', { sp: 'cat', body: 'slim', coat: 'tortie', sex: 'f', age: '6 歲', kg: 3.6 }, { at: ['box1', 'ta1'], ring: 2.7, greed: 0.45, play: 0.15, nerve: 0.95, warm: 1.2 }, {
    tell: '耳朵一直往後轉，在聽你的腳步。', tags: ['怕吵', '想當獨生女'], ads: ['請用氣音跟牠說話', '一個人一隻貓剛剛好', '看起來在生氣，其實沒有'], home: 'kitchen',
    ask: [['一個人住的江小姐', '我一個人住，家裡最吵的是電鍋。', L(['long', '#4d403a'], ['long', '#c9d3c0'])], ['貓友阿德', '我家已經有四隻了，多一隻沒差。', L(['curly', '#5f4a3d'], ['tee', '#e2b8a0'], ['glasses']), '第一天就打了一輪。牠四戰四勝，但是大家都不開心。'], ['路過的太太', '花色亂亂的，有沒有好看一點的？', L(['perm', '#8a5f4a'], ['longstripe', '#ecdcd0', '#a88a94'])]],
    letter: '電鍋跳起來的時候，牠會看我一眼，叫我處理。' }),
  A('拖鞋', 'tuoxie', { sp: 'dog', body: 'dog', coat: 'yellow', ear: 'flop', sex: 'm', age: '7 歲', kg: 18 }, { at: 'lie1', ring: 1.6, greed: 0.7, play: 0.3, nerve: 0.3, warm: 1.5, mouth: 'slipper' }, {
    tell: '咬著一隻藍白拖，不肯放。', tags: ['穩重', '愛收集'], ads: ['自備拖鞋', '走路很慢，剛好聊天', '聽得懂「等一下」'], home: 'slippers',
    ask: [['林阿公', '年紀大沒關係，我走路也很慢。', L(['bald', '#d5d1c8'], ['shirt', '#dfe5dc', '#a9bcb0'], [], { old: 1, skin: '#e3b08a' })], ['晨跑的阿凱', '我每天晨跑十公里，找一個跑伴。', L(['crop', '#4a3f39'], ['tank', '#8fb0c0'], ['capb:#d98f78']), '跑到第二公里，牠坐下來不走了。最後是抱回家的。'], ['修車行', '看門用的，綁在車庫門口就可以。', L(['short', '#3f3a37'], ['tee', '#8c99a0'], ['cap:#6a6f73'], { fat: 1.1, skin: '#d29a74' }), '鐵鍊一公尺半，碗放在搆不到的地方。我們把牠帶回來了。']],
    letter: '我現在有十一隻拖鞋。鄰居來認領，走了九隻。' }),
  A('黑糖', 'heitang', { sp: 'dog', body: 'dog', coat: 'dblack', ear: 'flop', sex: 'f', age: '3 歲', kg: 15 }, { at: 'gr1', ring: 3, greed: 0.5, play: 0, nerve: 0.65, warm: 0.75, mom: 1 }, {
    tell: '一直回頭看水管。牠在找小孩。', tags: ['慢熟', '會顧家'], ads: ['給牠一個看得到門的位置', '不急，牠會自己走過來', '兩個小孩都安頓好了'], home: 'yard',
    ask: [['有院子的蘇小姐', '家裡有院子，圍牆一米八。牠可以自己決定要不要讓人摸。', L(['short', '#6e5a4c'], ['jacket', '#a8b59a', '#f3ecdc'])], ['三個孩子的爸爸', '我們家三個小孩，都很熱情！', L(['crop', '#4d433d'], ['stripe', '#f3ede0', '#d9a07f']), '小孩整天追著抱，牠躲在洗衣機後面。'], ['鄭先生', '會生的話，小狗可以分我賣嗎？已經結紮喔？那算了。', L(['short', '#5d534b'], ['shirt', '#d5c6ac', '#f4ecdc'], [], { fat: 1.1 })]],
    letter: '院子有七個位置可以躺，牠選了看得到大門的那一個。現在我每天下班，都有人在等。' }),
  A('黑豆', 'heidou', { sp: 'dog', body: 'pup', coat: 'dblack', sex: 'f', age: '3 個月', kg: 4.2 }, { at: ['gr3', 'pi4', 'gr4'], ring: 2, greed: 0.6, play: 1, nerve: 0.6, warm: 1, pup: 1 }, {
    tell: '看到什麼都想追，包括自己的尾巴。', tags: ['精力旺盛', '跑很快'], ads: ['會跑直線，也會跑圓圈', '充電二十分鐘，使用八小時', '已經追到自己的尾巴兩次'], home: 'path',
    ask: [['跑步的人', '我每天早晚都要跑河堤，本來就缺一個伴。', NPC.runner.look], ['住套房的小杜', '我們家住套房，八坪。平常比較少出門。', L(['bob', '#6a5143'], ['hoodie', '#c3b3cf']), '牠在八坪裡跑了三百圈。'], ['猶豫的先生', '長大如果太大隻，可以退嗎？', L(['short', '#4d4640'], ['long', '#bfae97'], ['glasses'])]],
    letter: '牠現在跑得比我快。昨天還回頭等我。' }),
  A('花生', 'huasheng', { sp: 'dog', body: 'pup', coat: 'brindle', sex: 'm', age: '3 個月', kg: 4.4 }, { at: ['pi2', 'pi1'], ring: 1.9, greed: 0.4, play: 0.2, nerve: 0.6, warm: 1.1, lonely: 1, pup: 1 }, {
    tell: '縮在最裡面。你蹲著，牠就看著你。', tags: ['怕孤單', '愛靠著人'], ads: ['一次只能抱一隻，請選牠', '會把下巴放在你腳上', '徵室友，會打呼可'], home: 'sofa2',
    ask: [['養柴犬的彭小姐', '我家的柴犬五歲，整天在找朋友。', L(['pony', '#5c473b'], ['tee', '#d8b48e'])], ['常出差的邱先生', '工作要出差，一個月大概有兩個禮拜在家。', L(['short', '#443c37'], ['shirt', '#f0eee8', '#b9c6cc'], ['glasses']), '行李箱一拿出來，牠就坐進去。'], ['釣魚的人', '先養看看，不適合再放回河堤。', L(['crop', '#6f665d'], ['long', '#9aa58c'], ['straw'], { skin: '#d29a74' })]],
    letter: '兩隻擠一張床。另一張床是空的。' }),
  A('聖筊', 'shengjiao', { sp: 'cat', body: 'cat', coat: 'cow', sex: 'm', age: '2 歲', kg: 4.3 }, { at: 'al1', ring: 2.5, greed: 0.8, play: 0.4, nerve: 0.85, warm: 1.1, boom: 1 }, {
    tell: '鞭炮一響，整張桌子都在抖。', tags: ['膽小', '會躲桌下'], ads: ['問牠問題，會點頭', '家裡有桌布的優先', '新年請陪牠看電視'], home: 'table',
    ask: [['巷尾的何先生', '我家在巷子最裡面，過年都很安靜。桌布我會買長一點的。', L(['short', '#7a6a5d'], ['longstripe', '#ece4d4', '#8ea39a'])], ['廟旁的店家', '我們家就在廟旁邊，很熱鬧，牠應該習慣了吧？', L(['perm', '#574841'], ['tee', '#d99c88'], ['apron:#e6d6ba']), '初一十五都在放鞭炮，牠把自己塞進電視櫃。'], ['求明牌的人', '聽說廟裡的貓會帶財，旺了再養。', L(['crop', '#4f4842'], ['shirt', '#d8b87c', '#a8785c'])]],
    letter: '問牠要不要吃飯，連續三個聖筊。' }),
  A('石獅', 'shishi', { sp: 'cat', body: 'cat', coat: 'white', sex: 'f', age: '8 歲', kg: 4.4 }, { at: 'pl1', ring: 2.6, greed: 0.5, play: 0.5, nerve: 0.5, warm: 1.5, deaf: 1 }, {
    tell: '叫牠，牠沒有回頭。', tags: ['聽不見', '眼睛很利'], ads: ['吸塵器吵不到牠', '坐姿端正，擅長看門', '請用眼睛跟牠說話'], home: 'bowl',
    ask: [['會手語的高媽媽', '我兒子也聽不見，他說想當牠的哥哥。', L(['bob', '#59473d'], ['jacket', '#e0c3b4', '#fbf4e8'])], ['小夫妻', '叫了都不會來的話，有點可惜。', L(['long', '#6d5445'], ['tee', '#b8c9cf']), '他們每天叫牠名字，叫了一個禮拜。'], ['透天厝的先生', '我們家門都開著，貓自己會出去走走再回來。', L(['short', '#5e564e'], ['tank', '#ece6d8'], [], { skin: '#e3b08a' }), '門口就是大馬路，牠聽不見車子。我們把牠帶回來了。']],
    letter: '我兒子教牠一個手勢，意思是「過來」。牠學會了。牠也教他一個：拍碗。' }),
  A('香油錢', 'xiangyou', { sp: 'cat', body: 'fat', coat: 'silver', sex: 'm', age: '10 歲', kg: 5.8 }, { at: 'wall1', ring: 1.6, greed: 1, play: 0.1, nerve: 0.35, warm: 1.2 }, {
    tell: '打了一個哈欠，裡面沒有牙齒。', tags: ['老先生', '只吃軟的'], ads: ['咬人不會痛', '廟口服務十年，退休求職', '什麼都見過，什麼都不怕'], home: 'kitchen2',
    ask: [['跟媽媽住的簡小姐', '我媽也沒牙齒，家裡每餐都是軟的。', L(['bun', '#5b4a40'], ['long', '#cbb7a4'])], ['熱心的小莊', '我買了一大包最貴的脆餅，牠一定會喜歡！', L(['curly', '#5a4438'], ['tee', '#e6c37a']), '牠舔了三天，脆餅還是完整的。'], ['手機一直響的人', '想找小貓。這隻還能活多久？', L(['short', '#40393a'], ['jacket', '#7f8a94', '#e9e4d8'])]],
    letter: '牠跟我媽一起吃粥。兩個都會把薑挑出來。' }),
  A('發財', 'facai', { sp: 'dog', body: 'big', coat: 'tan', ear: 'up', sex: 'm', age: '5 歲', kg: 20 }, { at: ['ta1', 'st2'], ring: 1.9, greed: 1, play: 0.5, nerve: 0.4, warm: 1.1, strong: 1 }, {
    tell: '盯著蚵仔煎，口水滴到地上。', tags: ['力氣大', '愛散步'], ads: ['徵求手臂有力的人', '可以幫忙拉推車', '看到你會用全身搖尾巴'], home: 'path',
    ask: [['健身教練阿寬', '我以前養過三十公斤的，牽得住。', L(['crop', '#403733'], ['tank', '#a5b8a0'], [], { fat: 1.08, skin: '#d29a74' })], ['孝順的孫女', '我奶奶想要有人陪，她八十二歲，可以牽牠散步。', L(['pony', '#6b5041'], ['stripe', '#f6efe2', '#c99a9a']), '奶奶沒事，但是被牠帶去了隔壁鎮。'], ['停車場老闆', '鍊在停車場，晚上會叫就好。', L(['short', '#6c655e'], ['shirt', '#b8ab93', '#efe6d4'], ['cap:#7a6d5e'])]],
    letter: '現在是牠帶我散步。我瘦了三公斤，牠胖了三公斤。' }),
  A('保夾', 'baojia', { sp: 'cat', body: 'kit', coat: 'cream', sex: 'f', age: '8 個月', kg: 2.6 }, { at: 'cx', ring: 1.5, greed: 0.6, play: 0.8, nerve: 0.4, warm: 1.4 }, {
    tell: '兩百隻娃娃裡，只有牠在呼吸。', tags: ['愛當娃娃', '不怕人'], ads: ['保證取物，不用投幣', '跟娃娃的差別是會踩奶', '一隻，不二價，零元'], home: 'plush',
    ask: [['夾了七年的小鐘', '我夾了七年娃娃，家裡有兩百隻可以給牠躺。', L(['bob', '#7b5a49'], ['hoodie', '#e8bfc0'], ['bow'])], ['隔壁店的台主', '可以放在店裡當鎮店之寶嗎？晚上我們就關門回家了。', L(['short', '#4b4642'], ['hoodie', '#9fb0b8'], ['capb:#6f7f8c']), '晚上店裡只有牠一個。監視器拍到牠坐在門口，等到天亮。'], ['投了三千塊的人', '可以先夾看看再決定嗎？夾到再養。', L(['crop', '#544a44'], ['tee', '#c5a67c'], ['glasses'])]],
    letter: '兩百隻娃娃裡面要找到牠，大概要五分鐘。' }),
  A('水泥', 'shuini', { sp: 'cat', body: 'cat', coat: 'grey', sex: 'm', age: '3 歲', kg: 4.8 }, { at: ['car1', 'car2'], ring: 1.8, greed: 0.5, play: 0.3, nerve: 0.5, warm: 1.5, rainshy: 1 }, {
    tell: '一隻腳伸出來碰到水，又收回去。', tags: ['黏人', '怕下雨'], ads: ['腿上有位置就會坐下', '可以陪你開會', '不喜歡雨，喜歡你'], home: 'desk',
    ask: [['接案的小馮', '我在家接案，一整天都在同一張椅子上。腿很有空。', L(['curly', '#4f4039'], ['long', '#a9bfc4'], ['glasses'])], ['空服員小沈', '我當空服員，家裡很乾淨，就是比較少人。', L(['bun', '#3f3533'], ['jacket', '#6f86a0', '#f5efe3'], ['scarf:#d98f78']), '牠每天坐在門口，坐到她回來。'], ['來問價錢的人', '灰色的比較貴吧？可以賣多少？', L(['short', '#59514a'], ['shirt', '#c9bfa9', '#f1e9d8'])]],
    letter: '牠現在會幫我開會。鏡頭一開，牠就坐下。' }),
  A('雨鞋', 'yuxie', { sp: 'dog', body: 'dog', coat: 'dpatch', ear: 'flop', legs3: 1, sex: 'f', age: '2 歲', kg: 13 }, { at: 'lie1', ring: 2.1, greed: 0.8, play: 0.55, nerve: 0.5, warm: 1.1 }, {
    tell: '三隻腳，跑得還是很快。', tags: ['三隻腳', '不服輸'], ads: ['三隻腳，搖一條尾巴', '轉彎比四隻腳的快', '樓梯不行，其他都行'], home: 'yard2',
    ask: [['一樓的趙太太', '我們家在一樓，沒有樓梯。我先生也裝義肢，他們可以比賽。', L(['short', '#7a655a'], ['longstripe', '#f2e8d8', '#7f9aa6'])], ['五樓的情侶', '五樓，沒電梯。不過我們很有愛心！', L(['long', '#5a4840'], ['tee', '#e6b4a8']), '第三天，換她先生閃到腰。'], ['拿著手機的人', '好可憐喔。我想拍影片，應該很多人看。', L(['curly', '#6a5246'], ['hoodie', '#b5a5c4'], ['capb:#d9a55c'])]],
    letter: '比賽結果，目前是牠贏。' }),
].map((p) => [p.id, p]));
export const SOFT = ['個性不太合，牠又回來了。'], FAIL = ['家訪之後，我們決定再等等。'];

// ── 夜巡：隨機的貓狗與領養人 ──
export const NAMES = '麻糬 豆花 米苔目 芋圓 饅頭 貢丸 仙草 布丁 碗粿 包子 肉鬆 麵線 粉粿 糯米 蔥餅 愛玉 紅豆 飯糰 滷蛋 湯圓 米血 油條 鳳梨 芭樂 蘿蔔 冬瓜 玉米 海苔 年糕 杏仁 花捲 小籠 燒賣 黑輪 菜頭 地瓜球'.split(' ');
const KIND = {
  food: { t: { ring: 1.9, greed: 1, play: 0.3, nerve: 0.5, warm: 1.2 }, tell: ['聞到罐頭就忘記要躲。', '舌頭已經先出來了。'], tags: ['貪吃'], ads: ['好養，真的好養', '聽得懂「吃飯」兩個字'], good: ['我會照醫生說的份量給，牠裝可憐也沒用。', '飼料我買好了，也買了磅秤。'], so: ['我最喜歡看牠吃，想吃多少給多少。', '三個禮拜，圓了一圈，被醫生退貨。'], say: ['碗已經換了第三個，前兩個舔破了。', '牠會用頭頂我的手，提醒我現在是五點五十九分。'] },
  play: { t: { ring: 2.1, greed: 0.35, play: 1, nerve: 0.55, warm: 1.15 }, tell: ['屁股在扭，準備要撲了。', '跟自己的影子打架，打輸了。'], tags: ['愛玩'], ads: ['附贈每日特技表演', '家裡的球都會用到'], good: ['我下班都在家，每天可以陪牠玩一個小時。', '家裡沒有易碎品，我自己就很會打破東西。'], so: ['我喜歡安靜，牠應該會睡一整天吧？', '半夜三點，桌上的杯子一個一個掉下去。'], say: ['沙發底下找到十四個瓶蓋，都是牠的。', '牠把遙控器藏起來了。電視還開著。'] },
  shy: { t: { ring: 3, greed: 0.8, play: 0.15, nerve: 0.95, warm: 0.45, cap: 0.5 }, tell: ['眼睛睜得很大，不敢眨。', '縮成一顆球，假裝自己不在。'], tags: ['怕人', '慢熟'], ads: ['先住下來，再慢慢認識', '請給牠一個可以躲的角落'], good: ['沒關係，我也怕生。我們可以各自坐著。', '我會先不看牠，等牠來看我。'], so: ['我家每個週末都有聚會，牠可以認識很多人！', '第一個週末，牠躲進了洗衣籃。'], say: ['今天牠從櫃子底下走出來，在我旁邊坐了三分鐘。', '我們還是各自坐著，不過中間的距離剩三十公分。'] },
  nap: { t: { ring: 2, greed: 0.6, play: 0.4, nerve: 0.5, warm: 1.1, nap: 1 }, tell: ['睡得很沉，還在說夢話。', '呼吸很慢，肚子一起一伏。'], tags: ['愛睡'], ads: ['一天營業四小時', '最適合陪你賴床'], good: ['我寫論文，家裡需要一個比我更會睡的。', '家裡很安靜，下午的太陽剛好照到沙發。'], so: ['我家樓下在裝潢，再三個月就好了。', '電鑽響了五天，牠瞪了五天。'], say: ['論文沒有進度，但是我們都睡得很好。', '牠換了一個姿勢。這是本週的重大消息。'] },
  warm: { t: { ring: 1.6, greed: 0.5, play: 0.4, nerve: 0.4, warm: 1.7, lonely: 1 }, tell: ['一直看你，尾巴尖尖在動。', '你一蹲下，牠就往前一步。'], tags: ['黏人'], ads: ['會跟到廁所門口', '不能沒有人的那種'], good: ['我在家工作，一天二十四小時都在。', '我剛退休，正愁沒有人跟我說話。'], so: ['我一個禮拜大概會回家兩天。', '鄰居說，牠在門口叫了五天。'], say: ['上廁所要關門。牠會在門口唱歌。', '我站起來，牠就站起來。我們一起去倒水。'] },
};
const RED = { cat: [['家裡有老鼠，剛好缺一隻。', '牠被關在倉庫，水碗是空的。'], ['結紮了喔？那就不用了。'], ['直接寄過來可以嗎？我很忙。']], dog: [['綁在工廠門口就好，不用進屋。', '鐵鍊很短，下雨沒有地方躲。'], ['結紮了喔？那就不能生了，不用了。'], ['先養看看，不喜歡再放回去可以吧？']] };
const FACES = [L(['bob', '#5a463b'], ['stripe', '#f5efe3', '#d59a86']), L(['short', '#4a4440'], ['shirt', '#c5d6d2', '#f4efe4'], ['glasses']), L(['long', '#6d5445'], ['long', '#c9d3c0']), L(['curly', '#5f4a3d'], ['hoodie', '#e6c9b4']), L(['bun', '#8a8580'], ['jacket', '#b58fa0', '#f4ecdf'], ['glasses'], { old: 1 }), L(['crop', '#55504c'], ['tee', '#dfc27e']), L(['pony', '#5a4539'], ['longstripe', '#f3e9da', '#8ea39a']), L(['bald', '#c9c5bd'], ['shirt', '#dfe5dc', '#a9bcb0'], [], { old: 1 }), L(['perm', '#4c423e'], ['tee', '#e3a99b']), L(['short', '#d8d5ce'], ['long', '#a9bfc4'], ['glasses'], { old: 1 })];
const WHO = ['林小姐', '張先生', '楊小姐', '阿哲', '吳阿姨', '小郭', '賴小姐', '鍾伯伯', '曾太太', '謝老師'];
export function nightCase(n) {
  const r = rng(`night-${n}`), k = r.pick(['shop', 'park', 'lot', 'market', 'river', 'temple', 'claw']), base = CASES.find((c) => c.k === k), names = r.shuffle(NAMES), cats = ['orange', 'tabby', 'silver', 'grey', 'black', 'tux', 'white', 'calico', 'tortie', 'cow', 'cream'], dogs = ['yellow', 'dblack', 'tan', 'brindle', 'dwhite', 'dpatch'];
  const pets = Array.from({ length: r.pick([2, 2, 3]) }, (_, i) => { const sp = r.chance(k === 'park' || k === 'river' ? 0.5 : 0.7) ? 'cat' : 'dog', kd = r.pick(sp === 'cat' ? ['food', 'play', 'shy', 'nap', 'warm'] : ['food', 'play', 'warm']), K = KIND[kd], body = sp === 'cat' ? r.pick(['cat', 'cat', 'slim', 'fat', 'kit']) : i === 0 ? r.pick(['pup', 'dog', 'dog']) : 'pup', coat = r.pick(sp === 'cat' ? cats : dogs), f = ['calico', 'tortie'].includes(coat) || r.chance(0.5), red = r.pick(RED[sp]), I = r.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), young = body === 'kit' || body === 'pup';
    return { id: `n${n}-${i}`, n: names[i], sp, body, coat, sex: f ? 'f' : 'm', age: young ? `${3 + Math.floor(r() * 7)} 個月` : `${1 + Math.floor(r() * 9)} 歲`, kg: +(sp === 'cat' ? { cat: 4.3, slim: 3.5, fat: 5.9, kit: 2.2 }[body] : { pup: 4.6, dog: 14 }[body]).toFixed(1), seed: n * 10 + i, ear: sp === 'dog' ? r.pick(['flop', 'up']) : undefined, ...K.t, at: null, pup: body === 'pup' ? 1 : 0, tell: r.pick(K.tell), tags: K.tags, ads: [...K.ads, '健康檢查通過，已經結紮'], home: r.pick(sp === 'cat' ? ['sofa', 'window', 'tower', 'desk'] : ['sofa', 'yard', 'path', 'slippers']), ask: [[WHO[I[0]], r.pick(K.good), FACES[I[0]]], [WHO[I[1]], K.so[0], FACES[I[1]], K.so[1]], [WHO[I[2]], red[0], FACES[I[2]], red[1]]], letter: r.pick(K.say) }; });
  return { night: n, k, by: base.by, when: '夜巡', line: `附近|${pets.length > 2 ? '有三隻' : '有兩隻'}，去看看。`, thx: '今晚可以睡了。', pets };
}
export const casePets = (c, seed = 1) => c.pets.map((p, i) => { const d = typeof p === 'string' ? PETS[p] : p, r = rng(`${d.id}-${seed}`); void i; return { ...d, at: Array.isArray(d.at) ? r.pick(d.at) : d.at }; });
