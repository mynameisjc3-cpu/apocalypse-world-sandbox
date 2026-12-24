'use strict';
const assert = require('assert');
const path = require('path');
const engine = require(path.join(__dirname, '..', 'src', 'apoc_rag_engine.js'));

// 1. Creation-time immutable #ID across REMOVE + non-percentage queue WIP capture
const chat = [
  { is_user: false, mes: 'opener' },
  { is_user: true, mes: '【世界观与时间轴载入】开局时间锚点：2018年1月10日｜北美都市\n【能力、天赋与系统】斯塔克·漫威尖端工程智慧｜每日打卡系统｜无限储物空间' },
  {
    is_user: false,
    mes: `<div class="apoc-bar">◆ 2018.01.10 星期三 15:00 · D-585 ｜ ▸ 郊区过渡工业工坊 ｜ ✦ 战力 C ｜ ▪ 净资产1.2亿美元</div>
<details class="apoc-site"><summary>当前落脚点与工程进度</summary>
- **当前所在空间实景**：郊区过渡工业工坊（独立厂房）
- **在建与在途进度队列**：
  - 原型无人母机组装：推进至 80% ｜ 预计下周完工
  - 近岸翡翠岛全款收购与产权交割：推进至 45% ｜ 已付定金并锁期分包商
  - 海外双籍合规投资居留线：持续合规审批推进中（预计 2018 年 6~7 月签发）
</details>
<details class="apoc-delta"><summary>本轮档案库同步增量</summary>
\`\`\`Delta
UPSERT | SITE | 市区高层出租公寓::独居套房 | 已落成实景 | 临时租住公寓
UPSERT | SITE | 郊区过渡工业工坊::主装配车间 | 已落成实景 | 600平米过渡研发厂房
UPSERT | SITE | 郊区过渡工业工坊::原型无人母机组装 | 在建进度 | 80%｜预计下周完工
UPSERT | SITE | 进行中工程与行动队列::近岸翡翠岛全款收购与产权交割 | 在建进度 | 45%｜已付定金并锁期分包商
UPSERT | NODE | 市区商业大学校区 | 公寓步行10分钟 | 常规高校 | 图书馆与教室 | 已探明常规区
UPSERT | NODE | 近岸翡翠岛 | 外海海峡，距陆岸渡口4公里 | 650英亩私属海岛 | 全岛多区规划定案 | 已签PSA与分包锁期·待下月过户
UPSERT | AI_CORE | 天枢 | 双机柜液冷集群 | 封闭内网 | 冷静克制工程智脑语调 | 排程仿真
\`\`\`
</details>`
  }
];

const dbStep1 = engine.rebuildDbFromChat(chat);
const islandBefore = Object.values(dbStep1.sites).find(s => s.zoneName.includes('翡翠岛'));
const passportQueue = Object.values(dbStep1.sites).find(s => s.zoneName.includes('双籍合规投资居留线'));
assert.ok(islandBefore && passportQueue, 'Both island WIP and non-percentage immigration queue must exist');
const lockedIslandId = islandBefore.id;

// Step 2: Remove completed prototype machine -> island WIP MUST keep exact same #ID!
chat.push({
  is_user: false,
  mes: `<div class="apoc-bar">◆ 2018.01.20 星期六 16:00 · D-575 ｜ ▸ 郊区过渡工业工坊 ｜ ✦ 战力 C ｜ ▪ 净资产1.2亿美元</div>
<details class="apoc-delta"><summary>本轮档案库同步增量</summary>
\`\`\`Delta
REMOVE | SITE | 郊区过渡工业工坊::原型无人母机组装 | ALL | 已竣工验收列装
UPSERT | SITE | 进行中工程与行动队列::近岸翡翠岛全款收购与产权交割 | 在建进度 | 60%｜过户审计顺利推进
\`\`\`
</details>`
});
const dbStep2 = engine.rebuildDbFromChat(chat);
const islandAfter = Object.values(dbStep2.sites).find(s => s.zoneName.includes('翡翠岛'));
assert.strictEqual(islandAfter.id, lockedIslandId, 'Entity #ID must never shift when an earlier record is removed');

// 2. Strategic Settlement Radar excludes transitional Apartment & Workshop, and links 9D AI Auditor UPSERT_NODE
const radarBefore = engine.analyzeSettlementPerimeterRadar(dbStep2);
assert.strictEqual(radarBefore.anchors.length, 1, 'Transitional apartment & workshop must be excluded from settlement anchors');
assert.ok(radarBefore.anchors[0].stem.includes('翡翠岛'));
assert.strictEqual(radarBefore.unmappedAnchors.length, 1);

const auditRes = engine.applyVerifiedAuditOps(dbStep2, [
  { op: 'UPSERT_NODE', name: '白沙渡口门户镇', vector: '@翡翠岛｜[海路/陆岸门户] 西北4公里·快艇8分钟', threat: '1万人口海滨镇', assets: '滚装码头与建材商超', status: '建材通航支点' },
  { op: 'UPSERT_NODE', name: '海湾中心港市', vector: '@翡翠岛｜[海路/陆路] 西南20公里·快艇25分钟', threat: '30万人口港市', assets: '深水集装箱港与中心医院', status: '大宗采买重镇' },
  { op: 'UPSERT_NODE', name: '海湾支线国际机场', vector: '@翡翠岛｜[空域] 西北9公里·直升机5分钟', threat: '2000米跑道空港', assets: 'Jet-A航油库与海关机库', status: '航线已探明' }
], 3, 30);
assert.strictEqual(auditRes.applied, 3);
const radarAfter = engine.analyzeSettlementPerimeterRadar(dbStep2);
assert.strictEqual(radarAfter.unmappedAnchors.length, 0);
const baseHtml = engine.buildBaseOverviewHtmlCore(dbStep2, {});
assert.ok(baseHtml.includes('海水路 (2)') && baseHtml.includes('陆铁道 (2)') && baseHtml.includes('空航程 (1)'));

// 3. Offline AI unauthorized-external-contact lock & 4D Router precision
const prompt = engine.retrieveAndAssemblePrompt(dbStep2, { userQuery: '推进海岛过户' });
assert.ok(prompt.includes('未经主角明确授权严禁擅自对外发声或挂马甲外联') && !prompt.includes('工程计算中心'));

const routeNormal = engine.compute4DWorldbookRouteSeed(dbStep2, {
  userQuery: '推进海岛过户与多区总规报建',
  prevAiMes: '<div class="apoc-act">```2\n去考取狩猎持枪证\n```\n```6\n邀约彻夜私密留宿\n```</div>'
});
assert.ok(!routeNormal.codes.includes('A4') && !routeNormal.codes.includes('I'), 'Unselected cards must never false-trigger A4 or I');
assert.ok(routeNormal.codes.includes('A2') && !routeNormal.codes.includes('H3'), 'Once aiCoreOnline=true, routine non-AI turns suppress redundant H3 worldbook module');

// 4. V2.3.1 Fixes:
// (a) Pure owned-settlement expansion must route cleanly to B3 WITHOUT permanent A2 lawyer bias
// (b) Pending recruitment WIP auto-wakes A3 & injects due onboarding lock on multi-week time-skip
// (c) Historical full-width pipe "@聚集点｜[海路]" inside UPSERT | NODE self-heals without column shift
// (d) Sub-100% WIP mentioning "100%兜底" stays stage='wip'
// (e) REMOVE | SITE | ...主楼 retires _mainHouseTracker without ghost re-creation
chat.push({
  is_user: false,
  mes: `<div class="apoc-bar">◆ 2018.02.15 星期四 14:00 · D-549 ｜ ▸ 近岸翡翠岛南岸码头 ｜ ✦ 战力 C+ ｜ ▪ 净资产2.0亿美元</div>
<details class="apoc-delta"><summary>本轮档案库同步增量</summary>
\`\`\`Delta
UPSERT | SITE | 近岸翡翠岛::全岛现有基础资产 | 已落成实景 | 650英亩永久保有权正式过户落定，含原码头与林间木屋
UPSERT | SITE | 近岸翡翠岛::十线一期全岛基建总包 | 在建进度 | 22%｜含悬崖主楼与机库基坑推进，剩余尾款已由2.0亿现金100%兜底，预计2019年春完工
UPSERT | SITE | 进行中工程与行动队列::翡翠岛八大专业运营与防务团队全球猎头招募 | 在建进度 | 70%｜猎头短名单背调推进中
UPSERT | NODE | 邻近白石渡口镇 | @翡翠岛｜[海路/陆岸门户] 正东5公里·快艇9分钟 | 8000人海滨镇 | 滚装栈桥与五金站 | 活跃建材跳板
\`\`\`
</details>`
});
const dbStep3 = engine.rebuildDbFromChat(chat);
const phase1Wip = Object.values(dbStep3.sites).find(s => s.zoneName.includes('十线一期全岛基建总包'));
assert.ok(phase1Wip && phase1Wip.stage === 'wip' && phase1Wip.pct === 22, 'Sub-100% WIP containing "100%兜底" must never false-promote to built');
const healedNode = dbStep3.nodes['邻近白石渡口镇'];
assert.ok(healedNode && healedNode.vector.includes('[海路/陆岸门户]') && healedNode.threat === '8000人海滨镇' && healedNode.status === '活跃建材跳板', 'Full-width pipe inside NODE vector must self-heal without column shift');

// Pure island construction turn -> B3 active, A2 NOT permanently forced
const routePureBuild = engine.compute4DWorldbookRouteSeed(dbStep3, {
  userQuery: '直接向驻岛工程总控下令：在码头东侧新增全岛运维抢修中心与中央仓储园区',
  prevAiMes: chat[chat.length - 1].mes
});
assert.ok(routePureBuild.codes.includes('B3') && !routePureBuild.codes.includes('A2'), 'Pure owned-settlement construction must route to B3 without permanent A2 lawyer bias');

// Multi-week time-skip with pending recruitment WIP -> auto-wakes A3 & emits recruitment onboarding lock
const routeSkipWithRecruit = engine.compute4DWorldbookRouteSeed(dbStep3, {
  userQuery: '推进日程至 2018 年 3 月 25 日，督察全岛一期主体进度',
  prevAiMes: chat[chat.length - 1].mes
});
assert.ok(routeSkipWithRecruit.codes.includes('A3'), 'Multi-week time-skip with pending recruitment WIP must auto-wake A3');
const skipPrompt = engine.retrieveAndAssemblePrompt(dbStep3, {
  userQuery: '推进日程至 2018 年 3 月 25 日，督察全岛一期主体进度',
  prevAiMes: chat[chat.length - 1].mes
});
assert.ok(skipPrompt.includes('在途招募到期推进锁') || skipPrompt.includes('在途招募到期自动签约入库锁'), 'Time-skip preview must remind AI to finalize overdue recruitment WIP into NPC & TEAM tables');

// Explicitly REMOVE companion 主楼 -> must not respawn ghost 主楼
const companionHouse = Object.values(dbStep3.sites).find(s => /主楼/.test(s.zoneName));
assert.ok(companionHouse, 'Companion main house exists before explicit REMOVE');
chat.push({
  is_user: false,
  mes: `<div class="apoc-bar">◆ 2018.02.20 星期二 10:00 · D-544 ｜ ▸ 近岸翡翠岛 ｜ ✦ 战力 C+ ｜ ▪ 净资产2.0亿美元</div>
<details class="apoc-delta"><summary>本轮档案库同步增量</summary>
\`\`\`Delta
REMOVE | SITE | [${companionHouse.id}]${companionHouse.siteName}::${companionHouse.zoneName} | ALL | 冗余子项归并入一期全岛总包统一追踪
\`\`\`
</details>`
});
const dbStep4 = engine.rebuildDbFromChat(chat);
const ghostHouse = Object.values(dbStep4.sites).find(s => /主楼/.test(s.zoneName));
assert.strictEqual(ghostHouse, undefined, 'Explicitly REMOVEd companion main house must never respawn as a ghost record');

// 5. V2.3.2 Grey-Line Military Equipment Procurement Routing & Spatial Storage Zero-Customs Synergy (Zero leak to mortal saves)
const routeCovertArms = engine.compute4DWorldbookRouteSeed(dbStep4, {
  userQuery: '拿到海外护照后准备前往境外采购一批军用设备与防务装备',
  prevAiMes: chat[chat.length - 1].mes
});
assert.ok(routeCovertArms.codes.includes('A4') && routeCovertArms.codes.includes('H4') && !routeCovertArms.codes.includes('H3'), 'Covert military equipment intent on spatial+online-AI save wakes A4 + H4 while suppressing redundant H3');
const covertPrompt = engine.retrieveAndAssemblePrompt(dbStep4, {
  userQuery: '拿到海外护照后准备前往境外采购一批军用设备与防务装备',
  prevAiMes: chat[chat.length - 1].mes
});
assert.ok(/单线(?:最高)?机密暗棋/.test(covertPrompt) && covertPrompt.includes('绕开跨洋集装箱海运与目的国海关扫描死结'), 'AI protocol must enforce covert solo secrecy and zero-customs spatial extraction');

// Mortal non-space save check: A4 wakes on grey-line arms intent, ZERO spatial-storage leakage!
const mortalChat = [
  { is_user: false, mes: 'opener' },
  { is_user: true, mes: '【世界观与时间轴载入】开局时间锚点：2018年5月1日｜纯凡人无外挂系统无超凡能力' },
  { is_user: false, mes: '<div class="apoc-bar">◆ 2018.05.01 星期二 10:00 · D-474 ｜ ▸ 港口仓库 ｜ ✦ 战力 E ｜ ▪ 现金50万美元</div>' }
];
const dbMortal = engine.rebuildDbFromChat(mortalChat);
const routeMortalArms = engine.compute4DWorldbookRouteSeed(dbMortal, {
  userQuery: '准备走灰线渠道采购一批防务军备',
  prevAiMes: mortalChat[2].mes
});
assert.ok(routeMortalArms.codes.includes('A4') && !routeMortalArms.codes.includes('H4') && !routeMortalArms.codes.includes('H3'), 'Mortal grey-line arms turn must wake A4 with zero supernatural H-module leakage');

console.log('[OK] V2.3.2 4D Router A2-debias, A3 WIP auto-wake, A4+H4 covert arms spatial synergy & DB self-heals verified 100%');
