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
const ENGINE_VERSION = pkg.engineVersion || '2.4.1-Modular';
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
cardOut.data.description = String(cardOut.data.description || '').replace(/正式版\s*V\d+\.\d+\.\d+/g, '正式版 V' + CARD_VERSION);
cardOut.data.creator_notes = String(cardOut.data.creator_notes || '').replace(/Formal\s+V\d+\.\d+\.\d+\s*·\s*Engine\s+V[^\s）)]+/g, 'Formal V' + CARD_VERSION + ' · Engine V' + ENGINE_VERSION);
cardOut.data.first_mes = opener;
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
  `一、核心升级亮点（V${CARD_VERSION} / Engine V${ENGINE_VERSION}）：`,
  '1. 八层 DAG 模块化 TavernHelper 引擎（L1 内核底座 ~ L8 运行控制）：配合 __apocModReg v2 跨 iframe 乱序热重载注册表，彻底解耦 #ID 历法底座、地理雷达、实体模型、Delta 编译器、自愈与九维复检、混合 RAG 与 4D 路由、战术视图与酒馆事件总线。',
  '2. 四阶正交世界书（L0~L5 静态脊柱 ＋ 26 原子微模块 ＋ Depth-0 终末锚点）：物理规律、战力标尺、迷雾权责、文学群像、数据契约、交互控制正交分层，配合新增第 9 维 [TASKS] 在途任务时钟看板与自动跨日推进校验，长档不丢线程。',
  '3. 八层 Fold 8 双卡统一主题 v3.4（152KB，暗夜/纸质双主题持久切换）＋ 增强版装备单位兼容语义去重 ＋ 纯凡人否定词剥离 ＋ 阶梯定锚缓存与本地 0-Token [BASE]/[VAULT]/[TASKS] 三联抽屉。',
  '',
  '二、快速导入与酒馆推荐设置：',
  '1. 导入 末日大世界_正式版_V1.0.json（勾选导入随卡世界书与局部正则，确认本角色卡已加入局部正则白名单 character_allowed_regex），并在扩展中开启 TavernHelper 脚本运行权限与 render.enabled = true。',
  '2. 将 fold8-unified-theme-正式版_V1.0.css 粘贴至 SillyTavern「用户设置 -> 自定义 CSS」（移动端推荐字体缩放 1.12，聊天宽度 96%）。',
  '3. 接口连接（Custom OpenAI-compat）：自定义 URL 填写 https://generativelanguage.googleapis.com/v1beta/openai，Prompt 后处理（custom_prompt_post_processing）设为 semi（确保 mid-chat system 注入折叠到相邻 user 消息，不打断隐式前缀缓存）。',
  '4. 采样与上下文推荐参数：开启 max_context_unlocked，最大上下文 900,000（由内置脚本按 18~30 轮黄金档单向防抖阶梯锁窗兼顾 0.5 折隐式缓存与跨间隔冷启动降费），最大回复长度 32,768，Reasoning Effort = medium（支持 UI 下拉实时切换 low / medium / high / xhigh；注：因 Gemini 4 将推理强度序列化在前缀首位，连续游玩期间建议固定一档以免中途切换触发单轮冷缓存重建），Temperature = 0.9，Top P = 0.95，世界书扫描深度 = 1。',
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
