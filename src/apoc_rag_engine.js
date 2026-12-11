/* ============================================================================
 * Apocalypse World Release V1.0 · Universal 8-Table Auto-DB, Cross-Table Self-Healing, Calibrated Natural Dialogue RAG,
 * NPC Heritage × Personality Speech Micro-Tuning, Stepped Implicit-Cache Window,
 * Local 0-Token [BASE] Panoramic Dashboard & [VAULT] Atlas Engine
 * - 100% Blank-Canvas Universal (Zero save-specific names or playstyle bias)
 * - Per-Chat Isolated Storage (chatMetadata.apoc_v31_db) + Deterministic Replay
 * - Non-Destructive NPC Profile Split: Locked genderAge + heritage (人种/族裔)
 *   + permanent personality/voice (性格与专属语态) + dynamic note (最新近况)
 * - Dual-Layer Non-Destructive SITE Storage (baseSpec permanent + liveNote dynamic)
 * - Block-Aligned 45~60 Round Stepped Implicit-Cache Window + Pinned Floor 1
 * - Multi-Action-Card Expansion ("1 3 4") & Tap-to-Toggle Multi-Select UI
 * - 0-Token Local [BASE] Panoramic Overview Panel + [VAULT] 8-Tab Search Atlas + GeckoView Scroll Guard
 * ============================================================================ */
(() => {
  'use strict';

  const ENGINE_ID = 'apoc-v31-universal-rag-vault';
  const RUNTIME_KEY = '__apocV31UniversalRagVault';
  const LEGACY_RUNTIME_KEYS = ['__apocV30UniversalRagVault', '__apocV29UniversalRagVault'];
  const EXT_PROMPT_KEY = 'apoc_v31_dynamic_rag';
  const WI_SCAN_SEED_KEY = 'apoc_v31_wi_scan_seed';
  const LEGACY_EXT_PROMPT_KEYS = ['apoc_v30_dynamic_rag', 'apoc_v29_dynamic_rag'];
  const DB_VERSION = '1.0.0';

  // Universal Apocalypse Domain Ontology (100% Save-Agnostic)
  const DOMAIN_ONTOLOGY = [
    { tag: 'dom_med', re: /(?:医院|外科|手术|主刀|急救|伤员|重伤|ICU|护理|护士|清创|缝合|输血|牙科|诊所|军医|医护|担架)/i },
    { tag: 'dom_bio', re: /(?:BSL|病毒|疫苗|抗体|血清|测序|实验室|菌株|发酵|青霉素|抗生素|胰岛素|麻醉|制药|检疫|隔离|方舱|负压)/i },
    { tag: 'dom_tcm', re: /(?:中医|针灸|伤科|药浴|中药|理疗|瑜伽|SPA|水疗|呼吸|康养|按摩|筋膜)/i },
    { tag: 'dom_agri', re: /(?:农业|农牧|农场|牧场|牧草|黑麦|水培|种植|温室|植物园|马铃薯|大豆|螺旋藻|肉牛|奶牛|绵羊|黑猪|战马|役马|散马|马场|马甲|养蜂|蜂蜜|橄榄|冷榨|酒厂|酿酒|威士忌|渔业|水产|鱼塘|网箱|饲草|留种)/i },
    { tag: 'dom_ind', re: /(?:重工|五轴|母机|铣床|车床|机床|冶金|铸造|铁匠|3D增材|晶圆|PCB|SMT|化工|合成氨|化肥|三酸两碱|木炭|热解|煤气发生炉|制靴|玻璃|窑炉|掘进|激光)/i },
    { tag: 'dom_pwr', re: /(?:能源|发电|电网|水电站|大坝|地热|抽水蓄能|光伏|风电|反应堆|核电|汽轮机|超导飞轮|电容|变电|电力|净水|空气制水|排污|暖通)/i },
    { tag: 'dom_air', re: /(?:航空|飞机|直升机|战机|旋翼机|跑道|机库|机场|空运|空投|起降|飞行员|机长|机务|ATC|塔台|航油|JP-8|Jet-A|Avgas|涡桨|公务机|水上飞机|无人机)/i },
    { tag: 'dom_nav', re: /(?:舰艇|船队|码头|港口|泊位|干船坞|防波堤|游艇|快艇|轮渡|滚装船|破冰船|突击艇|巡逻艇|驳船|帆船|海路|水路|声呐)/i },
    { tag: 'dom_rail', re: /(?:铁路|铁轨|支线|短支线|火车|列车|机车|机务段|车厢|道岔|标准轨|铁道|公铁两用|车皮|编组)/i },
    { tag: 'dom_veh', re: /(?:装甲车|战车|军卡|重卡|皮卡|房车|越野车|SUV|轿车|面包车|摩托|改装车|诱敌|播音车|警消|消防车|除障|雪地|车库|修车|抽油泵|蓄电池)/i },
    { tag: 'dom_mil', re: /(?:军事|部队|陆战队|特勤|特种|防卫营|民兵|骑马民兵|骑兵|步兵|炮兵|警卫队|突击队|安保|哨塔|哨口|防线|内城|外区|防空|电磁炮|轨道炮|机枪|榴弹|迫击炮|弹着|步枪|卡宾枪|冲锋枪|手枪|霰弹|狙击|弹药|实弹|军火|雷达|夜视|战甲|外骨骼)/i },
    { tag: 'dom_food', re: /(?:餐饮|厨房|主厨|中餐|西餐|寿司|日料|和风|甜点|烘焙|火腿|奶酪|牛排|食堂|酒馆|夜宵|晚膳|茶|咖啡|雪茄|红酒|罐头|口粮)/i },
    { tag: 'dom_craft', re: /(?:裁缝|西装|礼服|冬装|纺织|丝绸|桑蚕|皮革|植鞣革|凯夫拉|地毯|硬木|家具|木作|细木工|漆器|铁器|弓道|弓箭|骑射|反曲弓|复合弓|弩|匠人|工坊)/i },
    { tag: 'dom_art', re: /(?:剧院|管风琴|大教堂|图书馆|收藏|字画|瓷器|古董|音乐|钢琴|声光|影院|IMAX)/i },
    { tag: 'dom_fin', re: /(?:金融|银行|交易所|现金|资金|点数|积分|代币|工分|功勋|结算|期货|期权|比特币|债券|黄金|贵金属|预算|核算|私行|家族办公室)/i },
    { tag: 'dom_law', re: /(?:法律|法理|宪章|律所|律师|合规|条约|备忘录|户籍|牌照|签证|护照|地籍|行政|秘书|排班|猎头)/i },
    { tag: 'dom_comm', re: /(?:通信|卫星|雷达站|SAR|VSAT|电台|对讲机|短波|中波|光纤|局域网|内网|专网|集群通信|服务器|超算|广播)/i }
  ];

  const NSFW_INTENT_RE = /(?:(?:^|\s)(?:选|选择|执行)?\s*(?:[1-4][\s,，、/+]+)*[56](?:[\s,，、/+]+[1-6])*(?=[\s.。、,，!！:：（）()\[【]|$)|\[执行行动[56]\]|亲吻|热吻|吻住|拥吻|舌吻|深吻|吻上|抚摸|爱抚|揉捏|揉胸|摸胸|摸奶|揉奶|吃奶|吸奶|褪衣|脱衣|解开衣扣|解扣|撕开丝袜|黑丝.*(?:撕|摸|揉)|侍寝|侍奉|口交|口活|深喉|口爆|吞精|颜射|乳交|足交|腿交|素股|指奸|扣穴|抠穴|同床|同眠|留宿|过夜|陪睡|睡她|共度良宵|抱上床|推倒|做爱|性爱|交欢|欢爱|打炮|操弄(?!金属|磁|电磁|元素|机械|火焰|重力)|(?:操|肏|干)(?:她|你|哭|翻|进|死|爽|烂)|抽插|后入|骑乘|坐莲|内射|射精|潮吹|双飞|共侍|亲热|情欲|挑逗|勾引|缠绵|娇喘|浪叫|淫语|淫水|肉棒|鸡巴|小穴|骚穴|嫩穴|阴蒂|乳头|奶子|亲密互动|亲密接触|春宵|宠幸|调情|亲密戏|NSFW|上床|温存|床笫|共浴|同浴|鸳鸯浴|(?:泡澡|洗澡|泡温泉|温泉).*(?:喊|叫|邀|陪|同|共|一起|揽|摸|吻)|(?:喊|叫|邀|带).*(?:一起泡|泡澡|泡温泉|共浴|同浴)|夜宵.*(?:私密|微醺|拉近)|小酌.*(?:私密|微醺|拉近))/i;
  const ANATOMY_SPLIT_RE = /(?:(?:\b\d{2}[A-H]\b|罩杯|胸乳|乳房|奶子|乳晕|乳头|乳首|芳草|阴唇|外阴|私处|小穴|骚穴|嫩穴|花核|阴蒂|蜜穴|甬道|白虎|毛发修剪)[^。；|｜\n]*)/gi;

  const NSFW_PART_SCHEMA = [
    { key: 'lipsNeck',  label: '唇舌与颈锁', labelRe: /^(?:唇舌|唇齿|口腔|颈锁|耳颈)/, clauseRe: /(?:唇|香舌|舌尖|口腔|深喉|脖颈|颈侧|耳垂|耳后|锁骨|天鹅颈|吻痕)/ },
    { key: 'breasts',   label: '胸乳轮廓',   labelRe: /^(?:胸乳|胸部|双峰|乳房|奶子)/, clauseRe: /(?:(?:\b\d{2}[A-H]\b)|罩杯|胸乳|胸部|双峰|乳房|奶子|胸型|乳沟|水滴形|雪乳|乳肉)/i },
    { key: 'nipples',   label: '乳首与乳晕', labelRe: /^(?:乳首|乳头|奶头|乳晕)/,     clauseRe: /(?:乳晕|乳头|奶头|乳首|乳尖|蒙氏|红豆|茱萸)/ },
    { key: 'waistHips', label: '腰腹与臀腿', labelRe: /^(?:腰腹|臀部|腰臀|臀腿)/,     clauseRe: /(?:纤腰|腰窝|腰臀|小腹|臀瓣|蜜桃臀|翘臀|臀肉|臀浪|大腿|腿根|黑丝|玉足|足趾|脚踝)/ },
    { key: 'vulva',     label: '外阴与花核', labelRe: /^(?:外阴|私处外阴|花核|阴蒂|阴阜)/, clauseRe: /(?:芳草|阴毛|白虎|毛发|外阴|阴阜|阴唇|花唇|花核|阴蒂|私处)/ },
    { key: 'vagina',    label: '幽径与蜜液', labelRe: /^(?:小穴|骚穴|嫩穴|幽径|甬道|内壁)/, clauseRe: /(?:小穴|骚穴|嫩穴|蜜穴|幽径|甬道|内壁|媚肉|肉褶|褶皱|G点|花心|宫口|子宫口|紧致|紧窄|淫水|潮吹|爱液|蜜液|蜜汁|水声|拉丝|绞紧|吸附|内射|溢精)/ },
    { key: 'scentVibe', label: '体香与微态', labelRe: /^(?:体香|淫态|微态|气息|肤质|情动)/, clauseRe: /(?:体香|冷香|香气|汗液|香汗|肤质|肌肤|潮红|喘息|娇喘|浪叫|淫语|闷哼|哭腔|眼神|失焦|媚态)/ }
  ];

  const MIL_EQUIP_HINT_RE = /(?:战机|战斗机|攻击机|轰炸机|武装|军规(?!级精密工业)|军用|军工|装甲|防弹|防雷|防暴|防刺|突击|特勤|战术|侦察|特种作战|察打一体|电子战|电磁压制|反无人机|MPP|黑鹰|支奴干|电磁轨道|近防炮|高炮|无后坐力炮|火炮|舰炮|武器站|防空|导弹|火箭|机炮|SMASH|STAMP|SARP|重机枪|通用机枪|班用机枪|机枪|冲锋枪|自动榴弹|榴弹|迫击炮|狙击|步枪|卡宾枪|手枪|左轮|霰弹|反坦克|标枪|古斯塔夫|RPG|实弹|弹药|炸药|C-4|TNT|手雷|震撼弹|雷达|ACAR|防潜|声呐|夜视|热瞄|(?!工业)热成像(?!检漏)|加密.*(?:基站|电台)|战甲|外骨骼|Mark-|Mk-|诱敌播音|巡逻艇|导弹艇|护卫舰|驱逐舰|潜艇|战马防咬甲|复合弓|反曲弓|战弓|强弩|消防斧|太平斧|撬棍|砍刀|战术刀|警棍|\b(?:UH-\d+|CH-\d+|AR-\d+|M4A?\d*|M16A?\d*|AK-\d+|MP5|MP7|MPT-\d+|HAR-\d+|M1151|M1165|M113|FMTV|HEMTT)\b)/i;
  const MIL_TEAM_HINT_RE = /(?:军事|陆战队|特勤|特种|突击队|防卫营|特遣|步兵|警卫队|安保队|护卫队|巡逻队|民兵|骑马|武装|防空|作战|宪兵|炮兵|工兵|狙击组)/i;

  function normPipe(line) {
    return String(line || '').replace(/｜/g, '|').replace(/⚓/g, '').trim();
  }

  function cleanKey(s) {
    return String(s || '')
      .replace(/⚓/g, '')
      .replace(/\[(?:NEW|↑|↓|民改军|已落成|在建)[^\]]*\]/gi, '')
      .replace(/［(?:NEW|↑|↓)[^］]*］/gi, '')
      .replace(/^\s*[-•▸◆▪*]+\s*/, '')
      .replace(/\*\*+/g, '')
      .trim();
  }

  function canonicalNpcName(raw) {
    let s = cleanKey(raw);
    s = s.replace(/\s*[（(［\[][^）)］\]]*[）)］\]]/g, '').trim();
    s = s.replace(/•|･/g, '·').replace(/^[·\s]+|[·\s]+$/g, '').trim();
    const stripped = s.replace(/(?:博士|教授|医师|医生|中校|少校|上校|大校|少将|中将|上将|军士长|机长|船长|先生|女士|小姐)$/, '').trim();
    if (stripped.length >= 2) s = stripped;
    return s;
  }

  function isUnchangedToken(v) {
    const t = String(v || '').trim();
    return !t || t === '-' || t === '—' || t === '不变' || t === '同上' || t === '略';
  }

  function joinTailParts(parts, startIdx) {
    if (!Array.isArray(parts) || parts.length <= startIdx) return '';
    return parts.slice(startIdx).map(s => String(s || '').trim()).filter(Boolean).join(' ｜ ');
  }

  function isValidPowerTierToken(v) {
    const t = String(v || '').trim();
    if (!t) return false;
    return /^(?:(?:战力|段位)\s*)?(?:UR|SSS|SS|S|A|B|C|D|E|F)[+-]?(?:\s*级|\s*[·(（\[［].*)?$/i.test(t) ||
      /^(?:普通人?|无战力|未觉醒|凡人)$/.test(t);
  }

  function normalizePowerTierValue(prevTier, nextTier) {
    if (isUnchangedToken(nextTier)) return prevTier || '';
    const raw = String(nextTier || '').trim();
    const m = raw.match(/^(?:(?:战力|段位)\s*)?((?:UR|SSS|SS|S|A|B|C|D|E|F)[+-]?)(?=$|[\s·(（\[［|｜级])/i);
    if (m) return m[1].toUpperCase();
    if (/^(?:普通人?|无战力|未觉醒|凡人)$/.test(raw)) return raw;
    if (prevTier && isValidPowerTierToken(prevTier)) return prevTier;
    return '';
  }

  function createEmptyDb() {
    return {
      version: DB_VERSION,
      lastFloor: -1,
      _hasStarkTech: false,
      ai_core: null,  // null | { online, name, hardware, network, persona, task, calibration, updatedFloor }
      npcs: {},       // key -> { name, genderAge, heritage, role, org, score, tier, location, look, personality, voice, note, trait, status, archived, updatedFloor, nsfw }
      teams_civ: {},  // key -> { name, category, leader, count, location, duty, state, updatedFloor }
      teams_mil: {},  // key -> { name, branch, commander, strength, deployment, gear, readiness, updatedFloor }
      equips_civ: {}, // key -> { model, category, count, spec, location, updatedFloor }
      equips_mil: {}, // key -> { model, category, count, loadout, location, originCiv, updatedFloor }
      sites: {},      // key -> { key, siteName, zoneName, stage: 'built'|'wip', baseSpec, liveNote, detail, updatedFloor }
      nodes: {},      // key -> { name, vector, threat, assets, status, era, updatedFloor }
      _postOutbreakFloor: -1,
      chronicle: []   // [{ id, date, place, summary, floor }]
    };
  }

  function parseCountNum(s) {
    const m = String(s || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : null;
  }

  function formatDeductedCount(oldCountStr, deductStr) {
    const oldN = parseCountNum(oldCountStr);
    const dedN = parseCountNum(deductStr);
    if (oldN === null || dedN === null) return null;
    const rem = +(oldN - dedN).toFixed(2);
    if (rem <= 0) return 0;
    const unit = String(oldCountStr || '').replace(/[\d,.\s]+/g, '') || '';
    return `${rem}${unit}`;
  }

  function mergeField(oldVal, newVal) {
    return isUnchangedToken(newVal) ? (oldVal || '') : String(newVal).replace(/⚓/g, '').trim();
  }

  // =========================================================================
  // V3.1 Universal NPC Heritage (人种/族裔), Permanent Personality & Voice Cadence
  // - 100% Save-Agnostic Linguistic & Cultural Descriptors (Zero character names!)
  // - Permanently locks personality & heritage so daily task updates never overwrite them!
  // =========================================================================
  function parseGenderAgeAndHeritage(rawField) {
    let clean = String(rawField || '').replace(/⚓/g, '').trim();
    if (isUnchangedToken(clean)) return { genderAge: '', heritage: '', explicitGenderFix: false };

    let explicitGenderFix = false;
    let fixedGender = '';
    const corrM = clean.match(/(?:[男女]?\s*(?:修正|更正|实为|改为)[：:\s]*([男女])|([男女])\s*(?:不变)?\s*(?:→|->)\s*([男女]))/);
    if (corrM) {
      explicitGenderFix = true;
      fixedGender = corrM[1] || corrM[3] || '';
      clean = clean
        .replace(/[（(［\[]?\s*[男女]?\s*(?:修正|更正|实为|改为)[：:\s]*([男女])[·･•\s]*/g, '$1·')
        .replace(/[男女]\s*(?:不变)?\s*(?:→|->)\s*([男女])/g, '$1')
        .replace(/[）)］\]]/g, '');
    }

    const tokens = clean.split(/[·･•｜|]+/).map(x => x.trim()).filter(Boolean);
    let gender = fixedGender;
    let age = '';
    const herParts = [];

    for (let tk of tokens) {
      if (/(?:→|->)/.test(tk)) tk = tk.split(/(?:→|->)/).pop().trim();
      tk = tk.replace(/^[男女]?(?:修正|更正|实为|改为)[：:\s]*/, '').trim();
      if (!tk || isUnchangedToken(tk)) continue;
      const subTks = (/^[男女]/.test(tk) || /\d+\s*岁/.test(tk)) ? tk.split(/[/／]+/).map(s => s.trim()).filter(Boolean) : [tk];
      for (let st of subTks) {
        if (/(?:→|->)/.test(st)) st = st.split(/(?:→|->)/).pop().trim();
        st = st.replace(/^[男女]?(?:修正|更正|实为|改为)[：:\s]*/, '').trim();
        if (!st || isUnchangedToken(st)) continue;
        if (/^[男女]$/.test(st)) {
          if (!fixedGender) gender = st;
        } else if (/^\d{1,3}岁?$/.test(st)) {
          if (!age) age = st.endsWith('岁') ? st : `${st}岁`;
        } else if (/^([男女])(\d{1,3})岁?$/.test(st)) {
          const gm = st.match(/^([男女])(\d{1,3})岁?$/);
          if (!fixedGender) gender = gm[1];
          if (!age) age = `${gm[2]}岁`;
        } else {
          let hClean = st
            .replace(/^(?:人种|族裔|血统|国籍)[：:]\s*/, '')
            .replace(/^[男女]?(?:修正|更正)[：:\s]*[男女]?[·\s]*/, '')
            .replace(/[（(](?:加裔|美裔|英裔|华裔)[）)]?$/g, '')
            .replace(/[（(][^）)]*$/g, '')
            .trim();
          if (hClean && !/(?:不变|同上|\d+岁|→|->|^[男女]$)/.test(hClean) && !herParts.includes(hClean)) {
            herParts.push(hClean);
          }
        }
      }
    }
    const ga = [gender, age].filter(Boolean).join('·');
    return {
      genderAge: ga,
      heritage: herParts.join('·'),
      explicitGenderFix
    };
  }

  // Age & Gender Anti-Drift Lock (Honors explicit authorial gender corrections e.g. "修正：女"!)
  function mergeGenderAgeLocked(prevGA, nextGA, explicitGenderFix = false) {
    if (isUnchangedToken(nextGA)) return prevGA || '';
    let cleanNext = String(nextGA).replace(/⚓/g, '').trim();
    if (/(?:→|->)/.test(cleanNext)) cleanNext = cleanNext.split(/(?:→|->)/).pop().trim();
    if (!cleanNext || isUnchangedToken(cleanNext)) return prevGA || '';
    if (!prevGA) return cleanNext;

    const prevM = prevGA.match(/^([男女])?[·･•\s]*(\d{1,3})?岁?/);
    const nextM = cleanNext.match(/^([男女])?[·･•\s]*(\d{1,3})?岁?/);
    const prevGender = prevM?.[1] || '';
    const nextGender = nextM?.[1] || '';
    const finalGender = (explicitGenderFix && nextGender) ? nextGender : (prevGender || nextGender);

    let finalAge = prevM?.[2] ? `${prevM[2]}岁` : '';
    if (nextM?.[2]) {
      if (!prevM?.[2]) {
        finalAge = `${nextM[2]}岁`;
      } else {
        const diff = Number(nextM[2]) - Number(prevM[2]);
        if (diff >= 0 && diff < 3) finalAge = `${nextM[2]}岁`;
      }
    }
    return [finalGender, finalAge].filter(Boolean).join('·') || prevGA;
  }

  // 100% Universal Textual & Phonological Heritage / Cultural Origin Extractor (Zero save-specific names!)
  function inferHeritageFromFields(name, look, role, org, location, rawTrait) {
    const cleanName = String(name || '').trim();
    const blob = `${look || ''} ｜ ${role || ''} ｜ ${org || ''} ｜ ${rawTrait || ''}`;
    const fullBlob = `${blob} ｜ ${location || ''}`;

    const mixedM = blob.match(/((?:中|华|美|英|法|德|俄|日|韩|意|西|欧|亚|非|拉美|北欧|东欧|印)[美英法德俄日韩意西欧亚非华加]{1,3}混血)/);
    if (mixedM) return mixedM[1];
    const explicitYi = blob.match(/((?:印裔加拿大|波兰裔北美|华|日|韩|美|英|法|德|俄|意|西|瑞|荷|波|塞|克|希|土|印|加|澳|爱尔兰|苏格兰|北欧|东欧|南欧|西欧|斯拉夫|盎撒|日耳曼|拉丁|拉美|阿拉伯|波斯|突厥|土耳其|犹太|非|南亚|东南亚)裔(?:白人|黑人)?)/);
    if (explicitYi) return explicitYi[1];
    if (/港风|中国香港|香港中环|驻港|佳士得香港/.test(fullBlob) && /^[\u4e00-\u9fa5]{2,4}$/.test(cleanName)) {
      return '中国香港/华裔';
    }
    const explicitJi = blob.match(/((?:中国|美国|英国|法国|德国|俄罗斯|日本|韩国|意大利|西班牙|瑞典|挪威|芬兰|丹麦|瑞士|奥地利|波兰|捷克|塞尔维亚|克罗地亚|土耳其|印度|新加坡|加拿大|澳大利亚|巴西|墨西哥|新西兰|[美英法德俄日韩意瑞土印加澳华])籍)/);
    if (explicitJi) {
      const j = explicitJi[1];
      if (/^美/.test(j)) return /金发|碧眼|白人/.test(look || '') ? '北美白人' : '北美裔';
      if (/^德/.test(j)) return '德裔';
      if (/^俄/.test(j)) return '俄裔/斯拉夫';
      if (/^瑞典|^挪威|^芬兰|^丹麦/.test(j)) return '北欧裔';
      if (/^日/.test(j)) return '日裔';
      if (/^英|新西兰/.test(j)) return '英联邦/盎撒裔';
      if (/^法/.test(j)) return '法裔';
      if (/^土/.test(j)) return '土耳其裔';
      if (/^印/.test(j)) return '南亚/印裔';
      if (/^新加坡|^中国|^华/.test(j)) return '华裔';
      return j.replace(/籍$/, '裔');
    }
    const nationOrigin = blob.match(/(中国|美国|美式|英国|英式|法国|德国|俄罗斯|俄式|日本|日式|韩国|意大利|意式|西班牙|瑞典|挪威|芬兰|丹麦|北欧|瑞士|波兰|捷克|塞尔维亚|克罗地亚|东欧|斯拉夫|土耳其|印度|南亚|加拿大|澳大利亚|巴西|墨西哥)(?:退役|本土|本地|公民|老学者|老将|匠人|主厨|律政|教官|导师)/);
    if (nationOrigin) {
      const n = nationOrigin[1];
      if (/^美/.test(n)) return /金发|碧眼|白人/.test(look || '') ? '北美白人' : '北美裔';
      if (/^德/.test(n)) return '德裔';
      if (/^俄|斯拉夫|东欧/.test(n)) return '俄裔/斯拉夫';
      if (/^日/.test(n)) return '日裔';
      if (/^英/.test(n)) return '英裔';
      if (/^法/.test(n)) return '法裔';
      if (/^意/.test(n)) return '意大利/南欧裔';
      if (/^土耳其/.test(n)) return '土耳其裔';
      if (/^瑞典|^挪威|^芬兰|^丹麦|^北欧/.test(n)) return '北欧裔';
      if (/^印|南亚/.test(n)) return '南亚/印裔';
      if (/^中国/.test(n)) return '华裔';
      return n + '裔';
    }
    if (/北欧金发/.test(look || '')) return '北欧裔';
    if (/和风|寿司|日料|日式|弓道|流镝马|东京|京都|大阪|株式会社/.test(blob)) return '日裔';
    if (/奥斯曼|安纳托利亚|伊斯坦布尔|加济安泰普|科尼亚|土耳其/.test(blob)) return '土耳其裔';
    if (/法式|法国|巴黎/.test(blob) || /^(?:让-|皮埃尔-|玛丽-)/.test(cleanName)) return '法裔';
    if (/意式|意大利|米兰|那不勒斯/.test(blob)) return '意大利/南欧裔';
    if (/西班牙|伊比利亚|黑猪橡林|火腿.*奶酪/.test(blob)) return '西班牙/拉丁裔';
    if (/瑞士(?:籍|人|裔)/.test(blob)) return '瑞士/欧陆裔';
    if (/(?:\bNZ\b|新西兰|高地美利奴|苏格兰)/.test(blob)) return '英联邦/盎撒裔';
    if (/传统中医|中药|中餐|苏作|湖州|扬州|中集/.test(blob)) return '华裔';
    if (/(?:金发碧眼|铂金色短发|碧眼|金发.*白肤)/.test(look || '')) {
      return /(?:北美|美国|明尼苏达|明尼阿波利斯|明城|圣保罗|杜鲁斯|纽约|达拉斯|芝加哥|西雅图)/.test(fullBlob) ? '北美白人' : '欧美白人';
    }

    return '';
  }

  function inferFallbackHeritageByName(name, fullBlob) {
    const cleanName = String(name || '').trim();
    if (!cleanName) return '';
    if (!cleanName.includes('·') && !cleanName.includes('-')) {
      if (/^(?:佐藤|高桥|铃木|田中|渡边|伊藤|山本|中村|小林|加藤|吉田|山田|山口|松本|井上|木村|斋藤|清水|山崎|池田|桥本|石川|山下|中岛|前田|冈田|长谷川|后藤|近藤|村上|远藤|青木|坂本|西村|三浦|原田|小野|竹内|田村|中山|石田|森田|柴田|工藤|横山|宫崎|宫本|高木|安藤|大野|河野|武田|上野|杉山|平野|久保|松井|千叶|樱井|木下|野口|菊池)[\u4e00-\u9fa5]{1,3}$/.test(cleanName)) {
        return '日裔';
      }
      if (/^(?:陈|林|周|沈|陆|苏|张|王|李|赵|刘|黄|吴|徐|孙|胡|朱|高|何|郭|马|罗|梁|宋|郑|谢|韩|唐|冯|于|董|萧|程|曹|袁|邓|许|傅|曾|彭|吕|蒋|蔡|贾|丁|魏|薛|叶|余|潘|杜|戴|夏|钟|汪|田|任|姜|范|方|石|姚|谭|廖|邹|熊|金|孔|白|崔|康|毛|邱|秦|江|史|顾|侯|邵|孟|龙|万|段|雷|钱|汤|尹|黎|常|武|乔|贺|龚|文)[\u4e00-\u9fa5]{1,2}$/.test(cleanName)) {
        return '华裔';
      }
      if (/(?:北美|美国|加拿大|明尼苏达|圣保罗|杜鲁斯|小瀑布|苏必利尔|威斯康星|密歇根)/.test(fullBlob) && /^[\u4e00-\u9fa5]{2,4}$/.test(cleanName)) {
        return '北美/欧美裔';
      }
      if (/^(?:格雷格|格兰特|布拉德|戴尔|欧文|汉克|弗兰克|雷蒙德|丹尼斯|加里|马丁|托马斯|杰克|汤姆|鲍勃|大卫|迈克尔)$/.test(cleanName)) {
        return '北美/欧美裔';
      }
    } else if (cleanName.includes('·')) {
      const tokens = cleanName.split('·').map(s => s.trim());
      if (tokens.some(t => /^(?:阿斯兰|德米尔|卡拉|伊尔马兹|优素福|奥斯曼|泽伊内普)$/.test(t))) return '土耳其裔';
      if (tokens.some(t => /^(?:费拉里|罗西|孔蒂|比安奇|罗马诺|马泰奥)$/.test(t))) return '意大利/南欧裔';
      if (tokens.some(t => /^(?:莫拉莱斯|德尔加多|鲁伊斯|加西亚|费尔南德斯|哈维尔)$/.test(t))) return '西班牙/拉丁裔';
      if (tokens.some(t => /^(?:莫罗|杜邦|贝尔纳|德拉图尔|洛朗)$/.test(t))) return '法裔/欧陆裔';
      if (tokens.some(t => /^(?:霍夫曼|施密特|穆勒|韦伯|克莱因)$/.test(t))) return '德裔';
      if (tokens.some(t => /^(?:卡拉汉|加拉格尔|沙利文|麦卡锡|奥康纳)$/.test(t))) return '爱尔兰/北美裔';
      if (tokens.some(t => /^(?:埃里克森|林德奎斯特|奥尔森|安德森|林德)$/.test(t))) return '北欧/北美裔';
      if (/(?:北美|美国|加拿大|明尼苏达|圣保罗|杜鲁斯|小瀑布|苏必利尔|威斯康星|密歇根)/.test(fullBlob) || tokens.some(t => /^(?:米勒|沃克|帕克|科尔曼|道森|海耶斯|布鲁克斯|贝内特|克莱尔|哈珀|史密斯|约翰逊)$/.test(t))) return '北美/欧美裔';
    }
    return '';
  }

  const EVENT_NOISE_IN_TRAIT_RE = /(?:对你|被你|向你|为你|在.{1,6}面前|正核对|核对|准备接管|统筹\d|计划\d|求援|中继|手台|电台|大坝|东岸|西岸|南岸|北岸|抵达|撤离|隔离|出舱|完工|入库|驾驶|率领|随行|留守|驻守|抢修|押运|清点|尚不知外情|今早|明早|昨晚)/;

  // Deduplicate comma/顿号 separated personality tokens and block event/location noise from polluting permanent personality!
  function mergePersonalityClean(prevP, nextP) {
    if (isUnchangedToken(nextP)) return prevP || '';
    const cleanNext = String(nextP || '')
      .replace(/⚓/g, '')
      .replace(/^(?:性格底色|性格|为人)[：:]\s*/g, '')
      .replace(/[。；;\s]+$/g, '')
      .trim();
    if (!cleanNext) return prevP || '';

    const splitTokens = s => String(s || '')
      .split(/[｜|；;。]+/)
      .map(x => x.replace(/^(?:性格底色|性格)[：:]\s*/, '').trim())
      .flatMap(x => x.split(/[、，,]+/).map(t => t.trim()))
      .filter(tk => tk && tk.length >= 2 && tk.length <= 15 && !EVENT_NOISE_IN_TRAIT_RE.test(tk));

    const merged = [];
    for (const tk of [...splitTokens(prevP), ...splitTokens(cleanNext)]) {
      const dupIdx = merged.findIndex(existing => existing === tk || (Math.min(existing.length, tk.length) >= 3 && (existing.includes(tk) || tk.includes(existing))));
      if (dupIdx >= 0) {
        if (tk.length > merged[dupIdx].length && tk.length <= 14) merged[dupIdx] = tk;
      } else {
        merged.push(tk);
      }
    }
    return merged.slice(0, 6).join('、');
  }

  function parsePersonalityVoiceAndNote(rawTrait, explicitNote) {
    let personality = '';
    let voice = '';
    let note = !isUnchangedToken(explicitNote) ? String(explicitNote || '').replace(/⚓/g, '').trim() : '';

    const raw = String(rawTrait || '').replace(/⚓/g, '').trim();
    if (!raw || isUnchangedToken(raw)) {
      return { personality, voice, note };
    }

    const segments = raw.split(/\s*[｜|]\s*/).map(s => s.trim()).filter(Boolean);
    const dynamicTaskRe = /(?:\d{1,2}[.:月/-]\d{1,2}|[今明昨][早午晚夜日天晨]|本轮|近期|目前已|定于|计划于?|拟于|正于|正在|正核对|核对|准备接管|统筹|协助完成|圆满交付|已用定金|已打定|将.{2,20}并入|提出\d|带队|巩固.{2,14}补给|退回.{2,10}位|尚不知外情|尚处离线|留守|驻守|抢修|押运|清点|求援|中继|手台|大坝|东岸|西岸|隔离|出舱)/;

    for (const seg of segments) {
      if (/^(?:性格底色|性格)[：:]/.test(seg)) {
        personality = mergePersonalityClean(personality, seg.replace(/^(?:性格底色|性格)[：:]\s*/, ''));
      } else if (/^(?:语态|腔调|说话腔调|口吻|专属语态)[：:]/.test(seg)) {
        const vBody = seg.replace(/^(?:语态|腔调|说话腔调|口吻|专属语态)[：:]\s*/, '').trim();
        if (vBody) voice = voice ? `${voice}；${vBody}` : vBody;
      } else if (/^(?:近况|最新近况|动态|背景)[：:]/.test(seg)) {
        const nBody = seg.replace(/^(?:近况|最新近况|动态)[：:]\s*/, '').trim();
        if (nBody) note = note ? `${note}；${nBody}` : nBody;
      } else if (explicitNote !== undefined) {
        const subVoiceM = seg.match(/^(.+?)[；;，,]\s*(?:说话|语态|腔调|口语|口吻)(.+)$/);
        if (subVoiceM) {
          personality = mergePersonalityClean(personality, subVoiceM[1]);
          voice = voice ? `${voice}；${subVoiceM[2].replace(/^[：:\s]+/, '')}` : subVoiceM[2].replace(/^[：:\s]+/, '');
        } else if (dynamicTaskRe.test(seg)) {
          note = note ? `${note}；${seg}` : seg;
        } else {
          personality = mergePersonalityClean(personality, seg);
        }
      } else {
        if (dynamicTaskRe.test(seg) || seg.length > 26) {
          const leadM = seg.match(/^([\u4e00-\u9fa5、]{2,10})[，,](.+)$/);
          if (leadM && /(?:锐利|冷静|沉稳|干练|温柔|古板|硬朗|直率|克制|谨慎|果断|敏锐|寡言|精明|务实|豁达|傲气|冷峻)/.test(leadM[1])) {
            personality = mergePersonalityClean(personality, leadM[1]);
            note = note ? `${note}；${leadM[2]}` : leadM[2];
          } else {
            note = note ? `${note}；${seg}` : seg;
          }
        } else {
          personality = mergePersonalityClean(personality, seg);
        }
      }
    }

    return { personality, voice, note };
  }

  function extractRelationNum(scoreStr) {
    const m = String(scoreStr || '').match(/关系\s*(\d{1,3})/);
    return m ? Number(m[1]) : 0;
  }

  // V3.5 Calibrated Natural Realistic Speech Engine (Occasion Gravitas × Education/Craft × Cultural Purity × 80/20 Restraint)
  function buildNpcSpeechGuide(npc) {
    if (!npc) return '';
    const her = String(npc.heritage || '');
    const per = String(npc.personality || '');
    const role = String(npc.role || '');
    const rel = extractRelationNum(npc.score);
    const explicitVoice = String(npc.voice || '').trim();
    const perRole = `${per} ${role}`;

    let cultureCue = '';
    if (/日裔|日本/.test(her)) {
      cultureCue = '日系克制严谨语感（礼数与分寸感强、措辞委婉周全、少作满口绝对承诺，私下极熟才露轻叹；纯正现代标准中文，禁滑稽日式协音与北方方言俚语）';
    } else if (/香港|港/.test(her)) {
      cultureCue = '港式都会精英克制语感（措辞体面雅致、节奏明快得体、重专业边界与分寸；纯正现代标准中文，禁村口顺口溜、禁市井粗话与外语夹杂）';
    } else if (/混血/.test(her)) {
      cultureCue = '跨文化现代知性语感（兼有东方温和分寸与西方坦率自然，随公私场合得体切换，纯正现代标准中文）';
    } else if (/华裔|中国|华人/.test(her)) {
      cultureCue = '中式现代得体语感（重分寸默契与实务落地，正式场合端庄平实、私下熟人温和自然，禁刻意喊口号）';
    } else if (/北欧|德裔|德国|瑞士|奥地利/.test(her)) {
      cultureCue = '德系/北欧理性平实语感（措辞准确克制、重客观事实与逻辑，不煽情不浮夸；纯正现代标准中文，禁译制片腔与中式北方江湖土话）';
    } else if (/俄|斯拉夫|东欧|波兰|塞尔维亚|克罗地亚|土耳其|突厥/.test(her)) {
      cultureCue = '冷峻干练现代语感（简明笃定、重事实与专业判断，语句完整有分量；纯正现代标准中文，禁译制片腔与“弟兄/家当/全须全尾/您瞅瞅/咱”等中式北方方言俚语）';
    } else if (/意|法|西|拉丁|拉美|南欧/.test(her)) {
      cultureCue = '欧陆现代温雅语感（表达从容得体、审美与情感层次细腻自然，纯正现代标准中文，禁北方方言）';
    } else if (/南亚|印/.test(her)) {
      cultureCue = '温和理性平缓语感（语速平稳、措辞温和有原则，纯正现代标准中文）';
    } else if (/美|英|加|澳|盎撒|欧美|白人|非裔/.test(her)) {
      cultureCue = '西式现代低语境语感（主谓清晰、结论先行、权责与礼节分明，正式场合庄重冷峻、私下松弛得体；纯正现代标准中文，严禁译制片腔，更严禁“您瞅瞅/打今儿起/咱/弟兄/全须全尾/满库家当/扯皮/摊子”等京味东北方言或江湖草莽词）';
    }

    const rhythmCues = [];
    if (/中校|少将|少校|上校|主官|防务|陆战|特战|空军|海军|联队|机长|船长|安保/.test(perRole)) {
      rhythmCues.push('正规军官克制干练口吻（列队报到、军频通联与方案研判庄重准确、上下级礼节分明，完整讲清核心兵力/利害与战术依据而不背冗长括号清单，禁草莽粗话与电报碎句）');
    }
    if (/法务|律师|宪章|核算|银行|执董|财政|家族|掌舵|教授|学者|行政|秘书/.test(perRole)) {
      rhythmCues.push('高教养专业精英口吻（正式议事与宣讲庄重冷峻、逻辑完整有法理修养，日常交谈简练体面，绝不讲市井粗话、土味顺口溜或PPT黑话）');
    }
    if (/医|外科|护士|药|护理|博士|实验室|病毒|BSL|理疗|瑜伽|中医/.test(perRole)) {
      rhythmCues.push('学者/医护沉静平和口吻（客观细致、判断严谨，关怀落在具体实处，温雅有边界）');
    }
    if (!rhythmCues.length && /重工|工程|电力|电网|机修|铁路|铁道|矿|木匠|铁匠|焊|施工|市政|渔|牧|农|水手|改装|匠|主厨|裁缝|酿酒|警长|警务/.test(perRole)) {
      rhythmCues.push('实务技术与一线骨干平实口吻（聚焦客观物理工况、实操细节与手头实事，语句自然完整、朴实干脆不端架子，外籍角色严禁冒京片子或东北方言）');
    }

    if (rel >= 75 && /^女/.test(npc.genderAge || '')) {
      rhythmCues.push('高好感私下温度（正式场合守专业体面，私下独处卸下公事外壳、带自然熟稔的温和张力与生活挂念）');
    }

    if (explicitVoice) {
      const cleanedVoice = explicitVoice
        .replace(/大白话|糙劲|甩半句实话/g, '平实干练')
        .replace(/(?:极简|乒乓|平白|冷硬极简|平直)短句/g, '平实自然语感')
        .replace(/，?砍已知定语[^，；|｜]*/g, '');
      return [cultureCue, cleanedVoice, ...rhythmCues.slice(0, 1)].filter(Boolean).join('；');
    }

    return [cultureCue, rhythmCues.slice(0, 2).join('；')].filter(Boolean).join('；');
  }

  function composeLegacyTraitDisplay(personality, voice, note) {
    const parts = [];
    if (personality) parts.push(`性格：${personality}`);
    if (voice) parts.push(`语态：${voice}`);
    if (note) parts.push(`近况：${note}`);
    return parts.join(' ｜ ');
  }

  function createEmptyNsfw() {
    return {
      parts: {
        lipsNeck: '',
        breasts: '',
        nipples: '',
        waistHips: '',
        vulva: '',
        vagina: '',
        scentVibe: ''
      },
      anatomy: '',
      stage: '',
      traits: ''
    };
  }

  function hasNsfwContent(nsfw) {
    if (!nsfw) return false;
    if (nsfw.anatomy || nsfw.stage || nsfw.traits) return true;
    if (nsfw.parts && Object.values(nsfw.parts).some(Boolean)) return true;
    return false;
  }

  function ingestFreeformAnatomy(nsfwObj, rawText) {
    const clean = String(rawText || '').replace(/⚓/g, '').trim();
    if (!clean || isUnchangedToken(clean)) return;
    if (!nsfwObj.parts) nsfwObj.parts = createEmptyNsfw().parts;

    const clauses = clean.split(/[；;｜|\n]+/).map(s => s.trim()).filter(Boolean);
    const unmatched = [];
    for (const cl of clauses) {
      const colonM = cl.match(/^([^：:]{2,10})[：:]\s*(.+)$/);
      let matchedKey = null;
      let val = cl;
      if (colonM) {
        const lbl = colonM[1].replace(/\*\*+/g, '').trim();
        const body = colonM[2].trim();
        const byLabel = NSFW_PART_SCHEMA.find(p => p.labelRe.test(lbl));
        if (byLabel) {
          matchedKey = byLabel.key;
          val = body;
        }
      }
      if (!matchedKey) {
        const subSegs = (!colonM && cl.includes('，') && cl.length <= 72) ? cl.split(/，+/).map(x => x.trim()).filter(Boolean) : [cl];
        for (const sg of subSegs) {
          const hit = NSFW_PART_SCHEMA.find(p => p.clauseRe.test(sg));
          if (hit) {
            nsfwObj.parts[hit.key] = mergeField(nsfwObj.parts[hit.key], sg);
          } else {
            unmatched.push(sg);
          }
        }
      } else {
        nsfwObj.parts[matchedKey] = mergeField(nsfwObj.parts[matchedKey], val);
      }
    }
    if (unmatched.length) {
      nsfwObj.anatomy = mergeField(nsfwObj.anatomy, unmatched.join('；'));
    }
  }

  function mergeNsfwSubVault(prevNsfw, patch = {}) {
    const next = prevNsfw ? {
      parts: { ...createEmptyNsfw().parts, ...(prevNsfw.parts || {}) },
      anatomy: prevNsfw.anatomy || '',
      stage: prevNsfw.stage || '',
      traits: prevNsfw.traits || ''
    } : createEmptyNsfw();

    if (patch.parts) {
      for (const p of NSFW_PART_SCHEMA) {
        if (patch.parts[p.key] !== undefined) {
          next.parts[p.key] = mergeField(next.parts[p.key], patch.parts[p.key]);
        }
      }
    }
    if (patch.freeformAnatomy) ingestFreeformAnatomy(next, patch.freeformAnatomy);
    if (patch.stage !== undefined) next.stage = mergeField(next.stage, patch.stage);
    if (patch.traits !== undefined) next.traits = mergeField(next.traits, patch.traits);
    return next;
  }

  function splitAnatomyFromLook(lookText) {
    const raw = String(lookText || '').replace(/⚓/g, '').trim();
    if (!raw) return { publicLook: '', anatomy: '' };
    const hits = [];
    let cleaned = raw.replace(ANATOMY_SPLIT_RE, (m) => {
      hits.push(m.trim());
      return '';
    });
    cleaned = cleaned
      .replace(/[，、；,\s]{2,}/g, '，')
      .replace(/，。/g, '。')
      .replace(/^[，、；。,\s]+|[，、；,\s]+$/g, '');
    if (cleaned.endsWith('，')) cleaned = cleaned.slice(0, -1) + '。';
    return {
      publicLook: cleaned || raw.slice(0, 40),
      anatomy: hits.join('；')
    };
  }

  function upsertNpc(db, p, floor) {
    const name = canonicalNpcName(p.name);
    if (!name || name.length < 2 || name.length > 18) return;
    if (/^(?:暂无|无交互|核心关系|一般关系|休眠区|输入|未知|信任\d)/.test(name)) return;
    if (/[/／&＆]/.test(name)) return;

    const prev = db.npcs[name] || { name, nsfw: null, archived: false };
    const lookSplit = splitAnatomyFromLook(p.look);
    const gaParsed = parseGenderAgeAndHeritage(p.genderAge);

    const nextLook = mergeField(prev.look, lookSplit.publicLook);
    const cleanIncomingRole = isUnchangedToken(p.role)
      ? ''
      : String(p.role || '').replace(/[（(]未确立名分[^）)]*[）)]/g, '').trim();
    const nextRole = mergeField(prev.role, cleanIncomingRole);
    const nextOrg = mergeField(prev.org, p.org);
    const nextLoc = mergeField(prev.location, p.location);

    const rawExpHer = !isUnchangedToken(p.heritage) ? String(p.heritage || '').replace(/⚓/g, '').trim() : gaParsed.heritage;
    const explicitHer = rawExpHer.replace(/^[男女]?(?:修正|更正)[：:\s]*[男女]?[·\s]*/, '').trim();
    const prevCleanHer = String(prev.heritage || '').replace(/^[男女]?(?:修正|更正)[：:\s]*[男女]?[·\s]*/, '').trim();
    const inferredHer = inferHeritageFromFields(name, nextLook, nextRole, nextOrg, nextLoc, p.trait);
    const nextHeritage = explicitHer || prevCleanHer || inferredHer || '';

    const pvn = parsePersonalityVoiceAndNote(p.trait, p.note);
    const nextPersonality = mergePersonalityClean(prev.personality, p.personality || pvn.personality);
    const rawNextVoice = mergeField(prev.voice, p.voice || pvn.voice);
    const nextVoice = String(rawNextVoice || '')
      .replace(/(?:极简|乒乓|平白|冷硬极简|平直)短句/g, '平实自然')
      .replace(/短句语感/g, '干练语感')
      .replace(/，?砍已知定语[^，；|｜]*/g, '')
      .trim();
    const nextNote = mergeField(prev.note, pvn.note);

    db.npcs[name] = {
      name,
      genderAge: mergeGenderAgeLocked(prev.genderAge, gaParsed.genderAge || p.genderAge, gaParsed.explicitGenderFix),
      heritage: nextHeritage,
      role: nextRole,
      org: nextOrg,
      score: mergeField(prev.score, p.score),
      tier: normalizePowerTierValue(prev.tier, p.tier),
      location: nextLoc,
      look: nextLook,
      personality: nextPersonality,
      voice: nextVoice,
      note: nextNote,
      trait: composeLegacyTraitDisplay(nextPersonality, nextVoice, nextNote),
      status: p.status || prev.status || '在册',
      archived: Boolean(p.archived ?? prev.archived),
      updatedFloor: floor,
      nsfw: prev.nsfw || null
    };

    if (lookSplit.anatomy || p.nsfwAnatomy || p.nsfwStage || p.nsfwTraits || p.nsfwParts) {
      db.npcs[name].nsfw = mergeNsfwSubVault(db.npcs[name].nsfw, {
        parts: p.nsfwParts,
        freeformAnatomy: [lookSplit.anatomy, p.nsfwAnatomy].filter(Boolean).join('；'),
        stage: p.nsfwStage,
        traits: p.nsfwTraits
      });
    }
  }

  // 100% Universal Brand- & Save-Agnostic Structural Equipment Signature
  function extractModelSignature(s) {
    const str = String(s || '').replace(/英尺/g, '尺');
    const namedQuote = str.match(/「([^」]{2,14})」/);
    if (namedQuote) return 'QUOTED:' + namedQuote[1];
    const numberedUnit = str.match(/(\d+(?:\.\d+)?\s*(?:MW|kW|GW|吨|尺|米)\s*[一二三四五六七八九十1-9]号)/i);
    if (numberedUnit) return 'UNIT:' + numberedUnit[1].replace(/\s+/g, '').toUpperCase();
    const markSuit = str.match(/\b(?:Mark|Mk)-?(?:[IVX]+|\d+)\b/i);
    if (markSuit) return 'MARK:' + markSuit[0].replace(/[\s-]/g, '').toUpperCase();
    const cjkAlpha = str.match(/([\u4e00-\u9fa5]{2,5})-([A-Za-z][A-Za-z0-9]{0,4})\b/);
    if (cjkAlpha) return `CJKA:${cjkAlpha[1]}:${cjkAlpha[2].toUpperCase()}`;
    const codes = str.match(/\b[A-Za-z]{1,6}-?\d{1,5}[A-Za-z0-9]{0,4}\b/g) || [];
    for (const rawC of codes) {
      const normC = rawC.replace(/[\s-]/g, '').toUpperCase();
      if (/^(?:\d+[FBVWHKGM]|B\d|[2345]D|[48]K|5G|\d+MW|\d+KW|\d+MM)$/.test(normC)) continue;
      if (normC.length >= 3) return 'CODE:' + normC;
    }
    const cjkNum = str.match(/([\u4e00-\u9fa5]{2,4})\s*-?(\d{2,4})(?![人米尺吨架台套辆艘支发岁年月日层号室栋间度倍秒分时%])/);
    if (cjkNum) return `CJKNUM:${cjkNum[1]}:${cjkNum[2]}`;
    return null;
  }

  function charBagContainment(shortNorm, longNorm) {
    if (shortNorm.length < 4) return 0;
    const setLong = new Set(longNorm.split(''));
    let hit = 0;
    for (const ch of shortNorm) {
      if (setLong.has(ch)) hit++;
    }
    return hit / shortNorm.length;
  }

  function findExactEquipKey(mapObj, candidate) {
    if (mapObj[candidate]) return candidate;
    const norm = s => String(s || '').replace(/[「」『』\s·\-/]/g, '').replace(/英尺/g, '尺').toUpperCase();
    const cNorm = norm(candidate);
    if (!cNorm) return null;
    for (const k of Object.keys(mapObj)) {
      if (norm(k) === cNorm) return k;
    }
    return null;
  }

  function findSimilarKey(mapObj, candidate, isEquip = false) {
    if (mapObj[candidate]) return candidate;
    const norm = s => s.replace(/[「」『』\s·\-/]/g, '').replace(/英尺/g, '尺');
    const cNorm = norm(candidate);
    if (cNorm.length < 3) return null;
    const cSig = isEquip ? extractModelSignature(candidate) : null;

    for (const k of Object.keys(mapObj)) {
      const kNorm = norm(k);
      if (kNorm === cNorm) return k;
      if (cSig && extractModelSignature(k) === cSig) return k;
      if (Math.min(kNorm.length, cNorm.length) >= 4 && (kNorm.includes(cNorm) || cNorm.includes(kNorm))) {
        return k;
      }
      if (isEquip && Math.min(kNorm.length, cNorm.length) >= 5) {
        const [sh, lg] = kNorm.length <= cNorm.length ? [kNorm, cNorm] : [cNorm, kNorm];
        if (sh.slice(-2) === lg.slice(-2) && charBagContainment(sh, lg) >= 0.85) {
          return k;
        }
      }
    }
    return null;
  }

  // 100% Universal Organization Stem Comparison (Zero save-specific team names!)
  function stripGenericTeamAffixes(name) {
    return String(name || '')
      .replace(/^\d+人(?:编制)?/, '')
      .replace(/(?:常驻|外聘|独立|直属|第一批|首批|拟任|新组建|驻地|成建制|专业|综合|核心)/g, '')
      .replace(/(?:运维中心|管理中心|指挥中心|产业部|事业部|防务部|后勤部|行政部|中心|团队|班组|专班|分队|小队|大队|部门|部|产线|工坊|工作室)$/g, '')
      .replace(/[与及和兼·\s\-()（）「」【】]/g, '');
  }

  function isSameTeamEntity(aRaw, bRaw, isMil) {
    const a = String(aRaw || '');
    const b = String(bRaw || '');
    if (isMil) {
      const ma = a.match(/^(\d+人).*?(防卫营|特遣营|作战营|民兵连|警卫连|警卫队|突击队|特战队|巡逻队)$/);
      const mb = b.match(/^(\d+人).*?(防卫营|特遣营|作战营|民兵连|警卫连|警卫队|突击队|特战队|巡逻队)$/);
      if (ma && mb && ma[1] === mb[1] && ma[2] === mb[2]) return true;
    }
    const sa = stripGenericTeamAffixes(a);
    const sb = stripGenericTeamAffixes(b);
    if (Math.min(sa.length, sb.length) < 3) return false;
    if (sa === sb || sa.includes(sb) || sb.includes(sa)) return true;
    const [sh, lg] = sa.length <= sb.length ? [sa, sb] : [sb, sa];
    if (sh.length >= 4 && charBagContainment(sh, lg) >= 0.80) {
      let bgHits = 0;
      for (let i = 0; i < sh.length - 1; i++) {
        if (lg.includes(sh.slice(i, i + 2))) bgHits++;
      }
      if (bgHits >= 2) return true;
    }
    return false;
  }

  function upsertTeam(mapObj, nameRaw, record, isMil) {
    let name = cleanKey(nameRaw).replace(/^任/, '').trim();
    if (!name || name.length < 3 || name.length > 26) return;

    const metaText = `${record.strength || ''} ${record.duty || ''} ${record.readiness || ''} ${record.state || ''}`;
    const reorgM = metaText.match(/(?:由)?原[「【]?([^，,；;)）\]改扩并]{2,20}?)[」】]?(?:整体)?(?:改组|改编|扩编|并入|升级)/);
    if (reorgM) {
      const oldRefRaw = cleanKey(reorgM[1]);
      const oldStem = stripGenericTeamAffixes(oldRefRaw);
      const oldEchelonM = oldRefRaw.match(/(防卫营|特遣营|作战营|民兵连|警卫队|突击队|特战队|工程队|抢修班)$/);
      for (const oldK of Object.keys(mapObj)) {
        if (oldK === name) continue;
        const kStem = stripGenericTeamAffixes(oldK);
        if (
          (oldStem.length >= 2 && (kStem.includes(oldStem) || oldStem.includes(kStem))) ||
          (oldEchelonM && oldK.endsWith(oldEchelonM[1]))
        ) {
          delete mapObj[oldK];
        }
      }
    }

    let existingKey = findSimilarKey(mapObj, name, false);
    if (!existingKey) {
      existingKey = Object.keys(mapObj).find(k => isSameTeamEntity(k, name, isMil)) || null;
    }

    const key = existingKey ? (name.length > existingKey.length ? name : existingKey) : name;
    const prev = (existingKey && mapObj[existingKey]) ? mapObj[existingKey] : {};
    if (existingKey && existingKey !== key) delete mapObj[existingKey];

    const cleanLeaderStr = s => String(s || '').replace(/[（(][^）)]*(?:出舱|接管|待定|拟任)[^）)]*[）)]/g, '').trim();
    if (isMil) {
      mapObj[key] = {
        name: key,
        branch: mergeField(prev.branch, record.branch),
        commander: cleanLeaderStr(mergeField(prev.commander, record.commander)),
        strength: mergeField(prev.strength, record.strength),
        deployment: mergeField(prev.deployment, record.deployment),
        gear: mergeField(prev.gear, record.gear),
        readiness: mergeField(prev.readiness, record.readiness),
        updatedFloor: record.updatedFloor
      };
    } else {
      mapObj[key] = {
        name: key,
        category: mergeField(prev.category, record.category),
        leader: cleanLeaderStr(mergeField(prev.leader, record.leader)),
        count: mergeField(prev.count, record.count),
        location: mergeField(prev.location, record.location),
        duty: mergeField(prev.duty, record.duty),
        state: mergeField(prev.state, record.state),
        updatedFloor: record.updatedFloor
      };
    }
  }

  // =========================================================================
  // Dual-Layer Non-Destructive SITE Upsert + Smart WIP Deduplication
  // =========================================================================
  function normalizeZoneMatchSlug(z) {
    return String(z || '')
      .replace(/^\[在建\/在途\d+\]\s*/, '')
      .replace(/[（(][^）)]*(?:\d+%|\d+\s*[套间栋台架人米吨]|已签|刚拍板|在途|待建|施工|阶段|起草|筹备|改装)[^）)]*[）)]/g, '')
      .replace(/[「」『』【】\s·\-—_：:|｜]/g, '');
  }

  function isSameWipTopic(zA, zB) {
    const a = normalizeZoneMatchSlug(zA);
    const b = normalizeZoneMatchSlug(zB);
    if (!a || !b) return false;
    if (a === b || (Math.min(a.length, b.length) >= 5 && (a.includes(b) || b.includes(a)))) return true;
    const [sh, lg] = a.length <= b.length ? [a, b] : [b, a];
    if (sh.length < 5) return false;
    let hits = 0, total = 0;
    for (let i = 0; i < sh.length - 1; i++) {
      total++;
      if (lg.includes(sh.slice(i, i + 2))) hits++;
    }
    return total > 0 && (hits / total) >= 0.62;
  }

  function composeSiteDetail(baseSpec, liveNote) {
    if (baseSpec && liveNote) return `${baseSpec}\n▸ 最新实时态势：${liveNote}`;
    return baseSpec || liveNote || '';
  }

  // =========================================================================
  // Table 8: Universal Explored Perimeter & World Nodes (db.nodes / NODE)
  // - 100% Save-Agnostic (Works for solo street blocks, highway towns, or regional cities/farms)
  // =========================================================================
  function canonicalNodeName(raw) {
    let s = cleanKey(raw)
      .replace(/[（(](?:当前|留守|当前所在[^）)]*)[）)]/g, '')
      .replace(/\s*[（(][A-Za-z][A-Za-z0-9\s.'-]{1,28}[）)]/g, '')
      .replace(/^[▶🔒📡•·\s]+/, '')
      .trim();
    return s;
  }

  function extractOwnedBaseStems(db) {
    const stems = new Set();
    for (const s of Object.values(db.sites || {})) {
      if (s.stage !== 'built') continue;
      const blob = `${s.siteName} ${s.zoneName}`;
      for (const qm of blob.matchAll(/「([\u4e00-\u9fa5]{2,14})[（(]?/g)) {
        const st = qm[1].replace(/(?:军民两用|铁轨深水港|铁轨港|深水港)$/, '').trim();
        if (st.length >= 2) stems.add(st);
        if (qm[1].length >= 2) stems.add(qm[1]);
      }
      const plain = s.siteName.split(/[：:（(＋+·]/)[0].replace(/[^\u4e00-\u9fa5]/g, '').trim();
      if (plain.length >= 3 && plain.length <= 12) stems.add(plain);
      for (const zTok of String(s.zoneName || '').split(/[＋+·、，,/\s]/)) {
        const zc = zTok.replace(/^[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅪⅫ0-9A-Za-z\-]+/, '').replace(/[^\u4e00-\u9fa5]/g, '').trim();
        if (zc.length >= 4 && zc.length <= 10) stems.add(zc.slice(-4));
      }
    }
    return [...stems];
  }

  function isOwnedHomeBaseNode(db, nodeName, rawName, vectorStr) {
    if (/(?:^\s*当前(?:位置|所在)|[（(](?:当前|留守)[）)])/.test(`${rawName || ''} ${vectorStr || ''}`)) return true;
    const baseName = nodeName.replace(/[（(][^）)]*[）)]/g, '').trim();
    for (const s of Object.values(db.sites || {})) {
      if (s.stage !== 'built') continue;
      if (s.siteName.includes(baseName) || (baseName.length >= 3 && s.zoneName.includes(baseName))) return true;
    }
    const ownedStems = extractOwnedBaseStems(db);
    for (const st of ownedStems) {
      if (st.length >= 3 && baseName.startsWith(st)) return true;
    }
    return false;
  }

  function findSimilarNodeKey(nodesMap, candidate) {
    if (nodesMap[candidate]) return candidate;
    const norm = s => s.replace(/[市镇港区县州省「」『』\s·\-/／]/g, '');
    const cNorm = norm(candidate);
    if (cNorm.length < 2) return null;
    for (const k of Object.keys(nodesMap)) {
      const kNorm = norm(k);
      if (kNorm === cNorm) return k;
      if (Math.min(kNorm.length, cNorm.length) >= 3 && (kNorm.includes(cNorm) || cNorm.includes(kNorm))) {
        return k;
      }
      // Match twin-city inversions e.g. "圣保罗/明尼阿波利斯" <-> "明尼阿波利斯/圣保罗"
      if (candidate.includes('/') || k.includes('/')) {
        const cParts = candidate.split(/[/／]/).map(norm).filter(x => x.length >= 2);
        const kParts = k.split(/[/／]/).map(norm).filter(x => x.length >= 2);
        if (cParts.length && kParts.length && cParts.some(cp => kParts.some(kp => cp === kp || (Math.min(cp.length, kp.length) >= 3 && (cp.includes(kp) || kp.includes(cp)))))) {
          return k;
        }
      }
    }
    return null;
  }

  function upsertNodeRecord(db, rec, floor) {
    const rawName = String(rec.name || '').trim();
    const name = canonicalNodeName(rawName);
    if (!name || name.length < 2 || name.length > 26) return;
    if (/^(?:周边城镇|节点|:--|---|暂无|无)/.test(name)) return;
    if (isOwnedHomeBaseNode(db, name, rawName, rec.vector)) return;

    const existKey = findSimilarNodeKey(db.nodes, name);
    const key = existKey || name;
    const prev = db.nodes[key] || {};
    const era = db._postOutbreakFloor >= 0 ? 'post' : (prev.era || 'pre');

    db.nodes[key] = {
      name: key,
      vector: mergeField(prev.vector, rec.vector),
      threat: mergeField(prev.threat, rec.threat),
      assets: mergeField(prev.assets, rec.assets),
      status: mergeField(prev.status, rec.status),
      era,
      updatedFloor: floor
    };
  }

  function classifyNodePriority(n) {
    const st = `${n.status || ''} ${n.threat || ''}`;
    if (/(?:拟\d|拟于|待清场|待进驻|已雷达探明|已探明|求援|待搜刮|筹备进驻|下一步)/.test(st)) {
      return { rank: 1, label: '待进驻/目标', chip: 'apoc-v-chip-gold' };
    }
    if (/(?:\d{1,2}%|慢清|清剿中|清理中|搜刮中|推进中|清障中)/.test(st)) {
      return { rank: 2, label: '清剿推进中', chip: 'apoc-v-chip-teal' };
    }
    if (/(?:彻底清空|已清空|白地|驻防|前哨|已控|压轨障碍已清|安全受控)/.test(`${st} ${n.assets || ''}`)) {
      return { rank: 3, label: '已控/前哨', chip: 'apoc-v-chip-blue' };
    }
    if (/(?:死城|废墟|黑屏|失控|\d{3,}[~～,，\d]*\s*尸|堵死|高危|禁区)/.test(st)) {
      return { rank: 4, label: '高危/封锁区', chip: 'apoc-v-chip-red' };
    }
    return { rank: 5, label: '外围已探明', chip: '' };
  }

  function upsertSiteRecord(db, siteNameRaw, zoneNameRaw, stage, newTextRaw, floor, isFullBaseSpec = false) {
    let siteName = cleanKey(siteNameRaw) || '当前落脚空间';
    let zoneName = cleanKey(zoneNameRaw).replace(/^\[在建\/在途\d+\]\s*/, '').trim() || '主体区域';
    if ((zoneName.match(/「/g) || []).length > (zoneName.match(/」/g) || []).length) zoneName += '」';
    const newText = String(newTextRaw || '').replace(/⚓/g, '').trim();
    if (!newText) return;

    const effectiveWipTopic = (sName, zName) => /^(?:核心区|主体区域|在建进度|总体进度)$/.test(zName) ? sName : zName;
    if (stage === 'wip') {
      if (/^(?:核心区|主体区域|在建进度|总体进度)$/.test(zoneName) && siteName !== '当前落脚空间') {
        zoneName = siteName;
        siteName = '进行中工程与行动队列';
      }
      const incomingTopic = effectiveWipTopic(siteName, zoneName);
      let matchedOldKey = null;
      for (const [k, rec] of Object.entries(db.sites)) {
        if (rec.stage === 'wip' && isSameWipTopic(effectiveWipTopic(rec.siteName, rec.zoneName), incomingTopic)) {
          matchedOldKey = k;
          break;
        }
      }
      if (matchedOldKey) delete db.sites[matchedOldKey];
      const key = `${siteName}::${zoneName}`;
      db.sites[key] = {
        key,
        siteName,
        zoneName,
        stage: 'wip',
        baseSpec: '',
        liveNote: newText,
        detail: newText,
        updatedFloor: floor
      };
      return;
    }

    for (const [k, rec] of Object.entries(db.sites)) {
      if (rec.stage === 'wip' && isSameWipTopic(rec.zoneName, zoneName)) {
        delete db.sites[k];
      }
    }

    const romanM = zoneName.match(/^([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅪⅫ]+(?:-[A-Za-z0-9]+)?)·/);
    let targetKey = `${siteName}::${zoneName}`;
    for (const [k, rec] of Object.entries(db.sites)) {
      if (rec.stage !== 'built') continue;
      if (k === targetKey) { targetKey = k; break; }
      if (romanM && rec.siteName === siteName && rec.zoneName.startsWith(romanM[0])) {
        targetKey = k; break;
      }
      if (rec.siteName === siteName && normalizeZoneMatchSlug(rec.zoneName) === normalizeZoneMatchSlug(zoneName)) {
        targetKey = k; break;
      }
    }

    const prev = db.sites[targetKey];
    let baseSpec = prev?.baseSpec || '';
    let liveNote = prev?.liveNote || '';

    if (isFullBaseSpec || !baseSpec) {
      baseSpec = newText;
      if (isFullBaseSpec) liveNote = '';
    } else if (/^(?:\+|［扩建］|\[扩建\]|新增硬件[：:])/.test(newText)) {
      const cleanAdd = newText.replace(/^(?:\+|［扩建］|\[扩建\]|新增硬件[：:])\s*/, '');
      if (!baseSpec.includes(cleanAdd.slice(0, 16))) baseSpec = `${baseSpec}\n- ${cleanAdd}`;
    } else if (newText.length >= baseSpec.length * 0.92 && newText.includes(baseSpec.slice(0, 18))) {
      baseSpec = newText;
    } else {
      liveNote = newText;
    }

    db.sites[targetKey] = {
      key: targetKey,
      siteName: prev?.siteName || siteName,
      zoneName: prev?.zoneName || zoneName,
      stage: 'built',
      baseSpec,
      liveNote,
      detail: composeSiteDetail(baseSpec, liveNote),
      updatedFloor: floor
    };
  }

  // Apply structured ```Delta block lines
  function applyDeltaBlock(db, deltaText, floor) {
    const lines = String(deltaText || '').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = normPipe(rawLine);
      if (!line || line.startsWith('#') || line.startsWith('//') || line.startsWith('```')) continue;
      const parts = line.split('|').map(s => s.trim());
      if (parts.length < 3) continue;

      const actRaw = parts[0].toUpperCase();
      const tblRaw = parts[1].toUpperCase();

      // 1. NSFW Sub-Vault Update (Supports both 8-part granular per-body-part format AND legacy 3-slot format!)
      if (actRaw === 'NSFW' || actRaw === '私密' || tblRaw === 'NSFW') {
        const name = canonicalNpcName(parts[2]);
        if (!name) continue;
        if (!db.npcs[name]) upsertNpc(db, { name }, floor);
        if (!db.npcs[name]) continue;

        if (parts.length >= 10) {
          db.npcs[name].nsfw = mergeNsfwSubVault(db.npcs[name].nsfw, {
            parts: {
              lipsNeck: parts[3],
              breasts: parts[4],
              nipples: parts[5],
              waistHips: parts[6],
              vulva: parts[7],
              vagina: parts[8],
              scentVibe: parts[9]
            },
            stage: parts[10] || '',
            traits: parts.length > 11 ? joinTailParts(parts, 11) : ''
          });
        } else {
          db.npcs[name].nsfw = mergeNsfwSubVault(db.npcs[name].nsfw, {
            freeformAnatomy: parts[3],
            stage: parts[4],
            traits: joinTailParts(parts, 5)
          });
        }
        db.npcs[name].updatedFloor = floor;
        continue;
      }

      // 2. RECLASS (Civilian -> Military Reclassification)
      if (actRaw === 'RECLASS' || actRaw === '民转军' || actRaw === '民改军') {
        const civRaw = cleanKey(parts[2]);
        const civKey = findSimilarKey(db.equips_civ, civRaw, true) || civRaw;
        const qtyStr = parts[3] || '1';
        const milKey = cleanKey(parts[4] || parts[2]);
        const milCat = parts[5] || '战术改装平台';
        const loadout = parts[6] || '[民改军] 战术改装列装';
        const loc = joinTailParts(parts, 7);

        if (civKey && db.equips_civ[civKey]) {
          if (/^(?:ALL|全部)$/i.test(qtyStr)) {
            delete db.equips_civ[civKey];
          } else {
            const rem = formatDeductedCount(db.equips_civ[civKey].count, qtyStr);
            if (rem === 0) delete db.equips_civ[civKey];
            else if (rem !== null) db.equips_civ[civKey].count = String(rem);
          }
        }
        if (milKey) {
          const prevM = db.equips_mil[milKey];
          let nextCount = qtyStr;
          if (prevM && parseCountNum(prevM.count) !== null && parseCountNum(qtyStr) !== null) {
            const unit = String(prevM.count).replace(/[\d,.\s]+/g, '') || String(qtyStr).replace(/[\d,.\s]+/g, '');
            nextCount = `${+(parseCountNum(prevM.count) + parseCountNum(qtyStr)).toFixed(2)}${unit}`;
          }
          db.equips_mil[milKey] = {
            model: milKey,
            category: mergeField(prevM?.category, milCat),
            count: nextCount,
            loadout: loadout.includes('民改军') ? loadout : `[民改军] ${loadout}`,
            location: mergeField(prevM?.location, loc),
            originCiv: civRaw || prevM?.originCiv || '',
            updatedFloor: floor
          };
        }
        continue;
      }

      // 3. ARCHIVE
      if (actRaw === 'ARCHIVE' || actRaw === '归档') {
        const key = canonicalNpcName(parts[2]);
        if (db.npcs[key]) {
          db.npcs[key].archived = true;
          db.npcs[key].status = joinTailParts(parts, 3) || '已归档/离队';
          db.npcs[key].updatedFloor = floor;
        }
        continue;
      }

      // 4. REMOVE / CONSUME
      if (actRaw === 'REMOVE' || actRaw === 'CONSUME' || actRaw === '核销' || actRaw === '移除') {
        if (/^(?:AI_CORE|AICORE|JARVIS|AI中枢|离线AI)$/i.test(tblRaw)) {
          if (db.ai_core) {
            db.ai_core.online = false;
            db.ai_core.updatedFloor = floor;
          }
          continue;
        }
        const rawK = cleanKey(parts[2]);
        const qty = parts[3] || 'ALL';
        const isEq = /EQUIP/.test(tblRaw);
        const mapName =
          /TEAM_CIV|民事团队/.test(tblRaw) ? 'teams_civ' :
          /TEAM_MIL|武装团队|军事团队/.test(tblRaw) ? 'teams_mil' :
          /EQUIP_CIV|民用设备/.test(tblRaw) ? 'equips_civ' :
          /EQUIP_MIL|军用设备/.test(tblRaw) ? 'equips_mil' :
          /NODE|PERIMETER|AREA|周边节点|外部节点|周边环境/.test(tblRaw) ? 'nodes' :
          /SITE|据点|空间/.test(tblRaw) ? 'sites' : null;
        if (mapName) {
          let key = db[mapName][rawK] ? rawK : (findSimilarKey(db[mapName], rawK, isEq) || rawK);
          if (mapName === 'sites' && !db.sites[key]) {
            const zPart = rawK.includes('::') ? rawK.split('::')[1] : rawK;
            key = Object.keys(db.sites).find(k => isSameWipTopic(db.sites[k].zoneName, zPart)) || key;
          }
          // Auto-retire matching transit/incorporation WIP site entries when a unit completes arrival/reorganization!
          const reasonBlob = `${rawK} ${joinTailParts(parts, 4)}`;
          const unitNumM = reasonBlob.match(/(第?\d+(?:步兵师|装甲师|师|旅|团|营))/);
          if (unitNumM && /(?:入港|抵港|整编|改编|并编|归建|结项)/.test(reasonBlob)) {
            for (const [sk, srec] of Object.entries(db.sites)) {
              if (srec.stage === 'wip' && srec.zoneName.includes(unitNumM[1]) && /(?:并编|总撤|撤离|在途)/.test(srec.zoneName)) {
                delete db.sites[sk];
              }
            }
          }
          if (mapName === 'nodes' && !db.nodes[key]) {
            key = findSimilarNodeKey(db.nodes, rawK) || key;
          }
          if (db[mapName][key]) {
            if (/^(?:ALL|全部)$/i.test(qty) || !db[mapName][key].count) {
              delete db[mapName][key];
            } else {
              const rem = formatDeductedCount(db[mapName][key].count, qty);
              if (rem === 0 || rem === null) delete db[mapName][key];
              else db[mapName][key].count = String(rem);
            }
          }
        }
        continue;
      }

      // 5. UPSERT (Supports V3.1 12-col non-destructive NPC schema, 11-col tier-omitted shorthand, V3.0 11-col legacy schema, & custom-named AI_CORE!)
      if (actRaw === 'UPSERT' || actRaw === 'ADD' || actRaw === 'UPDATE' || actRaw === '新增' || actRaw === '更新') {
        if (/^(?:AI_CORE|AICORE|JARVIS|AI中枢|离线AI)$/i.test(tblRaw)) {
          const prevAi = db.ai_core || {};
          const rawName = cleanKey(parts[2] || '').replace(/[「」『』“”"【】]/g, '').trim();
          const aiName = (!isUnchangedToken(rawName) && rawName) ? rawName : (prevAi.name || '离线AI中枢');
          db.ai_core = {
            online: true,
            name: aiName,
            hardware: mergeField(prevAi.hardware, parts[3] || '离线异构刀片主机集群'),
            network: mergeField(prevAi.network, parts[4] || '据点内部加密专网与主角私密终端'),
            persona: mergeField(prevAi.persona, parts[5] || '冷静克制、重实测数据的工程智脑语调'),
            task: mergeField(prevAi.task, joinTailParts(parts, 6) || '日常遥测巡检与工程方案可行性矫正'),
            calibration: prevAi.calibration || '',
            updatedFloor: floor
          };
          continue;
        }
        if (tblRaw === 'NPC' || tblRaw === '人物') {
          if (parts.length >= 12) {
            upsertNpc(db, {
              name: parts[2],
              genderAge: parts[3],
              role: parts[4],
              org: parts[5],
              score: parts[6],
              tier: parts[7],
              location: parts[8],
              look: parts[9],
              trait: parts[10],
              note: joinTailParts(parts, 11)
            }, floor);
          } else if (parts.length === 11 && !isUnchangedToken(parts[7]) && !isValidPowerTierToken(parts[7])) {
            // 11-column shorthand where AI omitted the `战力 tier` slot and placed `location` at parts[7] and `note` at parts[10]!
            upsertNpc(db, {
              name: parts[2],
              genderAge: parts[3],
              role: parts[4],
              org: parts[5],
              score: parts[6],
              tier: '不变',
              location: parts[7],
              look: parts[8],
              trait: parts[9],
              note: parts[10]
            }, floor);
          } else {
            upsertNpc(db, {
              name: parts[2],
              genderAge: parts[3],
              role: parts[4],
              org: parts[5],
              score: parts[6],
              tier: parts[7],
              location: parts[8],
              look: parts[9],
              trait: joinTailParts(parts, 10)
            }, floor);
          }
        } else if (tblRaw === 'TEAM_CIV' || tblRaw === '民事团队') {
          upsertTeam(db.teams_civ, parts[2], {
            category: parts[3] || '民事组织',
            leader: parts[4],
            count: parts[5],
            location: parts[6],
            duty: parts[7],
            state: joinTailParts(parts, 8) || '在岗',
            updatedFloor: floor
          }, false);
        } else if (tblRaw === 'TEAM_MIL' || tblRaw === '武装团队' || tblRaw === '军事团队') {
          upsertTeam(db.teams_mil, parts[2], {
            branch: parts[3] || '防卫武装',
            commander: parts[4],
            strength: parts[5],
            deployment: parts[6],
            gear: parts[7],
            readiness: joinTailParts(parts, 8) || '战备',
            updatedFloor: floor
          }, true);
        } else if (tblRaw === 'EQUIP_CIV' || tblRaw === '民用设备') {
          const model = cleanKey(parts[2]);
          if (!model) continue;
          const key = findExactEquipKey(db.equips_civ, model) || model;
          const prev = db.equips_civ[key] || {};
          db.equips_civ[key] = {
            model: key,
            category: mergeField(prev.category, parts[3] || '民用设施设备'),
            count: mergeField(prev.count, parts[4] || '1'),
            spec: mergeField(prev.spec, parts[5]),
            location: mergeField(prev.location, joinTailParts(parts, 6)),
            updatedFloor: floor
          };
        } else if (tblRaw === 'EQUIP_MIL' || tblRaw === '军用设备') {
          const model = cleanKey(parts[2]);
          if (!model) continue;
          const key = findExactEquipKey(db.equips_mil, model) || model;
          const prev = db.equips_mil[key] || {};
          db.equips_mil[key] = {
            model: key,
            category: mergeField(prev.category, parts[3] || '军用武装平台'),
            count: mergeField(prev.count, parts[4] || '1'),
            loadout: mergeField(prev.loadout, parts[5]),
            location: mergeField(prev.location, joinTailParts(parts, 6)),
            originCiv: prev.originCiv || '',
            updatedFloor: floor
          };
        } else if (tblRaw === 'SITE' || tblRaw === '据点' || tblRaw === '空间') {
          const rawKey = cleanKey(parts[2]);
          if (!rawKey) continue;
          let siteName = rawKey, zoneName = '核心区';
          if (rawKey.includes('::')) {
            [siteName, zoneName] = rawKey.split('::').map(s => s.trim());
          } else {
            const romanSepM = rawKey.match(/^(.+?)·([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅪⅫ]+(?:-[A-Za-z0-9]+)?·.+)$/);
            if (romanSepM) {
              siteName = romanSepM[1].trim();
              zoneName = romanSepM[2].trim();
            } else {
              const knownSites = [...new Set(Object.values(db.sites).map(s => s.siteName))].sort((a, b) => b.length - a.length);
              const hitSite = knownSites.find(sn => rawKey.startsWith(sn + '·'));
              if (hitSite) {
                siteName = hitSite;
                zoneName = rawKey.slice(hitSite.length + 1).trim();
              }
            }
          }
          const stRaw = String(parts[3] || '');
          const stage = /在建|待建|在途|施工|规划|待并编|起草|wip/i.test(stRaw) ? 'wip' : 'built';
          const fullText = joinTailParts(parts, 4);
          upsertSiteRecord(db, siteName, zoneName, stage, fullText, floor, false);
        } else if (tblRaw === 'NODE' || tblRaw === 'PERIMETER' || tblRaw === 'AREA' || tblRaw === '周边节点' || tblRaw === '外部节点' || tblRaw === '周边环境') {
          upsertNodeRecord(db, {
            name: parts[2],
            vector: parts[3],
            threat: parts[4],
            assets: parts[5],
            status: joinTailParts(parts, 6)
          }, floor);
        } else if (tblRaw === 'CHRONICLE' || tblRaw === '纪事' || tblRaw === '大事记') {
          const id = cleanKey(parts[2]) || `C-${floor}`;
          const date = parts[3] || '';
          const place = parts[4] || '';
          const summary = joinTailParts(parts, 5);
          if (!summary) continue;
          const existIdx = db.chronicle.findIndex(c => c.id === id);
          const entry = { id, date, place, summary, floor };
          if (existIdx >= 0) db.chronicle[existIdx] = entry;
          else db.chronicle.push(entry);
        }
      }
    }
  }

  // =========================================================================
  // Universal Legacy Floor Scanner (100% Generic Structural Patterns, 0 Bias)
  // =========================================================================
  function canonicalEquipModel(rawModel) {
    let s = cleanKey(rawModel)
      .replace(/英尺/g, '尺')
      .replace(/[（(［\[][^）)］\]]*$/g, '')
      .trim();
    let prev = '';
    while (s !== prev) {
      prev = s;
      s = s
        .replace(/^\d+(?:\.\d+)?\s*(?:[架艘辆台套座门挺支具枚间栋节组匹条把顶件箱批])?\s*(?:与|及|和|以及|外加|连同)\s*/, '')
        .replace(/^(?:其中|以及|另有|外加|连同|包含|含|配有|配置|与|及|和|的|自有)\s*/, '')
        .replace(/^.*?(?:新抵泊|新调机入库|新入库|刚抵泊|刚运抵|实战首秀|实战零损|搜救改装)的\s*/, '')
        .replace(/^(?:已全数|全数|全部|均已)?(?:暗装并网|并网|实装|加装|换装|改装|编入)(?:[^的]{1,22}的\s*|\s*)/, '')
        .replace(/^(?:本轮|今日|今晚|今晨|明早|新|刚|已)+(?=(?:实装|并网|就位|收编|新增|常驻|封存|系留|抵泊|落地|暗装|静默|在))/, '')
        .replace(/^(?:精密车间|深层车洞|隐蔽水房|备用暗间|地下车库|地下机械库|备件暗仓|[\u4e00-\u9fa5]{1,4}(?:湾|港|岛|谷)|港口|机库|泊位)(?:本轮)?(?=(?:本轮|今日|今晚|新|已|刚|实装|暗装|并网|就位|收编|常驻|封存|系留))/, '')
        .replace(/^(?:静默|暗装|系留|抵泊|落地|内藏|常驻|实装|并网|就位|收编|新增|封存|部署|停驻|停放|随时可投放|空间内|剩余|余备|完好)+的?\s*/, '')
        .trim();
    }
    const firstClose = s.indexOf('」');
    const firstOpen = s.indexOf('「');
    if (firstClose >= 0 && (firstOpen < 0 || firstClose < firstOpen)) {
      s = s.slice(firstClose + 1).replace(/^(?:与|及|和)\s*/, '').trim();
    }
    s = s.replace(/(」)?\s*(?:已?实装|已?加装|均实装|配ACAR)[\s\S]*$/, (_, q) => q || '').trim();
    if (s.includes('「') && !s.includes('」')) s += '」';
    return s.trim();
  }

  const PURE_CIV_IND_RE = /(?:检漏仪|空气制水|分子筛|淡水模块|净水|分析天平|显微镜|质谱|冻干|反渗透|发酵釜|空压机|三坐标|大修备用|太阳能LED|牙科)/;

  function classifyCivEquipCategory(key) {
    if (/飞机|客机|公务机|直升机|水獭|大篷车|猎鹰|挑战者|湾流|庞巴迪|皮拉图斯|塞斯纳|西科斯基|贝尔\d+|游艇|快艇|帆船|轮渡|渡轮|接驳船|渔船|破冰|滚装|驳船|火车|列车|机车|房车|越野|SUV|轿车|劳斯莱斯|幻影|库里南|路虎|揽胜|沃尔沃|面包车|卡车|重卡|皮卡|汽车|四驱|警消|摩托|全地形|雪地|UTV|拖拉机|推土机|装载机|挖掘机|叉车|吊车|清障|起重|重装|掘进|\b(?:ACJ\d+|G\d{3}[A-Z]*|DHC-\d+|PC-\d+|C20[68]|S-\d+|H\d{3}|EMD|SW\d+|XC\d+|D\d+T|BV\d+)\b/i.test(key)) {
      return '民用交通与工程载具';
    }
    if (/母机|机床|铣床|车床|聚变炉|反应堆|电站|发电|光伏|太阳能|风电|飞轮|电容|蓄电池|储能|固氮|反应釜|精炼炉|空分|液氮|热解|煤气发生炉|窑炉|产线|增材|制水|净水|潜污泵|水泵|空压|凿岩|焊修|轴承|螺栓|蓝图/.test(key)) {
      return '工业母机与能源产线';
    }
    return '科研医疗与民生设施';
  }

  function classifyMilEquipCategory(key) {
    if (/战机|战斗机|飞机|客机|公务机|直升机|旋翼机|无人机|航空|火箭巢|舱门机枪|\b(?:H\d{3}M?|AW\d{3}|PC-\d+|DA\d+|C20[68]\w*|UH-\d+|CH-\d+)\b/i.test(key)) return '战术与军改航空器';
    if (/舰|船|艇|轮渡|潜艇|水翼/.test(key) && !/舰炮|遥控.*站|导弹架|声呐/.test(key)) return '武装与军用舰艇';
    if (/列车|火车|机车|车厢|装甲车|战车|步兵战车|运兵车|破障车|悍马|军卡|战术卡车|油弹车|突击车|特种车|防弹车|播音车|战甲|外骨骼|\b(?:HEMTT|FMTV|HMMWV|M11\d+|M10[78]\d|M97[78])\b/i.test(key)) return '陆铁装甲与特种战车';
    if (/轨道炮|近防炮|高炮|无后坐力炮|火炮|舰炮|机炮站|遥控.*站|炮塔|导弹|防空|火箭筒|榴弹|重机枪|通用机枪|迫击炮|雷达|防潜|声呐|电磁压制/.test(key)) return '重火器与防空雷达';
    return '单兵军火与战术装备';
  }

  function registerEquipItem(db, rawModel, countStr, specStr, locStr, forceMil, floor) {
    const model = canonicalEquipModel(rawModel);
    if (!model || model.length < 2 || model.length > 40) return;
    if ((model.match(/[\u4e00-\u9fa5A-Za-z]/g) || []).length < 2) return;
    if (/^(?:装载机|火车头|自有火车头|中继|远程大机|北约\d+|领航车|军民车厢)$/.test(model)) return;
    if (/(?:(?:船艇|舰艇|飞机|固定翼|旋翼|航空|装甲)编队$|公开在役编队|\d+机公开|\d+人|首批|次批|总计|合计|人员|阶段|里程碑|包裹|签收|随时可|备件可装|及[一二三四]号|及已完成|突击艇及.{2,16}艇|(?:滚装船|轮渡)与.{2,16}?(?:突击|快艇)|号」?与「?.{1,12}?号|与\d+架.{2,18}?机|与.{2,18}?(?:冷库|铣床|榴弹|跟踪仪))/.test(model)) return;

    const isPureCivInd = PURE_CIV_IND_RE.test(model);
    const isMil = !isPureCivInd && (forceMil || MIL_EQUIP_HINT_RE.test(`${rawModel} ${model} ${specStr}`));
    if (isMil) {
      let originCiv = '';
      const isSubWeaponMount = /(?:舰炮|机炮|遥控站|武器站|炮塔|导弹架|火箭巢|舱门机枪|托盘)/.test(model);
      const simCiv = !isSubWeaponMount ? findSimilarKey(db.equips_civ, model, true) : null;
      if (simCiv) {
        delete db.equips_civ[simCiv];
        originCiv = simCiv;
      }
      const simMil = findSimilarKey(db.equips_mil, model, true);
      const key = simMil ? (model.length > simMil.length && model.length <= 28 ? model : simMil) : model;
      const prev = (simMil && db.equips_mil[simMil]) ? db.equips_mil[simMil] : {};
      if (simMil && simMil !== key) delete db.equips_mil[simMil];
      db.equips_mil[key] = {
        model: key,
        category: classifyMilEquipCategory(key),
        count: countStr || prev.count || '1',
        loadout: mergeField(prev.loadout, originCiv ? `[民改军] ${specStr || '战术改装列装'}` : specStr),
        location: mergeField(prev.location, locStr),
        originCiv: originCiv || prev.originCiv || '',
        updatedFloor: floor
      };
    } else {
      if (findSimilarKey(db.equips_mil, model, true)) return;
      const simCiv = findSimilarKey(db.equips_civ, model, true);
      const key = simCiv ? (model.length > simCiv.length && model.length <= 28 ? model : simCiv) : model;
      const prev = (simCiv && db.equips_civ[simCiv]) ? db.equips_civ[simCiv] : {};
      if (simCiv && simCiv !== key) delete db.equips_civ[simCiv];
      db.equips_civ[key] = {
        model: key,
        category: classifyCivEquipCategory(key),
        count: countStr || prev.count || '1',
        spec: mergeField(prev.spec, specStr),
        location: mergeField(prev.location, locStr),
        updatedFloor: floor
      };
    }
  }

  function extractEquipsFromClause(db, text, locHint, floor) {
    const clean = String(text || '').replace(/⚓/g, '').replace(/\*\*+/g, '');
    const subClauses = clean.split(/[；;]/);
    for (const sub of subClauses) {
      if (!sub.trim()) continue;
      if (/(?:新批在购|拟购|待购|计划采购)/.test(sub)) continue;
      const hasMilContext = /(?:军械库|弹药库|防务军火|战备军械|军用[^；;]{0,12}泊位|武装泊位|军港)/.test(sub) && !/民用/.test(sub);
      const safeSub = sub.replace(/\b([468])\s*[×xX]\s*\1(?=\s*(?:重型|轻型|轮式|全地形|装甲|两栖|越野|战术|军用|卡车|步兵|战车))/g, '$1x$1驱动');
      const reMult = /([\u4e00-\u9fa5A-Za-z0-9][\u4e00-\u9fa5A-Za-z0-9.\-/·「」\s]{1,34}?)\s*[×xX]\s*(\d+(?:\.\d+)?\s*(?:[架艘辆台套座门挺支具枚间栋节组匹条把顶件箱批]|(?=$|[，,、：:；;（(）)\]\s]|与|及|和|外加|另)))(?:[（(［\[]([^）)］\]]{1,50})[）)］\]])?/g;
      let m;
      while ((m = reMult.exec(safeSub)) !== null) {
        let name = m[1]
          .replace(/([468])x\1驱动/g, '$1×$1')
          .split(/[，,：:、＋+（(［\[]|(?:^|\s+)(?:与|及|和|以及|外加|连同)(?:\s+|$)|(?<=\d)(?:与|及|和)/)
          .pop()
          .trim();
        if (!name || name.length < 2) continue;
        registerEquipItem(db, name, m[2].trim(), (m[3] || '').trim(), locHint, hasMilContext, floor);
      }
      const reQuant = /(\d+)\s*([架艘辆列台座套挺门支把])\s*([\u4e00-\u9fa5A-Za-z0-9.\-·「」]{2,26}?(?:战机|飞机|客机|公务机|直升机|水上飞机|无人机|[A-Z]{1,4}-?\d{2,4}[A-Z]*|游艇|快艇|帆船|轮渡|破冰船|滚装船|突击艇|巡逻艇|巡航艇|「[^」]{2,12}号」|装甲车|突击车|播音车|特种车|警消车|房车|越野车|皮卡|重卡|火车头|机车|近防炮|轨道炮|反应堆|发电机|母机|气象.*站|空气制水.*组件|净水器))/g;
      while ((m = reQuant.exec(sub)) !== null) {
        registerEquipItem(db, m[3].trim(), `${m[1]}${m[2]}`, '', locHint, hasMilContext, floor);
      }
    }
  }

  function extractCleanSiteHeaderTitle(header) {
    let depth = 0;
    let out = '';
    for (const ch of header) {
      if (ch === '「' || ch === '『') depth++;
      else if (ch === '」' || ch === '』') depth = Math.max(0, depth - 1);
      if (depth === 0 && (ch === '（' || ch === '(' || ch === '｜' || ch === '|')) break;
      out += ch;
    }
    return cleanKey(out).trim() || '当前落脚空间';
  }

  function scanLegacyFloor(db, mesText, floor) {
    if (!mesText || typeof mesText !== 'string') return;

    if (db._postOutbreakFloor < 0 && /(?:【时空与耗时】\s*D\+\d+|apoc-bar[^>]*>[^<\n]*\bD\+\d+\b|\*\*时间[^*]*\*\*[：:][^\n]*\bD\+\d+\b|时间[⚓：:\s]+2019年(?:8月(?:1[89]|2\d|3[01])日|(?:9|10|11|12)月))/.test(mesText)) {
      db._postOutbreakFloor = floor;
    }

    // (Legacy heuristic prose scouting moved below native Delta check so V3.1+ structured floors are never polluted by prose percentages)

    // 0B. Legacy <details><summary>...周边态势...</summary> Table Scanner
    if (mesText.includes('周边态势')) {
      const areaMatch = mesText.match(/<details[^>]*>\s*<summary>[^<]*周边态势[^<]*<\/summary>([\s\S]*?)<\/details>/i);
      if (areaMatch) {
        for (const rawL of areaMatch[1].split(/\r?\n/)) {
          const t = rawL.trim();
          if (!t.startsWith('|') || t.includes('---') || t.includes(':--') || t.includes('周边城镇')) continue;
          const cols = t.split('|').map(s => s.replace(/⚓/g, '').replace(/\*\*+/g, '').replace(/\[(?:NEW|↑|↓)\]/gi, '').trim()).filter((_, idx, a) => idx > 0 && idx < a.length - 1);
          if (cols.length < 5) continue;
          const [rawPlace, rawVec, rawPopThreat, rawAssets, rawStatus] = cols;
          if (rawPlace.includes('/') || rawPlace.includes('／')) {
            const subPlaces = rawPlace.split(/[/／]/).map(x => canonicalNodeName(x)).filter(Boolean);
            const subVecs = rawVec.split(/[/／]/).map(x => x.trim());
            const pcts = rawStatus.match(/\d{1,3}%/g) || [];
            // Split multi-town slash rows (e.g. "银湾 / 两港市" or "两港市 / 大马雷") into individual clean nodes unless it is a single twin-city metro ("明尼阿波利斯/圣保罗")
            if (subPlaces.length === 2 && subVecs.length === 2) {
              subPlaces.forEach((sp, idx) => {
                upsertNodeRecord(db, {
                  name: sp,
                  vector: subVecs[idx],
                  threat: rawPopThreat,
                  assets: findSimilarNodeKey(db.nodes, sp) ? '不变' : rawAssets,
                  status: pcts[idx] ? `清剿推进中（已完成 ${pcts[idx]}）` : rawStatus
                }, floor);
              });
              continue;
            }
          }
          upsertNodeRecord(db, {
            name: rawPlace,
            vector: rawVec,
            threat: rawPopThreat,
            assets: rawAssets,
            status: rawStatus
          }, floor);
        }
      }
    }

    // 0A. Detect protagonist Stark heritage in <details class="apoc-self"> / legacy ```Self & sync <details class="apoc-aicore">
    const selfPanelM = mesText.match(/<details[^>]*apoc-self[^>]*>([\s\S]*?)<\/details>/i) || mesText.match(/```Self\s*([\s\S]*?)```/i);
    if (selfPanelM && /(?:斯塔克|漫威尖端工程智慧|\bStark\b)/i.test(selfPanelM[1])) {
      db._hasStarkTech = true;
    }
    const aiCorePanelM = mesText.match(/<details[^>]*apoc-(?:aicore|jarvis)[^>]*>([\s\S]*?)<\/details>/i);
    if (aiCorePanelM) {
      const innerAi = aiCorePanelM[1];
      const sumM = innerAi.match(/<summary>\s*([^<·｜|]+?)\s*(?:[·｜|][^<]*)?<\/summary>/i);
      const rawTitleName = cleanKey(sumM ? sumM[1] : '').replace(/(?:离线)?(?:智能)?中枢$/, '').trim();
      const hwM = innerAi.match(/\*\*(?:算力与并网负载|算力与硬件挂载|算力与节点)\*\*[：:]\s*([^\n]+)/);
      const calM = innerAi.match(/\*\*(?:方案验算与矫正建议|本轮方案验算与矫正|方案矫正)\*\*[：:]\s*([^\n]+)/);
      const taskM = innerAi.match(/\*\*(?:脱敏图谱与后台课题|后台持续课题|工程图谱脱敏)\*\*[：:]\s*([^\n]+)/);
      const prevAi = db.ai_core || {};
      db.ai_core = {
        online: true,
        name: rawTitleName || prevAi.name || '离线AI中枢',
        hardware: mergeField(prevAi.hardware, hwM ? hwM[1].trim() : ''),
        network: prevAi.network || '内部加密专网与主角私密终端',
        persona: prevAi.persona || '冷静克制、重实测数据的工程智脑语调',
        task: mergeField(prevAi.task, taskM ? taskM[1].trim() : ''),
        calibration: mergeField(prevAi.calibration, calM ? calM[1].trim() : ''),
        updatedFloor: floor
      };
    }

    // 0. Scan <details class="apoc-npcs"> for V3.1 heritage, personality/voice rows, and granular NSFW body-part rows
    const sceneNpcsMatch = mesText.match(/<details[^>]*apoc-npcs[^>]*>([\s\S]*?)<\/details>/i);
    if (sceneNpcsMatch) {
      let curSceneNpc = null;
      for (const rawL of sceneNpcsMatch[1].split(/\r?\n/)) {
        const trimL = rawL.trim();
        const topM = trimL.match(/^-\s*\*\*([^*]{2,20})\*\*\s*[（(]([^）)]*)[）)]/);
        if (topM && !/(?:外貌|性格|语态|关系|独立内心|唇舌|胸乳|胸部|乳首|乳头|腰腹|臀部|外阴|小穴|幽径|体香|气息)/.test(topM[1])) {
          curSceneNpc = canonicalNpcName(topM[1]);
          const hSegs = normPipe(topM[2]).split('|').map(x => x.trim()).filter(Boolean);
          if (curSceneNpc && hSegs.length >= 4) {
            // V3.1 4-part header: (性别·年龄｜人种/族裔｜职务/身份｜战力段位)
            const tierLike = /^(?:E|D|C|B|A|S|SS|SSS|UR)[+-]?$/;
            const headerTierM = (hSegs[3] || '').match(/^(?:(?:战力|段位)\s*)?((?:UR|SSS|SS|S|A|B|C|D|E|F)[+-]?)(?=$|[\s·(（\[［|｜级])/i);
            if (/^[男女]/.test(hSegs[0]) && !tierLike.test(hSegs[1])) {
              upsertNpc(db, {
                name: curSceneNpc,
                genderAge: hSegs[0],
                heritage: hSegs[1],
                tier: headerTierM ? headerTierM[1].toUpperCase() : '不变'
              }, floor);
            }
          }
          continue;
        }
        if (curSceneNpc) {
          const partM = trimL.match(/^-\s*\*\*([^*]{2,12})\*\*[：:]\s*(.+)$/);
          if (partM) {
            const lbl = partM[1].trim();
            const val = partM[2].trim();
            if (/^(?:性格与语态|性格与腔调|语态与性格)$/.test(lbl)) {
              const pvSegs = normPipe(val).split('|').map(x => x.trim()).filter(Boolean);
              const existingVoice = db.npcs[curSceneNpc]?.voice || '';
              if (pvSegs.length >= 2) {
                upsertNpc(db, { name: curSceneNpc, personality: pvSegs[0], voice: existingVoice ? '不变' : pvSegs.slice(1).join('；') }, floor);
              } else if (!db.npcs[curSceneNpc]?.personality) {
                upsertNpc(db, { name: curSceneNpc, trait: val, note: '不变' }, floor);
              }
              continue;
            }
            const hitPart = NSFW_PART_SCHEMA.find(p => p.labelRe.test(lbl));
            if (hitPart) {
              upsertNpc(db, { name: curSceneNpc, nsfwParts: { [hitPart.key]: val } }, floor);
            }
          }
        }
      }
    }

    // 1. Native V2.9 ~ V3.2 ```Delta / ```apoc-delta block (+ <details class="apoc-delta"> raw fallback)
    const deltaBlocks = mesText.match(/```(?:Delta|apoc-delta)\s*([\s\S]*?)```/gi) || [];
    for (const blk of deltaBlocks) {
      const inner = blk.replace(/^```(?:Delta|apoc-delta)\s*/i, '').replace(/```$/, '');
      applyDeltaBlock(db, inner, floor);
    }
    // 1A. Geographic scouting fallback for V2.9/V3.0 floors that had Delta BEFORE NODE table existed
    if (!/\|\s*(?:NODE|周边节点)\s*\|/i.test(mesText)) {
      const scoutRe = /(?:(?:位于|距)[\u4e00-\u9fa5]{0,8}?)?((?:正|偏|东|南|西|北){1,4}[方向侧外]*\s*(?:\d+(?:\.\d+)?|[一二三四五六七八九十百点两]+)\s*(?:公里|千米|km|海里|nm))[处外]*的「?([\u4e00-\u9fa5]{3,14}(?:牧场群|大草场|草场|农场|矿区|水电站|大坝|营地|油库|编组站|机场|五金城))」?[：:]([^。\n]{12,200})/g;
      let sm;
      while ((sm = scoutRe.exec(mesText)) !== null) {
        const vec = sm[1].trim();
        const place = sm[2].trim();
        const existN = findSimilarNodeKey(db.nodes, place);
        if (existN && db.nodes[existN]?.status && !/待清场进驻/.test(db.nodes[existN].status)) continue;
        const body = sm[3].replace(/⚓/g, '').trim();
        const threatM = body.match(/((?:仅在[^，,；;]+)?(?:散落|游荡|聚拢|盘踞)着?[^，,；;。]{3,28}(?:回波|目标|感染体|尸群))/);
        const railM = body.match(/(距(?:既有)?(?:标准轨|主铁轨|主轨|铁道)[^，,；;。]{2,14})/);
        upsertNodeRecord(db, {
          name: place,
          vector: railM ? `${vec}（${railM[1]}）` : vec,
          threat: threatM ? threatM[1] : '低密度零星游荡目标',
          assets: body.replace(threatM ? threatM[0] : '', '').replace(/[，,；;\s]+$/, ''),
          status: '已精细探明·待清场进驻'
        }, floor);
      }
    }

    if (deltaBlocks.length > 0) return;
    const rawDeltaDetails = mesText.match(/<details[^>]*apoc-delta[^>]*>([\s\S]*?)<\/details>/i);
    if (rawDeltaDetails) {
      const rawInner = rawDeltaDetails[1].replace(/<summary>[\s\S]*?<\/summary>/i, '').trim();
      if (rawInner) applyDeltaBlock(db, rawInner, floor);
      return;
    }

    // 2. Legacy ```Bonds
    const bondsMatch = mesText.match(/```Bonds\s*([\s\S]*?)```/i);
    if (bondsMatch) {
      const bLines = bondsMatch[1].split(/\r?\n/);
      let pendingNpc = null;
      for (const raw of bLines) {
        const l = raw.trim();
        if (!l || l.startsWith('【') || l.startsWith('━━')) continue;
        if (/^[•·\-*]\s+/.test(l)) {
          pendingNpc = null;
          const body = normPipe(l.replace(/^[•·\-*]\s+/, ''));
          const segs = body.split('|').map(s => s.trim());
          if (segs.length < 3) continue;
          const nameField = segs[0];
          if (/[/／&＆]/.test(nameField)) {
            const subNames = nameField.split(/[/／&＆]/).map(s => canonicalNpcName(s)).filter(Boolean);
            let subGAs = [];
            let groupRole = segs[1] || '';
            if (/^[男女][·･•]?\d+/.test(groupRole)) {
              subGAs = groupRole.split(/[/／&＆]/).map(x => {
                const t = x.replace(/岁$/, '').trim();
                return /^\d+$/.test(t) ? `${subGAs[0]?.[0] || '男'}·${t}岁` : (/^[男女][·･•]?\d+$/.test(t) ? `${t[0]}·${t.replace(/^[男女][·･•]?/, '')}岁` : x.trim());
              });
              groupRole = segs[2] || '';
            }
            const scoreSeg = segs.find(s => /关系\s*\d/.test(s)) || '';
            const locSeg = (segs.find(s => /^(?:位置|最后位置)[：:]/.test(s)) || '').replace(/^(?:位置|最后位置)[：:]\s*/, '').replace(/（输入“唤醒.*$/, '');
            for (let idx = 0; idx < subNames.length; idx++) {
              const sn = subNames[idx];
              const indivGA = subGAs[idx] || '';
              let targetKey = db.npcs[sn] ? sn : null;
              if (!targetKey && sn.length >= 2) {
                const candidates = Object.keys(db.npcs).filter(k => k === sn || k.startsWith(sn + '·') || k.endsWith('·' + sn));
                if (candidates.length === 1) targetKey = candidates[0];
              }
              if (targetKey) {
                if (indivGA && !db.npcs[targetKey].genderAge) db.npcs[targetKey].genderAge = indivGA;
                if (locSeg) db.npcs[targetKey].location = locSeg;
                if (scoreSeg && !scoreSeg.includes('~')) db.npcs[targetKey].score = scoreSeg;
                db.npcs[targetKey].updatedFloor = floor;
              } else {
                upsertNpc(db, { name: sn, genderAge: indivGA, role: groupRole, score: scoreSeg, location: locSeg }, floor);
              }
            }
          } else {
            const [headPart, ...inlineExtras] = body.split(/\s*\/\/\s*/);
            const hSegs = headPart.split('|').map(s => s.trim());
            const name = canonicalNpcName(hSegs[0]);
            let genderAge = '', role = '', score = '', tier = '', org = '', location = '', look = '', trait = '';
            for (let i = 1; i < hSegs.length; i++) {
              const s = hSegs[i];
              if (!genderAge && /^[男女][·･•]?\d*岁?/.test(s)) genderAge = s;
              else if (/关系\s*\d/.test(s)) score = s;
              else if (/^(?:E|D|C|B|A|S|SS|SSS|UR)[+-]?(?:$|[（(·\s])/.test(s)) tier = s;
              else if (/^所属[：:]/.test(s)) org = s.replace(/^所属[：:]\s*/, '');
              else if (/^(?:位置|最后位置|住宅\/据点)[：:]/.test(s)) location = s.replace(/^(?:位置|最后位置|住宅\/据点)[：:]\s*/, '').replace(/（输入“唤醒.*$/, '');
              else if (/^外貌[：:]/.test(s)) look = s.replace(/^外貌[：:]\s*/, '');
              else if (/^(?:性格|语态|腔调|近况|背景)[：:]/.test(s)) trait = (trait ? trait + '｜' : '') + s;
              else if (!role) role = s;
            }
            for (const ex of inlineExtras) {
              for (const xs of ex.split('|').map(x => x.trim())) {
                if (/^外貌[：:]/.test(xs)) look = xs.replace(/^外貌[：:]\s*/, '');
                else if (/^(?:性格|语态|腔调|近况|背景)[：:]/.test(xs)) trait = (trait ? trait + '｜' : '') + xs;
              }
            }
            upsertNpc(db, { name, genderAge, role, org, score, tier, location, look, trait }, floor);
            pendingNpc = name;

            const hasOrgNoun = /(?:产业部|事业部|防务部|后勤部|行政部|医疗部|科研部|工程部|中心|医院|诊所|实验室|研究所|工坊|工厂|车间|产线|农场|牧场|林场|渔场|果园|电站|水厂|车队|船队|机队|厨房|食堂|餐厅|餐馆|料理|中餐|西餐|烘焙|甜点|寿司|酒厂|酒庄|剧院|乐团|学堂|道场|社|馆|班|组|队|营|连|排)/.test(role);
            const hasLeadTitle = /(?:负责人|主管|总监|主任|部长|院长|所长|馆长|社长|厂长|场长|站长|队长|团长|营长|连长|排长|班长|组长|领队|总工|总师|总厨|主厨|主理人|首席|大师|总匠师|指挥官|主官|团队)/.test(role);
            const isExternalOrSoloRole = /(?:秘书|助理|顾问|律师|合伙人|前台|侍从|管家|大客户|销售|洽购|公关|私人.{0,12}(?:教官|导师|教练|护理|医生|SPA)|搜救机长)/.test(role);
            if (role && hasOrgNoun && hasLeadTitle && !isExternalOrSoloRole) {
              let tName = cleanKey(role.replace(/[（(][^）)]*[）)]/g, '').replace(/拟任/g, ''))
                .replace(/(?:团队长|首席[\u4e00-\u9fa5]{0,6}?(?:大师|师|家|官|人)|艺术总监|技术总监|总匠师|总厨|主厨|主理人|负责人|主管|总监|主任|部长|院长|所长|馆长|社长|厂长|场长|站长|领队|班长|组长|主?副?指挥官|主官).*$/, '')
                .replace(/^[^/]+\/\s*/, '')
                .trim();
              if (/(?:中餐|西餐|日料|烘焙)$/.test(tName)) tName += '餐饮组';
              if (tName && tName.length >= 3 && tName.length <= 24) {
                if (MIL_TEAM_HINT_RE.test(tName + role)) {
                  upsertTeam(db.teams_mil, tName, {
                    branch: '防务指挥与作战建制',
                    commander: name,
                    strength: '成建制',
                    deployment: location,
                    readiness: '在役战备',
                    updatedFloor: floor
                  }, true);
                } else {
                  const cat =
                    /农|牧|林|渔|果|橄榄|养蜂|牧羊|火腿|奶酪|种植|水培/.test(tName) ? '农林牧渔与食品工坊' :
                    /医|药|诊所|BSL|病毒|防疫|生物|实验室/.test(tName) ? '医疗科研与生物制药' :
                    /重工|工业|机械|汽修|市政|能源|电力|水厂|通信/.test(tName) ? '工业能源与市政运维' :
                    '商业百业与后勤工坊';
                  upsertTeam(db.teams_civ, tName, {
                    category: cat,
                    leader: name,
                    count: '专业班组',
                    location,
                    duty: role,
                    state: /隔离|方舱|检疫/.test(location) ? '隔离检疫中' : (/办.*签|在途|待撤/.test(location) ? '在途待命' : '在岗运行'),
                    updatedFloor: floor
                  }, false);
                }
              }
            }
          }
        } else if (pendingNpc && db.npcs[pendingNpc]) {
          const sub = normPipe(l);
          const subTraitSegs = [];
          for (const seg of sub.split('|').map(x => x.trim())) {
            if (/^外貌[：:]/.test(seg)) {
              upsertNpc(db, { name: pendingNpc, look: seg.replace(/^外貌[：:]\s*/, '') }, floor);
            } else if (/^(?:性格|语态|腔调|近况|背景)[：:]/.test(seg)) {
              subTraitSegs.push(seg);
            }
          }
          if (subTraitSegs.length) {
            upsertNpc(db, { name: pendingNpc, trait: subTraitSegs.join('｜') }, floor);
          }
        }
      }
    }

    // 3. Legacy ```NPCs
    const npcsMatch = mesText.match(/```NPCs\s*([\s\S]*?)```/i);
    if (npcsMatch) {
      const blocks = npcsMatch[1].split(/(?:^|\n)\s*▶\s*/).map(s => s.trim()).filter(Boolean);
      for (const b of blocks) {
        if (/暂无交互角色/.test(b)) continue;
        const lines = b.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        const head = normPipe(lines[0] || '');
        const hs = head.split('|').map(s => s.trim());
        const name = canonicalNpcName(hs[0]);
        if (!name || hs.length < 2) continue;
        const genderAge = hs.find(x => /^[男女][·･•]?\d+/.test(x)) || '';
        const role = (hs.find(x => /^身份[：:]/.test(x)) || hs[2] || '').replace(/^身份[：:]\s*/, '');
        const tier = (hs.find(x => /^(?:战力\s*)?[EDCBASUR]/.test(x)) || '').replace(/^战力\s*/, '');
        let look = '', score = '', nsfwParts = [];
        for (const ln of lines.slice(1)) {
          if (/^外貌[：:]/.test(ln) && !db.npcs[name]?.look) look = ln.replace(/^外貌[：:]\s*/, '');
          else if (/^关系[：:]/.test(ln)) {
            const rm = ln.match(/关系[：:]\s*(\d+)\/100.*?信任[：:]\s*(\d+)\/100/);
            if (rm) score = `关系${rm[1]}･信任${rm[2]}`;
          } else if (/^(?:唇舌|胸部|胸乳|乳头|乳首|小穴|外阴|幽径|臀部|腰腹|气息|体香)[^：:]{0,6}[：:]/.test(ln)) {
            nsfwParts.push(ln);
          }
        }
        upsertNpc(db, {
          name,
          genderAge,
          role,
          tier,
          score,
          look,
          nsfwAnatomy: nsfwParts.length ? nsfwParts.join('；') : ''
        }, floor);
      }
    }

    // 4. Legacy ```Self
    const selfMatch = mesText.match(/```Self\s*([\s\S]*?)```/i);
    if (selfMatch) {
      const itemSec = selfMatch[1].split(/【物品档案[·･]金库】/)[1] || '';
      if (itemSec) {
        for (const ln of itemSec.split(/\r?\n/)) {
          if (/[×xX]\s*\d/.test(ln)) {
            extractEquipsFromClause(db, ln, '战略储备与实装金库', floor);
          }
        }
      }
    }

    // 5. Legacy <details class="apoc-base">
    const baseMatch = mesText.match(/<details[^>]*class="[^"]*apoc-base[^"]*"[^>]*>([\s\S]*?)<\/details>/i);
    if (baseMatch) {
      db.sites = {};
      const bText = baseMatch[1].replace(/<summary>[\s\S]*?<\/summary>/i, '').trim();
      const sections = bText.split(/(?:^|\n)####\s+/);
      let currentMainSite = '当前落脚空间';

      for (const sec of sections) {
        const sTrim = sec.trim();
        if (!sTrim) continue;
        const sLines = sTrim.split(/\r?\n/);
        const header = sLines[0].replace(/^[🔒📊📡▶\s]+/, '').replace(/⚓/g, '').trim();
        const isWipSection = /实时内务运维|在建进度|随车运维/.test(header);

        if (!isWipSection) {
          currentMainSite = extractCleanSiteHeaderTitle(header);
          let curZone = '总体地貌与基础';
          let buf = [];
          const flushZone = () => {
            if (!buf.length) return;
            upsertSiteRecord(db, currentMainSite, curZone, 'built', buf.join('\n'), floor, true);
            buf = [];
          };

          for (const rawL of sLines.slice(1)) {
            const cleanL = rawL.replace(/⚓/g, '').trimEnd();
            if (!cleanL.trim()) continue;
            const topZoneM = cleanL.match(/^\s*-\s*\*\*([^*]{2,64})\*\*[：:]?\s*(.*)$/);
            const indent = (rawL.match(/^\s*/) || [''])[0].length;
            if (topZoneM && indent <= 2) {
              flushZone();
              curZone = cleanKey(topZoneM[1]).split(/[（(]/)[0].trim() || cleanKey(topZoneM[1]);
              if (topZoneM[2]) buf.push(topZoneM[2].trim());
            } else {
              buf.push(cleanL.trim());
            }
            extractEquipsFromClause(db, cleanL, `${currentMainSite}·${curZone}`, floor);

            const unitMatches = [
              ...cleanL.matchAll(/(\d+人)(?:编制)?的?([\u4e00-\u9fa5A-Za-z0-9\-]{2,14}(?:特勤|防卫营|民兵|警消|生活团队|病毒.*团))/g),
              ...cleanL.matchAll(/「([^」]{3,18}(?:民兵|特遣营|防卫营|警消))[（(](\d+人)[）)]」/g)
            ];
            for (const um of unitMatches) {
              const isSecond = um[0].startsWith('「');
              const uCount = isSecond ? um[2] : um[1];
              const uName = cleanKey(isSecond ? um[1] : um[2]);
              if (MIL_TEAM_HINT_RE.test(uName)) {
                upsertTeam(db.teams_mil, uName, {
                  branch: '常驻作战与防卫建制',
                  commander: '防务指挥部',
                  strength: uCount,
                  deployment: `${currentMainSite}·${curZone}`,
                  gear: '制式满编武装',
                  readiness: '满编在役',
                  updatedFloor: floor
                }, true);
              } else {
                upsertTeam(db.teams_civ, uName, {
                  category: '常驻民事与后勤专班',
                  leader: '内务统筹',
                  count: uCount,
                  location: `${currentMainSite}·${curZone}`,
                  duty: '日常运维与专业保障',
                  state: '在岗运行',
                  updatedFloor: floor
                }, false);
              }
            }
          }
          flushZone();
        } else {
          let lastWipZone = null;
          for (const rawL of sLines.slice(1)) {
            const cleanL = rawL.replace(/⚓/g, '').trim();
            if (!cleanL) continue;
            const numItem = cleanL.match(/^(\d+)\.\s*\*\*【?([^】*]+)】?\*\*[：:]?\s*(.*)$/);
            const wipBullet = cleanL.match(/^-\s*\*\*在建进度与卡点[^*]*\*\*[：:]\s*(.+)$/);
            if (numItem) {
              const wTitle = cleanKey(numItem[2]).split(/[（(]/)[0].trim() || cleanKey(numItem[2]).slice(0, 36);
              upsertSiteRecord(db, currentMainSite, wTitle, 'wip', numItem[3] || cleanL, floor, false);
              lastWipZone = wTitle;
            } else if (wipBullet) {
              upsertSiteRecord(db, currentMainSite, '在建与在途工程队列', 'wip', wipBullet[1], floor, false);
              lastWipZone = '在建与在途工程队列';
            } else if (lastWipZone && /^[-•]/.test(cleanL) && !/^[-•]\s*\*\*本轮内务变化/.test(cleanL)) {
              const wipKey = `${currentMainSite}::${lastWipZone}`;
              if (db.sites[wipKey]) {
                db.sites[wipKey].liveNote += '\n' + cleanL;
                db.sites[wipKey].detail = db.sites[wipKey].liveNote;
              }
            }
          }
        }
      }
    }

    // 6. Legacy 星记忆回廊
    if (mesText.includes('星记忆回廊')) {
      const memMatch = mesText.match(/<details[^>]*>\s*<summary>[^<]*星记忆回廊<\/summary>([\s\S]*?)<\/details>/i);
      if (memMatch) {
        for (const rawL of memMatch[1].split(/\r?\n/)) {
          const l = rawL.trim();
          if (!l.startsWith('|')) continue;
          const cols = l.split('|').map(s => s.trim()).filter((_, i, a) => i > 0 && i < a.length - 1);
          if (cols.length < 4) continue;
          const id = cols[0];
          if (!/^(?:PIN|ERA|LTM)-\d+$/i.test(id)) continue;
          const date = cols[1];
          const place = cols[2];
          const summary = cols[3].replace(/⚓/g, '').trim();
          if (!summary || summary === '暂无') continue;
          const existIdx = db.chronicle.findIndex(c => c.id === id);
          const item = { id, date, place, summary, floor };
          if (existIdx >= 0) db.chronicle[existIdx] = item;
          else db.chronicle.push(item);
        }
      }
    }
  }

  function dedupeEquipTable(mapObj, isMil) {
    const normEq = s => String(s || '')
      .replace(/[「」『』【】（）()\s·\-/]/g, '')
      .replace(/(?:其中|自有|原厂|军规|军用|民用|特种|高精|全自动|便携式|工业级|重型|轻型)/g, '')
      .replace(/英尺/g, '尺')
      .toUpperCase();

    const keys = Object.keys(mapObj);
    const removed = new Set();
    for (let i = 0; i < keys.length; i++) {
      const kA = keys[i];
      if (removed.has(kA) || !mapObj[kA]) continue;
      for (let j = i + 1; j < keys.length; j++) {
        const kB = keys[j];
        if (removed.has(kB) || !mapObj[kB]) continue;
        const a = mapObj[kA], b = mapObj[kB];
        const nA = parseCountNum(a.count), nB = parseCountNum(b.count);
        const sA = normEq(kA), sB = normEq(kB);
        if (!sA || !sB) continue;

        const sigA = extractModelSignature(kA), sigB = extractModelSignature(kB);
        const sameSig = Boolean(sigA && sigB && sigA === sigB);
        const [sh, lg] = sA.length <= sB.length ? [sA, sB] : [sB, sA];

        // Protect distinct tactical modifications with contrasting qualifiers (e.g. 消音 vs standard)
        const modConflict = (kA.includes('消音') !== kB.includes('消音')) || (kA.includes('一号') && kB.includes('二号')) || (kA.includes('二号') && kB.includes('一号'));
        if (modConflict) continue;

        let isDup = false;
        if (sameSig && (nA === nB || sh.length >= 4)) {
          isDup = true;
        } else if (nA !== null && nA === nB && sh.length >= 2) {
          if (lg.includes(sh)) {
            isDup = true;
          } else if (sh.length >= 4 && charBagContainment(sh, lg) >= 0.80) {
            let bg = 0;
            for (let t = 0; t < sh.length - 1; t++) if (lg.includes(sh.slice(t, t + 2))) bg++;
            if (bg >= 1) isDup = true;
          }
        }

        if (isDup) {
          // Keep the more descriptive canonical model name (prefer non-blueprint physical unit if evolved)
          const aIsBp = /图纸|蓝图/.test(kA), bIsBp = /图纸|蓝图/.test(kB);
          let keepK = kA, dropK = kB;
          if (aIsBp && !bIsBp) { keepK = kB; dropK = kA; }
          else if (!aIsBp && bIsBp) { keepK = kA; dropK = kB; }
          else if (kB.length > kA.length && kB.length <= 32) { keepK = kB; dropK = kA; }

          const keep = mapObj[keepK], drop = mapObj[dropK];
          if ((drop.updatedFloor || 0) > (keep.updatedFloor || 0)) {
            keep.count = drop.count || keep.count;
            keep.updatedFloor = drop.updatedFloor;
            if (drop.location && !/战略储备/.test(drop.location)) keep.location = drop.location;
          }
          if (isMil) keep.loadout = keep.loadout || drop.loadout;
          else keep.spec = keep.spec || drop.spec;
          delete mapObj[dropK];
          removed.add(dropK);
          if (dropK === kA) break;
        }
      }
    }
  }

  function finalizeDbAfterScan(db) {
    const latestFl = db.lastFloor || 0;

    // 0. Fill missing NPC heritage via phonology fallback ONLY after all explicit textual tags across all floors have been scanned!
    for (const n of Object.values(db.npcs)) {
      if (!n.heritage) {
        n.heritage = inferFallbackHeritageByName(n.name, `${n.look || ''} ${n.role || ''} ${n.org || ''} ${n.location || ''}`);
      }
    }

    // 1. Deduplicate equipment tables (collapses legacy abbreviation ghosts while preserving distinct variants)
    dedupeEquipTable(db.equips_civ, false);
    dedupeEquipTable(db.equips_mil, true);
    // Cross-remove civilian item ONLY if the hull/platform itself (not a sub-weapon turret) was promoted into equips_mil
    for (const ck of Object.keys(db.equips_civ)) {
      const simM = findSimilarKey(db.equips_mil, ck, true);
      const isSubWeapon = simM && /(?:舰炮|机炮|遥控.*站|武器站|炮塔|导弹架|火箭巢|舱门机枪|托盘)/.test(simM);
      if (simM && !isSubWeapon && (ck.includes('消音') === simM.includes('消音'))) {
        if (!db.equips_mil[simM].originCiv) db.equips_mil[simM].originCiv = ck;
        delete db.equips_civ[ck];
      }
    }

    // 2. Reconcile TEAM_CIV: retire early auto-inferred "专业班组" stubs superseded by newer teams & sync leader live location!
    const ownedStems = extractOwnedBaseStems(db);
    const controlledNodeStems = Object.values(db.nodes || {})
      .filter(nd => /已清空|受控/.test(nd.status || ''))
      .map(nd => nd.name.slice(0, 4));
    const activeMapStems = [...new Set([...ownedStems, ...controlledNodeStems])];

    const civEntries = Object.entries(db.teams_civ);
    for (const [tk, team] of civEntries) {
      if (!db.teams_civ[tk]) continue;
      const tDom = getDomainTags(tk + ' ' + (team.duty || ''));
      const tStem = stripGenericTeamAffixes(tk);
      for (const [ok, other] of civEntries) {
        if (tk === ok || !db.teams_civ[ok]) continue;
        if ((other.updatedFloor || 0) <= (team.updatedFloor || 0) + 40) continue;
        if (team.count !== '专业班组') continue;
        const oDom = getDomainTags(ok + ' ' + (other.duty || ''));
        const sharedDom = [...tDom].some(d => oDom.has(d));
        const oStem = stripGenericTeamAffixes(ok);
        const sameLeaderAndDom = team.leader && team.leader === other.leader && sharedDom;
        const sameDeptStem = tStem.length >= 4 && oStem.length >= 4 && (
          oStem.includes(tStem.slice(-4)) || tStem.includes(oStem.slice(-4)) ||
          oStem.includes(tStem.slice(0, 4)) || tStem.includes(oStem.slice(0, 4))
        );
        if (sameLeaderAndDom || sameDeptStem) {
          delete db.teams_civ[tk];
          break;
        }
      }
      if (!db.teams_civ[tk]) continue;

      const leaderName = canonicalNpcName(String(team.leader || '').split(/[/／(（]/)[0]);
      const leaderNpc = leaderName ? db.npcs[leaderName] : null;
      if (leaderNpc && (leaderNpc.updatedFloor || 0) > (team.updatedFloor || 0)) {
        const cleanNpcLoc = String(leaderNpc.location || '').split(/[（(]/)[0].trim();
        const npcOnActiveSite = cleanNpcLoc && activeMapStems.some(st => st.length >= 2 && cleanNpcLoc.includes(st));
        const teamOnActiveSite = team.location && activeMapStems.some(st => st.length >= 2 && String(team.location).includes(st));
        const teamLocStale = /(?:递件中|待办|签证|在途|尚不知外情)/.test(`${team.location || ''} ${team.state || ''}`) ||
          (db._postOutbreakFloor >= 0 && latestFl > db._postOutbreakFloor + 10 && !teamOnActiveSite);
        if (npcOnActiveSite && teamLocStale) {
          team.location = cleanNpcLoc;
          team.state = '在岗运行';
        } else if (/尚不知外情/.test(team.location || '') && db._postOutbreakFloor >= 0 && latestFl > db._postOutbreakFloor + 10) {
          team.location = String(team.location || '').replace(/[（(]尚不知外情[）)]/g, '').trim();
        }
      }
      if (/^小镇/.test(tk) && db._postOutbreakFloor >= 0 && latestFl > db._postOutbreakFloor + 10) {
        const teamOnActiveSite = team.location && activeMapStems.some(st => st.length >= 2 && String(team.location).includes(st));
        if (!teamOnActiveSite) {
          const hitTownSite = Object.values(db.sites).find(s => s.stage === 'built' && /小镇/.test(s.zoneName));
          if (hitTownSite) {
            team.location = `${hitTownSite.siteName.split(/[＋+]/)[0].trim()}·民用小镇街区`;
            team.duty = String(team.duty || '').replace(/拟任/g, '主理');
          }
        }
      }
    }

    // 3. Reconcile SITE WIPs: retire completed transient/commissioned WIPs & reclassify static defense plans
    const builtBlob = [
      ...Object.values(db.sites).filter(s => s.stage === 'built').map(s => `${s.zoneName} ${s.detail}`),
      ...db.chronicle.slice(-12).map(c => c.summary)
    ].join('\n');
    const milTeamBlob = Object.values(db.teams_mil).map(m => `${m.name} ${m.strength} ${m.readiness}`).join('\n');

    for (const [sk, srec] of Object.entries(db.sites)) {
      if (srec.stage !== 'wip') continue;
      const age = latestFl - (srec.updatedFloor || 0);
      if (age >= 4 && /建设$/.test(srec.zoneName)) {
        const stem = srec.zoneName.replace(/建设$/, '');
        const hasNewerSpecificWip = Object.values(db.sites).some(o => o !== srec && o.stage === 'wip' && (o.updatedFloor || 0) > (srec.updatedFloor || 0) && `${o.siteName} ${o.zoneName}`.includes(stem));
        if (hasNewerSpecificWip) {
          delete db.sites[sk];
          continue;
        }
      }
      if (age >= 10) {
        // One-day transient transport notes from >=10 floors ago
        if (/^(?:暂转维持|明日按期|明早按期)/.test(srec.detail || '')) {
          delete db.sites[sk];
          continue;
        }
        // Static finalized defense doctrine / contingency plan -> move to built doctrine
        if (/(?:防御预案|作战预案|应急预案)[》」]?$/.test(srec.zoneName)) {
          srec.stage = 'built';
          srec.baseSpec = srec.detail;
          srec.liveNote = '';
          continue;
        }
        // Militia/unit training WIP whose unit is now an active full-strength TEAM_MIL updated more recently
        const coreUnitM = srec.zoneName.match(/([\u4e00-\u9fa5]{3,10}(?:骑马哨口民兵|民兵|特遣营|防卫营))/);
        if (coreUnitM && milTeamBlob.includes(coreUnitM[1])) {
          const hitMil = Object.values(db.teams_mil).find(m => m.name.includes(coreUnitM[1]));
          if (hitMil && (hitMil.updatedFloor || 0) > (srec.updatedFloor || 0) + 5) {
            delete db.sites[sk];
            continue;
          }
        }
        // Facility sub-WIP whose named facility is explicitly marked opened/completed in newer built sites or chronicle
        const facM = srec.zoneName.match(/([\u4e00-\u9fa5]{3,8}(?:交易所|板房|住房|木屋|铁轨|方舱))/);
        if (facM && new RegExp(facM[1] + '[^。\\n]{0,24}(?:正式开市|正式挂牌|已开市|全面完工|全部完工|贯通投运)').test(builtBlob)) {
          delete db.sites[sk];
          continue;
        }
      }
    }

    // 4. Reconcile NODES: remove home-base overlaps, merge superseded staging nodes, and clean stale "今日/明晨" prefixes
    for (const [k, nd] of Object.entries(db.nodes)) {
      if (isOwnedHomeBaseNode(db, k, k, nd.vector)) {
        delete db.nodes[k];
        continue;
      }
      if (db._postOutbreakFloor >= 0 && nd.era === 'pre' && (nd.updatedFloor || 0) < db._postOutbreakFloor - 10) {
        delete db.nodes[k];
        continue;
      }
      const age = latestFl - (nd.updatedFloor || 0);
      if (age >= 12) {
        if (/前沿/.test(k) && k.length >= 4 && Object.keys(db.nodes).some(ok => ok !== k && ok.startsWith(k.slice(0, 2)) && (db.nodes[ok].updatedFloor || 0) > (nd.updatedFloor || 0))) {
          delete db.nodes[k];
          continue;
        }
        if (/并编意向备忘录/.test(nd.status || '') && Object.values(db.teams_mil).some(m => (m.updatedFloor || 0) > (nd.updatedFloor || 0) + 8 && /(?:特遣|防卫营|步兵)/.test(m.name))) {
          nd.status = '驻军与物资已完成整编撤离·旧营转空置外围节点';
        } else if (/(?:今日|今晨|今晚|明晨\d{1,2}:\d{2}|明日|明早)/.test(nd.status || '')) {
          nd.status = String(nd.status || '')
            .replace(/今日/g, '前期')
            .replace(/，?明晨\d{1,2}:\d{2}[^。；|｜]*/g, '（前期推进完毕）');
        }
      }
    }
    if (db._hasStarkTech && !db.ai_core) {
      const inferredAi = extractCustomAiFromBuiltHardware(db);
      if (inferredAi) db.ai_core = inferredAi;
    }
    return db;
  }

  function cloneDbDeep(db) {
    return JSON.parse(JSON.stringify(db));
  }

  function scanRawDbRange(rawDb, chatArr, startIdx) {
    if (!Array.isArray(chatArr)) return rawDb;
    for (let i = Math.max(0, startIdx); i < chatArr.length; i++) {
      const msg = chatArr[i];
      if (!msg) continue;
      if (msg.is_user) {
        // Inspect submitted player Survival Dossier (never Floor 0 opener wizard HTML!) for Stark tech selection
        if (i >= 1 && i <= 2 && /(?:【能力、天赋与系统】[\s\S]*(?:斯塔克|漫威尖端工程智慧)|斯塔克[·･]?漫威尖端工程智慧)/i.test(msg.mes || '')) {
          rawDb._hasStarkTech = true;
        }
        continue;
      }
      scanLegacyFloor(rawDb, msg.mes || '', i);
      rawDb.lastFloor = i;
    }
    return rawDb;
  }

  function rebuildDbFromChat(chatArr) {
    const rawDb = scanRawDbRange(createEmptyDb(), chatArr, 0);
    return finalizeDbAfterScan(rawDb);
  }

  // =========================================================================
  // Multi-Card Action Expansion ("1 3 4" / "2, 6") + L1/L2 Hybrid Retrieval
  // =========================================================================
  function parseActionCardSelection(userText, prevAiMes) {
    const t = String(userText || '').trim();
    if (!t || !prevAiMes) return { resolvedQuery: t, expandedCardsOnly: '', selectedNums: [] };
    const headCheck = t.match(/^(?:选|选择|执行)?\s*([1-6])(?=$|[\s,，、/+]|[（(\[【.。!！:：])/);
    if (!headCheck) return { resolvedQuery: t, expandedCardsOnly: '', selectedNums: [] };

    let idx = 0;
    const prefixM = t.match(/^(?:选|选择|执行)\s*/);
    if (prefixM) idx = prefixM[0].length;

    const nums = [];
    const inlineNotes = [];
    while (idx < t.length) {
      const rest = t.slice(idx);
      const sepM = rest.match(/^[\s,，、/+]+/);
      if (sepM) { idx += sepM[0].length; continue; }
      const numM = rest.match(/^([1-6])(?=$|[\s,，、/+]|[（(\[【.。!！:：])/);
      if (numM) {
        if (!nums.includes(numM[1])) nums.push(numM[1]);
        idx += numM[1].length;
        continue;
      }
      const parenM = rest.match(/^(?:（[^）]*）|\([^)]*\)|\[[^\]]*\]|【[^】]*】)/);
      if (parenM) {
        inlineNotes.push(parenM[0]);
        idx += parenM[0].length;
        continue;
      }
      break;
    }

    const tailRest = t.slice(idx).replace(/^[\s.。、,，!！:：]+/, '').trim();
    const expanded = [];
    for (const n of nums) {
      const reCard = new RegExp('```' + n + '\\s*([\\s\\S]*?)```');
      const found = String(prevAiMes).match(reCard);
      if (found && found[1].trim()) {
        expanded.push(`[执行行动${n}] ${found[1].trim()}`);
      }
    }
    if (!expanded.length) return { resolvedQuery: t, expandedCardsOnly: '', selectedNums: [] };
    const expandedCardsOnly = expanded.join(' ');
    const extraParts = [...inlineNotes, tailRest].filter(Boolean).join(' ').trim();
    return {
      resolvedQuery: `${expandedCardsOnly}${extraParts ? ' 玩家补充要求：' + extraParts : ''}`.trim(),
      expandedCardsOnly,
      selectedNums: nums
    };
  }

  function resolveUserQueryWithActionCard(userText, prevAiMes) {
    return parseActionCardSelection(userText, prevAiMes).resolvedQuery;
  }

  function detectNsfwIntent(resolvedQuery) {
    return NSFW_INTENT_RE.test(String(resolvedQuery || ''));
  }

  function getDomainTags(text) {
    const s = String(text || '');
    const tags = new Set();
    for (const d of DOMAIN_ONTOLOGY) {
      if (d.re.test(s)) tags.add(d.tag);
    }
    return tags;
  }

  function isDbEmpty(db) {
    return (
      Object.keys(db.npcs).length === 0 &&
      Object.keys(db.teams_civ).length === 0 &&
      Object.keys(db.teams_mil).length === 0 &&
      Object.keys(db.equips_civ).length === 0 &&
      Object.keys(db.equips_mil).length === 0 &&
      Object.keys(db.sites).length === 0 &&
      Object.keys(db.nodes || {}).length === 0 &&
      db.chronicle.length === 0
    );
  }

  function isDormantPreOutbreakContact(n, db) {
    if (db._postOutbreakFloor < 0 || (db.lastFloor || 0) < db._postOutbreakFloor + 15) return false;
    const rel = extractRelationNum(n.score);
    if (rel >= 35 || hasNsfwContent(n.nsfw)) return false;
    const ownedStems = extractOwnedBaseStems(db);
    const loc = String(n.location || '');
    if (loc && ownedStems.some(st => st.length >= 2 && loc.includes(st))) return false;
    return /(?:北美\/日本|香港|扬州|东京|米兰|商业洽购|大客户)/.test(`${loc} ${n.role || ''}`) && (n.updatedFloor || 0) <= db._postOutbreakFloor + 20;
  }

  // L1 Master Directory (Compact active roster + grouped dormant pre-outbreak contacts to save ~40% L1 tokens for L2!)
  function buildL1Index(db) {
    if (isDbEmpty(db)) return '';
    const out = ['[一、全局常驻总目录（L1 Macro Directory · 100%全量清册，严禁遗忘存在性、严禁篡改人物已锁定性别/年龄/人种或合并型号/团队）]'];

    const allActiveNpcs = Object.values(db.npcs).filter(n => !n.archived);
    if (allActiveNpcs.length) {
      const coreNpcs = [];
      const dormantNpcs = [];
      for (const n of allActiveNpcs) {
        if (isDormantPreOutbreakContact(n, db)) dormantNpcs.push(n);
        else coreNpcs.push(n);
      }
      const items = coreNpcs.map(n => {
        const cleanLoc = n.location ? '@' + n.location.split(/[（(]/)[0].trim().slice(0, 14) : '';
        const cleanScore = String(n.score || '').replace(/\([^)]*\)|（[^）]*）/g, '');
        const meta = [n.genderAge, n.heritage, n.tier, (n.role || '').slice(0, 16), cleanLoc, cleanScore].filter(Boolean).join('·');
        return `${n.name}(${meta || '在册'})`;
      });
      out.push(`• 在场及据点活跃名册(${coreNpcs.length}人)：${items.join('；')}`);
      if (dormantNpcs.length) {
        out.push(`• 灾前远方旧识/暂未通联备查(${dormantNpcs.length}人)：` + dormantNpcs.map(n => `${n.name}[${(n.role || '旧识').slice(0, 12)}]`).join('、'));
      }
    }

    const tCiv = Object.values(db.teams_civ);
    if (tCiv.length) {
      out.push(`• 民事团队(${tCiv.length}支)：` + tCiv.map(t => `${t.name}[${t.leader || '-'}·${t.count || '-'}·${t.state || '在岗'}]`).join('；'));
    }

    const tMil = Object.values(db.teams_mil);
    if (tMil.length) {
      out.push(`• 武装团队(${tMil.length}支)：` + tMil.map(t => `${t.name}[${t.commander || '-'}·${t.strength || '-'}·${t.deployment || '待命'}]`).join('；'));
    }

    const eCiv = Object.values(db.equips_civ);
    if (eCiv.length) {
      out.push(`• 民用设备(${eCiv.length}项)：` + eCiv.map(e => `${e.model}×${e.count}`).join('；'));
    }

    const eMil = Object.values(db.equips_mil);
    if (eMil.length) {
      out.push(`• 军用设备(${eMil.length}项)：` + eMil.map(e => `${e.model}×${e.count}${e.originCiv ? '[民改军]' : ''}`).join('；'));
    }

    const sites = Object.values(db.sites);
    if (sites.length) {
      const builtZones = sites.filter(s => s.stage === 'built').map(s => `${s.siteName}::${s.zoneName}`);
      const wipZones = sites.filter(s => s.stage === 'wip').map(s => `${s.zoneName}(进行中)`);
      if (builtZones.length) out.push(`• 已落成空间(${builtZones.length}处)：${builtZones.join('；')}`);
      if (wipZones.length) out.push(`• 进行中队列(${wipZones.length}项·未交付严禁提前写入已落成实景)：${wipZones.join('；')}`);
    }

    const nodes = Object.values(db.nodes || {});
    if (nodes.length) {
      const sortedNodes = [...nodes].sort((a, b) => classifyNodePriority(a).rank - classifyNodePriority(b).rank);
      out.push(`• 已探明周边环境与外部节点(${nodes.length}处)：` + sortedNodes.map(n => `${n.name}[${n.vector || '-'}·${n.status || '已探明'}]`).join('；'));
    }

    if (db.chronicle.length) {
      const recentChron = db.chronicle.slice(-8).map(c => `[${c.id} ${c.date}] ${c.summary.slice(0, 56)}`);
      out.push(`• 关键编年脉络(共${db.chronicle.length}条)：${recentChron.join(' ｜ ')}`);
    }

    return out.join('\n');
  }

  function scoreRecord(recText, keyTokens, primaryQuery, contextQuery, qDomains) {
    let score = 0;
    const hay = String(recText || '');
    for (const kt of keyTokens) {
      if (!kt || kt.length < 2) continue;
      if (primaryQuery.includes(kt)) score += 30;
      else if (contextQuery.includes(kt)) score += 12;
    }
    const rDomains = getDomainTags(hay);
    for (const tag of qDomains) {
      if (rDomains.has(tag)) score += 10;
    }
    const cleanQ = primaryQuery.replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '');
    for (let i = 0; i < cleanQ.length - 1 && i < 80; i++) {
      const bg = cleanQ.slice(i, i + 2);
      if (bg.length === 2 && hay.includes(bg)) score += 1.5;
    }
    return score;
  }

  function retrieveAndAssemblePrompt(db, opts = {}) {
    if (isDbEmpty(db)) return buildStarkAiPromptSection(db).trim();
    const prevAiMes = opts.prevAiMes || '';
    const recentContext = opts.recentContext || prevAiMes.slice(0, 2500);
    const parsedSel = parseActionCardSelection(opts.userQuery || '', prevAiMes);
    const resolvedQuery = parsedSel.resolvedQuery;
    const nsfwOpen = detectNsfwIntent(resolvedQuery);
    const qDomains = getDomainTags(resolvedQuery + '\n' + recentContext.slice(-800));

    const l1 = buildL1Index(db);

    const fmtNpc = (n) => {
      const speechGuide = buildNpcSpeechGuide(n);
      let line = `  - [人物] ${n.name}｜${n.genderAge || '-'}｜人种/文化:${n.heritage || '依姓名与出身自然推演'}｜${n.role || '-'}｜所属:${n.org || '-'}｜${n.score || '-'}｜战力:${n.tier || 'E'}｜位置:${n.location || '-'}`;
      if (n.look) line += `\n    公开外貌：${n.look}`;
      if (n.personality) line += `\n    性格底色：${n.personality}`;
      if (speechGuide) {
        line += `\n    语态微调参考（八分平实克制＋二分语感微差·严守场合庄重度与身份修养·句式自然完整不碎切电报短句）：${speechGuide}`;
      }
      if (n.note) line += `\n    最新近况：${n.note}`;
      else if (!n.personality && n.trait) line += `\n    性格与近况：${n.trait}`;
      if (nsfwOpen && hasNsfwContent(n.nsfw)) {
        const ns = n.nsfw;
        const pLines = [];
        for (const p of NSFW_PART_SCHEMA) {
          if (ns.parts && ns.parts[p.key]) pLines.push(`      · ${p.label}：${ns.parts[p.key]}`);
        }
        if (ns.anatomy) pLines.push(`      · 补充生理特征：${ns.anatomy}`);
        pLines.push(`      · 亲密进展与名分锁：${ns.stage || '依当前关系推进(未亲口确立名分禁封伴侣)'}`);
        if (ns.traits) pLines.push(`      · 敏感带与体位癖好：${ns.traits}`);
        line += `\n    [私密各部位精细档案·本轮露骨特写门禁已解锁·必须直白写透性器官交合、体液声响与射精/内射溢出细节，严禁擦边概括或快进到次日清晨！]\n${pLines.join('\n')}`;
      } else if (nsfwOpen && /^女/.test(n.genderAge || '')) {
        line += `\n    [首次/待补全私密微距指令：若本轮实际与该角色发生亲密互动，须严格贴合其现场衣着、关系进展与性格文化底色，直白具象写透 7 大部位感官细节并在 apoc-delta 用 9 槽 NSFW | NPC 完整建库，严禁拉灯概括或擅自快进到次日清晨！]`;
      }
      return line;
    };
    const fmtTeamCiv = (t) => `  - [民事团队] ${t.name}（${t.category}）｜负责人:${t.leader || '-'}｜编制:${t.count || '-'}｜驻地:${t.location || '-'}｜职能:${t.duty || '-'}｜状态:${t.state || '在岗'}`;
    const fmtTeamMil = (t) => `  - [武装团队] ${t.name}（${t.branch}）｜主官:${t.commander || '-'}｜兵力:${t.strength || '-'}｜驻防/任务:${t.deployment || '-'}｜配属重装:${t.gear || '-'}｜状态:${t.readiness || '战备'}`;
    const fmtEqCiv = (e) => `  - [民用设备] ${e.model} × ${e.count}（${e.category}）｜规格:${e.spec || '标准在役'}｜位置:${e.location || '-'}`;
    const fmtEqMil = (e) => `  - [军用设备] ${e.model} × ${e.count}（${e.category}${e.originCiv ? '·原民改军' : ''}）｜挂载/参数:${e.loadout || '制式列装'}｜部署:${e.location || '-'}`;
    const fmtSite = (s) => `  - [${s.stage === 'wip' ? '在建/在途队列(禁作已落成实景)' : '已落成空间实景'}] ${s.siteName} · ${s.zoneName}：${s.detail}`;
    const fmtNode = (n) => `  - [周边已探明节点] ${n.name}（方位距离：${n.vector || '-'}）｜威胁/人口：${n.threat || '-'}｜设施与资源：${n.assets || '-'}｜当前状态：${n.status || '已探明'}`;
    const fmtChron = (c) => `  - [历史纪事 ${c.id}] ${c.date}（${c.place}）：${c.summary}`;

    const npcList = Object.values(db.npcs).filter(n => !n.archived).map(n => {
      const aliases = [n.name, ...n.name.split('·')].filter(x => x && x.length >= 2);
      let sc = scoreRecord(`${n.name} ${n.heritage || ''} ${n.role} ${n.org} ${n.location} ${n.personality || ''} ${n.note || ''}`, aliases, resolvedQuery, recentContext, qDomains);
      if (nsfwOpen && /^女/.test(n.genderAge || '') && (n.nsfw || /[789]\d|100/.test(n.score || ''))) sc += 18;
      return { item: n, score: sc + (n.updatedFloor || 0) * 0.02 };
    });

    const teamCivList = Object.values(db.teams_civ).map(t => ({
      item: t,
      score: scoreRecord(`${t.name} ${t.category} ${t.leader} ${t.location} ${t.duty}`, [t.name, t.leader], resolvedQuery, recentContext, qDomains)
    }));

    const teamMilList = Object.values(db.teams_mil).map(t => ({
      item: t,
      score: scoreRecord(`${t.name} ${t.branch} ${t.commander} ${t.deployment} ${t.gear}`, [t.name, t.commander], resolvedQuery, recentContext, qDomains)
    }));

    const topTeamLeaders = new Set([
      ...teamCivList.filter(x => x.score >= 12).map(x => x.item.leader),
      ...teamMilList.filter(x => x.score >= 12).map(x => x.item.commander)
    ].filter(Boolean));
    for (const entry of npcList) {
      if (topTeamLeaders.has(entry.item.name)) entry.score += 20;
    }

    const equipCivList = Object.values(db.equips_civ).map(e => ({
      item: e,
      score: scoreRecord(`${e.model} ${e.category} ${e.spec} ${e.location}`, [e.model], resolvedQuery, recentContext, qDomains)
    }));

    const equipMilList = Object.values(db.equips_mil).map(e => ({
      item: e,
      score: scoreRecord(`${e.model} ${e.category} ${e.loadout} ${e.location}`, [e.model], resolvedQuery, recentContext, qDomains)
    }));

    const siteList = Object.values(db.sites).map(s => {
      let sc = scoreRecord(`${s.siteName} ${s.zoneName} ${s.detail}`, [s.siteName, s.zoneName], resolvedQuery, recentContext, qDomains);
      if (s.stage === 'wip') sc += 16;
      return { item: s, score: sc };
    });

    const nodeList = Object.values(db.nodes || {}).map(n => {
      let sc = scoreRecord(`${n.name} ${n.vector} ${n.threat} ${n.assets} ${n.status}`, [n.name], resolvedQuery, recentContext, qDomains);
      const pr = classifyNodePriority(n).rank;
      if (pr <= 2) sc += 14;
      return { item: n, score: sc };
    });

    const chronList = db.chronicle.map(c => ({
      item: c,
      score: scoreRecord(`${c.date} ${c.place} ${c.summary}`, [c.place, c.id], resolvedQuery, recentContext, qDomains)
    }));

    const sortDesc = arr => arr.sort((a, b) => b.score - a.score);
    sortDesc(npcList); sortDesc(teamCivList); sortDesc(teamMilList);
    sortDesc(equipCivList); sortDesc(equipMilList); sortDesc(siteList); sortDesc(nodeList); sortDesc(chronList);

    const MAX_CHARS = opts.maxChars || 26000;
    const l2Sections = [];
    let usedChars = l1.length + 300;

    const pickWithinBudget = (scoredArr, maxItems, minScore, formatter) => {
      const lines = [];
      for (let i = 0; i < scoredArr.length && lines.length < maxItems; i++) {
        if (i >= 3 && scoredArr[i].score < minScore) break;
        const formatted = formatter(scoredArr[i].item);
        if (usedChars + formatted.length > MAX_CHARS) continue;
        lines.push(formatted);
        usedChars += formatted.length + 1;
      }
      return lines;
    };

    const totalEntities = npcList.length + teamCivList.length + teamMilList.length + equipCivList.length + equipMilList.length + siteList.length;
    const minSc = totalEntities <= 35 ? 0 : 4;

    const pickedSites = pickWithinBudget(siteList, 12, minSc, fmtSite);
    if (pickedSites.length) l2Sections.push(`▸ 相关落脚空间与进行中队列详档：\n${pickedSites.join('\n')}`);

    const pickedNodes = pickWithinBudget(nodeList, 8, minSc, fmtNode);
    if (pickedNodes.length) l2Sections.push(`▸ 已探明周边环境与外部战略节点详档：\n${pickedNodes.join('\n')}`);

    const pickedNpcs = pickWithinBudget(npcList, 16, minSc, fmtNpc);
    if (pickedNpcs.length) l2Sections.push(`▸ 本轮关联人物完整详档（一人一档·对白与内心须严格对齐各角色[人种/文化＋性格底色＋专属语态微调]）：\n${pickedNpcs.join('\n')}`);

    const pickedTeamMil = pickWithinBudget(teamMilList, 10, minSc, fmtTeamMil);
    const pickedTeamCiv = pickWithinBudget(teamCivList, 12, minSc, fmtTeamCiv);
    if (pickedTeamCiv.length || pickedTeamMil.length) {
      l2Sections.push(`▸ 本轮关联民事与武装团队编制详档：\n${[...pickedTeamMil, ...pickedTeamCiv].join('\n')}`);
    }

    const pickedEqMil = pickWithinBudget(equipMilList, 18, minSc, fmtEqMil);
    const pickedEqCiv = pickWithinBudget(equipCivList, 14, minSc, fmtEqCiv);
    if (pickedEqMil.length || pickedEqCiv.length) {
      l2Sections.push(`▸ 本轮关联军用与民用设备精确型号详档：\n${[...pickedEqMil, ...pickedEqCiv].join('\n')}`);
    }

    const pickedChron = pickWithinBudget(chronList, 5, 8, fmtChron);
    if (pickedChron.length) l2Sections.push(`▸ 关联历史编年因果：\n${pickedChron.join('\n')}`);

    const selNums = parsedSel.selectedNums || [];
    let nsfwHiddenLinkage = '';
    if (selNums.includes('6')) {
      nsfwHiddenLinkage = '\n  ▸ 【6号卡“外敛内狂”联动已激活】：上一轮6号卡面虽做了简练含蓄处理，但玩家现已点选执行！本轮正文严禁延续卡面的含蓄拉灯，须依模块 I 直白具象写透完整深度亲密互动（2600~3800字）：严格贴合在场角色真实衣着场景、关系名分阶段及各自[人种文化×性格底色]的自然床笫反应与私语反差，禁止强套千人一面的刻板套话，且除非玩家明令睡到天亮，否则严禁擅自快进到次日清晨谈公务！';
    } else if (selNums.includes('5')) {
      nsfwHiddenLinkage = '\n  ▸ 【5号卡“外敛内狂”联动已激活】：上一轮5号卡面虽做了简练含蓄处理，但玩家现已点选执行！本轮正文须撕开含蓄留白，依模块 I 直白具象展开贴合当前关系与性格语态的近身暧昧试探、衣着半褪前戏与亲密侍奉（2400~3200字），严禁敷衍写成普通喝茶谈公事！';
    }
    const actionAnchor = parsedSel.expandedCardsOnly
      ? `[零、本轮玩家快捷点选行动卡精确指令（须完整串联落地执行）]：${resolvedQuery}${nsfwHiddenLinkage}\n`
      : '';
    const starkAiSection = buildStarkAiPromptSection(db);
    return [
      actionAnchor,
      '【档案总库 · 本轮自动检索与现场拼装上下文（系统实时生成 · 严禁在回复中全量复抄旧账，仅在末尾 SYNC 块输出本轮新增/变更增量）】',
      l1,
      l2Sections.length ? `\n[二、本轮高相关调出详档（L2 Retrieved Full Dossiers · 已激活人种×性格一人一腔调微调锚点${nsfwOpen ? ' ＋ 高密度直白露骨NSFW特写锚点[禁擦边禁跨夜快进]' : ' · 日常正剧态已隔离私密栏'}）]\n` + l2Sections.join('\n\n') : '',
      starkAiSection
    ].filter(Boolean).join('\n');
  }

  function extractCustomAiFromBuiltHardware(db) {
    if (!db || !db._hasStarkTech) return null;
    const GENERIC_HW_WORDS_RE = /^(?:初代|二代|三代|四代|新一代|自研|离线|战术|军工|军规|商用|工业级|高密|便携|量子|光学|异构|刀片|超算|服务器|主机|集群|阵列|核心|中枢|智能|人工智能|独立|本地|主楼|副楼|地下|车库|机房|B\d)+$/i;
    const STRIP_HW_PREFIX_RE = /^(?:初代|二代|三代|四代|新一代|自研|离线|战术|军工|军规|商用|工业级|高密|便携|量子|光学|本地|独立)+/;
    const AI_CLUSTER_RE = /(?:(?:AI|人工智能|智能中枢|智能副脑|战术副脑|智脑)[^，,。；;\n]{0,14}(?:异构|刀片|超算|服务器|主机|集群|阵列|主脑|核心|算力)|(?:异构|刀片|超算|服务器)[^，,。；;\n]{0,12}(?:AI|人工智能|智能中枢|智能副脑|智脑))/i;
    const UNBUILT_RE = /(?:在建|筹建|待造|未建|规划中|采购中|编译中|^0(?:台|套)?$)/;

    const candidates = [];
    for (const e of [...Object.values(db.equips_mil || {}), ...Object.values(db.equips_civ || {})]) {
      const model = String(e.model || '');
      const desc = String(e.loadout || e.spec || '');
      if (/图纸|蓝图/.test(model) || UNBUILT_RE.test(`${e.count || ''} ${e.location || ''}`)) continue;
      if (AI_CLUSTER_RE.test(`${model} ${desc}`)) {
        candidates.push({ title: model, detail: desc, loc: e.location || '', floor: e.updatedFloor || 0 });
      }
    }
    for (const s of Object.values(db.sites || {})) {
      if (s.stage !== 'built') continue;
      const blob = `${s.zoneName || ''} ${s.baseSpec || ''}`;
      if (AI_CLUSTER_RE.test(blob)) {
        const clause = (blob.match(/[^。；;\n]*(?:AI|人工智能|智能中枢|智脑)[^。；;\n]*/i) || [s.zoneName])[0];
        candidates.push({ title: clause, detail: s.liveNote || '', loc: `${s.siteName}·${s.zoneName}`, floor: s.updatedFloor || 0 });
      }
    }
    if (!candidates.length) return null;
    candidates.sort((a, b) => a.floor - b.floor);
    const hit = candidates[candidates.length - 1];
    const firstHit = candidates[0];

    const extractNameFromText = (txt) => {
      const s = String(txt || '');
      const namedCallM = s.match(/(?:命名为|定名为|代号为?|取名为?)\s*[「『“"【]?([\u4e00-\u9fa5A-Za-z0-9·.-]{2,12})[」』”"】]?/);
      if (namedCallM && !GENERIC_HW_WORDS_RE.test(namedCallM[1])) return namedCallM[1];

      const quotedNearAi = s.match(/[「『“"【]([\u4e00-\u9fa5A-Za-z0-9·.-]{2,12})[」』”"】]\s*(?:离线)?(?:AI|人工智能|智能中枢|智能副脑|智脑)/i) ||
        s.match(/(?:AI|人工智能|智能中枢|智能副脑|智脑)(?:主机|中枢|核心|系统)?\s*[「『“"【]([\u4e00-\u9fa5A-Za-z0-9·.-]{2,12})[」』”"】]/i);
      if (quotedNearAi && !GENERIC_HW_WORDS_RE.test(quotedNearAi[1])) return quotedNearAi[1];

      const prefixM = s.match(/([\u4e00-\u9fa5A-Za-z0-9·.-]{2,14})\s*(?:AI|人工智能|智能中枢|智能副脑|智脑)(?:异构|刀片|超算|服务器|主机|集群|阵列|主脑|核心|中枢)/i);
      if (prefixM) {
        const cleaned = prefixM[1].replace(STRIP_HW_PREFIX_RE, '').trim();
        if (cleaned.length >= 2 && !GENERIC_HW_WORDS_RE.test(cleaned)) return cleaned;
      }
      return '';
    };

    let aiName = '';
    for (const c of candidates) {
      const n = extractNameFromText(c.title) || extractNameFromText(c.detail);
      if (n) aiName = n;
    }

    return {
      online: true,
      name: aiName || '离线AI中枢',
      hardware: hit.title,
      network: hit.loc || firstHit.loc || '主据点加密内网与主角私密终端',
      persona: '冷静克制、重实测数据的工程智脑语调',
      task: '跨据点日常遥测巡检、工程方案可行性量化矫正与黑科技图纸脱敏编译',
      calibration: '',
      updatedFloor: hit.floor
    };
  }

  function buildStarkAiPromptSection(db) {
    if (!db || !db._hasStarkTech) return '';
    if (!db.ai_core || !db.ai_core.online) {
      return '\n[三、斯塔克离线AI中枢未建成门禁（当前严禁提前输出 apoc-aicore 面板！）]\n  - 主角拥有斯塔克工程体系，但目前尚未完成离线AI服务器硬件组装与通电上线（若尚在在建进度WIP中亦算未建成）。一旦后续剧情中主角备齐服务器硬件、完成内核编译并正式上线自研AI（名称与语调人设100%遵照玩家自定义；仅当玩家未起名时按该科技树惯例命名），请于当轮 apoc-delta 输出：UPSERT | AI_CORE | <AI名称> | <硬件集群与算力层级> | <并网范围与保密权限> | <语调人设> | <初始后台任务>，即可正式解锁AI巡检与方案矫正系统。';
    }
    const ai = db.ai_core;
    const aiName = ai.name || '离线AI中枢';
    return `\n[三、自研离线AI中枢「${aiName}」日常巡检与方案矫正协议（双门禁已激活）]
  - 在线档案：名称=${aiName}｜当前算力硬件=${ai.hardware || '离线异构主机集群'}｜并网与权限=${ai.network || '加密专网与私密终端'}｜语调人设=${ai.persona || '冷静克制、重实测数据的工程智脑语调'}｜持续课题=${ai.task || '日常遥测与方案矫正'}${ai.calibration ? `｜上轮矫正记录=${ai.calibration}` : ''}
  - 核心职责（拒绝挂名跑龙套，承担全局工程副脑与方案矫正器作用）：
    1. 【玩家方案可行性验算与自动矫正】：每当玩家提出新工程建设、装备研制、产线扩张、兵力整编或航线贸易设想时，「${aiName}」须对照八表真实底账（电力/储能余量、机床精度、矿煤/燃油/备件库存、人力排班、高纬气象窗口）进行量化可行性推演——冷静客观指出原设想中的物理短板、耗材瓶颈或工期冲突（绝不带人类下属情绪，亦非杠精泼冷水），直接给出矫正后的最优分期参数、省油/降耗工艺补丁或替代路线，并负责将高阶黑科技图纸脱敏降维为普通工程师可施工的现代合规图册。
    2. 【日常全局遥测与隐性隐患纠偏】：每轮自动扫描并网据点的电网负载、WIP在建进度偏差、易被忽略的消耗品水位（备胎磨损/越冬燃油日耗/弹药/医疗试纸/隔离倒计时）及异常无线电信号；日常小参数偏差由「${aiName}」后台自动微调抚平，逼近安全阈值时提前向主角预警。
    3. 【算力硬件边界与对外保密防火墙】：算力覆盖范围严格受当前服务器硬件、供电散热与通讯链路约束（后续若升级超算机房/供电/链路，在 apoc-delta 输出 UPSERT | AI_CORE | ${aiName} | 新硬件层级 | 新并网范围 | 语调人设 | 新后台课题 永久升阶）；有不知情外人或普通官员在场时严禁公放发声（仅经主角加密耳机/私密终端单向汇报，对外一律冠名“工程计算中心/离线辅助软件”）。
  - 专属折叠栏输出（每轮紧接 <details class="apoc-self"> 之后输出，默认折叠不加 open）：
    <details class="apoc-aicore">
    <summary>${aiName} · 日常巡检与方案矫正</summary>

    - **算力与并网负载**：<当前硬件集群、功耗散热与已并网节点>
    - **日常遥测与自动纠偏**：<电网/库存/耗材水位扫描实况及后台已自动修正的参数>
    - **方案验算与矫正建议**：<针对玩家当轮指令或近期规划的量化核算、短板补丁与矫正参数>
    - **脱敏图谱与后台课题**：<正在跑的工程仿真、脱敏图册编译或信号监测进度>

    </details>`;
  }

  function escHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function extractLiveSituationSnapshot(latestAi) {
    if (!latestAi) return '';
    const siteM = latestAi.match(/<details[^>]*apoc-site[^>]*>([\s\S]*?)<\/details>/i);
    if (siteM) {
      const snapM = siteM[1].match(/\*\*当前所在空间实景\*\*[：:]\s*([^\n]+)/);
      if (snapM) return snapM[1].replace(/\*\*+/g, '').trim();
    }
    const worldM = latestAi.match(/<details[^>]*apoc-world[^>]*>([\s\S]*?)<\/details>/i);
    if (worldM) {
      const coordM = worldM[1].match(/\*\*当前坐标\*\*[：:]\s*([^\n]+)/);
      const sitM = worldM[1].match(/\*\*区域客观态势\*\*[：:]\s*([^\n]+)/);
      const parts = [coordM && coordM[1], sitM && sitM[1]].map(x => String(x || '').replace(/\*\*+/g, '').trim()).filter(Boolean);
      if (parts.length) return parts.join(' ｜ ');
    }
    const legM = latestAi.match(/\*\*人员与士气\*\*[：:]\s*([^\n]+)/);
    if (legM) return legM[1].replace(/\*\*+/g, '').replace(/⚓/g, '').trim();
    return '';
  }

  // 100% Scale- & Genre-Neutral [BASE] Global Situation & Space Reality Overview
  function renderUniversalBaseOverviewHtml(db, opts = {}) {
    const showFull = opts.showFullHardware !== false;
    const showNodes = opts.showPerimeterNodes !== false;
    const latestSnap = opts.latestSnapshot || '';

    const sites = Object.values(db.sites);
    const builtList = sites.filter(s => s.stage === 'built');
    const wipList = sites.filter(s => s.stage === 'wip');
    const nodeList = Object.values(db.nodes || {}).sort((a, b) => {
      const pa = classifyNodePriority(a).rank, pb = classifyNodePriority(b).rank;
      return pa !== pb ? pa - pb : (b.updatedFloor || 0) - (a.updatedFloor || 0);
    });
    const activeNpcs = Object.values(db.npcs).filter(n => !n.archived);
    const tMil = Object.values(db.teams_mil);
    const tCiv = Object.values(db.teams_civ);
    const eMil = Object.values(db.equips_mil);
    const eCiv = Object.values(db.equips_civ);

    const kpis = [];
    if (builtList.length) kpis.push(`<span class="apoc-b-kpi">已落成实景 <b>${builtList.length}</b></span>`);
    if (wipList.length) kpis.push(`<span class="apoc-b-kpi">进行中队列 <b>${wipList.length}</b></span>`);
    if (nodeList.length) kpis.push(`<span class="apoc-b-kpi">已探明周边节点 <b>${nodeList.length}</b></span>`);
    if (activeNpcs.length) kpis.push(`<span class="apoc-b-kpi">在册人物 <b>${activeNpcs.length}</b></span>`);
    if (tMil.length && tCiv.length) kpis.push(`<span class="apoc-b-kpi">武装/民事团队 <b>${tMil.length}/${tCiv.length}</b></span>`);
    else if (tMil.length) kpis.push(`<span class="apoc-b-kpi">武装团队 <b>${tMil.length}</b></span>`);
    else if (tCiv.length) kpis.push(`<span class="apoc-b-kpi">民事团队 <b>${tCiv.length}</b></span>`);
    if (eMil.length && eCiv.length) kpis.push(`<span class="apoc-b-kpi">军用/民用装备设施 <b>${eMil.length}/${eCiv.length}</b></span>`);
    else if (eMil.length) kpis.push(`<span class="apoc-b-kpi">武装与战术装备 <b>${eMil.length}</b></span>`);
    else if (eCiv.length) kpis.push(`<span class="apoc-b-kpi">民用载具与设施 <b>${eCiv.length}</b></span>`);

    const groupedBuilt = new Map();
    for (const b of builtList) {
      if (!groupedBuilt.has(b.siteName)) groupedBuilt.set(b.siteName, []);
      groupedBuilt.get(b.siteName).push(b);
    }

    const wipHtml = wipList.length ? `
      <div class="apoc-b-sec">
        <div class="apoc-b-sec-title apoc-b-sec-wip">◆ 进行中工程 / 改装 / 行动队列（共 ${wipList.length} 项 · 未交付不计入实景）</div>
        <div class="apoc-b-grid">
          ${wipList.map(w => `
            <div class="apoc-b-item apoc-b-item-wip">
              <div class="apoc-b-item-head">
                <span class="apoc-b-item-name">${escHtml(w.zoneName)}</span>
                <span class="apoc-v-chip apoc-v-chip-red">进行中</span>
              </div>
              <div class="apoc-b-item-body apoc-v-preline">${escHtml(w.liveNote || w.detail)}</div>
            </div>
          `).join('')}
        </div>
      </div>` : '';

    let builtHtml = '';
    if (groupedBuilt.size) {
      const blocks = [];
      for (const [sName, zones] of groupedBuilt.entries()) {
        const totalSpecChars = zones.reduce((acc, z) => acc + (z.baseSpec || '').length, 0);
        const zoneSuffix = zones.length > 1 ? `（${zones.length} 处区域）` : '';
        blocks.push(`
          <div class="apoc-b-sec">
            <div class="apoc-b-sec-title apoc-b-sec-flex">
              <span>◆ 已落成空间与设施实景 · ${escHtml(sName)}${zoneSuffix}</span>
              ${totalSpecChars > 240 ? `<button type="button" class="apoc-b-toggle-hw">${showFull ? '收起设施明细' : '展开全部明细'}</button>` : ''}
            </div>
            <div class="apoc-b-grid">
              ${zones.map(z => `
                <div class="apoc-b-item">
                  <div class="apoc-b-item-head">
                    <span class="apoc-b-item-name">${escHtml(z.zoneName)}</span>
                    ${z.liveNote ? '<span class="apoc-v-chip apoc-v-chip-gold">实时动态已更新</span>' : '<span class="apoc-v-chip apoc-v-chip-blue">已落成实景</span>'}
                  </div>
                  ${z.liveNote ? `<div class="apoc-b-livenote">▸ 最新实时态势：${escHtml(z.liveNote)}</div>` : ''}
                  ${z.baseSpec ? ((showFull || totalSpecChars <= 240)
                    ? `<div class="apoc-b-item-body apoc-v-preline">${escHtml(z.baseSpec)}</div>`
                    : `<div class="apoc-b-item-body apoc-b-collapsed-hint">${escHtml(z.baseSpec.slice(0, 88))}${z.baseSpec.length > 88 ? ' …' : ''}</div>`
                  ) : ''}
                </div>
              `).join('')}
            </div>
          </div>
        `);
      }
      builtHtml = blocks.join('');
    }

    const totalEq = eMil.length + eCiv.length;
    const eqChips = [];
    if (totalEq <= 24) {
      for (const e of eMil) eqChips.push(`<span class="apoc-b-eqchip apoc-b-eq-mil">${escHtml(e.model)} × ${escHtml(e.count)}</span>`);
      for (const e of eCiv) eqChips.push(`<span class="apoc-b-eqchip">${escHtml(e.model)} × ${escHtml(e.count)}</span>`);
    } else {
      const rankMil = [...eMil].sort((a, b) => (/航空|舰艇|陆铁|重火/.test(b.category || '') ? 1 : 0) - (/航空|舰艇|陆铁|重火/.test(a.category || '') ? 1 : 0));
      const rankCiv = [...eCiv].sort((a, b) => (/交通|母机/.test(b.category || '') ? 1 : 0) - (/交通|母机/.test(a.category || '') ? 1 : 0));
      for (const e of rankMil.slice(0, 22)) eqChips.push(`<span class="apoc-b-eqchip apoc-b-eq-mil">${escHtml(e.model)} × ${escHtml(e.count)}</span>`);
      for (const e of rankCiv.slice(0, 14)) eqChips.push(`<span class="apoc-b-eqchip">${escHtml(e.model)} × ${escHtml(e.count)}</span>`);
      if (totalEq > eqChips.length) {
        eqChips.push(`<span class="apoc-b-eqchip">+ 其余 ${totalEq - eqChips.length} 项详见下方档案总库</span>`);
      }
    }

    const hasTeams = (tMil.length + tCiv.length) > 0;
    const showNpcRows = !hasTeams && activeNpcs.length > 0;
    const secTitle =
      hasTeams && eqChips.length ? '◆ 在编团队与核心装备设施速览' :
      hasTeams ? '◆ 在编团队建制速览' :
      showNpcRows && eqChips.length ? '◆ 关联人物动态与现有装备设施速览' :
      showNpcRows ? '◆ 关联人物动态速览' :
      '◆ 现有装备、载具与设施速览';

    const rosterAndGearHtml = (hasTeams || showNpcRows || eqChips.length) ? `
      <div class="apoc-b-sec">
        <div class="apoc-b-sec-title">${secTitle}</div>
        <div class="apoc-b-grid">
          ${hasTeams ? tMil.map(m => `
            <div class="apoc-b-item apoc-b-item-compact">
              <span class="apoc-v-chip apoc-v-chip-red">武装</span>
              <strong class="apoc-b-inline-title">${escHtml(m.name)}</strong>
              <span class="apoc-b-inline-meta">｜主官：${escHtml(m.commander || '-')}｜兵力：${escHtml(m.strength || '-')}｜驻防：${escHtml(m.deployment || '-')}（${escHtml(m.readiness || '战备')}）</span>
            </div>
          `).join('') + tCiv.map(c => `
            <div class="apoc-b-item apoc-b-item-compact">
              <span class="apoc-v-chip apoc-v-chip-blue">民事</span>
              <strong class="apoc-b-inline-title">${escHtml(c.name)}</strong>
              <span class="apoc-b-inline-meta">｜负责：${escHtml(c.leader || '-')}｜编制：${escHtml(c.count || '-')}｜位置：${escHtml(c.location || '-')}（${escHtml(c.state || '在岗')}）</span>
            </div>
          `).join('') : ''}
          ${showNpcRows ? activeNpcs.slice(0, 8).map(n => `
            <div class="apoc-b-item apoc-b-item-compact">
              <span class="apoc-v-chip apoc-v-chip-gold">${escHtml(n.tier || '在册')}</span>
              <strong class="apoc-b-inline-title">${escHtml(n.name)}</strong>
              <span class="apoc-b-inline-meta">${n.heritage ? `｜${escHtml(n.heritage)}` : ''}${n.role ? `｜${escHtml(n.role)}` : ''}｜位置：${escHtml(n.location || '-')} ${n.score ? `（${escHtml(n.score)}）` : ''}</span>
            </div>
          `).join('') : ''}
          ${eqChips.length ? `<div class="apoc-b-eqwrap">${eqChips.join('')}</div>` : ''}
        </div>
      </div>` : '';

    const perimeterHtml = nodeList.length ? `
      <div class="apoc-b-sec">
        <div class="apoc-b-sec-title apoc-b-sec-map apoc-b-sec-flex">
          <span>◆ 已探明周边环境与外部节点棋盘（共 ${nodeList.length} 处 · 供部署下一步行动）</span>
          ${nodeList.length > 4 ? `<button type="button" class="apoc-b-toggle-nodes">${showNodes ? '收起周边节点' : `展开全部 ${nodeList.length} 处`}</button>` : ''}
        </div>
        <div class="apoc-b-grid">
          ${(showNodes ? nodeList : nodeList.slice(0, 4)).map(nd => {
            const pr = classifyNodePriority(nd);
            return `
              <div class="apoc-b-item apoc-b-item-node">
                <div class="apoc-b-item-head">
                  <span class="apoc-b-item-name">${escHtml(nd.name)}</span>
                  <span class="apoc-v-chip ${pr.chip}">${escHtml(pr.label)}</span>
                  ${nd.vector ? `<span class="apoc-v-chip">${escHtml(nd.vector)}</span>` : ''}
                </div>
                ${nd.assets ? `<div class="apoc-b-item-body"><b>设施与资源：</b>${escHtml(nd.assets)}</div>` : ''}
                <div class="apoc-b-item-body"><b>威胁与现状：</b>${escHtml([nd.threat, nd.status].filter(Boolean).join(' ｜ '))}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>` : '';

    const summaryText = (builtList.length || wipList.length || nodeList.length)
      ? `全局态势与周边棋盘（实景 ${builtList.length} · 在建 ${wipList.length}${nodeList.length ? ` · 周边 ${nodeList.length}` : ''}）`
      : `全局态势与随行实况（在册 ${activeNpcs.length} 人 · 装备 ${totalEq} 项）`;

    const aiCoreOnline = Boolean(db._hasStarkTech && db.ai_core && db.ai_core.online);
    if (aiCoreOnline) {
      kpis.push(`<span class="apoc-b-kpi">${escHtml(db.ai_core.name || 'AI中枢')} <b>在线</b></span>`);
    }
    const aiCoreStripHtml = aiCoreOnline ? `
      <div class="apoc-b-aicore">◆ <b>${escHtml(db.ai_core.name || '离线AI中枢')} · 巡检与方案矫正中枢（${escHtml(db.ai_core.hardware || '离线主机集群')}）：</b>${escHtml([db.ai_core.calibration, db.ai_core.task].filter(Boolean).join(' ｜ ') || '跨据点遥测巡检与工程方案量化矫正待命')}</div>` : '';

    return `
      <summary>${summaryText}</summary>
      <div class="apoc-b-wrap">
        ${kpis.length ? `<div class="apoc-b-kpis">${kpis.join('')}</div>` : ''}
        ${latestSnap ? `<div class="apoc-b-macro">◆ <b>当前位置与实时态势快照：</b>${escHtml(latestSnap)}</div>` : ''}
        ${aiCoreStripHtml}
        ${perimeterHtml}
        ${wipHtml}
        ${builtHtml}
        ${rosterAndGearHtml}
      </div>
    `;
  }

  function renderVaultHtmlCore(db, reqTab = 'npcs', rawQuery = '') {
    const q = String(rawQuery || '').trim().toLowerCase();
    const matchQ = (txt) => !q || String(txt || '').toLowerCase().includes(q);

    const npcs = Object.values(db.npcs).filter(n => !n.archived && matchQ(`${n.name} ${n.heritage || ''} ${n.role} ${n.org} ${n.location} ${n.personality || ''} ${n.voice || ''} ${n.note || ''}`));
    const tCiv = Object.values(db.teams_civ).filter(t => matchQ(`${t.name} ${t.category} ${t.leader} ${t.location} ${t.duty}`));
    const tMil = Object.values(db.teams_mil).filter(t => matchQ(`${t.name} ${t.branch} ${t.commander} ${t.deployment} ${t.gear}`));
    const eCiv = Object.values(db.equips_civ).filter(e => matchQ(`${e.model} ${e.category} ${e.spec} ${e.location}`));
    const eMil = Object.values(db.equips_mil).filter(e => matchQ(`${e.model} ${e.category} ${e.loadout} ${e.location}`));
    const sites = Object.values(db.sites).filter(s => matchQ(`${s.siteName} ${s.zoneName} ${s.detail}`));
    const nodes = Object.values(db.nodes || {}).sort((a, b) => classifyNodePriority(a).rank - classifyNodePriority(b).rank).filter(n => matchQ(`${n.name} ${n.vector} ${n.threat} ${n.assets} ${n.status}`));
    const chrons = db.chronicle.filter(c => matchQ(`${c.id} ${c.date} ${c.place} ${c.summary}`));

    const allTabs = [
      { id: 'npcs', label: '人物档案', count: Object.values(db.npcs).filter(n => !n.archived).length, items: npcs },
      { id: 'nodes', label: '周边节点', count: Object.keys(db.nodes || {}).length, items: nodes },
      { id: 'teams_civ', label: '民事团队', count: Object.keys(db.teams_civ).length, items: tCiv },
      { id: 'teams_mil', label: '武装团队', count: Object.keys(db.teams_mil).length, items: tMil },
      { id: 'equips_civ', label: '民用设备', count: Object.keys(db.equips_civ).length, items: eCiv },
      { id: 'equips_mil', label: '军用设备', count: Object.keys(db.equips_mil).length, items: eMil },
      { id: 'sites', label: '空间与实景', count: Object.keys(db.sites).length, items: sites },
      { id: 'chronicle', label: '编年记事', count: db.chronicle.length, items: chrons }
    ].filter(tb => tb.count > 0 || tb.id === 'npcs');

    const resolvedTab = allTabs.some(t => t.id === reqTab) ? reqTab : (allTabs[0]?.id || 'npcs');

    let bodyHtml = '';
    if (resolvedTab === 'npcs') {
      bodyHtml = npcs.length ? npcs.map(n => {
        const speechHint = n.voice || buildNpcSpeechGuide(n);
        return `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            <span class="apoc-v-title">${escHtml(n.name)}</span>
            ${n.genderAge ? `<span class="apoc-v-chip">${escHtml(n.genderAge)}</span>` : ''}
            ${n.heritage ? `<span class="apoc-v-chip apoc-v-chip-teal">${escHtml(n.heritage)}</span>` : ''}
            ${n.tier ? `<span class="apoc-v-chip apoc-v-chip-gold">${escHtml(n.tier)}</span>` : ''}
            ${n.score ? `<span class="apoc-v-chip apoc-v-chip-blue">${escHtml(n.score)}</span>` : ''}
          </div>
          <div class="apoc-v-meta">职务：${escHtml(n.role || '-')} ｜ 所属：${escHtml(n.org || '-')} ｜ 位置：${escHtml(n.location || '-')}</div>
          ${n.look ? `<div class="apoc-v-row">外貌：${escHtml(n.look)}</div>` : ''}
          ${(n.personality || speechHint) ? `<div class="apoc-v-row">性格与语态：${escHtml([n.personality, speechHint].filter(Boolean).join(' ｜ '))}</div>` : ''}
          ${n.note ? `<div class="apoc-v-row">最新近况：${escHtml(n.note)}</div>` : (!n.personality && n.trait ? `<div class="apoc-v-row">性格/近况：${escHtml(n.trait)}</div>` : '')}
          ${hasNsfwContent(n.nsfw) ? `
            <details class="apoc-v-nsfw">
              <summary>私密各部位微距档案（平时对正剧隔离，仅亲密回合解锁）</summary>
              <div class="apoc-v-nsfw-body">
                ${NSFW_PART_SCHEMA.filter(p => n.nsfw.parts && n.nsfw.parts[p.key]).map(p => `
                  <div class="apoc-v-nsfw-part"><span class="apoc-v-nsfw-lbl">${escHtml(p.label)}</span><span class="apoc-v-nsfw-val">${escHtml(n.nsfw.parts[p.key])}</span></div>
                `).join('')}
                ${n.nsfw.anatomy ? `<div class="apoc-v-nsfw-part"><span class="apoc-v-nsfw-lbl">补充生理特征</span><span class="apoc-v-nsfw-val">${escHtml(n.nsfw.anatomy)}</span></div>` : ''}
                ${n.nsfw.stage ? `<div class="apoc-v-nsfw-part"><span class="apoc-v-nsfw-lbl">进展与名分锁</span><span class="apoc-v-nsfw-val">${escHtml(n.nsfw.stage)}</span></div>` : ''}
                ${n.nsfw.traits ? `<div class="apoc-v-nsfw-part"><span class="apoc-v-nsfw-lbl">敏感带与癖好</span><span class="apoc-v-nsfw-val">${escHtml(n.nsfw.traits)}</span></div>` : ''}
              </div>
            </details>` : ''}
        </div>`;
      }).join('') : '<div class="apoc-v-empty">暂无匹配人物档案</div>';
    } else if (resolvedTab === 'teams_civ') {
      bodyHtml = tCiv.length ? tCiv.map(t => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            <span class="apoc-v-title">${escHtml(t.name)}</span>
            <span class="apoc-v-chip">${escHtml(t.category)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">${escHtml(t.count || '专班')}</span>
            <span class="apoc-v-chip apoc-v-chip-blue">${escHtml(t.state || '在岗')}</span>
          </div>
          <div class="apoc-v-meta">负责人：${escHtml(t.leader || '-')} ｜ 驻地：${escHtml(t.location || '-')}</div>
          ${t.duty ? `<div class="apoc-v-row">核心职能与产出：${escHtml(t.duty)}</div>` : ''}
        </div>`).join('') : '<div class="apoc-v-empty">暂无匹配民事团队</div>';
    } else if (resolvedTab === 'teams_mil') {
      bodyHtml = tMil.length ? tMil.map(t => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            <span class="apoc-v-title">${escHtml(t.name)}</span>
            <span class="apoc-v-chip apoc-v-chip-red">${escHtml(t.branch)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">${escHtml(t.strength || '在编')}</span>
            <span class="apoc-v-chip apoc-v-chip-blue">${escHtml(t.readiness || '战备')}</span>
          </div>
          <div class="apoc-v-meta">主官：${escHtml(t.commander || '-')} ｜ 驻防/任务：${escHtml(t.deployment || '-')}</div>
          ${t.gear ? `<div class="apoc-v-row">配属重装：${escHtml(t.gear)}</div>` : ''}
        </div>`).join('') : '<div class="apoc-v-empty">暂无匹配武装团队</div>';
    } else if (resolvedTab === 'equips_civ') {
      bodyHtml = eCiv.length ? eCiv.map(e => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            <span class="apoc-v-title">${escHtml(e.model)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">数量 ${escHtml(e.count)}</span>
            <span class="apoc-v-chip">${escHtml(e.category)}</span>
          </div>
          <div class="apoc-v-meta">部署位置：${escHtml(e.location || '-')} ${e.spec ? `｜ 规格：${escHtml(e.spec)}` : ''}</div>
        </div>`).join('') : '<div class="apoc-v-empty">暂无匹配民用设备</div>';
    } else if (resolvedTab === 'equips_mil') {
      bodyHtml = eMil.length ? eMil.map(e => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            <span class="apoc-v-title">${escHtml(e.model)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">数量 ${escHtml(e.count)}</span>
            <span class="apoc-v-chip apoc-v-chip-red">${escHtml(e.category)}</span>
            ${e.originCiv ? `<span class="apoc-v-chip apoc-v-chip-blue">民改军</span>` : ''}
          </div>
          <div class="apoc-v-meta">部署归属：${escHtml(e.location || '-')} ${e.loadout ? `｜ 挂载参数：${escHtml(e.loadout)}` : ''}</div>
        </div>`).join('') : '<div class="apoc-v-empty">暂无匹配军用设备</div>';
    } else if (resolvedTab === 'sites') {
      bodyHtml = sites.length ? sites.map(s => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            <span class="apoc-v-title">${escHtml(s.siteName)} · ${escHtml(s.zoneName)}</span>
            <span class="apoc-v-chip ${s.stage === 'wip' ? 'apoc-v-chip-red' : 'apoc-v-chip-blue'}">${s.stage === 'wip' ? '进行中队列' : '已落成实景'}</span>
          </div>
          ${s.stage === 'built' && s.liveNote ? `<div class="apoc-b-livenote">▸ 最新实时态势：${escHtml(s.liveNote)}</div>` : ''}
          <div class="apoc-v-row apoc-v-preline">${escHtml(s.stage === 'built' ? (s.baseSpec || s.detail) : s.detail)}</div>
        </div>`).join('') : '<div class="apoc-v-empty">暂无匹配空间与实景记录</div>';
    } else if (resolvedTab === 'nodes') {
      bodyHtml = nodes.length ? nodes.map(nd => {
        const pr = classifyNodePriority(nd);
        return `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            <span class="apoc-v-title">${escHtml(nd.name)}</span>
            <span class="apoc-v-chip ${pr.chip}">${escHtml(pr.label)}</span>
            ${nd.vector ? `<span class="apoc-v-chip">${escHtml(nd.vector)}</span>` : ''}
          </div>
          ${nd.assets ? `<div class="apoc-v-row">设施与资源：${escHtml(nd.assets)}</div>` : ''}
          <div class="apoc-v-row">威胁与现状：${escHtml([nd.threat, nd.status].filter(Boolean).join(' ｜ '))}</div>
        </div>`;
      }).join('') : '<div class="apoc-v-empty">暂无已探明周边节点</div>';
    } else if (resolvedTab === 'chronicle') {
      bodyHtml = chrons.length ? chrons.slice().reverse().map(c => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            <span class="apoc-v-chip apoc-v-chip-gold">${escHtml(c.id)}</span>
            <span class="apoc-v-title">${escHtml(c.date)}</span>
            ${c.place ? `<span class="apoc-v-chip">${escHtml(c.place)}</span>` : ''}
          </div>
          <div class="apoc-v-row">${escHtml(c.summary)}</div>
        </div>`).join('') : '<div class="apoc-v-empty">暂无编年大事记</div>';
    }

    const totalCount =
      Object.values(db.npcs).filter(n => !n.archived).length +
      Object.keys(db.teams_civ).length +
      Object.keys(db.teams_mil).length +
      Object.keys(db.equips_civ).length +
      Object.keys(db.equips_mil).length +
      Object.keys(db.sites || {}).length +
      Object.keys(db.nodes || {}).length +
      db.chronicle.length;

    const html = `
      <summary>档案总库 · 八表检索图鉴（已收录 ${totalCount} 项）</summary>
      <div class="apoc-v-wrap">
        <div class="apoc-v-toolbar">
          <input type="text" class="apoc-v-search" placeholder="筛选姓名 / 周边节点 / 团队 / 装备型号 / 空间区域..." value="${escHtml(rawQuery)}">
          <button type="button" class="apoc-v-rescan">重扫全档</button>
        </div>
        <div class="apoc-v-tabs">
          ${allTabs.map(tb => `<button type="button" class="apoc-v-tab ${tb.id === resolvedTab ? 'active' : ''}" data-vtab="${tb.id}">${escHtml(tb.label)} <em>${tb.count}</em></button>`).join('')}
        </div>
        <div class="apoc-v-list">${bodyHtml}</div>
      </div>
    `;
    return { html, bodyHtml, resolvedTab };
  }

  // =========================================================================
  // Block-Aligned Stepped Cache Window (45~60 Rounds + Pinned Floor 1 Dossier)
  // =========================================================================
  const STEP_BASE_MSGS = 90;          // 45 full rounds baseline verbatim prose
  const STEP_JUMP_MSGS = 30;          // 15 full rounds per cache step (breathes 45 -> 60 rounds)
  const STEP_SAFE_MAX_CHARS = 370000; // Hard safety ceiling (~235K tokens)

  function getApiMsgCharLen(m) {
    if (!m) return 0;
    if (typeof m.content === 'string') return m.content.length;
    if (Array.isArray(m.content)) {
      return m.content.reduce((s, p) => s + String(p?.text || '').length, 0);
    }
    return 0;
  }

  function applySteppedCacheWindowToApiChat(apiChat, opts = {}) {
    if (!Array.isArray(apiChat) || apiChat.length < 10) {
      return { trimmed: false, dropped: 0, anchorConvOffset: 0 };
    }
    const baseKeep = opts.baseKeepMsgs || STEP_BASE_MSGS;
    const stepJump = opts.stepJumpMsgs || STEP_JUMP_MSGS;
    const maxChars = opts.maxChars || STEP_SAFE_MAX_CHARS;

    let firstConvIdx = 0;
    while (firstConvIdx < apiChat.length && apiChat[firstConvIdx]?.role === 'system') {
      firstConvIdx++;
    }
    if (firstConvIdx >= apiChat.length) {
      return { trimmed: false, dropped: 0, anchorConvOffset: 0 };
    }

    let pinnedEnd = firstConvIdx;
    if (apiChat[firstConvIdx]?.role === 'assistant' && apiChat[firstConvIdx + 1]?.role === 'user') {
      pinnedEnd = firstConvIdx + 2;
    } else if (apiChat[firstConvIdx]?.role === 'user') {
      pinnedEnd = firstConvIdx + 1;
    }

    const tail = apiChat.slice(pinnedEnd);
    const convIndices = [];
    for (let i = 0; i < tail.length; i++) {
      const r = tail[i]?.role;
      if (r === 'user' || r === 'assistant') convIndices.push(i);
    }

    if (convIndices.length <= baseKeep + stepJump) {
      return { trimmed: false, dropped: 0, anchorConvOffset: 0, keptConvMsgs: convIndices.length };
    }

    const excess = convIndices.length - baseKeep;
    const steps = Math.floor((excess - 1) / stepJump);
    let dropConvCount = steps * stepJump;

    const calcSliceChars = (dc) => {
      const cutIdx = convIndices[dc] ?? 0;
      let sum = 0;
      for (let i = 0; i < pinnedEnd; i++) sum += getApiMsgCharLen(apiChat[i]);
      for (let i = cutIdx; i < tail.length; i++) sum += getApiMsgCharLen(tail[i]);
      return sum;
    };
    while (dropConvCount + stepJump < convIndices.length - 40 && calcSliceChars(dropConvCount) > maxChars) {
      dropConvCount += stepJump;
    }

    const pinnedLastRole = pinnedEnd > firstConvIdx ? apiChat[pinnedEnd - 1]?.role : null;
    if (pinnedLastRole === 'user' && tail[convIndices[dropConvCount]]?.role === 'user' && dropConvCount + 1 < convIndices.length) {
      dropConvCount += 1;
    }

    const tailCutIdx = convIndices[dropConvCount];
    if (!tailCutIdx || tailCutIdx <= 0) {
      return { trimmed: false, dropped: 0, anchorConvOffset: 0, keptConvMsgs: convIndices.length };
    }

    const rebuilt = [
      ...apiChat.slice(0, pinnedEnd),
      ...tail.slice(tailCutIdx)
    ];
    apiChat.splice(0, apiChat.length, ...rebuilt);
    return {
      trimmed: true,
      dropped: dropConvCount,
      anchorConvOffset: dropConvCount,
      keptConvMsgs: convIndices.length - dropConvCount
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      ENGINE_ID,
      DB_VERSION,
      createEmptyDb,
      applyDeltaBlock,
      scanLegacyFloor,
      rebuildDbFromChat,
      buildL1Index,
      buildNpcSpeechGuide,
      retrieveAndAssemblePrompt,
      parseActionCardSelection,
      resolveUserQueryWithActionCard,
      detectNsfwIntent,
      extractLiveSituationSnapshot,
      applySteppedCacheWindowToApiChat,
      buildBaseOverviewHtmlCore: (db, opts) => renderUniversalBaseOverviewHtml(db, opts),
      buildVaultHtmlCore: (db, tab, q) => renderVaultHtmlCore(db, tab, q).html
    };
  }

  // =========================================================================
  // Browser / SillyTavern TavernHelper Runtime
  // =========================================================================
  if (typeof window === 'undefined') return;
  const host = window.parent || window;
  const doc = host.document;
  const st = host.SillyTavern;
  if (!st || typeof st.getContext !== 'function' || !doc) return;

  for (const rk of [RUNTIME_KEY, ...LEGACY_RUNTIME_KEYS]) {
    if (host[rk] && typeof host[rk].dispose === 'function') {
      try { host[rk].dispose(); } catch (_) {}
    }
  }

  let disposed = false;
  let activeDb = createEmptyDb();
  let lastRawCheckpoint = null;
  let lastScannedCount = 0;
  let lastAiFingerprint = '';
  let lastChatId = '';
  let activeTab = 'npcs';
  let searchFilter = '';
  let showFullBaseHardware = true;
  let showPerimeterNodes = true;
  let latestSiteMacroSnapshot = '';
  let renderTimer = null;
  let isGenerating = false;
  let followBottomActive = false;
  let followBottomExpireTimer = null;
  let streamFollowRaf = null;
  let lastTouchY = null;

  let trackedClientW = 0;
  let trackedClientH = 0;
  let trackedOffsetH = 0;
  let trackedScrollH = 0;
  let savedBottomGap = 0;
  let isProgrammaticScroll = false;

  function getChatScrollEl() {
    return doc.getElementById('chat');
  }

  function snapshotChatScrollMetrics(chatEl) {
    if (!chatEl) return;
    trackedClientW = chatEl.clientWidth;
    trackedClientH = chatEl.clientHeight;
    trackedOffsetH = chatEl.offsetHeight;
    trackedScrollH = chatEl.scrollHeight;
    savedBottomGap = Math.max(0, chatEl.scrollHeight - chatEl.clientHeight - chatEl.scrollTop);
  }

  function setChatScrollTopClean(chatEl, nextTop) {
    if (!chatEl) return;
    isProgrammaticScroll = true;
    chatEl.scrollTop = nextTop;
    savedBottomGap = Math.max(0, chatEl.scrollHeight - chatEl.clientHeight - chatEl.scrollTop);
    trackedScrollH = chatEl.scrollHeight;
    isProgrammaticScroll = false;
  }

  function isChatNearBottom(chatEl, thresholdPx = 200) {
    if (!chatEl) return false;
    return (chatEl.scrollHeight - chatEl.clientHeight - chatEl.scrollTop) <= thresholdPx;
  }

  function snapChatToBottom() {
    const chatEl = getChatScrollEl();
    if (!chatEl) return;
    setChatScrollTopClean(chatEl, Math.max(0, chatEl.scrollHeight - chatEl.clientHeight));
    if (typeof host.requestAnimationFrame === 'function') {
      host.requestAnimationFrame(() => {
        if (!disposed && followBottomActive && chatEl) {
          setChatScrollTopClean(chatEl, Math.max(0, chatEl.scrollHeight - chatEl.clientHeight));
        }
      });
    }
  }

  function scheduleStreamFollowSnap() {
    if (disposed || !followBottomActive || streamFollowRaf !== null) return;
    if (typeof host.requestAnimationFrame !== 'function') {
      snapChatToBottom();
      return;
    }
    streamFollowRaf = host.requestAnimationFrame(() => {
      streamFollowRaf = null;
      if (disposed || !followBottomActive) return;
      const chatEl = getChatScrollEl();
      if (chatEl) {
        setChatScrollTopClean(chatEl, Math.max(0, chatEl.scrollHeight - chatEl.clientHeight));
      }
    });
  }

  function armFollowBottom(durationMs = 0) {
    followBottomActive = true;
    savedBottomGap = 0;
    host.clearTimeout(followBottomExpireTimer);
    if (durationMs > 0) {
      followBottomExpireTimer = host.setTimeout(() => {
        followBottomActive = false;
        snapshotChatScrollMetrics(getChatScrollEl());
      }, durationMs);
    }
  }

  function cancelFollowBottom() {
    followBottomActive = false;
    host.clearTimeout(followBottomExpireTimer);
    if (streamFollowRaf !== null && typeof host.cancelAnimationFrame === 'function') {
      host.cancelAnimationFrame(streamFollowRaf);
      streamFollowRaf = null;
    }
  }

  function clearAllExtensionPrompts(ctx) {
    try {
      ctx.setExtensionPrompt(EXT_PROMPT_KEY, '', 1, 1, false, 0);
      ctx.setExtensionPrompt(WI_SCAN_SEED_KEY, '', -1, 0, false, 0);
      for (const lk of LEGACY_EXT_PROMPT_KEYS) {
        ctx.setExtensionPrompt(lk, '', 1, 1, false, 0);
      }
    } catch (_) {}
  }

  function isApocCharacter(ctx) {
    const ch = ctx?.characters?.[ctx.characterId];
    const name = ch?.name || ctx?.name2 || '';
    return /末日大世界/.test(name);
  }

  function computeAiOnlyFingerprint(chat, upToLen = chat.length) {
    if (!Array.isArray(chat) || !upToLen) return '0';
    let aiCount = 0;
    let lastAiIdx = -1;
    let prevAiIdx = -1;
    for (let i = Math.min(upToLen, chat.length) - 1; i >= 0; i--) {
      if (chat[i] && !chat[i].is_user) {
        aiCount++;
        if (lastAiIdx < 0) lastAiIdx = i;
        else if (prevAiIdx < 0) prevAiIdx = i;
      }
    }
    const lastMes = lastAiIdx >= 0 ? String(chat[lastAiIdx]?.mes || '') : '';
    const prevMes = prevAiIdx >= 0 ? String(chat[prevAiIdx]?.mes || '') : '';
    return `${aiCount}:${lastAiIdx}:${lastMes.length}:${lastMes.slice(-48)}:${prevAiIdx}:${prevMes.length}`;
  }

  function syncDatabaseAndPrompt(forceRebuild = false, genType = '') {
    if (disposed) return;
    const ctx = st.getContext();
    if (!isApocCharacter(ctx)) {
      clearAllExtensionPrompts(ctx);
      return;
    }

    const rawChat = ctx.chat || [];
    const isRollbackGen = (genType === 'swipe' || genType === 'regenerate') && rawChat.length > 0 && !rawChat[rawChat.length - 1]?.is_user;
    const chat = isRollbackGen ? rawChat.slice(0, -1) : rawChat;

    const curChatId = String(ctx.chatId || '');
    const curAiFp = `${curChatId}::${isRollbackGen ? 'rb:' : ''}${computeAiOnlyFingerprint(chat)}`;

    if (forceRebuild || curAiFp !== lastAiFingerprint) {
      // Incremental fast-path: if same chat, not rollback, and strictly appending new floor(s) with intact prefix AI fingerprint!
      const canIncremental =
        !forceRebuild &&
        !isRollbackGen &&
        lastRawCheckpoint &&
        curChatId === lastChatId &&
        chat.length > lastScannedCount &&
        `${curChatId}::${computeAiOnlyFingerprint(chat, lastScannedCount)}` === lastAiFingerprint;

      if (canIncremental) {
        scanRawDbRange(lastRawCheckpoint, chat, lastScannedCount);
        activeDb = finalizeDbAfterScan(cloneDbDeep(lastRawCheckpoint));
      } else {
        const freshRaw = scanRawDbRange(createEmptyDb(), chat, 0);
        if (!isRollbackGen) {
          lastRawCheckpoint = freshRaw;
          activeDb = finalizeDbAfterScan(cloneDbDeep(freshRaw));
        } else {
          activeDb = finalizeDbAfterScan(freshRaw);
        }
      }

      if (!isRollbackGen) {
        lastScannedCount = chat.length;
        lastChatId = curChatId;
      }
      lastAiFingerprint = curAiFp;

      if (!isRollbackGen && ctx.chatMetadata) {
        ctx.chatMetadata.apoc_v31_db = activeDb;
        delete ctx.chatMetadata.apoc_v30_db;
        delete ctx.chatMetadata.apoc_v29_db;
        if (typeof ctx.saveMetadataDebounced === 'function') ctx.saveMetadataDebounced();
      }
    }

    let latestUser = '';
    let latestAi = '';
    const textarea = doc.querySelector('#send_textarea');
    const draftVal = (!isRollbackGen && textarea && textarea.value) ? textarea.value.trim() : '';

    for (let i = chat.length - 1; i >= 0; i--) {
      if (!latestAi && !chat[i].is_user) latestAi = chat[i].mes || '';
      if (!latestUser && chat[i].is_user) latestUser = chat[i].mes || '';
      if (latestAi && latestUser) break;
    }

    latestSiteMacroSnapshot = extractLiveSituationSnapshot(latestAi);
    const recentSlice = chat.slice(-4).map(m => (m?.mes || '').slice(0, 1200)).join('\n');
    const effectiveUserQuery = draftVal || latestUser;
    const parsedAction = parseActionCardSelection(effectiveUserQuery, latestAi);

    const assembled = retrieveAndAssemblePrompt(activeDb, {
      userQuery: effectiveUserQuery,
      prevAiMes: latestAi,
      recentContext: recentSlice
    });

    try {
      for (const lk of LEGACY_EXT_PROMPT_KEYS) {
        ctx.setExtensionPrompt(lk, '', 1, 1, false, 0);
      }
      ctx.setExtensionPrompt(WI_SCAN_SEED_KEY, parsedAction.expandedCardsOnly || '', -1, 0, Boolean(parsedAction.expandedCardsOnly), 0);
      ctx.setExtensionPrompt(EXT_PROMPT_KEY, assembled, 1, 1, false, 0);
    } catch (e) {
      console.warn('[ApocV32] setExtensionPrompt error:', e);
    }
  }

  function buildBaseOverviewHtml(db) {
    return renderUniversalBaseOverviewHtml(db, {
      showFullHardware: showFullBaseHardware,
      showPerimeterNodes: showPerimeterNodes,
      latestSnapshot: latestSiteMacroSnapshot
    });
  }

  function buildVaultHtml(db) {
    const res = renderVaultHtmlCore(db, activeTab, searchFilter);
    activeTab = res.resolvedTab;
    return res.html;
  }

  function extractDraftCardTokens(rawVal) {
    const t = String(rawVal || '').trim();
    if (!t) return { isCardDraft: true, nums: [], noteSuffix: '' };
    if (!/^(?:选|选择|执行)?\s*[1-6](?=$|[\s,，、/+]|[（(\[【])/.test(t)) {
      return { isCardDraft: false, nums: [], noteSuffix: t };
    }
    let idx = 0;
    const pfx = t.match(/^(?:选|选择|执行)\s*/);
    if (pfx) idx = pfx[0].length;
    const nums = [];
    const notes = [];
    while (idx < t.length) {
      const rest = t.slice(idx);
      const sepM = rest.match(/^[\s,，、/+]+/);
      if (sepM) { idx += sepM[0].length; continue; }
      const numM = rest.match(/^([1-6])(?=$|[\s,，、/+]|[（(\[【])/);
      if (numM) {
        if (!nums.includes(numM[1])) nums.push(numM[1]);
        idx += 1;
        continue;
      }
      const parenM = rest.match(/^(?:（[^）]*）|\([^)]*\)|\[[^\]]*\]|【[^】]*】)/);
      if (parenM) {
        notes.push(parenM[0]);
        idx += parenM[0].length;
        continue;
      }
      break;
    }
    const tail = t.slice(idx).trim();
    if (tail) notes.push(tail);
    return { isCardDraft: true, nums, noteSuffix: notes.join(' ').trim() };
  }

  function refreshActionCardHighlights() {
    const ta = doc.querySelector('#send_textarea');
    const parsed = extractDraftCardTokens(ta ? ta.value : '');
    const activeSet = new Set(parsed.isCardDraft ? parsed.nums : []);
    const allAiMes = doc.querySelectorAll('#chat .mes:not([is_user="true"]) .mes_text');
    if (!allAiMes.length) return;
    const latestEl = allAiMes[allAiMes.length - 1];
    latestEl.querySelectorAll('.apoc-act pre, .custom-apoc-act pre').forEach((pre, idx) => {
      const num = String(idx + 1);
      const want = activeSet.has(num);
      if (pre.classList.contains('apoc-act-selected') !== want) {
        pre.classList.toggle('apoc-act-selected', want);
      }
    });
  }

  function bindActionCardTapToFill(mesTextEl) {
    const cards = mesTextEl.querySelectorAll('.apoc-act pre, .custom-apoc-act pre');
    cards.forEach((pre, idx) => {
      if (pre.dataset.apocTapBound === '1') return;
      pre.dataset.apocTapBound = '1';
      const num = String(idx + 1);
      pre.addEventListener('click', () => {
        const sel = host.getSelection ? String(host.getSelection()) : '';
        if (sel && sel.length > 0) return;
        const ta = doc.querySelector('#send_textarea');
        if (!ta) return;
        const parsed = extractDraftCardTokens(ta.value);
        if (!String(ta.value || '').trim()) {
          ta.value = num;
        } else if (parsed.isCardDraft) {
          const list = [...parsed.nums];
          const pos = list.indexOf(num);
          if (pos >= 0) list.splice(pos, 1);
          else list.push(num);
          list.sort((a, b) => Number(a) - Number(b));
          ta.value = [list.join(' '), parsed.noteSuffix].filter(Boolean).join(' ');
        } else if (/^(?:（[^）]*）|\([^)]*\))$/.test(String(ta.value || '').trim())) {
          ta.value = `${num} ${String(ta.value || '').trim()}`;
        } else {
          ta.value = num;
        }
        ta.dispatchEvent(new host.Event('input', { bubbles: true }));
        refreshActionCardHighlights();
      });
    });
  }

  function normalizePanelOrder(mesTextEl) {
    if (!mesTextEl) return;
    const anchor = mesTextEl.querySelector('.apoc-undercurrent, .custom-apoc-undercurrent, .apoc-act, .custom-apoc-act');
    const orderedSelectors = [
      'details.apoc-self, details.custom-apoc-self',
      'details.apoc-aicore, details.custom-apoc-aicore, details.apoc-jarvis, details.custom-apoc-jarvis',
      'details.apoc-npcs, details.custom-apoc-npcs',
      'details.apoc-world, details.custom-apoc-world',
      'details.apoc-site, details.custom-apoc-site',
      'details.apoc-news, details.custom-apoc-news',
      'details.apoc-base-overview-root, details.custom-apoc-base-overview-root',
      'details.apoc-vault-root, details.custom-apoc-vault-root',
      'details.apoc-delta, details.custom-apoc-delta'
    ];
    const found = [];
    for (const sel of orderedSelectors) {
      const node = mesTextEl.querySelector(sel);
      if (node && node.parentElement === mesTextEl) found.push(node);
    }
    if (found.length < 2) return;

    // Zero-DOM-thrash check: if panels are already in relative order and before anchor, do NOT detach/move nodes!
    const children = Array.from(mesTextEl.children);
    const anchorIdx = (anchor && anchor.parentElement === mesTextEl) ? children.indexOf(anchor) : children.length;
    let alreadyOrdered = true;
    let prevIdx = -1;
    for (const node of found) {
      const cIdx = children.indexOf(node);
      if (cIdx < prevIdx || cIdx > anchorIdx) {
        alreadyOrdered = false;
        break;
      }
      prevIdx = cIdx;
    }
    if (alreadyOrdered) return;

    for (const node of found) {
      if (anchor && anchor.parentElement === mesTextEl) {
        mesTextEl.insertBefore(node, anchor);
      } else {
        mesTextEl.appendChild(node);
      }
    }
  }

  function bindBaseDrawerControls(baseDrawer) {
    baseDrawer.querySelectorAll('.apoc-b-toggle-hw').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        showFullBaseHardware = !showFullBaseHardware;
        baseDrawer.open = true;
        renderFrontendUi(true);
      });
    });
    baseDrawer.querySelectorAll('.apoc-b-toggle-nodes').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        showPerimeterNodes = !showPerimeterNodes;
        baseDrawer.open = true;
        renderFrontendUi(true);
      });
    });
  }

  function bindVaultDrawerControls(drawer, latestEl) {
    drawer.querySelectorAll('.apoc-v-tab').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        activeTab = btn.dataset.vtab || 'npcs';
        drawer.open = true;
        renderFrontendUi(true);
      });
    });

    const searchInput = drawer.querySelector('.apoc-v-search');
    if (searchInput) {
      searchInput.addEventListener('input', (ev) => {
        searchFilter = ev.target.value || '';
        const chatEl = getChatScrollEl();
        const prevDrawerTop = drawer.getBoundingClientRect().top;
        const res = renderVaultHtmlCore(activeDb, activeTab, searchFilter);
        activeTab = res.resolvedTab;
        const listEl = drawer.querySelector('.apoc-v-list');
        if (listEl) {
          listEl.innerHTML = res.bodyHtml;
        }
        drawer._apocLastHtml = res.html;
        if (chatEl) {
          const topDelta = drawer.getBoundingClientRect().top - prevDrawerTop;
          if (Math.abs(topDelta) > 0.5) {
            setChatScrollTopClean(chatEl, Math.max(0, chatEl.scrollTop + topDelta));
          } else {
            snapshotChatScrollMetrics(chatEl);
          }
        }
      });
      searchInput.addEventListener('click', ev => ev.stopPropagation());
    }

    const rescanBtn = drawer.querySelector('.apoc-v-rescan');
    if (rescanBtn) {
      rescanBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        syncDatabaseAndPrompt(true);
        drawer.open = true;
        renderFrontendUi(true);
      });
    }
  }

  function renderFrontendUi(isInteractiveToggle = false) {
    if (disposed) return;
    if (isGenerating && !isInteractiveToggle) return;
    const ctx = st.getContext();
    if (!isApocCharacter(ctx)) return;
    syncDatabaseAndPrompt(false);

    const allAiMes = doc.querySelectorAll('#chat .mes:not([is_user="true"]) .mes_text');
    if (!allAiMes.length) return;

    const chatEl = getChatScrollEl();
    const latestBeforeEl = allAiMes[allAiMes.length - 1];
    const prevAnchorRectTop = latestBeforeEl ? latestBeforeEl.getBoundingClientRect().top : 0;
    const shouldStickBottom = !isInteractiveToggle && (followBottomActive || isChatNearBottom(chatEl, 120));

    allAiMes.forEach((el, i) => {
      if (i < allAiMes.length - 1) {
        const staleNodes = el.querySelectorAll('.apoc-vault-root, .apoc-base-overview-root');
        if (staleNodes.length) staleNodes.forEach(n => n.remove());
      }
      if (i >= allAiMes.length - 2) {
        normalizePanelOrder(el);
        bindActionCardTapToFill(el);
      }
    });

    if (!isDbEmpty(activeDb)) {
      const latestEl = allAiMes[allAiMes.length - 1];
      const anchor = latestEl.querySelector('.apoc-undercurrent, .custom-apoc-undercurrent, .apoc-act, .custom-apoc-act');

      let baseDrawer = latestEl.querySelector('.apoc-base-overview-root');
      const wasBaseOpen = baseDrawer ? baseDrawer.open : false;
      if (!baseDrawer) {
        baseDrawer = doc.createElement('details');
        baseDrawer.className = 'apoc-base-overview-root';
        if (anchor && anchor.parentElement === latestEl) latestEl.insertBefore(baseDrawer, anchor);
        else latestEl.appendChild(baseDrawer);
      }
      baseDrawer.open = wasBaseOpen;
      const nextBaseHtml = buildBaseOverviewHtml(activeDb);
      if (baseDrawer._apocLastHtml !== nextBaseHtml) {
        baseDrawer.innerHTML = nextBaseHtml;
        baseDrawer._apocLastHtml = nextBaseHtml;
        bindBaseDrawerControls(baseDrawer);
      }

      let drawer = latestEl.querySelector('.apoc-vault-root');
      const wasOpen = drawer ? drawer.open : false;
      if (!drawer) {
        drawer = doc.createElement('details');
        drawer.className = 'apoc-vault-root';
        if (anchor && anchor.parentElement === latestEl) latestEl.insertBefore(drawer, anchor);
        else latestEl.appendChild(drawer);
      }
      drawer.open = wasOpen;
      const nextVaultHtml = buildVaultHtml(activeDb);
      if (drawer._apocLastHtml !== nextVaultHtml) {
        drawer.innerHTML = nextVaultHtml;
        drawer._apocLastHtml = nextVaultHtml;
        bindVaultDrawerControls(drawer, latestEl);
      }

      normalizePanelOrder(latestEl);
    }

    refreshActionCardHighlights();

    // Restore exact visual scroll anchor so WebView NEVER jumps upward or falsely engages scrollLock!
    if (chatEl && !isInteractiveToggle) {
      if (shouldStickBottom) {
        setChatScrollTopClean(chatEl, Math.max(0, chatEl.scrollHeight - chatEl.clientHeight));
        if (typeof host.requestAnimationFrame === 'function') {
          host.requestAnimationFrame(() => {
            if (!disposed && chatEl) {
              setChatScrollTopClean(chatEl, Math.max(0, chatEl.scrollHeight - chatEl.clientHeight));
            }
          });
        }
      } else if (latestBeforeEl) {
        const rectDelta = latestBeforeEl.getBoundingClientRect().top - prevAnchorRectTop;
        if (Math.abs(rectDelta) > 0.5) {
          setChatScrollTopClean(chatEl, Math.max(0, chatEl.scrollTop + rectDelta));
        } else {
          snapshotChatScrollMetrics(chatEl);
        }
      }
    } else if (chatEl) {
      snapshotChatScrollMetrics(chatEl);
    }
  }

  function scheduleRender(forceRescan = false) {
    if (disposed) return;
    if (forceRescan) syncDatabaseAndPrompt(true);
    if (isGenerating) return;
    host.clearTimeout(renderTimer);
    renderTimer = host.setTimeout(() => renderFrontendUi(false), 90);
  }

  const initCtx = st.getContext();
  const evTypes = initCtx.eventTypes || initCtx.event_types || {};
  const boundEvents = [];

  const onGenStart = (genType) => {
    const ctx = st.getContext();
    if (!isApocCharacter(ctx)) return;
    isGenerating = true;
    armFollowBottom(180000);
    syncDatabaseAndPrompt(false, typeof genType === 'string' ? genType : '');
  };
  for (const name of ['GENERATION_STARTED', 'GENERATION_AFTER_COMMANDS']) {
    const ev = evTypes[name] || name;
    if (initCtx.eventSource?.on) {
      initCtx.eventSource.on(ev, onGenStart);
      boundEvents.push([ev, onGenStart]);
    }
  }

  const onMessageSent = () => {
    const ctx = st.getContext();
    if (!isApocCharacter(ctx)) return;
    armFollowBottom(180000);
    syncDatabaseAndPrompt(false, 'normal');
    snapChatToBottom();
  };
  if (initCtx.eventSource?.on) {
    const evSent = evTypes.MESSAGE_SENT || 'message_sent';
    initCtx.eventSource.on(evSent, onMessageSent);
    boundEvents.push([evSent, onMessageSent]);
  }

  // Stabilize scroll immediately AFTER TavernHelper better_message_to_load removes top .mes elements!
  const onNewMsgDomRendered = () => {
    if (disposed) return;
    if (followBottomActive) snapChatToBottom();
    if (!isGenerating) scheduleRender(false);
  };
  for (const name of ['USER_MESSAGE_RENDERED', 'CHARACTER_MESSAGE_RENDERED']) {
    const ev = evTypes[name];
    if (ev && initCtx.eventSource?.on) {
      initCtx.eventSource.on(ev, onNewMsgDomRendered);
      boundEvents.push([ev, onNewMsgDomRendered]);
    }
  }

  const onStreamToken = () => {
    if (disposed || !isGenerating || !followBottomActive) return;
    scheduleStreamFollowSnap();
  };
  if (initCtx.eventSource?.on) {
    const evStream = evTypes.STREAM_TOKEN_RECEIVED || 'stream_token_received';
    initCtx.eventSource.on(evStream, onStreamToken);
    boundEvents.push([evStream, onStreamToken]);
  }

  const onGenEnd = () => {
    isGenerating = false;
    scheduleRender(false);
    if (followBottomActive) {
      snapChatToBottom();
      armFollowBottom(500);
    }
  };
  for (const name of ['GENERATION_ENDED', 'GENERATION_STOPPED']) {
    const ev = evTypes[name];
    if (ev && initCtx.eventSource?.on) {
      initCtx.eventSource.on(ev, onGenEnd);
      boundEvents.push([ev, onGenEnd]);
    }
  }

  const promptReadyEv = evTypes.CHAT_COMPLETION_PROMPT_READY || 'chat_completion_prompt_ready';
  const onPromptReady = (eventData) => {
    if (disposed || !eventData || !Array.isArray(eventData.chat)) return;
    const ctx = st.getContext();
    if (!isApocCharacter(ctx)) return;
    applySteppedCacheWindowToApiChat(eventData.chat);
  };
  if (initCtx.eventSource?.on) {
    initCtx.eventSource.on(promptReadyEv, onPromptReady);
    boundEvents.push([promptReadyEv, onPromptReady]);
  }

  const onForceRescanRender = () => scheduleRender(true);
  for (const name of ['MESSAGE_SWIPED', 'MESSAGE_EDITED', 'MESSAGE_DELETED', 'CHAT_CHANGED']) {
    const ev = evTypes[name];
    if (!ev || !initCtx.eventSource?.on) continue;
    initCtx.eventSource.on(ev, onForceRescanRender);
    boundEvents.push([ev, onForceRescanRender]);
  }

  const onSoftRender = () => {
    if (!isGenerating) scheduleRender(false);
  };
  for (const name of ['MESSAGE_UPDATED', 'MORE_MESSAGES_LOADED']) {
    const ev = evTypes[name];
    if (!ev || !initCtx.eventSource?.on) continue;
    initCtx.eventSource.on(ev, onSoftRender);
    boundEvents.push([ev, onSoftRender]);
  }

  const onChatWheel = (ev) => {
    if (ev && ev.deltaY < -2) cancelFollowBottom();
  };
  const onChatTouchStart = (ev) => {
    if (ev?.touches?.length === 1) lastTouchY = ev.touches[0].clientY;
  };
  const onChatTouchMove = (ev) => {
    if (lastTouchY !== null && ev?.touches?.length === 1) {
      const dy = ev.touches[0].clientY - lastTouchY;
      if (dy > 10) cancelFollowBottom();
      lastTouchY = ev.touches[0].clientY;
    }
  };
  const onChatScroll = () => {
    if (disposed || isProgrammaticScroll || !chatScrollNode) return;
    // Only record user's true bottom gap when #chat dimensions are steady (NOT mid-keyboard/textarea resize!)
    if (
      chatScrollNode.clientHeight === trackedClientH &&
      chatScrollNode.offsetHeight === trackedOffsetH &&
      chatScrollNode.clientWidth === trackedClientW
    ) {
      savedBottomGap = Math.max(0, chatScrollNode.scrollHeight - chatScrollNode.clientHeight - chatScrollNode.scrollTop);
      trackedScrollH = chatScrollNode.scrollHeight;
      if (isGenerating && !followBottomActive && savedBottomGap <= 18) {
        followBottomActive = true;
      }
    }
  };

  const chatScrollNode = getChatScrollEl();
  let chatResizeObs = null;
  if (chatScrollNode) {
    snapshotChatScrollMetrics(chatScrollNode);
    chatScrollNode.addEventListener('wheel', onChatWheel, { passive: true });
    chatScrollNode.addEventListener('touchstart', onChatTouchStart, { passive: true });
    chatScrollNode.addEventListener('touchmove', onChatTouchMove, { passive: true });
    chatScrollNode.addEventListener('scroll', onChatScroll, { passive: true });

    if (typeof host.ResizeObserver === 'function') {
      // Neutralizes SillyTavern RossAscends-mods.js chatBlockResizeObserver's broken `scrollTop -= deltaHeight`
      // both synchronously and in post-observer microtask (still pre-paint!) regardless of observer registration order.
      const bindChatResizeObserver = () => {
        if (disposed || !chatScrollNode) return;
        if (chatResizeObs) {
          try { chatResizeObs.disconnect(); } catch (_) {}
        }
        chatResizeObs = new host.ResizeObserver(() => {
          if (disposed || !chatScrollNode) return;
          const newW = chatScrollNode.clientWidth;
          const newH = chatScrollNode.clientHeight;
          const newOffH = chatScrollNode.offsetHeight;
          const newScrollH = chatScrollNode.scrollHeight;

          const heightChanged = (newH !== trackedClientH) || (newOffH !== trackedOffsetH);
          const widthChanged = (newW !== trackedClientW) && trackedClientW > 0;
          const maxTop = Math.max(0, newScrollH - newH);

          let enforceTop = null;
          if (followBottomActive) {
            enforceTop = maxTop;
            savedBottomGap = 0;
          } else if (heightChanged && !widthChanged && Math.abs(newScrollH - trackedScrollH) < 36) {
            const targetGap = savedBottomGap <= 28 ? 0 : savedBottomGap;
            enforceTop = Math.max(0, Math.min(maxTop, maxTop - targetGap));
          } else if (savedBottomGap <= 28) {
            enforceTop = maxTop;
            savedBottomGap = 0;
          } else {
            savedBottomGap = Math.max(0, newScrollH - newH - chatScrollNode.scrollTop);
          }

          trackedClientW = newW;
          trackedClientH = newH;
          trackedOffsetH = newOffH;
          trackedScrollH = newScrollH;

          if (enforceTop !== null) {
            const applyEnforce = () => {
              if (disposed || !chatScrollNode) return;
              const liveMax = Math.max(0, chatScrollNode.scrollHeight - chatScrollNode.clientHeight);
              const clamped = followBottomActive ? liveMax : Math.max(0, Math.min(liveMax, enforceTop));
              if (Math.abs(chatScrollNode.scrollTop - clamped) > 1) {
                isProgrammaticScroll = true;
                chatScrollNode.scrollTop = clamped;
                isProgrammaticScroll = false;
              }
            };
            applyEnforce();
            if (typeof queueMicrotask === 'function') {
              queueMicrotask(applyEnforce);
            }
          }
        });
        chatResizeObs.observe(chatScrollNode);
      };

      bindChatResizeObserver();
      if (initCtx.eventSource?.on) {
        const evReady = evTypes.APP_READY || 'app_ready';
        initCtx.eventSource.on(evReady, bindChatResizeObserver);
        boundEvents.push([evReady, bindChatResizeObserver]);
      }
    }
  }

  let inputTimer = null;
  const onTextareaPreInteract = () => {
    if (!chatScrollNode || followBottomActive) return;
    if (
      chatScrollNode.clientHeight === trackedClientH &&
      chatScrollNode.offsetHeight === trackedOffsetH
    ) {
      savedBottomGap = Math.max(0, chatScrollNode.scrollHeight - chatScrollNode.clientHeight - chatScrollNode.scrollTop);
      trackedScrollH = chatScrollNode.scrollHeight;
    }
  };
  const onTextareaInput = () => {
    refreshActionCardHighlights();
    host.clearTimeout(inputTimer);
    inputTimer = host.setTimeout(() => syncDatabaseAndPrompt(false), 220);
  };
  const sendTa = doc.querySelector('#send_textarea');
  if (sendTa) {
    sendTa.addEventListener('focusin', onTextareaPreInteract, { passive: true });
    sendTa.addEventListener('beforeinput', onTextareaPreInteract, { passive: true });
    sendTa.addEventListener('input', onTextareaInput);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelFollowBottom();
    host.clearTimeout(renderTimer);
    host.clearTimeout(inputTimer);
    if (chatResizeObs) {
      try { chatResizeObs.disconnect(); } catch (_) {}
      chatResizeObs = null;
    }
    if (sendTa) {
      sendTa.removeEventListener('focusin', onTextareaPreInteract);
      sendTa.removeEventListener('beforeinput', onTextareaPreInteract);
      sendTa.removeEventListener('input', onTextareaInput);
    }
    if (chatScrollNode) {
      chatScrollNode.removeEventListener('wheel', onChatWheel);
      chatScrollNode.removeEventListener('touchstart', onChatTouchStart);
      chatScrollNode.removeEventListener('touchmove', onChatTouchMove);
      chatScrollNode.removeEventListener('scroll', onChatScroll);
    }
    for (const [ev, fn] of boundEvents) {
      try { initCtx.eventSource.removeListener(ev, fn); } catch (_) {}
    }
    doc.querySelectorAll('#chat .apoc-vault-root, #chat .apoc-base-overview-root').forEach(n => n.remove());
    clearAllExtensionPrompts(st.getContext());
    if (host[RUNTIME_KEY]?.dispose === dispose) delete host[RUNTIME_KEY];
  }

  host[RUNTIME_KEY] = { version: DB_VERSION, dispose, getDb: () => activeDb, rescan: () => syncDatabaseAndPrompt(true) };
  window.addEventListener('pagehide', dispose, { once: true });
  scheduleRender();
})();
