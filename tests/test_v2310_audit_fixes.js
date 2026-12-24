const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { semverGte, cardVersionGte } = require('./_semver');

const rootDir = path.join(__dirname, '..');
const eng = require(path.join(rootDir, 'src', 'apoc_rag_engine.js'));
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const card = JSON.parse(fs.readFileSync(path.join(rootDir, 'release', '末日大世界_正式版_V1.0.json'), 'utf8'));
const baseCss = fs.readFileSync(path.join(rootDir, 'src', 'templates', 'base_theme.css'), 'utf8');
const relCss = fs.readFileSync(path.join(rootDir, 'release', 'fold8-unified-theme-正式版_V1.0.css'), 'utf8');

// 1. Version, CCv3 metadata, 35 WB entries, 8-layer modular scripts, ignore_budget, heal-stutter disabled & release parity
assert.strictEqual(pkg.version, '1.4.2');
assert.strictEqual(pkg.engineVersion, '2.5.2-Modular');
assert.strictEqual(eng.DB_VERSION, '2.5.2');
assert.ok(semverGte(eng.DB_VERSION, '2.5.2') && cardVersionGte(card.data.character_version, '1.4.2', '2.5.2'));
assert.ok(card.data.description.includes('正式版 V1.4.2'), 'build_card.js must dynamically stamp CARD_VERSION into description');
assert.ok(card.data.creator_notes.includes('Formal V1.4.2 · Engine V2.5.2-Modular'), 'build_card.js must dynamically stamp FULL_VERSION into creator_notes');
assert.strictEqual((card.data.extensions.tavern_helper.scripts || []).length, 8, 'Modular release card must embed all 8 L1..L8 TavernHelper scripts');
assert.deepStrictEqual(card.data.group_only_greetings, []);
assert.strictEqual(card.description, card.data.description, 'Top-level v2 description must mirror data.description');
assert.strictEqual(card.creatorcomment, card.data.creator_notes, 'Top-level creatorcomment must mirror data.creator_notes');
assert.strictEqual(card.data.character_book.entries.length, 35);
assert.strictEqual(card.data.character_book.scan_depth, 1);
assert.strictEqual(card.data.character_book.recursive_scanning, false);
for (const e of card.data.character_book.entries) {
  const expectedIgnore = e.id === 34 ? false : true;
  assert.strictEqual(e.extensions.ignore_budget, expectedIgnore, `WB #${e.id} ignore_budget mismatch`);
  if (e.id === 1 || e.id === 28 || e.id === 33) {
    assert.ok(!/<div\b[^>]*class="apoc-sys"/i.test(e.content), `WB #${e.id} must not embed literal <div class="apoc-sys">`);
  }
}
const healStutter = (card.data.extensions.regex_scripts || []).find(r => r.id === 'apoc-world-heal-stutter-20261211');
assert.ok(healStutter && healStutter.disabled === true, 'heal-stutter must be disabled');
assert.strictEqual(relCss, baseCss, 'release CSS must match src/templates/base_theme.css byte-for-byte');
assert.strictEqual(card.data.character_book.entries.find(e => e.id === 34).content.trim(), baseCss.trim(), 'WB #34 CSS must match base_theme.css');
console.log('[OK] 1. V1.4.0/V2.5.0-Modular build metadata, 8-layer scripts, dynamic description/notes stamping, CCv3 parity, 35 WB ignore_budget, literal apoc-sys removal & heal-stutter disabled verified');

// 2. Cross-table #ID mismatch guard (REMOVE [S01], EQUIP_CIV, TEAM_CIV, NODE) + fullwidth/bracket lookahead
{
  const db = eng.createEmptyDb();
  eng.applyDeltaBlock(db, [
    'UPSERT | SITE | 青松岛::净水站 | 已落成 | 每日产水50吨',
    'UPSERT | EQUIP_CIV | 西门子质谱仪 | 科研医疗与民生设施 | 1台 | 精密分析 | 实验室',
    'UPSERT | TEAM_CIV | 航运保障组 | 后勤 | 周明 | 12人 | 港口 | 货运调度 | 在岗',
    'UPSERT | NODE | 远翼空军基地 | @青松岛·[空域] 距青松岛东20公里 | 低危 | 跑道 | 待探明'
  ].join('\n'), 5);
  const sId = db.sites['青松岛::净水站'].id;
  const ecId = db.equips_civ['西门子质谱仪'].id;
  const tcId = db.teams_civ['航运保障组'].id;
  const ndId = db.nodes['远翼空军基地'].id;

  eng.applyDeltaBlock(db, [
    `REMOVE | SITE | [${sId}]【临时租赁公寓】 | ALL | 退租`,
    `UPSERT | EQUIP_CIV | #${ecId} 卡特彼勒挖掘机 | 民用交通与工程载具 | 2台 | 履带式 | 工地`,
    `UPSERT | TEAM_CIV | #${tcId} 医疗急救组 | 医疗 | 林华 | 8人 | 诊所 | 急救 | 在岗`,
    `UPSERT | NODE | #${ndId} 旧水泥厂 | @青松岛·[陆路] 距青松岛北12公里 | 低危 | 料仓 | 已探明`
  ].join('\n'), 10);

  assert.ok(db.sites['青松岛::净水站'], 'Mismatched REMOVE #ID with fullwidth/bracket token must NOT delete unrelated site');
  assert.ok(db.equips_civ['西门子质谱仪'] && db.equips_civ['卡特彼勒挖掘机'], 'Mismatched EQUIP_CIV #ID must NOT clobber existing equipment');
  assert.ok(db.teams_civ['航运保障组'] && db.teams_civ['医疗急救组'], 'Mismatched TEAM_CIV #ID must NOT clobber existing team');
  assert.ok(db.nodes['远翼空军基地'] && db.nodes['旧水泥厂'], 'Mismatched NODE #ID must NOT clobber existing node');
  assert.notStrictEqual(db.equips_civ['卡特彼勒挖掘机'].id, ecId, 'New equipment after #ID mismatch must receive fresh ID');

  // SITE `不变` stage preservation + same-stage rename
  eng.applyDeltaBlock(db, 'UPSERT | SITE | 青松岛::船坞一期 | 在建 | 40%｜打桩', 11);
  const wipId = db.sites['青松岛::船坞一期'].id;
  eng.applyDeltaBlock(db, `UPSERT | SITE | [${wipId}] 青松岛::深水船坞一期 | 不变 | 75%｜合拢`, 12);
  assert.ok(!db.sites['青松岛::船坞一期'] && db.sites['青松岛::深水船坞一期'], 'Same-stage SITE rename must re-key');
  assert.strictEqual(db.sites['青松岛::深水船坞一期'].stage, 'wip', 'SITE stage `不变` must preserve wip');
  assert.strictEqual(db.sites['青松岛::深水船坞一期'].id, wipId, 'Same-stage SITE rename must preserve ID');
  console.log('[OK] 2. Cross-table #ID guards, bracket token parsing & SITE `不变` stage rename verified');
}

// 3. Equipment dedupe protection (Roman numerals, wattage, prototype vs production, independent draws)
{
  const chat = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】开局时间锚点：2019年1月1日' },
    {
      is_user: false,
      mes: '<div class="apoc-bar">2019.01.02 · D-228</div>\n```Delta\n' +
        'UPSERT | EQUIP_CIV | 方舟聚变堆Ⅰ型 | 工业母机与能源产线 | 1座 | 5MW输出 | 东区机房\n' +
        'UPSERT | EQUIP_CIV | 方舟聚变堆Ⅱ型 | 工业母机与能源产线 | 1座 | 5MW输出 | 东区机房\n' +
        'UPSERT | EQUIP_CIV | 柴油发电机组 500kW | 工业母机与能源产线 | 1台 | 备用 | 东区机房\n' +
        'UPSERT | EQUIP_CIV | 柴油发电机组 2MW | 工业母机与能源产线 | 1台 | 主供 | 东区机房\n' +
        'UPSERT | EQUIP_MIL | 蜂鸟无人机原型 | 战术与军改航空器 | 2架 | 试验 | 研发库\n' +
        'UPSERT | EQUIP_MIL | 蜂鸟无人机量产 | 战术与军改航空器 | 2架 | 执勤 | 东机库\n' +
        'UPSERT | EQUIP_CIV | 通用卫星终端 X-900 | 科研医疗与民生设施 | 1套 | 通信 | 随身空间\n' +
        '```\n<div class="apoc-act">```1\n继续\n```</div>'
    },
    { is_user: true, mes: '继续' },
    {
      is_user: false,
      mes: '<div class="apoc-bar">2019.02.15 · D-184</div>\n```Delta\n' +
        'UPSERT | EQUIP_CIV | 便携卫星终端 X-900 | 科研医疗与民生设施 | 1套 | 通信 | 南港值班室\n' +
        '```\n<div class="apoc-act">```1\n继续\n```</div>'
    }
  ];
  const db = eng.rebuildDbFromChat(chat);
  assert.ok(db.equips_civ['方舟聚变堆Ⅰ型'] && db.equips_civ['方舟聚变堆Ⅱ型'], 'Roman numeral generations must not collapse');
  assert.ok(db.equips_civ['柴油发电机组 500kW'] && db.equips_civ['柴油发电机组 2MW'], 'Conflicting wattage units must not collapse');
  assert.ok(db.equips_mil['蜂鸟无人机原型'] && db.equips_mil['蜂鸟无人机量产'], 'Prototype vs production must not collapse');
  assert.ok(db.equips_civ['通用卫星终端 X-900'] && db.equips_civ['通用卫星终端 X-900'].location === '南港值班室', 'Moving exact same X-900 unit out of 随身空间 to 南港值班室 consolidates cleanly without leaving a ghost copy in storage');
  console.log('[OK] 3. Equipment dedupe protection (Roman/wattage/proto-vs-prod/storage-to-base move) verified');
}

// 4. Case C parenthetical leader / reporting-ref protection + physical compound site rescue vs pseudo-site prune
{
  const chat = [
    { is_user: false, mes: 'opener' },
    { is_user: false, mes: '<div class="apoc-bar">2019.03.01 · D-170</div>\n```Delta\nUPSERT | TEAM_CIV | 城南诊疗分队 | 医疗 | 赵敏 | 6人 | 城南 | 巡诊 | 在岗\n```\n<div class="apoc-act">```1\n1\n```</div>' },
    { is_user: false, mes: '<div class="apoc-bar">2019.03.02 · D-169</div>\n```Delta\nUPSERT | TEAM_CIV | 医疗总署部 | 医疗 | 孙强（协同赵敏推进） | 30人 | 主院 | 统筹 | 在岗\n```\n<div class="apoc-act">```1\n1\n```</div>' }
  ];
  const db = eng.rebuildDbFromChat(chat);
  assert.ok(db.teams_civ['城南诊疗分队'], 'Case C must NOT retire sub-team merely mentioned inside parenthetical reporting clause');
  assert.strictEqual(eng.isNonPhysicalBuiltSiteEntry('东岛与西港', '木炭窑与围界哨塔'), false, 'Physical fortification/facility zone on compound site must be rescued');
  assert.strictEqual(eng.isNonPhysicalBuiltSiteEntry('东岛与西港', '清零满配总包'), true, '清零...总包 must still be pruned');
  assert.strictEqual(eng.isValidOwnedPhysicalSiteName('呼和浩特枢纽基地'), true, '呼和浩特 must not trigger 和 conjunction');
  assert.strictEqual(eng.isValidOwnedPhysicalSiteName('宇和岛防务港'), true, '宇和岛 must not trigger 和 conjunction');
  assert.strictEqual(eng.isValidOwnedPhysicalSiteName('港岛和平原'), false, '港岛和平原 must still split as conjunction');
  assert.strictEqual(eng.isTransitionalFootholdSite('城东公寓'), true, '城东公寓 must be transitional foothold');
  console.log('[OK] 4. Case C parenthetical leader guard, compound site rescue & 和/城 rules verified');
}

// 5. Minor NPC NSFW protection, malformed NSFW col-shift skip & `不变` null retention
{
  const db = eng.createEmptyDb();
  eng.applyDeltaBlock(db, [
    'UPSERT | NPC | 林小禾 | 女·16岁 | 学生 | 避难所 | 关系70·信任75 | E | 宿舍 | 马尾校服 | 开朗 | 复习功课',
    'UPSERT | NPC | 苏晚晴 | 女·29岁 | 医生 | 避难所 | 关系82·信任85 | E | 诊所 | 长发白大褂 | 温润 | 值班',
    'UPSERT | NPC | 周明远 | 男·34岁 | 工程师 | 避难所 | 关系75·信任80 | E | 机房 | 短发 | 沉稳 | 巡检',
    'NSFW | NPC | 林小禾 | a | b | c | d | e | f | g | h | i',
    'NSFW | NPC | 苏晚晴 | a | b | c | d | e | f | g',
    'NSFW | NPC | 苏晚晴 | 不变 | 不变 | 不变 | 不变 | 不变 | 不变 | 不变 | 不变 | 不变'
  ].join('\n'), 5);
  assert.strictEqual(db.npcs['林小禾'].nsfw, null, 'Minor NPC must never store NSFW sub-vault');
  assert.strictEqual(db.npcs['苏晚晴'].nsfw, null, 'Malformed 10-col shift and all-不变 NSFW rows must keep nsfw=null');
  const prevAi = '```5\n和周明远在机房喝茶聊电站检修\n```\n```6\n和林小禾在操场散步背单词\n```';
  assert.strictEqual(eng.parseActionCardSelection('5', prevAi, db).soloDegraded56, true, 'Male NPC alone on card 5 must degrade to solo/SFW');
  assert.strictEqual(eng.parseActionCardSelection('6', prevAi, db).soloDegraded56, true, 'Minor NPC on card 6 must degrade to solo/SFW');
  console.log('[OK] 5. Minor NPC guard, NSFW col-shift guard & adult-female-only 5/6 card matching verified');
}

// 6. Floor 0 mortal save isolation, Turn 1 boilerplate strip, Pattern B fuzzy skip & apoc-cot CoT stripping
{
  const mortalChat = [
    { is_user: false, mes: '<div class="title">末日大世界 · 生存档案启动终端</div><script>const x="每日打卡系统 无限储物空间";</script>' },
    { is_user: true, mes: '【世界观与时间轴载入】\n全球爆发基准日（D+0）：2019.08.18\n【主角档案】\n开局时间锚点：2018.08.18\n无外挂系统、纯凡人、预算千万不要超支、500万日元存款' },
    { is_user: false, mes: '<details class="apoc-cot"><summary>Thinking</summary>注意输出 <div class="apoc-sys"><b>【系统通告】</b></div></details>\n<div class="apoc-bar">2018.08.18 · D-365</div>\n正文。\n<div class="apoc-act">```1\n行动\n```</div>' }
  ];
  const dbMortal = eng.rebuildDbFromChat(mortalChat);
  assert.strictEqual(dbMortal._hasDailyCheckIn, false, 'F0 opener HTML must NOT leak _hasDailyCheckIn to mortal save');
  assert.strictEqual(dbMortal._hasStorageSpace, false, 'F0 opener HTML must NOT leak _hasStorageSpace to mortal save');
  const t1Route = eng.compute4DWorldbookRouteSeed(eng.createEmptyDb(), { userQuery: mortalChat[1].mes });
  assert.ok(!t1Route.codes.includes('H1') && !t1Route.codes.includes('H4') && !t1Route.codes.includes('F1'), `Turn 1 2018 mortal route leaked: ${t1Route.codes}`);

  // Pattern B fuzzy skip crossing into D-14..D+0
  const dbSkip = eng.createEmptyDb();
  eng.scanLegacyFloor(dbSkip, '<div class="apoc-bar">2019.07.15 · D-34</div>\n```Delta\nUPSERT | SITE | 北港::仓库 | 已落成 | 储备\n```\n正文\n<div class="apoc-act">```1\n1\n```</div>', 2);
  const skipRoute = eng.compute4DWorldbookRouteSeed(dbSkip, { userQuery: '推进至八月下旬观察局势' });
  assert.ok(skipRoute.codes.includes('D1'), 'Pattern B fuzzy skip crossing into late August must wake D1');

  // apoc-cot stripping on missingSysBanner
  const dbSys = eng.createEmptyDb();
  dbSys._hasDailyCheckIn = true;
  dbSys.currentDate = '2019.01.02';
  dbSys.currentUtc = Date.UTC(2019, 0, 2);
  const cotOnlyMes = '<details class="apoc-cot">提到 <div class="apoc-sys"><b>【系统通告】</b></div></details>\n正文未打框。\n<div class="apoc-bar">2019.01.02 · D-228</div>';
  const gk = eng.runLocalDeterministicGatekeeper(dbSys, cotOnlyMes, Date.UTC(2019, 0, 1));
  assert.strictEqual(gk.missingSysBanner, true, 'apoc-sys inside apoc-cot must NOT mask missing visible banner');
  const injected = eng.injectMissingSysBannerIntoMes(cotOnlyMes, '<div class="apoc-sys"><b>【系统通告】</b>测试</div>');
  assert.ok(injected && injected.includes('<b>【系统通告】</b>测试'), 'injectMissingSysBannerIntoMes must ignore apoc-sys inside apoc-cot');
  assert.strictEqual(eng.parseAuditorJsonResponse('{"status":"patched","missing_sys_banner":"<div class=\\"bad\\">x","ops":[]}').missing_sys_banner, null, 'Malformed <div banner must be rejected');
  console.log('[OK] 6. Floor 0 mortal isolation, Turn 1 anchor/boilerplate strip, Pattern B fuzzy skip & apoc-cot stripping verified');
}

// 7. Reconcile `::` WIP chunk, node priority `清剿推进 45%`, auditor full Delta unclipped & match_name + appliedOps
{
  const db = eng.createEmptyDb();
  eng.applyDeltaBlock(db, [
    'UPSERT | SITE | 北港::围墙加固 | 在建 | 20%｜备料',
    'UPSERT | SITE | 南港::围墙加固 | 在建 | 10%｜放线'
  ].join('\n'), 2);
  eng.scanLegacyFloor(db, [
    '<div class="apoc-bar">2019.09.01 · D+14</div>',
    '```Delta',
    '```',
    '<details class="apoc-site"><summary>空间</summary>',
    '- **在建队列**',
    '- 北港::围墙加固：65%｜合拢施工中',
    '</details>',
    '<div class="apoc-act">```1\n1\n```</div>'
  ].join('\n'), 4);
  assert.strictEqual(db.sites['北港::围墙加固'].pct, 65, ':: WIP chunk must update matching 北港 WIP');
  assert.strictEqual(db.sites['南港::围墙加固'].pct, 10, ':: WIP chunk must NOT clobber sibling 南港 WIP');

  const baseHtml = eng.buildBaseOverviewHtmlCore((() => {
    const d = eng.createEmptyDb();
    eng.applyDeltaBlock(d, 'UPSERT | NODE | 东镇 | 距北港东5公里 | 中危 | 商超 | 清剿推进 45%', 2);
    return d;
  })());
  assert.ok(baseHtml.includes('清剿推进中'), 'Node with `清剿推进 45%` must classify as 清剿推进中');

  // Auditor receives FULL Delta even when panels exceed 10,000 chars
  const bigPanel = '<details class="apoc-site">' + '详'.repeat(12000) + '</details>';
  const tailMarker = 'UPSERT | CHRONICLE | C-999 | 2019.09.01 | 北港 | 末尾唯一审计校验标记';
  const bigMes = `正文\n---\n${bigPanel}\n<details class="apoc-delta">\n\`\`\`Delta\n${tailMarker}\n\`\`\`\n</details>`;
  const prompts = eng.buildAuditorOrderedPrompts(db, bigMes, { missingSysBanner: false, warnings: [], candidateDupPairs: [] }, 'deep', '');
  assert.ok(prompts[1].content.includes(tailMarker), 'Auditor prompt must include 100% unclipped Delta block');

  // match_name guard & appliedOps
  const northId = db.sites['北港::围墙加固'].id;
  const auditRes = eng.applyVerifiedAuditOps(db, [
    { op: 'REMOVE', table: 'sites', id: northId, match_name: '完全无关的地点', reason: 'mismatch' },
    { op: 'UPDATE', table: 'sites', id: northId, match_name: '北港::围墙加固', fields: { pct: 80 } }
  ], 5);
  assert.strictEqual(auditRes.applied, 1, 'Only matching op must apply');
  assert.strictEqual(auditRes.appliedOps.length, 1, 'appliedOps must contain only applied ops');
  assert.strictEqual(db.sites['北港::围墙加固'].pct, 80);
  console.log('[OK] 7. :: WIP reconciler, `清剿推进 45%`, unclipped auditor Delta & match_name/appliedOps verified');
}

// 8. Truncated F257-style floor (unclosed <details> or unclosed apoc-act) skipped cleanly + patch on truncated floor still applied
{
  const chat = [
    { is_user: false, mes: 'opener' },
    { is_user: false, mes: '<div class="apoc-bar">2019.09.01 · D+14</div>\n```Delta\nUPSERT | EQUIP_CIV | 对讲机 | 科研医疗与民生设施 | 4部 | 完好 | 仓库\n```\n<div class="apoc-act">```1\n1\n```</div>' },
    { is_user: false, mes: '<div class="apoc-bar">2019.09.02 · D+15</div>\n<details class="apoc-site">未闭合截断' }
  ];
  const eqId = eng.rebuildDbFromChat(chat.slice(0, 2)).equips_civ['对讲机'].id;
  assert.strictEqual(eng.isIncompleteTruncatedAiFloor(chat[2].mes), true, 'Unclosed <details> must be flagged incomplete');
  const db = eng.rebuildDbFromChat(chat, { '2': [{ op: 'UPDATE', table: 'equips_civ', id: eqId, fields: { count: '6部' } }] });
  assert.strictEqual(db.currentDate, '2019.09.01', 'Truncated floor must NOT advance currentDate');
  assert.strictEqual(db.equips_civ['对讲机'].count, '6部', 'Audit patch on skipped truncated floor must still apply');
  console.log('[OK] 8. Unclosed-tag truncated floor skip & patch preservation verified');
}

// 9. Floor-slice rollback leaves other floors' audit patches untouched + L2 [ID] prefixes
{
  const chatMeta = {
    apoc_audit_patches: {
      '60': [{ op: 'UPDATE', table: 'equips_civ', id: 'EC01', fields: { count: '9台' } }],
      '100': [{ op: 'UPDATE', table: 'equips_civ', id: 'EC01', fields: { count: '12台' } }]
    },
    apoc_audit_rollback: {
      isFloorSlice: true,
      floor: 100,
      hadFloorKey: false,
      prevFloorOpsSnapshot: null,
      prevMes: null,
      at: Date.now()
    }
  };
  const chatArr = [{ is_user: false, mes: 'opener' }];
  for (let i = 1; i <= 100; i++) {
    chatArr.push({ is_user: i % 2 === 1, mes: i % 2 === 1 ? '继续' : '<div class="apoc-bar">2019.01.01 · D-229</div>\n<div class="apoc-act">```1\n1\n```</div>' });
  }
  const hostWin = {
    document: { addEventListener() {}, removeEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
    setTimeout: () => 1, clearTimeout: () => {}, requestAnimationFrame: () => 1, cancelAnimationFrame: () => {},
    addEventListener() {},
    SillyTavern: {
      getContext: () => ({
        characterId: 0, characters: [{ name: '末日大世界' }], chatId: 'rb_test',
        chat: chatArr, chatMetadata: chatMeta,
        setExtensionPrompt() {}, saveMetadataDebounced() {},
        eventTypes: {}, eventSource: { on() {}, removeListener() {} }
      })
    }
  };
  hostWin.parent = hostWin;
  const modDir = path.join(rootDir, 'src', 'modules');
  const modManifest = JSON.parse(fs.readFileSync(path.join(modDir, 'manifest.json'), 'utf8'));
  const vmSandbox9 = { window: hostWin, globalThis: hostWin, console };
  for (const mSpec of modManifest) {
    const mCode = fs.readFileSync(path.join(modDir, mSpec.file), 'utf8');
    vm.runInNewContext(mCode, vmSandbox9, { filename: mSpec.file });
  }
  hostWin.__apocV31UniversalRagVault.undoAudit();
  assert.ok(Array.isArray(chatMeta.apoc_audit_patches['60']), 'Floor-slice undo must preserve floor 60 patch');
  assert.strictEqual(chatMeta.apoc_audit_patches['100'], undefined, 'Floor-slice undo must revert only floor 100 patch');
  assert.strictEqual(chatMeta.apoc_audit_rollback, undefined, 'Rollback token must be cleared after undo');
  hostWin.__apocV31UniversalRagVault.dispose();

  const dbId = eng.createEmptyDb();
  eng.applyDeltaBlock(dbId, [
    'UPSERT | NPC | 陆沉 | 男·30岁 | 队长 | 主队 | 关系60·信任70 | D | 北港 | 短发 | 沉稳 | 巡逻',
    'UPSERT | TEAM_CIV | 工程班 | 工程 | 陆沉 | 5人 | 北港 | 维修 | 在岗',
    'UPSERT | TEAM_MIL | 警卫排 | 防卫 | 陆沉 | 10人 | 北港 | 步枪 | 战备',
    'UPSERT | EQUIP_CIV | 发电机 | 工业母机与能源产线 | 1台 | 50kW | 北港',
    'UPSERT | EQUIP_MIL | 突击步枪 | 单兵军火与战术装备 | 10支 | 5.56mm | 北港',
    'UPSERT | SITE | 北港::主库 | 已落成 | 仓库',
    'UPSERT | NODE | 东村 | 距北港东2公里 | 低危 | 农田 | 已探明'
  ].join('\n'), 2);
  const prompt = eng.retrieveAndAssemblePrompt(dbId, { userQuery: '陆沉 工程班 警卫排 发电机 突击步枪 北港 东村' });
  for (const pat of [/\[人物\] \[P\d+\]/, /\[民事团队\] \[TC\d+\]/, /\[武装团队\] \[TM\d+\]/, /\[民用设备\] \[EC\d+\]/, /\[军用设备\] \[EM\d+\]/, /\[已落成实景\] \[S\d+\]/, /\[周边节点\] \[ND\d+\]/]) {
    assert.match(prompt, pat, `L2 prompt missing ID prefix: ${pat}`);
  }
  console.log('[OK] 9. Floor-slice undo isolation & L2 [ID] prefixes across all 7 tables verified');
}

// 10. finalizeDbAfterScan pylon/pod protection, same-site paren-swap WIP rename, & org-bucket WIP removal
{
  const chat10 = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: 'start' },
    {
      is_user: false,
      mes: [
        '```Delta',
        'UPSERT | EQUIP_MIL | AT-802F 模块化通用挂架原型 | 战术与军改航空器 | 6套 | 钛合金快拆挂架 | 机库',
        'UPSERT | EQUIP_CIV | 空中拖拉机 AT-802F 重型农林涡桨机 | 民用交通与工程载具 | 2架 | PT6A涡桨 | 机库',
        'UPSERT | EQUIP_MIL | 机载武器吊舱套组(适配AT-802F) | 战术与军改航空器 | 4套 | 12.7mm吊舱 | 机库',
        'UPSERT | SITE | 北港::5000吨超低硫柴油锁单灌装(600万升罐群满罐) | 在建进度 | 65% ｜ 灌装中',
        'UPSERT | SITE | 北港::围墙加固 | 在建进度 | 40% ｜ 施工中',
        'UPSERT | SITE | 航空防务部::2架运输机两年期干租 | 在建进度 | 80% ｜ 验机中',
        '```'
      ].join('\n')
    },
    { is_user: true, mes: 'next' },
    {
      is_user: false,
      mes: [
        '```Delta',
        'UPSERT | SITE | [S01]北港::600万升防爆柴油储罐群(5000吨超低硫柴油满罐封罐) | 已落成实景 | 全部灌满',
        'REMOVE | SITE | 南港::围墙加固 | ALL | 不应误删北港同名WIP',
        'REMOVE | SITE | 北港::2架运输机两年期干租 | ALL | 已交付结案',
        '```'
      ].join('\n')
    }
  ];
  const db10 = eng.rebuildDbFromChat(chat10, {});
  assert.ok(Object.keys(db10.equips_civ).some(k => /AT-802F/.test(k)), 'Civilian aircraft must survive when only pylon/pod exists in equips_mil');
  assert.ok(db10.equips_mil['AT-802F 模块化通用挂架原型'], 'Pylon must remain in equips_mil');
  assert.ok(Object.values(db10.sites).some(s => s.stage === 'built' && /600万升防爆柴油储罐群/.test(s.zoneName)), 'Same-site paren-swapped WIP must promote to built');
  assert.ok(!Object.values(db10.sites).some(s => s.stage === 'wip' && /锁单灌装/.test(s.zoneName)), 'Old WIP must not remain after same-site paren-swapped promotion');
  assert.ok(Object.values(db10.sites).some(s => s.stage === 'wip' && s.siteName === '北港' && s.zoneName === '围墙加固'), 'Physical site REMOVE must not cross-delete another physical site WIP');
  assert.ok(!Object.values(db10.sites).some(s => /运输机两年期干租/.test(s.zoneName)), 'Non-physical org-bucket WIP must match REMOVE when moved to physical site');
  console.log('[OK] 10. Pylon/pod cross-remove protection, paren-swap WIP promotion & org-bucket WIP removal verified');
}

// 11. Round 3 auditor hardening, NPC pipeline fixes, radar cluster suppression & WB tail parity
{
  // 11A. parseAuditorJsonResponse robustness
  assert.strictEqual(eng.parseAuditorJsonResponse('<thought>{"a":1}</thought>{"status":"clean","ops":[]}').status, 'clean');
  assert.strictEqual(eng.parseAuditorJsonResponse('<think>unclosed reasoning {"x":1}'), null);
  assert.strictEqual(eng.parseAuditorJsonResponse('{bad json'), null);
  assert.strictEqual(eng.parseAuditorJsonResponse('{"x":1}'), null);
  assert.strictEqual(eng.parseAuditorJsonResponse('{"status":"patched","summary":"ok ```x```","ops":[]}').status, 'patched');

  // 11B. UPSERT_NPC / UPSERT_EQUIP create-only + maxCreates + UPDATE relative-time normalization before updatedDate bump
  const db11 = eng.createEmptyDb();
  db11.currentDate = '2019.11.21';
  db11.currentUtc = Date.UTC(2019, 10, 21);
  eng.applyDeltaBlock(db11, 'UPSERT | NPC | 陆沉 | 男·30岁 | 工程师 | 运维中心(直属) | 关系：65·信任80 | D | 旧港 | 短发 | 干爽利落 | 明日出发', 2);
  const lc = db11.npcs['陆沉'];
  lc.updatedDate = '2019.09.28';
  const rVoice = eng.applyVerifiedAuditOps(db11, [{ op: 'UPDATE', table: 'npcs', id: lc.id, fields: { voice: '沉稳语感' } }], 10);
  assert.strictEqual(rVoice.applied, 1);
  assert.strictEqual(lc.updatedDate, '2019.09.28', 'Voice-only UPDATE must not bump NPC updatedDate');
  const rLoc = eng.applyVerifiedAuditOps(db11, [{ op: 'UPDATE', table: 'npcs', id: lc.id, fields: { location: '新港' } }], 10);
  assert.strictEqual(rLoc.applied, 1);
  assert.ok(lc.note.includes('09.29') && !lc.note.includes('明日'), 'Untouched note relative time must convert against prevDate before bump');
  assert.strictEqual(lc.updatedDate, '2019.11.21');

  const rCreate = eng.applyVerifiedAuditOps(db11, [
    { op: 'UPSERT_NPC', name: '陆沉', role: '重复不应覆盖' },
    { op: 'UPSERT_NPC', name: '艾伦·沃克', genderAge: '男·59岁', role: '继电保护工程师', location: '新港' },
    { op: 'UPSERT_EQUIP', table: 'equips_civ', model: '德国博世 GLL 3-80', count: '1台', location: '新港' },
    { op: 'UPSERT_EQUIP', table: 'equips_civ', model: '德国博世 GLL 3-80', count: '99台', location: '重复' }
  ], 10, 120, 12);
  assert.strictEqual(rCreate.applied, 2, 'UPSERT_NPC/UPSERT_EQUIP must be strictly create-only and dedupe existing');
  assert.strictEqual(db11.npcs['陆沉'].role, '工程师');
  assert.ok(db11.npcs['艾伦·沃克'] && db11.equips_civ['德国博世 GLL 3-80']);

  // 11C. NPC regex/short-name/minor/candidateDupPairs guards
  assert.strictEqual(eng.detectNsfwIntent('性格干爽利落，温存道别'), false, '干爽/温存道别 must not trigger NSFW intent');
  eng.applyDeltaBlock(db11, [
    'UPSERT | NPC | 苏清辞 | 女·31岁 | 总监 | 家族办公室 | 关系85·信任95 | E | 新港 | 长发 | 温雅 | 在岗',
    'UPSERT | NPC | 林小禾 | 女·15 | 学生 | 学校 | 关系70·信任80 | E | 新港 | 马尾 | 活泼 | 在校',
    'UPSERT | NPC | 卢卡斯·冯·克莱因 | 男·45岁 | 合伙人 | 外部 | 关系50·信任60 | E | 新港 | 西装 | 沉稳 | 在岗',
    'UPSERT | NPC | 英格丽德·冯·克莱因 | 女·40岁 | 专家 | 科研 | 关系60·信任70 | E | 新港 | 白大褂 | 严谨 | 在岗',
    'UPSERT | EQUIP_MIL | 「雷霆-Ⅰ型」轨道炮原型 | 重火防空 | 1套 | 原型 | 新港',
    'UPSERT | EQUIP_MIL | 「雷霆-Ⅱ型」轨道炮原型 | 重火防空 | 1套 | 原型 | 新港',
    'UPSERT | EQUIP_MIL | 「哨兵-Ⅱ型」无人机原型 | 战术航空 | 1架 | 原型 | 新港',
    'UPSERT | EQUIP_MIL | 「哨兵-Ⅱ型」无人机编队 | 战术航空 | 24架 | 量产 | 新港'
  ].join('\n'), 12);
  const gk11 = eng.runLocalDeterministicGatekeeper(db11, '', null);
  assert.strictEqual(gk11.candidateDupPairs.length, 0, `Expected 0 false-positive dup pairs, got: ${gk11.candidateDupPairs.join(' ; ')}`);
  const prevAi11 = '```5\n今晚找清辞品茶聊天\n```\n```6\n陪林小禾去散步\n```';
  assert.strictEqual(eng.parseActionCardSelection('5', prevAi11, db11).soloDegraded56, false, 'Unique CJK given name must match adult female NPC');
  assert.strictEqual(eng.parseActionCardSelection('6', prevAi11, db11).soloDegraded56, true, 'Card naming only a minor (even without trailing 岁) must stay degraded');

  // 11D. Radar cluster-sibling suppression & range lower bound & IATA code
  const dbRad = eng.createEmptyDb();
  eng.applyDeltaBlock(dbRad, [
    'UPSERT | SITE | 东岛::主堡 | 已落成 | 主岛',
    'UPSERT | SITE | 西岛::主港 | 已落成 | 邻岛',
    'UPSERT | SITE | 孤峰大坝::副厂房 | 已落成 | 远方大坝',
    'UPSERT | NODE | 东湾省·青松镇 | @西岛·[海路] 东约5~10公里 | 低危 | 码头 | 已探明',
    'UPSERT | NODE | 东湾省·白沙镇 | @西岛·[海路] 西约12公里 | 低危 | 渔港 | 已探明',
    'UPSERT | NODE | 东湾省·中继礁 | @西岛·[海路] 约8公里 | 低危 | 位于东岛与西岛之间航线中段 | 已探明',
    'UPSERT | NODE | 北原省·松林镇 | @孤峰大坝·[陆路] 南约60公里（距北城ABC北约185公里） | 低危 | 公路 | 已探明'
  ].join('\n'), 4);
  const rad11 = eng.analyzeSettlementPerimeterRadar(dbRad);
  assert.deepStrictEqual(rad11.unmappedAnchors.map(a => a.stem), ['孤峰大坝'], 'Cluster sibling 东岛 must be suppressed while isolated 孤峰大坝 stays unmapped');
  assert.strictEqual(rad11.byAnchor.get('西岛').nodes.find(n => n.node.name.includes('青松镇')).distanceKm, 5, 'Range 5~10km must parse lower bound 5');

  // 11E. WB tail checks (UID 31 EQUIP_CIV/MIL, UID 33 balanced 【】 & 9槽, UID 34 selective=false)
  const wbSpec11 = require(path.join(rootDir, 'src', 'worldbook_entries.js')).buildEntriesSpec(fs.readFileSync(path.join(rootDir, 'src', 'templates', 'base_theme.css'), 'utf8'));
  assert.ok(wbSpec11[31].content.includes('EQUIP_CIV/MIL'), 'UID 31 H4 must specify EQUIP_CIV/MIL');
  assert.ok(wbSpec11[33].content.includes('NSFW|NPC 12列9槽') && wbSpec11[33].content.includes('独处休整'), 'UID 33 must include 9-slot & solo-5/6 guards');
  const uid33NoCode = wbSpec11[33].content.replace(/`[^`]*`/g, '');
  assert.strictEqual((uid33NoCode.match(/【/g) || []).length, (uid33NoCode.match(/】/g) || []).length, 'UID 33 prose brackets must be balanced');
  assert.strictEqual(wbSpec11[34].selective, false, 'UID 34 disabled CSS backup must have selective=false');

  // 11F. post_finalize deferred replay
  const chatPf = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: 'start' },
    { is_user: false, mes: '```Delta\nUPSERT | NODE | 东湾省·旧港 | @东岛·[海路] 约5公里 | 低危 | 港 | 已探明\n```' }
  ];
  const dbPf = eng.rebuildDbFromChat(chatPf, { '2': [{ op: 'REMOVE', table: 'nodes', id: 'ND01', phase: 'post_finalize', reason: 'test' }] });
  assert.strictEqual(Object.keys(dbPf.nodes).length, 0, 'post_finalize audit op must execute after finalizeDbAfterScan');

  console.log('[OK] 11. Round 3 auditor hardening, NPC pipeline, radar cluster suppression, WB tail & post_finalize replay verified');
}

// 12. V2.3.11 5-Way Quality & G4 Cache Audit Fixes (Config D, NSFW sub-vault, SpeechGuide, L2 tail reserve, Router skips, JSONL header, Regex/CSS)
{
  // 12A. Config D: strip-old-panels minDepth=1 & UID 07..32 depth=1 + buildPrevTurnHotContinuity
  const stripRx = (card.data.extensions.regex_scripts || []).find(r => r.id === 'apoc-world-strip-old-panels-20261204');
  assert.strictEqual(stripRx.minDepth, 1, 'strip-old-panels must use minDepth=1 for Config D G4 caching');
  for (const e of card.data.character_book.entries.filter(x => x.id >= 7 && x.id <= 32)) {
    assert.strictEqual(e.extensions.depth, 1, `WB #${e.id} must sit at depth=1`);
  }
  const samplePrevAi = '<div class="apoc-bar">2019.09.01 20:00｜D+14｜青岩港</div>\n<details class="apoc-self"><summary>s</summary>\n- **生理与衣着**：精神饱满｜深蓝风衣\n- **当前阶段目标**：核查灯塔发电机\n</details>\n<details class="apoc-npcs"><summary>n</summary>\n- **苏清辞**（女·28｜华裔｜主官｜D）\n  - **外貌与姿态**：端着热红茶靠在窗台轻笑\n  - **独立内心**：「今晚风不小，真该劝他早点歇着」\n</details>\n<div class="apoc-undercurrent"><b>【世界暗流】</b>海峡北侧出现不明闪烁信号灯，疑似外域货船试探靠近。</div>';
  const hot = eng.buildPrevTurnHotContinuity(samplePrevAi);
  assert.ok(hot.includes('青岩港') && hot.includes('深蓝风衣') && hot.includes('苏清辞') && hot.includes('今晚风不小'), 'Hot continuity block must preserve compact clock, attire, roster, and inner thought');
  const wb06c = card.data.character_book.entries.find(e => e.id === 6).content;
  const wb33c = card.data.character_book.entries.find(e => e.id === 33).content;
  assert.ok(wb06c.includes('55~85') && wb33c.includes('55~85') && !wb33c.includes('≤1逗号'), 'Action cards must use 55~85 sweet spot without <=1 comma choke');
  assert.ok(wb33c.includes('1800~3000字') && !wb33c.includes('35%~45%') && !wb33c.includes('4~8轮'), 'Depth 0 must use natural non-quota prose anchor');

  // 12B. NSFW P0-1 & P0-2: apoc-npcs must NOT clobber 不变 slots; stage keeps originStage + sceneCount; traits accumulate & deduplicate
  const dbNs = eng.createEmptyDb();
  dbNs._lastFloorDate = '2018.09.10';
  eng.applyDeltaBlock(dbNs, 'UPSERT | NPC | 沈疏影 | 女·26 | 研究员 | 研究所 | 关系75·信任80(熟识) | E | 宿舎 | 高挑 | 温润细腻 | 初识\nNSFW | NPC | 沈疏影 | 唇色淡粉 | 匀称饱满C杯且轮廓挺翘线条清晰自然柔和肤色白皙细腻弹性极佳触感温润 | 浅粉圆润 | 细腰翘臀 | 修饰整齐干净利落且肤色白皙细腻均匀 | 紧致温润 | 淡木质清香 | 2018.09.10初次亲密·名分未定 | 耳后敏感；锁骨怕轻咬；喜欢低声安抚', 2);
  assert.strictEqual(dbNs.npcs['沈疏影'].nsfw.sceneCount, 1);
  assert.ok(dbNs.npcs['沈疏影'].nsfw.originStage.includes('2018.09.10'));

  dbNs._lastFloorDate = '2018.10.12';
  const fl4 = '<details class="apoc-npcs"><summary>n</summary>\n- **沈疏影**（女·26｜华裔｜研究员｜E）\n  - **外阴与花核**：当轮临时反应覆盖文本\n  - **胸乳轮廓**：当轮临时反应覆盖文本\n</details>\n```Delta\nNSFW | NPC | 沈疏影 | 不变 | 不变 | 不变 | 不变 | 不变 | 不变 | 不变 | 2018.10.12二次互动·名分未定 | 喜欢十指紧扣\n```';
  eng.scanLegacyFloor(dbNs, fl4, 4);
  assert.ok(dbNs.npcs['沈疏影'].nsfw.parts.vulva.includes('修饰整齐'), '不变 slot must keep permanent baseline, not same-floor apoc-npcs temp text');
  assert.ok(dbNs.npcs['沈疏影'].nsfw.parts.breasts.includes('轮廓挺翘'), '不变 slot must keep permanent breasts baseline');
  assert.strictEqual(dbNs.npcs['沈疏影'].nsfw.sceneCount, 2, 'sceneCount must increment to 2');
  assert.ok(dbNs.npcs['沈疏影'].nsfw.traits.includes('耳后敏感') && dbNs.npcs['沈疏影'].nsfw.traits.includes('喜欢十指紧扣'), 'traits must accumulate instead of wiping prior solo clauses');
  const stageDisp = eng.formatNsfwStageDisplay(dbNs.npcs['沈疏影'].nsfw);
  assert.ok(stageDisp.includes('初识:') && stageDisp.includes('累计2次'), 'Stage display must preserve origin milestone and cumulative count');
  // Shrink guard
  eng.applyDeltaBlock(dbNs, 'NSFW | NPC | 沈疏影 | 不变 | 短摘要 | 不变 | 不变 | 不变 | 不变 | 不变 | 不变 | 不变', 6);
  assert.ok(dbNs.npcs['沈疏影'].nsfw.parts.breasts.includes('轮廓挺翘'), 'Short compressed string must not overwrite >=30-char somatic baseline');
  // Literary custom NSFW intent
  assert.strictEqual(eng.detectNsfwIntent('今夜去她的房间过夜，关上门把她抱进卧室'), true, 'Literary intimate prompt must trigger detectNsfwIntent');

  // 12C. Voice parser & SpeechGuide culture/role/temperament + nsfwOpen cue
  const dbSp = eng.createEmptyDb();
  eng.applyDeltaBlock(dbSp, 'UPSERT | NPC | 利亚姆 | 男·35 | 物流仓储主管(含医疗冷链仓) | 本部 | 关系50 | D | 港区 | 平头 | 沉稳、说话带着老海警的痛快实在 | 在岗\nUPSERT | NPC | 诺亚 | 男·40 | 民用货轮船长 | 本部 | 关系50 | D | 码头 | 络腮胡 | 爽朗；语速平稳舒展、措辞体面直击本质 | 在岗', 2);
  dbSp.npcs['利亚姆'].heritage = '新西兰';
  assert.ok(dbSp.npcs['利亚姆'].voice.includes('老海警'), 'Voice after 、说话 must be extracted');
  assert.ok(dbSp.npcs['诺亚'].voice.includes('语速平稳'), 'Voice after ；语速 must be extracted');
  const gLiam = eng.buildNpcSpeechGuide(dbSp.npcs['利亚姆']);
  assert.ok(!gLiam.includes('欧陆温雅') && !gLiam.includes('医护口吻'), '新西兰 must not match 欧陆温雅 and 医疗冷链仓 must not match 医护口吻');
  const gNoah = eng.buildNpcSpeechGuide(dbSp.npcs['诺亚']);
  assert.ok(!gNoah.includes('军官口吻') && gNoah.includes('一线骨干口吻'), 'Civilian ship captain must use 一线骨干口吻, not 军官口吻');
  const gFem = eng.buildNpcSpeechGuide({ name: '陈雅', genderAge: '女·30', heritage: '华裔', role: '法务总监', personality: '温润灵动', score: '关系80' }, { nsfwOpen: true });
  assert.ok(!gFem.includes('冷幽默') && gFem.includes('私密语态'), '灵动 must not trigger 冷幽默; nsfwOpen must emit 私密语态');

  // 12D. Rolling undercurrent memory + L2 tail budget reserve + mutationsOnly gatekeeper + JSONL header strip
  eng.scanLegacyFloor(dbSp, samplePrevAi, 4);
  assert.strictEqual(dbSp.recent_undercurrents.length, 1);
  assert.ok(eng.buildL1Index(dbSp).includes('未决世界暗流线索'), 'L1 must surface rolling undercurrent hook');
  const gkFast = eng.runLocalDeterministicGatekeeper(dbSp, '', null, { mutationsOnly: true });
  assert.deepStrictEqual(gkFast.candidateDupPairs, [], 'mutationsOnly gatekeeper must skip O(E^2) dup scan');
  const rawJsonl = [
    { user_name: 'u', character_name: 'c', chat_metadata: { apoc_audit_patches: { '2': [{ op: 'UPDATE', table: 'npcs', id: 'P01', fields: { liveNote: '别名更新成功' } }] } } },
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: 'start' },
    { is_user: false, mes: '```Delta\nUPSERT | NPC | 测试员 | 男·30 | 技师 | 本部 | 关系50 | E | 站 | 短发 | 踏实 | 初始\n```' }
  ];
  const dbJl = eng.rebuildDbFromChat(rawJsonl);
  assert.strictEqual(dbJl.npcs['测试员'].note, '别名更新成功', 'rebuildDbFromChat must strip header element without +1 index shift and alias liveNote->note');

  // 12E. 4D Router time-skip & D+0 gating
  const dbRt = eng.createEmptyDb();
  dbRt.currentDate = '2019.08.06'; dbRt.currentUtc = Date.UTC(2019, 7, 6); dbRt.currentDDay = 'D-12';
  const rSkip = eng.compute4DWorldbookRouteSeed(dbRt, { userQuery: '推进10天检查水泵', prevAiMes: '' });
  assert.ok(rSkip.codes.includes('D1'), 'D-12 + 10d -> D-2 must passively wake D1');
  dbRt.currentDate = '2019.08.18'; dbRt.currentUtc = Date.UTC(2019, 7, 18); dbRt.currentDDay = 'D+0';
  const rD0 = eng.compute4DWorldbookRouteSeed(dbRt, { userQuery: '处理难民求援与离岸税筹', prevAiMes: '' });
  assert.ok(rD0.codes.includes('G1') && !rD0.codes.includes('A2'), 'D+0 must allow G1 and disallow peacetime A2');

  // 12F. Nested corner-quote dialogue regex & plain-text -> / >30%
  const dlgRxObj = card.data.extensions.regex_scripts.find(r => r.id === 'apoc-hl-dialogue-20261206');
  const timeRxObj = card.data.extensions.regex_scripts.find(r => r.id === 'apoc-hl-time-20261206');
  const parseRx = s => { const m = s.match(/^\/([\s\S]*)\/([a-z]*)$/); return new RegExp(m[1], m[2]); };
  const dlgOut = '他说：「北线（「东港一号」专列）已出发。」'.replace(parseRx(dlgRxObj.findRegex), dlgRxObj.replaceString);
  assert.strictEqual(dlgOut, '他说：<span class="hl-dlg">「北线（「东港一号」专列）已出发。」</span>', 'Nested corner quotes must stay inside one hl-dlg span');
  const timeOut = 'D-14 -> D+0 且 >30%'.replace(parseRx(timeRxObj.findRegex), timeRxObj.replaceString);
  assert.ok(timeOut.includes('<span class="hl-time">D-14</span>') && timeOut.includes('<span class="hl-time">D+0</span>'), 'Plain-text -> and >30% must not suppress highlights');

  // 12G. Pre-era @Anchor-bound node preserved across D+0
  const dbPre = eng.createEmptyDb();
  const chatPre = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: 'start' },
    { is_user: false, mes: '<div class="apoc-bar">2019.08.15｜D-3｜东岛</div>\n```Delta\nUPSERT | SITE | 东岛::主楼 | 已落成实景 | 钢混主楼\nUPSERT | NODE | 西港国际机场 | @东岛·[空域] 距东岛北约20公里 | 低危 | 跑道 | 正常\nUPSERT | NODE | 临时短租公寓 | 市区3公里 | 低危 | 公寓 | 过渡\n```' },
    { is_user: true, mes: '推进到爆发日' },
    { is_user: false, mes: '<div class="apoc-bar">2019.08.18｜D+0｜东岛</div>\n```Delta\n# 无\n```' }
  ];
  const dbPostRes = eng.rebuildDbFromChat(chatPre);
  assert.ok(Object.keys(dbPostRes.nodes).some(k => k.includes('西港国际机场')), '@Anchor-bound pre-era regional airfield must survive D+0');
  assert.ok(!Object.keys(dbPostRes.nodes).some(k => k.includes('临时短租公寓')), 'Unanchored transitional pre-era node must be pruned at D+0');

  console.log('[OK] 12. V2.3.11 5-way quality & G4 cache upgrades (Config D, NSFW dual-layer, SpeechGuide, L2, router, regex, pre-era nodes) verified');
}

// 13. V2.3.14 Protagonist Identity Lock, Anti-Repetition, Anti-Monologue, De-policed Cues, Clean HotCont Boundary & Dynamic L2
{
  const wb04c = card.data.character_book.entries.find(e => e.id === 4).content;
  const wb05c = card.data.character_book.entries.find(e => e.id === 5).content;
  const wb06c = card.data.character_book.entries.find(e => e.id === 6).content;
  const wb33c = card.data.character_book.entries.find(e => e.id === 33).content;
  assert.ok(wb06c.includes('120~260') && wb33c.includes('120~260'), 'CoT length must be unified at 120~260 (Gemini Helium/G4 native thinking) across UID 06/33');
  assert.ok(wb04c.includes('采访') && wb04c.includes('阿拉伯数字') && wb33c.includes('阿拉伯数字'), 'Literary anti-Q&A and Arabic-numeral rules must be aligned across UID 04/33');
  assert.ok(!wb04c.includes('穿插主角的追问') && !wb04c.includes('不把主角写成哑巴') && !wb33c.includes('穿插追问') && !wb33c.includes('禁`**加粗**`、阿拉伯数字'), 'Forced Q&A triggers and inverted Arabic-numeral typo must stay completely eliminated');
  assert.ok(wb05c.includes('同场列席') && wb05c.includes('本轮主角独处') && !wb05c.includes('并肩收尾杂务'), 'UID 05 must enforce 同场列席 / 本轮主角独处 and remove toxic 并肩收尾杂务 cue');
  assert.ok(wb04c.includes('复用句式') && wb33c.includes('复用句式') && wb33c.includes('固定姓名'), 'UID 04/33 must include anti-repetition & identity-lock guards');
  assert.ok(!wb04c.includes('递茶分点心') && !wb04c.includes('35%~45%') && !wb33c.includes('会后两拍'), 'Forced dialogue quota & tea-banter template must stay removed');
  assert.ok(wb33c.length <= 1650, `UID 33 @Depth 0 must stay compact (got ${wb33c.length} chars)`);

  // 13B. temperamentCue fixes: natural stoic branch + male gentle non-shy guard (no scary police wording)
  const gStoic = eng.buildNpcSpeechGuide({ name: '顾城', genderAge: '男·42', heritage: '华裔', role: '总工程师', personality: '沉稳严谨寡言', score: '关系65' });
  assert.ok(gStoic.includes('沉稳克制') && !gStoic.includes('话痨'), 'Stoic character must use positive restrained branch');
  const gMaleGentle = eng.buildNpcSpeechGuide({ name: '陈明', genderAge: '男·48', heritage: '华裔', role: '首席医师', personality: '温润温和', score: '关系80' });
  assert.ok(!gMaleGentle.includes('微羞') && gMaleGentle.includes('温和从容'), 'Gentle male NPC must NEVER get 微羞 cue');
  const gFemGentle = eng.buildNpcSpeechGuide({ name: '林晚', genderAge: '女·27', heritage: '华裔', role: '建筑师', personality: '温婉温和', score: '关系75' });
  assert.ok(gFemGentle.includes('自然柔和'), 'High-rel adult female gentle NPC should get warm cue');

  // 13C. Protagonist Identity Lock: extracts from F1, auto-computes age across years, ignores ST username / hallucinated drift
  const idChat = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】\n开局时间锚点：2017年10月21日\n【主角（你）】\n地点：北美\n陆青山，20岁，男\n身份：学生' },
    { is_user: false, mes: '<div class="apoc-bar">◆ 2020.03.15 · D+210</div>\n<details class="apoc-self"><summary>s</summary>\n- **身份与落脚**：user123（陆先生）｜男·成年｜联邦总长｜东岛主楼\n</details>\n```Delta\nUPSERT | SITE | 东岛::主楼 | 已落成 | 主楼\n```\n<div class="apoc-act">```1\n1\n```</div>' }
  ];
  const dbIdLock = eng.rebuildDbFromChat(idChat);
  const lockStr = eng.formatPlayerIdentityLock(dbIdLock);
  assert.ok(lockStr.includes('陆青山｜男·22岁') && !lockStr.includes('user123') && lockStr.includes('联邦总长'), `Identity lock must keep canonical name + computed age 22 (got: ${lockStr})`);
  const l1IdLock = eng.buildL1Index(dbIdLock);
  assert.ok(l1IdLock.includes('固定身份=陆青山｜男·22岁'), 'L1 must inject protagonist canonical identity lock');

  // 13D. apoc-npcs parser ignores 同场列席 summary + HotCont 3-card cap, boundary-clean clipping & time-skip collapse
  const crowdPrevAi = [
    '<div class="apoc-bar">2020.01.01 12:00｜D+136｜青岩岛</div>',
    '<details class="apoc-npcs"><summary>n</summary>',
    '- **甲一**（女·28｜华裔｜主官｜D）\n  - **外貌与姿态**：站在地图桌前\n  - **独立内心**：「甲一的私密心事」',
    '- **乙二**（男·35｜欧裔｜队长｜D）\n  - **外貌与姿态**：擦拭望远镜\n  - **独立内心**：「乙二的私密心事」',
    '- **丙三**（女·30｜日裔｜医师｜E）\n  - **外貌与姿态**：核对药箱\n  - **独立内心**：「丙三的私密心事」',
    '- **丁四**（男·40｜美裔｜机长｜D）\n  - **外貌与姿态**：检查航图\n  - **独立内心**：「丁四的私密心事」',
    '- **同场列席**（5人）：戊五(记录)、己六(警卫)',
    '- **同场列席**：庚七(值班)',
    '</details>',
    '<details class="apoc-news"><summary>news</summary>\n- **实时通讯**：港口值班室：「航道清空」\n</details>'
  ].join('\n');
  const dbP = eng.createEmptyDb();
  eng.scanLegacyFloor(dbP, crowdPrevAi, 2);
  assert.ok(!dbP.npcs['同场列席'], 'Parser must never create phantom NPC from 同场列席');
  const coSet = eng.extractCoPresentNpcNames(crowdPrevAi);
  assert.ok(!coSet.has('同场列席') && coSet.size === 4, `extractCoPresentNpcNames must ignore 同场列席 and cap at 4 (got ${coSet.size})`);

  const hotPrior = eng.buildPrevTurnHotContinuity(crowdPrevAi, { isTimeSkip: false, resolvedQuery: '去找丁四检查航图', identityLock: lockStr });
  assert.ok(hotPrior.includes('陆青山｜男·22岁'), 'HotCont must carry protagonist identityLock');
  assert.ok(hotPrior.includes('丁四（姿态:检查航图｜未出口心绪:「丁四的私密心事」'), 'HotCont must prioritize resolvedQuery-named NPC into top 3 and label 未出口心绪');
  assert.ok(hotPrior.includes('上轮其余同场(非必续演)：丙三') && !hotPrior.includes('丙三的私密心事'), 'HotCont must cap full pose+inner cards at 3');
  assert.ok(hotPrior.includes('无新触发勿强行回拨'), 'HotCont must guard against forced callback on closed comms');
  const hotSkip = eng.buildPrevTurnHotContinuity(crowdPrevAi, { isTimeSkip: true, resolvedQuery: '推进七天' });
  assert.ok(hotSkip.includes('跨期已散场') && !hotSkip.includes('私密心事'), 'Time-skip HotCont must collapse stale pose and inner thoughts');

  // 13E. Dynamic L2 NPC scaling (regular <= 7 vs large gathering > 7) & anti-snowball ranking
  const dbL2 = eng.createEmptyDb();
  const deltaLines = [];
  for (let i = 1; i <= 15; i++) {
    deltaLines.push(`UPSERT | NPC | 成员${String(i).padStart(2, '0')} | 男·30 | 部门主管 | 主基地 | 关系60·信任70 | E | 主楼 | 制服 | 沉稳 | 推进基地方案人员`);
  }
  eng.applyDeltaBlock(dbL2, deltaLines.join('\n'), 2);
  const prevWith1 = '<details class="apoc-npcs"><summary>n</summary>\n- **成员01**（男·30｜华裔｜主管｜E）\n</details>';
  const pReg = eng.retrieveAndAssemblePrompt(dbL2, { userQuery: '单独找成员15核对发电机接线', prevAiMes: prevWith1, recentContext: '成员01在场' });
  const regNpcMatches = pReg.match(/  - \[人物\]/g) || [];
  assert.ok(regNpcMatches.length <= 7, `Regular turn must cap L2 NPCs <= 7 (got ${regNpcMatches.length})`);
  assert.ok(pReg.includes('【被动查表·非出场令】'), 'L2 NPC header must declare passive reference boundary');
  const l2NpcSlice = pReg.slice(pReg.indexOf('▸ 本轮备查人物详档'));
  assert.ok(l2NpcSlice.indexOf('成员15') < l2NpcSlice.indexOf('成员01'), 'Newly named user target (+30) must outrank leftover co-present NPC (+14+12) in L2');

  const pBig = eng.retrieveAndAssemblePrompt(dbL2, { userQuery: '召集各部门主管全员联席大会讨论基地方案人员部署', prevAiMes: prevWith1 });
  const bigNpcMatches = pBig.match(/  - \[人物\]/g) || [];
  assert.ok(bigNpcMatches.length > 7 && bigNpcMatches.length <= 12, `Large gathering query must scale L2 NPCs up to 8..12 (got ${bigNpcMatches.length})`);

  console.log('[OK] 13. V2.3.14 identity lock, anti-repetition, anti-monologue, de-policed cues, clean HotCont & dynamic L2 scaling verified');
}

// 14. V2.3.15 Deep Code-Level Root Fixes (5/6 Action Cooldown + Stale 1~3 Pitch Guard, SpeechGuide Un-homogenization & Role Fix, L2 Prop Stripping + Stale Note Age, Universal Repetition Detector & Tail Scene Context)
{
  // 14A. Action-card history capture (survives strip-old-panels), 5/6 cooldown + same-base rotation, stale 1~3 detection
  const dbAct = eng.createEmptyDb();
  const actChat = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '开局' },
    {
      is_user: false,
      mes: [
        '<div class="apoc-bar">◆ 2020.03.10 · D+205 ｜ ▸ 青湾岛·主楼</div>',
        '```Delta',
        'UPSERT | SITE | 青湾岛::主楼 | 已落成 | 主建筑',
        'UPSERT | NPC | 沈清 | 女·30岁·华裔 | 行政总长 | 青湾岛 | 关系95·信任95 | E | 青湾岛行政楼 | 灰套裙，胸袋别绿色钢笔 | 沉稳干练；语速舒缓利落、措辞精准体面 | 核对完物资清单',
        'UPSERT | NPC | 林月 | 女·24岁·华裔 | 银行主管 | 青湾岛 | 关系92·信任92 | E | 青湾岛银行 | 白衬衫，怀抱核账平板 | 明快干练；清亮轻快且直击要害 | 完成对账',
        'UPSERT | NPC | 艾琳 | 女·38岁·欧裔 | 司法与警务部总长 | 青湾岛 | 关系88·信任90 | D | 青湾岛司法楼 | 深蓝西装，手执意式浓缩瓷杯 | 爽朗果决；语句干脆完整、结论先行 | 起草新规',
        'UPSERT | NPC | 藤原雪 | 女·28岁·日裔 | 花坊主理人 | 青湾岛 | 关系90·信任88 | E | 青湾岛花坊 | 素雅开衫 | 温婉细致；日系含蓄清雅语调 | 打理温室',
        'UPSERT | NPC | 海伦娜 | 女·40岁·北欧 | 生物研究站首席 | 青湾岛 | 关系82·信任86 | E | 青湾岛研究站 | 亚麻衬衫，手持咖啡保温杯 | 理性清冷；北欧平实精准语感 | 测序采样',
        'UPSERT | NPC | 亨德里克 | 男·48岁·欧裔 | 农林牧渔与生态部总长 | 青湾岛 | 关系65·信任75 | E | 青湾岛农场 | 粗纺外套 | 务实沉稳；欧陆平实笃定语感 | 核验春耕',
        'UPSERT | NPC | 吕克 | 男·44岁·法裔 | 警务局局长 | 青湾岛 | 关系68·信任80 | D | 青湾岛警局 | 藏蓝制服 | 沉稳幽默；双语精英从容明快语感 | 巡查港区',
        '```',
        '<div class="apoc-act">',
        '```1\n去北码头查验干船坞蒸汽机车锅炉焊接与试压进度。\n```',
        '```2\n赴东区核查电网变压器负载。\n```',
        '```3\n回地下工坊启用母机与高熵原锭升级特种防空组件。\n```',
        '```4\n推进两天等待货轮靠泊。\n```',
        '```5\n傍晚在青湾岛花苑接沈清散步放松。\n```',
        '```6\n夜里陪艾琳在海崖露台小酌彻夜缠绵。\n```',
        '</div>'
      ].join('\n')
    },
    { is_user: true, mes: '2' },
    {
      is_user: false,
      mes: [
        '<div class="apoc-bar">◆ 2020.03.11 · D+206 ｜ ▸ 青湾岛·主楼</div>',
        '```Delta',
        '# 无',
        '```',
        '<div class="apoc-act">',
        '```1\n去北码头查验干船坞蒸汽机车锅炉试压并调配千斤顶。\n```',
        '```2\n赴西湾检查医疗站冷链库。\n```',
        '```3\n独返地下工坊启用母机与高熵原锭预研防空组件。\n```',
        '```4\n推进五天至出征前夜。\n```',
        '```5\n傍晚陪林月在海滨步道散步吹风。\n```',
        '```6\n入夜同沈清共厨晚餐后回主卧温存。\n```',
        '</div>'
      ].join('\n')
    }
  ];
  const dbActRebuilt = eng.rebuildDbFromChat(actChat);
  assert.strictEqual(dbActRebuilt.recent_act_history.length, 2, 'recent_act_history must record last 2 AI turns apoc-act');
  const guardLines = eng.buildActionCardCooldownGuard(dbActRebuilt, { curLocText: '青湾岛·主楼', selectedNums: ['2'] });
  const guardJoined = guardLines.join('\n');
  assert.ok(guardJoined.includes('行动卡5/6冷却锁') && guardJoined.includes('沈清') && guardJoined.includes('艾琳') && guardJoined.includes('林月'), `Cooldown must lock last 2 turns 5/6 targets (got: ${guardJoined})`);
  assert.ok(guardJoined.includes('藤原雪') && guardJoined.includes('海伦娜'), `Rotation guard must surface same-base non-cooling candidates (got: ${guardJoined})`);
  assert.ok(guardJoined.includes('1号') && guardJoined.includes('3号') && /\[已连2轮未选·[本下]轮必撤换!?\]/.test(guardJoined) && !guardJoined.includes('2号'), `Stale 1~3 pitch detector must flag repeated unchosen cards 1 & 3 and exclude chosen card 2 (got: ${guardJoined})`);
  // Small early-game roster fallback (0 non-cooling candidates)
  const dbTiny = eng.createEmptyDb();
  eng.applyDeltaBlock(dbTiny, 'UPSERT | NPC | 沈清 | 女·30岁·华裔 | 行政 | 青湾岛 | 关系80 | E | 青湾岛 | 套裙 | 沉稳 | 在岗', 2);
  dbTiny.recent_act_history = [{ floor: 2, cards13: [], targets56: ['沈清'] }];
  const tinyGuard = eng.buildActionCardCooldownGuard(dbTiny, { curLocText: '青湾岛' }).join('\n');
  assert.ok(/行动卡5\/6(?:防复读|专一伴侣场景轮换锁)/.test(tinyGuard) && tinyGuard.includes('独处休整'), `Small roster fallback must guide graceful rotation/solo card (got: ${tinyGuard})`);

  // 14B. SpeechGuide: Cabinet/Bureau executives get 专业精英口吻 (NOT 一线骨干口吻), bespoke voice leads first with slimmed non-redundant cues
  const gAileen = eng.buildNpcSpeechGuide(dbActRebuilt.npcs['艾琳']);
  const gHendrik = eng.buildNpcSpeechGuide(dbActRebuilt.npcs['亨德里克']);
  const gLuc = eng.buildNpcSpeechGuide(dbActRebuilt.npcs['吕克']);
  assert.ok(gAileen.includes('专业精英口吻') && !gAileen.includes('一线骨干口吻'), `Judicial minister must use 专业精英口吻 (got: ${gAileen})`);
  assert.ok(gHendrik.includes('专业精英口吻') && !gHendrik.includes('一线骨干口吻'), `Agriculture minister must use 专业精英口吻 (got: ${gHendrik})`);
  assert.ok(gLuc.includes('专业精英口吻') && !gLuc.includes('一线骨干口吻'), `Police bureau chief must use 专业精英口吻 (got: ${gLuc})`);
  assert.ok(gAileen.startsWith('语句干脆完整') && !gAileen.includes('禁PPT黑话'), `Rich explicitVoice must lead FIRST with slim register tag (got: ${gAileen})`);
  assert.ok(gHendrik.startsWith('欧陆平实笃定语感') && !gHendrik.includes('德系/北欧理性平实') && !gHendrik.includes('禁PPT黑话'), `Rich explicitVoice must lead FIRST and omit redundant culture/parenthetical boilerplate (got: ${gHendrik})`);

  // 14C. L2 ephemeral prop stripping (non-destructive to DB!) + >30-day stale note relabeling
  assert.strictEqual(eng.stripEphemeralLookPropsForL2('浅灰套裙，乌黑长发低挽，胸袋别翠绿钢笔'), '浅灰套裙，乌黑长发低挽');
  assert.strictEqual(eng.stripEphemeralLookPropsForL2('深灰外套，左手稳按黄铜怀表，眼神冷峻'), '深灰外套，眼神冷峻');
  assert.strictEqual(eng.stripEphemeralLookPropsForL2('粗纺衬衫胸袋习惯性别着不锈钢游标卡尺，戴老花镜'), '粗纺衬衫，戴老花镜');
  assert.strictEqual(eng.stripEphemeralLookPropsForL2('防弹背心，嚼无糖薄荷润喉糖'), '防弹背心');
  assert.ok(dbActRebuilt.npcs['沈清'].look.includes('胸袋别绿色钢笔'), 'Stored DB look must remain untouched for [VAULT]');
  dbActRebuilt.npcs['林月'].updatedDate = '2019.10.03';
  const l2Prompt = eng.retrieveAndAssemblePrompt(dbActRebuilt, { userQuery: '找沈清和林月谈一下工作', prevAiMes: actChat[4].mes });
  assert.ok(l2Prompt.includes('体貌基线(衣着与随身物随季节场合变化)') && !l2Prompt.includes('胸袋别绿色钢笔') && !l2Prompt.includes('怀抱核账平板'), 'L2 fmtNpc must strip ephemeral held props without mutating DB');
  assert.ok(l2Prompt.includes('过往档案(2019.10.03·仅供参考，勿作今日突发新闻)：完成对账'), 'L2 fmtNpc must label >30-day-old NPC note as 过往档案');
  assert.ok(l2Prompt.includes('近况：核对完物资清单'), 'L2 fmtNpc must keep fresh NPC note labeled 近况');

  // 14D. Universal real-time repetition detector (zero hardcoded strings, ignores DB proper nouns, injects into HotCont)
  const makeRepFloor = (dayN, topic) => [
    '<details class="apoc-cot"><summary>c</summary>内部推演</details>',
    `从月初至月中，海风拂过港湾，平稳跨过整整${dayN}个日夜。每逢子夜零点准时跨过，只需意识在识海深处轻轻一触，那枚淡金色日历印记便将无声馈赠稳妥沉入时间静止的虚空。`,
    `今日你在青湾岛主楼与沈清讨论了${topic}，过程顺畅自然，众人各司其职，记录完整归档。`,
    '下午三点十五分，太平洋标准时间。室外气温停在舒适的八摄氏度，阳光斜斜洒满石阶。',
    '---',
    '<div class="apoc-bar">◆ 2020.03.11 ｜ ▸ 青湾岛·主楼</div>'
  ].join('\n');
  const repMsgs = [makeRepFloor('十一', '发电站检修'), makeRepFloor('十六', '港口货轮调度')];
  const detectedReps = eng.detectRecentProseRepetitions(repMsgs, dbActRebuilt);
  assert.ok(detectedReps.length >= 3, `Repetition detector must catch repeated openings/closings across 2+ turns (got: ${JSON.stringify(detectedReps)})`);
  assert.ok(detectedReps.some(p => p.includes('识海深处轻轻一触') || p.includes('淡金色日历印记') || p.includes('无声馈赠稳妥沉入')), `Must detect repeated check-in cliché (got: ${JSON.stringify(detectedReps)})`);
  assert.ok(!detectedReps.some(p => p === '青湾岛主楼' || p === '青湾岛'), `Must not flag known DB place names (got: ${JSON.stringify(detectedReps)})`);
  const repPrompt = eng.retrieveAndAssemblePrompt(dbActRebuilt, { userQuery: '巡查码头', prevAiMes: actChat[4].mes, recentAiMsgs: repMsgs });
  assert.ok(repPrompt.includes('近5轮高频复用句式自动检出（本轮必须换新描写，严禁照搬）'), 'HotCont must surface detected prose repetitions automatically');

  // 14E. extractPureProseFromAiFloor strips CoT, panels & footer cleanly so fallback recentContext reads ending scene (not head)
  const longFloor = '<details class="apoc-cot"><summary>c</summary>CoT内容</details>\n' + '开篇跨期摘要文字。'.repeat(220) + '\n最终你抵达西区灯塔并会见轮机长老周。\n---\n<div class="apoc-bar">bar</div>';
  const pureTail = eng.extractPureProseFromAiFloor(longFloor);
  assert.ok(!pureTail.includes('CoT内容') && !pureTail.includes('apoc-bar') && pureTail.endsWith('最终你抵达西区灯塔并会见轮机长老周。'), 'extractPureProseFromAiFloor must preserve exact ending scene cleanly');

  console.log('[OK] 14. V2.3.15 code-level root fixes (action cooldown & stale 1~3 guard, SpeechGuide un-homogenization & role fix, L2 prop stripping & stale note age, universal repetition detector & tail context) verified');
}

// 15. V2.3.16 Narrative-First Anti-Q&A Cure, Military Officer SpeechGuide Fix, Slim Non-Cloned Voice Anchors & Compulsive Prop-Tic Stripper
{
  // 15A. Military directors/advisors get 军官口吻 (NOT 专业精英口吻), and bespoke voices drop cloned 42-char corporate parentheticals
  const gMil1 = eng.buildNpcSpeechGuide({ name: '卡勒姆', genderAge: '男·40', heritage: '英国', role: '联邦陆域防务与战术实训总监', personality: '冷峻干练、日常习惯嚼无糖薄荷润喉糖提神', voice: '前皇家海军陆战队少校克制干练语感', score: '关系70' });
  const gMil2 = eng.buildNpcSpeechGuide({ name: '亚历山大', genderAge: '男·55', heritage: '美裔', role: '联邦国防与三军联合总参谋部总顾问', personality: '目光锐利、戒烟后习惯含一片薄荷干叶提神', voice: '美式高级将领沉雄干脆现代中文语感', score: '关系80' });
  const gMil3 = eng.buildNpcSpeechGuide({ name: '霍华德', genderAge: '男·48', heritage: '英裔', role: '海上防务与远洋护航部总监', personality: '沉稳', voice: '标准英式严谨从容语感', score: '关系75' });
  assert.ok(gMil1.includes('军官口吻') && !gMil1.includes('专业精英口吻'), `Defense director must get 军官口吻 (got: ${gMil1})`);
  assert.ok(gMil2.includes('军官口吻') && !gMil2.includes('专业精英口吻') && !gMil2.includes('西式低语境'), `General with 美式 voice must get 军官口吻 without redundant 西式低语境 boilerplate (got: ${gMil2})`);
  assert.ok(gMil3.includes('军官口吻') && !gMil3.includes('不背冗长括号清单'), `Rich bespoke voice should use slim register tag without cloned parenthetical lecture (got: ${gMil3})`);

  // 15B. Compulsive prop-tic stripper cleans L2 personality/voice non-destructively (keeps DB intact!)
  assert.strictEqual(eng.stripCompulsivePropTicsForL2('冷峻干练、言简意赅、日常习惯嚼无糖薄荷润喉糖提神'), '冷峻干练、言简意赅');
  assert.strictEqual(eng.stripCompulsivePropTicsForL2('目光锐利、戒烟后习惯含一片薄荷干叶提神、酷爱战史'), '目光锐利、酷爱战史');
  assert.strictEqual(eng.stripCompulsivePropTicsForL2('语速明快干脆、每日必喝加肉桂冰美式'), '语速明快干脆');
  assert.strictEqual(eng.stripCompulsivePropTicsForL2('温和有礼、逻辑严谨'), '温和有礼、逻辑严谨');

  const dbTic = eng.createEmptyDb();
  eng.applyDeltaBlock(dbTic, [
    'UPSERT | SITE | 青湾岛::码头 | 已落成 | 码头',
    'UPSERT | NPC | 卡勒姆 | 男·40·英裔 | 联邦陆域防务与战术实训总监 | 防务部 | 关系70·信任90 | D | 码头 | 防弹背心，嚼薄荷糖 | 冷峻干练、日常习惯嚼无糖薄荷润喉糖提神；前皇家海军陆战队少校克制干练语感 | 在岗'
  ].join('\n'), 2);
  assert.ok(dbTic.npcs['卡勒姆'].personality.includes('薄荷润喉糖'), 'Stored DB personality must remain intact for [VAULT]');
  const pTic = eng.retrieveAndAssemblePrompt(dbTic, { userQuery: '去码头见卡勒姆' });
  assert.ok(!pTic.includes('薄荷润喉糖') && !pTic.includes('嚼薄荷糖'), 'L2 must strip both look prop and compulsive personality tic');
  assert.ok(pTic.includes('【被动查表·非出场令】') && !pTic.includes('写活有来有回的自然口语交谈'), 'L2 NPC header must enforce passive lookup without forced banter cue');

  console.log('[OK] 15. V2.3.16 narrative-first anti-Q&A cure, military SpeechGuide fix, slim voice anchors & compulsive prop-tic stripper verified');
}

console.log('ALL V2.3.16 AUDIT FIX TESTS PASSED 100%!');
