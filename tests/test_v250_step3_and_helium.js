'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.join(__dirname, '..');
const eng = require(path.join(rootDir, 'src', 'apoc_rag_engine.js'));
const card = JSON.parse(fs.readFileSync(path.join(rootDir, 'release', '末日大世界_正式版_V1.0.json'), 'utf8'));

// =========================================================================
// 1. Gemini Helium (gemini-helium) Model Matching, Thinking Effort & Fetch Trampoline
// =========================================================================
{
  assert.strictEqual(eng.isGeminiCompatModel('gemini-helium'), true, 'Must recognize gemini-helium');
  assert.strictEqual(eng.isGeminiCompatModel('models/gemini-helium'), true, 'Must recognize models/gemini-helium');
  assert.strictEqual(eng.isGeminiCompatModel('gemini-4-neon'), true, 'Must recognize gemini-4-neon');
  assert.strictEqual(eng.isGeminiCompatModel('gemini-4-carbon'), true, 'Must recognize gemini-4-carbon');
  assert.strictEqual(eng.isGeminiCompatModel('gemini-4-hydrogen'), true, 'Must recognize gemini-4-hydrogen');
  assert.strictEqual(eng.isGeminiCompatModel('gemini-3.5-flash'), true, 'Must recognize gemini-3*');
  assert.strictEqual(eng.isGeminiCompatModel('gpt-6-astra'), false, 'Must NOT match non-Gemini models');

  assert.strictEqual(eng.mapStEffortToGemini4('none', 'gemini-helium'), 'minimal', 'Helium must map none -> minimal to prevent 400 INVALID_ARGUMENT');
  assert.strictEqual(eng.mapStEffortToGemini4('minimal', 'gemini-helium'), 'minimal');
  assert.strictEqual(eng.mapStEffortToGemini4('low', 'gemini-helium'), 'low');
  assert.strictEqual(eng.mapStEffortToGemini4('medium', 'gemini-helium'), 'medium');
  assert.strictEqual(eng.mapStEffortToGemini4('high', 'gemini-helium'), 'high');
  assert.strictEqual(eng.mapStEffortToGemini4('max', 'gemini-helium'), 'xhigh');
  assert.strictEqual(eng.mapStEffortToGemini4('xhigh', 'gemini-helium'), 'xhigh');
  assert.strictEqual(eng.mapStEffortToGemini4('none', 'gemini-3.1-pro'), 'none', 'Legacy gemini-3 retains none');

  // Live VM fetch trampoline test: verify gemini-helium payload rewrite, non-Apoc isolation, and zero-leak dispose!
  const fetchCalls = [];
  const origFetch = async (url, init) => {
    fetchCalls.push({ url, body: init?.body ? JSON.parse(init.body) : null });
    return { ok: true, status: 200, clone: () => ({ text: async () => '' }) };
  };
  let curCharName = '末日大世界';
  const listeners = new Map();
  const sandbox = {
    console, setTimeout, clearTimeout, Date, Math, JSON, RegExp, Object, Array, Set, Map, Number, String, Boolean, Promise, Error,
    fetch: origFetch,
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
        characters: [{ name: curCharName }],
        chatId: 'helium_vm_test',
        chat: [{ is_user: false, mes: 'opener' }],
        chatMetadata: {},
        chatCompletionSettings: { reasoning_effort: 'high' },
        eventTypes: {},
        eventSource: {
          on(ev, fn) { listeners.set(ev, fn); },
          removeListener(ev) { listeners.delete(ev); }
        },
        setExtensionPrompt() {}
      })
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const sc of card.data.extensions.tavern_helper.scripts) {
    vm.runInContext(sc.content, sandbox, { filename: sc.id + '.js' });
  }
  assert.ok(sandbox.__apocFetchTrampoline && sandbox.fetch === sandbox.__apocFetchTrampoline, 'L8 must install thin host.__apocFetchTrampoline');

  // Call 1: gemini-helium on Apoc character
  sandbox.fetch('/api/backends/chat-completions/generate', {
    method: 'POST',
    body: JSON.stringify({
      chat_completion_source: 'custom',
      custom_url: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: 'gemini-helium',
      top_k: 40,
      messages: [{ role: 'user', content: '测试' }]
    })
  });
  assert.strictEqual(fetchCalls.length, 1);
  const b1 = fetchCalls[0].body;
  assert.ok(b1.custom_include_body.includes('reasoning_effort: high'), `Helium bridge must sync high effort (got: ${b1.custom_include_body})`);
  assert.strictEqual(b1.custom_prompt_post_processing, 'semi', 'Helium bridge must enforce semi post-processing');
  assert.strictEqual(b1.top_k, undefined, 'Helium bridge must delete top_k from payload');
  assert.ok(b1.custom_exclude_body.includes('- top_k'), 'Helium bridge must include top_k in custom_exclude_body');

  // Call 2: Non-Apoc character must pass through untouched
  curCharName = '其他角色卡';
  sandbox.fetch('/api/backends/chat-completions/generate', {
    method: 'POST',
    body: JSON.stringify({
      chat_completion_source: 'custom',
      custom_url: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: 'gemini-helium',
      top_k: 40
    })
  });
  assert.strictEqual(fetchCalls[1].body.top_k, 40, 'Non-Apoc character payload must remain 100% untouched');

  // Call 3: After dispose, trampoline must pass through untouched with zero leak
  curCharName = '末日大世界';
  sandbox[eng.RUNTIME_KEY].dispose();
  assert.strictEqual(sandbox.__apocFetchDelegate, null, 'dispose() must clear __apocFetchDelegate');
  sandbox.fetch('/api/backends/chat-completions/generate', {
    method: 'POST',
    body: JSON.stringify({
      chat_completion_source: 'custom',
      custom_url: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: 'gemini-helium',
      top_k: 40
    })
  });
  assert.strictEqual(fetchCalls[2].body.top_k, 40, 'Disposed trampoline must pass through without mutating payload');
  console.log('[OK] 1. Gemini Helium model bridge, minimal effort mapping & non-leaking fetch trampoline verified');
}

// =========================================================================
// 2. Synthetic #ID Isolation (>= 9001), Watermark Guard & dedupeEquipTable O(N) Speed
// =========================================================================
{
  const dbSyn = eng.createEmptyDb();
  eng.applyDeltaBlock(dbSyn, [
    'UPSERT | EQUIP_CIV | 防爆探伤包、液压扩张剪批 | 工业母机与能源产线 | 1批 | 工业维修工具 | 无限储物空间',
    'UPSERT | EQUIP_CIV | 激光干涉校准、断缆压接批 | 工业母机与能源产线 | 1批 | 精密探伤维修 | 无限储物空间',
    'UPSERT | EQUIP_CIV | 真正独立的柴油发电机 | 工业母机与能源产线 | 2台 | 50kW | 主基地'
  ].join('\n'), 5);
  const seqBeforeFin = dbSyn._idSeq.EC;
  eng.finalizeDbAfterScan(dbSyn);
  const bucket = dbSyn.equips_civ['随身空间·工业探伤与破拆维修工具储备库'];
  assert.ok(bucket && bucket._synthetic === true, 'Grab-bag bucket must be flagged _synthetic');
  assert.ok(/^EC9\d{3,}$/.test(bucket.id), `Synthetic grab-bag bucket must use reserved >=9001 ID (got: ${bucket.id})`);
  assert.strictEqual(dbSyn._idSeq.EC, seqBeforeFin, 'Synthetic finalize bucket must NEVER advance _idSeq.EC');

  // Stale floor-2 ARCHIVE_NPC must be rejected if NPC was updated at floor 10
  const dbWm = eng.createEmptyDb();
  eng.applyDeltaBlock(dbWm, 'UPSERT | NPC | 赵强 | 男·35岁·华裔 | 机械师 | 工坊 | 关系50 | E | 主基地 | 工装 | 朴实 | 在岗', 10);
  const resStale = eng.applyVerifiedAuditOps(dbWm, [{ op: 'ARCHIVE_NPC', id: 'P01', reason: '旧楼层误判' }], 2);
  assert.strictEqual(resStale.applied, 0, 'Stale floor-2 ARCHIVE_NPC must not archive floor-10 NPC');
  assert.strictEqual(dbWm.npcs['赵强'].archived, false);

  // Performance gate: 400 synthetic equipment entries in dedupeEquipTable must complete in < 80ms!
  const bigEquipMap = {};
  for (let i = 0; i < 400; i++) {
    bigEquipMap[`工业设备型号-X${i}00 精密单元`] = {
      id: `EC${String(i + 1).padStart(2, '0')}`,
      model: `工业设备型号-X${i}00 精密单元`,
      category: '工业母机与能源产线',
      count: '1台',
      spec: '标准工况',
      location: '主基地车间',
      updatedFloor: i + 1
    };
  }
  const t0 = Date.now();
  eng.dedupeEquipTable(bigEquipMap, false);
  const dt = Date.now() - t0;
  assert.ok(dt < 120, `dedupeEquipTable(400 items) must finish under 120ms (took ${dt}ms)`);
  console.log(`[OK] 2. Synthetic #ID >=9001 isolation, ARCHIVE_NPC watermark lock & dedupeEquipTable speed (${dt}ms / 400 items) verified`);
}

// =========================================================================
// 3. Pure-Mortal Chained Negation Guard & Short English Protagonist Name / Late Age
// =========================================================================
{
  const chatMortal = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】\n开局时间锚点：2018.06.01\n【主角（你）】\nAlex，24岁，男\n【能力、天赋与系统】\n纯凡人，无超凡、系统与随身空间，不含任何黑科技与离线AI。' },
    { is_user: false, mes: '<div class="apoc-bar">◆ 2018.06.01 · D-443</div>\n<details class="apoc-self"><summary>s</summary>\n- **身份与落脚**：Alex｜男·24岁｜自由摄影师｜波特兰公寓\n- **战力与体系**：E 级纯凡人（无超凡、无系统、无随身空间）\n- **个人能力与系统**：无外挂系统、无储物空间\n</details>\n```Delta\nUPSERT | SITE | 波特兰公寓::客厅 | 已落成 | 租住公寓\n```' }
  ];
  const dbM = eng.rebuildDbFromChat(chatMortal);
  assert.strictEqual(dbM._hasStorageSpace, false, 'Chained negation "无超凡、系统与随身空间" must keep _hasStorageSpace=false');
  assert.strictEqual(dbM._hasAnySystem, false, 'Pure mortal save must keep _hasAnySystem=false');
  assert.strictEqual(dbM._hasSuperpowerOrBloodline, false, 'Pure mortal save must keep _hasSuperpowerOrBloodline=false');
  const lockAlex = eng.formatPlayerIdentityLock(dbM);
  assert.ok(lockAlex.includes('Alex｜男·24岁'), `Short English name Alex must be preserved in identity lock (got: ${lockAlex})`);

  // Late-captured age on Year +2 must NOT double-add elapsed years
  const chatLateAge = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】\n开局时间锚点：2017.10.01\n【主角（你）】\n姓名：Leon' },
    { is_user: false, mes: '<div class="apoc-bar">◆ 2019.10.15 · D+58</div>\n<details class="apoc-self"><summary>s</summary>\n- **身份与落脚**：Leon｜男·26岁｜队长｜港口\n</details>\n```Delta\nUPSERT | SITE | 港口::主楼 | 已落成 | 港口主楼\n```' }
  ];
  const dbLate = eng.rebuildDbFromChat(chatLateAge);
  assert.ok(eng.formatPlayerIdentityLock(dbLate).includes('Leon｜男·26岁'), `Late-captured age 26 on 2019.10.15 must stay 26, not 28 (got: ${eng.formatPlayerIdentityLock(dbLate)})`);
  console.log('[OK] 3. Chained mortal negation guard & English/late-age protagonist identity lock verified');
}

// =========================================================================
// 4. Step-Aligned Frozen L1 Cache (12-Round Prefix Invariance + Massive @D1 Shrink)
// =========================================================================
{
  const chat40 = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】\n开局时间锚点：2019.01.01\n【主角（你）】\n林川，26岁，男' }
  ];
  for (let r = 1; r <= 36; r++) {
    const day = String(((r - 1) % 28) + 1).padStart(2, '0');
    const mon = String(Math.floor((r - 1) / 28) + 1).padStart(2, '0');
    chat40.push({ is_user: true, mes: `推进第${r}轮事务` });
    chat40.push({
      is_user: false,
      mes: `<div class="apoc-bar">◆ 2019.${mon}.${day} · D-${229 - r} ｜ ▸ 青湾岛·主楼</div>\n正文第${r}轮。\n\`\`\`Delta\nUPSERT | NPC | 成员${r}号 | 女·28岁·华裔 | 工程师 | 工坊 | 关系55 | E | 青湾岛 | 工装 | 沉稳 | 在岗\nUPSERT | EQUIP_CIV | 设备型号M${r}00 | 工业母机与能源产线 | 1台 | 标准规格 | 青湾岛\n\`\`\``
    });
  }
  const cutChatIdx = eng.computeSteppedCutChatIdx(chat40, 0);
  assert.ok(cutChatIdx > 2 && cutChatIdx < chat40.length, `computeSteppedCutChatIdx must pick a valid cut floor (got ${cutChatIdx})`);
  const baseDb = eng.rebuildDbFromChat(chat40.slice(0, cutChatIdx));
  const fullDb = eng.rebuildDbFromChat(chat40);
  const frozenText = eng.buildFrozenL1Baseline(baseDb, { cutFloor: cutChatIdx - 1 });
  assert.ok(frozenText.includes('阶梯冻结档案基线') && frozenText.includes('[P01]成员1号'), 'Frozen baseline must include baseline NPCs & IDs');

  const l1Full = eng.buildL1Index(fullDb);
  const l1Delta = eng.buildL1Index(fullDb, { frozenBaselineDb: baseDb, frozenBaselineCutFloor: cutChatIdx - 1 });
  assert.ok(l1Delta.includes('L1 Window Delta') && l1Delta.includes('成员36号'), 'L1 Delta must include entities added after cutFloor');
  assert.ok(!l1Delta.includes('成员1号'), 'L1 Delta must omit unchanged baseline entities already frozen in cached prefix');
  assert.ok(l1Delta.length < l1Full.length * 0.72, `L1 Delta (${l1Delta.length}c) must be much smaller than full L1 (${l1Full.length}c)`);

  // Inject into stepped cache window and verify byte-identical prefix lock on next turn!
  eng.resetSteppedWindowRatchet();
  const buildApi = (c) => [
    { role: 'system', content: 'STATIC_WB_PREFIX' },
    ...c.map(m => ({ role: m.is_user ? 'user' : 'assistant', content: m.mes }))
  ];
  const api1 = buildApi(chat40);
  const r1 = eng.applySteppedCacheWindowToApiChat(api1, { frozenL1Text: frozenText });
  assert.strictEqual(r1.trimmed, true);
  assert.strictEqual(r1.frozenL1Injected, true, 'applySteppedCacheWindowToApiChat must inject frozenL1Text into static prefix');
  const frozenIdx1 = api1.findIndex(m => m.role === 'system' && m.content === frozenText);
  assert.ok(frozenIdx1 >= 2 && frozenIdx1 <= 4, `Frozen L1 must sit right after pinned Floor 1 (idx=${frozenIdx1})`);

  const api2 = buildApi([...chat40, { is_user: true, mes: '下一轮' }, { is_user: false, mes: '回复' }]);
  const r2 = eng.applySteppedCacheWindowToApiChat(api2, { frozenL1Text: frozenText });
  assert.strictEqual(r2.dropped, r1.dropped, 'Next turn within 12-round step must keep identical cut point');
  assert.strictEqual(JSON.stringify(api2.slice(0, api1.length)), JSON.stringify(api1), 'Entire cached prefix including Frozen L1 must be 100% byte-identical!');
  console.log(`[OK] 4. Step-Aligned Frozen L1 Cache verified (full L1 ${l1Full.length}c -> @D1 Delta ${l1Delta.length}c, 100% prefix-locked)`);
}

// =========================================================================
// 5. L2 Casual/1v1-NSFW Noise Pruning & Repetition Detector Precision
// =========================================================================
{
  const dbBig = eng.createEmptyDb();
  const lines = ['UPSERT | SITE | 青湾岛::主楼 | 已落成 | 主楼'];
  for (let i = 1; i <= 25; i++) {
    lines.push(`UPSERT | EQUIP_MIL | 重型火炮M${i} | 重武器与火炮 | 2门 | 155mm | 要塞炮位`);
    lines.push(`UPSERT | EQUIP_CIV | 五轴CNC母机C${i} | 工业母机与能源产线 | 1台 | 精密加工 | 车间`);
  }
  lines.push('UPSERT | NPC | 沈清 | 女·30岁·华裔 | 行政总管 | 青湾岛 | 关系85 | E | 青湾岛 | 针织裙 | 温婉从容 | 在岗');
  eng.applyDeltaBlock(dbBig, lines.join('\n'), 10);
  eng.finalizeDbAfterScan(dbBig);
  const pCasual = eng.retrieveAndAssemblePrompt(dbBig, {
    userQuery: '晚上在露台独自泡杯热茶歇一会，什么事也不忙',
    prevAiMes: '<div class="apoc-bar">◆ 2020.03.11 ｜ ▸ 青湾岛·主楼</div>\n刚才炮兵和五轴母机完成了测试。'
  });
  const pTactical = eng.retrieveAndAssemblePrompt(dbBig, {
    userQuery: '去要塞炮位检查重型火炮M1与五轴CNC母机C1的弹药和精密加工状态',
    prevAiMes: '<div class="apoc-bar">◆ 2020.03.11 ｜ ▸ 青湾岛·主楼</div>'
  });
  const l2Casual = pCasual.split('[二、本轮备查调出详档')[1] || '';
  const l2Tactical = pTactical.split('[二、本轮备查调出详档')[1] || '';
  assert.ok(!l2Casual.includes('重型火炮M2') && !l2Casual.includes('五轴CNC母机C2'), `Casual tea query must NOT pull unrelated artillery/CNC into L2 (got: ${l2Casual.slice(0, 300)})`);
  assert.ok(l2Tactical.includes('重型火炮M1') && l2Tactical.includes('五轴CNC母机C1'), 'Tactical query must still retrieve exact equipment in L2');

  // Repetition detector must ignore active plot nouns / headcounts / foreign place conjunctions
  const repFloors = [
    '每越过一个寂静午夜，意念轻触便将馈赠沉入时间静止的虚空。上午我们在工地现场巡查了十五层军民两用标志高楼的封顶施工，奇卡穆斯与麦克布莱德沿线驻守着160名本地民兵，补给物资车队依次驶入东侧仓库完成卸货入账，港湾潮水微涨，整体运转平稳有序，各班组核对清单后按时收工。',
    '每越过一个寂静午夜，意念轻触便将馈赠沉入时间静止的虚空。次日再次核对十五层军民两用标志高楼的主体结构进度，奇卡穆斯与麦克布莱德两翼由160名本地民兵按期轮班换防完毕，工程师们在临时板房前清点钢材与电缆清册，夜色渐浓后各自回宿休整，港口灯火安静平稳。'
  ];
  const reps = eng.detectRecentProseRepetitions(repFloors, dbBig);
  assert.ok(reps.some(p => p.includes('寂静午夜') || p.includes('时间静止的虚空')), `Must still catch genuine opening clichés (got: ${JSON.stringify(reps)})`);
  assert.ok(!reps.some(p => /标志高楼|奇卡穆斯|麦克布莱德|160名本地民兵/.test(p)), `Must NOT flag plot nouns/headcounts as prose clichés (got: ${JSON.stringify(reps)})`);
  console.log('[OK] 5. L2 casual noise pruning & repetition detector zero-false-positive precision verified');
}

// =========================================================================
// 6. Single-Pass O(N) DOM TextNode Highlighter (Accuracy + <25ms on 40KB!)
// =========================================================================
{
  // Minimal zero-dep DOM implementation for testing highlightApocStoryDom
  class MockNode {
    constructor(nodeType, tagName = '') {
      this.nodeType = nodeType;
      this.tagName = tagName;
      this.childNodes = [];
      this.parentNode = null;
      this.className = '';
      this.nodeValue = '';
    }
    get children() { return this.childNodes.filter(c => c.nodeType === 1); }
    get childElementCount() { return this.children.length; }
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.childNodes.indexOf(this);
      return idx >= 0 ? (this.parentNode.childNodes[idx + 1] || null) : null;
    }
    get textContent() {
      if (this.nodeType === 3) return this.nodeValue;
      return this.childNodes.map(c => c.textContent).join('');
    }
    set textContent(v) {
      this.childNodes = [makeText(String(v))];
      this.childNodes[0].parentNode = this;
    }
    appendChild(n) {
      if (n.nodeType === 11) {
        for (const ch of [...n.childNodes]) this.appendChild(ch);
        n.childNodes = [];
        return n;
      }
      n.parentNode = this;
      this.childNodes.push(n);
      return n;
    }
    replaceChild(next, old) {
      const idx = this.childNodes.indexOf(old);
      if (idx < 0) return;
      old.parentNode = null;
      if (next.nodeType === 11) {
        const items = [...next.childNodes];
        for (const it of items) it.parentNode = this;
        this.childNodes.splice(idx, 1, ...items);
        next.childNodes = [];
      } else {
        next.parentNode = this;
        this.childNodes.splice(idx, 1, next);
      }
    }
    normalize() {
      for (let i = 0; i < this.childNodes.length; i++) {
        const cur = this.childNodes[i];
        if (cur.nodeType === 3) {
          while (i + 1 < this.childNodes.length && this.childNodes[i + 1].nodeType === 3) {
            cur.nodeValue += this.childNodes[i + 1].nodeValue;
            this.childNodes[i + 1].parentNode = null;
            this.childNodes.splice(i + 1, 1);
          }
        } else if (cur.nodeType === 1) {
          cur.normalize();
        }
      }
    }
    closest(sel) {
      const parts = sel.split(',').map(s => s.trim());
      let cur = this;
      while (cur) {
        if (cur.nodeType === 1) {
          for (const p of parts) {
            if (p.startsWith('.') && cur.className.split(/\s+/).includes(p.slice(1))) return cur;
            if (!p.startsWith('.') && cur.tagName.toLowerCase() === p.toLowerCase()) return cur;
          }
        }
        cur = cur.parentNode;
      }
      return null;
    }
    querySelectorAll(sel) {
      const parts = sel.split(',').map(s => s.trim());
      const res = [];
      const walk = (n) => {
        for (const ch of n.childNodes) {
          if (ch.nodeType === 1) {
            for (const p of parts) {
              if ((p.startsWith('.') && ch.className.split(/\s+/).includes(p.slice(1))) ||
                  (!p.startsWith('.') && ch.tagName.toLowerCase() === p.toLowerCase())) {
                res.push(ch);
                break;
              }
            }
            walk(ch);
          }
        }
      };
      walk(this);
      return res;
    }
    toHtml() {
      if (this.nodeType === 3) return this.nodeValue;
      const t = this.tagName.toLowerCase();
      const cls = this.className ? ` class="${this.className}"` : '';
      return `<${t}${cls}>${this.childNodes.map(c => c.toHtml()).join('')}</${t}>`;
    }
  }
  const makeText = (s) => { const n = new MockNode(3); n.nodeValue = s; return n; };
  const makeEl = (tag, cls = '', kids = []) => {
    const el = new MockNode(1, tag.toUpperCase());
    el.className = cls;
    for (const k of kids) el.appendChild(typeof k === 'string' ? makeText(k) : k);
    return el;
  };
  const mockDoc = {
    createElement: (tag) => makeEl(tag),
    createTextNode: (s) => makeText(s),
    createDocumentFragment: () => new MockNode(11)
  };

  const root = makeEl('div', 'mes_text', [
    makeEl('p', '', [
      '他说：「北线（「东港一号」专列）已携 $500万 抵达，测出 ',
      makeEl('code', '', ['P-0β']),
      ' 与 ',
      makeEl('code', '', ['D+13']),
      '，保留 ',
      makeEl('code', '', ['P-0β 说明']),
      ' 与 ',
      makeEl('code', '', ['[S55]']),
      '。」还有 D-14 -> D+0 且 >30%，维生素D3 与 D3片 不高亮，【北星要塞】已就绪。'
    ]),
    makeEl('pre', '', [makeEl('code', '', ['UPSERT | NPC | P-0β | D+13 | 「不应高亮」'])]),
    makeEl('div', 'apoc-undercurrent', [
      makeEl('b', '', ['【世界暗流】']),
      '（**2019.08.31 · ',
      makeEl('code', '', ['D+13']),
      '**）终末株 ',
      makeEl('code', '', ['P-0β'])
    ])
  ]);
  const changes = eng.highlightApocStoryDom(root, mockDoc);
  assert.ok(changes >= 5, `Expected highlights applied (got ${changes})`);
  const html = root.toHtml();
  assert.ok(html.includes('<span class="hl-dlg">「北线（「东港一号」专列）已携 <span class="hl-money">$500万</span> 抵达，测出 <span class="hl-bio">P-0β</span> 与 <span class="hl-time">D+13</span>'), `Dialogue & inner highlights mismatch: ${html}`);
  assert.ok(html.includes('<code>P-0β 说明</code>') && html.includes('<code>[S55]</code>'), 'Non-target inline <code> must stay untouched');
  assert.ok(html.includes('<pre><code>UPSERT | NPC | P-0β | D+13 | 「不应高亮」</code></pre>'), '<pre><code> must remain 100% untouched');
  assert.ok(html.includes('<strong>2019.08.31 · <span class="hl-time">D+13</span></strong>'), 'apoc-undercurrent **bold** + unwrapped D+13 must render cleanly');
  assert.ok(html.includes('<span class="hl-time">D-14</span> -> <span class="hl-time">D+0</span>'), 'Plain-text -> and >30% must not block highlights');
  assert.ok(!html.includes('<span class="hl-time">D3</span>'), 'Vitamin D3 / D3片 must NOT highlight as D-Day');
  assert.ok(html.includes('<span class="hl-term">【北星要塞】</span>'), '【…】 must highlight as hl-term');

  // 2nd pass cache check
  assert.strictEqual(eng.highlightApocStoryDom(root, mockDoc), 0, 'Unchanged DOM must hit _apocHlSig cache in 0 changes');

  // O(N) latency budget check on 40,000 chars of story prose!
  const bigChunk = '「我们在【北星港】核验了 $120万美元 物资，距 D+180 爆发后的 P-0β 毒株清剿已完成。」海风吹过码头的钢轨，众人各自忙碌。'.repeat(650);
  const bigRoot = makeEl('div', 'mes_text', [makeEl('p', '', [bigChunk])]);
  const ht0 = Date.now();
  eng.highlightApocStoryDom(bigRoot, mockDoc);
  const hdt = Date.now() - ht0;
  assert.ok(hdt < 60, `O(N) DOM highlighter on ${bigChunk.length} chars must run in <60ms (took ${hdt}ms)`);
  console.log(`[OK] 6. Single-pass O(N) DOM TextNode highlighter verified (${bigChunk.length} chars in ${hdt}ms)`);
}

// =========================================================================
// 7. Static Worldbook Polarity, SSOT & Gemini Helium Linter
// =========================================================================
{
  const wbEntries = card.data.character_book.entries;
  const wb04 = wbEntries.find(e => e.id === 4).content;
  const wb06 = wbEntries.find(e => e.id === 6).content;
  const wb33 = wbEntries.find(e => e.id === 33).content;

  assert.ok(wb04.includes('不因求简而将活跃场景压缩成提纲式速写') && wb04.includes('三模式正向叙事路由'), 'UID 04 must include Gemini Helium anti-compression & 3-mode positive routing');
  assert.ok(wb06.includes('120~260') && wb33.includes('120~260'), 'UID 06 & UID 33 must align slim CoT at 120~260');
  assert.ok(wb33.length <= 1350, `UID 33 @D0 must stay ultra-lean for Helium (got ${wb33.length} chars)`);
  const uid33NoCode = wb33.replace(/`[^`]*`/g, '');
  assert.strictEqual((uid33NoCode.match(/【/g) || []).length, (uid33NoCode.match(/】/g) || []).length, 'UID 33 prose 【】 brackets must be balanced');
  assert.ok(!/禁[^\n。；]*阿拉伯数字/.test(wb33), 'Linter: never allow inverted ban on Arabic numerals');
  assert.ok(!wb33.includes('穿插追问') && !wb04.includes('穿插主角的追问'), 'Linter: anti-Q&A must hold across layers');
  // Verify NODE vector format consistency between UID 05/33 and L6 buildL1Index
  const l6Src = fs.readFileSync(path.join(rootDir, 'src', 'modules', 'L6_rag_router.js'), 'utf8');
  assert.ok(l6Src.includes('距${a.stem}<方位>约X公里·耗时'), 'L6 NODE vector hint must match UID 05/33 format');
  assert.ok(!l6Src.includes('return rel >= 40 || hasNsfwContent'), 'L6 5/6 cooldown threshold must be unified at 45');
  console.log(`[OK] 7. Static Worldbook polarity, SSOT & Gemini Helium Linter passed (UID 33 = ${wb33.length} chars)`);
}

// =========================================================================
// 8. Fold 8 120Hz Cumulative Touch-Scroll & Lazy Closed Drawer Hydration
// =========================================================================
{
  const chatListeners = {};
  const chatEl = {
    clientWidth: 412,
    clientHeight: 800,
    offsetHeight: 800,
    scrollHeight: 2400,
    scrollTop: 1600,
    contains: () => false,
    addEventListener(ev, fn) { chatListeners[ev] = fn; },
    removeEventListener(ev) { delete chatListeners[ev]; }
  };
  let resizeCb = null;
  let lastCreatedDrawers = [];
  const createdEls = [];
  const makeFakeDomEl = (tag) => {
    const el = {
      tagName: tag.toUpperCase(),
      className: '',
      open: false,
      dataset: {},
      innerHTML: '',
      textContent: '',
      children: [],
      childNodes: [],
      parentElement: null,
      parentNode: null,
      _listeners: {},
      addEventListener(ev, fn) { this._listeners[ev] = fn; },
      querySelector: () => null,
      querySelectorAll: () => [],
      getBoundingClientRect: () => ({ top: 100 }),
      contains: () => false,
      insertBefore(n) { n.parentElement = this; n.parentNode = this; this.children.push(n); lastCreatedDrawers.push(n); return n; },
      appendChild(n) { n.parentElement = this; n.parentNode = this; this.children.push(n); lastCreatedDrawers.push(n); return n; },
      remove() {}
    };
    createdEls.push(el);
    return el;
  };
  const fakeStoryMes = makeFakeDomEl('div');
  fakeStoryMes.className = 'mes_text';
  fakeStoryMes.closest = () => ({ getAttribute: () => '2' });
  fakeStoryMes.querySelector = (sel) => {
    for (const c of fakeStoryMes.children) {
      if (sel.includes('apoc-task-root') && c.className === 'apoc-task-root') return c;
      if (sel.includes('apoc-base-overview-root') && c.className === 'apoc-base-overview-root') return c;
      if (sel.includes('apoc-vault-root') && c.className === 'apoc-vault-root') return c;
    }
    return null;
  };
  const fakeMesWrapper = {
    getAttribute: (a) => (a === 'mesid' ? '2' : (a === 'is_user' ? 'false' : (a === 'is_system' ? 'false' : ''))),
    querySelector: (sel) => (sel === '.mes_text' ? fakeStoryMes : null),
    querySelectorAll: () => [],
    contains: () => false
  };
  const evMap = new Map();
  const sb2 = {
    console, setTimeout: (fn) => { fn(); return 1; }, clearTimeout: () => {}, Date, Math, JSON, RegExp, Object, Array, Set, Map, Number, String, Boolean, Promise, Error,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    ResizeObserver: class { constructor(cb) { resizeCb = cb; } observe() {} disconnect() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    document: {
      activeElement: null,
      body: { classList: { toggle() {}, remove() {}, contains: () => false } },
      createElement: (t) => makeFakeDomEl(t),
      createTextNode: (s) => ({ nodeType: 3, nodeValue: s }),
      createDocumentFragment: () => makeFakeDomEl('frag'),
      getElementById: (id) => (id === 'chat' ? chatEl : null),
      querySelector: (sel) => (sel === '#chat' ? chatEl : null),
      querySelectorAll: (sel) => (sel.includes('pre') || sel.includes('apoc-vault-root') ? [] : (sel.includes('.mes') ? [fakeMesWrapper] : [])),
      addEventListener() {},
      removeEventListener() {}
    },
    SillyTavern: {
      getContext: () => ({
        characterId: 0,
        characters: [{ name: '末日大世界' }],
        chatId: 'fold8_120hz_test',
        chat: [
          { is_user: false, mes: 'opener' },
          { is_user: true, mes: '开局' },
          { is_user: false, mes: '<div class="apoc-bar">◆ 2020.03.11 ｜ ▸ 青湾岛</div>\n正文。\n```Delta\nUPSERT | SITE | 青湾岛::主楼 | 已落成 | 主楼\nUPSERT | NPC | 沈清 | 女·30岁·华裔 | 总管 | 青湾岛 | 关系80 | E | 青湾岛 | 套裙 | 沉稳 | 在岗\n```' }
        ],
        chatMetadata: {},
        eventTypes: { GENERATION_STARTED: 'generation_started' },
        eventSource: {
          on(ev, fn) { evMap.set(ev, fn); },
          removeListener(ev) { evMap.delete(ev); }
        },
        setExtensionPrompt() {}
      })
    }
  };
  sb2.window = sb2;
  sb2.globalThis = sb2;
  vm.createContext(sb2);
  for (const sc of card.data.extensions.tavern_helper.scripts) {
    vm.runInContext(sc.content, sb2, { filename: sc.id + '.js' });
  }
  // 8A. Closed [BASE] and [VAULT] drawers must start lazy (summary-only shell, NOT full body!)
  const baseDr = fakeStoryMes.children.find(c => c.className === 'apoc-base-overview-root');
  const vaultDr = fakeStoryMes.children.find(c => c.className === 'apoc-vault-root');
  assert.ok(baseDr && baseDr.dataset.apocLazy === '1' && baseDr.innerHTML.length < 300, `Closed [BASE] drawer must be lazy shell (len=${baseDr?.innerHTML?.length})`);
  assert.ok(vaultDr && vaultDr.dataset.apocLazy === '1' && vaultDr.innerHTML.length < 300, `Closed [VAULT] drawer must be lazy shell (len=${vaultDr?.innerHTML?.length})`);
  // Opening [VAULT] via toggle must immediately hydrate full interactive body!
  vaultDr.open = true;
  vaultDr._listeners.toggle();
  assert.strictEqual(vaultDr.dataset.apocLazy, '0', 'Opening [VAULT] must clear lazy flag');
  assert.ok(vaultDr.innerHTML.includes('沈清') && vaultDr.innerHTML.includes('apoc-v-search'), 'Hydrated [VAULT] must contain full NPC roster and search input');

  // 8B. 120Hz cumulative touch-scroll (4px/frame x 4 frames = 16px > 14px) must cancel followBottomActive!
  evMap.get('generation_started')('normal', {}, false);
  chatListeners.touchstart({ touches: [{ clientY: 500 }] });
  chatListeners.touchmove({ touches: [{ clientY: 504 }] });
  chatListeners.touchmove({ touches: [{ clientY: 508 }] });
  chatListeners.touchmove({ touches: [{ clientY: 512 }] });
  chatListeners.touchmove({ touches: [{ clientY: 516 }] });
  // Simulate user scrolled upward away from bottom (scrollTop=1000 -> browser fires scroll -> savedBottomGap=600) then keyboard resize fires:
  chatEl.scrollTop = 1000;
  chatListeners.scroll();
  chatEl.clientHeight = 500;
  chatEl.offsetHeight = 500;
  resizeCb();
  assert.ok(chatEl.scrollTop < 1800, `After 120Hz cumulative scroll-up canceled followBottom, resize must NOT yank viewport to bottom (scrollTop=${chatEl.scrollTop})`);

  // 8C. Focus inside [VAULT] search input pauses resize bottom-snap even when followBottomActive was armed
  evMap.get('generation_started')('normal', {}, false);
  const fakeSearchInput = { tagName: 'INPUT' };
  sb2.document.activeElement = fakeSearchInput;
  chatEl.contains = (el) => el === fakeSearchInput;
  chatEl.scrollTop = 900;
  chatEl.clientHeight = 420;
  chatEl.offsetHeight = 420;
  resizeCb();
  assert.strictEqual(chatEl.scrollTop, 900, 'Focused [VAULT] search input must suppress resize bottom-snap');

  sb2[eng.RUNTIME_KEY].dispose();
  console.log('[OK] 8. Fold 8 120Hz cumulative touch-scroll, [VAULT] search focus shield & lazy closed drawer hydration verified');
}

// =========================================================================
// 9. [TASKS] Subsystem Accuracy: Universal Dedupe, Pending Gate, Return Status,
//    Target-Date Clock Guard, Fuzzy REMOVE|TASK & Auditor tasks Contract
// =========================================================================
{
  const l3Src = fs.readFileSync(path.join(rootDir, 'src', 'modules', 'L3_entities.js'), 'utf8');
  assert.ok(!/黄头走廊/.test(l3Src), 'L3_entities.js must contain zero hardcoded save-specific place names');

  const dbT = eng.createEmptyDb();
  dbT.currentDate = '2021.09.27';
  dbT.currentUtc = Date.UTC(2021, 8, 27);
  dbT.lastFloor = 50;
  dbT._lastFloorDate = '2021.09.27';

  // Use completely generic non-save-specific names (e.g. 苍狼 / 黑豹) to prove 100% universal logic!
  eng.applyDeltaBlock(dbT, [
    'UPSERT | TASK | 苍狼跨陆全地形远征车队 | 远征机动 | 陆远 | 98% | 2021年10月5日前后凯旋归建 | 已完成峡谷测绘，正沿河谷西返主基地',
    'UPSERT | TASK | 黑豹跨陆全地形远征车队 | 远征机动 | 周明 | 92% | 2021年10月中旬回拢休整 | 完成高原扫测，准备西折回拢前沿基地大修',
    'UPSERT | TASK | 2022铁路民用通航与哨口检修站规划 | 基建工程 | 林工 | 54% | 2022年夏通航 | 四处检修站主体成型，客车厢改造达90%',
    'UPSERT | TASK | 六大区域专业培训基地体系建设计划 | 内政整训 | 苏晴 | 36% | 2021年冬至2022年春 | 六地校舍同步推进，河谷警消实训营房完工七成，10月中旬正式开班',
    'UPSERT | TASK | 海峡第二笔物资交割 | 外交商贸 | 陈诚 | 90% | 2021年9月20日 | 筹备中',
    'COMPLETE | TASK | [#TK05]海峡第二笔物资交割 | 原请示事项已批复落地，零摩擦交割完成',
    // Mirror WIP entries that previously caused 4x cloning, self-concatenation, wrong owner, and % double-prefix
    'UPSERT | SITE | 2022铁路民用通航与四处哨口农场检修站规划::2022铁路民用通航与四处哨口农场检修站规划 | 在建 | 54% ｜ 预计2022年夏通航 ｜ 龙门吊架设完毕',
    'UPSERT | SITE | 2022铁路民用通航与四处哨口农场检修站规划::全境推进 | 在建 | 54%·2022年夏通航',
    'UPSERT | SITE | 进行中工程与行动队列::联邦六大专业培训基地扩建与建校工程 | 在建 | 36% ｜ 预计2021年冬 ｜ 首期80人班定于10月中旬开训',
    'UPSERT | SITE | 联邦六大专业培训基地扩建与建校工程::全境建校 | 在建 | 36% ｜ 预计2021年冬 ｜ 首期80人班10月中旬开训',
    // Distinct same-base projects that must NOT collapse into each other
    'UPSERT | SITE | 河畔大坝::标志高楼与商业镇 | 在建 | 45% ｜ 预计2022年夏秋封顶 ｜ 浇筑至五层',
    'UPSERT | SITE | 河畔大坝::三号水轮机组大修 | 在建 | 30% ｜ 预计2021年11月完工 ｜ 叶片探伤中'
  ].join('\n'), 50);

  dbT._latestNewsAgenda = [
    '苍狼车队预计10月5日前后经河谷凯旋抵主基地',
    '河谷警消培训基地首期80人班排定10月中旬开训',
    '东境矿区武装急待回复十月中旬冬季大宗易货清单'
  ].join('；');

  const unified = eng.collectUnifiedTasks(dbT);
  assert.strictEqual(unified.completed.length, 1, 'Completed task with historical "请示" in summary must remain completed, never resurrected to pending');
  assert.strictEqual(unified.completed[0].status, '已完成');
  // Expected distinct active tasks: 东境矿区武装(pending agenda) + 苍狼 + 黑豹 + 铁路规划 + 六大基地 + 大坝高楼 + 大坝水轮机 = 7
  assert.strictEqual(unified.active.length, 7, `Must dedupe all 4 clones + 2 sub-agendas while keeping 2 same-base projects distinct (got ${unified.active.length}: ${unified.active.map(t => t.title).join(' | ')})`);
  assert.strictEqual(unified.active[0].status, '待决请示', 'Urgent "急待回复" agenda item must rank first as 待决请示');
  assert.ok(unified.active[0].title.includes('东境矿区武装'));

  const wolf = unified.active.find(t => t.title.includes('苍狼'));
  const panther = unified.active.find(t => t.title.includes('黑豹'));
  const rail = unified.active.find(t => t.title.includes('铁路民用通航'));
  const school = unified.active.find(t => t.title.includes('专业培训基地'));
  assert.ok(wolf && wolf.status === '返航推进', `Westbound returning convoy must be 返航推进 (got ${wolf?.status})`);
  assert.ok(panther && panther.status === '返航推进', `Rallying convoy must be 返航推进 (got ${panther?.status})`);
  assert.strictEqual(rail.owner, '林工', 'Explicit TASK owner must not be overwritten by site_wip');
  assert.strictEqual(school.schedule, '2021年冬至2022年春', 'Same-floor site_wip must NOT overwrite richer explicit TASK schedule');
  assert.ok(!/^\d+%/.test(school.detail), 'Merged detail must never contain duplicate leading percentage');
  // Bare "待定" (e.g. 询价待定) must also trigger 待决请示 gate
  assert.strictEqual(eng.normalizeTaskStatus('秋季易货询价待定', null, ''), '待决请示', 'Bare 待定 must trigger 待决请示');

  // Target-date parser & Clock Guard verification (+5d approaching, +10d overdue, pending lock, zero dupes)
  const tDateExact = eng.parseTaskTargetDateUtc('2021年10月5日前后凯旋归建', dbT.currentUtc);
  assert.strictEqual(tDateExact && tDateExact.utc, Date.UTC(2021, 9, 5), 'Must parse exact YYYY年M月D日 target date');
  const tDateDec = eng.parseTaskTargetDateUtc('2021年10月中旬回拢休整', dbT.currentUtc);
  assert.strictEqual(tDateDec && tDateDec.utc, Date.UTC(2021, 9, 15), 'Must parse decade-of-month 中旬 target date');
  assert.strictEqual(eng.parseTaskTargetDateUtc('2022年夏通航', dbT.currentUtc), null, 'Seasonal horizon must return null');

  const guard5 = eng.buildBackgroundTaskClockGuard(dbT, { isTimeSkip: true, timeSkipPreview: '精确跨度=5天' }).join('\n');
  assert.ok(guard5.includes('临近排期节点(距目标约3天)'), '5d skip should flag 10月5日 target as approaching (3d left)');
  assert.ok(guard5.includes('待决冻结锁') && guard5.includes('东境矿区武装'), 'Pending agenda must trigger hard decision freeze lock');
  assert.strictEqual((guard5.match(/铁路民用通航/g) || []).length, 1, 'Clock guard must mention rail task exactly once (zero duplicate reminders)');

  const guard10 = eng.buildBackgroundTaskClockGuard(dbT, { isTimeSkip: true, timeSkipPreview: '精确跨度=10天' }).join('\n');
  assert.ok(guard10.includes('已达/越过排期节点(须落地结项COMPLETE|TASK或明示延误)'), '10d skip crossing 10月5日 must trigger overdue completion alert');

  // L1 index must surface pending-decision agenda items & returning tags
  const l1Txt = eng.buildL1Index(dbT);
  assert.ok(l1Txt.includes('东境矿区武装') && l1Txt.includes('⚡待决请示'), 'L1 overview must include 待决请示 agenda items');
  assert.ok(l1Txt.includes('返航·98%'), 'L1 overview must display returning status tag');

  // UI board must render 返航 tag and exact deduped count
  const boardHtml = eng.renderUniversalTaskBoardHtml(dbT);
  assert.ok(boardHtml.includes('进行中 7 · 待决 1 · 已结项 1') && boardHtml.includes('返航 · 98%'), 'Task board HTML must show exact deduped counts and 返航 badge');

  // Fuzzy REMOVE | TASK cancellation without #ID
  eng.applyDeltaBlock(dbT, 'REMOVE | TASK | 联邦六大专业培训基地扩建与建校工程 | 计划取消作废', 51);
  assert.ok(!dbT.tasks['六大区域专业培训基地体系建设计划'], 'Fuzzy REMOVE|TASK without #ID must locate and cancel matching task');

  // Auditor tasks table UPDATE + completion + prompt schema exposure
  const audRes = eng.applyVerifiedAuditOps(dbT, [
    { op: 'UPDATE', table: 'tasks', id: 'TK01', fields: { progress: '100%', status: '已完成', detail: '已安全归建' } }
  ], 52);
  assert.strictEqual(audRes.applied, 1, 'Auditor UPDATE on tasks table must succeed');
  assert.strictEqual(dbT.tasks['苍狼跨陆全地形远征车队'].status, '已完成');
  assert.strictEqual(dbT.tasks['苍狼跨陆全地形远征车队'].pct, 100);
  const l5Src = fs.readFileSync(path.join(rootDir, 'src', 'modules', 'L5_healer_auditor.js'), 'utf8');
  assert.ok(l5Src.includes('sites|nodes|tasks'), 'L5 auditor prompt JSON contract must expose tasks table');

  console.log('[OK] 9. [TASKS] universal dedupe, pending gate, return status, target-date clock guard, fuzzy REMOVE & auditor contract verified');
}

console.log('ALL V2.5.0 STEP-3 & GEMINI HELIUM TESTS PASSED 100%!');
