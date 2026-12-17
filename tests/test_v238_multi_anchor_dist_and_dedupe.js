'use strict';
const assert = require('assert');
const eng = require('../src/apoc_rag_engine.js');

const { semverGte } = require('./_semver');
assert.ok(semverGte(eng.DB_VERSION, '2.3.8'), 'Expected Engine V2.3.8+');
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

// 2. V2.3.9 Parent/Child Anchor Merge, City/Dam/Compound-和 Anchors, Multi-Island 主岛 Alias,
//    Mil-Equip Classifier Guards, Slash-in-Parens Node Name, Mismatched #ID Guard & Node Dedupe
{
  const rebuilt = eng.rebuildDbFromChat([
    { is_user: false, mes: 'Opener' },
    { is_user: true, mes: '建档' },
    {
      is_user: false,
      mes: '<div class="apoc-bar">2019.09.01 · D+14</div>\n正文\n<details class="apoc-delta"><summary>d</summary>\n```Delta\n' + [
        // Primary island (2 zones so it sorts idx=0)
        'UPSERT | SITE | 青松岛::主楼堡垒 | 已落成 | 竣工',
        'UPSERT | SITE | 青松岛::西湾码头 | 已落成 | 竣工',
        // Secondary port
        'UPSERT | SITE | 寒湾一号深水铁路工业港::重载栈桥 | 已落成 | 竣工',
        // Child dock inserted BEFORE parent island to verify reverse parent promotion!
        'UPSERT | SITE | 翠屿岛南湾码头::光伏中继塔 | 已落成 | 竣工',
        'UPSERT | SITE | 翠屿岛::农牧基地 | 已落成 | 竣工',
        'UPSERT | SITE | 翠屿岛::轮训营地 | 已落成 | 竣工',
        // City & Dam with 和平 compound word (must NOT be filtered as conjunction!)
        'UPSERT | SITE | 北辰城(BXC)::重型机场 | 已落成 | 竣工',
        'UPSERT | SITE | 北辰城(BXC)::东岸炼油厂 | 已落成 | 竣工',
        'UPSERT | SITE | 和平河巨岩大坝::余热农场 | 在建进度 | 50%｜预计下月竣工',
        // Multi-island "距主岛" node must still route to idx=0 青松岛
        'UPSERT | NODE | 近岛渡口 | @青松岛与寒湾港·[海路] 距主岛约18公里/距寒湾港约72公里 | 人口500 | 码头 | 活跃',
        'UPSERT | NODE | 近港峡镇 | @青松岛与寒湾港·[陆路] 距主岛约95公里/距寒湾港约20公里 | 人口800 | 公路 | 活跃',
        // Sub-site @tag duplicates under 翠屿岛
        'UPSERT | NODE | 东省·白鹭镇商业中心与水机港 | @翠屿岛南湾码头·[海路] 约12公里 | 低 | 商贸 | 初期探明',
        'UPSERT | NODE | 东省·白鹭港水上飞机基地与商贸镇 | @翠屿岛南湾码头·[海路] 约12公里 | 低 | 商贸 | 已收复受控',
        // Unrelated node with slash-in-parens long name + mismatched #ID update test
        'UPSERT | NODE | 东省·旧水泥厂旧坞 | @翠屿岛南湾码头·[海路] 约15公里 | 中 | 钢材 | 待侦察',
        'UPSERT | NODE | 东省·远翼空军基地(AFB North/12 Wing) | @寒湾港·[空域] 约110公里 | 友善 | 跑道 | 首次通联',
        // Mil-equip classifier edge cases
        'UPSERT | EQUIP_MIL | 65磅航空铝碳纤维复合战术弓与破甲猎箭 | 战术与军改航空器 | 50柄 | 静音巡防 | 营区',
        'UPSERT | EQUIP_MIL | 军规多波段手持加密战术电台套组 | 陆铁装甲与特种战车 | 6台 | 跳频通信 | 指挥室'
      ].join('\n') + '\n```\n</details>\n<div class="apoc-act">```1\n继续\n```</div>'
    }
  ], {});

  const radar = eng.analyzeSettlementPerimeterRadar(rebuilt);
  const stems = radar.anchors.map(a => a.stem);
  assert.ok(stems.includes('翠屿岛') && !stems.includes('翠屿岛南湾码头'), `Sub-site must merge into parent island (got ${stems})`);
  assert.strictEqual(radar.anchors.find(a => a.stem === '翠屿岛').label, '翠屿岛', 'Parent label must be preserved when child merges in');
  assert.strictEqual(radar.anchors.find(a => a.stem === '翠屿岛').zonesCount, 3, 'Merged parent must aggregate child zonesCount');
  assert.ok(stems.includes('北辰城'), `City anchor must be detected (got ${stems})`);
  assert.ok(stems.includes('和平河巨岩大坝'), `Dam anchor containing 和平 must not be rejected as conjunction (got ${stems})`);

  const mainNodes = radar.byAnchor.get('青松岛').nodes.map(x => x.node.name);
  const portNodes = radar.byAnchor.get('寒湾一号深水铁路工业港').nodes.map(x => x.node.name);
  assert.ok(mainNodes.includes('近岛渡口'), 'Multi-island save must still resolve 距主岛 to primary island');
  assert.ok(portNodes.includes('近港峡镇'), 'Closer port node must route to port');

  const egretNodes = Object.values(rebuilt.nodes).filter(n => n.name.includes('白鹭'));
  assert.strictEqual(egretNodes.length, 1, 'Same-anchor duplicate lead-stem nodes must consolidate to 1');
  assert.strictEqual(egretNodes[0].status, '已收复受控', 'Merged node must keep newest status');

  const afbNode = Object.values(rebuilt.nodes).find(n => n.name.includes('远翼空军基地'));
  const cementNode = Object.values(rebuilt.nodes).find(n => n.name.includes('旧水泥厂'));
  assert.ok(afbNode && cementNode, 'Slash-in-parens node must not be dropped by 26-char limit');
  // Now simulate mismatched #ID pointing AFB update at cement factory's ID
  eng.applyDeltaBlock(rebuilt, `UPSERT | NODE | [#${cementNode.id}]东省·远翼空军基地(AFB North/12 Wing) | 不变 | 友善 | 跑道 | 准备并入`, 4);
  assert.ok(Object.values(rebuilt.nodes).some(n => n.name.includes('旧水泥厂')), 'Mismatched #ID must not rename/clobber unrelated node');
  assert.strictEqual(Object.values(rebuilt.nodes).find(n => n.name.includes('远翼空军基地')).status, '准备并入', 'Update must apply to matching named node');

  const bow = Object.values(rebuilt.equips_mil).find(e => e.model.includes('复合战术弓'));
  const radio = Object.values(rebuilt.equips_mil).find(e => e.model.includes('手持加密战术电台'));
  assert.strictEqual(bow.category, '单兵军火与战术装备', '航空铝 compound bow must classify as infantry gear, not aircraft');
  assert.strictEqual(radio.category, '单兵军火与战术装备', 'Handheld encrypted radio must classify as infantry gear, not armored vehicle');
  console.log('[OK] V2.3.9 parent/child anchor merge, city/dam/和平 detection, 主岛 alias, mil-equip classifier, slash-parens & #ID guard verified 100%!');
}
