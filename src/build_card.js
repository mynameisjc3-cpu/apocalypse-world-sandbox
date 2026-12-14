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
cardOut.data.character_version = 'Formal-V1.2-EngineV2.3.1';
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
  '《末日大世界》SillyTavern 写实丧尸末日沙盒角色卡（Formal V1.2 · Engine V2.3.1）',
  '======================================================================',
  '',
  '一、核心升级亮点（V1.2 / Engine V2.3.1）：',
  '1. 三维人际圈层权责隔离与跨期招募按期到岗闭环：严格区分外部按单顾问（仅管本行契约与重大法规死线，零越界包办内部工程选址/招人/跨城陪站）与内部直属执行层（雇主/首领直接下令对口交办）；跨期满寻访/检疫周期的在途招募自动签约建档入 NPC 与 TEAM_CIV/MIL，根治执行层空心化与单一顾问霸榜。',
  '2. 4D 状态×意图确定性世界书路由 ＋ 26 个通用原子微模块（scan_depth=1，Depth 2 隐式缓存 100% 锁定，移除高资产 A2 常驻偏置并支持在途招募 WIP 跨期自动唤醒 A3/G3）。',
  '3. 八表终身唯一 [#ID] 创建即锁定 ＋ 九维后台 AI 书记员复检（含 NODE 全角竖线分列自愈、WIP 百分比与财务兜底词精准剥离、REMOVE 子项零残影）。',
  '4. 正式核心聚集点联动 · 四周【海·陆·空周边市镇态势盘】与离线强 AI 中枢「零外部社交接口」物理静默锁。',
  '',
  '二、快速导入与酒馆推荐设置：',
  '1. 导入 末日大世界_正式版_V1.0.json（勾选导入随卡世界书与局部正则），并在扩展中开启 TavernHelper 脚本运行权限。',
  '2. 将 fold8-unified-theme-正式版_V1.0.css 粘贴至 SillyTavern「用户设置 -> 自定义 CSS」（移动端推荐字体缩放 1.12，聊天宽度 96%）。',
  '3. Gemini 推荐参数：最大上下文 900,000（由内置脚本按 45~60 轮阶梯锁窗吃满 0.5 折隐式缓存），最大回复长度 32,768，Reasoning Effort = medium，Temperature = 0.9，世界书扫描深度 = 1。'
].join('\n');

fs.writeFileSync(OUT_CARD_PATH, JSON.stringify(cardOut, null, 2), 'utf8');
fs.writeFileSync(OUT_CSS_PATH, css, 'utf8');
fs.writeFileSync(OUT_GUIDE_PATH, guideTxt, 'utf8');
console.log('[BUILD OK] Built V1.2 / Engine V2.3.1 release artifacts (' + entriesSpec.length + ' WB entries, ' + engineJs.length + ' engine chars).');
