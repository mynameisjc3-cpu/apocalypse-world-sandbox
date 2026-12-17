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
assert.ok(semverGte(eng.DB_VERSION, '2.3.5'), 'Expected Engine V2.3.5+');
assert.ok(cardVersionGte(card.data.character_version, '1.2.4', '2.3.5'), 'Expected Formal-V1.2.4+');

// 1. Test 13-col & 14-col NPC Delta where genderAge and heritage were split across two pipe columns
{
  const db = eng.createEmptyDb();
  eng.applyDeltaBlock(db, [
    'UPSERT | NPC | 克拉拉·诺瓦克 | 女·52岁 | 欧陆白人 | 国际学校候任创校校长 | 离岸教育运营公司 | 关系25·信任40(新签约高管) | E | 北美西海岸校区(筹备课程体系) | 银灰短发，亚麻西装套裙 | 温和坚定、注重全人教育｜从容端重学院派语感 | 本轮跨期满签约到岗，领衔16人教研团',
    'UPSERT | NPC | 梁哲远 | 男·40岁 | 华裔学者 | 公共图书馆候任馆长兼架构师 | 离岸教育运营公司 | 关系24·信任38(新签约主管) | E | 北美西海岸校区(对接地下离线数据中心) | 清瘦黑框眼镜，深灰高领毛衣 | 严谨极客、偏执数据冗余 | 北美技术精英语感 | 本轮跨期满签约到岗，启动15万册藏书归档'
  ].join('\n'), 10);

  const n1 = db.npcs['克拉拉·诺瓦克'];
  assert.ok(n1, '13-col NPC should exist');
  assert.strictEqual(n1.genderAge, '女·52岁');
  assert.strictEqual(n1.heritage, '欧陆白人');
  assert.strictEqual(n1.role, '国际学校候任创校校长');
  assert.strictEqual(n1.org, '离岸教育运营公司');
  assert.strictEqual(n1.tier, 'E');
  assert.ok(n1.location.includes('西海岸校区'), 'Location should not shift to E');
  assert.ok(n1.look.includes('银灰短发'), 'Look should not shift to location');
  assert.ok(n1.voice.includes('学院派语感'), 'Voice should extract cleanly');

  const n2 = db.npcs['梁哲远'];
  assert.ok(n2, '14-col NPC should exist');
  assert.strictEqual(n2.genderAge, '男·40岁');
  assert.strictEqual(n2.heritage, '华裔学者');
  assert.strictEqual(n2.role, '公共图书馆候任馆长兼架构师');
  assert.strictEqual(n2.tier, 'E');
  assert.strictEqual(n2.voice, '北美技术精英语感');
  console.log('[OK] 1. 13-col & 14-col split genderAge | heritage NPC Delta auto-coalesced with zero column shift');
}

// 2. Test REMOVE | SITE same-floor <details class="apoc-site"> ghost resurrection prevention
{
  const fl1 = `<div class="apoc-bar">2018.07.30 ｜ D-384</div>\n正文\n---\n<details class="apoc-delta"><summary>变更</summary>\n\`\`\`Delta\nUPSERT | SITE | 主基地岛::传统五大匠人全包招募规划 | 在建进度 | 25%｜首批已转入背调试艺阶段，预计2018年秋冬季分批登岛\n\`\`\`\n</details>`;
  const fl2 = `<div class="apoc-bar">2018.09.05 ｜ D-347</div>\n正文\n---\n<details class="apoc-site"><summary>据点</summary>\n- **在建与在途队列**：\n  - 主基地岛·传统五大匠人全包招募规划：进度 75%（全员已签约，秋冬季分批登岛）\n</details>\n<details class="apoc-delta"><summary>变更</summary>\n\`\`\`Delta\nREMOVE | SITE | [S01]主基地岛::传统五大匠人全包招募规划 | ALL | 五大匠人团队全员已签约转入TEAM_CIV，核销旧招募项\n\`\`\`\n</details>`;
  const db = eng.rebuildDbFromChat([
    { is_user: false, mes: 'opener' },
    { is_user: true, mes: 'dossier' },
    { is_user: false, mes: fl1 },
    { is_user: true, mes: '推进' },
    { is_user: false, mes: fl2 }
  ]);
  assert.strictEqual(Object.keys(db.sites).length, 0, 'Removed WIP site must not be resurrected by same-floor apoc-site summary');
  console.log('[OK] 2. REMOVE | SITE blocks same-floor apoc-site ghost resurrection');
}

// 3. Test partial "(不变)" preservation in mergeField (e.g. "28人(不变)")
{
  const db = eng.createEmptyDb();
  eng.applyDeltaBlock(db, 'UPSERT | TEAM_MIL | 远洋海事防务编队 | 远洋海军护航 | 斯特林 | 28人(总船长1人＋退役海军轮机航海骨干27人) | 北美西岸基地 | 执掌跨洋科考护航编队 | 七舰现货编组 | 全员在役', 6);
  eng.applyDeltaBlock(db, 'UPSERT | TEAM_MIL | 远洋海事防务编队 | 不变 | 不变 | 28人(不变) | 欧洲干船坞实地验船 | 不变 | 不变 | 实地验船中', 8);
  const tm = Object.values(db.teams_mil)[0];
  assert.strictEqual(tm.strength, '28人(总船长1人＋退役海军轮机航海骨干27人)', 'Rich strength breakdown should be preserved across "28人(不变)"');
  console.log('[OK] 3. Partial "28人(不变)" preserves detailed breakdown cleanly');
}

// 4. Test EQUIP_MIL primary-model classification & shorthand normalization + WIP space-tolerant targetWindow
{
  const db = eng.createEmptyDb();
  db.currentUtc = Date.UTC(2018, 8, 5); // 2018-09-05
  eng.applyDeltaBlock(db, [
    'UPSERT | EQUIP_MIL | 制式双营满编轻重步兵武器与战术装具包(含步枪1400支·机枪84挺·防弹插板1400套) | 单兵军火 | 2个营满编基数 | 全新封油单兵与重火配置，附12架察打一体战术无人机平台 | 储物空间',
    'UPSERT | EQUIP_MIL | 全自动弹药生产复装成套加工机床线 | 重火防空 | 1整条产线 | 多工位弹壳冲床与装药流水线 | 储物空间',
    'UPSERT | EQUIP_CIV | 双发水陆两栖涡桨通用机 | 民用载具 | 2架 | 极短距起降兼水陆两栖 | 托管机库',
    'UPSERT | SITE | 主基地岛::一期总包全岛建设 | 在建进度 | 71%（跑道预计8月14日迎机）',
    'UPSERT | SITE | 主基地岛::首批大宗民用战略物资集中采购 | 在建进度 | 87% ｜ 预计 2018 年 10 月底前全数收官'
  ].join('\n'), 6);
  eng.applyDeltaBlock(db, 'UPSERT | SITE | [S01]主基地岛::一期总包全岛建设 | 在建进度 | 89%｜医院机电收尾10月下旬前竣工，预计 2019 年春季全面竣工', 8);

  const emList = Object.values(db.equips_mil);
  const infPkg = emList.find(e => e.model.includes('步兵武器'));
  const ammoLine = emList.find(e => e.model.includes('机床线'));
  const civPlane = Object.values(db.equips_civ)[0];
  assert.strictEqual(infPkg.category, '单兵军火与战术装备', 'Infantry weapons kit must not be hijacked by drone mention in loadout');
  assert.strictEqual(ammoLine.category, '重火器与防空雷达', 'Shorthand 重火防空 must normalize to 重火器与防空雷达');
  assert.strictEqual(civPlane.category, '民用交通与工程载具', 'Shorthand 民用载具 must normalize to 民用交通与工程载具');

  const s1 = Object.values(db.sites).find(s => s.zoneName.includes('一期总包'));
  const s2 = Object.values(db.sites).find(s => s.zoneName.includes('大宗民用'));
  assert.strictEqual(s1.targetWindow, '2019年春季全面竣工');
  assert.strictEqual(s2.targetWindow, '2018年10月底前全数收官');
  console.log('[OK] 4. Equipment category normalization & WIP space-tolerant targetWindow verified');
}

// 5. Test A-Tier Stepped Cache Window (45~75 rounds, immune to dynamic @Depth 0/1/2 fluctuations & monotonic ratchet)
{
  eng.resetSteppedWindowRatchet();
  function makeApiChat(numRoundsAfterDossier, dynamicRagSize) {
    const arr = [
      { role: 'system', content: 'S'.repeat(16000) },
      { role: 'assistant', content: 'F0_OPENER_FUSED' },
      { role: 'user', content: 'F1_SURVIVAL_DOSSIER_' + 'D'.repeat(1700) }
    ];
    for (let r = 1; r <= numRoundsAfterDossier; r++) {
      const isLatestAi = (r === numRoundsAfterDossier);
      arr.push({ role: 'assistant', content: (`R${r}_AI_`).padEnd(isLatestAi ? 19000 : 7800, '文') });
      if (r === numRoundsAfterDossier) {
        // @Depth 2 WB (system), @Depth 1 RAG (system), latest User, @Depth 0 checklist (system)
        arr.splice(arr.length - 1, 0, { role: 'system', content: 'W'.repeat(dynamicRagSize) });
        arr.push({ role: 'system', content: 'R'.repeat(dynamicRagSize * 2) });
        arr.push({ role: 'user', content: `USER_TURN_${r}` });
        arr.push({ role: 'system', content: 'C'.repeat(2000) });
      } else {
        arr.push({ role: 'user', content: `USER_TURN_${r}` });
      }
    }
    return arr;
  }

  // At 20 rounds (40 conv msgs) and 30 rounds (60 conv msgs): untrimmed inside Golden Tier (18~30 rounds)!
  const c20 = makeApiChat(20, 12000);
  const r20 = eng.applySteppedCacheWindowToApiChat(c20);
  assert.strictEqual(r20.trimmed, false, '20 rounds must not trim');

  const c30 = makeApiChat(30, 14000);
  const r30 = eng.applySteppedCacheWindowToApiChat(c30);
  assert.strictEqual(r30.trimmed, false, '30 rounds (60 conv msgs) must still fit inside Golden Tier 18~30 breathing window');

  // At 31 rounds (62 conv msgs): steps cleanly by 24 msgs (12 rounds) -> keeps 38 msgs (19 rounds), anchored at R13_AI!
  const c31 = makeApiChat(31, 18000); // large dynamic RAG
  const r31 = eng.applySteppedCacheWindowToApiChat(c31);
  assert.strictEqual(r31.trimmed, true);
  assert.strictEqual(r31.dropped, 24);
  assert.ok(c31[3].content.startsWith('R13_AI_'), 'Cut must land cleanly on R13 assistant floor');

  // Next turn (32 rounds) with MUCH SMALLER dynamic RAG: anchor MUST stay fixed at dropped=24 (R13_AI_) with zero backward oscillation!
  const c32 = makeApiChat(32, 2000);
  const r32 = eng.applySteppedCacheWindowToApiChat(c32);
  assert.strictEqual(r32.dropped, 24);
  assert.ok(c32[3].content.startsWith('R13_AI_'), 'Anchor must stay 100% locked across dynamic RAG size swings');
  console.log('[OK] 5. Golden-Tier (18~30 rounds) Stepped Cache Window & anti-oscillation ratchet verified');
}
