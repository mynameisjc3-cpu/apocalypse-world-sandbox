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

// 3. Offline AI zero-external-social-interface lock & 4D Router precision
const prompt = engine.retrieveAndAssemblePrompt(dbStep2, { userQuery: '推进海岛过户' });
assert.ok(prompt.includes('零外部社交接口') && !prompt.includes('工程计算中心'));

const routeNormal = engine.compute4DWorldbookRouteSeed(dbStep2, {
  userQuery: '推进海岛过户与多区总规报建',
  prevAiMes: '<div class="apoc-act">```2\n去考取狩猎持枪证\n```\n```6\n邀约彻夜私密留宿\n```</div>'
});
assert.ok(!routeNormal.codes.includes('A4') && !routeNormal.codes.includes('I'), 'Unselected cards must never false-trigger A4 or I');
assert.ok(routeNormal.codes.includes('A2') && routeNormal.codes.includes('H3'));

console.log('[OK] 4D Router, immutable #ID, zero-social-interface AI lock & 9D Settlement Sea/Land/Air Radar verified 100%');
