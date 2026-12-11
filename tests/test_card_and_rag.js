const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const cardPath = path.join(__dirname, '..', 'release', '末日大世界_正式版_V1.0.json');
const cssPath = path.join(__dirname, '..', 'release', 'fold8-unified-theme-正式版_V1.0.css');

const card = JSON.parse(fs.readFileSync(cardPath, 'utf8'));
const css = fs.readFileSync(cssPath, 'utf8');

if (card.spec !== 'chara_card_v3' || card.data.character_version !== '正式版 V1.0') {
  throw new Error('Bad card spec/version: ' + card.data.character_version);
}

// 1. Opener HTML/JS & Blind-Mode Purity
const opener = card.data.first_mes;
const m = opener.match(/<script>([\s\S]*?)<\/script>/);
if (!m) throw new Error('No <script> in opener');
const js = m[1];
const html = opener.slice(0, m.index);
new Function(js);
const fidsMatch = js.match(/const FIELD_IDS = \[([^\]]+)\]/);
const fieldIds = fidsMatch[1].match(/'([^']+)'/g).map(s => s.slice(1, -1));
assert.strictEqual(fieldIds.length, 25, 'Expected 25 FIELD_IDS');
for (const id of fieldIds) {
  if (!html.includes(`id="${id}"`)) throw new Error('Missing DOM id: ' + id);
}
const openerSandbox = {
  Date, Math, Set, Array, Object, String, Number, parseInt, isNaN,
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  navigator: {}, window: {},
  document: {
    body: { classList: { toggle: () => {}, contains: () => false } },
    querySelectorAll: () => [],
    getElementById: (id) => ({
      value: id === 'rebirthMode' ? 'blind' : (id === 'customOffsetDays' ? '-30' : ''),
      textContent: '', innerHTML: '', options: [], classList: { add: () => {}, remove: () => {} }
    })
  }
};
vm.runInNewContext(js, openerSandbox);
for (const d of [-1095, -730, -365, -181, -30, -14, -3]) {
  const blindInfo = openerSandbox.computeTimelineInfo(d, true);
  if (/(?:筹备期|火速|资金变现|据点封口|先知者|三班倒赶工)/.test(blindInfo.phase + blindInfo.worldState + blindInfo.macroData)) {
    throw new Error(`Opener blind-mode leaked prep/spoiler tone at D${d}`);
  }
}
assert.ok(openerSandbox.getRegionHint('美国·西雅图').includes('WEA') && openerSandbox.getRegionHint('日本·东京').includes('J-Alert'));
console.log('[OK] 1. Official V1.0 Opener HTML/JS verified (25 FIELD_IDS + blind-mode zero-spoiler purity + global alert hints)');

// 2. Neutrality, Mental Silent Check-in Rule & Zero Emoji Anchor Audit
const entries = card.data.character_book.entries;
assert.strictEqual(entries.length, 19, 'Expected 19 Worldbook entries');
const embeddedScripts = card.data.extensions?.tavern_helper?.scripts || [];
assert.strictEqual(embeddedScripts.length, 1, 'Expected 1 embedded TavernHelper script');
const embeddedEngineCode = embeddedScripts[0].content;

const forbiddenSaveBiasWords = [
  '贾维斯', '冷杉岩岛', '海狸湾', '极光币', '极光通', '极光点数', '五军', '弓道社'
];
for (const b of [
  { name: 'description', text: card.data.description },
  { name: 'personality', text: card.data.personality },
  { name: 'scenario', text: card.data.scenario },
  ...entries.filter(e => e.enabled && e.constant).map(e => ({ name: '#' + e.id, text: e.content }))
]) {
  for (const kw of forbiddenSaveBiasWords) {
    if (b.text.includes(kw)) throw new Error(`CONST bias leak in ${b.name}: ${kw}`);
  }
}
const regexBlob = JSON.stringify(card.data.extensions.regex_scripts || []);
for (const kw of forbiddenSaveBiasWords) {
  if (embeddedEngineCode.includes(kw)) throw new Error(`Engine save-bias leak: ${kw}`);
  if (regexBlob.includes(kw)) throw new Error(`Regex save-bias leak: ${kw}`);
}
for (const e of entries.filter(x => x.enabled)) {
  if (e.content.includes('⚓')) throw new Error(`Found ⚓ in #${e.id}`);
}
assert.ok(entries.find(e => e.id === 17).content.includes('纯意识瞬时静默操作'), 'Missing silent mental check-in decoupling rule in #17');
console.log('[OK] 2. 100% Universal blank-canvas neutrality & silent mental check-in rule verified');

// 3. Multi-Card ("1 3 6" vs "1 2 3 4") & On-Demand Module Isolation
const compileSTRegex = (str) => {
  const rm = str.match(/^\/([\s\S]+)\/([gimsuy]*)$/);
  if (!rm) throw new Error('Bad regex: ' + str);
  return new RegExp(rm[1], rm[2]);
};
const modules = entries.filter(e => e.enabled && !e.constant).map(e => ({
  tag: e.comment.match(/【按需([A-J])】/)?.[1] || '?',
  re: compileSTRegex(e.keys[0])
}));
const scenarios = [
  { name: '单选6触发I', text: '6', hit: ['I'], miss: ['A','B','C','D','E','F','G','H','J'] },
  { name: '多卡组合"1 3 6"触发I', text: '1 3 6', hit: ['I'], miss: ['A','B','C','D','E','F','G','H','J'] },
  { name: '多卡组合"1 2 3 4"绝不误触I', text: '1 2 3 4', hit: [], miss: ['I'] },
  { name: '含蓄留宿共浴触发I', text: '忙完邀请她今晚留宿共浴', hit: ['I'], miss: ['A','B','C','D','E','F','G','H','J'] },
  { name: '东京J-Alert零元逃生触发D', text: '手机响起J-Alert蜂鸣弹窗，我拿着撬棍逃向宠物医院和五金店', hit: ['D'], miss: ['A','B','C','G','H','I','J'] }
];
for (const sc of scenarios) {
  const hits = modules.filter(mod => mod.re.test(sc.text)).map(mod => mod.tag);
  if (sc.hit.some(t => !hits.includes(t)) || sc.miss.some(t => hits.includes(t))) {
    throw new Error(`Module test failed [${sc.name}]: hits=${hits}`);
  }
}
console.log('[OK] 3. Multi-card ("1 3 6" vs "1 2 3 4") & A~J on-demand module isolation passed 100%');

// 4. CSS Balance & Tactical Fold 8 Selectors
const ob = (css.match(/\{/g) || []).length, cb = (css.match(/\}/g) || []).length;
assert.strictEqual(ob, cb, `CSS braces unbalanced: ${ob}/${cb}`);
assert.ok(css.includes("content: 'BASE'") && css.includes("content: 'AI'") && css.includes('.apoc-act-selected') && css.includes('.apoc-b-sec-map'));
console.log(`[OK] 4. CSS V1.0 balanced (${ob}/${cb} braces, ${Buffer.byteLength(css, 'utf8')} bytes) with [BASE], [VAULT], and [AI] styles`);

// 5. Cross-Archetype [BASE]/[VAULT] Universality, RECLASS, 8th-Table NODE & 7-Part NSFW Sub-Vault
const sandbox = { module: { exports: {} }, console };
vm.runInNewContext(embeddedEngineCode, sandbox);
const eng = sandbox.module.exports;

const dbSolo = eng.createEmptyDb();
eng.applyDeltaBlock(dbSolo, [
  'UPSERT | NPC | 佐藤美咲 | 女·24岁·日裔 | 便利店夜班店员 | 无 | 关系32·信任35(邻里互助) | E | 203室隔壁阳台 | 扎马尾穿深蓝工装围裙 | 谨慎怕生但守信 | 递来半箱饮用水',
  'UPSERT | EQUIP_MIL | 消防太平斧 | 单兵军火与战术装备 | 1把 | 楼道消防箱取用，刃口完好 | 随身携行',
  'UPSERT | EQUIP_CIV | 便携重力净水袋 | 科研医疗与民生设施 | 2个 | 0.1微米中空纤维滤芯 | 203室厨房水池旁',
  'UPSERT | SITE | 高田马场单身公寓203室::玄关与居室 | 已落成实景 | 22平米单间，防盗链已挂锁，浴缸蓄水160升',
  'UPSERT | SITE | 高田马场单身公寓203室::门框防撞木方斜撑 | 在建进度 | 已拆下旧书架实木板，预计还需40分钟拧紧膨胀螺丝（60%）',
  'UPSERT | NODE | 明治通十字街口药妆店 | 东北180m | 待搜刮·卷帘门半落 | 一楼货架尚有退烧抗生素与瓶装水，门前游荡感染体4具'
].join('\n'), 1);
const soloSnap = eng.extractLiveSituationSnapshot('<details class="apoc-site"><summary>当前落脚点与工程进度</summary>\n- **当前所在空间实景**：高田马场203室反锁静默中，饮水够撑9天\n</details>');
const soloHtml = eng.buildBaseOverviewHtmlCore(dbSolo, { showFullHardware: true, latestSnapshot: soloSnap });
assert.ok(
  soloHtml.includes('全局态势与周边棋盘（实景 1 · 在建 1 · 周边 1）') &&
  soloHtml.includes('已探明周边环境与外部节点棋盘（共 1 处') &&
  soloHtml.includes('明治通十字街口药妆店') &&
  soloHtml.includes('消防太平斧 × 1把') &&
  soloHtml.includes('佐藤美咲')
);
const vaultNodesHtml = eng.buildVaultHtmlCore(dbSolo, 'nodes', '');
assert.ok(vaultNodesHtml.includes('周边节点') && vaultNodesHtml.includes('明治通十字街口药妆店'));

const dbNomad = eng.createEmptyDb();
eng.applyDeltaBlock(dbNomad, [
  'UPSERT | NPC | 陈默 | 男·36岁·华裔 | 退役机修师 | 车队同伴 | 关系55·信任68 | D | 房车驾驶位 | 寸头油污夹克 | 沉默寡言手艺扎实 | 检查柴油滤芯',
  'UPSERT | EQUIP_CIV | 二手依维柯改装房车 | 民用交通与工程载具 | 1辆 | 车顶400W光伏+200L清水箱 | G318省道林区岔口',
  'UPSERT | EQUIP_CIV | 长城风骏双排皮卡 | 民用交通与工程载具 | 1辆 | 柴油四驱工具车 | 车队前导',
  'RECLASS | EQUIP | 长城风骏双排皮卡 | 1辆 | 防撞钢梁侦察皮卡 | 陆铁装甲与特种战车 | 加焊槽钢撞角与车载短波台 | 车队前导开路'
].join('\n'), 2);
assert.ok(!Object.keys(dbNomad.equips_civ).some(k => k.includes('皮卡')));
assert.ok(Object.keys(dbNomad.equips_mil).includes('防撞钢梁侦察皮卡'));

const dbNsfw = eng.createEmptyDb();
eng.applyDeltaBlock(dbNsfw, [
  'UPSERT | NPC | 沈知微 | 女·28岁 | 外科主治医师 | 避难诊所 | 关系76·信任82(未挑明暧昧) | E | 诊所二楼值班室 | 白大褂内搭浅灰针织衫 | 冷静克制外冷内热 | 夜班值守',
  'NSFW | NPC | 沈知微 | 淡粉薄唇温软微凉 | 34D挺拔水滴形双峰 | 浅樱粉色小巧乳晕 | 纤细蜂腰配挺翘臀线 | 整洁粉嫩敏感易颤 | 温热紧致层层吸附 | 清淡栀子体香混冷冽消毒水 | 已发生深度亲密(未确立伴侣名分) | 耳后锁骨最敏感，偏爱侧入相拥'
].join('\n'), 3);
const nsfwPrompt = eng.retrieveAndAssemblePrompt(dbNsfw, { userQuery: '6' });
for (const part of ['唇舌与颈锁：', '胸乳轮廓：', '乳首与乳晕：', '腰腹与臀腿：', '外阴与花核：', '幽径与蜜液：', '体香与微态：', '亲密进展与名分锁：', '敏感带与体位癖好：']) {
  assert.ok(nsfwPrompt.includes(part), 'Missing NSFW granular part: ' + part);
}
const sfwPrompt = eng.retrieveAndAssemblePrompt(dbNsfw, { userQuery: '清点诊所抗生素库存' });
assert.ok(!sfwPrompt.includes('胸乳轮廓') && !sfwPrompt.includes('幽径与蜜液'), 'SFW turn must completely isolate NSFW sub-vault');
console.log('[OK] 5. Cross-Archetype [BASE]/[VAULT], RECLASS, 8th-Table NODE & 7-Part NSFW Sub-Vault verified 100%');

// 6. Stepped Implicit Cache Window (45~60 Rounds + Pinned Floor 1 Survival Dossier + 15-Round Prefix Identity)
for (const selEntry of entries.filter(e => e.enabled && !e.constant)) {
  assert.strictEqual(selEntry.extensions.position, 4);
  assert.strictEqual(selEntry.extensions.depth, 2);
}
function buildMockApiChat(maxFloor) {
  const arr = [
    { role: 'system', content: 'STATIC_SYSTEM_AND_CONST_WB' },
    { role: 'assistant', content: 'FLOOR_0_OPENER_READY' },
    { role: 'user', content: 'FLOOR_1_ORIGINAL_SURVIVAL_DOSSIER' }
  ];
  for (let f = 2; f <= maxFloor; f++) {
    arr.push({ role: f % 2 === 0 ? 'assistant' : 'user', content: `FLOOR_${f}_PROSE_${'字'.repeat(1200)}` });
  }
  const lastUser = arr.pop();
  arr.push({ role: 'system', content: 'DEPTH_2_SELECTIVE_MODULE' });
  arr.push({ role: 'system', content: 'DEPTH_1_DYNAMIC_RAG' });
  arr.push({ role: 'system', content: 'DEPTH_0_FINAL_CHECK' });
  arr.push(lastUser);
  return arr;
}
const chatAt213 = buildMockApiChat(213);
const res213 = eng.applySteppedCacheWindowToApiChat(chatAt213);
assert.ok(res213.trimmed && chatAt213[2].content === 'FLOOR_1_ORIGINAL_SURVIVAL_DOSSIER');
assert.strictEqual(chatAt213[3].content.slice(0, 15), 'FLOOR_122_PROSE');
for (let mf = 215; mf <= 241; mf += 2) {
  const nextChat = buildMockApiChat(mf);
  const r = eng.applySteppedCacheWindowToApiChat(nextChat);
  assert.strictEqual(nextChat[3].content.slice(0, 15), 'FLOOR_122_PROSE');
  assert.ok(r.keptConvMsgs >= 90 && r.keptConvMsgs <= 120);
}
const chatAt243 = buildMockApiChat(243);
eng.applySteppedCacheWindowToApiChat(chatAt243);
assert.strictEqual(chatAt243[3].content.slice(0, 15), 'FLOOR_152_PROSE');
console.log('[OK] 6. Stepped Implicit Cache Window (15-round byte-for-byte prefix lock + pinned Floor 1) verified 100%');

// 7. Heritage × Personality × Formality Speech Micro-Tuning & Non-Destructive NPC Updates
const dbVoice = eng.createEmptyDb();
eng.scanLegacyFloor(dbVoice, [
  '```Delta',
  'UPSERT | NPC | 佐藤美咲 | 女·24岁·日裔 | 便利店夜班店员 | 无 | 关系32·信任35(邻里互助) | E | 203室隔壁阳台 | 扎马尾穿深蓝工装围裙 | 谨慎怕生但极守信诺；说话委婉克制重分寸 | 刚递来半箱矿泉水与退烧药',
  'UPSERT | NPC | 伊戈尔·索科洛夫 | 男·43岁·俄裔 | 内燃机车老司机 | 货运编组站 | 关系40·信任58 | D | 机务段检修库 | 络腮胡配油渍皮围裙 | 粗粝豪爽、认死理重信义；语态：东欧硬朗直爽口吻，讨厌弯弯绕绕 | 正在检修DF4D柴油机车高压油泵',
  '```'
].join('\n'), 1);
eng.applyDeltaBlock(dbVoice, [
  'UPSERT | NPC | 佐藤美咲 | 不变 | 不变 | 不变 | 关系36·信任42(邻里互助) | 不变 | 203室厨房 | 不变 | 不变 | 正在帮着清点壁橱罐头保质期',
  'UPSERT | NPC | 伊戈尔·索科洛夫 | 男·43岁 | 内燃机车老司机 | 货运编组站 | 关系42·信任64 | D | 编组站北道岔 | 不变 | 今晚21:00准备手扳3号道岔挂车试运行'
].join('\n'), 2);
assert.strictEqual(dbVoice.npcs['佐藤美咲'].heritage, '日裔');
assert.ok(dbVoice.npcs['佐藤美咲'].personality.includes('谨慎怕生') && dbVoice.npcs['佐藤美咲'].note.includes('清点壁橱罐头'));
assert.strictEqual(dbVoice.npcs['伊戈尔·索科洛夫'].heritage, '俄裔');
assert.ok(dbVoice.npcs['伊戈尔·索科洛夫'].personality.includes('粗粝豪爽') && dbVoice.npcs['伊戈尔·索科洛夫'].note.includes('手扳3号道岔'));
const voicePrompt = eng.retrieveAndAssemblePrompt(dbVoice, { userQuery: '和佐藤美咲还有伊戈尔商量今晚发车' });
assert.ok(voicePrompt.includes('句式自然完整不碎切电报短句') && voicePrompt.includes('日系克制严谨语感'));
console.log('[OK] 7. Natural colloquial dialogue & Heritage × Personality speech micro-tuning verified 100%');
