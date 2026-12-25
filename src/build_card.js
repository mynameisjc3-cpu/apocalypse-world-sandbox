'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { buildEntriesSpec } = require('./worldbook_entries.js');

const PKG_PATH = path.join(__dirname, '..', 'package.json');
const BASE_CARD_PATH = path.join(__dirname, 'templates', 'base_card.json');
const OPENER_PATH = path.join(__dirname, 'templates', 'base_opener.html.md');
const THEME_CSS_PATH = path.join(__dirname, 'templates', 'base_theme.css');
const MODULES_DIR = path.join(__dirname, 'modules');
const MANIFEST_PATH = path.join(MODULES_DIR, 'manifest.json');

const RELEASE_DIR = path.join(__dirname, '..', 'release');
fs.mkdirSync(RELEASE_DIR, { recursive: true });

const OUT_CARD_PATH = path.join(RELEASE_DIR, '末日大世界_正式版_V1.0.json');
const OUT_CSS_PATH = path.join(RELEASE_DIR, 'fold8-unified-theme-正式版_V1.0.css');
const OUT_GUIDE_PATH = path.join(RELEASE_DIR, '末日大世界_正式版_V1.0_说明.txt');

const pkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));
const CARD_VERSION = pkg.version;
if (!CARD_VERSION || typeof CARD_VERSION !== 'string') {
  throw new Error('Missing valid version in package.json');
}
const ENGINE_VERSION = pkg.engineVersion || '2.6.2-Modular';
const FULL_VERSION = 'Formal-V' + CARD_VERSION + '-EngineV' + ENGINE_VERSION;

const baseCard = JSON.parse(fs.readFileSync(BASE_CARD_PATH, 'utf8'));
const opener = fs.readFileSync(OPENER_PATH, 'utf8');
const css = fs.readFileSync(THEME_CSS_PATH, 'utf8');
const modulesManifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));

if (!Array.isArray(modulesManifest) || modulesManifest.length !== 8) {
  throw new Error('Expected 8 modular scripts in src/modules/manifest.json');
}

let totalEngineChars = 0;
const builtScripts = modulesManifest.map((mod) => {
  const modPath = path.join(MODULES_DIR, mod.file);
  const content = fs.readFileSync(modPath, 'utf8');
  // Syntax gate on every layer before bundling into release card
  new vm.Script(content, { filename: mod.file });
  totalEngineChars += content.length;
  return {
    type: mod.type || 'script',
    enabled: mod.enabled !== false,
    name: mod.name,
    id: mod.id,
    content,
    info: mod.info || '',
    button: mod.button || { enabled: false, buttons: [] },
    data: mod.data || {}
  };
});

function toCharacterBookEntry(wiEntry) {
  const posStr = wiEntry.position === 0 ? 'before_char' : 'after_char';
  return {
    id: wiEntry.uid,
    keys: wiEntry.key,
    secondary_keys: wiEntry.keysecondary,
    comment: wiEntry.comment,
    content: wiEntry.content,
    constant: wiEntry.constant,
    selective: wiEntry.selective,
    insertion_order: wiEntry.order,
    enabled: !wiEntry.disable,
    position: posStr,
    use_regex: wiEntry.key.some(k => k.startsWith('/') && /\/[a-z]*$/i.test(k)),
    extensions: {
      position: wiEntry.position,
      exclude_recursion: wiEntry.excludeRecursion ?? true,
      display_index: wiEntry.displayIndex,
      probability: 100,
      useProbability: true,
      depth: wiEntry.depth,
      selectiveLogic: wiEntry.selectiveLogic ?? 0,
      outlet_name: '',
      group: '',
      group_override: false,
      group_weight: 100,
      prevent_recursion: wiEntry.preventRecursion ?? true,
      delay_until_recursion: wiEntry.delayUntilRecursion ?? false,
      scan_depth: wiEntry.scanDepth ?? null,
      match_whole_words: wiEntry.matchWholeWords ?? false,
      use_group_scoring: false,
      case_sensitive: wiEntry.caseSensitive ?? false,
      automation_id: '',
      role: wiEntry.role ?? 0,
      vectorized: false,
      sticky: 0,
      cooldown: 0,
      delay: 0,
      match_persona_description: false,
      match_character_description: false,
      match_character_personality: false,
      match_character_depth_prompt: false,
      match_scenario: false,
      match_creator_notes: false,
      triggers: Array.isArray(wiEntry.triggers) ? wiEntry.triggers.slice() : [],
      ignore_budget: wiEntry.ignoreBudget ?? true
    }
  };
}

const entriesSpec = buildEntriesSpec(css);
const spineCnt = entriesSpec.filter(e => e.constant && !e.disable && e.depth !== 0).length;
const d0Cnt = entriesSpec.filter(e => e.constant && !e.disable && e.depth === 0).length;
const selCnt = entriesSpec.filter(e => !e.constant && !e.disable).length;
const bakCnt = entriesSpec.filter(e => e.disable).length;

const cardOut = JSON.parse(JSON.stringify(baseCard));
cardOut.data.description = String(cardOut.data.description || '').replace(/正式版\s*V\d+\.\d+(?:\.\d+)?/g, '正式版 V' + CARD_VERSION);
cardOut.data.creator_notes = String(cardOut.data.creator_notes || '').replace(/Formal\s+V\d+\.\d+(?:\.\d+)?\s*·\s*Engine\s+V[^\s）)]+/g, 'Formal V' + CARD_VERSION + ' · Engine V' + ENGINE_VERSION);
cardOut.data.first_mes = opener.replace(/Formal\s+V\d+\.\d+(?:\.\d+)?/g, 'Formal V' + CARD_VERSION);
if (cardOut.data.extensions && Array.isArray(cardOut.data.extensions.regex_scripts)) {
  for (const rx of cardOut.data.extensions.regex_scripts) {
    if (rx && rx.id === 'apoc-world-html-fuse-20261204' && typeof rx.replaceString === 'string') {
      rx.replaceString = rx.replaceString.replace(/Formal\s+V\d+\.\d+(?:\.\d+)?/g, 'Formal V' + CARD_VERSION);
    }
  }
}
cardOut.data.character_version = FULL_VERSION;
cardOut.name = cardOut.data.name;
cardOut.description = cardOut.data.description;
cardOut.personality = cardOut.data.personality;
cardOut.scenario = cardOut.data.scenario;
cardOut.first_mes = cardOut.data.first_mes;
cardOut.mes_example = cardOut.data.mes_example;
cardOut.creatorcomment = cardOut.data.creator_notes;
cardOut.tags = Array.isArray(cardOut.data.tags) ? cardOut.data.tags.slice() : [];
if (cardOut.data.extensions) {
  if ('talkativeness' in cardOut.data.extensions) {
    cardOut.talkativeness = cardOut.data.extensions.talkativeness;
  }
  if ('fav' in cardOut.data.extensions) {
    cardOut.fav = cardOut.data.extensions.fav;
  }
}
cardOut.data.character_book = {
  name: '末日大世界·纯丧尸沙盒世界书',
  description: `《末日大世界》通用纯丧尸沙盒世界书（${FULL_VERSION} · 共 ${entriesSpec.length} 条：${spineCnt} 条正交静态缓存脊柱 + ${selCnt} 条 4D 路由原子微模块 + ${d0Cnt} 条 Depth-0 终末执行锚点 + ${bakCnt} 条默认关闭 CSS 备份）`,
  scan_depth: 1,
  token_budget: null,
  recursive_scanning: false,
  extensions: {},
  entries: entriesSpec.map(toCharacterBookEntry)
};
cardOut.data.extensions.tavern_helper = {
  scripts: builtScripts,
  variables: {}
};

const guideTxt = [
  `《末日大世界》SillyTavern 写实丧尸末日沙盒角色卡（Formal V${CARD_VERSION} · Engine V${ENGINE_VERSION}）`,
  '========================================================================',
  '',
  `一、核心升级亮点（V${CARD_VERSION} / Engine V${ENGINE_VERSION} · Gemini Helium / G4 原生深度适配）：`,
  '1. 阶梯冻结 L1 缓存 ＋ 意图自适应 L2（Gemini Helium 95% 隐式缓存跃升）：长档（>30 轮）自动将基线 L1 确定性冻结进缓存前缀（吃满 Helium / G4 95% 缓存折扣，$0.075/1M vs $1.50/1M），@D1 仅发轻量 L1 增量与高信噪比 L2 详档，日常/1v1 亲密轮自动降噪，总输入账单直降约 40%~55%。',
  '2. Gemini Helium（gemini-helium）原生适配：L8 薄代理桥接自动识别 gemini-helium 与 gemini-4-* 官方兼容端点，支持 minimal / low / medium / high / xhigh 五档思考（自动将 none 映射为 minimal 防 400），并精简 UID 33 @D0（减半未缓存字数）＋ 强化沉浸反压缩三模式叙事路由，避免 Helium 默认精简输出压缩剧情张力。',
  '3. 移动端百倍性能与丝滑交互：dedupeEquipTable 预计算提速 100×（496 楼 finalize 从 3.6s 降至 ~0.16s）；合成记录隔离至 9001+ 保留号段零误删；7 条 O(N²) 展示正则默认关闭改由 L8 单遍 O(N) DOM 高亮无损接管（0 楼 0ms、流式零卡顿）；闭合抽屉懒渲染、Fold 8 120Hz 累计位移防跳屏、搜索框焦点保护与 150 秒 AI 复检看门狗。',
  '4. [VAULT] 军/民/✦超时代三栏架构 ＋ 便携仪器自动折叠 ＋ 车队/随身空间三向联动与物理代差锁：设备按军用/民用/✦超时代科技互斥分区（纯凡人档自动隐藏零污染），自动提取能源·材料·耐候·出力四维徽章并启用 8 路径规格保真锁；随身空间便携测量/检测仪器在 L1/L2 自动折叠为单行汇总、在 [VAULT] 收纳入可展开折叠组（搜索或点名即刻展开零丢失）；同时配备跨表/标题防误覆写护盾与拒答楼层自动隔离净化机制。',
  '',
  '二、快速导入与酒馆推荐设置（推荐模型：gemini-helium / gemini-4-neon / gemini-4-carbon）：',
  '1. 导入 末日大世界_正式版_V1.0.json（勾选导入随卡世界书与局部正则，确认本角色卡已加入局部正则白名单 character_allowed_regex），并在扩展中开启 TavernHelper 脚本运行权限与 render.enabled = true。',
  '2. 将 fold8-unified-theme-正式版_V1.0.css 粘贴至 SillyTavern「用户设置 -> 自定义 CSS」（移动端推荐字体缩放 1.12，聊天宽度 96%）。',
  '3. 接口连接（Custom OpenAI-compat）：自定义 URL 填写 https://generativelanguage.googleapis.com/v1beta/openai，模型填写 gemini-helium（或 gemini-4-neon / gemini-4-carbon），Prompt 后处理（custom_prompt_post_processing）设为 semi（确保 mid-chat system 注入折叠到相邻 user 消息，不打断隐式前缀缓存）。',
  '4. 采样与上下文推荐参数：开启 max_context_unlocked，最大上下文 900,000（由内置脚本按 18~30 轮黄金档阶梯锁窗＋冻结 L1 稳定吃满 95% 隐式缓存），最大回复长度 32,768，Reasoning Effort 推荐 medium 或 high（gemini-helium 原生支持 minimal / low / medium / high / xhigh；注：思考 Token 按输出价计费且序列化在前缀首位，连续游玩建议固定一档不中途切换以免缓存重建；Helium 对合理范围内的 Temperature / Top P 会自动由服务端托管忽略），世界书扫描深度 = 1。',
  '5. 在 custom_exclude_body 中填入以下 8 项 YAML 排除键（避免 Gemini OpenAI 兼容端报不支持字段）：',
  '   - top_k',
  '   - logit_bias',
  '   - presence_penalty',
  '   - frequency_penalty',
  '   - seed',
  '   - logprobs',
  '   - top_logprobs',
  '   - verbosity'
].join('\n') + '\n';

fs.writeFileSync(OUT_CARD_PATH, JSON.stringify(cardOut, null, 2), 'utf8');
fs.writeFileSync(OUT_CSS_PATH, css, 'utf8');
fs.writeFileSync(OUT_GUIDE_PATH, guideTxt, 'utf8');
console.log(`[BUILD OK] Built ${FULL_VERSION} release artifacts (${entriesSpec.length} WB entries, ${builtScripts.length} modular scripts / ${totalEngineChars} chars, ${css.length} CSS chars).`);
