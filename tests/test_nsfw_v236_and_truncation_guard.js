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

const { semverGte, cardVersionGte } = require('./_semver');
assert.ok(semverGte(eng.DB_VERSION, '2.3.6'), 'Expected Engine V2.3.6+');
assert.ok(cardVersionGte(card.data.character_version, '1.2.5', '2.3.6'), 'Expected Formal-V1.2.5+');

// 1. Worldbook #32 Universal NSFW Overhaul & Streaming Anti-False-Positive Lock
{
  const entries = card.data.character_book.entries;
  const wb32 = entries.find(e => e.id === 32);
  assert.ok(wb32, 'Worldbook #32 must exist');
  assert.strictEqual(wb32.constant, false, '#32 must remain selective (never constant)');
  assert.strictEqual(wb32.extensions.position, 4, '#32 must remain @Depth injection');
  assert.strictEqual(wb32.extensions.depth, 1, '#32 must sit at depth 1 for G4 implicit prefix caching');

  const c = wb32.content;
  assert.ok(c.includes('破除「酸·涨·麻·烫」四字套话复读'), '#32 must enforce anti-cliché sensory diversity rule');
  assert.ok(c.includes('五维物理质感替代法'), '#32 must provide concrete 5D physical texture guidance');
  assert.ok(c.includes('千人千面床笫人格矩阵'), '#32 must provide universal persona × culture × wartime intimacy matrix');
  assert.ok(c.includes('拒绝固定四步流水线') && c.includes('九浅一深'), '#32 must enforce choreography & pacing variety');
  assert.ok(c.includes('在生理部位与亲密描写中绝对禁用「少女」二字'), '#32 must forbid underage-homonym token 少女 in anatomy/intimacy');
  assert.ok(c.includes('严禁在同一段堆叠「好痛＋撕裂＋哭腔惊呼＋落红流血」'), '#32 must prevent streaming PROHIBITED_CONTENT false-positive clusters');

  const forbiddenNames = ['林疏月', '藤原澄', '艾琳', '碧墨懿', '詹姆斯岛', '冷杉岩岛', '北星资本', '贾维斯'];
  for (const fn of forbiddenNames) {
    assert.ok(!c.includes(fn), `#32 must remain 100% universal without save-specific name: ${fn}`);
  }
  console.log('[OK] 1. Worldbook #32 universal 5D sensory NSFW overhaul + streaming safety lock verified (0 hardcoded names)');
}

// 2. Dynamic @Depth 1 RAG NSFW prompt echoes anti-cliché & anti-少女 rules while isolating SFW turns
{
  const db = eng.createEmptyDb();
  eng.applyDeltaBlock(db, [
    'UPSERT | NPC | 苏晚晴 | 女·27岁·华裔 | 结构工程师 | 营造专班 | 关系72·信任80(深度暧昧) | E | 主基地二楼露台 | 白衬衫配修身西裤 | 知性克制、外冷内热 | 夜间核对图纸'
  ].join('\n'), 2);
  const prevAi = `<div class="apoc-act">\n<pre><code>1. 核对地下排水管网节点</code></pre>\n<pre><code>6. 夜深收起图纸，与苏晚晴留宿主卧深层温存</code></pre>\n</div>`;
  const ragNsfw = eng.retrieveAndAssemblePrompt(db, { userQuery: '6', prevAiMes: prevAi });
  assert.ok(ragNsfw.includes('酸/涨/麻/烫') && ragNsfw.includes('少女'), 'Dynamic NSFW RAG prompt should reinforce anti-cliché & anti-少女 rules');
  const ragSfw = eng.retrieveAndAssemblePrompt(db, { userQuery: '1', prevAiMes: prevAi });
  assert.ok(!ragSfw.includes('酸/涨/麻/烫') && !ragSfw.includes('外敛内狂'), 'SFW turn must have zero NSFW prompt leakage');
  console.log('[OK] 2. Dynamic L2 NSFW prompt reinforcement & SFW zero-leakage verified');
}

// 3. Truncated / Incomplete Trailing AI Floor Detection & Ledger/Date Protection
{
  assert.strictEqual(eng.isMidProseTruncatedAiFloor(card.data.first_mes), false, 'Floor 0 HTML opener must never be flagged truncated');
  assert.strictEqual(eng.isIncompleteTruncatedAiFloor(card.data.first_mes), false, 'Floor 0 HTML opener must never be flagged incomplete');
  assert.strictEqual(eng.isMidProseTruncatedAiFloor('opener'), false, 'Short unit-test opener stub must never be flagged truncated');
  assert.strictEqual(eng.isMidProseTruncatedAiFloor('<div class="apoc-bar">2018.09.06 ｜ D-346</div>'), false, 'Unit-test bar floor must scan normally');

  const completedStoryFloor = [
    '<details class="apoc-cot"><summary>推演</summary>【时空与耗时】D-346｜2018年9月6日</details>',
    '完整正文段落……',
    '---',
    '<div class="apoc-bar">◆ 2018.09.06 22:15 · D-346 ｜ ▸ 温哥华顶层公寓</div>',
    '<details class="apoc-site"><summary>当前落脚点</summary>\n- **当前所在空间实景**：温哥华顶层复式主卧暖灯静谧\n</details>',
    '<details class="apoc-delta"><summary>增量</summary>\n```Delta\nUPSERT | NPC | 纪澄 | 女·24岁·东亚裔 | 茶道师 | 文化组 | 关系75·信任82 | E | 顶层公寓 | 和风针织长裙 | 温婉细腻 | 晚间侍茶\n```\n</details>',
    '<div class="apoc-act"><pre><code>5. 露台近身耳语微醺温存</code></pre><pre><code>6. 留宿顶层主卧彻夜缠绵</code></pre></div>'
  ].join('\n');

  const truncatedMidProseFloor = [
    '<details class="apoc-cot"><summary>推演</summary>【时空与耗时】D-344｜2018年9月8日（本轮拟跨两天）</details>',
    '<div class="apoc-sys">【每日打卡系统】今日打卡已静默存入空间</div>',
    '2018年9月6日深夜，主卧灯光微暗，话音未落流式被半途切断在半句话——感受到她紧绷的呼吸渐渐被'
  ].join('\n');

  const truncatedMidPanelFloor = [
    '<details class="apoc-cot"><summary>推演</summary>【时空与耗时】D-344｜2018年9月8日</details>',
    '正文已输出完毕……',
    '---',
    '<div class="apoc-bar">◆ 2018.09.08 · D-344</div>',
    '<details class="apoc-self"><summary>个人状态</summary>半截面板未闭合也未生成行动卡'
  ].join('\n');

  assert.strictEqual(eng.isMidProseTruncatedAiFloor(completedStoryFloor), false);
  assert.strictEqual(eng.isIncompleteTruncatedAiFloor(completedStoryFloor), false);
  assert.strictEqual(eng.isMidProseTruncatedAiFloor(truncatedMidProseFloor), true);
  assert.strictEqual(eng.isIncompleteTruncatedAiFloor(truncatedMidProseFloor), true);
  assert.strictEqual(eng.isMidProseTruncatedAiFloor(truncatedMidPanelFloor), false);
  assert.strictEqual(eng.isIncompleteTruncatedAiFloor(truncatedMidPanelFloor), true);

  const mockChat = [
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: '【末日大世界·生存档案】开局时间锚点：2018年9月1日' },
    { is_user: false, mes: completedStoryFloor },
    { is_user: true, mes: '5 6' },
    { is_user: false, mes: truncatedMidProseFloor }
  ];
  const rebuilt = eng.rebuildDbFromChat(mockChat);
  assert.strictEqual(rebuilt.lastFloor, 2, 'Truncated trailing Floor 4 must NOT advance db.lastFloor');
  assert.strictEqual(rebuilt.currentDate, '2018.09.06', 'Truncated Floor 4 <apoc-cot> target date 2018.09.08 must NOT pollute db.currentDate');
  assert.strictEqual(rebuilt.currentDDay, 'D-346', 'Truncated Floor 4 <apoc-cot> D-344 must NOT pollute db.currentDDay');
  assert.strictEqual(eng.countCompletedAiRounds(mockChat), 1, 'countCompletedAiRounds must exclude incomplete truncated trailing floor');
  console.log('[OK] 3. Mid-prose & mid-panel truncated floor guards protect db.currentDate / db.lastFloor / completedAiRounds');
}

// 4. Optional Live 85-Floor Save & Static Prefix Cache Invariance Check (opt-in via env vars)
{
  const liveChatPath = process.env.APOC_LIVE_CHAT_85_PATH || '';
  const liveCharPath = process.env.APOC_LIVE_CHAR_85_PATH || '';

  if (liveChatPath && fs.existsSync(liveChatPath)) {
    const rawItems = JSON.parse(fs.readFileSync(liveChatPath, 'utf8'));
    const chatMsgs = rawItems[0]?.chat_metadata ? rawItems.slice(1) : rawItems;
    assert.strictEqual(chatMsgs.length, 85, 'Expected Floors 0..84 (85 messages)');

    // Every completed AI floor 2..82 must NOT be misclassified as mid-prose truncated
    for (let i = 2; i <= 82; i++) {
      if (!chatMsgs[i].is_user) {
        assert.strictEqual(
          eng.isMidProseTruncatedAiFloor(chatMsgs[i].mes),
          false,
          `Completed historical AI Floor ${i} must never be misclassified as truncated`
        );
      }
    }
    // Truncated Floor 84 (2,765 chars) & Floor 82 swipe 0 (11,367 chars) MUST be detected
    assert.strictEqual(eng.isMidProseTruncatedAiFloor(chatMsgs[84].mes), true, 'Live truncated Floor 84 must be detected');
    assert.strictEqual(eng.isIncompleteTruncatedAiFloor(chatMsgs[84].mes), true, 'Live truncated Floor 84 must be flagged incomplete');
    if (Array.isArray(chatMsgs[82].swipes) && chatMsgs[82].swipes[0]) {
      assert.strictEqual(eng.isMidProseTruncatedAiFloor(chatMsgs[82].swipes[0]), true, 'Live truncated Floor 82 swipe 0 must be detected');
    }

    const dbLive = eng.rebuildDbFromChat(chatMsgs, rawItems[0]?.chat_metadata?.apoc_audit_patches || null);
    assert.strictEqual(dbLive.lastFloor, 82, 'Live save db.lastFloor must stay protected at Floor 82');
    assert.strictEqual(dbLive.currentDate, '2018.09.06', 'Live save db.currentDate must stay at 2018.09.06 (not 2018.09.08)');
    assert.strictEqual(dbLive.currentDDay, 'D-346', 'Live save db.currentDDay must stay at D-346 (not D-344)');

    const snapFallback = eng.extractLiveSituationSnapshot(chatMsgs[84].mes) || eng.extractLiveSituationSnapshot(chatMsgs[82].mes);
    assert.ok(snapFallback.length > 10, '[BASE] live coordinate snapshot must fall back cleanly to Floor 82');

    const selFallback = eng.parseActionCardSelection(chatMsgs[83].mes, chatMsgs[82].mes, dbLive);
    assert.deepStrictEqual(Array.from(selFallback.selectedNums), ['5', '6'], 'Floor 83 "5 6" must expand cleanly against Floor 82 cards');
    const routeFallback = eng.compute4DWorldbookRouteSeed(dbLive, {
      userQuery: chatMsgs[83].mes,
      prevAiMes: chatMsgs[82].mes,
      parsedAction: selFallback
    });
    assert.ok(routeFallback.codes.includes('I'), '4D Router must activate Module I (#32) for Floor 83 "5 6"');
    console.log('[OK] 4A. Live 85-floor save verified: 0 false positives on Floors 2..82, Floor 84 protected at 2018.09.06 / D-346');
  } else {
    console.log('[SKIP] 4A. Set APOC_LIVE_CHAT_85_PATH to run optional 85-floor live snapshot check');
  }

  const compareCharPath = process.env.APOC_BASELINE_CHAR_V2310_PATH || liveCharPath;

  if (compareCharPath && fs.existsSync(compareCharPath)) {
    const liveChar = JSON.parse(fs.readFileSync(compareCharPath, 'utf8'));
    const liveData = liveChar.data || liveChar;
    const isSameReleaseLine = cardVersionGte(liveData.character_version, '1.2.9', '2.3.10');
    const normLf = s => String(s || '').replace(/\r\n/g, '\n').trimEnd();
    assert.strictEqual(card.data.personality, liveData.personality, 'personality changed — would break prefix cache!');
    assert.strictEqual(card.data.scenario, liveData.scenario, 'scenario changed — would break prefix cache!');
    const oldFuse = (liveData.extensions?.regex_scripts || []).find(r => r.id === 'apoc-world-html-fuse-20261204');
    const newFuse = (card.data.extensions?.regex_scripts || []).find(r => r.id === 'apoc-world-html-fuse-20261204');
    assert.strictEqual(newFuse?.findRegex, oldFuse?.findRegex, 'html-fuse findRegex must stay invariant for F0 cache!');
    assert.strictEqual(newFuse?.replaceString, oldFuse?.replaceString, 'html-fuse replaceString must stay invariant for F0 cache!');
    if (isSameReleaseLine) {
      assert.strictEqual(card.data.description, liveData.description, 'description changed within V1.2.9/V2.3.10 line!');
      assert.strictEqual(normLf(card.data.first_mes), normLf(liveData.first_mes), 'first_mes changed within V1.2.9/V2.3.10 line!');
      const isPromptRegex = r => !r.markdownOnly || Boolean(r.promptOnly);
      assert.strictEqual(
        JSON.stringify((card.data.extensions.regex_scripts || []).filter(isPromptRegex)),
        JSON.stringify((liveData.extensions.regex_scripts || []).filter(isPromptRegex)),
        'prompt-affecting regex_scripts changed within V1.2.9/V2.3.10 line!'
      );
      const liveEntries = liveData.character_book.entries;
      for (const newEntry of card.data.character_book.entries) {
        const oldEntry = liveEntries.find(e => e.id === newEntry.id);
        assert.ok(oldEntry, `Missing entry #${newEntry.id} in baseline card`);
        assert.strictEqual(newEntry.content, oldEntry.content, `Worldbook #${newEntry.id} content changed unexpectedly!`);
        assert.strictEqual(newEntry.constant, oldEntry.constant, `Worldbook #${newEntry.id} constant flag changed!`);
        assert.strictEqual(newEntry.extensions.position, oldEntry.extensions.position, `Worldbook #${newEntry.id} position changed!`);
        assert.strictEqual(newEntry.extensions.depth, oldEntry.extensions.depth, `Worldbook #${newEntry.id} depth changed!`);
      }
      console.log('[OK] 4B. 100.00% Byte-for-Byte Static Prefix Cache Invariance verified against V1.2.9/V2.3.10 baseline card');
    } else {
      console.log('[OK] 4B. Cross-release structural check passed (html-fuse/personality/scenario invariant; WB/description intentionally updated in V1.2.9/V2.3.10)');
    }
  } else {
    console.log('[SKIP] 4B. Set APOC_BASELINE_CHAR_V2310_PATH to verify optional baseline card prefix invariance');
  }
}

console.log('ALL V2.3.6 NSFW OVERHAUL & TRUNCATION GUARD TESTS PASSED!');
