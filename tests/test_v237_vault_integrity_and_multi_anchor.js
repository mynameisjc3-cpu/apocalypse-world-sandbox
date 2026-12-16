'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const cardPath = path.join(__dirname, '..', 'release', '末日大世界_正式版_V1.0.json');
const card = JSON.parse(fs.readFileSync(cardPath, 'utf8'));
const engineCode = card.data.extensions.tavern_helper.scripts[0].content;

const nodeSandbox = { module: { exports: {} }, console };
vm.runInNewContext(engineCode, nodeSandbox);
const eng = nodeSandbox.module.exports;

assert.ok(eng.DB_VERSION >= '2.3.7', 'Expected Engine >= V2.3.7');
assert.match(card.data.character_version, /^Formal-V1\.\d+\.\d+-EngineV2\.\d+\.\d+$/);

// 1. Chronological inline replay of persisted audit patches + monotonic floor watermark guard
{
  const fl2 = `<div class="apoc-bar">2018.07.20 ｜ D-394</div>\n正文\n---\n<details class="apoc-delta"><summary>增量</summary>\n\`\`\`Delta\nUPSERT | NPC | 顾云深 | 男·45岁·华裔 | 港口工程总监 | 海运工程部 | 关系45·信任70 | E | 早期勘测营地 | 工装安全帽 | 干练务实 | 7月勘测施工\nUPSERT | NPC | 维克多·伊万诺夫 | 男·50岁·斯拉夫裔 | 远东船务中间人 | 自由经纪 | 关系32·信任55 | E | 海参崴港区(今日完成拖轮交割待命) | 深色大衣 | 老辣守信 | 完成交割\n\`\`\`\n</details>`;
  const fl4 = `<div class="apoc-bar">2018.11.26 ｜ D-265</div>\n正文\n---\n<details class="apoc-delta"><summary>增量</summary>\n\`\`\`Delta\nUPSERT | NPC | [P01]顾云深 | 不变 | 不变 | 不变 | 关系56·信任88 | 不变 | 主基地深水母港指挥楼 | 不变 | 不变 | 11月正式进驻落成母港\n\`\`\`\n</details>`;

  const patches = {
    '2': [
      { op: 'UPDATE', table: 'npcs', id: 'P01', fields: { location: '早期勘测营地(7月20日已交初版图纸)' } },
      { op: 'UPDATE', table: 'npcs', id: 'P02', fields: { location: '海参崴港区(已于7月20日完成拖轮交割撤离待命)' } }
    ]
  };
  const chat = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】开局时间锚点：2018年7月1日' },
    { is_user: false, mes: fl2 },
    { is_user: true, mes: '推进到11月底' },
    { is_user: false, mes: fl4 }
  ];
  const db = eng.rebuildDbFromChat(chat, patches);
  assert.strictEqual(db.npcs['顾云深'].location, '主基地深水母港指挥楼', 'Older Floor 2 audit patch must NEVER overwrite Floor 4 NPC location!');
  assert.strictEqual(db.npcs['维克多·伊万诺夫'].location, '海参崴港区(已于7月20日完成拖轮交割撤离待命)', 'Floor 2 audit patch MUST still apply to NPCs not updated after Floor 2');

  // Even direct out-of-band applyVerifiedAuditOps with floor=2 must refuse to overwrite updatedFloor=4
  eng.applyVerifiedAuditOps(db, patches['2'], 2, 10);
  assert.strictEqual(db.npcs['顾云深'].location, '主基地深水母港指挥楼', 'Monotonic floor watermark guard must block stale out-of-band UPDATE');
  console.log('[OK] 1. Chronological inline audit-patch replay & monotonic floor watermark guard verified');
}

// 2. apoc-site dunhao header ("在建、在途与采购进度队列") + Built-vs-WIP Semantic Firewall
{
  const fl2 = [
    '<div class="apoc-bar">2018.08.20 ｜ D-363</div>',
    '正文',
    '---',
    '<details class="apoc-delta"><summary>增量</summary>',
    '```Delta',
    'UPSERT | SITE | 北湾一号深水铁路工业港::40英亩港区与双股国铁专用线 | 已落成实景 | 全款过户落袋，含160米重载深水栈桥及双股国铁专用线',
    'UPSERT | SITE | 北湾一号深水铁路工业港::一期深化改造(集散大厅与油罐群) | 在建进度 | 40% ｜ 预计2019年春季全面竣工 ｜ 钢构吊装中',
    '```',
    '</details>'
  ].join('\n');

  const fl4 = [
    '<div class="apoc-bar">2018.10.27 ｜ D-295</div>',
    '正文',
    '---',
    '<details class="apoc-site"><summary>当前落脚点与工程进度</summary>',
    '- **当前所在空间实景**：主岛基地运转平稳。',
    '- **在建、在途与采购进度队列（未竣工项唯一存放处）**：',
    '  - **【北湾港 · 一期深化改造（集散大厅与油罐群）】**：56% ｜ 预计 2019 年春季竣工',
    '</details>',
    '<details class="apoc-delta"><summary>增量</summary>\n```Delta\n```\n</details>'
  ].join('\n');

  const db = eng.rebuildDbFromChat([
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】开局时间锚点：2018年8月1日' },
    { is_user: false, mes: fl2 },
    { is_user: true, mes: '继续' },
    { is_user: false, mes: fl4 }
  ]);
  const builtPort = Object.values(db.sites).find(s => s.stage === 'built' && s.siteName.includes('北湾一号深水铁路工业港'));
  const wipPort = Object.values(db.sites).find(s => s.stage === 'wip' && s.siteName.includes('北湾一号深水铁路工业港'));
  assert.ok(builtPort, 'Built rail-industrial port must exist');
  assert.strictEqual(builtPort.liveNote, '', 'Built port liveNote must NEVER be polluted by 56% WIP progress bar');
  assert.ok(!builtPort.detail.includes('56%'), 'Built port detail must contain zero WIP percentage residue');
  assert.ok(wipPort && wipPort.pct === 56, 'WIP item under dunhao header must update cleanly to 56%');
  console.log('[OK] 2. apoc-site dunhao WIP header & Built-vs-WIP semantic firewall verified');
}

// 3. Multi-Anchor Strategic Settlement Detection (compound rail/industrial port) + placeCore Node Routing + Far-Overseas Isolation + Co-Named Fleet Arrival Sync
{
  const db = eng.createEmptyDb();
  eng.applyDeltaBlock(db, [
    'UPSERT | SITE | 苍鹭岛::中脊主堡垒 | 已落成实景 | 地下三层花岗岩主堡',
    'UPSERT | SITE | 苍鹭岛::南端2000米跑道 | 已落成实景 | 双层配筋重型跑道',
    'UPSERT | SITE | 苍鹭岛::西湾深水码头 | 已落成实景 | 8米水深封闭船坞',
    'UPSERT | SITE | 铁峡一号深水铁路工业港::35英亩港区与国铁支线 | 已落成实景 | 大陆海铁联运母港，距苍鹭岛海路45海里',
    'UPSERT | NODE | 西岸门户渡口镇 | @苍鹭岛·[海路/陆岸门户] 西北8公里·快艇10分钟 | 9000人小镇 | 滚装码头与建材市场 | 活跃跳板',
    'UPSERT | NODE | 南口悬崖公路咽喉镇 | @铁峡港·[陆路/海路] 正南42公里·车程32分钟 | 险峻沿海公路咽喉 | 隧道桥梁易守难攻 | 陆路监测点',
    'UPSERT | NODE | 远东国际商贸都会圈 | 跨太平洋商业航线·直飞12小时·距苍鹭岛约4200海里 | 千万级都会 | 高端精密制造直采网 | 活跃短期采买驻点',
    'UPSERT | EQUIP_CIV | 70米远洋支持母舰(远航领航号) | 民用交通与工程载具 | 1艘 | 跨洋抵泊入列，同两艘40米巡逻艇「远航疾风号/破浪号」齐聚母港 | 苍鹭岛西北深水港',
    'UPSERT | EQUIP_CIV | 40米高速海事巡逻艇(远航疾风号/远航破浪号) | 民用交通与工程载具 | 2艘 | 铝钢复合高速船体 | 北海起锚南下跨洋驶返'
  ].join('\n'), 5);
  // Make sub-vessel older floor (Floor 3) and flagship newer floor (Floor 8)
  db.equips_civ['40米高速海事巡逻艇(远航疾风号/远航破浪号)'].updatedFloor = 3;
  db.equips_civ['70米远洋支持母舰(远航领航号)'].updatedFloor = 8;

  const healed = eng.rebuildDbFromChat([
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】开局时间锚点：2018年8月1日' },
    {
      is_user: false,
      mes: '<div class="apoc-bar">2018.09.01 ｜ D-351</div>\n---\n<details class="apoc-delta"><summary>增量</summary>\n```Delta\n' +
        'UPSERT | EQUIP_CIV | 40米高速海事巡逻艇(远航疾风号/远航破浪号) | 民用交通与工程载具 | 2艘 | 铝钢复合高速船体 | 北海起锚南下跨洋驶返\n' +
        'UPSERT | SITE | 苍鹭岛::中脊主堡垒 | 已落成实景 | 地下三层花岗岩主堡\n' +
        'UPSERT | SITE | 苍鹭岛::南端2000米跑道 | 已落成实景 | 双层配筋重型跑道\n' +
        'UPSERT | SITE | 苍鹭岛::西湾深水码头 | 已落成实景 | 8米水深封闭船坞\n' +
        'UPSERT | SITE | 铁峡一号深水铁路工业港::35英亩港区与国铁支线 | 已落成实景 | 大陆海铁联运母港\n' +
        'UPSERT | NODE | 西岸门户渡口镇 | @苍鹭岛·[海路/陆岸门户] 西北8公里·快艇10分钟 | 9000人小镇 | 滚装码头 | 活跃跳板\n' +
        'UPSERT | NODE | 南口悬崖公路咽喉镇 | @铁峡港·[陆路/海路] 正南42公里·车程32分钟 | 险峻公路咽喉 | 隧道桥梁 | 陆路监测点\n' +
        'UPSERT | NODE | 远东国际商贸都会圈 | 跨太平洋商业航线·直飞12小时·距苍鹭岛约4200海里 | 千万级都会 | 精密制造直采 | 活跃短期采买驻点\n' +
        '```\n</details>'
    },
    { is_user: true, mes: '迎接舰队归港' },
    {
      is_user: false,
      mes: '<div class="apoc-bar">2018.11.24 ｜ D-267</div>\n---\n<details class="apoc-delta"><summary>增量</summary>\n```Delta\n' +
        'UPSERT | EQUIP_CIV | 70米远洋支持母舰(远航领航号) | 民用交通与工程载具 | 1艘 | 跨洋零故障抵岛，同两艘40米巡逻艇「远航疾风号/远航破浪号」齐聚母港 | 苍鹭岛西北深水港\n' +
        '```\n</details>'
    }
  ]);

  const radar = eng.analyzeSettlementPerimeterRadar(healed);
  assert.strictEqual(radar.anchors.length, 2, 'Both main island and compound rail-industrial port must be detected as strategic anchors');
  assert.strictEqual(radar.anchors[0].key, '苍鹭岛', 'Multi-zone main island must stay primary Tab 1');
  assert.strictEqual(radar.anchors[1].key, '铁峡一号深水铁路工业港', 'Mainland rail-industrial port must be Tab 2');
  assert.strictEqual(radar.byAnchor.get('苍鹭岛').nodes.length, 1);
  assert.strictEqual(radar.byAnchor.get('铁峡一号深水铁路工业港').nodes.length, 1, '@铁峡港 must match 铁峡一号深水铁路工业港 via placeCore');
  assert.ok(radar.secondaryNodes.some(x => x.node.name === '远东国际商贸都会圈' && x.reason === 'far_overseas'), '4200nm trans-oceanic node must route to secondary archive');

  const patrolSub = Object.values(healed.equips_civ).find(e => e.model.includes('远航疾风号'));
  assert.strictEqual(patrolSub.location, '苍鹭岛西北深水港', 'Sister patrol boats named by arrived flagship must auto-sync to home port');

  const baseHtmlTab2 = eng.buildBaseOverviewHtmlCore(healed, { selectedAnchorKey: '铁峡一号深水铁路工业港' });
  assert.ok(baseHtmlTab2.includes('铁峡一号深水铁路工业港四周海陆空市镇态势盘') && baseHtmlTab2.includes('南口悬崖公路咽喉镇'), '[BASE] Tab 2 must render dedicated mainland port radar');
  console.log('[OK] 3. Multi-anchor compound port radar, placeCore routing, far-overseas isolation & co-named fleet arrival sync verified');
}

// 4. Verify Live Fold 8 114-Floor Save + 100% Static Prefix Cache Invariance (when local scratch pull exists)
{
  const liveChat114Path = 'C:/Users/MSIK/.gemini/antigravity/brain/bc9d2828-a49c-487f-b08f-1156ec0f8ae8/scratch/vault_check_1401/active_chat.json';
  const liveChar114Path = 'C:/Users/MSIK/.gemini/antigravity/brain/bc9d2828-a49c-487f-b08f-1156ec0f8ae8/scratch/vault_check_1401/char_live.json';

  if (fs.existsSync(liveChat114Path)) {
    const raw = JSON.parse(fs.readFileSync(liveChat114Path, 'utf8'));
    const patches = raw[0]?.chat_metadata?.apoc_audit_patches || null;
    const db = eng.rebuildDbFromChat(raw.slice(1), patches);

    for (const id of ['P04', 'P06', 'P08', 'P09', 'P10']) {
      const npc = Object.values(db.npcs).find(n => n.id === id);
      assert.ok(npc && !/7月\d+日/.test(npc.location), `NPC ${id} (${npc?.name}) location must not be overwritten by July Floor 60 audit patch: ${npc?.location}`);
    }
    const s33 = Object.values(db.sites).find(s => s.id === 'S33');
    assert.ok(s33 && s33.stage === 'built' && s33.liveNote === '', 'S33 built Squamish Port must have zero stale 56% liveNote');

    const ec88 = Object.values(db.equips_civ).find(e => e.id === 'EC88');
    const ec89 = Object.values(db.equips_civ).find(e => e.id === 'EC89');
    assert.ok(ec88 && ec88.location.includes('詹姆斯岛西北8.5米深水防务港'), 'EC88 sister patrol boats must sync to home port');
    assert.ok(ec89 && ec89.location.includes('詹姆斯岛西北8.5米深水防务港'), 'EC89 interceptor boats must sync to home port');

    const radar = eng.analyzeSettlementPerimeterRadar(db);
    assert.strictEqual(radar.anchors.length, 2, 'Live save must expose both James Island and Squamish Port anchors');
    assert.strictEqual(radar.byAnchor.get('斯阔米什一号深水铁路工业港').nodes.length, 2, 'Squamish Port must own ND17 & ND18');
    console.log('[OK] 4A. Live 114-floor save verified 100% clean (zero July patch rollback, clean S33, 7-ship home port sync, dual-anchor radar)');
  }

  if (fs.existsSync(liveChar114Path)) {
    const liveChar = JSON.parse(fs.readFileSync(liveChar114Path, 'utf8'));
    const liveData = liveChar.data || liveChar;
    const normLf = s => String(s || '').replace(/\r\n/g, '\n').trimEnd();
    assert.strictEqual(card.data.description, liveData.description);
    assert.strictEqual(card.data.personality, liveData.personality);
    assert.strictEqual(card.data.scenario, liveData.scenario);
    assert.strictEqual(normLf(card.data.first_mes), normLf(liveData.first_mes));
    for (const newEntry of card.data.character_book.entries) {
      const oldEntry = liveData.character_book.entries.find(e => e.id === newEntry.id);
      assert.strictEqual(newEntry.content, oldEntry.content, `Worldbook #${newEntry.id} changed unexpectedly!`);
    }
    console.log('[OK] 4B. 100.00% Byte-for-Byte Worldbook (#00~#34) & Card Static Prefix Cache Invariance verified against live V1.2.5 card');
  }
}

console.log('ALL V2.3.7 VAULT INTEGRITY & MULTI-ANCHOR TESTS PASSED!');
