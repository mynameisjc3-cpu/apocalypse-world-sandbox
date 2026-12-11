const assert = require('assert');
const path = require('path');
const engine = require(path.join(__dirname, '..', 'src', 'apoc_rag_engine.js'));

// 1. 11-Column & 12-Column Shorthand NPC Delta Tier Preservation + Latest Floor Note Healing
const shorthandChat = [
  { is_user: false, mes: 'opener' },
  { is_user: true, mes: '【世界观与时间轴载入】加拿大·安大略 D+30\n【主角（你）】测试者\n【能力、天赋与系统】写实生存' },
  {
    is_user: false,
    mes: `<details class="apoc-delta"><summary>本轮档案库同步增量</summary>
\`\`\`Delta
UPSERT | SITE | 北岸港口据点::民用小镇生活区 | 已落成实景 | 混凝土防波堤与港务大楼
UPSERT | NPC | 汉斯·穆勒 | 男·45岁·德裔 | 重机修主管 | 机修车间 | 关系62·信任74 | D+ | 北岸港口据点1号库 | 灰白短发配工装背带裤 | 严谨刻板重工期 | 正在校验柴油发电机组喷油泵
UPSERT | NPC | 埃琳娜·罗西 | 女·31岁·意裔 | 急诊外科医生 | 港口医务室 | 关系58·信任68 | E+ | 港口医务室二楼 | 束发白大褂 | 爽朗干练心直口快 | 清点缝合线与头孢库存
UPSERT | NPC | 周明远 | 男·39岁·华裔 | 结构工程师 | 工程营造组 | 关系55·信任70 | D- | 北防波堤施工段 | 安全帽配防风夹克 | 沉稳细致实事求是 | 复核防波堤钢板桩焊缝
UPSERT | TEAM_CIV | 小镇烘焙供餐班 | 餐饮与机修后勤 | 汉斯·穆勒 | 5人 | 跨境车队在途 | 每日热食保障 | 在途
\`\`\`
</details>`
  },
  {
    is_user: false,
    // Simulate late-game 11-col shorthand UPSERT where model omits tier slot & writes status/location directly!
    mes: `<details class="apoc-delta"><summary>本轮档案库同步增量</summary>
\`\`\`Delta
UPSERT | NPC | 汉斯·穆勒 | 男·45岁 | 重机修主管 | 机修车间 | 关系70·信任82 | 北岸港口据点船坞 | 不变 | 不变 | 完成2号拖轮主机大修并投入冬季巡航
UPSERT | NPC | 埃琳娜·罗西 | 女·31岁 | 急诊外科医生 | 港口医务室 | 关系66·信任79 | 港口医务室手术间 | 不变 | 不变 | 主持冬季防疫筛查与冻伤急救培训
UPSERT | NPC | 周明远 | 男·39岁 | 结构工程师 | 工程营造组 | 关系64·信任78 | 船闸加固工地 | 不变 | 不变 | 主持船闸防冰钢闸门吊装验收
\`\`\`
</details>`
  }
];

const dbHeal = engine.rebuildDbFromChat(shorthandChat);
const badTierNpcs = Object.values(dbHeal.npcs).filter(n => n.tier && !/^(?:UR|SSS|SS|S|A|B|C|D|E|F)[+-]?$|^普通|^无战力|^凡人/i.test(n.tier));
assert.strictEqual(badTierNpcs.length, 0, 'Found NPCs with corrupted tier: ' + JSON.stringify(badTierNpcs));
assert.strictEqual(dbHeal.npcs['汉斯·穆勒'].tier, 'D+');
assert.ok(dbHeal.npcs['汉斯·穆勒'].note.includes('完成2号拖轮主机大修'));
assert.ok(dbHeal.npcs['汉斯·穆勒'].personality.includes('严谨刻板'));
assert.strictEqual(dbHeal.npcs['埃琳娜·罗西'].tier, 'E+');
assert.ok(dbHeal.npcs['埃琳娜·罗西'].note.includes('冬季防疫筛查'));
assert.strictEqual(dbHeal.npcs['周明远'].tier, 'D-');
assert.ok(dbHeal.npcs['周明远'].note.includes('船闸防冰钢闸门'));
assert.ok(dbHeal.teams_civ['小镇烘焙供餐班'].location.includes('北岸港口据点'), 'Cross-stem town team must reconcile to built settlement site');

// 2. Non-Stark Save -> 100% Invisible (0 UI, 0 AI tokens!), and Native Tokyo Save Zero Overwrite
const nonStarkChat = [
  { is_user: false, mes: '<style>斯塔克·漫威尖端工程智慧</style>' }, // Floor 0 opener HTML must NEVER trigger _hasStarkTech!
  { is_user: true, mes: '【世界观与时间轴载入】日本·东京 D-3\n【主角（你）】佐藤拓真\n【能力、天赋与系统】无外挂凡人求生' },
  {
    is_user: false,
    mes: `<details class="apoc-self"><summary>自身状态与随身</summary>
- **战力与体系**：E · 凡人体系
</details>
<details class="apoc-delta"><summary>本轮档案库同步增量</summary>
\`\`\`Delta
UPSERT | SITE | 日本东京湾据点::民用小镇防卫区 | 已落成实景 | 加固街区
UPSERT | TEAM_CIV | 小镇居酒屋餐饮班 | 餐饮后勤 | 山田太郎 | 4人 | 日本东京湾据点一楼 | 热食供应 | 在岗
\`\`\`
</details>`
  }
];
const dbMortal = engine.rebuildDbFromChat(nonStarkChat);
assert.strictEqual(dbMortal._hasStarkTech, false, 'Floor 0 opener HTML must never false-trigger Stark gate!');
assert.strictEqual(dbMortal.ai_core, null);
assert.strictEqual(dbMortal.teams_civ['小镇居酒屋餐饮班'].location, '日本东京湾据点一楼', 'Tokyo native save must keep Tokyo location intact!');
const promptMortal = engine.retrieveAndAssemblePrompt(dbMortal, { userQuery: '搜寻物资' });
assert.ok(!promptMortal.includes('apoc-aicore') && !promptMortal.includes('离线AI中枢'), 'Non-Stark save must have ZERO AI prompt tokens!');
assert.ok(!engine.buildBaseOverviewHtmlCore(dbMortal, {}).includes('apoc-b-aicore'), 'Non-Stark save must have ZERO AI UI in [BASE]!');

// 3. Stark Save BEFORE Building AI (WIP 45%) -> Gate 2 Locked!
const starkPreBuildChat = [
  { is_user: false, mes: 'opener' },
  { is_user: true, mes: '【能力、天赋与系统】斯塔克·漫威尖端工程智慧（C级）' },
  {
    is_user: false,
    mes: `<details class="apoc-self"><summary>自身状态与随身</summary>
- **个人能力与系统**：斯塔克工程智慧［C］
</details>
<details class="apoc-delta"><summary>本轮档案库同步增量</summary>
\`\`\`Delta
UPSERT | SITE | 地下安全屋::「天枢」离线AI超算机房筹建工程 | 在建进度 | 服务器刀片采购在途（推进45%）
\`\`\`
</details>`
  }
];
const dbPre = engine.rebuildDbFromChat(starkPreBuildChat);
assert.strictEqual(dbPre._hasStarkTech, true);
assert.strictEqual(dbPre.ai_core, null, 'WIP AI construction must NOT unlock Gate 2 prematurely!');
const promptPre = engine.retrieveAndAssemblePrompt(dbPre, { userQuery: '继续组装服务器' });
assert.ok(promptPre.includes('严禁提前输出 apoc-aicore 面板'));
assert.ok(!engine.buildBaseOverviewHtmlCore(dbPre, {}).includes('apoc-b-aicore'));

// 4. Stark Save AFTER Building Custom-Named AI ("天枢" via AI_CORE delta, and "星期五" via hardware table!)
const starkCustomDeltaChat = [
  ...starkPreBuildChat,
  {
    is_user: false,
    mes: `<details class="apoc-delta"><summary>本轮档案库同步增量</summary>
\`\`\`Delta
UPSERT | AI_CORE | 天枢 | 二代异构液冷刀片阵列(120TFLOPS) | 地下安全屋全闭环内网＋骨传导加密链路 | 清冷干练的东方女性战术副脑语调 | 24h电网热负荷监控与改装装甲车悬挂载荷验算
\`\`\`
</details>`
  }
];
const dbTianshu = engine.rebuildDbFromChat(starkCustomDeltaChat);
assert.strictEqual(dbTianshu.ai_core.online, true);
assert.strictEqual(dbTianshu.ai_core.name, '天枢');
assert.ok(dbTianshu.ai_core.persona.includes('东方女性战术副脑'));
const promptTianshu = engine.retrieveAndAssemblePrompt(dbTianshu, { userQuery: '设计新装甲车' });
assert.ok(promptTianshu.includes('<summary>天枢 · 日常巡检与方案矫正</summary>'));
assert.ok(engine.buildBaseOverviewHtmlCore(dbTianshu, {}).includes('天枢 · 巡检与方案矫正中枢'));

const starkCustomEquipChat = [
  { is_user: false, mes: 'opener' },
  { is_user: true, mes: '【能力、天赋与系统】斯塔克·漫威尖端工程智慧' },
  {
    is_user: false,
    mes: `<details class="apoc-delta"><summary>本轮档案库同步增量</summary>
\`\`\`Delta
UPSERT | EQUIP_CIV | 「星期五」离线AI超算服务器阵列 | 工业母机产线 | 1套 | 已完成内核编译并通电并网 | 安全屋B2机房
\`\`\`
</details>`
  }
];
const dbFriday = engine.rebuildDbFromChat(starkCustomEquipChat);
assert.strictEqual(dbFriday.ai_core.online, true);
assert.strictEqual(dbFriday.ai_core.name, '星期五');

console.log('[OK] NPC 11/12-col tier preservation, universal settlement reconciliation, and Dual-Gate Custom-Named Stark AI ("天枢" / "星期五" / WIP lock / Non-Stark zero-leak) passed 100%!');
