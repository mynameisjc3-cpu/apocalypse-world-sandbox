'use strict';
const fs = require('fs');
const path = require('path');
const { buildEntriesSpec } = require('./worldbook_entries.js');

const BASE_CARD_PATH = path.join(__dirname, 'templates', 'base_card.json');
const OPENER_PATH = path.join(__dirname, 'templates', 'base_opener.html.md');
const THEME_CSS_PATH = path.join(__dirname, 'templates', 'base_theme.css');
const ENGINE_JS_PATH = path.join(__dirname, 'apoc_rag_engine.js');

const RELEASE_DIR = path.join(__dirname, '..', 'release');
fs.mkdirSync(RELEASE_DIR, { recursive: true });

const OUT_CARD_PATH = path.join(RELEASE_DIR, '末日大世界_正式版_V1.0.json');
const OUT_CSS_PATH = path.join(RELEASE_DIR, 'fold8-unified-theme-正式版_V1.0.css');
const OUT_GUIDE_PATH = path.join(RELEASE_DIR, '末日大世界_正式版_V1.0_说明.txt');

const baseCard = JSON.parse(fs.readFileSync(BASE_CARD_PATH, 'utf8'));
const opener = fs.readFileSync(OPENER_PATH, 'utf8');
const css = fs.readFileSync(THEME_CSS_PATH, 'utf8');
const engineJs = fs.readFileSync(ENGINE_JS_PATH, 'utf8');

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
      exclude_recursion: true,
      display_index: wiEntry.displayIndex,
      probability: 100,
      useProbability: true,
      depth: wiEntry.depth,
      selectiveLogic: 0,
      outlet_name: '',
      group: '',
      group_override: false,
      group_weight: 100,
      prevent_recursion: true,
      delay_until_recursion: false,
      scan_depth: wiEntry.scanDepth,
      match_whole_words: null,
      use_group_scoring: false,
      case_sensitive: null,
      automation_id: '',
      role: 0,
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
      triggers: [],
      ignore_budget: true
    }
  };
}

const entriesSpec = buildEntriesSpec(css);
const cardOut = JSON.parse(JSON.stringify(baseCard));
cardOut.first_mes = opener;
cardOut.data.first_mes = opener;
cardOut.data.character_version = 'Formal-V1.2.7-EngineV2.3.8';
cardOut.data.character_book = {
  name: '末日大世界·纯丧尸沙盒世界书',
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
      info: '',
      button: { enabled: false, buttons: [] },
      data: {}
    }
  ]
};

const guideTxt = [
  '《末日大世界》SillyTavern 写实丧尸末日沙盒角色卡（Formal V1.2.7 · Engine V2.3.8）',
  '========================================================================',
  '',
  '一、核心升级亮点（V1.2.7 / Engine V2.3.8）：',
  '1. 明暗双轨保密与跨国军备灰黑线＋随身空间无痕闭环：涉敏军购、灰黑市交易或配合未解密底牌的行动在未点名派下属经手时 100% 属主角单线保密暗棋（严禁夺舍主角向不知情下属或顾问开口商量泄密）；自动联动境外防务灰线/PMSC与随身空间零海关无痕收容（纯凡人档走海外保税库/隔离暗运），杜绝白线教条劝退。',
  '2. 三维人际圈层权责隔离与跨期招募按期到岗闭环：外部按单顾问止步本行契约，内部直属执行层由雇主直接下令对口交办；跨期满寻访/检疫周期的在途招募自动签约建档入 NPC 与 TEAM_CIV/MIL。',
  '3. 4D 状态×意图确定性世界书路由 ＋ 26 个通用原子微模块（scan_depth=1，Depth 2 隐式缓存 100% 锁定）＋ 通用五维质感与千人千面 NSFW 微模块 I ＋ 流式截断楼层底账保护与终身唯一 [#ID] 九维复检。',
  '',
  '二、快速导入与酒馆推荐设置：',
  '1. 导入 末日大世界_正式版_V1.0.json（勾选导入随卡世界书与局部正则），并在扩展中开启 TavernHelper 脚本运行权限。',
  '2. 将 fold8-unified-theme-正式版_V1.0.css 粘贴至 SillyTavern「用户设置 -> 自定义 CSS」（移动端推荐字体缩放 1.12，聊天宽度 96%）。',
  '3. Gemini 推荐参数：最大上下文 900,000（由内置脚本按 18~30 轮黄金档单向防抖阶梯锁窗兼顾 0.5 折隐式缓存与跨间隔冷启动降费），最大回复长度 32,768，Reasoning Effort = medium（支持 UI 下拉实时切换 low / medium），Temperature = 0.9，世界书扫描深度 = 1。'
].join('\n');

fs.writeFileSync(OUT_CARD_PATH, JSON.stringify(cardOut, null, 2), 'utf8');
fs.writeFileSync(OUT_CSS_PATH, css, 'utf8');
fs.writeFileSync(OUT_GUIDE_PATH, guideTxt, 'utf8');
console.log('[BUILD OK] Built V1.2.7 / Engine V2.3.8 release artifacts (' + entriesSpec.length + ' WB entries, ' + engineJs.length + ' engine chars).');
