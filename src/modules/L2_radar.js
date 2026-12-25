// META: {"id":"apoc-l2-radar","name":"【L2·地理雷达层】正式聚集点识别与三维海陆空周边态势","enabled":true,"type":"script"}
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
  const {
    cleanKey,
    stripOwnedLandmarkSuffix
  } = deps;

  // =========================================================================
  // Strategic Settlement Anchor Detector + 3D Sea / Land / Air Regional Radar
  // (100% Universal & Terrain-Adaptive; Strictly Excludes Transitional Workshops/Apartments)
  // =========================================================================
  const TRANSITIONAL_FOOTHOLD_NOUN_RE = /(?:公寓|套房|宿舍|酒店|宾馆|旅馆|出租屋|租住|单间|写字楼|办公室|律所|工坊|厂房|车间|周转仓|中转仓|租赁仓|临时仓|迷你仓|实验室|培训中心|车库|靶场|校区|大学|卖场|仓储中心)/;
  const STRATEGIC_SETTLEMENT_NON_CITY_RE = /(?:岛|群岛|半岛|要塞|堡垒|地堡|掩体|避难所|庇护所|基地|(?<!临时|移动|板房|集装箱)营房|兵营|军营|方舟|城邦|主城|大坝|水坝|水电站|水电枢纽|水利枢纽|庄园|牧场|农场|农庄|山谷|谷地|港湾|军港|深水[\u4e00-\u9fa5]{0,8}港|工业港|铁路港|海铁港|货运港|枢纽港|母港|海港|良港|(?<!香|空|航|出|进|入|返|回|离|抵|到|在|临|本)港(?:口)?(?=$|[（(·\s])|船坞|空港|(?<!停)机场|航空港|防区|营地|聚落|社区|镇区|山寨|绿洲)/;
  const STRATEGIC_SETTLEMENT_NOUN_RE = /(?:岛|群岛|半岛|要塞|堡垒|地堡|掩体|避难所|庇护所|基地|(?<!临时|移动|板房|集装箱)营房|兵营|军营|方舟|城邦|主城|(?<!汽车|影视|商|美食|购物|游乐|大学|科技|地下|电子|建材|家具|玩具|服装|皮革|动漫|影|不夜|汽配|五金|电脑|批发|书|电玩|海鲜|老|旧|新|古|长|曼彻斯特)城(?![区市镇郊东西南北内中外墙门堡])|大坝|水坝|水电站|水电枢纽|水利枢纽|庄园|牧场|农场|农庄|山谷|谷地|港湾|军港|深水[\u4e00-\u9fa5]{0,8}港|工业港|铁路港|海铁港|货运港|枢纽港|母港|海港|良港|(?<!香|空|航|出|进|入|返|回|离|抵|到|在|临|本)港(?:口)?(?=$|[（(·\s])|船坞|空港|(?<!停)机场|航空港|防区|营地|聚落|社区|镇区|山寨|绿洲)/;
  const CONJUNCTION_AND_RE = /(?:[与及]|(?<=[A-Za-z0-9\u4e00-\u9fa5]{2}\s*)(?<![浦昭颐共大温协太仁永中平三保万新泰瑞安嘉祥兴庆福德信义裕丰昌盛清云景元光美春])和(?!(?:(?<=呼和)浩特|(?<=宇和)岛|歌山|县|睦|谐|煦|缓|硕|田(?!地|野|园)|顺(?!义|德|丰)|平(?!原|坦|房|地)|风(?!电|机|力)|美(?!国|式|洲)|岛|群岛|半岛|港|港湾|海港|湾|庄园|牧场|农场|农庄|基地|要塞|堡垒|地堡|掩体|避难所|庇护所|方舟|大坝|水坝|水电站|山谷|谷地|社区|镇区|山寨|绿洲)))/;
  const NON_SETTLEMENT_WIP_TOPIC_RE = /(?:战甲|外骨骼|机甲|母机|反应堆|聚变堆|算力|服务器|护照|签证|居留|绿卡|国籍|双籍|飞机|客机|公务机|运输机|直升机|游艇|快艇|驳船|轮渡|卡车|越野车|装甲车|列车|机车|步枪|卡宾枪|手枪|弹药|基金|期货|期权|做空|猎头|集体.*休假|带薪休假|招募|招聘|挖角|科研|疫苗|抗体|血清|阻断剂|测序|攻关|毒株|PEP|实验|过渡方案|扩编计划|清剿计划|剪辑|搬空工程|改建工程|火控联调)/;
  const CANDIDATE_ONLY_NODE_RE = /(?:候选区$|随时可签约|待[^。；\n]{0,16}?(?:护照|签证|双籍|落地|资金|审批)[^。；\n]{0,10}?(?:收购|过户)|仅外围探明|早期备选)/;
  const TRANS_OCEANIC_FAR_NODE_RE = /(?:跨太平洋|跨大西洋|跨洲|跨洋|[1-9]\d{3,}\s*(?:公里|千米|km|海里|nm)|直飞[^，。；\n]{0,14}?(?:1\d|[89])(?:\.\d+)?\s*小时|短期采买驻点)/i;

  const TERMINAL_TRANSITIONAL_HEAD_RE = /(?:出租屋|租住屋?|公寓|套房|宿舍|酒店|宾馆|旅馆|民宿|单间|写字楼|办公楼|办公室|律所|事务所|工坊|作坊|厂房|车间|周转仓|中转仓|租赁仓|临时仓|迷你仓|仓储中心|实验室|研究所|培训中心|车库|靶场|校区|大学|学院|卖场|超市|商场|门店|诊所)$/;
  const TERMINAL_STRATEGIC_HEAD_RE = /(?:岛|群岛|半岛|要塞|堡垒|地堡|掩体|避难所|庇护所|基地|(?<!临时|移动|板房|集装箱)营房|兵营|军营|方舟|城邦|主城|(?<!汽车|影视|商|美食|购物|游乐|大学|科技|地下|电子|建材|家具|玩具|服装|皮革|动漫|影|不夜|汽配|五金|电脑|批发|书|电玩|海鲜|老|旧|新|古|长|曼彻斯特|海港)城|大坝|水坝|水电站|水电枢纽|水利枢纽|庄园|牧场|农场|农庄|山谷|谷地|港湾|军港|深水[\u4e00-\u9fa5]{0,8}港|工业港|铁路港|海铁港|货运港|枢纽港|母港|海港|良港|港|码头|船坞|空港|(?<!停)机场|航空港|防区|营地|聚落|社区|镇区|山寨|绿洲)$/;

  function isTransitionalFootholdSite(siteName) {
    const s = String(siteName || '').trim();
    if (!s || /^(?:进行中工程与行动队列|当前落脚空间)$/.test(s)) return true;
    const sNoQuotes = s.replace(/「[^」]*」/g, '');
    if (CONJUNCTION_AND_RE.test(sNoQuotes) || /(?:资本|基金|信托|私行|证券|投行|控股|财团)$/.test(sNoQuotes)) return true;
    if (/(?:过渡|临时|短租|租赁)/.test(s)) return true;
    const sHead = s.replace(/\s*[（(［\[][^）)］\]]*[）)］\]]\s*$/g, '').trim();
    if (TERMINAL_TRANSITIONAL_HEAD_RE.test(sHead)) return true;
    if (TRANSITIONAL_FOOTHOLD_NOUN_RE.test(sHead) && !TERMINAL_STRATEGIC_HEAD_RE.test(sHead)) return true;
    const isBareCityOnly = STRATEGIC_SETTLEMENT_NOUN_RE.test(s) && !STRATEGIC_SETTLEMENT_NON_CITY_RE.test(s);
    if (isBareCityOnly && TRANSITIONAL_FOOTHOLD_NOUN_RE.test(s)) return true;
    if (STRATEGIC_SETTLEMENT_NOUN_RE.test(s)) return false;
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
      .replace(/(?<=(?:岛|群岛|半岛|港|港湾|军港|母港|海港|大坝|水坝|水电站|基地|营房|兵营|军营|要塞|堡垒|庄园|农场|农庄|城))(?:高压.*工程|骨干.*工程|电网.*工程|全节点.*工程|全贯通.*工程|贯通工程|收复重建.*|重建.*(?:工程|规划)|扩建工程|改造工程)$/g, '')
      .replace(/(?<=走廊)(?:[一二三四五六七八九十\d]+处|蒸汽|燃煤|重载|跨省|铁道|铁路|公路|哨口|牧场|农场|水煤站|全线|清轨|合轨|贯通|工程|与|及)+$/g, '')
      .trim();
    if (s.includes('·')) s = s.split('·').pop().trim();
    s = s.replace(/^(?:美国|加拿大|中国|日本|俄罗斯|英国|法国|德国|葡萄牙|希腊|冰岛|挪威|新西兰|澳大利亚)(?:[\u4e00-\u9fa5A-Za-z]{1,8}?(?:省|州|自治区|大区|县|郡))?(?=[\u4e00-\u9fa5]{2,14}(?:岛|群岛|半岛|湾|港|谷|山|堡|地堡|掩体|庄园|农场|牧场|基地|营房|兵营|军营|要塞|营地|聚落|城|大坝|水坝|水电站|水电枢纽|水利枢纽))/, '').trim();
    return s;
  }

  function extractSettlementPlaceCore(rawLabel) {
    const stem = extractCanonicalSettlementStem(rawLabel);
    if (!stem) return '';
    const stripped = stem
      .replace(/(?:[一二三四五六七八九十\d]+号)?(?:深水|铁轨|铁路|海铁|军民两用|综合|独立|战略|重型|货运|工业|海洋|海事|国际|生态|核心|主)*(?:深水港|工业港|铁路港|海铁港|货运港|枢纽港|军港|母港|海港|良港|港湾|港口|码头|船坞|空港|港|群岛|半岛|海岛|岛|要塞|堡垒|地堡|掩体|避难所|庇护所|基地|营房|兵营|军营|方舟|城邦|主城|城|大坝|水坝|水电站|水电枢纽|水利枢纽|庄园|牧场|农场|农庄|山谷|谷地|防区|营地|聚落|社区|镇区|山寨|绿洲)$/, '')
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

    const explicitNodeAnchorRefs = [];
    for (const nd of Object.values(db.nodes || {})) {
      const m = String(nd?.vector || '').trim().match(/^[@＠]((?:[^｜|·\[\]【】\s()（）]|[（(][^）)]*[）)]){2,40})/);
      if (m) {
        const refClean = extractCanonicalSettlementStem(m[1].replace(/[（(][^）)]*[）)]/g, '').trim());
        if (refClean && refClean.length >= 2) explicitNodeAnchorRefs.push(refClean);
      }
    }
    const countNodeRefsForStem = (st) => st ? explicitNodeAnchorRefs.filter(ref => ref === st || st.includes(ref) || ref.includes(st)).length : 0;

    // 1. Built strategic settlements in db.sites (excluding transitional workshops/apartments, plus built strategic corridors with >=2 anchored nodes)
    for (const s of Object.values(db.sites || {})) {
      if (!s || s.stage !== 'built') continue;
      const stem = extractCanonicalSettlementStem(s.siteName);
      if (!stem) continue;
      const isAnchoredCorridor = /走廊$/.test(stem) && countNodeRefsForStem(stem) >= 2;
      if (!isAnchoredCorridor && (isTransitionalFootholdSite(s.siteName) || isTransitionalFootholdSite(stem))) continue;
      upsertAnchor({
        stem,
        label: isAnchoredCorridor ? stem : s.siteName,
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
      const stem = extractCanonicalSettlementStem(cleanedLabel);
      if (!stem) continue;
      const isAnchoredCorridor = /走廊$/.test(stem) && countNodeRefsForStem(stem) >= 2;
      if (!isAnchoredCorridor && (!cleanedLabel || !STRATEGIC_SETTLEMENT_NOUN_RE.test(cleanedLabel) || isTransitionalFootholdSite(cleanedLabel))) continue;
      const detailBlob = `${s.zoneName || ''} ${s.detail || ''}`;
      const referencedByNode = isAnchoredCorridor || countNodeRefsForStem(stem) >= 1;
      const isCommitted = referencedByNode ||
        (typeof s.pct === 'number' && s.pct >= 15) ||
        /(?:已付[^。；\n]{0,12}?定金|已签(?:署|约)?|PSA|过户|交割|破土|动工|进场|施工|主基地|全域)/.test(detailBlob);
      if (!isCommitted) continue;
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

    // Parse "@归属聚集点｜[海路/陆路/空域] 方位距离耗时" (tolerating parenthetical English glosses & ASCII dot-abbrevs, stopping at middle-dot ·) or "[海路] 方位距离耗时"
    const anchorPrefixM = cleanVector.match(/^[@＠]((?:[^｜|·\[\]【】\s()（）]|[（(][^）)]*[）)]){2,40})\s*[｜|·\s]\s*(.*)$/);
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

    const inspectBlob = dims.length === 0
      ? `${nd?.name || ''} ${cleanVector} ${nd?.assets || ''}`
      : cleanVector;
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
      const aliasAlt = sortedAliases.join('|');
      const optCode = `(?:\\s*[（(]?[A-Za-z][A-Za-z0-9-]{1,5}[）)]?)?`;
      const numWithRange = `(\\d+(?:\\.\\d+)?)(?:\\s*[~～-]\\s*\\d+(?:\\.\\d+)?)?\\s*(公里|千米|km|海里|nm)`;
      const distWithJuRe = new RegExp(`距(?:离)?(?:${aliasAlt})${optCode}[东西南北中正偏上下内外岸侧以约~～·\\s]{0,10}?${numWithRange}`, 'i');
      const distDirectDirRe = new RegExp(`(?:${aliasAlt})${optCode}(?:[·\\s]*(?:海路|水路|陆路|铁道|空域|直飞|航程))?[以正偏朝向·\\s]{0,3}[东西南北][东西南北中正偏上下内外岸侧方向约~～·\\s]{0,8}?${numWithRange}`, 'i');
      const txt = String(textBlob || '');
      const m = txt.match(distWithJuRe) || txt.match(distDirectDirRe);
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
        } else {
          // If explicit @Anchor did not match via stem/placeCore, check WIP anchors' geoHint/label before giving up
          const wipFallback = anchors.find(a => a.stage === 'wip' && (
            (expCore.length >= 2 && `${a.label || ''} ${a.geoHint || ''}`.includes(expCore)) ||
            (a.placeCore && a.placeCore.length >= 2 && expClean.includes(a.placeCore))
          ));
          if (wipFallback) {
            matchedAnchorKey = wipFallback.key;
            matchedViaExplicit = true;
            parsedNearestKm = extractAnchorDistanceKm(wipFallback, anchors.indexOf(wipFallback), vecDistBlob);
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

      if (!matchedAnchorKey && !spatial.explicitAnchor && anchors.length > 1) {
        const nearAll = pickNearestAnchor(anchors, vecDistBlob);
        if (nearAll.bestKey && isFinite(nearAll.bestKm)) {
          matchedAnchorKey = nearAll.bestKey;
          parsedNearestKm = nearAll.bestKm;
        }
      }

      if (!matchedAnchorKey && !spatial.explicitAnchor) {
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
        // Never dump an explicit @UnmatchedBase node onto an unrelated builtAnchor!
        if (spatial.explicitAnchor) {
          secondaryNodes.push({ node: nd, spatial, reason: 'unlinked' });
          continue;
        }
        // Legacy save fallback (only when node lacks explicit @Anchor): attach to primary built anchor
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
      let core = head.replace(/(?:国际机场|支线机场|区域机场|通航机场|民航机场|军用机场|机场|航空港|空港|深水集装箱港|深水散货港|深水工业港|深水港|内港|外港|军港|商港|渔港|游艇港|货港|水上飞机基地|水上飞机码头|水上飞机港|渡轮枢纽码头|渡轮总站|渡轮码头|滚装渡口镇|滚装渡口|工业园区|工业园|开发区|商业中心|商贸镇|火车站|货运站|编组站|基地|中心|码头|渡口|老城区|新城区|城区|市区|[东西南北]郊|港口|港湾|河谷|山谷|林区镇|小镇|市|镇|县|区|村|港|湾|站)+$/g, '').trim();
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

  return {
    TRANSITIONAL_FOOTHOLD_NOUN_RE,
    STRATEGIC_SETTLEMENT_NON_CITY_RE,
    STRATEGIC_SETTLEMENT_NOUN_RE,
    CONJUNCTION_AND_RE,
    NON_SETTLEMENT_WIP_TOPIC_RE,
    CANDIDATE_ONLY_NODE_RE,
    TRANS_OCEANIC_FAR_NODE_RE,
    isTransitionalFootholdSite,
    isNonPhysicalBuiltSiteEntry,
    extractCanonicalSettlementStem,
    extractSettlementPlaceCore,
    detectStrategicAnchorSettlements,
    parseNodeTransportDimensions,
    analyzeSettlementPerimeterRadar
  };
  }

  if (isNode) {
    const deps = Object.assign({}, require('./L1_core'));
    module.exports = factory(deps, globalThis);
  } else {
    const regToken = reg.define('L2', ['L1'], factory, localWin);
    if (localWin && typeof localWin.addEventListener === 'function') {
      const onUnload = () => reg.undefine('L2', regToken);
      localWin.addEventListener('pagehide', onUnload, { once: true });
      localWin.addEventListener('unload', onUnload, { once: true });
    }
  }
})();
