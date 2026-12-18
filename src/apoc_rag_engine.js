// META: {"id":"apoc-v31-universal-rag-vault","name":"末日大世界 正式版 · 通用八表#ID档案库、4D路由与聚集点海陆空态势引擎","enabled":true,"type":"script"}
/* ============================================================================
 * Apocalypse World Release V1.0 · Universal 8-Table Auto-DB, Cross-Table Self-Healing, Calibrated Natural Dialogue RAG,
 * NPC Heritage × Personality Speech Micro-Tuning, Stepped Implicit-Cache Window,
 * Local 0-Token [BASE] Panoramic Dashboard & [VAULT] Atlas Engine
 * - 100% Blank-Canvas Universal (Zero save-specific names or playstyle bias)
 * - Per-Chat Isolated Storage (chatMetadata.apoc_v31_db) + Deterministic Replay
 * - Non-Destructive NPC Profile Split: Locked genderAge + heritage (人种/族裔)
 *   + permanent personality/voice (性格与专属语态) + dynamic note (最新近况)
 * - Dual-Layer Non-Destructive SITE Storage (baseSpec permanent + liveNote dynamic)
 * - Block-Aligned 18~30 Round Stepped Implicit-Cache Window (Golden Tier) + Pinned Floor 1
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
  const DB_VERSION = '2.3.16';
  const AUDIT_INTERVAL_ROUNDS = 30;
  const MAX_AUDIT_DESTRUCTIVE = 120;
  const MAX_AUDIT_CREATES = 12;
  const D0_UTC_MS = Date.UTC(2019, 7, 18);       // 2019-08-18 (D+0 Global Outbreak)
  const D_BREACH_UTC_MS = Date.UTC(2019, 7, 4);  // 2019-08-04 (D-14 Permafrost Breach)
  const AI_CAPABLE_TECH_RE = /(?:斯塔克|漫威尖端工程智慧|\bStark\b|离线战术\s*AI\s*中枢|保护伞[·･]?生物工程|红后|流浪地球[·･]?重核聚变|550W|\bMOSS\b|黑墙协议|STC\s*黄金时代|瑞克[·･]?跨维度|韦恩巅峰智慧|兄弟眼|卢瑟[·･]?莱克斯|新神族母盒|里德[·･]?理查兹|毁灭博士|布尔玛[·･]?万能胶囊|盖洛博士)/i;
  const BLACK_TECH_RE = /(?:斯塔克|漫威尖端工程智慧|\bStark\b|保护伞|流浪地球|重核聚变|黑墙协议|STC\s*黄金时代|瑞克[·･]?跨维度|韦恩巅峰智慧|卢瑟|母盒|理查兹|毁灭博士|万能胶囊|盖洛博士|振金|瓦坎达|超兵血清|超级士兵|三体|执剑人|高达|大蛇丸|炼金术|钢之炼金|黑科技|科幻蓝图|赛博义体|纳米科技)/i;
  const SUPERPOWER_OR_BLOODLINE_RE = /(?:规则异能|欧米茄|异能|超凡血脉|战斗血脉|神族血脉|赛亚人|氪星|祖国人|黑光生物原体|黑光病毒|黑光(?:原体|演化)|共生体|化合物\s*V|写轮眼|轮回眼|白眼|念力|电磁权能|磁场转动|金属操控|元素掌控|空间异能|时间异能|时间凝滞|雷电异能|冰霜异能|火焰异能|重力操控|心灵感应|精神控制|灵能|原力|查克拉|霸气|呼吸法|古武|武道|国术|内力|真气|修真|基因锁|基因种子|阿斯塔特|秘术|不死自愈|超速再生|神速力|绿灯|半神|威斯克|斯安威斯坦|无下限|限制器|替身|新人类|天与咒缚|阿克曼|王之财宝|阿瓦隆|镜花水月|幽影)/i;
  const STORAGE_SPACE_RE = /(?:无限储物空间|随身储物空间|随身空间|随身生态空间|次元空间|异空间|维度舱|折叠空间|时间静止[^，。；\n]{0,8}空间|万能胶囊)/;
  const UNAMBIGUOUS_MIL_TACTICAL_RE = /(?:夜视(?:仪|测距|双筒|镜)|热成像瞄具|全脸化学防毒面具|防弹插板|战术携行背心|反无人机|跳频加密.*电台|加密军用.*电台|防刺防割.*作训服|痕量危化爆炸物)/i;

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
    { tag: 'dom_law', re: /(?:法律|法理|宪章|律所|律师|合规|条约|备忘录|户籍|牌照|签证|护照|地籍|行政|秘书|排班|猎头|人资|人力资源|人事|纠纷)/i },
    { tag: 'dom_comm', re: /(?:通信|卫星|雷达站|SAR|VSAT|电台|对讲机|短波|中波|光纤|局域网|内网|专网|集群通信|服务器|超算|广播)/i }
  ];

  const NSFW_INTENT_RE = /(?:^\s*(?:选|选择|执行)?\s*(?:[1-4][\s,，、/+]+)*[56](?:[\s,，、/+]+[1-9])*(?=[\s.。、,，!！:：（）()\[【]|$)|\[执行行动[56]\]|亲吻|热吻|吻住|拥吻|舌吻|深吻|吻上|抚摸|爱抚|揉捏|揉胸|摸胸|摸奶|揉奶|吃奶|吸奶|褪衣|脱衣(?!查伤|检疫|检查|消杀)|解开衣扣|解扣|撕开丝袜|黑丝[^，。；\n]{0,8}(?:撕|摸|揉)|侍寝|侍奉|(?<![对港路山隘缺])口交(?![接易火战汇])|口活|深喉|口爆|吞精|颜射|乳交|足交|腿交|素股|指奸|扣穴|抠穴|同床|同眠|(?:邀|留(?![在守驻意])|陪(?![同伴][^，。；\n]{0,8}(?:验|视察|巡)))[\u4e00-\u9fa5·]{1,8}(?:同室|同房|同床|共宿)*(?:留宿|过夜)|与[\u4e00-\u9fa5·]{1,8}(?<!工程师|顾问|技师|队长|专家|医生|警卫|队员|下属|代表|团队|人员)(?:同室|同房|同床|共宿)*(?:留宿|过夜)|(?:留宿|过夜)[^，。；\n]{0,10}(?:缠绵|温存|同床|共枕|侍寝|共浴|亲热|微醺)|陪睡|睡她|共度良宵|共度今宵|耳鬓厮磨|相拥而眠|抱上床|抱进卧室|抵在门后|(?:去|回|入)[^，。；\n]{0,8}(?:卧房|卧室|房间)[^，。；\n]{0,8}(?:留宿|过夜|陪)|推倒|做爱|性爱|交欢|欢爱|打炮|操弄(?!金属|磁|电磁|元素|机械|火焰|重力|舆论|市场|数据|程序)|(?:(?:操|肏)(?:她|你|哭|翻|进|死|爽|烂)|干(?:她|你|哭|进|烂))|抽插|后入|骑乘|坐莲|内射|射精|潮吹|双飞|共侍|亲热|情欲|挑逗|勾引|缠绵|娇喘|浪叫|淫语|淫水|肉棒|鸡巴|小穴|骚穴|嫩穴|阴蒂|乳头|奶子|亲密互动|亲密接触|春宵|宠幸|调情|亲密戏|NSFW|上床|温存(?!道别|辞行|一笑|微笑|目光|语气|语调|笑意)|床笫|共浴|同浴|鸳鸯浴|(?:泡澡|洗澡|泡温泉|温泉(?!供暖|水泵|管道|机房|换热|池共))[^，。；\n]{0,10}(?:喊|叫(?!人检修|来检修)|邀|陪|同|共|一起|揽|摸|吻)|(?:喊|叫|邀|带)[^，。；\n]{0,10}(?:一起泡|泡澡|泡温泉|共浴|同浴)|夜宵[^，。；\n]{0,10}(?:私密|微醺|拉近)|小酌[^，。；\n]{0,10}(?:私密|微醺|拉近))/i;
  const ANATOMY_SPLIT_RE = /(?:(?:(?<!\d)(?:[2-4][02468]|[6-9][05])[A-H](?![A-Za-z°℃\d]|保险丝|空开|断路器|电流|充电|插座|熔断|继电器|开关|电池|安培|导线|电缆)|罩杯|胸乳|乳房|奶子|乳晕|乳头|乳首|芳草|阴唇|外阴|私处|小穴|骚穴|嫩穴|花核|阴蒂|蜜穴|甬道|白虎|毛发修剪)[^。；|｜\n]*)/g;

  const NSFW_PART_SCHEMA = [
    { key: 'lipsNeck',  label: '唇舌与颈锁', labelRe: /^(?:唇舌|唇齿|口腔|颈锁|耳颈)/, clauseRe: /(?:唇|香舌|舌尖|口腔|深喉|脖颈|颈侧|耳垂|耳后|锁骨|天鹅颈|吻痕)/ },
    { key: 'breasts',   label: '胸乳轮廓',   labelRe: /^(?:胸乳|胸部|双峰|乳房|奶子)/, clauseRe: /(?:(?<!\d)(?:[2-4][02468]|[6-9][05])[A-H](?![A-Za-z°℃\d]|保险丝|空开|断路器|电流|充电|插座|熔断|继电器|开关|电池|安培|导线|电缆)|罩杯|胸乳|胸部|双峰|乳房|奶子|胸型|乳沟|水滴形|雪乳|乳肉)/ },
    { key: 'nipples',   label: '乳首与乳晕', labelRe: /^(?:乳首|乳头|奶头|乳晕)/,     clauseRe: /(?:乳晕|乳头|奶头|乳首|乳尖|蒙氏|红豆|茱萸)/ },
    { key: 'waistHips', label: '腰腹与臀腿', labelRe: /^(?:腰腹|臀部|腰臀|臀腿)/,     clauseRe: /(?:纤腰|腰窝|腰臀|小腹|臀瓣|蜜桃臀|翘臀|臀肉|臀浪|大腿|腿根|黑丝|玉足|足趾|脚踝)/ },
    { key: 'vulva',     label: '外阴与花核', labelRe: /^(?:外阴|私处外阴|花核|阴蒂|阴阜)/, clauseRe: /(?:芳草|阴毛|白虎|毛发|外阴|阴阜|阴唇|花唇|花核|阴蒂|私处)/ },
    { key: 'vagina',    label: '幽径与蜜液', labelRe: /^(?:小穴|骚穴|嫩穴|幽径|甬道|内壁)/, clauseRe: /(?:小穴|骚穴|嫩穴|蜜穴|幽径|甬道|内壁|媚肉|肉褶|褶皱|G点|花心|宫口|子宫口|紧致|紧窄|淫水|潮吹|爱液|蜜液|蜜汁|水声|拉丝|绞紧|吸附|内射|溢精)/ },
    { key: 'scentVibe', label: '体香与微态', labelRe: /^(?:体香|淫态|微态|气息|肤质|情动)/, clauseRe: /(?:体香|冷香|香气|汗液|香汗|肤质|肌肤|潮红|喘息|娇喘|浪叫|淫语|闷哼|哭腔|眼神|失焦|媚态)/ }
  ];

  const MIL_EQUIP_HINT_RE = /(?:战机|战斗机|攻击机|轰炸机|武装|军规(?!级精密工业)|军用|军工|装甲|防弹|防雷|防暴|防刺|突击|特勤|战术|侦察|特种作战|察打一体|电子战|电磁压制|反无人机|MPP|黑鹰|支奴干|电磁轨道|近防炮|高炮|无后坐力炮|火炮|舰炮|武器站|防空|导弹|火箭|机炮|SMASH|STAMP|SARP|重机枪|通用机枪|班用机枪|机枪|冲锋枪|自动榴弹|榴弹|迫击炮|狙击|步枪|卡宾枪|手枪|左轮|霰弹|反坦克|标枪|古斯塔夫|RPG|实弹|弹药|炸药|C-4|TNT|手雷|震撼弹|雷达|ACAR|防潜|声呐|夜视|热瞄|(?<!工业)热成像(?!检漏)|加密.*(?:基站|电台)|战甲|外骨骼|Mark-|Mk-|诱敌播音|巡逻艇|导弹艇|护卫舰|驱逐舰|潜艇|战马防咬甲|复合弓|反曲弓|战弓|强弩|消防斧|太平斧|撬棍|砍刀|战术刀|警棍|\b(?:UH-\d+|CH-\d+|AR-\d+|M4A?\d*|M16A?\d*|AK-\d+|MP5|MP7|MPT-\d+|HAR-\d+|M1151|M1165|M113|FMTV|HEMTT)\b)/i;
  const MIL_TEAM_HINT_RE = /(?:军事|陆战队|特勤|特种|突击队|防卫营|特遣|步兵|警卫队|安保队|护卫队|巡逻队|民兵|骑马|武装|防空|作战|宪兵|炮兵|工兵|狙击组)/i;

  function normPipe(line) {
    return String(line || '').replace(/｜/g, '|').replace(/⚓/g, '').trim();
  }


  // =========================================================================
  // V2.0 Dual-Layer Verification Core: Immutable Entity #ID + Audit Patch Engine
  // =========================================================================
  const ENTITY_TABLE_PREFIX = {
    npcs: 'P',
    teams_civ: 'TC',
    teams_mil: 'TM',
    equips_civ: 'EC',
    equips_mil: 'EM',
    sites: 'S',
    nodes: 'ND'
  };

  function ensureIdSeqObj(db) {
    if (!db._idSeq || typeof db._idSeq !== 'object') {
      db._idSeq = { P: 0, TC: 0, TM: 0, EC: 0, EM: 0, S: 0, ND: 0 };
    }
    for (const p of ['P', 'TC', 'TM', 'EC', 'EM', 'S', 'ND']) {
      if (!Number.isInteger(db._idSeq[p]) || db._idSeq[p] < 0) db._idSeq[p] = 0;
    }
    return db._idSeq;
  }

  function assignEntityId(db, tableName, rec) {
    if (!rec || typeof rec !== 'object') return '';
    const prefix = ENTITY_TABLE_PREFIX[tableName];
    if (!prefix) return '';
    const seq = ensureIdSeqObj(db);
    const mapObj = db ? db[tableName] : null;
    const usedNums = new Set();
    if (mapObj) {
      for (const o of Object.values(mapObj)) {
        if (!o || o === rec || typeof o.id !== 'string') continue;
        const om = o.id.match(/^([A-Z]{1,2})0*(\d+)$/i);
        if (om && om[1].toUpperCase() === prefix) {
          const onum = parseInt(om[2], 10);
          if (onum > 0) usedNums.add(onum);
        }
      }
    }
    if (rec.id && typeof rec.id === 'string') {
      const m = rec.id.trim().match(/^([A-Z]{1,2})0*(\d+)$/i);
      const num = m ? parseInt(m[2], 10) : 0;
      const collided = num <= 0 || usedNums.has(num);
      const jumpOk = num <= Math.max(seq[prefix] + 200, 9999);
      if (m && m[1].toUpperCase() === prefix && !collided && jumpOk) {
        if (num > seq[prefix]) seq[prefix] = num;
        rec.id = prefix + String(num).padStart(2, '0');
        return rec.id;
      }
      rec.id = undefined;
    }
    let nextNum = seq[prefix] + 1;
    while (usedNums.has(nextNum)) nextNum += 1;
    seq[prefix] = nextNum;
    rec.id = prefix + String(nextNum).padStart(2, '0');
    return rec.id;
  }

  function ensureAllEntityIds(db) {
    if (!db) return;
    const seq = ensureIdSeqObj(db);
    for (const tbl of ['npcs', 'teams_civ', 'teams_mil', 'equips_civ', 'equips_mil', 'sites', 'nodes']) {
      const prefix = ENTITY_TABLE_PREFIX[tbl];
      const mapObj = db[tbl] || {};
      const seenNums = new Set();
      const needsAssign = [];
      // First pass: register all unique valid IDs without shifting later valid records
      for (const rec of Object.values(mapObj)) {
        if (!rec || typeof rec !== 'object') continue;
        const m = (typeof rec.id === 'string') ? rec.id.trim().match(/^([A-Z]{1,2})0*(\d+)$/i) : null;
        const num = m ? parseInt(m[2], 10) : 0;
        if (m && m[1].toUpperCase() === prefix && num > 0 && !seenNums.has(num)) {
          seenNums.add(num);
          if (num > seq[prefix]) seq[prefix] = num;
          rec.id = prefix + String(num).padStart(2, '0');
        } else {
          rec.id = undefined;
          needsAssign.push(rec);
        }
      }
      // Second pass: assign fresh monotonic IDs to missing/colliding records
      for (const rec of needsAssign) {
        let nextNum = seq[prefix] + 1;
        while (seenNums.has(nextNum)) nextNum += 1;
        seq[prefix] = nextNum;
        seenNums.add(nextNum);
        rec.id = prefix + String(nextNum).padStart(2, '0');
      }
    }
  }

  function parseEntityIdToken(rawStr) {
    const s = String(rawStr || '').trim();
    if (!s) return { id: '', cleanText: '' };
    // Match "[EM12] 型号", "[#EM12]型号", "【#EM12】型号", "#EM12 型号", or standalone "EM12" / "[EM12]"
    const leadM = s.match(/^(?:[\[\［【]\s*#?([A-Z]{1,2}\d{1,4})\s*[\]\］】]|#([A-Z]{1,2}\d{1,4}))(?:\s+|(?=[\u4e00-\u9fa5A-Za-z0-9「『“"（(【［《]))(.*)$/i);
    if (leadM) {
      const rawId = (leadM[1] || leadM[2] || '').toUpperCase();
      const pm = rawId.match(/^([A-Z]{1,2})0*(\d+)$/);
      const id = (pm && parseInt(pm[2], 10) > 0) ? (pm[1] + String(parseInt(pm[2], 10)).padStart(2, '0')) : '';
      if (id) return { id, cleanText: (leadM[3] || '').trim() };
    }
    const exactM = s.match(/^[\[\［【]?\s*#?((?:P|TC|TM|EC|EM|S|ND)\d{1,4})\s*[\]\］】]?$/i);
    if (exactM) {
      const rawId = exactM[1].toUpperCase();
      const pm = rawId.match(/^([A-Z]{1,2})0*(\d+)$/);
      const id = (pm && parseInt(pm[2], 10) > 0) ? (pm[1] + String(parseInt(pm[2], 10)).padStart(2, '0')) : '';
      if (id) return { id, cleanText: '' };
    }
    return { id: '', cleanText: s };
  }

  function stripEntityIdTag(rawStr) {
    const parsed = parseEntityIdToken(rawStr);
    return parsed.cleanText || (parsed.id ? '' : String(rawStr || '').trim());
  }

  function normalizeEntityIdQuery(id) {
    const cleaned = String(id || '').replace(/[\[\]\［\］【】#\s]+/g, '').toUpperCase();
    const pm = cleaned.match(/^([A-Z]{1,2})0*(\d+)$/);
    if (pm && parseInt(pm[2], 10) > 0) return pm[1] + String(parseInt(pm[2], 10)).padStart(2, '0');
    return cleaned;
  }

  function findKeyByEntityId(mapObj, id) {
    if (!mapObj || !id) return '';
    const target = normalizeEntityIdQuery(id);
    if (!target) return '';
    for (const [k, rec] of Object.entries(mapObj)) {
      if (rec && normalizeEntityIdQuery(rec.id) === target) return k;
    }
    return '';
  }

  function findRecordAcrossTablesById(db, id) {
    if (!db || !id) return null;
    const target = normalizeEntityIdQuery(id);
    if (!target) return null;
    for (const tbl of ['npcs', 'teams_civ', 'teams_mil', 'equips_civ', 'equips_mil', 'sites', 'nodes']) {
      const k = findKeyByEntityId(db[tbl], target);
      if (k) return { table: tbl, key: k, record: db[tbl][k] };
    }
    return null;
  }

  function cleanKey(s) {
    return stripEntityIdTag(String(s || ''))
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

  function joinTailParts(parts, startIdx, skipUnchanged = false) {
    if (!Array.isArray(parts) || parts.length <= startIdx) return '';
    return parts.slice(startIdx)
      .map(s => String(s || '').trim())
      .filter(s => s && (!skipUnchanged || !isUnchangedToken(s)))
      .join(' ｜ ');
  }

  function sliceAtBoundary(raw, maxLen, minKeep = 0) {
    const s = String(raw || '').trim();
    if (s.length <= maxLen) return s;
    const sliced = s.slice(0, maxLen);
    const floorKeep = minKeep || Math.floor(maxLen * 0.6);
    const lastSep = Math.max(
      sliced.lastIndexOf('；'), sliced.lastIndexOf('｜'),
      sliced.lastIndexOf('，'), sliced.lastIndexOf('、'),
      sliced.lastIndexOf('）'), sliced.lastIndexOf(')')
    );
    if (lastSep >= floorKeep) {
      return sliced.slice(0, lastSep + ((sliced[lastSep] === '）' || sliced[lastSep] === ')') ? 1 : 0)).trim();
    }
    return sliced.trim();
  }

  function stripApocCotBlocks(text) {
    return String(text || '').replace(/<details\b[^>]*\b(?:custom-)?apoc-cot\b[^>]*>[\s\S]*?(?:<\/details>|$)/gi, '');
  }

  function isMinorNpc(npc) {
    const ga = String(npc?.genderAge || '');
    const m = ga.match(/(?:^|[·･•\s])(\d{1,3})\s*(?:岁|$)/) || ga.match(/(\d{1,3})\s*岁/);
    if (!m) return false;
    const age = parseInt(m[1], 10);
    return Number.isFinite(age) && age < 18;
  }

  function normalizeRomanTokens(str) {
    const map = { 'Ⅰ': '1', 'Ⅱ': '2', 'Ⅲ': '3', 'Ⅳ': '4', 'Ⅴ': '5', 'Ⅵ': '6', 'Ⅶ': '7', 'Ⅷ': '8', 'Ⅸ': '9', 'Ⅹ': '10' };
    return String(str || '').replace(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]/g, ch => map[ch] || ch);
  }

  function extractSlidingShingles(str) {
    const s = String(str || '').toLowerCase();
    const out = new Set();
    const runs = s.match(/[\u4e00-\u9fff]+|[a-z0-9]{2,}/g) || [];
    for (const r of runs) {
      if (/^[a-z0-9]+$/.test(r)) {
        out.add(r);
      } else if (r.length >= 2) {
        for (let i = 0; i < r.length - 1; i++) out.add(r.slice(i, i + 2));
      }
    }
    return out;
  }

  function isEntityIdNameCompatible(existingName, incomingName, tableName, extra = {}) {
    const aRaw = cleanKey(existingName || '');
    const bRaw = cleanKey(incomingName || '');
    if (!aRaw || !bRaw) return true;
    if (aRaw === bRaw) return true;
    if (tableName === 'npcs') {
      const ca = canonicalNpcName(aRaw), cb = canonicalNpcName(bRaw);
      if (!ca || !cb) return true;
      if (ca === cb || ca.includes(cb) || cb.includes(ca)) return true;
      const sa = ca.split('·')[0], sb = cb.split('·')[0];
      return sa.length >= 2 && sa === sb && (ca.length <= 4 || cb.length <= 4);
    }
    if (tableName === 'teams_civ' || tableName === 'teams_mil') {
      const isMil = tableName === 'teams_mil';
      if (typeof isSameTeamEntity === 'function' && isSameTeamEntity(aRaw, bRaw, isMil)) return true;
      if (extra.existingLeader && extra.incomingLeader && !isUnchangedToken(extra.incomingLeader)) {
        const pA = canonicalNpcName(String(extra.existingLeader).replace(/[（(][^）)]*[）)]/g, '').split(/[/／与及和、,，]/)[0]);
        const pB = canonicalNpcName(String(extra.incomingLeader).replace(/[（(][^）)]*[）)]/g, '').split(/[/／与及和、,，]/)[0]);
        if (pA && pB && pA === pB) {
          const dA = getDomainTags(aRaw + ' ' + (extra.existingBlob || ''));
          const dB = getDomainTags(bRaw + ' ' + (extra.incomingBlob || ''));
          if (!dA.size || !dB.size || [...dA].some(d => dB.has(d))) return true;
        }
      }
      const sa = stripGenericTeamAffixes(aRaw), sb = stripGenericTeamAffixes(bRaw);
      const tA = extractSlidingShingles(sa), tB = extractSlidingShingles(sb);
      let hits = 0;
      for (const t of tA) if (tB.has(t)) hits++;
      return hits >= 1 && hits / Math.max(1, Math.min(tA.size, tB.size)) >= 0.34;
    }
    if (tableName === 'equips_civ' || tableName === 'equips_mil') {
      const sigA = extractModelSignature(aRaw), sigB = extractModelSignature(bRaw);
      if (sigA && sigB) return sigA === sigB;
      const rA = (normalizeRomanTokens(aRaw.replace(/[（(][^）)]*[）)]/g, '')).match(/[-－—·]([1-9])(?:型|号|代)?/) || [])[1] || '';
      const rB = (normalizeRomanTokens(bRaw.replace(/[（(][^）)]*[）)]/g, '')).match(/[-－—·]([1-9])(?:型|号|代)?/) || [])[1] || '';
      if (rA && rB && rA !== rB) return false;
      const stripEq = s => String(s || '')
        .replace(/[（(][^）)]*[）)]/g, '')
        .replace(/(?:美国|德国|日本|瑞士|英国|法国|瑞典|加拿大|中国|荷兰|意大利|土耳其|军规|军用|民用|工业级|重型|轻型|便携式|全自动|多功能|高精|精密|双|单|套组|整机|系统|设备|装置|仪器|主机|平台)/g, '')
        .trim();
      const tA = extractSlidingShingles(stripEq(aRaw)), tB = extractSlidingShingles(stripEq(bRaw));
      let hits = 0;
      for (const t of tA) if (tB.has(t)) hits++;
      return hits >= 1 && (hits >= 2 || hits / Math.max(1, Math.min(tA.size, tB.size)) >= 0.45);
    }
    if (tableName === 'sites') {
      const sAName = aRaw.includes('::') ? cleanKey(aRaw.split('::')[0]) : '';
      const sBName = bRaw.includes('::') ? cleanKey(bRaw.split('::')[0]) : '';
      const zA = aRaw.includes('::') ? aRaw.split('::').pop() : aRaw;
      const zB = bRaw.includes('::') ? bRaw.split('::').pop() : bRaw;
      if (isSameWipTopic(zA, zB)) return true;
      const sA = normalizeZoneMatchSlug(zA), sB = normalizeZoneMatchSlug(zB);
      if (sA && sB && (sA === sB || (Math.min(sA.length, sB.length) >= 4 && (sA.includes(sB) || sB.includes(sA))))) return true;
      // Same-site WIP rename where main title and parenthetical subtitle were swapped (e.g. "A(B)" -> "B(A)")
      if (sAName && sBName && (sAName === sBName || sAName.includes(sBName) || sBName.includes(sAName))) {
        const fullStrip = s => String(s || '').replace(/(?:工程|建设|改造|施工|项目|规划|队列|计划|方案|总包|进度|竣工|已落成|在建|待建|首批|一期|二期|全套|综合|专项|独立|标准化|商业|工业级)/g, '');
        const tA = extractSlidingShingles(fullStrip(zA)), tB = extractSlidingShingles(fullStrip(zB));
        let hits = 0;
        for (const t of tA) if (tB.has(t)) hits++;
        if (hits >= 3) return true;
      }
      return false;
    }
    // nodes and generic fallback
    const stripGeo = s => String(s || '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .split('·').pop()
      .replace(/(?:国际机场|支线机场|空军基地|海军基地|军事基地|水上飞机基地|基地|机场|空港|码头|渡口|港口|大桥|公路|铁路|车站|编组站|中心|医院|水泥厂|工厂|厂房|仓库|小镇|市区|市中心|老城区|港湾|海峡|半岛|群岛|山谷|河谷|公园|旧址|旧坞)/g, '')
      .replace(/^(?:大|小|新|老|东|西|南|北|中)(?=[\u4e00-\u9fff]{2,})/, '')
      .trim();
    const gA = stripGeo(aRaw), gB = stripGeo(bRaw);
    if (!gA || !gB) return false;
    if (gA === gB || (Math.min(gA.length, gB.length) >= 2 && (gA.includes(gB) || gB.includes(gA)))) return true;
    const tA = extractSlidingShingles(gA), tB = extractSlidingShingles(gB);
    let hits = 0;
    for (const t of tA) if (tB.has(t)) hits++;
    return hits >= 1;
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
      firstDate: '',
      firstUtc: null,
      elapsedCalendarDays: null,
      currentDate: '',
      currentDDay: '',
      currentUtc: null,
      daysToBreach: null,
      _lastFloorDate: '',
      _latestNetWorthStr: '',
      _ownedSiteNames: [],
      _arrivedCallsigns: [],
      _mainHouseTracker: {},
      _hasStarkTech: false,
      _hasDailyCheckIn: false,
      _hasAnySystem: false,
      _hasStorageSpace: false,
      _hasSuperpowerOrBloodline: false,
      _todayCheckedIn: false,
      player_ledger: {
        originName: '',
        originGender: '',
        originAge: 0,
        title: '',
        home: '',
        combatTier: '',
        netWorth: '',
        keyReserves: '',
        systemStatus: '',
        updatedFloor: -1
      },
      _idSeq: { P: 0, TC: 0, TM: 0, EC: 0, EM: 0, S: 0, ND: 0 },
      _lastAuditMeta: null,
      ai_core: null,  // null | { online, name, hardware, network, persona, task, calibration, updatedFloor, updatedDate }
      npcs: {},       // key -> { name, genderAge, heritage, role, org, score, tier, location, look, personality, voice, note, trait, status, archived, updatedFloor, updatedDate, nsfw }
      teams_civ: {},  // key -> { name, category, leader, count, location, duty, state, updatedFloor, updatedDate }
      teams_mil: {},  // key -> { name, branch, commander, strength, deployment, gear, readiness, updatedFloor, updatedDate }
      equips_civ: {}, // key -> { model, category, count, spec, location, updatedFloor, updatedDate }
      equips_mil: {}, // key -> { model, category, count, loadout, location, originCiv, updatedFloor, updatedDate }
      sites: {},      // key -> { key, siteName, zoneName, stage: 'built'|'wip', pct, targetWindow, subScopes, baseSpec, liveNote, detail, updatedFloor, updatedDate }
      nodes: {},      // key -> { name, vector, threat, assets, status, era, updatedFloor, updatedDate }
      _postOutbreakFloor: -1,
      recent_undercurrents: [], // [{ floor, date, text }] last 3 distinct unresolved off-screen hooks
      recent_act_history: [],   // [{ floor, cards13: [{ num, text }], targets56: [name] }] last 3 turns' action cards (survives strip-old-panels)
      chronicle: []   // [{ id, date, place, summary, floor }]
    };
  }

  const FLOOR_ZERO_OPENER_RE = /(?:<div\s+class="apoc-(?:opener|wizard)|生存档案建立向导|生存档案启动终端|const\s+FIELD_IDS\s*=)/i;
  const HAS_BOTTOM_FLOOR_STRUCTURE_RE = /(?:<div\b[^>]*class="[^"]*\b(?:custom-)?apoc-(?:bar|act|undercurrent)\b|<details\b[^>]*class="[^"]*\b(?:custom-)?apoc-(?:self|npcs|aicore|jarvis|world|site|news|delta|base|status)\b|```(?:Delta|apoc-delta|Self|Bonds|NPCs|[1-6])\b|(?:^|\n)\s*(?:#{1,4}\s*|\*\*|▶\s*)(?:周边态势|当前据点|核心关系|个人状态))/i;
  const HAS_CLOSING_ACTION_CARDS_RE = /(?:<div\b[^>]*class="[^"]*\b(?:custom-)?apoc-act\b|```[1-6]\b)/i;

  function isMidProseTruncatedAiFloor(mesText) {
    const t = String(mesText || '').trim();
    if (!t || FLOOR_ZERO_OPENER_RE.test(t)) return false;
    if (t.length < 40 && !/<details\b[^>]*apoc-cot/i.test(t) && !/[\u4e00-\u9fa5]{10}/.test(t)) return false;
    return !HAS_BOTTOM_FLOOR_STRUCTURE_RE.test(t);
  }

  function isIncompleteTruncatedAiFloor(mesText) {
    const t = String(mesText || '').trim();
    if (!t || FLOOR_ZERO_OPENER_RE.test(t)) return false;
    if (isMidProseTruncatedAiFloor(t)) return true;
    const hasCot = /<details\b[^>]*class="[^"]*\b(?:custom-)?apoc-cot\b/i.test(t);
    if (hasCot && !HAS_CLOSING_ACTION_CARDS_RE.test(t)) {
      return true;
    }
    const openDetails = (t.match(/<details\b/gi) || []).length;
    const closeDetails = (t.match(/<\/details>/gi) || []).length;
    if (openDetails > closeDetails) return true;
    const actIdx = t.search(/<div\b[^>]*class="[^"]*\b(?:custom-)?apoc-act\b/i);
    if (actIdx >= 0 && !/<\/div>/i.test(t.slice(actIdx))) return true;
    return false;
  }

  const APOC_BAR_RE = /<div\b[^>]*class=["'][^"']*\b(?:custom-)?apoc-bar\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i;

  function extractFloorTimelineMeta(mesText) {
    const t = String(mesText || '');
    const bodyNoCot = stripApocCotBlocks(t);
    const barM = ((bodyNoCot.match(APOC_BAR_RE) || [])[1] || '').replace(/<[^>]+>/g, '');
    const cotM = (t.match(/【时空(?:与耗时)?】([^\n]+)/) || [])[1] || '';
    const wldM = (bodyNoCot.match(/\*\*时间[^*\n]{0,8}\*\*[：:]\s*([^\n]+)/) || [])[1] || '';
    const headerSrc = `${barM}\n${cotM}\n${wldM}`;
    const dm = headerSrc.match(/(20\d{2})[.年/-](\d{1,2})[.月/-](\d{1,2})/);
    let dateStr = '', utcMs = null, dDayStr = '', daysToBreach = null;
    if (dm) {
      const y = Number(dm[1]), mo = Number(dm[2]), da = Number(dm[3]);
      const maxDa = (mo >= 1 && mo <= 12) ? new Date(Date.UTC(y, mo, 0)).getUTCDate() : 0;
      if (mo >= 1 && mo <= 12 && da >= 1 && da <= maxDa) {
        utcMs = Date.UTC(y, mo - 1, da);
        dateStr = `${y}.${String(mo).padStart(2, '0')}.${String(da).padStart(2, '0')}`;
        const diffD0 = Math.round((utcMs - D0_UTC_MS) / 86400000);
        dDayStr = diffD0 >= 0 ? `D+${diffD0}` : `D${diffD0}`;
        daysToBreach = Math.round((D_BREACH_UTC_MS - utcMs) / 86400000);
      }
    }
    const netM = bodyNoCot.match(/总(?:净)?资产(?:跃至|推至|升至|破|达|至|约|近)?\s*\**(\d[\d,.]*\s*(?:万亿|千亿|百亿|十亿|亿|千万|百万|十万|万)?\s*(?:美元|美金|加元|人民币|RMB|元|欧元|英镑|瑞郎|日元|港元|港币|澳元|新元)?)/i) ||
      barM.match(/(?:总资产|净资产|净值|总净资产)约?\s*(\d[\d,.]*\s*(?:万亿|千亿|百亿|十亿|亿|千万|百万|十万|万)?\s*(?:美元|美金|人民币|RMB|元|加元|欧元|英镑|瑞郎|日元|港元|港币|澳元|新元)?)/i) ||
      bodyNoCot.match(/总计约\s*\*\*(\d[\d,.]*\s*(?:亿|万)(?:美元|美金|人民币|元|欧元|英镑|瑞郎|港元|日元|加元))\*\*等价净资产/);
    let netWorthStr = netM ? netM[1].replace(/\s+/g, '') : '';
    if (netWorthStr && /亿$/.test(netWorthStr) && /美元|USD/i.test(headerSrc + bodyNoCot.slice(0, 800))) {
      netWorthStr += '美元';
    }
    // Authoritative UTC check whenever YYYY.MM.DD is parsed; fallback regex strictly excludes "(距 D+0 ...)" & D-X lines!
    const isPostOutbreak = (utcMs !== null)
      ? (utcMs >= D0_UTC_MS)
      : /(?:【时空(?:与耗时)?】\s*(?!.*?(?:\bD-\d+\b|(?:距离?|离|距今|至|到|倒计时|尚余|仅余|剩余|只剩|还剩|还有|不足)\s*D\+0\b))[^\n]*?\bD\+\d+\b|\*\*时间[^*\n]{0,8}\*\*[：:]\s*(?!.*?(?:\bD-\d+\b|(?:距离?|离|距今|至|到|倒计时|尚余|仅余|剩余|只剩|还剩|还有|不足)\s*D\+0\b))[^\n]*?\bD\+\d+\b)/.test(t) ||
        /^\s*◆?\s*(?!.*?(?:\bD-\d+\b|(?:距离?|离|距今|至|到|倒计时|尚余|仅余|剩余|只剩|还剩|还有|不足)\s*D\+0\b))[^|｜\n]*?\bD\+\d+\b/.test(barM);
    const hasDailyCheckIn = /(?:每日打卡系统|每日签到系统)/.test(bodyNoCot);
    const sysCheckInHit = /<div\b[^>]*class=["'][^"']*\b(?:custom-)?apoc-sys\b[^"']*["'][^>]*>[\s\S]*?(?:打卡|签到)[\s\S]*?<\/div>/i.test(bodyNoCot);
    const explicitNotCheckedIn = /(?:今日尚未打卡|当日尚未打卡|今日额度未用|未抢抽当日额度|今日可主动打卡)/.test(bodyNoCot) && !sysCheckInHit;
    const todayCheckedIn = !explicitNotCheckedIn && (
      sysCheckInHit ||
      /(?:今日[\d.月日\s~～-]{0,16}额度已用|今日[\d.月日\s]{0,12}(?:已打卡|打卡已)|今日打卡已(?:于早间|于清晨|于上午|于午夜|于零点|完成)?结算|当日打卡已(?:于上轮|完成)?|已完成\s*20\d{2}[./-]\d{1,2}[./-]\d{1,2}\s*打卡|冷却中[^)\n]{0,24}?(?:明日|次日|00:00|零点)[^)\n]{0,10}?刷新|明日[\d.年月日\s]{0,16}?00:00刷新|批结[^)\n]{0,24}?(?:独立|例行|静默)?打卡|(?:连续|累计|跨期)\s*\d+\s*个?(?:自然)?[天日次][^)\n]{0,18}?(?:打卡|批结|结算|入库))/.test(bodyNoCot)
    );
    return { dateStr, utcMs, dDayStr, daysToBreach, netWorthStr, isPostOutbreak, hasDailyCheckIn, todayCheckedIn, explicitNotCheckedIn };
  }

  function formatUtcWeekday(utcMs) {
    if (utcMs === null || utcMs === undefined) return '';
    return '星期' + '日一二三四五六'[new Date(utcMs).getUTCDay()];
  }

  function formatUtcDateDot(utcMs) {
    const d = new Date(utcMs);
    return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;
  }

  function getUtcMonthLengthHint(utcMs) {
    if (utcMs === null || utcMs === undefined) return '';
    const d = new Date(utcMs);
    let y = d.getUTCFullYear();
    let m = d.getUTCMonth() + 1; // 1..12
    const parts = [];
    for (let k = 0; k < 3; k++) {
      const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
      parts.push(`${y}.${String(m).padStart(2, '0')}共${days}天`);
      m++;
      if (m > 12) { m = 1; y++; }
    }
    return parts.join('/');
  }

  function formatSingleTargetAnchor(targetUtc) {
    const targetDateStr = formatUtcDateDot(targetUtc);
    const diffD0 = Math.round((targetUtc - D0_UTC_MS) / 86400000);
    const targetDDay = diffD0 >= 0 ? `D+${diffD0}` : `D${diffD0}`;
    const targetToBreach = Math.round((D_BREACH_UTC_MS - targetUtc) / 86400000);
    return { targetDateStr, diffD0, targetDDay, targetToBreach };
  }

  const PENDING_RECRUIT_WIP_RE = /(?:猎头|招募|招聘|挖角|雇佣|聘请|选拔|组队|班底|团队.*筹建|专班.*组建)/;

  function detectPendingRecruitmentWips(db) {
    if (!db || !db.sites) return [];
    return Object.values(db.sites).filter(s => s && s.stage === 'wip' && PENDING_RECRUIT_WIP_RE.test(`${s.zoneName || ''} ${s.detail || ''}`));
  }

  function buildRecruitDueClause(db, minDaysMet) {
    if (!minDaysMet) return '';
    const pending = detectPendingRecruitmentWips(db);
    if (!pending.length) return '';
    const names = pending.map(w => `${w.id ? '[' + w.id + ']' : ''}${w.zoneName}`).join('、');
    return `｜在途招募到期自动签约入库锁：检测到已推进多日的招募队列（${names}），本轮跨期已满寻访背调周期，除非玩家明令禁录用，否则须在本轮默认完成终选签约并安排代表性对口核心主管与成建制团队正式到岗，在 apoc-delta 写入 NPC 与 TEAM_CIV/TEAM_MIL 接管各自对口业务（全部到岗则 REMOVE 核销该招募 WIP，严禁继续拖延在“待定终面日期”）！`;
  }

  function computeTimeSkipPreview(db, resolvedQuery) {
    if (!db || db.currentUtc === null || !resolvedQuery) return '';
    const q = String(resolvedQuery);
    const curD = new Date(db.currentUtc);
    const curY = curD.getUTCFullYear();
    const curM = curD.getUTCMonth() + 1;
    const curDa = curD.getUTCDate();
    const cnMonthMap = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '十一': 11, '十二': 12 };
    const parseCnInt = (tok) => {
      const s = String(tok || '').trim();
      if (/^\d+$/.test(s)) return Number(s);
      const d = { '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
      if (s === '十') return 10;
      if (s.startsWith('十')) return 10 + (d[s[1]] || 0);
      if (s.includes('十')) {
        const [hi, lo] = s.split('十');
        return (d[hi] || 1) * 10 + (d[lo] || 0);
      }
      return d[s] || 0;
    };

    // Pattern A: Explicit target YYYY.MM.DD / MM月DD日 with time-advancement or execution verb
    let targetUtc = null;
    const dateCmdM = q.match(/(?:(?:推进|推至|跨过|跨越|跳至|快进|过渡|演化|顺延|直推|静候|待到)[^。；;\n]{0,26}?|(?<!订好|预订|锁定|死守|稳守|确保)(?:顺路验收|直接验收|验收|亲赴)[^，,。；;\n]{0,8}?)(?:(20\d{2})\s*[.年/-]\s*)?(\d{1,2})\s*[.月/-]\s*(\d{1,2})(?:日|号)?/);
    if (dateCmdM) {
      let ty = dateCmdM[1] ? Number(dateCmdM[1]) : curY;
      const tm = Number(dateCmdM[2]);
      const tda = Number(dateCmdM[3]);
      if (tm >= 1 && tm <= 12) {
        if (!dateCmdM[1] && (tm < curM || (tm === curM && tda < curDa))) ty = curY + 1;
        const maxDayInMonth = new Date(Date.UTC(ty, tm, 0)).getUTCDate();
        if (tda >= 1 && tda <= maxDayInMonth) {
          const cand = Date.UTC(ty, tm - 1, tda);
          if (cand > db.currentUtc) targetUtc = cand;
        }
      }
    }

    // Pattern B: Fuzzy month / decade time-skip without exact day number (e.g., "将日程顺畅推进至十一月下旬", "推进至2018年8月下旬", "推进至十月中旬")
    if (targetUtc === null) {
      const fuzzyM = q.match(/(?:推进|推至|跨过|跨越|跳至|快进|过渡|演化|顺延|直推)[^，,。；;\n]{0,18}?(?:(20\d{2})\s*年\s*)?(十[一二]|[一二三四五六七八九十]|\d{1,2})\s*月\s*(初|上旬|中旬|月中|下旬|月底|底|末)?/);
      if (fuzzyM) {
        let ty = fuzzyM[1] ? Number(fuzzyM[1]) : curY;
        const rawMo = fuzzyM[2];
        const tm = cnMonthMap[rawMo] !== undefined ? cnMonthMap[rawMo] : Number(rawMo);
        if (tm >= 1 && tm <= 12) {
          if (!fuzzyM[1] && tm < curM) ty = curY + 1;
          const maxDa = new Date(Date.UTC(ty, tm, 0)).getUTCDate();
          const phase = fuzzyM[3] || '中旬';
          const sampleDays =
            /初|上旬/.test(phase) ? [3, 6, 9] :
            /中旬|月中/.test(phase) ? [12, 15, 18] :
            /月底|底|末/.test(phase) ? [27, 29, maxDa] :
            [21, 25, 27, maxDa]; // 下旬
          const anchors = [];
          let maxSampleDelta = 0;
          for (const sda of [...new Set(sampleDays)]) {
            if (sda < 1 || sda > maxDa) continue;
            const cand = Date.UTC(ty, tm - 1, sda);
            const delta = Math.round((cand - db.currentUtc) / 86400000);
            if (delta >= 1 && delta <= 400) {
              if (delta > maxSampleDelta) maxSampleDelta = delta;
              const anc = formatSingleTargetAnchor(cand);
              const brTag = anc.targetToBreach > 0 ? `，距8.04冻土破土${anc.targetToBreach}天` : '';
              anchors.push(`${anc.targetDateStr}(${formatUtcWeekday(cand)})→跨${delta}天·${anc.targetDDay}${brTag}`);
            }
          }
          if (anchors.length) {
            const curMonthMax = new Date(Date.UTC(curY, curM, 0)).getUTCDate();
            const curRem = curMonthMax - curDa;
            const checkInFuzzy = db._hasDailyCheckIn
              ? `｜跨期打卡锁：按实际跨过的未打卡自然日数批结（起点日${db._todayCheckedIn ? '已打卡不含起点日' : '未打卡含起点日+1'}），正文独立插入单行 <div class="apoc-sys"><b>【系统通告】</b>...｜${db._hasStorageSpace ? '已静默存入空间。' : '已暂存待领槽/随身携行。'}</div>（细则见模块H1，禁在CoT写标签或正文复抄）`
              : '';
            const recruitFuzzy = buildRecruitDueClause(db, maxSampleDelta >= 14 || (db._postOutbreakFloor >= 0 && maxSampleDelta >= 3));
            return `\n  ▸ 【系统UTC跨期日历预校验】：起点=${db.currentDate}(${formatUtcWeekday(db.currentUtc)}·${db.currentDDay}，本月共${curMonthMax}天、余${curRem}天；${getUtcMonthLengthHint(db.currentUtc)}) → 目标窗口=${ty}.${String(tm).padStart(2, '0')}月${fuzzyM[3] || ''}｜精确落点速查（8.04破土=D-Day减14天）：${anchors.join('；')}${checkInFuzzy}${recruitFuzzy}`;
          }
        }
      }
    }

    // Pattern C: Relative day/week/month span
    if (targetUtc === null) {
      const spanM = q.match(/(?:推进|跨过|跨越|跳过|度过|直推)\s*(\d{1,3}|[一二三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])\s*(个?(?:自然)?[天日]|周|星期|个月)/) ||
        q.match(/(?:^|[，,。\s])(\d{1,3}|[一二两三四五六七八九十]{1,3})\s*(?:个?(?:自然)?[天日]|周)\s*后/);
      if (spanM) {
        const rawN = parseCnInt(spanM[1]);
        const unit = spanM[2] || (spanM[0].includes('周') ? '周' : '天');
        const mult = /月/.test(unit) ? 30 : (/周|星期/.test(unit) ? 7 : 1);
        const delta = rawN * mult;
        if (delta >= 1 && delta <= 400) targetUtc = db.currentUtc + delta * 86400000;
      } else if (/(?:推进|跨过|度过|直推)\s*半个月/.test(q)) {
        targetUtc = db.currentUtc + 15 * 86400000;
      } else {
        const relM = q.match(/(?:推进至|推至|直奔|睡[^，,。；;\n]{0,10}?[，,]\s*|静待)\s*(次日|明日|明天|明早|明晨|明晚|明夜|后天)|^(?:\[执行行动\d\]\s*)?(明天|明日|次日|明早|明晨|明晚)(?:上午|一早|清晨|十点|\d|前|先|准时|赴|启程|出发|召|开|进|交)?/);
        if (relM) {
          const hitTok = relM[1] || relM[2] || '';
          targetUtc = db.currentUtc + (hitTok === '后天' ? 2 : 1) * 86400000;
        }
      }
    }
    if (targetUtc === null) return '';

    const deltaDays = Math.round((targetUtc - db.currentUtc) / 86400000);
    if (deltaDays < 1 || deltaDays > 400) return '';

    const { targetDateStr, diffD0, targetDDay, targetToBreach } = formatSingleTargetAnchor(targetUtc);
    const breachNote = targetToBreach > 0
      ? `；距【2019.08.04冻土破土D-14】剩${targetToBreach}天`
      : (targetToBreach === 0 ? '；当日即为2019.08.04冻土破土日(D-14)' : '');
    const checkInNote = db._hasDailyCheckIn
      ? `｜跨期打卡锁：跨${deltaDays}自然日（起点日${db._todayCheckedIn ? '已打卡→' + deltaDays + '次' : '未打卡→' + (deltaDays + 1) + '次，已打卡→' + deltaDays + '次'}），正文独立插入单行 <div class="apoc-sys"><b>【系统通告】</b>...｜${db._hasStorageSpace ? '已静默存入空间。' : '已暂存待领槽/随身携行。'}</div>（细则见模块H1，禁在CoT写标签或正文复抄）`
      : '';
    const recruitNote = buildRecruitDueClause(db, deltaDays >= 14 || (db._postOutbreakFloor >= 0 && deltaDays >= 3));
    return `\n  ▸ 【系统UTC跨期日历预校验】：起点=${db.currentDate}(${formatUtcWeekday(db.currentUtc)}·${db.currentDDay}) → 目标=${targetDateStr}(${formatUtcWeekday(targetUtc)})｜精确跨度=${deltaDays}天（${getUtcMonthLengthHint(db.currentUtc)}）｜该日精确标尺=${targetDDay}（${diffD0 < 0 ? '距2019.08.18全球总爆发剩' + Math.abs(diffD0) + '天' : (diffD0 === 0 ? '全球总爆发当日(D+0)' : '全球总爆发后第' + diffD0 + '天')}${breachNote}）${checkInNote}${recruitNote}`;
  }

  function parseCountNum(s) {
    const m = String(s || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : null;
  }

  function formatDeductedCount(oldCountStr, deductStr) {
    const dedRaw = String(deductStr || '').trim();
    if (!dedRaw || /[＋+]/.test(dedRaw)) return null;
    const oldRaw = String(oldCountStr || '').trim();
    const leadM = oldRaw.match(/^(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/);
    const oldN = leadM ? Number(leadM[1].replace(/,/g, '')) : parseCountNum(oldRaw);
    const dedN = parseCountNum(dedRaw);
    if (oldN === null || dedN === null || !isFinite(oldN) || !isFinite(dedN)) return null;
    const rem = +(oldN - dedN).toFixed(2);
    if (rem <= 0) return 0;
    if (leadM) return `${rem}${leadM[2]}`;
    return `${rem}`;
  }

  function mergeField(oldVal, newVal) {
    if (isUnchangedToken(newVal)) return oldVal || '';
    const rawNew = String(newVal ?? '').replace(/⚓/g, '').trim();
    if (!rawNew) return oldVal || '';
    const unchangedParenRe = /[（(［\[]\s*(?:不变|同上|维持不变|其余不变|明细不变|编制不变|人员不变)\s*[）)］\]]/g;
    if (unchangedParenRe.test(rawNew)) {
      const stripped = rawNew.replace(unchangedParenRe, '').trim();
      if (!stripped) return oldVal || '';
      if (oldVal) {
        const oldStr = String(oldVal).trim();
        const oldNum = parseCountNum(oldStr);
        const newNum = parseCountNum(stripped);
        if (
          oldStr.startsWith(stripped) ||
          (oldNum !== null && oldNum === newNum && oldStr.length > stripped.length && /^[\d,.\s]+[\u4e00-\u9fa5A-Za-z]{0,4}$/.test(stripped))
        ) {
          return oldStr;
        }
      }
      return stripped;
    }
    return rawNew;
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
      if (/^(?:(?:欧阳|太史|端木|上官|司马|东方|独孤|南宫|夏侯|诸葛|尉迟|皇甫|公孙|慕容|钟离|长孙|宇文|司徒|司空|轩辕|令狐|百里|呼延|西门)[\u4e00-\u9fa5]{1,2}|(?:陈|林|周|沈|陆|苏|张|王|李|赵|刘|黄|吴|徐|孙|胡|朱|高|何|郭|马|罗|梁|宋|郑|谢|韩|唐|冯|于|董|萧|程|曹|袁|邓|许|傅|曾|彭|吕|蒋|蔡|贾|丁|魏|薛|叶|余|潘|杜|戴|夏|钟|汪|田|任|姜|范|方|石|姚|谭|廖|邹|熊|金|孔|白|崔|康|毛|邱|秦|江|史|顾|侯|邵|孟|龙|万|段|雷|钱|汤|尹|黎|常|武|乔|贺|龚|文|裴|阮|舒|祝|虞|祁|靳|霍|温|郁|纪|慕|凌|盛|童|颜|詹|柳|齐|莫|庄|闵|樊|鲁|韦|申|尤|聂|毕|焦|向|古|易|耿|满|匡|寇|冷|辛|阚|简|饶|关|荆|游|权)[\u4e00-\u9fa5]{1,2})$/.test(cleanName)) {
        return '华裔';
      }
      if (/(?:北美|美国|加拿大|纽约|洛杉矶|西雅图|芝加哥|德州|加州|温哥华|多伦多|明尼|伦敦|英国|欧洲)/.test(fullBlob) && /^[\u4e00-\u9fa5]{2,5}$/.test(cleanName) && /[克尔斯顿特德拉娜莉莎琳蒂妮卡菲洛伦弗莱奥伊艾迈杰汤鲍查理瑞安凯文肖恩]/.test(cleanName)) {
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

  const EVENT_NOISE_IN_TRAIT_RE = /(?:对你|被你|向你|为你|在.{1,6}面前|正核对|核对|准备接管|统筹\d|计划\d|求援|中继|手台|电台|(?:赴|往|守|查|修|建|回)大坝|大坝(?:抢修|巡检|值守)|东岸|西岸|南岸|北岸|抵达|撤离|隔离|出舱|完工|入库|驾驶|率领|随行|留守|驻守|抢修|押运|清点|尚不知外情|今早|明早|昨晚)/;
  const VOICE_DESC_IN_TRAIT_RE = /(?:语态|语感|腔调|口吻|声线|口音)$|^(?:主谓清晰|结论先行|说话|措辞|言辞简练)/;
  const JOB_SKILL_NOISE_IN_TRAIT_RE = /^(?:精通|深谙|极精于|精于|熟稔|熟悉|极懂|极擅|擅长|掌握).{3,}|(?:SOP|射表精度|机械公差|工业公差|税法边界|海事地权|安保牌照|工签合规|无菌操作|冷链保鲜|供应链周期|微电网|岩基微桩|离线冗余)/;
  const CORE_TRAIT_STEMS = ['冷幽默', '幽默', '沉稳', '严谨', '务实', '冷静', '客观', '理性', '直率', '直爽', '豪爽', '温婉', '温润', '温柔', '刻板', '果敢', '精明', '老练', '谨慎', '克制', '独立', '踏实', '朴实', '细致', '敏锐', '刚毅'];
  const GENERIC_FILLER_TRAIT_RE = /^(?:滴水不漏)$/;

  function hasSharedFourCharPhrase(a, b) {
    if (a.length < 5 || b.length < 5) return false;
    const [sh, lg] = a.length <= b.length ? [a, b] : [b, a];
    for (let i = 0; i <= sh.length - 4; i++) {
      if (lg.includes(sh.slice(i, i + 4))) return true;
    }
    return false;
  }

  // Deduplicate comma/顿号 separated personality tokens and block event/voice noise from polluting permanent personality!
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
      .filter(tk => tk && tk.length >= 2 && tk.length <= 24 && !EVENT_NOISE_IN_TRAIT_RE.test(tk) && !VOICE_DESC_IN_TRAIT_RE.test(tk));

    const rawAll = [...splitTokens(prevP), ...splitTokens(cleanNext)];
    const nonJob = rawAll.filter(tk => !JOB_SKILL_NOISE_IN_TRAIT_RE.test(tk));
    const basePool = nonJob.length >= 1 ? nonJob : rawAll;
    const filtered = basePool.length > 1 ? basePool.filter(tk => !GENERIC_FILLER_TRAIT_RE.test(tk)) : basePool;

    const merged = [];
    for (const tk of filtered) {
      if (tk.length === 4 && merged.length >= 2) {
        const joined = merged.join('、');
        if (joined.includes(tk.slice(0, 2)) && joined.includes(tk.slice(2, 4))) continue;
      }
      const hitStems = CORE_TRAIT_STEMS.filter(st => tk.includes(st));
      const dupIdx = merged.findIndex(existing => {
        if (existing === tk) return true;
        const minLen = Math.min(existing.length, tk.length);
        if (minLen >= 3 && (existing.includes(tk) || tk.includes(existing))) return true;
        if (hasSharedFourCharPhrase(existing, tk)) return true;
        if (hitStems.length > 0 && tk.length <= 6 && existing.length <= 8 && hitStems.every(st => existing.includes(st))) return true;
        const [sh, lg] = existing.length <= tk.length ? [existing, tk] : [tk, existing];
        if (minLen >= 4 && charBagContainment(sh, lg) >= 0.72) return true;
        return false;
      });
      if (dupIdx >= 0) {
        if (tk.length > merged[dupIdx].length && tk.length <= 12 && !JOB_SKILL_NOISE_IN_TRAIT_RE.test(tk)) merged[dupIdx] = tk;
      } else {
        merged.push(tk);
      }
    }
    return merged.slice(0, 4).join('、') || String(prevP || '').trim();
  }

  function parsePersonalityVoiceAndNote(rawTrait, explicitNote) {
    let personality = '';
    let voice = '';
    let note = !isUnchangedToken(explicitNote) ? String(explicitNote || '').replace(/⚓/g, '').trim() : '';

    if (note && note.includes(' ｜ ')) {
      const nParts = note.split(/\s*｜\s*/).filter(Boolean);
      if (nParts.length >= 2 && /(?:语态|语感|腔调|口吻|声线)/.test(nParts[0]) && nParts[0].length <= 24) {
        voice = nParts[0];
        note = nParts.slice(1).join(' ｜ ');
      }
    }

    const raw = String(rawTrait || '').replace(/⚓/g, '').trim();
    if (!raw || isUnchangedToken(raw)) {
      return { personality, voice, note };
    }

    const rawPipeSegs = raw.split(/\s*[｜|]\s*/).map(s => s.trim()).filter(Boolean);
    const VOICE_LEAD_RE = /^(?:[\u4e00-\u9fa5A-Za-z/]{2,20}(?:语态|语感|语调|语气|腔调|口吻|声线)(?:[，,、][^。；\n]{1,28})?|说话|语速|语句|语调|语气|声线|措辞|口音|吐字|言谈|语态|腔调|口语|口吻|专属语态)/;
    const segments = [];
    for (const ps of rawPipeSegs) {
      for (const sp of ps.split(/\s*[；;]\s*/).map(s => s.trim()).filter(Boolean)) {
        const dunVoiceM = sp.match(/^(.+?)、\s*((?:说话|语速|语句|语调|语气|声线|措辞|口音|吐字|言谈)[^。；\n]*)$/);
        if (dunVoiceM && !/^(?:性格底色|性格|近况|最新近况|动态|背景)[：:]/.test(sp)) {
          segments.push(dunVoiceM[1].trim(), dunVoiceM[2].trim());
        } else {
          segments.push(sp);
        }
      }
    }
    const dynamicTaskRe = /(?:\d{1,2}[.:月/-]\d{1,2}|[今明昨][早午晚夜日天晨]|本轮|近期|目前已|定于|计划于?|拟于|正于|正在|正核对|核对|准备接管|统筹|协助完成|圆满交付|已用定金|已打定|将.{2,20}并入|提出\d|带队|巩固.{2,14}补给|退回.{2,10}位|尚不知外情|尚处离线|留守|驻守|抢修|押运|清点|求援|中继|手台|大坝|东岸|西岸|隔离|出舱)/;
    const pureVoiceSegRe = /^(?:[\u4e00-\u9fa5A-Za-z/]{2,20}(?:语态|语感|语调|语气|腔调|口吻|声线)(?:[，,、][^。；\n]{1,28})?)$/;

    for (const seg of segments) {
      if (/^(?:性格底色|性格)[：:]/.test(seg)) {
        const pBody = seg.replace(/^(?:性格底色|性格)[：:]\s*/, '').trim();
        const dunVM = pBody.match(/^(.+?)、\s*((?:说话|语速|语句|语调|语气|声线|措辞|口音|吐字|言谈)[^。；\n]*)$/);
        if (dunVM) {
          personality = mergePersonalityClean(personality, dunVM[1]);
          voice = voice ? `${voice}；${dunVM[2].trim()}` : dunVM[2].trim();
        } else {
          personality = mergePersonalityClean(personality, pBody);
        }
      } else if (/^(?:语态|语调|语气|腔调|说话腔调|口吻|专属语态)[：:]/.test(seg)) {
        const vBody = seg.replace(/^(?:语态|语调|语气|腔调|说话腔调|口吻|专属语态)[：:]\s*/, '').trim();
        if (vBody) voice = voice ? `${voice}；${vBody}` : vBody;
      } else if ((pureVoiceSegRe.test(seg) || VOICE_LEAD_RE.test(seg)) && !dynamicTaskRe.test(seg)) {
        voice = voice ? `${voice}；${seg}` : seg;
        const afterVoiceM = seg.match(/(?:语态|语感|语调|语气|腔调|口吻|声线)[，,、]\s*(.+)$/);
        const beforeVoiceM = seg.match(/((?:庄重|沉稳|爽朗|敦厚|温和|谦和|清朗|明快|直率|坦率|优雅|果断|硬朗|朴实|豪爽|克制){1,2})(?:现代)?(?:语态|语感|语调|语气|腔调|口吻)$/);
        if (afterVoiceM && !VOICE_DESC_IN_TRAIT_RE.test(afterVoiceM[1])) {
          personality = mergePersonalityClean(personality, afterVoiceM[1]);
        } else if (beforeVoiceM) {
          personality = mergePersonalityClean(personality, beforeVoiceM[1]);
        }
      } else if (/^(?:近况|最新近况|动态|背景)[：:]/.test(seg)) {
        const nBody = seg.replace(/^(?:近况|最新近况|动态)[：:]\s*/, '').trim();
        if (nBody) note = note ? `${note}；${nBody}` : nBody;
      } else if (explicitNote !== undefined) {
        const subVoiceM = seg.match(/^(.+?)[；;，,、]\s*((?:[\u4e00-\u9fa5A-Za-z/]{2,14}(?:语态|语感|语调|语气|腔调|口吻)|说话|语速|语句|语调|语气|声线|措辞|口音|吐字|言谈|语态|腔调|口语|口吻).*)$/);
        if (subVoiceM) {
          personality = mergePersonalityClean(personality, subVoiceM[1]);
          const vPart = subVoiceM[2].replace(/^(?:语态|腔调|口语|口吻|专属语态)[：:\s]*/, '').trim();
          if (vPart) voice = voice ? `${voice}；${vPart}` : vPart;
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

    if (!personality && voice) {
      const embM = voice.match(/((?:庄重坦率|沉稳朴实|敦厚爽朗|温和儒雅|清朗坦率|明快笃定|直率笃定|谦和笃定|爽朗干练|沉稳干练|豪爽直率|温婉柔和))/);
      if (embM) personality = embM[1];
    }
    return { personality, voice, note };
  }

  function extractRelationNum(scoreStr) {
    const m = String(scoreStr || '').match(/关系[\s：:]*(\d{1,3})/);
    return m ? Number(m[1]) : 0;
  }

  // V3.5 Calibrated Natural Realistic Speech Engine (Occasion Gravitas × Education/Craft × Cultural Purity × 80/20 Restraint)
  function buildNpcSpeechGuide(npc, opts = {}) {
    if (!npc) return '';
    const her = String(npc.heritage || '');
    const per = String(npc.personality || '');
    const role = String(npc.role || '');
    const roleHead = role.replace(/[（(][^）)]*[）)]/g, '').trim();
    const rel = extractRelationNum(npc.score);
    const explicitVoice = String(npc.voice || '').trim();
    const nsfwOpen = Boolean(opts && opts.nsfwOpen);

    let cultureCue = '';
    if (/日裔|日本/.test(her)) {
      cultureCue = '日系克制严谨语感（重礼数分寸、措辞委婉周全，禁日式谐音）';
    } else if (/香港|港/.test(her)) {
      cultureCue = '港式都会精英（体面雅致、节奏明快、重专业边界）';
    } else if (/混血/.test(her)) {
      cultureCue = '跨文化知性（东方分寸×西方坦率，公私得体切换）';
    } else if (/华裔|中国|华人/.test(her)) {
      cultureCue = '中式现代得体（正式端庄平实、私下温和自然）';
    } else if (/北欧|德裔|德国|瑞士|奥地利|荷兰/.test(her)) {
      cultureCue = '德系/北欧理性平实（重事实逻辑、准确克制）';
    } else if (/俄|斯拉夫|东欧|波兰|塞尔维亚|克罗地亚|土耳其|突厥/.test(her)) {
      cultureCue = '沉稳干练（简明笃定、重事实落地）';
    } else if (/阿拉伯|中东|波斯|黎巴嫩|埃及/.test(her)) {
      cultureCue = '中东端重直率（重信义礼数、表达直接有分寸）';
    } else if (/拉丁|拉美|墨西哥|巴西|哥伦比亚|阿根廷/.test(her)) {
      cultureCue = '拉美明快爽朗（情感真诚有活力、公私分明）';
    } else if (/意大利|意裔|法国|^法裔(?!加)|西班牙|西裔|葡萄牙|南欧/.test(her)) {
      cultureCue = '欧陆温雅（从容得体、情感细腻自然）';
    } else if (/南亚|印度|印裔/.test(her)) {
      cultureCue = '温和理性（语速平稳、温和有原则）';
    } else if (/美|英|加|澳|新西兰|盎撒|欧美|白人|非裔/.test(her)) {
      cultureCue = '西式低语境（主谓清晰、结论先行、正式端重私下松弛）';
    }

    const rhythmCues = [];
    if (/(?:中校|少将|少校|上校|准将|大校|总参谋|参谋长|司令|国防|(?:军事|防务|武装|营区|战术|联防)(?:主官|总长|总监|副总监|部长|官|总顾问|部)|陆战|特战|特种(?:突击|作战|飞行)|尖刀|空军|海军|联队|舰长|防卫营|民兵|连长|营长|团长|旅长|师长|护航|战术实训|安保主管|安保队长)/.test(roleHead)) {
      rhythmCues.push('军官口吻（庄重准确、礼节分明、不背冗长括号清单）');
    } else if (/法律|律所|法务|律师|司法|仲裁|法官|检察|宪章|核算|银行|执董|财政|财贸|金融|外交|新闻|传媒|统筹|家族|掌舵|教授|学者|行政|政务|秘书|总长|部长|司长|署长|局长|总监|顾问|经纪|掮客/.test(roleHead)) {
      rhythmCues.push('专业精英口吻（端重清晰、主动破局解难、禁PPT黑话）');
    }
    if (/医|外科|护士|(?<![弹火炸毒农药])药(?!品仓|械仓)|护理|博士|实验室|病毒|BSL|理疗|瑜伽|中医/.test(roleHead) && !/仓储|物流|仓库/.test(roleHead)) {
      rhythmCues.push('学者/医护口吻（客观细致、沉静平和、温雅有边界）');
    }
    if (!rhythmCues.length && /重工|工程|电力|电网|机修|铁路|铁道|矿|木匠|铁匠|焊|施工|市政|渔|牧|农|水手|船长|机长|飞行员|雷达|改装|匠|主厨|裁缝|酿酒|警长|警务|仓储|物流|管事/.test(roleHead)) {
      rhythmCues.push('一线骨干口吻（聚焦物理工况与实操、朴实干脆）');
    }

    const isAdultFemale = /^女/.test(npc.genderAge || '') && !isMinorNpc(npc);
    const warmthCue = (rel >= 75 && isAdultFemale)
      ? '高好感私下温度（公私分明、独处温和熟稔）'
      : '';

    let temperamentCue = '';
    if (/(?:冷幽默|幽默|风趣|俏皮|跳脱|促狭)/.test(per)) {
      temperamentCue = '自带冷幽默与机敏风趣，恰当场合自然接话打趣、不端官腔';
    } else if (/(?:豪爽|爽朗|爽直|豪迈|痛快|直爽|心直口快|耿直|火爆)/.test(per)) {
      temperamentCue = '直率痛快、言辞干脆鲜活，公私分明且重义气';
    } else if (/(?:孤高|清冷|高冷|痴迷|(?<!小)执拗|匠心|艺术)/.test(per)) {
      temperamentCue = '平日话少有格调、谈及本行条理笃定，对信任者流露含蓄温度';
    } else if (/(?:铁血|刚毅|果敢|沉毅|坚毅|冷峻|倔强)/.test(per)) {
      temperamentCue = '言简果决、重诺护短，以行动与担当见实在关切';
    } else if (/(?:沉稳|严谨|克制|寡言|少言|理性|冷静|内敛|冷淡|务实|一丝不苟)/.test(per)) {
      temperamentCue = '沉稳克制、逻辑清晰、重事实分寸，以精准判断与稳妥执行显活人质感';
    } else if (/(?:明快|干练|雷厉风行|利落|果决|飒爽|灵动)/.test(per)) {
      temperamentCue = '节奏明快利落、神采自然有主见，私下松弛鲜活';
    } else if (/(?:温婉|温柔|温润|温和|温雅|柔和|害羞|怕生|慢热|恬静|淡泊)/.test(per)) {
      temperamentCue = (isAdultFemale && rel >= 55)
        ? '语速轻缓温润、体贴周全，私下对亲近者流露自然柔和与含蓄真性情'
        : '语速轻缓平稳、礼数周全有原则，温和从容';
    } else if (/(?:精明|老辣|见机|阔绰|大班|圆融|通透)/.test(per)) {
      temperamentCue = '人情练达、措辞从容体面，善察局势替主角稳妥周旋';
    } else if (per) {
      temperamentCue = '公事踏实有主见，私下自然鲜活有烟火气';
    }

    let intimateCue = '';
    if (nsfwOpen && isAdultFemale) {
      if (/(?:飒爽|统御|强势|御姐|冷幽默|干练|执董|掌舵|律所|法务|总监)/.test(`${per} ${roleHead}`)) {
        intimateCue = '私密语态：坦率直视、可主动挑逗与把控节奏，余韵慵懒笃定';
      } else if (/(?:清冷|克制|高冷|严谨|日裔|日本|医|科研|博士|军官|安保)/.test(`${per} ${her} ${roleHead}`)) {
        intimateCue = '私密语态：礼数分寸与克制呼吸间的细微反差，贴耳低语，余韵细心体贴';
      } else if (/(?:温婉|温柔|温润|温雅|害羞|慢热|恬静)/.test(per)) {
        intimateCue = '私密语态：轻缓依恋、含蓄试探与细腻回馈，余韵安静贴近';
      } else {
        intimateCue = '私密语态：贴合自身鲜活脾性自然互动，拒绝千人一面模板腔';
      }
    }

    if (explicitVoice) {
      const cleanedVoice = stripCompulsivePropTicsForL2(explicitVoice)
        .replace(/大白话|糙劲|甩半句实话/g, '平实干练')
        .replace(/(?:极简|乒乓|平白|冷硬极简|平直)短句/g, '平实自然语感')
        .replace(/，?砍已知定语[^，；|｜]*/g, '')
        .trim();
      if (cleanedVoice.length >= 6) {
        // Lead with the character's bespoke voice; strip repetitive boilerplate parentheticals so L2 never clones corporate-speak wallpaper across NPCs
        const hasCultureInVoice = /(?:日系|日本|东京|京都|港式|中式|华裔|欧美|美式|英式|英加|英裔|德系|北欧|东欧|俄|法裔|意式|欧陆|拉美|西式|南半球|苏格兰|加国|澳式|中东|阿拉伯|巴伐利亚|北美)/.test(cleanedVoice);
        const slimCulture = hasCultureInVoice ? '' : cultureCue;
        const slimRhythm = rhythmCues.length ? rhythmCues[0].replace(/[（(][^）)]*[）)]/g, '').trim() : '';
        const slimWarmth = warmthCue ? '高好感私下温和熟稔' : '';
        return [cleanedVoice, slimCulture, slimRhythm, slimWarmth, intimateCue].filter(Boolean).join('；');
      }
      return [temperamentCue, cultureCue, cleanedVoice, ...rhythmCues.slice(0, 1), warmthCue, intimateCue].filter(Boolean).join('；');
    }

    return [temperamentCue, cultureCue, ...rhythmCues.slice(0, 2), warmthCue, intimateCue].filter(Boolean).join('；');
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
      originStage: '',
      sceneCount: 0,
      lastSceneFloor: -1,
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

  function mergeNsfwTraitsClean(prevStr, newStr) {
    const cleanNew = String(newStr || '').replace(/⚓/g, '').trim();
    const cleanPrev = String(prevStr || '').replace(/⚓/g, '').trim();
    if (!cleanNew || isUnchangedToken(cleanNew)) return cleanPrev;
    const splitClauses = (s) => String(s || '').split(/[、，,；;。]+/).map(x => x.trim()).filter(x => x.length >= 2);
    const kept = splitClauses(cleanPrev);
    const toBigrams = (s) => {
      const c = s.replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '');
      const set = new Set();
      for (let i = 0; i < c.length - 1; i++) set.add(c.slice(i, i + 2));
      return set;
    };
    const isRedundant = (cand, existing) => {
      if (existing.includes(cand)) return 'drop_cand';
      if (cand.includes(existing)) return 'replace_existing';
      const ba = toBigrams(cand), bb = toBigrams(existing);
      if (!ba.size || !bb.size) return 'keep_both';
      let hit = 0;
      for (const g of ba) if (bb.has(g)) hit++;
      if (hit / Math.min(ba.size, bb.size) >= 0.70) {
        return cand.length > existing.length ? 'replace_existing' : 'drop_cand';
      }
      return 'keep_both';
    };
    for (const cand of splitClauses(cleanNew)) {
      let dropped = false;
      for (let i = 0; i < kept.length; i++) {
        const rel = isRedundant(cand, kept[i]);
        if (rel === 'drop_cand') { dropped = true; break; }
        if (rel === 'replace_existing') { kept[i] = cand; dropped = true; break; }
      }
      if (!dropped) kept.push(cand);
    }
    return kept.slice(0, 8).join('；');
  }

  function formatNsfwStageDisplay(ns) {
    if (!ns) return '';
    const latest = String(ns.stage || '').replace(/^\[初识[：:][^\]｜|]*｜累计\d+次\]\s*/, '').trim();
    const origin = String(ns.originStage || '').trim();
    const count = Math.max(0, Number(ns.sceneCount) || 0);
    if (!origin && !count) return latest;
    if (!latest) return origin ? `[初识:${origin}${count ? `｜累计${count}次` : ''}]` : `累计${count}次`;
    if (origin && (latest.includes(origin.slice(0, Math.min(12, origin.length))) || origin.includes(latest.slice(0, Math.min(12, latest.length)))) && count <= 1) {
      return `${latest}${count === 1 ? '（累计1次）' : ''}`;
    }
    const meta = [origin ? `初识:${origin}` : '', count > 0 ? `累计${count}次` : ''].filter(Boolean).join('｜');
    return meta ? `[${meta}] ${latest}` : latest;
  }

  function mergeNsfwSubVault(prevNsfw, patch = {}, opts = {}) {
    const next = prevNsfw ? {
      parts: { ...createEmptyNsfw().parts, ...(prevNsfw.parts || {}) },
      anatomy: prevNsfw.anatomy || '',
      stage: String(prevNsfw.stage || '').replace(/^\[初识[：:][^\]｜|]*｜累计\d+次\]\s*/, '').trim(),
      originStage: prevNsfw.originStage || '',
      sceneCount: Number(prevNsfw.sceneCount) || 0,
      lastSceneFloor: typeof prevNsfw.lastSceneFloor === 'number' ? prevNsfw.lastSceneFloor : -1,
      traits: prevNsfw.traits || ''
    } : createEmptyNsfw();

    const floor = typeof opts.floor === 'number' ? opts.floor : -1;
    const isSceneEvent = Boolean(opts.isSceneEvent);
    const allowPartShrink = Boolean(opts.allowPartShrink);
    const floorDate = String(opts.floorDate || '').trim();

    if (patch.parts) {
      for (const p of NSFW_PART_SCHEMA) {
        if (patch.parts[p.key] !== undefined && !isUnchangedToken(patch.parts[p.key])) {
          const oldVal = String(next.parts[p.key] || '').trim();
          let newVal = String(patch.parts[p.key] || '').trim();
          const forcedFix = /^修正[：:]\s*/.test(newVal);
          if (forcedFix) newVal = newVal.replace(/^修正[：:]\s*/, '').trim();
          if (!forcedFix && !allowPartShrink && oldVal.length >= 30 && newVal.length < Math.floor(oldVal.length * 0.60)) {
            continue;
          }
          next.parts[p.key] = mergeField(oldVal, newVal);
        }
      }
    }
    if (patch.freeformAnatomy) ingestFreeformAnatomy(next, patch.freeformAnatomy);
    if (patch.stage !== undefined) {
      const cleanStage = String(patch.stage || '').replace(/^\[初识[：:][^\]｜|]*｜累计\d+次\]\s*/, '').trim();
      if (cleanStage && !isUnchangedToken(cleanStage)) {
        if (!next.originStage && !opts.skipOriginInit) {
          const firstClause = cleanStage.split(/[；;。｜|]/)[0].trim().slice(0, 36);
          next.originStage = (floorDate && !/20\d{2}/.test(firstClause)) ? `${floorDate} ${firstClause}` : firstClause;
        }
        next.stage = mergeField(next.stage, cleanStage);
      }
    }
    if (isSceneEvent && floor >= 0 && floor !== next.lastSceneFloor) {
      next.sceneCount = (next.sceneCount || 0) + 1;
      next.lastSceneFloor = floor;
    }
    if (patch.traits !== undefined) next.traits = mergeNsfwTraitsClean(next.traits, patch.traits);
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
    let nextNote = mergeField(prev.note, pvn.note);
    if (nextNote && nextVoice && nextNote.startsWith(nextVoice + ' ｜ ')) {
      nextNote = nextNote.slice((nextVoice + ' ｜ ').length).trim();
    }

    db.npcs[name] = {
      id: prev.id || p.id || undefined,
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
      status: (!isUnchangedToken(p.status) && p.status) ? p.status : (prev.status || '在册'),
      archived: Boolean(p.archived ?? prev.archived),
      updatedFloor: floor,
      updatedDate: db._lastFloorDate || prev.updatedDate || '',
      nsfw: prev.nsfw || null
    };
    assignEntityId(db, 'npcs', db.npcs[name]);

    const resolvedMinor = isMinorNpc(db.npcs[name]);
    if (resolvedMinor || /^男/.test(db.npcs[name].genderAge || '')) {
      db.npcs[name].nsfw = null;
    } else if (lookSplit.anatomy || p.nsfwAnatomy || p.nsfwStage || p.nsfwTraits || p.nsfwParts) {
      const mergedNsfw = mergeNsfwSubVault(db.npcs[name].nsfw, {
        parts: p.nsfwParts,
        freeformAnatomy: [lookSplit.anatomy, p.nsfwAnatomy].filter(Boolean).join('；'),
        stage: p.nsfwStage,
        traits: p.nsfwTraits
      }, { floor, floorDate: db._lastFloorDate || '', isSceneEvent: Boolean(p.nsfwStage && !isUnchangedToken(p.nsfwStage)) });
      if (hasNsfwContent(mergedNsfw)) db.npcs[name].nsfw = mergedNsfw;
    }
  }

  // 100% Universal Brand- & Save-Agnostic Structural Equipment Signature (strips parenthetical mount/compat notes first!)
  function extractModelSignature(s) {
    const str = String(s || '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/英尺/g, '尺');
    const namedQuote = str.match(/「([^」]{2,14})」/);
    if (namedQuote) return 'QUOTED:' + namedQuote[1];
    const numberedUnit = str.match(/(\d+(?:\.\d+)?\s*(?:MW|kW|GW|吨|尺|米)\s*[一二三四五六七八九十1-9]号)/i);
    if (numberedUnit) return 'UNIT:' + numberedUnit[1].replace(/\s+/g, '').toUpperCase();
    const markSuit = str.match(/\b(?:Mark|Mk)[\s-]*(?:[IVX]+|\d+)\b/i);
    if (markSuit) return 'MARK:' + markSuit[0].replace(/[\s-]/g, '').toUpperCase();
    const cjkRoman = str.match(/([\u4e00-\u9fa5]{2,8})\s*[-－—·]?\s*([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+)(?:型|号|代)?/);
    if (cjkRoman) return `CJKR:${cjkRoman[1]}:${normalizeRomanTokens(cjkRoman[2])}`;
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
    const uniqShort = [...new Set(String(shortNorm || '').split(''))];
    if (uniqShort.length < 4) return 0;
    const setLong = new Set(String(longNorm || '').split(''));
    let hit = 0;
    for (const ch of uniqShort) {
      if (setLong.has(ch)) hit++;
    }
    return hit / uniqShort.length;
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
    const norm = s => String(s || '').replace(/[「」『』\s·\-/]/g, '').replace(/英尺/g, '尺').toUpperCase();
    const cNorm = norm(candidate);
    if (cNorm.length < 3) return null;
    const cSig = isEquip ? extractModelSignature(candidate) : null;

    for (const k of Object.keys(mapObj)) {
      const kNorm = norm(k);
      if (kNorm === cNorm) return k;
      if (isEquip) {
        const kSig = extractModelSignature(k);
        if (cSig && kSig && cSig !== kSig) continue;
        if (cSig && kSig === cSig) return k;
      }
      if (Math.min(kNorm.length, cNorm.length) >= 4 && (kNorm.includes(cNorm) || cNorm.includes(kNorm))) {
        return k;
      }
      if (isEquip && !cSig && Math.min(kNorm.length, cNorm.length) >= 5) {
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

  function canonicalizeTeamNameAndNotes(nameRaw, leaderRaw) {
    let raw = cleanKey(nameRaw).replace(/^任/, '').trim();
    const extractedNotes = [];
    raw = raw.replace(/[（(]([^）)]+)[）)]/g, (full, inner) => {
      extractedNotes.push(inner.trim());
      return '';
    }).trim();

    const pLeader = canonicalNpcName(String(leaderRaw || '').split(/[/／(（与及和、,，]/)[0]);
    // Guard against person-named team rows e.g. "张三(车队重机与轮胎专修维保队核心代表)"
    if (pLeader && raw === pLeader && extractedNotes.length) {
      const innerTeam = extractedNotes[0]
        .replace(/(?:核心代表|团队代表|总代表|负责人|领队|主管|组长|队长)$/, '')
        .trim();
      if (innerTeam.length >= 4) raw = innerTeam;
    }
    // If stripping left name too short (< 3 chars), keep original cleaned name
    const finalName = raw.length >= 3 ? raw : cleanKey(nameRaw).replace(/^任/, '').trim();
    return { name: finalName, parenNotes: extractedNotes.join(' ') };
  }

  function upsertTeam(mapObj, nameRaw, record, isMil, dbRef = null) {
    const leaderField = isMil ? record.commander : record.leader;
    const { name, parenNotes } = canonicalizeTeamNameAndNotes(nameRaw, leaderField);
    if (!name || name.length < 3 || name.length > 28) return;

    const metaText = `${parenNotes} ${record.strength || ''} ${record.duty || ''} ${record.readiness || ''} ${record.state || ''}`;
    const reorgM = metaText.match(/(?:由)?原[「【]?([^，,；;)）\]改扩并升]{2,30}?)[」】]?(?:整体)?(?:合并升格|改组|改编|扩编|并入|升级|升格)/);
    if (reorgM) {
      const oldRefs = cleanKey(reorgM[1]).split(/[与及和、+＋/／]/).map(s => s.trim()).filter(s => s.length >= 2);
      for (const oldRefRaw of oldRefs) {
        const oldStem = stripGenericTeamAffixes(oldRefRaw);
        const oldEchelonM = oldRefRaw.match(/(防卫营|特遣营|作战营|合成营|民兵连|警卫队|突击队|特战队|工程队|抢修班|家办|家族办公室|信用中心|警消)$/);
        for (const oldK of Object.keys(mapObj)) {
          if (oldK === name) continue;
          const kStem = stripGenericTeamAffixes(oldK);
          if (
            (oldStem.length >= 4 && (kStem.includes(oldStem) || oldStem.includes(kStem))) ||
            (oldEchelonM && oldK.includes(oldEchelonM[1]))
          ) {
            delete mapObj[oldK];
          }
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
    const keptTeamId = prev.id || record.id || undefined;
    if (isMil) {
      mapObj[key] = {
        id: keptTeamId,
        name: key,
        branch: mergeField(prev.branch, record.branch),
        commander: cleanLeaderStr(mergeField(prev.commander, record.commander)),
        strength: mergeField(prev.strength, record.strength),
        deployment: mergeField(prev.deployment, record.deployment),
        duty: mergeField(prev.duty, record.duty),
        gear: mergeField(prev.gear, record.gear),
        readiness: mergeField(prev.readiness, record.readiness),
        updatedFloor: record.updatedFloor,
        updatedDate: record.updatedDate || prev.updatedDate || ''
      };
    } else {
      mapObj[key] = {
        id: keptTeamId,
        name: key,
        category: mergeField(prev.category, record.category),
        leader: cleanLeaderStr(mergeField(prev.leader, record.leader)),
        count: mergeField(prev.count, record.count),
        location: mergeField(prev.location, record.location),
        duty: mergeField(prev.duty, record.duty),
        state: mergeField(prev.state, record.state),
        updatedFloor: record.updatedFloor,
        updatedDate: record.updatedDate || prev.updatedDate || ''
      };
    }
    if (dbRef) assignEntityId(dbRef, isMil ? 'teams_mil' : 'teams_civ', mapObj[key]);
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
      .replace(/\s*[（(][A-Za-z][A-Za-z0-9\s.'/-]{1,36}[）)]/g, '')
      .replace(/^[▶🔒📡•·\s]+/, '')
      .trim();
    return s;
  }

  function stripOwnedLandmarkSuffix(s) {
    return String(s || '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/(?:工业岸线|大陆私产深水码头|私产深水码头|深水码头|港口中转区|临港前进中转仓|前进中转仓|工业区封闭周转仓|封闭周转仓|工业港与.*|独立封闭企业培训中心|独立企业培训中心|企业培训中心|河畔农业区|河畔综合牧场|综合牧场|独立研发厂房|研发厂房)$/g, '')
      .replace(/[市镇港区县州省「」『』\s·\-/／]/g, '')
      .trim();
  }

  function extractOwnedBaseStems(db) {
    const stems = new Set();
    const siteSources = [
      ...Object.values(db.sites || {}).filter(s => s.stage === 'built').map(s => `${s.siteName} ${s.zoneName}`),
      ...(db._ownedSiteNames || [])
    ];
    for (const blob of siteSources) {
      for (const qm of String(blob).matchAll(/「([\u4e00-\u9fa5]{2,14})[（(]?/g)) {
        const st = qm[1].replace(/(?:军民两用|铁轨深水港|铁轨港|深水港)$/, '').trim();
        if (st.length >= 2) stems.add(st);
        if (qm[1].length >= 2) stems.add(qm[1]);
      }
      const siteHead = String(blob).split(/\s+/)[0] || '';
      const siteHeadNoParen = siteHead.replace(/（[^）]*）|\([^)]*\)/g, '').trim();
      const tailPart = siteHeadNoParen.includes('·') ? siteHeadNoParen.split('·').pop() : siteHeadNoParen;
      for (const cand of [siteHead, tailPart]) {
        const plain = String(cand || '').split(/[：:（(＋+·]/)[0].replace(/[^\u4e00-\u9fa5]/g, '').trim();
        if (plain.length >= 3 && plain.length <= 14) stems.add(plain);
        const core = stripOwnedLandmarkSuffix(cand);
        if (core.length >= 3 && core.length <= 14) stems.add(core);
      }
    }
    return [...stems];
  }

  function isOwnedHomeBaseNode(db, nodeName, rawName, vectorStr, statusStr = '') {
    if (/(?:^\s*当前(?:位置|所在)|[（(](?:当前|留守)[）)])/.test(`${rawName || ''} ${vectorStr || ''}`)) return true;
    if (/(?:转为自有[^)）]*SITE|已转为自有据点|转为自有(?:常驻|大陆|综合|核心|前进|海外))/i.test(String(statusStr || ''))) return true;

    const baseName = String(nodeName || '').replace(/[（(][^）)]*[）)]/g, '').trim();
    const nodeTail = baseName.includes('·') ? baseName.split('·').pop().trim() : baseName;
    // Never treat a relational surrounding town/city/airport/ferry/strait node (e.g. "某岛对岸·悉尼镇") as the owned home base itself!
    if (/(?:对岸|周边|外围|邻近|隔海|跨海|以[东西南北])/.test(baseName)) return false;
    const nodeCore = stripOwnedLandmarkSuffix(nodeTail);

    const allOwnedSites = [
      ...Object.values(db.sites || {}).filter(s => s.stage === 'built').map(s => s.siteName),
      ...(db._ownedSiteNames || [])
    ];
    for (const sName of allOwnedSites) {
      if (!sName || sName === '进行中工程与行动队列' || sName === '当前落脚空间') continue;
      if (sName.includes(baseName) || (nodeTail.length >= 3 && sName.includes(nodeTail))) return true;
      const siteTail = sName.includes('·') ? sName.split('·').pop().trim() : sName;
      const siteCore = stripOwnedLandmarkSuffix(siteTail);
      if (nodeCore.length >= 3 && siteCore.length >= 3 && (nodeCore === siteCore || (Math.min(nodeCore.length, siteCore.length) >= 4 && (nodeCore.includes(siteCore) || siteCore.includes(nodeCore))))) {
        return true;
      }
    }
    const ownedStems = extractOwnedBaseStems(db);
    for (const st of ownedStems) {
      const isOwnedPrefix = (txt) => txt.startsWith(st) && !/(?:市|镇|县|村|机场|空港|渡口|海峡|群岛|编组站|火车站)$/.test(txt.slice(st.length));
      if (st.length >= 3 && (baseName === st || nodeTail === st || (!baseName.includes('·') && isOwnedPrefix(baseName)) || isOwnedPrefix(nodeTail))) {
        return true;
      }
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

  function stripUnsolicitedOpsecClause(s) {
    return String(s || '')
      .replace(/[（(][^）)]*?(?:严守[^）)]*?绝不暴露|绝不暴露[^）)]*?(?:坐标|底线)|永不暴露[^）)]*?坐标)[^）)]*?[）)]/g, '')
      .replace(/[，,；;·]\s*(?:严守[^。；;）)\n]*?绝不暴露[^。；;）)\n]*|绝不暴露[^。；;）)\n]*?(?:坐标|底线))/g, '')
      .trim();
  }

  function upsertNodeRecord(db, rec, floor) {
    const rawName = String(rec.name || '').trim();
    const name = canonicalNodeName(rawName);
    const tailForLen = name.includes('·') ? name.split('·').pop().trim() : name;
    if (!name || name.length < 2 || tailForLen.length > 34 || name.length > 44) return;
    if (/^(?:周边城镇|节点|:--|---|暂无|无)/.test(name)) return;

    const existKey = findSimilarNodeKey(db.nodes, name);
    const mergedStatus = existKey ? mergeField(db.nodes[existKey]?.status, rec.status) : String(rec.status || '').trim();
    if (isOwnedHomeBaseNode(db, name, rawName, rec.vector, mergedStatus)) {
      if (existKey && db.nodes[existKey]) delete db.nodes[existKey];
      return;
    }

    const key = existKey || name;
    const prev = db.nodes[key] || {};
    const era = db._postOutbreakFloor >= 0 ? 'post' : (prev.era || 'pre');

    db.nodes[key] = {
      id: prev.id || rec.id || undefined,
      name: key,
      vector: stripUnsolicitedOpsecClause(mergeField(prev.vector, rec.vector)),
      threat: mergeField(prev.threat, rec.threat),
      assets: mergeField(prev.assets, rec.assets),
      status: stripUnsolicitedOpsecClause(mergeField(prev.status, rec.status)),
      era,
      updatedFloor: floor,
      updatedDate: db._lastFloorDate || prev.updatedDate || ''
    };
    assignEntityId(db, 'nodes', db.nodes[key]);
  }

  function classifyNodePriority(n, isPostOutbreak = false) {
    const nm = String(n?.name || '');
    const st = `${n?.status || ''} ${n?.threat || ''}`;
    if (/候选区$/.test(nm) && /仅外围探明/.test(n?.status || '')) {
      return { rank: 6, label: '早期备选归档', chip: '' };
    }
    if (/(?:拟\d|拟于|待清场|待进驻|已雷达探明|已精细探明|求援|待搜刮|筹备进驻|下一步)/.test(st)) {
      return { rank: 1, label: '待进驻/目标', chip: 'apoc-v-chip-gold' };
    }
    if (/(?:(?:清剿|清理|清场|清障|搜刮|肃清)(?:推进)?中|(?:清剿|清理|清场|清障|搜刮|肃清|已完成)(?:推进)?\s*(?:(?<!\d)[1-9]\d?%)|慢清)/.test(st)) {
      return { rank: 2, label: '清剿推进中', chip: 'apoc-v-chip-teal' };
    }
    if (/(?:已租用受控|长租受控|排他受控|过渡筹备中)/.test(st)) {
      return { rank: 2, label: '已控过渡支点', chip: 'apoc-v-chip-blue' };
    }
    if (/(?:彻底清空|已清空|白地|驻防|前哨|压轨障碍已清|安全受控)/.test(`${st} ${n?.assets || ''}`)) {
      return { rank: 3, label: '已控/前哨', chip: 'apoc-v-chip-blue' };
    }
    if (/(?:死城|废墟|黑屏|失控|\d{3,}[~～,，\d]*\s*尸|堵死|高危|禁区)/.test(st)) {
      return { rank: 4, label: '高危/封锁区', chip: 'apoc-v-chip-red' };
    }
    if (!isPostOutbreak && /(?:常规熟悉区域|日常开放|三方闭门会谈圆满落幕)/.test(st)) {
      return { rank: 5, label: '和平期熟区', chip: '' };
    }
    return {
      rank: 4,
      label: isPostOutbreak ? '外围已探明' : '周边战略要冲',
      chip: isPostOutbreak ? '' : 'apoc-v-chip-teal'
    };
  }

  // =========================================================================
  // Strategic Settlement Anchor Detector + 3D Sea / Land / Air Regional Radar
  // (100% Universal & Terrain-Adaptive; Strictly Excludes Transitional Workshops/Apartments)
  // =========================================================================
  const TRANSITIONAL_FOOTHOLD_NOUN_RE = /(?:公寓|套房|宿舍|酒店|宾馆|旅馆|出租屋|租住|单间|写字楼|办公室|律所|工坊|厂房|车间|周转仓|中转仓|租赁仓|临时仓|迷你仓|实验室|培训中心|车库|靶场|校区|大学|卖场|仓储中心)/;
  const STRATEGIC_SETTLEMENT_NON_CITY_RE = /(?:岛|群岛|半岛|要塞|堡垒|地堡|掩体|避难所|庇护所|基地|方舟|城邦|主城|大坝|水坝|水电站|水电枢纽|水利枢纽|庄园|牧场|农场|农庄|山谷|谷地|港湾|军港|深水[\u4e00-\u9fa5]{0,8}港|工业港|铁路港|海铁港|货运港|枢纽港|母港|海港|良港|船坞|空港|防区|营地|聚落|社区|镇区|山寨|绿洲)/;
  const STRATEGIC_SETTLEMENT_NOUN_RE = /(?:岛|群岛|半岛|要塞|堡垒|地堡|掩体|避难所|庇护所|基地|方舟|城邦|主城|(?<!汽车|影视|商|美食|购物|游乐|大学|科技|地下|电子|建材|家具|玩具|服装|皮革|动漫|影|不夜|汽配|五金|电脑|批发|书|电玩|海鲜|老|旧|新|古|长|曼彻斯特)城(?![区市镇郊东西南北内中外墙门堡])|大坝|水坝|水电站|水电枢纽|水利枢纽|庄园|牧场|农场|农庄|山谷|谷地|港湾|军港|深水[\u4e00-\u9fa5]{0,8}港|工业港|铁路港|海铁港|货运港|枢纽港|母港|海港|良港|船坞|空港|防区|营地|聚落|社区|镇区|山寨|绿洲)/;
  const CONJUNCTION_AND_RE = /(?:[与及]|(?<![浦昭颐共大温协太仁永中平三保万新泰])和(?!(?:(?<=呼和)浩特|(?<=宇和)岛|歌山|县|睦|谐|煦|缓|硕|田(?!地|野|园)|顺(?!义|德|丰)|平(?!原|坦|房|地)|风(?!电|机|力)|美(?!国|式|洲))))/;
  const NON_SETTLEMENT_WIP_TOPIC_RE = /(?:战甲|外骨骼|机甲|母机|反应堆|聚变堆|算力|服务器|护照|签证|居留|绿卡|国籍|双籍|飞机|客机|公务机|运输机|直升机|游艇|快艇|驳船|轮渡|卡车|越野车|装甲车|列车|机车|步枪|卡宾枪|手枪|弹药|基金|期货|期权|做空|猎头|集体.*休假|带薪休假|招募|招聘|挖角|科研|疫苗|抗体|血清|阻断剂|测序|攻关|毒株|PEP|实验|过渡方案|扩编计划|清剿计划|剪辑|搬空工程|改建工程|火控联调)/;
  const CANDIDATE_ONLY_NODE_RE = /(?:候选区$|随时可签约|待[^。；\n]{0,16}?(?:护照|签证|双籍|落地|资金|审批)[^。；\n]{0,10}?(?:收购|过户)|仅外围探明|早期备选)/;
  const TRANS_OCEANIC_FAR_NODE_RE = /(?:跨太平洋|跨大西洋|跨洲|跨洋|[1-9]\d{3,}\s*(?:公里|千米|km|海里|nm)|直飞[^，。；\n]{0,14}?(?:1\d|[89])(?:\.\d+)?\s*小时|短期采买驻点)/i;

  function isTransitionalFootholdSite(siteName) {
    const s = String(siteName || '').trim();
    if (!s || /^(?:进行中工程与行动队列|当前落脚空间)$/.test(s)) return true;
    const sNoQuotes = s.replace(/「[^」]*」/g, '');
    if (CONJUNCTION_AND_RE.test(sNoQuotes) || /(?:资本|基金|信托|私行|证券|投行|控股|财团)$/.test(sNoQuotes)) return true;
    const isBareCityOnly = STRATEGIC_SETTLEMENT_NOUN_RE.test(s) && !STRATEGIC_SETTLEMENT_NON_CITY_RE.test(s);
    if (isBareCityOnly && TRANSITIONAL_FOOTHOLD_NOUN_RE.test(s)) return true;
    if (STRATEGIC_SETTLEMENT_NOUN_RE.test(s) && !/(?:过渡|临时|短租|租赁)/.test(s)) return false;
    if (TRANSITIONAL_FOOTHOLD_NOUN_RE.test(s)) return true;
    return !STRATEGIC_SETTLEMENT_NOUN_RE.test(s);
  }

  function isNonPhysicalBuiltSiteEntry(siteName, zoneName) {
    const s = String(siteName || '').trim();
    const z = String(zoneName || '').trim();
    const sNoQuotes = s.replace(/「[^」]*」/g, '');
    if (/(?:资本|基金|信托|私行|证券|投行|控股|财团)$/.test(sNoQuotes)) return true;
    if (/(?:抵押授信|银团.*授信|循环.*授信|私募基金.*交割|资本化扩张架构|清零(?:满配|\d|[一二三四五六七八九十])*[^:：]*总包|实物储备总包|避难撤离.*队列|家眷登岛落户)/.test(z)) return true;
    if (CONJUNCTION_AND_RE.test(sNoQuotes) && !/(?:工坊|厂房|大厦|大楼|公寓|庄园|基地|中心|码头|机场)$/.test(sNoQuotes)) {
      if (!/(?:产线|炭厂|砖窑|围界|倒刺|报警|工坊|哨塔|水库|储能|廊道|机库|码头|跑道|厂房|基地|大楼|大坝|水电站|医院|仓库|油罐|筒仓|牧场|农场|学校|营房|营地|雷达|基建)/.test(z)) {
        return true;
      }
    }
    return false;
  }

  function extractCanonicalSettlementStem(rawLabel) {
    let s = cleanKey(rawLabel)
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/(?:全款收购.*|产权交割.*|整体收购.*|收购与.*|全域规划.*|终极蓝图.*|一期.*|二期.*|主体基建.*|总包.*|破土动工.*|筹备.*|建设.*)$/g, '')
      .trim();
    if (s.includes('·')) s = s.split('·').pop().trim();
    s = s.replace(/^(?:美国|加拿大|中国|日本|俄罗斯|英国|法国|德国|葡萄牙|希腊|冰岛|挪威|新西兰|澳大利亚)(?:[\u4e00-\u9fa5A-Za-z]{1,8}?(?:省|州|自治区|大区|县|郡))?(?=[\u4e00-\u9fa5]{2,14}(?:岛|群岛|半岛|湾|港|谷|山|堡|地堡|掩体|庄园|农场|牧场|基地|要塞|营地|聚落|城|大坝|水坝|水电站|水电枢纽|水利枢纽))/, '').trim();
    return s;
  }

  function extractSettlementPlaceCore(rawLabel) {
    const stem = extractCanonicalSettlementStem(rawLabel);
    if (!stem) return '';
    const stripped = stem
      .replace(/(?:[一二三四五六七八九十\d]+号)?(?:深水|铁轨|铁路|海铁|军民两用|综合|独立|战略|重型|货运|工业|海洋|海事|国际|生态|核心|主)*(?:深水港|工业港|铁路港|海铁港|货运港|枢纽港|军港|母港|海港|良港|港湾|港口|码头|船坞|空港|港|群岛|半岛|海岛|岛|要塞|堡垒|地堡|掩体|避难所|庇护所|基地|方舟|城邦|主城|城|大坝|水坝|水电站|水电枢纽|水利枢纽|庄园|牧场|农场|农庄|山谷|谷地|防区|营地|聚落|社区|镇区|山寨|绿洲)$/, '')
      .trim();
    return stripped.length >= 2 ? stripped : stem;
  }

  function detectStrategicAnchorSettlements(db) {
    if (!db) return [];
    const byStem = new Map();

    const PARENT_GEO_END_RE = /(?:群岛|半岛|海岛|岛|城邦|主城|城|市|镇|港湾|军港|母港|港|海湾|湾|河谷|山谷|谷地|山|要塞|堡垒|地堡|基地|大坝|水坝|水电站|水电枢纽|水利枢纽|社区|村)$/;
    const findExistingStemKey = (stem, placeCore) => {
      if (byStem.has(stem)) return stem;
      if (placeCore && placeCore.length >= 2) {
        for (const [k, v] of byStem.entries()) {
          if (v.placeCore === placeCore) return k;
        }
      }
      // Merge sub-settlement anchors (e.g. "XX岛YY码头") into their parent anchor ("XX岛") in either insertion order
      for (const k of byStem.keys()) {
        if (stem.length > k.length && k.length >= 2 && PARENT_GEO_END_RE.test(k) && stem.startsWith(k)) return k;
        if (k.length > stem.length && stem.length >= 2 && PARENT_GEO_END_RE.test(stem) && k.startsWith(stem)) return k;
      }
      return '';
    };

    const upsertAnchor = (info) => {
      if (!info || !info.stem || info.stem.length < 2) return;
      const placeCore = info.placeCore || extractSettlementPlaceCore(info.stem);
      const hitKey = findExistingStemKey(info.stem, placeCore);
      const prev = hitKey ? byStem.get(hitKey) : null;
      if (!prev) {
        byStem.set(info.stem, {
          key: info.stem,
          stem: info.stem,
          aliases: new Set([info.stem]),
          placeCore,
          label: info.label || info.stem,
          stage: info.stage || 'wip',
          pct: info.stage === 'built' ? null : (info.pct ?? null),
          zonesCount: info.zonesCount || 0,
          updatedFloor: info.updatedFloor || 0,
          geoHint: info.geoHint || '',
          selfNode: info.selfNode || null
        });
        return;
      }
      if (!prev.aliases) prev.aliases = new Set([prev.stem]);
      prev.aliases.add(prev.stem);
      prev.aliases.add(info.stem);
      const isChildOfPrev = info.stem.length > prev.stem.length && PARENT_GEO_END_RE.test(prev.stem) && info.stem.startsWith(prev.stem);
      const isParentOfPrev = prev.stem.length > info.stem.length && PARENT_GEO_END_RE.test(info.stem) && prev.stem.startsWith(info.stem);
      if (isParentOfPrev) {
        byStem.delete(hitKey);
        prev.key = info.stem;
        prev.stem = info.stem;
        prev.placeCore = placeCore;
        prev.label = info.label || info.stem;
        if (info.geoHint) prev.geoHint = info.geoHint;
        byStem.set(info.stem, prev);
        for (const [ok, ov] of [...byStem.entries()]) {
          if (ok === info.stem) continue;
          if (ok.length > info.stem.length && ok.startsWith(info.stem)) {
            prev.aliases.add(ok);
            if (ov.aliases) for (const al of ov.aliases) prev.aliases.add(al);
            if (ov.stage === 'built') prev.stage = 'built';
            if (ov.zonesCount) prev.zonesCount += ov.zonesCount;
            if (ov.pct !== null && ov.pct !== undefined && prev.stage !== 'built') {
              prev.pct = Math.max(prev.pct ?? 0, ov.pct);
            }
            if (ov.selfNode && !prev.selfNode) prev.selfNode = ov.selfNode;
            prev.updatedFloor = Math.max(prev.updatedFloor || 0, ov.updatedFloor || 0);
            byStem.delete(ok);
          }
        }
      }
      if (info.stage === 'built') prev.stage = 'built';
      if (prev.stage === 'built') prev.pct = null;
      if (info.zonesCount) prev.zonesCount += info.zonesCount;
      if (info.pct !== null && info.pct !== undefined && prev.stage !== 'built') {
        prev.pct = Math.max(prev.pct ?? 0, info.pct);
      }
      if (!isChildOfPrev && !isParentOfPrev && (info.label || '').length > (prev.label || '').length && (info.label || '').length <= 22) {
        prev.label = info.label;
      }
      if (!isParentOfPrev && info.geoHint && info.geoHint.length > (prev.geoHint || '').length) {
        prev.geoHint = info.geoHint;
      }
      if (info.selfNode && !prev.selfNode) prev.selfNode = info.selfNode;
      prev.updatedFloor = Math.max(prev.updatedFloor || 0, info.updatedFloor || 0);
    };

    // 1. Built strategic settlements in db.sites (excluding transitional workshops/apartments)
    for (const s of Object.values(db.sites || {})) {
      if (!s || s.stage !== 'built') continue;
      if (isTransitionalFootholdSite(s.siteName)) continue;
      const stem = extractCanonicalSettlementStem(s.siteName);
      if (!stem || isTransitionalFootholdSite(stem)) continue;
      upsertAnchor({
        stem,
        label: s.siteName,
        stage: 'built',
        zonesCount: 1,
        updatedFloor: s.updatedFloor || 0,
        geoHint: (s.baseSpec || s.detail || '').slice(0, 140)
      });
    }

    // 2. Locked-in / signed / under-construction strategic settlements in WIP queue
    for (const s of Object.values(db.sites || {})) {
      if (!s || s.stage !== 'wip') continue;
      const rawCand = (!s.siteName || /^(?:进行中工程与行动队列|当前落脚空间)$/.test(s.siteName))
        ? s.zoneName
        : s.siteName;
      if (!rawCand || NON_SETTLEMENT_WIP_TOPIC_RE.test(rawCand)) continue;
      const cleanedLabel = cleanKey(rawCand)
        .replace(/(?:全款收购.*|产权交割.*|整体收购.*|收购与.*|全域规划.*|一期.*|二期.*|主体基建.*|总包.*|破土动工.*|筹备.*|建设.*)$/g, '')
        .trim();
      if (!cleanedLabel || !STRATEGIC_SETTLEMENT_NOUN_RE.test(cleanedLabel) || isTransitionalFootholdSite(cleanedLabel)) continue;
      const detailBlob = `${s.zoneName || ''} ${s.detail || ''}`;
      const isCommitted = (typeof s.pct === 'number' && s.pct >= 15) ||
        /(?:已付[^。；\n]{0,12}?定金|已签(?:署|约)?|PSA|过户|交割|破土|动工|进场|施工|主基地|全域)/.test(detailBlob);
      if (!isCommitted) continue;
      const stem = extractCanonicalSettlementStem(cleanedLabel);
      if (!stem) continue;
      upsertAnchor({
        stem,
        label: cleanedLabel,
        stage: 'wip',
        pct: s.pct ?? null,
        updatedFloor: s.updatedFloor || 0,
        geoHint: (s.detail || '').slice(0, 160)
      });
    }

    // 3. Match or harvest geographic context from locked-in self-NODE records (before closing promotes them to built SITE)
    for (const nd of Object.values(db.nodes || {})) {
      if (!nd || CANDIDATE_ONLY_NODE_RE.test(`${nd.name || ''} ${nd.status || ''}`)) continue;
      const nStem = extractCanonicalSettlementStem(nd.name);
      const nCore = extractSettlementPlaceCore(nd.name);
      if (!nStem) continue;
      const hitStemKey = byStem.has(nStem)
        ? nStem
        : ([...byStem.entries()].find(([, v]) => nCore && nCore.length >= 2 && v.placeCore === nCore)?.[0] || '');
      if (hitStemKey) {
        upsertAnchor({
          stem: hitStemKey,
          placeCore: byStem.get(hitStemKey).placeCore,
          label: byStem.get(hitStemKey).label,
          stage: byStem.get(hitStemKey).stage,
          updatedFloor: nd.updatedFloor || 0,
          geoHint: [nd.vector, (nd.assets || '').slice(0, 120)].filter(Boolean).join(' ｜ '),
          selfNode: nd
        });
      } else if (
        STRATEGIC_SETTLEMENT_NOUN_RE.test(nd.name || '') &&
        !isTransitionalFootholdSite(nd.name) &&
        /(?:已签(?:署)?\s*(?:PSA|收购|过户|分包)|已付[^。；\n]{0,12}?定金|已定为主基地|全面动工)/.test(nd.status || '')
      ) {
        upsertAnchor({
          stem: nStem,
          placeCore: nCore,
          label: cleanKey(nd.name),
          stage: 'wip',
          updatedFloor: nd.updatedFloor || 0,
          geoHint: [nd.vector, (nd.assets || '').slice(0, 120)].filter(Boolean).join(' ｜ '),
          selfNode: nd
        });
      }
    }

    return [...byStem.values()].sort((a, b) => {
      if (a.stage !== b.stage) return a.stage === 'built' ? -1 : 1;
      const zDiff = (b.zonesCount || 0) - (a.zonesCount || 0);
      if (Math.abs(zDiff) >= 2) return zDiff;
      return (b.updatedFloor || 0) - (a.updatedFloor || 0);
    });
  }

  function parseNodeTransportDimensions(nd) {
    const rawVec = String(nd?.vector || '').trim();
    let explicitAnchor = '';
    let bracketDimStr = '';
    let cleanVector = rawVec;

    // Parse "@归属聚集点｜[海路/陆路/空域] 方位距离耗时" (tolerating parenthetical English glosses & ASCII dot-abbrevs) or "[海路] 方位距离耗时"
    const anchorPrefixM = cleanVector.match(/^[@＠]((?:[^｜|\[\]【】\s()（）]|[（(][^）)]*[）)]){2,40})\s*[｜|·\s]\s*(.*)$/);
    if (anchorPrefixM) {
      const rawExp = anchorPrefixM[1].replace(/[（(][^）)]*[）)]/g, '').trim();
      if (rawExp.length >= 2 && rawExp.length <= 28) {
        explicitAnchor = rawExp;
        cleanVector = anchorPrefixM[2].trim();
      }
    }
    const dimBracketM = cleanVector.match(/^(?:\[([^\]]{1,24})\]|【([^】]{1,24})】)\s*(.*)$/);
    if (dimBracketM) {
      bracketDimStr = (dimBracketM[1] || dimBracketM[2] || '').trim();
      cleanVector = (dimBracketM[3] || '').trim() || cleanVector;
    }

    const dims = [];
    const dimLabels = [];
    const addDim = (code, label) => {
      if (!dims.includes(code)) dims.push(code);
      if (label && !dimLabels.includes(label)) dimLabels.push(label);
    };

    if (bracketDimStr) {
      if (/海|水|船|渡|港|湖|河/.test(bracketDimStr)) addDim('sea', /湖|河/.test(bracketDimStr) ? '水路通航' : '海路直达');
      if (/铁/.test(bracketDimStr)) addDim('land', '铁道干线');
      if (/陆|公|车|岸|街|桥/.test(bracketDimStr)) addDim('land', /岸|门户/.test(bracketDimStr) ? '陆岸门户' : '陆路高速');
      if (/空|航|飞|机/.test(bracketDimStr)) addDim('air', '空域航程');
    }

    const inspectBlob = `${nd?.name || ''} ${cleanVector} ${nd?.assets || ''}`;
    if (!dims.length || dims.length === 1) {
      if (/(?:海路|水路|海峡|渡口|滚装|驳船|快艇|轮渡|游艇|深水港|海港|货港|船坞|锚地|登岛|跨海|水运|湖运|内河码头)/.test(inspectBlob)) {
        addDim('sea', /(?:渡口|滚装|登岛)/.test(inspectBlob) ? '海路渡口' : '海水路');
      }
      if (/(?:铁道|铁路|铁轨|货运站|编组站|火车站|机务段|轨线|压轨)/.test(inspectBlob)) {
        addDim('land', '货运铁道');
      } else if (/(?:陆路|陆岸|公路|高速|州际|国道|省道|车程|驾车|步行|重卡|大桥|隧道|半岛)/.test(inspectBlob)) {
        addDim('land', /陆岸|上岸/.test(inspectBlob) ? '陆岸门户' : '陆路干线');
      }
      if (/(?:空域|航程|国际机场|支线机场|通航机场|空港|跑道|直升机|水上飞机|固定翼|起降|Jet-A|航油库|塔台)/.test(inspectBlob)) {
        addDim('air', /水上飞机/.test(inspectBlob) ? '空域/水机' : '空域航程');
      }
    }

    if (!dims.length) addDim('land', '周边陆域');
    return { explicitAnchor, dims, dimLabels, cleanVector: cleanVector || rawVec };
  }

  function analyzeSettlementPerimeterRadar(db) {
    const anchors = detectStrategicAnchorSettlements(db);
    const byAnchor = new Map();
    for (const a of anchors) {
      byAnchor.set(a.key, { anchor: a, nodes: [] });
    }
    const secondaryNodes = [];
    const allNodes = Object.values(db?.nodes || {});

    if (!anchors.length) {
      return {
        anchors: [],
        primaryAnchorKey: '',
        byAnchor,
        secondaryNodes: allNodes.map(n => ({ node: n, spatial: parseNodeTransportDimensions(n) })),
        unmappedAnchors: []
      };
    }

    // Collect transitional site stems & local city tokens so transitional errands stay out of strategic settlement rings
    const transitionalTokens = new Set();
    for (const s of Object.values(db?.sites || {})) {
      if (!s || !isTransitionalFootholdSite(s.siteName)) continue;
      if (/^(?:进行中工程与行动队列|当前落脚空间)$/.test(s.siteName)) continue;
      const core = stripOwnedLandmarkSuffix(s.siteName);
      if (core.length >= 2) transitionalTokens.add(core);
      const blob = `${s.siteName} ${s.baseSpec || ''} ${s.detail || ''}`;
      for (const m of blob.matchAll(/([\u4e00-\u9fa5]{2,6})(?:市区|街区|校区|外环)/g)) {
        if (m[1].length >= 2) transitionalTokens.add(m[1]);
      }
    }

    const escapeRe = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isIslandAnchor = (x) => x.stem.endsWith('岛') || x.label.endsWith('岛');
    const isPortAnchor = (x) => x.stem.endsWith('港') || x.label.endsWith('港');
    const isDamAnchor = (x) => /(?:坝|水电站|水电枢纽)$/.test(x.stem) || /(?:坝|水电站|水电枢纽)$/.test(x.label);
    const countEndNoun = (fn) => anchors.filter(fn).length;
    const firstIslandIdx = anchors.findIndex(isIslandAnchor);
    const firstPortIdx = anchors.findIndex(isPortAnchor);
    const onlyOneIsland = countEndNoun(isIslandAnchor) === 1;
    const onlyOnePort = countEndNoun(isPortAnchor) === 1;
    const onlyOneDam = countEndNoun(isDamAnchor) === 1;
    const GENERIC_SUB_TAIL_RE = /^(?:[东西南北中](?:岸|端|湾|港|码头|区|部|侧|翼|口|门|山|岛)|主码头|新码头|老码头|深水码头|工业港|码头|港口|机场|营地|农场|牧场|基地)$/;
    const getAnchorAliases = (a, idx, includeSubTails = false) => {
      const aliases = new Set([a.label, a.stem, a.placeCore, ...(a.aliases ? [...a.aliases] : [])].filter(x => x && x.length >= 2));
      if (a.placeCore && a.placeCore.length >= 2) {
        const tailNoun = a.stem.match(/(?:岛|港|城|镇|湾|山|谷|坝)$/)?.[0];
        if (tailNoun) aliases.add(a.placeCore + tailNoun);
      }
      if (includeSubTails && a.aliases) {
        for (const al of a.aliases) {
          if (al.length > a.stem.length + 2 && al.startsWith(a.stem)) {
            const tail = al.slice(a.stem.length).trim();
            if (tail.length >= 3 && !GENERIC_SUB_TAIL_RE.test(tail)) aliases.add(tail);
          }
        }
      }
      if ((onlyOneIsland || idx === firstIslandIdx) && isIslandAnchor(a)) {
        aliases.add('主岛');
        aliases.add('本岛');
      }
      if ((onlyOnePort || idx === firstPortIdx) && isPortAnchor(a)) {
        aliases.add('主港');
        aliases.add('本港');
        aliases.add('母港');
        aliases.add('工业港');
      }
      if (onlyOneDam && isDamAnchor(a)) {
        aliases.add('大坝');
        aliases.add('主坝');
        aliases.add('水电站');
      }
      if (idx === 0) {
        aliases.add('主基地');
        aliases.add('本部');
      }
      return aliases;
    };
    const extractAnchorDistanceKm = (a, idx, textBlob) => {
      const aliases = getAnchorAliases(a, idx, true);
      const sortedAliases = [...aliases].sort((x, y) => y.length - x.length).map(escapeRe);
      if (!sortedAliases.length) return Infinity;
      const distRe = new RegExp(`距(?:离)?(?:${sortedAliases.join('|')})(?:\\s*[（(]?[A-Za-z][A-Za-z0-9-]{1,5}[）)]?)?[东西南北中正偏上下内外岸侧约~～\\s]{0,8}?(\\d+(?:\\.\\d+)?)(?:\\s*[~～-]\\s*\\d+(?:\\.\\d+)?)?\\s*(公里|千米|km|海里|nm)`, 'i');
      const m = String(textBlob || '').match(distRe);
      if (!m) return Infinity;
      const val = Number(m[1]);
      if (!isFinite(val)) return Infinity;
      return /^(?:海里|nm)$/i.test(m[2]) ? val * 1.852 : val;
    };
    const pickNearestAnchor = (candAnchors, textBlob) => {
      let bestKey = '';
      let bestKm = Infinity;
      for (const a of candAnchors) {
        const idx = anchors.indexOf(a);
        const km = extractAnchorDistanceKm(a, idx, textBlob);
        if (km < bestKm) {
          bestKm = km;
          bestKey = a.key;
        }
      }
      return { bestKey, bestKm };
    };

    for (const nd of allNodes) {
      if (!nd) continue;
      const nStem = extractCanonicalSettlementStem(nd.name);
      const nCore = extractSettlementPlaceCore(nd.name);
      // Skip self-anchor node record from external perimeter list (stored on anchor.selfNode)
      if (anchors.some(a => a.selfNode === nd || (nStem && nStem === a.stem) || (nCore && nCore.length >= 2 && nCore === a.placeCore && nStem === a.stem))) {
        continue;
      }

      const spatial = parseNodeTransportDimensions(nd);
      const nodeFullBlob = `${nd.name || ''} ${nd.vector || ''} ${nd.status || ''}`;
      if (CANDIDATE_ONLY_NODE_RE.test(`${nd.name || ''} ${nd.status || ''}`)) {
        secondaryNodes.push({ node: nd, spatial, reason: 'candidate' });
        continue;
      }
      if (!spatial.explicitAnchor && TRANS_OCEANIC_FAR_NODE_RE.test(nodeFullBlob)) {
        secondaryNodes.push({ node: nd, spatial, reason: 'far_overseas' });
        continue;
      }

      let matchedAnchorKey = '';
      let matchedViaExplicit = false;
      const vecDistBlob = `${nd.vector || ''} ${nd.name || ''}`;
      let parsedNearestKm = Infinity;

      if (spatial.explicitAnchor) {
        const expNoAscii = spatial.explicitAnchor.replace(/^[A-Za-z0-9.]+\s*/, '').trim();
        const expClean = extractCanonicalSettlementStem(expNoAscii || spatial.explicitAnchor) || expNoAscii || spatial.explicitAnchor;
        const expCore = extractSettlementPlaceCore(expNoAscii || spatial.explicitAnchor) || expClean;
        const hits = anchors.filter(a => {
          const aliasArr = a.aliases ? [...a.aliases] : [a.stem];
          return a.stem === expClean ||
            a.stem.includes(expClean) ||
            (expClean.length >= 3 && a.stem.endsWith(expClean)) ||
            expClean.includes(a.stem) ||
            a.label.includes(expClean) ||
            aliasArr.some(al => al === expClean || (expClean.length >= 3 && al.includes(expClean))) ||
            (a.placeCore && expCore && a.placeCore.length >= 2 && expCore.length >= 2 && (
              a.placeCore === expCore || a.stem.includes(expCore) || expClean.includes(a.placeCore)
            ));
        });
        if (hits.length === 1) {
          matchedAnchorKey = hits[0].key;
          matchedViaExplicit = true;
          parsedNearestKm = extractAnchorDistanceKm(hits[0], anchors.indexOf(hits[0]), vecDistBlob);
        } else if (hits.length > 1) {
          const exactHit = hits.find(a => a.stem === expClean || a.label === spatial.explicitAnchor);
          if (exactHit) {
            matchedAnchorKey = exactHit.key;
            matchedViaExplicit = true;
            parsedNearestKm = extractAnchorDistanceKm(exactHit, anchors.indexOf(exactHit), vecDistBlob);
          } else {
            const near = pickNearestAnchor(hits, vecDistBlob);
            if (near.bestKey && isFinite(near.bestKm)) {
              matchedAnchorKey = near.bestKey;
              matchedViaExplicit = true;
              parsedNearestKm = near.bestKm;
            } else {
              const mostSpecific = [...hits].sort((a, b) => b.stem.length - a.stem.length)[0];
              matchedAnchorKey = mostSpecific.key;
              matchedViaExplicit = true;
              parsedNearestKm = Infinity;
            }
          }
        }
        if (matchedViaExplicit && !isFinite(parsedNearestKm)) {
          const rawBareVec = String(spatial.cleanVector || '');
          const bareNoParen = rawBareVec.replace(/[（(][^）)]*[）)]/g, '');
          const bareDistRe = /(\d+(?:\.\d+)?)(?:\s*[~～-]\s*\d+(?:\.\d+)?)?\s*(公里|千米|km|海里|nm)/i;
          const bareDistM = bareNoParen.match(bareDistRe) || rawBareVec.match(bareDistRe);
          if (bareDistM) {
            const bv = Number(bareDistM[1]);
            if (isFinite(bv)) parsedNearestKm = /^(?:海里|nm)$/i.test(bareDistM[2]) ? bv * 1.852 : bv;
          }
        }
      }

      if (!matchedAnchorKey && anchors.length > 1) {
        const nearAll = pickNearestAnchor(anchors, vecDistBlob);
        if (nearAll.bestKey && isFinite(nearAll.bestKm)) {
          matchedAnchorKey = nearAll.bestKey;
          parsedNearestKm = nearAll.bestKm;
        }
      }

      if (!matchedAnchorKey) {
        const vecFirstHay = `${nd.name || ''} ${nd.vector || ''}`;
        const fullHay = `${vecFirstHay} ${nd.assets || ''} ${nd.status || ''}`;
        for (const a of anchors) {
          if ((a.stem.length >= 2 && vecFirstHay.includes(a.stem)) || (a.placeCore && a.placeCore.length >= 3 && vecFirstHay.includes(a.placeCore))) {
            matchedAnchorKey = a.key;
            break;
          }
        }
        if (!matchedAnchorKey) {
          for (const a of anchors) {
            if ((a.stem.length >= 2 && fullHay.includes(a.stem)) || (a.placeCore && a.placeCore.length >= 3 && fullHay.includes(a.placeCore))) {
              matchedAnchorKey = a.key;
              break;
            }
            // Check geographic landmark tokens from anchor.geoHint (e.g. strait / peninsula / lake / harbor name)
            const geoProperNouns = String(a.geoHint || '').match(/[\u4e00-\u9fa5]{2,6}(?:海峡|群岛|半岛|海湾|大湖|北岸|山脉|盆地|河谷)/g) || [];
            if (geoProperNouns.some(gn => fullHay.includes(gn))) {
              matchedAnchorKey = a.key;
              break;
            }
          }
        }
      }

      if (!matchedAnchorKey) {
        const hay = `${nd.name || ''} ${nd.vector || ''} ${nd.assets || ''}`;
        const isTransitionalLocal = [...transitionalTokens].some(tk => tk.length >= 2 && hay.includes(tk)) ||
          /(?:校园|大学|F-1学籍|写字楼安保|零售卖场|消费级显卡|步行约\d+分钟)/.test(`${nd.threat || ''} ${nd.assets || ''} ${nd.vector || ''}`);
        if (isTransitionalLocal) {
          secondaryNodes.push({ node: nd, spatial, reason: 'transitional' });
          continue;
        }
        // Legacy save fallback: if a built primary settlement exists and node is a regional town/port/rail/city, attach to primary built anchor
        const builtAnchor = anchors.find(a => a.stage === 'built');
        if (builtAnchor) {
          matchedAnchorKey = builtAnchor.key;
        } else {
          secondaryNodes.push({ node: nd, spatial, reason: 'unlinked' });
          continue;
        }
      }

      if (matchedAnchorKey && byAnchor.has(matchedAnchorKey)) {
        byAnchor.get(matchedAnchorKey).nodes.push({ node: nd, spatial, distanceKm: parsedNearestKm });
      } else {
        secondaryNodes.push({ node: nd, spatial, reason: 'unlinked' });
      }
    }

    // Universal cluster-sibling & close-cross-mention check: avoids flagging a settlement that
    // sits directly inside an already well-mapped (<=45-50km) sibling's perimeter, while keeping
    // genuinely isolated new anchors (>50km away, no shared local hub/corridor) unmapped.
    const HUB_SPLIT_RE = new RegExp(`${CONJUNCTION_AND_RE.source}|[、/／及]`);
    const GENERIC_HUB_RE = /^(?:中心|商业|工业|国际|市区|老城|新城|城区|海岸|海湾|海峡|半岛|群岛|大陆|内陆|边境|港口|机场|渡口|码头|车站|省立|国家|北岸|南岸|东岸|西岸|前哨|主岛|本岛|主港|本港|基地|农场|牧场|大坝|水库|铁路|公路|高速|城镇|小镇|村落|社区)$/;
    const extractNodePlaceHub = (rawName) => {
      const s = String(rawName || '').replace(/[（(][^）)]*[）)]/g, '').trim();
      const region = s.includes('·') ? s.split('·')[0].trim() : '';
      const tail = s.includes('·') ? s.split('·').pop().trim() : s;
      const head = tail.split(HUB_SPLIT_RE)[0].trim();
      let core = head.replace(/(?:国际机场|支线机场|区域机场|通航机场|民航机场|军用机场|机场|空港|深水集装箱港|深水散货港|深水工业港|深水港|军港|商港|渔港|游艇港|货港|水上飞机基地|水上飞机码头|水上飞机港|渡轮枢纽码头|渡轮总站|渡轮码头|滚装渡口镇|滚装渡口|工业园区|工业园|开发区|商业中心|商贸镇|火车站|货运站|编组站|基地|中心|码头|渡口|老城区|新城区|城区|市区|港口|港湾|河谷|山谷|林区镇|小镇|市|镇|县|区|村|港|湾|站)+$/g, '').trim();
      if (/^[\u4e00-\u9fa5]{3,}[A-Za-z]{1,4}$/.test(core)) core = core.replace(/[A-Za-z]{1,4}$/, '').trim();
      if (core.length < 2 || GENERIC_HUB_RE.test(core)) return { region, core: '' };
      return { region, core };
    };
    const MIDPOINT_CLAUSE_RE = /(?:介于|位于|坐落于|处于|夹在|横亘于)[^，。；\n]{0,36}(?:之间|中段|中间|之中|航线中|水道中|海峡中|连线中)/g;
    const anchorSiteBlob = new Map();
    for (const a of anchors) {
      const aAl = a.aliases ? [...a.aliases] : [a.stem];
      const parts = [a.selfNode?.vector || '', a.geoHint || ''];
      for (const s of Object.values(db?.sites || {})) {
        if (!s || !s.siteName || isTransitionalFootholdSite(s.siteName)) continue;
        const sStem = extractCanonicalSettlementStem(s.siteName);
        if (sStem === a.stem || aAl.includes(sStem) || (a.stem.length >= 2 && sStem.startsWith(a.stem))) {
          parts.push(s.baseSpec || s.detail || '');
        }
      }
      anchorSiteBlob.set(a.key, parts.join(' '));
    }
    const anchorSpecificAliases = new Map();
    const VAGUE_ALIAS_RE = /^(?:主基地|本部|工业港|大坝|主坝|水电站)$/;
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      anchorSpecificAliases.set(a.key, [...getAnchorAliases(a, i, true)].filter(x => x.length >= 2 && !VAGUE_ALIAS_RE.test(x)));
    }
    const MID_SEP_RE = new RegExp(`${CONJUNCTION_AND_RE.source}|[至到]`);
    const hasMidpointBetween = (text, keyA, keyB) => {
      const alA = anchorSpecificAliases.get(keyA) || [];
      const alB = anchorSpecificAliases.get(keyB) || [];
      if (!alA.length || !alB.length) return false;
      const matches = String(text || '').match(MIDPOINT_CLAUSE_RE);
      if (!matches) return false;
      return matches.some(seg => {
        const sides = seg.split(MID_SEP_RE).filter(Boolean);
        if (sides.length < 2) return false;
        const left = sides[0], right = sides.slice(1).join('');
        const aL = alA.some(x => left.includes(x)), aR = alA.some(x => right.includes(x));
        const bL = alB.some(y => left.includes(y)), bR = alB.some(y => right.includes(y));
        return (aL && bR) || (bL && aR);
      });
    };
    const wellMappedAnchors = anchors.filter(a => (byAnchor.get(a.key)?.nodes.length || 0) >= 3);
    const findCoveringSibling = (a, idxA) => {
      const aBucket = byAnchor.get(a.key);
      const aNodes = aBucket?.nodes || [];
      const aBlob = anchorSiteBlob.get(a.key) || '';
      for (const s of wellMappedAnchors) {
        if (s.key === a.key) continue;
        const idxS = anchors.indexOf(s);
        const sNodes = byAnchor.get(s.key)?.nodes || [];
        const sBlob = anchorSiteBlob.get(s.key) || '';
        if (extractAnchorDistanceKm(a, idxA, sBlob) <= 45 || extractAnchorDistanceKm(s, idxS, aBlob) <= 45) return { sibling: s, via: 'direct_dist' };
        for (const nd of allNodes) {
          if (!nd) continue;
          const vb = `${nd.vector || ''} ${nd.name || ''}`;
          const da = extractAnchorDistanceKm(a, idxA, vb);
          if (da > 50) continue;
          const ds = extractAnchorDistanceKm(s, idxS, vb);
          if (da + ds <= 50) return { sibling: s, via: `bridge:${nd.id || nd.name}` };
        }
        for (const item of [...sNodes, ...aNodes]) {
          if (!isFinite(item.distanceKm) || item.distanceKm > 20) continue;
          const blob = `${item.node.vector || ''} ${item.node.assets || ''}`;
          if (hasMidpointBetween(blob, a.key, s.key)) return { sibling: s, via: `midpoint:${item.node.id || item.node.name}` };
        }
        for (const na of aNodes) {
          if (!isFinite(na.distanceKm) || na.distanceKm > 30) continue;
          const ha = extractNodePlaceHub(na.node.name);
          if (!ha.core) continue;
          for (const ns of sNodes) {
            if (!isFinite(ns.distanceKm) || ns.distanceKm > 30 || (na.distanceKm + ns.distanceKm) > 50) continue;
            const hs = extractNodePlaceHub(ns.node.name);
            if (!hs.core || hs.core !== ha.core) continue;
            if (ha.region && hs.region && ha.region !== hs.region) continue;
            return { sibling: s, via: `shared_hub:${ha.core}(${na.distanceKm}+${ns.distanceKm})` };
          }
        }
      }
      return null;
    };
    const unmappedAnchors = [];
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const bucket = byAnchor.get(a.key);
      const directCount = bucket?.nodes.length || 0;
      if (directCount >= 3) continue;
      let closeCross = 0;
      for (const [ok, ob] of byAnchor.entries()) {
        if (ok === a.key) continue;
        for (const item of ob.nodes) {
          const vb = `${item.node.vector || ''} ${item.node.name || ''}`;
          if (extractAnchorDistanceKm(a, i, vb) <= 50) closeCross++;
        }
      }
      if (directCount + closeCross >= 3) {
        if (bucket) bucket.coveredReason = `close_cross(${directCount}+${closeCross})`;
        continue;
      }
      const cov = findCoveringSibling(a, i);
      if (cov) {
        if (bucket) {
          bucket.coveredBy = cov.sibling;
          bucket.coveredReason = cov.via;
        }
        continue;
      }
      unmappedAnchors.push(a);
    }
    return {
      anchors,
      primaryAnchorKey: anchors[0]?.key || '',
      byAnchor,
      secondaryNodes,
      unmappedAnchors
    };
  }

  function extractWipMeta(text) {
    const s = String(text || '');
    const leadPct = s.match(/^\s*(\d{1,3})%/) || s.match(/[（(]\s*(\d{1,3})%/) || s.match(/(?:推进至|升至|进至|达|进度)\s*(\d{1,3})%/);
    const pct = leadPct ? Math.min(100, Math.max(0, Number(leadPct[1]))) : null;

    const sNorm = s
      .replace(/(20\d{2})\s*年\s*/g, '$1年')
      .replace(/(\d{1,2})\s*月\s*/g, '$1月')
      .replace(/(\d{1,2})\s*日/g, '$1日');

    let targetWindow = '';
    const clearComboM = sNorm.match(/(20\d{2}[.年/-]\d{1,2}[.月/-]\d{1,2}日?\s*(?:竣工|完工|封顶|交付)[^，,。；;)）|｜\n]{0,14}?(?:清场|交付))/);
    const fullCompletionM = sNorm.match(/(?:工期)?(?:稳守|死守|锁定|锁|定于|预计|力争|拟于?)\s*(20\d{2}年(?:春末夏初|夏秋之交|秋冬季|冬春季|[春夏秋冬]季?|(?:上半|下半)年|\d{1,2}(?:[~～至-]\d{1,2})?月(?:[上中下]旬|[初底末前])*|[初底末前]+)(?:前)?[^，,。；;)）|｜\n]{0,10}?(?:全面竣工|全数收官|全部竣工|全面完工|同步落成|同步交付|全面投运|全部交付|分批(?:携家属)?登岛(?:落户)?|分批(?:上岛)?入库))/);
    const parenScheduleM = sNorm.match(/[（(]([^）)]*预计20\d{2}年[^）)]{1,36}?(?:签发|获批|落地|下证|交付|竣工|完工|收官|过户|登岛|入库))[）)]/);
    const redlineM = sNorm.match(/(?:工期)?(?:稳守|死守|锁定|锁|定于|预计|力争)\s*(20\d{2}(?:年(?:春末夏初|秋冬季|冬春季|[春夏秋冬]季?|(?:上半|下半)年|[初底末]前?)|[.年/-]\d{1,2}(?:[~～至-]\d{1,2})?(?:[.月/-]\d{1,2}日?|月(?:[上中下]旬|[初底末前])*))(?:[^，,。；;)）|｜\n]{0,14}?(?:全面竣工|全数收官|竣工|完工|封顶|落成|交付|收官|投产|投运|合装|套壳集成|集成|驶抵[^，,。；;)）|｜\n]{0,6}|清场|签发|获批|过户|登岛|入库|红线))?)/);
    const nearEtaM = sNorm.match(/((?:拟|预计|锁)\s*(?:20\d{2}年\d{1,2}(?:[~～至-]\d{1,2})?月[上中下旬初底末前]*|\d{1,2}[.月]\d{1,2}(?:[~～-]\d{1,2})?日?|\d{1,2}月[上中下旬初底末]+前?|\d+(?:[~～-]\d+)?\s*(?:周|天|日|个月)[内后]?|年底明初|明年\d{1,2}月[初底中]?)[^，,。；;)）|｜\n]{0,12}?(?:交付|竣工|完工|收官|合装|验收|验机|验货|提货|投运|签发|过户)?)/);
    if (clearComboM) targetWindow = clearComboM[1].trim();
    else if (fullCompletionM) targetWindow = fullCompletionM[1].replace(/\s+/g, '').trim();
    else if (parenScheduleM) targetWindow = parenScheduleM[1].replace(/\s+/g, '').trim();
    else if (redlineM) targetWindow = redlineM[1].replace(/\s+/g, '').trim();
    else if (nearEtaM) targetWindow = nearEtaM[1].replace(/\s+/g, '').trim();

    return { pct, targetWindow };
  }

  function isValidOwnedPhysicalSiteName(siteName) {
    const s = String(siteName || '').trim();
    if (!s || s.length < 3 || s.length > 26) return false;
    if (/^(?:进行中工程与行动队列|当前落脚空间)$/.test(s)) return false;
    // Exclude multi-region conjunctions, macro regions, procurement channels, & financial/legal shells
    if (CONJUNCTION_AND_RE.test(s) || /[至]|全球|离岸|欧亚|北美|跨国|六壳|基金|信托|暗线|采购|人力体系|大陆侧|长三角|外省/.test(s)) return false;
    // Must end with or contain a concrete physical site/facility/vessel noun (not a bare city/district/province)
    if (!/(?:岛|湾|港|仓|厂|房|院|中心|基地|庄园|牧场|农场|农庄|地堡|掩体|营|哨|公寓|室|屋|楼|厦|店|馆|所|码头|机场|车|船|艇|舰|列车|城|大坝|水坝|水电站|水电枢纽|水利枢纽|谷|咽喉)/.test(s)) return false;
    if (/(?:市|省|州|县|区|总部)$/.test(s) && !/(?:厂房|园区|工业区.*仓|基地|训练区|营区|防区|牧场|码头)$/.test(s)) return false;
    return true;
  }

  function registerOwnedSiteName(db, siteName, stage = 'built') {
    if (stage !== 'built' || !isValidOwnedPhysicalSiteName(siteName)) return;
    if (!Array.isArray(db._ownedSiteNames)) db._ownedSiteNames = [];
    if (!db._ownedSiteNames.includes(siteName)) db._ownedSiteNames.push(siteName);
  }

  function trackBundledMainHouse(db, siteName, zoneName, detailText, floor, targetWindow = '') {
    if (!siteName || /^(?:进行中工程与行动队列|当前落脚空间)$/.test(siteName)) return;
    const combined = `${zoneName || ''} ${detailText || ''}`;
    if (!/(?:一期|总包|整体基建|主体基建|全岛基建|全区基建|全境基建|园区基建|地堡基建|掩体基建|堡垒基建)/.test(zoneName || '')) return;
    if (!/(?:悬崖|山脊|海景|半山|核心)?主楼/.test(combined)) return;

    if (!db._mainHouseTracker) db._mainHouseTracker = {};
    const prev = db._mainHouseTracker[siteName] || { siteName, title: '', targetWindow: '', clearWindow: '', latestMilestone: '', lastFloor: 0, retired: false };
    if (prev.retired) return;
    const titleM = combined.match(/((?:悬崖|山脊|海景|半山)?(?:核心)?主楼(?:[与及和＋+/](?:北岭|南岭|东岭|西岭)?(?:管家|随从|生活)?副楼)?)/);
    let nextTitle = prev.title;
    if (titleM && (!nextTitle || (titleM[1].length > nextTitle.length && titleM[1].length <= 16))) {
      nextTitle = titleM[1];
    }
    if (!nextTitle) nextTitle = '核心主楼与管家副楼';
    db._mainHouseTracker[siteName] = {
      ...prev,
      siteName,
      title: nextTitle,
      targetWindow: targetWindow || prev.targetWindow || '',
      lastFloor: Math.max(prev.lastFloor || 0, floor)
    };
  }

  function isNonPhysicalSiteBucket(sn) {
    const s = String(sn || '').trim();
    return !s || /^(?:进行中工程与行动队列|当前落脚空间)$/.test(s) || /(?:全系|全球|运力|资本|基金|信托|家族办公室|体系|暗线|采购|人力|总署|编队|舰队|联队|防务部|航空部|后勤部|行政部|财务部|法务部)$/.test(s);
  }

  function areWipSitesCompatible(a, b, topicStr = '') {
    const sa = String(a || '').trim(), sb = String(b || '').trim();
    if (!sa || !sb || sa === sb || sa.includes(sb) || sb.includes(sa)) return true;
    if (isNonPhysicalSiteBucket(sa) || isNonPhysicalSiteBucket(sb)) return true;
    const coreA = sa.replace(/(?:独立|工业|核心|一号|二号|深水|铁路|综合|重型|临时)/g, '');
    const coreB = sb.replace(/(?:独立|工业|核心|一号|二号|深水|铁路|综合|重型|临时)/g, '');
    if (coreA && coreB && (coreA === coreB || (Math.min(coreA.length, coreB.length) >= 4 && (coreA.includes(coreB) || coreB.includes(coreA))))) return true;
    const t = String(topicStr || '').replace(/[（(][^）)]*[）)]/g, '').trim();
    // Long specific or codenamed project topics relocate between bases rather than existing as independent generic builds (like "围墙加固")
    if (t && (/[「『][^」』]{2,}[」』]/.test(t) || /[A-Za-z]{2,}[- ]?\d+/.test(t) || t.replace(/[^\u4e00-\u9fa5]/g, '').length >= 12)) return true;
    return false;
  }

  function upsertSiteRecord(db, siteNameRaw, zoneNameRaw, stage, newTextRaw, floor, isFullBaseSpec = false, explicitId = '') {
    let siteName = cleanKey(siteNameRaw) || '当前落脚空间';
    let zoneName = cleanKey(zoneNameRaw).replace(/^\[在建\/在途\d+\]\s*/, '').trim() || '主体区域';
    if ((zoneName.match(/「/g) || []).length > (zoneName.match(/」/g) || []).length) zoneName += '」';
    const newText = String(newTextRaw || '').replace(/⚓/g, '').trim();
    if (!newText) return;
    registerOwnedSiteName(db, siteName, stage);

    const effectiveWipTopic = (sName, zName) => /^(?:核心区|主体区域|在建进度|总体进度)$/.test(zName) ? sName : zName;
    if (stage === 'wip') {
      if (/^(?:核心区|主体区域|在建进度|总体进度)$/.test(zoneName) && siteName !== '当前落脚空间') {
        zoneName = siteName;
        siteName = '进行中工程与行动队列';
      }
      const incomingTopic = effectiveWipTopic(siteName, zoneName);
      let matchedOldKey = null;
      let prevWip = null;
      for (const [k, rec] of Object.entries(db.sites)) {
        const recTopic = effectiveWipTopic(rec.siteName, rec.zoneName);
        if (rec.stage === 'wip' && areWipSitesCompatible(siteName, rec.siteName, incomingTopic) && isSameWipTopic(recTopic, incomingTopic)) {
          matchedOldKey = k;
          prevWip = rec;
          break;
        }
      }
      if (matchedOldKey) {
        if (siteName === '进行中工程与行动队列' && prevWip.siteName && prevWip.siteName !== '进行中工程与行动队列') {
          siteName = prevWip.siteName;
        }
        delete db.sites[matchedOldKey];
      }
      const wMeta = extractWipMeta(newText);
      const finalPct = wMeta.pct !== null ? wMeta.pct : (prevWip?.pct ?? null);
      let inheritedTarget = prevWip?.targetWindow || '';
      if (!wMeta.targetWindow && inheritedTarget) {
        if (/^20\d{2}年\d{1,2}$/.test(inheritedTarget)) {
          inheritedTarget = '';
        } else if (db.currentUtc !== null && db.currentUtc !== undefined && !/20\d{2}/.test(inheritedTarget)) {
          const mdM = inheritedTarget.match(/(\d{1,2})[.月](\d{1,2})日?/);
          if (mdM) {
            const curYear = new Date(db.currentUtc).getUTCFullYear();
            const candUtc = Date.UTC(curYear, Number(mdM[1]) - 1, Number(mdM[2]));
            if (candUtc < db.currentUtc && !newText.includes(`${mdM[1]}月${mdM[2]}`)) {
              inheritedTarget = '';
            }
          }
        }
      }
      const finalTarget = wMeta.targetWindow || inheritedTarget;
      trackBundledMainHouse(db, siteName, zoneName, newText, floor, finalTarget);

      const key = `${siteName}::${zoneName}`;
      db.sites[key] = {
        id: prevWip?.id || explicitId || undefined,
        key,
        siteName,
        zoneName,
        stage: 'wip',
        pct: finalPct,
        targetWindow: finalTarget,
        baseSpec: '',
        liveNote: newText,
        detail: newText,
        updatedFloor: floor,
        updatedDate: db._lastFloorDate || prevWip?.updatedDate || ''
      };
      assignEntityId(db, 'sites', db.sites[key]);
      return;
    }

    let promotedWipId = '';
    for (const [k, rec] of Object.entries(db.sites)) {
      if (rec.stage === 'wip' && isSameWipTopic(rec.zoneName, zoneName)) {
        if (!promotedWipId && rec.id) promotedWipId = rec.id;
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
    let baseSpecFloor = prev?.baseSpecFloor ?? floor;

    if (isFullBaseSpec || !baseSpec) {
      baseSpec = newText.replace(/^(?:\+|［扩建］|\[扩建\]|新增硬件[：:])\s*/, '');
      baseSpecFloor = floor;
      if (isFullBaseSpec) liveNote = '';
    } else if (/^(?:\+|［扩建］|\[扩建\]|新增硬件[：:])/.test(newText)) {
      const cleanAdd = newText.replace(/^(?:\+|［扩建］|\[扩建\]|新增硬件[：:])\s*/, '');
      if (/^(?:截至)?(?:\d{1,2}月|\d{4}[./]\d{2}[./]\d{2})|现存活|^(?:已)?(?:移交|收回|解封|封锁)/.test(cleanAdd)) {
        liveNote = cleanAdd;
      } else {
        if (!baseSpec.includes(cleanAdd.slice(0, 16))) baseSpec = `${baseSpec}\n- ${cleanAdd}`;
        baseSpecFloor = floor;
      }
    } else if (newText.length >= baseSpec.length * 0.92 && newText.includes(baseSpec.slice(0, 18))) {
      baseSpec = newText;
      baseSpecFloor = floor;
    } else {
      liveNote = newText;
    }

    db.sites[targetKey] = {
      id: prev?.id || explicitId || promotedWipId || undefined,
      key: targetKey,
      siteName: prev?.siteName || siteName,
      zoneName: prev?.zoneName || zoneName,
      stage: 'built',
      baseSpec,
      baseSpecFloor,
      liveNote,
      detail: composeSiteDetail(baseSpec, liveNote),
      updatedFloor: floor,
      updatedDate: db._lastFloorDate || prev?.updatedDate || ''
    };
    assignEntityId(db, 'sites', db.sites[targetKey]);
  }

  // Apply structured ```Delta block lines
  function applyDeltaBlock(db, deltaText, floor, deltaOpts = {}) {
    const lines = String(deltaText || '').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = normPipe(rawLine);
      if (!line || line.startsWith('#') || line.startsWith('//') || line.startsWith('```')) continue;
      const parts = line.split('|').map(s => s.trim());
      if (parts.length < 3) continue;

      const actRaw = parts[0].toUpperCase();
      const tblRaw = parts[1].toUpperCase();

      const idTok2 = parseEntityIdToken(parts[2]);

      // 1. NSFW Sub-Vault Update (7-part + stage/traits = 9 payload slots, 12 total cols; plus legacy 3-slot format)
      if (actRaw === 'NSFW' || actRaw === '私密' || tblRaw === 'NSFW') {
        const isImplicitNpcTbl = (actRaw === 'NSFW' || actRaw === '私密') && !/^(?:NPC|人物|NSFW|私密)$/.test(tblRaw);
        const nameIdx = isImplicitNpcTbl ? 1 : 2;
        const payloadStart = nameIdx + 1;
        const nTok = isImplicitNpcTbl ? parseEntityIdToken(parts[1]) : idTok2;
        const rawIdHitNpc = nTok.id ? findKeyByEntityId(db.npcs, nTok.id) : '';
        const incomingNpcName = canonicalNpcName(nTok.cleanText || '');
        const idHitNpc = (rawIdHitNpc && (!incomingNpcName || isEntityIdNameCompatible(rawIdHitNpc, incomingNpcName, 'npcs'))) ? rawIdHitNpc : '';
        let name = idHitNpc || incomingNpcName || canonicalNpcName(parts[nameIdx]);
        if (!name) continue;
        if (!idHitNpc && !db.npcs[name] && !name.includes('·') && name.length >= 2) {
          const shortMatches = Object.keys(db.npcs).filter(k => k.startsWith(name + '·') || k.endsWith('·' + name));
          if (shortMatches.length === 1) name = shortMatches[0];
        }
        if (!db.npcs[name]) upsertNpc(db, { name }, floor);
        if (!db.npcs[name] || isMinorNpc(db.npcs[name]) || /^男/.test(db.npcs[name].genderAge || '')) continue;

        const payloadCount = parts.length - payloadStart;
        if (payloadCount >= 6 && payloadCount < 9) {
          // Guard against shifted/malformed 9-11 col rows missing body-part slots
          continue;
        }
        const prevNsfw = db.npcs[name].nsfw;
        const nsfwMergeOpts = { floor, floorDate: db._lastFloorDate || '', isSceneEvent: true };
        let mergedNsfw;
        if (payloadCount >= 9) {
          mergedNsfw = mergeNsfwSubVault(prevNsfw, {
            parts: {
              lipsNeck: parts[payloadStart],
              breasts: parts[payloadStart + 1],
              nipples: parts[payloadStart + 2],
              waistHips: parts[payloadStart + 3],
              vulva: parts[payloadStart + 4],
              vagina: parts[payloadStart + 5],
              scentVibe: parts[payloadStart + 6]
            },
            stage: parts[payloadStart + 7] || '',
            traits: joinTailParts(parts, payloadStart + 8, true)
          }, nsfwMergeOpts);
        } else {
          mergedNsfw = mergeNsfwSubVault(prevNsfw, {
            freeformAnatomy: parts[payloadStart],
            stage: parts[payloadStart + 1],
            traits: joinTailParts(parts, payloadStart + 2, true)
          }, nsfwMergeOpts);
        }
        db.npcs[name].nsfw = hasNsfwContent(mergedNsfw) ? mergedNsfw : (prevNsfw || null);
        if (deltaOpts && deltaOpts.touchedNsfw instanceof Set) deltaOpts.touchedNsfw.add(name);
        db.npcs[name].updatedFloor = floor;
        db.npcs[name].updatedDate = db._lastFloorDate || db.npcs[name].updatedDate || '';
        continue;
      }

      // 2. RECLASS (Civilian -> Military Reclassification)
      if (actRaw === 'RECLASS' || actRaw === '民转军' || actRaw === '民改军') {
        const rawIdHitCiv = idTok2.id ? findKeyByEntityId(db.equips_civ, idTok2.id) : '';
        const idHitCiv = (rawIdHitCiv && (!idTok2.cleanText || isEntityIdNameCompatible(rawIdHitCiv, idTok2.cleanText, 'equips_civ'))) ? rawIdHitCiv : '';
        const civRaw = cleanKey(idTok2.cleanText || idHitCiv || parts[2]);
        const civKey = idHitCiv || findSimilarKey(db.equips_civ, civRaw, true) || civRaw;
        const civRec = civKey ? db.equips_civ[civKey] : null;
        const qtyStr = parts[3] || '1';
        const effectiveQty = /^(?:ALL|全部)$/i.test(qtyStr) ? (civRec?.count || '1') : qtyStr;
        const milKey = cleanKey(parts[4] || parts[2]);
        const milCatRaw = parts[5] || '';
        const loadout = parts[6] || '[民改军] 战术改装列装';
        const loc = joinTailParts(parts, 7);

        if (civKey && civRec) {
          if (/^(?:ALL|全部)$/i.test(qtyStr)) {
            delete db.equips_civ[civKey];
          } else {
            const rem = formatDeductedCount(civRec.count, qtyStr);
            if (rem === 0) delete db.equips_civ[civKey];
            else if (rem !== null) civRec.count = String(rem);
          }
        }
        if (milKey) {
          const prevM = db.equips_mil[milKey];
          let nextCount = effectiveQty;
          if (prevM && parseCountNum(prevM.count) !== null && parseCountNum(effectiveQty) !== null) {
            const unit = String(prevM.count).replace(/[\d,.\s]+/g, '') || String(effectiveQty).replace(/[\d,.\s]+/g, '');
            nextCount = `${+(parseCountNum(prevM.count) + parseCountNum(effectiveQty)).toFixed(2)}${unit}`;
          }
          const finalLoadout = loadout.includes('民改军') ? loadout : `[民改军] ${loadout}`;
          db.equips_mil[milKey] = {
            id: prevM?.id,
            model: milKey,
            category: normalizeMilEquipCategory(mergeField(prevM?.category, milCatRaw), milKey, finalLoadout),
            count: nextCount,
            loadout: finalLoadout,
            location: mergeField(prevM?.location, loc || civRec?.location || ''),
            originCiv: civRaw || prevM?.originCiv || '',
            updatedFloor: floor,
            updatedDate: db._lastFloorDate || prevM?.updatedDate || ''
          };
          assignEntityId(db, 'equips_mil', db.equips_mil[milKey]);
        }
        continue;
      }

      // 3. ARCHIVE
      if (actRaw === 'ARCHIVE' || actRaw === '归档') {
        if (tblRaw !== 'NPC' && tblRaw !== '人物') continue;
        const rawIdHitNpc = idTok2.id ? findKeyByEntityId(db.npcs, idTok2.id) : '';
        const incomingNpcName = canonicalNpcName(idTok2.cleanText || '');
        const idHitNpc = (rawIdHitNpc && (!incomingNpcName || isEntityIdNameCompatible(rawIdHitNpc, incomingNpcName, 'npcs'))) ? rawIdHitNpc : '';
        const key = idHitNpc || incomingNpcName || canonicalNpcName(parts[2]);
        if (db.npcs[key] && extractRelationNum(db.npcs[key].score) < 60 && !hasNsfwContent(db.npcs[key].nsfw)) {
          db.npcs[key].archived = true;
          db.npcs[key].status = joinTailParts(parts, 3) || '已归档/离队';
          db.npcs[key].updatedFloor = floor;
          db.npcs[key].updatedDate = db._lastFloorDate || db.npcs[key].updatedDate || '';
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
        const isEq = /EQUIP|民用设备|军用设备/.test(tblRaw);
        const mapName =
          /TEAM_CIV|民事团队/.test(tblRaw) ? 'teams_civ' :
          /TEAM_MIL|武装团队|军事团队/.test(tblRaw) ? 'teams_mil' :
          /EQUIP_CIV|民用设备/.test(tblRaw) ? 'equips_civ' :
          /EQUIP_MIL|军用设备/.test(tblRaw) ? 'equips_mil' :
          /NODE|PERIMETER|AREA|周边节点|外部节点|周边环境/.test(tblRaw) ? 'nodes' :
          /SITE|据点|空间/.test(tblRaw) ? 'sites' : null;
        if (mapName) {
          const idHitK = idTok2.id ? findKeyByEntityId(db[mapName], idTok2.id) : '';
          let nameHitK = '';
          if (rawK) {
            if (db[mapName][rawK]) {
              nameHitK = rawK;
            } else if (mapName === 'sites') {
              const hasColon = rawK.includes('::');
              const sPart = hasColon ? cleanKey(rawK.split('::')[0]) : '';
              const zPart = hasColon ? rawK.split('::')[1] : rawK;
              const siteOk = (rec) => rec.stage === 'wip'
                ? areWipSitesCompatible(sPart, rec.siteName, zPart)
                : (!sPart || rec.siteName === sPart || rec.siteName.includes(sPart) || sPart.includes(rec.siteName));
              const wipHit = Object.keys(db.sites).find(k => db.sites[k].stage === 'wip' && siteOk(db.sites[k]) && isSameWipTopic(db.sites[k].zoneName, zPart));
              nameHitK = wipHit || Object.keys(db.sites).find(k => siteOk(db.sites[k]) && isSameWipTopic(db.sites[k].zoneName, zPart)) || '';
            } else if (mapName === 'nodes') {
              nameHitK = findSimilarNodeKey(db.nodes, rawK) || '';
            } else {
              nameHitK = findSimilarKey(db[mapName], rawK, isEq) || '';
            }
          }
          const safeIdHitK = (idHitK && (!rawK || isEntityIdNameCompatible(idHitK, rawK, mapName))) ? idHitK : '';
          let key = nameHitK || safeIdHitK || rawK;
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
          if (mapName === 'sites' && /主楼/.test(idTok2.cleanText || rawK) && db._mainHouseTracker) {
            const cleanTarget = cleanKey(idTok2.cleanText || rawK);
            const sPart = cleanTarget.includes('::') ? cleanKey(cleanTarget.split('::')[0]) : '';
            for (const [trSite, trObj] of Object.entries(db._mainHouseTracker)) {
              if (!sPart || trSite === sPart || trSite.includes(sPart) || sPart.includes(trSite)) {
                trObj.retired = true;
              }
            }
          }
          if (mapName === 'sites') {
            const zRemoved = db.sites[key]?.zoneName || (rawK.includes('::') ? rawK.split('::')[1] : (idTok2.cleanText || rawK));
            const sRemoved = db.sites[key]?.siteName || (rawK.includes('::') ? rawK.split('::')[0] : '');
            if (zRemoved) {
              if (!Array.isArray(db._removedWipTopics)) db._removedWipTopics = [];
              db._removedWipTopics.push({ siteName: cleanKey(sRemoved), zoneName: cleanKey(zRemoved), floor });
            }
          }
          if (db[mapName][key]) {
            if (mapName === 'sites' && /主楼/.test(db.sites[key].zoneName || '') && db._mainHouseTracker?.[db.sites[key].siteName]) {
              db._mainHouseTracker[db.sites[key].siteName].retired = true;
            }
            const qtyField = mapName === 'teams_mil' ? 'strength' : 'count';
            if (/^(?:ALL|全部)$/i.test(qty) || !db[mapName][key][qtyField]) {
              delete db[mapName][key];
            } else {
              const rem = formatDeductedCount(db[mapName][key][qtyField], qty);
              if (rem === 0) delete db[mapName][key];
              else if (rem !== null) db[mapName][key][qtyField] = String(rem);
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
          db.ai_core = sanitizeAiCoreRecord(prevAi, {
            online: true,
            name: aiName,
            hardware: parts[3] || '',
            network: parts[4] || '',
            persona: parts[5] || '',
            task: joinTailParts(parts, 6) || '',
            calibration: prevAi.calibration || '',
            updatedFloor: floor,
            updatedDate: db._lastFloorDate || prevAi.updatedDate || ''
          });
          continue;
        }
        if (tblRaw === 'NPC' || tblRaw === '人物') {
          const rawIdHitNpc = idTok2.id ? findKeyByEntityId(db.npcs, idTok2.id) : '';
          const cleanCanonNpc = canonicalNpcName(idTok2.cleanText || '');
          const idHitNpc = (rawIdHitNpc && (!cleanCanonNpc || (!(db.npcs[cleanCanonNpc] && cleanCanonNpc !== rawIdHitNpc) && isEntityIdNameCompatible(rawIdHitNpc, cleanCanonNpc, 'npcs')))) ? rawIdHitNpc : '';
          const resolvedNpcName = idHitNpc || idTok2.cleanText || parts[2];
          // Auto-coalesce 13+/14+ column NPC rows where AI split "性别·年龄 | 人种/族裔" across parts[3] and parts[4]
          if (
            parts.length >= 12 &&
            (isUnchangedToken(parts[3]) || /^(?:[男女]|[男女][·･•\s]*\d{1,3}岁?|\d{1,3}岁)$/.test(parts[3])) &&
            parts[4] &&
            parts[4].length <= 16 &&
            (isValidPowerTierToken(parts[8]) || isUnchangedToken(parts[8])) &&
            !isValidPowerTierToken(parts[7]) &&
            (/(?:关系|信任|好感)\s*\d/.test(parts[7]) || /(?:裔|族|人|籍|混血|白人|黑人|拉丁|盎撒|斯拉夫|北欧|东欧|南欧|西欧|欧陆|中东|阿拉伯|犹太)$/.test(parts[4]))
          ) {
            const mergedGAH = isUnchangedToken(parts[3])
              ? parts[4]
              : (isUnchangedToken(parts[4]) ? parts[3] : `${parts[3]}·${parts[4]}`);
            parts.splice(3, 2, mergedGAH);
          }
          if (parts.length >= 13 && (isUnchangedToken(parts[11]) || (isUnchangedToken(parts[12]) && parts[11].length <= 36) || /(?:语态|语感|腔调|口吻|说话|声线|口语)/.test(parts[11]) || (parts[11].length <= 24 && parts[12].length >= 6))) {
            upsertNpc(db, {
              id: (idHitNpc || !rawIdHitNpc) ? (idTok2.id || undefined) : undefined,
              name: resolvedNpcName,
              genderAge: parts[3],
              role: parts[4],
              org: parts[5],
              score: parts[6],
              tier: parts[7],
              location: parts[8],
              look: parts[9],
              personality: isUnchangedToken(parts[10]) ? '' : parts[10],
              voice: parts[11],
              note: joinTailParts(parts, 12, true)
            }, floor);
          } else if (parts.length >= 12) {
            upsertNpc(db, {
              id: (idHitNpc || !rawIdHitNpc) ? (idTok2.id || undefined) : undefined,
              name: resolvedNpcName,
              genderAge: parts[3],
              role: parts[4],
              org: parts[5],
              score: parts[6],
              tier: parts[7],
              location: parts[8],
              look: parts[9],
              trait: parts[10],
              note: joinTailParts(parts, 11, true)
            }, floor);
          } else if (parts.length === 11 && !isUnchangedToken(parts[7]) && !isValidPowerTierToken(parts[7])) {
            // 11-column shorthand where AI omitted the `战力 tier` slot and placed `location` at parts[7] and `note` at parts[10]!
            upsertNpc(db, {
              id: (idHitNpc || !rawIdHitNpc) ? (idTok2.id || undefined) : undefined,
              name: resolvedNpcName,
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
              id: (idHitNpc || !rawIdHitNpc) ? (idTok2.id || undefined) : undefined,
              name: resolvedNpcName,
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
          const oldTk = idTok2.id ? findKeyByEntityId(db.teams_civ, idTok2.id) : '';
          let prevId = oldTk ? db.teams_civ[oldTk]?.id : '';
          let useOldTk = oldTk;
          if (oldTk && idTok2.cleanText && cleanKey(idTok2.cleanText) !== oldTk) {
            const nextName = canonicalizeTeamNameAndNotes(idTok2.cleanText, parts[4]).name || cleanKey(idTok2.cleanText);
            const existingNameMatch = nextName && (db.teams_civ[nextName] || findSimilarKey(db.teams_civ, nextName, false));
            const compat = isEntityIdNameCompatible(oldTk, nextName || idTok2.cleanText, 'teams_civ', {
              existingLeader: db.teams_civ[oldTk]?.leader,
              incomingLeader: parts[4],
              existingBlob: `${db.teams_civ[oldTk]?.category || ''} ${db.teams_civ[oldTk]?.duty || ''}`,
              incomingBlob: `${parts[3] || ''} ${parts[7] || ''}`
            });
            if (!existingNameMatch && compat && nextName && nextName !== oldTk && nextName.length <= 28 && !db.teams_civ[nextName]) {
              db.teams_civ[nextName] = { ...db.teams_civ[oldTk], name: nextName };
              delete db.teams_civ[oldTk];
              useOldTk = nextName;
            } else if (!compat) {
              prevId = '';
              useOldTk = '';
            }
          }
          let civDuty = parts[7] || '';
          let civState = joinTailParts(parts, 8) || '在岗';
          if (parts.length >= 10) {
            const lastCol = String(parts[parts.length - 1] || '').trim();
            if (lastCol && (lastCol.length <= 36 || /^(?:在岗|全员在岗|常态在岗|执勤|待命|休整|筹建|筹备|集训|运行|稳态运行|满编|半编|隔离|外派|在途|轮休|整编|不变)/.test(lastCol))) {
              const extraKit = parts.slice(8, -1).map(s => s.trim()).filter(s => s && !isUnchangedToken(s)).join('；');
              if (extraKit) {
                if (civDuty && !isUnchangedToken(civDuty)) {
                  civDuty = `${civDuty}（配属：${extraKit}）`;
                } else {
                  const candKey = useOldTk || (idTok2.cleanText ? (canonicalizeTeamNameAndNotes(idTok2.cleanText, parts[4]).name || cleanKey(idTok2.cleanText)) : '');
                  const prevDuty = (candKey && db.teams_civ[candKey]?.duty) ? String(db.teams_civ[candKey].duty) : '';
                  civDuty = prevDuty ? (prevDuty.includes(extraKit) ? prevDuty : `${prevDuty}（配属：${extraKit}）`) : `配属：${extraKit}`;
                }
              }
              civState = lastCol;
            }
          }
          upsertTeam(db.teams_civ, idTok2.cleanText || useOldTk || parts[2], {
            id: prevId || undefined,
            category: parts[3] || '民事组织',
            leader: parts[4],
            count: parts[5],
            location: parts[6],
            duty: civDuty,
            state: civState,
            updatedFloor: floor,
            updatedDate: db._lastFloorDate
          }, false, db);
        } else if (tblRaw === 'TEAM_MIL' || tblRaw === '武装团队' || tblRaw === '军事团队') {
          const oldTk = idTok2.id ? findKeyByEntityId(db.teams_mil, idTok2.id) : '';
          let prevId = oldTk ? db.teams_mil[oldTk]?.id : '';
          let useOldTk = oldTk;
          if (oldTk && idTok2.cleanText && cleanKey(idTok2.cleanText) !== oldTk) {
            const nextName = canonicalizeTeamNameAndNotes(idTok2.cleanText, parts[4]).name || cleanKey(idTok2.cleanText);
            const existingNameMatch = nextName && (db.teams_mil[nextName] || findSimilarKey(db.teams_mil, nextName, false));
            const compat = isEntityIdNameCompatible(oldTk, nextName || idTok2.cleanText, 'teams_mil', {
              existingLeader: db.teams_mil[oldTk]?.commander,
              incomingLeader: parts[4],
              existingBlob: `${db.teams_mil[oldTk]?.branch || ''} ${db.teams_mil[oldTk]?.gear || ''}`,
              incomingBlob: `${parts[3] || ''} ${parts[7] || ''}`
            });
            if (!existingNameMatch && compat && nextName && nextName !== oldTk && nextName.length <= 28 && !db.teams_mil[nextName]) {
              db.teams_mil[nextName] = { ...db.teams_mil[oldTk], name: nextName };
              delete db.teams_mil[oldTk];
              useOldTk = nextName;
            } else if (!compat) {
              prevId = '';
              useOldTk = '';
            }
          }
          let milDuty = '';
          let milGear = parts[7] || '';
          let milReadiness = joinTailParts(parts, 8) || '战备';
          if (parts.length >= 10) {
            const lastCol = String(parts[parts.length - 1] || '').trim();
            if (lastCol && (lastCol.length <= 36 || /^(?:战备|在岗战备|在岗|全员战备|常态执勤|执勤|待命|休整|筹建|筹备|集训|实训|巡逻|驻防|满编|半编|隔离|外派|在途|机动|整编|不变)/.test(lastCol))) {
              milDuty = parts[7] || '';
              milGear = parts.slice(8, -1).map(s => s.trim()).filter(s => s && !isUnchangedToken(s)).join('；');
              milReadiness = lastCol;
            }
          }
          upsertTeam(db.teams_mil, idTok2.cleanText || useOldTk || parts[2], {
            id: prevId || undefined,
            branch: parts[3] || '防卫武装',
            commander: parts[4],
            strength: parts[5],
            deployment: parts[6],
            duty: milDuty,
            gear: milGear,
            readiness: milReadiness,
            updatedFloor: floor,
            updatedDate: db._lastFloorDate
          }, true, db);
        } else if (tblRaw === 'EQUIP_CIV' || tblRaw === '民用设备') {
          const idKey = idTok2.id ? findKeyByEntityId(db.equips_civ, idTok2.id) : '';
          const model = cleanKey(idTok2.cleanText || idKey || parts[2]);
          if (!model) continue;
          const cleanEqCount = (raw, prevCnt) => {
            const s = String(raw || '').replace(/\[(?:民改军|NEW|↑|↓)\]/gi, '').replace(/［(?:民改军|NEW|↑|↓)］/gi, '').trim();
            return s || (prevCnt ? '不变' : '1');
          };
          if (!PURE_CIV_IND_RE.test(model) && UNAMBIGUOUS_MIL_TACTICAL_RE.test(`${model} ${parts[5] || ''}`)) {
            const mKey = findExactEquipKey(db.equips_mil, model) || model;
            const prevM = db.equips_mil[mKey] || {};
            const oldCiv = findExactEquipKey(db.equips_civ, model);
            if (oldCiv) delete db.equips_civ[oldCiv];
            db.equips_mil[mKey] = {
              id: prevM.id,
              model: mKey,
              category: classifyMilEquipCategory(mKey),
              count: mergeField(prevM.count, cleanEqCount(parts[4], prevM.count)),
              loadout: mergeField(prevM.loadout, parts[5]),
              location: mergeField(prevM.location, joinTailParts(parts, 6)),
              originCiv: prevM.originCiv || '',
              updatedFloor: floor,
              updatedDate: db._lastFloorDate || prevM.updatedDate || ''
            };
            assignEntityId(db, 'equips_mil', db.equips_mil[mKey]);
          } else {
            const exactMatchOther = findExactEquipKey(db.equips_civ, model);
            const idCompat = Boolean(idKey && (!idTok2.cleanText || isEntityIdNameCompatible(idKey, model, 'equips_civ')));
            const useIdKey = (idCompat && (!exactMatchOther || exactMatchOther === idKey)) ? idKey : '';
            const key = (useIdKey && !idTok2.cleanText) ? useIdKey : (exactMatchOther || model);
            const prev = (useIdKey && db.equips_civ[useIdKey]) ? db.equips_civ[useIdKey] : (db.equips_civ[key] || {});
            if (useIdKey && useIdKey !== key) delete db.equips_civ[useIdKey];
            const nextCivSpec = mergeField(prev.spec, parts[5]);
            const rawCivCat = mergeField(prev.category, parts[3] || '');
            db.equips_civ[key] = {
              id: prev.id || (!idKey ? (idTok2.id || undefined) : undefined),
              model: key,
              category: normalizeCivEquipCategory(rawCivCat, `${key} ${nextCivSpec}`),
              count: mergeField(prev.count, cleanEqCount(parts[4], prev.count)),
              spec: nextCivSpec,
              location: mergeField(prev.location, joinTailParts(parts, 6)),
              updatedFloor: floor,
              updatedDate: db._lastFloorDate || prev.updatedDate || ''
            };
            assignEntityId(db, 'equips_civ', db.equips_civ[key]);
          }
        } else if (tblRaw === 'EQUIP_MIL' || tblRaw === '军用设备') {
          const idKey = idTok2.id ? findKeyByEntityId(db.equips_mil, idTok2.id) : '';
          const model = cleanKey(idTok2.cleanText || idKey || parts[2]);
          if (!model) continue;
          const cleanEqCount = (raw, prevCnt) => {
            const s = String(raw || '').replace(/\[(?:民改军|NEW|↑|↓)\]/gi, '').replace(/［(?:民改军|NEW|↑|↓)］/gi, '').trim();
            return s || (prevCnt ? '不变' : '1');
          };
          const exactMatchOther = findExactEquipKey(db.equips_mil, model);
          const idCompat = Boolean(idKey && (!idTok2.cleanText || isEntityIdNameCompatible(idKey, model, 'equips_mil')));
          const useIdKey = (idCompat && (!exactMatchOther || exactMatchOther === idKey)) ? idKey : '';
          const key = (useIdKey && !idTok2.cleanText) ? useIdKey : (exactMatchOther || model);
          const prev = (useIdKey && db.equips_mil[useIdKey]) ? db.equips_mil[useIdKey] : (db.equips_mil[key] || {});
          if (useIdKey && useIdKey !== key) delete db.equips_mil[useIdKey];
          const nextMilLoadout = mergeField(prev.loadout, parts[5]);
          const rawMilCat = mergeField(prev.category, parts[3] || '');
          db.equips_mil[key] = {
            id: prev.id || (!idKey ? (idTok2.id || undefined) : undefined),
            model: key,
            category: normalizeMilEquipCategory(rawMilCat, key, nextMilLoadout),
            count: mergeField(prev.count, cleanEqCount(parts[4], prev.count)),
            loadout: nextMilLoadout,
            location: mergeField(prev.location, joinTailParts(parts, 6)),
            originCiv: prev.originCiv || '',
            updatedFloor: floor,
            updatedDate: db._lastFloorDate || prev.updatedDate || ''
          };
          assignEntityId(db, 'equips_mil', db.equips_mil[key]);
        } else if (tblRaw === 'SITE' || tblRaw === '据点' || tblRaw === '空间') {
          const idSiteKey = idTok2.id ? findKeyByEntityId(db.sites, idTok2.id) : '';
          const prevSiteById = idSiteKey ? db.sites[idSiteKey] : null;
          const cleanIncoming = cleanKey(idTok2.cleanText);
          // Check if cleanIncoming already matches an existing site/WIP by name (prevents stale pre-V2.3 shifted [#ID] from colliding)
          let existingNameMatch = null;
          if (cleanIncoming) {
            const sCand = cleanIncoming.includes('::') ? cleanKey(cleanIncoming.split('::')[0]) : '';
            const zCand = cleanIncoming.includes('::') ? cleanIncoming.split('::')[1] : cleanIncoming;
            existingNameMatch = Object.values(db.sites).find(s =>
              s.key === cleanIncoming || (
                s.stage === 'wip' &&
                areWipSitesCompatible(sCand, s.siteName, zCand) &&
                isSameWipTopic(s.zoneName, zCand)
              )
            ) || null;
          }
          const idSiteCompat = Boolean(prevSiteById && (!cleanIncoming || isEntityIdNameCompatible(idSiteKey, cleanIncoming, 'sites')));
          const useIdTarget = (idSiteCompat && (!existingNameMatch || existingNameMatch === prevSiteById)) ? prevSiteById : null;
          const keptSiteId = existingNameMatch?.id || useIdTarget?.id || '';
          const rawKey = cleanKey(cleanIncoming || (useIdTarget ? (useIdTarget.siteName + '::' + useIdTarget.zoneName) : '') || parts[2]);
          if (!rawKey) continue;
          const stRaw = String(parts[3] || '').trim();
          const stage = (useIdTarget && isUnchangedToken(stRaw))
            ? useIdTarget.stage
            : (/在建|待建|在途|施工|规划|待并编|起草|wip/i.test(stRaw) ? 'wip' : 'built');
          if (useIdTarget && idSiteKey && useIdTarget.stage === 'wip' && stage === 'built') {
            delete db.sites[idSiteKey];
          }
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
          if (useIdTarget && idSiteKey && useIdTarget.stage === stage) {
            const nextSiteKey = `${siteName}::${zoneName}`;
            if (nextSiteKey !== idSiteKey && !db.sites[nextSiteKey] && db.sites[idSiteKey] === useIdTarget) {
              db.sites[nextSiteKey] = { ...useIdTarget, key: nextSiteKey, siteName, zoneName };
              delete db.sites[idSiteKey];
            }
          }
          if (stage === 'wip' && Array.isArray(db._removedWipTopics) && db._removedWipTopics.length) {
            db._removedWipTopics = db._removedWipTopics.filter(r => !isSameWipTopic(r.zoneName, zoneName));
          }
          const fullText = joinTailParts(parts, 4);
          upsertSiteRecord(db, siteName, zoneName, stage, fullText, floor, false, keptSiteId);
        } else if (tblRaw === 'NODE' || tblRaw === 'PERIMETER' || tblRaw === 'AREA' || tblRaw === '周边节点' || tblRaw === '外部节点' || tblRaw === '周边环境') {
          let idNodeKey = idTok2.id ? findKeyByEntityId(db.nodes, idTok2.id) : '';
          let prevNodeId = idNodeKey ? db.nodes[idNodeKey]?.id : '';
          if (idNodeKey && idTok2.cleanText) {
            const nextNk = canonicalNodeName(idTok2.cleanText);
            if (nextNk && nextNk !== idNodeKey) {
              const shared = isEntityIdNameCompatible(idNodeKey, nextNk, 'nodes');
              const nextTailLen = nextNk.includes('·') ? nextNk.split('·').pop().trim().length : nextNk.length;
              if (shared && nextNk.length >= 2 && nextTailLen <= 34 && nextNk.length <= 44 && !db.nodes[nextNk]) {
                db.nodes[nextNk] = { ...db.nodes[idNodeKey], name: nextNk };
                delete db.nodes[idNodeKey];
              } else if (!shared) {
                // Mismatched #ID pointing to an unrelated place: do not clobber existing node
                idNodeKey = '';
                prevNodeId = '';
              }
            }
          }
          let vecCol = parts[3] || '';
          let thrCol = parts[4] || '';
          let assCol = parts[5] || '';
          let staCol = joinTailParts(parts, 6);
          // Self-heal historical full-width pipe "｜" inside "@聚集点｜[海路/陆路/空域] ..." that normPipe split into 2 columns
          if (parts.length >= 8 && /^[@＠]/.test(vecCol) && !/[\[\]【】]/.test(vecCol) && /^(?:\[|【)/.test(thrCol)) {
            vecCol = `${vecCol}·${thrCol}`;
            thrCol = parts[5] || '';
            assCol = parts[6] || '';
            staCol = joinTailParts(parts, 7);
          }
          upsertNodeRecord(db, {
            id: prevNodeId || undefined,
            name: idTok2.cleanText || idNodeKey || parts[2],
            vector: vecCol,
            threat: thrCol,
            assets: assCol,
            status: staCol
          }, floor);
        } else if (tblRaw === 'CHRONICLE' || tblRaw === '纪事' || tblRaw === '大事记') {
          const id = cleanKey(parts[2]) || `C-F${floor}`;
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
    const s = String(key || '');
    // Primary infantry weapons / small-arms / personal tactical kits take precedence over incidental sub-clause keywords
    if (
      /(?:步兵武器|轻重步兵|轻武器|单兵武器|单兵军火|战术装具|防弹插板|防弹衣|夜视仪|维护备件包|防爆.*轮胎|复合(?:战术)?弓|反曲弓|战术弓|军用弩|十字弩|战术弩|猎箭|破甲箭|箭矢|手持.*电台|加密.*电台|战术电台|对讲机|步话机|单兵电台)/.test(s) &&
      !/(?:武装直升机|专用直升机|直升机|战斗机|攻击机|轰炸机|运输机|炮艇机|无人机|护卫舰|巡逻艇|导弹艇|装甲车|步兵战车|军卡|通信车|迫击炮|机动战甲|飞行战甲|复合战甲|外骨骼)/.test(s)
    ) {
      return '单兵军火与战术装备';
    }
    if (/(?:双星|卫星|轨道载荷|星载.*雷达|弹药.*(?:机床|产线)|炮弹.*(?:设备线|产线)|装药.*设备线|机载弹药|航空.*弹药.*储备|重型曲射|迫击炮弹|防空导弹)/.test(s)) {
      return '重火器与防空雷达';
    }
    if (/战机|战斗机|飞机|客机|公务机|运输机|炮艇机|直升机|旋翼机|无人机|航空(?![铝钛钢材合级煤油燃汽耳箱母])|翼下|武器挂架|通用挂架|任务挂架|机腹挂架|武器吊舱|机炮吊舱|火箭吊舱|侦察吊舱|光电吊舱|火箭巢|舱门机枪|\b(?:AT-\d{3}\w*|AH-\d+\w*|MD\s*5\d{2}\w*|DHC-\d+\w*|Bell\s*-?\d+\w*|H\d{3}M?|AW\d{3}|PC-\d+|DA\d+|C20[68]\w*|UH-\d+|CH-\d+)\b/i.test(s)) return '战术与军改航空器';
    if (/舰|船|艇|轮渡|潜艇|水翼/.test(s) && !/舰炮|遥控.*站|导弹架|声呐|舰载|炮艇机/.test(s)) return '武装与军用舰艇';
    if (/列车|火车|机车|车厢|装甲车|战车|步兵战车|运兵车|破障车|悍马|军卡|战术卡车|通信车|油弹车|突击车|特种车|防弹车|播音车|战甲|外骨骼|能量偏转护盾|护盾原型|\b(?:HEMTT|FMTV|HMMWV|M11\d+|M10[78]\d|M97[78])\b/i.test(s)) return '陆铁装甲与特种战车';
    if (/轨道炮|近防炮|高炮|无后坐力炮|火炮|舰炮|机炮站|遥控.*站|炮塔|导弹|防空|火箭筒|榴弹|重机枪|通用机枪|迫击炮|雷达|防潜|声呐|电磁压制/.test(s)) return '重火器与防空雷达';
    return '单兵军火与战术装备';
  }

  function normalizeCivEquipCategory(rawCat, modelAndSpec) {
    const c = String(rawCat || '').trim();
    const mSpec = String(modelAndSpec || '');
    if (!c || isUnchangedToken(c) || c === '民用设施设备') return classifyCivEquipCategory(mSpec);
    if (/(?:生物安全柜|PCR|核酸|离心机|呼吸机|监护仪|彩超|除颤|血析|灭菌柜|高压灭菌|培养箱|测序仪|血细胞|生化分析|牙科|手术台|手术灯|无影灯|麻醉机|DR机|CT机|核磁|MRI|超声诊断|流式细胞)/.test(mSpec) && !/母机|机床|铣床|车床|反应堆|载具|卡车|飞机|舰|船/.test(mSpec)) {
      return '科研医疗与民生设施';
    }
    if (/^(?:工业母机|母机产线|能源电力|重工机床|能源产线|动力能源)/.test(c)) return '工业母机与能源产线';
    if (/^(?:科研医疗|医疗民生|科研仪器|医疗设备|通信算力|民生保障)/.test(c)) return '科研医疗与民生设施';
    if (/^(?:民用交通|民用载具|交通载具|交通工程|工程载具|工程机械|航空载具|航海载具|船舶载具|车辆载具|铁道载具)/.test(c)) return '民用交通与工程载具';
    return c;
  }

  function normalizeMilEquipCategory(rawCat, modelOnly, loadoutStr = '') {
    const c = String(rawCat || '').trim();
    const mStr = String(modelOnly || '');
    const modelInferred = classifyMilEquipCategory(mStr);
    const unambiguousInfantry = /(?:步兵武器|轻重步兵|单兵|复合(?:战术)?弓|反曲弓|战术弓|军用弩|十字弩|战术弩|猎箭|破甲箭|箭矢|手持.*电台|加密.*电台|战术电台|对讲机|步话机|防弹衣|防弹插板|夜视仪)/.test(mStr) &&
      !/(?:战机|战斗机|飞机|运输机|炮艇机|直升机|无人机|护卫舰|巡逻艇|巡逻舰|战船|导弹艇|装甲车|战车|突击车|运兵车|军卡|通信车|卡车|皮卡|列车|机车|战甲|外骨骼|火炮|舰炮|迫击炮|炮塔|遥控.*站|导弹)/.test(mStr);
    const fullInferred = modelInferred !== '单兵军火与战术装备'
      ? modelInferred
      : (/(?:步兵武器|轻武器|单兵|步枪|卡宾枪|手枪|冲锋枪|霰弹枪|狙击|战术装具|防弹衣|防弹插板|夜视仪|备件包|轮胎|复合(?:战术)?弓|反曲弓|战术弓|猎箭|破甲箭|箭矢|手持.*电台|加密.*电台|战术电台|对讲机|步话机)/.test(mStr)
          ? '单兵军火与战术装备'
          : classifyMilEquipCategory(`${mStr} ${loadoutStr || ''}`));
    if (!c || isUnchangedToken(c) || c === '军用武装平台') return fullInferred;
    if (/^单兵军火/.test(c)) {
      return modelInferred !== '单兵军火与战术装备' ? modelInferred : '单兵军火与战术装备';
    }
    if (/^(?:空军|运输机|炮艇机|战术航空|战术与军改航空器|航空武装|军改航空)/.test(c)) {
      return modelInferred === '单兵军火与战术装备' && unambiguousInfantry
        ? '单兵军火与战术装备'
        : '战术与军改航空器';
    }
    if (/^(?:海军|海警|主力.*舰|军用舰艇|武装舰艇|武装与军用舰艇|海事武装)/.test(c)) {
      return modelInferred === '单兵军火与战术装备' && unambiguousInfantry
        ? '单兵军火与战术装备'
        : '武装与军用舰艇';
    }
    if (/^(?:陆铁装甲|特种战车|装甲载具|陆铁装甲与特种战车|单兵战甲)/.test(c)) {
      return modelInferred === '单兵军火与战术装备' && unambiguousInfantry
        ? '单兵军火与战术装备'
        : '陆铁装甲与特种战车';
    }
    if (/^(?:重火器|重火防空|重火与防空|防空雷达|重火器与防空雷达|重型火器|重型军火|火炮防空|军工产线)/.test(c)) {
      return modelInferred === '单兵军火与战术装备' && unambiguousInfantry
        ? '单兵军火与战术装备'
        : '重火器与防空雷达';
    }
    return fullInferred;
  }

  function registerEquipItem(db, rawModel, countStr, specStr, locStr, forceMil, floor) {
    const model = canonicalEquipModel(rawModel);
    if (!model || model.length < 2 || model.length > 40) return;
    if ((model.match(/[\u4e00-\u9fa5A-Za-z]/g) || []).length < 2) return;
    if (/^(?:装载机|火车头|自有火车头|中继|远程大机|北约\d+|领航车|军民车厢)$/.test(model)) return;
    if (/(?:(?:船艇|舰艇|飞机|固定翼|旋翼|航空|装甲)编队$|公开在役编队|\d+机公开|\d+人|首批|次批|总计|合计|人员|阶段|里程碑|包裹|签收|随时可|备件可装|及[一二三四]号|及已完成|突击艇及.{2,16}艇|(?:滚装船|轮渡)与.{2,16}?(?:突击|快艇)|号」?与「?.{1,12}?号|与\d+架.{2,18}?机|与.{2,18}?(?:冷库|铣床|榴弹|跟踪仪))/.test(model)) return;

    const SUB_WEAPON_MOUNT_RE = /(?:舰炮|机炮|遥控.*站|武器站|炮塔|导弹架|火箭巢|舱门机枪|托盘|吊舱|挂架)/;
    const isPureCivInd = PURE_CIV_IND_RE.test(model);
    const isMil = !isPureCivInd && (forceMil || MIL_EQUIP_HINT_RE.test(`${rawModel} ${model} ${specStr}`));
    const cleanCnt = (!isUnchangedToken(countStr) && countStr) ? String(countStr).trim() : '';
    if (isMil) {
      let originCiv = '';
      const isSubWeaponMount = SUB_WEAPON_MOUNT_RE.test(model);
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
        id: prev.id,
        model: key,
        category: classifyMilEquipCategory(key),
        count: cleanCnt || prev.count || '1',
        loadout: mergeField(prev.loadout, originCiv ? `[民改军] ${specStr || '战术改装列装'}` : specStr),
        location: mergeField(prev.location, locStr),
        originCiv: originCiv || prev.originCiv || '',
        updatedFloor: floor,
        updatedDate: db._lastFloorDate || prev.updatedDate || ''
      };
      assignEntityId(db, 'equips_mil', db.equips_mil[key]);
    } else {
      const simMilCheck = findSimilarKey(db.equips_mil, model, true);
      if (simMilCheck && !SUB_WEAPON_MOUNT_RE.test(simMilCheck)) return;
      const simCiv = findSimilarKey(db.equips_civ, model, true);
      const key = simCiv ? (model.length > simCiv.length && model.length <= 28 ? model : simCiv) : model;
      const prev = (simCiv && db.equips_civ[simCiv]) ? db.equips_civ[simCiv] : {};
      if (simCiv && simCiv !== key) delete db.equips_civ[simCiv];
      db.equips_civ[key] = {
        id: prev.id,
        model: key,
        category: classifyCivEquipCategory(key),
        count: cleanCnt || prev.count || '1',
        spec: mergeField(prev.spec, specStr),
        location: mergeField(prev.location, locStr),
        updatedFloor: floor,
        updatedDate: db._lastFloorDate || prev.updatedDate || ''
      };
      assignEntityId(db, 'equips_civ', db.equips_civ[key]);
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

  function splitTopLevelSemicolons(str) {
    const out = [];
    let depth = 0;
    let cur = '';
    for (const ch of String(str || '')) {
      if (ch === '（' || ch === '(' || ch === '［' || ch === '[' || ch === '「') depth++;
      else if (ch === '）' || ch === ')' || ch === '］' || ch === ']' || ch === '」') depth = Math.max(0, depth - 1);
      if (depth === 0 && (ch === '；' || ch === ';')) {
        if (cur.trim()) out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function compactMatchChars(s) {
    return String(s || '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/[与及和的之在、，,。：:；;|｜\s·\-/「」『』【】\[\]]/g, '')
      .toUpperCase();
  }

  function isMatchingRemovedWipTopic(rem, candTitle) {
    if (!rem || !candTitle) return false;
    const fullRem = [rem.siteName, rem.zoneName].filter(Boolean).join(' ');
    if (isSameWipTopic(rem.zoneName, candTitle) || (fullRem && isSameWipTopic(fullRem, candTitle))) return true;
    const tComp = compactMatchChars(candTitle);
    const rComp = compactMatchChars(fullRem || rem.zoneName);
    if (tComp.length < 4 || rComp.length < 4) return false;
    let bg = 0;
    const tot = Math.max(1, tComp.length - 1);
    for (let i = 0; i < tComp.length - 1; i++) {
      if (rComp.includes(tComp.slice(i, i + 2))) bg++;
    }
    const [sh, lg] = tComp.length <= rComp.length ? [tComp, rComp] : [rComp, tComp];
    return bg >= 4 && (bg / tot) >= 0.48 && charBagContainment(sh, lg) >= 0.72;
  }

  function findMatchingWipKeyForPanelItem(db, itemTitle) {
    const rawTitle = cleanKey(itemTitle);
    if (!rawTitle) return null;
    if (db.sites?.[rawTitle]?.stage === 'wip') return rawTitle;
    const hasColon = rawTitle.includes('::');
    const siteFilter = hasColon ? cleanKey(rawTitle.split('::')[0]) : '';
    const matchTitle = hasColon ? cleanKey(rawTitle.split('::').slice(1).join('::')) : rawTitle;
    if (!matchTitle) return null;
    const tCompact = compactMatchChars(matchTitle);
    if (tCompact.length < 3) return null;
    const tQuote = (matchTitle.match(/「([^」]{2,14})」/) || [])[1] || '';

    const allWipEntries = Object.entries(db.sites || {}).filter(([, rec]) => rec && rec.stage === 'wip');
    const scopedEntries = siteFilter
      ? allWipEntries.filter(([, rec]) => rec.siteName === siteFilter || rec.siteName.includes(siteFilter) || siteFilter.includes(rec.siteName))
      : [];
    const pool = (siteFilter && scopedEntries.length) ? scopedEntries : allWipEntries;

    let bestKey = null;
    let bestScore = 0;

    for (const [k, rec] of pool) {
      if (siteFilter && !scopedEntries.length && rec.siteName && rec.siteName !== '进行中工程与行动队列' && !rec.siteName.includes(siteFilter) && !siteFilter.includes(rec.siteName)) {
        continue;
      }
      const zBlob = `${rec.siteName} ${rec.zoneName}`;
      if (isSameWipTopic(rec.zoneName, matchTitle) || isSameWipTopic(zBlob, rawTitle)) {
        return k;
      }
      if (tQuote && zBlob.includes(`「${tQuote}」`)) {
        return k;
      }
      const zCompact = compactMatchChars(zBlob);
      const dCompact = compactMatchChars(`${zBlob} ${rec.detail || ''}`);
      if (zCompact.length < 3) continue;

      let zBg = 0, dBg = 0, totalBg = Math.max(1, tCompact.length - 1);
      for (let i = 0; i < tCompact.length - 1; i++) {
        const bg = tCompact.slice(i, i + 2);
        if (zCompact.includes(bg)) zBg++;
        if (dCompact.includes(bg)) dBg++;
      }
      const zRatio = zBg / totalBg;
      const dRatio = dBg / totalBg;
      const bagZ = charBagContainment(tCompact, zCompact);

      let score = 0;
      if (zBg >= 4 && zRatio >= 0.42) score = 60 + zBg * 2 + zRatio * 20;
      else if (zBg >= 3 && dRatio >= 0.55) score = 55 + dBg * 1.5;
      else if (tCompact.length <= 7 && zBg >= 2 && bagZ >= 0.78) score = 52 + bagZ * 20;

      if (score > bestScore) {
        bestScore = score;
        bestKey = k;
      }
    }
    return bestScore >= 50 ? bestKey : null;
  }

  // 0-Token Local Panel Reconciler: Syncs <details class="apoc-site"> live site snapshots & packed WIP percentages missed by apoc-delta!
  function reconcileFromApocSitePanel(db, mesText, floor) {
    const sitePanelM = String(mesText || '').match(/<details[^>]*apoc-site[^>]*>([\s\S]*?)<\/details>/i);
    if (!sitePanelM) return;
    const lines = sitePanelM[1].replace(/<summary>[\s\S]*?<\/summary>/i, '').split(/\r?\n/);
    let section = '';
    const latestUnmatchedPanelWips = [];

    const sameFloorWipBlob = Object.values(db.sites || {})
      .filter(s => s.stage === 'wip' && s.updatedFloor === floor)
      .map(s => `${s.zoneName} ${s.detail || ''}`)
      .join('\n');

    const normSiteLookup = s => stripOwnedLandmarkSuffix(String(s || '').includes('·') ? String(s).split('·').pop() : s);

    for (const rawL of lines) {
      const trimL = rawL.trim();
      if (!trimL) continue;
      if (/^[-•*▸]?\s*\*\*(?:🔒\s*)?(?:当前所在空间实景|常驻实景|已落成空间|已落成实景|本周新近竣工|新近竣工)[^*]*\*\*/.test(trimL)) {
        section = 'built';
        const inlineRest = trimL.replace(/^[-•*▸]?\s*\*\*(?:🔒\s*)?(?:当前所在空间实景|常驻实景|已落成空间|已落成实景|本周新近竣工|新近竣工)[^*]*\*\*[：:]?\s*/, '').trim();
        if (inlineRest) reconcileBuiltLine(inlineRest);
        continue;
      }
      if (/^[-•*▸]?\s*\*\*(?:📊\s*)?(?:在建|进行中|未竣工|待交付|建设[与、/及]采购|工程进度)[^*]*\*\*/.test(trimL)) {
        section = 'wip';
        continue;
      }
      if (!/^[-•*▸]\s+/.test(trimL)) continue;
      const body = trimL.replace(/^[-•*▸]\s+/, '').replace(/\*\*+/g, '').trim();
      if (!body) continue;

      if (section === 'built') {
        reconcileBuiltLine(body);
      } else if (section === 'wip') {
        const chunks = splitTopLevelSemicolons(body);
        const isPackedMulti = chunks.length >= 2 && chunks.filter(c => /\d{1,3}%/.test(c)).length >= 2;
        for (const chunk of (isPackedMulti ? chunks : [body])) {
          reconcileWipChunk(chunk, isPackedMulti);
        }
      }
    }
    if (section === 'wip') {
      db._latestSitePanelWips = { floor, date: db._lastFloorDate || '', sameFloorWipBlob, items: latestUnmatchedPanelWips };
    }

    function reconcileBuiltLine(lineBody) {
      const colonIdx = lineBody.search(/(?<!:)[：:](?!:)/);
      if (colonIdx < 2) return;
      const rawHead = lineBody.slice(0, colonIdx);
      const rawTitle = cleanKey(rawHead).replace(/[（(][^）)]*[）)]/g, '').trim();
      const liveDesc = lineBody.slice(colonIdx + 1).replace(/⚓/g, '').trim();
      if (!rawTitle || !liveDesc || liveDesc.length < 8) return;
      // Hard Built-vs-WIP Semantic Firewall: never write sub-100% construction progress bars into a built site's liveNote!
      if (
        /^(?:进度\s*)?\d{1,2}%\s*(?:[｜|—\-]|预计)/.test(liveDesc) ||
        (/(?:一期深化改造|二期扩建|新立项|筹建|在建|采购队列)/.test(rawTitle) && /(?:预计[^。\n]{0,20}(?:竣工|交付)|\b\d{1,2}%\b)/.test(liveDesc))
      ) {
        reconcileWipChunk(lineBody, false);
        return;
      }
      const siteHeadForMatch = rawTitle.includes('::') ? cleanKey(rawTitle.split('::')[0]) : rawTitle;
      const titleCore = normSiteLookup(siteHeadForMatch);
      if (titleCore.length < 3) return;

      const matchingBuilt = Object.values(db.sites || {}).filter(s => {
        if (s.stage !== 'built') return false;
        if (s.siteName === siteHeadForMatch || s.siteName.includes(siteHeadForMatch) || siteHeadForMatch.includes(s.siteName)) return true;
        const sCore = normSiteLookup(s.siteName);
        return sCore.length >= 3 && (sCore === titleCore || (Math.min(sCore.length, titleCore.length) >= 4 && (sCore.includes(titleCore) || titleCore.includes(sCore))));
      });
      let target = null;
      if (matchingBuilt.length === 1) {
        target = matchingBuilt[0];
      } else if (matchingBuilt.length > 1) {
        const zPart = rawTitle.includes('::') ? cleanKey(rawTitle.split('::').pop()) : (rawTitle.includes('·') ? cleanKey(rawTitle.split('·').pop()) : '');
        if (zPart && zPart.length >= 2) {
          const zSlug = normalizeZoneMatchSlug(zPart);
          const narrowed = matchingBuilt.filter(s =>
            s.zoneName === zPart || s.zoneName.includes(zPart) || (zSlug.length >= 3 && normalizeZoneMatchSlug(s.zoneName).includes(zSlug))
          );
          if (narrowed.length === 1) target = narrowed[0];
        }
      }
      if (target && (target.updatedFloor || 0) < floor) {
        target.liveNote = liveDesc;
        target.detail = composeSiteDetail(target.baseSpec, target.liveNote);
        target.updatedFloor = floor;
        target.updatedDate = db._lastFloorDate || target.updatedDate || '';
      }
    }

    function reconcileWipChunk(chunkRaw, isPacked) {
      const cleanChunk = cleanKey(chunkRaw);
      if (!cleanChunk) return;

      let title = '', pct = null, note = '';
      const parenM = cleanChunk.match(/^(.+?)[（(]\s*(\d{1,3})%\s*(?:[，,｜|：:\s]\s*([^）)]*))?[）)]\s*(.*)$/);
      const colonPctM = !parenM && cleanChunk.match(/^((?:[^：:]|::)+?)[：:](?!:)\s*(?:[^0-9%｜|；;\n]{0,24}?(?:推进至|升至|进至|达|进度)?\s*)?(\d{1,3})%\s*[｜|，,；;]?\s*(.*)$/);
      const colonTimeQueueM = !parenM && !colonPctM && cleanChunk.match(/^((?:[^：:]|::){4,44}?)[：:](?!:)\s*([^。\n]*?(?:持续|合规|审批|推进中|在途|筹备|排产|施工|改装|尽调|办理)[^。\n]*)$/);
      if (parenM) {
        title = cleanKey(parenM[1]);
        pct = Number(parenM[2]);
        note = [parenM[3], parenM[4]].map(x => String(x || '').trim()).filter(Boolean).join('；');
      } else if (colonPctM) {
        title = cleanKey(colonPctM[1]);
        pct = Number(colonPctM[2]);
        note = String(colonPctM[3] || '').trim();
      } else if (colonTimeQueueM) {
        title = cleanKey(colonTimeQueueM[1]);
        pct = null;
        note = String(colonTimeQueueM[2] || '').trim();
      } else {
        return;
      }
      if (!title || (pct !== null && pct >= 100)) return;
      if (pct === null && (note.length < 8 || /^(?:无|暂无|已全面竣工|已完成交付)/.test(note))) return;

      const hitKey = findMatchingWipKeyForPanelItem(db, title);
      if (hitKey && db.sites[hitKey]) {
        const rec = db.sites[hitKey];
        if ((rec.updatedFloor || 0) >= floor) return;
        const pctChanged = pct !== null && rec.pct !== pct;
        if (pct !== null) rec.pct = pct;
        const wMeta = extractWipMeta(note);
        if (wMeta.targetWindow) rec.targetWindow = wMeta.targetWindow;

        if (pct !== null) {
          if (!isPacked && note.length >= 14) {
            rec.liveNote = `${pct}% ｜ ${note}`;
            rec.detail = rec.liveNote;
          } else if (/^\s*\d{1,3}%\s*[｜|]/.test(rec.detail || '')) {
            rec.detail = String(rec.detail).replace(/^\s*\d{1,3}%/, `${pct}%`);
            rec.liveNote = rec.detail;
          } else if (rec.detail) {
            rec.detail = `${pct}% ｜ ${rec.detail}`;
            rec.liveNote = rec.detail;
          }
        } else if (!isPacked && note.length >= 10) {
          rec.liveNote = note;
          rec.detail = note;
        }
        if (pctChanged || (!isPacked && note.length >= 12)) {
          rec.updatedFloor = floor;
          rec.updatedDate = db._lastFloorDate || rec.updatedDate || '';
        }
        return;
      }

      // Record unmatched live panel WIP candidates; skip topics explicitly REMOVE'd in apoc-delta on the same or recent floor!
      const cleanNewTitle = title.replace(/中$/, '').trim();
      const wasRecentlyRemoved = Array.isArray(db._removedWipTopics) && db._removedWipTopics.some(r =>
        (floor - (r.floor || 0)) <= 12 && isMatchingRemovedWipTopic(r, cleanNewTitle)
      );
      if (cleanNewTitle.length >= 4 && !wasRecentlyRemoved) {
        latestUnmatchedPanelWips.push({ title: cleanNewTitle, pct, note });
      }
    }
  }

  function scanMainHouseMilestonesInFloor(db, mesText, floor) {
    const trackers = db._mainHouseTracker;
    if (!trackers || !Object.keys(trackers).length) return;
    const cleanTxt = String(mesText || '')
      .replace(/<details\b[^>]*apoc-(?:cot|delta)[^>]*>[\s\S]*?<\/details>/gi, '')
      .replace(/```Delta[\s\S]*?```/gi, '')
      .replace(/```(?:1|2|3|4|5|6)[\s\S]*?```/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\*\*+/g, '');

    const clauses = cleanTxt.split(/[。！？\n；;]+/);
    for (const tr of Object.values(trackers)) {
      if (tr.retired) continue;
      const siteStem = extractCanonicalSettlementStem(tr.siteName) || tr.siteName;
      for (const rawC of clauses) {
        const c = rawC.trim();
        if (!c) continue;
        if (/主楼/.test(c) || (siteStem && siteStem.length >= 2 && c.includes(siteStem) && /一期|总包|主楼|清场/.test(c))) {
          const clearM = c.match(/(20\d{2}[.年/-]\d{1,2}[.月/-]\d{1,2}日?[^。\n]{0,18}?(?:\d{1,2}[.月/-]\d{1,2}日?)?[^。\n]{0,10}?(?:清场|竣工|封顶|交付))/);
          if (clearM) tr.clearWindow = clearM[1].replace(/\s+/g, '');
        }
        if (c.length < 10 || c.length > 110) continue;
        if (!/主楼/.test(c)) continue;
        if (/(?:基坑|地基|浇筑|封顶|钢构|主体|防弹玻璃|幕墙|Low-E|机电|暖通|地源热泵|古韵|基层精装|连廊)/.test(c) && !/^(?:选|若|建议|拟选)/.test(c)) {
          const concise = c.replace(/^[-•*▸\s]+/, '').replace(/^(?:同时|此外|另外|其中|目前)[，,\s]*/, '').trim();
          if (concise.length >= 10 && concise.length <= 96) {
            tr.latestMilestone = concise;
            tr.lastFloor = Math.max(tr.lastFloor || 0, floor);
          }
        }
      }
    }
  }

  function scanLegacyFloor(db, mesText, floor) {
    if (!mesText || typeof mesText !== 'string') return;

    const prevDateBeforeFloor = db.currentDate || '';
    const tlMeta = extractFloorTimelineMeta(mesText);
    if (tlMeta.dateStr) {
      if (!db.firstDate) {
        db.firstDate = tlMeta.dateStr;
        db.firstUtc = tlMeta.utcMs;
      }
      if (tlMeta.dateStr !== prevDateBeforeFloor) {
        db._todayCheckedIn = false;
      }
      db._lastFloorDate = tlMeta.dateStr;
      db.currentDate = tlMeta.dateStr;
      db.currentDDay = tlMeta.dDayStr;
      db.currentUtc = tlMeta.utcMs;
      db.daysToBreach = tlMeta.daysToBreach;
      if (db.firstUtc !== null && tlMeta.utcMs !== null && tlMeta.utcMs >= db.firstUtc) {
        db.elapsedCalendarDays = Math.round((tlMeta.utcMs - db.firstUtc) / 86400000) + 1;
      }
    }
    if (tlMeta.hasDailyCheckIn) db._hasDailyCheckIn = true;
    if (tlMeta.explicitNotCheckedIn) db._todayCheckedIn = false;
    else if (tlMeta.todayCheckedIn) db._todayCheckedIn = true;
    if (tlMeta.netWorthStr) {
      db._latestNetWorthStr = tlMeta.netWorthStr;
    }
    if (db._postOutbreakFloor < 0 && tlMeta.isPostOutbreak) {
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

    // 0A. Detect protagonist AI-capable tech heritage in <details class="apoc-self"> / legacy ```Self & sync <details class="apoc-aicore">
    const selfPanelM = mesText.match(/<details[^>]*apoc-self[^>]*>([\s\S]*?)<\/details>/i) || mesText.match(/```Self\s*([\s\S]*?)```/i);
    if (selfPanelM && AI_CAPABLE_TECH_RE.test(selfPanelM[1])) {
      db._hasStarkTech = true;
    }
    const aiCorePanelM = mesText.match(/<details[^>]*apoc-(?:aicore|jarvis)[^>]*>([\s\S]*?)<\/details>/i);
    if (aiCorePanelM) {
      const innerAi = aiCorePanelM[1];
      const sumM = innerAi.match(/<summary>\s*([^<｜|]+?)\s*(?:\s+·\s+[^<]*|[｜|][^<]*)?<\/summary>/i) || innerAi.match(/<summary>\s*([^<·｜|]+?)\s*(?:[·｜|][^<]*)?<\/summary>/i);
      const rawTitleName = cleanKey(sumM ? sumM[1] : '').replace(/(?:离线)?(?:智能)?中枢$/, '').trim();
      const hwM = innerAi.match(/\*\*(?:算力与并网负载|算力与硬件挂载|算力与节点)\*\*[：:]\s*([^\n]+)/);
      const calM = innerAi.match(/\*\*(?:量化测算与路线提示|方案验算与矫正建议|本轮方案验算与矫正|方案矫正)\*\*[：:]\s*([^\n]+)/);
      const taskM = innerAi.match(/\*\*(?:脱敏图谱与后台课题|后台持续课题|工程图谱脱敏)\*\*[：:]\s*([^\n]+)/);
      const prevAi = db.ai_core || {};
      db.ai_core = sanitizeAiCoreRecord(prevAi, {
        online: true,
        name: rawTitleName || prevAi.name || '离线AI中枢',
        hardware: hwM ? hwM[1].replace(/\*\*+/g, '').trim() : '',
        network: '',
        persona: '',
        task: taskM ? taskM[1].replace(/\*\*+/g, '').trim() : '',
        calibration: calM ? calM[1].replace(/\*\*+/g, '').trim() : '',
        updatedFloor: floor,
        updatedDate: db._lastFloorDate || prevAi.updatedDate || ''
      });
    }

    // 0. Scan <details class="apoc-npcs"> for V3.1 heritage, personality/voice rows; buffer ephemeral NSFW rows until after Delta!
    const pendingPanelNsfw = [];
    const sceneNpcsMatch = mesText.match(/<details[^>]*apoc-npcs[^>]*>([\s\S]*?)<\/details>/i);
    if (sceneNpcsMatch) {
      let curSceneNpc = null;
      for (const rawL of sceneNpcsMatch[1].split(/\r?\n/)) {
        const trimL = rawL.trim();
        const topM = trimL.match(/^-\s*\*\*([^*]{2,20})\*\*\s*[（(]([^）)]*)[）)]/);
        if (topM && !/(?:外貌|性格|语态|关系|独立内心|唇舌|胸乳|胸部|乳首|乳头|腰腹|臀部|外阴|小穴|幽径|体香|气息|同场|列席|陪站|旁听|其余|背景|在座)/.test(topM[1])) {
          curSceneNpc = canonicalNpcName(topM[1]);
          const hSegs = normPipe(topM[2]).split('|').map(x => x.trim()).filter(Boolean);
          if (curSceneNpc && hSegs.length >= 4) {
            // V3.1 4-part header: (性别·年龄｜人种/族裔｜职务/身份｜战力段位)
            const tierLike = /^(?:E|D|C|B|A|S|SS|SSS|UR)[+-]?$/;
            const headerTierM = (hSegs[3] || '').match(/^(?:(?:战力|段位)\s*)?((?:UR|SSS|SS|S|A|B|C|D|E|F)[+-]?)(?=$|[\s·(（\[［|｜级])/i);
            if (/^[男女]/.test(hSegs[0]) && !tierLike.test(hSegs[1])) {
              const prevNpc = db.npcs[curSceneNpc];
              const nextHdrTier = headerTierM ? headerTierM[1].toUpperCase() : '不变';
              const gaChanged = !prevNpc || !prevNpc.genderAge;
              const herChanged = !prevNpc || (!prevNpc.heritage && Boolean(hSegs[1]));
              const tierChanged = !prevNpc || (nextHdrTier !== '不变' && prevNpc.tier !== nextHdrTier);
              if (gaChanged || herChanged || tierChanged) {
                upsertNpc(db, {
                  name: curSceneNpc,
                  genderAge: hSegs[0],
                  heritage: hSegs[1],
                  tier: nextHdrTier
                }, floor);
              }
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
              let pvSegs = normPipe(val).split('|').map(x => x.trim()).filter(Boolean);
              if (pvSegs.length < 2 && /[；;]/.test(val)) {
                const sp = val.split(/\s*[；;]\s*/).map(x => x.trim()).filter(Boolean);
                if (sp.length >= 2) pvSegs = sp;
              }
              const existingVoice = db.npcs[curSceneNpc]?.voice || '';
              const existingPer = db.npcs[curSceneNpc]?.personality || '';
              const perLocked = existingPer.split('、').filter(Boolean).length >= 2;
              const VOICE_CUE_RE = /(?:语态|语感|语调|腔调|口吻|声线|口语|低沉|清冷|干练|温润|温和|轻快|柔和|沉稳|爽朗|利落|寡言|克制|俏皮|慵懒|冷静|威严|沙哑|磁性|清脆|甜润|优雅|简练|平实|严谨|幽默|毒舌|直言|直接|客套|口音|顿挫|放缓|低声|语速)/;
              const isValidVoice = (vs) => Boolean(vs) && !EVENT_NOISE_IN_TRAIT_RE.test(vs) && (vs.length <= 36 || VOICE_CUE_RE.test(vs));
              if (pvSegs.length >= 2) {
                const candVoice = pvSegs.slice(1).join('；');
                const existingVoiceBad = existingVoice && !isValidVoice(existingVoice);
                const nextVoiceVal = (isValidVoice(candVoice) && (!existingVoice || existingVoiceBad)) ? candVoice : '不变';
                if (!perLocked || nextVoiceVal !== '不变') {
                  upsertNpc(db, { name: curSceneNpc, personality: perLocked ? '不变' : pvSegs[0], voice: nextVoiceVal }, floor);
                }
              } else if (!db.npcs[curSceneNpc]?.personality) {
                upsertNpc(db, { name: curSceneNpc, trait: val, note: '不变' }, floor);
              }
              continue;
            }
            const hitPart = NSFW_PART_SCHEMA.find(p => p.labelRe.test(lbl));
            if (hitPart && !isMinorNpc(db.npcs[curSceneNpc])) {
              pendingPanelNsfw.push({ name: curSceneNpc, key: hitPart.key, val });
            }
          }
        }
      }
    }

    // 1. Native V2.9 ~ V3.2 ```Delta / ```apoc-delta block (+ <details class="apoc-delta"> raw fallback)
    const touchedNsfw = new Set();
    const deltaBlocks = mesText.match(/```(?:Delta|apoc-delta)\s*([\s\S]*?)```/gi) || [];
    for (const blk of deltaBlocks) {
      const inner = blk.replace(/^```(?:Delta|apoc-delta)\s*/i, '').replace(/```$/, '');
      applyDeltaBlock(db, inner, floor, { touchedNsfw });
    }
    // 1Z. Flush buffered apoc-npcs NSFW rows ONLY when no same-floor NSFW Delta row touched this NPC (or slot is empty)
    for (const item of pendingPanelNsfw) {
      const curNpc = db.npcs[item.name];
      if (!curNpc || isMinorNpc(curNpc) || /^男/.test(curNpc.genderAge || '')) continue;
      const curSlot = curNpc.nsfw?.parts?.[item.key] || '';
      if (!touchedNsfw.has(item.name) || !curSlot) {
        upsertNpc(db, { name: item.name, nsfwParts: { [item.key]: item.val } }, floor);
      }
    }
    // 1U. Capture lightweight apoc-undercurrent rolling hook buffer (last 3 distinct hooks, <=90 chars each)
    const ucM = mesText.match(/<div\b[^>]*class=["'][^"']*\b(?:custom-)?apoc-undercurrent\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    if (ucM) {
      const ucClean = ucM[1]
        .replace(/<[^>]+>/g, '')
        .replace(/^【?世界暗流】?[：:\s]*/, '')
        .replace(/^(?:今天|今日)是?\s*20\d{2}[年./-]\d{1,2}[月./-]\d{1,2}日?(?:\s*[（(][^）)]*[）)])?[，,、；;\s]*/, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (ucClean.length >= 10) {
        if (!Array.isArray(db.recent_undercurrents)) db.recent_undercurrents = [];
        const snippet = sliceAtBoundary(ucClean, 108, 60);
        const dupIdx = db.recent_undercurrents.findIndex(u => u && u.text && (u.text.includes(snippet.slice(0, 20)) || snippet.includes(u.text.slice(0, 20))));
        if (dupIdx >= 0) db.recent_undercurrents.splice(dupIdx, 1);
        db.recent_undercurrents.push({ floor, date: db._lastFloorDate || '', text: snippet });
        if (db.recent_undercurrents.length > 3) db.recent_undercurrents = db.recent_undercurrents.slice(-3);
      }
    }
    // 1V. Capture rolling apoc-act card history (last 3 turns' 1~3 pitches & 5/6 adult-female targets)
    // Necessary because strip-old-panels (minDepth=1) strips old apoc-act blocks for Gemini 4 prefix caching!
    const actCards = parseApocActCards(mesText);
    const actKeys = Object.keys(actCards);
    if (actKeys.length) {
      if (!Array.isArray(db.recent_act_history)) db.recent_act_history = [];
      const cards13 = [];
      for (const n of ['1', '2', '3']) {
        if (actCards[n]) {
          cards13.push({ num: n, text: sliceAtBoundary(actCards[n].replace(/\s+/g, ' ').trim(), 68, 42) });
        }
      }
      const targets56 = matchAdultFemaleNamesInText(`${actCards['5'] || ''}\n${actCards['6'] || ''}`, db);
      const exIdx = db.recent_act_history.findIndex(h => h && h.floor === floor);
      if (exIdx >= 0) db.recent_act_history.splice(exIdx, 1);
      db.recent_act_history.push({ floor, cards13, targets56 });
      if (db.recent_act_history.length > 3) db.recent_act_history = db.recent_act_history.slice(-3);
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

    if (deltaBlocks.length > 0) {
      reconcileFromApocSitePanel(db, mesText, floor);
      scanMainHouseMilestonesInFloor(db, mesText, floor);
      return;
    }
    const rawDeltaDetails = mesText.match(/<details[^>]*apoc-delta[^>]*>([\s\S]*?)<\/details>/i);
    if (rawDeltaDetails) {
      const rawInner = rawDeltaDetails[1].replace(/<summary>[\s\S]*?<\/summary>/i, '').trim();
      if (rawInner) applyDeltaBlock(db, rawInner, floor);
      reconcileFromApocSitePanel(db, mesText, floor);
      scanMainHouseMilestonesInFloor(db, mesText, floor);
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
              const firstGender = groupRole[0] === '女' ? '女' : '男';
              subGAs = groupRole.split(/[/／&＆]/).map(x => {
                const t = x.replace(/岁$/, '').trim();
                return /^\d+$/.test(t) ? `${firstGender}·${t}岁` : (/^[男女][·･•]?\d+$/.test(t) ? `${t[0]}·${t.replace(/^[男女][·･•]?/, '')}岁` : x.trim());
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
                  }, true, db);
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
                  }, false, db);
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
          nsfwAnatomy: (nsfwParts.length && !isMinorNpc(db.npcs[name])) ? nsfwParts.join('；') : ''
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
                }, true, db);
              } else {
                upsertTeam(db.teams_civ, uName, {
                  category: '常驻民事与后勤专班',
                  leader: '内务统筹',
                  count: uCount,
                  location: `${currentMainSite}·${curZone}`,
                  duty: '日常运维与专业保障',
                  state: '在岗运行',
                  updatedFloor: floor
                }, false, db);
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
        if (sigA && sigB && sigA !== sigB) continue;
        const sameSig = Boolean(sigA && sigB && sigA === sigB);
        const [sh, lg] = sA.length <= sB.length ? [sA, sB] : [sB, sA];

        // Protect distinct tactical modifications, Roman numeral generations, wattage ratings, and prototype vs production variants
        const stripParen = str => String(str || '').replace(/[（(][^）)]*[）)]/g, '');
        const romA = (stripParen(kA).match(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]/) || [])[0] || '';
        const romB = (stripParen(kB).match(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]/) || [])[0] || '';
        if (romA && romB && romA !== romB) continue;
        const wattA = kA.match(/(\d+(?:\.\d+)?)\s*(MW|kW)/i) || [];
        const wattB = kB.match(/(\d+(?:\.\d+)?)\s*(MW|kW)/i) || [];
        if (wattA[1] && wattB[1]) {
          const wvA = Number(wattA[1]) * (/^mw$/i.test(wattA[2]) ? 1000 : 1);
          const wvB = Number(wattB[1]) * (/^mw$/i.test(wattB[2]) ? 1000 : 1);
          if (wvA !== wvB) continue;
        }
        const aProto = /原型/.test(kA), bProto = /原型/.test(kB);
        const aProd = /量产|编队/.test(kA), bProd = /量产|编队/.test(kB);
        if ((aProto && bProd) || (bProto && aProd)) continue;
        const modConflict = (kA.includes('消音') !== kB.includes('消音')) || (kA.includes('一号') && kB.includes('二号')) || (kA.includes('二号') && kB.includes('一号'));
        if (modConflict) continue;

        // Universal phased-delivery / cumulative-batch stem check (首批/累计两批/拆箱 vs 全齐/累计/总装成军)
        const stripBatchTag = str => String(str || '')
          .replace(/（[^）]*(?:首批|头批|第[一二三123]批|累计[两二三四\d]+批|[甲乙丙丁]册|拆箱|总装|成军|已启封|实装|高柜)[^）]*）/g, '')
          .replace(/\([^)]*(?:首批|头批|第[一二三123]批|累计[两二三四\d]+批|[甲乙丙丁]册|拆箱|总装|成军|已启封|实装|高柜)[^)]*\)/g, '')
          .replace(/(?:首批|头批|累计[两二三四\d]+批|全齐|编队)$/g, '');
        const baseA = normEq(stripBatchTag(kA));
        const baseB = normEq(stripBatchTag(kB));
        const hasPhasedMarker = /(?:首批|头批|累计[两二三四\d]+批|全齐|拆箱|总装.*成军)/.test(kA + ' ' + kB);
        const samePhasedBase = hasPhasedMarker && (
          (baseA.length >= 5 && baseA === baseB) ||
          (sameSig && sigA.length >= 4 && !/(?:弹|炮|枪)/.test(kA))
        );

        const aIsBp = /图纸|蓝图/.test(kA), bIsBp = /图纸|蓝图/.test(kB);
        const flGap = Math.abs((a.updatedFloor || 0) - (b.updatedFloor || 0));
        const locRoot = str => String(str || '').split(/[（(·\s]/)[0].trim();
        const diffLoc = Boolean(locRoot(a.location) && locRoot(b.location) && locRoot(a.location) !== locRoot(b.location) && !/战略储备/.test(a.location || '') && !/战略储备/.test(b.location || ''));
        const isIndependentDraw = !samePhasedBase && !aIsBp && !bIsBp && flGap > 0 && nA !== null && nA === nB && (flGap >= 20 || diffLoc);

        let isDup = false;
        if (samePhasedBase && nA !== null && nB !== null) {
          isDup = true;
        } else if (sameSig && !isIndependentDraw && (nA === nB || sh.length >= 4)) {
          isDup = true;
        } else if (nA !== null && nA === nB && sh.length >= 2 && lg.includes(sh)) {
          isDup = true;
        }

        if (isDup) {
          // Keep the cumulative/completed or newer physical unit over blueprint/initial partial batch
          const aIsFinal = /全齐|成军|已启封|实装/.test(kA), bIsFinal = /全齐|成军|已启封|实装/.test(kB);
          let keepK = kA, dropK = kB;
          if (aIsBp && !bIsBp) { keepK = kB; dropK = kA; }
          else if (!aIsBp && bIsBp) { keepK = kA; dropK = kB; }
          else if (samePhasedBase) {
            if (bIsFinal && !aIsFinal) { keepK = kB; dropK = kA; }
            else if (aIsFinal && !bIsFinal) { keepK = kA; dropK = kB; }
            else if ((b.updatedFloor || 0) >= (a.updatedFloor || 0)) { keepK = kB; dropK = kA; }
          } else if (kB.length > kA.length && kB.length <= 32) { keepK = kB; dropK = kA; }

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


  function applyVerifiedAuditOps(db, ops, floor = 0, maxDestructive = MAX_AUDIT_DESTRUCTIVE, maxCreates = MAX_AUDIT_CREATES) {
    if (!db || !Array.isArray(ops) || !ops.length) return { applied: 0, appliedOps: [], unappliedOps: [], logs: [] };
    ensureAllEntityIds(db);
    let applied = 0;
    let destructiveCount = 0;
    let createCount = 0;
    const appliedOps = [];
    const logs = [];
    const ALLOWED_TABLES = new Set(['teams_civ', 'teams_mil', 'equips_civ', 'equips_mil', 'sites', 'nodes', 'npcs']);
    const stampDate = () => db.currentDate || db._lastFloorDate || '';
    const matchesGuardName = (tbl, key, rec, guardRaw) => {
      if (!guardRaw || typeof guardRaw !== 'string' || !guardRaw.trim()) return true;
      const g = cleanKey(guardRaw);
      if (!g) return true;
      const recLabel = rec?.model || rec?.name || (rec?.siteName && rec?.zoneName ? `${rec.siteName}::${rec.zoneName}` : '') || key;
      return key === g || recLabel === g || key.includes(g) || recLabel.includes(g) || isEntityIdNameCompatible(key, g, tbl);
    };

    for (const rawOp of ops) {
      if (!rawOp || typeof rawOp !== 'object') continue;
      const op = String(rawOp.op || '').toUpperCase().trim();

      if (op === 'MERGE_NPC_ALIAS') {
        if (destructiveCount >= maxDestructive) continue;
        const keepK = findKeyByEntityId(db.npcs, rawOp.keep_id);
        const dropK = findKeyByEntityId(db.npcs, rawOp.drop_id);
        if (!keepK || !dropK || keepK === dropK) continue;
        const keepN = db.npcs[keepK];
        const dropN = db.npcs[dropK];
        if (!matchesGuardName('npcs', keepK, keepN, rawOp.match_keep_name) || !matchesGuardName('npcs', dropK, dropN, rawOp.match_drop_name)) continue;
        keepN.genderAge = mergeGenderAgeLocked(keepN.genderAge, dropN.genderAge);
        keepN.heritage = keepN.heritage || dropN.heritage;
        const dropNewer = (dropN.updatedFloor || 0) > (keepN.updatedFloor || 0);
        keepN.role = rawOp.new_role ? mergeField(keepN.role, rawOp.new_role) : (dropNewer && dropN.role ? dropN.role : (keepN.role || dropN.role));
        keepN.org = rawOp.new_org ? mergeField(keepN.org, rawOp.new_org) : (dropNewer && dropN.org ? dropN.org : (keepN.org || dropN.org));
        keepN.score = dropNewer && dropN.score ? dropN.score : (keepN.score || dropN.score);
        keepN.tier = normalizePowerTierValue(keepN.tier, dropN.tier);
        keepN.location = dropNewer && dropN.location ? dropN.location : (keepN.location || dropN.location);
        keepN.look = keepN.look || dropN.look;
        keepN.personality = mergePersonalityClean(keepN.personality, dropN.personality);
        keepN.voice = keepN.voice || dropN.voice;
        keepN.note = (dropN.updatedFloor || 0) >= (keepN.updatedFloor || 0) && dropN.note ? dropN.note : (keepN.note || dropN.note);
        keepN.trait = composeLegacyTraitDisplay(keepN.personality, keepN.voice, keepN.note);
        if (isMinorNpc(keepN)) {
          keepN.nsfw = null;
        } else if (hasNsfwContent(dropN.nsfw)) {
          if (!hasNsfwContent(keepN.nsfw)) {
            keepN.nsfw = dropN.nsfw;
          } else if (dropNewer) {
            keepN.nsfw = mergeNsfwSubVault(keepN.nsfw, { parts: dropN.nsfw.parts, freeformAnatomy: dropN.nsfw.anatomy, stage: dropN.nsfw.stage, traits: dropN.nsfw.traits });
          } else {
            keepN.nsfw = mergeNsfwSubVault(dropN.nsfw, { parts: keepN.nsfw.parts, freeformAnatomy: keepN.nsfw.anatomy, stage: keepN.nsfw.stage, traits: keepN.nsfw.traits });
          }
        }
        keepN.updatedFloor = Math.max(keepN.updatedFloor || 0, dropN.updatedFloor || 0, floor);
        keepN.updatedDate = stampDate() || keepN.updatedDate || dropN.updatedDate || '';
        delete db.npcs[dropK];
        destructiveCount++;
        applied++;
        appliedOps.push(rawOp);
        logs.push(`合并同名别名人物 [${rawOp.drop_id}] → [${rawOp.keep_id}] ${keepK}`);
      } else if (op === 'ARCHIVE_NPC') {
        const nk = findKeyByEntityId(db.npcs, rawOp.id);
        if (!nk || !db.npcs[nk] || db.npcs[nk].archived) continue;
        if (!matchesGuardName('npcs', nk, db.npcs[nk], rawOp.match_name)) continue;
        if (destructiveCount >= maxDestructive) continue;
        if (extractRelationNum(db.npcs[nk].score) >= 60 || hasNsfwContent(db.npcs[nk].nsfw)) continue;
        db.npcs[nk].archived = true;
        db.npcs[nk].status = String(rawOp.reason || '已退场/断联归档').trim();
        db.npcs[nk].updatedFloor = Math.max(db.npcs[nk].updatedFloor || 0, floor);
        db.npcs[nk].updatedDate = stampDate() || db.npcs[nk].updatedDate || '';
        destructiveCount++;
        applied++;
        appliedOps.push(rawOp);
        logs.push(`归档退场人物 [${rawOp.id}] ${nk}`);
      } else if (op === 'UPDATE_AI_CORE') {
        if (!db.ai_core) continue;
        if (floor > 0 && (db.ai_core.updatedFloor || 0) > floor) continue;
        const f = rawOp.fields && typeof rawOp.fields === 'object' ? rawOp.fields : {};
        const nextAiName = (typeof f.name === 'string' && f.name.trim() && !isUnchangedToken(f.name)) ? cleanKey(f.name) : db.ai_core.name;
        db.ai_core = sanitizeAiCoreRecord(db.ai_core, {
          name: nextAiName,
          hardware: f.hardware || db.ai_core.hardware,
          network: f.network || db.ai_core.network,
          persona: f.persona || db.ai_core.persona,
          task: f.task || db.ai_core.task,
          calibration: f.calibration || db.ai_core.calibration,
          updatedFloor: Math.max(db.ai_core.updatedFloor || 0, floor),
          updatedDate: stampDate() || db.ai_core.updatedDate || ''
        });
        applied++;
        appliedOps.push(rawOp);
        logs.push('校准离线AI中枢字段错位');
      } else if (op === 'UPDATE_PLAYER_LEDGER') {
        if (!db.player_ledger) db.player_ledger = { combatTier: '', netWorth: '', keyReserves: '', systemStatus: '', updatedFloor: -1 };
        if (floor > 0 && (db.player_ledger.updatedFloor || 0) > floor) continue;
        const f = rawOp.fields && typeof rawOp.fields === 'object' ? rawOp.fields : {};
        let touched = false;
        for (const k of ['combatTier', 'netWorth', 'keyReserves', 'systemStatus']) {
          if (typeof f[k] === 'string' && f[k].trim()) {
            db.player_ledger[k] = f[k].trim().slice(0, 900);
            touched = true;
          }
        }
        if (typeof f.todayCheckedIn === 'boolean') {
          db._todayCheckedIn = f.todayCheckedIn;
          touched = true;
        }
        if (touched) {
          db.player_ledger.updatedFloor = Math.max(db.player_ledger.updatedFloor || 0, floor);
          applied++;
          appliedOps.push(rawOp);
          logs.push('校准主角核心资金/底牌台账');
        }
      } else if (op === 'MERGE_DUPLICATE') {
        const tbl = String(rawOp.table || '').trim();
        if (!ALLOWED_TABLES.has(tbl)) continue;
        if (tbl === 'npcs') {
          const sub = applyVerifiedAuditOps(db, [{ ...rawOp, op: 'MERGE_NPC_ALIAS' }], floor, maxDestructive - destructiveCount);
          destructiveCount += sub.applied;
          applied += sub.applied;
          appliedOps.push(...sub.appliedOps);
          logs.push(...sub.logs);
          continue;
        }
        if (destructiveCount >= maxDestructive) continue;
        const keepK = findKeyByEntityId(db[tbl], rawOp.keep_id);
        const dropK = findKeyByEntityId(db[tbl], rawOp.drop_id);
        if (!keepK || !dropK || keepK === dropK) continue;
        const keepRec = db[tbl][keepK];
        const dropRec = db[tbl][dropK];
        if (!matchesGuardName(tbl, keepK, keepRec, rawOp.match_keep_name || rawOp.match_name) || !matchesGuardName(tbl, dropK, dropRec, rawOp.match_drop_name)) continue;
        if (rawOp.new_count) {
          if ('count' in keepRec) keepRec.count = String(rawOp.new_count).trim();
          else if ('strength' in keepRec) keepRec.strength = String(rawOp.new_count).trim();
        }
        if (rawOp.new_detail) {
          const ndStr = String(rawOp.new_detail).trim();
          if (tbl === 'nodes' || 'status' in keepRec) keepRec.status = ndStr;
          else if ('loadout' in keepRec) keepRec.loadout = ndStr;
          else if ('spec' in keepRec) keepRec.spec = ndStr;
          else if ('detail' in keepRec) {
            keepRec.detail = ndStr;
            if (keepRec.stage === 'built') {
              keepRec.baseSpec = ndStr;
              keepRec.liveNote = '';
            } else {
              keepRec.liveNote = ndStr;
            }
          } else if ('duty' in keepRec) keepRec.duty = ndStr;
        }
        delete db[tbl][dropK];
        if (rawOp.new_name) {
          const cleanN = cleanKey(rawOp.new_name);
          if (cleanN && cleanN !== keepK && !db[tbl][cleanN] && tbl !== 'sites') {
            if ('model' in keepRec) keepRec.model = cleanN;
            if ('name' in keepRec) keepRec.name = cleanN;
            db[tbl][cleanN] = keepRec;
            delete db[tbl][keepK];
          }
        }
        keepRec.updatedFloor = Math.max(keepRec.updatedFloor || 0, dropRec.updatedFloor || 0, floor);
        keepRec.updatedDate = stampDate() || keepRec.updatedDate || dropRec.updatedDate || '';
        destructiveCount++;
        applied++;
        appliedOps.push(rawOp);
        logs.push(`合并重复项 [${rawOp.drop_id}] → [${rawOp.keep_id}]`);
      } else if (op === 'PROMOTE_WIP') {
        const sk = findKeyByEntityId(db.sites, rawOp.id);
        if (!sk || !db.sites[sk]) continue;
        const srec = db.sites[sk];
        if (!matchesGuardName('sites', sk, srec, rawOp.match_name)) continue;
        if (srec.stage === 'wip') {
          srec.stage = 'built';
          srec.pct = 100;
          let activeKey = sk;
          if (rawOp.new_site_name && isValidOwnedPhysicalSiteName(rawOp.new_site_name)) {
            const nextSn = cleanKey(rawOp.new_site_name);
            srec.siteName = nextSn;
            const nextSk = `${nextSn}::${srec.zoneName}`;
            if (nextSk !== sk && !db.sites[nextSk]) {
              srec.key = nextSk;
              db.sites[nextSk] = srec;
              delete db.sites[sk];
              activeKey = nextSk;
            }
          }
          if (rawOp.new_detail) {
            srec.baseSpec = String(rawOp.new_detail).trim();
            srec.liveNote = '';
            srec.detail = srec.baseSpec;
          } else {
            srec.baseSpec = srec.baseSpec || srec.detail || '';
            srec.liveNote = '';
            srec.detail = srec.baseSpec;
          }
          srec.updatedFloor = Math.max(srec.updatedFloor || 0, floor);
          srec.updatedDate = stampDate() || srec.updatedDate || '';
          registerOwnedSiteName(db, db.sites[activeKey].siteName, 'built');
          applied++;
          appliedOps.push(rawOp);
          logs.push(`完工转正 [${rawOp.id}] ${srec.zoneName}`);
        }
      } else if (op === 'REMOVE') {
        const hit = rawOp.table && ALLOWED_TABLES.has(rawOp.table)
          ? { table: rawOp.table, key: findKeyByEntityId(db[rawOp.table], rawOp.id) }
          : findRecordAcrossTablesById(db, rawOp.id);
        if (!hit || !hit.key || !db[hit.table]?.[hit.key]) continue;
        if (hit.table === 'npcs') continue;
        const targetRec = db[hit.table][hit.key];
        if (!matchesGuardName(hit.table, hit.key, targetRec, rawOp.match_name)) continue;
        if (destructiveCount >= maxDestructive) continue;
        const label = targetRec.model || targetRec.zoneName || targetRec.name || hit.key;
        if (hit.table === 'sites') {
          if (!Array.isArray(db._removedWipTopics)) db._removedWipTopics = [];
          db._removedWipTopics.push({ siteName: cleanKey(targetRec.siteName || ''), zoneName: cleanKey(targetRec.zoneName || ''), floor });
        }
        delete db[hit.table][hit.key];
        if (hit.table === 'sites' && targetRec.siteName && Array.isArray(db._ownedSiteNames)) {
          const stillHasBuilt = Object.values(db.sites).some(s => s && s.stage === 'built' && s.siteName === targetRec.siteName);
          if (!stillHasBuilt) db._ownedSiteNames = db._ownedSiteNames.filter(n => n !== targetRec.siteName);
        }
        destructiveCount++;
        applied++;
        appliedOps.push(rawOp);
        logs.push(`核销过期项 [${rawOp.id}] ${label}`);
      } else if (op === 'RECLASS_TO_MIL') {
        if (destructiveCount >= maxDestructive) continue;
        const ck = findKeyByEntityId(db.equips_civ, rawOp.id);
        if (!ck || !db.equips_civ[ck]) continue;
        const civRec = db.equips_civ[ck];
        if (!matchesGuardName('equips_civ', ck, civRec, rawOp.match_name)) continue;
        const nextModel = cleanKey(rawOp.new_name || civRec.model) || civRec.model;
        const qty = String(rawOp.count || civRec.count || '1').trim();
        if (rawOp.deduct_only && civRec.count) {
          const rem = formatDeductedCount(civRec.count, qty);
          if (rem === 0) delete db.equips_civ[ck];
          else if (rem !== null) civRec.count = String(rem);
          else if (parseCountNum(civRec.count) !== null) continue;
        } else {
          delete db.equips_civ[ck];
        }
        const mKey = findExactEquipKey(db.equips_mil, nextModel) || nextModel;
        const prevM = db.equips_mil[mKey] || null;
        let nextCount = qty;
        if (prevM && parseCountNum(prevM.count) !== null && parseCountNum(qty) !== null) {
          const unit = String(prevM.count).replace(/[\d,.\s]+/g, '') || String(qty).replace(/[\d,.\s]+/g, '');
          nextCount = `${+(parseCountNum(prevM.count) + parseCountNum(qty)).toFixed(2)}${unit}`;
        }
        const nextLoadout = String(rawOp.loadout || civRec.spec || '[民改军] 战术改装列装').trim();
        const nextLoc = String(rawOp.location || civRec.location || prevM?.location || '').trim();
        db.equips_mil[mKey] = {
          id: prevM?.id,
          model: mKey,
          category: normalizeMilEquipCategory(String(rawOp.category || '').trim(), mKey, nextLoadout),
          count: nextCount,
          loadout: nextLoadout,
          location: nextLoc,
          originCiv: civRec.model || prevM?.originCiv || '',
          updatedFloor: Math.max(civRec.updatedFloor || 0, prevM?.updatedFloor || 0, floor),
          updatedDate: stampDate() || civRec.updatedDate || prevM?.updatedDate || ''
        };
        assignEntityId(db, 'equips_mil', db.equips_mil[mKey]);
        if (nextLoc && !/(?:跨洋|驶返|航渡|在途|起锚南下|随编队|转场途中|启运途中|无限储物空间|随身.*空间)/.test(nextLoc) && /(?:齐聚母港|抵岛|归港|入港|抵泊|进驻)/.test(`${nextLoc} ${nextLoadout} ${civRec.spec || ''}`)) {
          if (!Array.isArray(db._arrivedCallsigns)) db._arrivedCallsigns = [];
          db._arrivedCallsigns.push({ text: `${civRec.model || ''} ${civRec.spec || ''} ${mKey} ${nextLoadout}`, location: nextLoc, floor: Math.max(civRec.updatedFloor || 0, floor), date: stampDate() });
        }
        destructiveCount++;
        applied++;
        appliedOps.push(rawOp);
        logs.push(`民改军划转 [${rawOp.id}] → ${mKey}`);
      } else if (op === 'UPDATE') {
        const hit = rawOp.table && ALLOWED_TABLES.has(rawOp.table)
          ? { table: rawOp.table, key: findKeyByEntityId(db[rawOp.table], rawOp.id) }
          : findRecordAcrossTablesById(db, rawOp.id);
        if (!hit || !hit.key || !db[hit.table]?.[hit.key]) continue;
        const rec = db[hit.table][hit.key];
        if (!matchesGuardName(hit.table, hit.key, rec, rawOp.match_name)) continue;
        if (floor > 0 && (rec.updatedFloor || 0) > floor) continue;
        const f = rawOp.fields && typeof rawOp.fields === 'object' ? { ...rawOp.fields } : {};
        if (hit.table === 'npcs' && typeof f.liveNote === 'string' && f.liveNote.trim() && !(typeof f.note === 'string' && f.note.trim())) {
          f.note = f.liveNote.trim();
        }
        const SAFE_FIELDS_BY_TABLE = {
          npcs: ['role', 'org', 'score', 'location', 'look', 'personality', 'voice', 'note', 'status', 'heritage'],
          teams_civ: ['category', 'leader', 'count', 'location', 'duty', 'state'],
          teams_mil: ['branch', 'commander', 'strength', 'deployment', 'duty', 'gear', 'readiness'],
          equips_civ: ['category', 'count', 'spec', 'location'],
          equips_mil: ['category', 'count', 'loadout', 'location'],
          sites: ['siteName', 'zoneName', 'stage', 'liveNote', 'baseSpec', 'detail', 'targetWindow'],
          nodes: ['vector', 'threat', 'assets', 'status', 'era']
        };
        const safeList = SAFE_FIELDS_BY_TABLE[hit.table] || [];
        let touched = false;
        let activeKey = hit.key;
        for (const fk of safeList) {
          if (typeof f[fk] === 'string' && f[fk].trim() && !isUnchangedToken(f[fk])) {
            const val = f[fk].trim();
            if (fk === 'stage' && !/^(?:built|wip)$/.test(val)) continue;
            if (fk === 'era' && !/^(?:pre|post)$/.test(val)) continue;
            rec[fk] = val;
            touched = true;
          }
        }
        if (hit.table === 'npcs' && typeof f.archived === 'boolean') {
          if (!f.archived || (extractRelationNum(rec.score) < 60 && !hasNsfwContent(rec.nsfw))) {
            rec.archived = f.archived;
            touched = true;
          }
        }
        if (hit.table === 'npcs' && typeof f.nsfwStage === 'string' && f.nsfwStage.trim() && !isUnchangedToken(f.nsfwStage) && !isMinorNpc(rec) && hasNsfwContent(rec.nsfw)) {
          rec.nsfw = mergeNsfwSubVault(rec.nsfw, { stage: f.nsfwStage.trim() }, { skipOriginInit: true, isSceneEvent: false });
          touched = true;
        }
        if (hit.table === 'npcs' && typeof f.tier === 'string' && isValidPowerTierToken(f.tier)) {
          rec.tier = normalizePowerTierValue(rec.tier, f.tier);
          touched = true;
        }
        if (hit.table === 'npcs' && (f.personality || f.voice || f.note)) {
          rec.trait = composeLegacyTraitDisplay(rec.personality, rec.voice, rec.note);
        }
        if (hit.table === 'equips_civ' && touched) {
          rec.category = normalizeCivEquipCategory(rec.category, `${rec.model || ''} ${rec.spec || ''}`);
        }
        if (hit.table === 'equips_mil' && touched) {
          rec.category = normalizeMilEquipCategory(rec.category, rec.model || '', rec.loadout || '');
        }
        if (typeof f.pct === 'number' && !isNaN(f.pct) && hit.table === 'sites') {
          rec.pct = Math.max(0, Math.min(100, Math.round(f.pct)));
          if (rec.pct >= 100 && rec.stage === 'wip') rec.stage = 'built';
          touched = true;
        }
        if (hit.table === 'sites' && touched) {
          if (typeof f.baseSpec === 'string' || typeof f.liveNote === 'string') {
            rec.detail = rec.stage === 'built' ? composeSiteDetail(rec.baseSpec, rec.liveNote) : (rec.liveNote || rec.detail || '');
          } else if (typeof f.detail === 'string' && f.detail.trim()) {
            if (rec.stage === 'built') {
              rec.baseSpec = rec.detail;
              rec.liveNote = '';
            } else {
              rec.liveNote = rec.detail;
            }
          }
          const nextSk = `${rec.siteName}::${rec.zoneName}`;
          if (nextSk !== activeKey && rec.siteName && rec.zoneName && !db.sites[nextSk]) {
            rec.key = nextSk;
            db.sites[nextSk] = rec;
            delete db.sites[activeKey];
            activeKey = nextSk;
          }
        }
        if (typeof f.name === 'string' && cleanKey(f.name) && hit.table !== 'sites' && hit.table !== 'npcs') {
          const nn = cleanKey(f.name);
          if (nn !== activeKey && !db[hit.table][nn]) {
            if ('model' in rec) rec.model = nn;
            if ('name' in rec) rec.name = nn;
            db[hit.table][nn] = rec;
            delete db[hit.table][activeKey];
            activeKey = nn;
            touched = true;
          }
        }
        if (touched) {
          const prevDate = rec.updatedDate || '';
          const nextDate = stampDate() || prevDate;
          const nextUtcM = nextDate.match(/^(20\d{2})\.(\d{2})\.(\d{2})$/);
          const nextUtc = nextUtcM ? Date.UTC(Number(nextUtcM[1]), Number(nextUtcM[2]) - 1, Number(nextUtcM[3])) : db.currentUtc;
          const shouldBumpDate = hit.table !== 'npcs' || Boolean(f.note || f.location || f.score || f.status || f.role || f.org);
          if (shouldBumpDate && prevDate && prevDate !== nextDate && nextUtc !== null) {
            const relFlds = hit.table === 'npcs' ? ['note', 'location', 'score', 'status'] : ['strength', 'count', 'location', 'state', 'gear', 'duty', 'status', 'liveNote', 'detail'];
            let normNpc = false;
            for (const rf of relFlds) {
              if (!f[rf] && typeof rec[rf] === 'string' && rec[rf]) {
                const conv = convertRelativeTimeWordsUsingAnchor(rec[rf], prevDate, nextUtc);
                if (conv !== rec[rf]) {
                  rec[rf] = conv;
                  if (hit.table === 'npcs' && rf === 'note') normNpc = true;
                }
              }
            }
            if (normNpc) rec.trait = composeLegacyTraitDisplay(rec.personality, rec.voice, rec.note);
            rec.updatedDate = nextDate;
          }
          rec.updatedFloor = Math.max(rec.updatedFloor || 0, floor);
          applied++;
          appliedOps.push(rawOp);
          logs.push(`校准字段 [${rawOp.id}]`);
        }
      } else if (op === 'UPSERT_NPC') {
        if (createCount >= maxCreates) continue;
        const nm = canonicalNpcName(rawOp.name || '');
        if (!nm || nm.length < 2 || nm.length > 18 || db.npcs[nm] || /^(?:暂无|未知|无名|路人)/.test(nm)) continue;
        const nmSur = nm.includes('·') ? nm.split('·').pop() : '';
        const dup = Object.values(db.npcs).some(n => n && (n.name === nm || (nmSur.length >= 2 && n.name.endsWith('·' + nmSur) && n.name.split('·')[0] === nm.split('·')[0])));
        if (dup || !String(rawOp.role || '').trim()) continue;
        upsertNpc(db, {
          name: nm,
          genderAge: String(rawOp.genderAge || '').trim(),
          heritage: String(rawOp.heritage || '').trim(),
          role: String(rawOp.role || '').trim(),
          org: String(rawOp.org || '').trim(),
          score: String(rawOp.score || '').trim(),
          tier: isValidPowerTierToken(rawOp.tier) ? rawOp.tier : '',
          location: String(rawOp.location || '').trim(),
          look: String(rawOp.look || '').trim(),
          personality: String(rawOp.personality || '').trim(),
          voice: String(rawOp.voice || '').trim(),
          note: String(rawOp.note || '').trim()
        }, floor);
        if (db.npcs[nm]) {
          db.npcs[nm].nsfw = null;
          createCount++;
          applied++;
          appliedOps.push(rawOp);
          logs.push(`补录人物 [${db.npcs[nm].id}] ${nm}`);
        }
      } else if (op === 'UPSERT_EQUIP') {
        if (createCount >= maxCreates) continue;
        const tbl = rawOp.table === 'equips_mil' ? 'equips_mil' : (rawOp.table === 'equips_civ' ? 'equips_civ' : '');
        const model = cleanKey(rawOp.model || rawOp.name || '');
        if (!tbl || !model || model.length < 2 || !String(rawOp.count || '').trim()) continue;
        const desc = String(rawOp.loadout || rawOp.spec || '').trim();
        const tgt = (tbl === 'equips_civ' && !PURE_CIV_IND_RE.test(model) && UNAMBIGUOUS_MIL_TACTICAL_RE.test(`${model} ${desc}`)) ? 'equips_mil' : tbl;
        const sig = extractModelSignature(model);
        if (findExactEquipKey(db[tgt], model) || (sig && Object.keys(db[tgt]).some(k => extractModelSignature(k) === sig))) continue;
        db[tgt][model] = tgt === 'equips_mil'
          ? { model, category: normalizeMilEquipCategory(String(rawOp.category || ''), model, desc), count: String(rawOp.count).trim(), loadout: desc, location: String(rawOp.location || '').trim(), originCiv: '', updatedFloor: floor, updatedDate: stampDate() }
          : { model, category: normalizeCivEquipCategory(String(rawOp.category || ''), `${model} ${desc}`), count: String(rawOp.count).trim(), spec: desc, location: String(rawOp.location || '').trim(), updatedFloor: floor, updatedDate: stampDate() };
        assignEntityId(db, tgt, db[tgt][model]);
        createCount++;
        applied++;
        appliedOps.push(rawOp);
        logs.push(`补录装备 [${db[tgt][model].id}] ${model}`);
      } else if (op === 'UPSERT_NODE') {
        const rawNodeName = cleanKey(rawOp.name || '');
        if (!rawNodeName || rawNodeName.length < 2) continue;
        if (TRANSITIONAL_FOOTHOLD_NOUN_RE.test(rawNodeName) && !STRATEGIC_SETTLEMENT_NON_CITY_RE.test(rawNodeName)) continue;
        const beforeCount = Object.keys(db.nodes || {}).length;
        const preHitNk = findSimilarNodeKey(db.nodes || {}, canonicalNodeName(rawNodeName));
        if (!preHitNk && createCount >= maxCreates) continue;
        const preSnap = preHitNk && db.nodes[preHitNk] ? JSON.stringify(db.nodes[preHitNk]) : '';
        upsertNodeRecord(db, {
          id: rawOp.id ? normalizeEntityIdQuery(rawOp.id) : undefined,
          name: rawNodeName,
          vector: String(rawOp.vector || '').trim(),
          threat: String(rawOp.threat || '').trim(),
          assets: String(rawOp.assets || '').trim(),
          status: String(rawOp.status || '已测绘周边战略节点').trim()
        }, floor);
        const afterCount = Object.keys(db.nodes || {}).length;
        const hitNk = findSimilarNodeKey(db.nodes || {}, canonicalNodeName(rawNodeName));
        if (hitNk && db.nodes[hitNk]) {
          const changed = afterCount > beforeCount || JSON.stringify(db.nodes[hitNk]) !== preSnap;
          if (changed) {
            if (afterCount > beforeCount) createCount++;
            applied++;
            appliedOps.push(rawOp);
            logs.push(`${afterCount > beforeCount ? '测绘入库周边节点' : '更新周边节点'} [${db.nodes[hitNk].id}] ${db.nodes[hitNk].name}`);
          }
        }
      }
    }

    ensureAllEntityIds(db);
    const appliedSet = new Set(appliedOps);
    const unappliedOps = ops.filter(o => o && typeof o === 'object' && !appliedSet.has(o));
    return { applied, appliedOps, unappliedOps, logs };
  }

  function runLocalDeterministicGatekeeper(db, latestMesText = '', prevUtc = null, opts = {}) {
    ensureAllEntityIds(db);
    const warnings = [];
    let autoFixed = 0;

    // 1. Auto-promote any WIP site that hit >= 100% or explicit full-project completion text (skip non-settlement WIPs like recruitment/research/weapons)
    for (const srec of Object.values(db.sites || {})) {
      if (srec.stage !== 'wip') continue;
      if (NON_SETTLEMENT_WIP_TOPIC_RE.test(srec.zoneName || '')) continue;
      const hasExplicitSub100Pct = typeof srec.pct === 'number' && srec.pct < 100;
      const hitFullCompletionText = !hasExplicitSub100Pct && /(?:^\s*100%\s*(?:[｜|]|$)|(?:总?进度|施工|工程|整体)\s*(?:已达|达|至|完成)?\s*100%|已全面竣工|正式竣工交付|全部完工入住)/.test(srec.detail || '');
      if ((typeof srec.pct === 'number' && srec.pct >= 100) || hitFullCompletionText) {
        srec.stage = 'built';
        srec.pct = 100;
        if (!srec.baseSpec) srec.baseSpec = srec.detail || srec.liveNote || '';
        registerOwnedSiteName(db, srec.siteName, 'built');
        autoFixed++;
      }
    }

    // 2. Auto-clean expired relative time words ("明早/明晚/明日/今晨/昨日/本周/下周") on older floors once db.currentUtc advances!
    const REL_TIME_WORD_RE = /(?:明早|明晨|明午|明晚|明夜|明日|明天|次晨|次日|翌日|后天|大后天|今早|今晨|今午|今晚|今夜|今日|今天|昨日|昨天|昨晚|昨夜|本周|下周)/;
    if (db.currentUtc !== null) {
      for (const tbl of ['teams_mil', 'teams_civ', 'nodes', 'sites', 'npcs']) {
        const flds = tbl === 'npcs'
          ? ['note', 'location', 'score', 'status']
          : ['strength', 'deployment', 'readiness', 'count', 'location', 'state', 'gear', 'duty', 'status', 'liveNote', 'detail'];
        for (const rec of Object.values(db[tbl] || {})) {
          if (!rec || !rec.updatedDate) continue;
          let npcNoteChanged = false;
          for (const fld of flds) {
            if (typeof rec[fld] === 'string' && REL_TIME_WORD_RE.test(rec[fld])) {
              const converted = convertRelativeTimeWordsUsingAnchor(rec[fld], rec.updatedDate, db.currentUtc);
              if (converted !== rec[fld]) {
                rec[fld] = converted;
                if (tbl === 'npcs' && fld === 'note') npcNoteChanged = true;
                autoFixed++;
              }
            }
          }
          if (npcNoteChanged) {
            rec.trait = composeLegacyTraitDisplay(rec.personality, rec.voice, rec.note);
          }
        }
      }
    }

    // 3. Universal System Callout Banner Check (strips apoc-cot so CoT mentions never mask a missing visible banner!)
    const t = stripApocCotBlocks(latestMesText || '');
    let missingSysBanner = false;
    if (t && (db._hasDailyCheckIn || db._hasAnySystem) && !/<div\b[^>]*class="(?:custom-)?apoc-sys"[^>]*>/i.test(t)) {
      const meta = extractFloorTimelineMeta(t);
      const crossedDays = (prevUtc !== null && meta.utcMs !== null && meta.utcMs > prevUtc)
        ? Math.round((meta.utcMs - prevUtc) / 86400000)
        : 0;
      const proseSettledSystem =
        /(?:每日打卡系统|每日签到系统)［[^］]*(?:已完成|已打卡|已自动完成|批结|额度已用)/.test(t) ||
        /(?:打卡|签到|日常契机|概率池|商城兑换|里程碑奖励|系统结算|返利到账)[^。\n]{0,65}(?:滑入|存入|入库|落进|落入|发放至|解锁)[^。\n]{0,32}(?:储物空间|随身空间|无边虚空|待领槽|系统背包|随身)/.test(t);
      if ((db._hasDailyCheckIn && crossedDays >= 1) || proseSettledSystem) {
        missingSysBanner = true;
        warnings.push('检测到本轮发生系统/打卡结算但正文漏打 <div class="apoc-sys"> 鎏金特别标注框');
      }
    }

    if (opts && opts.mutationsOnly) {
      return { autoFixed, missingSysBanner, unmappedSettlements: [], warnings, candidateDupPairs: [] };
    }

    // 4. Spot potential near-duplicate equipment, cross-table RECLASS, team, & NPC alias pairs (signature/Roman/proto/caliber/DSU filtered + per-category quota!)
    const equipDups = [];
    const crossDups = [];
    const teamDups = [];
    const npcDups = [];
    const stripP = str => String(str || '').replace(/（[^）]*）|\([^)]*\)/g, '');
    const stripParenForSim = str => stripP(str).replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '');
    const numsBy = (s, re, fn = m => Number(m[1])) => [...new Set([...String(s || '').matchAll(re)].map(fn))].sort().join(',');
    const EQ_DUP_FILL = /(?:工业级?|商业|商用|军规|军用|民用|特种|科研级?|临床|便携式?|手持式?|移动式?|全天候|全自动|高精度|高精|精密|重型|轻型|专业级?|标准|多功能|静音式?|防爆|无刷|锂电|套组|套件|整机|系统|设备|装置|仪器|主机|平台|组件|工具|美国|德国|日本|瑞士|英国|法国|瑞典|加拿大|中国|荷兰|意大利|土耳其|北欧|俄罗斯)/g;
    const eqCore = s => stripParenForSim(s).replace(EQ_DUP_FILL, '');
    const bgStat = (a, b) => {
      const sa = new Set(), sb = new Set();
      for (let i = 0; i < a.length - 1; i++) sa.add(a.slice(i, i + 2));
      for (let i = 0; i < b.length - 1; i++) sb.add(b.slice(i, i + 2));
      if (!sa.size || !sb.size) return { h: 0, r: 0 };
      let h = 0;
      for (const g of sa) if (sb.has(g)) h++;
      return { h, r: h / Math.min(sa.size, sb.size) };
    };
    const extractAlnumCodes = s => [...new Set([...stripP(s).matchAll(/\b[A-Za-z]{1,6}-?\d{1,5}[A-Za-z0-9]{0,4}\b/g)].map(m => m[0].replace(/[\s-]/g, '').toUpperCase()).filter(c => c.length >= 3 && !/^(?:\d+[FBVWHKGM]|B\d|[2345]D|[48]K|5G|\d+MW|\d+KW|\d+MM)$/.test(c)))];
    const isEquipPairBlocked = (a, b) => {
      const mA = String(a.model || ''), mB = String(b.model || ''), pA = stripP(mA), pB = stripP(mB);
      const aPr = /原型/.test(mA), bPr = /原型/.test(mB);
      const aPd = !aPr && /量产|编队/.test(mA), bPd = !bPr && /量产|编队/.test(mB);
      if ((aPr && bPd) || (bPr && aPd) || mA.includes('消音') !== mB.includes('消音')) return true;
      const u1 = (pA.match(/([一二三四五六七八九十1-9])号(?:机|舰|艇|车|炮|堆)?/) || [])[1] || '';
      const u2 = (pB.match(/([一二三四五六七八九十1-9])号(?:机|舰|艇|车|炮|堆)?/) || [])[1] || '';
      if (u1 && u2 && u1 !== u2) return true;
      const wA = numsBy(mA, /(\d+(?:\.\d+)?)\s*(GW|MW|kW)/gi, m => Number(m[1]) * (/^gw$/i.test(m[2]) ? 1e6 : /^mw$/i.test(m[2]) ? 1e3 : 1));
      const wB = numsBy(mB, /(\d+(?:\.\d+)?)\s*(GW|MW|kW)/gi, m => Number(m[1]) * (/^gw$/i.test(m[2]) ? 1e6 : /^mw$/i.test(m[2]) ? 1e3 : 1));
      if (wA && wB && wA !== wB) return true;
      const cA = numsBy(pA, /(\d+(?:\.\d+)?)\s*(mm|毫米|口径)/gi), cB = numsBy(pB, /(\d+(?:\.\d+)?)\s*(mm|毫米|口径)/gi);
      if ((cA || cB) && cA !== cB) return true;
      const fA = numsBy(pA, /(\d+(?:\.\d+)?)\s*(GHz|MHz|kHz|Hz|mAh|kWh|MWh|kVA|MVA|kV|MPa|吨|公吨|马力|匹|轴)/gi, m => `${m[1]}${m[2].toLowerCase()}`);
      const fB = numsBy(pB, /(\d+(?:\.\d+)?)\s*(GHz|MHz|kHz|Hz|mAh|kWh|MWh|kVA|MVA|kV|MPa|吨|公吨|马力|匹|轴)/gi, m => `${m[1]}${m[2].toLowerCase()}`);
      if (fA && fB && fA !== fB) return true;
      const sA = extractModelSignature(mA), sB = extractModelSignature(mB);
      const rA = (pA.match(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]/g) || []).join(','), rB = (pB.match(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]/g) || []).join(',');
      const codesB = new Set(extractAlnumCodes(mB));
      const sharedC = extractAlnumCodes(mA).some(c => codesB.has(c));
      const qA = parseCountNum(a.count), qB = parseCountNum(b.count);
      const kitUp = !aPr && !bPr && sharedC && /套件|吊舱|模块|组件|挂架/.test(mA) && /套件|吊舱|模块|组件|挂架/.test(mB) && qA !== null && qA === qB;
      if (rA && rB && rA !== rB && !kitUp) return true;
      if (sA && sB && sA !== sB && !(kitUp && sA.replace(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]/g, '') === sB.replace(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]/g, ''))) return true;
      const spA = Boolean(sA || /[A-Za-z]{2,}/.test(pA)), spB = Boolean(sB || /[A-Za-z]{2,}/.test(pB));
      if (spA !== spB && eqCore((spA ? b : a).model).length <= 8) return true;
      const brA = (mA.match(/[（(]([A-Za-z][A-Za-z\s-]{2,18})[）)]/) || [])[1]?.toLowerCase().trim() || '';
      const brB = (mB.match(/[（(]([A-Za-z][A-Za-z\s-]{2,18})[）)]/) || [])[1]?.toLowerCase().trim() || '';
      return Boolean(brA && brB && !brA.includes(brB) && !brB.includes(brA));
    };
    for (const tbl of ['equips_mil', 'equips_civ']) {
      const entries = Object.values(db[tbl] || {});
      const scored = [];
      for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
          const a = entries[i], b = entries[j];
          if (isEquipPairBlocked(a, b)) continue;
          const sA = stripParenForSim(a.model), sB = stripParenForSim(b.model);
          if (sA.length < 4 || sB.length < 4) continue;
          const sigA = extractModelSignature(a.model), sigB = extractModelSignature(b.model);
          const sameSig = Boolean(sigA && sigB && sigA === sigB);
          const [sh, lg] = sA.length <= sB.length ? [sA, sB] : [sB, sA];
          const rawSim = charBagContainment(sh, lg);
          const cA = eqCore(a.model), cB = eqCore(b.model);
          const [csh, clg] = cA.length <= cB.length ? [cA, cB] : [cB, cA];
          const coreSim = csh.length >= 4 ? charBagContainment(csh, clg) : 0;
          const bg = bgStat(csh, clg);
          if (sameSig || (rawSim >= 0.72 && coreSim >= 0.72 && sh.length / lg.length >= 0.48 && bg.h >= 3 && bg.r >= 0.50)) {
            const flGap = Math.abs((a.updatedFloor || 0) - (b.updatedFloor || 0));
            const qA = parseCountNum(a.count), qB = parseCountNum(b.count);
            const isIndepDraw = sameSig && tbl === 'equips_civ' && !/^(?:QUOTED|CJKR|MARK):/.test(sigA) && flGap >= 20 && qA === 1 && qB === 1;
            scored.push({ a, b, score: (sameSig ? 2 : 0) + coreSim + rawSim, isIndepDraw });
          }
        }
      }
      scored.sort((x, y) => y.score - x.score);
      const pairCount = new Map(), parent = new Map();
      const dsuFind = x => parent.get(x) === x ? x : (parent.set(x, dsuFind(parent.get(x))), parent.get(x));
      let added = 0;
      for (const it of scored) {
        if (added >= 7) break;
        const kA = it.a.id || it.a.model, kB = it.b.id || it.b.model;
        if (!parent.has(kA)) parent.set(kA, kA);
        if (!parent.has(kB)) parent.set(kB, kB);
        if (dsuFind(kA) === dsuFind(kB)) continue;
        if ((pairCount.get(kA) || 0) >= 2 || (pairCount.get(kB) || 0) >= 2) continue;
        parent.set(dsuFind(kA), dsuFind(kB));
        pairCount.set(kA, (pairCount.get(kA) || 0) + 1);
        pairCount.set(kB, (pairCount.get(kB) || 0) + 1);
        const tag = it.isIndepDraw ? ' [跨轮同型·核实独立抽得或累加数量]' : '';
        equipDups.push(`[${tbl}] [${it.a.id}]${it.a.model}×${it.a.count} vs [${it.b.id}]${it.b.model}×${it.b.count}${tag}`);
        added++;
      }
    }
    const civEntries = Object.values(db.equips_civ || {});
    const milEntries = Object.values(db.equips_mil || {});
    const crossMilUsed = new Map();
    for (const c of civEntries) {
      if (crossDups.length >= 6) break;
      const sC = stripParenForSim(c.model);
      if (sC.length < 4) continue;
      for (const m of milEntries) {
        if (isEquipPairBlocked(c, m)) continue;
        const mk = m.id || m.model;
        if ((crossMilUsed.get(mk) || 0) >= 2) continue;
        const sM = stripParenForSim(m.model);
        if (sM.length < 4) continue;
        const [sh, lg] = sC.length <= sM.length ? [sC, sM] : [sM, sC];
        if (sh.length / lg.length >= 0.42 && charBagContainment(sh, lg) >= 0.78) {
          crossDups.push(`[跨军民疑似未核销民改军] 民用[${c.id}]${c.model}×${c.count} vs 军用[${m.id}]${m.model}×${m.count}`);
          crossMilUsed.set(mk, (crossMilUsed.get(mk) || 0) + 1);
          break;
        }
      }
    }
    const primLead = s => canonicalNpcName(String(s || '').replace(/[（(][^）)]*[）)]/g, '').split(/[/／与及和、,，]/)[0] || '');
    for (const [tbl, isMil] of [['teams_civ', false], ['teams_mil', true]]) {
      const tList = Object.values(db[tbl] || {});
      for (let i = 0; i < tList.length && teamDups.length < 4; i++) {
        for (let j = i + 1; j < tList.length && teamDups.length < 4; j++) {
          const a = tList[i], b = tList[j];
          const lA = primLead(isMil ? a.commander : a.leader), lB = primLead(isMil ? b.commander : b.leader);
          const stA = stripGenericTeamAffixes(a.name || ''), stB = stripGenericTeamAffixes(b.name || '');
          const sameT = isSameTeamEntity(a.name || '', b.name || '', isMil) || (lA && lA === lB && bgStat(stA, stB).h >= 2);
          if (sameT) {
            teamDups.push(`[${tbl}疑似重名/沿革] [${a.id}]${a.name}(${lA || '-'}) vs [${b.id}]${b.name}(${lB || '-'})`);
          }
        }
      }
    }
    const activeNpcList = Object.values(db.npcs || {}).filter(n => !n.archived);
    for (let i = 0; i < activeNpcList.length && npcDups.length < 8; i++) {
      for (let j = i + 1; j < activeNpcList.length && npcDups.length < 8; j++) {
        const a = activeNpcList[i], b = activeNpcList[j];
        const nA = String(a.name || ''), nB = String(b.name || '');
        if (nA.length < 2 || nB.length < 2) continue;
        const gA = nA.includes('·') ? nA.split('·')[0] : '', gB = nB.includes('·') ? nB.split('·')[0] : '';
        const tA = nA.includes('·') ? nA.split('·').pop() : '', tB = nB.includes('·') ? nB.split('·').pop() : '';
        const sameSub = nA.includes(nB) || nB.includes(nA);
        const sameSurOverlapGiven = Boolean(tA.length >= 2 && tA === tB && gA.length >= 2 && gB.length >= 2 && (gA.startsWith(gB.slice(0, 2)) || gB.startsWith(gA.slice(0, 2))));
        const sameGivenSimSur = Boolean(gA.length >= 2 && gA === gB && tA.length >= 2 && tB.length >= 2 && charBagContainment(tA.length <= tB.length ? tA : tB, tA.length <= tB.length ? tB : tA) >= 0.67);
        if (sameSub || sameSurOverlapGiven || sameGivenSimSur) {
          npcDups.push(`[人物疑似同名/头衔双胞胎] [${a.id}]${a.name}(${a.role || ''}) vs [${b.id}]${b.name}(${b.role || ''})`);
        }
      }
    }
    const candidateDupPairs = [...npcDups, ...teamDups, ...crossDups, ...equipDups];

    // 5. Strategic Settlement Perimeter Radar Check (excludes transitional apartments/workshops!)
    const radar = analyzeSettlementPerimeterRadar(db);
    const unmappedSettlements = radar.unmappedAnchors.map(a => ({
      stem: a.stem,
      label: a.label,
      stage: a.stage,
      pct: a.pct,
      existingCount: radar.byAnchor.get(a.key)?.nodes.length || 0,
      geoHint: a.geoHint || ''
    }));
    if (unmappedSettlements.length) {
      warnings.push(`检测到正式核心聚集点「${unmappedSettlements.map(u => u.label).join('、')}」尚未补齐四周海陆空周边市镇测绘（当前关联节点不足 3 处）`);
    }

    return {
      autoFixed,
      missingSysBanner,
      unmappedSettlements,
      warnings,
      candidateDupPairs
    };
  }

  function buildAuditCompactLedgerSnapshot(db, mode = 'turn', latestMesText = '') {
    ensureAllEntityIds(db);
    const lines = [];
    const sysDesc = db._hasDailyCheckIn
      ? `每日打卡/签到(今日已结算=${db._todayCheckedIn})`
      : (db._hasAnySystem ? '外挂系统已开启' : '纯凡人/无系统流派');
    const spaceDesc = db._hasStorageSpace ? '拥有随身储物空间' : '无储物空间(实物随身/待领槽/现实库房)';
    lines.push(`[一、时空与主角核心台账] 基准日期=${db.currentDate || '未知'}(${db.currentDDay || ''}) | 体系=${sysDesc} | 空间=${spaceDesc}`);
    if (db.player_ledger) {
      lines.push(`  战力=${db.player_ledger.combatTier || '-'} | 账面净值=${db.player_ledger.netWorth || '-'}`);
      if (db.player_ledger.systemStatus) lines.push(`  系统状态=${db.player_ledger.systemStatus}`);
      if (db.player_ledger.keyReserves) lines.push(`  大宗核心底牌/空间余留=${db.player_ledger.keyReserves}`);
    }
    if (db.ai_core && db.ai_core.online) {
      lines.push(`[二、离线AI/中枢子系统] 名称=${db.ai_core.name} | 算力硬件=${db.ai_core.hardware || '-'} | 拓扑网络=${db.ai_core.network || '-'} | 人格语态=${db.ai_core.persona || '-'} | 当前任务=${(db.ai_core.task || '').slice(0, 160)} | 校准提示=${(db.ai_core.calibration || '-').slice(0, 220)}`);
    }

    // Dimension: Active NPCs (in deep/periodic5 mode send all active NPCs; in per-turn mode send NPCs mentioned + top 28!)
    const allActiveNpcs = Object.values(db.npcs).filter(n => !n.archived);
    const allArchivedNpcs = Object.values(db.npcs).filter(n => n && n.archived);
    if (allActiveNpcs.length) {
      const mentionedNpcs = (mode === 'deep' || mode === 'periodic5')
        ? allActiveNpcs
        : allActiveNpcs.filter((n, idx) => idx < 28 || (latestMesText && n.name && latestMesText.includes(n.name.split('·')[0])));
      lines.push(`[三、npcs 活跃人物档案 (共${allActiveNpcs.length}人，当前展示${mentionedNpcs.length}人)]`);
      mentionedNpcs.forEach(n => {
        const stTag = (n.status && n.status !== '在册') ? ` | 状态:${n.status}` : '';
        const nsfwTag = hasNsfwContent(n.nsfw) ? ` | [私密${n.nsfw.stage ? '·进展:' + String(n.nsfw.stage).slice(0, 44) : ''}]` : '';
        lines.push(`  [${n.id}] ${n.name} | ${n.genderAge || '-'}·${n.heritage || '-'} | 段位:${n.tier || '-'} | 职务:${n.role || '-'} | 所属:${n.org || '-'} | 驻地:${n.location || '-'} | ${n.score || '-'}${stTag}${nsfwTag} | 语态:${n.voice || '-'} | 近况(${n.updatedDate || '-'}):${(n.note || '').slice(0, 100)}`);
      });
    }
    if (allArchivedNpcs.length) {
      lines.push(`  [已归档人物(${allArchivedNpcs.length}人)] ${allArchivedNpcs.map(n => `[${n.id}]${n.name}(${n.status || '归档'})`).join('、')}`);
    }

    const tMil = Object.values(db.teams_mil);
    if (tMil.length) {
      lines.push(`[四、teams_mil 武装团队 (共${tMil.length}支)]`);
      tMil.forEach(t => lines.push(`  [${t.id}] ${t.name} | 兵种:${t.branch || '-'} | 主官:${t.commander || '-'} | 兵力:${t.strength || '-'} | 驻防:${t.deployment || '-'} | 职责:${(t.duty || '-').slice(0, 100)} | 装备:${(t.gear || '-').slice(0, 120)} | 状态:${t.readiness || '-'}`));
    }
    const tCiv = Object.values(db.teams_civ);
    if (tCiv.length) {
      lines.push(`[五、teams_civ 民事团队 (共${tCiv.length}支)]`);
      tCiv.forEach(t => lines.push(`  [${t.id}] ${t.name} | 类别:${t.category || '-'} | 负责:${t.leader || '-'} | 编制:${t.count || '-'} | 驻地:${t.location || '-'} | 职能:${(t.duty || '-').slice(0, 120)} | 状态:${t.state || '-'}`));
    }

    // 100% Un-truncated equips_mil and equips_civ so item #56~#120 never escape audit!
    const eMil = Object.values(db.equips_mil);
    if (eMil.length) {
      lines.push(`[六、equips_mil 军用设备全表 (共${eMil.length}项·零截断)]`);
      eMil.forEach(e => lines.push(`  [${e.id}] ${e.model} × ${e.count || '1'} | 类别:${e.category || '-'} | 挂载:${(e.loadout || '-').slice(0, 140)} | 归属:${e.location || '-'}`));
    }
    const eCiv = Object.values(db.equips_civ);
    if (eCiv.length) {
      lines.push(`[七、equips_civ 民用设备全表 (共${eCiv.length}项·零截断)]`);
      eCiv.forEach(e => {
        const specCap = /^随身空间·|^无限储物空间·/.test(e.model || '') ? 300 : 140;
        lines.push(`  [${e.id}] ${e.model} × ${e.count || '1'} | 类别:${e.category || '-'} | 规格:${(e.spec || '-').slice(0, specCap)} | 位置:${e.location || '-'}`);
      });
    }

    const wipSites = Object.values(db.sites).filter(s => s.stage === 'wip');
    if (wipSites.length) {
      lines.push(`[八A、sites 进行中工程WIP (共${wipSites.length}项)]`);
      wipSites.forEach(s => lines.push(`  [${s.id}] ${s.siteName}::${s.zoneName} | 进度:${s.pct ?? '?'}%${s.targetWindow ? ' | 节点:' + s.targetWindow : ''} | 详情:${(s.detail || '').slice(0, 140)}`));
    }
    const builtSites = Object.values(db.sites).filter(s => s.stage === 'built');
    if (builtSites.length) {
      lines.push(`[八B、sites 已落成空间实景 (共${builtSites.length}处)]`);
      builtSites.forEach(s => lines.push(`  [${s.id}] ${s.siteName}::${s.zoneName} | ${s.liveNote ? `实况:${s.liveNote.slice(0, 160)} | 底账:${(s.baseSpec || '').slice(0, 140)}` : `底账:${(s.baseSpec || s.detail || '').slice(0, 180)}`}`));
    }
    const nodes = Object.values(db.nodes || {});
    if (nodes.length) {
      lines.push(`[九、nodes 周边外部节点 (共${nodes.length}处)]`);
      nodes.forEach(n => lines.push(`  [${n.id}] ${n.name} | era:${n.era || '-'} | ${n.vector || '-'} | 威胁:${(n.threat || '-').slice(0, 100)} | 设施:${(n.assets || '-').slice(0, 90)} | 状态:${n.status || '-'}`));
    }
    if (Array.isArray(db.chronicle) && db.chronicle.length) {
      lines.push(`[十、chronicle 最近编年记事 (共${db.chronicle.length}条，近30条)]`);
      db.chronicle.slice(-30).forEach(c => lines.push(`  [${c.id}] ${c.date || '-'} @${c.place || '-'} | ${(c.summary || '').slice(0, 130)}`));
    }
    return lines.join('\n');
  }

  function countCompletedAiRounds(chatArr) {
    if (!Array.isArray(chatArr)) return 0;
    let count = 0;
    for (let i = 1; i < chatArr.length; i++) {
      const m = chatArr[i];
      if (m && !m.is_user && String(m.mes || '').trim().length > 0 && !isIncompleteTruncatedAiFloor(m.mes)) count++;
    }
    return count;
  }

  function buildRecentWindowDigest(chatArr, latestFloorIdx, windowRounds = AUDIT_INTERVAL_ROUNDS, opts = {}) {
    if (!Array.isArray(chatArr) || latestFloorIdx < 1) return '';
    const totalBudget = Number.isFinite(opts.totalBudget) ? opts.totalBudget : 120000;
    const cueBudget = Number.isFinite(opts.cueBudget) ? opts.cueBudget : 900;
    const knownNpcList = Array.isArray(opts.knownNpcNames) ? opts.knownNpcNames.filter(x => typeof x === 'string' && x.length >= 2) : [];
    const prevAiFloors = [];
    for (let i = latestFloorIdx - 1; i >= 1 && prevAiFloors.length < Math.max(0, windowRounds - 1); i--) {
      if (chatArr[i] && !chatArr[i].is_user && String(chatArr[i].mes || '').trim() && !isIncompleteTruncatedAiFloor(chatArr[i].mes || '')) {
        prevAiFloors.unshift(i);
      }
    }
    if (!prevAiFloors.length) return '';

    const ACTION_CUE_RE = /(?<!未|尚未|待|拟)(?:交付|移交|交由|签收|核签|直拨|划拨|配发|配属|送往|送抵|送入|推入|运抵|运入|搬入|落位|接收|启运|抵港|抵达|调防|转场|回撤|撤回|撤离|飞返|返航|返回|返岛|返抵|返港|归建|进驻|入驻|入列|列装|投产|竣工|达产|完工|启封|移出|拆箱|装机|耗尽|损毁|阵亡|牺牲|失联|归附|投诚|宣誓|签约|录用|上任|接管|接手|接任|升格|整编|并入)/;
    const ACTION_STRONG_RE = /(?<!未|尚未|待|拟)(?:签收|核签|移交|交由|直拨|划拨|配发|送往|送抵|送入|推入|运抵|调防|飞返|返航|返岛|回撤|撤回|归建|竣工|达产|完工|投产|投诚|归附|签约|阵亡|牺牲|耗尽|启封|移出|装机)/g;
    const MOVE_RE = /(?<!未|尚未|待|拟)(?:调防|转场|回撤|撤回|撤离|飞返|返航|返岛|返抵|返港|归建|进驻|入驻|移驻|调往|找回|带回)/;
    const PERSON_TITLE_RE = /(?:握手|名叫|自称|初见|引荐|岁|博士|教授|工程师|医生|医师|上校|中校|少校|上尉|准尉|准将|少将|队长|船长|机长|总监|主管|负责人|院长|校长|镇长|司令|首领)/;
    const PANEL_NPC_MOVE_RE = /(?:返岛|返航|飞返|返回|回撤|撤回|抵达|抵港|调防|转场|进驻|入驻|离岛|前往|接管|留驻|归建|投诚|归附|签约|新任|上任|阵亡|牺牲)/;
    const EQUIP_TAIL_RE = /(?:机|仪|站|泵|秤|天平|系统|套件|套组|机组|设备|装置|扫|车|船|枪|炮|弹|灯|镜|炉|塔|堆)/;
    const VEH_RE = /(?:直升机|运输机|教练机|巡逻机|巡逻艇|涡桨机|货机|列车|装甲车|无人机|快艇|渔船|战船|渡轮|驳船|皮卡|专机|战甲|飞机|船艇|舰|机库|机场|炮艇)/;
    const SKIP_ABBR_RE = /^(?:BC|PST|PDT|EST|CST|UTC|GMT|GPS|PEP|SAR|ATC|ICU|K9|VIP|DNA|RNA|USB|PDF|API|HIV|COVID)$/;

    const extractFloorCues = (prose, npcsPanel, deltaLines) => {
      const deltaAll = deltaLines.join('\n');
      const deltaEqTm = deltaLines.filter(l => /^\s*(?:UPSERT|DELETE|REMOVE)\s*[|｜]\s*(?:EQUIP_CIV|EQUIP_MIL|TEAM_CIV|TEAM_MIL)/i.test(l)).join('\n');
      const deltaNpcHeads = new Set();
      for (const l of deltaLines) {
        if (/^\s*UPSERT\s*[|｜]\s*(?:NPC|人物)/i.test(l)) {
          const p2 = parseEntityIdToken((l.split(/[|｜]/)[2] || '').trim()).cleanText.trim();
          if (p2) {
            deltaNpcHeads.add(p2.split(/[（(]/)[0].trim());
            deltaNpcHeads.add(p2.split(/[·（(]/)[0].trim());
          }
        }
      }
      const deltaNpcList = [...deltaNpcHeads].filter(x => x.length >= 2);
      const isKnownOrDelta = (dotTok) => {
        const [rawL, rawR] = dotTok.split('·');
        if (!rawL || !rawR) return true;
        if (/(?:省|市|岛|港|湾|镇|区|路|号|型|级|站|厂|库|院|部|队|营|厅|湖|河|山|峡|仪|机|车|船)$/.test(rawR)) return true;
        for (const kn of knownNpcList) {
          if (dotTok.includes(kn)) return true;
          if (kn.includes('·')) {
            const [kG, kS] = kn.split('·');
            if (kG.length >= 2 && kS.length >= 2 && rawL.endsWith(kG) && rawR.startsWith(kS)) return true;
          }
        }
        return rawR.length >= 2 && deltaAll.includes(rawL.slice(-2) + '·' + rawR.slice(0, 2));
      };
      const cands = [];
      const seenSig = new Set();
      const paras = prose.split(/\n+/).map(p => p.trim()).filter(p => p.length >= 14);
      for (let pi = 0; pi < paras.length; pi++) {
        const rawP = paras[pi];
        if (/^[「『“"*#>-]/.test(rawP)) continue;
        const pNarr = rawP.replace(/「[^」]{12,}」/g, '。').replace(/“[^”]{12,}”/g, '。');
        const segs = pNarr.split(/(?<=[。！？；])/).map(x => x.replace(/^[。！？；\s]+|[：:]+$/g, '').trim()).filter(x => x.length >= 14);
        for (let si = 0; si < segs.length; si++) {
          const seg = segs[si];
          const hasAction = ACTION_CUE_RE.test(seg);
          const hasMove = MOVE_RE.test(seg);
          let novelPerson = '';
          if (PERSON_TITLE_RE.test(seg)) {
            for (const dm of seg.matchAll(/[\u4e00-\u9fa5]{2,5}·[\u4e00-\u9fa5]{2,4}/g)) {
              const after = seg.slice((dm.index || 0) + dm[0].length, (dm.index || 0) + dm[0].length + 8);
              if (EQUIP_TAIL_RE.test(after)) continue;
              if (/(?:的|在|与|和|为|将|把|被|向|从|自|岁|年|月|日|级|型)/.test(dm[0].split('·')[1][0])) continue;
              if (!isKnownOrDelta(dm[0])) { novelPerson = dm[0]; break; }
            }
          }
          if (!hasAction && !novelPerson) continue;
          const unseenKnownMoved = hasMove && knownNpcList.some(kn => seg.includes(kn) && !deltaNpcList.some(dn => kn.includes(dn) || dn.includes(kn)));
          const originTokens = [...seg.matchAll(/(?:[A-Z]{2,}[A-Za-z0-9-]{0,8}|(?:德国|瑞士|日本|美国|瑞典|英国|法国|土耳其|加拿大|荷兰|意大利|韩国|北欧|中国)[\u4e00-\u9fa5]{2,4})/g)].map(m => m[0]);
          const unseenTokens = [...new Set(originTokens.filter(t => !deltaEqTm.includes(t) && !SKIP_ABBR_RE.test(t)))];
          const strongCues = (seg.match(ACTION_STRONG_RE) || []).length;
          const hasVehMove = hasMove && VEH_RE.test(seg);
          if (!novelPerson && !unseenKnownMoved && !unseenTokens.length && !(hasVehMove && strongCues > 0)) continue;
          let sc = 0;
          if (novelPerson) sc += 8;
          if (unseenKnownMoved) sc += 6;
          if (hasVehMove) sc += 5;
          sc += Math.min(10, unseenTokens.length * 2.5) + Math.min(3, strongCues);
          if ((seg.match(/[、，,]/g) || []).length >= 3 && hasAction) sc += 2;
          const cleanSeg = seg.replace(/\s+/g, ' ').replace(/^[\s\-•]+/, '');
          const clipped = cleanSeg.length > 260 ? cleanSeg.slice(0, 258) + '…' : cleanSeg;
          const sig = clipped.slice(0, 16);
          if (seenSig.has(sig)) continue;
          seenSig.add(sig);
          cands.push({ text: clipped, sc, order: pi * 100 + si });
        }
      }
      for (const ln of npcsPanel.split(/\r?\n/)) {
        const m = ln.match(/^\s*-\s*\*\*([^*]{2,20})\*\*[（(]([^）)]+)[）)]/);
        if (!m || /(?:外貌|性格|语态|关系|独立内心|唇舌|胸乳|胸部|乳首|乳头|腰腹|臀部|外阴|小穴|幽径|体香|气息|同场|列席|陪站|旁听|其余|背景|在座)/.test(m[1])) continue;
        const nm = m[1].trim(), body = m[2].trim();
        if (deltaNpcHeads.has(nm) || deltaNpcHeads.has(nm.split('·')[0])) continue;
        if (PANEL_NPC_MOVE_RE.test(body)) {
          cands.push({ text: `[面板NPC] ${nm}：${body.length > 100 ? body.slice(-98) : body}`, sc: 5.5, order: 99999 });
        }
      }
      cands.sort((a, b) => b.sc - a.sc || a.order - b.order);
      const picked = [];
      let used = 0;
      for (const c of cands) {
        if (picked.length >= 6 || used + c.text.length + 3 > cueBudget) continue;
        picked.push(c);
        used += c.text.length + 3;
      }
      picked.sort((a, b) => a.order - b.order);
      return picked.map(c => c.text);
    };

    const chunks = [];
    for (const fl of prevAiFloors) {
      const s = stripApocCotBlocks(String(chatArr[fl].mes || ''));
      const bar = ((s.match(APOC_BAR_RE) || [])[1] || '').replace(/<[^>]+>/g, '').trim();
      const dMatches = [...s.matchAll(/```(?:Delta|apoc-delta)\s*([\s\S]*?)```/gi)].map(m => m[1].trim()).filter(Boolean);
      if (!dMatches.length) {
        const detM = s.match(/<details[^>]*apoc-delta[^>]*>([\s\S]*?)<\/details>/i);
        if (detM) dMatches.push(detM[1].replace(/<summary>[\s\S]*?<\/summary>/i, '').trim());
      }
      const deltaLines = dMatches.join('\n').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#') && !l.startsWith('//') && !l.startsWith('```'));
      const hrM = s.match(/\n---\s*\n/);
      const prose = (hrM ? s.slice(0, hrM.index) : s)
        .replace(/<details[\s\S]*?<\/details>/gi, '')
        .replace(/<div\b[^>]*class=["'][^"']*(?:custom-)?apoc-(?:sys|bar|act|news|undercurrent)[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, '')
        .trim();
      const npcsPanel = (s.match(/<details[^>]*apoc-npcs[^>]*>([\s\S]*?)<\/details>/i) || [])[1] || '';
      const selfNet = (s.match(/\*\*账面净值与贴身携行\*\*[：:]\s*([^\n]+)/) || [])[1] || '';
      const cues = extractFloorCues(prose, npcsPanel, deltaLines);
      if (!deltaLines.length && !selfNet && !cues.length) continue;
      const head = `  ▸ 第#${fl}层(${bar.slice(0, 48) || '前序回合'})${selfNet ? ' | 净值:' + selfNet.trim().slice(0, 95) : ''}`;
      const dBody = deltaLines.length ? `    ${deltaLines.join('\n    ')}` : '';
      const cBody = cues.length ? `    [正文/面板未入Delta动态] ${cues.join(' ｜ ')}` : '';
      chunks.push({ head, dBody, cBody, full: [head, dBody, cBody].filter(Boolean).join('\n') });
    }
    if (!chunks.length) return '';
    const fullTotal = chunks.reduce((sum, c) => sum + c.full.length + 1, 0);
    if (fullTotal <= totalBudget) return chunks.map(c => c.full).join('\n');

    // Water-filling per-round quota so short floors keep 100% and 0/29 floors are dropped
    const n = chunks.length, caps = new Array(n).fill(0), done = new Array(n).fill(false);
    let rem = Math.max(n * 400, totalBudget - n), remCount = n;
    while (remCount > 0) {
      const share = Math.floor(rem / remCount);
      let prog = false;
      for (let i = 0; i < n; i++) {
        if (!done[i] && chunks[i].full.length <= share) {
          caps[i] = chunks[i].full.length; rem -= caps[i]; done[i] = true; remCount--; prog = true;
        }
      }
      if (!prog) { for (let i = 0; i < n; i++) if (!done[i]) caps[i] = share; break; }
    }
    return chunks.map((c, i) => {
      if (c.full.length <= caps[i]) return c.full;
      const fixed = c.head.length + (c.cBody ? c.cBody.length + 1 : 0) + 22;
      const dAllow = Math.max(200, caps[i] - fixed);
      let dCut = c.dBody;
      if (dCut.length > dAllow) {
        const nl = dCut.lastIndexOf('\n', dAllow);
        dCut = dCut.slice(0, nl > 120 ? nl : dAllow) + '\n    …(本轮Delta超配额略)';
      }
      return [c.head, dCut, c.cBody].filter(Boolean).join('\n');
    }).join('\n');
  }

  function buildAuditorOrderedPrompts(db, latestMesText, gatekeeperReport, mode = 'periodic5', recentWindowDigest = '') {
    const ledgerText = buildAuditCompactLedgerSnapshot(db, mode, latestMesText);
    const rawMes = String(latestMesText || '');
    const hrMatch = rawMes.match(/\n---\s*\n/);
    const proseOnly = (hrMatch ? rawMes.slice(0, hrMatch.index) : rawMes).replace(/<details[\s\S]*?<\/details>/gi, '').trim();
    const rawPanels = hrMatch ? rawMes.slice(hrMatch.index).replace(/<div\s+class="(?:custom-)?apoc-act"[\s\S]*$/i, '').trim() : '';
    const deltaMatches = [...rawMes.matchAll(/```(?:Delta|apoc-delta)\s*([\s\S]*?)```/gi)].map(m => m[1].trim()).filter(Boolean);
    const deltaDetailsM = !deltaMatches.length ? rawMes.match(/<details[^>]*apoc-delta[^>]*>([\s\S]*?)<\/details>/i) : null;
    if (deltaDetailsM) {
      const innerD = deltaDetailsM[1].replace(/<summary>[\s\S]*?<\/summary>/i, '').trim();
      if (innerD) deltaMatches.push(innerD);
    }
    const deltaOnly = deltaMatches.join('\n');
    const panelsNoDelta = rawPanels
      .replace(/<details[^>]*apoc-delta[^>]*>[\s\S]*?<\/details>/gi, '')
      .replace(/```(?:Delta|apoc-delta)\s*[\s\S]*?```/gi, '')
      .trim();
    const storageTailHint = db._hasStorageSpace ? '已静默存入无限储物空间。' : '已存入系统待领槽/随身携行。';

    const sysContent = [
      '你是《末日大世界》全流派通用的【独立书记员九维精算与地理测绘复检引擎】（兼容独狼逃生、公路车队、都市安全屋、海陆基地争霸、黑科技/超凡/纯凡人等一切开局）。',
      '你的职责是逐项对照「本轮最新正文与状态面板」及前序轨迹中的「[正文/面板未入Delta动态]」（自动提取的未写入 Delta 的交付/调防/竣工/新出场人物），精细复检「当前本地 [#ID] 全量账本」，消灭以下 9 类账目与周边地理盲区，并只输出一个合法 JSON 对象（严禁输出 Markdown 解释）：',
      '【九维细粒度复检清单】：',
      '1. 人物全字段防漂移(npcs)：①同一角色因头衔/译名分裂成两条时用 MERGE_NPC_ALIAS 合并；②角色在正文已转移地点、晋升战力段位、变更职务/好感信任，但账本仍停在旧地点（易诱发下轮瞬移穿帮）时用 UPDATE 校准（注意：npcs.location 仅填简洁准确的当前物理驻地，严禁把带历史日期的长篇事迹塞进 location，事迹一律归入 note）；③玩家未亲口确立伴侣名分却被写成“正式伴侣/妻子”时用 UPDATE 修正回真实边界状态；④明确阵亡或永久断联退场的边缘角色用 ARCHIVE_NPC 归档。',
      '2. 主角核心资金与大宗底牌算术校准(player_ledger)：核对现金/外汇/信用币/积分净值、实弹总库存、火工底火/发射药、战略油料/危化品余量及今日打卡结算布尔锁(todayCheckedIn)；若主模型加减算错或从空间释放大宗物资后漏扣空间余量，用 UPDATE_PLAYER_LEDGER 修正。',
      '3. 装备与团队分批/改名去重及民改军闭环(equips/teams)：①分批到货/累计翻新（如首批15辆+全齐24辆、废车翻新7辆+累计14辆、筹备组升格为正式部）必须用 MERGE_DUPLICATE 合并为最新真实总量；②民用载具/船艇/飞机在正文已加装武器/装甲/军规侦察编入作战序列但仍挂在 equips_civ 时用 RECLASS_TO_MIL 单向划转（部分改装设 deduct_only:true）；③已100%耗尽的一次性物资或拼凑进设备表的“日常饼干手套杂货批”用 REMOVE 清理。',
      '4. 工程进度(WIP)与落成实景(built)及失效旧据点退场(sites)：①正文已100%竣工投用项用 PROMOTE_WIP 转正（若已有对应 built 分区则用 UPDATE 更新该 built 分区并 REMOVE 旧 WIP）；②灾前短租仓、已退租公寓或彻底废弃搬空的旧据点用 REMOVE 退场；③分期交付同步校准 WIP 的 pct 与 built 分区的 liveNote 人口/设施数。',
      '5. 周边外部节点(nodes)与自有据点去重：若某外部 NODE 已被主角彻底占领/过户完工并建入自有 built 常驻 SITE，用 REMOVE 将其从 nodes 移出防双挂；清理节点或团队中残留的“明早/明晚”过期相对时间词。',
      '6. 离线AI/中枢子系统防串位(ai_core，无AI流派跳过)：若功耗数字串入 network 或机房地址串入 persona，用 UPDATE_AI_CORE 归位。',
      '7. 正式核心聚集点四周【海·陆·空周边市镇测绘核查与补全】(UPSERT_NODE / UPDATE nodes，彻底排除临时公寓与过渡工坊！)：',
      '   ① 若输入信号中存在【待补齐周边海陆空测绘的正式聚集点】(unmappedSettlements 非空)，必须严格依据该聚集点的真实世界经纬地理，输出 4~6 条 UPSERT_NODE，一次性补齐其四周【海/水路】(若有海洋/海峡/大湖/通航江河：最近滚装渡口小镇、邻近港口市、海峡对岸重镇；纯内陆无水系则不造海路)、【陆路/铁道】(最近陆岸门户镇、高速/省道农牧建材走廊、货运铁路站、邻近中心都会圈) 与【空域/航程】(最近支线/国际机场、水上飞机起降湾、30~60分钟直升机航程重镇) 的真实市镇节点！vector 必须严格写作 "@聚集点简称·[海路/陆路/铁道/空域] 真实方位·距离·机动耗时"（如 "@某某岛·[海路/陆岸门户] 西北3.8公里·快艇7分钟/驳船18分钟"，@简称与[维度]间用圆点·勿用竖线）；',
      '   ② 若存在多个正式核心聚集点（如主基地岛＋大陆深水母港/分基地），每个周边节点必须就近归属对应的母聚集点（"@主岛·..." vs "@大陆母港·..."），核查其真实地理方位距离与最新状态，有缺漏或归属错位时用 UPDATE 修正；',
      '   ③ 铁律：严禁为临时租住公寓、市内过渡工坊、短租中转仓或尚未签约锁定的远域候选地测绘周边市镇圈！',
      '8. 严守保守底线：不同独立型号（如消音版 vs 标准版、1号机 vs 2号机、不同据点）严禁合并；账本与正式聚集点周边海陆空测绘均已完整准确时必须返回 status:"clean" 与 ops:[]。',
      `9. 系统特别标注框补齐(missing_sys_banner)：仅当输入「missingSysBanner=true」时，从本轮正文/面板提取准确的日期/跨度、各品质分布与完整所得清单，输出单行 "<div class=\"apoc-sys\"><b>【系统通告】</b>...｜${storageTailHint}</div>"（块内禁换行）；纯凡人无系统存档或已有 apoc-sys 框或本轮未发生系统结算时，必须填 null。`,
      '',
      '【输出 JSON 严格模板】：',
      '{',
      '  "status": "clean" | "patched",',
      '  "summary": "30字以内中文复检摘要",',
      '  "missing_sys_banner": null | "<div class=\"apoc-sys\"><b>【系统通告】</b>...</div>",',
      '  "ops": [',
      '    {"op":"MERGE_DUPLICATE","table":"equips_mil|equips_civ|teams_mil|teams_civ|sites|nodes","keep_id":"ID","drop_id":"ID","match_keep_name":"可选校验名","match_drop_name":"可选校验名","new_name":"可选","new_count":"可选","new_detail":"可选"},',
      '    {"op":"MERGE_NPC_ALIAS","keep_id":"Pxx","drop_id":"Pyy","match_keep_name":"可选校验名","match_drop_name":"可选校验名","new_role":"可选","new_org":"可选"},',
      '    {"op":"ARCHIVE_NPC","id":"Pxx","match_name":"可选校验名","reason":"阵亡/永久退场原因"},',
      '    {"op":"PROMOTE_WIP","id":"Sxx","match_name":"可选校验名","new_site_name":"可选归属据点名","new_detail":"落成实景描述"},',
      '    {"op":"RECLASS_TO_MIL","id":"ECxx","match_name":"可选校验名","deduct_only":false,"new_name":"军用型号","count":"数量","category":"战术与军改航空器|武装与军用舰艇|陆铁装甲与特种战车|重火器与防空雷达|单兵军火与战术装备","loadout":"改装参数","location":"归属"},',
      '    {"op":"REMOVE","table":"equips_mil|equips_civ|teams_mil|teams_civ|sites|nodes","id":"ID","match_name":"可选校验名","reason":"原因"},',
      '    {"op":"UPDATE","table":"npcs|equips_mil|equips_civ|teams_mil|teams_civ|sites|nodes","id":"ID","match_name":"可选校验名","fields":{"name":"可选更名(非npc/site)","location":"...","count":"...","category":"...","leader":"...","commander":"...","tier":"...","archived":false,"voice":"仅npc语态","note":"仅npc近况","spec":"...","loadout":"...","gear":"...","duty":"...","pct":88,"liveNote":"仅site实况","baseSpec":"仅site底账","status":"...","vector":"@聚集点·[海路] ..."}},',
      '    {"op":"UPSERT_NPC","name":"仅限正文确认出场且账本缺失的具名人物","genderAge":"男·40岁","role":"必填职务","org":"所属","location":"驻地","note":"简介"},',
      '    {"op":"UPSERT_EQUIP","table":"equips_civ|equips_mil","model":"仅限正文确认入库且账本缺失的装备型号","count":"必填数量含单位","category":"可选","spec":"民用规格","loadout":"军用挂载","location":"部署位置"},',
      '    {"op":"UPSERT_NODE","name":"真实周边市镇/渡口/机场名","vector":"@聚集点简称·[海路/陆路/铁道/空域] 真实方位·距离·机动耗时","threat":"常住人口规模与治安/灾后感染密度评估","assets":"码头/跑道/高速铁路/建材商超/医院重工等核心设施与下一步战略价值","status":"当前通航/采购/待搜刮/前哨/封锁状态"},',
      '    {"op":"UPDATE_PLAYER_LEDGER","fields":{"combatTier":"...","netWorth":"...","keyReserves":"...","systemStatus":"...","todayCheckedIn":true}},',
      '    {"op":"UPDATE_AI_CORE","fields":{"name":"...","hardware":"...","network":"...","persona":"...","task":"...","calibration":"..."}}',
      '  ]',
      '}'
    ].join('\n');

    const modeLabel =
      mode === 'deep' ? '手动全库九维深度体检＋聚集点海陆空测绘核查' :
      mode === 'periodic5' ? `每${AUDIT_INTERVAL_ROUNDS}轮周期汇总九维精算与周边测绘核算` :
      '增量九维精算核算';
    const unmappedPromptBlock = (gatekeeperReport.unmappedSettlements && gatekeeperReport.unmappedSettlements.length)
      ? `【待补齐周边海陆空测绘的正式核心聚集点（请立即按真实世界地理输出 4~6 条 UPSERT_NODE 补齐其海/陆/空邻近市镇、港口与机场！）】：\n  ` +
        gatekeeperReport.unmappedSettlements.map(u => `• 正式聚集点「${u.label}」(简称:@${u.stem} | 阶段:${u.stage}${u.pct ? ' ' + u.pct + '%' : ''} | 已有关联周边节点:${u.existingCount}处 | 地理线索:${u.geoHint || '依真实世界地理推演'})`).join('\n  ')
      : '';
    const userParts = [
      `【复检模式】：${modeLabel}`,
      `【本地硬检信号】：missingSysBanner=${gatekeeperReport.missingSysBanner}${gatekeeperReport.warnings.length ? ' | 告警=' + gatekeeperReport.warnings.join('；') : ''}`,
      unmappedPromptBlock,
      gatekeeperReport.candidateDupPairs.length ? `【疑似重复/跨表未核销/同名别名候选对（真重复才合并，不同型号勿动）】：\n  ${gatekeeperReport.candidateDupPairs.join('\n  ')}` : '',
      `\n【当前本地 [#ID] 全量账本】：\n${ledgerText}`,
      recentWindowDigest ? `\n【本周期前${AUDIT_INTERVAL_ROUNDS - 1}轮历史增量轨迹摘要（供30轮跨期去重、完工核销与算术对账）】：\n${recentWindowDigest}` : '',
      proseOnly ? `\n【本轮（周期收官轮）最新正文（节选前7000字）】：\n${proseOnly.slice(0, 7000)}` : '',
      panelsNoDelta ? `\n【本轮最新状态面板（不含Delta）】：\n${panelsNoDelta.slice(0, 8000)}` : '',
      deltaOnly ? `\n【本轮完整 apoc-delta 增量块（零截断）】：\n${deltaOnly}` : ''
    ].filter(Boolean).join('\n');

    return [
      { role: 'system', content: sysContent },
      { role: 'user', content: userParts }
    ];
  }

  function parseAuditorJsonResponse(rawText) {
    let s = (typeof rawText === 'string' ? rawText : String(rawText?.text || rawText?.content || '')).trim();
    if (!s) return null;
    // Strip closed and unclosed reasoning tags (<think>/<thought>) if returned
    s = s.replace(/<(?:think|thought)>[\s\S]*?<\/(?:think|thought)>/gi, '')
      .replace(/<(?:think|thought)>[\s\S]*$/gi, '').trim();
    if (s.startsWith('```')) {
      s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
    }
    const firstBrace = s.indexOf('{');
    const lastBrace = s.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace <= firstBrace) return null;
    let parsed = null;
    try { parsed = JSON.parse(s.slice(firstBrace, lastBrace + 1)); } catch (_) { return null; }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (!Array.isArray(parsed.ops) && parsed.status !== 'clean' && parsed.status !== 'patched') return null;
    let banner = typeof parsed.missing_sys_banner === 'string' ? parsed.missing_sys_banner.replace(/[\r\n]+/g, ' ').trim() : null;
    if (banner && !/^<div\s+class="apoc-sys"><b>【系统通告】<\/b>[\s\S]+<\/div>$/i.test(banner)) {
      if (!banner.startsWith('<div')) {
        banner = `<div class="apoc-sys"><b>【系统通告】</b>${banner.replace(/^<b>【系统通告】<\/b>/, '')}</div>`;
      } else if (!/^<div\s+class="apoc-sys">/i.test(banner) || !/<\/div>$/i.test(banner)) {
        banner = null;
      }
    }
    return {
      status: parsed.status === 'patched' ? 'patched' : 'clean',
      summary: typeof parsed.summary === 'string' ? parsed.summary.trim().slice(0, 80) : '账本复检完成',
      missing_sys_banner: banner || null,
      ops: Array.isArray(parsed.ops) ? parsed.ops : []
    };
  }

  function injectMissingSysBannerIntoMes(mesText, bannerHtml) {
    const s = String(mesText || '');
    const b = String(bannerHtml || '').replace(/[\r\n]+/g, ' ').trim();
    if (!s || !b || /<div\b[^>]*class="(?:custom-)?apoc-sys"/i.test(stripApocCotBlocks(s))) return null;

    // Locate check-in paragraph in prose (before ---)
    const hrMatch = s.match(/\n---\s*\n/);
    const proseEnd = hrMatch ? hrMatch.index : s.length;
    const headPart = s.slice(0, proseEnd);
    const tailPart = s.slice(proseEnd);

    const cotEndMatch = headPart.match(/<\/details>\s*/i);
    const proseStart = cotEndMatch ? (cotEndMatch.index + cotEndMatch[0].length) : 0;
    const cotPrefix = headPart.slice(0, proseStart);
    const proseBody = headPart.slice(proseStart);

    const paras = proseBody.split(/\n\s*\n/);
    let targetParaIdx = -1;
    for (let i = 0; i < paras.length; i++) {
      if (/(?:打卡|签到|日常契机|商城兑换|里程碑|返利|系统结算|待领槽|静默存入|储物空间|随身空间|无边虚空|时间静止)/.test(paras[i])) {
        targetParaIdx = i;
        break;
      }
    }
    if (targetParaIdx >= 0) {
      paras.splice(targetParaIdx + 1, 0, b);
    } else if (paras.length > 0) {
      paras.splice(1, 0, b);
    } else {
      return null;
    }
    return (cotPrefix + paras.join('\n\n') + tailPart).replace(/\n{3,}/g, '\n\n');
  }

  function finalizeDbAfterScan(db) {
    const latestFl = db.lastFloor || 0;

    // 0. Fill missing NPC heritage via phonology fallback ONLY after all explicit textual tags across all floors have been scanned!
    for (const n of Object.values(db.npcs)) {
      if (!n.heritage) {
        n.heritage = inferFallbackHeritageByName(n.name, `${n.look || ''} ${n.role || ''} ${n.org || ''} ${n.location || ''}`);
      }
    }

    // 1. Reclassify unambiguous military/tactical items left in equips_civ & deduplicate equipment tables
    for (const [ck, ceq] of Object.entries(db.equips_civ)) {
      if (!PURE_CIV_IND_RE.test(ck) && UNAMBIGUOUS_MIL_TACTICAL_RE.test(`${ck} ${ceq.spec || ''}`)) {
        const mKey = findExactEquipKey(db.equips_mil, ck) || ck;
        const prevM = db.equips_mil[mKey] || {};
        db.equips_mil[mKey] = {
          id: prevM.id,
          model: mKey,
          category: classifyMilEquipCategory(mKey),
          count: ceq.count || prevM.count || '1',
          loadout: ceq.spec || prevM.loadout || '',
          location: ceq.location || prevM.location || '',
          originCiv: prevM.originCiv || '',
          updatedFloor: Math.max(ceq.updatedFloor || 0, prevM.updatedFloor || 0),
          updatedDate: ceq.updatedDate || prevM.updatedDate || ''
        };
        assignEntityId(db, 'equips_mil', db.equips_mil[mKey]);
        delete db.equips_civ[ck];
      }
    }
    dedupeEquipTable(db.equips_civ, false);
    dedupeEquipTable(db.equips_mil, true);
    // Cross-remove civilian item ONLY if the hull/platform itself (not a sub-weapon turret) was promoted into equips_mil
    for (const ck of Object.keys(db.equips_civ)) {
      const simM = findSimilarKey(db.equips_mil, ck, true);
      const isSubWeapon = simM && /(?:舰炮|机炮|遥控.*站|武器站|炮塔|导弹架|火箭巢|舱门机枪|托盘|吊舱|挂架)/.test(simM);
      if (simM && !isSubWeapon && (ck.includes('消音') === simM.includes('消音'))) {
        if (!db.equips_mil[simM].originCiv) db.equips_mil[simM].originCiv = ck;
        delete db.equips_civ[ck];
      }
    }
    for (const ceq of Object.values(db.equips_civ)) {
      ceq.category = normalizeCivEquipCategory(ceq.category, `${ceq.model || ''} ${ceq.spec || ''}`);
    }
    for (const meq of Object.values(db.equips_mil)) {
      meq.category = normalizeMilEquipCategory(meq.category, meq.model || '', meq.loadout || '');
    }

    // Sanitize _ownedSiteNames & prune non-physical financial/umbrella package pseudo-sites before computing ownedStems!
    for (const [sk, sRec] of Object.entries(db.sites || {})) {
      if (sRec && sRec.stage === 'built' && isNonPhysicalBuiltSiteEntry(sRec.siteName, sRec.zoneName)) {
        delete db.sites[sk];
      }
    }
    if (Array.isArray(db._ownedSiteNames)) {
      db._ownedSiteNames = db._ownedSiteNames.filter(isValidOwnedPhysicalSiteName);
    }

    // 1B. Consolidate old undeployed multi-item check-in grab-bag batches in equips_civ (0 item loss: full inventory preserved in spec!)
    const grabBagBuckets = {
      ind: { key: '随身空间·工业探伤与破拆维修工具储备库', cat: '工业母机与能源产线', items: [], maxFl: 0, maxDate: '' },
      med: { key: '随身空间·野战检验与生化急救器械储备库', cat: '科研医疗与民生设施', items: [], maxFl: 0, maxDate: '' },
      sur: { key: '随身空间·特种电源材料与极地野营储备库', cat: '科研医疗与民生设施', items: [], maxFl: 0, maxDate: '' }
    };
    const grabBagKeysByBucket = { ind: [], med: [], sur: [] };
    for (const [ek, eq] of Object.entries(db.equips_civ)) {
      const loc = String(eq.location || '');
      const cnt = String(eq.count || '');
      if (!/(?:无限储物空间|随身空间|未部署)/.test(loc)) continue;
      if (/(?:冷核聚变|方舟|超算|工作站|五轴|重力|反应堆|战甲|飞机|直升机|游艇|船|路虎|卡车|机车|无人机)/.test(ek)) continue;
      const isDateCheckInBatch = /(?:例行打卡|打卡累计|日打卡).*(?:批|套组)/.test(`${ek} ${cnt} ${eq.spec || ''}`);
      const isUnitBatch = /^(?:1|\d+)\s*批/.test(cnt.split(/[（(]/)[0].trim());
      if (!isDateCheckInBatch && !isUnitBatch) continue;
      const isComboName = isDateCheckInBatch || ((ek.includes('、') || /[与及和]/.test(ek)) && /(?:批|杂货批|合集)$/.test(ek));
      if (!isComboName) continue;
      const bType =
        /(?:彩超|监护仪|血析|灭菌|外科|缝合|牙科|骨科|急救|担架|冷链|抗辐射|解毒|生化)/.test(ek) ? 'med' :
        /(?:探伤|破拆|扩张剪|冲击扳手|光谱|干涉校准|断缆|压接|铆接|钣金|起爆|导爆|内窥|测漏)/.test(ek) ? 'ind' : 'sur';
      grabBagKeysByBucket[bType].push(ek);
      const subDetail = cnt.includes('(') || cnt.includes('（')
        ? `${ek}${cnt.slice(cnt.search(/[（(]/))}`
        : `${ek}(${eq.spec || cnt})`;
      grabBagBuckets[bType].items.push(subDetail);
      if ((eq.updatedFloor || 0) > grabBagBuckets[bType].maxFl) {
        grabBagBuckets[bType].maxFl = eq.updatedFloor || 0;
        grabBagBuckets[bType].maxDate = eq.updatedDate || '';
      }
    }
    for (const bType of ['ind', 'med', 'sur']) {
      const keys = grabBagKeysByBucket[bType];
      if (keys.length < 2) continue; // Only consolidate when 2+ fragmented grab-bags exist
      const b = grabBagBuckets[bType];
      for (const k of keys) delete db.equips_civ[k];
      db.equips_civ[b.key] = {
        model: b.key,
        category: b.cat,
        count: `${keys.length}批合编`,
        spec: `空间静止保鲜收纳（支持检索任意单品）：${b.items.join('；')}`,
        location: '无限储物空间(未部署·随取随用)',
        updatedFloor: b.maxFl,
        updatedDate: b.maxDate
      };
    }

    // 1C. Universal Co-Named Fleet / Convoy / Squadron Arrival Location Sync:
    // If an older equipment item is still marked in-transit ("跨洋驶返/起锚南下/随编队跨洋/转场途中"), while a strictly newer arrived flagship/convoy record explicitly quotes its callsign ("「...号」") at a settled base/port, sync its location!
    const IN_TRANSIT_EQUIP_LOC_RE = /(?:跨洋|驶返|航渡|在途|起锚南下|随编队|转场途中|启运途中)/;
    const extractCallsignStems = (txt) => {
      const out = [];
      const s = String(txt || '');
      for (const m of s.matchAll(/(?:「([^」]{2,22})」|[（(]([^）)]{2,22}号[^）)]*)[）)])/g)) {
        const raw = (m[1] || m[2] || '').trim();
        for (const part of raw.split(/[/／、与及和]/)) {
          const core = part.trim().replace(/(?:[\d~～\-—一二三四]+)?号$/, '').trim();
          if (core.length >= 3) out.push(core);
        }
      }
      return [...new Set(out)];
    };
    const allEquipRecords = [...Object.values(db.equips_civ), ...Object.values(db.equips_mil)];
    const arrivedLeadEquips = allEquipRecords.filter(e =>
      e && e.location &&
      !IN_TRANSIT_EQUIP_LOC_RE.test(e.location) &&
      !/(?:无限储物空间|随身.*空间|未部署)/.test(e.location) &&
      /(?:齐聚母港|抵岛|归港|入港|抵泊|进驻)/.test(`${e.location} ${e.spec || ''} ${e.loadout || ''}`)
    );
    if (arrivedLeadEquips.length) {
      for (const lead of arrivedLeadEquips) {
        const mentionedStems = extractCallsignStems(`${lead.spec || ''} ${lead.loadout || ''}`);
        if (!mentionedStems.length) continue;
        for (const sub of allEquipRecords) {
          if (sub === lead || (sub.updatedFloor || 0) >= (lead.updatedFloor || 0)) continue;
          if (!IN_TRANSIT_EQUIP_LOC_RE.test(`${sub.location || ''} ${sub.spec || ''} ${sub.loadout || ''}`)) continue;
          const subOwnStems = extractCallsignStems(`${sub.model || ''}`);
          if (subOwnStems.length && subOwnStems.some(st => mentionedStems.includes(st))) {
            sub.location = lead.location;
            sub.updatedFloor = lead.updatedFloor;
            if (lead.updatedDate) sub.updatedDate = lead.updatedDate;
          }
        }
      }
    }
    if (Array.isArray(db._arrivedCallsigns) && db._arrivedCallsigns.length) {
      for (const ac of db._arrivedCallsigns) {
        if (!ac || !ac.location) continue;
        const mentionedStems = extractCallsignStems(ac.text || '');
        if (!mentionedStems.length) continue;
        for (const sub of allEquipRecords) {
          if ((sub.updatedFloor || 0) >= (ac.floor || 0)) continue;
          if (!IN_TRANSIT_EQUIP_LOC_RE.test(`${sub.location || ''} ${sub.spec || ''} ${sub.loadout || ''}`)) continue;
          const subOwnStems = extractCallsignStems(`${sub.model || ''}`);
          if (subOwnStems.length && subOwnStems.some(st => mentionedStems.includes(st))) {
            sub.location = ac.location;
            sub.updatedFloor = ac.floor;
            if (ac.date) sub.updatedDate = ac.date;
          }
        }
      }
    }

    // 1D. Universal Pending / Quarantine / In-Transit -> Unpacked / Landed Equipment Auto-Merge:
    const PENDING_EQUIP_STATE_RE = /(?:检疫|隔离.*消杀|静置消杀|\d+\s*h中|在途|海运|空运|排期中|待交付|清关中|装箱发往)/i;
    const stripGenericEquipFiller = (s) => String(s || '')
      .replace(/(?:跨洲|战略|物资|专包|大型|货机|满载|成套|整套|全套|产线|生产线|系统|设备|储备|套件|套组|商业|商用|工业级|高抗寒|抗寒|活体|实物)/g, '')
      .replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '');
    const extractQtyTokens = (s) => [...String(s || '').matchAll(/(\d+(?:\.\d+)?)\s*(公斤|kg|公吨|吨|群|只|头|匹|音栓|节|架|艘)/gi)]
      .map(m => `${m[1]}${m[2].toLowerCase().replace('kg', '公斤')}`);
    const extractCjkBigrams = (s) => {
      const clean = stripGenericEquipFiller(s).replace(/[A-Za-z0-9]+/g, '');
      const set = new Set();
      for (let i = 0; i < clean.length - 1; i++) set.add(clean.slice(i, i + 2));
      return set;
    };
    for (const tbl of [db.equips_civ, db.equips_mil]) {
      for (const [pk, pend] of Object.entries(tbl)) {
        if (!tbl[pk]) continue;
        const pendBlob = `${pend.location || ''} ${pend.spec || ''} ${pend.loadout || ''}`;
        if (!PENDING_EQUIP_STATE_RE.test(pendBlob)) continue;
        const pQtys = extractQtyTokens(`${pk} ${pend.count || ''} ${pend.spec || ''}`);
        const pBgs = extractCjkBigrams(pk);
        if (pBgs.size < 3) continue;
        for (const [ok, other] of Object.entries(tbl)) {
          if (pk === ok || !tbl[ok]) continue;
          if ((other.updatedFloor || 0) <= (pend.updatedFloor || 0)) continue;
          const otherLocBlob = `${other.location || ''}`;
          if (PENDING_EQUIP_STATE_RE.test(otherLocBlob)) continue;
          const oQtys = extractQtyTokens(`${ok} ${other.count || ''} ${other.spec || ''}`);
          const sharedQty = pQtys.length > 0 && oQtys.length > 0 && pQtys.some(q => oQtys.includes(q));
          const oBgs = extractCjkBigrams(ok);
          if (oBgs.size < 3) continue;
          let hits = 0;
          for (const bg of pBgs) { if (oBgs.has(bg)) hits++; }
          const overlap = hits / Math.min(pBgs.size, oBgs.size);
          if ((sharedQty && hits >= 2 && overlap >= 0.28) || (hits >= 5 && overlap >= 0.55)) {
            delete tbl[pk];
            break;
          }
        }
      }
    }

    // 1E. Universal Built-Site Commissioned Sea/Air-Freight Production Line Landing Sync & Multi-Batch Rail Car Sync:
    const builtSitesList = Object.values(db.sites || {}).filter(s => s && s.stage === 'built');
    for (const [ek, eq] of Object.entries(db.equips_civ)) {
      if (!eq) continue;
      const locStr = String(eq.location || '');
      if (/(?:装箱海运在途|海运在途|空运在途)/.test(locStr)) {
        const cleanEq = String(eq.model || '')
          .replace(/(?:德国|法国|意大利|日本|美国|瑞士|英国|北欧|精密|重型|全套|整套|成套|产线|生产线|系统|设备|机械|商用|工业级?|不锈钢|铜包|全自动|机械联动)/g, '')
          .replace(/[A-Za-z0-9()（）·、，,\s\-]/g, '');
        const eqBgs = new Set();
        for (let i = 0; i < cleanEq.length - 1; i++) eqBgs.add(cleanEq.slice(i, i + 2));
        if (/精酿|啤酒/.test(eq.model || '')) { eqBgs.add('酿造'); eqBgs.add('精酿'); }
        if (/皇家.*商厨|商厨/.test(eq.model || '')) { eqBgs.add('法式'); eqBgs.add('餐厅'); }
        let bestSite = null;
        let bestScore = 0;
        for (const s of builtSitesList) {
          if ((s.updatedFloor || 0) < (eq.updatedFloor || 0) + 12) continue;
          if (locStr.includes('转') && s.siteName && s.siteName.length >= 2 && !locStr.includes(s.siteName.slice(0, 2))) continue;
          const siteHay = `${s.zoneName || ''} ${s.baseSpec || ''} ${s.liveNote || ''}`;
          let sc = 0;
          for (const bg of eqBgs) {
            if (bg.length === 2 && siteHay.includes(bg)) sc++;
          }
          if (sc > bestScore) {
            bestScore = sc;
            bestSite = s;
          }
        }
        if (bestSite && bestScore >= 2) {
          eq.location = `${bestSite.siteName}·${bestSite.zoneName.split(/[（(、]/)[0]}(已到港安装投用)`;
          eq.updatedFloor = Math.max(eq.updatedFloor || 0, bestSite.updatedFloor || 0);
        }
      }
      const firstTrainM = String(eq.model || '').match(/首列(\d+)节([^()（）]*专列)/);
      if (firstTrainM) {
        const firstN = Number(firstTrainM[1]);
        for (const s of builtSitesList) {
          if ((s.updatedFloor || 0) < (eq.updatedFloor || 0)) continue;
          const sCore = extractSettlementPlaceCore(s.siteName);
          if (!sCore || !locStr.includes(sCore)) continue;
          const totM = String(s.liveNote || s.detail || '').match(/(?:现静置封存共|累计封存共?|合计共?)\s*(\d+)\s*节[\u4e00-\u9fa5]{0,8}?车(?:皮|厢)/);
          if (totM && Number(totM[1]) > firstN) {
            const totN = Number(totM[1]);
            const batches = Math.round(totN / firstN);
            const newModel = String(eq.model).replace(/首列\d+节/, `${ batches >= 2 ? batches + '列共' : '' }${totN}节`);
            eq.count = String(eq.count || '').replace(new RegExp(`^${firstN}节`), `${totN}节`);
            if (batches >= 2) {
              eq.count = eq.count.replace(/(\d+)台机车/, (_, c) => `${Number(c) * batches}台机车`);
            }
            const fixedModel = newModel.replace(/(\d+)台(?=暂留)/, (_, c) => (batches >= 2 ? String(Number(c) * batches) : c) + '台');
            if (fixedModel !== ek && !db.equips_civ[fixedModel]) {
              delete db.equips_civ[ek];
              eq.model = fixedModel;
              db.equips_civ[fixedModel] = eq;
            }
            eq.updatedFloor = Math.max(eq.updatedFloor || 0, s.updatedFloor || 0);
            break;
          }
        }
      }
    }

    // 2. Reconcile TEAM_CIV & TEAM_MIL: normalize parenthetical duplicates, retire pre-reorg teams superseded by formal ministries/commands, & sync post-outbreak locations!
    const ownedStems = extractOwnedBaseStems(db);
    const controlledNodeStems = Object.values(db.nodes || {})
      .filter(nd => /已清空|受控|通车|盟友/.test(nd.status || ''))
      .map(nd => nd.name.slice(0, 4));
    const activeMapStems = [...new Set([...ownedStems, ...controlledNodeStems])];

    const extractPrimaryPerson = s => canonicalNpcName(String(s || '').split(/[/／(（与及和、,，]/)[0]);
    const FORMAL_DEPT_RE = /(?:部|局|联队|舰队|编队|合成营|总院)$/;
    const PRE_REORG_GROUP_RE = /(?:组|团队|专班|小队|分队|中心|顾问团|维保队|运营队)$/;

    function normalizeExistingTeamTable(mapObj, isMil) {
      for (const oldK of Object.keys(mapObj)) {
        const rec = mapObj[oldK];
        if (!rec) continue;
        const leaderStr = isMil ? rec.commander : rec.leader;
        const { name: cleanN, parenNotes } = canonicalizeTeamNameAndNotes(oldK, leaderStr);
        if (cleanN && cleanN !== oldK) {
          delete mapObj[oldK];
          if (parenNotes && !isMil && rec.duty && !rec.duty.includes(parenNotes)) {
            rec.duty = `${rec.duty}（${parenNotes}）`;
          }
          upsertTeam(mapObj, cleanN, rec, isMil, db);
        }
      }
    }
    normalizeExistingTeamTable(db.teams_civ, false);
    normalizeExistingTeamTable(db.teams_mil, true);

    // Retire superseded pre-reorg teams in teams_civ
    const civEntries = Object.entries(db.teams_civ);
    for (const [tk, team] of civEntries) {
      if (!db.teams_civ[tk]) continue;
      const tDom = getDomainTags(`${tk} ${team.category || ''} ${team.duty || ''}`);
      const tStem = stripGenericTeamAffixes(tk);
      const tLead = extractPrimaryPerson(team.leader);
      const tIsPreGroup = PRE_REORG_GROUP_RE.test(tk) && !FORMAL_DEPT_RE.test(tk) && !/(?:银行|医院|学校|总院|律所)/.test(tk);

      for (const [ok, other] of Object.entries(db.teams_civ)) {
        if (tk === ok || !db.teams_civ[ok]) continue;
        const flGap = (other.updatedFloor || 0) - (team.updatedFloor || 0);
        if (flGap <= 0) continue;

        const oDom = getDomainTags(`${ok} ${other.category || ''} ${other.duty || ''}`);
        const sharedDom = [...tDom].some(d => oDom.has(d));
        const oStem = stripGenericTeamAffixes(ok);
        const oLead = extractPrimaryPerson(other.leader);
        const oLeaderNoParen = String(other.leader || '').replace(/[（(][^）)]*[）)]/g, '');
        const oAllLeadersBlob = `${other.leader || ''} ${other.count || ''} ${other.duty || ''}`;
        const oIsFormalDept = FORMAL_DEPT_RE.test(ok);

        const sameDeptStem = tStem.length >= 4 && oStem.length >= 4 && (
          oStem.includes(tStem.slice(-4)) || tStem.includes(oStem.slice(-4)) ||
          oStem.includes(tStem.slice(0, 4)) || tStem.includes(oStem.slice(0, 4))
        );
        // Case A: Early auto-inferred stub
        if (team.count === '专业班组' && flGap > 30 && ((tLead && tLead === oLead && sharedDom) || sameDeptStem)) {
          delete db.teams_civ[tk];
          break;
        }
        // Case B: Formal Ministry/Department upgrade led by the exact same primary leader
        if (tIsPreGroup && oIsFormalDept && tLead && tLead === oLead && (sharedDom || flGap >= 15)) {
          delete db.teams_civ[tk];
          break;
        }
        // Case C: Co-leader / sub-team explicitly absorbed into a newer formal Ministry/Department
        const hasAbsorbWording = /(?:并入|收编|整编|下辖|归口)/.test(oAllLeadersBlob);
        const isReportingRefOnly = /(?:隶属|向[^，。；\n]{0,8}汇报|直属|直隶|暂代|协同)/.test(String(other.leader || ''));
        if (tIsPreGroup && oIsFormalDept && tLead && tLead.length >= 2 && !isReportingRefOnly && oLeaderNoParen.includes(tLead) && (flGap >= 15 || hasAbsorbWording) && (sharedDom || /(?:即将(?:登岛|进驻|入驻|抵营|入堡|随迁|汇合)|在途|待集结)/.test(team.state || ''))) {
          delete db.teams_civ[tk];
          break;
        }
        // Case D: Duplicate domain team with identical primary leader & identical headcount separated by >= 4 floors
        const nCntA = parseCountNum(team.count), nCntB = parseCountNum(other.count);
        if (tLead && tLead === oLead && nCntA !== null && nCntA === nCntB && sharedDom && flGap >= 4) {
          delete db.teams_civ[tk];
          break;
        }
        // Case E: Early preparatory group (筹备组/筹建组/过渡组) superseded >= 15 floors later by an operational team with same primary leader & domain
        const tLeaderParts = String(team.leader || '').replace(/[（(][^）)]*[）)]/g, '').split(/[/／与及和、,，]/).map(s => canonicalNpcName(s)).filter(Boolean);
        const isDualLeaderPrep = tLeaderParts.length >= 2;
        if (/(?:筹备组|筹建组|过渡组|先期组)$/.test(tk) && flGap >= 15 && tLead && (tLead === oLead || (!isDualLeaderPrep && oLeaderNoParen.includes(tLead))) && sharedDom) {
          delete db.teams_civ[tk];
          break;
        }
        // Case F: Standalone sub-team explicitly absorbed with headcount into a newer umbrella team (e.g. "＋<Leader>15人全员...")
        if (flGap >= 4 && sharedDom) {
          const allCoLeaders = String(team.leader || '')
            .replace(/[（(][^）)]*[）)]/g, '')
            .split(/[/／与及和、,，]/)
            .map(s => canonicalNpcName(s))
            .filter(s => s && s.length >= 2);
          const candidateLeaderTokens = new Set();
          for (const cl of allCoLeaders) {
            candidateLeaderTokens.add(cl);
            if (cl.includes('·')) {
              const given = cl.split('·')[0].trim();
              if (given.length >= 2) candidateLeaderTokens.add(given);
            }
          }
          const absorbedHit = [...candidateLeaderTokens].some(tok => {
            const escTok = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            return new RegExp(`[＋+含与及和]\\s*${escTok}\\s*\\d+\\s*人`).test(oAllLeadersBlob);
          });
          if (absorbedHit) {
            delete db.teams_civ[tk];
            break;
          }
        }
      }
      if (!db.teams_civ[tk]) continue;

      // Post-outbreak scheduled relocation promotion: e.g. "临时训练营(7月入驻主基地学校)" -> "主基地学校"
      if (db._postOutbreakFloor >= 0 && latestFl > db._postOutbreakFloor + 8 && (team.updatedFloor || 0) < db._postOutbreakFloor) {
        const moveDestM = String(team.location || '').match(/[（(][^）)]*?(?:入驻|随迁|移驻|迁入|移岛)\s*([^）)]+)[）)]/);
        if (moveDestM && moveDestM[1].trim().length >= 3) {
          team.location = moveDestM[1].trim();
        }
        if (/(?:即将(?:登岛|进驻|入驻|抵营|入堡|随迁|汇合)|待(?:登岛|进驻|入驻|集结)|在途待命)/.test(team.state || '')) {
          team.state = '在岗运行';
        }
      }

      const leaderName = extractPrimaryPerson(team.leader);
      const leaderNpc = leaderName ? db.npcs[leaderName] : null;
      if (leaderNpc && (leaderNpc.updatedFloor || 0) > (team.updatedFloor || 0)) {
        const cleanNpcLoc = String(leaderNpc.location || '').split(/[（(]/)[0].trim();
        const npcOnActiveSite = cleanNpcLoc && activeMapStems.some(st => st.length >= 2 && cleanNpcLoc.includes(st));
        const teamOnActiveSite = team.location && activeMapStems.some(st => st.length >= 2 && String(team.location).includes(st));
        const teamLocStale = /(?:递件中|待办|签证|在途|尚不知外情)/.test(`${team.location || ''} ${team.state || ''}`) ||
          (db._postOutbreakFloor >= 0 && latestFl > db._postOutbreakFloor + 10 && !teamOnActiveSite);
        const isExternalAdvisor = /(?:顾问团|托管|跨境合规|外聘|按单)/.test(`${tk} ${team.category || ''} ${team.count || ''}`);
        if (npcOnActiveSite && !teamOnActiveSite && isExternalAdvisor && (((leaderNpc.updatedFloor || 0) - (team.updatedFloor || 0)) >= 50 || (db._postOutbreakFloor >= 0 && (team.updatedFloor || 0) < db._postOutbreakFloor))) {
          team.location = `${cleanNpcLoc}(核心合伙人已入驻·外部旧驻地业务封存)`;
          team.state = '核心入驻封存';
        } else if (npcOnActiveSite && teamLocStale && !isExternalAdvisor) {
          team.location = cleanNpcLoc;
          team.state = '在岗运行';
        } else if (/尚不知外情/.test(team.location || '') && db._postOutbreakFloor >= 0 && latestFl > db._postOutbreakFloor + 10) {
          team.location = String(team.location || '').replace(/[（(]尚不知外情[）)]/g, '').trim();
        }
      } else if (db._postOutbreakFloor >= 0 && latestFl > db._postOutbreakFloor + 15 && (team.updatedFloor || 0) < db._postOutbreakFloor && /(?:按单|外聘|顾问团)/.test(`${tk} ${team.category || ''} ${team.count || ''}`)) {
        team.state = '灾前外聘已封存';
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
      if (db._postOutbreakFloor < 0 && db._latestNetWorthStr && (latestFl - (team.updatedFloor || 0)) >= 3 && /\d[\d,.]*\s*(?:亿|万)(?:美元|美金|人民币|元|加元|欧元|英镑|瑞郎|港元|日元)(?=(?:跨国|离岸|家族|资金|财务)?账本)/.test(team.duty || '')) {
        team.duty = String(team.duty).replace(/\d[\d,.]*\s*(?:亿|万)(?:美元|美金|人民币|元|加元|欧元|英镑|瑞郎|港元|日元)(?=(?:跨国|离岸|家族|资金|财务)?账本)/, db._latestNetWorthStr);
      }
    }

    // Retire superseded pre-reorg units in teams_mil
    for (const [mk, mTeam] of Object.entries(db.teams_mil)) {
      if (!db.teams_mil[mk]) continue;
      const mLead = extractPrimaryPerson(mTeam.commander);
      const mDom = getDomainTags(`${mk} ${mTeam.branch || ''} ${mTeam.gear || ''}`);
      const mIsPreGroup = /(?:核心组|小队|教官组|统筹总控组|突击队|编组)$/.test(mk) && !/(?:合成营|联队|编队|部|旅)$/.test(mk);

      for (const [ok, other] of Object.entries(db.teams_mil)) {
        if (mk === ok || !db.teams_mil[ok]) continue;
        const flGap = (other.updatedFloor || 0) - (mTeam.updatedFloor || 0);
        if (flGap < 15) continue;
        const oLead = extractPrimaryPerson(other.commander);
        const oBlob = `${other.commander || ''} ${other.strength || ''}`;
        const oIsFormal = /(?:合成营|联队|编队|部|旅)$/.test(ok);
        const sharedDom = [...mDom].some(d => getDomainTags(`${ok} ${other.branch || ''} ${other.gear || ''}`).has(d));

        // 1-person umbrella coordinator superseded by formal combat battalion/command under same commander
        if (/^1名总指挥官/.test(mTeam.strength || '') && oIsFormal && mLead && mLead === oLead) {
          delete db.teams_mil[mk];
          break;
        }
        // Early 4~28 person core cadre / instructor group absorbed into formal battalion/wing/fleet/militia dept
        if (mIsPreGroup && oIsFormal && mLead && (mLead === oLead || oBlob.includes(mLead)) && (sharedDom || flGap >= 40)) {
          delete db.teams_mil[mk];
          break;
        }
      }
      if (!db.teams_mil[mk]) continue;
      if (db._postOutbreakFloor >= 0 && latestFl > db._postOutbreakFloor + 8 && (mTeam.updatedFloor || 0) < db._postOutbreakFloor) {
        const cNpc = mLead ? db.npcs[mLead] : null;
        const cleanNpcLoc = cNpc ? String(cNpc.location || '').split(/[（(]/)[0].trim() : '';
        const npcOnActive = cleanNpcLoc && activeMapStems.some(st => st.length >= 2 && cleanNpcLoc.includes(st));
        const depOnActive = mTeam.deployment && activeMapStems.some(st => st.length >= 2 && String(mTeam.deployment).includes(st));
        if (npcOnActive && !depOnActive) {
          mTeam.deployment = cleanNpcLoc;
        }
      }
    }

    // 2A. Materialize any live active queue items present on the latest <details class="apoc-site"> floor that apoc-delta never created (zero historical ghosts!)
    if (db._latestSitePanelWips && (latestFl - (db._latestSitePanelWips.floor || 0)) <= 2) {
      const { floor: pFl, sameFloorWipBlob: pBlob, items: pItems } = db._latestSitePanelWips;
      for (const it of (pItems || [])) {
        if (findMatchingWipKeyForPanelItem(db, it.title)) continue;
        if (Array.isArray(db._removedWipTopics) && db._removedWipTopics.some(r => (pFl - (r.floor || 0)) <= 12 && isMatchingRemovedWipTopic(r, it.title))) {
          continue;
        }
        const numsInNote = (String(it.note || '').match(/\d[\d,.]*\s*万/g) || []);
        if (pBlob && (
          (/三册|总包大单/.test(it.title) && /甲册|乙册|丙册/.test(pBlob)) ||
          (numsInNote.length > 0 && numsInNote.some(nm => pBlob.includes(nm)))
        )) {
          continue;
        }
        const prevDate = db._lastFloorDate;
        if (db._latestSitePanelWips.date) db._lastFloorDate = db._latestSitePanelWips.date;
        const wipDetailText = (it.pct !== null && it.pct !== undefined)
          ? (it.note ? `${it.pct}% ｜ ${it.note}` : `${it.pct}% ｜ 按期持续推进中`)
          : (it.note || '按期持续推进中');
        upsertSiteRecord(db, '进行中工程与行动队列', it.title, 'wip', wipDetailText, pFl, false);
        db._lastFloorDate = prevDate;
      }
    }

    // 2B. Self-heal BUILT sites: scrub superseded % progress, expired relative-time promises, and sync pre-construction raw-land stubs!
    const parseGravNum = (s) => {
      const map = { '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10 };
      return map[s] !== undefined ? map[s] : Number(s);
    };
    // Fix #5B: Post-outbreak SITE lifecycle hygiene (retire non-physical financial shells, absorbed raw-land stubs, & vacated pre-outbreak transitional rentals)
    if (db._postOutbreakFloor >= 0 && latestFl > db._postOutbreakFloor + 5) {
      for (const [sk, srec] of Object.entries(db.sites)) {
        if (srec.stage !== 'built') continue;
        if ((srec.updatedFloor || 0) < db._postOutbreakFloor && /(?:量化基金|离岸基金|离岸信托|税务架构|股票账户|空壳公司)/.test(`${srec.siteName} ${srec.zoneName}`)) {
          delete db.sites[sk];
        }
      }
    }
    // Absorb early Phase-0 raw-land / pre-construction acquisition stubs when the exact same siteName has newer comprehensive built facilities (>= 25 floors newer)
    for (const [sk, srec] of Object.entries(db.sites)) {
      if (srec.stage !== 'built') continue;
      const isRawStub = /(?:原生矿业基建实景|原建农舍谷仓|重工岸线与深水驳船泊位)$/.test(srec.zoneName || '');
      if (!isRawStub) continue;
      const hasUpgradedBuiltOnSameSite = Object.values(db.sites).some(o =>
        o !== srec &&
        o.stage === 'built' &&
        o.siteName === srec.siteName &&
        (o.updatedFloor || 0) >= (srec.updatedFloor || 0) + 25
      );
      if (hasUpgradedBuiltOnSameSite) {
        delete db.sites[sk];
      }
    }
    // Retire vacated pre-outbreak transitional staging rentals (training centers, temporary transit warehouses, rented workshops) once post-outbreak & zero active personnel/teams remain there
    const retiredPreSiteStems = [];
    if (db._postOutbreakFloor >= 0 && latestFl > db._postOutbreakFloor + 20) {
      const postBuiltCount = Object.values(db.sites).filter(s => s.stage === 'built' && (s.updatedFloor || 0) >= db._postOutbreakFloor).length;
      if (postBuiltCount >= 2) {
        const activeLocBlob = [
          ...Object.values(db.npcs).filter(n => !n.archived && (n.updatedFloor || 0) >= db._postOutbreakFloor).map(n => n.location || ''),
          ...Object.values(db.teams_civ).map(t => t.location || ''),
          ...Object.values(db.teams_mil).map(t => t.deployment || '')
        ].join('\n');
        for (const [sk, srec] of Object.entries(db.sites)) {
          if (srec.stage !== 'built') continue;
          if ((srec.updatedFloor || 0) >= db._postOutbreakFloor - 15) continue;
          if (!/(?:前进中转仓|封闭周转仓|周转仓|企业培训中心|培训中心|独立研发厂房|临时研发厂房)/.test(srec.siteName)) continue;
          const coreSt = stripOwnedLandmarkSuffix(srec.siteName);
          if (coreSt.length >= 2 && !activeLocBlob.includes(coreSt)) {
            retiredPreSiteStems.push({ fullName: srec.siteName, core: coreSt });
            delete db.sites[sk];
          }
        }
      }
    }
    if (retiredPreSiteStems.length) {
      if (Array.isArray(db._ownedSiteNames)) {
        const retiredSet = new Set(retiredPreSiteStems.map(x => x.fullName));
        db._ownedSiteNames = db._ownedSiteNames.filter(n => !retiredSet.has(n));
      }
      // Update any early equipment or active teams still referencing retired pre-outbreak staging sites
      for (const eq of [...Object.values(db.equips_civ), ...Object.values(db.equips_mil)]) {
        if (!eq.location || /已撤收|已迁入|无限储物空间/.test(eq.location)) continue;
        if (retiredPreSiteStems.some(rs => eq.location.includes(rs.core))) {
          eq.location = `${eq.location}(灾前清场已撤收转运至主据点/空间备用)`;
        }
      }
      for (const tm of [...Object.values(db.teams_civ), ...Object.values(db.teams_mil)]) {
        const locKey = tm.location !== undefined ? 'location' : 'deployment';
        const curLoc = String(tm[locKey] || '');
        if (!curLoc) continue;
        for (const rs of retiredPreSiteStems) {
          const shortPrefix = rs.core.length >= 4 ? rs.core.slice(0, 2) : rs.core;
          const matchToken = curLoc.includes(rs.core) ? rs.core : (curLoc.includes(shortPrefix) ? shortPrefix : '');
          if (matchToken && /[与及和]/.test(curLoc)) {
            const stripped = curLoc
              .replace(new RegExp(`(?:加拿大)?[^与及和，,]*?${matchToken}[^与及和，,]*?[与及和]\\s*`), '')
              .replace(new RegExp(`\\s*[与及和][^与及和，,]*?${matchToken}[^与及和，,]*`), '')
              .trim();
            if (stripped.length >= 3) tm[locKey] = stripped;
          }
        }
      }
    }

    for (const srec of Object.values(db.sites)) {
      if (srec.stage !== 'built') continue;
      const specAge = latestFl - (srec.baseSpecFloor ?? srec.updatedFloor ?? 0);
      let bs = String(srec.baseSpec || '');
      let ln = String(srec.liveNote || '');

      const siteWips = Object.values(db.sites).filter(w =>
        w.stage === 'wip' &&
        (w.siteName === srec.siteName || (srec.siteName.length >= 3 && `${w.siteName} ${w.zoneName}`.includes(srec.siteName)))
      );

      // Sync raw-land "空置待建 / 待总包进场" status once active construction WIPs are underway on that owned site
      if (siteWips.length && /(?:空置待建|待[^。，；\n]{0,14}?(?:总包|进场|动工)|即将移交[^。，；\n]{0,12}?进场)/.test(`${bs} ${ln}`)) {
        bs = bs
          .replace(/[（(](?:原留守[^）)]*?)?(?:即将移交[^）)]*进场|待[^）)]*进场[^）)]*)[）)]/g, '')
          .replace(/[，,；;]\s*(?:即将移交[^。；\n]*进场|待[^。；\n]*总包[^。；\n]*进场)/g, '');
        const wipSummaries = siteWips
          .sort((a, b) => (b.pct || 0) - (a.pct || 0))
          .slice(0, 4)
          .map(w => `${w.zoneName.split(/[（(]/)[0]}（${w.pct !== null && w.pct !== undefined ? w.pct + '%' : '推进中'}）`);
        ln = `原清场待建阶段已结束，全境转入封闭施工期：${wipSummaries.join('、')}正按期推进（未竣工项详见上方进行中队列）`;
        const maxWipFl = Math.max(...siteWips.map(w => w.updatedFloor || 0));
        if (maxWipFl > (srec.updatedFloor || 0)) {
          srec.updatedFloor = maxWipFl;
          const newestWip = siteWips.find(w => w.updatedFloor === maxWipFl);
          if (newestWip?.updatedDate) srec.updatedDate = newestWip.updatedDate;
        }
      }

      // Scrub any accidentally attached sub-100% WIP progress bar from a BUILT site's liveNote
      if (/^(?:进度\s*)?\d{1,2}%\s*(?:[｜|—\-]|预计)/.test(ln)) {
        ln = '';
      }
      // Scrub superseded in-progress % assembly clauses from BUILT baseSpec when liveNote or newer floors superseded them
      if (ln || specAge >= 4) {
        bs = bs
          .replace(/[；;，,]\s*(?:当前)?正推进[^)）；;。\n]*?\d{1,2}%[^)）；;。\n]*/g, '')
          .replace(/[，,；;]\s*[^，,；;。\n]*?推进至\s*\d{1,2}%\s*收尾态/g, '');
      }
      // Scrub superseded lower gravity-load clause when liveNote reports higher gravity factor (supports both "5.0倍重力" and "五倍重力")
      const liveGravM = ln.match(/(\d+(?:\.\d+)?|[一二两三四五六七八九十])\s*倍重力/);
      if (liveGravM) {
        const liveG = parseGravNum(liveGravM[1]);
        bs = bs.replace(/[；;，,]\s*重力训练隔间已稳步达至\s*(\d+(?:\.\d+)?|[一二两三四五六七八九十])\s*倍重力负荷/g, (full, gStr) => (parseGravNum(gStr) < liveG ? '' : full));
      }
      // Scrub expired relative-time promises ("明日起正式承接", "拟本周五迎来...", "待秋收18株...", "现洁净空置待下一批装卸")
      if (specAge >= 4 || ln) {
        bs = bs
          .replace(/([，,；;]\s*)明[日早天晨]起正式承接/g, '$1常态承接')
          .replace(/[，,；;]\s*(?:拟|定于|预计)?(?:本周[一二三四五六日天末]|下周[一二三四五六日天初末]|明[日早天晨])[^。；;\n]*/g, '');
      }
      if (ln) {
        bs = bs.replace(/[；;，,]\s*(?:刚圆满完成[^。\n]*?)?现洁净空置待下一批[^。\n]*/g, '');
      }
      if (specAge >= 40) {
        bs = bs.replace(/已进场整地待(?:秋收|春播)([^。；\n]*)/g, '已进场常态养护$1');
        ln = ln.replace(/整地(?:待|备)(?:秋收|春播)/g, '常态养护');
      }

      srec.baseSpec = bs.trim();
      srec.liveNote = ln.trim();
      srec.detail = composeSiteDetail(srec.baseSpec, srec.liveNote);
    }

    // 2C. Expose companion Main Residence WIP card whenever an active Phase-1 umbrella WIP bundled a main house without a standalone 主楼 entry
    for (const [sName, tr] of Object.entries(db._mainHouseTracker || {})) {
      if (tr.retired) continue;
      const siteWips = Object.values(db.sites).filter(w => w.stage === 'wip' && w.siteName === sName);
      const umbrella = siteWips.find(w => /(?:一期|总包|整体基建|主体基建|全岛基建|全区基建|全境基建|园区基建|地堡基建|掩体基建|堡垒基建)/.test(w.zoneName));
      if (!umbrella) continue;
      const hasStandaloneHouse = Object.values(db.sites).some(s =>
        s.siteName === sName && /^(?:悬崖|山脊|海景|半山|核心)?主楼/.test(s.zoneName)
      );
      if (hasStandaloneHouse) continue;

      const interiorWip = siteWips.find(w => w !== umbrella && /主楼/.test(`${w.zoneName} ${w.detail || ''}`));
      const targetWin = tr.clearWindow || umbrella.targetWindow || tr.targetWindow || '';
      const pct = umbrella.pct ?? null;
      const houseZone = `${tr.title || '核心主楼与管家副楼'}（主体结构与机电精装）`;
      const hKey = `${sName}::${houseZone}`;
      const detailParts = [];
      if (tr.latestMilestone) detailParts.push(tr.latestMilestone);
      detailParts.push(`土建与机电随${sName}一期工程同步推进至 ${pct !== null ? pct + '%' : '深冬精装阶段'}`);
      if (interiorWip && interiorWip.pct !== null && interiorWip.pct !== undefined) {
        detailParts.push(`主楼室内古材与顶级园林深化达 ${interiorWip.pct}%`);
      }
      if (targetWin) detailParts.push(`计划节点：${targetWin}`);
      const fullHouseDetail = `${pct !== null ? pct + '% ｜ ' : ''}${detailParts.join('；')}`;

      db.sites[hKey] = {
        key: hKey,
        siteName: sName,
        zoneName: houseZone,
        stage: 'wip',
        pct,
        targetWindow: targetWin,
        baseSpec: '',
        liveNote: fullHouseDetail,
        detail: fullHouseDetail,
        updatedFloor: Math.max(umbrella.updatedFloor || 0, interiorWip?.updatedFloor || 0, tr.lastFloor || 0),
        updatedDate: umbrella.updatedDate || interiorWip?.updatedDate || db.currentDate || ''
      };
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
        const coreUnitM = srec.zoneName.match(/([\u4e00-\u9fa5]{3,10}(?:哨口民兵|骑巡民兵|民兵|特遣营|防卫营|巡防队|警备连))/);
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

    // 4. Reconcile NODES: remove home-base overlaps, retire regional 候选区 superseded by purchased site, and clean stale "今日/明晨" prefixes
    const ownedBaseNameList = Object.values(db.sites).filter(s => s.stage === 'built').map(s => s.siteName);
    const allOwnedTextBlob = [
      ...Object.values(db.sites).map(s => `${s.siteName} ${s.zoneName} ${s.detail || ''}`),
      ...db.chronicle.map(c => `${c.place || ''} ${c.summary || ''}`),
      ...Object.values(db.nodes)
        .filter(nd => !/候选区$/.test(nd.name || '') && ownedBaseNameList.some(sn => sn.length >= 3 && `${nd.vector || ''} ${nd.assets || ''}`.includes(sn.slice(0, 4))))
        .map(nd => nd.name)
    ].join('\n');

    for (const [k, nd] of Object.entries(db.nodes)) {
      if (isOwnedHomeBaseNode(db, k, k, nd.vector, nd.status)) {
        delete db.nodes[k];
        continue;
      }
      if (/候选区$/.test(k)) {
        const regTail = k.includes('·') ? k.split('·').pop() : k;
        const regStem = regTail
          .replace(/(?:工业|大型|外围|私产|海岛|火山|附岛|选址|候选区)+$/g, '')
          .replace(/[东西南北中]+(?:缘|端|侧|部|岸)?$/g, '')
          .trim();
        if (regStem.length >= 4 && allOwnedTextBlob.includes(regStem)) {
          delete db.nodes[k];
          continue;
        }
      }
      if (db._postOutbreakFloor >= 0 && nd.era === 'pre' && (nd.updatedFloor || 0) < db._postOutbreakFloor) {
        if ((nd.updatedFloor || 0) < db._postOutbreakFloor - 10) {
          delete db.nodes[k];
          continue;
        }
        const hayPre = `${k} ${nd.vector || ''} ${nd.status || ''} ${nd.assets || ''}`;
        const expAnchorPre = parseNodeTransportDimensions(nd).explicitAnchor || '';
        const preAnchors = detectStrategicAnchorSettlements(db);
        const expCleanPre = expAnchorPre ? (extractCanonicalSettlementStem(expAnchorPre.replace(/^[A-Za-z0-9.]+\s*/, '').trim()) || expAnchorPre) : '';
        const boundToOwnedAnchor = Boolean(expCleanPre) && preAnchors.some(a => a.stem === expCleanPre || (a.stem.length >= 2 && expCleanPre.startsWith(a.stem)) || (expCleanPre.length >= 2 && a.stem.includes(expCleanPre)));
        const isTransientPre = !boundToOwnedAnchor || CANDIDATE_ONLY_NODE_RE.test(hayPre) || TRANS_OCEANIC_FAR_NODE_RE.test(hayPre) || (TRANSITIONAL_FOOTHOLD_NOUN_RE.test(k) && !/(?:机场|港口?|码头|渡口|市|镇|城|岛|半岛|港湾|海湾|海峡|都会|口岸|谷地|铁路|车站|编组站|水电站|大坝|隘口|腹地|飞地|河谷|海岸|林区|牧场)/.test(k));
        if (isTransientPre) {
          delete db.nodes[k];
          continue;
        }
      }
      const age = latestFl - (nd.updatedFloor || 0);
      if (age >= 12) {
        if (/前沿/.test(k) && k.length >= 4 && Object.keys(db.nodes).some(ok => ok !== k && ok.startsWith(k.slice(0, 2)) && (db.nodes[ok].updatedFloor || 0) > (nd.updatedFloor || 0))) {
          delete db.nodes[k];
          continue;
        }
        if (/并编意向备忘录/.test(nd.status || '') && Object.values(db.teams_mil).some(m => (m.updatedFloor || 0) > (nd.updatedFloor || 0) + 8 && /(?:特遣|防卫营|步兵)/.test(m.name))) {
          nd.status = '驻军与物资已完成整编撤离·旧营转空置外围节点';
        } else if (/(?:今日|今晨|今晚|明晚|下周|明晨\d{1,2}:\d{2}|明日|明早)/.test(nd.status || '')) {
          nd.status = String(nd.status || '')
            .replace(/今日/g, '前期')
            .replace(/，?(?:明晨|明晚)\d{1,2}:\d{2}[^。；|｜]*/g, '（前期推进完毕）')
            .replace(/(?:明晚|明日|明早|下周)(?=[^。；|｜]{0,6})/g, '前期计划');
        }
      }
    }
    // 4B. Universal same-anchor duplicate NODE consolidation (merges variants sharing identical anchor & lead place stem)
    {
      const nodeSplitRe = new RegExp(`${CONJUNCTION_AND_RE.source}|[、/／]`);
      const nodeLeadKey = (name) => {
        let s = canonicalNodeName(name || '');
        if (s.includes('·')) s = s.split('·').pop().trim();
        const head = s.split(nodeSplitRe)[0].trim();
        let core = head.replace(/(?:商业中心|核心商贸|商贸镇|水上飞机基地|水上飞机码头|水上飞机港|渡轮枢纽码头|渡轮总站|渡轮码头|滚装渡口镇|滚装渡口|深水纸浆码头|深水纸浆|深水工业码头|游艇锚地|游艇坞|游艇港|渔港|商业码头|滨海码头|码头|渡口|北口|南口|东口|西口|北翼|南翼|东翼|西翼|北坡|南坡|西坡|东坡|北麓|南麓|外湾|内港|外海航道|外海|航道|东点灯塔|灯塔|灯标|农牧村落|农牧谷地|农牧带|农庄带|果园带|林区镇|林木重镇|林木谷地|林谷|林地|林带|省立公园|国家海洋公园|主街|商业街|市中心|中心|门户|小镇|老城区|牧场|高地|礁滩|礁崖|礁群|海岸哨|旧坞|旧址|北端|南端|东端|西端|东段|西段|南段|北段|中段)+$/g, '').trim();
        if (/^[\u4e00-\u9fa5]{3,}[A-Za-z]{1,4}$/.test(core)) {
          core = core.replace(/[A-Za-z]{1,4}$/, '').trim();
        }
        if (core.length >= 3 && !/(?:机场|基地|港湾|[东西南北]岸)$/.test(core)) {
          core = core.replace(/[镇港]$/, '');
        }
        return core;
      };
      const knownAnchors = detectStrategicAnchorSettlements(db);
      const resolveAnchorGroup = (rawExp) => {
        if (!rawExp) return '';
        const expNoAscii = rawExp.replace(/^[A-Za-z0-9.]+\s*/, '').trim();
        const expClean = extractCanonicalSettlementStem(expNoAscii || rawExp) || expNoAscii || rawExp;
        const expCore = extractSettlementPlaceCore(expNoAscii || rawExp) || expClean;
        const parent = knownAnchors.find(a =>
          a.stem === expClean ||
          (a.stem.length >= 2 && expClean.startsWith(a.stem)) ||
          (expClean.length >= 3 && a.stem.includes(expClean)) ||
          (a.placeCore && expCore && a.placeCore === expCore)
        );
        return parent ? parent.stem : expClean;
      };
      const nodeNumId = (nd) => {
        const m = String(nd?.id || '').match(/\d+/);
        return m ? Number(m[0]) : Infinity;
      };
      const nodeEntries = Object.entries(db.nodes || {})
        .sort((a, b) => (nodeNumId(a[1]) - nodeNumId(b[1])) || ((a[1]?.updatedFloor || 0) - (b[1]?.updatedFloor || 0)));
      const seenBySig = new Map();
      for (const [k, nd] of nodeEntries) {
        if (!nd || !db.nodes[k]) continue;
        const expAnchor = parseNodeTransportDimensions(nd).explicitAnchor || '';
        const anchorStem = resolveAnchorGroup(expAnchor);
        const lead = nodeLeadKey(nd.name || k);
        if (!lead || (anchorStem ? lead.length < 2 : lead.length < 3)) continue;
        const sig = `${anchorStem}::${lead}`;
        if (!seenBySig.has(sig)) {
          seenBySig.set(sig, k);
        } else {
          const keepK = seenBySig.get(sig);
          const keepNd = db.nodes[keepK];
          if (!keepNd || keepK === k) continue;
          if ((nd.updatedFloor || 0) > (keepNd.updatedFloor || 0)) {
            keepNd.status = mergeField(keepNd.status, nd.status);
            keepNd.threat = mergeField(keepNd.threat, nd.threat);
            keepNd.assets = mergeField(keepNd.assets, nd.assets);
            if (nd.vector && nd.vector.length >= (keepNd.vector || '').length) keepNd.vector = nd.vector;
            keepNd.updatedFloor = nd.updatedFloor || keepNd.updatedFloor;
            keepNd.updatedDate = nd.updatedDate || keepNd.updatedDate;
          } else if ((nd.updatedFloor || 0) === (keepNd.updatedFloor || 0)) {
            keepNd.status = mergeField(keepNd.status, nd.status);
            keepNd.threat = mergeField(keepNd.threat, nd.threat);
            keepNd.assets = mergeField(keepNd.assets, nd.assets);
            keepNd.vector = mergeField(keepNd.vector, nd.vector);
          }
          delete db.nodes[k];
        }
      }
    }
    // 5. Self-heal any shifted 10-column TEAM_CIV / TEAM_MIL records & normalize EQUIP categories
    for (const tc of Object.values(db.teams_civ || {})) {
      if (tc.state && tc.state.includes('｜')) {
        const segs = tc.state.split('｜').map(s => s.trim()).filter(Boolean);
        const tailState = segs[segs.length - 1];
        if (segs.length >= 2 && tailState.length <= 36) {
          const kitStr = segs.slice(0, -1).join('；');
          if (kitStr && !String(tc.duty || '').includes(kitStr)) {
            tc.duty = tc.duty ? `${tc.duty}（配属：${kitStr}）` : `配属：${kitStr}`;
          }
          tc.state = tailState;
        }
      }
    }
    for (const tm of Object.values(db.teams_mil || {})) {
      if (tm.readiness && tm.readiness.includes('｜')) {
        const segs = tm.readiness.split('｜').map(s => s.trim()).filter(Boolean);
        const tailReady = segs[segs.length - 1];
        if (segs.length >= 2 && tailReady.length <= 36) {
          const actualGear = segs.slice(0, -1).join('；');
          if (!tm.duty && tm.gear && tm.gear !== actualGear) {
            tm.duty = tm.gear;
          }
          tm.gear = actualGear;
          tm.readiness = tailReady;
        }
      }
    }
    for (const ec of Object.values(db.equips_civ || {})) {
      ec.category = normalizeCivEquipCategory(ec.category, `${ec.model || ''} ${ec.spec || ''}`);
    }
    for (const em of Object.values(db.equips_mil || {})) {
      em.category = normalizeMilEquipCategory(em.category, em.model || '', em.loadout || '');
    }

    if (db.ai_core) {
      db.ai_core = sanitizeAiCoreRecord({}, db.ai_core);
    } else if (db._hasStarkTech) {
      const inferredAi = extractCustomAiFromBuiltHardware(db);
      if (inferredAi) db.ai_core = sanitizeAiCoreRecord({}, inferredAi);
    }
    runLocalDeterministicGatekeeper(db, '', null, { mutationsOnly: true });
    ensureAllEntityIds(db);
    db.version = DB_VERSION;
    return db;
  }

  function cloneDbDeep(db) {
    return JSON.parse(JSON.stringify(db));
  }


  function formatPlayerIdentityLock(db) {
    const pl = db && db.player_ledger;
    if (!pl || !pl.originName) return '';
    let ageStr = '';
    if (pl.originAge > 0) {
      let curAge = pl.originAge;
      if (db.firstUtc !== null && db.currentUtc !== null && db.currentUtc >= db.firstUtc) {
        const elapsedY = Math.floor((db.currentUtc - db.firstUtc) / (365.2425 * 86400000));
        if (elapsedY >= 0 && elapsedY <= 25) curAge = pl.originAge + elapsedY;
      }
      ageStr = `${curAge}岁`;
    }
    const ga = [pl.originGender, ageStr].filter(Boolean).join('·');
    return [pl.originName, ga, pl.title, pl.home].filter(Boolean).join('｜');
  }

  function extractPlayerLedgerFromFloor(db, mesText, floor) {
    if (!db || !mesText) return;
    if (!db.player_ledger || typeof db.player_ledger !== 'object') {
      db.player_ledger = { originName: '', originGender: '', originAge: 0, title: '', home: '', combatTier: '', netWorth: '', keyReserves: '', systemStatus: '', updatedFloor: -1 };
    }
    const selfBlockM = String(mesText).match(/<details\b[^>]*apoc-self[^>]*>([\s\S]*?)<\/details>/i);
    if (!selfBlockM) return;
    const body = selfBlockM[1];

    const idM = body.match(/\*\*身份与落脚\*\*[：:]\s*([^\n]+)/);
    if (idM && idM[1].trim()) {
      const segs = idM[1].replace(/\*\*/g, '').trim().split(/[｜|]/).map(s => s.trim()).filter(Boolean);
      const rawName = (segs[0] || '').replace(/[（(][^）)]*[）)]/g, '').trim();
      const rawGa = segs[1] || '';
      if (!db.player_ledger.originName && rawName && rawName.length >= 2 && !/^[a-z0-9_]{1,8}$/i.test(rawName)) {
        db.player_ledger.originName = rawName;
        const gM = rawGa.match(/([男女])/);
        const aM = rawGa.match(/(\d{1,2})\s*岁/);
        if (gM) db.player_ledger.originGender = gM[1];
        if (aM) db.player_ledger.originAge = Number(aM[1]);
      }
      if (segs[2]) db.player_ledger.title = sliceAtBoundary(segs[2], 42, 16);
      if (segs[3]) db.player_ledger.home = sliceAtBoundary(segs.slice(3).join('｜'), 56, 20);
      db.player_ledger.updatedFloor = floor;
    }

    const tierM = body.match(/\*\*战力与体系\*\*[：:]\s*([^\n]+)/);
    if (tierM && tierM[1].trim()) {
      const cleanTierLine = tierM[1].replace(/\*\*/g, '').trim();
      db.player_ledger.combatTier = sliceAtBoundary(cleanTierLine, 260, 180);
      if (SUPERPOWER_OR_BLOODLINE_RE.test(cleanTierLine) && !/(?:无超凡|纯凡人|无异能|无血脉)/.test(cleanTierLine)) db._hasSuperpowerOrBloodline = true;
      if (AI_CAPABLE_TECH_RE.test(cleanTierLine)) db._hasStarkTech = true;
      db.player_ledger.updatedFloor = floor;
    }

    const sysM = body.match(/\*\*个人能力与系统\*\*[：:]\s*([\s\S]*?)(?=\n\s*-\s*\*\*|$)/);
    if (sysM && sysM[1].trim()) {
      const sysTxt = sysM[1].replace(/\s+/g, ' ').trim();
      if (STORAGE_SPACE_RE.test(sysTxt)) db._hasStorageSpace = true;
      if (SUPERPOWER_OR_BLOODLINE_RE.test(sysTxt) && !/(?:无超凡|纯凡人|无异能|无血脉)/.test(sysTxt)) db._hasSuperpowerOrBloodline = true;
      if (AI_CAPABLE_TECH_RE.test(sysTxt)) db._hasStarkTech = true;
      if (/(?:每日打卡系统|每日签到系统)/.test(sysTxt)) {
        db._hasDailyCheckIn = true;
        db._hasAnySystem = true;
      }
      const spaceReserveM = sysTxt.match(/(?:储物空间|随身空间)[［\[]([^］\]]{8,})[］\]]/);
      if (spaceReserveM) {
        db.player_ledger.keyReserves = sliceAtBoundary(spaceReserveM[1].replace(/\*\*/g, '').trim(), 420, 260);
      }
      const chkStatusM = sysTxt.match(/(?:每日打卡系统|每日签到系统|系统)[［\[]([^］\]]{4,})[］\]]/);
      if (chkStatusM) {
        db.player_ledger.systemStatus = sliceAtBoundary(chkStatusM[1].replace(/\*\*/g, '').trim(), 200, 120);
      }
      db.player_ledger.updatedFloor = floor;
    }

    const worthM = body.match(/\*\*账面净值与贴身携行\*\*[：:]\s*([^\n]+)/);
    if (worthM && worthM[1].trim()) {
      const wRaw = worthM[1].replace(/\*\*/g, '').trim();
      let wTxt = wRaw;
      if (wTxt.length > 420) {
        const sliced = wTxt.slice(0, 420);
        const lastSep = Math.max(sliced.lastIndexOf('；'), sliced.lastIndexOf('｜'), sliced.lastIndexOf('，'), sliced.lastIndexOf('）'));
        wTxt = lastSep >= 240 ? sliced.slice(0, lastSep + (sliced[lastSep] === '）' ? 1 : 0)) : sliced;
      }
      db.player_ledger.netWorth = wTxt;
      if (!db.player_ledger.keyReserves && wTxt.length > 30) {
        db.player_ledger.keyReserves = wTxt;
      }
      db.player_ledger.updatedFloor = floor;
    }
  }

  function convertRelativeTimeWordsUsingAnchor(text, recordDateStr, currentUtc) {
    if (!text || !recordDateStr || currentUtc === null) return text;
    const dm = String(recordDateStr).match(/^(20\d{2})\.(\d{2})\.(\d{2})$/);
    if (!dm) return text;
    const recUtc = Date.UTC(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]));
    if (currentUtc <= recUtc) return text; // Same day: "明早/明晚" is still valid!
    const nextDayStr = formatUtcDateDot(recUtc + 86400000).slice(5); // MM.DD
    const plus2Str = formatUtcDateDot(recUtc + 2 * 86400000).slice(5);
    const plus3Str = formatUtcDateDot(recUtc + 3 * 86400000).slice(5);
    const prevDayStr = formatUtcDateDot(recUtc - 86400000).slice(5); // MM.DD
    const sameDayStr = recordDateStr.slice(5); // MM.DD
    let out = String(text)
      .replace(/明早|明晨|次晨/g, `${nextDayStr}早间`)
      .replace(/明午/g, `${nextDayStr}午间`)
      .replace(/明晚|明夜/g, `${nextDayStr}晚间`)
      .replace(/明日|明天|次日|翌日/g, `${nextDayStr}`)
      .replace(/大后天/g, `${plus3Str}`)
      .replace(/后天/g, `${plus2Str}`)
      .replace(/今早|今晨/g, `${sameDayStr}早间`)
      .replace(/今午/g, `${sameDayStr}午间`)
      .replace(/今晚|今夜/g, `${sameDayStr}晚间`)
      .replace(/今日|今天/g, `${sameDayStr}`)
      .replace(/昨晚|昨夜/g, `${prevDayStr}晚间`)
      .replace(/昨日|昨天/g, `${prevDayStr}`);
    if ((currentUtc - recUtc) >= 7 * 86400000) {
      out = out
        .replace(/下周/g, `${sameDayStr}次周`)
        .replace(/本周/g, `${sameDayStr}当周`);
    }
    return out;
  }

  function scanRawDbRange(rawDb, chatArr, startIdx, auditPatchesMap = null) {
    if (!Array.isArray(chatArr)) return rawDb;
    const hasPatches = Boolean(auditPatchesMap && typeof auditPatchesMap === 'object');
    const applyFloorPatch = (fl) => {
      rawDb._lastScannedPatchIdx = Math.max(rawDb._lastScannedPatchIdx ?? -1, fl);
      if (!hasPatches || !auditPatchesMap[String(fl)]) return;
      const pEntry = auditPatchesMap[String(fl)];
      const pOps = Array.isArray(pEntry) ? pEntry : (Array.isArray(pEntry?.ops) ? pEntry.ops : []);
      if (pOps.length) {
        const inlineOps = pOps.filter(o => o && o.phase !== 'post_finalize');
        const postOps = pOps.filter(o => o && o.phase === 'post_finalize');
        const res = inlineOps.length ? applyVerifiedAuditOps(rawDb, inlineOps, fl, MAX_AUDIT_DESTRUCTIVE) : { unappliedOps: [] };
        const deferred = [...postOps, ...(res.unappliedOps || [])];
        if (deferred.length) {
          if (!Array.isArray(rawDb._deferredAuditOps)) rawDb._deferredAuditOps = [];
          for (const op of deferred) rawDb._deferredAuditOps.push({ fl, op });
        }
      }
    };
    for (let i = Math.max(0, startIdx); i < chatArr.length; i++) {
      const msg = chatArr[i];
      if (!msg) continue;
      if (msg.is_user) {
        if (i >= 1 && i <= 2) {
          const uMes = msg.mes || '';
          if (AI_CAPABLE_TECH_RE.test(uMes)) rawDb._hasStarkTech = true;
          if (SUPERPOWER_OR_BLOODLINE_RE.test(uMes) && !/(?:无超凡|纯凡人|无异能且无血脉)/.test(uMes)) {
            rawDb._hasSuperpowerOrBloodline = true;
          }
          if (/(?:每日打卡系统|每日签到系统)/.test(uMes)) {
            rawDb._hasDailyCheckIn = true;
            rawDb._hasAnySystem = true;
          }
          if (/(?:［\s*系统|\[\s*系统|系统［|系统\s*\[|商城系统|成就系统|里程碑系统|红警.*系统|基地车系统|科研.*系统|蓝图.*系统|返利系统|词条.*系统|领主.*系统|招募系统|盲盒系统|抽奖系统)/.test(uMes)) {
            rawDb._hasAnySystem = true;
          }
          if (STORAGE_SPACE_RE.test(uMes)) {
            rawDb._hasStorageSpace = true;
          }
          if (!rawDb.firstDate) {
            const startDm = uMes.match(/开局时间锚点[：:]\s*(20\d{2})[.年/-](\d{1,2})[.月/-](\d{1,2})/);
            if (startDm) {
              const sy = Number(startDm[1]), sm = Number(startDm[2]), sd = Number(startDm[3]);
              rawDb.firstUtc = Date.UTC(sy, sm - 1, sd);
              rawDb.firstDate = `${sy}.${String(sm).padStart(2, '0')}.${String(sd).padStart(2, '0')}`;
            }
          }
          if (!rawDb.player_ledger.originName) {
            const proSecM = uMes.match(/【主角(?:（你）|\(你\))?】([\s\S]{0,360}?)(?=\n【|$)/);
            if (proSecM) {
              for (const ln of proSecM[1].split(/\r?\n/).map(s => s.trim()).filter(Boolean)) {
                if (/^(?:地点|种族|国籍|身份|资源|初始|背景|外貌|性格|备注)[：:]/.test(ln)) continue;
                const mA = ln.match(/^(?:姓名[：:]\s*)?([\u4e00-\u9fa5A-Za-z·]{2,16})[，,、|\s｜]+(?:([男女])[·,，\s]*)?(\d{1,2})\s*岁(?:[，,、|\s｜]*([男女]))?/);
                if (mA) {
                  rawDb.player_ledger.originName = mA[1].trim();
                  rawDb.player_ledger.originGender = mA[2] || mA[4] || '';
                  rawDb.player_ledger.originAge = Number(mA[3]);
                  break;
                }
                const mName = ln.match(/^姓名[：:]\s*([\u4e00-\u9fa5A-Za-z·]{2,16})/);
                if (mName) rawDb.player_ledger.originName = mName[1].trim();
              }
            }
          }
        }
        applyFloorPatch(i);
        continue;
      }
      if (i === 0 || FLOOR_ZERO_OPENER_RE.test(msg.mes || '')) {
        continue;
      }
      if (isIncompleteTruncatedAiFloor(msg.mes || '')) {
        applyFloorPatch(i);
        continue;
      }
      scanLegacyFloor(rawDb, msg.mes || '', i);
      extractPlayerLedgerFromFloor(rawDb, msg.mes || '', i);
      rawDb.lastFloor = i;
      applyFloorPatch(i);
    }
    return rawDb;
  }

  function replayPersistedAuditPatches(db, auditPatchesMap, maxFloor = Infinity, minFloorExclusive = -Infinity) {
    if (!db || !auditPatchesMap || typeof auditPatchesMap !== 'object') return db;
    const floors = Object.keys(auditPatchesMap)
      .map(k => Number(k))
      .filter(n => !isNaN(n) && n > minFloorExclusive && n <= maxFloor)
      .sort((a, b) => a - b);
    for (const fl of floors) {
      const entry = auditPatchesMap[String(fl)];
      const ops = Array.isArray(entry) ? entry : (Array.isArray(entry?.ops) ? entry.ops : []);
      if (ops.length) applyVerifiedAuditOps(db, ops, fl, MAX_AUDIT_DESTRUCTIVE);
    }
    ensureAllEntityIds(db);
    return db;
  }

  function replayDeferredPostFinalizeOps(finalized) {
    if (!finalized || !Array.isArray(finalized._deferredAuditOps) || !finalized._deferredAuditOps.length) return;
    const byFl = new Map();
    for (const item of finalized._deferredAuditOps) {
      if (!item || !item.op) continue;
      if (!byFl.has(item.fl)) byFl.set(item.fl, []);
      byFl.get(item.fl).push(item.op);
    }
    for (const fl of [...byFl.keys()].sort((a, b) => a - b)) {
      applyVerifiedAuditOps(finalized, byFl.get(fl), fl, MAX_AUDIT_DESTRUCTIVE);
    }
    delete finalized._deferredAuditOps;
    ensureAllEntityIds(finalized);
  }

  function rebuildDbFromChat(chatArr, externalAuditPatches = null) {
    const hasHeaderObj = Array.isArray(chatArr) && chatArr[0] && typeof chatArr[0] === 'object' && chatArr[0].chat_metadata && chatArr[0].mes === undefined;
    const metaPatches = externalAuditPatches || (hasHeaderObj && chatArr[0].chat_metadata.apoc_audit_patches) || (Array.isArray(chatArr) && chatArr[0]?.chat_metadata?.apoc_audit_patches) || null;
    const normChat = hasHeaderObj ? chatArr.slice(1) : chatArr;
    const rawDb = scanRawDbRange(createEmptyDb(), normChat, 0, metaPatches);
    const finalized = finalizeDbAfterScan(rawDb);
    replayDeferredPostFinalizeOps(finalized);
    if (metaPatches) {
      const maxFl = Array.isArray(normChat) ? normChat.length - 1 : Infinity;
      const scannedFloor = rawDb._lastScannedPatchIdx ?? rawDb.lastFloor ?? 0;
      if (maxFl > scannedFloor) replayPersistedAuditPatches(finalized, metaPatches, maxFl, scannedFloor);
    }
    return finalized;
  }

  // =========================================================================
  // Multi-Card Action Expansion ("1 3 4" / "2, 6") + L1/L2 Hybrid Retrieval
  // =========================================================================
  function parseActionCardSelection(userText, prevAiMes, db = null) {
    const t = String(userText || '').trim();
    if (!t || !prevAiMes) return { resolvedQuery: t, expandedCardsOnly: '', selectedNums: [] };
    const headCheck = t.match(/^(?:选|选择|执行)?\s*([1-9])(?=$|[\s,，、/+]|[（(\[【.。!！:：])/);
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
      const numM = rest.match(/^([1-9])(?=$|[\s,，、/+]|[（(\[【.。!！:：])/);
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
    const cardTextsByNum = {};
    for (const n of nums) {
      const reCard = new RegExp('```' + n + '\\s*([\\s\\S]*?)```');
      const found = String(prevAiMes).match(reCard);
      if (found && found[1].trim()) {
        cardTextsByNum[n] = found[1].trim();
        expanded.push(`[执行行动${n}] ${cardTextsByNum[n]}`);
      }
    }
    if (!expanded.length) {
      const hasFencedCards = /```[1-9]\b/.test(String(prevAiMes));
      return {
        resolvedQuery: t,
        expandedCardsOnly: '',
        selectedNums: [],
        soloDegraded56: hasFencedCards && nums.some(n => n === '5' || n === '6')
      };
    }
    const expandedCardsOnly = expanded.join(' ');
    const extraParts = [...inlineNotes, tailRest].filter(Boolean).join(' ').trim();

    const picked56 = nums.filter(n => (n === '5' || n === '6') && cardTextsByNum[n]);
    const INTERPERSONAL_INTIMATE_CUE_RE = /(?:共浴|同浴|鸳鸯浴|同床|同眠|侍寝|侍奉|拥入怀|揽入怀|热吻|亲吻|拥吻|舌吻|深吻|爱抚|抚摸|揉捏|褪衣|解扣|缠绵|温存|春宵|欢爱|交欢|做爱|性爱|调情|挑逗|亲密互动|亲密接触|(?:邀|留(?![在守驻意])|陪|喊|叫)[\u4e00-\u9fa5·]{1,8}(?:共浴|同浴|对酌|小酌|微醺|留宿|过夜|缠绵|温存|共度|泡澡|泡温泉)|(?:与|和)[\u4e00-\u9fa5·]{1,6}(?![里中下间后声风浪海夜])(?:独处(?!放松)|共浴|同浴|对酌|留宿|过夜|缠绵|温存)|(?:夜宵|小酌).*(?:私密|微醺|拉近))/;
    const SOLO_OR_SCOUT_CUE_RE = /(?:独享|独自|独处|孤身|只身|单人|独自一人|送自己|自己去|无人打扰|卸去舟车倦意|彻底放松|放松一晚|换换脑子|寻访新(?:的)?(?:社交|幸存者|同伴)?契机|结识[^，。；\n]{0,14}新(?:面孔|朋友|人脉|同伴))/;
    const adultFemaleNpcs = db && db.npcs
      ? Object.values(db.npcs).filter(n => !n.archived && !isMinorNpc(n) && /^女/.test(n.genderAge || '') && n.name && n.name.length >= 2)
      : [];
    const minorNpcNames = db && db.npcs
      ? Object.values(db.npcs).filter(n => !n.archived && isMinorNpc(n) && n.name && n.name.length >= 2).map(n => n.name)
      : [];
    const givenCount = new Map();
    for (const n of Object.values(db?.npcs || {})) {
      if (!n || n.archived || !n.name) continue;
      const g = n.name.includes('·') ? n.name.split('·')[0] : (n.name.length === 3 && /^[\u4e00-\u9fa5]{3}$/.test(n.name) ? n.name.slice(1) : '');
      if (g.length >= 2) givenCount.set(g, (givenCount.get(g) || 0) + 1);
    }
    const knownNpcTokens = [];
    for (const n of adultFemaleNpcs) {
      knownNpcTokens.push(n.name);
      const g = n.name.includes('·') ? n.name.split('·')[0] : (n.name.length === 3 && /^[\u4e00-\u9fa5]{3}$/.test(n.name) ? n.name.slice(1) : '');
      if (g.length >= 2 && (givenCount.get(g) || 0) === 1) knownNpcTokens.push(g);
    }
    const isSoloCard = (txt) => {
      const mentionsAdultFemale = knownNpcTokens.some(tok => txt.includes(tok));
      const mentionsMinor = minorNpcNames.some(nm => txt.includes(nm));
      if (mentionsMinor && !mentionsAdultFemale) return true;
      if (INTERPERSONAL_INTIMATE_CUE_RE.test(txt)) return false;
      if (mentionsAdultFemale) return false;
      return SOLO_OR_SCOUT_CUE_RE.test(txt) || !detectNsfwIntent(txt);
    };
    const otherCardsNsfw = nums
      .filter(n => n !== '5' && n !== '6' && cardTextsByNum[n])
      .some(n => detectNsfwIntent(cardTextsByNum[n]));
    const soloDegraded56 = picked56.length > 0 && picked56.every(n => isSoloCard(cardTextsByNum[n])) && !detectNsfwIntent(extraParts) && !otherCardsNsfw;

    return {
      resolvedQuery: `${expandedCardsOnly}${extraParts ? ' 玩家补充要求：' + extraParts : ''}`.trim(),
      expandedCardsOnly,
      selectedNums: Object.keys(cardTextsByNum),
      soloDegraded56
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

  function isDormantPreOutbreakContact(n, db, activeTeamBlob = '') {
    if (db._postOutbreakFloor < 0 || (db.lastFloor || 0) < db._postOutbreakFloor + 12) return false;
    const rel = extractRelationNum(n.score);
    if (hasNsfwContent(n.nsfw)) return false;
    if (activeTeamBlob && n.name && activeTeamBlob.includes(n.name)) return false;
    if (
      rel < 55 &&
      (n.updatedFloor || 0) <= db._postOutbreakFloor + 15 &&
      /贵宾楼/.test(n.location || '') &&
      /(?:外聘|外部|经纪|贸易|特聘|访客|宾客|顾问)/.test(`${n.role || ''} ${n.org || ''} ${n.note || ''}`)
    ) {
      return true;
    }
    if (rel >= 45) return false;
    const ownedStems = extractOwnedBaseStems(db);
    const controlledStems = Object.values(db.nodes || {})
      .filter(nd => /已清空|受控|通车|盟友/.test(nd.status || ''))
      .map(nd => nd.name.slice(0, 4));
    const npcBlob = `${n.location || ''} ${n.org || ''} ${n.role || ''} ${n.note || ''}`;
    if (/(?:驻岛|抵岛|在岛|登岛|本岛|驻地|本部|主基地|在营|抵营|入堡|驻堡|在舰|驻舰|随队|随车|内城|主楼|归建)/.test(npcBlob)) return false;
    if ([...ownedStems, ...controlledStems].some(st => st.length >= 2 && npcBlob.includes(st))) return false;
    if ((n.updatedFloor || 0) < db._postOutbreakFloor - 2) return true;
    return (n.updatedFloor || 0) <= db._postOutbreakFloor + 15 && /(?:律所|律师|税务|地产|中介|经纪|银行|投行|基金|离岸|商业洽购|大客户|外聘)/.test(`${n.location || ''} ${n.role || ''}`);
  }

  // L1 Master Directory (Compact active roster + deterministic D-Day calendar lock + grouped dormant contacts)
  function buildL1Index(db) {
    if (isDbEmpty(db)) return '';
    const isPost = db._postOutbreakFloor >= 0;
    const out = ['[一、全局常驻总目录（L1 Macro Directory · 100%全量清册，严禁遗忘存在性、严禁篡改人物已锁定性别/年龄/人种或合并型号/团队）]'];

    if (db.currentDate) {
      const daysToD0 = db.currentUtc !== null ? Math.round((D0_UTC_MS - db.currentUtc) / 86400000) : null;
      const elapsedTag = (db.firstDate && db.elapsedCalendarDays)
        ? `｜自开局${db.firstDate}累计第${db.elapsedCalendarDays}个自然日`
        : '';
      const monthHint = db.currentUtc !== null ? `｜大小月实算:${getUtcMonthLengthHint(db.currentUtc)}` : '';
      const d0Clause = (daysToD0 !== null && daysToD0 > 0)
        ? `①距【2019.08.18全球总爆发D+0】剩${daysToD0}天(即${db.currentDDay})`
        : `当前标尺=${db.currentDDay}(基准D+0=2019.08.18)`;
      const breachClause = (db.daysToBreach !== null && db.daysToBreach > 0)
        ? `｜②距【2019.08.04高纬冻土钻探破土D-14】仅剩${db.daysToBreach}天(即D-Day减14天！前文【世界暗流】若曾把D-XXX直接写成距冻土破开/惊醒天数属多算14天，本轮必须纠偏按${db.daysToBreach}天推算，严禁混同！)`
        : (db.daysToBreach === 0 ? '｜②当日即为【2019.08.04高纬冻土钻探破土日(D-14)】' : '');
      const todayStatusTag = db._hasDailyCheckIn
        ? `｜今日(${db.currentDate})打卡状态：${db._todayCheckedIn ? '今日额度已结算(同日内禁重复打卡)' : '今日尚未打卡(同日未明令不抢抽，跨日须含今日一并批结)'}`
        : '';
      const checkInRule = db._hasDailyCheckIn
        ? `｜跨期打卡锁：同日未明令不抢抽；跨≥1自然日须按未打卡日数批结，正文1~2句过渡并独立插入单行 <div class="apoc-sys"><b>【系统通告】</b>...</div>（细则见模块H1，禁写进CoT或正文复抄清单）`
        : '';
      const wkTag = db.currentUtc !== null ? `(${formatUtcWeekday(db.currentUtc)})` : '';
      out.push(`• 精确历法与双倒计时硬锁(UTC校验)：上一轮=${db.currentDate}${wkTag}${elapsedTag}${monthHint}｜${d0Clause}${breachClause}${todayStatusTag}${checkInRule}`);
    }
    const idLockStr = formatPlayerIdentityLock(db);
    if (db.player_ledger && (idLockStr || db.player_ledger.combatTier || db.player_ledger.netWorth || db.player_ledger.keyReserves)) {
      const plParts = [];
      if (idLockStr) plParts.push(`固定身份=${idLockStr}(严禁改名或误用平台用户名)`);
      if (db.player_ledger.combatTier) plParts.push(`战力=${db.player_ledger.combatTier}`);
      if (db.player_ledger.netWorth) plParts.push(`净值/携行=${db.player_ledger.netWorth}`);
      if (db.player_ledger.keyReserves && db.player_ledger.keyReserves !== db.player_ledger.netWorth) {
        plParts.push(`空间/核心底账=${db.player_ledger.keyReserves}`);
      }
      out.push(`• 主角核心台账锁(严禁姓名年龄漂移、算术漂移或漏扣已动用底牌)：${plParts.join(' ｜ ')}`);
    }

    const activeTeamBlob = [
      ...Object.values(db.teams_civ).map(t => `${t.leader || ''} ${t.count || ''} ${t.duty || ''}`),
      ...Object.values(db.teams_mil).map(t => `${t.commander || ''} ${t.strength || ''}`)
    ].join(' ');

    const allActiveNpcs = Object.values(db.npcs).filter(n => !n.archived);
    if (allActiveNpcs.length) {
      const coreNpcs = [];
      const dormantNpcs = [];
      for (const n of allActiveNpcs) {
        if (isDormantPreOutbreakContact(n, db, activeTeamBlob)) dormantNpcs.push(n);
        else coreNpcs.push(n);
      }
      const items = coreNpcs.map(n => {
        const cleanRole = String(n.role || '').split(/[（(]/)[0].trim().slice(0, 11).replace(/[、，,/]+$/, '');
        const orgRoleRaw = `${n.org || ''} ${n.role || ''}`.replace(/对接外聘/g, '');
        const orgRoleNoParen = orgRoleRaw.replace(/[（(][^）)]*[）)]/g, '');
        const scoreClean = String(n.score || '').replace(/对接外聘/g, '').replace(/[（(][^）)]*(?:对接|配合|协同)[^）)]*[）)]/g, '');
        const orgRoleNoOrig = orgRoleRaw.replace(/[（(][^）)]*(?:原|前|曾任|对接|配合|协同)[^）)]*[）)]/g, '');
        const isExplicitExternal = /(?:特聘外部|外部顾问|外聘|外部法律|律所|律师事务所|会计师事务所|经纪行|中介|猎头公司)/.test(`${orgRoleNoOrig} ${scoreClean}`)
          && !/(?:正式转入|常设体系|内部常设|受雇全职|直属核心|入编|并入)/.test(`${orgRoleNoOrig} ${scoreClean}`);
        const isPartnerOrAlly = /(?:^|[\s·(（])(?:LP|盟友|友方|外部友方|军港|联队|独立机构|联合会)(?:$|[\s·)）])/.test(orgRoleRaw) && !/(?:直属|受雇|运营公司|麾下)/.test(orgRoleRaw);
        const orgTag = isExplicitExternal
          ? '外部顾问'
          : (!isPartnerOrAlly && /(?:受雇|直属|驻岛|常驻|驻地|驻营|驻堡|运营公司|麾下|家族办公室|先遣组|防务部|运维中心|常设体系|全系|总院|创伤医院|水电运行|银行总部|法律事务与调解部|海铁物流|海铁实体|航空防务|陆域防务|海上防务)/.test(`${orgRoleNoOrig} ${scoreClean}`) ? '直属骨干' : '');
        const rawLocPart = n.location ? n.location.split(/[（(]/)[0].replace(/^(?:加拿大|美国|中国)/, '').trim().slice(0, 12) : '';
        const cleanLoc = rawLocPart ? '@' + rawLocPart : '';
        const cleanScore = String(n.score || '').replace(/\([^)]*\)|（[^）]*）/g, '');
        const meta = [orgTag, n.genderAge, n.heritage, n.tier, cleanRole, cleanLoc, cleanScore].filter(Boolean).join('·');
        return `${n.id ? '[' + n.id + ']' : ''}${n.name}(${meta || '在册'})`;
      });
      out.push(`• 在册人物与职权分流名册(${coreNpcs.length}人·外部顾问仅管本行契约禁跨界包办，内部骨干由主角直管)：${items.join('；')}`);
      if (dormantNpcs.length) {
        out.push(`• 灾前旧识/暂未通联备查(${dormantNpcs.length}人)：` + dormantNpcs.map(n => `${n.id ? '[' + n.id + ']' : ''}${n.name}[${String(n.role || '旧识').split(/[（(]/)[0].slice(0, 12)}]`).join('、'));
      }
    }

    ensureAllEntityIds(db);
    const idTag = r => (r && r.id) ? `[${r.id}]` : '';

    const tCiv = Object.values(db.teams_civ);
    if (tCiv.length) {
      out.push(`• 民事团队(${tCiv.length}支·更新/改编请带[#ID])：` + tCiv.map(t => `${idTag(t)}${t.name}[${t.leader || '-'}·${String(t.count || '-').split(/[（(]/)[0].trim()}·${String(t.state || '在岗').split(/[（(]/)[0].trim()}]`).join('；'));
    }

    const tMil = Object.values(db.teams_mil);
    if (tMil.length) {
      out.push(`• 武装团队(${tMil.length}支·更新/改编请带[#ID])：` + tMil.map(t => `${idTag(t)}${t.name}[${t.commander || '-'}·${String(t.strength || '-').split(/[（(]/)[0].trim()}·${t.deployment || '待命'}]`).join('；'));
    }

    const eCiv = Object.values(db.equips_civ);
    if (eCiv.length) {
      const rankedCiv = [...eCiv].sort((a, b) => scoreEquipImportance(b, false) - scoreEquipImportance(a, false));
      const L1_CIV_CAP = 26;
      if (rankedCiv.length <= L1_CIV_CAP) {
        out.push(`• 民用设备(${eCiv.length}项·变更/民改军请带[#ID])：` + rankedCiv.map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}`).join('；'));
      } else {
        const shownCiv = rankedCiv.slice(0, L1_CIV_CAP).map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}`).join('；');
        const foldedCiv = rankedCiv.slice(L1_CIV_CAP);
        const nVeh = foldedCiv.filter(e => /载具|交通/.test(e.category || '')).length;
        const nInd = foldedCiv.filter(e => /母机|产线|工业/.test(e.category || '')).length;
        const nMed = foldedCiv.length - nVeh - nInd;
        out.push(`• 民用设备(共${eCiv.length}项·主力前${L1_CIV_CAP}项·变更请带[#ID])：${shownCiv}；［另有空间/库房储备设备与专业工具 ${foldedCiv.length} 项（工业产线${nInd}/科研医疗民生${nMed}/载具${nVeh}），完整规格由L2按需自动调出］`);
      }
    }

    const eMil = Object.values(db.equips_mil);
    if (eMil.length) {
      const rankedMil = [...eMil].sort((a, b) => scoreEquipImportance(b, true) - scoreEquipImportance(a, true));
      const L1_MIL_CAP = 28;
      if (rankedMil.length <= L1_MIL_CAP) {
        out.push(`• 军用设备(${eMil.length}项·变更/增减请带[#ID])：` + rankedMil.map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}${e.originCiv ? '[民改军]' : ''}`).join('；'));
      } else {
        const shownMil = rankedMil.slice(0, L1_MIL_CAP).map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}${e.originCiv ? '[民改军]' : ''}`).join('；');
        out.push(`• 军用设备(共${eMil.length}项·主力前${L1_MIL_CAP}项·变更请带[#ID])：${shownMil}；［另有库存单兵军械与战术配件储备 ${rankedMil.length - L1_MIL_CAP} 项，完整型号由L2按需自动调出］`);
      }
    }

    const sites = Object.values(db.sites);
    if (sites.length) {
      const builtSites = sites.filter(s => s.stage === 'built');
      const builtBySite = new Map();
      for (const s of builtSites) {
        const sn = s.siteName || '未名据点';
        if (!builtBySite.has(sn)) builtBySite.set(sn, []);
        builtBySite.get(sn).push(`${idTag(s)}${s.zoneName}`);
      }
      const builtZones = [...builtBySite.entries()].map(([sn, zs]) => `${sn}::${zs.join('/')}`);
      const wipZones = sites.filter(s => s.stage === 'wip').map(s => {
        const pctTag = (s.pct !== null && s.pct !== undefined) ? `${s.pct}%` : '进行中';
        const winTag = s.targetWindow ? `·${s.targetWindow}` : '';
        return `${idTag(s)}${s.zoneName}[${pctTag}${winTag}]`;
      });
      if (builtSites.length) out.push(`• 已落成空间(${builtSites.length}处)：${builtZones.join('；')}`);
      if (wipZones.length) out.push(`• 进行中队列(${wipZones.length}项·竣工核销请带[#ID]，未交付严禁提前写入已落成实景)：${wipZones.join('；')}`);
    }

    const nodes = Object.values(db.nodes || {});
    const radar = analyzeSettlementPerimeterRadar(db);
    if (radar.anchors.length) {
      const perAnchorL1Cap = radar.anchors.length >= 5 ? 5 : (radar.anchors.length >= 2 ? 8 : 14);
      for (const a of radar.anchors) {
        const bucket = radar.byAnchor.get(a.key);
        const linked = (bucket ? bucket.nodes : []).slice().sort((x, y) => {
          const rDiff = classifyNodePriority(x.node, isPost).rank - classifyNodePriority(y.node, isPost).rank;
          if (rDiff !== 0) return rDiff;
          const dx = isFinite(x.distanceKm) ? x.distanceKm : 99999;
          const dy = isFinite(y.distanceKm) ? y.distanceKm : 99999;
          if (Math.abs(dx - dy) >= 5) return dx - dy;
          return (y.node.updatedFloor || 0) - (x.node.updatedFloor || 0);
        });
        const stageTag = a.stage === 'built' ? '已落成核心聚集点' : `已锁定核心聚集点${a.pct ? '·进度' + a.pct + '%' : ''}`;
        if (linked.length) {
          const shownRing = linked.slice(0, perAnchorL1Cap);
          const formattedRing = shownRing.map(({ node: n, spatial }) => {
            const dimStr = spatial.dimLabels.slice(0, 2).join('/');
            return `${idTag(n)}${n.name}[${dimStr ? dimStr + '·' : ''}${String(spatial.cleanVector || '-').split(/[（(]/)[0].trim()}·${n.status || '已探明'}]`;
          }).join('；');
          const foldTail = linked.length > perAnchorL1Cap
            ? `；［该据点外围另有已探明市镇节点 ${linked.length - perAnchorL1Cap} 处，提及地名/方位时由L2按需自动调出，已探明区域严禁重复新建同名或细分NODE］`
            : '';
          out.push(`• 核心聚集点「${a.label}」(${stageTag})四周海陆空市镇棋盘(共${linked.length}处·近距主力${shownRing.length}处·更新请带[#ID])：${formattedRing}${foldTail}`);
        } else if (bucket?.coveredBy || bucket?.coveredReason) {
          out.push(`• 核心聚集点「${a.label}」(${stageTag})与邻近已测绘聚集点${bucket.coveredBy ? `「${bucket.coveredBy.label}」` : ''}共享周边海陆空市镇棋盘（无需重复新建周边NODE）`);
        } else {
          out.push(`• [待测绘] 核心聚集点「${a.label}」(${stageTag})周边海陆空棋盘待补齐：请于本轮 apoc-delta 依真实世界地理输出 4~6 条 UPSERT | NODE（vector 严格用 "@${a.stem}·[海路/陆路/铁道/空域] 距${a.stem}X公里·方位·耗时"），补齐四周海/水路、陆/铁道与空域邻近市镇与机场（禁测绘过渡工坊）`);
        }
      }
      if (radar.secondaryNodes.length) {
        const secSorted = radar.secondaryNodes.slice().sort((x, y) => classifyNodePriority(x.node, isPost).rank - classifyNodePriority(y.node, isPost).rank);
        const shownSec = secSorted.slice(0, 6);
        const secTail = secSorted.length > 6 ? `；［另有远域备查节点 ${secSorted.length - 6} 处由L2按需调出］` : '';
        out.push(`• 过渡期日常与远域备选节点(${secSorted.length}处)：` + shownSec.map(({ node: n, spatial }) => `${idTag(n)}${n.name}[${String(spatial.cleanVector || '-').split(/[（(]/)[0].trim()}·${n.status || '备查'}]`).join('；') + secTail);
      }
    } else if (nodes.length) {
      const sortedNodes = [...nodes].sort((a, b) => classifyNodePriority(a, isPost).rank - classifyNodePriority(b, isPost).rank);
      const shownFlat = sortedNodes.slice(0, 16);
      const flatTail = sortedNodes.length > 16 ? `；［另有外围节点 ${sortedNodes.length - 16} 处由L2按需调出］` : '';
      out.push(`• 已探明周边环境与外部节点(${nodes.length}处)：` + shownFlat.map(n => `${idTag(n)}${n.name}[${String(n.vector || '-').split(/[（(]/)[0].trim()}·${n.status || '已探明'}]`).join('；') + flatTail);
    }

    if (db.chronicle.length) {
      const recentChron = db.chronicle.slice(-8).map(c => `[${c.id} ${c.date}] ${sliceAtBoundary(c.summary, 64, 34)}`);
      out.push(`• 关键编年脉络(共${db.chronicle.length}条)：${recentChron.join(' ｜ ')}`);
    }
    if (Array.isArray(db.recent_undercurrents) && db.recent_undercurrents.length) {
      out.push(`• 未决世界暗流线索(近${db.recent_undercurrents.length}条·可按需自然收束或推进)：` + db.recent_undercurrents.map(u => `${u.date ? `[${u.date}]` : ''}${u.text}`).join(' ｜ '));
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

  const EPHEMERAL_LOOK_PROP_CLAUSE_RE = /^(?:手里(?:照旧|常|习惯性?)?|手[执持握捧端托提拎夹]|怀[抱揣]|嘴里?[含嚼衔叼]|嚼着?|随身(?:揣着?|携带|惯转|带着?|常备|备着?)|胸袋(?:习惯性?)?别着?|胸前挂着?|颈间(?:常年)?(?:松)?挂着?|腰间(?:挂|别|佩)着?|[左右]手(?:稳|轻|常)?[按握持执扶搭]|常年(?:手持|手执|佩戴着?一|带着?)|俯身将|正在(?:整理|核对|打理))/;
  const EPHEMERAL_LOOK_INLINE_TAIL_RE = /(?:胸袋(?:习惯性?)?别着?|胸前挂着?|颈间(?:常年)?(?:松)?挂着?|腰间(?:挂|别|佩)着?|嘴里?[含嚼衔叼]|手[执持握捧端托提拎]|怀抱|随身(?:揣着?|携带|惯转))[^，,；;。]*$/g;

  const COMPULSIVE_PROP_TIC_CLAUSE_RE = /^(?:(?:每日|每天)必(?:喝|嚼|含|抽|带)|(?:日常习惯|习惯(?:随手|站着|常|性)?|戒烟后习惯)(?:嚼|含|掏出|按|捧|拎|端|喝|一口闷|抽|转|把玩|别着|挂着))/;

  function stripCompulsivePropTicsForL2(text) {
    const raw = String(text || '').trim();
    if (!raw) return '';
    const tokens = raw.split(/([、，,；;]+)/);
    let removedAny = false;
    const kept = [];
    for (let i = 0; i < tokens.length; i += 2) {
      const clause = (tokens[i] || '').trim();
      const sep = tokens[i + 1] || '';
      if (!clause) continue;
      if (COMPULSIVE_PROP_TIC_CLAUSE_RE.test(clause)) {
        removedAny = true;
        continue;
      }
      kept.push({ clause, sep });
    }
    if (!removedAny) return raw;
    if (!kept.length) return raw;
    return kept.map((item, idx) => item.clause + (idx < kept.length - 1 ? (item.sep || '、') : '')).join('');
  }

  function stripEphemeralLookPropsForL2(lookStr) {
    const raw = String(lookStr || '').trim();
    if (!raw) return '';
    const clauses = raw.split(/[，,；;。]+/).map(s => s.trim()).filter(Boolean);
    const kept = [];
    for (let c of clauses) {
      if (EPHEMERAL_LOOK_PROP_CLAUSE_RE.test(c)) continue;
      c = c.replace(EPHEMERAL_LOOK_INLINE_TAIL_RE, '').replace(/[、，,\s]+$/, '').trim();
      if (c.length >= 2) kept.push(c);
    }
    return kept.length ? kept.join('，') : raw;
  }

  function getRecordAgeDays(dateStr, currentUtc) {
    if (!dateStr || currentUtc === null || currentUtc === undefined) return null;
    const dm = String(dateStr).trim().match(/^(20\d{2})[.年/-](\d{1,2})[.月/-](\d{1,2})/);
    if (!dm) return null;
    const recUtc = Date.UTC(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]));
    if (isNaN(recUtc)) return null;
    return Math.floor((currentUtc - recUtc) / 86400000);
  }

  function extractPureProseFromAiFloor(mesText) {
    let s = String(mesText || '');
    if (!s) return '';
    s = s.replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi, '');
    const hrIdx = s.search(/\n---\s*(?:\n|$)/);
    if (hrIdx >= 0) s = s.slice(0, hrIdx);
    s = s.replace(/<div\b[^>]*class=["'][^"']*\b(?:custom-)?apoc-[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, '');
    s = s.replace(/<[^>]+>/g, '').replace(/\*\*+/g, '');
    return s.trim();
  }

  function parseApocActCards(mesText) {
    const raw = String(mesText || '');
    if (!raw) return {};
    const actM = raw.match(/<div\b[^>]*class=["'][^"']*\b(?:custom-)?apoc-act\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    const scope = actM ? actM[1] : raw;
    const cards = {};
    const re = /```([1-6])\s*([\s\S]*?)```/g;
    let m;
    while ((m = re.exec(scope)) !== null) {
      const txt = m[2].trim();
      if (txt) cards[m[1]] = txt;
    }
    return cards;
  }

  function matchAdultFemaleNamesInText(text, db) {
    const s = String(text || '');
    if (!s || !db || !db.npcs) return [];
    const allActive = Object.values(db.npcs).filter(n => n && !n.archived && n.name && n.name.length >= 2);
    const adultFemales = allActive.filter(n => !isMinorNpc(n) && /^女/.test(n.genderAge || ''));
    if (!adultFemales.length) return [];
    const shortCount = new Map();
    const getShortAlias = (nm) => {
      if (nm.includes('·')) return nm.split('·')[0];
      if (nm.length === 3 && /^[\u4e00-\u9fa5]{3}$/.test(nm)) return nm.slice(1);
      return '';
    };
    for (const n of allActive) {
      const al = getShortAlias(n.name);
      if (al.length >= 2) shortCount.set(al, (shortCount.get(al) || 0) + 1);
    }
    const found = [];
    for (const n of adultFemales) {
      const al = getShortAlias(n.name);
      const hit = s.includes(n.name) || (al.length >= 2 && (shortCount.get(al) || 0) === 1 && s.includes(al));
      if (hit && !found.includes(n.name)) found.push(n.name);
    }
    return found;
  }

  function calcClauseBigramOverlap(a, b) {
    const norm = s => String(s || '').replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '');
    const na = norm(a), nb = norm(b);
    if (na.length < 4 || nb.length < 4) return 0;
    const setA = new Set();
    for (let i = 0; i < na.length - 1; i++) setA.add(na.slice(i, i + 2));
    const setB = new Set();
    for (let i = 0; i < nb.length - 1; i++) setB.add(nb.slice(i, i + 2));
    let hit = 0;
    for (const g of setA) if (setB.has(g)) hit++;
    return hit / Math.max(1, Math.min(setA.size, setB.size));
  }

  function buildActionCardCooldownGuard(db, opts = {}) {
    const hist = Array.isArray(db?.recent_act_history) ? db.recent_act_history : [];
    if (!hist.length) return [];
    const curLocText = String(opts.curLocText || '');
    const selectedNums = new Set((opts.selectedNums || []).map(String));
    const lines = [];

    // 1. 5/6 card adult-female cooldown + same-base rotation candidates
    const recent2 = hist.slice(-2);
    const cooldown2 = [];
    for (const h of recent2) {
      for (const nm of (h.targets56 || [])) {
        if (!cooldown2.includes(nm)) cooldown2.push(nm);
      }
    }
    const last1Targets = (hist[hist.length - 1]?.targets56 || []);
    if (cooldown2.length > 0) {
      const activeTeamBlob = [
        ...Object.values(db.teams_civ || {}).map(t => `${t.leader || ''} ${t.count || ''} ${t.duty || ''}`),
        ...Object.values(db.teams_mil || {}).map(t => `${t.commander || ''} ${t.strength || ''}`)
      ].join(' ');
      const locSegM = curLocText.match(/[▸►]\s*([^｜|]+)/);
      const rawLocSeg = (locSegM ? locSegM[1] : curLocText).trim();
      const locSplit = rawLocSeg.split(/[·•—\-\s>＞]/)[0]
        .replace(/^(?:加拿大|美国|中国|日本|英国|法国|德国|俄罗斯|澳大利亚)?(?:[A-Za-z]{2}省|[\u4e00-\u9fa5]{1,4}[省州县])/, '')
        .trim();
      const baseStem = locSplit.length >= 2
        ? locSplit
        : (typeof extractSettlementPlaceCore === 'function' ? extractSettlementPlaceCore(rawLocSeg) : '');
      const eligible = Object.values(db.npcs || {}).filter(n => {
        if (!n || n.archived || isMinorNpc(n) || !/^女/.test(n.genderAge || '')) return false;
        if (isDormantPreOutbreakContact(n, db, activeTeamBlob)) return false;
        const rel = extractRelationNum(n.score);
        return rel >= 40 || hasNsfwContent(n.nsfw);
      });
      const last56FloorByName = new Map();
      for (const h of hist) {
        for (const nm of (h.targets56 || [])) last56FloorByName.set(nm, h.floor || 0);
      }
      const nonCooling = eligible.filter(n => !cooldown2.includes(n.name)).sort((a, b) => {
        const aSame = baseStem && String(a.location || '').includes(baseStem) ? 1 : 0;
        const bSame = baseStem && String(b.location || '').includes(baseStem) ? 1 : 0;
        if (bSame !== aSame) return bSame - aSame;
        const aRel = extractRelationNum(a.score);
        const bRel = extractRelationNum(b.score);
        const aTop = (aRel >= 70 || hasNsfwContent(a.nsfw)) ? 1 : 0;
        const bTop = (bRel >= 70 || hasNsfwContent(b.nsfw)) ? 1 : 0;
        if (bTop !== aTop) return bTop - aTop;
        const aUsed = last56FloorByName.has(a.name) ? last56FloorByName.get(a.name) : -1;
        const bUsed = last56FloorByName.has(b.name) ? last56FloorByName.get(b.name) : -1;
        if (aUsed !== bUsed) return aUsed - bUsed;
        return bRel - aRel;
      });
      if (nonCooling.length >= 2) {
        const topCands = nonCooling.slice(0, 5).map(n => n.name);
        lines.push(`行动卡5/6冷却锁（近2轮已登5/6，本轮5/6严禁重复）：${cooldown2.join('、')}｜同驻地优先轮换候选：${topCands.join('、')}（须切入脱离公文账本的鲜活私人生活场景）`);
      } else if (nonCooling.length === 1) {
        lines.push(`行动卡5/6冷却锁（近2轮已登5/6，本轮5/6严禁重复）：${cooldown2.join('、')}｜当前可轮换候选：${nonCooling[0].name}（另一张卡优先转入独处休整/寻访新契机，禁公文收尾）`);
      } else if (last1Targets.length) {
        lines.push(`行动卡5/6防复读（上轮已登5/6：${last1Targets.join('、')}；可用候选较少时优先转入独处休整/寻访新契机或彻底更换私人生活场景，禁公文收尾）`);
      }
    }

    // 2. Unchosen 1~3 card stale-pitch detector (surfacing stripped prior pitches so the model stops repeating ignored quests)
    const lastRec = hist[hist.length - 1];
    const prevRecs = hist.slice(0, -1);
    if (lastRec && Array.isArray(lastRec.cards13) && lastRec.cards13.length) {
      const unchosen = lastRec.cards13.filter(c => c && !selectedNums.has(String(c.num)));
      if (unchosen.length) {
        const formatted = unchosen.map(c => {
          const repeatedBefore = prevRecs.some(pr => (pr.cards13 || []).some(pc => calcClauseBigramOverlap(c.text, pc.text) >= 0.24));
          const disp = sliceAtBoundary(c.text, 34, 18);
          return `${c.num}号「${disp}」${repeatedBefore ? '[已连2轮未选·下轮必撤换]' : ''}`;
        });
        lines.push(`上轮未选1~3卡备查（冷落1~2轮须换新支线，禁复推）：${formatted.join('；')}`);
      }
    }
    return lines;
  }

  function detectRecentProseRepetitions(recentAiMsgs, db = null) {
    if (!Array.isArray(recentAiMsgs) || recentAiMsgs.length < 2) return [];
    const msgs = recentAiMsgs.slice(-5).map(m => extractPureProseFromAiFloor(m)).filter(s => s.length >= 120);
    if (msgs.length < 2) return [];
    // Focus on narration (strip quoted dialogue) so opening/closing/transition/prop clichés stand out cleanly
    const narrs = msgs.map(s => s.replace(/「[^「」\n]*」/g, '。').replace(/[ \t]+/g, ''));
    const heads = narrs.map(s => s.slice(0, 480));
    const tails = narrs.map(s => s.slice(-480));

    // Build dynamic entity-name exclusion list from current save DB (100% save-agnostic, zero hardcoded nouns)
    const entityTerms = new Set();
    const addTerm = (t) => {
      const clean = String(t || '').replace(/[（(][^）)]*[）)]/g, '').trim();
      if (clean.length >= 3) entityTerms.add(clean);
      for (const part of clean.split(/[·・\s/／\-::：]+/)) {
        if (part.length >= 3) entityTerms.add(part);
      }
    };
    if (db) {
      for (const n of Object.values(db.npcs || {})) { addTerm(n.name); addTerm(n.org); addTerm(n.location); }
      for (const s of Object.values(db.sites || {})) { addTerm(s.siteName); addTerm(s.zoneName); }
      for (const nd of Object.values(db.nodes || {})) { addTerm(nd.name); }
      for (const tc of Object.values(db.teams_civ || {})) { addTerm(tc.name); }
      for (const tm of Object.values(db.teams_mil || {})) { addTerm(tm.name); }
      for (const ec of Object.values(db.equips_civ || {})) { addTerm(ec.model); }
      for (const em of Object.values(db.equips_mil || {})) { addTerm(em.model); }
      if (db.ai_core?.name) addTerm(db.ai_core.name);
      if (db.player_ledger?.originName) addTerm(db.player_ledger.originName);
      if (db.player_ledger?.title) addTerm(db.player_ledger.title);
      if (db.player_ledger?.home) addTerm(db.player_ledger.home);
    }
    const sortedEntities = [...entityTerms].sort((a, b) => b.length - a.length);
    const PURE_PLACE_OR_FACILITY_RE = /^[\u4e00-\u9fa5A-Za-z0-9·-]{2,14}(?:大楼|主楼|副楼|主厅|大厅|办公楼|研究站|研究院|研究所|实验室|指挥部|指挥大楼|监听室|会议室|办公室|机房|营区|基地|医院|总院|学院|学校|银行|总署|船厂|船坞|农场|牧场|工坊|电站|水厂|电台|电视台|港|码头|机场|海岸|海峡|河谷|岛|市|省|县|镇|广场|街|航次)$/;

    const isEntityOrDateNoise = (phrase) => {
      if (/^(?:20\d{2}年|\d{1,2}月\d{1,2}日|星期[一二三四五六日天]|上午|下午|傍晚|清晨|深夜|凌晨)/.test(phrase)) return true;
      if (PURE_PLACE_OR_FACILITY_RE.test(phrase) && !/(?:轻轻|平稳|准时|稳妥|斜照|无声|静候|停在|厚重|沉入|弥漫|笼罩|泛着)/.test(phrase)) return true;
      for (const ent of sortedEntities) {
        if (ent.includes(phrase)) return true;
      }
      let rem = phrase;
      for (const ent of sortedEntities) {
        if (rem.includes(ent)) rem = rem.split(ent).join('');
      }
      rem = rem.replace(/[\d一二三四五六七八九十两百千万年月日点分时号层栋楼室区东西南北内外中的了着在把将与和及或]/g, '');
      return rem.length < 4;
    };

    const K = 6;
    const gramMap = new Map();
    const floorClauses = narrs.map(text => text.split(/[。！？!?\n；;，,：:「」『』（）()—…《》【】\[\]]+/).map(c => c.trim()).filter(c => c.length >= K));
    for (let fi = 0; fi < floorClauses.length; fi++) {
      const seenInFloor = new Set();
      for (const cl of floorClauses[fi]) {
        for (let i = 0; i <= cl.length - K; i++) {
          const g = cl.slice(i, i + K);
          if (seenInFloor.has(g)) continue;
          seenInFloor.add(g);
          if (!gramMap.has(g)) gramMap.set(g, new Set());
          gramMap.get(g).add(fi);
        }
      }
    }

    const candMap = new Map();
    for (const [g, fSet] of gramMap.entries()) {
      if (fSet.size < 2) continue;
      const fArr = [...fSet];
      const baseFi = fArr[0];
      for (const cl of floorClauses[baseFi]) {
        let pos = cl.indexOf(g);
        while (pos >= 0) {
          let end = pos + K;
          while (end < cl.length && end - pos < 24) {
            const nextSub = cl.slice(pos, end + 1);
            let matchCnt = 0;
            for (const fi of fArr) {
              if (narrs[fi].includes(nextSub)) matchCnt++;
            }
            if (matchCnt >= 2) end++;
            else break;
          }
          let phrase = cl.slice(pos, end)
            .replace(/^[个份名道盏座间层台辆架艘把只张页条项次轮的了着在将把便已正而与和也还这那从向于]+/, '')
            .replace(/[的了着在将把便已正而与和也还这那从向于一二三四五六七八九十两百千万\d]+$/, '');
          if (phrase.length >= 6 && !isEntityOrDateNoise(phrase)) {
            let totalF = 0, headF = 0, tailF = 0;
            for (let fi = 0; fi < narrs.length; fi++) {
              if (narrs[fi].includes(phrase)) totalF++;
              if (heads[fi].includes(phrase)) headF++;
              if (tails[fi].includes(phrase)) tailF++;
            }
            if (totalF >= 2) {
              const score = totalF * 12 + (headF >= 2 ? 14 : 0) + (tailF >= 2 ? 14 : 0) + Math.min(phrase.length, 20) * 0.6;
              const prev = candMap.get(phrase);
              if (!prev || score > prev.score) candMap.set(phrase, { phrase, totalF, headF, tailF, score });
            }
          }
          pos = cl.indexOf(g, pos + 1);
        }
      }
    }

    const ranked = [...candMap.values()].sort((a, b) => b.score - a.score || b.phrase.length - a.phrase.length);
    const picked = [];
    for (const item of ranked) {
      if (picked.length >= 6) break;
      const dup = picked.some(p => {
        if (p.includes(item.phrase) || item.phrase.includes(p)) return true;
        for (let i = 0; i <= item.phrase.length - 4; i++) {
          if (p.includes(item.phrase.slice(i, i + 4))) return true;
        }
        return false;
      });
      if (!dup) picked.push(item.phrase);
    }
    return picked;
  }

  function buildPrevTurnHotContinuity(prevAiMes, opts = {}) {
    const raw = String(prevAiMes || '');
    const isTimeSkip = Boolean(opts && opts.isTimeSkip);
    const resolvedQuery = String((opts && opts.resolvedQuery) || '');
    const identityLock = String((opts && opts.identityLock) || '');
    const actionGuardLines = Array.isArray(opts && opts.actionGuardLines) ? opts.actionGuardLines : [];
    const repetitionGuards = Array.isArray(opts && opts.repetitionGuards) ? opts.repetitionGuards : [];
    if (!raw && !actionGuardLines.length && !repetitionGuards.length) return '';
    const bits = [];
    const barM = raw.match(/<div\b[^>]*class=["'][^"']*\b(?:custom-)?apoc-bar\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    if (barM) {
      const barTxt = sliceAtBoundary(barM[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(), 140, 80);
      if (barTxt) bits.push(`状态栏：${barTxt}`);
    }
    const selfM = raw.match(/<details\b[^>]*apoc-self[^>]*>([\s\S]*?)<\/details>/i);
    if (selfM) {
      const body = selfM[1];
      const pick = (re, cap, minCap) => {
        const m = body.match(re);
        return m ? sliceAtBoundary(m[1].replace(/<[^>]+>/g, '').replace(/\*\*+/g, '').trim(), cap, minCap) : '';
      };
      const phys = pick(/\*\*生理与衣着\*\*[：:]\s*([^\n]+)/, 120, 60);
      const goal = pick(/\*\*当前阶段目标\*\*[：:]\s*([^\n]+)/, 100, 50);
      const sParts = [
        identityLock ? `固定身份:${identityLock}` : '',
        phys ? `生理衣着:${phys}` : '',
        goal ? `目标:${goal}` : ''
      ].filter(Boolean);
      if (sParts.length) bits.push(`主角即时态：${sParts.join(' ｜ ')}`);
    } else if (identityLock) {
      bits.push(`主角固定身份：${identityLock}`);
    }
    const npcsM = raw.match(/<details\b[^>]*apoc-npcs[^>]*>([\s\S]*?)<\/details>/i);
    if (npcsM) {
      const cards = [];
      let cur = null;
      for (const line of npcsM[1].split(/\r?\n/)) {
        const trimL = line.trim();
        const m = trimL.match(/^-\s*\*\*([^*]{2,20})\*\*\s*[（(]([^）)]*)[）)]/);
        if (m && !/(?:外貌|性格|语态|关系|独立内心|唇舌|胸乳|胸部|乳首|乳头|腰腹|臀部|外阴|小穴|幽径|体香|气息|同场|列席|陪站|旁听|其余|背景|在座)/.test(m[1])) {
          const nm = canonicalNpcName(m[1]);
          if (nm) {
            cur = { name: nm, pose: '', inner: '' };
            cards.push(cur);
          }
          continue;
        }
        if (cur) {
          const innerM = trimL.match(/^\-\s*\*\*独立内心\*\*[：:]\s*(.+)$/);
          const poseM = trimL.match(/^\-\s*\*\*外貌与姿态\*\*[：:]\s*(.+)$/);
          if (innerM) {
            const cleaned = innerM[1].replace(/<[^>]+>/g, '').replace(/\*\*+/g, '').trim();
            cur.inner = sliceAtBoundary(cleaned, 96, 52);
          } else if (poseM) {
            const cleaned = stripEphemeralLookPropsForL2(poseM[1].replace(/<[^>]+>/g, '').replace(/\*\*+/g, '').trim());
            cur.pose = sliceAtBoundary(cleaned, 68, 36);
          }
        }
      }
      if (cards.length) {
        if (isTimeSkip) {
          bits.push(`上轮终场曾同场（跨期已散场，仅备查）：${cards.slice(0, 6).map(c => c.name).join('、')}`);
        } else {
          const ordered = resolvedQuery
            ? cards.slice().sort((a, b) => {
                const hit = (nm) => [nm, ...nm.split('·')].some(t => t && t.length >= 2 && resolvedQuery.includes(t)) ? 1 : 0;
                return hit(b.name) - hit(a.name);
              })
            : cards;
          const focal = ordered.slice(0, 3).map(c => {
            const detail = [c.pose ? `姿态:${c.pose}` : '', c.inner ? `未出口心绪:${c.inner}` : ''].filter(Boolean).join('｜');
            return detail ? `${c.name}（${detail}）` : c.name;
          });
          const extraNames = ordered.slice(3, 6).map(c => c.name);
          bits.push(`上轮焦点状态参考（转场/独行自动退场；未出口心绪仅作神态潜台词底色，禁照念说破或读心）：${focal.join('；')}${extraNames.length ? `；上轮其余同场(非必续演)：${extraNames.join('、')}` : ''}`);
        }
      }
    }
    const worldM = raw.match(/<details\b[^>]*apoc-world[^>]*>([\s\S]*?)<\/details>/i);
    if (worldM) {
      const coordM = worldM[1].match(/\*\*当前坐标\*\*[：:]\s*([^\n]+)/);
      const sitM = worldM[1].match(/\*\*区域客观态势\*\*[：:]\s*([^\n]+)/);
      const wParts = [
        coordM ? `坐标:${sliceAtBoundary(coordM[1].replace(/<[^>]+>/g, '').trim(), 110, 60)}` : '',
        sitM ? `态势:${sliceAtBoundary(sitM[1].replace(/<[^>]+>/g, '').trim(), 120, 65)}` : ''
      ].filter(Boolean);
      if (wParts.length) bits.push(`现场时空：${wParts.join(' ｜ ')}`);
    }
    const newsM = raw.match(/<details\b[^>]*apoc-news[^>]*>([\s\S]*?)<\/details>/i);
    if (newsM) {
      const commM = newsM[1].match(/\*\*实时通讯\*\*[：:]\s*([^\n]+)/);
      if (commM && !/无新接入通讯|无新通讯/.test(commM[1])) {
        bits.push(`上轮已结通讯（无新触发勿强行回拨）：${sliceAtBoundary(commM[1].replace(/<[^>]+>/g, '').trim(), 120, 65)}`);
      }
    }
    for (const ag of actionGuardLines) {
      if (ag) bits.push(ag);
    }
    if (repetitionGuards.length) {
      bits.push(`近5轮高频复用句式自动检出（本轮必须换新描写，严禁照搬）：${repetitionGuards.map(p => `「${p}」`).join('、')}`);
    }
    if (!bits.length) return '';
    return `[一B、上轮终场热态备查（仅同地紧接参考连续性；转场、跨期或独处自动脱钩）]\n` + bits.map(b => `  • ${b}`).join('\n');
  }

  function extractCoPresentNpcNames(prevAiMes) {
    const names = new Set();
    const npcsM = String(prevAiMes || '').match(/<details\b[^>]*apoc-npcs[^>]*>([\s\S]*?)<\/details>/i);
    if (!npcsM) return names;
    for (const line of npcsM[1].split(/\r?\n/)) {
      if (names.size >= 4) break;
      const m = line.trim().match(/^-\s*\*\*([^*]{2,20})\*\*\s*[（(]/);
      if (m && !/(?:外貌|性格|语态|关系|独立内心|唇舌|胸乳|胸部|乳首|乳头|腰腹|臀部|外阴|小穴|幽径|体香|气息|同场|列席|陪站|旁听|其余|背景|在座)/.test(m[1])) {
        const nm = canonicalNpcName(m[1]);
        if (nm) names.add(nm);
      }
    }
    return names;
  }

  function retrieveAndAssemblePrompt(db, opts = {}) {
    if (isDbEmpty(db)) return buildStarkAiPromptSection(db).trim();
    const prevAiMes = opts.prevAiMes || '';
    const recentContext = opts.recentContext || extractPureProseFromAiFloor(prevAiMes).slice(-1600);
    const parsedSel = opts.parsedAction || parseActionCardSelection(opts.userQuery || '', prevAiMes, db);
    const resolvedQuery = parsedSel.resolvedQuery;
    const nsfwOpen = parsedSel.soloDegraded56 ? false : detectNsfwIntent(resolvedQuery);
    const qDomains = getDomainTags(resolvedQuery + '\n' + recentContext.slice(-800));

    const coPresentNames = extractCoPresentNpcNames(prevAiMes);
    const timeSkipPreview = computeTimeSkipPreview(db, resolvedQuery);
    const isTimeSkipTurn = Boolean(timeSkipPreview);
    const barLocM = prevAiMes.match(/<div\b[^>]*class=["'][^"']*\b(?:custom-)?apoc-bar\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    const curLocText = barLocM ? barLocM[1].replace(/<[^>]+>/g, '') : '';
    const l1 = buildL1Index(db);
    const idPfx = (r) => (r && r.id) ? `[${r.id}] ` : '';
    let fullNsfwNpcNames = new Set();

    const fmtNpc = (n) => {
      const allowAdultNsfw = nsfwOpen && !isMinorNpc(n) && fullNsfwNpcNames.has(n.name);
      const speechGuide = buildNpcSpeechGuide(n, { nsfwOpen: allowAdultNsfw });
      let line = `  - [人物] ${idPfx(n)}${n.name}｜${n.genderAge || '-'}｜人种:${n.heritage || '依出身自然推演'}｜${n.role || '-'}｜所属:${n.org || '-'}｜${n.score || '-'}｜战力:${n.tier || 'E'}｜位置:${n.location || '-'}`;
      if (n.look) {
        const l2Look = stripEphemeralLookPropsForL2(n.look);
        if (l2Look) line += `\n    体貌基线(衣着与随身物随季节场合变化)：${l2Look}`;
      }
      if (n.personality) {
        const l2Per = stripCompulsivePropTicsForL2(n.personality);
        if (l2Per) line += `\n    性格：${l2Per}`;
      }
      if (speechGuide) line += `\n    语态锚点：${speechGuide}`;
      if (n.note) {
        const ageDays = getRecordAgeDays(n.updatedDate, db.currentUtc);
        const noteLabel = (ageDays !== null && ageDays > 30)
          ? `过往档案(${n.updatedDate}·仅供参考，勿作今日突发新闻)`
          : '近况';
        line += `\n    ${noteLabel}：${n.note}`;
      } else if (!n.personality && n.trait) line += `\n    性格与近况：${n.trait}`;
      if (allowAdultNsfw && hasNsfwContent(n.nsfw)) {
        const ns = n.nsfw;
        const pLines = [];
        for (const p of NSFW_PART_SCHEMA) {
          if (ns.parts && ns.parts[p.key]) pLines.push(`      · ${p.label}：${ns.parts[p.key]}`);
        }
        if (ns.anatomy) pLines.push(`      · 补充特征：${ns.anatomy}`);
        pLines.push(`      · 亲密进展与名分锁：${formatNsfwStageDisplay(ns) || '依当前关系推进(未亲口确立名分禁封伴侣)'}`);
        if (ns.traits) pLines.push(`      · 敏感带与体位癖好：${ns.traits}`);
        const scCnt = Number(ns.sceneCount) || 1;
        const relN = extractRelationNum(n.score);
        const hasTitle = /(?:正式伴侣|女友|妻子|夫人|未婚妻)/.test(`${n.score || ''} ${ns.stage || ''}`);
        const phaseAnchor = relN < 45
          ? '依附博弈期（低情感高依附·写出权衡与防备松动）'
          : (scCnt <= 2
            ? `渐熟期（累计${scCnt}次·保留些许生涩反差与偏好探索，禁当成初夜重写）`
            : `深度默契期（累计${scCnt}次·熟稔迎合与主动互动${hasTitle ? '' : '，未定名分时保留一丝克制留白'}，禁当成初夜重写）`);
        pLines.push(`      · 亲密阶段锚点：${phaseAnchor}`);
        line += `\n    [私密详档·已解锁]\n${pLines.join('\n')}`;
      } else if (allowAdultNsfw && /^女/.test(n.genderAge || '')) {
        const relN = extractRelationNum(n.score);
        const initAnchor = relN < 45 ? '低关系初探（重心理权衡与边界试探，禁无故倒贴）' : '初探期（0次·重心理防线松动与试探分寸）';
        line += `\n    [待建库私密微距：${initAnchor}；若本轮实际发生亲密互动，须贴合衣着关系写透7部位并在 apoc-delta 用9槽 NSFW | NPC 建库]`;
      }
      return line;
    };
    const fmtTeamCiv = (t) => `  - [民事团队] ${idPfx(t)}${t.name}（${t.category}）｜负责:${t.leader || '-'}｜编制:${t.count || '-'}｜驻地:${t.location || '-'}｜职能:${t.duty || '-'}｜状态:${t.state || '在岗'}`;
    const fmtTeamMil = (t) => `  - [武装团队] ${idPfx(t)}${t.name}（${t.branch}）｜主官:${t.commander || '-'}｜兵力:${t.strength || '-'}｜驻防:${t.deployment || '-'}${t.duty ? '｜职责:' + t.duty : ''}｜装备:${t.gear || '-'}｜状态:${t.readiness || '战备'}`;
    const fmtEqCiv = (e) => `  - [民用设备] ${idPfx(e)}${e.model} × ${e.count}（${e.category}）｜规格:${e.spec || '标准在役'}｜位置:${e.location || '-'}`;
    const fmtEqMil = (e) => `  - [军用设备] ${idPfx(e)}${e.model} × ${e.count}（${e.category}${e.originCiv ? '·民改军' : ''}）｜挂载:${e.loadout || '制式列装'}｜部署:${e.location || '-'}`;
    const fmtSite = (s) => `  - [${s.stage === 'wip' ? '在建/在途(禁作实景)' : '已落成实景'}] ${idPfx(s)}${s.siteName} · ${s.zoneName}：${s.detail}`;
    const fmtNode = (n) => `  - [周边节点] ${idPfx(n)}${n.name}（${n.vector || '-'}）｜威胁：${n.threat || '-'}｜设施：${n.assets || '-'}｜状态：${n.status || '已探明'}`;
    const fmtChron = (c) => `  - [历史纪事 ${c.id}] ${c.date}（${c.place}）：${c.summary}`;

    const npcList = Object.values(db.npcs).filter(n => !n.archived).map(n => {
      const aliases = [n.name, ...n.name.split('·')].filter(x => x && x.length >= 2);
      let sc = scoreRecord(`${n.name} ${n.heritage || ''} ${n.role} ${n.org} ${n.location} ${n.personality || ''} ${n.note || ''}`, aliases, resolvedQuery, recentContext, qDomains);
      if (coPresentNames.has(n.name)) sc += isTimeSkipTurn ? 4 : 14;
      if (nsfwOpen && !isMinorNpc(n) && /^女/.test(n.genderAge || '') && (hasNsfwContent(n.nsfw) || extractRelationNum(n.score) >= 70)) sc += 18;
      return { item: n, score: sc + (n.updatedFloor || 0) * 0.02 };
    });

    const teamCivList = Object.values(db.teams_civ).map(t => ({
      item: t,
      score: scoreRecord(`${t.name} ${t.category} ${t.leader} ${t.location} ${t.duty}`, [t.name, t.leader], resolvedQuery, recentContext, qDomains)
    }));

    const teamMilList = Object.values(db.teams_mil).map(t => ({
      item: t,
      score: scoreRecord(`${t.name} ${t.branch} ${t.commander} ${t.deployment} ${t.duty || ''} ${t.gear}`, [t.name, t.commander], resolvedQuery, recentContext, qDomains)
    }));

    const extractCanonicalLeaderNames = (raw) => String(raw || '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .split(/[/／与及和、,，]/)
      .map(s => canonicalNpcName(s))
      .filter(Boolean);
    const topTeamLeaders = new Set([
      ...teamCivList.filter(x => x.score >= 18).sort((a, b) => b.score - a.score).slice(0, 3).flatMap(x => extractCanonicalLeaderNames(x.item.leader)),
      ...teamMilList.filter(x => x.score >= 18).sort((a, b) => b.score - a.score).slice(0, 3).flatMap(x => extractCanonicalLeaderNames(x.item.commander))
    ]);
    for (const entry of npcList) {
      if (topTeamLeaders.has(entry.item.name)) entry.score += 18;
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
      if (curLocText && s.siteName && s.siteName.length >= 2 && curLocText.includes(s.siteName.slice(0, Math.min(4, s.siteName.length)))) sc += 10;
      return { item: s, score: sc };
    });

    const nodeList = Object.values(db.nodes || {}).map(n => {
      let sc = scoreRecord(`${n.name} ${n.vector} ${n.threat} ${n.assets} ${n.status}`, [n.name], resolvedQuery, recentContext, qDomains);
      const pr = classifyNodePriority(n, db._postOutbreakFloor >= 0).rank;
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

    if (nsfwOpen) {
      const adultFemale = npcList.map(x => x.item).filter(n => !isMinorNpc(n) && /^女/.test(n.genderAge || ''));
      const mentioned = adultFemale.filter(n => [n.name, ...n.name.split('·')].some(al => al && al.length >= 2 && resolvedQuery.includes(al)));
      const coPresentBonded = adultFemale.filter(n => coPresentNames.has(n.name) && (hasNsfwContent(n.nsfw) || extractRelationNum(n.score) >= 65));
      const hasPluralCue = /(?:等人?|众人|大家|一起|共同|她们|几位|两位|三位|四位|姐妹|几人|一起陪|共侍|双飞|全员)/.test(resolvedQuery);
      const targetMap = new Map();
      for (const n of mentioned) targetMap.set(n.name, n);
      if (mentioned.length === 0 || hasPluralCue) {
        for (const n of coPresentBonded) {
          if (targetMap.size >= 4) break;
          targetMap.set(n.name, n);
        }
      }
      if (targetMap.size === 0) {
        for (const n of adultFemale.slice(0, 2)) targetMap.set(n.name, n);
      }
      fullNsfwNpcNames = new Set(targetMap.keys());
    }

    // Balanced L2 budget (active TOTAL_SOFT_CAP + dynamic gathering NPC scaling + tail floor reserves)
    const TOTAL_SOFT_CAP = opts.maxChars || 30000;
    const L2_GUARANTEED_MIN = opts.maxChars ? Math.min(opts.maxChars, 14000) : (nsfwOpen ? 14000 : 12000);
    const L2_BUDGET = Math.max(L2_GUARANTEED_MIN, TOTAL_SOFT_CAP - l1.length - 300);
    const l2Sections = [];
    let usedL2Chars = 0;

    const pickWithinBudget = (scoredArr, maxItems, minScore, formatter, maxSectionChars = Infinity, reserveTailChars = 0) => {
      const lines = [];
      let secChars = 0;
      const effectiveCap = Math.max(usedL2Chars, L2_BUDGET - reserveTailChars);
      for (let i = 0; i < scoredArr.length && lines.length < maxItems; i++) {
        if (i >= 3 && scoredArr[i].score < minScore) break;
        const formatted = formatter(scoredArr[i].item);
        if (usedL2Chars + formatted.length > effectiveCap) continue;
        if (lines.length > 0 && secChars + formatted.length > maxSectionChars) continue;
        lines.push(formatted);
        usedL2Chars += formatted.length + 1;
        secChars += formatted.length + 1;
      }
      return lines;
    };

    const totalEntities = npcList.length + teamCivList.length + teamMilList.length + equipCivList.length + equipMilList.length + siteList.length;
    const minSc = totalEntities <= 35 ? 0 : 4;
    const isLargeGathering = /(?:全员|全体|联席|大会|大典|庆功|晚宴|聚餐|会议|召集|齐聚|各部门|各线主管|主管们|骨干们|众人|检阅)/.test(resolvedQuery);
    const npcMax = isLargeGathering ? 12 : 7;
    const npcMinSc = isLargeGathering ? minSc : (totalEntities <= 20 ? 0 : 10);
    const npcBudget = isLargeGathering ? (nsfwOpen ? 7600 : 6600) : (nsfwOpen ? 6400 : 4600);
    const TAIL_RESERVE_EQ_CHRON = 1800; // 1100 equips_civ + 700 chronicle guaranteed floor

    const pickedSites = pickWithinBudget(siteList, 8, minSc, fmtSite, 2400, TAIL_RESERVE_EQ_CHRON);
    if (pickedSites.length) l2Sections.push(`▸ 相关落脚空间与进行中队列详档：\n${pickedSites.join('\n')}`);

    const pickedNodes = pickWithinBudget(nodeList, 6, minSc, fmtNode, 1500, TAIL_RESERVE_EQ_CHRON);
    if (pickedNodes.length) l2Sections.push(`▸ 已探明周边环境与外部战略节点详档：\n${pickedNodes.join('\n')}`);

    const pickedNpcs = pickWithinBudget(npcList, npcMax, npcMinSc, fmtNpc, npcBudget, TAIL_RESERVE_EQ_CHRON);
    if (pickedNpcs.length) {
      const nsfwHdr = nsfwOpen ? '；私密特写门禁已解锁（贴合性格文化直白写透，禁高频刷屏“酸/涨/麻/烫”四字套话、生理部位禁用“少女”二字，禁拉灯或快进到次日清晨）' : '';
      l2Sections.push(`▸ 本轮备查人物详档（【被动查表·非出场令】：仅供核验人设、驻地与语态，未在场者勿硬拉入戏；仅在剧情自然需要时让在场角色贴合[人种×性格×语态]开口，句式自然完整不碎切电报短句，禁强行写成主角一问一答采访体、禁成段朗读报表与每场必刷固定小道具${nsfwHdr}）：\n${pickedNpcs.join('\n')}`);
    }

    const pickedTeamMil = pickWithinBudget(teamMilList, 6, minSc, fmtTeamMil, 1300, TAIL_RESERVE_EQ_CHRON);
    const pickedTeamCiv = pickWithinBudget(teamCivList, 8, minSc, fmtTeamCiv, 1300, TAIL_RESERVE_EQ_CHRON);
    if (pickedTeamCiv.length || pickedTeamMil.length) {
      l2Sections.push(`▸ 本轮关联民事与武装团队编制详档：\n${[...pickedTeamMil, ...pickedTeamCiv].join('\n')}`);
    }

    const pickedEqMil = pickWithinBudget(equipMilList, 12, minSc, fmtEqMil, 1600, TAIL_RESERVE_EQ_CHRON);
    const pickedEqCiv = pickWithinBudget(equipCivList, 10, minSc, fmtEqCiv, 1400, 700);
    if (pickedEqMil.length || pickedEqCiv.length) {
      l2Sections.push(`▸ 本轮关联军用与民用设备精确型号详档：\n${[...pickedEqMil, ...pickedEqCiv].join('\n')}`);
    }

    const pickedChron = pickWithinBudget(chronList, 4, 6, fmtChron, 750, 0);
    if (pickedChron.length) l2Sections.push(`▸ 关联历史编年因果：\n${pickedChron.join('\n')}`);

    const selNums = parsedSel.selectedNums || [];
    let nsfwHiddenLinkage = '';
    if (parsedSel.soloDegraded56) {
      nsfwHiddenLinkage = '\n  ▸ 【5/6号卡独处休整/寻访态确认】：所选卡面无亲密交互对象，严禁跨地瞬移或捏造陌生人，须写实呈现独处休整或见闻。';
    } else if (selNums.includes('6')) {
      nsfwHiddenLinkage = '\n  ▸ 【6号卡联动已激活】：玩家已点选执行，依模块 I 直白具象写透完整深度亲密互动（2600~3800字）：禁复读“酸/涨/麻/烫”套话、生理部位禁用“少女”二字，紧扣衣料阻滞、肌理触感与[人种文化×性格]私语反差，除非明令否则禁快进到次日清晨。';
    } else if (selNums.includes('5')) {
      nsfwHiddenLinkage = '\n  ▸ 【5号卡联动已激活】：玩家已点选执行，依模块 I 直白具象展开贴合场景衣着与关系的近身暧昧与亲密互动（2400~3200字，禁复读“酸/涨/麻/烫”套话、生理部位禁用“少女”二字），禁敷衍写成普通喝茶谈公事。';
    }
    const actionHeaderBody = `${resolvedQuery}${nsfwHiddenLinkage}${timeSkipPreview}`;
    const actionAnchor = parsedSel.expandedCardsOnly
      ? `[零、本轮玩家快捷点选行动卡精确指令（须完整串联落地执行）]：${actionHeaderBody}\n`
      : (nsfwOpen
        ? `[零、本轮玩家自定义亲密指令联动已激活]：${resolvedQuery}（依模块 I 与 [亲密阶段锚点] 贴合角色性格文化写实展开，非明令禁快进次日）${timeSkipPreview}\n`
        : (timeSkipPreview ? `[零、本轮跨期指令系统日历预校验]：${timeSkipPreview.trim()}\n` : ''));
    const actionGuardLines = buildActionCardCooldownGuard(db, {
      curLocText,
      selectedNums: selNums,
      isTimeSkip: isTimeSkipTurn
    });
    const repetitionGuards = detectRecentProseRepetitions(opts.recentAiMsgs || [], db);
    const hotContinuity = buildPrevTurnHotContinuity(prevAiMes, {
      isTimeSkip: isTimeSkipTurn,
      resolvedQuery,
      identityLock: formatPlayerIdentityLock(db),
      actionGuardLines,
      repetitionGuards
    });
    const starkAiSection = buildStarkAiPromptSection(db);
    return [
      actionAnchor,
      '【档案总库 · 本轮自动检索与现场拼装上下文（系统实时生成 · 严禁在回复中全量复抄旧账，仅在末尾 apoc-delta 块输出本轮新增/变更增量）】',
      l1,
      hotContinuity,
      l2Sections.length ? `\n[二、本轮备查调出详档（L2 Passive Reference Dossiers · 仅作事实/驻地/语态查证，严禁将未在场条目强拉入戏${nsfwOpen ? ' ＋ 高密度直白露骨NSFW特写锚点[禁擦边禁跨夜快进]' : ' · 日常正剧态已隔离私密栏'}）]\n` + l2Sections.join('\n\n') : '',
      starkAiSection
    ].filter(Boolean).join('\n');
  }

  function sanitizeAiCoreRecord(prevAi = {}, patch = {}) {
    const cleanMd = (s) => String(s ?? '').replace(/\*\*+/g, '').trim();
    const TELEMETRY_ONLY_RE = /^(?:当前)?(?:稳态功耗|核心结温|瞬态负载|CPU负载|算力负载|综合负载|双堆出力|\d+(?:\.\d+)?\s*(?:kW|MW)[^｜|\n]{0,24}\d+(?:\.\d+)?\s*°C)[^｜|\n]*$/i;
    const TOPOLOGY_OR_ROOM_RE = /(?:物理断网|闭环内网|加密专网|加密内网|局域网|直连|雷达|覆岩\s*\d+\s*米|电磁屏蔽|主控机房|机房|B[1-5]层?)/;
    const PERSONA_VOICE_RE = /(?:语调|语态|口吻|声线|性格|人格|冷静|克制|清冷|干练|温和|优雅|严谨|毒舌|幽默|沉稳|女声|男声|管家|副脑|智脑)/;

    let hw = cleanMd(mergeField(prevAi.hardware, patch.hardware)) || '离线异构刀片主机集群';
    let net = cleanMd(mergeField(prevAi.network, patch.network));
    let per = cleanMd(mergeField(prevAi.persona, patch.persona));

    // 1. If hardware contains pipe-separated topology clause, split topology cleanly into network!
    if (hw.includes('｜') || hw.includes('|')) {
      const hwSegs = hw.split(/[｜|]/).map(s => s.trim()).filter(Boolean);
      const topoIdx = hwSegs.findIndex((seg, idx) => idx >= 1 && TOPOLOGY_OR_ROOM_RE.test(seg) && !/机柜|计算卡|TFLOPS|PFLOPS/.test(seg));
      if (topoIdx >= 1) {
        const extractedNet = hwSegs[topoIdx];
        hwSegs.splice(topoIdx, 1);
        hw = hwSegs.join(' ｜ ');
        if (!net || TELEMETRY_ONLY_RE.test(net) || extractedNet.length >= net.length * 0.7) {
          net = extractedNet;
        }
      }
    }
    // 1B. Also split a trailing semicolon-separated topology clause ("物理断网/加密专网/直连")
    if (hw.includes('；') || hw.includes(';')) {
      const semiSegs = hw.split(/[；;]/).map(s => s.trim()).filter(Boolean);
      const lastSeg = semiSegs[semiSegs.length - 1] || '';
      if (semiSegs.length >= 2 && /(?:物理断网|加密专网|直连)/.test(lastSeg) && !/机柜|计算卡|TFLOPS|PFLOPS/.test(lastSeg)) {
        semiSegs.pop();
        hw = semiSegs.join('；');
        if (!net || TELEMETRY_ONLY_RE.test(net)) net = lastSeg;
      }
    }

    // 2. Scrub stale wattage/temperature telemetry mistakenly stored in network or persona
    if (TELEMETRY_ONLY_RE.test(net)) net = '';
    if (TELEMETRY_ONLY_RE.test(per)) per = '';

    // 3. If persona was overwritten with a server-room location / network topology string (lacking any voice/tone traits), rescue it!
    if (per && TOPOLOGY_OR_ROOM_RE.test(per) && !PERSONA_VOICE_RE.test(per)) {
      if (!net) net = per;
      const prevCleanPer = (prevAi.persona && PERSONA_VOICE_RE.test(prevAi.persona) && !TOPOLOGY_OR_ROOM_RE.test(prevAi.persona))
        ? cleanMd(prevAi.persona)
        : '';
      per = prevCleanPer || '冷静克制、重实测数据的工程智脑语调';
    }

    if (!net) net = '据点内部加密专网与主角私密终端';
    if (!per) per = '冷静克制、重实测数据的工程智脑语调';
    const rawPatchName = cleanMd(patch.name);
    const nextName = (rawPatchName && !isUnchangedToken(rawPatchName)) ? rawPatchName : (cleanMd(prevAi.name) || '离线AI中枢');

    return {
      online: patch.online ?? prevAi.online ?? true,
      name: nextName,
      hardware: hw,
      network: net,
      persona: per,
      task: cleanMd(mergeField(prevAi.task, patch.task)) || '跨据点日常遥测巡检、量化排程测算与黑科技图纸现代合规编译',
      calibration: cleanMd(mergeField(prevAi.calibration, patch.calibration)) || '',
      updatedFloor: Math.max(prevAi.updatedFloor || 0, patch.updatedFloor || 0),
      updatedDate: patch.updatedDate || prevAi.updatedDate || ''
    };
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

      const quotedNearAi = s.match(/[「『“"【]([\u4e00-\u9fa5A-Za-z0-9·.-]{2,12})[」』”"】]\s*[\u4e00-\u9fa5]{0,8}?(?:AI|人工智能|智能中枢|智能副脑|智脑)/i) ||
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
      task: '跨据点日常遥测巡检、工程量化排程测算与黑科技图纸现代合规编译',
      calibration: '',
      updatedFloor: hit.floor
    };
  }

  function buildStarkAiPromptSection(db) {
    if (!db || (!db._hasStarkTech && !(db.ai_core && db.ai_core.online))) return '';
    if (!db.ai_core || !db.ai_core.online) {
      return '\n[三、自研离线AI中枢未建成门禁（当前严禁提前输出 apoc-aicore 面板！）]\n  - 主角拥有支持自研强AI的科技体系，但目前尚未完成离线AI服务器硬件组装与通电上线（若尚在在建进度WIP中亦算未建成）。一旦后续剧情中主角备齐服务器硬件、完成内核编译并正式上线自研AI（名称与语调人设100%遵照玩家自定义；仅当玩家未起名时按该科技树惯例命名），请于当轮 apoc-delta 输出：UPSERT | AI_CORE | <AI名称> | <硬件集群与算力层级> | <并网范围与权限> | <语调人设> | <初始后台课题>，即可正式解锁离线AI遥测巡检与量化执行系统。';
    }
    const ai = db.ai_core;
    const aiName = ai.name || '离线AI中枢';
    const spaceCovertClause = db._hasStorageSpace
      ? '（有随身空间时可异地持牌仓交割后直收带回，绕开跨洋集装箱海运与目的国海关扫描死结）'
      : '（明面受限时优先走第三国防务经纪或持牌PMSC隔离暗线）';
    const calClause = ai.calibration ? `｜校准提示=${ai.calibration.slice(0, 120)}` : '';
    return `\n[三、自研离线AI「${aiName}」运行档案与折叠栏契约（规则见 02/H3）]
  - 档案：名称=${aiName}｜硬件=${ai.hardware || '离线异构主机集群'}｜并网=${ai.network || '加密专网与私密终端'}｜语调=${ai.persona || '冷静克制、重实测数据的工程智脑语调'}｜课题=${ai.task || '跨据点遥测巡检与量化排程测算'}${calClause}
  - 执行锁：对外100%物理静默、零外部社交接口禁马甲，仅经私密终端呈报并出无署名静态文档；未点名下属暗线属单线最高机密暗棋禁夺舍泄密；白线/隔离灰黑线/底牌正向闭环${spaceCovertClause}，零说教，独行不插科打诨；升级发 UPSERT | AI_CORE。
  - 折叠栏（紧接 apoc-self 后，默认折叠；值内禁**、每项单行、硬件与拓扑用｜分隔）：
    <details class="apoc-aicore">
    <summary>${aiName} · 遥测巡检与量化执行</summary>

    - **算力与并网负载**：<硬件集群、功耗散热｜已并网节点拓扑>
    - **全局遥测与后台微调**：<电网/库存/耗材扫描实况及自动抚平参数>
    - **量化测算与路线提示**：<精准执行排程与闭环路线（零合规说教；仅遇硬赤字/物理悖论或实名闯关自爆给1~2条隔离改路）>
    - **脱敏图谱与后台课题**：<工程仿真、现代合规图纸编译或监测进度>

    </details>`;
  }

  function escHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function extractLiveSituationSnapshot(latestAi) {
    if (!latestAi) return '';
    const stripLeadBullet = (s) => String(s || '').replace(/^[-•*▸]\s*/, '').trim();
    const siteM = latestAi.match(/<details[^>]*apoc-site[^>]*>([\s\S]*?)<\/details>/i);
    if (siteM) {
      const snapM = siteM[1].match(/\*\*当前所在空间实景\*\*[：:]\s*([^\n]+)/);
      if (snapM) return stripLeadBullet(snapM[1].replace(/\*\*+/g, ''));
    }
    const worldM = latestAi.match(/<details[^>]*apoc-world[^>]*>([\s\S]*?)<\/details>/i);
    if (worldM) {
      const coordM = worldM[1].match(/\*\*当前坐标\*\*[：:]\s*([^\n]+)/);
      const sitM = worldM[1].match(/\*\*区域客观态势\*\*[：:]\s*([^\n]+)/);
      const parts = [coordM && coordM[1], sitM && sitM[1]].map(x => stripLeadBullet(String(x || '').replace(/\*\*+/g, ''))).filter(Boolean);
      if (parts.length) return parts.join(' ｜ ');
    }
    const legM = latestAi.match(/\*\*人员与士气\*\*[：:]\s*([^\n]+)/);
    if (legM) return stripLeadBullet(legM[1].replace(/\*\*+/g, '').replace(/⚓/g, ''));
    return '';
  }

  function scoreEquipImportance(e, isMil = false) {
    const model = String(e?.model || '');
    const cnt = String(e?.count || '');
    const cat = String(e?.category || '');
    const desc = String(e?.loadout || e?.spec || '');
    const loc = String(e?.location || '');
    const blob = `${model} ${cnt} ${cat} ${desc}`;
    let sc = 0;

    if (/(?:冷核聚变|核聚变|反应堆|方舟[一二三四1-9]号|超算集群|液冷.*超算|空间胶囊|动力战甲|机动战士|无畏机甲|能量护盾|反重力|冰级.*艇|探险游艇|远洋.*游艇|破冰.*船|登陆舰|登陆艇|万吨.*轮|货运机车|装甲列车|直升机|水上飞机|公务机|客机|战机|战略储油|\d{1,3},\d{3}\s*吨.*(?:储油|柴油|航油|油料)|三坐标.*雷达|警戒雷达|远程.*雷达|装甲车|步战车|近防炮|轨道炮|激光防空|防空导弹)/i.test(blob)) {
      sc += 65;
    } else if (/(?:五轴.*加工中心|母机|热压罐|重力伺服|重力.*模块|真空热处理炉|电子束微焊|超低温冷却|AI工作站|节点」|飞机牵引车|重卡|路虎|越野车|皮卡|房车|快艇|轮渡|滚装船|机车|列车|四目全景|反无人机|车载指挥电台|远距侦察观测仪)/i.test(blob)) {
      sc += 35;
    }
    if (loc && !/(?:未部署|无限储物空间|未开箱)/.test(`${loc} ${desc}`)) {
      sc += 16;
    }
    if (/航空|舰艇|陆铁|重火|载具|交通|母机/.test(cat)) {
      sc += 10;
    }
    if (isMil) sc += 2;
    return sc + (e?.updatedFloor || 0) * 0.05;
  }

  // 100% Scale- & Genre-Neutral [BASE] Global Situation & Space Reality Overview
  function renderUniversalBaseOverviewHtml(db, opts = {}) {
    const showFull = opts.showFullHardware !== false;
    const showNodes = opts.showPerimeterNodes !== false;
    const latestSnap = opts.latestSnapshot || '';
    const auditUi = opts.auditUi || null;
    const isPost = db._postOutbreakFloor >= 0;
    ensureAllEntityIds(db);

    const sites = Object.values(db.sites);
    const builtList = sites.filter(s => s.stage === 'built');
    const wipList = sites.filter(s => s.stage === 'wip').sort((a, b) => {
      const aHasSite = (a.siteName && !/^(?:进行中工程与行动队列|当前落脚空间)$/.test(a.siteName)) ? 1 : 0;
      const bHasSite = (b.siteName && !/^(?:进行中工程与行动队列|当前落脚空间)$/.test(b.siteName)) ? 1 : 0;
      if (aHasSite !== bHasSite) return bHasSite - aHasSite;
      return (b.pct ?? -1) - (a.pct ?? -1);
    });
    const nodeList = Object.values(db.nodes || {}).sort((a, b) => {
      const pa = classifyNodePriority(a, isPost).rank, pb = classifyNodePriority(b, isPost).rank;
      return pa !== pb ? pa - pb : (b.updatedFloor || 0) - (a.updatedFloor || 0);
    });
    const activeNpcs = Object.values(db.npcs).filter(n => !n.archived);
    const tMil = Object.values(db.teams_mil);
    const tCiv = Object.values(db.teams_civ);
    const eMil = Object.values(db.equips_mil);
    const eCiv = Object.values(db.equips_civ);

    const kpis = [];
    if (db.currentDate) {
      kpis.push(`<span class="apoc-b-kpi">当前历法 <b>${escHtml(db.currentDate)}${db.currentDDay ? ` (${escHtml(db.currentDDay)})` : ''}</b></span>`);
    }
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
          ${wipList.map(w => {
            const wZone = String(w.zoneName || '');
            const hasSitePrefix = w.siteName && !/^(?:进行中工程与行动队列|当前落脚空间)$/.test(w.siteName) && !wZone.includes(w.siteName.slice(0, 3));
            const dispTitle = hasSitePrefix ? `${w.siteName} · ${wZone}` : wZone;
            const pctLabel = (w.pct !== null && w.pct !== undefined) ? `进行中 ${w.pct}%` : '进行中';
            return `
            <div class="apoc-b-item apoc-b-item-wip">
              <div class="apoc-b-item-head">
                <span class="apoc-b-item-name">${escHtml(dispTitle)}</span>
                <span class="apoc-v-chip apoc-v-chip-red">${escHtml(pctLabel)}</span>
                ${w.targetWindow ? `<span class="apoc-v-chip apoc-v-chip-gold">${escHtml(w.targetWindow)}</span>` : ''}
              </div>
              <div class="apoc-b-item-body apoc-v-preline">${escHtml(w.liveNote || w.detail)}</div>
            </div>
          `;
          }).join('')}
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
              ${zones.map(z => {
                const isFreshLive = Boolean(z.liveNote && ((db.lastFloor || 0) - (z.updatedFloor || 0)) <= 4);
                const statusChipHtml = isFreshLive
                  ? `<span class="apoc-v-chip apoc-v-chip-gold">实时动态已更新${z.updatedDate ? ` · ${escHtml(z.updatedDate)}` : ''}</span>`
                  : `<span class="apoc-v-chip apoc-v-chip-blue">已落成实景${z.updatedDate ? ` · ${escHtml(z.updatedDate)}` : ''}</span>`;
                return `
                <div class="apoc-b-item">
                  <div class="apoc-b-item-head">
                    <span class="apoc-b-item-name">${escHtml(z.zoneName)}</span>
                    ${statusChipHtml}
                  </div>
                  ${z.liveNote ? `<div class="apoc-b-livenote">▸ 最新实时态势：${escHtml(z.liveNote)}</div>` : ''}
                  ${z.baseSpec ? ((showFull || totalSpecChars <= 240)
                    ? `<div class="apoc-b-item-body apoc-v-preline">${escHtml(z.baseSpec)}</div>`
                    : `<div class="apoc-b-item-body apoc-b-collapsed-hint">${escHtml(z.baseSpec.slice(0, 88))}${z.baseSpec.length > 88 ? ' …' : ''}</div>`
                  ) : ''}
                </div>
              `;
              }).join('')}
            </div>
          </div>
        `);
      }
      builtHtml = blocks.join('');
    }

    const totalEq = eMil.length + eCiv.length;
    const eqChips = [];
    const rankMil = [...eMil].sort((a, b) => scoreEquipImportance(b, true) - scoreEquipImportance(a, true));
    const rankCiv = [...eCiv].sort((a, b) => scoreEquipImportance(b, false) - scoreEquipImportance(a, false));
    if (totalEq <= 28) {
      for (const e of rankMil) eqChips.push(`<span class="apoc-b-eqchip apoc-b-eq-mil">${escHtml(e.model)} × ${escHtml(e.count)}</span>`);
      for (const e of rankCiv) eqChips.push(`<span class="apoc-b-eqchip">${escHtml(e.model)} × ${escHtml(e.count)}</span>`);
    } else {
      const milQuota = Math.min(rankMil.length, 16);
      const civQuota = Math.min(rankCiv.length, 38 - milQuota);
      const shortChipCnt = (s) => {
        const str = String(s || '').trim();
        return str.length > 18 ? str.replace(/[（(][^）)]{10,}[）)]/g, '').trim() : str;
      };
      for (const e of rankMil.slice(0, milQuota)) eqChips.push(`<span class="apoc-b-eqchip apoc-b-eq-mil">${escHtml(e.model)} × ${escHtml(shortChipCnt(e.count))}</span>`);
      for (const e of rankCiv.slice(0, civQuota)) eqChips.push(`<span class="apoc-b-eqchip">${escHtml(e.model)} × ${escHtml(shortChipCnt(e.count))}</span>`);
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

    // Strategic Settlement-Linked Sea / Land / Air Regional Towns & Cities Radar (100% Terrain-Adaptive, Zero Transitional Workshop Clutter)
    const radar = analyzeSettlementPerimeterRadar(db);
    let perimeterHtml = '';
    if (radar.anchors.length > 0) {
      const reqAnchor = opts.selectedAnchorKey || '';
      const activeAnchorObj = radar.anchors.find(a => a.key === reqAnchor) || radar.anchors[0];
      const activeBucket = radar.byAnchor.get(activeAnchorObj.key) || { anchor: activeAnchorObj, nodes: [] };
      const allRingItems = activeBucket.nodes.slice().sort((x, y) => {
        const pa = classifyNodePriority(x.node, isPost).rank, pb = classifyNodePriority(y.node, isPost).rank;
        return pa !== pb ? pa - pb : (y.node.updatedFloor || 0) - (x.node.updatedFloor || 0);
      });

      const dimCounts = {
        all: allRingItems.length,
        sea: allRingItems.filter(x => x.spatial.dims.includes('sea')).length,
        land: allRingItems.filter(x => x.spatial.dims.includes('land')).length,
        air: allRingItems.filter(x => x.spatial.dims.includes('air')).length
      };
      const rawDim = opts.selectedDimFilter || 'all';
      const activeDim = (rawDim !== 'all' && dimCounts[rawDim] > 0) ? rawDim : 'all';
      const filteredRing = activeDim === 'all'
        ? allRingItems
        : allRingItems.filter(x => x.spatial.dims.includes(activeDim));

      const anchorSwitcherHtml = radar.anchors.length > 1 ? `
        <div class="apoc-b-pillbar">
          ${radar.anchors.map(a => {
            const cnt = radar.byAnchor.get(a.key)?.nodes.length || 0;
            const on = a.key === activeAnchorObj.key;
            return `<button type="button" class="apoc-b-pill apoc-b-anchor-pill ${on ? 'active' : ''}" data-anchor="${escHtml(a.key)}">${escHtml(a.label)} (${cnt})</button>`;
          }).join('')}
        </div>` : '';

      const dimButtons = [
        { k: 'all', lbl: `全部周边 (${dimCounts.all})` },
        ...(dimCounts.sea > 0 ? [{ k: 'sea', lbl: `海水路 (${dimCounts.sea})` }] : []),
        ...(dimCounts.land > 0 ? [{ k: 'land', lbl: `陆铁道 (${dimCounts.land})` }] : []),
        ...(dimCounts.air > 0 ? [{ k: 'air', lbl: `空航程 (${dimCounts.air})` }] : [])
      ];
      const dimFilterBarHtml = allRingItems.length > 0 ? `
        <div class="apoc-b-pillbar apoc-b-dimbar">
          ${dimButtons.map(d => `<button type="button" class="apoc-b-pill apoc-b-dim-pill ${d.k === activeDim ? 'active' : ''}" data-dim="${d.k}">${escHtml(d.lbl)}</button>`).join('')}
        </div>` : '';

      const stageBadge = activeAnchorObj.stage === 'built'
        ? `<span class="apoc-v-chip apoc-v-chip-blue">常驻核心聚集点</span>`
        : `<span class="apoc-v-chip apoc-v-chip-gold">已锁定聚集点${activeAnchorObj.pct !== null && activeAnchorObj.pct !== undefined ? ` · ${escHtml(activeAnchorObj.pct)}%` : ''}</span>`;

      const shownRing = showNodes ? filteredRing : filteredRing.slice(0, 6);
      const sharedClusterBannerHtml = (shownRing.length > 0 && shownRing.length < 3 && (activeBucket.coveredBy || activeBucket.coveredReason))
        ? `<div class="apoc-b-radar-empty" style="margin-bottom:6px;padding:6px 10px;">▸ <b>共享邻域态势：</b>「${escHtml(activeAnchorObj.label)}」与邻近聚集点${activeBucket.coveredBy ? `「${escHtml(activeBucket.coveredBy.label)}」` : ''}共享周边市镇棋盘，可切换上方邻近标签查看完整海陆空环。</div>`
        : '';
      const ringCardsHtml = shownRing.length ? `${sharedClusterBannerHtml}
        <div class="apoc-b-grid apoc-b-radar-grid">
          ${shownRing.map(({ node: nd, spatial }) => {
            const pr = classifyNodePriority(nd, isPost);
            const dimChips = spatial.dimLabels.map(dl => {
              const cls = /海|水|渡/.test(dl) ? 'apoc-v-chip-teal' : (/空|航/.test(dl) ? 'apoc-v-chip-gold' : 'apoc-v-chip-blue');
              return `<span class="apoc-v-chip ${cls}">${escHtml(dl)}</span>`;
            }).join('');
            return `
              <div class="apoc-b-item apoc-b-item-node">
                <div class="apoc-b-item-head">
                  ${nd.id ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(nd.id)}</span>` : ''}
                  <span class="apoc-b-item-name">${escHtml(nd.name)}</span>
                  <span class="apoc-v-chip ${pr.chip}">${escHtml(pr.label)}</span>
                </div>
                <div class="apoc-b-item-head apoc-b-vecrow">
                  ${dimChips}
                  ${spatial.cleanVector ? `<span class="apoc-b-vectxt">${escHtml(spatial.cleanVector)}</span>` : ''}
                </div>
                ${nd.threat ? `<div class="apoc-b-item-body"><b>体量与态势：</b>${escHtml([nd.threat, nd.status].filter(Boolean).join(' ｜ '))}</div>` : `<div class="apoc-b-item-body"><b>当前状态：</b>${escHtml(nd.status || '已探明')}</div>`}
                ${nd.assets ? `<div class="apoc-b-item-body"><b>设施与战略价值：</b>${escHtml(nd.assets)}</div>` : ''}
              </div>`;
          }).join('')}
        </div>` : `
        <div class="apoc-b-radar-empty">
          ${(activeBucket.coveredBy || activeBucket.coveredReason)
            ? `<b>核心聚集点「${escHtml(activeAnchorObj.label)}」已与邻近聚集点${activeBucket.coveredBy ? `「${escHtml(activeBucket.coveredBy.label)}」` : ''}共享周边市镇棋盘</b>：当前无须重复测绘独立周边节点，可切换上方邻近聚集点标签查看完整海陆空态势。`
            : `<b>[待测绘] 核心聚集点「${escHtml(activeAnchorObj.label)}」四周海陆空市镇圈待测绘入库</b>：点击上方 <b>【AI全库复检】</b> 按钮（或直接推进下一轮剧情），系统将依据真实世界地理自动测绘入库其四周海/水路、陆/铁道与空域航程内的邻近市镇、渡口、机场与战略态势（已自动排除过渡工坊周边杂讯）。
          ${activeAnchorObj.selfNode?.vector ? `<div class="apoc-b-radar-hint">▸ 当前聚集点方位锚点：${escHtml(activeAnchorObj.selfNode.vector)}</div>` : ''}`}
        </div>`;

      const secondaryFoldHtml = radar.secondaryNodes.length ? `
        <details class="apoc-b-subfold">
          <summary>过渡期日常地点与未选远域备选归档（${radar.secondaryNodes.length} 处 · 已隔离免干扰主棋盘）</summary>
          <div class="apoc-b-grid" style="margin-top:6px;">
            ${radar.secondaryNodes.map(({ node: nd, spatial }) => {
              const pr = classifyNodePriority(nd, isPost);
              return `
                <div class="apoc-b-item apoc-b-item-compact">
                  ${nd.id ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(nd.id)}</span>` : ''}
                  <strong class="apoc-b-inline-title">${escHtml(nd.name)}</strong>
                  <span class="apoc-v-chip ${pr.chip}">${escHtml(pr.label)}</span>
                  <span class="apoc-b-inline-meta">｜${escHtml(spatial.cleanVector || '-')}｜${escHtml(nd.status || '备查')}</span>
                </div>`;
            }).join('')}
          </div>
        </details>` : '';

      perimeterHtml = `
        <div class="apoc-b-sec">
          <div class="apoc-b-sec-title apoc-b-sec-map apoc-b-sec-flex">
            <span>◆ 聚集点联动 · ${escHtml(activeAnchorObj.label)}四周海陆空市镇态势盘 ${stageBadge}</span>
            ${filteredRing.length > 6 ? `<button type="button" class="apoc-b-toggle-nodes">${showNodes ? '收起周边棋盘' : `展开全部 ${filteredRing.length} 处`}</button>` : ''}
          </div>
          ${anchorSwitcherHtml}
          ${dimFilterBarHtml}
          ${ringCardsHtml}
          ${secondaryFoldHtml}
        </div>`;
    } else if (nodeList.length) {
      perimeterHtml = `
        <div class="apoc-b-sec">
          <div class="apoc-b-sec-title apoc-b-sec-map apoc-b-sec-flex">
            <span>◆ 已探明周边环境与外部节点棋盘（共 ${nodeList.length} 处 · 供部署下一步行动）</span>
            ${nodeList.length > 4 ? `<button type="button" class="apoc-b-toggle-nodes">${showNodes ? '收起周边节点' : `展开全部 ${nodeList.length} 处`}</button>` : ''}
          </div>
          <div class="apoc-b-grid">
            ${(showNodes ? nodeList : nodeList.slice(0, 4)).map(nd => {
              const pr = classifyNodePriority(nd, isPost);
              return `
                <div class="apoc-b-item apoc-b-item-node">
                  <div class="apoc-b-item-head">
                    ${nd.id ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(nd.id)}</span>` : ''}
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
        </div>`;
    }

    const baseSummaryText = (builtList.length || wipList.length || nodeList.length)
      ? `全局态势与周边棋盘（实景 ${builtList.length} · 在建 ${wipList.length}${nodeList.length ? ` · 周边 ${nodeList.length}` : ''}）`
      : `全局态势与随行实况（在册 ${activeNpcs.length} 人 · 装备 ${totalEq} 项）`;
    const summaryText = (auditUi && auditUi.state === 'running') ? `${baseSummaryText} · ◆AI核算中` : baseSummaryText;

    const aiCoreOnline = Boolean(db.ai_core && db.ai_core.online);
    if (aiCoreOnline) {
      kpis.push(`<span class="apoc-b-kpi">${escHtml(db.ai_core.name || 'AI中枢')} <b>在线</b></span>`);
    }
    const aiCoreStripHtml = aiCoreOnline ? `
      <div class="apoc-b-aicore">◆ <b>${escHtml(db.ai_core.name || '离线AI中枢')} · 遥测巡检与量化中枢（${escHtml(db.ai_core.hardware || '离线主机集群')}）：</b>${escHtml([db.ai_core.network, db.ai_core.task, db.ai_core.calibration].filter(Boolean).join(' ｜ ') || '跨据点遥测巡检与工程量化执行待命')}</div>` : '';

    const auditStripHtml = auditUi ? `
      <div class="apoc-audit-bar apoc-audit-${escHtml(auditUi.state || 'idle')}">
        <span class="apoc-audit-badge">${escHtml(auditUi.badge || '双层复检已就绪')}</span>
        <span class="apoc-audit-msg">${escHtml(auditUi.summary || `每轮本地 #ID 硬锁 ＋ 每 ${AUDIT_INTERVAL_ROUNDS} 轮后台 AI 书记员九维账本与周边测绘核算`)}</span>
        <span class="apoc-audit-actions">
          <button type="button" class="apoc-audit-btn apoc-audit-run" ${auditUi.state === 'running' ? 'disabled' : ''}>${auditUi.state === 'running' ? '复检中…' : 'AI全库复检'}</button>
          ${auditUi.canUndo ? '<button type="button" class="apoc-audit-btn apoc-audit-undo">撤回上次修正</button>' : ''}
        </span>
      </div>` : '';

    return `
      <summary>${summaryText}</summary>
      <div class="apoc-b-wrap">
        ${auditStripHtml}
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

  function renderVaultHtmlCore(db, reqTab = 'npcs', rawQuery = '', auditUi = null) {
    ensureAllEntityIds(db);
    const q = String(rawQuery || '').trim().toLowerCase();
    const matchQ = (txt) => !q || String(txt || '').toLowerCase().includes(q);
    const isPost = db._postOutbreakFloor >= 0;

    const npcs = Object.values(db.npcs)
      .filter(n => !n.archived && matchQ(`${n.id || ''} ${n.name} ${n.heritage || ''} ${n.role} ${n.org} ${n.location} ${n.personality || ''} ${n.voice || ''} ${n.note || ''}`))
      .sort((a, b) => (b.updatedFloor || 0) - (a.updatedFloor || 0));
    const tCiv = Object.values(db.teams_civ).filter(t => matchQ(`${t.id || ''} ${t.name} ${t.category} ${t.leader} ${t.location} ${t.duty}`));
    const tMil = Object.values(db.teams_mil).filter(t => matchQ(`${t.id || ''} ${t.name} ${t.branch} ${t.commander} ${t.deployment} ${t.gear}`));
    const eCiv = Object.values(db.equips_civ)
      .filter(e => matchQ(`${e.id || ''} ${e.model} ${e.category} ${e.spec} ${e.location}`))
      .sort((a, b) => scoreEquipImportance(b, false) - scoreEquipImportance(a, false));
    const eMil = Object.values(db.equips_mil)
      .filter(e => matchQ(`${e.id || ''} ${e.model} ${e.category} ${e.loadout} ${e.location}`))
      .sort((a, b) => scoreEquipImportance(b, true) - scoreEquipImportance(a, true));
    const sites = Object.values(db.sites)
      .filter(s => matchQ(`${s.id || ''} ${s.siteName} ${s.zoneName} ${s.detail}`))
      .sort((a, b) => (a.stage === b.stage ? ((b.pct ?? -1) - (a.pct ?? -1)) : (a.stage === 'built' ? -1 : 1)));
    const nodes = Object.values(db.nodes || {})
      .sort((a, b) => {
        const pa = classifyNodePriority(a, isPost).rank, pb = classifyNodePriority(b, isPost).rank;
        return pa !== pb ? pa - pb : (b.updatedFloor || 0) - (a.updatedFloor || 0);
      })
      .filter(n => matchQ(`${n.id || ''} ${n.name} ${n.vector} ${n.threat} ${n.assets} ${n.status}`));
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

    const splitChipDetail = (raw) => {
      const s = String(raw || '').trim();
      const m = s.match(/^([^（(]{1,20})\s*[（(]([^）)]{14,})[）)](.*)$/);
      if (m) return { head: (m[1] + (m[3] || '')).trim(), note: m[2].trim() };
      return { head: s, note: '' };
    };
    let bodyHtml = '';
    if (resolvedTab === 'npcs') {
      bodyHtml = npcs.length ? npcs.map(n => {
        const speechHint = n.voice || buildNpcSpeechGuide(n);
        const showRecordDate = Boolean(n.updatedDate && ((db.lastFloor || 0) - (n.updatedFloor || 0)) >= 6);
        const scSplit = splitChipDetail(n.score);
        return `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${n.id ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(n.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(n.name)}</span>
            ${n.genderAge ? `<span class="apoc-v-chip">${escHtml(n.genderAge)}</span>` : ''}
            ${n.heritage ? `<span class="apoc-v-chip apoc-v-chip-teal">${escHtml(n.heritage)}</span>` : ''}
            ${n.tier ? `<span class="apoc-v-chip apoc-v-chip-gold">${escHtml(n.tier)}</span>` : ''}
            ${scSplit.head ? `<span class="apoc-v-chip apoc-v-chip-blue">${escHtml(scSplit.head)}</span>` : ''}
            ${showRecordDate ? `<span class="apoc-v-chip">记录于 ${escHtml(n.updatedDate)}</span>` : ''}
          </div>
          <div class="apoc-v-meta">职务：${escHtml(n.role || '-')} ｜ 所属：${escHtml(n.org || '-')} ｜ 位置：${escHtml(n.location || '-')}${scSplit.note ? ` ｜ 关系备注：${escHtml(scSplit.note)}` : ''}</div>
          ${n.look ? `<div class="apoc-v-row">外貌：${escHtml(n.look)}</div>` : ''}
          ${(n.personality || speechHint) ? `<div class="apoc-v-row">性格与语态：${escHtml([n.personality, speechHint].filter(Boolean).join(' ｜ '))}</div>` : ''}
          ${n.note ? `<div class="apoc-v-row">最新近况${showRecordDate ? `（${escHtml(n.updatedDate)}）` : ''}：${escHtml(n.note)}</div>` : (!n.personality && n.trait ? `<div class="apoc-v-row">性格/近况：${escHtml(n.trait)}</div>` : '')}
          ${!isMinorNpc(n) && hasNsfwContent(n.nsfw) ? `
            <details class="apoc-v-nsfw">
              <summary>私密各部位微距档案（平时对正剧隔离，仅亲密回合解锁）</summary>
              <div class="apoc-v-nsfw-body">
                ${NSFW_PART_SCHEMA.filter(p => n.nsfw.parts && n.nsfw.parts[p.key]).map(p => `
                  <div class="apoc-v-nsfw-part"><span class="apoc-v-nsfw-lbl">${escHtml(p.label)}</span><span class="apoc-v-nsfw-val">${escHtml(n.nsfw.parts[p.key])}</span></div>
                `).join('')}
                ${n.nsfw.anatomy ? `<div class="apoc-v-nsfw-part"><span class="apoc-v-nsfw-lbl">补充生理特征</span><span class="apoc-v-nsfw-val">${escHtml(n.nsfw.anatomy)}</span></div>` : ''}
                ${(n.nsfw.stage || n.nsfw.originStage) ? `<div class="apoc-v-nsfw-part"><span class="apoc-v-nsfw-lbl">进展与名分锁</span><span class="apoc-v-nsfw-val">${escHtml(formatNsfwStageDisplay(n.nsfw))}</span></div>` : ''}
                ${n.nsfw.traits ? `<div class="apoc-v-nsfw-part"><span class="apoc-v-nsfw-lbl">敏感带与癖好</span><span class="apoc-v-nsfw-val">${escHtml(n.nsfw.traits)}</span></div>` : ''}
              </div>
            </details>` : ''}
        </div>`;
      }).join('') : '<div class="apoc-v-empty">暂无匹配人物档案</div>';
    } else if (resolvedTab === 'teams_civ') {
      bodyHtml = tCiv.length ? tCiv.map(t => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${t.id ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(t.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(t.name)}</span>
            <span class="apoc-v-chip">${escHtml(t.category)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">${escHtml(splitChipDetail(t.count || '专班').head)}</span>
            <span class="apoc-v-chip apoc-v-chip-blue">${escHtml(t.state || '在岗')}</span>
          </div>
          <div class="apoc-v-meta">负责人：${escHtml(t.leader || '-')} ｜ 驻地：${escHtml(t.location || '-')}${splitChipDetail(t.count).note ? ` ｜ 编制备注：${escHtml(splitChipDetail(t.count).note)}` : ''}</div>
          ${t.duty ? `<div class="apoc-v-row">核心职能与产出：${escHtml(t.duty)}</div>` : ''}
        </div>`).join('') : '<div class="apoc-v-empty">暂无匹配民事团队</div>';
    } else if (resolvedTab === 'teams_mil') {
      bodyHtml = tMil.length ? tMil.map(t => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${t.id ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(t.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(t.name)}</span>
            <span class="apoc-v-chip apoc-v-chip-red">${escHtml(t.branch)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">${escHtml(splitChipDetail(t.strength || '在编').head)}</span>
            <span class="apoc-v-chip apoc-v-chip-blue">${escHtml(t.readiness || '战备')}</span>
          </div>
          <div class="apoc-v-meta">主官：${escHtml(t.commander || '-')} ｜ 驻防/任务：${escHtml(t.deployment || '-')}${splitChipDetail(t.strength).note ? ` ｜ 兵力备注：${escHtml(splitChipDetail(t.strength).note)}` : ''}</div>
          ${t.duty ? `<div class="apoc-v-row">防务职责：${escHtml(t.duty)}</div>` : ''}
          ${t.gear ? `<div class="apoc-v-row">配属重装：${escHtml(t.gear)}</div>` : ''}
        </div>`).join('') : '<div class="apoc-v-empty">暂无匹配武装团队</div>';
    } else if (resolvedTab === 'equips_civ') {
      bodyHtml = eCiv.length ? eCiv.map(e => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${e.id ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(e.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(e.model)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">数量 ${escHtml(splitChipDetail(e.count).head)}</span>
            <span class="apoc-v-chip">${escHtml(e.category)}</span>
          </div>
          <div class="apoc-v-meta">部署位置：${escHtml(e.location || '-')} ${splitChipDetail(e.count).note ? `｜ 数量备注：${escHtml(splitChipDetail(e.count).note)} ` : ''}${e.spec ? `｜ 规格：${escHtml(e.spec)}` : ''}</div>
        </div>`).join('') : '<div class="apoc-v-empty">暂无匹配民用设备</div>';
    } else if (resolvedTab === 'equips_mil') {
      bodyHtml = eMil.length ? eMil.map(e => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${e.id ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(e.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(e.model)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">数量 ${escHtml(splitChipDetail(e.count).head)}</span>
            <span class="apoc-v-chip apoc-v-chip-red">${escHtml(e.category)}</span>
            ${e.originCiv ? `<span class="apoc-v-chip apoc-v-chip-blue">民改军</span>` : ''}
          </div>
          <div class="apoc-v-meta">部署归属：${escHtml(e.location || '-')} ${splitChipDetail(e.count).note ? `｜ 数量备注：${escHtml(splitChipDetail(e.count).note)} ` : ''}${e.loadout ? `｜ 挂载参数：${escHtml(e.loadout)}` : ''}</div>
        </div>`).join('') : '<div class="apoc-v-empty">暂无匹配军用设备</div>';
    } else if (resolvedTab === 'sites') {
      bodyHtml = sites.length ? sites.map(s => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${s.id ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(s.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(s.siteName)} · ${escHtml(s.zoneName)}</span>
            <span class="apoc-v-chip ${s.stage === 'wip' ? 'apoc-v-chip-red' : 'apoc-v-chip-blue'}">${s.stage === 'wip' ? (s.pct !== null && s.pct !== undefined ? `进行中 ${escHtml(s.pct)}%` : '进行中队列') : `已落成实景${s.updatedDate ? ` · ${escHtml(s.updatedDate)}` : ''}`}</span>
            ${s.stage === 'wip' && s.targetWindow ? `<span class="apoc-v-chip apoc-v-chip-gold">${escHtml(s.targetWindow)}</span>` : ''}
          </div>
          ${s.stage === 'built' && s.liveNote ? `<div class="apoc-b-livenote">▸ 最新实时态势：${escHtml(s.liveNote)}</div>` : ''}
          <div class="apoc-v-row apoc-v-preline">${escHtml(s.stage === 'built' ? (s.baseSpec || s.detail) : s.detail)}</div>
        </div>`).join('') : '<div class="apoc-v-empty">暂无匹配空间与实景记录</div>';
    } else if (resolvedTab === 'nodes') {
      bodyHtml = nodes.length ? nodes.map(nd => {
        const pr = classifyNodePriority(nd, isPost);
        const sp = parseNodeTransportDimensions(nd);
        return `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${nd.id ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(nd.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(nd.name)}</span>
            ${sp.explicitAnchor ? `<span class="apoc-v-chip apoc-v-chip-blue">@${escHtml(sp.explicitAnchor)}</span>` : ''}
            ${sp.dimLabels.map(dl => `<span class="apoc-v-chip apoc-v-chip-teal">${escHtml(dl)}</span>`).join('')}
            <span class="apoc-v-chip ${pr.chip}">${escHtml(pr.label)}</span>
            ${sp.cleanVector ? `<span class="apoc-v-chip">${escHtml(sp.cleanVector)}</span>` : ''}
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
          <input type="text" class="apoc-v-search" placeholder="筛选 #ID / 姓名 / 节点 / 团队 / 装备型号 / 空间..." value="${escHtml(rawQuery)}">
          <button type="button" class="apoc-v-rescan apoc-audit-run" ${auditUi?.state === 'running' ? 'disabled' : ''}>${auditUi?.state === 'running' ? '复检中…' : 'AI复检'}</button>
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
  // Block-Aligned Stepped Cache Window — Golden Tier (18~30 Rounds + Pinned Floor 1 Dossier)
  // - Balances 95% Implicit Cache discount ($0.15/1M) with low cold-start cost ($0.38 vs $0.92) after >5min reading pauses
  // - 8-table #ID RAG handles all long-term structured memory beyond 30 rounds with 0% detail loss
  // - Pure static conversation char ceiling (excludes dynamic @Depth 0/1/2 injections) + Monotonic Ratchet
  // =========================================================================
  const STEP_BASE_MSGS = 36;          // 18 full rounds baseline verbatim prose (~120K-180K Chinese chars)
  const STEP_JUMP_MSGS = 24;          // 12 full rounds per cache step (breathes 18 -> 30 rounds = 36 -> 60 msgs)
  const STEP_SAFE_MAX_CHARS = 320000; // Pure static prefix+conv ceiling (~200K tokens)
  const STEP_PER_MSG_CAP_CHARS = 6000; // Prevents unstripped depth=1 panels from causing turn-to-turn char shrinkage

  let steppedWindowRatchet = { anchorSig: '', convLen: 0, dropConvCount: 0 };

  function resetSteppedWindowRatchet() {
    steppedWindowRatchet = { anchorSig: '', convLen: 0, dropConvCount: 0 };
  }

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
    const useRatchet = opts.useRatchet !== false;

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

    const anchorMsg = apiChat[pinnedEnd - 1];
    const anchorText = typeof anchorMsg?.content === 'string' ? anchorMsg.content.slice(0, 96) : '';
    const anchorSig = `${pinnedEnd}:${anchorText.length}:${anchorText}`;

    const tail = apiChat.slice(pinnedEnd);
    const convIndices = [];
    for (let i = 0; i < tail.length; i++) {
      const r = tail[i]?.role;
      if (r === 'user' || r === 'assistant') convIndices.push(i);
    }

    let dropConvCount = 0;
    if (convIndices.length > baseKeep + stepJump) {
      const excess = convIndices.length - baseKeep;
      const steps = Math.floor((excess - 1) / stepJump);
      dropConvCount = steps * stepJump;
    }

    // Strictly sum ONLY static leading prompts + real user/assistant conversation messages (capped per msg)
    // Excludes dynamic mid-chat role==='system' injections (@Depth 2 WB, @Depth 1 RAG, @Depth 0 checklist) so fluctuating RAG sizes never trigger oscillation!
    const calcPureStaticChars = (dc) => {
      let sum = 0;
      for (let i = 0; i < pinnedEnd; i++) sum += getApiMsgCharLen(apiChat[i]);
      for (let c = dc; c < convIndices.length; c++) {
        sum += Math.min(getApiMsgCharLen(tail[convIndices[c]]), STEP_PER_MSG_CAP_CHARS);
      }
      return sum;
    };
    while (dropConvCount + stepJump < convIndices.length - Math.min(baseKeep, 24) && calcPureStaticChars(dropConvCount) > maxChars) {
      dropConvCount += stepJump;
    }

    // Monotonic forward ratchet: never jump backward to an earlier cut point during forward gameplay or same-floor swipe/regen
    if (useRatchet) {
      if (steppedWindowRatchet.anchorSig === anchorSig && convIndices.length >= steppedWindowRatchet.convLen) {
        if (steppedWindowRatchet.dropConvCount > dropConvCount && steppedWindowRatchet.dropConvCount < convIndices.length - 20) {
          dropConvCount = steppedWindowRatchet.dropConvCount;
        }
      }
    }

    if (dropConvCount <= 0) {
      if (useRatchet) {
        steppedWindowRatchet = { anchorSig, convLen: convIndices.length, dropConvCount: 0 };
      }
      return { trimmed: false, dropped: 0, anchorConvOffset: 0, keptConvMsgs: convIndices.length };
    }

    const pinnedLastRole = pinnedEnd > firstConvIdx ? apiChat[pinnedEnd - 1]?.role : null;
    if (pinnedLastRole === 'user' && tail[convIndices[dropConvCount]]?.role === 'user' && dropConvCount + 1 < convIndices.length) {
      dropConvCount += 1;
    }

    const tailCutIdx = convIndices[dropConvCount];
    if (!tailCutIdx || tailCutIdx <= 0) {
      return { trimmed: false, dropped: 0, anchorConvOffset: 0, keptConvMsgs: convIndices.length };
    }

    if (useRatchet) {
      steppedWindowRatchet = { anchorSig, convLen: convIndices.length, dropConvCount };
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

  // =========================================================================
  // 4D Deterministic State × Intent Worldbook Micro-Module Router (26 Atomic Modules)
  // - Eliminates scan_depth=3 false triggers from CoT, panels, & unselected Action Cards
  // - Hard Gates: Era × Paradigm/Scale × Active-Intent × Clean-Domain
  // =========================================================================
  const ACTIVE_GUN_PERMIT_INTENT_RE = /(?:买枪|购枪|持枪|枪店|枪械|枪支|步枪|卡宾枪|手枪|霰弹枪|狙击枪|冲锋枪|左轮|机枪|重机枪|高炮|迫击炮|火炮|火箭筒|防空导弹|便携防空|单兵防空|装甲车|步战车|步兵火力|轻重.*火力|重火力|军规弹药|百万发.*弹|弹药.*(?:采购|货源|采买|锁定|囤)|实弹靶场|靶场.*(?:练|射|打)|FFL|PAL|RPAL|狩猎执照|狩猎证|狩猎安全|枪证|持枪证|消音器|军火|军火商|防务经纪|防务展|私营防务|私营安保|防务承包|军用设备|军用装备|军备|军品|军购|防务装备|制式武器|重武器|弹药采购|灰线[^，。；\n]{0,6}(?:军|武|防务|弹|枪|采购|拿货|交割|渠道)|灰市.*(?:军|武|防务|弹)|暗线.*(?:资金|采购|拿货|交割|军|武)|黑市.*(?:买枪|枪|军|武|弹)|武器采购|验货仓|保税军械|PMSC)/i;

  function purifySceneFor4DRouter(prevAiMes) {
    if (!prevAiMes) return '';
    let s = String(prevAiMes);
    // Strip CoT, Delta, Vault/Base UI roots, Undercurrent boilerplate, and ALL unselected Action Cards!
    s = s
      .replace(/<details\b[^>]*apoc-(?:cot|delta|vault-root|base-overview-root)[^>]*>[\s\S]*?<\/details>/gi, '')
      .replace(/<div\b[^>]*apoc-(?:undercurrent|act)[^>]*>[\s\S]*?<\/div>/gi, '')
      .replace(/```[1-9][\s\S]*?```/g, '')
      .replace(/```Delta[\s\S]*?```/gi, '');
    const rawBar = (s.match(/<div\b[^>]*apoc-bar[^>]*>([\s\S]*?)<\/div>/i) || [])[1] || '';
    const barM = rawBar.replace(/✦\s*战力[^｜|]+/g, '').trim();
    const coordM = (s.match(/\*\*当前坐标\*\*[：:]\s*([^\n]+)/) || [])[1] || '';
    const prosePart = (s.split(/\n---\s*\n/)[0] || '').replace(/<details[\s\S]*?<\/details>/gi, '').trim();
    return [barM, coordM, prosePart.slice(-900)].filter(Boolean).join('\n');
  }

  function compute4DWorldbookRouteSeed(db, opts = {}) {
    const rawUser = String(opts.userQuery || '').trim();
    const prevAi = String(opts.prevAiMes || '');
    const parsed = opts.parsedAction || parseActionCardSelection(rawUser, prevAi, db);
    const activeIntent = String(parsed.resolvedQuery || rawUser).trim();
    const cleanScene = purifySceneFor4DRouter(prevAi);
    const isTurn1 = !db || isDbEmpty(db);
    const intentForScan = isTurn1
      ? activeIntent.replace(/【世界观与时间轴载入】[\s\S]*?(?=\n【主角|$)/g, '').trim()
      : activeIntent;

    // 1. Dimension 1 — Hard Era Gate (diffD0 relative to 2019-08-18)
    let diffD0 = 0;
    const anchorUtc = db ? (db.currentUtc ?? db.firstUtc) : null;
    if (anchorUtc !== null && anchorUtc !== undefined) {
      diffD0 = Math.round((anchorUtc - D0_UTC_MS) / 86400000);
    } else if (db && db._postOutbreakFloor >= 0) {
      diffD0 = 10;
    } else {
      const explicitAnchorDm = activeIntent.match(/开局时间锚点[：:]\s*(20\d{2})[.年/-](\d{1,2})[.月/-](\d{1,2})/);
      const dm = explicitAnchorDm || activeIntent.match(/(20\d{2})[.年/-](\d{1,2})[.月/-](\d{1,2})/);
      const dTagM = activeIntent.match(/\bD([+-]\d+)\b/i);
      if (dm) {
        const u = Date.UTC(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]));
        diffD0 = Math.round((u - D0_UTC_MS) / 86400000);
      } else if (dTagM) {
        diffD0 = Number(dTagM[1]);
      } else if (/(?:两年|一年|半年|灾前|和平期|筹备期)/.test(activeIntent)) {
        diffD0 = -365;
      }
    }

    // Check if an active time-skip crosses into the D-14..D+15 outbreak window (handles both exact & Pattern B fuzzy previews)
    const previewSkip = (!isTurn1 && db) ? computeTimeSkipPreview(db, activeIntent) : '';
    const allPreviewDs = [...previewSkip.matchAll(/D([+-]\d+)/g)].map(m => Number(m[1])).filter(isFinite);
    const effectiveEndD0 = allPreviewDs.length ? Math.max(...allPreviewDs) : diffD0;
    const exactDeltaM = previewSkip.match(/精确跨度=(\d+)天/);
    const fuzzyDeltas = [...previewSkip.matchAll(/→跨(\d+)天/g)].map(m => Number(m[1])).filter(isFinite);
    const skipDeltaDays = exactDeltaM ? Number(exactDeltaM[1]) : (fuzzyDeltas.length ? Math.max(...fuzzyDeltas) : 0);

    const maxD0 = Math.max(diffD0, effectiveEndD0);
    const allowPreOutbreak = diffD0 < 0;
    const isCriticalWindow = (diffD0 <= 15 && maxD0 >= -14);
    const allowOutbreakUrban = maxD0 >= -2;
    const allowPostWasteland = maxD0 >= 0;

    // 2. Dimension 2 — Hard Paradigm & Scale Gate (0% supernatural leakage on mortal saves!)
    const turn1NoSys = isTurn1 && /(?:无外挂系统|无系统|纯凡人)/.test(intentForScan);
    const turn1Mortal = isTurn1 && /(?:纯凡人|无超凡能力|无异能)/.test(intentForScan);
    const hasSystem = Boolean(
      db?._hasAnySystem ||
      db?._hasDailyCheckIn ||
      (isTurn1 && !turn1NoSys && /(?:［\s*系统|\[\s*系统|系统［|系统\s*\[|打卡系统|签到系统|商城系统|成就系统|里程碑系统|红警|基地车|返利系统|词条|领主系统|招募系统|盲盒系统)/.test(intentForScan))
    );
    const hasBlackTech = Boolean(db?._hasStarkTech || (isTurn1 && BLACK_TECH_RE.test(intentForScan)));
    const aiCoreOnline = Boolean(db?.ai_core && db.ai_core.online);
    const hasSuperOrSpace = Boolean(
      db?._hasSuperpowerOrBloodline ||
      db?._hasStorageSpace ||
      (isTurn1 && !turn1Mortal && (SUPERPOWER_OR_BLOODLINE_RE.test(intentForScan) || STORAGE_SPACE_RE.test(intentForScan)))
    );

    const worthBlob = `${db?.player_ledger?.netWorth || ''} ${db?._latestNetWorthStr || ''} ${isTurn1 ? intentForScan : ''}`;
    const isHighCapital = /(?:\d+(?:\.\d+)?\s*亿(?!\s*(?:日元|韩元|越南盾|印尼盾|人口|平米|平方|美元债))|[1-9]\d{3,}\s*万(?!\s*(?:日元|韩元|越南盾|印尼盾|人口|面积|平米|平方))|(?<!\d)千万(?!不要|别|日元|韩元|越南盾|印尼盾|人口|平米|平方)|家族办公室|离岸|控股|财团|私行|全款买岛)/.test(worthBlob);
    const anchors = db ? detectStrategicAnchorSettlements(db) : [];
    const hasMacroSettlement = anchors.length > 0 || /(?:买岛|购岛|全岛|\d{3,}\s*英亩|要塞|地下城|五千人|千人|四区|多区|深水港|重型跑道)/.test(`${intentForScan}\n${cleanScene}`);

    const teamCount = db ? (Object.keys(db.teams_civ || {}).length + Object.keys(db.teams_mil || {}).length) : 0;
    const hasPolityScale = teamCount >= 3 || /(?:宪章|法典|工分|配给|流民|收容|小镇|城邦|居民|百业|税制|议会|治安法庭|\d{3,4}\s*人)/.test(`${intentForScan}\n${cleanScene}`);

    const routeSet = new Set();

    // 3. Dimension 3 — Active-Intent Exclusive Locks (A4 Peacetime Guns & I NSFW)
    const nsfwActive = !parsed.soloDegraded56 && detectNsfwIntent(intentForScan);
    if (nsfwActive) {
      routeSet.add('I');
    }
    if (allowPreOutbreak && ACTIVE_GUN_PERMIT_INTENT_RE.test(intentForScan)) {
      routeSet.add('A4');
    }

    // Paradigm H1~H4 Routing
    if (hasSystem) {
      const isMultiDayOrSysIntent = Boolean(previewSkip) || !db?._todayCheckedIn || isTurn1 ||
        /(?:打卡|签到|系统|商城|积分|兑换|抽奖|词条|里程碑|返利|推进至|跨过|次日|明早|明晨|明日|明天|明晚|明夜|明午|后天|翌日|次晨|睡到)/.test(intentForScan);
      if (isMultiDayOrSysIntent) routeSet.add('H1');
    }
    if (hasBlackTech) {
      if (isTurn1 || /(?:工坊|车间|研发|立项|母机|反应堆|聚变|战甲|外骨骼|反重力|蓝图|制造|切削|3D打印|算力|机房|报建|分包|设计|改装)/.test(`${intentForScan}\n${cleanScene}`)) {
        routeSet.add('H2');
      }
    }
    if (aiCoreOnline || (hasBlackTech && /(?:AI|人工智能|智脑|智能中枢|副脑|红后|MOSS|服务器集群|液冷集群)/i.test(`${intentForScan}\n${cleanScene}`))) {
      routeSet.add('H3');
    }
    if (hasSuperOrSpace) {
      if (isTurn1 || (db?._hasStorageSpace && routeSet.has('A4')) || /(?:特训|训练|血脉|异能|权能|电磁|念力|重力|靶场|交火|战斗|清剿|突围|(?:储物|随身|次元|异|折叠)空间|空间(?:异能|内|取出|存入|收容)|存入|取出|收入空间|收进空间|释放)/.test(`${intentForScan}\n${cleanScene}`)) {
        routeSet.add('H4');
      }
    }

    // 4. Dimension 4 — Clean-Domain Top-K Scoring (Active Intent weighted 3x over Clean Scene; passive bonus only amplifies real hits unless passiveAlways)
    const candidates = [];
    const scorePair = (code, re, bonus = 0, passiveAlways = false) => {
      const actHits = (intentForScan.match(new RegExp(re.source, 'gi')) || []).length;
      const scnHits = (cleanScene.match(new RegExp(re.source, 'gi')) || []).length;
      const effBonus = (passiveAlways || actHits + scnHits > 0) ? bonus : 0;
      const sc = effBonus + actHits * 12 + Math.min(scnHits, 3) * 3;
      if (sc > 0) candidates.push({ code, sc });
    };

    const pendingRecruitWips = detectPendingRecruitmentWips(db);
    const hasRecruitOrTimeWake = pendingRecruitWips.length > 0 && (
      Boolean(previewSkip) ||
      /(?:猎头|招募|招聘|挖角|雇佣|聘请|终面|面试|签约|入职|报到|到岗|团队|主管|总监|班底)/.test(intentForScan)
    );

    if (allowPreOutbreak) {
      const a1Re = /(?:房东|物业|租房|退租|公寓|宿舍|小额贷|信用卡|网贷|抵押|超市|囤货|采买|便利店|辞职|请假|快递|学籍|签到听课)/;
      if (!isHighCapital || a1Re.test(intentForScan)) {
        scorePair('A1', a1Re, (!isHighCapital && diffD0 < 0) ? 8 : 0);
      }
      // Once a macro settlement is established, A2 only activates when activeIntent itself touches finance/M&A/tax/legal (cuts off previous turn's lawyer scene inertia!)
      const a2Re = /(?:资本|金融|做空|期货|期权|美股|波动率|比特币|以太坊|矿场|律所|律师|税筹|离岸|私行|信托|买岛|购岛|过户|尾款|定金|尽调|置地|收购|并购|海关|管制|实体设立|空壳公司|离岸账户|跨境汇款|结汇|外贸|保税|大宗商品)/;
      if (!hasMacroSettlement || a2Re.test(intentForScan)) {
        scorePair('A2', a2Re, 0);
      }
      const forceA3 = hasRecruitOrTimeWake && skipDeltaDays >= 7;
      if (forceA3) {
        routeSet.add('A3');
      } else {
        scorePair('A3', /(?:猎头|招募|招聘|挖角|雇佣|聘请|人选|背调|保密协议|NDA|终面|面试|签约入职|入职|护照|双籍|签证|移民|居留|工签|绿卡|终审|团建|发薪)/, hasRecruitOrTimeWake ? 18 : 0);
      }
    } else if (hasRecruitOrTimeWake) {
      routeSet.add('G3');
    }

    if (isCriticalWindow) {
      const d1Cross = (diffD0 <= 15 && maxD0 >= -4) || (diffD0 < -14 && maxD0 >= -14);
      const d1Bonus = d1Cross ? 18 : 10;
      scorePair('D1', /(?:警报|弹窗|WEA|J-Alert|Alert Ready|封控|停航|熔断|挤兑|抢购|断网|停电|停水|8月4日|8月18日|爆发|戒严|急诊爆满|宵禁)/, d1Bonus, d1Cross);
    }
    if (allowOutbreakUrban) {
      scorePair('D2', /(?:逃生|突围|潜行|(?<!和风|中轴|居住|商业|生态)街区|楼道|消防斧|撬棍|搜刮|拾荒|便利店|药店|五金店|宠物医院|兽医|迷你仓|引怪|防咬|破门)/, diffD0 >= 0 && diffD0 <= 15 && !hasMacroSettlement ? 12 : 0);
    }

    // B1 / B2 / B3 Settlement Construction & Hard Reality
    if (!hasMacroSettlement) {
      scorePair('B1', /(?:公寓|安全屋|防盗门|封窗|浴缸蓄水|静音发电|一氧化碳|楼道封堵|独栋加固|室内避难)/, diffD0 >= 0 && diffD0 <= 10 ? 6 : 0);
    }
    scorePair('B2', /(?:庄园|山谷|农庄|小型掩体|地堡|冻土|保温|地源热泵|水井|双水源|化粪池|排污|暖通|主楼.*层|副楼|围墙|铁丝网|光伏|蓄电|柴发|地暖|冷库|水塔|净水|蓄水池)/, 0);
    scorePair('B3', /(?:全岛|海岛|\d{2,5}\s*(?:英亩|公顷|平方公里)|要塞|多区|核心区|防务港|干船坞|重型跑道|机库|小镇.*管网|轻工业区|重工业|防爆隔离|(?:多线|分标段|全线|\d+线|十[二]?线).*动工|总基建|基建|竣工|封顶|土建|一期|二期|水电站|大坝|抽水蓄能|混凝土|围界|哨塔|工地)/, hasMacroSettlement ? 2 : 0);

    // C1 / C2 / C3 Mobility & Logistics
    scorePair('C1', /(?:越野车|重卡|皮卡|房车|装甲车|SUV|车队|高速|公路|加油站|抽油|死车|清障|防滑链|爆胎|油耗|油罐车|拖车|工程车|挖掘机|推土机|改装车|防撞梁)/, 0);
    scorePair('C2', /(?:火车|列车|铁路|铁轨|铁道|内燃机车|货运站|编组站|道岔|公铁两用|车皮|压轨|枕木|钢轨|机务段|车厢|专列|铁道线|短支线)/, 0);
    scorePair('C3', /(?:湾流|大力神|L-100|公务机|运输机|直升机|水上飞机|固定翼|机场|航油|Jet-A|起降|飞赴|航线|跑道|游艇|快艇|驳船|滚装|轮渡|货轮|破冰船|海运|渡口|海峡|泊位|码头|船队|机队|锚地|集装箱)/, 0);

    // E1 / E2 Medical & Virology
    const e1Re = diffD0 >= -14
      ? /(?:急救|外伤|止血|清创|缝合|手术|骨折|气胸|抗生素|感染(?!体)|咬伤|抓伤|高烧|霍乱|防疫|隔离|检疫|医生|护士|外科|医院|诊所|伤员|输血|ICU|消杀|麻醉)/
      : /(?:急救|外伤|止血|清创|缝合|手术|骨折|气胸|抗生素|感染(?!体)|咬伤|抓伤|高烧|霍乱|防疫|医生|护士|外科|医院|诊所|伤员|输血|ICU|消杀|麻醉)/;
    scorePair('E1', e1Re, 0);
    scorePair('E2', /(?:病毒|BSL|P-0|毒株|实验站|隔离实验|测序|抗体|疫苗|血清|阻断剂|PEP|(?:细胞|毒株)?培养(?:基)?|离心机|动物实验|生物安全|冻存|灭活|突变|基因)/, 0);

    // F1 / F2 Infected Ecology, Disasters & Tactical Combat
    if (allowPostWasteland || maxD0 >= -7) {
      scorePair('F1', /(?:丧尸|感染体|行尸|尸潮|尸群|疾行体|胀尸|酸蚀体|畸行体|暴君|核电站|化工厂|毒气|辐射|柴油菌|腐败|冻僵|尸臭|变异|进化|极寒|暴雪)/, diffD0 >= 0 ? 2 : 0);
    }
    const f2Re = /(?:交火|枪战|清剿|清场|突击|狙击|CQB|消音|亚音速|弹药基数|合成营|防卫营|特遣|火力掩护|迫击炮|近防炮|防空|巡逻防线|伏击|侦察|拉练|演习|哨兵|防线|布防|增援|炮击|无人机侦察)/;
    if (allowOutbreakUrban || f2Re.test(intentForScan)) {
      scorePair('F2', f2Re, 0);
    }

    // G1 / G2 / G3 Factions, Barter & Polity Governance
    if (maxD0 >= 0) {
      scorePair('G1', /(?:军阀|掠夺者|帮派|官方安全区|国民警卫队|财阀避难所|教团|流民|难民|俘虏|审讯|外交|结盟|幸存者|求援|广播|电台|谈判|收编|势力和谈)/, 0);
    }
    if (maxD0 >= 1) {
      scorePair('G2', /(?:黑市|商队|以物易物|易物|汇率|硬通货|贸易站|前哨交易|悬赏|交易|换购|物资交换|烟酒|抗生素换)/, 0);
    }
    if (maxD0 >= 1 && hasPolityScale) {
      scorePair('G3', /(?:宪章|律法|法典|工分|信用点|配给|抚养比|治安|法庭|学徒|学校|民生|小镇.*人口|士气|派系|婚姻|户籍|百业|议会|人口普查|积分制|奖惩)/, diffD0 >= 30 ? 2 : 0);
    }

    // J1 / J2 Self-Sufficiency Agriculture & Industrial Re-production
    scorePair('J1', /(?:农业|农牧|立体农业|植物工厂|温室|大棚|水培|留种|传家宝种|主粮|冬麦|小麦|马铃薯|土豆|大豆|海水.*养殖|水产|渔业|畜牧|肉牛|奶牛|猪|羊|鸡|饲草|越冬热量|千卡|收割|播种|耕地)/, 0);
    scorePair('J2', /(?:精锻|五轴CNC|五轴|母机|车床|铣床|三酸两碱|硫酸|硝酸|烧碱|合成氨|化肥|复装弹|底火|发射药|冶金|炼钢|铸造|木炭气|生物柴油|青霉素发酵|产业链|备件自制|炼油|砖窑|水泥|玻璃|造纸|纺织)/, 0);

    candidates.sort((a, b) => b.sc - a.sc);
    const MAX_DOMAIN_MODULES = 4;
    for (let i = 0; i < candidates.length && i < MAX_DOMAIN_MODULES; i++) {
      routeSet.add(candidates[i].code);
    }

    // Fallback baseline if pure conversational turn matched 0 domain modules
    if (candidates.length === 0 && !nsfwActive) {
      if (isCriticalWindow) routeSet.add('D1');
      else if (allowPreOutbreak) routeSet.add(hasMacroSettlement ? 'B3' : (isHighCapital ? 'A2' : 'A1'));
      else routeSet.add(hasPolityScale ? 'G3' : 'F1');
    }

    const orderedCodes = [...routeSet].sort();
    const tokens = orderedCodes.map(c => `__WB_ROUTE_${c}__`);
    return {
      codes: orderedCodes,
      seedText: tokens.join(' ')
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
      extractFloorTimelineMeta,
      isMidProseTruncatedAiFloor,
      isIncompleteTruncatedAiFloor,
      computeTimeSkipPreview,
      sanitizeAiCoreRecord,
      isValidOwnedPhysicalSiteName,
      isNonPhysicalBuiltSiteEntry,
      isTransitionalFootholdSite,
      STEP_BASE_MSGS,
      STEP_JUMP_MSGS,
      detectStrategicAnchorSettlements,
      extractSettlementPlaceCore,
      parseNodeTransportDimensions,
      analyzeSettlementPerimeterRadar,
      purifySceneFor4DRouter,
      compute4DWorldbookRouteSeed,
      extractLiveSituationSnapshot,
      applySteppedCacheWindowToApiChat,
      resetSteppedWindowRatchet,
      ensureAllEntityIds,
      parseEntityIdToken,
      applyVerifiedAuditOps,
      runLocalDeterministicGatekeeper,
      buildAuditorOrderedPrompts,
      parseAuditorJsonResponse,
      injectMissingSysBannerIntoMes,
      replayPersistedAuditPatches,
      extractPlayerLedgerFromFloor,
      convertRelativeTimeWordsUsingAnchor,
      countCompletedAiRounds,
      buildRecentWindowDigest,
      formatPlayerIdentityLock,
      buildPrevTurnHotContinuity,
      extractCoPresentNpcNames,
      stripEphemeralLookPropsForL2,
      stripCompulsivePropTicsForL2,
      buildActionCardCooldownGuard,
      detectRecentProseRepetitions,
      extractPureProseFromAiFloor,
      parseApocActCards,
      formatNsfwStageDisplay,
      mergeNsfwSubVault,
      AUDIT_INTERVAL_ROUNDS,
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
  let lastIncrementalPrefixFp = '';
  let lastChatId = '';
  let activeTab = 'npcs';
  let searchFilter = '';
  let showFullBaseHardware = true;
  let showPerimeterNodes = true;
  let selectedBaseAnchorKey = '';
  let selectedBaseDimFilter = 'all';
  let latestSiteMacroSnapshot = '';
  let renderTimer = null;
  let periodicAuditTimer = null;
  let stickBottomRaf = null;
  let snapBottomRaf = null;
  let progScrollRaf = null;
  const ratchetByChatId = new Map();
  let isGenerating = false;
  let isAuditorInFlight = false;
  let activeAuditGenId = '';
  let activeAuditMode = 'turn';
  let lastAuditedTurnKey = '';
  let auditUiState = {
    state: 'idle', // 'idle' | 'running' | 'ok' | 'patched' | 'warn'
    badge: '✓ 双层复检就绪',
    summary: `每轮本地 #ID 硬锁 ＋ 每 ${AUDIT_INTERVAL_ROUNDS} 轮后台 AI 书记员九维账本与周边测绘核算`,
    canUndo: false
  };
  let followBottomActive = false;

  function getTavernHelperApi() {
    if (typeof TavernHelper !== 'undefined' && TavernHelper && typeof TavernHelper.generateRaw === 'function') return TavernHelper;
    if (typeof window !== 'undefined' && window.TavernHelper && typeof window.TavernHelper.generateRaw === 'function') return window.TavernHelper;
    if (host && host.TavernHelper && typeof host.TavernHelper.generateRaw === 'function') return host.TavernHelper;
    return null;
  }

  function abortActiveAudit() {
    if (periodicAuditTimer) {
      host.clearTimeout(periodicAuditTimer);
      periodicAuditTimer = null;
    }
    if (!isAuditorInFlight) return;
    const th = getTavernHelperApi();
    if (activeAuditGenId && th && typeof th.stopGenerationById === 'function') {
      try { th.stopGenerationById(activeAuditGenId); } catch (_) {}
    }
    isAuditorInFlight = false;
    activeAuditGenId = '';
    activeAuditMode = 'turn';
    auditUiState = {
      state: 'idle',
      badge: '○ 复检已中断',
      summary: '已优先让位给当前操作',
      canUndo: Boolean(st.getContext()?.chatMetadata?.apoc_audit_rollback)
    };
    if (!disposed) scheduleRender(false);
  }
  let followBottomExpireTimer = null;
  let streamFollowRaf = null;
  let lastTouchY = null;

  let trackedClientW = 0;
  let trackedClientH = 0;
  let trackedOffsetH = 0;
  let trackedScrollH = 0;
  let savedBottomGap = 0;
  let isProgrammaticScroll = false;
  let lastProgrammaticScrollTop = null;

  function markProgrammaticScroll(nextTop) {
    isProgrammaticScroll = true;
    lastProgrammaticScrollTop = nextTop;
    if (progScrollRaf !== null && typeof host.cancelAnimationFrame === 'function') {
      host.cancelAnimationFrame(progScrollRaf);
    }
    if (typeof host.requestAnimationFrame === 'function') {
      progScrollRaf = host.requestAnimationFrame(() => {
        progScrollRaf = null;
        isProgrammaticScroll = false;
        lastProgrammaticScrollTop = null;
      });
    } else {
      isProgrammaticScroll = false;
      lastProgrammaticScrollTop = null;
    }
  }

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
    chatEl.scrollTop = nextTop;
    markProgrammaticScroll(chatEl.scrollTop);
    savedBottomGap = Math.max(0, chatEl.scrollHeight - chatEl.clientHeight - chatEl.scrollTop);
    trackedScrollH = chatEl.scrollHeight;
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
      if (snapBottomRaf !== null && typeof host.cancelAnimationFrame === 'function') host.cancelAnimationFrame(snapBottomRaf);
      snapBottomRaf = host.requestAnimationFrame(() => {
        snapBottomRaf = null;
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
    const hasTrailingTruncatedAi = chat.length > 1 && !chat[chat.length - 1]?.is_user && isIncompleteTruncatedAiFloor(chat[chat.length - 1]?.mes || '');
    const effectiveScanLen = hasTrailingTruncatedAi ? (chat.length - 1) : chat.length;
    const rawPatchesObj = ctx.chatMetadata?.apoc_audit_patches;
    const computePatchesFp = (obj) => {
      if (!obj || typeof obj !== 'object') return '';
      return Object.keys(obj).sort().map(k => {
        const v = obj[k];
        const ops = Array.isArray(v) ? v : (Array.isArray(v?.ops) ? v.ops : []);
        return `${k}:${ops.length}:${JSON.stringify(ops).length}`;
      }).join(',');
    };
    const patchesFp = computePatchesFp(rawPatchesObj);
    const curAiFp = `${curChatId}::${isRollbackGen ? 'rb:' : ''}${computeAiOnlyFingerprint(chat)}::p[${patchesFp}]`;
    const metaVerMismatch = Boolean(ctx.chatMetadata?.apoc_v31_db && ctx.chatMetadata.apoc_v31_db.version !== DB_VERSION);

    if (forceRebuild || metaVerMismatch || curAiFp !== lastAiFingerprint) {
      // Incremental fast-path: if same chat, not rollback, and strictly appending new completed floor(s) with intact prefix AI & patch fingerprint!
      const canIncremental =
        !forceRebuild &&
        !metaVerMismatch &&
        !isRollbackGen &&
        lastRawCheckpoint &&
        curChatId === lastChatId &&
        effectiveScanLen > lastScannedCount &&
        `${curChatId}::${computeAiOnlyFingerprint(chat, lastScannedCount)}::p[${patchesFp}]` === lastIncrementalPrefixFp;

      // Prune any audit patches belonging to rolled-back or deleted floors beyond current chat tail
      const maxValidFloor = effectiveScanLen - 1;
      const metaPatches = ctx.chatMetadata?.apoc_audit_patches;
      if (!isRollbackGen && metaPatches && typeof metaPatches === 'object') {
        for (const fk of Object.keys(metaPatches)) {
          if (Number(fk) > chat.length - 1) delete metaPatches[fk];
        }
      }

      let scannedPatchFloor = 0;
      if (canIncremental) {
        scanRawDbRange(lastRawCheckpoint, chat.slice(0, effectiveScanLen), lastScannedCount, metaPatches);
        scannedPatchFloor = lastRawCheckpoint._lastScannedPatchIdx ?? lastRawCheckpoint.lastFloor ?? 0;
        activeDb = finalizeDbAfterScan(cloneDbDeep(lastRawCheckpoint));
      } else {
        const freshRaw = scanRawDbRange(createEmptyDb(), chat.slice(0, effectiveScanLen), 0, metaPatches);
        scannedPatchFloor = freshRaw._lastScannedPatchIdx ?? freshRaw.lastFloor ?? 0;
        if (!isRollbackGen) {
          lastRawCheckpoint = freshRaw;
          activeDb = finalizeDbAfterScan(cloneDbDeep(freshRaw));
        } else {
          activeDb = finalizeDbAfterScan(freshRaw);
        }
      }
      replayDeferredPostFinalizeOps(activeDb);
      if (metaPatches && typeof metaPatches === 'object' && maxValidFloor > scannedPatchFloor) {
        replayPersistedAuditPatches(activeDb, metaPatches, maxValidFloor, scannedPatchFloor);
      }
      if (!isRollbackGen && ctx.chatMetadata) {
        const curAiRounds = countCompletedAiRounds(chat);
        if (typeof ctx.chatMetadata.apoc_last_audited_ai_round !== 'number') {
          ctx.chatMetadata.apoc_last_audited_ai_round = curAiRounds >= AUDIT_INTERVAL_ROUNDS ? curAiRounds : 0;
        } else if (ctx.chatMetadata.apoc_last_audited_ai_round > curAiRounds) {
          ctx.chatMetadata.apoc_last_audited_ai_round = curAiRounds;
        }
        // Auto-invalidate stale audit rollback if newer AI floors or newer patch keys exist
        const rb = ctx.chatMetadata.apoc_audit_rollback;
        if (rb && typeof rb === 'object') {
          let latestCompletedAiFloor = -1;
          for (let ci = chat.length - 1; ci >= 1; ci--) {
            if (chat[ci] && !chat[ci].is_user && !chat[ci].is_system) { latestCompletedAiFloor = ci; break; }
          }
          const hasNewerPatch = metaPatches && Object.keys(metaPatches).some(k => Number(k) > (rb.floor ?? -1));
          if ((typeof rb.floor === 'number' && latestCompletedAiFloor > rb.floor) || hasNewerPatch) {
            delete ctx.chatMetadata.apoc_audit_rollback;
          }
        }
      }
      auditUiState.canUndo = Boolean(ctx.chatMetadata?.apoc_audit_rollback);
      if (auditUiState.state === 'idle' && ctx.chatMetadata?.apoc_last_audit_ui) {
        auditUiState = { ...ctx.chatMetadata.apoc_last_audit_ui, canUndo: auditUiState.canUndo };
      }

      if (!isRollbackGen) {
        lastScannedCount = effectiveScanLen;
        lastIncrementalPrefixFp = `${curChatId}::${computeAiOnlyFingerprint(chat, effectiveScanLen)}::p[${computePatchesFp(metaPatches)}]`;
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
    let latestUserIdx = -1;
    let latestAi = '';
    let latestAiIdx = -1;
    let latestCompletedAi = '';
    const textarea = doc.querySelector('#send_textarea');
    const draftVal = (!isRollbackGen && textarea && textarea.value) ? textarea.value.trim() : '';

    for (let i = chat.length - 1; i >= 0; i--) {
      if (!chat[i]) continue;
      if (!chat[i].is_user) {
        const mTxt = chat[i].mes || '';
        if (latestAiIdx < 0) {
          latestAi = mTxt;
          latestAiIdx = i;
        }
        if (!latestCompletedAi && i > 0 && !isIncompleteTruncatedAiFloor(mTxt)) {
          latestCompletedAi = mTxt;
        }
      } else if (latestUserIdx < 0) {
        latestUser = chat[i].mes || '';
        latestUserIdx = i;
      }
      if (latestAiIdx >= 0 && latestUserIdx >= 0 && latestCompletedAi) break;
    }

    latestSiteMacroSnapshot = extractLiveSituationSnapshot(latestAi) || extractLiveSituationSnapshot(latestCompletedAi);
    const trailingAiIsTruncatedReply = latestAiIdx > latestUserIdx && isIncompleteTruncatedAiFloor(latestAi);
    const actionRefAi = (trailingAiIsTruncatedReply && !draftVal && latestCompletedAi) ? latestCompletedAi : latestAi;
    const recentSlice = chat.slice(-4).map(m => {
      const rawM = m?.mes || '';
      if (m?.is_user) return rawM.slice(-1200);
      const noCot = stripApocCotBlocks(rawM);
      const barM = noCot.match(APOC_BAR_RE);
      const worldM = noCot.match(/<details\b[^>]*apoc-world[^>]*>([\s\S]*?)<\/details>/i);
      const proseTail = extractPureProseFromAiFloor(noCot).slice(-1200);
      return [barM ? barM[0] : '', worldM ? worldM[1].slice(0, 320) : '', proseTail].filter(Boolean).join('\n');
    }).join('\n');
    const recentAiMsgs = [];
    for (let ri = Math.min(effectiveScanLen, chat.length) - 1; ri >= 1 && recentAiMsgs.length < 5; ri--) {
      const rm = chat[ri];
      if (rm && !rm.is_user && !rm.is_system && !isIncompleteTruncatedAiFloor(rm.mes || '')) {
        recentAiMsgs.unshift(rm.mes || '');
      }
    }
    const isEmptyContinue = genType === 'continue' && !draftVal;
    const effectiveUserQuery = isEmptyContinue ? '' : (draftVal || latestUser);
    const parsedAction = isEmptyContinue
      ? { resolvedQuery: '', expandedCardsOnly: '', selectedNums: [], soloDegraded56: false }
      : parseActionCardSelection(effectiveUserQuery, actionRefAi, activeDb);
    const routeRes = compute4DWorldbookRouteSeed(activeDb, {
      userQuery: effectiveUserQuery,
      prevAiMes: actionRefAi,
      parsedAction
    });

    const assembled = retrieveAndAssemblePrompt(activeDb, {
      userQuery: effectiveUserQuery,
      prevAiMes: actionRefAi,
      recentContext: recentSlice,
      recentAiMsgs,
      parsedAction
    });

    try {
      for (const lk of LEGACY_EXT_PROMPT_KEYS) {
        ctx.setExtensionPrompt(lk, '', 1, 1, false, 0);
      }
      ctx.setExtensionPrompt(WI_SCAN_SEED_KEY, routeRes.seedText || '', -1, 0, Boolean(routeRes.seedText), 0);
      ctx.setExtensionPrompt(EXT_PROMPT_KEY, assembled, 1, 1, false, 0);
    } catch (e) {
      console.warn('[ApocV32] setExtensionPrompt error:', e);
    }
  }

  function buildBaseOverviewHtml(db) {
    return renderUniversalBaseOverviewHtml(db, {
      showFullHardware: showFullBaseHardware,
      showPerimeterNodes: showPerimeterNodes,
      selectedAnchorKey: selectedBaseAnchorKey,
      selectedDimFilter: selectedBaseDimFilter,
      latestSnapshot: latestSiteMacroSnapshot,
      auditUi: auditUiState
    });
  }

  function buildVaultHtml(db) {
    const res = renderVaultHtmlCore(db, activeTab, searchFilter, auditUiState);
    activeTab = res.resolvedTab;
    return res.html;
  }

  async function undoLastAuditPatch() {
    const ctx = st.getContext();
    const rb = ctx.chatMetadata?.apoc_audit_rollback;
    if (!rb) return;
    if (rb.isFloorSlice && typeof rb.floor === 'number') {
      const fk = String(rb.floor);
      if (ctx.chatMetadata.apoc_audit_patches && typeof ctx.chatMetadata.apoc_audit_patches === 'object') {
        if (rb.hadFloorKey) ctx.chatMetadata.apoc_audit_patches[fk] = rb.prevFloorOpsSnapshot;
        else delete ctx.chatMetadata.apoc_audit_patches[fk];
        if (!Object.keys(ctx.chatMetadata.apoc_audit_patches).length) delete ctx.chatMetadata.apoc_audit_patches;
      }
    } else if (rb.prevPatchesSnapshot && typeof rb.prevPatchesSnapshot === 'object') {
      ctx.chatMetadata.apoc_audit_patches = rb.prevPatchesSnapshot;
    } else {
      delete ctx.chatMetadata.apoc_audit_patches;
    }
    if (typeof rb.floor === 'number' && typeof rb.prevMes === 'string' && ctx.chat?.[rb.floor] && !ctx.chat[rb.floor].is_user) {
      const targetMsg = ctx.chat[rb.floor];
      const curSid = targetMsg.swipe_id ?? 0;
      const lenOk = typeof rb.patchedMesLen !== 'number' || String(targetMsg.mes || '').length === rb.patchedMesLen;
      const swipeOk = typeof rb.prevSwipeId !== 'number' || curSid === rb.prevSwipeId;
      if (lenOk && swipeOk) {
        targetMsg.mes = rb.prevMes;
        const sw = targetMsg.swipes;
        if (Array.isArray(sw) && typeof sw[curSid] === 'string') sw[curSid] = rb.prevMes;
        if (typeof ctx.saveChat === 'function') {
          try { await ctx.saveChat(); } catch (_) {}
        }
      }
    }
    delete ctx.chatMetadata.apoc_audit_rollback;
    auditUiState = {
      state: 'idle',
      badge: '↺ 已撤回修正',
      summary: '已恢复至上次 AI 复检前的账本状态',
      canUndo: false
    };
    ctx.chatMetadata.apoc_last_audit_ui = auditUiState;
    if (typeof ctx.saveMetadataDebounced === 'function') ctx.saveMetadataDebounced();
    syncDatabaseAndPrompt(true);
    renderFrontendUi(true);
  }

  async function runAsyncAiLedgerAudit(mode = 'turn') {
    if (disposed || isGenerating || isAuditorInFlight) return;
    const ctx = st.getContext();
    if (!isApocCharacter(ctx) || !Array.isArray(ctx.chat) || ctx.chat.length < 2) return;
    const th = getTavernHelperApi();
    if (!th) return;

    // Find latest AI message
    let targetFloor = -1;
    for (let i = ctx.chat.length - 1; i >= 1; i--) {
      if (!ctx.chat[i]?.is_user && (ctx.chat[i]?.mes || '').trim()) {
        targetFloor = i;
        break;
      }
    }
    if (targetFloor < 1) return;
    const latestMes = ctx.chat[targetFloor].mes || '';
    if (isIncompleteTruncatedAiFloor(latestMes)) return;
    const turnKey = `${ctx.chatId}::${targetFloor}::${latestMes.length}`;
    if (mode === 'turn' && lastAuditedTurnKey === turnKey) return;

    // Find previous AI turn's UTC date so gatekeeper knows exact day delta
    let prevUtc = null;
    for (let i = targetFloor - 1; i >= 1; i--) {
      if (!ctx.chat[i]?.is_user) {
        prevUtc = extractFloorTimelineMeta(ctx.chat[i].mes || '').utcMs;
        if (prevUtc !== null) break;
      }
    }

    syncDatabaseAndPrompt(false);
    const gateReport = runLocalDeterministicGatekeeper(activeDb, latestMes, prevUtc);
    if (activeDb._hasDailyCheckIn || activeDb._hasAnySystem) {
      const priorMissing = [];
      let prevAiUtc = null;
      const priorFloors = [];
      for (let i = targetFloor - 1; i >= 1 && priorFloors.length < Math.max(0, AUDIT_INTERVAL_ROUNDS - 1); i--) {
        if (ctx.chat[i] && !ctx.chat[i].is_user && String(ctx.chat[i].mes || '').trim() && !isIncompleteTruncatedAiFloor(ctx.chat[i].mes || '')) {
          priorFloors.unshift(i);
        }
      }
      const sysStub = { _hasDailyCheckIn: activeDb._hasDailyCheckIn, _hasAnySystem: activeDb._hasAnySystem, currentUtc: null, sites: {}, npcs: {}, teams_civ: {}, teams_mil: {}, equips_civ: {}, equips_mil: {}, nodes: {} };
      for (const pf of priorFloors) {
        const pm = String(ctx.chat[pf].mes || '');
        const pMeta = extractFloorTimelineMeta(pm);
        if (prevAiUtc !== null) {
          const pGr = runLocalDeterministicGatekeeper(sysStub, pm, prevAiUtc);
          if (pGr.missingSysBanner) priorMissing.push(`F${pf}`);
        }
        if (pMeta.utcMs !== null) prevAiUtc = pMeta.utcMs;
      }
      if (priorMissing.length) {
        gateReport.warnings.push(`前序回合疑似漏打 apoc-sys（仅告警，严禁改写历史楼层以保护缓存）：${priorMissing.join('、')}`);
      }
    }
    const recentDigest = buildRecentWindowDigest(ctx.chat, targetFloor, AUDIT_INTERVAL_ROUNDS, {
      knownNpcNames: Object.keys(activeDb.npcs || {})
    });
    const orderedPrompts = buildAuditorOrderedPrompts(activeDb, latestMes, gateReport, mode, recentDigest);

    const genId = 'apoc_ledger_audit_' + Date.now();
    isAuditorInFlight = true;
    activeAuditGenId = genId;
    activeAuditMode = mode;
    auditUiState = {
      state: 'running',
      badge: `◆ ${mode === 'deep' ? '全库深度' : AUDIT_INTERVAL_ROUNDS + '轮周期'}核算中…`,
      summary: mode === 'deep' ? 'AI 书记员正在深度核对全库九维 #ID 账目…' : `已满 ${AUDIT_INTERVAL_ROUNDS} 轮，AI 书记员正在后台汇总核算近 ${AUDIT_INTERVAL_ROUNDS} 轮九维账本…`,
      canUndo: Boolean(ctx.chatMetadata?.apoc_audit_rollback)
    };
    if (host && host.toastr && typeof host.toastr.info === 'function') {
      try { host.toastr.info('AI 书记员正在后台核算账本，发送新消息将自动中断', mode === 'deep' ? '全库复检中' : '周期核算中', { timeOut: 6000 }); } catch (_) {}
    }
    renderFrontendUi(true);

    try {
      const rawResp = await th.generateRaw({
        generation_id: genId,
        ordered_prompts: orderedPrompts,
        max_chat_history: 0,
        should_stream: false,
        should_silence: true
      });

      if (disposed || !isAuditorInFlight || activeAuditGenId !== genId || isGenerating) return;
      const liveCtx = st.getContext();
      if (liveCtx.chatId !== ctx.chatId || !liveCtx.chat?.[targetFloor]) return;

      lastAuditedTurnKey = turnKey;
      const parsed = parseAuditorJsonResponse(rawResp);
      if (!parsed) {
        auditUiState = {
          state: 'warn',
          badge: '! AI 返回格式异常',
          summary: '本地 #ID 硬检已生效，但后台 AI 复检返回未能解析为 JSON（未改动账本）',
          canUndo: Boolean(liveCtx.chatMetadata?.apoc_audit_rollback)
        };
        renderFrontendUi(true);
        return;
      }

      const hasOps = parsed.ops.length > 0;
      const needsBanner = Boolean(parsed.missing_sys_banner && gateReport.missingSysBanner && !/<div\b[^>]*apoc-sys/i.test(stripApocCotBlocks(liveCtx.chat[targetFloor].mes || '')));

      const completedRoundsNow = countCompletedAiRounds(liveCtx.chat);
      const isDeepMode = mode === 'deep';
      if (liveCtx.chatMetadata && !isDeepMode) {
        liveCtx.chatMetadata.apoc_last_audited_ai_round = completedRoundsNow;
      }

      if (!hasOps && !needsBanner) {
        auditUiState = {
          state: 'ok',
          badge: isDeepMode ? '✓ 全库深度核算 · 零误差' : `✓ ${AUDIT_INTERVAL_ROUNDS}轮核算 · 零误差`,
          summary: isDeepMode
            ? (parsed.summary || '全库九维账本 100% 一致')
            : `${parsed.summary || `近${AUDIT_INTERVAL_ROUNDS}轮九维账本 100% 一致`}（下次自动核算：${AUDIT_INTERVAL_ROUNDS} 轮后）`,
          canUndo: Boolean(liveCtx.chatMetadata?.apoc_audit_rollback)
        };
        if (liveCtx.chatMetadata) {
          liveCtx.chatMetadata.apoc_last_audit_ui = auditUiState;
          if (typeof liveCtx.saveMetadataDebounced === 'function') liveCtx.saveMetadataDebounced();
        }
        renderFrontendUi(true);
        return;
      }

      // Save floor-slice rollback snapshot BEFORE mutating patches or message text (never clobbers other floors!)
      if (!liveCtx.chatMetadata.apoc_audit_patches || typeof liveCtx.chatMetadata.apoc_audit_patches !== 'object') {
        liveCtx.chatMetadata.apoc_audit_patches = {};
      }
      const fkStr = String(targetFloor);
      const hadFloorKey = Object.prototype.hasOwnProperty.call(liveCtx.chatMetadata.apoc_audit_patches, fkStr);
      const prevFloorOpsSnapshot = hadFloorKey ? JSON.parse(JSON.stringify(liveCtx.chatMetadata.apoc_audit_patches[fkStr])) : null;
      const origMes = liveCtx.chat[targetFloor].mes;
      const origSwipeId = liveCtx.chat[targetFloor].swipe_id ?? 0;

      let appliedCount = 0;
      let appliedLogs = [];
      if (hasOps) {
        const res = applyVerifiedAuditOps(activeDb, parsed.ops, targetFloor, MAX_AUDIT_DESTRUCTIVE);
        appliedCount = res.applied;
        appliedLogs = res.logs;
        if (appliedCount > 0 && Array.isArray(res.appliedOps) && res.appliedOps.length) {
          const taggedOps = res.appliedOps.map(opObj => {
            if (!lastRawCheckpoint || !opObj || opObj.phase === 'post_finalize') return opObj;
            const ids = [opObj.id, opObj.keep_id, opObj.drop_id].filter(Boolean);
            const missingInRaw = ids.length > 0 && ids.some(idv => !findRecordAcrossTablesById(lastRawCheckpoint, idv));
            return missingInRaw ? { ...opObj, phase: 'post_finalize' } : opObj;
          });
          const curEntry = liveCtx.chatMetadata.apoc_audit_patches[fkStr];
          const prevFloorOps = Array.isArray(curEntry) ? curEntry : (Array.isArray(curEntry?.ops) ? curEntry.ops : []);
          liveCtx.chatMetadata.apoc_audit_patches[fkStr] = [...prevFloorOps, ...taggedOps];
        }
      }

      let bannerInjected = false;
      if (needsBanner) {
        const patchedMes = injectMissingSysBannerIntoMes(liveCtx.chat[targetFloor].mes, parsed.missing_sys_banner);
        if (patchedMes) {
          liveCtx.chat[targetFloor].mes = patchedMes;
          const sw = liveCtx.chat[targetFloor].swipes;
          const sid = liveCtx.chat[targetFloor].swipe_id ?? 0;
          if (Array.isArray(sw) && typeof sw[sid] === 'string') sw[sid] = patchedMes;
          bannerInjected = true;
          lastAuditedTurnKey = `${liveCtx.chatId}::${targetFloor}::${patchedMes.length}`;

          // Live-insert the golden apoc-sys callout safely via DOM textContent (no innerHTML)
          const mesDom = doc.querySelector(`#chat .mes[mesid="${targetFloor}"] .mes_text`);
          if (mesDom && !mesDom.querySelector('.apoc-sys, .custom-apoc-sys')) {
            const sysEl = doc.createElement('div');
            sysEl.className = 'apoc-sys';
            const bEl = doc.createElement('b');
            bEl.textContent = '【系统通告】';
            sysEl.appendChild(bEl);
            const plainBody = String(parsed.missing_sys_banner || '')
              .replace(/^<div\b[^>]*>/i, '')
              .replace(/<\/div>$/i, '')
              .replace(/^<b>【系统通告】<\/b>/i, '')
              .replace(/<[^>]+>/g, '');
            sysEl.appendChild(doc.createTextNode(plainBody));
            const paras = Array.from(mesDom.querySelectorAll('p'));
            const hitP = paras.find(p => /(?:打卡|签到|日常契机|商城兑换|里程碑|返利|系统结算|待领槽|静默存入|储物空间|随身空间|无边虚空|时间静止)/.test(p.textContent || ''));
            if (hitP && hitP.parentNode) {
              hitP.parentNode.insertBefore(sysEl, hitP.nextSibling);
            } else {
              const hrEl = mesDom.querySelector('hr, .apoc-bar, .custom-apoc-bar');
              if (hrEl && hrEl.parentNode === mesDom) mesDom.insertBefore(sysEl, hrEl);
            }
          }
          if (typeof liveCtx.saveChat === 'function') {
            try { await liveCtx.saveChat(); } catch (_) {}
          }
        }
      }

      if (appliedCount > 0 || bannerInjected) {
        liveCtx.chatMetadata.apoc_audit_rollback = {
          isFloorSlice: true,
          floor: targetFloor,
          hadFloorKey,
          prevFloorOpsSnapshot,
          prevMes: bannerInjected ? origMes : null,
          prevSwipeId: bannerInjected ? origSwipeId : null,
          patchedMesLen: bannerInjected ? String(liveCtx.chat[targetFloor].mes || '').length : null,
          at: Date.now()
        };
        const fixParts = [];
        if (appliedCount > 0) fixParts.push(`账本修正 ${appliedCount} 项`);
        if (bannerInjected) fixParts.push('已自动补齐打卡标注框');
        auditUiState = {
          state: 'patched',
          badge: `✓ ${isDeepMode ? '全库深度核算' : '周期核算'} (${fixParts.join('＋')})`,
          summary: isDeepMode
            ? (parsed.summary || appliedLogs.slice(0, 3).join('；'))
            : `${parsed.summary || appliedLogs.slice(0, 3).join('；')}（下次自动核算：${AUDIT_INTERVAL_ROUNDS} 轮后）`,
          canUndo: true
        };
        liveCtx.chatMetadata.apoc_last_audit_ui = auditUiState;
        liveCtx.chatMetadata.apoc_v31_db = activeDb;
        if (typeof liveCtx.saveMetadataDebounced === 'function') liveCtx.saveMetadataDebounced();
        syncDatabaseAndPrompt(true);
      } else {
        auditUiState = {
          state: 'ok',
          badge: '✓ 已复检 · 零误差',
          summary: parsed.summary || '账本核对无误',
          canUndo: Boolean(liveCtx.chatMetadata?.apoc_audit_rollback)
        };
        liveCtx.chatMetadata.apoc_last_audit_ui = auditUiState;
        if (typeof liveCtx.saveMetadataDebounced === 'function') liveCtx.saveMetadataDebounced();
      }
    } catch (err) {
      if (!disposed && activeAuditGenId === genId) {
        console.warn('[ApocAudit] background audit skipped/aborted:', err?.message || err);
        auditUiState = {
          state: 'idle',
          badge: '✓ 本地 #ID 硬检生效',
          summary: '本轮已由本地 #ID 守门员完成确定性校验',
          canUndo: Boolean(st.getContext()?.chatMetadata?.apoc_audit_rollback)
        };
      }
    } finally {
      if (activeAuditGenId === genId) {
        isAuditorInFlight = false;
        activeAuditGenId = '';
        activeAuditMode = 'turn';
        if (!disposed && !isGenerating) renderFrontendUi(true);
      }
    }
  }

  function extractDraftCardTokens(rawVal) {
    const t = String(rawVal || '').trim();
    if (!t) return { isCardDraft: true, nums: [], noteSuffix: '' };
    if (!/^(?:选|选择|执行)?\s*[1-9](?=$|[\s,，、/+]|[（(\[【])/.test(t)) {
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
      const numM = rest.match(/^([1-9])(?=$|[\s,，、/+]|[（(\[【])/);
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

  function getStoryAiMesEls() {
    const strict = Array.from(doc.querySelectorAll('#chat .mes:not([is_user="true"]):not([is_system="true"]):not(.smallSysMes)'));
    return strict.length ? strict : Array.from(doc.querySelectorAll('#chat .mes:not([is_user="true"])'));
  }

  function getStoryAiMesTextEls() {
    return getStoryAiMesEls().map(m => m.querySelector('.mes_text')).filter(Boolean);
  }

  function getLatestActionCardMesEl() {
    const list = getStoryAiMesEls();
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].querySelector && list[i].querySelector('.apoc-act, .custom-apoc-act')) {
        return list[i];
      }
    }
    return list.length ? list[list.length - 1] : null;
  }

  function resolveActionCardNumber(preEl, actContainer) {
    if (!preEl) return '';
    const codeEl = preEl.querySelector ? preEl.querySelector('code') : null;
    const cls = `${preEl.className || ''} ${codeEl?.className || ''}`;
    const langM = cls.match(/(?:^|\s|(?:custom-)?language-)([1-9])(?:\b|\s|$)/);
    if (langM) return langM[1];
    const container = actContainer || (preEl.closest ? preEl.closest('.apoc-act, .custom-apoc-act') : null);
    if (!container || !container.querySelectorAll) return '';
    const pres = Array.from(container.querySelectorAll('pre'));
    const idx = pres.indexOf(preEl);
    return idx >= 0 ? String(idx + 1) : '';
  }

  let isProgrammaticTaSync = false;
  function setSendTextareaValueClean(ta, nextVal) {
    if (!ta) return;
    const win = (ta.ownerDocument && ta.ownerDocument.defaultView) || host;
    const proto = win.HTMLTextAreaElement && win.HTMLTextAreaElement.prototype;
    const desc = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;
    const nativeSetter = desc && typeof desc.set === 'function' ? desc.set : null;
    isProgrammaticTaSync = true;
    try {
      if (nativeSetter) nativeSetter.call(ta, nextVal);
      else ta.value = nextVal;
      if (typeof win.$ === 'function') {
        try { win.$(ta).val(nextVal); } catch (_) {}
      }
      const EvCtor = win.Event || host.Event || Event;
      ta.dispatchEvent(new EvCtor('input', { bubbles: true }));
      ta.dispatchEvent(new EvCtor('change', { bubbles: true }));
    } finally {
      isProgrammaticTaSync = false;
    }
  }

  function refreshActionCardHighlights() {
    const ta = doc.querySelector('#send_textarea');
    const parsed = extractDraftCardTokens(ta ? ta.value : '');
    const activeSet = new Set(parsed.isCardDraft ? parsed.nums : []);
    const latestActMes = getLatestActionCardMesEl();
    doc.querySelectorAll('#chat .mes .apoc-act pre.apoc-act-selected, #chat .mes .custom-apoc-act pre.apoc-act-selected').forEach(pre => {
      if (!latestActMes || !latestActMes.contains(pre)) {
        pre.classList.remove('apoc-act-selected');
      }
    });
    if (!latestActMes) return;
    latestActMes.querySelectorAll('.apoc-act pre, .custom-apoc-act pre').forEach((pre, idx) => {
      const actContainer = pre.closest ? pre.closest('.apoc-act, .custom-apoc-act') : null;
      const num = resolveActionCardNumber(pre, actContainer) || String(idx + 1);
      const want = activeSet.has(num);
      if (pre.classList.contains('apoc-act-selected') !== want) {
        pre.classList.toggle('apoc-act-selected', want);
      }
    });
  }

  function resolveTappedActionPre(rawTarget) {
    let target = rawTarget;
    if (target && target.nodeType === 3) target = target.parentElement;
    if (!target || typeof target.closest !== 'function') return null;
    if (target.closest('.code-copy')) return null;
    return target.closest('.apoc-act pre, .custom-apoc-act pre');
  }

  function activateActionCardPre(ev, pre) {
    if (disposed || !pre) return false;
    if (ev && ev.__apocActHandled) return false;
    const actContainer = pre.closest('.apoc-act, .custom-apoc-act');
    const mesEl = pre.closest('#chat .mes:not([is_user="true"])');
    if (!actContainer || !mesEl) return false;

    const latestActMes = getLatestActionCardMesEl();
    if (latestActMes && latestActMes !== mesEl) return false;

    const ctx = st.getContext();
    if (!isApocCharacter(ctx)) return false;

    const num = resolveActionCardNumber(pre, actContainer);
    if (!num) return false;

    if (ev) {
      ev.__apocActHandled = true;
      if (ev.cancelable !== false && typeof ev.preventDefault === 'function') ev.preventDefault();
      if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
    }

    const ta = doc.querySelector('#send_textarea');
    if (!ta) return false;

    onTextareaPreInteract();
    const curRaw = String(ta.value || '');
    const curTrim = curRaw.trim();
    const parsed = extractDraftCardTokens(curRaw);
    let nextVal = num;
    if (!curTrim) {
      nextVal = num;
    } else if (parsed.isCardDraft) {
      const list = [...parsed.nums];
      const pos = list.indexOf(num);
      if (pos >= 0) list.splice(pos, 1);
      else list.push(num);
      list.sort((a, b) => Number(a) - Number(b));
      nextVal = [list.join(' '), parsed.noteSuffix].filter(Boolean).join(' ');
    } else {
      // Losslessly prepend action card number before any pre-existing free-form or parenthetical user note!
      nextVal = `${num} ${curTrim}`;
    }

    setSendTextareaValueClean(ta, nextVal);
    refreshActionCardHighlights();
    host.clearTimeout(inputTimer);
    inputTimer = host.setTimeout(() => syncDatabaseAndPrompt(false), 180);
    return true;
  }

  // Document-level capture-phase click + mobile clean-tap delegation:
  // 100% immune to TavernHelper macro/hljs <pre> DOM replacement, trailing system .mes nodes,
  // lingering global text selection ghosts, and Fold 8 slight finger micro-jitter!
  let actTouchCandidate = null;
  let lastTouchActivateTs = 0;
  let lastTouchActivatedPre = null;

  function onDelegatedActionTouchStart(ev) {
    if (disposed || !ev || !ev.touches || ev.touches.length !== 1) {
      actTouchCandidate = null;
      return;
    }
    const pre = resolveTappedActionPre(ev.target);
    if (!pre) {
      actTouchCandidate = null;
      return;
    }
    const t0 = ev.touches[0];
    actTouchCandidate = { pre, x: t0.clientX, y: t0.clientY, ts: Date.now() };
  }

  function onDelegatedActionTouchMove(ev) {
    if (!actTouchCandidate || !ev || !ev.touches || ev.touches.length !== 1) {
      actTouchCandidate = null;
      return;
    }
    const t = ev.touches[0];
    if (Math.abs(t.clientX - actTouchCandidate.x) > 14 || Math.abs(t.clientY - actTouchCandidate.y) > 14) {
      actTouchCandidate = null;
    }
  }

  function onDelegatedActionTouchEnd(ev) {
    if (disposed || !actTouchCandidate) return;
    const cand = actTouchCandidate;
    actTouchCandidate = null;
    if (Date.now() - cand.ts > 550) return;
    const t = (ev && ev.changedTouches && ev.changedTouches[0]) || null;
    if (t && (Math.abs(t.clientX - cand.x) > 14 || Math.abs(t.clientY - cand.y) > 14)) return;
    const endPre = resolveTappedActionPre(ev ? ev.target : null) || cand.pre;
    if (endPre !== cand.pre) return;
    if (activateActionCardPre(ev, cand.pre)) {
      lastTouchActivateTs = Date.now();
      lastTouchActivatedPre = cand.pre;
    }
  }

  function onDelegatedActionTouchCancel() {
    actTouchCandidate = null;
  }

  function onDelegatedActionCardClick(ev) {
    if (disposed) return;
    const pre = resolveTappedActionPre(ev ? ev.target : null);
    if (!pre) return;
    if (pre === lastTouchActivatedPre && (Date.now() - lastTouchActivateTs < 450)) {
      lastTouchActivatedPre = null;
      if (ev && ev.cancelable !== false && typeof ev.preventDefault === 'function') ev.preventDefault();
      if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
      return;
    }
    activateActionCardPre(ev, pre);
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
      'div.apoc-trunc-warn',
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
    baseDrawer.querySelectorAll('.apoc-b-anchor-pill').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        selectedBaseAnchorKey = btn.dataset.anchor || '';
        selectedBaseDimFilter = 'all';
        baseDrawer.open = true;
        renderFrontendUi(true);
      });
    });
    baseDrawer.querySelectorAll('.apoc-b-dim-pill').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        selectedBaseDimFilter = btn.dataset.dim || 'all';
        baseDrawer.open = true;
        renderFrontendUi(true);
      });
    });
    baseDrawer.querySelectorAll('.apoc-audit-run').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        baseDrawer.open = true;
        runAsyncAiLedgerAudit('deep');
      });
    });
    baseDrawer.querySelectorAll('.apoc-audit-undo').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        baseDrawer.open = true;
        undoLastAuditPatch();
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
        const res = renderVaultHtmlCore(activeDb, activeTab, searchFilter, auditUiState);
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

    drawer.querySelectorAll('.apoc-audit-run').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        drawer.open = true;
        runAsyncAiLedgerAudit('deep');
      });
    });

    const rescanBtn = drawer.querySelector('.apoc-v-rescan:not(.apoc-audit-run)');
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
    ensureChatDomBound();
    if (isGenerating && !isInteractiveToggle) return;
    const ctx = st.getContext();
    if (!isApocCharacter(ctx)) return;
    try {
      syncDatabaseAndPrompt(false);
    } catch (err) {
      console.error('[ApocEngine] syncDatabaseAndPrompt error isolated:', err);
    }

    const allAiMes = getStoryAiMesTextEls();
    if (!allAiMes.length) return;

    const chatEl = getChatScrollEl();
    const latestBeforeEl = allAiMes[allAiMes.length - 1];
    const prevAnchorRectTop = latestBeforeEl ? latestBeforeEl.getBoundingClientRect().top : 0;
    const shouldStickBottom = !isInteractiveToggle && (followBottomActive || isChatNearBottom(chatEl, 120));

    allAiMes.forEach((el, i) => {
      if (i < allAiMes.length - 1) {
        const staleNodes = el.querySelectorAll('.apoc-vault-root, .apoc-base-overview-root, .apoc-trunc-warn');
        if (staleNodes.length) staleNodes.forEach(n => n.remove());
      }
      if (i >= allAiMes.length - 2) {
        normalizePanelOrder(el);
      }
    });

    if (!isDbEmpty(activeDb)) {
      const latestEl = allAiMes[allAiMes.length - 1];
      const anchor = latestEl.querySelector('.apoc-undercurrent, .custom-apoc-undercurrent, .apoc-act, .custom-apoc-act');

      let latestChatAiMes = '';
      if (Array.isArray(ctx.chat)) {
        for (let ci = ctx.chat.length - 1; ci >= 1; ci--) {
          if (ctx.chat[ci] && !ctx.chat[ci].is_user && !ctx.chat[ci].is_system) {
            latestChatAiMes = ctx.chat[ci].mes || '';
            break;
          }
        }
      }
      const isTruncTail = !isGenerating && Boolean(latestChatAiMes) && isIncompleteTruncatedAiFloor(latestChatAiMes);
      let truncWarn = latestEl.querySelector('.apoc-trunc-warn');
      if (isTruncTail) {
        if (!truncWarn) {
          truncWarn = doc.createElement('div');
          truncWarn.className = 'apoc-trunc-warn';
          if (anchor && anchor.parentElement === latestEl) latestEl.insertBefore(truncWarn, anchor);
          else latestEl.appendChild(truncWarn);
        }
        const protDate = activeDb.currentDate ? `（本地八表台账与日历已自动锁定保护在上一轮完好锚点 ${activeDb.currentDate}）` : '（本地台账与日历已自动保护在上一轮完好状态）';
        const warnText = `[截断提醒] 本轮流式回复在 ${latestChatAiMes.length.toLocaleString()} 字处中途截断，未生成底部状态面板与行动卡${protDate}。请点击本消息菜单「重新生成 / 右滑重 Roll」或「继续生成」。`;
        if (truncWarn.textContent !== warnText) truncWarn.textContent = warnText;
      } else if (truncWarn) {
        truncWarn.remove();
      }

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
    } else {
      const latestEl = allAiMes[allAiMes.length - 1];
      const staleLatest = latestEl.querySelectorAll('.apoc-vault-root, .apoc-base-overview-root, .apoc-trunc-warn');
      if (staleLatest.length) staleLatest.forEach(n => n.remove());
    }

    refreshActionCardHighlights();

    // Restore exact visual scroll anchor so WebView NEVER jumps upward or falsely engages scrollLock!
    if (chatEl && !isInteractiveToggle) {
      if (shouldStickBottom) {
        setChatScrollTopClean(chatEl, Math.max(0, chatEl.scrollHeight - chatEl.clientHeight));
        if (typeof host.requestAnimationFrame === 'function') {
          if (stickBottomRaf !== null && typeof host.cancelAnimationFrame === 'function') host.cancelAnimationFrame(stickBottomRaf);
          stickBottomRaf = host.requestAnimationFrame(() => {
            stickBottomRaf = null;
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

  let lastTurnWasStopped = false;
  const onGenStart = (genType, _opts, dryRun) => {
    if (dryRun === true) return;
    if (isAuditorInFlight) {
      if (genType === 'swipe' || genType === 'regenerate' || genType === 'continue') abortActiveAudit();
      else return;
    }
    const ctx = st.getContext();
    if (!isApocCharacter(ctx)) return;
    lastTurnWasStopped = false;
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
    abortActiveAudit();
    const ctx = st.getContext();
    if (!isApocCharacter(ctx)) return;
    lastTurnWasStopped = false;
    armFollowBottom(180000);
    syncDatabaseAndPrompt(false, 'normal');
    snapChatToBottom();
  };
  if (initCtx.eventSource?.on) {
    const evSent = evTypes.MESSAGE_SENT || 'message_sent';
    initCtx.eventSource.on(evSent, onMessageSent);
    boundEvents.push([evSent, onMessageSent]);
  }

  const FALLBACK_ST_EVENTS = {
    USER_MESSAGE_RENDERED: 'user_message_rendered',
    CHARACTER_MESSAGE_RENDERED: 'character_message_rendered',
    GENERATION_ENDED: 'generation_ended',
    GENERATION_STOPPED: 'generation_stopped',
    MESSAGE_SWIPED: 'message_swiped',
    MESSAGE_EDITED: 'message_edited',
    MESSAGE_DELETED: 'message_deleted',
    CHAT_CHANGED: 'chat_id_changed',
    MESSAGE_UPDATED: 'message_updated',
    MORE_MESSAGES_LOADED: 'more_messages_loaded',
    APP_READY: 'app_ready'
  };

  function bindStEvent(evName, handler) {
    if (!evName || !initCtx.eventSource?.on) return;
    initCtx.eventSource.on(evName, handler);
    boundEvents.push([evName, handler]);
  }

  // Stabilize scroll immediately AFTER TavernHelper better_message_to_load removes top .mes elements!
  const onNewMsgDomRendered = () => {
    if (disposed) return;
    ensureChatDomBound();
    if (followBottomActive) snapChatToBottom();
    if (!isGenerating) scheduleRender(false);
  };
  for (const name of ['USER_MESSAGE_RENDERED', 'CHARACTER_MESSAGE_RENDERED']) {
    bindStEvent(evTypes[name] || FALLBACK_ST_EVENTS[name], onNewMsgDomRendered);
  }

  const onStreamToken = () => {
    if (disposed || !isGenerating || !followBottomActive) return;
    scheduleStreamFollowSnap();
  };
  bindStEvent(evTypes.STREAM_TOKEN_RECEIVED || 'stream_token_received', onStreamToken);

  const onGenStopped = () => {
    if (isAuditorInFlight) return;
    lastTurnWasStopped = true;
    isGenerating = false;
    scheduleRender(false);
  };
  const onGenEndedNormal = () => {
    if (isAuditorInFlight) return;
    const wasMainGen = isGenerating;
    isGenerating = false;
    scheduleRender(false);
    if (followBottomActive) {
      snapChatToBottom();
      armFollowBottom(500);
    }
    if (wasMainGen && !lastTurnWasStopped) {
      const ctxNow = st.getContext();
      const lastChatMsg = Array.isArray(ctxNow?.chat) && ctxNow.chat.length > 1 ? ctxNow.chat[ctxNow.chat.length - 1] : null;
      const endedTruncated = Boolean(lastChatMsg && !lastChatMsg.is_user && isIncompleteTruncatedAiFloor(lastChatMsg.mes || ''));
      if (!endedTruncated && isApocCharacter(ctxNow) && Array.isArray(ctxNow.chat)) {
        const curRounds = countCompletedAiRounds(ctxNow.chat);
        const lastAudited = typeof ctxNow.chatMetadata?.apoc_last_audited_ai_round === 'number'
          ? Math.min(curRounds, ctxNow.chatMetadata.apoc_last_audited_ai_round)
          : 0;
        const deltaRounds = curRounds - lastAudited;

        if (deltaRounds >= AUDIT_INTERVAL_ROUNDS) {
          host.clearTimeout(periodicAuditTimer);
          periodicAuditTimer = host.setTimeout(() => {
            periodicAuditTimer = null;
            if (!disposed && !isGenerating && !lastTurnWasStopped) {
              runAsyncAiLedgerAudit('periodic5');
            }
          }, 450);
        } else {
          const remRounds = AUDIT_INTERVAL_ROUNDS - deltaRounds;
          auditUiState = {
            state: 'idle',
            badge: `✓ 本地 #ID 硬检已过 (${deltaRounds}/${AUDIT_INTERVAL_ROUNDS})`,
            summary: `本轮已由本地 #ID 守门员实时校验 · 再过 ${remRounds} 轮自动执行 AI 九维核算`,
            canUndo: Boolean(ctxNow.chatMetadata?.apoc_audit_rollback)
          };
          if (ctxNow.chatMetadata) {
            ctxNow.chatMetadata.apoc_last_audit_ui = auditUiState;
            if (typeof ctxNow.saveMetadataDebounced === 'function') ctxNow.saveMetadataDebounced();
          }
          scheduleRender(false);
        }
      }
    }
  };
  bindStEvent(evTypes.GENERATION_ENDED || FALLBACK_ST_EVENTS.GENERATION_ENDED, onGenEndedNormal);
  bindStEvent(evTypes.GENERATION_STOPPED || FALLBACK_ST_EVENTS.GENERATION_STOPPED, onGenStopped);

  const promptReadyEv = evTypes.CHAT_COMPLETION_PROMPT_READY || 'chat_completion_prompt_ready';
  const onPromptReady = (eventData) => {
    if (disposed || isAuditorInFlight || !eventData || eventData.dryRun === true || !Array.isArray(eventData.chat)) return;
    const ctx = st.getContext();
    if (!isApocCharacter(ctx)) return;
    applySteppedCacheWindowToApiChat(eventData.chat);
  };
  bindStEvent(promptReadyEv, onPromptReady);

  const onForceRescanRender = () => {
    abortActiveAudit();
    isGenerating = false;
    ensureChatDomBound();
    scheduleRender(true);
  };
  const onChatChanged = () => {
    abortActiveAudit();
    host.clearTimeout(periodicAuditTimer);
    periodicAuditTimer = null;
    if (lastChatId) ratchetByChatId.set(lastChatId, { ...steppedWindowRatchet });
    const nextChatId = String(st.getContext()?.chatId || '');
    if (nextChatId && ratchetByChatId.has(nextChatId)) {
      steppedWindowRatchet = { ...ratchetByChatId.get(nextChatId) };
    } else {
      resetSteppedWindowRatchet();
    }
    lastRawCheckpoint = null;
    lastScannedCount = 0;
    lastAiFingerprint = '';
    lastIncrementalPrefixFp = '';
    lastAuditedTurnKey = '';
    activeTab = 'npcs';
    searchFilter = '';
    selectedBaseAnchorKey = '';
    selectedBaseDimFilter = 'all';
    auditUiState = {
      state: 'idle',
      badge: '✓ 双层复检就绪',
      summary: `每轮本地 #ID 硬锁 ＋ 每 ${AUDIT_INTERVAL_ROUNDS} 轮后台 AI 书记员九维账本与周边测绘核算`,
      canUndo: Boolean(st.getContext()?.chatMetadata?.apoc_audit_rollback)
    };
    onForceRescanRender();
  };
  for (const name of ['MESSAGE_SWIPED', 'MESSAGE_EDITED', 'MESSAGE_DELETED']) {
    bindStEvent(evTypes[name] || FALLBACK_ST_EVENTS[name], onForceRescanRender);
  }
  bindStEvent(evTypes.CHAT_CHANGED || FALLBACK_ST_EVENTS.CHAT_CHANGED, onChatChanged);
  bindStEvent('chatLoaded', onChatChanged);

  const onSoftRender = () => {
    ensureChatDomBound();
    if (!isGenerating) scheduleRender(false);
  };
  for (const name of ['MESSAGE_UPDATED', 'MORE_MESSAGES_LOADED']) {
    bindStEvent(evTypes[name] || FALLBACK_ST_EVENTS[name], onSoftRender);
  }

  let boundChatScrollNode = null;
  let chatResizeObs = null;
  let chatChildMutObs = null;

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
  const onChatTouchCancel = () => {
    lastTouchY = null;
  };
  const onChatScroll = () => {
    if (disposed || !boundChatScrollNode) return;
    if (isProgrammaticScroll && lastProgrammaticScrollTop !== null && Math.abs(boundChatScrollNode.scrollTop - lastProgrammaticScrollTop) <= 1) return;
    // Only record user's true bottom gap when #chat dimensions are steady (NOT mid-keyboard/textarea resize!)
    if (
      boundChatScrollNode.clientHeight === trackedClientH &&
      boundChatScrollNode.offsetHeight === trackedOffsetH &&
      boundChatScrollNode.clientWidth === trackedClientW
    ) {
      savedBottomGap = Math.max(0, boundChatScrollNode.scrollHeight - boundChatScrollNode.clientHeight - boundChatScrollNode.scrollTop);
      trackedScrollH = boundChatScrollNode.scrollHeight;
      if (isGenerating && !followBottomActive && savedBottomGap <= 18) {
        followBottomActive = true;
      }
    }
  };

  function detachChatDomListeners() {
    if (chatResizeObs) {
      try { chatResizeObs.disconnect(); } catch (_) {}
      chatResizeObs = null;
    }
    if (chatChildMutObs) {
      try { chatChildMutObs.disconnect(); } catch (_) {}
      chatChildMutObs = null;
    }
    if (boundChatScrollNode) {
      try {
        boundChatScrollNode.removeEventListener('wheel', onChatWheel);
        boundChatScrollNode.removeEventListener('touchstart', onChatTouchStart);
        boundChatScrollNode.removeEventListener('touchmove', onChatTouchMove);
        boundChatScrollNode.removeEventListener('touchcancel', onChatTouchCancel);
        boundChatScrollNode.removeEventListener('scroll', onChatScroll);
      } catch (_) {}
      boundChatScrollNode = null;
    }
  }

  function ensureChatDomBound() {
    if (disposed) return;
    const node = getChatScrollEl();
    if (!node || node === boundChatScrollNode) return;
    detachChatDomListeners();
    boundChatScrollNode = node;
    snapshotChatScrollMetrics(node);
    node.addEventListener('wheel', onChatWheel, { passive: true });
    node.addEventListener('touchstart', onChatTouchStart, { passive: true });
    node.addEventListener('touchmove', onChatTouchMove, { passive: true });
    node.addEventListener('touchcancel', onChatTouchCancel, { passive: true });
    node.addEventListener('scroll', onChatScroll, { passive: true });

    if (typeof host.MutationObserver === 'function') {
      // Watches ONLY direct #chat .mes child additions/removals (0 overhead during streaming text updates inside .mes_text!)
      // Guarantees cold-boot redisplayChat() & printMessages() ALWAYS mount [BASE]/[VAULT] & highlights immediately.
      chatChildMutObs = new host.MutationObserver(() => {
        if (disposed || isGenerating) return;
        scheduleRender(false);
      });
      chatChildMutObs.observe(node, { childList: true });
    }

    if (typeof host.ResizeObserver === 'function') {
      // Neutralizes SillyTavern RossAscends-mods.js chatBlockResizeObserver's broken `scrollTop -= deltaHeight`
      // both synchronously and in post-observer microtask (still pre-paint!) regardless of observer registration order.
      chatResizeObs = new host.ResizeObserver(() => {
        if (disposed || !boundChatScrollNode) return;
        const newW = boundChatScrollNode.clientWidth;
        const newH = boundChatScrollNode.clientHeight;
        const newOffH = boundChatScrollNode.offsetHeight;
        const newScrollH = boundChatScrollNode.scrollHeight;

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
          savedBottomGap = Math.max(0, newScrollH - newH - boundChatScrollNode.scrollTop);
        }

        trackedClientW = newW;
        trackedClientH = newH;
        trackedOffsetH = newOffH;
        trackedScrollH = newScrollH;

        if (enforceTop !== null) {
          const applyEnforce = () => {
            if (disposed || !boundChatScrollNode) return;
            const liveMax = Math.max(0, boundChatScrollNode.scrollHeight - boundChatScrollNode.clientHeight);
            const clamped = followBottomActive ? liveMax : Math.max(0, Math.min(liveMax, enforceTop));
            if (Math.abs(boundChatScrollNode.scrollTop - clamped) > 1) {
              boundChatScrollNode.scrollTop = clamped;
              markProgrammaticScroll(boundChatScrollNode.scrollTop);
            }
          };
          applyEnforce();
          if (typeof queueMicrotask === 'function') {
            queueMicrotask(applyEnforce);
          }
        }
      });
      chatResizeObs.observe(node);
    }
  }

  // Live Gemini 4 Reasoning-Effort Dropdown Bridge for Google Official OpenAI-Compatible Endpoint
  // Ensures SillyTavern's UI Reasoning Effort dropdown (low/medium/high/max) dynamically syncs to reasoning_effort
  const origHostFetch = typeof host.fetch === 'function' ? host.fetch : null;
  let patchedFetchFn = null;
  function mapStEffortToGemini4(rawEffort) {
    const e = String(rawEffort || '').trim().toLowerCase();
    if (e === 'none' || e === 'off' || e === 'disabled') return 'none';
    if (e === 'min' || e === 'minimal' || e === 'low') return 'low';
    if (e === 'high') return 'high';
    if (e === 'max' || e === 'xhigh') return 'xhigh';
    return 'medium'; // 'medium' or 'auto' or empty -> sweet-spot 'medium'
  }
  if (origHostFetch) {
    patchedFetchFn = async function apocGemini4CompatFetch(input, init) {
      if (disposed) return origHostFetch.call(this, input, init);
      let isGeminiCustom = false;
      try {
        const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
        if (init && typeof init.body === 'string' && /\/api\/backends\/chat-completions\/generate\b/.test(urlStr)) {
          const payload = JSON.parse(init.body);
          if (
            payload &&
            payload.chat_completion_source === 'custom' &&
            /generativelanguage\.googleapis\.com\/v1beta\/openai/i.test(String(payload.custom_url || '')) &&
            /^(?:models\/)?gemini-[34]/i.test(String(payload.model || ''))
          ) {
            isGeminiCustom = true;
            const uiEffort = isAuditorInFlight
              ? ((activeAuditMode === 'deep' || activeAuditMode === 'periodic5') ? 'medium' : 'low')
              : (payload.reasoning_effort || st?.getContext?.()?.chatCompletionSettings?.reasoning_effort || 'medium');
            if (isAuditorInFlight) {
              payload.max_tokens = Math.max(Number(payload.max_tokens) || 0, 16384);
            }
            const mappedEffort = mapStEffortToGemini4(uiEffort);
            const rawInc = String(payload.custom_include_body || '').trim();
            if (rawInc.startsWith('{')) {
              try {
                const incObj = JSON.parse(rawInc);
                if (incObj && typeof incObj === 'object' && !Array.isArray(incObj)) {
                  incObj.reasoning_effort = mappedEffort;
                  payload.custom_include_body = JSON.stringify(incObj);
                }
              } catch (_) {
                payload.custom_include_body = `reasoning_effort: ${mappedEffort}`;
              }
            } else {
              const prevInc = rawInc
                .split(/\r?\n/)
                .filter(l => l.trim() && !/^\s*reasoning_effort\s*:/.test(l));
              prevInc.push(`reasoning_effort: ${mappedEffort}`);
              payload.custom_include_body = prevInc.join('\n');
            }
            if (!payload.custom_prompt_post_processing) {
              payload.custom_prompt_post_processing = 'semi';
            }
            const reqExcludes = ['top_k', 'logit_bias', 'presence_penalty', 'frequency_penalty', 'seed', 'logprobs', 'top_logprobs', 'verbosity'];
            const curEx = new Set(
              String(payload.custom_exclude_body || '')
                .split(/[\r\n,]+/)
                .map(x => x.replace(/^\s*-\s*/, '').trim())
                .filter(Boolean)
            );
            for (const k of reqExcludes) {
              curEx.add(k);
              delete payload[k];
            }
            payload.custom_exclude_body = [...curEx].map(k => `- ${k}`).join('\n');
            init = Object.assign({}, init, { body: JSON.stringify(payload) });
          }
        }
      } catch (_) {}
      const resp = await origHostFetch.call(this, input, init);
      try {
        const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
        if (!resp.ok && isGeminiCustom && (resp.status === 401 || resp.status === 403) && /\/api\/backends\/chat-completions\/generate\b/.test(urlStr)) {
          const cloned = resp.clone();
          cloned.text().then(txt => {
            if (/API_KEY_INVALID|API key not valid|UNAUTHENTICATED|401|403/i.test(txt) && host.toastr?.warning) {
              host.toastr.warning('请点开顶部【插头图标 → Custom → API Key】，粘贴一次你的 Google AI Studio 密钥并点 Connect，即可启用 Gemini 4 思考档位直连！', '需在 Custom 填入一次 Google 密钥', { timeOut: 9000 });
            }
          }).catch(() => {});
        }
      } catch (_) {}
      return resp;
    };
    host.fetch = patchedFetchFn;
  }

  ensureChatDomBound();
  bindStEvent(evTypes.APP_READY || FALLBACK_ST_EVENTS.APP_READY, () => {
    ensureChatDomBound();
    scheduleRender(false);
  });

  let inputTimer = null;
  const onTextareaPreInteract = () => {
    if (!boundChatScrollNode || followBottomActive) return;
    if (
      boundChatScrollNode.clientHeight === trackedClientH &&
      boundChatScrollNode.offsetHeight === trackedOffsetH
    ) {
      savedBottomGap = Math.max(0, boundChatScrollNode.scrollHeight - boundChatScrollNode.clientHeight - boundChatScrollNode.scrollTop);
      trackedScrollH = boundChatScrollNode.scrollHeight;
    }
  };
  const onTextareaInput = () => {
    if (isProgrammaticTaSync) return;
    refreshActionCardHighlights();
    host.clearTimeout(inputTimer);
    inputTimer = host.setTimeout(() => syncDatabaseAndPrompt(false), 220);
  };
  const isSendTextareaEv = (ev) => Boolean(ev && ev.target && ev.target.id === 'send_textarea');
  const onDocFocusIn = (ev) => { if (isSendTextareaEv(ev)) onTextareaPreInteract(); };
  const onDocBeforeInput = (ev) => { if (isSendTextareaEv(ev)) onTextareaPreInteract(); };
  const onDocInput = (ev) => { if (isSendTextareaEv(ev)) onTextareaInput(); };

  if (typeof doc.addEventListener === 'function') {
    doc.addEventListener('touchstart', onDelegatedActionTouchStart, { capture: true, passive: true });
    doc.addEventListener('touchmove', onDelegatedActionTouchMove, { capture: true, passive: true });
    doc.addEventListener('touchend', onDelegatedActionTouchEnd, true);
    doc.addEventListener('touchcancel', onDelegatedActionTouchCancel, true);
    doc.addEventListener('click', onDelegatedActionCardClick, true);
    doc.addEventListener('focusin', onDocFocusIn, true);
    doc.addEventListener('beforeinput', onDocBeforeInput, true);
    doc.addEventListener('input', onDocInput, true);
  }

  function dispose() {
    if (disposed) return;
    abortActiveAudit();
    disposed = true;
    cancelFollowBottom();
    host.clearTimeout(renderTimer);
    host.clearTimeout(inputTimer);
    host.clearTimeout(periodicAuditTimer);
    if (stickBottomRaf !== null && typeof host.cancelAnimationFrame === 'function') host.cancelAnimationFrame(stickBottomRaf);
    if (snapBottomRaf !== null && typeof host.cancelAnimationFrame === 'function') host.cancelAnimationFrame(snapBottomRaf);
    if (progScrollRaf !== null && typeof host.cancelAnimationFrame === 'function') host.cancelAnimationFrame(progScrollRaf);
    stickBottomRaf = snapBottomRaf = progScrollRaf = null;
    detachChatDomListeners();
    if (typeof doc.removeEventListener === 'function') {
      doc.removeEventListener('touchstart', onDelegatedActionTouchStart, true);
      doc.removeEventListener('touchmove', onDelegatedActionTouchMove, true);
      doc.removeEventListener('touchend', onDelegatedActionTouchEnd, true);
      doc.removeEventListener('touchcancel', onDelegatedActionTouchCancel, true);
      doc.removeEventListener('click', onDelegatedActionCardClick, true);
      doc.removeEventListener('focusin', onDocFocusIn, true);
      doc.removeEventListener('beforeinput', onDocBeforeInput, true);
      doc.removeEventListener('input', onDocInput, true);
    }
    for (const [ev, fn] of boundEvents) {
      try {
        if (typeof initCtx.eventSource.removeListener === 'function') {
          initCtx.eventSource.removeListener(ev, fn);
        } else if (typeof initCtx.eventSource.off === 'function') {
          initCtx.eventSource.off(ev, fn);
        }
      } catch (_) {}
    }
    if (patchedFetchFn && host.fetch === patchedFetchFn && origHostFetch) {
      host.fetch = origHostFetch;
    }
    doc.querySelectorAll('#chat .apoc-vault-root, #chat .apoc-base-overview-root, #chat .apoc-trunc-warn').forEach(n => n.remove());
    clearAllExtensionPrompts(st.getContext());
    if (host[RUNTIME_KEY]?.dispose === dispose) delete host[RUNTIME_KEY];
  }

  host[RUNTIME_KEY] = {
    version: DB_VERSION,
    dispose,
    getDb: () => activeDb,
    rescan: () => syncDatabaseAndPrompt(true),
    audit: (mode = 'deep') => runAsyncAiLedgerAudit(mode),
    undoAudit: () => undoLastAuditPatch()
  };
  window.addEventListener('pagehide', dispose, { once: true });
  window.addEventListener('unload', dispose, { once: true });
  scheduleRender();
})();
