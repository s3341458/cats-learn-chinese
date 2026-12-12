const swap = (en, zh) => ({ mode: 'swap', prompt: [en, zh] });
const lantern = (en, zh) => ({ mode: 'lantern', prompt: [en, zh] });
const trail = (en, zh) => ({ mode: 'trail', prompt: [en, zh] });
const search = (en, zh, extras) => ({ mode: 'search', prompt: [en, zh], extras });
const sort = (en, zh, bins, left) => ({ mode: 'sort', prompt: [en, zh], bins, left });
const order = (en, zh, sequence) => ({ mode: 'order', prompt: [en, zh], sequence });
const memory = (en, zh) => ({ mode: 'memory', prompt: [en, zh] });
const cloze = (en, zh, lines) => ({ mode: 'cloze', prompt: [en, zh], lines });
const paint = (en, zh) => ({ mode: 'paint', prompt: [en, zh] });
const pattern = (en, zh, sequence) => ({ mode: 'pattern', prompt: [en, zh], sequence });

// Each mission belongs to its story's cat. Numbers refer to the four word cards in that stop.
export const missions = {
  // 小镇篇
  tangerine: trail('The kittens are visiting Tangerine. Follow the signposts to find the way to the front door.', '小猫们要去橘子猫家做客。听沿途的路牌，找到进门的路。'),
  mint: search('Mint drew four things at the pond. Find them before the page gets wet.', '薄荷猫在池塘边画了四样东西。赶在画本弄湿前，把它们找出来。', ['🍃', '🪷']),
  butter: sort('Butter is sorting notes about the weather and the time of day.', '奶油猫在整理风车田的观察笔记。把写天气和冷热的卡片跟写天黑的卡片分开。', [['Weather and heat', '天气和冷热'], ['Nightfall', '天黑了']], [0, 1, 2]),
  cocoa: swap('A breeze blew the labels off Cocoa’s things. Put each one back under its picture.', '风把可可猫的标签吹乱了。帮它把名字换回原来的图下。'),
  berry: lantern('Light the lanterns upstairs and downstairs for Berry’s birthday party.', '莓莓猫要开生日会啦，点亮楼上楼下的字灯笼。'),
  lilac: order('Put Taro’s sky diary together, from sunrise through moonrise to the last page.', '帮芋圆猫把一天的所见排进日记，从日出排到夜里写日记。', [0, 1, 2, 3]),

  // 郊游篇
  smoky: search('Smoky is drawing a hiking map. Spot the four landmarks on the list.', '灰灰猫在画登山地图。看看清单，找出四个路标。', ['🌾', '🍄']),
  salt: sort('Sea Salt is making two displays at the kiln. Sort the things with water and the words with 火.', '海盐猫要在窑房做两组展品。分出与水有关的东西和带「火」的词。', [['Water', '水'], ['Words with 火', '带「火」的词']], [0, 1]),
  peach: memory('Pair the farm photos with the words in Peach’s scrapbook.', '桃桃猫要做田野剪贴簿，翻牌给每张照片找个名字。'),

  // 花园篇
  cotton: sort('Cotton is making a sky page and a page for things on the ground.', '棉花猫要做一本图册。天上的东西贴一页，地上的东西贴另一页。', [['In the sky', '在天上'], ['On the ground', '在地上']], [0, 3]),
  breeze: pattern('The rain is coming. Remember the pictures Breeze saw before she ran inside.', '快下雨啦！记住风雨亭的小猫跑进屋前看到的四幅图。', [0, 3, 1, 2]),
  blossom: order('Set out the pot, add the flower, then find the grass and the hat for Blossom’s garden photo.', '先摆花盆，再种红花。给朵朵猫拍花园照片，最后找齐小草和草帽。', [2, 0, 1, 3]),

  // 市集篇
  chestnut: trail('Chestnut is directing traffic at the market entrance. Follow the radio calls to the matching signs.', '栗子猫在市集入口指挥交通。听对讲机里说的字词，找到该去的路牌。'),
  millet: swap('A melon rolled across the market stall and mixed up the signs. Fix the price tags.', '西瓜滚过去，把菜摊上的标签碰乱了。快把标签换回来。'),
  ink: order('Help Inky set up the book nook. Start at the bookshelf, set out both writing tools, then pack the schoolbag.', '帮墨墨猫布置绘本屋。先整理书架，再摆出两种笔，最后收好书包。', [1, 2, 3, 0]),
  pomelo: sort('Pomelo needs to sort the counter. Put the mail in one tray and the stamps used to send it in the other.', '柚子猫要整理邮局柜台。要寄的东西放一格，贴在邮件上的邮票放另一格。', [['Outgoing mail', '要寄出去的'], ['Postage', '贴在邮件上的']], [0, 2, 3]),

  // 居家篇
  'hands-feet': pattern('Copy the kitten’s getting-ready routine, from gloves to footsteps.', '从戴手套到迈开脚步，记住小猫出门前的动作顺序。', [0, 1, 3, 2]),
  'eye-tooth': sort('Organize the washstand pictures into an eye tray and a tooth tray.', '洗漱台上摆着四张图。把跟眼睛有关的和跟牙齿有关的分开。', [['Eyes', '眼睛'], ['Teeth', '牙齿']], [0, 1]),
  'door-window': lantern('Light a path from the front door to the rainy window.', '从门口到窗边，一路点亮小灯笼，一起去看雨。'),
  'bed-light': memory('It’s almost bedtime. Pair the bedroom pictures before the light goes out.', '要睡觉了。趁灯还亮着，给床边的照片配好名字。'),
  'shoes-cloth': swap('The closet labels are mixed up. Help the kitten put them back.', '小猫把衣柜里的标签弄混了，帮它把标签换回来。'),
  'face-hair': order('Follow the mirror routine. Set out the basin, get the mirror and comb ready, then check the hair.', '跟着清单收拾镜子前的小桌。先放脸盆，再摆镜子和梳子，最后看看头发。', [1, 2, 3, 0]),

  // 餐桌篇
  'greens-onion': search('Find the four vegetables on the shopping list for the cook.', '猫厨师要买四样蔬菜，照着清单找齐它们。', ['🍎','🍄']),
  'noodles-meat': order('The first customer ordered a bowl of noodles with beef. Then pack the bread and sausage to take away.', '第一位客人要牛肉面。先备面和牛肉，再按单子打包面包和香肠。', [0, 3, 1, 2]),
  'soup-bowl': swap('The menu photos have the wrong names. Fix them before lunch.', '午餐菜单贴错了名字。开饭前，把图下的菜名换回来。'),
  sweets: memory('Pair the treats with their names to finish the bakery window.', '甜点店的橱窗还缺几张名牌。翻开卡片，给点心配对。'),
  'tea-cup': cloze('Help write the tea stall’s instructions for the next visitor.', '给茶摊的下一位客人留几条提示。读一读，把词填进去。', ['倒一点茶到这个小＿里。', '把干干的＿放进壶里，加热水泡开。', '今天泡的不是绿茶，是＿。', '这个装茶、有壶嘴的器具叫＿。']),
  'peach-pear': pattern('Remember the order of the fruits on the kitten’s party platter.', '猫猫准备了一盘水果，记住它摆水果的顺序。', [2, 3, 0, 1]),

  // 动物篇
  'cat-dog': memory('The yard photo album has lost its captions. Find the matching name for every animal picture.', '院子相册的照片和名字弄乱了。帮小猫把每张照片和对应的名字配成对。'),
  'cow-sheep': sort('Make two farm displays. Put the animals in one and the things they give us in the other.', '牧场要做两块展板。两种动物贴一边，它们带来的东西贴另一边。', [['Farm animals', '牧场动物'], ['From the animals', '动物带来的东西']], [0, 2]),
  'hens-eggs': order('Follow the farm diary from the rooster’s morning call to a freshly baked cake.', '从公鸡打鸣到蛋糕出炉，照着农场日记摆好四幅图。', [0, 1, 2, 3]),
  'birds-flight': lantern('Help the bird find its nest by lighting the words in the sky.', '点亮天空中的字灯笼，带小鸟找到鸟巢。'),
  'pig-deer': search('Find four pictures for the ranger’s trail guide.', '林边巡护员在做小路指南。沿途找齐清单上的四张图。', ['🍄', '🍃']),
  'bear-elephant': swap('The animal gallery opens soon. Fix the labels under the portraits.', '动物画展就要开门了。把肖像下面贴错的名字换回来。'),

  // 学校篇
  'picture-paper': order('Set up the art table. Cover it with newspaper, set out the paper and pencil, then hang up the finished picture.', '布置美术桌。先铺报纸，再摆白纸和铅笔，最后挂上画好的图画。', [3, 1, 2, 0]),
  'text-lesson': cloze('Help the kittens finish the instructions at the start of class.', '上课啦。帮小猫补全老师留下的提示。', ['请把语文＿翻到第十页。', '这篇＿讲的是小猫去上学。', '碰到不认识的字，可以查＿。', '老师用粉笔在＿上写字。']),
  'read-teach': memory('Match the pictures and captions for the classroom reading corner.', '阅读角的图签散落一地，翻开卡片，给图画找到名字。'),
  'pat-ball': pattern('Remember the captain’s order for warming up and bringing out the three kinds of balls.', '队长要先带大家拍手热身，再拿三种球。记住图卡上给出的顺序。', [0, 1, 3, 2]),
  'run-jump': trail('Follow the coach’s calls to visit each activity on the playground.', '听教练的口令，沿着路牌去找操场上的运动项目。'),
  'stage-dance': lantern('Light the stage lanterns for the school show.', '学校表演要开始了，帮小猫点亮舞台上的灯笼。'),

  // 山海篇
  'river-sea': search('Find four things to mark on the map where the river meets the sea.', '河流在这里汇入大海。帮小猫找齐地图上要标的四样景物。', ['🪵', '⛵']),
  'boat-bridge': trail('Help the kittens cross the water. Listen for the next sign at every crossing.', '帮猫猫走过水边的渡口和桥。每到一处，先听清要找哪块牌子。'),
  'tree-pine': memory('Match the leaf collector’s pictures with their labels.', '小猫要做树叶标本册，翻牌找回每张图的名字。'),
  'snow-ice': sort('Make a winter display. Sort the snowy pictures and the icy things.', '做一页冬日展板。用雪和冰把四张图分成两组。', [['Snow', '雪'], ['Ice', '冰']], [0, 1]),
  'star-night': order('Build a sky diary from morning to the first stars at night.', '从早晨到夜里星星亮起，按顺序摆好天空日记。', [3, 1, 2, 0]),

  // 街道篇
  'work-shop': lantern('Turn on the lights along the factory delivery route.', '街道暗下来了。沿着工厂送货的小路点亮字灯笼。'),
  'rail-station': trail('Listen to the station announcements and guide the kitten through the railway signs.', '带猫猫进站。听广播里说了什么，再沿着正确的牌子走。'),
  'doctor-medicine': cloze('Help write signs so the kitten knows where to go for care.', '小猫不舒服。帮它填好路上的提示牌，看看该找谁、去哪儿。', ['给小猫看病的人是＿。', '要看病，可以去＿。', '这种小小的、压成片的药叫＿。', '车顶有警灯、能送急病病人去医院的车是＿。']),
  'electric-clock': sort('Put the clock on the repair bench. Sort the other objects onto the shelf for things with 电 in their names.', '钟表铺要分架摆放。钟表放维修台，名字里带「电」的物品放到另一个架子。', [['Clock repair', '修钟表'], ['Words with 电', '名字里有「电」']], [0]),
  'piano-drum': memory('The concert hall needs its instrument cards paired before the musicians arrive.', '音乐会开始前，给每件乐器配上正确的名字。'),

  // 调色篇
  'red-yellow': paint('Paint the two panels for the flower and the leaf. Read each color request before dipping the brush.', '给花和叶子的画框上色。先读调色单，再把画笔蘸进对应的颜色。'),
  'blue-green': sort('Make one page for blue things and another for green things.', '小猫要做两页颜色剪贴簿，蓝色贴一页，绿色贴一页。', [['Blue', '蓝色'], ['Green', '绿色']], [0, 1]),
  'black-purple': memory('Match the dark colors in the kitten’s gallery with their picture labels.', '黑猫躲在深色画廊里。翻开卡片，给四幅图找回名字。'),
  'orange-pink': swap('The juice stand has mixed up the orange and pink signs. Fix the labels.', '果汁摊的招牌贴错了，帮小猫把标签换回来。'),
  'gray-ink': lantern('The ink fish wants to swim home. Light its path through the gray mist.', '墨水小鱼想回家。点亮字灯笼，照亮灰雾里的小路。'),

  // 果园篇
  'fruit-apple': sort('At the orchard, separate fresh fruit from the tree and the pressed juice.', '果园要整理两张展台。一张放鲜果，另一张放果树和榨好的果汁。', [['Fresh fruit', '鲜果'], ['Tree and juice', '果树和果汁']], [0, 1]),
  'scent-banana': cloze('Complete the notes from the banana grove and the picnic.', '香蕉林的观察本少了几个词。看看小猫闻到了什么、找到了什么。', ['剥开皮，露出弯弯的＿。', '刚剥开水果，就闻到一股＿。', '野餐篮里有一根切成片的＿。', '香蕉树上又宽又长的是＿。']),
  grapes: order('Start at the grapevine. Pick the fruit, press some juice and dry the rest.', '先到葡萄架下摘葡萄，榨一杯果汁，剩下的晒成葡萄干。', [2, 0, 3, 1]),
  'pomelo-mandarin': memory('Pair the citrus pictures and signs for the fruit stall.', '柚子和橘子的照片混在了一起，给水果摊找齐四对图签。'),
  lemon: swap('Untangle the tasting basket labels before the kittens try the lemons.', '柠檬品尝会快开始了，把篮子里贴错的标签换回来。'),

  // 海岸篇
  'sand-shellfish': search('The tide is out. Find the four pictures on the beach explorer’s list.', '退潮了。沿沙滩走一走，找齐寻宝名单上的四幅图。', ['🪸', '🪁']),
  'shell-crab': sort('Sort the beach museum cards into shells and things that belong to crabs.', '给海岸博物馆布置展柜。把两种壳和两张螃蟹图分开。', [['Other shells', '其他动物的壳'], ['Crab', '螃蟹和它的蟹钳']], [0, 1]),
  'shrimp-waves': pattern('Watch what appears in the tide pool. Recall the order after the waves roll in.', '记住潮池里的四幅图，等浪花盖住它们，再按顺序点出来。', [1, 0, 3, 2]),
  'coast-island': trail('You can see a lighthouse across the water. Follow the spoken landmarks along the coast.', '对岸亮着灯。听船长念沿途路标，带猫猫认清海岸和小岛。'),
  'sail-reef': lantern('Light the channel markers so the little sailboat can pass the reef.', '点亮航道上的字灯笼，让小帆船绕过礁石。'),

  // 林间篇
  'bamboo-leaf': memory('Pair the pictures and labels for a bamboo scrapbook.', '小猫做了一本竹林剪贴簿。翻牌给每张图配上名字。'),
  'branch-root': sort('Sort what you see above ground and what grows below the soil.', '看看树上下。把地面上看到的和泥土下面长的分开。', [['Above ground', '地面上'], ['Below ground', '泥土下']], [0, 1]),
  'grove-woods': swap('Fix the upside-down map’s labels to find the treehouse.', '地图倒过来了！把林子和树屋的标签换回去。'),
  'rabbit-butterfly': search('The rabbit is chasing a butterfly. Find the four pictures along the way.', '白兔追着蝴蝶跑进草地，找找一路上遇见的四幅图。', ['🍄','🪵']),
  fox: order('Follow the tracks, peek into the den and look for a tail. Who is there?', '跟着脚印找到洞口，看看那条尾巴，最后找出它的主人。', [3, 1, 2, 0]),

  // 早餐篇
  'milk-wheat': sort('Separate the milk and cheese from the two grain pictures.', '备早餐时，把奶和奶酪放一边，小麦和麦片放另一边。', [['Milk and cheese', '奶和奶酪'], ['Grains', '谷物']], [0, 1]),
  'oil-salt': order('Follow the cook’s prep list. Set out the greens, oil and salt, then finish with a drop of oil.', '照猫厨师的清单备菜。先摆青菜，再备香油和盐罐，最后取一滴油。', [3, 0, 2, 1]),
  'date-honey': memory('Find the missing picture pairs for the honey and date jars.', '蜜罐和枣罐少了图签，翻开小卡片，帮早餐铺找齐它们。'),
  'bee-porridge': search('The porridge shop needs four pictures for its booklet. Find the bee pictures and the two bowls on the list.', '粥铺的小册子缺四幅图。找齐清单上的蜜蜂、蜂巢和两碗粥。', ['🫖', '🍎']),
  'morning-meal': pattern('Remember how the kitten sets the breakfast table.', '小猫要摆早餐桌，记住从天亮到开饭的顺序。', [0, 2, 3, 1]),

  // 整理篇
  'wash-brush': sort('Put pictures of washing on the sink mat and pictures of tools on the rack.', '水池旁要分两格。洗的动作归水池，能拿起来的刷洗工具归架子。', [['Washing', '洗的动作'], ['Tools', '工具']], [0, 1]),
  'sweep-wipe': lantern('Dust has covered the lights. Link the words to make them shine again.', '灰尘盖住了小灯。连起汉字，把灯笼擦亮吧。'),
  'table-chair': search('The kittens are arranging furniture. Find the four pieces on the floor plan.', '小猫在布置房间。按房间布置单，找齐四样家具和用品。', ['🧺', '🪴']),
  'cabinet-basin': swap('Fix the storage labels so every cabinet and basin has a name.', '收纳角的标签乱了，给柜子和盆换回名字。'),
  'umbrella-box': order('Follow the putting-away list. Store the umbrellas first, then the boxes.', '雨停了。照收纳清单，先放好两种伞，再收好两种盒子。', [0, 1, 3, 2]),

  // 运动篇
  'basketball-football': pattern('Remember the coach’s pictures for a drill with the two balls.', '教练亮出两种球的训练图。先记住顺序，再按顺序点出图上的词。', [2, 0, 1, 3]),
  'volleyball-badminton': sort('Sort the team photos into words starting with 排 or 羽.', '把照片分到两个队，看看图上的词是「排」开头还是「羽」开头。', [['Starts with 排','排字队'], ['Starts with 羽','羽字队']], [0, 1]),
  swim: order('Follow the pool checklist. Get the swim cap and swim ring ready, then swim and dry off.', '照泳池清单。先准备泳帽和泳圈，再下水游泳，最后擦干。', [1, 2, 0, 3]),
  'slide-wheel': lantern('Light up the playground for the evening relay.', '傍晚要玩接力赛，点亮游乐场的小灯笼。'),
  'race-win': cloze('Write the race-day report, from the start to the medal.', '写一篇运动会小报道，从跑上赛道一直写到领奖。', ['今天的比赛项目是＿，看谁跑得快。', '唱歌、踢球和跑步都能办成＿，让大家争第一。', '最先冲过终点线的队伍＿了。', '裁判把金色的＿挂到小猫脖子上。']),

  // 同学篇
  school: trail('Listen to the buddy cat’s clues as you guide a new pupil into school.', '带刚来的新同学进学校。听值日猫给的线索，一步步认路。'),
  teacher: memory('The reading corner needs captions for the people and books in its pictures.', '阅读角的图画少了图签。翻牌给图上的人和书找回名字。'),
  classmates: swap('The class signs have been switched. Help the new pupil read the board.', '班级展板的图签贴反了，帮新同学换回正确的名字。'),
  'write-character': order('Follow the desk checklist, from finding a character in the dictionary to writing a letter.', '照着桌上的清单，从翻字典、找汉字到写字、写信。', [3, 2, 0, 1]),
  'count-calculate': cloze('Help the class finish its counting worksheet.', '班里在做数果子的活动。帮小猫补完练习单。', ['加法和减法是＿练习。', '老师拨动＿上的小珠子。', '我们来＿桌上一共有几个苹果。', '写在纸上的 1、2、3 都是＿。']),

  // 四季篇
  'sun-cloud': sort('Prepare the weather board. Separate the bright-sky pictures from the overcast and shady ones.', '给天气板分两栏。一边是晴朗的天，另一边是阴天和树下的阴凉。', [['Bright sky', '晴朗'], ['Overcast or shade', '阴天或阴凉']], [0, 1]),
  'fog-sunset': order('Build the kitten’s photo strip from morning fog to sunset.', '从清晨的大雾到傍晚的落日，照顺序排好小猫的照片。', [0, 1, 2, 3]),
  'thunder-lightning': cloze('Write the storm report, including the light the kitten uses indoors.', '打雷了。帮小猫写完天气记录，也记下它在屋里用的灯。', ['外面又打雷又下雨，这场雨叫＿。', '轰隆隆响起来的是＿。', '天空突然亮起一道弯弯的＿。', '屋里太暗，就打开手里的＿。']),
  'winter-spring': memory('Find the winter and spring picture pairs for the calendar.', '挂历翻到了冬天和春天。翻牌给季节照片配上名字。'),
  'summer-autumn': pattern('Remember the summer and harvest photos as the seasons change.', '从穿夏装到秋收，记住季节相册里的照片顺序。', [0, 1, 2, 3]),

  // 庆典篇
  'festival-gift': sort('Set up the celebration table. Keep the gifts and party hats together and display the festival and bamboo pictures separately.', '布置庆典桌。礼物和礼帽摆在桌上，节日和竹节的图贴在展板上。', [['On the party table', '庆典桌上的东西'], ['On the display board', '展板上的图画']], [2, 3]),
  'joy-smile': memory('Restore the captions on the welcome party photos.', '迎新会拍了四张照片。给每张照片找回它的图签。'),
  greetings: lantern('Light up the greetings on the party invitation.', '点亮邀请卡上的字灯笼，送上小猫的祝福。'),
  'sing-song': order('Get the group performance ready. Find the sheet music, pick the song, then sing alone and join the chorus.', '一起准备节目。先找歌谱、选歌曲，再轮流唱，最后合唱。', [3, 2, 0, 1]),
  'circle-reunion': cloze('Fill in the last page of the reunion scrapbook.', '最后一页是团圆剪贴簿。读完句子，贴上剩下的四个词。', ['猫猫手拉手，围成了一个＿。', '饭菜摆在没有桌角的＿上。', '把米饭捏成一个小球，就是＿。', '一家人从各地回来相聚，这就叫＿。']),
};
