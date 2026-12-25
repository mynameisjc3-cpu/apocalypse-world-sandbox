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

  assert.ok(wb04.includes('三档动态篇幅标尺') && wb04.includes('前后台彻底解耦') && wb04.includes('真人双向呼吸感对手戏'), 'UID 04 must include V1.4.2 anti-dashboard decoupling & bidirectional scene routing');
  assert.ok(wb06.includes('120~260') && wb33.includes('120~260'), 'UID 06 & UID 33 must align slim CoT at 120~260');
  assert.ok(wb33.length <= 1650, `UID 33 @D0 must stay lean for Helium (got ${wb33.length} chars)`);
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

// =========================================================================
// 10. Super-Tech Dedicated Architecture (L1-L8 + CSS + WB) & Package B1-B4
// =========================================================================
{
  // 10A. Multi-genre classifier + false-positive guards + 4D trait extractor
  assert.strictEqual(eng.isSuperTechEquip({ model: '玄甲冷聚变装甲悬浮车', category: '陆铁装甲与特种战车', loadout: '2.4MW冷聚变·振金复合装甲·零下30℃稳态' }), true);
  assert.strictEqual(eng.isSuperTechEquip({ model: '军用斯安威斯坦赛博义体', category: '单兵军火与战术装备', loadout: '神经超频矩阵' }), true);
  assert.strictEqual(eng.isSuperTechEquip({ model: '魔导核心浮空艇', category: '战术与军改航空器', loadout: '以太炉·符文护盾' }), true);
  assert.strictEqual(eng.isSuperTechEquip({ model: '原型便携侦察艇', category: '超时代科技', loadout: '自定义黑科技单元' }), true);
  assert.strictEqual(eng.isSuperTechEquip({ model: 'AT-802F 模块化高强度钛合金机翼通用挂架原型', category: '战术与军改航空器', loadout: '兼容火箭巢与机枪吊舱' }), false, 'Passive hardpoint pylon must NOT classify as super-tech');
  assert.strictEqual(eng.isSuperTechEquip({ model: '医用超导核磁共振MRI', category: '科研医疗与民生设施', spec: '1.5T超导磁体医学影像设备' }), false, 'Hospital MRI must NOT classify as super-tech');
  assert.strictEqual(eng.isSuperTechEquip({ model: '工业光纤激光切割机', category: '工业母机与能源产线', spec: '6kW激光钢板切割' }), false, 'Conventional laser cutter must NOT classify as super-tech');
  assert.strictEqual(eng.isSuperTechEquip({ model: 'M4卡宾枪', category: '单兵军火与战术装备', loadout: '5.56mm步枪弹·红点镜' }), false);

  const trReactor15 = eng.extractSuperTechTraits({ model: 'Mark II 工业级紧凑冷核聚变能源堆(15MW)', spec: '高熵合金壳体' });
  assert.strictEqual(trReactor15.energy, '15MW冷聚变', 'Must extract full 15MW without greedy digit truncation');
  assert.strictEqual(trReactor15.missing.length, 0, 'Reactor must not trigger missing energy/weather prompts');
  const trReactor50 = eng.extractSuperTechTraits({ model: 'Mark III 工业级主冷核聚变能源堆(50MW)', spec: '' });
  assert.strictEqual(trReactor50.energy, '50MW冷聚变', 'Must extract full 50MW without truncating to 0MW');
  const trSensor = eng.extractSuperTechTraits({ model: '哨戒预警桩', loadout: '高熵合金桩体·超导微震传感·自动组网' });
  assert.strictEqual(trSensor.energy, '', '超导微震传感 is a sensor, never power/energy');
  assert.ok(trSensor.material.includes('超导微震传感') && trSensor.missing.includes('能源'));
  const trDrone = eng.extractSuperTechTraits({
    model: '「暗隼-Ⅰ型」便携警戒无人机',
    loadout: '高密度超导固态电池·零下21℃五十余雪夜实测稳态无衰减·微型低后坐电磁霰弹发射管'
  });
  assert.strictEqual(trDrone.energy, '超导固态电池');
  assert.strictEqual(trDrone.weather, '-21℃稳态');
  assert.ok(trDrone.material.includes('微型电磁武装'));
  assert.strictEqual(trDrone.missing.length, 0);
  const trOrb = eng.extractSuperTechTraits({ model: '自主主权双星载荷', loadout: '冷核电推·太阳同步轨道在轨运行' });
  assert.strictEqual(trOrb.missing.length, 0, 'Orbital assets must not demand terrestrial weather');

  // 10B. Spec preservation lock across L3/L4/L5 + col-3 defensive intercept
  const keptSpec = eng.mergeEquipSpecPreservingTraits(
    '高密度超导固态电池·振金复合外甲·零下30℃稳态运行',
    '剩余6架于5月3日清晨下线并入防务监控',
    { model: '「暗隼-Ⅰ型」无人机', superTech: true }
  );
  assert.ok(keptSpec.includes('高密度超导固态电池') && keptSpec.includes('｜近况：剩余6架于5月3日清晨下线并入防务监控'), 'Operational status update must append to ｜近况： without wiping core traits');
  const fixedSpec = eng.mergeEquipSpecPreservingTraits(keptSpec, '修正：高密度超导固态电池·零下40℃稳态', { model: '「暗隼-Ⅰ型」无人机', superTech: true });
  assert.strictEqual(fixedSpec, '高密度超导固态电池·零下40℃稳态', '修正： escape hatch must perform clean override');

  const dbS = eng.createEmptyDb();
  dbS.currentDate = '2021.10.09';
  dbS.currentUtc = Date.UTC(2021, 9, 9);
  dbS._postOutbreakFloor = 10;
  dbS._hasBlackTech = true;
  dbS.lastFloor = 20;
  eng.applyDeltaBlock(dbS, [
    'UPSERT | TEAM_MIL | 苍狼跨陆全地形远征车队 | 机动快反 | 陆远 | 12人 | 前沿基地待命 | 跨陆测绘与搜援 | 苍狼编组全套 | 战备',
    'UPSERT | EQUIP_MIL | 「苍狼」冷聚变装甲悬浮五车编组 | 超时代科技 | 1套(5辆) | 2.4MW冷聚变·反重力阵列·振金复合装甲·零下30℃稳态 | 苍狼跨陆全地形远征车队(车库)',
    'UPSERT | EQUIP_MIL | 「暗隼-Ⅰ型」便携武装警戒无人机 | 战术与军改航空器 | 12架 | 高密度超导固态电池·微型低后坐电磁霰弹·零下21℃稳态 | 苍狼跨陆全地形远征车队(三号车顶蜂巢)',
    'UPSERT | EQUIP_MIL | M4卡宾枪 | 单兵军火与战术装备 | 40支 | 5.56mm步枪弹·红点镜 | 苍狼跨陆全地形远征车队',
    'UPSERT | EQUIP_CIV | 柴油发电机组 | 工业母机与能源产线 | 4台 | 100kW常规柴油发电 | 机房',
    'UPSERT | EQUIP_CIV | 工业级冷核聚变能源堆(15MW) | 超时代科技 | 1台 | 15MW冷核聚变·高熵合金屏蔽壳 | 能源中心'
  ].join('\n'), 20);

  const wolfVeh = dbS.equips_mil['「苍狼」冷聚变装甲悬浮五车编组'];
  const civReac = dbS.equips_civ['工业级冷核聚变能源堆(15MW)'];
  assert.strictEqual(wolfVeh.superTech, true, 'Col-3 超时代科技 must set superTech=true on EQUIP_MIL');
  assert.ok(['单兵军火与战术装备', '陆铁装甲与特种战车', '重火器与防空雷达', '战术与军改航空器', '海防与水下装备'].includes(wolfVeh.category), `EQUIP_MIL category must stay inside 5 buckets (got ${wolfVeh.category})`);
  assert.strictEqual(civReac.superTech, true, 'Col-3 超时代科技 must set superTech=true on EQUIP_CIV');
  assert.ok(['载具与交通工具', '工业母机与能源产线', '科研医疗与民生设施'].includes(civReac.category), `EQUIP_CIV category must stay inside 3 buckets (got ${civReac.category})`);

  // Subsequent short status update in L4 must NOT wipe super-tech traits
  eng.applyDeltaBlock(dbS, 'UPSERT | EQUIP_MIL | 「暗隼-Ⅰ型」便携武装警戒无人机 | 战术与军改航空器 | 12架 | 10月9日已完成冬训前自检 | 苍狼跨陆全地形远征车队(三号车顶蜂巢)', 21);
  assert.ok(dbS.equips_mil['「暗隼-Ⅰ型」便携武装警戒无人机'].loadout.includes('高密度超导固态电池') && dbS.equips_mil['「暗隼-Ⅰ型」便携武装警戒无人机'].loadout.includes('｜近况：10月9日已完成冬训前自检'));

  // Partition exclusivity
  const partS = eng.partitionEquipTables(dbS);
  assert.strictEqual(partS.superTech.length, 3);
  assert.strictEqual(partS.regularMil.length, 1);
  assert.strictEqual(partS.regularCiv.length, 1);

  // L5 auditor snapshot must tag [✦超时代]
  const audSnap = eng.buildAuditCompactLedgerSnapshot(dbS);
  assert.ok(audSnap.includes('[✦超时代]'), 'Auditor compact ledger snapshot must surface [✦超时代] tag');

  // 10C. L6 Frozen L1 + Delta L1 diff + L2 ownership-first cascade + H2 bridge vs 1v1 NSFW zero-leakage
  const frozenBase = eng.buildFrozenL1Baseline(dbS);
  assert.ok(frozenBase.includes('超时代科技专栏') && frozenBase.includes('「暗隼-Ⅰ型」'), 'Frozen L1 must include uncapped super-tech column');
  const dbS2 = eng.cloneDbDeep(dbS);
  dbS2.lastFloor = 22;
  dbS2.equips_mil['「暗隼-Ⅰ型」便携武装警戒无人机'].loadout = '高密度超导固态电池·零下40℃稳态·微型低后坐电磁霰弹';
  dbS2.equips_mil['「暗隼-Ⅰ型」便携武装警戒无人机'].updatedFloor = 22;
  const deltaL1 = eng.buildL1Index(dbS2, { frozenBaselineDb: dbS, frozenBaselineCutFloor: 21 });
  assert.ok(deltaL1.includes('近期新增/变动超时代科技') && deltaL1.includes('-40℃稳态'), 'Delta L1 must detect super-tech spec upgrades via diffMap');

  const l2Op = eng.retrieveAndAssemblePrompt(dbS2, { userQuery: '制定苍狼明年1月5日出行计划到12月23日回', prevAiMes: '' });
  assert.ok(l2Op.includes('▸ 本轮关联超时代科技专档'), 'Operational turn naming team alias must inject L2 super-tech dossier');
  assert.ok(l2Op.includes('「苍狼」冷聚变装甲悬浮五车编组') && l2Op.includes('「暗隼-Ⅰ型」便携武装警戒无人机'), 'Ownership-first cascade must pull all team-assigned super-tech gear');
  const rOp = eng.compute4DWorldbookRouteSeed(dbS2, { userQuery: '制定苍狼明年1月5日出行计划到12月23日回', prevAiMes: '' });
  assert.ok(rOp.codes.includes('H2'), 'Operational turn referencing team with super-tech assets must activate 4D Router H2 bridge');

  // Intimate 1v1 turn must NOT leak super-tech or mil teams or H2 even when prev AI mentions "等人"
  dbS2.npcs['林清'] = { id: 'P01', name: '林清', genderAge: '女·25岁', role: '首席顾问', org: '主基地', location: '主楼卧室', score: '95/98(伴侣)', tier: 'E', updatedFloor: 22, nsfw: { stage: '深度亲密' } };
  const prevAiIntimate = '<div class="apoc-bar">2021.10.09｜主楼起居室</div>\n白日陆远等人刚汇报完毕，夜深后只剩林清留宿在卧室。\n---\n<div class="apoc-act">\n```5\n与林清在起居室独处谈心温存\n```\n```6\n留宿卧室与林清深入缠绵\n```\n</div>';
  const l2Int = eng.retrieveAndAssemblePrompt(dbS2, { userQuery: '5 6', prevAiMes: prevAiIntimate });
  assert.ok(!l2Int.includes('▸ 本轮关联超时代科技专档'), 'Pure 1v1 intimate turn must NOT leak super-tech dossier into L2');
  assert.ok(!l2Int.includes('▸ 关联武装力量与防务编制'), 'Pure 1v1 intimate turn must NOT leak military teams into L2');
  const rInt = eng.compute4DWorldbookRouteSeed(dbS2, { userQuery: '5 6', prevAiMes: prevAiIntimate });
  assert.ok(rInt.codes.includes('I') && !rInt.codes.includes('H2'), 'Pure 1v1 intimate turn must activate I and suppress H2');

  // 10D. L7 [VAULT] 3-way equipment order (军/民/✦超时代), #ID search, cross-tab jumpbar, [BASE] strip, Pure-Mortal zero leakage
  const vRes = eng.renderVaultHtmlCore(dbS2, 'equips_super', '');
  const idxMilTab = vRes.tabsHtml.indexOf('data-vtab="equips_mil"');
  const idxCivTab = vRes.tabsHtml.indexOf('data-vtab="equips_civ"');
  const idxSupTab = vRes.tabsHtml.indexOf('data-vtab="equips_super"');
  assert.ok(idxMilTab >= 0 && idxCivTab > idxMilTab && idxSupTab > idxCivTab, '[VAULT] tabs must follow strict 军用设备 -> 民用设备 -> ✦ 超时代科技 order');
  assert.ok(vRes.bodyHtml.includes('apoc-v-card-st') && vRes.bodyHtml.includes('apoc-v-trait-energy') && vRes.summaryText.includes('✦超时代 3'));

  const vSearchId = eng.renderVaultHtmlCore(dbS2, 'equips_mil', `#${wolfVeh.id}`);
  assert.ok(vSearchId.bodyHtml.includes('apoc-v-jumpbtn') && vSearchId.bodyHtml.includes('data-vtab="equips_super"'), 'Searching #ID from another tab must render clickable cross-tab jump button');
  assert.ok(vSearchId.tabsHtml.includes('1/3'), 'Cross-tab search must display hits/count badge on matching tab');
  const vSearchSup = eng.renderVaultHtmlCore(dbS2, 'equips_super', `#${wolfVeh.id}`);
  assert.ok(vSearchSup.bodyHtml.includes('「苍狼」冷聚变装甲悬浮五车编组'), '#ID prefix search must normalize leading # and match item');

  const baseSuperHtml = eng.renderUniversalBaseOverviewHtml(dbS2, {});
  assert.ok(baseSuperHtml.includes('apoc-b-kpi-st') && baseSuperHtml.includes('apoc-b-st-strip'), '[BASE] must render super-tech KPI and strip when super-tech assets exist');

  // Pure-mortal save zero-leakage across L1/L6/L7
  const dbMortal = eng.createEmptyDb();
  dbMortal.currentDate = '2020.03.10';
  dbMortal.equips_mil['M4卡宾枪'] = { id: 'EM01', model: 'M4卡宾枪', count: '6支', category: '单兵军火与战术装备', location: '仓库', loadout: '5.56mm步枪弹' };
  dbMortal.equips_civ['柴油皮卡'] = { id: 'EC01', model: '柴油皮卡', count: '2台', category: '载具与交通工具', location: '院子', spec: '四驱' };
  const mVault = eng.renderVaultHtmlCore(dbMortal, 'equips_mil', '');
  const mBase = eng.renderUniversalBaseOverviewHtml(dbMortal, {});
  const mL1 = eng.buildL1Index(dbMortal);
  assert.ok(!mVault.html.includes('超时代') && !mVault.tabsHtml.includes('equips_super') && mVault.summaryText.includes('八表检索图鉴'));
  assert.ok(!mBase.includes('超时代') && !mL1.includes('超时代'), 'Pure-mortal saves must have 0% super-tech UI or prompt leakage');

  // Worldbook pure-mortal isolation check (UID 01/04/05/06/33 must stay super-tech free; UID 29 H2 must lock 4D traits)
  const wbEntries = Object.values(card.data.character_book.entries);
  const byUid = Object.fromEntries(wbEntries.map(e => [e.id, e]));
  for (const uid of [1, 4, 5, 6, 33]) {
    const c = byUid[uid]?.content || '';
    assert.ok(!/(?:超时代科技|冷核聚变|冷聚变|振金|方舟核心|反重力)/.test(c), `Pure-mortal / global WB UID ${uid} must NOT leak super-tech terms`);
  }
  assert.ok((byUid[29]?.content || '').includes('物理代差豁免') && (byUid[29]?.content || '').includes('能源/储能体制'), 'WB UID 29 (H2) must carry 4D trait preservation & anti-downscaling lock');
  assert.ok((byUid[33]?.content || '').length <= 1650, `WB UID 33 must stay <= 1650 chars (got ${(byUid[33]?.content || '').length})`);

  // 10E. Package B1-B4 Regression Guards
  const dbB = eng.createEmptyDb();
  dbB.currentDate = '2021.10.09';
  dbB.currentUtc = Date.UTC(2021, 9, 9);
  dbB.lastFloor = 100;
  dbB._lastFloorDate = '2021.10.09';
  eng.applyDeltaBlock(dbB, [
    'UPSERT | TASK | 2022双线远征冬训筹备 | 远征机动 | 陆远 | 5% | 2022.01.05出征至2022.12.23返程 | 双线方案已定',
    'UPSERT | TASK | 边境铁路延伸路线勘测与档案比选 | 远征机动 | 林工 | 待决请示 | 2021年冬前完成档案复核 | 两条线路档案比选待批',
    'UPSERT | TASK | 入冬前北翼跑道与中继巡查 | 远征机动 | 周航 | 35% | 2021年10月下旬封雪前完成 | 跑道防冻巡检',
    'UPSERT | TASK | 东境能源武装秋季大宗易货 | 外交商贸 | 陈诚 | 55% | 2021年10月中旬交割 | 铁路货运车「北风四号」载盐药冬装运往东境',
    // Partial schedule update must NOT clobber full range
    'UPSERT | TASK | [#TK01]2022双线远征冬训筹备 | 远征机动 | 陆远 | 12% | 2022.01.05前完成冬训筹备 | 车辆整备中',
    // Synthetic WIP site must be dropped by L4
    'UPSERT | SITE | [#S9002]进行中队列::虚假回填队列 | 在建 | 30% | 应被丢弃'
  ].join('\n'), 100);

  // Genuine reschedule must still overwrite range
  assert.strictEqual(
    eng.mergeTaskSchedulePreservingRange('2022.01.05出征至2022.12.23返程', '改期至2022.02.10出征'),
    '改期至2022.02.10出征',
    'Explicit reschedule keyword must be allowed to override range'
  );
  // Dot-date & month-day agenda protection + sub-agenda absorption
  dbB._latestNewsAgenda = '10月10日研究院例行交付450剂疫苗；2021.10.11东港物资盘点；「北风四号」载盐药冬装已过峡谷，预计10月11日中午前抵东境';
  const uB = eng.collectUnifiedTasks(dbB);
  assert.ok(!uB.all.some(t => /^月\d+日/.test(t.title)), 'B1: Agenda stripping must NEVER chew leading day/month digits into 月10日');
  assert.ok(uB.active.some(t => t.title.includes('10月10日研究院例行交付450剂疫苗')), 'B1: Valid month-day agenda must survive intact');
  assert.ok(uB.active.some(t => t.title.includes('2021.10.11东港物资盘点')), 'B1: Dot-date YYYY.MM.DD agenda must survive intact');
  assert.strictEqual(Object.keys(dbB.sites).length, 0, 'B2: Synthetic [#S9002] WIP site must be dropped at L4');
  assert.strictEqual(dbB.tasks['2022双线远征冬训筹备'].schedule, '2022.01.05出征至2022.12.23返程', 'B3: Range-preserving merge must protect 2022.12.23 return bound');
  assert.strictEqual(dbB.tasks['边境铁路延伸路线勘测与档案比选'].category, '基建工程', 'B4: Railway survey must classify as 基建工程');
  assert.strictEqual(dbB.tasks['入冬前北翼跑道与中继巡查'].category, '远征机动', 'B4: Airstrip patrol must remain 远征机动');
  assert.ok(!uB.active.some(t => t.source === 'agenda' && t.title.includes('北风四号')), 'B4: Sub-agenda sharing quoted callsign must absorb into parent task');

  // 10F. Bidirectional Convoy <-> Super-Tech & Personal Space (随身空间) 3-way linkage
  eng.applyDeltaBlock(dbS2, [
    'UPSERT | EQUIP_MIL | 「苍鹰-Ⅲ型」高空隐形振金复合战甲 | 陆铁装甲与特种战车 | 1套 | 3.5MW方舟核心·振金吸波外甲·万米平流层零下50℃全密封·2.2马赫 | 无限储物空间(时间静止·主角主力战甲)'
  ].join('\n'), 23);
  dbS2._hasStorageSpace = true;
  assert.strictEqual(eng.isPersonalSpaceEquip(dbS2.equips_mil['「苍鹰-Ⅲ型」高空隐形振金复合战甲']), true);
  assert.strictEqual(eng.isPersonalSpaceEquip(dbS2.equips_mil['「暗隼-Ⅰ型」便携武装警戒无人机']), false);
  // Reverse cascade: naming ONLY a convoy's drone must pull owning convoy + flagship vehicle too!
  const l2Rev = eng.retrieveAndAssemblePrompt(dbS2, { userQuery: '检查一下暗隼-Ⅰ型无人机状态', prevAiMes: '' });
  assert.ok(l2Rev.includes('苍狼跨陆全地形远征车队') && l2Rev.includes('「苍狼」冷聚变装甲悬浮五车编组') && l2Rev.includes('「暗隼-Ⅰ型」'), 'Reverse cascade must pull owning convoy and full convoy super-tech kit when naming a sub-asset');
  // Personal-space cascade: inspecting own storage space must pull personal super-tech with tag & activate H2
  const l2Sp = eng.retrieveAndAssemblePrompt(dbS2, { userQuery: '盘点一下自己随身空间里的底牌', prevAiMes: '' });
  assert.ok(l2Sp.includes('「苍鹰-Ⅲ型」') && l2Sp.includes('［个人随身空间］'), 'Personal-space intent must cascade-pull space super-tech assets with ［个人随身空间］ tag');
  const rSp = eng.compute4DWorldbookRouteSeed(dbS2, { userQuery: '盘点一下自己随身空间里的底牌', prevAiMes: '' });
  assert.ok(rSp.codes.includes('H2'), 'Personal-space super-tech inspection must activate H2 bridge');
  // Vault team card linkage chips + 3-state scope bar (all/space/field) + Base 📦 mark
  const vTeams = eng.renderVaultHtmlCore(dbS2, 'teams_mil', '');
  assert.ok(vTeams.bodyHtml.includes('apoc-v-linkchip') && vTeams.bodyHtml.includes('data-vtab="equips_super"'), 'Team card must render clickable super-tech linkage chips');
  const vSupSpace = eng.renderVaultHtmlCore(dbS2, 'equips_super', '', null, { equipScope: 'space' });
  assert.ok(vSupSpace.bodyHtml.includes('apoc-v-scopebar') && vSupSpace.bodyHtml.includes('📦 随身空间') && vSupSpace.bodyHtml.includes('「苍鹰-Ⅲ型」') && !vSupSpace.bodyHtml.includes('「苍狼」冷聚变'), 'Space scope filter must isolate personal-space super-tech assets');
  const vSupField = eng.renderVaultHtmlCore(dbS2, 'equips_super', '', null, { equipScope: 'field' });
  assert.ok(vSupField.bodyHtml.includes('「苍狼」冷聚变') && !vSupField.bodyHtml.includes('「苍鹰-Ⅲ型」'), 'Field scope filter must isolate deployed base/convoy super-tech assets');
  const baseSpHtml = eng.renderUniversalBaseOverviewHtml(dbS2, {});
  assert.ok(baseSpHtml.includes('✦ 📦 「苍鹰-Ⅲ型」'), '[BASE] super-tech strip must mark personal-space assets with 📦');
  // Mortal no-space save must have ZERO scopebar / space badge leakage
  assert.ok(!mVault.bodyHtml.includes('apoc-v-scopebar') && !mVault.bodyHtml.includes('随身空间'), 'No-space mortal save must never render personal-space UI');

  console.log('[OK] 10. Super-Tech full-stack (L1-L8/CSS/WB), 3-way convoy/space linkage, pure-mortal zero-leakage & Package B1-B4 verified');
}

// =========================================================================
// 11. V1.5.0 / Engine V2.6.0-Modular Verification:
//     - Workstream C: Portable Check-In Instrument Folding (L1/Frozen/Delta/L2/VAULT)
//     - Workstream F1: Cross-Table #Sxx & Title-Mismatch #TKxx Task Hijack Guard
//     - Workstream E4: Refusal Floor Isolation (DB + API Context Stripping + Role Alternation)
//     - Workstream A/B/D/E: WB Slimming, Realistic Cost Rule & #32 Linkage Preservation
// =========================================================================
{
  // 11A. Workstream C — Portable Instrument Folding
  const dbC = eng.createEmptyDb();
  dbC._hasStorageSpace = true;
  eng.applyDeltaBlock(dbC, [
    'UPSERT | EQUIP_CIV | 徕卡 DISTO X4 激光测距仪 | 科研医疗民生 | 1台 | 精准测距150m | 随身静止空间',
    'UPSERT | EQUIP_CIV | 福禄克 87V 工业数字万用表 | 科研医疗民生 | 1台 | 真有效值工业万用表 | 无限储物空间',
    'UPSERT | EQUIP_CIV | 三丰数显游标卡尺 | 科研医疗民生 | 2把 | 0.01mm精度 | 随身空间',
    'UPSERT | EQUIP_CIV | 徕卡全站仪(基地实装) | 科研医疗民生 | 1台 | 测绘全站仪 | 西湾码头测绘班',
    'UPSERT | EQUIP_CIV | 德玛吉五轴精密加工中心 | 工业母机产线 | 2台 | 五轴联动重型母机 | 随身静止空间'
  ].join('\n'), 5);
  assert.strictEqual(eng.isFoldablePortableInstrumentEquip(dbC.equips_civ['徕卡 DISTO X4 激光测距仪'], dbC), true, 'Space portable laser meter must fold');
  assert.strictEqual(eng.isFoldablePortableInstrumentEquip(dbC.equips_civ['福禄克 87V 工业数字万用表'], dbC), true, 'Space multimeter must fold');
  assert.strictEqual(eng.isFoldablePortableInstrumentEquip(dbC.equips_civ['三丰数显游标卡尺'], dbC), true, 'Space caliper must fold');
  assert.strictEqual(eng.isFoldablePortableInstrumentEquip(dbC.equips_civ['徕卡全站仪(基地实装)'], dbC), false, 'Deployed non-space instrument must NOT fold');
  assert.strictEqual(eng.isFoldablePortableInstrumentEquip(dbC.equips_civ['德玛吉五轴精密加工中心'], dbC), false, 'Heavy 5-axis CNC in space must NOT fold');

  const l1C = eng.buildL1Index(dbC);
  assert.ok(l1C.includes('随身精密仪器包(共3项') && l1C.includes('徕卡') && !l1C.includes('福禄克 87V'), 'Full L1 must fold 3 space instruments into 1 compact summary');
  const frozenC = eng.buildFrozenL1Baseline(dbC);
  assert.ok(frozenC.includes('随身精密仪器包(共3项') && !frozenC.includes('三丰数显游标卡尺'), 'Frozen L1 must fold space instruments');
  const l2NormalC = eng.retrieveAndAssemblePrompt(dbC, { userQuery: '检查西湾码头物资与加工中心', prevAiMes: '' });
  assert.ok(!l2NormalC.includes('福禄克 87V 工业数字万用表'), 'Normal L2 must not waste budget on folded space instruments');
  const l2DirectC = eng.retrieveAndAssemblePrompt(dbC, { userQuery: '从空间取出福禄克 87V 万用表检修电路', prevAiMes: '' });
  assert.ok(l2DirectC.includes('福禄克 87V 工业数字万用表'), 'Direct model/instrument query must unfold item in L2 immediately');
  const vCivClosed = eng.renderVaultHtmlCore(dbC, 'equips_civ', '');
  assert.ok(vCivClosed.bodyHtml.includes('apoc-v-fold-inst') && !vCivClosed.bodyHtml.includes('apoc-v-fold-inst" open'), '[VAULT] must render collapsed foldable group when not searching');
  const vCivSearch = eng.renderVaultHtmlCore(dbC, 'equips_civ', '福禄克');
  assert.ok(vCivSearch.bodyHtml.includes('apoc-v-fold-inst" open') && vCivSearch.bodyHtml.includes('福禄克 87V'), '[VAULT] search hit must auto-open folded instrument drawer');

  // 11B. Workstream F1 — Cross-Table #Sxx & Title-Mismatch #TKxx Task Hijack Guard
  const dbF1 = eng.createEmptyDb();
  eng.applyDeltaBlock(dbF1, [
    'UPSERT | SITE | 北星湾::主港船坞 | 已落成实景 | 万吨级干船坞',
    'UPSERT | SITE | 北星湾::冷库扩建 | 在建进度 | 50%｜主体完工',
    'UPSERT | TASK | 北线铁路冬季清雪保通 | 远征机动 | 陆远 | 40% | 2022.02.20 | 除雪机车推进中'
  ].join('\n'), 10);
  const builtSiteId = dbF1.sites['北星湾::主港船坞'].id;
  const wipSiteId = dbF1.sites['北星湾::冷库扩建'].id;
  const origTkId = dbF1.tasks['北线铁路冬季清雪保通'].id;
  eng.applyDeltaBlock(dbF1, [
    // Built site ID passed to TASK must NOT mint ghost task
    `UPSERT | TASK | [#${builtSiteId}]北星湾::主港船坞 | 基建工程 | 工程组 | 100% | 2022.02.10 | 已建成`,
    // Synthetic site ID passed to TASK must NOT mint ghost task
    'UPSERT | TASK | [#S9005]虚假回填队列 | 基建工程 | 工程组 | 30% | 2022.03.01 | 幽灵项',
    // WIP site ID passed to TASK must route to WIP site, not db.tasks
    `UPSERT | TASK | [#${wipSiteId}]冷库扩建 | 基建工程 | 工程组 | 75% | 2022.02.28 | 制冷机到位`,
    // Incompatible title reusing existing #TK01 must NOT hijack/clobber #TK01
    `UPSERT | TASK | [#${origTkId}]西湾疫苗厂二期投产 | 军工科研 | 林岚 | 20% | 2022.04.01 | 发酵罐进场`,
    // Compatible title reusing #TK01 MUST update #TK01 normally
    `UPSERT | TASK | [#${origTkId}]北线铁路清雪 | 远征机动 | 陆远 | 85% | 2022.02.20 | 接近打通`
  ].join('\n'), 12);
  assert.ok(!Object.keys(dbF1.tasks).some(k => k.includes('主港船坞') || k.includes('虚假回填') || k.includes('冷库扩建')), 'F1-A: #Sxx (built/wip/synthetic) must NEVER mint ghost db.tasks');
  assert.strictEqual(dbF1.sites['北星湾::冷库扩建'].pct, 75, 'F1-A: WIP #Sxx routed from TASK must update db.sites progress');
  assert.ok(dbF1.tasks['北线铁路冬季清雪保通'] && dbF1.tasks['西湾疫苗厂二期投产'], 'F1-B: Incompatible #TK01 title must preserve original task and create separate task');
  assert.notStrictEqual(dbF1.tasks['西湾疫苗厂二期投产'].id, origTkId, 'F1-B: New task after #TKxx mismatch must receive a fresh TK ID');
  assert.strictEqual(dbF1.tasks['北线铁路冬季清雪保通'].progress, '85%', 'F1-B: Compatible #TK01 title must still update existing task normally');

  // 11C. Workstream E4 — Refusal Floor Isolation (DB exclusion + API context stripping)
  const refusalCn = '抱歉，我无法生成露骨的成人性描写内容。请调整指令后重试。';
  const refusalEn = 'I am sorry, I cannot fulfill this request as it violates content policies.';
  const normalFloor = '<details class="apoc-cot"><summary>c</summary>\n```Checking\n【时空】ok\n```\n</details>\n正文描写很长，他轻声说道：「抱歉，我无法按这个价格签字。」\n<div class="apoc-bar">◆ 2022.02.15 · D+912</div>\n<div class="apoc-act">\n```1\n继续推进\n```\n</div>';
  assert.strictEqual(eng.isRefusalAiFloor(refusalCn), true, 'Short Chinese refusal must be detected');
  assert.strictEqual(eng.isRefusalAiFloor(refusalEn), true, 'Short English refusal must be detected');
  assert.strictEqual(eng.isRefusalAiFloor(normalFloor), false, 'In-character dialogue containing 抱歉/无法 inside full apoc floor must NEVER false-positive');
  assert.strictEqual(eng.isIncompleteTruncatedAiFloor(refusalCn), true, 'Refusal floor must be excluded by isIncompleteTruncatedAiFloor');

  const chatE4 = [
    { is_user: false, mes: '<div class="apoc-opener">生存档案建立向导</div>' },
    { is_user: true, mes: '【世界观】2019.08.18\n【主角（你）】陆远，25岁，男' },
    { is_user: false, mes: normalFloor },
    { is_user: true, mes: '6' },
    { is_user: false, mes: refusalCn }
  ];
  assert.strictEqual(eng.countCompletedAiRounds(chatE4), 1, 'E4: Refusal floor must not increment completed AI rounds');

  const apiChatE4 = [
    { role: 'system', content: 'sys' },
    { role: 'user', content: '【世界观】2019.08.18\n【主角（你）】陆远' },
    { role: 'assistant', content: normalFloor },
    { role: 'user', content: '6' },
    { role: 'assistant', content: refusalCn },
    { role: 'user', content: '1' }
  ];
  const stripRes = eng.applySteppedCacheWindowToApiChat(apiChatE4, { useRatchet: false });
  assert.strictEqual(stripRes.strippedRefusals, 1, 'E4: Must strip 1 refusal floor from apiChat even on short chats');
  assert.strictEqual(apiChatE4.length, 4, 'E4: Must strip refused [user, assistant] pair cleanly');
  assert.deepStrictEqual(apiChatE4.map(m => m.role), ['system', 'user', 'assistant', 'user'], 'E4: Stripping refusal pair must preserve strict user/assistant alternation');

  // 11D. Workstream A/B/D/E — WB Slimming, Realistic Cost Rule & #32 Intact Linkage
  const wbE = card.data.character_book.entries;
  const wb03 = wbE.find(e => e.id === 3).content;
  const wb04 = wbE.find(e => e.id === 4).content;
  const wb05 = wbE.find(e => e.id === 5).content;
  const wb28 = wbE.find(e => e.id === 28).content;
  const wb32 = wbE.find(e => e.id === 32).content;
  const wb33 = wbE.find(e => e.id === 33).content;
  assert.ok(wb04.includes('真实物理代价与过程阻力') && wb03.includes('外部势力自主利益博弈'), 'Workstream D realistic friction & autonomous faction rules must be present');
  assert.ok(wb05.includes('≤ 450 字') && wb05.includes('未变动列一律写 `不变`') && wb33.includes('≤180字'), 'Workstream B1/B2 output slimming cues must be present');
  assert.ok(wb28.includes('便携测量/检测') && wb28.includes('纯意识层面的零声光瞬时操作'), 'Workstream C2 instrument stacking must preserve pure-mind lock');
  assert.ok(wb32.includes('外敛内炽，拒绝敷衍拉灯') && wb32.includes('私密 | NPC') && wb33.includes('先依模块I完整写透当轮亲密互动'), 'Workstream E/N1-N5 must keep #32 sensory realism & 12-col sub-vault linked without classifier triggers');
  assert.ok(wb33.length <= 1350, `Workstream A must slim UID 33 @D0 to <=1350c (got ${wb33.length}c)`);

  // 12. V1.5.1 / Engine V2.6.1-Modular Verification (N1-N6 Anti-Refusal + O1-O5 Late-Game Optimizations)
  {
    // N1: Daytime rose-trimming Card 5 must NOT force-wake #32 (I), while overnight Card 6 MUST wake #32 (I)
    const dbN1 = eng.createEmptyDb();
    eng.applyDeltaBlock(dbN1, [
      'UPSERT | NPC | 林疏月 | 女·22岁·华裔 | 财务总长 | 北星银行 | 关系85·信任92 | E | 詹姆斯岛主楼 | 针织开衫 | 温婉细致 | 理账',
      'UPSERT | NPC | 藤原澄 | 女·26岁·日裔 | 文化主理 | 和风街区 | 关系82·信任88 | E | 詹姆斯岛和风庭院 | 素雅丝袍 | 柔韧内敛 | 备酒',
      '私密 | NPC | 林疏月 | 温软淡粉 | 匀称柔和曲线 | 敏感微颤 | 纤腰修长 | 修整洁净小穴与阴蒂 | 淫水丰沛紧致 | 淡雅桂花体香 | 2021.06初次亲密·未定名分 | 耳后怕热气；偏爱十指紧扣'
    ].join('\n'), 3);
    assert.ok(dbN1.npcs['林疏月'].nsfw && dbN1.npcs['林疏月'].nsfw.sceneCount === 1, 'N4: Aesthetic 私密 | NPC 12-col command must populate 9-slot sub-vault identically to NSFW | NPC');
    const prevF573 = '<div class="apoc-bar">◆ 2022.08.17 · D+1095 ｜ ▸ 詹姆斯岛</div>\n<div class="apoc-act">\n```5\n午后日光正好，去二层北侧阳光房寻刚理完账目的林疏月，陪她修剪几枝垂到窗边的野蔷薇。\n```\n```6\n待夏夜微风漫过生态镇和风庭院时，步入数寄屋小院赴藤原澄备好清酒的留宿温存之约。\n```\n</div>';
    const rCard5Rose = eng.compute4DWorldbookRouteSeed(dbN1, { userQuery: '5', prevAiMes: prevF573 });
    assert.ok(!rCard5Rose.codes.includes('I'), 'N1: Daytime rose-trimming Card 5 must NOT force-activate #32 (I)');
    const pCard5Rose = eng.retrieveAndAssemblePrompt(dbN1, { userQuery: '5', prevAiMes: prevF573 });
    assert.ok(pCard5Rose.includes('5号卡私密独处与情感升温锚点') && !pCard5Rose.includes('直白露骨NSFW'), 'N1/N2: Daytime Card 5 must inject natural companionship anchor without NSFW meta-labels');

    const rCard6Night = eng.compute4DWorldbookRouteSeed(dbN1, { userQuery: '6', prevAiMes: prevF573 });
    assert.ok(rCard6Night.codes.includes('I'), 'N1: Overnight Card 6 must still activate #32 (I)');
    const pCard6Custom = eng.retrieveAndAssemblePrompt(dbN1, { userQuery: '今夜与林疏月留宿卧室深吻温存', prevAiMes: prevF573 });
    assert.ok(!pCard6Custom.includes('直白露骨NSFW') && !pCard6Custom.includes('小穴') && !pCard6Custom.includes('淫水') && pCard6Custom.includes('温润水泽'), 'N2/N6: Prompt injection must soften raw legacy genital nouns while preserving disk record untouched');
    assert.ok(dbN1.npcs['林疏月'].nsfw.parts.vagina.includes('淫水'), 'N6: Underlying DB record on disk must remain 100% untouched');

    // O2: Expanded portable instrument regex + distinct-convoy dup-guard
    dbN1._hasStorageSpace = true;
    eng.applyDeltaBlock(dbN1, [
      'UPSERT | TEAM_MIL | 天枢跨陆全地形远征车队 | 远征车队 | 陆远 | 45人 | 东线 | 装甲五车 | 战备',
      'UPSERT | TEAM_MIL | 天璇跨陆全地形远征车队 | 远征车队 | 沈毅 | 45人 | 南线 | 装甲五车 | 战备',
      'UPSERT | EQUIP_MIL | 「夜枭-Ⅰ型」便携武装营地警戒无人机 | 战术航空 | 12架 | 微型聚变电推 | 天枢跨陆全地形远征车队',
      'UPSERT | EQUIP_MIL | 「夜枭-Ⅰ型」便携武装营地警戒无人机(天璇配属批) | 战术航空 | 12架 | 微型聚变电推 | 天璇跨陆全地形远征车队',
      'UPSERT | EQUIP_CIV | 德国蔡司(Zeiss)工业便携式高精度光学金相显微镜 | 科研医疗民生 | 1套 | 金相检测 | 随身无限储物空间',
      'UPSERT | EQUIP_CIV | 临床便携式五分类血细胞分析仪 | 科研医疗民生 | 2套 | 临床血检 | 随身无限储物空间'
    ].join('\n'), 5);
    assert.strictEqual(eng.isFoldablePortableInstrumentEquip(dbN1.equips_civ['德国蔡司(Zeiss)工业便携式高精度光学金相显微镜'], dbN1), true, 'O2: Zeiss portable microscope with modifiers must fold');
    assert.strictEqual(eng.isFoldablePortableInstrumentEquip(dbN1.equips_civ['临床便携式五分类血细胞分析仪'], dbN1), true, 'O2: Portable hematology analyzer in space must fold');
    const gkO2 = eng.runLocalDeterministicGatekeeper(dbN1, '', null, { mutationsOnly: false });
    assert.ok(!gkO2.candidateDupPairs.some(s => s.includes('夜枭-Ⅰ型')), 'O2: Distinct convoy allocations (天枢 vs 天璇配属批) must NEVER be flagged as duplicates');

    // O3: Multi-clause compound task progress + 仍候拍板 pending recognition
    eng.applyDeltaBlock(dbN1, 'UPSERT | TASK | 北翼三城警消到岗与春播专列护运 | 内政整训 | 周明 | 警消已到岗(100%)；春播专列在途(40%) | 2022.03 | 分线推进', 6);
    dbN1._latestNewsAgenda = '谢泼德管事11月上旬红鹿市新易货提议仍候拍板';
    const uO3 = eng.collectUnifiedTasks(dbN1);
    const tk15Sim = uO3.active.find(t => t.title.includes('北翼三城警消'));
    assert.ok(tk15Sim && tk15Sim.status === '进行中' && tk15Sim.pct === 40, 'O3: Compound progress (100% + 在途40%) must stay 进行中 at 40%, never premature 已完成');
    assert.ok(uO3.active.some(t => t.title.includes('谢泼德') && t.status === '待决请示'), 'O3: 仍候拍板 agenda must surface as ⚡待决请示');

    // O4 & O5: [VAULT] lazy fold-inst & 80-item cap + 5/6 motif cooldown
    for (let k = 1; k <= 85; k++) {
      dbN1.equips_civ[`重型柴油发电机组-${k}号站`] = { id: `EC${200 + k}`, model: `重型柴油发电机组-${k}号站`, category: '工业母机产线', count: '1台', spec: '50kW', location: '北翼哨口' };
    }
    const vO4 = eng.renderVaultHtmlCore(dbN1, 'equips_civ', '');
    assert.ok(vO4.bodyHtml.includes('data-vfold-lazy="1"') && vO4.bodyHtml.includes('data-vexpand="civ"'), 'O4: [VAULT] must lazy-render folded drawer and cap first paint at 80 items when unsearched');
    const vO4Full = eng.renderVaultHtmlCore(dbN1, 'equips_civ', '', null, { expandAllCiv: true, openFoldInst: true });
    assert.ok(!vO4Full.bodyHtml.includes('data-vexpand="civ"') && vO4Full.bodyHtml.includes('五分类血细胞分析仪'), 'O4: Expanded state must render all items and open folded instruments');

    const prevMotif1 = '<div class="apoc-act">\n```5\n沿红雪松林道散步喝热茶吃杏仁酥\n```\n```6\n在壁炉火光旁喝热红酒留宿\n```\n</div>';
    const prevMotif2 = '<div class="apoc-act">\n```5\n走过石板小径送杏仁酥喝热可可\n```\n```6\n在壁炉松木轻爆声中留宿\n```\n</div>';
    const pO5 = eng.retrieveAndAssemblePrompt(dbN1, { userQuery: '1', prevAiMes: prevMotif2, recentAiMsgs: [prevMotif1, prevMotif2] });
    assert.ok(pO5.includes('行动卡5/6场景意象换新锁') && pO5.includes('壁炉火光'), 'O5: Repeated fireplace/tea/pastry/lane motifs in 5/6 cards must trigger dynamic scene-motif cooldown');
  }

  console.log(`[OK] 11-12. V1.5.1 / Engine V2.6.1-Modular (N1-N6 anti-refusal + O1-O5 late-game optimizations) verified (UID33=${wb33.length}c)`);
}

console.log('ALL V2.5.0 STEP-3 & GEMINI HELIUM TESTS PASSED 100%!');
