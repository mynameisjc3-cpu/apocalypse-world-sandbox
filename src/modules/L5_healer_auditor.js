// META: {"id":"apoc-l5-healer-auditor","name":"【L5·自愈复检层】跨表归一化、确定性守门员与九维AI书记员","enabled":true,"type":"script"}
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

  function factory(deps) {
    const {
      DB_VERSION,
      AUDIT_INTERVAL_ROUNDS,
      MAX_AUDIT_DESTRUCTIVE,
      MAX_AUDIT_CREATES,
      AI_CAPABLE_TECH_RE,
      BLACK_TECH_RE,
      SUPERPOWER_OR_BLOODLINE_RE,
      STORAGE_SPACE_RE,
      UNAMBIGUOUS_MIL_TACTICAL_RE,
      MIL_EQUIP_HINT_RE,
      assignEntityId,
      ensureAllEntityIds,
      parseEntityIdToken,
      normalizeEntityIdQuery,
      findKeyByEntityId,
      findRecordAcrossTablesById,
      cleanKey,
      canonicalNpcName,
      isUnchangedToken,
      sliceAtBoundary,
      stripApocCotBlocks,
      stripNegatedAbilityClauses,
      isSyntheticId,
      EXPLICIT_SUPER_TECH_CAT_RE,
      isSuperTechEquip,
      isFoldablePortableInstrumentEquip,
      isMinorNpc,
      isEligibleIntimatePartnerNpc,
      isEntityIdNameCompatible,
      isValidPowerTierToken,
      normalizePowerTierValue,
      createEmptyDb,
      FLOOR_ZERO_OPENER_RE,
      isIncompleteTruncatedAiFloor,
      APOC_BAR_RE,
      extractFloorTimelineMeta,
      formatUtcDateDot,
      parseCountNum,
      formatDeductedCount,
      mergeField,
      extractModelSignature,
      extractCanonicalEquipModelKey,
      charBagContainment,
      stripGenericTeamAffixes,
      isSameTeamEntity,
      stripOwnedLandmarkSuffix,
      getDomainTags,
      TRANSITIONAL_FOOTHOLD_NOUN_RE,
      STRATEGIC_SETTLEMENT_NON_CITY_RE,
      CONJUNCTION_AND_RE,
      NON_SETTLEMENT_WIP_TOPIC_RE,
      CANDIDATE_ONLY_NODE_RE,
      TRANS_OCEANIC_FAR_NODE_RE,
      isNonPhysicalBuiltSiteEntry,
      extractCanonicalSettlementStem,
      extractSettlementPlaceCore,
      detectStrategicAnchorSettlements,
      parseNodeTransportDimensions,
      analyzeSettlementPerimeterRadar,
      mergeGenderAgeLocked,
      inferFallbackHeritageByName,
      mergePersonalityClean,
      extractRelationNum,
      composeLegacyTraitDisplay,
      hasNsfwContent,
      mergeNsfwSubVault,
      upsertNpc,
      findExactEquipKey,
      findSimilarKey,
      canonicalizeTeamNameAndNotes,
      upsertTeam,
      composeSiteDetail,
      canonicalNodeName,
      extractOwnedBaseStems,
      isOwnedHomeBaseNode,
      findSimilarNodeKey,
      upsertNodeRecord,
      isValidOwnedPhysicalSiteName,
      registerOwnedSiteName,
      upsertSiteRecord,
      sanitizeAiCoreRecord,
      extractCustomAiFromBuiltHardware,
      mergeEquipSpecPreservingTraits,
      findExistingTaskKey,
      PURE_CIV_IND_RE,
      classifyMilEquipCategory,
      normalizeCivEquipCategory,
      normalizeMilEquipCategory,
      isMatchingRemovedWipTopic,
      findMatchingWipKeyForPanelItem,
      scanLegacyFloor
    } = deps;

  const EFFECTIVE_BLACK_TECH_RE = BLACK_TECH_RE || /(?:斯塔克|漫威尖端工程智慧|\bStark\b|机械拆解与工业蓝图|全能科研科技树|保护伞|流浪地球|重核聚变|黑墙协议|STC\s*黄金时代|瑞克[·･]?跨维度|韦恩巅峰智慧|卢瑟|母盒|理查兹|毁灭博士|万能胶囊|盖洛博士|振金|瓦坎达|超兵血清|超级士兵|三体|水滴|智子|执剑人|高达|米诺夫斯基|大蛇丸|柱间细胞|炼金术|钢之炼金|等价交换|炼金工业|(?<!兑换|商城[^。；\n]{0,16})黑科技|科幻蓝图|赛博义体|纳米科技)/i;
  const safeStripNegated = typeof stripNegatedAbilityClauses === 'function'
    ? stripNegatedAbilityClauses
    : (s) => String(s || '');
  const OFFLINE_AI_SYSTEM_RE = /离线战术\s*AI\s*中枢/i;
  const UNSET_TITLE_PAREN_RE = /\s*[（(]\s*未(?:确立|定)名分[^）)]*[）)]/g;

  function isPartnerEligibleForIntimacy(npc, db) {
    if (typeof deps.isPartnerEligibleForIntimacy === 'function') {
      return deps.isPartnerEligibleForIntimacy(npc, db);
    }
    if (typeof isEligibleIntimatePartnerNpc === 'function') {
      return isEligibleIntimatePartnerNpc(npc, db, { includeUnavailable: true });
    }
    if (!npc || npc.archived || isMinorNpc(npc)) return false;
    const ga = String(npc.genderAge || '');
    const pGender = String(db?.player_ledger?.originGender || '').trim();
    if (/^女/.test(pGender)) return /(?:^|[·･•｜|\s])男/.test(ga);
    if (!pGender || /^男/.test(pGender)) return /(?:^|[·･•｜|\s])女/.test(ga);
    return true;
  }

  function stripIneligibleNpcUnsetTitle(npc, db) {
    if (!npc || isPartnerEligibleForIntimacy(npc, db)) return false;
    let changed = false;
    if (typeof npc.score === 'string' && /[（(]\s*未(?:确立|定)名分[^）)]*[）)]/.test(npc.score)) {
      npc.score = npc.score.replace(UNSET_TITLE_PAREN_RE, '').trim();
      changed = true;
    }
    if (typeof npc.role === 'string' && /[（(]\s*未(?:确立|定)名分[^）)]*[）)]/.test(npc.role)) {
      npc.role = npc.role.replace(UNSET_TITLE_PAREN_RE, '').trim();
      changed = true;
    }
    return changed;
  }
  const GENERIC_STD_EQUIP_CODE_RE = /^(?:BSL[1-4]|P[0-4](?:ALPHA|BETA|Α|Β)?|IP\d{2}[A-Z]?|NIJ[A-Z0-9]*|ISO\d+|DOT\d+|JP[458]|JETA1?|NATO|STANAG\d*|MILSTD\d*|CAT[5678][AE]?|USB[A-Z0-9]*|[1-9]D|[48]K|5G|\d+[FBVWHKGM]|B\d|\d+(?:MW|KW|GW|MM|CM|KG|KM|MHZ|GHZ|KHZ|HZ|KV|KVA|MVA|MWH|KWH|MAH|MPA|HP|U))$/i;

  function sanitizeEquipSig(sig) {
    if (!sig) return null;
    if (sig.startsWith('CODE:')) {
      const code = sig.slice(5).replace(/[\s-]/g, '').toUpperCase();
      if (GENERIC_STD_EQUIP_CODE_RE.test(code)) return null;
    }
    return sig;
  }

  const CANON_BRAND_PATTERNS = [
    [/福禄克网络|Fluke\s*Networks/i, 'flukenetworks'],
    [/福禄克|\bFluke\b/i, 'fluke'],
    [/卡尔蔡司|蔡司|\bZeiss\b/i, 'zeiss'],
    [/梅特勒[-\s·]?托利多|Mettler\s*[-\s]?Toledo/i, 'mettlertoledo'],
    [/奥林巴斯|\bOlympus\b/i, 'olympus'],
    [/徕卡|\bLeica\b/i, 'leica'],
    [/西门子|\bSiemens\b/i, 'siemens'],
    [/博世力士乐|Bosch\s*Rexroth/i, 'boschrexroth'],
    [/博世|\bBosch\b/i, 'bosch'],
    [/凯驰|K[äa]rcher/i, 'karcher'],
    [/泰克|\bTektronix\b/i, 'tektronix'],
    [/是德科技|\bKeysight\b/i, 'keysight'],
    [/安捷伦|\bAgilent\b/i, 'agilent'],
    [/岛津|\bShimadzu\b/i, 'shimadzu'],
    [/横河(?:电机)?|\bYokogawa\b/i, 'yokogawa'],
    [/罗德与施瓦茨|Rohde\s*&\s*Schwarz/i, 'rohdeschwarz'],
    [/德尔格|Dr[äa]ger/i, 'drager'],
    [/布鲁尔[·\s]?凯尔|Br[üu]el\s*&\s*Kj[æa]r/i, 'bruelkjaer'],
    [/布鲁克|\bBruker\b/i, 'bruker'],
    [/阿特拉斯[·\s]?科普柯|Atlas\s*Copco/i, 'atlascopco'],
    [/飞利浦|\bPhilips\b/i, 'philips'],
    [/美敦力|\bMedtronic\b/i, 'medtronic'],
    [/菲力尔|\bFLIR\b/i, 'flir'],
    [/雅培|\bAbbott\b/i, 'abbott'],
    [/\bABB\b/, 'abb'],
    [/佳明|\bGarmin\b/i, 'garmin'],
    [/大疆|\bDJI\b/i, 'dji'],
    [/米勒|\bMiller\b/i, 'miller'],
    [/实耐宝|Snap-on/i, 'snapon'],
    [/古野|\bFuruno\b/i, 'furuno'],
    [/安立|\bAnritsu\b/i, 'anritsu'],
    [/哈希|\bHach\b/i, 'hach'],
    [/哈苏|\bHasselblad\b/i, 'hasselblad'],
    [/三丰|\bMitutoyo\b/i, 'mitutoyo'],
    [/松下|\bPanasonic\b/i, 'panasonic'],
    [/摩托罗拉|\bMotorola\b/i, 'motorola'],
    [/斯蒂尔|\bSTIHL\b/i, 'stihl'],
    [/牧田|\bMakita\b/i, 'makita'],
    [/卡特彼勒|\bCaterpillar\b/i, 'caterpillar'],
    [/建伍|\bKenwood\b/i, 'kenwood'],
    [/热电|Thermo\s*Fisher/i, 'thermofisher'],
    [/德图|\bTesto\b/i, 'testo'],
    [/理光|\bRicoh\b/i, 'ricoh'],
    [/罗氏|\bRoche\b/i, 'roche'],
    [/迈瑞|\bMindray\b/i, 'mindray'],
    [/瑞思迈|\bResMed\b/i, 'resmed'],
    [/尼康|\bNikon\b/i, 'nikon'],
    [/基恩士|\bKeyence\b/i, 'keyence'],
    [/鲍尔|\bBauer\b/i, 'bauer'],
    [/赛多利斯|\bSartorius\b/i, 'sartorius'],
    [/堀场|\bHORIBA\b/i, 'horiba'],
    [/费斯托|\bFestool\b/i, 'festool'],
    [/斯凯孚|\bSKF\b/i, 'skf'],
    [/阿法拉伐|Alfa\s*Laval/i, 'alfalaval'],
    [/加拿大国家铁路|\bCN\b(?=.*(?:机车|铁路|专列|车皮))/, 'cnrail']
  ];

  function parseLocalCanonicalEquipIdentity(rawModel) {
    const raw = String(rawModel || '').trim();
    if (!raw) return { brand: '', code: '', uncodedCore: '', batchTag: '', callsign: '' };
    let brand = '';
    for (const [re, bKey] of CANON_BRAND_PATTERNS) {
      if (re.test(raw)) { brand = bKey; break; }
    }
    if (!brand) {
      const asciiParenM = raw.match(/[（(]([A-Za-z][A-Za-z&\s.-]{2,20})[）)]/);
      if (asciiParenM) {
        const cand = asciiParenM[1].trim();
        if (!/^(?:Mark|Mk)\b/i.test(cand) && !/^(?:ROV|OTDR|WMS|PEP|YXS|HSE|SUV|UTV|ATC|SAR|ICU)$/i.test(cand)) {
          brand = cand.toLowerCase().replace(/[^a-z0-9]/g, '');
        }
      }
    }
    // Extract distinct provenance/batch tags or named vessel/aircraft/train callsigns so they NEVER merge across batches!
    let batchTag = '';
    for (const pm of raw.matchAll(/[（(]([^）)]{2,30})[）)]/g)) {
      const inner = pm[1].trim();
      if (/(?:收编批|接管批|对换批|贸易批|配属批|打卡批|回收|编组站)/.test(inner) && !/(?:首批|头批|累计[两二三四\d]+批|全齐)/.test(inner)) {
        batchTag = inner.replace(/\s+/g, '');
        break;
      }
    }
    let callsign = '';
    const quoteCallM = raw.match(/「([^」]{2,16}号)」/) || raw.match(/[（(]([^）)]{2,16}号)[）)]/);
    if (quoteCallM) callsign = quoteCallM[1].trim();

    // Strip pure brand parentheticals while keeping Mark/spec/model tokens
    const withoutBrandParen = raw.replace(/[（(]([^）)]+)[）)]/g, (full, inner) => {
      const t = inner.trim();
      if (/^(?:Mark|Mk)\s*[IVX\d]+$/i.test(t)) return ` ${t} `;
      if (/^[A-Za-z][A-Za-z&\s.\-äöüÄÖÜæÆ]{1,22}$/.test(t) && !/\d/.test(t)) return ' ';
      return ' ';
    });

    // Extract specific non-generic model code sequence
    const codeTokens = [];
    const markM = withoutBrandParen.match(/\b(?:Mark|Mk)[\s-]*(?:[IVX]+|\d+)\b/i);
    if (markM) codeTokens.push(markM[0].replace(/[\s-]/g, '').toLowerCase());
    const cjkRomM = withoutBrandParen.match(/([\u4e00-\u9fa5]{2,8})\s*[-－—·]\s*([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+)(?:型|号|代)?/);
    if (cjkRomM) codeTokens.push(`${cjkRomM[1]}${cjkRomM[2]}`);

    const alnumMatches = withoutBrandParen.match(/\b(?:[A-Za-z]{2,12}(?:[\s-]+[A-Za-z]{2,10})?[\s-]+\d{1,5}(?:[/-]\d{1,4})?(?:[\s-]*[A-Za-z]{1,4}|\s*-\s*[IVX]{1,4})?|\d{3,5}\s*-\s*(?:[IVX]{1,4}|[A-Za-z]{1,3})|\d{3,5}\s+[A-Za-z]{1,3}\b|[A-Za-z]{1,8}-?\d{1,5}[A-Za-z0-9/-]{0,6})\b/g) || [];
    for (const rawTok of alnumMatches) {
      const normUpper = rawTok.replace(/[\s/-]/g, '').toUpperCase();
      if (GENERIC_STD_EQUIP_CODE_RE.test(normUpper)) continue;
      if (/^(?:201\d|202\d|\d+X\d+)$/.test(normUpper)) continue;
      if (brand && normUpper.toLowerCase() === brand) continue;
      if (normUpper.length >= 3) codeTokens.push(normUpper.toLowerCase());
    }
    // Also detect distinctive named model families without digits (e.g. "IPLEX GX/GT", "OPMI pico", "OPMI Lumera", "Fabius plus XL")
    if (!codeTokens.length) {
      const alphaModelM = withoutBrandParen.match(/\b(?:IPLEX\s+[A-Z0-9/]+|OPMI\s+[A-Za-z0-9]+|EVIS\s+EXERA\s+[IVX0-9]+|Fabius\s+plus\s+[A-Z0-9]+|FDR\s+Xair|CRYSTA-Apex\s+[A-Z0-9]+|Cyclone)\b/i);
      if (alphaModelM) codeTokens.push(alphaModelM[0].replace(/[\s/-]/g, '').toLowerCase());
    }

    const uniqCodes = [];
    for (const c of codeTokens) {
      if (!uniqCodes.some(u => u === c || u.includes(c))) {
        for (let idx = uniqCodes.length - 1; idx >= 0; idx--) {
          if (c.includes(uniqCodes[idx])) uniqCodes.splice(idx, 1);
        }
        uniqCodes.push(c);
      }
    }
    const code = uniqCodes.join('_');

    // Build strict uncoded core instrument string (only stripping country/brand & generic grade adjectives)
    let uncodedCore = withoutBrandParen;
    for (const [re] of CANON_BRAND_PATTERNS) uncodedCore = uncodedCore.replace(re, '');
    uncodedCore = uncodedCore
      .replace(/^(?:美国|德国|日本|瑞士|英国|法国|瑞典|加拿大|中国|荷兰|意大利|土耳其|挪威|丹麦|北欧|北美|美规|美制|德制)+/g, '')
      .replace(/(?:工业级?|商用级?|商业级?|科研级?|临床级?|便携式?|手持式?|移动式?|高精度|高精|高精密|精密|全自动)/g, '')
      .replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '')
      .toLowerCase();

    return { brand, code, uncodedCore, batchTag, callsign };
  }

  function dedupeEquipTable(mapObj, isMil) {
    const normEq = s => String(s || '')
      .replace(/[「」『』【】（）()\s·\-/]/g, '')
      .replace(/(?:其中|自有|原厂|军规|军用|民用|特种|高精|全自动|便携式|工业级|重型|轻型)/g, '')
      .replace(/英尺/g, '尺')
      .toUpperCase();
    const parseIdNum = (idStr) => {
      const m = String(idStr || '').match(/\d+/);
      return m ? parseInt(m[0], 10) : Infinity;
    };
    const extractLeadCountUnit = (cntStr) => ((String(cntStr || '').match(/^\s*[\d,.]+\s*([^\s（(［\[+＋\d]*)/) || [])[1] || '').trim();
    const stripParen = str => String(str || '').replace(/[（(][^）)]*[）)]/g, '');
    const stripBatchTag = str => String(str || '')
      .replace(/（[^）]*(?:首批|头批|第[一二三123]批|累计[两二三四\d]+批|[甲乙丙丁]册|拆箱|总装|成军|已启封|实装|高柜)[^）]*）/g, '')
      .replace(/\([^)]*(?:首批|头批|第[一二三123]批|累计[两二三四\d]+批|[甲乙丙丁]册|拆箱|总装|成军|已启封|实装|高柜)[^)]*\)/g, '')
      .replace(/(?:首批|头批|累计[两二三四\d]+批|全齐|编队)$/g, '');
    const locRoot = str => String(str || '').split(/[（(·\s]/)[0].trim();
    const STORAGE_EQUIP_LOC_RE = /(?:无限储物空间|随身.*空间|时间静止|未部署|待配发)/;
    const PHASED_MARKER_RE = /(?:首批|头批|累计[两二三四\d]+批|全齐|拆箱|总装.*成军)/;
    const wattMult = u => /^gw$/i.test(u) ? 1e6 : (/^mw$/i.test(u) ? 1000 : 1);
    const hasExtKeyFn = typeof extractCanonicalEquipModelKey === 'function';

    // Precompute O(N) metadata once before pairwise comparisons (~150x speedup on 400+ equipment saves!)
    const keys = Object.keys(mapObj);
    const meta = new Array(keys.length);
    const refreshDynMeta = (m, rec) => {
      const loc = rec.location || '';
      m.n = parseCountNum(rec.count);
      m.locRoot = locRoot(loc);
      m.inStorage = STORAGE_EQUIP_LOC_RE.test(loc);
      m.isStratReserve = /战略储备/.test(loc);
      m.hasCheckInDesc = /打卡/.test(isMil ? (rec.loadout || '') : (rec.spec || ''));
      m.idNum = parseIdNum(rec.id);
    };
    for (let idx = 0; idx < keys.length; idx++) {
      const k = keys[idx];
      const rec = mapObj[k];
      if (!rec) { meta[idx] = null; continue; }
      const noParen = stripParen(k);
      const wattM = k.match(/(\d+(?:\.\d+)?)\s*(GW|MW|kW)/i);
      const mObj = {
        k,
        s: normEq(k),
        id: parseLocalCanonicalEquipIdentity(k),
        sig: sanitizeEquipSig(extractModelSignature(k)),
        extKey: hasExtKeyFn ? extractCanonicalEquipModelKey(k) : '',
        rom: (noParen.match(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]/) || [])[0] || '',
        wattVal: wattM ? Number(wattM[1]) * wattMult(wattM[2]) : null,
        cal: (noParen.match(/(\d+(?:\.\d+)?)\s*(?:mm|毫米|口径)/i) || [])[1] || '',
        isProto: /原型/.test(k),
        isProd: /量产|编队/.test(k),
        hasSilencer: k.includes('消音'),
        hasNo1: k.includes('一号'),
        hasNo2: k.includes('二号'),
        base: normEq(stripBatchTag(k)),
        hasPhased: PHASED_MARKER_RE.test(k),
        hasWeaponWord: /(?:弹|炮|枪)/.test(k),
        isBp: /图纸|蓝图/.test(k),
        isFinal: /全齐|成军|已启封|实装/.test(k),
        n: null,
        locRoot: '',
        inStorage: false,
        isStratReserve: false,
        hasCheckInDesc: false,
        idNum: Infinity
      };
      refreshDynMeta(mObj, rec);
      meta[idx] = mObj;
    }

    const removed = new Set();
    for (let i = 0; i < keys.length; i++) {
      const kA = keys[i];
      const mA = meta[i];
      if (!mA || !mA.s || removed.has(kA) || !mapObj[kA]) continue;
      for (let j = i + 1; j < keys.length; j++) {
        const kB = keys[j];
        const mB = meta[j];
        if (!mB || !mB.s || removed.has(kB) || !mapObj[kB]) continue;
        const a = mapObj[kA], b = mapObj[kB];

        const idA = mA.id, idB = mB.id;
        // Never merge distinct named provenance/batch tags or distinct named hull callsigns!
        if ((idA.batchTag || idB.batchTag) && idA.batchTag !== idB.batchTag) continue;
        if (idA.callsign && idB.callsign && idA.callsign !== idB.callsign) continue;
        if (idA.brand && idB.brand && idA.brand !== idB.brand) continue;
        if (idA.code && idB.code && idA.code !== idB.code) continue;

        const sigA = mA.sig, sigB = mB.sig;
        if (sigA && sigB && sigA !== sigB) continue;

        // Protect distinct tactical modifications, Roman numeral generations, wattage/caliber ratings, and prototype vs production variants
        if (mA.rom && mB.rom && mA.rom !== mB.rom) continue;
        if (mA.wattVal !== null && mB.wattVal !== null && mA.wattVal !== mB.wattVal) continue;
        if ((mA.cal || mB.cal) && mA.cal !== mB.cal) continue;
        if ((mA.isProto && mB.isProd) || (mB.isProto && mA.isProd)) continue;
        if ((mA.hasSilencer !== mB.hasSilencer) || (mA.hasNo1 && mB.hasNo2) || (mA.hasNo2 && mB.hasNo1)) continue;

        const sameSig = Boolean(sigA && sigB && sigA === sigB);
        const sA = mA.s, sB = mB.s;
        const [sh, lg] = sA.length <= sB.length ? [sA, sB] : [sB, sA];
        const nA = mA.n, nB = mB.n;

        // Universal phased-delivery / cumulative-batch stem check (首批/累计两批/拆箱 vs 全齐/累计/总装成军)
        const hasPhasedMarker = mA.hasPhased || mB.hasPhased;
        const samePhasedBase = hasPhasedMarker && (
          (mA.base.length >= 5 && mA.base === mB.base) ||
          (sameSig && sigA.length >= 4 && !mA.hasWeaponWord)
        );

        // Exact-model check-in duplicate detection (e.g. Fluke 435-II EC80 + EC248 -> merge into earlier #ID and sum counts!)
        const extKeyA = mA.extKey, extKeyB = mB.extKey;
        const sameCodedBrandModel = Boolean(
          idA.code && idB.code && idA.code === idB.code &&
          ((idA.brand && idA.brand === idB.brand) || (!idA.brand && !idB.brand && idA.code.length >= 4)) &&
          idA.uncodedCore.length >= 4 && idB.uncodedCore.length >= 4
        );
        const minUncodedLen = (idA.brand && idA.brand === idB.brand && extKeyA && extKeyA === extKeyB) ? 4 : 6;
        const sameUncodedExactInstrument = Boolean(
          !idA.code && !idB.code &&
          !idA.callsign && !idB.callsign &&
          idA.uncodedCore.length >= minUncodedLen &&
          idA.uncodedCore === idB.uncodedCore &&
          ((extKeyA && extKeyA === extKeyB) || idA.brand === idB.brand)
        );
        const sameExtCodedKey = Boolean(
          extKeyA && extKeyB && extKeyA === extKeyB &&
          ((idA.code && idB.code && idA.code === idB.code) || sameUncodedExactInstrument)
        );
        const isExactModelDup = !samePhasedBase && !mA.isBp && !mB.isBp && (sameCodedBrandModel || sameExtCodedKey || sameUncodedExactInstrument);

        const aOlder = (a.updatedFloor || 0) !== (b.updatedFloor || 0)
          ? (a.updatedFloor || 0) < (b.updatedFloor || 0)
          : (mA.idNum < mB.idNum);
        const olderMeta = aOlder ? mA : mB;
        const newerMeta = aOlder ? mB : mA;
        const newerRec = aOlder ? b : a;
        const flGap = Math.abs((a.updatedFloor || 0) - (b.updatedFloor || 0));
        const isStorageToFieldDeploy = Boolean(
          (a.updatedFloor || 0) !== (b.updatedFloor || 0) &&
          flGap <= 40 &&
          olderMeta.inStorage &&
          newerRec.location && !newerMeta.inStorage &&
          !newerRec._bornInStorage &&
          !newerMeta.hasCheckInDesc &&
          nA !== null && nA === nB
        );
        const sameStorageDeployParaphrase = Boolean(
          isStorageToFieldDeploy &&
          !idA.code && !idB.code &&
          !idA.callsign && !idB.callsign &&
          idA.brand === idB.brand &&
          Math.min(idA.uncodedCore.length, idB.uncodedCore.length) >= 10 &&
          charBagContainment(idA.uncodedCore, idB.uncodedCore) >= 0.88
        );

        const diffLoc = Boolean(!isStorageToFieldDeploy && mA.locRoot && mB.locRoot && mA.locRoot !== mB.locRoot && !mA.isStratReserve && !mB.isStratReserve);
        const isIndependentDraw = !isStorageToFieldDeploy && !samePhasedBase && !mA.isBp && !mB.isBp && flGap > 0 && nA !== null && nA === nB && (flGap >= 20 || diffLoc);

        let isDup = false;
        let shouldSumCounts = false;
        if (samePhasedBase && nA !== null && nB !== null) {
          isDup = true;
        } else if ((isExactModelDup || sameStorageDeployParaphrase) && isStorageToFieldDeploy) {
          isDup = true;
          shouldSumCounts = false;
        } else if (isExactModelDup) {
          isDup = true;
          shouldSumCounts = isIndependentDraw || flGap > 0;
        } else if (sameSig && !isIndependentDraw && (nA === nB || sh.length >= 4)) {
          isDup = true;
        } else if (nA !== null && nA === nB && sh.length >= 2 && lg.includes(sh) && !isIndependentDraw) {
          isDup = true;
        } else if (nA !== null && nA === nB && sh.length >= 2 && lg.includes(sh) && !idA.code && !idB.code && !(idA.callsign || idB.callsign)) {
          isDup = true;
        }

        if (isDup) {
          if (isStorageToFieldDeploy && (isExactModelDup || sameStorageDeployParaphrase)) {
            const aEarlier = mA.idNum !== mB.idNum
              ? mA.idNum < mB.idNum
              : ((a.updatedFloor || 0) <= (b.updatedFloor || 0));
            const keepK = aEarlier ? kA : kB;
            const dropK = aEarlier ? kB : kA;
            const keepMeta = aEarlier ? mA : mB;
            const keep = mapObj[keepK], drop = mapObj[dropK];
            keep.location = newerRec.location || keep.location;
            keep.count = newerRec.count || keep.count;
            keep.updatedFloor = Math.max(keep.updatedFloor || 0, drop.updatedFloor || 0);
            if (newerRec.updatedDate) keep.updatedDate = newerRec.updatedDate;
            keep.superTech = Boolean(keep.superTech || drop.superTech) || undefined;
            if (isMil) {
              if (newerRec.loadout) {
                keep.loadout = typeof mergeEquipSpecPreservingTraits === 'function'
                  ? mergeEquipSpecPreservingTraits(keep.loadout, newerRec.loadout, keep)
                  : newerRec.loadout;
              }
            } else if (newerRec.spec) {
              keep.spec = typeof mergeEquipSpecPreservingTraits === 'function'
                ? mergeEquipSpecPreservingTraits(keep.spec, newerRec.spec, keep)
                : newerRec.spec;
            }
            refreshDynMeta(keepMeta, keep);
            delete mapObj[dropK];
            removed.add(dropK);
            if (dropK === kA) break;
            continue;
          }
          if (isExactModelDup && shouldSumCounts) {
            // Keep the earlier #ID record and non-destructively sum compatible numeric counts!
            const aEarlier = mA.idNum !== mB.idNum
              ? mA.idNum < mB.idNum
              : ((a.updatedFloor || 0) <= (b.updatedFloor || 0));
            const keepK = aEarlier ? kA : kB;
            const dropK = aEarlier ? kB : kA;
            const keepMeta = aEarlier ? mA : mB;
            const keep = mapObj[keepK], drop = mapObj[dropK];
            const kNum = parseCountNum(keep.count), dNum = parseCountNum(drop.count);
            const uKeep = extractLeadCountUnit(keep.count), uDrop = extractLeadCountUnit(drop.count);
            const hasMultiBundle = /[+＋]/.test(String(keep.count || '')) || /[+＋]/.test(String(drop.count || ''));
            const unitCompat = !hasMultiBundle && (
              !uKeep || !uDrop || uKeep === uDrop ||
              (/^(?:台|套|具|部|整套)$/.test(uKeep) && /^(?:台|套|具|部|整套)$/.test(uDrop))
            );
            const prevKeepCount = keep.count;
            if (kNum !== null && dNum !== null && unitCompat) {
              const finalUnit = uKeep || uDrop;
              keep.count = `${+(kNum + dNum).toFixed(2)}${finalUnit}`;
            }
            if (drop.location && drop.location !== keep.location) {
              const keepIsSpace = /(?:无限储物空间|随身.*空间|时间静止)/.test(keep.location || '');
              const dropIsSpace = /(?:无限储物空间|随身.*空间|时间静止)/.test(drop.location || '');
              if (keepIsSpace && !dropIsSpace) {
                keep.location = `${drop.location}（另${prevKeepCount || '1套'}存${keep.location}）`;
              } else if (!keepIsSpace && dropIsSpace) {
                keep.location = `${keep.location}（另${drop.count || '1套'}存${drop.location}）`;
              } else if (!keep.location) {
                keep.location = drop.location;
              } else if (!keep.location.includes(drop.location)) {
                keep.location = `${keep.location} / ${drop.location}`;
              }
            }
            if ((drop.updatedFloor || 0) > (keep.updatedFloor || 0)) {
              keep.updatedFloor = drop.updatedFloor;
              if (drop.updatedDate) keep.updatedDate = drop.updatedDate;
            }
            keep.superTech = Boolean(keep.superTech || drop.superTech) || undefined;
            if (isMil) {
              if (drop.loadout) {
                keep.loadout = keep.loadout
                  ? (typeof mergeEquipSpecPreservingTraits === 'function' ? mergeEquipSpecPreservingTraits(keep.loadout, drop.loadout, keep) : keep.loadout)
                  : drop.loadout;
              }
            } else if (drop.spec) {
              keep.spec = keep.spec
                ? (typeof mergeEquipSpecPreservingTraits === 'function' ? mergeEquipSpecPreservingTraits(keep.spec, drop.spec, keep) : keep.spec)
                : drop.spec;
            }
            refreshDynMeta(keepMeta, keep);
            delete mapObj[dropK];
            removed.add(dropK);
            if (dropK === kA) break;
            continue;
          }

          // Keep the cumulative/completed or newer physical unit over blueprint/initial partial batch, while preserving smaller #ID!
          let keepK = kA, dropK = kB, keepMeta = mA, dropMeta = mB;
          if (mA.isBp && !mB.isBp) { keepK = kB; dropK = kA; keepMeta = mB; dropMeta = mA; }
          else if (!mA.isBp && mB.isBp) { keepK = kA; dropK = kB; }
          else if (samePhasedBase) {
            if (mB.isFinal && !mA.isFinal) { keepK = kB; dropK = kA; keepMeta = mB; dropMeta = mA; }
            else if (mA.isFinal && !mB.isFinal) { keepK = kA; dropK = kB; }
            else if ((b.updatedFloor || 0) >= (a.updatedFloor || 0)) { keepK = kB; dropK = kA; keepMeta = mB; dropMeta = mA; }
          } else if (kB.length > kA.length && kB.length <= 32) { keepK = kB; dropK = kA; keepMeta = mB; dropMeta = mA; }

          const keep = mapObj[keepK], drop = mapObj[dropK];
          if (drop.id && dropMeta.idNum < keepMeta.idNum && dropMeta.idNum < 9001) {
            keep.id = drop.id;
          }
          if ((drop.updatedFloor || 0) > (keep.updatedFloor || 0)) {
            keep.count = drop.count || keep.count;
            keep.updatedFloor = drop.updatedFloor;
            if (drop.location && !/战略储备/.test(drop.location)) keep.location = drop.location;
          }
          keep.superTech = Boolean(keep.superTech || drop.superTech) || undefined;
          if (isMil) {
            keep.loadout = (keep.loadout && drop.loadout && typeof mergeEquipSpecPreservingTraits === 'function')
              ? mergeEquipSpecPreservingTraits(drop.loadout, keep.loadout, keep)
              : (keep.loadout || drop.loadout);
          } else {
            keep.spec = (keep.spec && drop.spec && typeof mergeEquipSpecPreservingTraits === 'function')
              ? mergeEquipSpecPreservingTraits(drop.spec, keep.spec, keep)
              : (keep.spec || drop.spec);
          }
          refreshDynMeta(keepMeta, keep);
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
    const ALLOWED_TABLES = new Set(['teams_civ', 'teams_mil', 'equips_civ', 'equips_mil', 'sites', 'nodes', 'npcs', 'tasks']);
    const DECEASED_AUDIT_RE = /(?:阵亡|死亡|身亡|牺牲|战死|丧生|遇难|死于|已故|击毙|处决|尸变)/;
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
        if (floor > 0 && ((keepN.updatedFloor || 0) > floor || (dropN.updatedFloor || 0) > floor)) continue;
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
        if (floor > 0 && (db.npcs[nk].updatedFloor || 0) > floor) continue;
        if (destructiveCount >= maxDestructive) continue;
        const reasonBlobA = `${rawOp.reason || ''} ${db.npcs[nk].status || ''} ${db.npcs[nk].note || ''}`;
        const isPermExitAudit = DECEASED_AUDIT_RE.test(reasonBlobA) || /(?:尸变|处决|击毙|叛逃|背叛|决裂|驱逐|流放|永别|永久退场|彻底断联)/.test(String(rawOp.reason || ''));
        const isMissingAudit = /(?:失踪|失联|下落不明|被俘|被掳)/.test(String(rawOp.reason || ''));
        const isHighBondAudit = extractRelationNum(db.npcs[nk].score) >= 60 || hasNsfwContent(db.npcs[nk].nsfw);
        if (!isPermExitAudit && isHighBondAudit) {
          if (isMissingAudit && rawOp.reason) {
            db.npcs[nk].status = String(rawOp.reason).trim();
            db.npcs[nk].updatedFloor = Math.max(db.npcs[nk].updatedFloor || 0, floor);
            db.npcs[nk].updatedDate = stampDate() || db.npcs[nk].updatedDate || '';
            applied++;
            appliedOps.push(rawOp);
            logs.push(`标记高羁绊人物失联/被俘状态 [${rawOp.id}] ${nk}`);
          }
          continue;
        }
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
        if (floor > 0 && ((keepRec.updatedFloor || 0) > floor || (dropRec.updatedFloor || 0) > floor)) continue;
        if (rawOp.new_count) {
          if ('count' in keepRec) keepRec.count = String(rawOp.new_count).trim();
          else if ('strength' in keepRec) keepRec.strength = String(rawOp.new_count).trim();
        }
        if (tbl === 'equips_mil' || tbl === 'equips_civ') {
          keepRec.superTech = Boolean(keepRec.superTech || dropRec.superTech) || undefined;
          const sf = tbl === 'equips_mil' ? 'loadout' : 'spec';
          if (dropRec[sf] && typeof mergeEquipSpecPreservingTraits === 'function') {
            keepRec[sf] = keepRec[sf]
              ? mergeEquipSpecPreservingTraits(dropRec[sf], keepRec[sf], keepRec)
              : dropRec[sf];
          }
        }
        if (rawOp.new_detail) {
          const ndStr = String(rawOp.new_detail).trim();
          if (tbl === 'nodes' || 'status' in keepRec) keepRec.status = ndStr;
          else if ('loadout' in keepRec) {
            keepRec.loadout = typeof mergeEquipSpecPreservingTraits === 'function'
              ? mergeEquipSpecPreservingTraits(keepRec.loadout, ndStr, keepRec)
              : ndStr;
          } else if ('spec' in keepRec) {
            keepRec.spec = typeof mergeEquipSpecPreservingTraits === 'function'
              ? mergeEquipSpecPreservingTraits(keepRec.spec, ndStr, keepRec)
              : ndStr;
          } else if ('detail' in keepRec) {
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
        if (floor > 0 && (srec.updatedFloor || 0) > floor) continue;
        if (srec.stage === 'wip') {
          srec.stage = 'built';
          srec.pct = 100;
          let activeKey = sk;
          if (rawOp.new_site_name && isValidOwnedPhysicalSiteName(rawOp.new_site_name)) {
            const nextSn = cleanKey(rawOp.new_site_name);
            const nextSk = `${nextSn}::${srec.zoneName}`;
            if (nextSk === sk || !db.sites[nextSk]) {
              srec.siteName = nextSn;
              if (nextSk !== sk) {
                srec.key = nextSk;
                db.sites[nextSk] = srec;
                delete db.sites[sk];
                activeKey = nextSk;
              }
            }
          }
          if (rawOp.new_detail) {
            srec.baseSpec = String(rawOp.new_detail).trim();
            srec.liveNote = '';
            srec.detail = srec.baseSpec;
          } else {
            const strippedSpec = String(srec.detail || srec.liveNote || '').replace(/^\s*(?:进度\s*)?\d{1,3}%\s*[｜|—\-]?\s*/, '').trim();
            srec.baseSpec = srec.baseSpec || strippedSpec || srec.detail || srec.liveNote || '';
            srec.liveNote = '';
            srec.detail = srec.baseSpec;
          }
          srec.updatedFloor = Math.max(srec.updatedFloor || 0, floor);
          srec.updatedDate = stampDate() || srec.updatedDate || '';
          if (isValidOwnedPhysicalSiteName(db.sites[activeKey].siteName)) {
            registerOwnedSiteName(db, db.sites[activeKey].siteName, 'built');
          }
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
        if (floor > 0 && (targetRec.updatedFloor || 0) > floor) continue;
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
        if (floor > 0 && (civRec.updatedFloor || 0) > floor) continue;
        const nextModel = cleanKey(rawOp.new_name || civRec.model) || civRec.model;
        const qty = String(rawOp.count || civRec.count || '1').trim();
        if (rawOp.deduct_only && civRec.count) {
          const rem = formatDeductedCount(civRec.count, qty);
          if (rem === 0) {
            delete db.equips_civ[ck];
          } else if (rem !== null) {
            civRec.count = String(rem);
            civRec.updatedFloor = Math.max(civRec.updatedFloor || 0, floor);
            Object.defineProperty(civRec, '_partialReclass', {
              value: true,
              enumerable: false,
              writable: true,
              configurable: true
            });
          } else if (parseCountNum(civRec.count) !== null) continue;
        } else {
          delete db.equips_civ[ck];
        }
        const mKey = findExactEquipKey(db.equips_mil, nextModel) || nextModel;
        const prevM = db.equips_mil[mKey] || null;
        let nextCount = qty;
        if (prevM && parseCountNum(prevM.count) !== null && parseCountNum(qty) !== null) {
          const extractLeadUnit = (s) => ((String(s || '').match(/^\s*[\d,.]+\s*([^\s（(［\[+＋\d]*)/) || [])[1] || '').trim();
          const unit = extractLeadUnit(prevM.count) || extractLeadUnit(qty);
          nextCount = `${+(parseCountNum(prevM.count) + parseCountNum(qty)).toFixed(2)}${unit}`;
        }
        const inheritedStR = Boolean(prevM?.superTech || civRec.superTech || (EXPLICIT_SUPER_TECH_CAT_RE && EXPLICIT_SUPER_TECH_CAT_RE.test(String(rawOp.category || '').trim())));
        const rawReclassLoadout = String(rawOp.loadout || civRec.spec || '[民改军] 战术改装列装').trim();
        const nextLoadout = typeof mergeEquipSpecPreservingTraits === 'function'
          ? mergeEquipSpecPreservingTraits(prevM?.loadout || civRec.spec || '', rawReclassLoadout, { model: mKey, superTech: inheritedStR })
          : rawReclassLoadout;
        const nextLoc = String(rawOp.location || civRec.location || prevM?.location || '').trim();
        const safeReclassCat = (EXPLICIT_SUPER_TECH_CAT_RE && EXPLICIT_SUPER_TECH_CAT_RE.test(String(rawOp.category || '').trim())) ? '' : String(rawOp.category || '').trim();
        db.equips_mil[mKey] = {
          id: prevM?.id,
          model: mKey,
          category: normalizeMilEquipCategory(safeReclassCat, mKey, nextLoadout),
          count: nextCount,
          loadout: nextLoadout,
          location: nextLoc,
          originCiv: civRec.model || prevM?.originCiv || '',
          superTech: inheritedStR || undefined,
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
          nodes: ['vector', 'threat', 'assets', 'status', 'era'],
          tasks: ['title', 'category', 'owner', 'progress', 'status', 'schedule', 'detail']
        };
        const safeList = SAFE_FIELDS_BY_TABLE[hit.table] || [];
        const wasWipBeforeUpdate = hit.table === 'sites' && rec.stage === 'wip';
        const prevSiteDetailBeforeUpdate = hit.table === 'sites' ? (rec.detail || rec.liveNote || '') : '';
        let touched = false;
        let activeKey = hit.key;
        if (hit.table === 'sites') {
          const candSn = (typeof f.siteName === 'string' && f.siteName.trim() && !isUnchangedToken(f.siteName))
            ? cleanKey(f.siteName.trim())
            : rec.siteName;
          const candZn = (typeof f.zoneName === 'string' && f.zoneName.trim() && !isUnchangedToken(f.zoneName))
            ? cleanKey(f.zoneName.trim())
            : rec.zoneName;
          if (candSn && candZn && (candSn !== rec.siteName || candZn !== rec.zoneName)) {
            const nextSk = `${candSn}::${candZn}`;
            if (nextSk === activeKey || !db.sites[nextSk]) {
              rec.siteName = candSn;
              rec.zoneName = candZn;
              if (nextSk !== activeKey) {
                rec.key = nextSk;
                db.sites[nextSk] = rec;
                delete db.sites[activeKey];
                activeKey = nextSk;
              }
              touched = true;
            }
          }
        }
        for (const fk of safeList) {
          if (hit.table === 'sites' && (fk === 'siteName' || fk === 'zoneName')) continue;
          if (typeof f[fk] === 'string' && f[fk].trim() && !isUnchangedToken(f[fk])) {
            const val = f[fk].trim();
            if (fk === 'stage' && !/^(?:built|wip)$/.test(val)) continue;
            if (fk === 'era' && !/^(?:pre|post)$/.test(val)) continue;
            if (hit.table === 'tasks' && fk === 'status' && !/^(?:进行中|待决请示|返航推进|已完成)$/.test(val)) continue;
            if ((hit.table === 'equips_civ' || hit.table === 'equips_mil') && fk === 'category' && EXPLICIT_SUPER_TECH_CAT_RE && EXPLICIT_SUPER_TECH_CAT_RE.test(val)) {
              rec.superTech = true;
              touched = true;
              continue;
            }
            if ((hit.table === 'equips_civ' && fk === 'spec') || (hit.table === 'equips_mil' && fk === 'loadout')) {
              rec[fk] = typeof mergeEquipSpecPreservingTraits === 'function'
                ? mergeEquipSpecPreservingTraits(rec[fk], val, rec)
                : val;
              touched = true;
              continue;
            }
            rec[fk] = val;
            touched = true;
          }
        }
        if (hit.table === 'tasks' && touched) {
          if (typeof f.progress === 'string' && f.progress.trim()) {
            const pm = f.progress.match(/(?<!\d)(100|[1-9]?\d)(?:\.\d+)?\s*%/);
            if (pm) rec.pct = Math.min(100, Math.max(0, Math.round(Number(pm[1]))));
          }
          if (rec.status === '已完成' || rec.pct === 100) {
            rec.status = '已完成';
            rec.pct = 100;
            if (!rec.progress || !/100%|已结项/.test(rec.progress)) rec.progress = '100%·已结项';
            rec.completedDate = rec.completedDate || stampDate();
          }
        }
        if (hit.table === 'npcs' && typeof f.archived === 'boolean') {
          const permUpdBlob = `${f.status || ''} ${f.note || ''} ${rec.status || ''} ${rec.note || ''}`;
          const isPermExitUpd = DECEASED_AUDIT_RE.test(permUpdBlob) || /(?:尸变|处决|击毙|叛逃|背叛|决裂|驱逐|流放|永别|永久退场|彻底断联)/.test(permUpdBlob);
          if (!f.archived || isPermExitUpd || (extractRelationNum(rec.score) < 60 && !hasNsfwContent(rec.nsfw))) {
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
        if (hit.table === 'npcs' && touched) {
          stripIneligibleNpcUnsetTitle(rec, db);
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
          if (wasWipBeforeUpdate && rec.stage === 'built') {
            const stripPct = s => String(s || '').replace(/^\s*(?:进度\s*)?\d{1,3}%\s*[｜|—\-]?\s*/, '').trim();
            const explicitBs = (typeof f.baseSpec === 'string' && f.baseSpec.trim() && !isUnchangedToken(f.baseSpec)) ? f.baseSpec.trim() : '';
            const explicitDet = (typeof f.detail === 'string' && f.detail.trim() && !isUnchangedToken(f.detail)) ? f.detail.trim() : '';
            const explicitLn = (typeof f.liveNote === 'string' && f.liveNote.trim() && !isUnchangedToken(f.liveNote)) ? f.liveNote.trim() : '';
            rec.baseSpec = explicitBs || rec.baseSpec || stripPct(explicitDet || prevSiteDetailBeforeUpdate || rec.detail || rec.liveNote) || prevSiteDetailBeforeUpdate;
            rec.liveNote = explicitLn ? stripPct(explicitLn) : '';
            rec.detail = composeSiteDetail(rec.baseSpec, rec.liveNote);
            if (isValidOwnedPhysicalSiteName(rec.siteName)) {
              registerOwnedSiteName(db, rec.siteName, 'built');
            }
          } else if (typeof f.baseSpec === 'string' || typeof f.liveNote === 'string') {
            rec.detail = rec.stage === 'built' ? composeSiteDetail(rec.baseSpec, rec.liveNote) : (rec.liveNote || rec.detail || '');
          } else if (typeof f.detail === 'string' && f.detail.trim()) {
            if (rec.stage === 'built') {
              rec.baseSpec = rec.detail;
              rec.liveNote = '';
            } else {
              rec.liveNote = rec.detail;
            }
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
    const resolvePrimaryBuiltSiteName = (zoneHint = '', detailHint = '') => {
      const builtSites = Object.values(db.sites || {}).filter(s => s && s.stage === 'built' && isValidOwnedPhysicalSiteName(s.siteName));
      if (!builtSites.length) return '';
      const anchors = detectStrategicAnchorSettlements(db).filter(a => a && a.stage === 'built');
      const hintBlob = `${zoneHint || ''} ${detailHint || ''}`;
      if (anchors.length) {
        const matchedAnchor = anchors.find(a => a.stem && a.stem.length >= 2 && hintBlob.includes(a.stem));
        const targetAnchor = matchedAnchor || anchors[0];
        const matchingSite = builtSites.find(s => s.siteName === targetAnchor.label || (targetAnchor.stem && s.siteName.includes(targetAnchor.stem)));
        if (matchingSite) return matchingSite.siteName;
      }
      const matchedBuilt = builtSites.find(s => {
        const st = extractCanonicalSettlementStem(s.siteName) || s.siteName;
        return st && st.length >= 2 && hintBlob.includes(st);
      });
      return (matchedBuilt || builtSites[0]).siteName;
    };
    for (const [sk, srec] of Object.entries(db.sites || {})) {
      if (!srec || srec.stage !== 'wip') continue;
      if (NON_SETTLEMENT_WIP_TOPIC_RE.test(srec.zoneName || '')) continue;
      const hasExplicitSub100Pct = typeof srec.pct === 'number' && srec.pct < 100;
      const hitFullCompletionText = !hasExplicitSub100Pct && /(?:^\s*100%\s*(?:[｜|]|$)|(?:总?进度|施工|工程|整体)\s*(?:已达|达|至|完成)?\s*100%|已全面竣工|正式竣工交付|全部完工入住)/.test(srec.detail || '');
      if ((typeof srec.pct === 'number' && srec.pct >= 100) || hitFullCompletionText) {
        srec.stage = 'built';
        srec.pct = 100;
        if (srec.siteName === '进行中工程与行动队列') {
          const resolvedSite = resolvePrimaryBuiltSiteName(srec.zoneName, srec.detail);
          if (resolvedSite) {
            const nextSk = `${resolvedSite}::${srec.zoneName}`;
            if (nextSk === sk || !db.sites[nextSk]) {
              srec.siteName = resolvedSite;
              if (nextSk !== sk) {
                srec.key = nextSk;
                db.sites[nextSk] = srec;
                delete db.sites[sk];
              }
            }
          }
        }
        const stripLeadingPct = (str) => String(str || '').replace(/^\s*(?:进度\s*)?\d{1,3}%\s*[｜|—\-]?\s*/, '').trim();
        srec.baseSpec = srec.baseSpec || stripLeadingPct(srec.detail || srec.liveNote || '') || srec.detail || srec.liveNote || '';
        if (srec.liveNote) {
          const cleanedLn = stripLeadingPct(srec.liveNote);
          srec.liveNote = (!cleanedLn || cleanedLn === srec.baseSpec || /\b\d{1,3}%/.test(srec.liveNote)) ? '' : cleanedLn;
        }
        srec.detail = composeSiteDetail(srec.baseSpec, srec.liveNote);
        if (isValidOwnedPhysicalSiteName(srec.siteName)) {
          registerOwnedSiteName(db, srec.siteName, 'built');
        }
        autoFixed++;
      }
    }

    // 1B. >180-Day Seasonal Deadline Staleness Settlement:
    //     Auto-settle active ('进行中') tasks carrying an explicit YYYY.MM.DD / YYYY年M月D日 / YYYY-MM-DD deadline
    //     whose parsed UTC date is strictly >180 days before db.currentUtc AND untouched for >=40 floors.
    if (typeof db.currentUtc === 'number' && !isNaN(db.currentUtc) && db.tasks && typeof db.tasks === 'object') {
      const EXPLICIT_CAL_DEADLINE_RE = /(20\d{2})\s*[.年/\-]\s*(\d{1,2})\s*[.月/\-]\s*(\d{1,2})(?:日|号)?(?!\d)/g;
      const curFl = db.lastFloor ?? 0;
      for (const task of Object.values(db.tasks)) {
        if (!task || (task.status || '进行中') !== '进行中') continue;
        const taskFl = task.updatedFloor ?? task.lastFloor ?? 0;
        if ((curFl - taskFl) < 40) continue;
        const deadlineHay = `${task.schedule || ''} ${task.window || ''} ${task.title || ''}`;
        let maxDeadlineUtc = null;
        let dm;
        EXPLICIT_CAL_DEADLINE_RE.lastIndex = 0;
        while ((dm = EXPLICIT_CAL_DEADLINE_RE.exec(deadlineHay)) !== null) {
          const y = Number(dm[1]), m = Number(dm[2]), d = Number(dm[3]);
          const maxDay = (m >= 1 && m <= 12) ? new Date(Date.UTC(y, m, 0)).getUTCDate() : 0;
          if (m >= 1 && m <= 12 && d >= 1 && d <= maxDay) {
            const u = Date.UTC(y, m - 1, d);
            if (maxDeadlineUtc === null || u > maxDeadlineUtc) maxDeadlineUtc = u;
          }
        }
        if (maxDeadlineUtc !== null && (db.currentUtc - maxDeadlineUtc) > 180 * 86400000) {
          task.status = '已完成';
          task.pct = 100;
          task.progress = '100%·已结项';
          task.completedDate = task.completedDate || db.currentDate || task.updatedDate || '';
          if (typeof task.detail === 'string' && task.detail) {
            const cleanedClauses = task.detail
              .replace(/(?<!\d)[1-9]?\d(?:\.\d+)?\s*%/g, '100%')
              .split(/([；;｜|]+)/)
              .map(seg => {
                if (/^[；;｜|]+$/.test(seg)) return seg;
                if (!/100%|已到岗|已完成|已结项|已竣工/.test(seg) && /(?:在途|推进中|进行中|施工中|铺设中)/.test(seg)) {
                  return `${seg}(已结项)`;
                }
                return seg;
              })
              .join('');
            task.detail = /(?:已结项|已完成)/.test(cleanedClauses) ? cleanedClauses : `${cleanedClauses}（跨季逾期自动结项）`;
          }
          autoFixed++;
        }
      }
    }

    // 2. Auto-clean expired relative time words ("明早/明晚/明日/今晨/昨日/本周/下周") on older floors once db.currentUtc advances!
    const REL_TIME_WORD_RE = /(?:明早|明晨|明午|明晚|明夜|明日|明天|后天|大后天|今早|今晨|今午|今晚|今夜|今日|今天|昨日|昨天|昨晚|昨夜|本周|下周)/;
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
      if (Array.isArray(db.recent_undercurrents)) {
        for (const u of db.recent_undercurrents) {
          if (!u || !u.date || typeof u.text !== 'string' || u.date === db.currentDate) continue;
          if (REL_TIME_WORD_RE.test(u.text)) {
            const converted = convertRelativeTimeWordsUsingAnchor(u.text, u.date, db.currentUtc);
            if (converted !== u.text) {
              u.text = converted;
              autoFixed++;
            }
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
        /(?:每日打卡系统|每日签到系统)（[^）]*(?:已完成|已打卡|已自动完成|批结|额度已用)/.test(t) ||
        /(?:打卡|签到|日常契机|概率池|商城兑换|里程碑奖励|系统结算|返利到账)[^。\n]{0,65}(?:滑入|存入|入库|落进|落入|发放至|解锁)[^。\n]{0,32}(?:储物空间|随身空间|无边虚空|待领槽|系统背包|随身)/.test(t);
      const isProtagonistUnconscious = /(?:昏迷不醒|失去意识|深度昏迷|重度休克)/.test(t);
      if (!isProtagonistUnconscious && ((db._hasDailyCheckIn && crossedDays >= 1) || proseSettledSystem)) {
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
    // O2: Extract unique convoy/team designators so separate convoy allocations (e.g. 天枢 vs 天璇配属批) are NEVER flagged as duplicate candidates
    const uniqueTeamCallsigns = (() => {
      const freq = new Map();
      const splitRe = /(?:跨陆|全地形|远征|合成|装甲|机械化|陆域|海上|航空|防务|特遣|先遣|侦察|护航|车队|编队|舰队|分队|支队)/;
      for (const tm of [...Object.values(db.teams_mil || {}), ...Object.values(db.teams_civ || {})]) {
        const nm = String(tm?.name || '').trim();
        if (!nm) continue;
        const idx = nm.search(splitRe);
        if (idx >= 2 && idx <= 6) {
          const stem = nm.slice(0, idx).replace(/[·•\s]+$/, '');
          if (stem.length >= 2) freq.set(stem, (freq.get(stem) || 0) + 1);
        }
      }
      return [...freq.entries()].filter(([, cnt]) => cnt === 1).map(([st]) => st);
    })();
    const extractEquipAllocationOwners = (eq) => {
      const hay = `${eq?.model || ''} ${eq?.location || ''}`;
      const hits = new Set();
      for (const cs of uniqueTeamCallsigns) {
        if (hay.includes(cs)) hits.add(cs);
      }
      for (const m of hay.matchAll(/[（(]([\u4e00-\u9fa5]{2,5})配属批?[）)]/g)) {
        hits.add(m[1]);
      }
      return hits;
    };
    const PORTABLE_MODALITY_RE = /(显微镜|粗糙度|激光轮廓|轮廓测量|三维(?:光学)?(?:蓝光)?扫描|全站仪|测距仪|万用表|示波器|热像|热成像|探伤|测厚|血细胞|水准仪|内窥镜)/g;
    const isEquipPairBlocked = (a, b) => {
      const mA = String(a.model || ''), mB = String(b.model || ''), pA = stripP(mA), pB = stripP(mB);
      // Block cross-convoy allocations (e.g. 天枢 vs 天璇配属批) from duplicate candidates
      const ownA = extractEquipAllocationOwners(a);
      const ownB = extractEquipAllocationOwners(b);
      if (ownA.size > 0 && ownB.size > 0) {
        const anyOverlap = [...ownA].some(x => ownB.has(x));
        if (!anyOverlap) return true;
      }
      // Block distinct measurement modalities on portable instruments (e.g. 全站仪 vs 测距仪, 轮廓仪 vs 蓝光扫描仪)
      const modA = [...new Set((mA.match(PORTABLE_MODALITY_RE) || []).map(x => x.startsWith('三维') ? '三维扫描' : (x.includes('轮廓') ? '轮廓' : (x.startsWith('热') ? '热像' : x))))];
      const modB = [...new Set((mB.match(PORTABLE_MODALITY_RE) || []).map(x => x.startsWith('三维') ? '三维扫描' : (x.includes('轮廓') ? '轮廓' : (x.startsWith('热') ? '热像' : x))))];
      if (modA.length > 0 && modB.length > 0 && !modA.some(x => modB.includes(x))) return true;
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
      const sA = sanitizeEquipSig(extractModelSignature(mA)), sB = sanitizeEquipSig(extractModelSignature(mB));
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
          const sigA = sanitizeEquipSig(extractModelSignature(a.model)), sigB = sanitizeEquipSig(extractModelSignature(b.model));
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
      lines.push(`[六、equips_mil 军用设备全表 (共${eMil.length}项·零截断·标[✦超时代]项须保真四维规格勿与常规型号误并)]`);
      eMil.forEach(e => {
        const isSt = typeof isSuperTechEquip === 'function' && isSuperTechEquip(e);
        const idBit = (typeof isSyntheticId === 'function' && isSyntheticId(e)) ? '' : `[${e.id}] `;
        lines.push(`  ${idBit}${isSt ? '[✦超时代]' : ''}${e.model} × ${e.count || '1'} | 类别:${e.category || '-'} | 挂载:${(e.loadout || '-').slice(0, isSt ? 260 : 140)} | 归属:${e.location || '-'}`);
      });
    }
    const eCiv = Object.values(db.equips_civ);
    if (eCiv.length) {
      lines.push(`[七、equips_civ 民用设备全表 (共${eCiv.length}项·零截断·标[✦超时代]项须保真四维规格勿与常规型号误并)]`);
      let foldedInstCount = 0;
      eCiv.forEach(e => {
        if (typeof isFoldablePortableInstrumentEquip === 'function' && isFoldablePortableInstrumentEquip(e, db)) {
          foldedInstCount++;
          return;
        }
        const isSt = typeof isSuperTechEquip === 'function' && isSuperTechEquip(e);
        const idBit = (typeof isSyntheticId === 'function' && isSyntheticId(e)) ? '' : `[${e.id}] `;
        const specCap = /^随身空间·|^无限储物空间·/.test(e.model || '') ? 300 : (isSt ? 260 : 140);
        lines.push(`  ${idBit}${isSt ? '[✦超时代]' : ''}${e.model} × ${e.count || '1'} | 类别:${e.category || '-'} | 规格:${(e.spec || '-').slice(0, specCap)} | 位置:${e.location || '-'}`);
      });
      if (foldedInstCount > 0) {
        lines.push(`  - [随身空间已折叠便携测量/检测表具共 ${foldedInstCount} 项，免逐条复检]`);
      }
    }

    const wipSites = Object.values(db.sites).filter(s => s.stage === 'wip');
    if (wipSites.length) {
      lines.push(`[八A、sites 进行中工程WIP (共${wipSites.length}项)]`);
      wipSites.forEach(s => {
        const idBit = (typeof isSyntheticId === 'function' && isSyntheticId(s)) ? '' : `[${s.id}] `;
        lines.push(`  ${idBit}${s.siteName}::${s.zoneName} | 进度:${s.pct ?? '?'}%${s.targetWindow ? ' | 节点:' + s.targetWindow : ''} | 详情:${(s.detail || '').slice(0, 140)}`);
      });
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
    const allTasks = Object.values(db.tasks || {});
    if (allTasks.length) {
      lines.push(`[十一、tasks 全局任务追踪表 (共${allTasks.length}项)]`);
      allTasks.forEach(t => lines.push(`  [${t.id}] 状态:${t.status || '进行中'} | 类别:${t.category || '-'} | ${t.title || '-'} | 负责:${t.owner || '-'} | 进度:${t.progress || '-'} | 排期:${t.schedule || '-'} | 实况:${(t.detail || '-').slice(0, 120)}`));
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
      '    {"op":"MERGE_DUPLICATE","table":"equips_mil|equips_civ|teams_mil|teams_civ|sites|nodes|tasks","keep_id":"ID","drop_id":"ID","match_keep_name":"可选校验名","match_drop_name":"可选校验名","new_name":"可选","new_count":"可选","new_detail":"可选"},',
      '    {"op":"MERGE_NPC_ALIAS","keep_id":"Pxx","drop_id":"Pyy","match_keep_name":"可选校验名","match_drop_name":"可选校验名","new_role":"可选","new_org":"可选"},',
      '    {"op":"ARCHIVE_NPC","id":"Pxx","match_name":"可选校验名","reason":"阵亡/永久退场原因"},',
      '    {"op":"PROMOTE_WIP","id":"Sxx","match_name":"可选校验名","new_site_name":"可选归属据点名","new_detail":"落成实景描述"},',
      '    {"op":"RECLASS_TO_MIL","id":"ECxx","match_name":"可选校验名","deduct_only":false,"new_name":"军用型号","count":"数量","category":"战术与军改航空器|武装与军用舰艇|陆铁装甲与特种战车|重火器与防空雷达|单兵军火与战术装备","loadout":"改装参数","location":"归属"},',
      '    {"op":"REMOVE","table":"equips_mil|equips_civ|teams_mil|teams_civ|sites|nodes|tasks","id":"ID","match_name":"可选校验名","reason":"原因"},',
      '    {"op":"UPDATE","table":"npcs|equips_mil|equips_civ|teams_mil|teams_civ|sites|nodes|tasks","id":"ID","match_name":"可选校验名","fields":{"name":"可选更名(非npc/site)","location":"...","count":"...","category":"...","leader":"...","commander":"...","owner":"仅task负责人","progress":"仅task进度如85%","schedule":"仅task排期","detail":"仅task/site实况","tier":"...","archived":false,"voice":"仅npc语态","note":"仅npc近况","spec":"...","loadout":"...","gear":"...","duty":"...","pct":88,"liveNote":"仅site实况","baseSpec":"仅site底账","status":"...","vector":"@聚集点·[海路] ..."}},',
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
    const sanitizeBanner = (rawBanner) => {
      if (typeof rawBanner !== 'string') return null;
      let b = rawBanner
        .replace(/[\r\n]+/g, ' ')
        .replace(/<(?:script|iframe|object|embed|style|link|meta)\b[\s\S]*?<\/(?:script|iframe|object|embed|style|link|meta)>/gi, '')
        .replace(/<\/?(?:script|iframe|object|embed|style|link|meta|img|svg)\b[^>]*>/gi, '')
        .replace(/\s+on[a-z0-9_]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/javascript\s*:/gi, '')
        .trim();
      if (!b) return null;
      if (!/^<div\s+class="apoc-sys"><b>【系统通告】<\/b>[\s\S]+<\/div>$/i.test(b)) {
        if (!b.startsWith('<div')) {
          b = `<div class="apoc-sys"><b>【系统通告】</b>${b.replace(/^<b>【系统通告】<\/b>/, '')}</div>`;
        } else if (!/^<div\s+class="apoc-sys">/i.test(b) || !/<\/div>$/i.test(b)) {
          return null;
        }
      }
      return b;
    };
    const banner = sanitizeBanner(parsed.missing_sys_banner);
    return {
      status: parsed.status === 'patched' ? 'patched' : 'clean',
      summary: typeof parsed.summary === 'string' ? parsed.summary.trim().slice(0, 80) : '账本复检完成',
      missing_sys_banner: banner || null,
      ops: Array.isArray(parsed.ops) ? parsed.ops : []
    };
  }

  function injectMissingSysBannerIntoMes(mesText, bannerHtml) {
    const s = String(mesText || '');
    const b = String(bannerHtml || '')
      .replace(/[\r\n]+/g, ' ')
      .replace(/<(?:script|iframe|object|embed|style|link|meta)\b[\s\S]*?<\/(?:script|iframe|object|embed|style|link|meta)>/gi, '')
      .replace(/<\/?(?:script|iframe|object|embed|style|link|meta|img|svg)\b[^>]*>/gi, '')
      .replace(/\s+on[a-z0-9_]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript\s*:/gi, '')
      .trim();
    if (!s || !b || /<div\b[^>]*class="(?:custom-)?apoc-sys"/i.test(stripApocCotBlocks(s))) return null;

    // Locate check-in paragraph in prose (before ---)
    const hrMatch = s.match(/\n---\s*\n/);
    const proseEnd = hrMatch ? hrMatch.index : s.length;
    const headPart = s.slice(0, proseEnd);
    const tailPart = s.slice(proseEnd);

    // Locate closing </details> of apoc-cot specifically without crossing into later <details> panels!
    const cotClosedMatch = headPart.match(/^\s*(?:<details\b[^>]*\b(?:custom-)?apoc-cot\b[^>]*>(?:(?!<details\b)[\s\S])*?<\/details>\s*)+/i);
    const cotUnclosedFenceMatch = !cotClosedMatch
      ? headPart.match(/^\s*<details\b[^>]*\b(?:custom-)?apoc-cot\b[^>]*>(?:(?!<details\b)[\s\S])*?```Checking[\s\S]*?```\s*/i)
      : null;
    const proseStart = cotClosedMatch
      ? cotClosedMatch[0].length
      : (cotUnclosedFenceMatch ? cotUnclosedFenceMatch[0].length : 0);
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

  function normalizeExistingTeamTable(mapObj, isMil, dbRef = null) {
    if (!mapObj || typeof mapObj !== 'object') return;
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
        upsertTeam(mapObj, cleanN, rec, isMil, dbRef);
      }
    }
  }

  function finalizeDbAfterScan(db) {
    const latestFl = db.lastFloor || 0;

    // 0. Fill missing NPC heritage via phonology fallback & strip ineligible (未定名分) tags across all NPCs
    for (const n of Object.values(db.npcs || {})) {
      if (!n) continue;
      if (!n.heritage) {
        n.heritage = inferFallbackHeritageByName(n.name, `${n.look || ''} ${n.role || ''} ${n.org || ''} ${n.location || ''}`);
      }
      stripIneligibleNpcUnsetTitle(n, db);
    }

    // 1. Reclassify unambiguous military/tactical items left in equips_civ & deduplicate equipment tables
    for (const [ck, ceq] of Object.entries(db.equips_civ)) {
      if (!PURE_CIV_IND_RE.test(ck) && UNAMBIGUOUS_MIL_TACTICAL_RE.test(ck)) {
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
    // Cross-remove civilian item ONLY if the hull/platform itself (not a sub-weapon turret or generic standard prefix match) was promoted into equips_mil
    const NON_MIL_HULL_FACILITY_RE = /(?:实验室|生物安全|潜污泵|水泵|反应堆|聚变|母机|机床|铣床|车床|冷库|温室|手术台|呼吸机|监护仪|显微镜|分析仪|测试仪|天平|滴定仪|色谱|光谱|培养箱|灭菌)/;
    const stripGenericStdTokens = (str) => String(str || '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/\b(?:BSL-[1-4]|P-[0-4][αβ]?|IP\d{2}[A-Z]?|NIJ-[A-Z0-9]+|ISO-?\d+|DOT-?\d+|JP-[458]|JET-A1?|NATO|STANAG|MIL-STD|CAT-[5678][AE]?|USB-[A-Z0-9]*)\b/gi, '')
      .replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '')
      .toUpperCase();
    for (const ck of Object.keys(db.equips_civ)) {
      if (PURE_CIV_IND_RE.test(ck) || NON_MIL_HULL_FACILITY_RE.test(ck)) continue;
      const simM = findSimilarKey(db.equips_mil, ck, true);
      if (!simM || !db.equips_mil[simM]) continue;
      const isSubWeapon = /(?:舰炮|机炮|遥控.*站|武器站|炮塔|导弹架|火箭巢|舱门机枪|托盘|吊舱|挂架)/.test(simM);
      if (isSubWeapon || (ck.includes('消音') !== simM.includes('消音'))) continue;
      const milRec = db.equips_mil[simM];
      const explicitOriginHit = milRec.originCiv && milRec.originCiv === ck;
      const sigC = sanitizeEquipSig(extractModelSignature(ck));
      const sigM = sanitizeEquipSig(extractModelSignature(simM));
      if (sigC && sigM && sigC !== sigM) continue;
      const sameNonGenericSig = Boolean(sigC && sigM && sigC === sigM);
      const coreC = stripGenericStdTokens(ck), coreM = stripGenericStdTokens(simM);
      const [cSh, cLg] = coreC.length <= coreM.length ? [coreC, coreM] : [coreM, coreC];
      const sameHullCore = cSh.length >= 4 && (cLg.includes(cSh) || charBagContainment(cSh, cLg) >= 0.82);
      const civRec = db.equips_civ[ck];
      // Preserve remaining civilian stock after a partial RECLASS (e.g. 3 civilian SUVs -> 1 armed patrol SUV, 2 remaining civilian SUVs)
      if (civRec && civRec._partialReclass) continue;
      const civCntNum = parseCountNum(civRec?.count);
      const milCntNum = parseCountNum(milRec?.count);
      const hasSplitFleetRemaining = Boolean(
        explicitOriginHit &&
        civCntNum !== null && civCntNum > 0 &&
        milCntNum !== null && civCntNum !== milCntNum &&
        (civRec?.updatedFloor || 0) >= (milRec?.updatedFloor || 0)
      );
      if (hasSplitFleetRemaining) continue;
      const isExactStorageIssuedToMil = Boolean(
        civRec &&
        coreC.length >= 6 &&
        coreC === coreM &&
        /(?:无限储物空间|随身.*空间|时间静止|未部署|待配发)/.test(civRec.location || '') &&
        milRec.location && !/(?:无限储物空间|随身.*空间|时间静止|未部署|待配发)/.test(milRec.location) &&
        (milRec.updatedFloor || 0) >= (civRec.updatedFloor || 0) &&
        civCntNum !== null &&
        civCntNum === milCntNum
      );
      const countsCompatibleForFullUpgrade = civCntNum === null || milCntNum === null || civCntNum === milCntNum;
      const hasMilHullIdentity = explicitOriginHit || isExactStorageIssuedToMil || (
        (sameNonGenericSig || sameHullCore) &&
        (/民改军/.test(milRec.loadout || '') || (
          countsCompatibleForFullUpgrade &&
          (milRec.updatedFloor || 0) >= (civRec.updatedFloor || 0) &&
          (!MIL_EQUIP_HINT_RE || MIL_EQUIP_HINT_RE.test(`${simM} ${milRec.loadout || ''}`))
        ))
      );
      if (hasMilHullIdentity) {
        if (!milRec.originCiv) milRec.originCiv = ck;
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
    const grabBagBucketKeySet = new Set([grabBagBuckets.ind.key, grabBagBuckets.med.key, grabBagBuckets.sur.key]);
    const grabBagKeysByBucket = { ind: [], med: [], sur: [] };
    for (const [ek, eq] of Object.entries(db.equips_civ)) {
      if (grabBagBucketKeySet.has(ek)) continue;
      const loc = String(eq.location || '');
      const cnt = String(eq.count || '');
      if (!/(?:无限储物空间|随身空间|未部署)/.test(loc)) continue;
      if (typeof isSuperTechEquip === 'function' && isSuperTechEquip(eq)) continue;
      if (/(?:冷核聚变|冷聚变|方舟|超算|工作站|五轴|重力|反应堆|战甲|飞机|直升机|游艇|船|路虎|卡车|机车|无人机)/.test(ek)) continue;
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
      const b = grabBagBuckets[bType];
      const existingBucket = db.equips_civ[b.key];
      if (existingBucket ? keys.length < 1 : keys.length < 2) continue; // Only consolidate when 2+ fragmented grab-bags exist (or merging into an already-created bucket)
      let firstMovedId = '';
      for (const k of keys) {
        if (!firstMovedId && db.equips_civ[k]?.id) firstMovedId = db.equips_civ[k].id;
        delete db.equips_civ[k];
      }
      const prevSpecBody = existingBucket?.spec
        ? String(existingBucket.spec).replace(/^空间静止保鲜收纳（支持检索任意单品）：\s*/, '').trim()
        : '';
      const prevItems = prevSpecBody ? prevSpecBody.split(/\s*；\s*/).filter(Boolean) : [];
      const mergedItems = [...prevItems];
      for (const it of b.items) {
        if (it && !mergedItems.includes(it)) mergedItems.push(it);
      }
      const prevBatchNum = existingBucket ? (parseCountNum(existingBucket.count) || prevItems.length) : 0;
      const totalBatches = existingBucket ? Math.max(mergedItems.length, prevBatchNum + keys.length) : keys.length;
      db.equips_civ[b.key] = {
        id: existingBucket?.id || undefined,
        _synthetic: existingBucket ? Boolean(existingBucket._synthetic) : true,
        model: b.key,
        category: existingBucket?.category || b.cat,
        count: `${totalBatches}批合编`,
        spec: `空间静止保鲜收纳（支持检索任意单品）：${mergedItems.join('；')}`,
        location: existingBucket?.location || '无限储物空间(未部署·随取随用)',
        updatedFloor: Math.max(existingBucket?.updatedFloor || 0, b.maxFl),
        updatedDate: b.maxDate || existingBucket?.updatedDate || ''
      };
      assignEntityId(db, 'equips_civ', db.equips_civ[b.key]);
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

    // 1F. Universal Batch-Outbound Storage Singleton Cleanup:
    //     When a deployed batch record (e.g. "增补批(急救呼吸机/五分类血细胞仪/...)") lists sub-instruments deployed on a later floor,
    //     retire earlier _bornInStorage singletons still marked in storage so items aren't double-counted.
    {
      const STORAGE_RE = /(?:无限储物空间|随身.*空间|时间静止)/;
      const cleanInstCore = (s) => String(s || '')
        .replace(/^(?:德国|瑞士|美国|日本|英国|法国|瑞典|丹麦|挪威|临床|船用|工业级?|商用级?|便携式?|手持式?|全自动|高精度|高频|多参数)+/g, '')
        .replace(/[A-Za-z0-9()（）·\-\s]/g, '')
        .replace(/(?:分析仪|检测仪|测试仪|测量仪|扫描仪|测厚仪|水准仪|内窥镜|监护仪|超声仪|呼吸机|手术台组|套装|套组|套件|整机)+$/g, '')
        .trim();
      const batchEntries = Object.values(db.equips_civ || {}).filter(e =>
        e && !STORAGE_RE.test(e.location || '') && /(?:增补批|配发批|调拨批)[（(]([^）)]+)[）)]/.test(e.model || '')
      );
      if (batchEntries.length) {
        for (const batch of batchEntries) {
          const pm = String(batch.model || '').match(/(?:增补批|配发批|调拨批)[（(]([^）)]+)[）)]/);
          if (!pm) continue;
          const subTokens = pm[1].split(/[/／、，,+＋与及]/).map(t => cleanInstCore(t)).filter(t => t.length >= 3);
          if (!subTokens.length) continue;
          for (const [ek, single] of Object.entries(db.equips_civ)) {
            if (!single || single === batch || !single._bornInStorage) continue;
            if ((single.updatedFloor || 0) >= (batch.updatedFloor || 0)) continue;
            if (!STORAGE_RE.test(single.location || '')) continue;
            const sCore = cleanInstCore(single.model || ek);
            if (sCore.length < 3) continue;
            if (subTokens.some(tok => sCore === tok || (tok.length >= 4 && sCore.includes(tok)) || (sCore.length >= 4 && tok.includes(sCore)))) {
              delete db.equips_civ[ek];
            }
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

    normalizeExistingTeamTable(db.teams_civ, false, db);
    normalizeExistingTeamTable(db.teams_mil, true, db);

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
        // Case B: Formal Ministry/Department upgrade led by the exact same primary leader (requires shared domain, unless retiring a temporary advisor/prep group)
        const tIsTempPrepOrAdvisor = /(?:顾问团|筹备组|筹建组|过渡组|先期组|先遣组)$/.test(tk);
        if (tIsPreGroup && oIsFormalDept && tLead && tLead === oLead && (sharedDom || (tIsTempPrepOrAdvisor && flGap >= 15))) {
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
        // Case D: Duplicate domain team with identical primary leader, identical headcount, & non-conflicting location separated by >= 4 floors
        const nCntA = parseCountNum(team.count), nCntB = parseCountNum(other.count);
        if (tLead && tLead === oLead && nCntA !== null && nCntA === nCntB && sharedDom && flGap >= 4) {
          const extractTeamLocHub = (locStr) => {
            const rawLoc = String(locStr || '').replace(/[（(][^）)]*[）)]/g, '').trim();
            if (!rawLoc || /^(?:在途|待命|筹建|隔离|外派|未部署|待定)/.test(rawLoc)) return '';
            const segs = rawLoc.split(/[·/／与及和、，,\s]+/).map(s => s.trim()).filter(Boolean);
            const nonAdmin = segs.filter(s => !/^(?:加拿大|美国|中国|日本|德国|英国|法国|瑞士|[A-Za-z]{2,4}省|[\u4e00-\u9fa5]{2,5}(?:省|州))$/.test(s));
            const head = nonAdmin[0] || segs[0] || '';
            return extractCanonicalSettlementStem(head) || stripOwnedLandmarkSuffix(head) || head;
          };
          const locHubA = extractTeamLocHub(team.location);
          const locHubB = extractTeamLocHub(other.location);
          const nonConflictingLoc = !locHubA || !locHubB ||
            locHubA === locHubB ||
            locHubA.includes(locHubB) ||
            locHubB.includes(locHubA) ||
            String(other.location || '').includes(locHubA) ||
            String(team.location || '').includes(locHubB);
          const nameBaseConflict = ownedStems.some(st => st.length >= 2 && tk.includes(st) && !ok.includes(st)) &&
            ownedStems.some(st => st.length >= 2 && ok.includes(st) && !tk.includes(st));
          if (nonConflictingLoc && !nameBaseConflict) {
            delete db.teams_civ[tk];
            break;
          }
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
        const isConvertedResident = /(?:常驻|长期驻|入编|正式入驻)/.test(`${team.state || ''} ${team.duty || ''}`) && !/按单/.test(team.state || '');
        if (!isConvertedResident) {
          team.state = '灾前外聘已封存';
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
        // Early 4~28 person core cadre / instructor group absorbed into formal battalion/wing/fleet/militia dept (operational combat detachments require sharedDom)
        const mIsTempCadreGroup = /(?:核心组|教官组|统筹总控组|筹备组|先遣组)$/.test(mk);
        if (mIsPreGroup && oIsFormal && mLead && (mLead === oLead || oBlob.includes(mLead)) && (sharedDom || (mIsTempCadreGroup && flGap >= 40))) {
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
        // Skip panel WIP echoes already tracked in explicit db.tasks (active OR completed — prevents S9001 resurrection of finished expeditions!)
        if (typeof findExistingTaskKey === 'function') {
          const cleanPanelTitle = String(it.title || '').replace(/^\[?[A-Z]{1,2}\d+\]?\s*/, '').trim();
          const tailPanelTitle = cleanPanelTitle.includes('::') ? cleanPanelTitle.split('::').pop().trim() : cleanPanelTitle;
          if (findExistingTaskKey(db, cleanPanelTitle) || (tailPanelTitle !== cleanPanelTitle && findExistingTaskKey(db, tailPanelTitle))) {
            continue;
          }
        }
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
        const prevSeqS = db._idSeq && typeof db._idSeq.S === 'number' ? db._idSeq.S : 0;
        const prevSiteKeys = new Set(Object.keys(db.sites || {}));
        upsertSiteRecord(db, '进行中工程与行动队列', it.title, 'wip', wipDetailText, pFl, false);
        for (const skNew of Object.keys(db.sites || {})) {
          if (!prevSiteKeys.has(skNew) && db.sites[skNew]) {
            db.sites[skNew]._synthetic = true;
            db.sites[skNew].id = undefined;
            if (db._idSeq) db._idSeq.S = prevSeqS;
            assignEntityId(db, 'sites', db.sites[skNew]);
          }
        }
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

    let cachedPreAnchors = null;
    const dDayM = String(db.currentDDay || '').match(/^D\+(-?\d+)$/i);
    const effectiveDayOffset = (typeof db.currentDayOffset === 'number' && !isNaN(db.currentDayOffset))
      ? db.currentDayOffset
      : (dDayM ? Number(dDayM[1]) : (
          (typeof deps.D0_UTC_MS === 'number' && typeof db.currentUtc === 'number' && !isNaN(db.currentUtc))
            ? Math.round((db.currentUtc - deps.D0_UTC_MS) / 86400000)
            : -1
        ));
    const isPastOutbreakD30 = effectiveDayOffset >= 30;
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
      const hasPreStatusTag = /(?:^|[^\w])D-\d+\b/.test(nd.status || '');
      const notUpdatedPostOutbreak = db._postOutbreakFloor >= 0
        ? ((nd.updatedFloor || 0) <= (isPastOutbreakD30 ? db._postOutbreakFloor : db._postOutbreakFloor - 1))
        : isPastOutbreakD30;
      if ((db._postOutbreakFloor >= 0 || isPastOutbreakD30) && notUpdatedPostOutbreak && (nd.era === 'pre' || (isPastOutbreakD30 && hasPreStatusTag))) {
        const hayPre = `${k} ${nd.vector || ''} ${nd.status || ''} ${nd.assets || ''}`;
        const expAnchorPre = parseNodeTransportDimensions(nd).explicitAnchor || '';
        const preAnchors = cachedPreAnchors || (cachedPreAnchors = detectStrategicAnchorSettlements(db));
        const expCleanPre = expAnchorPre ? (extractCanonicalSettlementStem(expAnchorPre.replace(/^[A-Za-z0-9.]+\s*/, '').trim()) || expAnchorPre) : '';
        const boundToOwnedAnchor = Boolean(expCleanPre) && preAnchors.some(a => a.stem === expCleanPre || (a.stem.length >= 2 && expCleanPre.startsWith(a.stem)) || (expCleanPre.length >= 2 && a.stem.includes(expCleanPre)));
        // Urban / safehouse / drifter saves without macro estate anchors: keep local city nodes across D+0..D+29!
        let boundToUrbanFoothold = false;
        if (!boundToOwnedAnchor && preAnchors.length === 0 && !isPastOutbreakD30) {
          const urbanSources = [
            db.player_ledger?.home || '',
            ...Object.values(db.sites || {}).map(s => s?.siteName || '')
          ].join(' ');
          const urbanCityTokens = [...new Set((urbanSources.match(/[\u4e00-\u9fa5]{2,8}?(?:市|区|镇|县|岛|港|城|湾)|[\u4e00-\u9fa5]{2,6}/g) || [])
            .map(s => s.replace(/^(?:当前落脚空间|进行中工程|中国|美国|日本|德国|英国|法国|加拿大|澳大利亚)/, '').trim())
            .filter(s => s.length >= 2 && !/^(?:公寓|出租屋|安全屋|酒店|仓库|住所|核心区|车队)$/.test(s)))];
          boundToUrbanFoothold = urbanCityTokens.some(ct => hayPre.includes(ct)) ||
            ((db._postOutbreakFloor - (nd.updatedFloor || 0)) <= 20 && (latestFl - db._postOutbreakFloor) <= 15);
        }
        const floorsIntoOutbreak = db._postOutbreakFloor >= 0 ? (latestFl - db._postOutbreakFloor) : 0;
        // During the D+0..+20 (< D+30) outbreak transition window, preserve all anchored pre-outbreak perimeter nodes regardless of survey floor;
        // once D+30+ (remove the -10 floor buffer: <= _postOutbreakFloor) or >20 floors past D+0, retire un-refreshed peacetime surveys.
        const preFloorCutoffHit = isPastOutbreakD30
          ? (db._postOutbreakFloor < 0 || (nd.updatedFloor || 0) <= db._postOutbreakFloor)
          : ((nd.updatedFloor || 0) < db._postOutbreakFloor - 10);
        if (preFloorCutoffHit && (!boundToOwnedAnchor || floorsIntoOutbreak > 20 || isPastOutbreakD30) && !boundToUrbanFoothold) {
          delete db.nodes[k];
          continue;
        }
        const isTransientPre = (!boundToOwnedAnchor && !boundToUrbanFoothold) || CANDIDATE_ONLY_NODE_RE.test(hayPre) || TRANS_OCEANIC_FAR_NODE_RE.test(hayPre) || (TRANSITIONAL_FOOTHOLD_NOUN_RE.test(k) && !/(?:机场|港口?|码头|渡口|市|镇|城|岛|半岛|港湾|海湾|海峡|都会|口岸|谷地|铁路|车站|编组站|水电站|大坝|隘口|腹地|飞地|河谷|海岸|林区|牧场)/.test(k));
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
    if (typeof deps.ensureAllTaskIds === 'function') deps.ensureAllTaskIds(db);
    db.version = DB_VERSION;
    return db;
  }

  function cloneDbDeep(db) {
    if (!db || typeof db !== 'object') return db;
    const cloned = JSON.parse(JSON.stringify(db));
    for (const tbl of ['equips_civ', 'equips_mil']) {
      const srcMap = db[tbl];
      const dstMap = cloned[tbl];
      if (!srcMap || !dstMap || typeof srcMap !== 'object' || typeof dstMap !== 'object') continue;
      for (const k of Object.keys(srcMap)) {
        const srcRec = srcMap[k];
        const dstRec = dstMap[k];
        if (!srcRec || !dstRec) continue;
        if (srcRec._bornInStorage) {
          Object.defineProperty(dstRec, '_bornInStorage', { value: true, enumerable: false, writable: true, configurable: true });
        }
        if (srcRec._partialReclass) {
          Object.defineProperty(dstRec, '_partialReclass', { value: true, enumerable: false, writable: true, configurable: true });
        }
      }
    }
    return cloned;
  }


  function formatPlayerIdentityLock(db) {
    if (typeof deps.formatPlayerIdentityLock === 'function') {
      return deps.formatPlayerIdentityLock(db);
    }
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

  function extractPlayerLedgerFromFloor(db, mesText, floor) {
    if (!db || !mesText) return;
    if (!db.player_ledger || typeof db.player_ledger !== 'object') {
      db.player_ledger = { originName: '', originGender: '', originAge: 0, originAgeUtc: null, title: '', home: '', combatTier: '', netWorth: '', keyReserves: '', systemStatus: '', updatedFloor: -1 };
    }
    const newsM = String(mesText).match(/<details\b[^>]*apoc-news[^>]*>([\s\S]*?)<\/details>/i);
    if (newsM) {
      const agendaM = newsM[1].match(/\*\*活跃事务\/排期\*\*[：:]\s*([^\n]+)/);
      if (agendaM && agendaM[1].trim()) {
        const ag = agendaM[1].replace(/\*\*/g, '').trim();
        if (/^(?:无|暂无|本轮无|无待办|已清空)(?:[。.！!\s]*)$/.test(ag) || /^(?:暂无|本轮无|无待办|已清空|无(?:新增|其他|未决|遗留)(?:事务|排期|待办)?)/.test(ag)) {
          db._latestNewsAgenda = '';
        } else if (ag) {
          db._latestNewsAgenda = ag;
        }
      }
    }
    const selfBlockM = String(mesText).match(/<details\b[^>]*apoc-self[^>]*>([\s\S]*?)<\/details>/i);
    if (!selfBlockM) return;
    const body = selfBlockM[1];

    const idM = body.match(/\*\*身份与落脚\*\*[：:]\s*([^\n]+)/);
    if (idM && idM[1].trim()) {
      const segs = idM[1].replace(/\*\*/g, '').trim().split(/[｜|]/).map(s => s.trim()).filter(Boolean);
      const rawName = (segs[0] || '').replace(/[（(][^）)]*[）)]/g, '').trim();
      const rawGa = segs[1] || '';
      const isGenericPlaceholderName = /^(?:user\d*|player\d*|anon\d*|test\d*|guest\d*|admin\d*|^\d+$)$/i.test(rawName);
      if (!db.player_ledger.originName && rawName && rawName.length >= 2 && !isGenericPlaceholderName) {
        db.player_ledger.originName = rawName;
      }
      if (db.player_ledger.originName) {
        if (!db.player_ledger.originGender) {
          const gM = rawGa.match(/([男女])/);
          if (gM) db.player_ledger.originGender = gM[1];
        }
        if (!db.player_ledger.originAge) {
          const aM = rawGa.match(/(\d{1,2})\s*岁/);
          if (aM) {
            db.player_ledger.originAge = Number(aM[1]);
            db.player_ledger.originAgeUtc = db.currentUtc !== null && db.currentUtc !== undefined ? db.currentUtc : db.firstUtc;
          }
        }
      }
      if (segs[2]) db.player_ledger.title = sliceAtBoundary(segs[2], 42, 16);
      if (segs[3]) db.player_ledger.home = sliceAtBoundary(segs.slice(3).join('｜'), 56, 20);
      db.player_ledger.updatedFloor = floor;
    }

    const tierM = body.match(/\*\*战力与体系\*\*[：:]\s*([^\n]+)/);
    if (tierM && tierM[1].trim()) {
      const cleanTierLine = tierM[1].replace(/\*\*/g, '').trim();
      const posTierLine = safeStripNegated(cleanTierLine);
      db.player_ledger.combatTier = sliceAtBoundary(cleanTierLine, 260, 180);
      if (SUPERPOWER_OR_BLOODLINE_RE.test(posTierLine) && !/(?:无超凡|纯凡人|无异能|无血脉)/.test(cleanTierLine)) db._hasSuperpowerOrBloodline = true;
      if (AI_CAPABLE_TECH_RE.test(posTierLine)) db._hasStarkTech = true;
      if (EFFECTIVE_BLACK_TECH_RE.test(posTierLine)) db._hasBlackTech = true;
      if (OFFLINE_AI_SYSTEM_RE.test(posTierLine)) db._hasOfflineAiSystem = true;
      db.player_ledger.updatedFloor = floor;
    }

    const sysM = body.match(/\*\*个人能力与系统\*\*[：:]\s*([\s\S]*?)(?=\n\s*-\s*\*\*|$)/);
    if (sysM && sysM[1].trim()) {
      const sysTxt = sysM[1].replace(/\s+/g, ' ').trim();
      const posSysTxt = safeStripNegated(sysTxt);
      if (STORAGE_SPACE_RE.test(posSysTxt)) db._hasStorageSpace = true;
      if (SUPERPOWER_OR_BLOODLINE_RE.test(posSysTxt) && !/(?:无超凡|纯凡人|无异能|无血脉)/.test(sysTxt)) db._hasSuperpowerOrBloodline = true;
      if (AI_CAPABLE_TECH_RE.test(posSysTxt)) db._hasStarkTech = true;
      if (EFFECTIVE_BLACK_TECH_RE.test(posSysTxt)) db._hasBlackTech = true;
      if (OFFLINE_AI_SYSTEM_RE.test(posSysTxt)) db._hasOfflineAiSystem = true;
      if (/(?:每日打卡系统|每日签到系统)/.test(posSysTxt)) {
        db._hasDailyCheckIn = true;
        db._hasAnySystem = true;
      } else if (/(?:万界.*商城|商城系统|成就系统|里程碑系统|红警.*系统|基地车系统|科研.*系统|蓝图.*系统|返利系统|词条.*系统|领主.*系统|招募系统|盲盒系统|抽奖系统)/.test(posSysTxt)) {
        db._hasAnySystem = true;
      }
      const spaceReserveM = sysTxt.match(/(?:储物空间|随身空间)\s*(?:[［\[]([^］\]]{8,})[］\]]|[（(]([^）)]{8,})[）)])/);
      if (spaceReserveM) {
        const srVal = (spaceReserveM[1] || spaceReserveM[2] || '').replace(/\*\*/g, '').trim();
        if (srVal) db.player_ledger.keyReserves = sliceAtBoundary(srVal, 420, 260);
      }
      const chkStatusM = sysTxt.match(/(?:每日打卡系统|每日签到系统|[^｜|\n]{0,10}系统)\s*(?:[［\[]([^］\]]{4,})[］\]]|[（(]([^）)]{4,})[）)])/);
      if (chkStatusM) {
        const csVal = (chkStatusM[1] || chkStatusM[2] || '').replace(/\*\*/g, '').trim();
        if (csVal) db.player_ledger.systemStatus = sliceAtBoundary(csVal, 200, 120);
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
      .replace(/明早|明晨/g, `${nextDayStr}早间`)
      .replace(/明午/g, `${nextDayStr}午间`)
      .replace(/明晚|明夜/g, `${nextDayStr}晚间`)
      .replace(/(?:明日|明天)(?!之星|黄花|世界|帝国)/g, `${nextDayStr}`)
      .replace(/大后天/g, `${plus3Str}`)
      .replace(/后天/g, `${plus2Str}`)
      .replace(/今早|今晨/g, `${sameDayStr}早间`)
      .replace(/今午/g, `${sameDayStr}午间`)
      .replace(/今晚|今夜/g, `${sameDayStr}晚间`)
      .replace(/(?:今日|今天)(?!头条|之星)/g, `${sameDayStr}`)
      .replace(/昨晚|昨夜/g, `${prevDayStr}晚间`)
      .replace(/(?:昨日|昨天)(?!黄花|重现)/g, `${prevDayStr}`);
    if ((currentUtc - recUtc) >= 7 * 86400000) {
      out = out
        .replace(/下周/g, `${sameDayStr}次周`)
        .replace(/本周/g, `${sameDayStr}当周`);
    }
    return out;
  }

  function computeAuditMsgFp(mes) {
    const s = String(mes || '');
    return `${s.length}:${s.slice(0, 48)}:${s.slice(-48)}`;
  }

  function scanRawDbRange(rawDb, chatArr, startIdx, auditPatchesMap = null) {
    if (!Array.isArray(chatArr)) return rawDb;
    const hasPatches = Boolean(auditPatchesMap && typeof auditPatchesMap === 'object');
    const applyFloorPatch = (fl) => {
      rawDb._lastScannedPatchIdx = Math.max(rawDb._lastScannedPatchIdx ?? -1, fl);
      if (!hasPatches || !auditPatchesMap[String(fl)]) return;
      const pEntry = auditPatchesMap[String(fl)];
      if (pEntry && typeof pEntry === 'object' && !Array.isArray(pEntry) && typeof pEntry.msgFp === 'string' && pEntry.msgFp) {
        const curMesStr = String(chatArr[fl]?.mes || '');
        if (computeAuditMsgFp(curMesStr) !== pEntry.msgFp) return;
      }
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
          const posUMes = safeStripNegated(uMes);
          if (AI_CAPABLE_TECH_RE.test(posUMes)) rawDb._hasStarkTech = true;
          if (EFFECTIVE_BLACK_TECH_RE.test(posUMes)) rawDb._hasBlackTech = true;
          if (OFFLINE_AI_SYSTEM_RE.test(posUMes)) rawDb._hasOfflineAiSystem = true;
          if (SUPERPOWER_OR_BLOODLINE_RE.test(posUMes) && !/(?:无超凡|纯凡人|无异能且无血脉)/.test(uMes)) {
            rawDb._hasSuperpowerOrBloodline = true;
          }
          if (/(?:每日打卡系统|每日签到系统)/.test(posUMes)) {
            rawDb._hasDailyCheckIn = true;
            rawDb._hasAnySystem = true;
          }
          if (/(?:［\s*系统|\[\s*系统|系统［|系统\s*\[|万界.*商城|商城系统|成就系统|里程碑系统|红警.*系统|基地车系统|科研.*系统|蓝图.*系统|返利系统|词条.*系统|领主.*系统|招募系统|盲盒系统|抽奖系统)/.test(posUMes)) {
            rawDb._hasAnySystem = true;
          }
          if (STORAGE_SPACE_RE.test(posUMes)) {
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
            const proSecM = uMes.match(/【主角(?:（你）|\(你\))?】([\s\S]{0,480}?)(?=\n【|$)/);
            if (proSecM) {
              const explicitGenderLineM = proSecM[1].match(/(?:^|\n)\s*性别[：:]\s*([^\n，,｜|]{1,12})/);
              for (const ln of proSecM[1].split(/\r?\n/).map(s => s.trim()).filter(Boolean)) {
                if (/^(?!姓名[：:])[^，,、|｜\n]{1,20}[：:]/.test(ln)) continue;
                const cleanLn = ln.replace(/^姓名[：:]\s*/, '').trim();
                let segs = cleanLn.split(/\s*[，,、|｜]\s*/).map(s => s.trim()).filter(Boolean);
                if (segs.length === 1) {
                  const spM = cleanLn.match(/^([\u4e00-\u9fa5·]{2,12})\s+((?:[男女]|\d{1,3}\s*岁).*)$/);
                  if (spM) segs = [spM[1].trim(), ...spM[2].trim().split(/[\s·]+/)];
                }
                if (!segs.length) continue;
                const candName = segs[0].trim();
                if (candName.length < 2 || candName.length > 32) continue;
                if (!/^[\u4e00-\u9fa5A-Za-z][\u4e00-\u9fa5A-Za-z·.'\-\s]{0,30}[\u4e00-\u9fa5A-Za-z]$/.test(candName)) continue;
                if (/^(?:男|女|\d{1,3}岁?)$/.test(candName)) continue;
                let foundGender = explicitGenderLineM ? explicitGenderLineM[1].trim() : '';
                let foundAge = 0;
                for (let si = 1; si < segs.length; si++) {
                  const sg = segs[si];
                  if (!foundGender && /^[男女](?:性|生)?$/.test(sg)) foundGender = sg[0];
                  const ageM = sg.match(/^(\d{1,3})\s*岁?$/) || sg.match(/(\d{1,3})\s*岁/);
                  if (!foundAge && ageM) foundAge = Number(ageM[1]);
                  if (!foundGender) {
                    const gInline = sg.match(/(?:^|[\s·])([男女])(?:$|[\s·\d])/);
                    if (gInline) foundGender = gInline[1];
                  }
                  if (!foundGender && !ageM && /^(?:自定义|双性|扶她|无性别|第三性|非二元)/.test(sg)) {
                    foundGender = sg;
                  }
                }
                if (foundGender || foundAge > 0 || /^姓名[：:]/.test(ln) || segs.length === 1) {
                  rawDb.player_ledger.originName = candName;
                  if (foundGender) rawDb.player_ledger.originGender = foundGender;
                  if (foundAge > 0) rawDb.player_ledger.originAge = foundAge;
                  break;
                }
              }
            }
          }
        }
        // Record which action card numbers (1..6) the player actually clicked on the preceding AI turn
        if (i >= 2 && Array.isArray(rawDb.recent_act_history) && rawDb.recent_act_history.length > 0) {
          const lastAct = rawDb.recent_act_history[rawDb.recent_act_history.length - 1];
          const uTrim = String(msg.mes || '').trim();
          const selM = uTrim.match(/^(?:选|选择|执行)?\s*([1-6](?:[\s,，、/+＋&与和]+[1-6])*)(?=$|[\s.。、,，!！?？:：;；（(【\[—\-])/);
          if (lastAct && selM && !/^\d+\.\s+\S/.test(uTrim) && !/^\d+\/\d+[\u4e00-\u9fa5A-Za-z]/.test(uTrim)) {
            const nums = [...new Set(selM[1].match(/[1-6]/g) || [])];
            if (nums.length) {
              if (!rawDb._actChosenByFloor || typeof rawDb._actChosenByFloor !== 'object') rawDb._actChosenByFloor = {};
              rawDb._actChosenByFloor[String(lastAct.floor)] = nums;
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

  function replayPersistedAuditPatches(db, auditPatchesMap, maxFloor = Infinity, minFloorExclusive = -Infinity, chatArr = null) {
    if (!db || !auditPatchesMap || typeof auditPatchesMap !== 'object') return db;
    const floors = Object.keys(auditPatchesMap)
      .map(k => Number(k))
      .filter(n => !isNaN(n) && n > minFloorExclusive && n <= maxFloor)
      .sort((a, b) => a - b);
    for (const fl of floors) {
      const entry = auditPatchesMap[String(fl)];
      if (chatArr && entry && typeof entry === 'object' && !Array.isArray(entry) && typeof entry.msgFp === 'string' && entry.msgFp && chatArr[fl]) {
        if (computeAuditMsgFp(String(chatArr[fl].mes || '')) !== entry.msgFp) continue;
      }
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
      if (maxFl > scannedFloor) replayPersistedAuditPatches(finalized, metaPatches, maxFl, scannedFloor, normChat);
    }
    return finalized;
  }

    return {
      dedupeEquipTable,
      applyVerifiedAuditOps,
      runLocalDeterministicGatekeeper,
      buildAuditCompactLedgerSnapshot,
      countCompletedAiRounds,
      buildRecentWindowDigest,
      buildAuditorOrderedPrompts,
      parseAuditorJsonResponse,
      injectMissingSysBannerIntoMes,
      normalizeExistingTeamTable,
      finalizeDbAfterScan,
      cloneDbDeep,
      formatPlayerIdentityLock,
      extractPlayerLedgerFromFloor,
      convertRelativeTimeWordsUsingAnchor,
      computeAuditMsgFp,
      scanRawDbRange,
      replayPersistedAuditPatches,
      replayDeferredPostFinalizeOps,
      rebuildDbFromChat
    };
  }

  if (isNode) {
    const deps = Object.assign(
      {},
      require('./L1_core'),
      require('./L2_radar'),
      require('./L3_entities'),
      require('./L4_delta_scanner')
    );
    module.exports = factory(deps, globalThis);
  } else {
    const regToken = reg.define('L5', ['L1', 'L2', 'L3', 'L4'], factory, localWin);
    if (localWin && typeof localWin.addEventListener === 'function') {
      const onUnload = () => reg.undefine('L5', regToken);
      localWin.addEventListener('pagehide', onUnload, { once: true });
      localWin.addEventListener('unload', onUnload, { once: true });
    }
  }
})();
