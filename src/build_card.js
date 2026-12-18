'use strict';
const fs = require('fs');
const path = require('path');
const { buildEntriesSpec } = require('./worldbook_entries.js');

const PKG_PATH = path.join(__dirname, '..', 'package.json');
const BASE_CARD_PATH = path.join(__dirname, 'templates', 'base_card.json');
const OPENER_PATH = path.join(__dirname, 'templates', 'base_opener.html.md');
const THEME_CSS_PATH = path.join(__dirname, 'templates', 'base_theme.css');
const ENGINE_JS_PATH = path.join(__dirname, 'apoc_rag_engine.js');

const RELEASE_DIR = path.join(__dirname, '..', 'release');
fs.mkdirSync(RELEASE_DIR, { recursive: true });

const OUT_CARD_PATH = path.join(RELEASE_DIR, '末日大世界_正式版_V1.0.json');
const OUT_CSS_PATH = path.join(RELEASE_DIR, 'fold8-unified-theme-正式版_V1.0.css');
const OUT_GUIDE_PATH = path.join(RELEASE_DIR, '末日大世界_正式版_V1.0_说明.txt');

const CARD_VERSION = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8')).version;
if (!CARD_VERSION || typeof CARD_VERSION !== 'string') {
  throw new Error('Missing valid version in package.json');
}
const baseCard = JSON.parse(fs.readFileSync(BASE_CARD_PATH, 'utf8'));
const opener = fs.readFileSync(OPENER_PATH, 'utf8');
const css = fs.readFileSync(THEME_CSS_PATH, 'utf8');
const engineJs = fs.readFileSync(ENGINE_JS_PATH, 'utf8');
const dbVersionMatch = engineJs.match(/const\s+DB_VERSION\s*=\s*['"]([^'"]+)['"]/);
if (!dbVersionMatch) {
  throw new Error('Missing DB_VERSION in ' + ENGINE_JS_PATH);
}
const DB_VERSION = dbVersionMatch[1];
const FULL_VERSION = 'Formal-V' + CARD_VERSION + '-EngineV' + DB_VERSION;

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
const cardOut = JSON.parse(JSON.stringify(baseCard));
cardOut.data.description = String(cardOut.data.description || '').replace(/正式版\s*V\d+\.\d+\.\d+/g, '正式版 V' + CARD_VERSION);
cardOut.data.creator_notes = String(cardOut.data.creator_notes || '').replace(/Formal\s+V\d+\.\d+\.\d+\s*·\s*Engine\s+V\d+\.\d+\.\d+/g, 'Formal V' + CARD_VERSION + ' · Engine V' + DB_VERSION);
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
  description: '《末日大世界》通用纯丧尸沙盒世界书（' + FULL_VERSION + ' · 共 ' + entriesSpec.length + ' 条：8 条常驻底座 + 26 条 4D 路由原子微模块 + 1 条默认关闭 CSS 备份）',
  scan_depth: 1,
  token_budget: null,
  recursive_scanning: false,
  extensions: {},
  entries: entriesSpec.map(toCharacterBookEntry)
};
cardOut.data.extensions.tavern_helper = {
  scripts: [
    {
      type: 'script',
      enabled: true,
      name: '末日大世界 正式版 · 通用八表#ID档案库、4D路由与聚集点海陆空态势引擎',
      id: 'apoc-v31-universal-rag-vault',
      content: engineJs,
      info: FULL_VERSION + ' · 通用八表 #ID 档案库、4D 确定性路由、阶梯定锚缓存与本地 0-Token [BASE]/[VAULT] 引擎。',
      button: { enabled: false, buttons: [] },
      data: {}
    }
  ]
};

const guideTxt = [
  '《末日大世界》SillyTavern 写实丧尸末日沙盒角色卡（Formal V' + CARD_VERSION + ' · Engine V' + DB_VERSION + '）',
  '========================================================================',
  '',
  '一、核心升级亮点（V' + CARD_VERSION + ' / Engine V' + DB_VERSION + '）：',
  '1. 明暗双轨保密与跨国军备灰黑线＋随身空间无痕闭环：涉敏军购、灰黑市交易或配合未解密底牌的行动在未点名派下属经手时 100% 属主角单线保密暗棋（严禁夺舍主角向不知情下属或顾问开口商量泄密）；自动联动境外防务灰线/PMSC与随身空间零海关无痕收容（纯凡人档走海外保税库/隔离暗运），杜绝白线教条劝退。',
  '2. 三维人际圈层权责隔离与跨期招募按期到岗闭环：外部按单顾问止步本行契约，内部直属执行层由雇主直接下令对口交办；跨期满寻访/检疫周期的在途招募自动签约建档入 NPC 与 TEAM_CIV/MIL。',
  '3. 4D 状态×意图确定性世界书路由 ＋ 26 个通用原子微模块（scan_depth=1，Depth 1 ＋ strip-old-panels minDepth=1 ＋ @D1 紧凑热态续接块双锁同解，Gemini 4 稳态隐式前缀缓存命中率跃升至 75%~78%）＋ 通用五维质感与千人千面 NSFW 微模块 I ＋ 流式截断楼层底账保护与终身唯一 [#ID] 九维复检。',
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
console.log('[BUILD OK] Built V' + CARD_VERSION + ' / Engine V' + DB_VERSION + ' release artifacts (' + entriesSpec.length + ' WB entries, ' + engineJs.length + ' engine chars).');
