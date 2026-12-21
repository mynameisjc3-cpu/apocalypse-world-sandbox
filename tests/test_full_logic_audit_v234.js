'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const cardPath = path.join(__dirname, '..', 'release', '末日大世界_正式版_V1.0.json');
const card = JSON.parse(fs.readFileSync(cardPath, 'utf8'));
const { semverGte, cardVersionGte, loadCardEngine } = require('./_semver');
const eng = loadCardEngine(card);
assert.ok(semverGte(eng.DB_VERSION, '2.3.4'), 'Expected Engine V2.3.4+');
assert.ok(cardVersionGte(card.data.character_version, '1.2.3', '2.3.4'), 'Expected Formal V1.2.3+ / Engine V2.3.4+');

// 1. Prompt consistency check: zero legacy "法规死路时由下属明确反对" in base_card.json or Floor 0 opener!
assert.ok(!card.description.includes('时代法规/底账死路时由下属明确反对'), 'Legacy subordinate objection clause remained in root description');
assert.ok(!card.data.description.includes('时代法规/底账死路时由下属明确反对'), 'Legacy subordinate objection clause remained in data.description');
assert.ok(!card.data.first_mes.includes('撞上硬物理或法规死路时提示路线修改方案'), 'Legacy regulation dead-end clause remained in Floor 0 opener ai_core');
assert.ok(card.data.first_mes.includes('tryFillParentSendTextarea'), 'Floor 0 opener missing direct #send_textarea auto-fill helper');
console.log('[OK] 1. Card description & Floor 0 opener 100% aligned with dark-line secrecy & direct fill');

// 2. 10-Column TEAM_CIV / TEAM_MIL Delta Parsing + Pre-Corrupted Self-Heal + EQUIP Category Auto-Upgrade
const db28 = eng.createEmptyDb();
db28._hasStorageSpace = true;
db28._hasStarkTech = true;
db28._hasDailyCheckIn = true;
db28._hasAnySystem = true;
db28.currentUtc = Date.UTC(2018, 3, 26);
db28.currentDate = '2018.04.26';
db28.currentDDay = 'D-479';
db28.daysToBreach = 465;

eng.applyDeltaBlock(db28, [
  'UPSERT | NPC | [P02]艾琳·莫里森 | 女·36岁·美裔白人 | 外部并购与税务合规律师 | 多尔西律师事务所(外聘法律顾问) | 关系36·信任62(外部法律顾问) | E | 美国明尼阿波利斯·第五街多尔西律所办公室 | 金发干练职业套裙 | 严谨守界 | 已办结土耳其入籍文件归档',
  'UPSERT | NPC | [P04]马库斯·万斯 | 男·45岁·美裔白人 | 全岛总工程师 | 北星控股集团 | 关系34·信任55(直属核心工程总监) | E+ | 加拿大BC省·詹姆斯岛 | 工装安全帽 | 务实铁腕 | 全线督造十二大独立标段',
  'UPSERT | NPC | 卡勒姆·里德 | 男·42岁·苏格兰裔英国人 | 防务与特勤安保总管(退役皇家海军陆战队少校) | 北星加拿大运营公司(驻岛受雇高管) | 关系30·信任52(直属防务主官) | D+ | 加拿大BC省·詹姆斯岛 | 炭灰战术软壳夹克 | 冷峻干脆 | 率18人防务教官团队接管卡口隔离',
  'UPSERT | NPC | 索菲亚·莫雷蒂 | 女·39岁·意裔 | 首席海洋病原与病毒免疫研究员 | 北星加拿大运营公司(驻岛受雇高管) | 关系28·信任49(直属科研主官) | E | 温哥华合作实验室 | 白大褂配金丝眼镜 | 严谨敏锐 | 统筹东北生物实验站监造',
  'UPSERT | TEAM_MIL | 詹姆斯岛特勤防务与实训教官大队 | 武装安保与合成营教官团 | 卡勒姆·里德 | 18人(含6名顶私家族安保骨干＋12名欧美退役特种战术教官) | 詹姆斯岛(西湾与山腰卡口及筹建中双营区) | 合法民用防务警卫、岛内十线施工物理隔离、未来双合成营战术实训框架搭建 | 全套合法民用安防门禁、防弹勤务装备与加密通信终端 | 在岗战备',
  'UPSERT | TEAM_CIV | 詹姆斯岛通航空管与MRO机务团队 | 航空运维与重型机务 | 丹尼尔·克劳福德 | 8人(含资深塔台空管与大修技师) | 詹姆斯岛南端机场区 | 监造2150m跑道与三联大修机库 | 航空测绘仪表与机务检测套件 | 在岗',
  'UPSERT | TEAM_CIV | 东北独立海洋生物科研团队(A/B双组骨架) | 微生物与免疫科研 | 索菲亚·莫雷蒂博士 | 6人(首席研究员1名＋核心研究员5名) | 温哥华合作实验室及东北研究站 | 监造三级负压实验舱与7日缓冲隔离宿区 | 独立封闭生物安全实验室预配 | 在岗',
  'UPSERT | EQUIP_MIL | AT-802F模块化通用翼下武器与任务挂架原型 | 单兵军火 | 4套 | 高熵泛合金轻质重载快装挂架，适配AT-802F原厂强化翼梁，支持快速挂载重机枪吊舱或火箭巢 | 无限储物空间(时间静止)',
  'UPSERT | EQUIP_CIV | 瑞士百超(Bystronic)高精度数控折弯与钣金成型中心核心模块 | 工业母机产线 | 1套 | 重型高精度板材数控折弯工业母机核心 | 无限储物空间(时间静止)',
  'UPSERT | SITE | [S10]詹姆斯岛::全岛现有实景与基础资产 | 已落成实景 | 780英亩永久产权、1100m跑道、西湾重型滚装引桥码头、18栋红雪松木屋',
  'UPSERT | SITE | 詹姆斯岛::全岛运维中心(12人)与中央仓储调配团队(14人)定向招募 | 在建进度 | 10%｜面向大温哥华与阿尔伯塔工业物流圈定向招募两支独立团队，预计5月中旬签约到岗',
  'UPSERT | AI_CORE | 离线战术智脑 | 双42U异构刀片集群 | 加密专网与私密终端 | 冷静克制工程智脑 | 筛查境外灰市防务货源与封闭验货仓排期'
].join('\n'), 28);

const tm01 = Object.values(db28.teams_mil)[0];
assert.strictEqual(tm01.readiness, '在岗战备', '10-col TEAM_MIL readiness must not contain gear!');
assert.ok(tm01.duty.includes('合法民用防务警卫'), '10-col TEAM_MIL duty must capture column 7!');
assert.ok(tm01.gear.includes('全套合法民用安防门禁'), '10-col TEAM_MIL gear must capture column 8!');

const tcAero = Object.values(db28.teams_civ).find(t => t.name.includes('通航空管'));
assert.strictEqual(tcAero.state, '在岗', '10-col TEAM_CIV state must be clean "在岗"!');
assert.ok(tcAero.duty.includes('配属：航空测绘仪表与机务检测套件'), '10-col TEAM_CIV duty must preserve kit column!');

const eqPylon = db28.equips_mil['AT-802F模块化通用翼下武器与任务挂架原型'];
assert.strictEqual(eqPylon.category, '战术与军改航空器', 'Aircraft wing weapon pylon must auto-upgrade from 单兵军火 to 战术与军改航空器!');
const eqPress = Object.values(db28.equips_civ)[0];
assert.strictEqual(eqPress.category, '工业母机与能源产线', 'Shorthand 工业母机产线 must normalize to 工业母机与能源产线!');

// Verify canonicalized leader L2 boost ("索菲亚·莫雷蒂博士" -> boosts NPC "索菲亚·莫雷蒂") & L1 role circle tags
const l1Text = eng.buildL1Index(db28);
assert.ok(l1Text.includes('艾琳·莫里森(外部顾问·'), 'Eileen must be tagged 外部顾问 in L1');
assert.ok(l1Text.includes('马库斯·万斯(直属骨干·'), 'Marcus must be tagged 直属骨干 in L1 via score/role');
const ragBio = eng.retrieveAndAssemblePrompt(db28, { userQuery: '检查东北独立海洋生物科研团队的负压实验舱进度' });
assert.match(ragBio, /\[人物\] (?:\[P\d+\] )?索菲亚·莫雷蒂｜/, 'Canonicalized leader "索菲亚·莫雷蒂博士" must boost NPC "索菲亚·莫雷蒂" into L2!');
console.log('[OK] 2. 10-col TEAM_CIV/TEAM_MIL parser, EQUIP category auto-upgrade & canonical leader L2 boost verified');

// 3. Verify 4D Router precision across all 6 Floor 28 Action Cards
const floor28Mes = [
  '<div class="apoc-bar">2018.04.26｜D-479</div>',
  '正文：独自走进南崖红雪松木屋推演跨国暗线。',
  '---',
  '<details class="apoc-world"><summary>世界</summary>\n- **当前坐标**：海岛南崖主木屋\n</details>',
  '<div class="apoc-act">',
  '```1\n留在岛上过夜后，明天一早带通航总监飞赴温哥华与卡尔加里现场验机，打包敲定两架双水獭 DHC-6-400、两架贝尔 412EPI 及两架近新 AT-802F，顺道敲定临海旧船库长租。\n```',
  '```2\n通过海外加密匿名渠道接触伊斯坦布尔与梅尔辛的私营防务经纪人，先行锁定首批合成营轻重步兵火力、百万发军规弹药、双联二十三毫米高炮及轮式装甲车的货源与封闭验货仓排期。\n```',
  '```3\n返回独立工业工坊，依托空间内的原生振金与高熵泛合金立项研发「苍穹-Ⅲ型全天候空天模块化战甲」，并瞄准五月汇率震荡窗口再扩一轮金融现金池。\n```',
  '```4\n考完春季期末考并保持每日例行静默打卡，直接推进日程至 5 月 19 日暑期开启：验收运维与仓储两支新团队到岗、核查二季度工程进展，随身带齐暗线资金启程直飞境外。\n```',
  '```5\n今晚干脆留在南崖红雪松主木屋里点起壁炉，开一瓶红酒，在海峡晚风与涛声里彻底独处放松一晚。\n```',
  '```6\n叫交通艇送自己去半小时航程外的海港酒店爵士酒廊喝一杯冰镇马天尼，换换脑子顺便结识本地航运与艺术圈的新面孔。\n```',
  '</div>'
].join('\n');

const r1 = eng.compute4DWorldbookRouteSeed(db28, { userQuery: '1', prevAiMes: floor28Mes }).codes;
assert.ok(r1.includes('C3') && !r1.includes('A4') && !r1.includes('I') && !r1.includes('F2'), 'Card 1 ("留在岛上过夜后...验机") must route C3 without A4, F2, or NSFW I: ' + r1);

const r2 = eng.compute4DWorldbookRouteSeed(db28, { userQuery: '2', prevAiMes: floor28Mes }).codes;
assert.ok(r2.includes('A4') && r2.includes('H4'), 'Card 2 (defense broker + heavy weapons/ammo) MUST route A4 + H4: ' + r2);

const r3 = eng.compute4DWorldbookRouteSeed(db28, { userQuery: '3', prevAiMes: floor28Mes }).codes;
assert.ok(r3.includes('H2') && r3.includes('A2') && !r3.includes('A4'), 'Card 3 (armor R&D + finance) must route H2 + A2 without A4: ' + r3);

const r4 = eng.compute4DWorldbookRouteSeed(db28, { userQuery: '4', prevAiMes: floor28Mes }).codes;
assert.ok(r4.includes('A3') && r4.includes('H1') && !r4.includes('A4'), 'Card 4 (time-skip + new teams onboarding + bare dark-line funds without arms keywords) routes A3 + H1 without false-triggering A4: ' + r4);

const r56 = eng.compute4DWorldbookRouteSeed(db28, { userQuery: '5 6', prevAiMes: floor28Mes }).codes;
assert.ok(!r56.includes('I'), 'Solo relaxation Cards 5 & 6 must NOT false-trigger NSFW module I: ' + r56);
console.log('[OK] 3. 4D Router verified 100% across all 6 Floor 28 action cards (A4+H4 dark-line, A3 onboarding, 0 NSFW leak)');

// 4. Frontend DOM & Touch/Click/Iframe-Reload/Trailing-System-Mes Stress Test
function runFrontendEdgeSim() {
  const docListeners = {};
  const winListeners = {};
  let chatEl = null; // Starts NULL before DOM mount!
  let sendTa = null; // Starts NULL before DOM mount!
  let storyMesEl = null;
  let trailingSysMesEl = null;
  const eventMap = {};
  let mutCallback = null;

  const hostWin = {
    HTMLTextAreaElement: function () {},
    Event: class { constructor(t, opts) { this.type = t; this.bubbles = Boolean(opts?.bubbles); } },
    MutationObserver: class {
      constructor(cb) { mutCallback = cb; }
      observe() {}
      disconnect() { if (mutCallback) mutCallback = null; }
    },
    ResizeObserver: class { observe() {} disconnect() {} },
    setTimeout: (fn) => { fn(); return 1; },
    clearTimeout: () => {},
    requestAnimationFrame: (fn) => { fn(); return 1; },
    cancelAnimationFrame: () => {},
    getSelection: () => 'stale text selection on Fold 8',
    document: {
      addEventListener(ev, fn) { (docListeners[ev] = docListeners[ev] || []).push(fn); },
      removeEventListener(ev, fn) {
        if (docListeners[ev]) docListeners[ev] = docListeners[ev].filter(x => x !== fn);
      },
      getElementById(id) { return id === 'chat' ? chatEl : null; },
      querySelector(sel) { return sel === '#send_textarea' ? sendTa : null; },
      querySelectorAll(sel) {
        if (sel.includes(':not([is_system="true"])')) return storyMesEl ? [storyMesEl] : [];
        if (sel === '#chat .mes:not([is_user="true"])') return [storyMesEl, trailingSysMesEl].filter(Boolean);
        return [];
      },
      createElement() {
        return { className: '', open: false, querySelectorAll: () => [], querySelector: () => null };
      }
    },
    SillyTavern: {
      getContext() {
        return {
          characterId: 0,
          characters: [{ name: '末日大世界' }],
          chatId: 'audit_chat',
          chat: [{ is_user: false, mes: 'opener' }, { is_user: true, mes: '1' }, { is_user: false, mes: floor28Mes }],
          chatMetadata: {},
          setExtensionPrompt() {},
          eventTypes: {}, // Intentionally EMPTY to verify string-literal fallbacks!
          eventSource: {
            on(ev, fn) { (eventMap[ev] = eventMap[ev] || []).push(fn); },
            removeListener(ev, fn) {
              if (eventMap[ev]) eventMap[ev] = eventMap[ev].filter(x => x !== fn);
            }
          }
        };
      }
    }
  };
  hostWin.parent = hostWin;
  let taInternalVal = '';
  Object.defineProperty(hostWin.HTMLTextAreaElement.prototype, 'value', {
    get() { return taInternalVal; },
    set(v) { taInternalVal = String(v); }
  });

  // Boot iframe #1, #2, #3 in sequence (simulating 3 TavernHelper 8-layer modular hot-reloads on same window.parent!)
  const bundledScripts = card.data.extensions.tavern_helper.scripts;
  for (let reload = 1; reload <= 3; reload++) {
    for (const s of bundledScripts) {
      const iframeWin = Object.create(hostWin);
      iframeWin.parent = hostWin;
      iframeWin.addEventListener = (ev, fn) => { (winListeners[ev] = winListeners[ev] || []).push(fn); };
      vm.runInNewContext(s.content, { window: iframeWin, globalThis: iframeWin, console, queueMicrotask }, { filename: s.id + '.js' });
    }
  }
  assert.strictEqual((docListeners.click || []).length, 1, 'Reloading iframe 3x must leave EXACTLY 1 click listener (zero double-toggle leak)!');
  assert.strictEqual((docListeners.touchend || []).length, 1, 'Reloading iframe 3x must leave EXACTLY 1 touchend listener!');
  assert.ok((eventMap.chatLoaded || []).length === 1 && (eventMap.character_message_rendered || []).length === 1, 'Fallback ST events must bind cleanly with 0 duplicates!');

  // Now mount #chat, #send_textarea, storyMesEl (Floor 28), AND a trailing system toast .mes AFTER script boot!
  chatEl = {
    clientWidth: 800, clientHeight: 900, offsetHeight: 900, scrollHeight: 4000, scrollTop: 3100,
    addEventListener() {}, removeEventListener() {}
  };
  sendTa = Object.create(hostWin.HTMLTextAreaElement.prototype);
  sendTa.id = 'send_textarea';
  sendTa.ownerDocument = hostWin.document;
  sendTa.dispatchEvent = (ev) => {
    ev.target = sendTa;
    for (const fn of (docListeners[ev.type] || [])) fn(ev);
  };

  const actContainer = {};
  const pres = [1, 2, 3, 4, 5, 6].map(n => {
    const cls = new Set();
    const p = {
      className: '',
      classList: {
        contains: c => cls.has(c),
        add: c => cls.add(c),
        remove: c => cls.delete(c),
        toggle: (c, f) => { const on = f !== undefined ? Boolean(f) : !cls.has(c); if (on) cls.add(c); else cls.delete(c); }
      },
      querySelector: s => (s === 'code' ? { className: `custom-language-${n}` } : null),
      closest: s => {
        if (s.includes('code-copy')) return null;
        if (s.includes('pre')) return p;
        if (s.includes('apoc-act')) return actContainer;
        if (s.includes('.mes')) return storyMesEl;
        return null;
      }
    };
    return p;
  });
  actContainer.querySelectorAll = () => pres;
  const mesTextEl = {
    children: [],
    getBoundingClientRect: () => ({ top: 0 }),
    querySelector: s => (s.includes('apoc-act') ? actContainer : null),
    querySelectorAll: s => (s.includes('pre') ? pres : []),
    appendChild() {},
    insertBefore() {}
  };
  storyMesEl = {
    contains: n => pres.includes(n),
    querySelector: s => {
      if (s === '.mes_text') return mesTextEl;
      if (s.includes('apoc-act')) return actContainer;
      return null;
    },
    querySelectorAll: s => (s.includes('pre') ? pres : [])
  };
  trailingSysMesEl = {
    contains: () => false,
    querySelector: () => null,
    querySelectorAll: () => []
  };

  // Trigger APP_READY after late DOM mount
  for (const fn of (eventMap.app_ready || [])) fn();
  assert.ok(typeof mutCallback === 'function', 'Late-mounted #chat must attach childList MutationObserver on APP_READY!');

  // Test A: Mobile touch tap with 6px finger micro-jitter followed 80ms later by synthesized click -> MUST fill "1" ONCE!
  sendTa.value = '';
  for (const fn of (docListeners.touchstart || [])) fn({ target: pres[0], touches: [{ clientX: 120, clientY: 500 }] });
  for (const fn of (docListeners.touchmove || [])) fn({ target: pres[0], touches: [{ clientX: 126, clientY: 505 }] });
  for (const fn of (docListeners.touchend || [])) fn({ target: pres[0], changedTouches: [{ clientX: 126, clientY: 505 }], preventDefault() {}, stopPropagation() {} });
  assert.strictEqual(sendTa.value, '1', 'Clean touch tap with 6px micro-jitter must immediately fill "1"!');
  // Browser fires synthesized click right after touchend:
  for (const fn of (docListeners.click || [])) fn({ target: pres[0], preventDefault() {}, stopPropagation() {} });
  assert.strictEqual(sendTa.value, '1', 'Synthesized click after touchend must be deduplicated (never toggle back to empty)!');

  // Test B: Touch scroll drag (dy = 35px > 14px) on Card 2 -> MUST NOT fill Card 2!
  for (const fn of (docListeners.touchstart || [])) fn({ target: pres[1], touches: [{ clientX: 120, clientY: 500 }] });
  for (const fn of (docListeners.touchmove || [])) fn({ target: pres[1], touches: [{ clientX: 122, clientY: 535 }] });
  for (const fn of (docListeners.touchend || [])) fn({ target: pres[1], changedTouches: [{ clientX: 122, clientY: 535 }], preventDefault() {}, stopPropagation() {} });
  assert.strictEqual(sendTa.value, '1', 'Touch scroll drag must never accidentally toggle an action card!');

  // Test C: Rapid consecutive tap on Card 2 (even 0ms after tapping Card 1!) with pre-existing custom user text -> lossless prepend & reversible toggle!
  sendTa.value = '顺便核查一下港口吊机租约';
  for (const fn of (docListeners.click || [])) fn({ target: pres[1], preventDefault() {}, stopPropagation() {} });
  assert.strictEqual(sendTa.value, '2 顺便核查一下港口吊机租约', 'Tapping Card 2 must preserve pre-existing custom user text even 0ms after tapping Card 1!');
  for (const fn of (docListeners.click || [])) fn({ target: pres[1], preventDefault() {}, stopPropagation() {} });
  assert.strictEqual(sendTa.value, '顺便核查一下港口吊机租约', 'Tapping Card 2 again must cleanly untoggle 2 and restore custom user text!');
}

runFrontendEdgeSim();
console.log('[OK] 4. Frontend late-DOM mount, 3x iframe reload disposal, trailing sys .mes, touch-tap dedupe & custom-text preservation verified 100%');

// 5. Optional Live Snapshot Metadata Self-Heal Verification (opt-in via env vars)
const liveMetaPath = process.env.APOC_LIVE_META_F28_PATH || '';
const floorsTxtPath = process.env.APOC_LIVE_FLOOR28_PATH || '';
if (liveMetaPath && fs.existsSync(liveMetaPath)) {
  const meta = JSON.parse(fs.readFileSync(liveMetaPath, 'utf8'));
  const rawSavedDb = meta.apoc_v31_db;
  if (rawSavedDb && floorsTxtPath && fs.existsSync(floorsTxtPath)) {
    const fl28 = fs.readFileSync(floorsTxtPath, 'utf8');
    const healed = eng.rebuildDbFromChat([
      { is_user: false, mes: 'opener' },
      { is_user: true, mes: '【末日大世界·生存档案】无限储物空间 每日打卡系统 斯塔克·漫威尖端工程智慧 开局时间锚点：2017年8月18日' },
      { is_user: false, mes: fl28 }
    ]);
    for (const tc of Object.values(healed.teams_civ)) {
      assert.ok(!String(tc.state || '').includes('｜'), `Team ${tc.name} still had shifted state: ${tc.state}`);
    }
    for (const tm of Object.values(healed.teams_mil)) {
      assert.ok(!String(tm.readiness || '').includes('｜'), `Mil team ${tm.name} still had shifted readiness: ${tm.readiness}`);
      assert.ok(tm.duty && tm.gear && tm.duty !== tm.gear, `Mil team ${tm.name} must separate duty and gear`);
    }
    console.log('[OK] 5. Live Floor 28 snapshot replayed & verified 0 shifted team columns!');
  } else {
    console.log('[SKIP] 5. Set APOC_LIVE_FLOOR28_PATH to verify optional Floor 28 snapshot');
  }
} else {
  console.log('[SKIP] 5. Set APOC_LIVE_META_F28_PATH to verify optional Floor 28 metadata snapshot');
}
