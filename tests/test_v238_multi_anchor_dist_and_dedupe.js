'use strict';
const assert = require('assert');
const eng = require('../src/apoc_rag_engine.js');

assert.strictEqual(eng.DB_VERSION, '2.3.8', 'Expected Engine V2.3.8');
assert.strictEqual(eng.STEP_BASE_MSGS, 36, 'Expected 18-round (36 msgs) Golden Tier baseline');
assert.strictEqual(eng.STEP_JUMP_MSGS, 24, 'Expected 12-round (24 msgs) Golden Tier step jump');

// 1. Conjunction Umbrella & Non-Physical Financial/Package SITE Firewall (100% Universal)
{
  const db = eng.createEmptyDb();
  eng.applyDeltaBlock(db, [
    'UPSERT | SITE | 北海群岛要塞 :: 中脊核心防爆地堡 | 地下三层花岗岩掩体与独立微电网已竣工投用',
    'UPSERT | SITE | 峡湾一号深水铁路工业港 :: 重载深水栈桥与双股铁路专用线 | 已过户交割；全港现静置封存共80节重载战略车皮',
    'UPSERT | SITE | 北海群岛要塞与峡湾港 :: 专项基金7500万基建清零满配总包 | 五大收官工程预算全部拨付完毕',
    'UPSERT | SITE | 极星资本 :: 商业银团1.5亿免税循环资产抵押授信 | 授信额度已激活',
    'UPSERT | SITE | 极星与海外盟友 :: 72小时紧急跨洲避难撤离与资源抢运队列 | 撤离专机已全部落地',
    'UPSERT | NODE | 北岸悬崖镇 | @北海群岛要塞与峡湾港·[陆路/铁道] 距要塞约135公里/距峡湾北约24公里·车程20分钟 | 人口4000 | 峡谷铁路咽喉 | 低密扼守节点',
    'UPSERT | NODE | 南海峡渡口镇 | @北海群岛要塞与峡湾港·[海路] 距要塞西约12公里/距峡湾西南约95公里·快艇12分钟 | 人口8000 | 轮渡码头 | 近距警戒节点'
  ].join('\n'), 10);

  // Trigger finalizeDbAfterScan via rebuildDbFromChat
  const rebuilt = eng.rebuildDbFromChat([
    { is_user: false, mes: 'Opener' },
    { is_user: true, mes: '建档' },
    {
      is_user: false,
      mes: '<div class="apoc-bar">2019.08.10 · D-8</div>\n正文\n<details class="apoc-delta"><summary>d</summary>\n```Delta\n' + [
        'UPSERT | SITE | 北海岛 | 中脊核心防爆地堡 | 已落成 | 地下三层花岗岩掩体与独立微电网已竣工投用',
        'UPSERT | SITE | 峡湾一号深水铁路工业港 | 重载深水栈桥与双股铁路专用线 | 已落成 | 已过户交割',
        'UPSERT | SITE | 北海岛与峡湾港 | 专项基金7500万基建清零满配总包 | 已落成 | 五大收官工程预算全部拨付完毕',
        'UPSERT | SITE | 极星资本 | 商业银团1.5亿免税循环资产抵押授信 | 已落成 | 授信额度已激活',
        'UPSERT | SITE | 极星与海外盟友 | 72小时紧急跨洲避难撤离与资源抢运队列 | 已落成 | 撤离专机已全部落地',
        'UPSERT | EQUIP_CIV | 海外战略医疗与黄金物资专包(含150公斤实物黄金储备) | 科研医疗与民生设施 | 1大型货机批 | 密封检疫 | 要塞南端隔离检疫库(静置消杀72h中)',
        'UPSERT | EQUIP_CIV | 首列40节国铁重载战略物资专列(含2台暂留熄火机车) | 工业母机与能源产线 | 40节重载车皮＋2台机车 | 满载钢材 | 峡湾一号深水铁路工业港专用股道',
        'UPSERT | TEAM_CIV | 园区人力资源与社区纠纷协调部 | 行政后勤 | 安娜(统筹) / 克拉拉·韦伯(执行总监) | 正加急补招12名骨干至13人满编 | 北海岛小镇 | 人资调解 | 补招中',
        'UPSERT | NODE | 北岸悬崖镇 | @北海岛与峡湾港·[陆路/铁道] 距主岛约135公里/距峡湾北约24公里·车程20分钟 | 人口4000 | 峡谷铁路咽喉 | 低密扼守节点',
        'UPSERT | NODE | 南海峡渡口镇 | @北海岛与峡湾港·[海路] 距主岛西约12公里/距峡湾西南约95公里·快艇12分钟 | 人口8000 | 轮渡码头 | 近距警戒节点'
      ].join('\n') + '\n```\n</details>\n<div class="apoc-act">```1\n继续\n```</div>'
    },
    { is_user: true, mes: '1' },
    { is_user: false, mes: '<div class="apoc-bar">2019.08.12 · D-6</div>\n过渡\n<div class="apoc-act">```1\n继续\n```</div>' },
    { is_user: true, mes: '1' },
    {
      is_user: false,
      mes: '<div class="apoc-bar">2019.08.16 · D-2</div>\n正文\n<details class="apoc-delta"><summary>d</summary>\n```Delta\n' + [
        'UPSERT | SITE | 峡湾一号深水铁路工业港 | 重载深水栈桥与双股铁路专用线 | 运营更新 | 第二列40节专列接停完毕，全港现静置封存共80节重载战略车皮',
        'UPSERT | EQUIP_CIV | 海外150公斤实物黄金储备与野战加密医疗物资包 | 科研医疗与民生设施 | 150公斤黄金＋1批医疗物资 | 解封分拨入库 | 要塞中脊主楼金库/综合医院',
        'UPSERT | TEAM_CIV | 核心治理与人资总署 | 行政后勤 | 安娜 / 克拉拉·韦伯 | 25人(核心总署12人＋克拉拉13人全员人资纠纷部) | 要塞行政楼 | 全局治理与人资 | 满编高效运行'
      ].join('\n') + '\n```\n</details>\n<div class="apoc-act">```1\n继续\n```</div>'
    }
  ], {});

  const radar = eng.analyzeSettlementPerimeterRadar(rebuilt);
  assert.strictEqual(radar.anchors.length, 2, 'Conjunction umbrella anchor must be blocked; only 2 real geographic anchors allowed');
  const islandAnchor = radar.anchors.find(a => a.stem.includes('北海'));
  const portAnchor = radar.anchors.find(a => a.stem.includes('峡湾'));
  const islandNodes = radar.byAnchor.get(islandAnchor.key).nodes.map(x => x.node.name);
  const portNodes = radar.byAnchor.get(portAnchor.key).nodes.map(x => x.node.name);
  assert.ok(islandNodes.includes('南海峡渡口镇'), '12km node must route to island anchor');
  assert.ok(portNodes.includes('北岸悬崖镇'), '24km node (vs 135km to island) must route to port anchor via distance-aware resolver');

  const siteKeys = Object.keys(rebuilt.sites);
  assert.strictEqual(siteKeys.length, 2, 'All 3 non-physical financial/umbrella/evacuation pseudo-sites must be pruned');

  const goldEquips = Object.values(rebuilt.equips_civ).filter(e => /150公斤/.test(e.model));
  assert.strictEqual(goldEquips.length, 1, '72h quarantine gold batch must merge into unpacked vault gold batch');
  assert.ok(goldEquips[0].location.includes('主楼金库'));

  const trainEquips = Object.values(rebuilt.equips_civ).filter(e => /专列/.test(e.model));
  assert.strictEqual(trainEquips.length, 1);
  assert.ok(trainEquips[0].model.includes('2列共80节') && trainEquips[0].model.includes('4台暂留'), 'Multi-batch rail car & locomotive count must sync cleanly');

  const hrTeams = Object.values(rebuilt.teams_civ);
  assert.strictEqual(hrTeams.length, 1, 'Absorbed co-leader HR recruiting sub-team must retire when umbrella team absorbs full headcount');
  console.log('[OK] V2.3.8 universal multi-anchor distance routing, pseudo-site firewall, quarantine-to-vault merge, rail sync & absorbed team retirement verified 100%!');
}
