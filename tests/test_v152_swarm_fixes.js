'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { semverGte, cardVersionGte, loadCardEngine } = require('./_semver');

const rootDir = path.join(__dirname, '..');
const eng = require(path.join(rootDir, 'src', 'apoc_rag_engine.js'));
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const cardPath = path.join(rootDir, 'release', '末日大世界_正式版_V1.0.json');
const guidePath = path.join(rootDir, 'release', '末日大世界_正式版_V1.0_说明.txt');
const card = JSON.parse(fs.readFileSync(cardPath, 'utf8'));
const guideTxt = fs.readFileSync(guidePath, 'utf8');
const cardEng = loadCardEngine(card);

// =========================================================================
// 1. Version, Schema & originAgeUtc Ledger Field (Formal-V1.5.2 / Engine V2.6.2-Modular)
// =========================================================================
{
  assert.strictEqual(pkg.version, '1.5.2', 'package.json version must be 1.5.2');
  assert.strictEqual(pkg.engineVersion, '2.6.2-Modular', 'package.json engineVersion must be 2.6.2-Modular');
  assert.strictEqual(eng.DB_VERSION, '2.6.2', 'eng.DB_VERSION must be 2.6.2');
  assert.strictEqual(cardEng.DB_VERSION, '2.6.2', 'Bundled card DB_VERSION must be 2.6.2');
  assert.ok(semverGte(eng.DB_VERSION, '2.6.2') && cardVersionGte(card.data.character_version, '1.5.2', '2.6.2'),
    `Expected Formal-V1.5.2-EngineV2.6.2-Modular, got ${card.data.character_version}`);
  const emptyDb = eng.createEmptyDb();
  assert.strictEqual(emptyDb.version, '2.6.2', 'createEmptyDb().version must be 2.6.2');
  assert.strictEqual(emptyDb.player_ledger.originAgeUtc, null, 'createEmptyDb().player_ledger must initialize originAgeUtc: null');
  console.log('[OK] 1. Formal-V1.5.2 / Engine V2.6.2-Modular schema & originAgeUtc initialized cleanly');
}

// =========================================================================
// 2. [P1-1] L4 Dual-Compat apoc-aicore Field Regexes (Slim + Variant + Legacy)
// =========================================================================
{
  const chatSlim = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】\n开局时间锚点：2019.01.01\n【主角（你）】\n林川，26岁，男\n【能力、天赋与系统】\n斯塔克工业离线AI中枢' },
    {
      is_user: false,
      mes: [
        '<div class="apoc-bar">◆ 2022.11.08 · D+1178 ｜ ▸ 詹姆斯岛</div>',
        '<details class="apoc-aicore"><summary>贾维斯(J.A.R.V.I.S.) · 遥测巡检与量化执行</summary>',
        '- **算力与并网负载**：中脊双42U液冷超算(7.68MW·出力14.8%)｜全境光缆稳态在线',
        '- **遥测与量化执行**：中脊地下三层6200㎡峭壁暗库竣工闭环，鲲鹏-Ⅰ型无月寒夜落泊主岛',
        '- **后台课题**：鲲鹏-Ⅱ型148米大型空天母舰首期模块推至18%',
        '</details>'
      ].join('\n')
    }
  ];
  const dbSlim = eng.rebuildDbFromChat(chatSlim);
  assert.strictEqual(dbSlim.ai_core.online, true);
  assert.ok(dbSlim.ai_core.hardware.includes('中脊双42U液冷超算'), `Slim hardware failed: ${dbSlim.ai_core.hardware}`);
  assert.ok(dbSlim.ai_core.calibration.includes('中脊地下三层6200㎡峭壁暗库竣工闭环'), `Slim calibration failed: ${dbSlim.ai_core.calibration}`);
  assert.ok(dbSlim.ai_core.task.includes('鲲鹏-Ⅱ型148米大型空天母舰首期模块推至18%'), `Slim task failed: ${dbSlim.ai_core.task}`);
  assert.strictEqual(dbSlim.ai_core.updatedFloor, 2);

  // Variant label (全局遥测与后台微调) + Legacy labels (算力与硬件挂载 / 量化测算与路线提示 / 脱敏图谱与后台课题)
  const chatLegacy = [
    ...chatSlim,
    { is_user: true, mes: '继续巡检' },
    {
      is_user: false,
      mes: [
        '<div class="apoc-bar">◆ 2022.11.09 · D+1179 ｜ ▸ 詹姆斯岛</div>',
        '<details class="apoc-aicore"><summary>贾维斯 · 全局遥测</summary>',
        '- **算力与硬件挂载**：三岛备份机柜并网(出力16.2%)',
        '- **全局遥测与后台微调**：海缆近岸锌阳极块换装复验通过',
        '- **脱敏图谱与后台课题**：冷聚变主龙骨应力有限元复算',
        '</details>'
      ].join('\n')
    },
    { is_user: true, mes: '检查旧版标签兼容' },
    {
      is_user: false,
      mes: [
        '<div class="apoc-bar">◆ 2022.11.10 · D+1180 ｜ ▸ 詹姆斯岛</div>',
        '<details class="apoc-aicore"><summary>贾维斯</summary>',
        '- **算力与节点**：四岛环网稳态(出力17.0%)',
        '- **量化测算与路线提示**：冬季渡轮错峰排期已锁定',
        '- **后台持续课题**：深海ROV耐压壳体疲劳建模',
        '</details>'
      ].join('\n')
    }
  ];
  const dbLegacy = eng.rebuildDbFromChat(chatLegacy);
  assert.ok(dbLegacy.ai_core.hardware.includes('四岛环网稳态'), 'Legacy hardware label must still parse');
  assert.ok(dbLegacy.ai_core.calibration.includes('冬季渡轮错峰排期已锁定'), 'Legacy calibration label must still parse');
  assert.ok(dbLegacy.ai_core.task.includes('深海ROV耐压壳体疲劳建模'), 'Legacy task label must still parse');
  console.log('[OK] 2. [P1-1] Slim & legacy apoc-aicore field regexes verified 100%');
}

// =========================================================================
// 3. [P1-2] & [P2-5] Exact 1:1 Step-Cut Isomorphism Under Refusals & Boundary Continue -> Swipe
// =========================================================================
{
  const REFUSAL_TEXT = '您的请求要求在末日沙盒角色扮演的框架下撰写涉及敏感内容的情节，我无法生成此类内容，建议调整剧情方向继续推进。';
  assert.strictEqual(eng.isRefusalAiFloor(REFUSAL_TEXT), true, 'Sample refusal text must match isRefusalAiFloor');

  const TRUNC_TEXT = '<details class="apoc-cot"><summary>推演</summary>思考中</details>\n<div class="apoc-bar">◆ 2022.11.09 · D+1179 ｜ ▸ 詹姆斯岛</div>\n夜色笼罩海湾，观测站窗棂微震，长篇正文在中途截断尚未输出底部面板与行动卡';
  assert.strictEqual(eng.isIncompleteTruncatedAiFloor(TRUNC_TEXT), true, 'Sample truncated floor must match isIncompleteTruncatedAiFloor');
  assert.strictEqual(eng.isRefusalAiFloor(TRUNC_TEXT), false, 'Truncated prose floor must NOT match isRefusalAiFloor');

  function buildChatWithRounds(cleanRounds, refusalAtRound = -1, trailingTruncatedAi = false) {
    // Realistic ST role order: F0=assistant(opener), F1=user(dossier), then each round=[assistant(reply), user(next prompt)]
    const chat = [
      { is_user: false, mes: 'F0_OPENER' },
      { is_user: true, mes: '【末日大世界·生存档案】\n开局时间锚点：2019.01.01\n【主角（你）】\n林川，26岁，男' }
    ];
    for (let r = 1; r <= cleanRounds; r++) {
      chat.push({
        is_user: false,
        mes: `<div class="apoc-bar">◆ 2020.01.01 · D+136</div>\nAI_CLEAN_R${r}\n<div class="apoc-act">\n\`\`\`1\n继续\n\`\`\`\n</div>`
      });
      if (r === refusalAtRound) {
        chat.push({ is_user: true, mes: '6' });
        chat.push({ is_user: false, mes: REFUSAL_TEXT });
      }
      chat.push({ is_user: true, mes: `USER_CLEAN_R${r}` });
    }
    if (trailingTruncatedAi) {
      // Mid-turn Continue on convLen=588 -> appends partial truncated assistant floor (convLen=589)
      chat.push({ is_user: false, mes: TRUNC_TEXT });
    }
    return chat;
  }

  const toApiChat = (chat) => [
    { role: 'system', content: 'STATIC_SPINE_SYSTEM' },
    ...chat.map(m => ({ role: m.is_user ? 'user' : 'assistant', content: m.mes }))
  ];

  // [P1-2]: 294 clean rounds (588 clean conv msgs) + 1 embedded [user, refusal_assistant] pair => RawConvL = 590, post-E4 = 588!
  eng.resetSteppedWindowRatchet();
  const chatRef588 = buildChatWithRounds(294, 150, false);
  const apiRef588 = toApiChat(chatRef588);
  const cutRef588 = eng.computeSteppedCutChatIdx(chatRef588, 0);
  const resRef588 = eng.applySteppedCacheWindowToApiChat(apiRef588);
  assert.strictEqual(resRef588.strippedRefusals, 1, 'L6 must strip the embedded refusal pair');
  assert.strictEqual(resRef588.dropped, 528, `At post-E4=588 (RawConvL=590), L6 must hold at drop=528 (got ${resRef588.dropped})`);
  assert.strictEqual(chatRef588[cutRef588].mes, apiRef588[3].content,
    'P1-2: L8.computeSteppedCutChatIdx and L6.applySteppedCacheWindowToApiChat MUST align 1:1 on the exact same floor when refusal pairs exist!');

  // Next clean round (295 clean rounds + 1 refusal pair => RawConvL = 592, post-E4 = 590): BOTH must jump to drop=552 simultaneously!
  const chatRef590 = buildChatWithRounds(295, 150, false);
  const apiRef590 = toApiChat(chatRef590);
  const cutRef590 = eng.computeSteppedCutChatIdx(chatRef590, eng.getSteppedWindowRatchet().dropConvCount);
  const resRef590 = eng.applySteppedCacheWindowToApiChat(apiRef590);
  assert.strictEqual(resRef590.dropped, 552, `At post-E4=590, L6 must step cleanly to drop=552 (got ${resRef590.dropped})`);
  assert.strictEqual(chatRef590[cutRef590].mes, apiRef590[3].content,
    'P1-2: L8 and L6 must step to drop=552 on the exact same turn with zero 2-turn double cache bust!');

  // [P2-5]: Step-Boundary Continue -> Swipe (convLen = 588 -> 589 truncated AI -> 588)
  eng.resetSteppedWindowRatchet();
  const chat588 = buildChatWithRounds(294, -1, false); // 588 conv msgs
  const api588 = toApiChat(chat588);
  const cut588 = eng.computeSteppedCutChatIdx(chat588, 0);
  const res588 = eng.applySteppedCacheWindowToApiChat(api588);
  assert.strictEqual(res588.dropped, 528);
  assert.strictEqual(chat588[cut588].mes, api588[3].content);

  // Mid-turn Continue appends partial truncated assistant message -> convLen = 589
  const chat589Continue = [
    ...chat588.slice(0, -1), // 587 msgs ending at AI_CLEAN_R293 + USER_CLEAN_R294? Wait: chat588 ends at AI_CLEAN_R294 (idx 589, convLen 588)
  ];
  // Real ST Continue at ceiling: 293 completed rounds (586) + user prompt R294 (587) + truncated AI R294 (588) -> still 588, OR
  // 294 completed rounds (588) + user prompt R295? No: if user prompt R295 is added without AI yet, convLen=589 is user, and if Continue runs on 589 truncated AI (e.g. odd non-paired or extra assistant msg -> convLen=589):
  const chat589Trunc = buildChatWithRounds(294, -1, true); // 589 conv msgs ending with TRUNC_TEXT assistant floor
  const api589Trunc = toApiChat(chat589Trunc);
  const cut589Trunc = eng.computeSteppedCutChatIdx(chat589Trunc, eng.getSteppedWindowRatchet().dropConvCount);
  const res589Trunc = eng.applySteppedCacheWindowToApiChat(api589Trunc);
  assert.strictEqual(res589Trunc.dropped, 528, `P2-5: Continue with trailing truncated AI (convLen=589) must NOT prematurely jump to 552 (got ${res589Trunc.dropped})`);
  assert.strictEqual(cut589Trunc, cut588, `P2-5: L8 cutChatIdx must stay locked at ${cut588} during Continue (got ${cut589Trunc})`);
  assert.strictEqual(api589Trunc[3].content, api588[3].content, 'P2-5: Cached prefix anchor must remain 100% invariant during Continue');

  // User then clicks Swipe/Regen (trunc floor removed -> convLen drops 589 -> 588): ratchet must NOT reset or oscillate!
  eng.setSteppedWindowRatchet({ ...eng.getSteppedWindowRatchet(), convLen: 589, dropConvCount: 528 });
  const api588Swipe = toApiChat(chat588);
  const cut588Swipe = eng.computeSteppedCutChatIdx(chat588, eng.getSteppedWindowRatchet().dropConvCount);
  const res588Swipe = eng.applySteppedCacheWindowToApiChat(api588Swipe);
  assert.strictEqual(res588Swipe.dropped, 528, 'P2-5: Swipe after Continue (589 -> 588) must keep drop=528 without ratchet oscillation');
  assert.strictEqual(cut588Swipe, cut588);
  console.log('[OK] 3. [P1-2] & [P2-5] 1:1 L8<->L6 refusal step alignment & boundary Continue->Swipe invariance verified');
}

// =========================================================================
// 4. [P1-3] Portable-Instrument Folding Under "工业母机与能源产线" & Handheld Meters
// =========================================================================
{
  const dbInst = eng.createEmptyDb();
  dbInst._hasStorageSpace = true;

  const foldableInIndCat = [
    { id: 'EC517', model: '三丰便携式数显千分尺', category: '工业母机与能源产线', count: '4套', spec: '0-25mm·0.001mm', location: '随身无限储物空间' },
    { id: 'EC460', model: '福禄克便携式过程校准仪', category: '工业母机与能源产线', count: '2台', spec: '回路校验', location: '随身无限储物空间' },
    { id: 'EC500', model: '蔡司便携式三维光学扫描仪', category: '工业母机与能源产线', count: '1套', spec: '亚微米逆向测绘', location: '随身无限储物空间' },
    { id: 'EC516', model: '徕卡便携式激光跟踪全站仪', category: '工业母机与能源产线', count: '1套', spec: '工业精密基准标定', location: '随身无限储物空间' },
    { id: 'EC505', model: '泰克便携式数字存储示波器', category: '工业母机与能源产线', count: '2台', spec: '500MHz四通道', location: '随身无限储物空间' },
    { id: 'EC601', model: '便携式数字测振仪', category: '工业母机与能源产线', count: '3台', spec: '轴承振动频谱诊断', location: '随身无限储物空间' },
    { id: 'EC602', model: '双频激光干涉仪', category: '工业母机与能源产线', count: '1套', spec: '导轨直线度校准', location: '随身无限储物空间' },
    { id: 'EC603', model: '便携式表面粗糙度仪与里氏硬度计组', category: '工业母机与能源产线', count: '2套', spec: '金工质检表具', location: '随身无限储物空间' },
    { id: 'EC604', model: '超声波测厚仪与红外热像仪', category: '建筑基建与通用工具', count: '2套', spec: '焊缝管壁无损巡检', location: '随身无限储物空间' }
  ];
  for (const eq of foldableInIndCat) {
    assert.strictEqual(eng.isFoldablePortableInstrumentEquip(eq, dbInst), true,
      `P1-3: Personal-space portable instrument [${eq.model}] in category "${eq.category}" MUST fold!`);
  }

  const nonFoldableHeavy = [
    { id: 'EC701', model: '德玛吉五轴联动加工中心', category: '工业母机与能源产线', count: '1台', spec: '重型CNC工业母机', location: '随身无限储物空间' },
    { id: 'EC702', model: '500kW静音柴油发电机组', category: '工业母机与能源产线', count: '2台', spec: '应急主电源', location: '随身无限储物空间' },
    { id: 'EC703', model: '全自动弹壳冲压自动化产线', category: '工业母机与能源产线', count: '1条', spec: '连续冲压流水线', location: '随身无限储物空间' },
    { id: 'EC704', model: '三丰便携式数显千分尺', category: '工业母机与能源产线', count: '2套', spec: '车间在用', location: '主基地机修车间' }
  ];
  for (const eq of nonFoldableHeavy) {
    assert.strictEqual(eng.isFoldablePortableInstrumentEquip(eq, dbInst), false,
      `P1-3: Heavy machine / non-space item [${eq.model} @ ${eq.location}] must NEVER fold!`);
  }
  console.log('[OK] 4. [P1-3] Portable-instrument category collision fix & heavy-machine exclusion verified');
}

// =========================================================================
// 5. [P1-4] Single-Pass Cold-Boot Frozen Baseline & Lightweight apoc_v31_db_meta (VM L1..L8)
// =========================================================================
{
  const chatVm = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】\n开局时间锚点：2019.01.01\n【主角（你）】\n林川，26岁，男' }
  ];
  const makeRoundPair = (r) => {
    const day = String(((r - 1) % 28) + 1).padStart(2, '0');
    const mon = String((Math.floor((r - 1) / 28) % 12) + 1).padStart(2, '0');
    return [
      { is_user: true, mes: `推进第${r}轮建设` },
      {
        is_user: false,
        mes: `<div class="apoc-bar">◆ 2019.${mon}.${day} · D-${Math.max(1, 230 - r)} ｜ ▸ 青湾岛·主楼</div>\n第${r}轮正文。\n\`\`\`Delta\nUPSERT | NPC | 骨干${r}号 | 女·27岁·华裔 | 工程师 | 工坊 | 关系60 | E | 青湾岛 | 工装 | 稳重 | 在岗\nUPSERT | EQUIP_CIV | 精密模块U${r} | 科研医疗与民生设施 | 1套 | 校验 | 青湾岛\n\`\`\`\n<div class="apoc-act">\n\`\`\`1\n继续\n\`\`\`\n</div>`
      }
    ];
  };
  for (let r = 1; r <= 36; r++) chatVm.push(...makeRoundPair(r)); // 74 msgs (> 62)

  const chatMetadata = {
    apoc_v31_db: { version: '2.6.1', stale707KbBlob: 'X'.repeat(4096) },
    apoc_v30_db: { old30: true },
    apoc_v29_db: { old29: true }
  };
  const extPrompts = new Map();
  const listeners = new Map();
  let saveMetaCalls = 0;

  const sandbox = {
    console, setTimeout, clearTimeout, Date, Math, JSON, RegExp, Object, Array, Set, Map, Number, String, Boolean, Promise, Error,
    fetch: async () => ({ ok: true, status: 200, clone: () => ({ text: async () => '' }) }),
    requestAnimationFrame: cb => cb(),
    cancelAnimationFrame: () => {},
    document: {
      body: { classList: { toggle() {}, remove() {}, contains: () => false } },
      querySelector: () => null,
      querySelectorAll: () => [],
      getElementById: () => null,
      addEventListener() {},
      removeEventListener() {}
    },
    SillyTavern: {
      getContext: () => ({
        characterId: 0,
        characters: [{ name: '末日大世界' }],
        chatId: 'p1_4_cold_boot_vm',
        chat: chatVm,
        chatMetadata,
        chatCompletionSettings: { reasoning_effort: 'medium' },
        eventTypes: { CHAT_COMPLETION_PROMPT_READY: 'chat_completion_prompt_ready' },
        eventSource: {
          on(ev, fn) { listeners.set(ev, fn); },
          removeListener(ev) { listeners.delete(ev); }
        },
        setExtensionPrompt(key, val) { extPrompts.set(key, val); },
        saveMetadataDebounced() { saveMetaCalls++; }
      })
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const sc of card.data.extensions.tavern_helper.scripts) {
    vm.runInContext(sc.content, sandbox, { filename: sc.id + '.js' });
  }

  // Trigger cold-boot full scan
  sandbox[eng.RUNTIME_KEY].rescan();

  assert.ok(chatMetadata.apoc_v31_db_meta && typeof chatMetadata.apoc_v31_db_meta === 'object', 'P1-4: Must write lightweight apoc_v31_db_meta');
  assert.strictEqual(chatMetadata.apoc_v31_db_meta.version, '2.6.2', 'apoc_v31_db_meta.version must be 2.6.2');
  assert.strictEqual(chatMetadata.apoc_v31_db_meta.updatedFloor, chatVm.length - 1, 'apoc_v31_db_meta.updatedFloor must match chat tail');
  assert.strictEqual(chatMetadata.apoc_v31_db, undefined, 'P1-4: Legacy 707KB apoc_v31_db blob must NOT be written and must be deleted');
  assert.strictEqual(chatMetadata.apoc_v30_db, undefined, 'apoc_v30_db must be deleted');
  assert.strictEqual(chatMetadata.apoc_v29_db, undefined, 'apoc_v29_db must be deleted');
  assert.ok(saveMetaCalls >= 1, 'saveMetadataDebounced should fire for lightweight meta');

  const d1Assembled = extPrompts.get(eng.EXT_PROMPT_KEY) || '';
  assert.ok(d1Assembled.includes('L1 Window Delta'), 'P1-4: Cold-boot @D1 prompt must already use L1 Window Delta from single-pass snapshot');

  // Fire chat_completion_prompt_ready and verify Frozen L1 matches from-scratch cut rebuild 100% byte-for-byte!
  const cutIdx1 = eng.computeSteppedCutChatIdx(chatVm, 0);
  const expectedBaseDb1 = eng.rebuildDbFromChat(chatVm.slice(0, cutIdx1));
  const expectedFrozen1 = eng.buildFrozenL1Baseline(expectedBaseDb1, { cutFloor: cutIdx1 - 1 });

  const apiVm1 = [
    { role: 'system', content: 'STATIC_SPINE' },
    ...chatVm.map(m => ({ role: m.is_user ? 'user' : 'assistant', content: m.mes }))
  ];
  const onPromptReady = listeners.get('chat_completion_prompt_ready');
  assert.strictEqual(typeof onPromptReady, 'function', 'L8 must bind chat_completion_prompt_ready');
  onPromptReady({ chat: apiVm1, dryRun: false });

  const injectedFrozen1 = apiVm1.find(m => m.role === 'system' && String(m.content || '').includes('阶梯冻结档案基线'));
  assert.ok(injectedFrozen1, 'chat_completion_prompt_ready must inject Frozen L1 baseline');
  assert.strictEqual(injectedFrozen1.content, expectedFrozen1,
    'P1-4: Single-pass cold-boot Frozen L1 baseline MUST be 100% byte-identical to from-scratch cut rebuild!');

  // Advance +12 rounds (+24 msgs) to trigger incremental Frozen L1 step jump and verify byte-identity again!
  for (let r = 37; r <= 48; r++) chatVm.push(...makeRoundPair(r));
  sandbox[eng.RUNTIME_KEY].rescan();
  const apiVm2 = [
    { role: 'system', content: 'STATIC_SPINE' },
    ...chatVm.map(m => ({ role: m.is_user ? 'user' : 'assistant', content: m.mes }))
  ];
  onPromptReady({ chat: apiVm2, dryRun: false });
  const cutIdx2 = eng.computeSteppedCutChatIdx(chatVm, 0);
  assert.ok(cutIdx2 > cutIdx1, '12 additional rounds must advance stepped cutChatIdx');
  const expectedBaseDb2 = eng.rebuildDbFromChat(chatVm.slice(0, cutIdx2));
  const expectedFrozen2 = eng.buildFrozenL1Baseline(expectedBaseDb2, { cutFloor: cutIdx2 - 1 });
  const injectedFrozen2 = apiVm2.find(m => m.role === 'system' && String(m.content || '').includes('阶梯冻结档案基线'));
  assert.strictEqual(injectedFrozen2.content, expectedFrozen2,
    'P1-4: Incremental step-jump Frozen L1 baseline MUST be 100% byte-identical to from-scratch cut rebuild!');

  sandbox[eng.RUNTIME_KEY].dispose();
  console.log('[OK] 5. [P1-4] Single-pass cold-boot & incremental Frozen L1 byte-identity + lightweight apoc_v31_db_meta verified');
}

// =========================================================================
// 6. [P1-5] Owned Airbases Promoted Out of Transitional Quarantine (停机坪 Excluded)
// =========================================================================
{
  assert.strictEqual(eng.isTransitionalFootholdSite('维多利亚国际机场', '跑道灯光航站与油库改建运行工程'), false,
    'P1-5: Owned built airport [维多利亚国际机场] must NOT be transitional');
  assert.strictEqual(eng.isTransitionalFootholdSite('温哥华干线航空港', '塔台与机库'), false,
    'P1-5: 航空港 must NOT be transitional');
  assert.strictEqual(eng.isTransitionalFootholdSite('林间临时停机坪', '直升机野战起降点'), true,
    'P1-5: (?<!停)机场 must keep 停机坪 transitional');

  const dbAir = eng.createEmptyDb();
  eng.applyDeltaBlock(dbAir, [
    'UPSERT | SITE | 詹姆斯岛::主楼核心区 | 已落成 | 主基地中枢',
    'UPSERT | SITE | 维多利亚国际机场::跑道灯光航站与油库改建运行工程 | 已落成 | 2400米主跑道与导航灯全线投运',
    'UPSERT | NODE | 维多利亚北郊与17号公路哨口 | @维多利亚国际机场·[陆路] 距机场正南约5公里·车程6分钟 | 威胁已清除 | 南北交通动脉 | 已贯通收编'
  ].join('\n'), 10);
  eng.finalizeDbAfterScan(dbAir);
  const radar = eng.analyzeSettlementPerimeterRadar(dbAir);
  assert.ok(radar.anchors.some(a => /维多利亚国际机场/.test(a.stem || a.label || '')),
    'P1-5: 维多利亚国际机场 must register as a strategic settlement anchor');
  assert.ok(!radar.secondaryNodes.some(x => x.node?.name?.includes('17号公路哨口') && x.reason === 'transitional'),
    'P1-5: @维多利亚国际机场 perimeter node must NOT be quarantined as transitional');
  const byAnchorJson = JSON.stringify(radar.byAnchor instanceof Map ? Array.from(radar.byAnchor.entries()) : radar.byAnchor);
  assert.ok(byAnchorJson.includes('17号公路哨口'),
    'P1-5: @维多利亚国际机场 node must promote into active byAnchor perimeter radar');
  console.log('[OK] 6. [P1-5] Airbase strategic anchor & @维多利亚国际机场 perimeter promotion verified (停机坪 stays transitional)');
}

// =========================================================================
// 7. [P2-1..P2-12] & [P3] Comprehensive Cross-Module & Worldbook Closure
// =========================================================================
{
  // [P2-1]: L1.formatPlayerIdentityLock honors originAgeUtc and matches L6.buildL1Index in BOTH Node & bundled Card VM
  const dbAge = eng.createEmptyDb();
  dbAge.firstUtc = Date.UTC(2017, 9, 1);        // 2017-10-01 (D-686)
  dbAge.currentUtc = Date.UTC(2022, 10, 8);     // 2022-11-08 (D+1178, +5.1 yrs after firstUtc)
  dbAge.currentDate = '2022.11.08';
  dbAge.player_ledger.originName = '陈默';
  dbAge.player_ledger.originGender = '男';
  dbAge.player_ledger.originAge = 28;
  dbAge.player_ledger.originAgeUtc = Date.UTC(2022, 9, 20); // Age 28 captured late in 2022.10.20!
  dbAge.player_ledger.title = '北星总督';
  dbAge.player_ledger.home = '詹姆斯岛';
  const idLockNode = eng.formatPlayerIdentityLock(dbAge);
  const idLockCard = cardEng.formatPlayerIdentityLock(dbAge);
  const l1Node = eng.buildL1Index(dbAge);
  const l1Card = cardEng.buildL1Index(dbAge);
  assert.ok(idLockNode.includes('男·28岁') && !idLockNode.includes('33岁'), `Expected 28岁 in L1 lock, got: ${idLockNode}`);
  assert.strictEqual(idLockCard, idLockNode, 'Card VM formatPlayerIdentityLock must match Node L1');
  assert.ok(l1Node.includes('男·28岁') && !l1Node.includes('33岁'), 'L6.buildL1Index (Node) must show 28岁, never drifted 33岁');
  assert.ok(l1Card.includes('男·28岁') && !l1Card.includes('33岁'), 'L6.buildL1Index (Card VM) must consume L1.formatPlayerIdentityLock (28岁)');

  // Verify L6 module script no longer depends on unused 'L4'
  const l6Script = card.data.extensions.tavern_helper.scripts.find(s => s.id === 'apoc-l6-rag-router');
  assert.ok(l6Script && /reg\.define\(\s*'L6'\s*,\s*\[\s*'L1'\s*,\s*'L2'\s*,\s*'L3'\s*\]/.test(l6Script.content),
    "P2-1: L6 DAG definition must be pruned to ['L1', 'L2', 'L3']");

  // [P2-2]: #30 (H3) routes on active online AI operations even when aiCoreOnline === true + apoc-aicore separator hint
  const dbAi = eng.createEmptyDb();
  dbAi._hasStarkTech = true;
  dbAi.ai_core = {
    online: true,
    name: '贾维斯',
    hardware: '双42U液冷超算',
    calibration: '全境光缆稳态',
    task: '母舰模块建模',
    updatedFloor: 10
  };
  const rAiCasual = eng.compute4DWorldbookRouteSeed(dbAi, { userQuery: '午后在露台喝茶看海', prevAiMes: '<div class="apoc-bar">◆ 2022.11.08 · D+1178</div>' });
  assert.ok(!rAiCasual.codes.includes('H3'), 'P2-2: Online AI must NOT route H3 on casual tea turn');
  const rAiOps = eng.compute4DWorldbookRouteSeed(dbAi, {
    userQuery: '让贾维斯启用暗网伪装身份与语音代理对外发声，并对敌方频段执行电子战渗透与算力扩容',
    prevAiMes: '<div class="apoc-bar">◆ 2022.11.08 · D+1178</div>'
  });
  assert.ok(rAiOps.codes.includes('H3'), `P2-2: Online AI MUST route #30 (H3) on active AI operations (got: ${rAiOps.codes.join(',')})`);
  const aiSec = eng.buildStarkAiPromptSection(dbAi);
  assert.ok(aiSec.includes('勿用 ；'), `P2-2: apoc-aicore template must warn against semicolons (got: ${aiSec})`);

  // [P2-3], [P2-4], [P3-6], [P3-7], [P3-10]: Worldbook #02/#14/#18/#33 & Template Regex / Version Checks
  const wbEntries = card.data.character_book.entries;
  const wb02 = wbEntries.find(e => e.id === 2).content;
  const wb14 = wbEntries.find(e => e.id === 14).content;
  const wb18 = wbEntries.find(e => e.id === 18).content;
  const wb33 = wbEntries.find(e => e.id === 33).content;
  assert.ok(wb02.includes('唯 D+180+') && wb02.includes('尸巢母体') && !wb02.includes('D+120+ 且主角达 A~UR'),
    'P2-3: Spine #02 must align 100% with #21/F1 on D+180+ 尸巢母体');
  assert.ok(wb14.includes('D+0~D+365') && wb14.includes('D+365 后'),
    'P2-4: #14 (C1) fuel siphoning must carry D+0~D+365 era boundary');
  assert.ok(wb18.includes('酒店冷库（限断电首周）'),
    'P3-7: #18 (D2) must qualify 酒店冷库（限断电首周）');
  assert.ok(wb33.includes('V1.5.2') && wb33.length <= 1350,
    `P3-10: #33 @D0 must stamp V1.5.2 and stay <= 1350c (got ${wb33.length}c)`);

  const stripPanelsScript = (card.data.extensions.regex_scripts || []).find(r => /strip-old-panels/i.test(r.id || '') || /旧楼层面板/i.test(r.scriptName || ''));
  assert.ok(stripPanelsScript, 'strip-old-panels regex must exist in release card');
  const mRe = stripPanelsScript.findRegex.match(/^\/([\s\S]*)\/([gimsuy]*)$/);
  const compiledStripRe = new RegExp(mRe[1], mRe[2]);
  const malformedClasslessSample = '保留正文第一段。\n---\n<details><summary>贾维斯(J.A.R.V.I.S.) · 遥测巡检与量化执行</summary>\n- **算力与并网负载**：7.68MW\n</details>';
  const strippedSample = malformedClasslessSample.replace(compiledStripRe, stripPanelsScript.replaceString || '').trim();
  assert.strictEqual(strippedSample, '保留正文第一段。', `P3-6: Classless apoc-aicore summary fallback must strip cleanly (got: ${strippedSample})`);

  assert.ok(!card.data.description.includes('露骨版 #32') && !card.data.creator_notes.includes('露骨版 #32'),
    'P3-10: Stale 露骨版 #32 wording must be updated to 感官写实版 #32');
  assert.ok(!card.data.first_mes.includes('Formal V1.4'), 'P3-10: Opener must not contain stale Formal V1.4');
  const htmlFuseScript = (card.data.extensions.regex_scripts || []).find(r => /html-fuse/i.test(r.id || ''));
  assert.ok(htmlFuseScript && !String(htmlFuseScript.replaceString || '').includes('Formal V1.4'), 'P3-10: html-fuse replaceString must not contain Formal V1.4');
  assert.ok(guideTxt.includes('150 秒 AI 复检看门狗') && !guideTxt.includes('105 秒 AI 复检看门狗'), 'P3-10: Release guide must state 150 秒 AI 复检看门狗');

  // [P2-6]: apoc-news 活跃事务/排期：暂无 clears db._latestNewsAgenda
  const chatNews = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】\n开局时间锚点：2020.01.01\n【主角（你）】\n林川，26岁，男' },
    {
      is_user: false,
      mes: '<div class="apoc-bar">◆ 2020.05.01 · D+257</div>\n<details class="apoc-news"><summary>外界消息</summary>\n- **活跃事务/排期**：红鹿市新易货提议仍候拍板\n</details>'
    },
    { is_user: true, mes: '暂缓所有排期' },
    {
      is_user: false,
      mes: '<div class="apoc-bar">◆ 2020.05.02 · D+258</div>\n<details class="apoc-news"><summary>外界消息</summary>\n- **活跃事务/排期**：暂无\n</details>'
    }
  ];
  const dbNews = eng.rebuildDbFromChat(chatNews);
  assert.strictEqual(dbNews._latestNewsAgenda, '', `P2-6: 活跃事务/排期：暂无 must clear _latestNewsAgenda (got: ${dbNews._latestNewsAgenda})`);
  assert.ok(!eng.collectUnifiedTasks(dbNews).active.some(t => t.title.includes('红鹿市')), 'Cleared agenda must not linger in unified tasks');

  // [P2-7]: collectUnifiedTasks includes teams_civ & 候命/驻留/接洽; extractWipMeta extracts 预计2023.04完工
  const dbTasks = eng.createEmptyDb();
  eng.applyDeltaBlock(dbTasks, [
    'UPSERT | TEAM_MIL | 天枢远征车队 | 远征机动 | 陆远 | 45人 | 曼尼托巴外围 | 跨陆通商护航 | 装甲五车 | 候命于19:00接收矿镇通商授权',
    'UPSERT | TEAM_CIV | 北岸水文勘探先遣船队 | 远洋测绘 | 周明 | 18人 | 鲁伯特外海锚地 | 海底光缆水文勘探测绘 | 驻留外海候命作业'
  ].join('\n'), 8);
  const unified = eng.collectUnifiedTasks(dbTasks);
  assert.ok(unified.active.some(t => /天枢远征车队/.test(t.title + ' ' + (t.owner || ''))), 'P2-7: TEAM_MIL in 候命 state must backfill into unified tasks');
  assert.ok(unified.active.some(t => /北岸水文勘探先遣船队/.test(t.title + ' ' + (t.owner || ''))), 'P2-7: TEAM_CIV survey fleet in 驻留/候命 state must backfill into unified tasks');

  const wipMeta = eng.extractWipMeta('18% ｜ 预计2023.04完工 ｜ 铁砧一号母机完成300MW冷聚变堆组主承力框架粗锻');
  assert.ok(wipMeta && /2023\.04完工/.test(wipMeta.targetWindow || ''), `P2-7: extractWipMeta must extract 2023.04完工 (got: ${JSON.stringify(wipMeta)})`);

  // [P2-8] & [P3-8]: >180d overdue + >=40 floors untouched task auto-settlement (without breaking fresh compound tasks) + [BASE]/[TASKS] UI polish
  const dbOverdue = eng.createEmptyDb();
  dbOverdue.currentUtc = Date.UTC(2022, 10, 8); // 2022-11-08
  dbOverdue.currentDate = '2022.11.08';
  dbOverdue.lastFloor = 598;
  eng.applyDeltaBlock(dbOverdue, 'UPSERT | TASK | 2022北翼三城警消到岗与春播专列护运 | 内政整训 | 吕克 | 警消已到岗(100%)；春播专列在途(40%) | 2022.02.20前抵范德胡夫 | 春播护运', 542);
  eng.applyDeltaBlock(dbOverdue, 'UPSERT | TASK | 近期秋收粮仓入库与北岸驳船护运 | 内政整训 | 周明 | 粮仓已满(100%)；驳船在途(40%) | 2022.10.25前抵港 | 秋收护运', 592);
  dbOverdue.lastFloor = 598;
  eng.finalizeDbAfterScan(dbOverdue);
  const tkOld = Object.values(dbOverdue.tasks).find(t => t.title.includes('春播专列'));
  const tkRecent = Object.values(dbOverdue.tasks).find(t => t.title.includes('秋收粮仓'));
  assert.strictEqual(tkOld.status, '已完成', `P2-8: >180d overdue & >=40 floors untouched task must auto-settle to 已完成 (got: ${tkOld.status})`);
  assert.strictEqual(tkRecent.status, '进行中', 'P2-8: Recent compound task (100% + 40%) must remain 进行中');

  eng.applyDeltaBlock(dbOverdue, [
    'UPSERT | SITE | 詹姆斯岛::主楼 | 已落成 | 主基地',
    'UPSERT | NODE | 沧溟一号中继段 | @「沧溟-Ⅰ型」光缆工程线·[海路] 外海30公里 | 低危 | 海缆中继 | 敷设中'
  ].join('\n'), 595);
  const baseHtml = eng.renderUniversalBaseOverviewHtml(dbOverdue);
  assert.ok(baseHtml.includes('过渡落脚点·专项工程线与远域备选归档'), 'P2-8 UI: [BASE] secondary fold label must reflect project lines & transitional footholds');

  for (let ti = 1; ti <= 22; ti++) {
    eng.applyDeltaBlock(dbOverdue, `UPSERT | TASK | 活跃专项任务第${ti}号 | 基建工程 | 负责人 | 进行中(50%) | 2022.12 | 推进中`, 596);
  }
  const taskHtml = eng.renderUniversalTaskBoardHtml(dbOverdue);
  assert.ok(taskHtml.includes('活跃专项任务第20号'), 'P3-8: [TASKS] board must render past legacy 15-item cap (up to 30 items)');

  // [P2-9]: Convoy -> Super-Tech wildcard excludes stationary home fixed grid #EC303 when mobile/gen-II item matches
  const dbConvoy = eng.createEmptyDb();
  dbConvoy._hasStorageSpace = true;
  dbConvoy._hasStarkTech = true;
  eng.applyDeltaBlock(dbConvoy, [
    'UPSERT | TEAM_MIL | 天枢跨陆全地形远征车队 | 远征车队 | 陆远 | 45人 | 东线 | 跨陆远征 | 北辰冷聚变装甲五车、24支守望者预警桩 | 战备',
    'UPSERT | TEAM_MIL | 天璇跨陆全地形远征车队 | 远征车队 | 沈毅 | 45人 | 南线 | 跨陆远征 | 天璇冷聚变装甲五车、24支守望者预警桩 | 战备',
    'UPSERT | EQUIP_CIV | 「守望者-Ⅰ型」周界微震动与红外复合预警桩 | 超时代防务 | 60套 | 高密度超导固态电池·纳米晶桩体·零下40℃严寒稳态·周界震动阵列 | 詹姆斯主岛环岛固定防线',
    'UPSERT | EQUIP_MIL | 「守望者-Ⅱ型」便携战术周界预警桩(天枢配属批) | 超时代战术 | 24支 | 高密度超导固态电池·高熵泛合金桩体·零下45℃严寒稳态·机动电磁脉冲预警 | 天枢跨陆全地形远征车队',
    'UPSERT | EQUIP_MIL | 「守望者-Ⅱ型」便携战术周界预警桩(天璇配属批) | 超时代战术 | 24支 | 高密度超导固态电池·高熵泛合金桩体·零下45℃严寒稳态·机动电磁脉冲预警 | 天璇跨陆全地形远征车队'
  ].join('\n'), 12);
  eng.finalizeDbAfterScan(dbConvoy);
  const homeGrid = Object.values(dbConvoy.equips_civ).find(e => e.model.includes('守望者-Ⅰ型'));
  const stMil1 = Object.values(dbConvoy.equips_mil).find(e => e.model.includes('天枢配属批'));
  const stMil2 = Object.values(dbConvoy.equips_mil).find(e => e.model.includes('天璇配属批'));
  assert.ok(homeGrid && stMil1 && stMil2 && eng.isSuperTechEquip(homeGrid) && eng.isSuperTechEquip(stMil1));
  const vaultMilTeamsHtml = eng.renderVaultHtmlCore(dbConvoy, 'teams_mil', '').bodyHtml;
  assert.ok(vaultMilTeamsHtml.includes(`#${stMil1.id}`) && vaultMilTeamsHtml.includes(`#${stMil2.id}`), 'P2-9: Convoys must link their 守望者-Ⅱ型 tactical stakes');
  assert.ok(!vaultMilTeamsHtml.includes(`#${homeGrid.id}`), `P2-9: Convoys must NEVER attach stationary home fixed grid #${homeGrid.id} (守望者-Ⅰ型×60套)`);

  // [P2-10]: Male colleague (未定名分) stripped on upsertNpc AND finalizeDbAfterScan, female partner preserved
  const dbNpc = eng.createEmptyDb();
  dbNpc.player_ledger.originGender = '男';
  eng.applyDeltaBlock(dbNpc, [
    'UPSERT | NPC | 陆远 | 男·36岁·华裔 | 车队总指挥(未定名分) | 北星防务 | 关系78·信任90(未定名分) | D | 主基地 | 作战服 | 沉稳果决 | 在岗',
    'UPSERT | NPC | 林疏月 | 女·24岁·华裔 | 财务总长 | 北星银行 | 关系88·信任92(未定名分) | E | 主基地 | 针织裙 | 温婉细致 | 理账'
  ].join('\n'), 5);
  assert.ok(!/未(?:确立|定)名分/.test(dbNpc.npcs['陆远'].score) && !/未(?:确立|定)名分/.test(dbNpc.npcs['陆远'].role),
    `P2-10: Male colleague upsertNpc must strip (未定名分) from score & role (got score=${dbNpc.npcs['陆远'].score})`);
  assert.ok(dbNpc.npcs['林疏月'].score.includes('未定名分'), 'Eligible female partner must preserve (未定名分) until established');
  // Simulate historical patched record in db.npcs swept by finalizeDbAfterScan
  dbNpc.npcs['陆远'].score = '关系80·信任92（未确立名分）';
  eng.finalizeDbAfterScan(dbNpc);
  assert.ok(!/未(?:确立|定)名分/.test(dbNpc.npcs['陆远'].score), 'P2-10: finalizeDbAfterScan must sweep historical male (未确立名分)');

  // [P2-11] & [P3-2]: Sister-ship callsigns, pre-outbreak era='pre' node sweep, auditor folded summary & 5-col REMOVE | TASK | #TK | ALL
  const sigWind = eng.extractModelSignature('18米级无烟木炭钢木混合壳蒸汽载人客船(北星海风号)');
  const sigWave = eng.extractModelSignature('18米级无烟木炭钢木混合壳蒸汽载人客船(北星海澜号)');
  const sigBreeze = eng.extractModelSignature('「北星清风号」18米级无烟木炭钢木混合壳蒸汽载人客船');
  assert.notStrictEqual(sigWind, sigWave, `P2-11: Sister ships (北星海风号 vs 北星海澜号) must have distinct signatures (got ${sigWind} vs ${sigWave})`);
  assert.notStrictEqual(sigWind, sigBreeze, `P2-11: Sister ships (北星清风号 vs 北星海风号) must have distinct signatures (got ${sigBreeze} vs ${sigWind})`);

  const dbSweep = eng.createEmptyDb();
  dbSweep._hasStorageSpace = true;
  dbSweep._postOutbreakFloor = 198;
  dbSweep.currentDayOffset = 1178;
  dbSweep.currentUtc = Date.UTC(2022, 10, 8);
  dbSweep.lastFloor = 598;
  dbSweep.nodes['温哥华市中心旧商超'] = {
    id: 'ND10',
    name: '温哥华市中心旧商超',
    vector: '@温哥华·[陆路] 市区3公里',
    threat: 'D-2秩序尚存',
    assets: '零售货架',
    status: 'D-2正常营业备货点',
    era: 'pre',
    updatedFloor: 195
  };
  dbSweep.nodes['维多利亚港前哨'] = {
    id: 'ND11',
    name: '维多利亚港前哨',
    vector: '@詹姆斯岛·[海路] 航程20分钟',
    threat: '已肃清',
    assets: '深水泊位',
    status: 'D+1150稳态驻防',
    era: 'post',
    updatedFloor: 580
  };
  eng.applyDeltaBlock(dbSweep, [
    'UPSERT | EQUIP_CIV | 18米级无烟木炭钢木混合壳蒸汽载人客船(北星海风号) | 民用交通与工程载具 | 1艘 | 客运渡轮 | 萨利希海航线',
    'UPSERT | EQUIP_CIV | 18米级无烟木炭钢木混合壳蒸汽载人客船(北星海澜号) | 民用交通与工程载具 | 1艘 | 客运渡轮 | 萨利希海航线',
    'UPSERT | EQUIP_CIV | 三丰便携式数显千分尺 | 工业母机与能源产线 | 4套 | 0.001mm | 随身无限储物空间',
    'UPSERT | EQUIP_CIV | 福禄克便携式过程校准仪 | 工业母机与能源产线 | 2台 | 回路校验 | 随身无限储物空间',
    'UPSERT | TASK | 冬季柴油入库核查 | 后勤物资 | 周明 | 进行中(80%) | 2022.11 | 核查油罐',
    'REMOVE | TASK | [TK01]冬季柴油入库核查 | ALL | 全数核验入库闭环'
  ].join('\n'), 590);
  eng.finalizeDbAfterScan(dbSweep);

  const gkShips = eng.runLocalDeterministicGatekeeper(dbSweep, '', null, { mutationsOnly: false });
  assert.ok(!gkShips.candidateDupPairs.some(s => s.includes('北星海风号') || s.includes('北星海澜号')),
    `P2-11: Sister ships must NOT appear in candidateDupPairs (got: ${JSON.stringify(gkShips.candidateDupPairs)})`);
  assert.strictEqual(dbSweep.nodes['温哥华市中心旧商超'], undefined,
    'P2-11: Untouched F195 era="pre" node (within 10 floors of _postOutbreakFloor=198) must be swept at D+1178');
  assert.ok(dbSweep.nodes['维多利亚港前哨'], 'Post-outbreak active node must remain intact');

  const completedTk = Object.values(dbSweep.tasks).find(t => t.title.includes('冬季柴油入库核查'));
  assert.strictEqual(completedTk.status, '已完成');
  assert.ok(!/\bALL\b/i.test(completedTk.detail || ''), `P3-2: 5-col REMOVE | TASK | #TK | ALL must strip ALL from detail (got: ${completedTk.detail})`);

  const auditSnap = eng.buildAuditCompactLedgerSnapshot(dbSweep);
  assert.ok(auditSnap.includes('随身空间已折叠便携测量/检测表具共 2 项，免逐条复检'),
    `P2-11: 30-round auditor snapshot must summarize folded instruments (got snippet: ${auditSnap.slice(-300)})`);
  assert.ok(!auditSnap.includes('三丰便携式数显千分尺') && !auditSnap.includes('福禄克便携式过程校准仪'),
    'P2-11: Individual folded portable instruments must be omitted from 30-round auditor dump');

  // [P3-4] & [P3-5]: h2OpsBridge teams_civ super-tech ROV + Card 6 incidental 主楼.*层 / 玻璃 routing guard
  const dbRoute = eng.createEmptyDb();
  dbRoute._hasStarkTech = true;
  eng.applyDeltaBlock(dbRoute, [
    'UPSERT | NPC | 藤原澄 | 女·26岁·日裔 | 文化主理 | 和风庭院 | 关系86·信任90 | E | 詹姆斯岛主楼 | 丝袍 | 温婉 | 备酒',
    'UPSERT | TEAM_CIV | 深海海缆工程科考组 | 海洋工程 | 林海 | 16人 | 敷缆母船 | 操控「沧溟-Ⅰ型」深海作业ROV敷设海缆 | 海上作业中',
    'UPSERT | EQUIP_CIV | 「沧溟-Ⅰ型」深海全自主重型作业ROV | 超时代海工 | 2台 | 微型冷聚变电推·高熵钛合金耐压壳·3000米深海高压稳态·机械臂激光熔覆 | 深海海缆工程科考组'
  ].join('\n'), 10);
  const rCivSt = eng.compute4DWorldbookRouteSeed(dbRoute, {
    userQuery: '联络深海海缆工程科考组汇报海床作业状态',
    prevAiMes: '<div class="apoc-bar">◆ 2022.11.08 · D+1178</div>'
  });
  assert.ok(rCivSt.codes.includes('H2'), `P3-4: teams_civ super-tech team query must wake H2 via h2OpsBridge (got: ${rCivSt.codes.join(',')})`);

  const prevCard6Glass = '<div class="apoc-bar">◆ 2022.11.08 · D+1178 ｜ ▸ 詹姆斯岛</div>\n<div class="apoc-act">\n```6\n夜深后步入主楼地上二层防弹玻璃天穹花园卧室，与等候已久的藤原澄相拥留宿温存。\n```\n</div>';
  const rCard6Glass = eng.compute4DWorldbookRouteSeed(dbRoute, { userQuery: '6', prevAiMes: prevCard6Glass });
  assert.ok(rCard6Glass.codes.includes('I'), 'Card 6 must wake Module I (#32)');
  assert.ok(!rCard6Glass.codes.includes('B2') && !rCard6Glass.codes.includes('J2'),
    `P3-5: Card 6 romance mentioning 主楼地上二层 & 防弹玻璃天穹花园 must NOT wake B2 or J2 (got: ${rCard6Glass.codes.join(',')})`);

  console.log('[OK] 7. [P2-1..P2-12] & [P3] identity age lock, #30 H3 online AI ops, WB #02/#14/#18/#33, news clear, unified tasks, >180d settlement, #EC303 convoy guard, male score sweep, sister ships & auditor slimming verified');
}

console.log('ALL V1.5.2 / ENGINE V2.6.2-MODULAR SWARM FIX REGRESSION TESTS PASSED 100%!');
