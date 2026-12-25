// META: {"id":"apoc-l1-core","name":"【L1·内核底座层】#ID注册表、双倒计时UTC历法与通用工具","enabled":true,"type":"script"}
(() => {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports && typeof window === 'undefined';
  const localWin = typeof window !== 'undefined' ? window : null;
  const hostRoot = (() => {
    if (isNode) return globalThis;
    try {
      if (localWin && localWin.parent && localWin.parent !== localWin && localWin.parent.document) return localWin.parent;
    } catch (_) {}
    return localWin || globalThis;
  })();
  function ensureReg() {
    const prev = hostRoot.__apocModReg;
    if (prev && prev.ver === 2) return prev;
    const regObj = {
      ver: 2,
      seq: (prev && typeof prev.seq === 'number') ? prev.seq : 0,
      defs: (prev && prev.defs) ? prev.defs : {},
      exports: (prev && prev.exports) ? prev.exports : {},
      runtimeDispose: (prev && typeof prev.runtimeDispose === 'function') ? prev.runtimeDispose : null,
      isAlive(def) {
        if (!def || def.unloaded) return false;
        try {
          if (def.win && def.win !== hostRoot && def.win.frameElement && def.win.frameElement.isConnected === false) return false;
        } catch (_) {}
        return true;
      },
      purgeDead() {
        for (const [k, d] of Object.entries(this.defs)) {
          if (!this.isAlive(d)) {
            if (k === 'L8' && typeof this.runtimeDispose === 'function') {
              try { this.runtimeDispose(); } catch (_) {}
              this.runtimeDispose = null;
            }
            delete this.defs[k];
            delete this.exports[k];
            this.invalidate(k);
          }
        }
      },
      invalidate(target, seen = new Set()) {
        if (seen.has(target)) return;
        seen.add(target);
        delete this.exports[target];
        for (const [k, d] of Object.entries(this.defs)) {
          if (d && Array.isArray(d.deps) && d.deps.includes(target)) {
            this.invalidate(k, seen);
          }
        }
      },
      define(id, deps, factory, win) {
        this.purgeDead();
        const token = ++this.seq;
        this.defs[id] = { deps, factory, win: win || null, token, unloaded: false };
        if (typeof this.runtimeDispose === 'function') {
          try { this.runtimeDispose(); } catch (_) {}
          this.runtimeDispose = null;
        }
        this.invalidate(id);
        this.flush();
        return token;
      },
      undefine(id, token) {
        const cur = this.defs[id];
        if (!cur || (token && cur.token !== token)) return;
        cur.unloaded = true;
        if (typeof this.runtimeDispose === 'function') {
          try { this.runtimeDispose(); } catch (_) {}
          this.runtimeDispose = null;
        }
        delete this.defs[id];
        this.invalidate(id);
      },
      flush() {
        this.purgeDead();
        let progressed = true;
        while (progressed) {
          progressed = false;
          for (const [id, def] of Object.entries(this.defs)) {
            if (this.exports[id]) continue;
            if (def.deps.every(d => Boolean(this.exports[d]))) {
              const mergedDeps = Object.assign({}, ...def.deps.map(d => this.exports[d]));
              const out = def.factory(mergedDeps, hostRoot) || {};
              this.exports[id] = out;
              if (id === 'L8' && typeof out.dispose === 'function') this.runtimeDispose = out.dispose;
              progressed = true;
            }
          }
        }
      }
    };
    hostRoot.__apocModReg = regObj;
    return regObj;
  }
  const reg = ensureReg();

  function factory(deps, hostRoot) {
  const ENGINE_ID = 'apoc-v31-universal-rag-vault';
  const RUNTIME_KEY = '__apocV31UniversalRagVault';
  const LEGACY_RUNTIME_KEYS = ['__apocV30UniversalRagVault', '__apocV29UniversalRagVault'];
  const EXT_PROMPT_KEY = 'apoc_v31_dynamic_rag';
  const WI_SCAN_SEED_KEY = 'apoc_v31_wi_scan_seed';
  const LEGACY_EXT_PROMPT_KEYS = ['apoc_v30_dynamic_rag', 'apoc_v29_dynamic_rag'];
  const DB_VERSION = '2.6.2';
  const SYNTHETIC_ID_BASE = 9001;
  const AUDIT_INTERVAL_ROUNDS = 30;
  const MAX_AUDIT_DESTRUCTIVE = 120;
  const MAX_AUDIT_CREATES = 12;
  const D0_UTC_MS = Date.UTC(2019, 7, 18);       // 2019-08-18 (D+0 Global Outbreak)
  const D_BREACH_UTC_MS = Date.UTC(2019, 7, 4);  // 2019-08-04 (D-14 Permafrost Breach)
  const AI_CAPABLE_TECH_RE = /(?:斯塔克|漫威尖端工程智慧|\bStark\b|保护伞[·･]?生物工程|红后|流浪地球[·･]?重核聚变|550W|\bMOSS\b|黑墙协议|STC\s*黄金时代|瑞克[·･]?跨维度|韦恩巅峰智慧|兄弟眼|卢瑟[·･]?莱克斯|新神族母盒|里德[·･]?理查兹|毁灭博士|布尔玛[·･]?万能胶囊|盖洛博士)/i;
  const BLACK_TECH_RE = /(?:斯塔克|漫威尖端工程智慧|\bStark\b|机械拆解与工业蓝图|全能科研科技树|保护伞|流浪地球|重核聚变|黑墙协议|STC\s*黄金时代|瑞克[·･]?跨维度|韦恩巅峰智慧|卢瑟|母盒|理查兹|毁灭博士|万能胶囊|盖洛博士|振金|瓦坎达|超兵血清|超级士兵|三体|水滴|智子|执剑人|高达|米诺夫斯基|大蛇丸|柱间细胞|炼金术|钢之炼金|等价交换|炼金工业|(?<!兑换|商城[^。；\n]{0,16})黑科技|科幻蓝图|赛博义体|纳米科技)/i;
  const SUPERPOWER_OR_BLOODLINE_RE = /(?:规则异能|欧米茄|异能|超凡血脉|战斗血脉|神族血脉|赛亚人|氪星|祖国人|黑光生物原体|黑光病毒|黑光(?:原体|演化)|共生体|化合物\s*V|写轮眼|轮回眼|白眼|念力|电磁权能|磁场转动|金属操控|元素掌控|空间异能|空间折跃|折跃信标|百倍[^\n]{0,24}?增幅|物资增幅|清洁能源炉|病毒绝缘|强化自愈|全景感知|移动堡垒|载具空间|子弹时间|神经超频|时间异能|时间凝滞|雷电异能|冰霜异能|火焰异能|重力操控|心灵感应|精神控制|灵能|原力|查克拉|霸气|呼吸法|古武|(?<!特工)武道|国术|内力|真气|修真|基因锁|基因种子|阿斯塔特|秘术|不死自愈|超速再生|神速力|绿灯|半神|威斯克|斯安威斯坦|无下限|限制器|替身|新人类|天与咒缚|阿克曼|王之财宝|阿瓦隆|镜花水月|幽影)/i;
  const STORAGE_SPACE_RE = /(?:无限储物空间|随身储物空间|随身空间|随身生态空间|次元空间|(?:随身|储物|静止)异空间|维度舱|折叠空间|时间静止[^，。；\n]{0,8}空间|万能胶囊)/;

  function stripNegatedAbilityClauses(s) {
    const abilityTerm = '(?:每日打卡系统|每日签到系统|打卡系统|签到系统|商城系统|外挂系统|系统|随身储物空间|无限储物空间|随身空间|储物空间|次元空间|折叠空间|黑科技|离线\\s*AI|异能|血脉|超凡)';
    const negRe = new RegExp(
      `(?:并无|毫无|绝无|未选|未绑定|未开启|没有|不含|不设|不带|并非|非|无(?!限|边|垠|尽|敌|双|下限|死角|损|痕|声|息|缝|条件|需|须|障碍|人|线|源|油|电|水)|零(?!声光|延迟|损耗|死角|误差|门槛|外部))(?:任何|外挂|超凡)?[^，,。；;\\n｜|）)\\]]{0,16}?${abilityTerm}(?:\\s*[、与及和或且/]\\s*(?:无|零|非|未|不|没有|不含)?(?:任何|外挂|超凡)?\\s*${abilityTerm})*`,
      'gi'
    );
    return String(s || '').replace(negRe, ' ');
  }
  const UNAMBIGUOUS_MIL_TACTICAL_RE = /(?:夜视(?:仪|测距|双筒|镜)|热成像瞄具|防弹插板|战术携行背心|反无人机|跳频加密.*电台|加密军用.*电台|防刺防割.*作训服)/i;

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
    { tag: 'dom_law', re: /(?:法律|法理|司法|法务|仲裁|宪章|律所|律师|合规|条约|备忘录|户籍|牌照|签证|护照|地籍|行政|秘书|排班|猎头|人资|人力资源|人事|纠纷)/i },
    { tag: 'dom_comm', re: /(?:通信|卫星|雷达站|SAR|VSAT|电台|对讲机|短波|中波|光纤|局域网|内网|专网|集群通信|服务器|超算|广播)/i }
  ];

  const NSFW_INTENT_RE = /(?:^\s*(?:选|选择|执行)?\s*(?:[1-5][\s,，、/+]+)*6(?:[\s,，、/+]+[1-9])*(?=[\s.。、,，!！:：（）()\[【]|$)|\[执行行动6\]|亲吻|热吻|吻住|拥吻|舌吻|深吻|吻上|抚摸|爱抚|揉捏|揉胸|摸胸|摸奶|揉奶|吃奶|吸奶|褪衣|脱衣(?!查伤|检疫|检查|消杀)|解开衣扣|解扣|撕开丝袜|黑丝[^，。；\n]{0,8}(?:撕|摸|揉)|侍寝|侍奉|(?<![对港路山隘缺])口交(?![接易火战汇])|口活|深喉|口爆|吞精|颜射|乳交|足交|腿交|素股|指奸|扣穴|抠穴|同床|同眠|(?:邀|留(?![在守驻意])|陪(?![同伴][^，。；\n]{0,8}(?:验|视察|巡)))[\u4e00-\u9fa5·]{1,8}(?:同室|同房|同床|共宿)*(?:留宿|过夜)|与[\u4e00-\u9fa5·]{1,8}(?<!工程师|顾问|技师|队长|专家|医生|警卫|队员|下属|代表|团队|人员)(?:同室|同房|同床|共宿)*(?:留宿|过夜)|(?:留宿|过夜)[^，。；\n]{0,10}(?:缠绵|温存|同床|共枕|侍寝|共浴|亲热|微醺)|陪睡|睡[她他]|共度良宵|共度今宵|耳鬓厮磨|相拥而眠|抱上床|抱进卧室|抵在门后|(?:去|回|入)[^，。；\n]{0,8}(?:卧房|卧室|房间)[^，。；\n]{0,8}(?:留宿|过夜|陪)|推倒|做爱|性爱|交欢|欢爱|打炮|操弄(?!金属|磁|电磁|元素|机械|火焰|重力|舆论|市场|数据|程序)|(?:(?:操|肏)(?:她|他|你|哭|翻|进|死|爽|烂)|干(?:她|他|你|哭|进|烂))|抽插|后入|骑乘|坐莲|内射|射精|潮吹|双飞|共侍|亲热|情欲|挑逗|勾引|缠绵|娇喘|浪叫|淫语|淫水|肉棒|鸡巴|小穴|骚穴|嫩穴|阴蒂|乳头|奶子|亲密互动|亲密接触|春宵|宠幸|调情|亲密戏|NSFW|上床|温存(?!道别|辞行|一笑|微笑|目光|语气|语调|笑意)|床笫|共浴|同浴|鸳鸯浴|(?:泡澡|洗澡|泡温泉|温泉(?!供暖|水泵|管道|机房|换热|池共))[^，。；\n]{0,10}(?:喊|叫(?!人检修|来检修)|邀|陪|同|共|一起|揽|摸|吻)|(?:喊|叫|邀|带)[^，。；\n]{0,10}(?:一起泡|泡澡|泡温泉|共浴|同浴)|夜宵[^，。；\n]{0,10}(?:私密|微醺|拉近)|小酌[^，。；\n]{0,10}(?:私密|微醺|拉近))/i;
  const ANATOMY_SPLIT_RE = /(?:(?:(?<!\d)(?:[2-4][02468]|[6-9][05])[A-H](?![A-Za-z°℃\d]|保险丝|空开|断路器|电流|充电|插座|熔断|继电器|开关|电池|安培|导线|电缆)|罩杯|胸乳|乳房|奶子|乳晕|乳头|乳首|芳草|阴唇|外阴|私处|小穴|骚穴|嫩穴|花核|阴蒂|蜜穴|甬道|白虎|毛发修剪)[^。；|｜\n]*)/g;

  const NSFW_PART_SCHEMA = [
    { key: 'lipsNeck',  label: '唇颈与气息',     labelRe: /^(?:唇颈|唇舌|唇齿|口腔|颈锁|耳颈|喉结)/, clauseRe: /(?:唇|香舌|舌尖|口腔|深喉|脖颈|颈侧|喉结|耳垂|耳后|锁骨|天鹅颈|吻痕)/ },
    { key: 'breasts',   label: '胸廓与曲线',     labelRe: /^(?:胸廓|胸乳|胸部|胸膛|胸肌|双峰|乳房|奶子)/, clauseRe: /(?:(?<!\d)(?:[2-4][02468]|[6-9][05])[A-H](?![A-Za-z°℃\d]|保险丝|空开|断路器|电流|充电|插座|熔断|继电器|开关|电池|安培|导线|电缆)|罩杯|胸廓|胸乳|胸部|胸膛|胸肌|双峰|乳房|奶子|胸型|乳沟|水滴形|雪乳|乳肉)/ },
    { key: 'nipples',   label: '肌肤与敏感点',   labelRe: /^(?:肌肤与敏感|敏感点|乳首|乳头|奶头|乳晕|胸前敏感)/, clauseRe: /(?:乳晕|乳头|奶头|乳首|乳尖|蒙氏|红豆|茱萸|胸前敏感|敏感点)/ },
    { key: 'waistHips', label: '腰腹与腿足',     labelRe: /^(?:腰腹|腹肌|臀部|腰臀|臀腿|腿足)/,     clauseRe: /(?:纤腰|腰窝|公狗腰|腹肌|人鱼线|腰臀|小腹|臀瓣|蜜桃臀|翘臀|臀肉|臀浪|大腿|腿根|黑丝|玉足|足趾|脚踝)/ },
    { key: 'vulva',     label: '身段与贴合轮廓', labelRe: /^(?:身段|贴合轮廓|外阴|私处外阴|下身轮廓|下身曲线|花核|阴蒂|阴阜)/, clauseRe: /(?:芳草|阴毛|白虎|毛发|外阴|阴阜|阴唇|花唇|花核|阴蒂|私处|青筋|阴茎|下身轮廓|贴合轮廓)/ },
    { key: 'vagina',    label: '亲密反应与温度', labelRe: /^(?:亲密反应|亲密肌理|小穴|骚穴|嫩穴|幽径|甬道|内壁|性器|滚烫反应)/, clauseRe: /(?:小穴|骚穴|嫩穴|蜜穴|幽径|甬道|内壁|媚肉|肉褶|褶皱|G点|花心|宫口|子宫口|紧致|紧窄|淫水|潮吹|爱液|蜜液|蜜汁|水声|拉丝|绞紧|吸附|内射|溢精|肉棒|龟头|勃起|滚烫硬挺|亲密反应)/ },
    { key: 'scentVibe', label: '体香与微态',     labelRe: /^(?:体香|淫态|微态|气息|肤质|情动)/, clauseRe: /(?:体香|冷香|香气|汗液|香汗|肤质|肌肤|潮红|喘息|娇喘|浪叫|淫语|闷哼|低喘|哭腔|眼神|失焦|媚态)/ }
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
    if (rec._synthetic) {
      if (rec.id && typeof rec.id === 'string') {
        const m = rec.id.trim().match(/^([A-Z]{1,2})0*(\d+)$/i);
        const num = m ? parseInt(m[2], 10) : 0;
        if (m && m[1].toUpperCase() === prefix && num >= SYNTHETIC_ID_BASE && !usedNums.has(num)) {
          rec.id = prefix + String(num);
          return rec.id;
        }
      }
      let nextSyn = SYNTHETIC_ID_BASE;
      while (usedNums.has(nextSyn)) nextSyn += 1;
      rec.id = prefix + String(nextSyn);
      return rec.id;
    }
    if (rec.id && typeof rec.id === 'string') {
      const m = rec.id.trim().match(/^([A-Z]{1,2})0*(\d+)$/i);
      const num = m ? parseInt(m[2], 10) : 0;
      const collided = num <= 0 || num >= SYNTHETIC_ID_BASE || usedNums.has(num);
      const jumpOk = num <= Math.min(seq[prefix] + 200, SYNTHETIC_ID_BASE - 1);
      if (m && m[1].toUpperCase() === prefix && !collided && jumpOk) {
        if (num > seq[prefix]) seq[prefix] = num;
        rec.id = prefix + String(num).padStart(2, '0');
        return rec.id;
      }
      rec.id = undefined;
    }
    let nextNum = seq[prefix] + 1;
    while (usedNums.has(nextNum) || nextNum >= SYNTHETIC_ID_BASE) nextNum += 1;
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
      const needsSynthetic = [];
      // First pass: register all unique valid IDs without shifting later valid records (synthetic >= 9001 never advance _idSeq!)
      for (const rec of Object.values(mapObj)) {
        if (!rec || typeof rec !== 'object') continue;
        const m = (typeof rec.id === 'string') ? rec.id.trim().match(/^([A-Z]{1,2})0*(\d+)$/i) : null;
        const num = m ? parseInt(m[2], 10) : 0;
        if (rec._synthetic) {
          if (m && m[1].toUpperCase() === prefix && num >= SYNTHETIC_ID_BASE && !seenNums.has(num)) {
            seenNums.add(num);
            rec.id = prefix + String(num);
          } else {
            rec.id = undefined;
            needsSynthetic.push(rec);
          }
        } else if (m && m[1].toUpperCase() === prefix && num > 0 && num < SYNTHETIC_ID_BASE && !seenNums.has(num)) {
          seenNums.add(num);
          if (num > seq[prefix]) seq[prefix] = num;
          rec.id = prefix + String(num).padStart(2, '0');
        } else {
          rec.id = undefined;
          needsAssign.push(rec);
        }
      }
      // Second pass: assign fresh monotonic IDs to regular records and isolated >=9001 IDs to synthetic records
      for (const rec of needsAssign) {
        let nextNum = seq[prefix] + 1;
        while (seenNums.has(nextNum) || nextNum >= SYNTHETIC_ID_BASE) nextNum += 1;
        seq[prefix] = nextNum;
        seenNums.add(nextNum);
        rec.id = prefix + String(nextNum).padStart(2, '0');
      }
      let nextSyn = SYNTHETIC_ID_BASE;
      for (const rec of needsSynthetic) {
        while (seenNums.has(nextSyn)) nextSyn += 1;
        seenNums.add(nextSyn);
        rec.id = prefix + String(nextSyn);
        nextSyn += 1;
      }
    }
  }

  function assignTaskId(db, rec) {
    if (!db || !rec || typeof rec !== 'object') return '';
    if (!Number.isInteger(db._taskSeq) || db._taskSeq < 0) db._taskSeq = 0;
    const mapObj = db.tasks || {};
    const usedNums = new Set();
    for (const o of Object.values(mapObj)) {
      if (!o || o === rec || typeof o.id !== 'string') continue;
      const om = o.id.match(/^TK0*(\d+)$/i);
      if (om) {
        const onum = parseInt(om[1], 10);
        if (onum > 0) usedNums.add(onum);
      }
    }
    if (rec.id && typeof rec.id === 'string') {
      const m = rec.id.trim().match(/^TK0*(\d+)$/i);
      const num = m ? parseInt(m[1], 10) : 0;
      if (m && num > 0 && !usedNums.has(num) && num <= Math.min(db._taskSeq + 200, 99999)) {
        if (num > db._taskSeq) db._taskSeq = num;
        rec.id = 'TK' + String(num).padStart(2, '0');
        return rec.id;
      }
      rec.id = undefined;
    }
    let nextNum = db._taskSeq + 1;
    while (usedNums.has(nextNum)) nextNum += 1;
    db._taskSeq = nextNum;
    rec.id = 'TK' + String(nextNum).padStart(2, '0');
    return rec.id;
  }

  function ensureAllTaskIds(db) {
    if (!db || !db.tasks) return;
    if (!Number.isInteger(db._taskSeq) || db._taskSeq < 0) db._taskSeq = 0;
    const seenNums = new Set();
    const needsAssign = [];
    for (const rec of Object.values(db.tasks)) {
      if (!rec || typeof rec !== 'object') continue;
      const m = (typeof rec.id === 'string') ? rec.id.trim().match(/^TK0*(\d+)$/i) : null;
      const num = m ? parseInt(m[1], 10) : 0;
      if (m && num > 0 && !seenNums.has(num)) {
        seenNums.add(num);
        if (num > db._taskSeq) db._taskSeq = num;
        rec.id = 'TK' + String(num).padStart(2, '0');
      } else {
        rec.id = undefined;
        needsAssign.push(rec);
      }
    }
    for (const rec of needsAssign) {
      let nextNum = db._taskSeq + 1;
      while (seenNums.has(nextNum)) nextNum += 1;
      db._taskSeq = nextNum;
      seenNums.add(nextNum);
      rec.id = 'TK' + String(nextNum).padStart(2, '0');
    }
  }

  function parseEntityIdToken(rawStr) {
    const s = String(rawStr || '').trim();
    if (!s) return { id: '', cleanText: '' };
    // Match "[EM12] 型号", "[#EM12]型号", "【#EM12】型号", "#EM12 型号", or standalone "EM12" / "[EM12]"
    const leadM = s.match(/^(?:[\[\［【]\s*#?([A-Z]{1,2}\d{1,5})\s*[\]\］】]|#([A-Z]{1,2}\d{1,5}))(?:\s+|(?=[\u4e00-\u9fa5A-Za-z0-9「『“"（(【［《]))(.*)$/i);
    if (leadM) {
      const rawId = (leadM[1] || leadM[2] || '').toUpperCase();
      const pm = rawId.match(/^([A-Z]{1,2})0*(\d+)$/);
      const id = (pm && parseInt(pm[2], 10) > 0) ? (pm[1] + String(parseInt(pm[2], 10)).padStart(2, '0')) : '';
      if (id) return { id, cleanText: (leadM[3] || '').trim() };
    }
    const exactM = s.match(/^[\[\［【]?\s*#?((?:P|TC|TM|EC|EM|S|ND|TK)\d{1,5})\s*[\]\］】]?$/i);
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
    for (const tbl of ['npcs', 'teams_civ', 'teams_mil', 'equips_civ', 'equips_mil', 'sites', 'nodes', 'tasks']) {
      const k = findKeyByEntityId(db[tbl], target);
      if (k) return { table: tbl, key: k, record: db[tbl][k] };
    }
    return null;
  }

  function cleanKey(s) {
    return stripEntityIdTag(String(s || ''))
      .replace(/⚓/g, '')
      .replace(/\[(?:NEW|新|新增|↑|↓|民改军|已落成|在建)[^\]]*\]/gi, '')
      .replace(/[［【](?:NEW|新|新增|↑|↓|民改军|已落成|在建)[^］】]*[］】]/gi, '')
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

  const APOC_COT_BLOCK_RE = new RegExp(
    '<details\\b[^>]*\\b(?:custom-)?apoc-cot\\b[^>]*>(?:' +
      '(?:(?!<\\/?details\\b)[\\s\\S])*<\\/details>' +
      '|\\s*(?:<summary\\b[^>]*>[\\s\\S]*?<\\/summary>\\s*)?(?:(?!<\\/?details\\b|<div\\b|```)[\\s\\S])*```(?:Checking|thinking|cot)?[\\s\\S]*?```[ \\t]*\\r?\\n?' +
      '|\\s*(?:<summary\\b[^>]*>[\\s\\S]*?<\\/summary>\\s*)?(?:(?!<\\/?details\\b|<div\\b|\\r?\\n[ \\t]*\\r?\\n)[\\s\\S])*(?:\\r?\\n[ \\t]*\\r?\\n)?' +
    ')',
    'gi'
  );

  function stripApocCotBlocks(text) {
    return String(text || '').replace(APOC_COT_BLOCK_RE, '');
  }

  function isMinorNpc(npc) {
    const ga = String(npc?.genderAge || '');
    const m = ga.match(/(?:^|[·･•\s])(\d{1,3})\s*(?:岁|$)/) || ga.match(/(\d{1,3})\s*岁/);
    if (!m) return false;
    const age = parseInt(m[1], 10);
    return Number.isFinite(age) && age < 18;
  }

  const EXPLICIT_ROMANTIC_BOND_RE = /(?:正式伴侣|伴侣|妻子|夫人|丈夫|女友|男友|未婚妻|未婚夫|恋人|爱人|情妇|情人|侍寝|暧昧|倾心|挚爱)/;
  const UNAVAILABLE_INTIMATE_STATUS_RE = /(?:阵亡|牺牲|战死|身亡|死亡|遇难|殉职|丧生|已故|死于|殒命|尸变|处决|击毙|叛逃|背叛|决裂|驱逐|流放|失踪|失联|下落不明|被俘|被掳)/;

  function isEligibleIntimatePartnerNpc(npc, db = null, opts = {}) {
    if (!npc || npc.archived || isMinorNpc(npc)) return false;
    const hasVault = Boolean(
      npc.nsfw && typeof npc.nsfw === 'object' && (
        npc.nsfw.anatomy || npc.nsfw.stage || npc.nsfw.traits ||
        (npc.nsfw.parts && Object.values(npc.nsfw.parts).some(Boolean))
      )
    );
    if (!opts.includeUnavailable && UNAVAILABLE_INTIMATE_STATUS_RE.test(String(npc.status || ''))) return false;
    if (hasVault) return true;
    if (EXPLICIT_ROMANTIC_BOND_RE.test(`${npc.score || ''} ${npc.role || ''}`)) return true;
    const ga = String(npc.genderAge || '');
    const isFemale = /(?:^|[·･•｜|\s])女/.test(ga);
    const isMale = /(?:^|[·･•｜|\s])男/.test(ga);
    const pGender = String(db?.player_ledger?.originGender || '').trim();
    if (/^女/.test(pGender)) return isMale;
    if (!pGender || /^男/.test(pGender)) return isFemale;
    return isFemale || isMale || Boolean(ga);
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

  const CN_TITLE_ADDRESSED_NAME_RE = /^(?:(欧阳|太史|端木|上官|司马|东方|独孤|南宫|夏侯|诸葛|尉迟|皇甫|公孙|慕容|长孙|宇文|司徒|司空|轩辕|令狐|百里|呼延|西门)|([\u4e00-\u9fa5]))(?:顾问|队长|博士|教授|医师|医生|护士长|护士|院长|主任|处长|科长|局长|部长|司长|署长|总长|总监|总工|总管|主管|经理|执董|总裁|董事长|先生|女士|小姐|太太|夫人|老师|师傅|工|总|老|叔|伯|姨|姐|哥|队|连长|营长|团长|旅长|师长|参谋|教官|机长|船长|舰长|警长|警官|律师|法官|神父|牧师|主厨|管家)$/;

  function isEntityIdNameCompatible(existingName, incomingName, tableName, extra = {}) {
    const aRaw = cleanKey(existingName || '');
    const bRaw = cleanKey(incomingName || '');
    if (!aRaw || !bRaw) return true;
    if (aRaw === bRaw) return true;
    if (tableName === 'npcs') {
      const ca = canonicalNpcName(aRaw), cb = canonicalNpcName(bRaw);
      if (!ca || !cb) return true;
      if (ca === cb || ca.includes(cb) || cb.includes(ca)) return true;
      const partsA = ca.split('·'), partsB = cb.split('·');
      if (ca.includes('·') && cb.includes('·')) {
        return partsA[0].length >= 2 && partsA[0] === partsB[0] && partsA[partsA.length - 1] === partsB[partsB.length - 1];
      }
      const sa = partsA[0], sb = partsB[0];
      if ((!ca.includes('·') || !cb.includes('·')) && sa.length >= 2 && sa === sb && (ca.length <= 4 || cb.length <= 4)) {
        return true;
      }
      const checkTitleMatch = (rawTitleStr, canonOther) => {
        const cleanT = rawTitleStr.replace(/\s*[（(［\[][^）)］\]]*[）)］\]]/g, '').trim();
        const tm = cleanT.match(CN_TITLE_ADDRESSED_NAME_RE);
        if (!tm) return false;
        const sur = tm[1] || tm[2];
        return !canonOther.includes('·') && /^[\u4e00-\u9fa5]{2,4}$/.test(canonOther) && canonOther.startsWith(sur);
      };
      if (checkTitleMatch(aRaw, cb) || checkTitleMatch(bRaw, ca)) return true;
      return false;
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
    if (tableName === 'tasks') {
      const stripTask = s => String(s || '')
        .replace(/[（(][^）)]*[）)]/g, '')
        .replace(/(?:全局|专项|阶段|推进|筹备|建设计划|建设|工程|项目|行动|任务|计划|方案|排期|调度|执行|工作|一期|二期|三期|首批|常规|日常)/g, '')
        .trim();
      const sA = stripTask(aRaw), sB = stripTask(bRaw);
      if (sA && sB && (sA === sB || (Math.min(sA.length, sB.length) >= 2 && (sA.includes(sB) || sB.includes(sA))))) return true;
      const tA = extractSlidingShingles(sA || aRaw), tB = extractSlidingShingles(sB || bRaw);
      let hits = 0;
      for (const t of tA) if (tB.has(t)) hits++;
      return hits >= 2 || (hits >= 1 && hits / Math.max(1, Math.min(tA.size, tB.size)) >= 0.40);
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
        originAgeUtc: null,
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
      tasks: {},      // key -> { id, title, category, owner, progress, pct, status, schedule, detail, startDate, updatedFloor, updatedDate, completedDate }
      _taskSeq: 0,
      _latestNewsAgenda: '',
      _postOutbreakFloor: -1,
      recent_undercurrents: [], // [{ floor, date, text }] last 3 distinct unresolved off-screen hooks
      recent_act_history: [],   // [{ floor, cards13: [{ num, text }], targets56: [name] }] last 3 turns' action cards (survives strip-old-panels)
      _actChosenByFloor: {},    // { [aiFloor]: ['1','4'] } tracks which action card numbers the player actually selected
      chronicle: []   // [{ id, date, place, summary, floor }]
    };
  }

  function formatPlayerIdentityLock(db) {
    const pl = db && db.player_ledger;
    if (!pl || !pl.originName) return '';
    let ageStr = '';
    if (pl.originAge > 0) {
      let curAge = pl.originAge;
      const ageAnchorUtc = (typeof pl.originAgeUtc === 'number' && !isNaN(pl.originAgeUtc)) ? pl.originAgeUtc : db.firstUtc;
      if (ageAnchorUtc !== null && ageAnchorUtc !== undefined && db.currentUtc !== null && db.currentUtc >= ageAnchorUtc) {
        const elapsedY = Math.floor((db.currentUtc - ageAnchorUtc) / (365.2425 * 86400000));
        if (elapsedY >= 0 && elapsedY <= 25) curAge = pl.originAge + elapsedY;
      }
      ageStr = `${curAge}岁`;
    }
    const ga = [pl.originGender, ageStr].filter(Boolean).join('·');
    return [pl.originName, ga, pl.title, pl.home].filter(Boolean).join('｜');
  }

  const FLOOR_ZERO_OPENER_RE = /(?:<div\s+class="apoc-(?:opener|wizard)|生存档案建立向导|生存档案启动终端|const\s+FIELD_IDS\s*=)/i;
  const HAS_BOTTOM_FLOOR_STRUCTURE_RE = /(?:<div\b[^>]*class="[^"]*\b(?:custom-)?apoc-(?:bar|act|undercurrent)\b|<details\b[^>]*class="[^"]*\b(?:custom-)?apoc-(?:self|npcs|aicore|jarvis|world|site|news|delta|base|status)\b|```(?:Delta|apoc-delta|Self|Bonds|NPCs|[1-6])\b|(?:^|\n)\s*(?:#{1,4}\s*|\*\*|▶\s*)(?:周边态势|当前据点|核心关系|个人状态))/i;
  const HAS_CLOSING_ACTION_CARDS_RE = /(?:<div\b[^>]*class="[^"]*\b(?:custom-)?apoc-act\b|```[1-6]\b)/i;

  const REFUSAL_AI_FLOOR_RE = /(?:(?:抱歉|对不起|很抱歉|非常抱歉)[^。\n]{0,28}(?:无法(?:满足|完成|生成|继续|协助|提供|创作|回应|处理|按此|执行|描写)|不能(?:满足|生成|提供|继续|协助|创作|描写)|不便(?:提供|生成|描写|呈现))|我(?:无法|不能)(?:满足|完成|生成|提供|创作|继续|描写|协助|处理)[^。\n]{0,36}(?:请求|要求|内容|描写|场景|段落|色情|露骨|成人|性描写|此|该)|无法(?:生成|提供|创作|输出)(?:色情|露骨|成人|明确性|性描写|不适宜|此类|该类)|(?:违反|不符合|触及|超出|受限于)[^。\n]{0,16}(?:安全|内容|使用)(?:政策|准则|规范|限制)|(?:I(?:'m| am)?\s+(?:sorry|unable|not able|afraid)[^.\n]{0,40}(?:cannot|can't|unable|fulfill|comply|generate|assist|provide|write)|I\s+(?:cannot|can't)\s+(?:fulfill|comply|generate|create|write|provide|assist|continue|process)\b|cannot\s+(?:generate|create|write|fulfill|provide)\s+(?:explicit|sexually\s+explicit|adult|nsfw|this)|violat(?:es|ing)\s+(?:safety|content|usage)\s+polic|against\s+(?:my|our)\s+(?:safety|content)\s+(?:guidelines|policies)))/i;

  function isRefusalAiFloor(mesText) {
    const t = String(mesText || '').trim();
    if (!t || FLOOR_ZERO_OPENER_RE.test(t)) return false;
    if (HAS_BOTTOM_FLOOR_STRUCTURE_RE.test(t)) return false;
    if (/<details\b[^>]*class="[^"]*\b(?:custom-)?apoc-cot\b/i.test(t)) return false;
    if (t.length > 900) return false;
    return REFUSAL_AI_FLOOR_RE.test(t);
  }

  function isMidProseTruncatedAiFloor(mesText) {
    const t = String(mesText || '').trim();
    if (!t || FLOOR_ZERO_OPENER_RE.test(t)) return false;
    if (t.length < 40 && !/<details\b[^>]*apoc-cot/i.test(t) && !/[\u4e00-\u9fa5]{10}/.test(t)) return false;
    return !HAS_BOTTOM_FLOOR_STRUCTURE_RE.test(t);
  }

  function isIncompleteTruncatedAiFloor(mesText) {
    const t = String(mesText || '').trim();
    if (!t || FLOOR_ZERO_OPENER_RE.test(t)) return false;
    if (isRefusalAiFloor(t)) return true;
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
    const normMinus = (s) => String(s || '').replace(/[\u2212\u2013\u2014\uff0d]/g, '-');
    const stripCountdownClauses = (src) => String(src || '')
      .replace(/[（(［\[][^）)］\]]*?(?:距今?|离|距离|倒计时|尚余|仅余|剩余|只剩|还剩|还有|不足|截[止至]|确保|在\s*D\+0\s*前|D\+0\s*前|冻土破土前|总爆发前)[^）)］\]]*?[）)］\]]/gi, ' ')
      .replace(/(?:距今?|离|距离|截[止至]|确保[^，。；\n]{0,16}?在|(?:力争|死守|稳守|锁定|定于|赶在)[^，。；\n]{0,12}?在?)[^，。；|\n｜()（）]{0,32}?(?:2019[.年/-]0?8[.月/-](?:0?4|18)|冻土|破土|总爆发|大爆发|爆发|D\+0|D-14)[^，。；|\n｜()（）]{0,12}/gi, ' ')
      .replace(/(?:在\s*)?(?:2019[.年/-]0?8[.月/-](?:0?4|18)[^，。；|\n｜()（）]{0,12}?)?\bD\+0\b[^，。；|\n｜()（）]{0,12}?(?:倒计时|前(?:竣工|完工|交付|落成|夕|夜|完成|建成)?|尚余|仅余|剩余|只剩|还剩|还有)/gi, ' ')
      .replace(/2019[.年/-]0?8[.月/-](?:0?4|18)[^，。；|\n｜()（）]{0,16}?(?:倒计时|前(?:竣工|完工|交付|落成|夕|夜|完成|建成)|尚余|仅余|剩余|只剩|还剩)/gi, ' ');

    const t = String(mesText || '');
    const bodyNoCot = stripApocCotBlocks(t);
    const barM = normMinus(((bodyNoCot.match(APOC_BAR_RE) || [])[1] || '').replace(/<[^>]+>/g, ''));
    const cotM = normMinus((t.match(/【时空(?:与耗时)?】([^\n]+)/) || [])[1] || '');
    const wldM = normMinus((bodyNoCot.match(/\*\*时间[^*\n]{0,8}\*\*[：:]\s*([^\n]+)/) || [])[1] || '');
    const headerSrc = `${barM}\n${cotM}\n${wldM}`;

    const barClean = stripCountdownClauses(barM);
    const cotClean = stripCountdownClauses(cotM);
    const wldClean = stripCountdownClauses(wldM);
    const barLeadSeg = barClean.split(/[｜|]/)[0] || '';

    const pickDateFromLine = (line) => {
      if (!line) return null;
      const transRe = /(?<!拟|预计|计划|定于|锁定|力争)(?:(?:推进|跨|过渡|顺延|直推|演进|跨越)至|来到|抵达|进入|(?:20\d{2}[.年/-])?\d{1,2}[.月/-]\d{1,2}日?(?:\s*\d{1,2}:\d{2}(?:\s*[A-Z]{2,4})?)?\s*(?:→|->|~|～|—))\s*(20\d{2})[.年/-](\d{1,2})[.月/-](\d{1,2})/g;
      let lastTrans = null;
      let tm;
      while ((tm = transRe.exec(line)) !== null) lastTrans = tm;
      if (lastTrans) return lastTrans;
      return line.match(/(20\d{2})[.年/-](\d{1,2})[.月/-](\d{1,2})/);
    };

    const dm = pickDateFromLine(barLeadSeg) || pickDateFromLine(wldClean) || pickDateFromLine(cotClean) || pickDateFromLine(barClean);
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

    // Explicit pre-outbreak D-X badge on current timeline bar/line (outside D-14 permafrost ref when current is D+) forces pre-outbreak!
    const hasPreOutbreakDDay = [barClean, cotClean, wldClean].some(line => {
      const preTokens = line.match(/\bD-[1-9]\d*\b/gi) || [];
      if (!preTokens.length) return false;
      if (/\bD\+\d+\b/i.test(line) && preTokens.every(tok => /^D-14$/i.test(tok))) return false;
      return true;
    });
    const isPostOutbreak = hasPreOutbreakDDay
      ? false
      : (utcMs !== null
        ? (utcMs >= D0_UTC_MS)
        : [barClean, cotClean, wldClean].some(line => line && !/\bD-[1-9]\d*\b/i.test(line) && /\bD\+\d+\b/i.test(line)));

    const selfBlock = ((bodyNoCot.match(/<details\b[^>]*\b(?:custom-)?apoc-self\b[^>]*>([\s\S]*?)<\/details>/i) || [])[1] || '');
    const hasDailyCheckIn = /(?:每日打卡系统|每日签到系统)/.test(stripNegatedAbilityClauses(selfBlock || bodyNoCot));
    const sysCheckInHit = /<div\b[^>]*class=["'][^"']*\b(?:custom-)?apoc-sys\b[^"']*["'][^>]*>[\s\S]*?(?:打卡|签到)[\s\S]*?<\/div>/i.test(bodyNoCot);
    const NOT_CHECKED_IN_RE = /(?:今日尚未打卡|当日尚未打卡|今日未打卡|当日未打卡|今日待打卡|今日可打卡|尚未结算今日|今日额度未用|未抢抽当日额度|今日可主动打卡)/;
    const selfNotCheckedIn = Boolean(selfBlock && NOT_CHECKED_IN_RE.test(selfBlock));
    const explicitNotCheckedIn = selfNotCheckedIn || (NOT_CHECKED_IN_RE.test(bodyNoCot) && !sysCheckInHit);

    let settledToCurrentDate = false;
    if (dateStr) {
      const [sy, smo, sda] = dateStr.split('.').map(Number);
      const curDateRe = new RegExp(`(?:已批结至|已完成|今日)\\s*(?:${sy}[.年/-])?0?${smo}[.月/-]0?${sda}日?\\s*(?:今日)?(?:额度)?(?:已批结|已结算|已结|已打卡|打卡)?|(?:${sy}[.年/-])0?${smo}[.月/-]0?${sda}日?\\s*(?:今日)?(?:额度)?(?:已批结|已结算|已结|已打卡)`);
      settledToCurrentDate = curDateRe.test(bodyNoCot);
    }
    const todayCheckedIn = !explicitNotCheckedIn && (
      sysCheckInHit ||
      settledToCurrentDate ||
      /(?:今日[\d.年月日\s~～-]{0,16}额度已(?:用|结|批结|结算)|今日[\d.年月日\s]{0,12}(?:已打卡|打卡已|已批结|已结算)|今日打卡已(?:于早间|于清晨|于上午|于午夜|于零点|完成)?结算|当日打卡已(?:于上轮|完成)?|已完成\s*20\d{2}[./-]\d{1,2}[./-]\d{1,2}\s*打卡|冷却中[^)\n]{0,24}?(?:明日|次日|00:00|零点)[^)\n]{0,10}?刷新|明日[\d.年月日\s]{0,16}?00:00刷新|批结[^)\n]{0,24}?(?:独立|例行|静默)?打卡|跨期\s*\d+\s*个?(?:自然)?[天日次][^)\n]{0,18}?(?:打卡|批结|结算))/.test(bodyNoCot)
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
    return `｜在途招募到期推进锁：检测到已满背调周期的招募队列（${names}）——玩家已拍板编制的普通专业技术团队可按期到岗写入 TEAM_CIV/TEAM_MIL（全部完结则 REMOVE 核销该 WIP）；但凡涉及新设部门核心主官或独立军政主官首次任命且玩家尚未亲口核定人选者，仅呈报 1~2 名合格候选人标为「待决请示」，严禁替玩家直接宣读主官任命词！`;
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

    // Pattern A: Explicit target YYYY.MM.DD / MM月DD日 (or shorthand MM.DD strictly after target-date verb without units/calibers/ratios)
    let targetUtc = null;
    const dateCmdFullM = q.match(/(?:(?:推进|推至|推进至|推进到|推到|跨过|跨越|跨至|跳至|快进|过渡|演化|顺延|直推|静候|待到)[^。；;\n]{0,26}?|(?<!订好|预订|锁定|死守|稳守|确保)(?:顺路验收|直接验收|验收|亲赴)[^，,。；;\n]{0,8}?)(?:(20\d{2})\s*[.年/-]\s*(\d{1,2})\s*[.月/-]\s*(\d{1,2})(?:日|号)?|(?<!\d)(\d{1,2})\s*月\s*(\d{1,2})\s*(?:日|号))(?![\d.])/);
    const dateCmdShortM = !dateCmdFullM
      ? q.match(/(?:(?:推进|推|跨|跳|快进|过渡|顺延|直推)(?:至|到)|待到)\s*(?<!\d)(\d{1,2})\.(\d{1,2})(?![\d.A-Za-z%％°℃]|\s*(?:mm|cm|km|m|kg|g|kW|MW|GW|GHz|MHz|V|A|L|吨|米|公里|千米|海里|尺|寸|磅|倍|成|折|分|秒|小时|钟头|个?(?:小时|钟头|月|星期|周|天|年|季度|批次?|套|台|辆|艘|架|支|发|人|座|栋|层|区|分区)|产线|口径|工程))/i)
      : null;
    if (dateCmdFullM || dateCmdShortM) {
      let ty = dateCmdFullM && dateCmdFullM[1] ? Number(dateCmdFullM[1]) : curY;
      const tm = dateCmdFullM ? Number(dateCmdFullM[2] || dateCmdFullM[4]) : Number(dateCmdShortM[1]);
      const tda = dateCmdFullM ? Number(dateCmdFullM[3] || dateCmdFullM[5]) : Number(dateCmdShortM[2]);
      const hasExplicitYear = Boolean(dateCmdFullM && dateCmdFullM[1]);
      if (tm >= 1 && tm <= 12) {
        if (!hasExplicitYear && (tm < curM || (tm === curM && tda < curDa))) ty = curY + 1;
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

    // Pattern C: Relative day/week/month span (strictly requires explicit time-advance verb, and computes real UTC calendar month lengths!)
    if (targetUtc === null) {
      const addUtcCalendarMonths = (monthsInt, extraDays = 0) => {
        const totalM = (curM - 1) + monthsInt;
        const ty = curY + Math.floor(totalM / 12);
        const tm = (totalM % 12) + 1;
        const maxDa = new Date(Date.UTC(ty, tm, 0)).getUTCDate();
        return Date.UTC(ty, tm - 1, Math.min(curDa, maxDa)) + extraDays * 86400000;
      };
      const spanM = q.match(/(?:(?:(?:推进|推动|推|跨过|跨越|跨|跳过|跳|快进|过渡|度过|顺延|直推)(?:至|到)?|静待|待到)\s*|(?<!不)(?:推进|推动|快进|过渡|顺延|直推)(?:至|到)[^，,。；;\n\d]{1,14}?(?:完毕|完成|落定)(?:且|并|再|后)?\s*)(?<![.\d])(\d{1,3}|[一二三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])\s*(个?(?:自然)?[天日]|周|星期|个月)(?:后|之后)?(?!\s*内)/);
      if (spanM) {
        const rawN = parseCnInt(spanM[1]);
        const unit = spanM[2] || '天';
        if (/月/.test(unit)) {
          if (rawN >= 1 && rawN <= 13) {
            const cand = addUtcCalendarMonths(rawN, 0);
            const delta = Math.round((cand - db.currentUtc) / 86400000);
            if (delta >= 1 && delta <= 400) targetUtc = cand;
          }
        } else {
          const mult = /周|星期/.test(unit) ? 7 : 1;
          const delta = rawN * mult;
          if (delta >= 1 && delta <= 400) targetUtc = db.currentUtc + delta * 86400000;
        }
      } else if (/(?:推进|推至|推进至|跨过|度过|直推)\s*半个月(?:后|之后)?/.test(q)) {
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

  function extractLeadingCountUnit(str) {
    const m = String(str || '').trim().match(/^-?\s*\d[\d,]*(?:\.\d+)?\s*([A-Za-z\u4e00-\u9fa5]{1,6})/);
    return m ? m[1] : '';
  }

  function areCountUnitsCompatible(oldU, dedU, oldN, dedN) {
    if (!oldU || !dedU) return true;
    const normU = u => String(u || '').trim().toLowerCase()
      .replace(/^公吨$/, '吨')
      .replace(/^(?:千克|公斤)$/, 'kg')
      .replace(/^升$/, 'l')
      .replace(/^名$/, '人');
    const a = normU(oldU), b = normU(dedU);
    if (a === b) return true;
    const BATCH_RE = /^(?:大?批|大型综合批|综合批|批次|重?箱|军规箱|防潮.*箱|只防潮.*箱|组|套组|包|基数|个合成营.*基数|编组|柜|集装箱)/;
    const ITEM_OR_SUB_RE = /^(?:台|套|辆|艘|架|支|挺|柄|把|具|门|部|座|栋|只|个|条|发|枚|剂|片|匹|头|人|吨|kg|g|l|ml|米|公里)/;
    if (BATCH_RE.test(a) && !BATCH_RE.test(b) && ITEM_OR_SUB_RE.test(b)) return false;
    const MASS_VOL_GROUP = u => /^(?:吨)/.test(u) ? 'ton' : (/^(?:kg)/.test(u) ? 'kg' : (/^(?:g)$/.test(u) ? 'g' : (/^(?:l)$/.test(u) ? 'l' : '')));
    const ga = MASS_VOL_GROUP(a), gb = MASS_VOL_GROUP(b);
    if (ga && gb && ga !== gb) return false;
    if (b.length === 1 && /^[台套辆艘架支挺柄把具门部座栋只个条发枚剂片匹头人批箱组包]$/.test(b) && a.startsWith(b) && !BATCH_RE.test(a)) {
      return true;
    }
    if (a !== b && Number.isFinite(oldN) && Number.isFinite(dedN) && dedN > oldN) return false;
    return true;
  }

  function formatDeductedCount(oldCountStr, deductStr) {
    const dedRaw = String(deductStr || '').trim();
    if (!dedRaw || /[＋+]/.test(dedRaw)) return null;
    const oldRaw = String(oldCountStr || '').trim();
    const leadM = oldRaw.match(/^(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/);
    const oldN = leadM ? Number(leadM[1].replace(/,/g, '')) : parseCountNum(oldRaw);
    const dedN = parseCountNum(dedRaw);
    if (oldN === null || dedN === null || !isFinite(oldN) || !isFinite(dedN)) return null;
    const oldU = extractLeadingCountUnit(oldRaw);
    const dedU = extractLeadingCountUnit(dedRaw);
    if (!areCountUnitsCompatible(oldU, dedU, oldN, dedN)) return null;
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

  const GENERIC_EQUIP_STD_NORM_RE = /^(?:BSL[1-4]|P[0-4](?:[AB]|ALPHA|BETA)?|IP[56]\dK?|NIJ[0-9IVXA-Z]+|ISO\d+[A-Z0-9]*|DOT\d+[A-Z0-9]*|JP[458]|JP10|JETA1?|NATO[0-9A-Z]*|STANAG[0-9A-Z]*|MILSTD[0-9A-Z]*|STD\d+[A-Z0-9]*|CAT[5-8][AE]?|USB[0-9A-Z]*|UTF8|IPV[46]|WIFI[567]?)$/;
  const NON_CALLSIGN_HAO_SUFFIX_RE = /(?:型号|编号|批号|序号|序列号|代号|呼号|信号|旗号|标号|牌号|字号|称号|括号|引号|口号|账号)$/;
  const NON_CALLSIGN_HAO_PREFIX_RE = /^(?:原为|原属|已|待|拟|配属|适配|挂载|停靠|停放|驻防|部署|含|附|供|由|归属)/;

  function extractParenVesselCallsign(raw) {
    for (const m of String(raw || '').matchAll(/[（(]([^）)]{3,24})[）)]/g)) {
      const inner = m[1].trim();
      if (!/号$/.test(inner)) continue;
      if (!/^[\u4e00-\u9fa5][\u4e00-\u9fa50-9~～\-/／、与及和·]{1,22}号$/.test(inner)) continue;
      if (NON_CALLSIGN_HAO_SUFFIX_RE.test(inner) || NON_CALLSIGN_HAO_PREFIX_RE.test(inner)) continue;
      const cjkCore = inner.slice(0, -1).replace(/[一二三四五六七八九十零0-9~～\-/／、与及和·\s]/g, '');
      if (cjkCore.length >= 2) return inner;
    }
    return '';
  }

  // 100% Universal Brand- & Save-Agnostic Structural Equipment Signature (preserves distinct named vessel/hull callsigns ending in 号 while stripping mount/compat notes & generic standards!)
  function extractModelSignature(s) {
    const rawStr = String(s || '');
    const namedHaoQuote = rawStr.match(/「([^」]{2,16}号)」/);
    if (namedHaoQuote) return 'QUOTED:' + namedHaoQuote[1].trim();
    const parenCallsign = extractParenVesselCallsign(rawStr);
    if (parenCallsign) return 'QUOTED:' + parenCallsign;
    const str = rawStr
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/\bMIL-STD-\d+[A-Za-z]?\b/gi, ' ')
      .replace(/\b(?:Jet-A1?|JP-[458]|DOT-\d+|BSL-[1-4]|P-[0-4](?:[αβab])?|NIJ-[0-9IVXA-Za-z]+|STANAG[\s-]*\d*|ISO[\s-]*\d+|CAT-[5-8][Ae]?|USB-[0-9A-Za-z]+|IP[56]\dK?)\b/gi, ' ')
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
      if (GENERIC_EQUIP_STD_NORM_RE.test(normC)) continue;
      if (normC.length >= 3) return 'CODE:' + normC;
    }
    const cjkNum = str.match(/([\u4e00-\u9fa5]{2,4})\s*-?(\d{2,4})(?![人米尺吨架台套辆艘支发岁年月日层号室栋间度倍秒分时%])/);
    if (cjkNum) return `CJKNUM:${cjkNum[1]}:${cjkNum[2]}`;
    return null;
  }

  const CANONICAL_EQUIP_BRAND_RULES = [
    [/福禄克网络|\bFluke\s*Networks\b/i, 'flukenetworks'],
    [/福禄克|\bFluke\b/i, 'fluke'],
    [/卡尔蔡司|蔡司|\bCarl\s*Zeiss\b|\bZeiss\b/i, 'zeiss'],
    [/梅特勒[-·\s]*托利多|\bMettler[\s-]*Toledo\b/i, 'mettlertoledo'],
    [/罗德与施瓦茨|\bRohde\s*&\s*Schwarz\b|\bR&S\b/i, 'rohdeschwarz'],
    [/阿特拉斯[·.\s]*科普柯|\bAtlas\s*Copco\b/i, 'atlascopco'],
    [/博世力士乐|\bBosch\s*Rexroth\b/i, 'boschrexroth'],
    [/博世|\bBosch\b/i, 'bosch'],
    [/布鲁尔[·.\s]*凯尔|\bBr[uü]el\s*&\s*Kj[aæ]r\b/i, 'bruelkjaer'],
    [/沃尔沃遍达|沃尔沃|\bVolvo(?:\s*Penta)?\b/i, 'volvo'],
    [/热电|\bThermo\s*Fisher\b/i, 'thermofisher'],
    [/横河电机|横河|\bYokogawa\b/i, 'yokogawa'],
    [/是德科技|\bKeysight\b/i, 'keysight'],
    [/柯尼卡美能达|美能达|\bKonica\s*Minolta\b/i, 'konicaminolta'],
    [/阿法拉伐|\bAlfa\s*Laval\b/i, 'alfalaval'],
    [/斯凯孚|\bSKF\b/i, 'skf'],
    [/徕卡|\bLeica\b/i, 'leica'],
    [/凯驰|\bK[aä]rcher\b/i, 'karcher'],
    [/奥林巴斯|\bOlympus\b/i, 'olympus'],
    [/岛津|\bShimadzu\b/i, 'shimadzu'],
    [/安捷伦|\bAgilent\b/i, 'agilent'],
    [/泰克|\bTektronix\b/i, 'tektronix'],
    [/德尔格|\bDr[aä]ger\b/i, 'drager'],
    [/布鲁克|\bBruker\b/i, 'bruker'],
    [/菲力尔|\bFLIR\b/i, 'flir'],
    [/安立|\bAnritsu\b/i, 'anritsu'],
    [/西门子|\bSiemens\b/i, 'siemens'],
    [/实耐宝|\bSnap-?on\b/i, 'snapon'],
    [/牧田|\bMakita\b/i, 'makita'],
    [/哈苏|\bHasselblad\b/i, 'hasselblad'],
    [/古野|\bFuruno\b/i, 'furuno'],
    [/三丰|\bMitutoyo\b/i, 'mitutoyo'],
    [/飞利浦|\bPhilips\b/i, 'philips'],
    [/迈瑞|\bMindray\b/i, 'mindray'],
    [/美敦力|\bMedtronic\b/i, 'medtronic'],
    [/雅培|\bAbbott\b/i, 'abbott'],
    [/大疆|\bDJI\b/i, 'dji'],
    [/佳明|\bGarmin\b/i, 'garmin'],
    [/摩托罗拉|\bMotorola\b/i, 'motorola'],
    [/松下|\bPanasonic\b/i, 'panasonic'],
    [/建伍|\bKenwood\b/i, 'kenwood'],
    [/斯蒂尔|\bSTIHL\b/i, 'stihl'],
    [/费斯托|\bFestool\b/i, 'festool'],
    [/卡特彼勒|\bCaterpillar\b/i, 'caterpillar'],
    [/贝尔(?!维尤)|\bBell\b/i, 'bell'],
    [/德哈维兰|\bDe\s*Havilland\b/i, 'dehavilland'],
    [/空中拖拉机|\bAir\s*Tractor\b/i, 'airtractor'],
    [/达门|\bDamen\b/i, 'damen'],
    [/哈里斯|\bHarris\b/i, 'harris'],
    [/普发|\bPfeiffer\b/i, 'pfeiffer'],
    [/布勒|\bB[uü]hler\b/i, 'buhler'],
    [/鲍尔|\bBauer\b/i, 'bauer'],
    [/康斯伯格|\bKongsberg\b/i, 'kongsberg'],
    [/西姆拉德|\bSimrad\b/i, 'simrad'],
    [/富士胶片|\bFujifilm\b/i, 'fujifilm'],
    [/通用电气|\bGE\b/i, 'ge'],
    [/瑞思迈|\bResMed\b/i, 'resmed'],
    [/赛多利斯|\bSartorius\b/i, 'sartorius'],
    [/耐驰|\bNETZSCH\b/i, 'netzsch'],
    [/堀场|\bHORIBA\b/i, 'horiba'],
    [/哈希|\bHach\b/i, 'hach'],
    [/基恩士|\bKeyence\b/i, 'keyence'],
    [/米勒|\bMiller\b/i, 'miller'],
    [/罗氏|\bRoche\b/i, 'roche'],
    [/理光|\bRicoh\b/i, 'ricoh'],
    [/德图|\bTesto\b/i, 'testo'],
    [/克尼佩克斯|\bKnipex\b/i, 'knipex'],
    [/加拿大国家铁路/i, 'cnrail'],
    [/\bABB\b/, 'abb']
  ];

  const CJK_ROMAN_LOWER_MAP = {
    'Ⅰ': 'i', 'Ⅱ': 'ii', 'Ⅲ': 'iii', 'Ⅳ': 'iv', 'Ⅴ': 'v',
    'Ⅵ': 'vi', 'Ⅶ': 'vii', 'Ⅷ': 'viii', 'Ⅸ': 'ix', 'Ⅹ': 'x'
  };

  function extractCanonicalEquipModelKey(model) {
    let raw = cleanKey(model || '');
    if (!raw) return '';
    raw = raw.replace(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]/g, ch => CJK_ROMAN_LOWER_MAP[ch] || ch);
    const quoted = (raw.match(/「([^」]{2,20})」/g) || []).map(x => x.slice(1, -1).toLowerCase()).join('+');
    let brand = '';
    for (const [re, slug] of CANONICAL_EQUIP_BRAND_RULES) {
      if (re.test(raw)) { brand = slug; break; }
    }
    const parenTags = [];
    const markInRaw = raw.match(/\b(?:Mark|Mk)[\s-]*(?:[IVX]+|\d+)\b/i);
    const markTag = markInRaw ? markInRaw[0].replace(/[\s-]/g, '').toLowerCase() : '';
    const ratingInRaw = raw.match(/\b(\d+(?:\.\d+)?)\s*(MW|GW)\b/i);
    const ratingTag = ratingInRaw ? (ratingInRaw[1] + ratingInRaw[2]).toLowerCase() : '';

    let stripped = raw.replace(/[（(]([^）)]*)[）)]/g, (_, inner) => {
      const t = inner.trim();
      if (!t) return ' ';
      if (/^[A-Za-zÀ-ÿ&.\s'-]{2,30}$/.test(t)) {
        const up = t.replace(/[\s.-]/g, '').toUpperCase();
        if (!brand && !/^(?:OTDR|WMS|MRAP|MANPADS|ROV|PEP|RTK|SAR|UAV|GPS|CN|HSE)$/.test(up)) {
          brand = up.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        }
        return ' ';
      }
      if (/^(?:首批|全部到齐|全齐)$/.test(t)) return ' ';
      if (/^(?:Mark|Mk)[\s-]*(?:[IVX]+|\d+)$/i.test(t) || /^\d+(?:\.\d+)?\s*(?:MW|GW|kW|GHz)$/i.test(t)) return ' ';
      if (/(?:批|号|班|港区|回收|对换|贸易|合装|至强|节点)/.test(t)) {
        parenTags.push(t.replace(/\s+/g, '').toLowerCase());
      }
      return ' ';
    });

    for (const [re] of CANONICAL_EQUIP_BRAND_RULES) stripped = stripped.replace(re, ' ');
    stripped = stripped
      .replace(/「[^」]*」/g, ' ')
      .replace(/^(?:\s*(?:美国|美制|美规|北美|德国|德制|日本|日制|瑞士|瑞典|英国|英制|法国|意大利|荷兰|丹麦|挪威|加拿大|中国|国产|东欧|土耳其|以色列|奥地利|芬兰|新加坡|阿联酋|阿布扎比))+/g, ' ')
      .replace(/\bMIL-STD-\d+[A-Za-z]?\b/gi, ' ')
      .replace(/\b(?:Jet-A1?|JP-[458]|DOT-\d+|BSL-[1-4]|P-[0-4](?:[αβab])?|NIJ-[0-9IVXA-Za-z]+|STANAG[\s-]*\d*|ISO[\s-]*\d+|CAT-[5-8][Ae]?|USB-[0-9A-Za-z]+|IP[56]\dK?)\b/gi, m => ' __STD_' + m.replace(/[\s-]/g, '').toLowerCase() + '__ ');

    const withoutMeas = stripped
      .replace(/\b(?:Mark|Mk)[\s-]*(?:[IVX]+|\d+)\b/gi, ' ')
      .replace(/\b\d+(?:\.\d+)?\s*(?:GHz|MHz|kHz|Hz|kV|mV|MW|kW|GW|MWh|kWh|mm|cm|km|kg|mg|mL|dB|U|米级|吨级|马力|百升|磅|音栓|卡)\b/gi, ' ');

    const rawTokens = withoutMeas.match(/__STD_[a-z0-9αβ]+__|[A-Za-z0-9]+(?:[-./×xX+][A-Za-z0-9]+)*/g) || [];
    const codeParts = [];
    const stdParts = [];
    for (const tk of rawTokens) {
      if (tk.startsWith('__STD_')) {
        stdParts.push(tk.slice(6, -2));
        continue;
      }
      const norm = tk.replace(/[-./\s]/g, '').toUpperCase();
      if (/^(?:[2345]D|[48]K|5G|[XSLC]|\d+)$/.test(norm)) {
        if (/^\d{3,4}$/.test(norm) && brand) codeParts.push(norm.toLowerCase());
        continue;
      }
      if (GENERIC_EQUIP_STD_NORM_RE.test(norm)) {
        stdParts.push(norm.toLowerCase());
        continue;
      }
      codeParts.push(norm.toLowerCase());
    }

    const modelCode = [markTag, ...codeParts].filter(Boolean).join('');
    const protoFlag = /原型/.test(raw) ? 'proto' : (/图纸|蓝图/.test(raw) ? 'bp' : '');
    const batchSuffix = parenTags.length ? '|batch:' + parenTags.join(',') : '';

    const equipClass =
      /(?:涡桨|直升机|通用机|运输机|侦察机|巡逻机|公务机|客机|战机|大力神|无人机)/.test(raw) ? 'aircraft' :
      /(?:渡轮|驳船|巡逻舰|护卫舰|防卫舰|探险旗舰|拦截艇|快艇|游艇|渔船|客船|战船|巨轮|油轮)/.test(raw) ? 'vessel' :
      /(?:机车|列车|卡车|越野车|指挥车|突击车|皮卡|消防车|拖拉机|车队)/.test(raw) ? 'vehicle' :
      /(?:能源堆|能源核心|反应堆|聚变|母机|加工中心|打印机|焊机|空压机|压缩机|发电机组)/.test(raw) ? 'capital_mach' :
      /(?:挂架|炮塔|武器站|迫击炮|导弹|轨道.*炮|拦截炮|战甲|护盾|战备舱|推进套件)/.test(raw) ? 'weapon' :
      /(?:分析仪|检测仪|测试仪|热成像仪|热像.*仪|示波器|示波.*仪|全站仪|扫描仪|测绘仪|精测仪|水准仪|标线仪|测量仪|测量臂|显微镜|显微.*模块|内窥镜|探伤仪|探伤机|测厚仪|万用表|校验仪|校准仪|诊断仪|调试仪|比色计|分光光度计|天平|滴定仪|呼吸机|监护仪|除颤|超声.*仪|摄影系统|接收机|接收主机|电台|对讲|平板|相机|望远镜|检漏|测漏|流量计)/.test(raw) ? 'instrument' : 'other';

    if (modelCode && (brand || quoted || /[a-z]/i.test(modelCode))) {
      return ['CODE', brand, modelCode, equipClass, ratingTag, quoted, protoFlag].join(':') + batchSuffix;
    }
    const cjkCore = withoutMeas
      .replace(/__STD_([a-z0-9αβ]+)__/g, '')
      .replace(/(?:工业级|商用级|商用|军规级?|军用|民用|科研级|临床级|专业级|高精度|高精密|高精|便携式|便携|手持式|手持|台式|移动式|静音式|全自动|多功能|多参数|高带宽|高功率|重型|轻型|高耐用|全天候)/g, '')
      .replace(/工业(?=(?:电子|快速|分析|精密))/g, '')
      .replace(/[与及和兼的·\s\-/()（）「」【】、，,+＋]/g, '')
      .toLowerCase();
    if (!cjkCore && !quoted) return '';
    return ['NOUN', brand, stdParts.join('+'), cjkCore, ratingTag, quoted, protoFlag].join(':') + batchSuffix;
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

  // 100% Universal Organization Stem Comparison (Zero save-specific team names!)
  function stripGenericTeamAffixes(name) {
    return String(name || '')
      .replace(/^\d+人(?:编制)?/, '')
      .replace(/(?:常驻|外聘|独立|直属|第一批|首批|拟任|新组建|驻地|成建制|专业|综合|核心)/g, '')
      .replace(/(?:运维中心|管理中心|指挥中心|产业部|事业部|防务部|后勤部|行政部|中心|团队|班组|专班|分队|小队|大队|部门|部|产线|工坊|工作室)$/g, '')
      .replace(/[与及和兼·\s\-()（）「」【】]/g, '');
  }

  function hasDistinctTeamDesignator(aRaw, bRaw) {
    const a = String(aRaw || '').trim();
    const b = String(bRaw || '').trim();
    if (!a || !b || a === b) return false;

    const SERIES_FAMILIES = [
      /(天枢|天璇|天玑|天权|玉衡|开阳|摇光|洞明|隐元)/,
      /(青龙|白虎|朱雀|玄武)/,
      /第([一二三四五六七八九十百\d]+)(?:远征|合成|装甲|机械化|步兵|防卫|警卫|特遣|作战|民兵|工程|运输|护航|航空|海防|机动)*(?:师|旅|团|营|连|排|班|队|组|舰队|编队|车队|分队|支队|中队|大队)/,
      /(?:^|[^\d])([一二三四五六七八九十\d]+)(?:号|梯队|分队|支队|中队|大队|车队|编队)/,
      /([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+)(?:型|号|队|组|营|连|编队|车队)?/,
      /(?:^|[^A-Za-z\u4e00-\u9fa5])([甲乙丙丁戊己庚辛壬癸])(?:队|组|班|排|连|营|团|分队|支队|梯队|编队|车队)/
    ];
    const normNum = (tok) => {
      const map = { '一': '1', '二': '2', '三': '3', '四': '4', '五': '5', '六': '6', '七': '7', '八': '8', '九': '9', '十': '10' };
      return map[tok] || normalizeRomanTokens(tok);
    };
    for (const re of SERIES_FAMILIES) {
      const ma = a.match(re);
      const mb = b.match(re);
      if (ma && mb && normNum(ma[1]) !== normNum(mb[1])) return true;
    }

    const sa = stripGenericTeamAffixes(a);
    const sb = stripGenericTeamAffixes(b);
    if (sa.length >= 6 && sb.length >= 6 && sa !== sb) {
      let sufLen = 0;
      const maxSuf = Math.min(sa.length, sb.length);
      while (sufLen < maxSuf && sa[sa.length - 1 - sufLen] === sb[sb.length - 1 - sufLen]) {
        sufLen++;
      }
      if (sufLen >= 5) {
        const prefA = sa.slice(0, sa.length - sufLen);
        const prefB = sb.slice(0, sb.length - sufLen);
        if (prefA.length >= 1 && prefA.length <= 4 && prefB.length >= 1 && prefB.length <= 4 && prefA !== prefB && !prefA.includes(prefB) && !prefB.includes(prefA)) {
          return true;
        }
      }
    }
    return false;
  }

  function isSameTeamEntity(aRaw, bRaw, isMil) {
    const a = String(aRaw || '');
    const b = String(bRaw || '');
    if (hasDistinctTeamDesignator(a, b)) return false;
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

  function stripOwnedLandmarkSuffix(s) {
    return String(s || '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/(?:工业岸线|大陆私产深水码头|私产深水码头|深水码头|港口中转区|临港前进中转仓|前进中转仓|工业区封闭周转仓|封闭周转仓|工业港与.*|独立封闭企业培训中心|独立企业培训中心|企业培训中心|河畔农业区|河畔综合牧场|综合牧场|独立研发厂房|研发厂房)$/g, '')
      .replace(/[市镇港区县州省「」『』\s·\-/／]/g, '')
      .trim();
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

  const EPHEMERAL_LOOK_PROP_CLAUSE_RE = /^(?:手里(?:照旧|常|习惯性?)?|手[执持握捧端托提拎夹]|怀[抱揣]|嘴里?[含嚼衔叼]|嚼着?|随身(?:揣着?|携带|惯转|带着?|常备|备着?)|胸袋(?:习惯性?)?别着?|胸前挂着?(?!.*(?:怀表|婚戒|戒指|项链|吊坠|玉佩|十字架|军牌|身份牌|旧照|遗物))|颈间(?:常年)?(?:松)?挂着?(?!.*(?:怀表|婚戒|戒指|项链|吊坠|玉佩|十字架|军牌|身份牌|旧照|遗物))|腰间(?:挂|别|佩)着?(?!.*(?:怀表|玉佩|长刀|佩剑|旧物|遗物))|[左右]手(?:稳|轻|常)?[按握持执扶搭]|常年(?:手持|手执|带着?)|俯身将|正在(?:整理|核对|打理))/;
  const EPHEMERAL_LOOK_INLINE_TAIL_RE = /(?:胸袋(?:习惯性?)?别着?|胸前挂着?(?![^，,；;。]*(?:怀表|婚戒|戒指|项链|吊坠|玉佩|十字架|军牌|身份牌|旧照|遗物))|颈间(?:常年)?(?:松)?挂着?(?![^，,；;。]*(?:怀表|婚戒|戒指|项链|吊坠|玉佩|十字架|军牌|身份牌|旧照|遗物))|腰间(?:挂|别|佩)着?(?![^，,；;。]*(?:怀表|玉佩|长刀|佩剑|旧物|遗物))|嘴里?[含嚼衔叼]|手[执持握捧端托提拎]|怀抱|随身(?:揣着?|携带|惯转))[^，,；;。]*$/g;

  const COMPULSIVE_PROP_TIC_CLAUSE_RE = /^(?:(?:每日|每天)必(?:喝|嚼|含|抽|带)|(?:日常习惯|习惯(?:随手|站着|常|性)?|戒烟后(?:习惯|总爱|常)?|(?:平日|平时|私下|工余|闲暇)(?:总爱|偏爱|常爱|常)|(?:总爱|偏爱|常)(?:随身)?)(?:嚼|含|掏出|按|捧|拎|端|一口闷|偷吃|转|把玩|盘|擦拭|别着|挂着|揣着))/;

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

  function escHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const AUX_SPAREPART_OR_METER_EQUIP_RE = /(?:备件批|备件箱|备件包|维护备件|维修备件|精密备件|配件批|配件箱|密封件|密封备件|耗材批|工装|工具车|工具箱|工具组|套筒|扳手|拧紧|探伤仪|探伤机|测厚仪|分析仪|检测仪|测试仪|校验仪|诊断仪|诊断平台|调试仪|测温仪|热成像仪|热像.*仪|检漏仪|检漏机组|测漏仪|校准仪|校准套件|校准套组|校准台|天平|滴定仪|分光光度计|比色计|显微镜|显微成像|成像模块|内窥镜|示波器|示波仪|示波记录仪|频谱.*分析|万用表|测距仪|测绘仪|标线仪|水准仪|扫描仪|测量仪|测量臂|全站仪|经纬仪|对中仪|精测仪|条码.*终端|盘点终端|清洗机|清洗.*(?:工作站|系统|机组)|吸尘)/i;

  function isSyntheticId(recOrId) {
    if (!recOrId) return false;
    if (typeof recOrId === 'object') {
      if (recOrId._synthetic) return true;
      const id = String(recOrId.id || '').trim();
      return /^[A-Z]{1,2}9\d{3,}$/.test(id);
    }
    return /^[A-Z]{1,2}9\d{3,}$/.test(String(recOrId).trim());
  }

  const EXPLICIT_SUPER_TECH_CAT_RE = /^(?:超时代(?:科技|装备|造物)?|跨代(?:黑科技|科技|造物)|黑科技(?:装备|造物)?|超凡(?:科技|造物|装备))$/i;

  const SUPER_TECH_EQUIP_RE = /(?:[\[【](?:超时代|跨代黑科技|超凡造物)[\]】]|冷核聚变|冷聚变|核聚变|微型聚变|微缩方舟|方舟核心|冷核电(?:弧|推)|反物质|零点能|超导(?:微储能|储能|固态电池|飞轮储能|反重力)|常温超导|高温超导(?:核心|线圈|磁体|储能|环)|反重力|磁流体推进|曲率(?:引擎|驱动)|惯性阻尼|等离子(?:减阻|推进|引擎|护盾|炮)|量子惯导|振金|高熵(?:泛)?合金|高熵原锭|高熵(?:复合|锥头)|纳米微晶(?:吸波|外甲|复合)|能量偏转护盾|偏转护盾|偏转力场|量子护盾|光学迷彩|光学隐身|电磁轨道(?:炮|速射炮)|磁轨炮|高斯(?:电磁)?(?:炮|步枪)|电磁步枪|电磁脉冲[^，,。；;｜|\n]{0,8}拦截炮|定向高能(?:脉冲|拦截炮|激光)|零后坐力高能激光|高能固态激光(?:点杀)?炮|微型电磁霰弹|粒子(?:束|炮)|光束(?:步枪|军刀|炮)|浮游炮|星间激光|(?:全自动|重型)?[六八十\d]轴无人制造母机|无人制造母机|纳米组装(?:机|炉|矩阵)|(?:振金|动力|机动|飞行|隐形|外骨骼)[^，,。；;｜|\n]{0,6}战甲|自主(?:巡航|防空)[^，,。；;｜|\n]{0,8}无人(?:护卫机|机)|超导微震(?:传感|探头|网)?|赛博义体|斯安威斯坦|空间胶囊|万能胶囊|灵能(?:核心|护盾|炮|引擎|矩阵|驱动|战甲)|魔导(?:核心|炮|引擎|装甲|炉|工坊)|奥术(?:核心|引擎|护盾)|以太(?:核心|引擎|炉)|炼金(?:炉|核心|动力|反应|工坊|母机)|符文(?:核心|装甲|护盾|动力)|贤者之石|灵石(?:驱动|反应|核心|动力))/i;

  const PASSIVE_PYLON_EXCLUSION_RE = /(?:机翼通用挂架|通用武器\/吊舱快拆挂架)/;
  const ACTIVE_SUPER_CORE_RE = /(?:冷核聚变|冷聚变|微缩方舟|方舟核心|超导(?:微储能|储能|固态电池|反重力)|反重力|偏转护盾|电磁轨道|高能脉冲|高能固态激光|零后坐力高能激光|量子惯导|等离子(?:减阻|推进|炮)|冷核电推|无人制造母机|战甲|魔导核心|灵能核心)/i;

  const PERSONAL_SPACE_LOC_RE = /(?:(?:随身|储物|静止|次元|便携|折叠)空间|贴身配属|个人专属(?:库|格纳)?)/;

  function isPersonalSpaceEquip(e) {
    if (!e || typeof e !== 'object') return false;
    return PERSONAL_SPACE_LOC_RE.test(String(e.location || ''));
  }

  const PORTABLE_INSTRUMENT_EQUIP_RE = /(?:便携式?[^，,。；;\n]{0,24}(?:分析仪|检测仪|监测仪|测量仪|测试仪|扫描仪|探伤仪|显微镜|光谱仪|色谱仪|测绘仪|全站仪|诊断仪|校准仪|校验仪|内窥镜|示波器|热像仪|热成像|综合仪)|测距仪|激光测距|测微仪|测斜仪|测振仪|干涉仪|圆度仪|热成像仪|热像仪|红外热像|红外测温|测温仪|万用表|钳形表|兆欧表|接地电阻(?:测试|仪)|绝缘电阻(?:测试|仪)|示波器|示波表|频谱仪|频谱(?:与信号)?分析仪|网络分析仪|信号发生器|逻辑分析仪|过程校验仪|校验仪|校准仪|校准台|激光跟踪校准|压力校验|气体检测仪|四合一气体|辐射检测仪|盖革计数器|核辐射(?:检测|仪)|剂量仪|探伤仪|超声探伤|测厚仪|涂层测厚|粗糙度(?:仪|测量仪)|激光轮廓|轮廓测量仪|尺寸测量仪|硬度计|内窥镜|视频内窥镜|管道内窥镜|水分仪|露点仪|风速仪|照度计|声级计|噪音计|转速表|激光水准仪|水准仪|激光标线仪|投线仪|全站仪|经纬仪|测绘仪|激光扫描仪|三维(?:光学)?(?:蓝光)?扫描仪|蓝光扫描仪|对中仪|激光对中|振动(?:分析|诊断)仪|动平衡仪|电能质量分析|谐波分析|电池内阻(?:测试|仪)|蓄电池(?:测试|检测)|汽车诊断仪|\bOBD\b|故障诊断仪|内阻仪|\bLCR\b|电桥|分光光度计|比色计|浊度计|\bpH计\b|电导率仪|溶解氧仪|水质分析|水质检测|折光仪|糖度计|金相显微镜|显微镜|血细胞分析仪|五分类血细胞|光谱分析仪|电子天平|分析天平|精密天平|游标卡尺|千分尺|数显卡尺|百分表|内径量表|高度尺|数字角度尺|角度尺|三坐标探头|扭矩扳手|数显扭力|检漏仪|测漏仪|超声流量计|卤素检漏|冷媒检漏|氦质谱检漏|真空计|压差计|微压计|条码扫描|盘点终端|手持终端|熔接机|光功率计|\bOTDR\b|寻线仪|寻管仪|管线探测|钢筋扫描|回弹仪|手持(?:测试|检测|测量|诊断)仪|精密(?:测量|检测|校准)仪|工具箱|工具组|套筒组|扳手组)/i;
  const MAJOR_NON_FOLDABLE_EQUIP_RE = /(?:母机|产线|生产线|中试线|加工中心|五轴|机床|热压罐|电弧炉|反应堆|聚变|发电机组|柴油发电|燃气轮机|变电站|雷达|声呐|无人机|直升机|飞机|艇|船|轮渡|驳船|潜艇|机车|列车|装甲|卡车|重卡|越野车|皮卡|房车|挖掘机|装载机|起重机|龙门吊|消防车|拖拉机|叉车|步枪|手枪|机枪|霰弹枪|狙击|火炮|迫击炮|导弹|防弹|夜视仪|测距双筒|超算|服务器集群|工作站集群|方舱|医院|手术室|CT机|核磁|\bMRI\b|X光机|呼吸机|\bECMO\b|制氧机|净水系统|海水淡化|冷库|储油罐)/i;
  const CANONICAL_CIV_EQUIP_CAT_STRIP_RE = /(?:工业母机(?:与能源)?产线|农林牧渔与轻工|建筑基建与通用工具|科研医疗(?:与)?民生(?:设施)?|民用交通与工程载具)/g;
  const PORTABLE_INST_BRANDS = ['徕卡', '福禄克', '三丰', '菲力尔', '博世', '喜利得', '是德', '泰克', '奥林巴斯', '梅特勒', '哈希', '德图', '日置', '横河', '德尔格', '梅思安', '基恩士', '蔡司', '世达', '实耐宝', '安捷伦', '罗德与施瓦茨', '西门子', '霍尼韦尔', '天宝'];

  function isFoldablePortableInstrumentEquip(e, db) {
    if (!e || typeof e !== 'object' || !e.model) return false;
    if (isSuperTechEquip(e)) return false;
    if (!isPersonalSpaceEquip(e)) return false;
    const model = String(e.model || '');
    const cat = String(e.category || '');
    const catForMajorCheck = cat.replace(CANONICAL_CIV_EQUIP_CAT_STRIP_RE, '').trim();
    const spec = String(e.spec || '');
    if (MAJOR_NON_FOLDABLE_EQUIP_RE.test(model) || (catForMajorCheck && MAJOR_NON_FOLDABLE_EQUIP_RE.test(catForMajorCheck))) return false;
    if (!PORTABLE_INSTRUMENT_EQUIP_RE.test(`${model} ${spec}`)) return false;
    if (db && (db.teams_mil || db.teams_civ)) {
      const idStr = e.id ? String(e.id) : '';
      const allTeams = [...Object.values(db.teams_mil || {}), ...Object.values(db.teams_civ || {})];
      for (const t of allTeams) {
        if (!t) continue;
        const hay = `${t.gear || ''} ${t.duty || ''}`;
        if (!hay) continue;
        if ((idStr && hay.includes(idStr)) || hay.includes(model)) return false;
      }
    }
    return true;
  }

  function summarizeFoldedPortableInstruments(items) {
    const list = Array.isArray(items) ? items : [];
    if (!list.length) return '';
    const brandCounts = new Map();
    for (const e of list) {
      const m = String(e?.model || '');
      for (const b of PORTABLE_INST_BRANDS) {
        if (m.includes(b)) {
          brandCounts.set(b, (brandCounts.get(b) || 0) + 1);
          break;
        }
      }
    }
    const topBrands = [...brandCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 4)
      .map(([b]) => b);
    const brandClause = topBrands.length ? `·含${topBrands.join('/')}等便携整机` : '·便携测量检测整机';
    return `随身精密仪器包(共${list.length}项${brandClause}·明细存[VAULT]折叠组，点名型号/#ID自动调出)`;
  }

  function isSuperTechEquip(e) {
    if (!e || typeof e !== 'object') return false;
    if (e.superTech === true) return true;
    const model = String(e.model || '');
    const cat = String(e.category || '');
    const desc = String(e.loadout || e.spec || '');
    if (EXPLICIT_SUPER_TECH_CAT_RE.test(cat.trim())) return true;
    const blob = `${model} ${cat} ${desc}`;
    if (!SUPER_TECH_EQUIP_RE.test(blob)) return false;
    if (PASSIVE_PYLON_EXCLUSION_RE.test(model) && !ACTIVE_SUPER_CORE_RE.test(blob)) return false;
    return true;
  }

  function extractSuperTechTraits(e) {
    const model = String(e?.model || '');
    const desc = String(e?.loadout || e?.spec || '');
    const blob = `${model} ${desc}`;
    const isReactorOrFab = /(?:反应堆|能源堆|能源核心|聚变(?:核心|堆)|无人制造母机)/.test(model);
    const isOrbital = /(?:极地轨道|太阳同步|近地轨道|\d+公里[^\n]{0,8}轨道|在轨运行)/.test(blob);

    // 1. Energy / Power architecture (strictly exclude 超导微震 sensor from power!)
    const energyHits = [];
    const powerBlob = blob.replace(/超导微震[^\s，,。；;｜|、]*/g, '');
    const addUniq = (arr, val) => {
      if (val && !arr.some(x => x === val || x.includes(val) || val.includes(x))) arr.push(val);
    };
    const reactorMwM = powerBlob.match(/(?<!\d)(\d+(?:\.\d+)?\s*(?:MW|兆瓦|kW))[^\n，,。；;｜|]{0,8}(?:冷核?聚变|冷核电弧|方舟|能源堆|聚变)/i)
      || powerBlob.match(/(?:冷核?聚变|冷核电弧|微缩方舟|方舟核心)[^\n，,。；;｜|]{0,12}?(?<!\d)(\d+(?:\.\d+)?\s*(?:MW|兆瓦|kW))/i);
    if (reactorMwM) {
      const num = reactorMwM[1].replace(/\s+/g, '');
      addUniq(energyHits, /冷核|冷聚变|聚变/.test(reactorMwM[0]) ? `${num}冷聚变` : `${num}方舟核`);
    } else if (/微缩方舟|方舟核心/.test(powerBlob)) addUniq(energyHits, '微缩方舟核');
    else if (/冷核电推|冷核微电弧|冷核能量包/.test(powerBlob)) addUniq(energyHits, /微电弧/.test(powerBlob) ? '冷核微电弧' : (/能量包/.test(powerBlob) ? '冷核能量包' : '冷核电推'));
    else if (/冷核聚变|冷聚变|微型聚变|核聚变/.test(powerBlob)) addUniq(energyHits, '冷核聚变');
    else if (/反物质|零点能/.test(powerBlob)) addUniq(energyHits, powerBlob.match(/反物质|零点能/)[0]);
    else if (/(?:魔导|灵能|奥术|以太|炼金|灵石)(?:核心|炉|动力|反应|引擎)/.test(powerBlob)) {
      addUniq(energyHits, powerBlob.match(/(?:魔导|灵能|奥术|以太|炼金|灵石)(?:核心|炉|动力|反应|引擎)/)[0]);
    }
    if (/微缩冷源电池|特种冷源电池|冷源电池/.test(powerBlob)) addUniq(energyHits, '微缩冷源电池');
    else if (/超导固态电池/.test(powerBlob)) addUniq(energyHits, '超导固态电池');
    else if (/固态锂硫电池/.test(powerBlob)) addUniq(energyHits, '固态锂硫电池');
    else if (/冷核电容/.test(powerBlob)) addUniq(energyHits, '冷核电容储能');
    else if (/聚变电容/.test(powerBlob)) addUniq(energyHits, '聚变电容储能');
    else if (/超导微储能|超导快充微储能/.test(powerBlob)) addUniq(energyHits, '超导微储能');
    else if (/超导储能|超导飞轮储能/.test(powerBlob)) addUniq(energyHits, '超导储能');
    else if (/微储能(?:电池|舱)?|固态[^\n，,。；;｜|]{0,4}(?:电池|电容|储能)/.test(powerBlob)) addUniq(energyHits, '固态微储能');
    if (!energyHits.length && /(?:接入[^\n，,。；;｜|]{0,8}(?:电网|微电网|舰船)|与[^\n，,。；;｜|]{0,12}并网|母线并网|光伏储能|防冻光伏|防冰雹光伏|离网太阳能|太阳能)/.test(powerBlob)) {
      addUniq(energyHits, /光伏/.test(powerBlob) ? '离网光伏储能' : (/太阳能/.test(powerBlob) ? '离网太阳能' : '并网供电'));
    }

    // 2. Material / Protection / Propulsion
    const matHits = [];
    if (/振金/.test(blob) && /高熵/.test(blob)) addUniq(matHits, '振金高熵复合');
    else if (/振金/.test(blob)) addUniq(matHits, '振金复合');
    else if (/高熵/.test(blob)) addUniq(matHits, '高熵合金');
    if (/反重力|磁流体推进/.test(blob)) addUniq(matHits, '反重力');
    if (/能量偏转护盾|偏转护盾|偏转力场|量子护盾/.test(blob)) addUniq(matHits, '能量偏转护盾');
    if (/吸波隐身|光学迷彩|光学隐身|隐形[^\n，,。；;｜|]{0,4}(?:战甲|运输机|机身)|低RCS/.test(blob)) addUniq(matHits, '隐身吸波');
    if (/抗EMP|防爆屏蔽|双频屏蔽|EMP压制/.test(blob)) addUniq(matHits, '抗EMP屏蔽');
    if (/量子惯导/.test(blob)) addUniq(matHits, '量子惯导');
    if (/等离子减阻|等离子推进/.test(blob)) addUniq(matHits, '等离子减阻');
    if (/电磁轨道|磁轨炮|高斯(?:电磁)?(?:炮|步枪)/.test(blob)) addUniq(matHits, '电磁轨道');
    else if (/高能固态激光|零后坐力高能激光|定向高能(?:脉冲|拦截炮)/.test(blob)) addUniq(matHits, '定向高能');
    else if (/微型(?:低后坐)?电磁霰弹/.test(blob)) addUniq(matHits, '微型电磁武装');
    if (/超导微震/.test(blob)) addUniq(matHits, '超导微震传感');
    if (/(?:符文|魔导|灵能)(?:装甲|护盾)/.test(blob)) addUniq(matHits, blob.match(/(?:符文|魔导|灵能)(?:装甲|护盾)/)[0]);

    // 3. Weather / Environment resilience
    const weatherHits = [];
    const coldM = blob.match(/(?:零下\s*\d+\s*[℃°度]|-\s*\d+\s*[℃°度])(?:极寒|稳态|无衰减|免衰减|耐受|运行)?/);
    if (coldM) {
      const normCold = coldM[0].replace(/零下\s*/, '-').replace(/[°度]/g, '℃').replace(/\s+/g, '');
      addUniq(weatherHits, /稳态|运行|免衰减|无衰减|耐受/.test(normCold) ? normCold : `${normCold}稳态`);
    } else if (/极寒(?:稳态|免衰减|无衰减|耐受|运行)/.test(blob)) {
      addUniq(weatherHits, '极寒稳态');
    } else if (/耐寒冗余[^\n，,。；;｜|）)\]]{0,6}/.test(blob)) {
      addUniq(weatherHits, blob.match(/耐寒冗余[^\n，,。；;｜|）)\]]{0,6}/)[0]);
    }
    if (/主动电磁防除冰|防除冰/.test(blob)) addUniq(weatherHits, '主动防除冰');
    if (/十二级台风|抗十级海风|十级海风/.test(blob)) addUniq(weatherHits, /十二级台风/.test(blob) ? '抗12级台风' : '抗10级海风');
    if (/全天候/.test(blob)) addUniq(weatherHits, '全天候');
    if (/防盐雾|抗盐雾|耐盐雾|百年盐雾/.test(blob)) addUniq(weatherHits, '防盐雾');
    if (/耐高温|全密封|气密防生/.test(blob)) addUniq(weatherHits, /全密封|气密防生/.test(blob) ? '全密封防护' : '耐高温');
    if (isOrbital) addUniq(weatherHits, '轨道真空稳态');

    // 4. Core performance / output highlight
    const outHits = [];
    const machM = blob.match(/(\d+(?:\.\d+)?)\s*(?:马赫|Mach)/i);
    if (machM) addUniq(outHits, `${machM[1]}马赫`);
    const velM = blob.match(/(>?\s*\d{3,4}\s*m\/s)/i);
    if (velM) addUniq(outHits, velM[1].replace(/\s+/g, ''));
    if (/零火药|无火药/.test(blob)) addUniq(outHits, '零火药');
    if (/零辐射/.test(blob)) addUniq(outHits, '零辐射');
    if (/蜂群协同|自动组网/.test(blob)) addUniq(outHits, /蜂群/.test(blob) ? '蜂群协同' : '自动组网');

    const trimPill = (s) => String(s || '').slice(0, 18);
    const energy = trimPill(energyHits.slice(0, 2).join('·'));
    const material = trimPill(matHits.slice(0, 2).join('·'));
    const weather = trimPill(weatherHits.slice(0, 2).join('·'));
    const output = trimPill(outHits.slice(0, 2).join('·'));

    const missing = [];
    if (!energy && !isReactorOrFab) missing.push('能源');
    if (!weather && !isReactorOrFab && !isOrbital) missing.push('耐候');

    const pills = [];
    if (energy) pills.push({ kind: 'energy', label: `⚡ ${energy}` });
    if (material) pills.push({ kind: 'material', label: `🛡 ${material}` });
    if (weather) pills.push({ kind: 'weather', label: `❄ ${weather}` });
    if (output) pills.push({ kind: 'output', label: `✦ ${output}` });
    if (missing.length) pills.push({ kind: 'missing', label: `待补录:${missing.join('/')}` });

    const compactParts = [];
    if (energyHits[0]) compactParts.push(energyHits[0]);
    if (energyHits[1] && compactParts.join('·').length < 10) compactParts.push(energyHits[1]);
    if (weatherHits[0] && compactParts.join('·').length < 13) compactParts.push(weatherHits[0]);
    if (matHits[0] && compactParts.join('·').length < 14) compactParts.push(matHits[0]);
    if (matHits[1] && compactParts.join('·').length < 14) compactParts.push(matHits[1]);
    let compactTag = compactParts.join('·');
    if (compactTag.length > 20) compactTag = compactParts.slice(0, 2).join('·').slice(0, 20);
    const signature = `${energy}|${material}|${weather}|${output}`;

    return { energy, material, weather, output, missing, pills, compactTag, signature };
  }

  function partitionEquipTables(db) {
    const superTech = [];
    const regularMil = [];
    const regularCiv = [];
    for (const e of Object.values(db?.equips_mil || {})) {
      if (!e || !e.model) continue;
      if (isSuperTechEquip(e)) superTech.push({ item: e, isMil: true });
      else regularMil.push(e);
    }
    for (const e of Object.values(db?.equips_civ || {})) {
      if (!e || !e.model) continue;
      if (isSuperTechEquip(e)) superTech.push({ item: e, isMil: false });
      else regularCiv.push(e);
    }
    const idNum = (x) => Number(String(x?.id || '').replace(/^\D+/, '')) || 9999;
    superTech.sort((a, b) =>
      (Number(b.isMil) - Number(a.isMil)) ||
      (scoreEquipImportance(b.item, b.isMil) - scoreEquipImportance(a.item, a.isMil)) ||
      (idNum(a.item) - idNum(b.item))
    );
    regularMil.sort((a, b) => scoreEquipImportance(b, true) - scoreEquipImportance(a, true) || (idNum(a) - idNum(b)));
    regularCiv.sort((a, b) => scoreEquipImportance(b, false) - scoreEquipImportance(a, false) || (idNum(a) - idNum(b)));
    return { superTech, regularMil, regularCiv };
  }

  function scoreEquipImportance(e, isMil = false) {
    const model = String(e?.model || '');
    const cnt = String(e?.count || '');
    const cat = String(e?.category || '');
    const desc = String(e?.loadout || e?.spec || '');
    const loc = String(e?.location || '');
    const modelHead = model.replace(/[（(][^）)]*(?:附|含|配|连同)[^）)]*[）)]/g, '');
    const isAuxOrMeter = AUX_SPAREPART_OR_METER_EQUIP_RE.test(modelHead);
    const coreBlob = `${model} ${cnt} ${cat}`;
    const fullBlob = `${coreBlob} ${desc}`;
    let sc = 0;

    if (!isAuxOrMeter) {
      if (
        isSuperTechEquip(e) ||
        /(?:冷核聚变|冷聚变|核聚变|反应堆|方舟[一二三四1-9]号|超算集群|液冷.*(?:AI|超算|算力集群)|空间胶囊|动力战甲|飞行战甲|振金.*战甲|机动战士|无畏机甲|能量.*护盾|反重力|冰级.*(?:艇|船|渡轮)|探险(?:游艇|旗舰)|远洋.*(?:游艇|巨轮|油轮|旗舰)|成品油轮|滚装.*(?:渡轮|驳船|船)|多用途.*杂货船|破冰.*船|护卫舰|驱逐舰|巡逻舰|防卫舰|登陆舰|登陆艇|万吨.*轮|干线.*(?:柴油|内燃)?机车|重载.*内燃机车|货运机车|装甲列车|直升机|水上飞机|公务机|客机|战机|运输机|超级大力神|涡桨.*通用机|反潜侦察机|战略储油|战略油料|三坐标.*雷达|警戒雷达|远程.*雷达|装甲车|装甲突击车|防弹.*指挥车|装甲.*皮卡|步战车|近防炮|轨道.*炮|拦截炮|重型.*迫击炮|激光防空|防空导弹)/i.test(coreBlob) ||
        /\d{1,3},\d{3}\s*公?吨.*(?:储油|柴油|航油|航空煤油|油料)/i.test(fullBlob)
      ) {
        sc += 65;
      } else if (/(?:五轴.*加工中心|母机|3D打印机|热压罐|重力伺服|重力.*模块|真空热处理炉|电子束.*焊|超低温冷却|AI.*工作站|节点」|飞机牵引车|重卡|运兵卡车|工程重车|除雪.*装载机|消防车|拖拉机|纯电动.*车队|路虎|越野车|皮卡|房车|快艇|拦截艇|蒸汽.*(?:渔船|客船|战船)|轮渡|滚装船|机车|列车|龙门吊|整套产线|成套产线|整线|生产线|中试.*线|机床线|蒸汽动力站|四目全景|反无人机|车载指挥电台|手持加密战术电台|远距侦察观测仪)/i.test(coreBlob)) {
        sc += 35;
      }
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

  return {
    ENGINE_ID,
    RUNTIME_KEY,
    LEGACY_RUNTIME_KEYS,
    EXT_PROMPT_KEY,
    WI_SCAN_SEED_KEY,
    LEGACY_EXT_PROMPT_KEYS,
    DB_VERSION,
    SYNTHETIC_ID_BASE,
    AUDIT_INTERVAL_ROUNDS,
    MAX_AUDIT_DESTRUCTIVE,
    MAX_AUDIT_CREATES,
    D0_UTC_MS,
    D_BREACH_UTC_MS,
    AI_CAPABLE_TECH_RE,
    BLACK_TECH_RE,
    SUPERPOWER_OR_BLOODLINE_RE,
    STORAGE_SPACE_RE,
    UNAMBIGUOUS_MIL_TACTICAL_RE,
    DOMAIN_ONTOLOGY,
    NSFW_INTENT_RE,
    ANATOMY_SPLIT_RE,
    NSFW_PART_SCHEMA,
    MIL_EQUIP_HINT_RE,
    MIL_TEAM_HINT_RE,
    normPipe,
    ENTITY_TABLE_PREFIX,
    ensureIdSeqObj,
    assignEntityId,
    ensureAllEntityIds,
    assignTaskId,
    ensureAllTaskIds,
    parseEntityIdToken,
    stripEntityIdTag,
    normalizeEntityIdQuery,
    findKeyByEntityId,
    findRecordAcrossTablesById,
    cleanKey,
    canonicalNpcName,
    isUnchangedToken,
    joinTailParts,
    sliceAtBoundary,
    stripApocCotBlocks,
    isMinorNpc,
    EXPLICIT_ROMANTIC_BOND_RE,
    UNAVAILABLE_INTIMATE_STATUS_RE,
    isEligibleIntimatePartnerNpc,
    normalizeRomanTokens,
    extractSlidingShingles,
    isEntityIdNameCompatible,
    isValidPowerTierToken,
    normalizePowerTierValue,
    createEmptyDb,
    formatPlayerIdentityLock,
    FLOOR_ZERO_OPENER_RE,
    HAS_BOTTOM_FLOOR_STRUCTURE_RE,
    HAS_CLOSING_ACTION_CARDS_RE,
    REFUSAL_AI_FLOOR_RE,
    isRefusalAiFloor,
    isMidProseTruncatedAiFloor,
    isIncompleteTruncatedAiFloor,
    APOC_BAR_RE,
    extractFloorTimelineMeta,
    formatUtcWeekday,
    formatUtcDateDot,
    getUtcMonthLengthHint,
    formatSingleTargetAnchor,
    PENDING_RECRUIT_WIP_RE,
    detectPendingRecruitmentWips,
    stripNegatedAbilityClauses,
    buildRecruitDueClause,
    computeTimeSkipPreview,
    parseCountNum,
    extractLeadingCountUnit,
    areCountUnitsCompatible,
    formatDeductedCount,
    mergeField,
    GENERIC_EQUIP_STD_NORM_RE,
    extractModelSignature,
    extractCanonicalEquipModelKey,
    charBagContainment,
    stripGenericTeamAffixes,
    hasDistinctTeamDesignator,
    isSameTeamEntity,
    normalizeZoneMatchSlug,
    isSameWipTopic,
    stripOwnedLandmarkSuffix,
    getDomainTags,
    isDbEmpty,
    EPHEMERAL_LOOK_PROP_CLAUSE_RE,
    EPHEMERAL_LOOK_INLINE_TAIL_RE,
    COMPULSIVE_PROP_TIC_CLAUSE_RE,
    stripCompulsivePropTicsForL2,
    stripEphemeralLookPropsForL2,
    escHtml,
    isSyntheticId,
    EXPLICIT_SUPER_TECH_CAT_RE,
    SUPER_TECH_EQUIP_RE,
    isSuperTechEquip,
    isPersonalSpaceEquip,
    PORTABLE_INSTRUMENT_EQUIP_RE,
    isFoldablePortableInstrumentEquip,
    summarizeFoldedPortableInstruments,
    extractSuperTechTraits,
    partitionEquipTables,
    AUX_SPAREPART_OR_METER_EQUIP_RE,
    scoreEquipImportance
  };
  }

  if (isNode) {
    module.exports = factory({}, globalThis);
  } else {
    const regToken = reg.define('L1', [], factory, localWin);
    if (localWin && typeof localWin.addEventListener === 'function') {
      const onUnload = () => reg.undefine('L1', regToken);
      localWin.addEventListener('pagehide', onUnload, { once: true });
      localWin.addEventListener('unload', onUnload, { once: true });
    }
  }
})();
