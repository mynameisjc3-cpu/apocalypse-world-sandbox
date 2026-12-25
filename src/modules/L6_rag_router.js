// META: {"id":"apoc-l6-rag-router","name":"【L6·检索路由层】L1/L2混合RAG、热续接防复读、4D路由与阶梯缓存窗","enabled":true,"type":"script"}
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
      D0_UTC_MS,
      BLACK_TECH_RE,
      SUPERPOWER_OR_BLOODLINE_RE,
      STORAGE_SPACE_RE,
      NSFW_INTENT_RE,
      NSFW_PART_SCHEMA,
      FLOOR_ZERO_OPENER_RE,
      isRefusalAiFloor,
      isIncompleteTruncatedAiFloor,
      ensureAllEntityIds,
      canonicalNpcName,
      sliceAtBoundary,
      stripApocCotBlocks,
      stripNegatedAbilityClauses,
      stripGenericTeamAffixes,
      isMinorNpc,
      isEligibleIntimatePartnerNpc,
      formatUtcWeekday,
      getUtcMonthLengthHint,
      detectPendingRecruitmentWips,
      computeTimeSkipPreview,
      getDomainTags,
      isDbEmpty,
      stripCompulsivePropTicsForL2,
      stripEphemeralLookPropsForL2,
      isSyntheticId,
      isSuperTechEquip,
      isPersonalSpaceEquip,
      isFoldablePortableInstrumentEquip,
      summarizeFoldedPortableInstruments,
      extractSuperTechTraits,
      partitionEquipTables,
      scoreEquipImportance,
      formatPlayerIdentityLock,
      extractSettlementPlaceCore,
      detectStrategicAnchorSettlements,
      analyzeSettlementPerimeterRadar,
      extractRelationNum,
      buildNpcSpeechGuide,
      hasNsfwContent,
      formatNsfwStageDisplay,
      extractOwnedBaseStems,
      classifyNodePriority,
      collectUnifiedTasks
    } = deps;

  // =========================================================================
  // Multi-Card Action Expansion ("1 3 4" / "2, 6") + L1/L2 Hybrid Retrieval
  // =========================================================================
  const INTERPERSONAL_INTIMATE_CUE_RE = /(?:共浴|同浴|鸳鸯浴|同床|同眠|侍寝|侍奉|拥入怀|揽入怀|热吻|亲吻|拥吻|舌吻|深吻|爱抚|抚摸|揉捏|褪衣|解扣|缠绵|温存|春宵|欢爱|交欢|做爱|性爱|调情|挑逗|亲密互动|亲密接触|赴[^，。]{1,8}之约|私宅|闺房|卧房|主卧|共度|良宵|耳语|依偎|卸下[^，。]{0,8}外衣|温软|独赴|留宿|夜谈|小酌|灯影下|(?:邀|留(?![在守驻意])|陪|喊|叫)[\u4e00-\u9fa5·]{1,8}(?:共浴|同浴|对酌|小酌|微醺|留宿|过夜|缠绵|温存|共度|泡澡|泡温泉)|(?:与|和)[\u4e00-\u9fa5·]{1,6}(?![里中下间后声风浪海夜])(?:独处(?!放松)|共浴|同浴|对酌|留宿|过夜|缠绵|温存)|(?:夜宵|小酌).*(?:私密|微醺|拉近))/;
  const SOLO_OR_SCOUT_CUE_RE = /(?:独享|独自|(?<![与和同陪][\u4e00-\u9fa5·]{1,6})独处|孤身|只身|单人|独自一人|送自己|自己去|无人打扰|卸去舟车倦意|彻底放松|放松一晚|换换脑子|寻访新(?:的)?(?:社交|幸存者|同伴)?契机|结识[^，。；\n]{0,14}新(?:面孔|朋友|人脉|同伴))/;

  function isAdultFemaleGenderAge(ga) {
    return /(?:^|[·｜|\s])女/.test(String(ga || ''));
  }

  function isPartnerEligibleForIntimacy(npc, db) {
    if (typeof isEligibleIntimatePartnerNpc === 'function') {
      return isEligibleIntimatePartnerNpc(npc, db);
    }
    return Boolean(npc && !npc.archived && !isMinorNpc(npc) && isAdultFemaleGenderAge(npc.genderAge));
  }

  function extractNpcShortAliases(rawName) {
    const nm = String(rawName || '').trim();
    if (!nm) return [];
    if (nm.includes('·')) {
      const segs = nm.split('·').map(s => s.trim()).filter(Boolean);
      const out = [];
      if (segs[0] && segs[0].length >= 2) out.push(segs[0]);
      const last = segs[segs.length - 1];
      if (last && last.length >= 2 && !out.includes(last)) out.push(last);
      return out;
    }
    if (nm.length === 3 && /^[\u4e00-\u9fa5]{3}$/.test(nm)) return [nm.slice(1)];
    if (nm.length === 4 && /^[\u4e00-\u9fa5]{4}$/.test(nm)) return [nm.slice(-2)];
    return [];
  }

  function buildAdultFemaleAliasLookup(db) {
    const allActive = Object.values(db?.npcs || {}).filter(n => n && !n.archived && n.name && n.name.length >= 2);
    const adultFemaleNpcs = allActive.filter(n => isPartnerEligibleForIntimacy(n, db));
    const minorNpcNames = allActive.filter(n => isMinorNpc(n)).map(n => n.name);
    const givenCount = new Map();
    for (const n of allActive) {
      for (const al of extractNpcShortAliases(n.name)) {
        if (al.length >= 2) givenCount.set(al, (givenCount.get(al) || 0) + 1);
      }
    }
    const knownNpcTokens = [];
    const tokenToNames = [];
    const aliasesByName = new Map();
    for (const n of adultFemaleNpcs) {
      const myTokens = [n.name];
      knownNpcTokens.push(n.name);
      tokenToNames.push({ token: n.name, name: n.name });
      for (const al of extractNpcShortAliases(n.name)) {
        if (al.length >= 2 && (givenCount.get(al) || 0) === 1) {
          knownNpcTokens.push(al);
          myTokens.push(al);
          tokenToNames.push({ token: al, name: n.name });
        }
      }
      aliasesByName.set(n.name, myTokens);
    }
    tokenToNames.sort((a, b) => b.token.length - a.token.length);
    return { adultFemaleNpcs, minorNpcNames, knownNpcTokens, tokenToNames, aliasesByName };
  }

  function buildAllActiveNpcAliasLookup(db) {
    const allActive = Object.values(db?.npcs || {}).filter(n => n && !n.archived && n.name && n.name.length >= 2);
    const segFreq = new Map();
    for (const n of allActive) {
      const candSet = new Set([
        ...extractNpcShortAliases(n.name),
        ...String(n.name).split('·').map(s => s.trim()).filter(s => s.length >= 2)
      ]);
      for (const tok of candSet) {
        segFreq.set(tok, (segFreq.get(tok) || 0) + 1);
      }
    }
    const uniqueAliasesByName = new Map();
    for (const n of allActive) {
      const candSet = new Set([
        ...extractNpcShortAliases(n.name),
        ...String(n.name).split('·').map(s => s.trim()).filter(s => s.length >= 2)
      ]);
      const uniq = [n.name];
      if (n.id) uniq.push(n.id);
      for (const tok of candSet) {
        if ((segFreq.get(tok) || 0) === 1 && !uniq.includes(tok)) uniq.push(tok);
      }
      uniqueAliasesByName.set(n.name, uniq);
    }
    return uniqueAliasesByName;
  }

  function matchNamedAdultFemales(text, lookup) {
    const s = String(text || '');
    if (!s || !lookup || !lookup.tokenToNames.length) return [];
    const hitNames = [];
    for (const { token, name } of lookup.tokenToNames) {
      if (s.includes(token) && !hitNames.includes(name)) hitNames.push(name);
    }
    return hitNames;
  }

  function isValidSlashCardPairAfter(afterDigitStr) {
    return /^\s*\/\s*[1-6](?=$|[\s,，、+＋/（(\[【。!！])(?!\s*(?:的|成|分|折|\d))/.test(afterDigitStr);
  }

  function isValidCardDigitBoundary(afterDigitStr) {
    if (!afterDigitStr) return true;
    if (/^\.(?=\s*$)/.test(afterDigitStr)) return true;
    if (/^[（(\[【。!！]/.test(afterDigitStr)) return true;
    if (/^\s*\//.test(afterDigitStr)) return isValidSlashCardPairAfter(afterDigitStr);
    if (/^[\s,，+＋]/.test(afterDigitStr)) return true;
    if (/^、/.test(afterDigitStr)) return true;
    return false;
  }

  function parseActionCardSelection(userText, prevAiMes, db = null) {
    const t = String(userText || '').trim();
    if (!t || !prevAiMes) return { resolvedQuery: t, expandedCardsOnly: '', selectedNums: [] };

    const prefixM = t.match(/^(?:选|选择|执行)\s*/);
    if (!prefixM) {
      // Disallow player numbered prose lists ("1. 不去码头", "1、不去码头", "1) ...", "1: ...") & decimals/dates ("3.15行动")
      if (/^\d\s*(?:\.(?=\s*\S)|[)）：:]\s*\S|、\s*(?![1-6](?:$|[\s,，、/+＋（(\[【。!！])))/.test(t)) {
        return { resolvedQuery: t, expandedCardsOnly: '', selectedNums: [] };
      }
    }

    let idx = prefixM ? prefixM[0].length : 0;
    const firstRest = t.slice(idx);
    const firstDigitM = firstRest.match(/^([1-6])/);
    if (!firstDigitM || !isValidCardDigitBoundary(firstRest.slice(1))) {
      return { resolvedQuery: t, expandedCardsOnly: '', selectedNums: [] };
    }

    const nums = [];
    const inlineNotes = [];
    while (idx < t.length) {
      const rest = t.slice(idx);
      const slashSepM = rest.match(/^\s*\/\s*(?=[1-6](?=$|[\s,，、+＋/（(\[【。!！])(?!\s*(?:的|成|分|折|\d)))/);
      if (slashSepM) { idx += slashSepM[0].length; continue; }
      const dunSepM = rest.match(/^、\s*(?=[1-6](?=$|[\s,，、/+＋（(\[【。!！]))/);
      if (dunSepM) { idx += dunSepM[0].length; continue; }
      const sepM = rest.match(/^[\s,，+＋]+/);
      if (sepM) { idx += sepM[0].length; continue; }

      const numM = rest.match(/^([1-6])/);
      if (numM && isValidCardDigitBoundary(rest.slice(1))) {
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
    const cardTextsByNum = {};
    for (const n of nums) {
      const reCard = new RegExp('```' + n + '\\s*([\\s\\S]*?)```');
      const found = String(prevAiMes).match(reCard);
      if (found && found[1].trim()) {
        cardTextsByNum[n] = found[1].trim();
      }
    }
    const validNums = nums.filter(n => Boolean(cardTextsByNum[n]));
    // Chronological ordering: when player co-selects Time-Skip Card 4 AND Evening/Intimate Card 5/6, execute 5/6 tonight BEFORE advancing days with 4!
    const orderedNums = (validNums.includes('4') && validNums.some(n => n === '5' || n === '6'))
      ? [...validNums.filter(n => n !== '4'), '4']
      : validNums;
    const expanded = orderedNums.map(n => `[执行行动${n}] ${cardTextsByNum[n]}`);
    if (!expanded.length) {
      const hasFencedCards = /```[1-6]\b/.test(String(prevAiMes));
      return {
        resolvedQuery: t,
        expandedCardsOnly: '',
        selectedNums: [],
        extraNoteLen: 0,
        soloDegraded56: hasFencedCards && nums.some(n => n === '5' || n === '6')
      };
    }
    const expandedCardsOnly = expanded.join(' ');
    const extraParts = [...inlineNotes, tailRest].filter(Boolean).join(' ').trim();

    const picked56 = nums.filter(n => (n === '5' || n === '6') && cardTextsByNum[n]);
    const lookup = buildAdultFemaleAliasLookup(db);
    const { minorNpcNames, knownNpcTokens } = lookup;
    const isSoloCard = (txt) => {
      const mentionsAdultFemale = knownNpcTokens.some(tok => txt.includes(tok));
      const mentionsMinor = minorNpcNames.some(nm => txt.includes(nm));
      if (mentionsMinor && !mentionsAdultFemale) return true;
      if (!mentionsAdultFemale && SOLO_OR_SCOUT_CUE_RE.test(txt)) return true;
      if (INTERPERSONAL_INTIMATE_CUE_RE.test(txt)) return false;
      if (mentionsAdultFemale) return false;
      return !detectNsfwIntent(txt);
    };
    const otherCardsNsfw = nums
      .filter(n => n !== '5' && n !== '6' && cardTextsByNum[n])
      .some(n => detectNsfwIntent(cardTextsByNum[n]));
    const soloDegraded56 = picked56.length > 0 && picked56.every(n => isSoloCard(cardTextsByNum[n])) && !detectNsfwIntent(extraParts) && !otherCardsNsfw;
    const activePartners56 = [];
    for (const n56 of picked56) {
      for (const nm of matchNamedAdultFemales(cardTextsByNum[n56], lookup)) {
        if (!activePartners56.includes(nm)) activePartners56.push(nm);
      }
    }

    return {
      resolvedQuery: `${expandedCardsOnly}${extraParts ? ' 玩家补充要求：' + extraParts : ''}`.trim(),
      expandedCardsOnly,
      selectedNums: orderedNums,
      extraNoteLen: extraParts.length,
      soloDegraded56,
      activePartners56
    };
  }

  function resolveUserQueryWithActionCard(userText, prevAiMes) {
    return parseActionCardSelection(userText, prevAiMes).resolvedQuery;
  }

  function detectNsfwIntent(resolvedQuery) {
    let s = String(resolvedQuery || '').trim();
    if (!s) return false;
    // Strip leading numbered prose list prefix ("5. 不去码头") or fraction prefix ("5/6的物资") so L1's raw 5/6 digit branch doesn't misfire
    if (/^[56]\s*(?:\.(?=\s*\S)|[)）：:]\s*\S|、\s*(?![1-6](?:$|[\s,，、/+＋（(\[【。!！])))/.test(s)) {
      s = s.replace(/^[56]\s*[.、)）：:]+\s*/, '');
    } else if (/^(?:[1-6]\s*\/\s*)*[56]\s*\/\s*(?:\d\d|\d\s*(?:的|成|分|折)|[1-9](?![\s,，、+＋/（(\[【。!！]|$))/.test(s) || /^[1-4]\s*\/\s*[56](?:\s*(?:的|成|分|折)|(?![\s,，、+＋/（(\[【。!！]|$))/.test(s)) {
      s = s.replace(/^\d+\s*\/\s*\d+\s*/, '');
    }
    return NSFW_INTENT_RE.test(s);
  }

  function isDormantPreOutbreakContact(n, db, activeTeamBlob = '') {
    if (!db || db._postOutbreakFloor < 0 || (db.lastFloor || 0) < db._postOutbreakFloor + 12) return false;
    const rel = extractRelationNum(n.score);
    if (hasNsfwContent(n.nsfw)) return false;
    if (activeTeamBlob && n.name && activeTeamBlob.includes(n.name)) return false;
    const ownedStems = extractOwnedBaseStems(db);
    const controlledStems = Object.values(db.nodes || {})
      .filter(nd => /已清空|受控|通车|盟友/.test(nd.status || ''))
      .map(nd => nd.name.slice(0, 4));
    const npcBlob = `${n.location || ''} ${n.org || ''} ${n.role || ''} ${n.note || ''}`;
    if (/(?:驻岛|抵岛|在岛|登岛|本岛|驻地|本部|主基地|在营|抵营|入堡|驻堡|在舰|驻舰|随队|随车|内城|主楼|贵宾楼|客舍|专家楼|行政楼|生活区|归建)/.test(npcBlob)) return false;
    if ([...ownedStems, ...controlledStems].some(st => st.length >= 2 && npcBlob.includes(st))) return false;
    if (rel >= 45) return false;
    if ((n.updatedFloor || 0) < db._postOutbreakFloor - 2) return true;
    return (n.updatedFloor || 0) <= db._postOutbreakFloor + 15 && /(?:律所|律师|税务|地产|中介|经纪|银行|投行|基金|离岸|商业洽购|大客户|外聘)/.test(`${n.location || ''} ${n.role || ''}`);
  }

  // Deterministic Step-Aligned Frozen L1 Baseline Snapshot (injected inside cached prefix after Floor 1!)
  // 100% turn-invariant across all 12 rounds between stepped cache jumps -> rides Gemini Helium's 95% implicit cache ($0.075/1M)!
  function buildFrozenL1Baseline(baselineDb, opts = {}) {
    if (!baselineDb || isDbEmpty(baselineDb)) return '';
    ensureAllEntityIds(baselineDb);
    const isSynRec = (r) => typeof isSyntheticId === 'function'
      ? isSyntheticId(r)
      : (Boolean(r && r._synthetic) || /^[A-Z]{1,2}9\d{3,}$/.test(String(r?.id || r || '')));
    const idTag = r => (r && r.id && !isSynRec(r)) ? `[${r.id}]` : '';
    const parseIdOrd = r => {
      const m = String(r?.id || '').match(/\d+/);
      return m ? parseInt(m[0], 10) : 999999;
    };
    const byIdAsc = (a, b) => (parseIdOrd(a) - parseIdOrd(b)) || String(a.name || a.model || a.zoneName || '').localeCompare(String(b.name || b.model || b.zoneName || ''));
    const fmtStL1 = (e) => {
      const cnt = String(e.count || '1').split(/[（(]/)[0].trim();
      const tr = typeof extractSuperTechTraits === 'function' ? extractSuperTechTraits(e) : null;
      const tag = tr && tr.compactTag ? `[${tr.compactTag}]` : '';
      return `${idTag(e)}${e.model}×${cnt}${tag}`;
    };
    const cutFloor = typeof opts.cutFloor === 'number' ? opts.cutFloor : (baselineDb.lastFloor || 0);
    const baseDate = baselineDb.currentDate ? `·${baselineDb.currentDate}` : '';
    const out = [`【阶梯冻结档案基线 · Frozen L1 Baseline（截至第 ${cutFloor} 楼${baseDate} · 缓存前缀常驻，此后新增/变动与当日历法见文末 @D1 增量）】`];

    const idLockStr = formatPlayerIdentityLock(baselineDb);
    if (idLockStr) out.push(`• 主角基准身份：${idLockStr}`);

    const activeTeamBlob = [
      ...Object.values(baselineDb.teams_civ || {}).map(t => `${t.leader || ''} ${t.count || ''} ${t.duty || ''}`),
      ...Object.values(baselineDb.teams_mil || {}).map(t => `${t.commander || ''} ${t.strength || ''}`)
    ].join(' ');
    const allActiveNpcs = Object.values(baselineDb.npcs || {}).filter(n => n && !n.archived).sort(byIdAsc);
    if (allActiveNpcs.length) {
      const coreNpcs = [];
      const dormantNpcs = [];
      for (const n of allActiveNpcs) {
        if (isDormantPreOutbreakContact(n, baselineDb, activeTeamBlob)) dormantNpcs.push(n);
        else coreNpcs.push(n);
      }
      if (coreNpcs.length) {
        const fmtBaseNpc = (n) => {
          const cleanRole = String(n.role || '').split(/[（(]/)[0].trim().slice(0, 11).replace(/[、，,/]+$/, '');
          const rawLoc = n.location ? n.location.split(/[（(]/)[0].replace(/^(?:加拿大|美国|中国)/, '').trim().slice(0, 10) : '';
          const cleanScore = String(n.score || '').replace(/\([^)]*\)|（[^）]*）/g, '').trim();
          const shortPer = n.personality ? stripCompulsivePropTicsForL2(n.personality).split(/[、，,；;｜|]/)[0].trim().slice(0, 6) : '';
          const meta = [n.genderAge, n.heritage, n.tier, cleanRole, shortPer, rawLoc ? '@' + rawLoc : '', cleanScore].filter(Boolean).join('·');
          return `${idTag(n)}${n.name}(${meta || '在册'})`;
        };
        out.push(`• 基线人物全册(${coreNpcs.length}人)：${coreNpcs.map(fmtBaseNpc).join('；')}`);
      }
      if (dormantNpcs.length) {
        out.push(`• 基线灾前旧识(${dormantNpcs.length}人)：${dormantNpcs.map(n => `${idTag(n)}${n.name}`).join('、')}`);
      }
    }

    const tCiv = Object.values(baselineDb.teams_civ || {}).sort(byIdAsc);
    if (tCiv.length) {
      out.push(`• 基线民事团队(${tCiv.length}支)：` + tCiv.map(t => `${idTag(t)}${t.name}[${t.leader || '-'}·${String(t.count || '-').split(/[（(]/)[0].trim()}]`).join('；'));
    }
    const tMil = Object.values(baselineDb.teams_mil || {}).sort(byIdAsc);
    if (tMil.length) {
      out.push(`• 基线武装团队(${tMil.length}支)：` + tMil.map(t => `${idTag(t)}${t.name}[${t.commander || '-'}·${String(t.strength || '-').split(/[（(]/)[0].trim()}·${t.deployment || '待命'}]`).join('；'));
    }

    const partedBase = typeof partitionEquipTables === 'function'
      ? partitionEquipTables(baselineDb)
      : { superTech: [], regularMil: Object.values(baselineDb.equips_mil || {}), regularCiv: Object.values(baselineDb.equips_civ || {}) };
    const hasBaseSt = partedBase.superTech.length > 0;
    if (hasBaseSt) {
      // Deterministic sort (isMil desc, then ID asc — zero updatedFloor drift for 12-round cache lock!)
      const baseStSorted = [...partedBase.superTech].sort((a, b) => (Number(b.isMil) - Number(a.isMil)) || byIdAsc(a.item, b.item));
      out.push(`• 基线✦超时代科技专栏(${baseStSorted.length}项·全量常驻·内部推演严守已录能源/材料/耐候体制，禁降维套用现世锂电/柴油衰减；对外脱敏仍守03)：${baseStSorted.map(({ item }) => fmtStL1(item)).join('；')}`);
    }
    const isFoldInstBase = (e) => typeof isFoldablePortableInstrumentEquip === 'function' && isFoldablePortableInstrumentEquip(e, baselineDb);
    const eCivAll = [...partedBase.regularCiv].sort((a, b) => scoreEquipImportance(b, false) - scoreEquipImportance(a, false) || byIdAsc(a, b));
    const eCiv = eCivAll.filter(e => !isFoldInstBase(e));
    const eCivFoldedInst = eCivAll.filter(e => isFoldInstBase(e));
    if (eCiv.length || eCivFoldedInst.length) {
      const cap = hasBaseSt ? 30 : 36;
      const shown = eCiv.slice(0, cap).map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}`).join('；');
      const tailParts = [];
      if (eCiv.length > cap) tailParts.push(`［另有储备民用设备 ${eCiv.length - cap} 项由L2按需调出］`);
      if (eCivFoldedInst.length && typeof summarizeFoldedPortableInstruments === 'function') {
        tailParts.push(summarizeFoldedPortableInstruments(eCivFoldedInst));
      }
      const joined = [shown, ...tailParts].filter(Boolean).join('；');
      out.push(`• ${hasBaseSt ? '基线常规民用设备' : '基线民用设备'}(${eCivAll.length}项)：${joined}`);
    }
    const eMil = [...partedBase.regularMil].sort((a, b) => scoreEquipImportance(b, true) - scoreEquipImportance(a, true) || byIdAsc(a, b));
    if (eMil.length) {
      const cap = hasBaseSt ? 24 : 36;
      const shown = eMil.slice(0, cap).map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}${e.originCiv ? '[民改军]' : ''}`).join('；');
      const tail = eMil.length > cap ? `；［另有储备军械 ${eMil.length - cap} 项由L2按需调出］` : '';
      out.push(`• ${hasBaseSt ? '基线常规军用设备' : '基线军用设备'}(${eMil.length}项)：${shown}${tail}`);
    }

    const builtSites = Object.values(baselineDb.sites || {}).filter(s => s && s.stage === 'built').sort(byIdAsc);
    if (builtSites.length) {
      const bySite = new Map();
      for (const s of builtSites) {
        const sn = s.siteName || '未名据点';
        if (!bySite.has(sn)) bySite.set(sn, []);
        const cleanZn = String(s.zoneName || '').replace(/[（(]100%竣工(?:交付)?[）)]/g, '').trim();
        bySite.get(sn).push(`${idTag(s)}${cleanZn}`);
      }
      out.push(`• 基线已落成空间(${builtSites.length}处)：` + [...bySite.entries()].map(([sn, zs]) => `${sn}::${zs.join('/')}`).join('；'));
    }

    const isPost = baselineDb._postOutbreakFloor >= 0;
    const radar = analyzeSettlementPerimeterRadar(baselineDb);
    if (radar.anchors.length) {
      const PRIMARY_ANCHOR_CAP = 6;
      const secondaryRadarBits = [];
      radar.anchors.forEach((a, aIdx) => {
        const bucket = radar.byAnchor.get(a.key);
        const linked = (bucket ? bucket.nodes : []).slice().sort((x, y) => {
          const rDiff = classifyNodePriority(x.node, isPost).rank - classifyNodePriority(y.node, isPost).rank;
          if (rDiff !== 0) return rDiff;
          return byIdAsc(x.node, y.node);
        });
        if (!linked.length) return;
        if (aIdx < PRIMARY_ANCHOR_CAP) {
          const shown = linked.slice(0, 8).map(({ node: n, spatial }) => `${idTag(n)}${n.name}[${String(spatial.cleanVector || '-').split(/[（(]/)[0].trim()}·${n.status || '已探明'}]`).join('；');
          const rem = linked.length > 8 ? `；［外围另有${linked.length - 8}处］` : '';
          out.push(`• 基线棋盘「${a.label}」(${linked.length}处)：${shown}${rem}`);
        } else {
          const slimNodes = linked.slice(0, 5).map(({ node: n }) => `${idTag(n)}${n.name}`).join('、');
          const remTag = linked.length > 5 ? `等${linked.length}处` : '';
          secondaryRadarBits.push(`「${a.label}」:${slimNodes}${remTag}`);
        }
      });
      if (secondaryRadarBits.length) {
        out.push(`• 基线次级哨口棋盘(${secondaryRadarBits.length}区·详档由L2按需调出)：${secondaryRadarBits.join('；')}`);
      }
    } else {
      const flatNodes = Object.values(baselineDb.nodes || {}).sort(byIdAsc);
      if (flatNodes.length) {
        out.push(`• 基线周边节点(${flatNodes.length}处)：` + flatNodes.slice(0, 20).map(n => `${idTag(n)}${n.name}[${n.status || '已探明'}]`).join('；'));
      }
    }

    if (Array.isArray(baselineDb.chronicle) && baselineDb.chronicle.length) {
      const tailChron = baselineDb.chronicle.slice(-6).map(c => `[${c.id} ${c.date}] ${sliceAtBoundary(c.summary, 52, 28)}`);
      out.push(`• 基线编年锚点(共${baselineDb.chronicle.length}条)：${tailChron.join(' ｜ ')}`);
    }
    return out.join('\n');
  }

  // L1 Master Directory (Supports Step-Aligned Frozen L1 Delta mode when baseline is cached in prefix!)
  function buildL1Index(db, opts = {}) {
    if (!db || (isDbEmpty(db) && !db.currentDate && !(db.player_ledger && db.player_ledger.originName))) return '';
    const isPost = db._postOutbreakFloor >= 0;
    const curLocText = String(opts.curLocText || '');
    const resolvedQuery = String(opts.resolvedQuery || '');
    const coPresentSet = opts.coPresentNames instanceof Set ? opts.coPresentNames : new Set();
    const focusBlob = `${curLocText}\n${resolvedQuery}`;
    const frozenBase = opts.frozenBaselineDb || null;
    const frozenCutFloor = typeof opts.frozenBaselineCutFloor === 'number'
      ? opts.frozenBaselineCutFloor
      : (frozenBase ? (frozenBase.lastFloor || 0) : -1);
    const isDeltaMode = Boolean(frozenBase && !isDbEmpty(frozenBase));

    const out = [isDeltaMode
      ? `[一、全局动态台账增量（L1 Window Delta · 第 ${frozenCutFloor} 楼基线已冻结于缓存前缀，此处仅列实时历法/在途队列与第 ${frozenCutFloor} 楼后的新增变动）]`
      : '[一、全局常驻总目录（L1 Macro Directory · 100%全量清册，严禁遗忘存在性、严禁篡改人物已锁定性别/年龄/人种或合并型号/团队）]'
    ];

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
        : (db.daysToBreach === 0
          ? '｜②当日即为【2019.08.04高纬冻土钻探破土日(D-14)】'
          : (db.daysToBreach !== null && db.daysToBreach >= -13 && db.daysToBreach < 0
            ? `｜②当前正处【8.04~8.17 P-0α七天潜伏扩散窗(已破土${Math.abs(db.daysToBreach)}天，疑似暴露隔离上限7天，严禁套用14天隔离)】`
            : ''));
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
        plParts.push(`${db._hasStorageSpace ? '空间/核心底账' : '核心物资底账'}=${db.player_ledger.keyReserves}`);
      }
      out.push(`• 主角核心台账锁(严禁姓名年龄漂移、算术漂移或漏扣已动用底牌)：${plParts.join(' ｜ ')}`);
    }

    const isSynRecL1 = (r) => typeof isSyntheticId === 'function'
      ? isSyntheticId(r)
      : (Boolean(r && r._synthetic) || /^[A-Z]{1,2}9\d{3,}$/.test(String(r?.id || r || '')));
    const idTag = r => (r && r.id && !isSynRecL1(r)) ? `[${r.id}]` : '';
    const fmtStTagL1 = (e) => {
      const cnt = String(e.count || '1').split(/[（(]/)[0].trim();
      const tr = typeof extractSuperTechTraits === 'function' ? extractSuperTechTraits(e) : null;
      const tag = tr && tr.compactTag ? `[${tr.compactTag}]` : '';
      return `${idTag(e)}${e.model}×${cnt}${tag}`;
    };
    ensureAllEntityIds(db);

    // Fast Delta Mode when Frozen L1 Baseline is already byte-locked inside the cached prefix!
    if (isDeltaMode) {
      const baseNpcs = frozenBase.npcs || {};
      const deltaNpcs = Object.values(db.npcs || {}).filter(n => {
        if (!n || n.archived) return false;
        const bn = baseNpcs[n.name];
        if (!bn || bn.archived) return true;
        return (n.updatedFloor || 0) > frozenCutFloor || bn.score !== n.score || bn.location !== n.location || bn.role !== n.role || bn.tier !== n.tier;
      });
      if (deltaNpcs.length) {
        const fmtDNpc = (n) => {
          const cleanRole = String(n.role || '').split(/[（(]/)[0].trim().slice(0, 11);
          const rawLoc = n.location ? n.location.split(/[（(]/)[0].replace(/^(?:加拿大|美国|中国)/, '').trim().slice(0, 10) : '';
          const cleanScore = String(n.score || '').replace(/\([^)]*\)|（[^）]*）/g, '').trim();
          const tag = !baseNpcs[n.name] ? '新' : '变';
          return `${idTag(n)}${n.name}[${tag}·${[cleanRole, rawLoc ? '@' + rawLoc : '', cleanScore].filter(Boolean).join('·')}]`;
        };
        const npcTail = deltaNpcs.length > 24
          ? `；其余${deltaNpcs.length - 24}人：${deltaNpcs.slice(24, 48).map(n => `${idTag(n)}${n.name}`).join('、')}`
          : '';
        out.push(`• 近期新增/变动人物(${deltaNpcs.length}人·其余见基线全册)：${deltaNpcs.slice(0, 24).map(fmtDNpc).join('；')}${npcTail}`);
      }

      const diffMap = (curMap, baseMap, sigFn) => Object.entries(curMap || {})
        .filter(([k, r]) => r && (!baseMap?.[k] || (r.updatedFloor || 0) > frozenCutFloor || sigFn(r) !== sigFn(baseMap[k])))
        .map(([, r]) => r);

      const dTCiv = diffMap(db.teams_civ, frozenBase.teams_civ, r => `${r.leader}|${r.count}|${r.state}`);
      const dTMil = diffMap(db.teams_mil, frozenBase.teams_mil, r => `${r.commander}|${r.strength}|${r.deployment}|${r.readiness}`);
      if (dTCiv.length) out.push(`• 近期变动民事团队(${dTCiv.length}支)：` + dTCiv.slice(0, 12).map(t => `${idTag(t)}${t.name}[${t.leader || '-'}·${String(t.count || '-').split(/[（(]/)[0].trim()}·${String(t.state || '在岗').split(/[（(]/)[0].trim()}]`).join('；'));
      if (dTMil.length) out.push(`• 近期变动武装团队(${dTMil.length}支)：` + dTMil.slice(0, 12).map(t => `${idTag(t)}${t.name}[${t.commander || '-'}·${String(t.strength || '-').split(/[（(]/)[0].trim()}·${t.deployment || '待命'}]`).join('；'));

      const dECivAll = diffMap(db.equips_civ, frozenBase.equips_civ, r => `${r.count}|${r.location}|${r.category || ''}|${r.spec || ''}`);
      const dEMilAll = diffMap(db.equips_mil, frozenBase.equips_mil, r => `${r.count}|${r.location}|${r.category || ''}|${r.loadout || ''}`);
      const isStFn = typeof isSuperTechEquip === 'function' ? isSuperTechEquip : () => false;
      const dSuperTech = [
        ...dEMilAll.filter(e => isStFn(e)),
        ...dECivAll.filter(e => isStFn(e))
      ];
      const isFoldInstDelta = (e) => typeof isFoldablePortableInstrumentEquip === 'function' && isFoldablePortableInstrumentEquip(e, db);
      const dECivRaw = dECivAll.filter(e => !isStFn(e));
      const dECiv = dECivRaw.filter(e => !isFoldInstDelta(e));
      const dECivFoldedInst = dECivRaw.filter(e => isFoldInstDelta(e));
      const dEMil = dEMilAll.filter(e => !isStFn(e));
      const totalStCnt = typeof partitionEquipTables === 'function' ? partitionEquipTables(db).superTech.length : 0;
      if (dSuperTech.length) {
        out.push(`• ✦ 近期新增/变动超时代科技(${dSuperTech.length}/${totalStCnt}项·完整专栏见缓存基线·严守已录能源/材料/耐候禁降维)：` + dSuperTech.map(fmtStTagL1).join('；'));
      } else if (totalStCnt > 0) {
        out.push(`• ✦ 超时代科技专栏(${totalStCnt}项已冻结于缓存基线·内部推演严守已录能源/材料/耐候体制，禁降维套用现世锂电/柴油衰减)`);
      }
      if (dECiv.length || dECivFoldedInst.length) {
        const shownPart = dECiv.slice(0, 16).map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}`).join('；');
        const tailBits = [];
        if (dECiv.length > 16) tailBits.push(`其余${dECiv.length - 16}项：${dECiv.slice(16, 40).map(e => `${idTag(e)}${sliceAtBoundary(e.model, 12, 6)}`).join('、')}`);
        if (dECivFoldedInst.length && typeof summarizeFoldedPortableInstruments === 'function') {
          tailBits.push(`新增${summarizeFoldedPortableInstruments(dECivFoldedInst)}`);
        }
        out.push(`• ${totalStCnt > 0 ? '近期新增/变动常规民用设备' : '近期新增/变动民用设备'}(${dECivRaw.length}项)：` + [shownPart, ...tailBits].filter(Boolean).join('；'));
      }
      if (dEMil.length) {
        const milTail = dEMil.length > 16 ? `；其余${dEMil.length - 16}项：${dEMil.slice(16, 40).map(e => `${idTag(e)}${sliceAtBoundary(e.model, 12, 6)}`).join('、')}` : '';
        out.push(`• ${totalStCnt > 0 ? '近期新增/变动常规军用设备' : '近期新增/变动军用设备'}(${dEMil.length}项)：` + dEMil.slice(0, 16).map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}`).join('；') + milTail);
      }

      const sitesAll = Object.values(db.sites || {});
      const dBuiltSites = diffMap(
        Object.fromEntries(Object.entries(db.sites || {}).filter(([, s]) => s && s.stage === 'built')),
        frozenBase.sites,
        r => `${r.stage}|${r.detail}`
      );
      if (dBuiltSites.length) {
        out.push(`• 近期新落成空间(${dBuiltSites.length}处)：` + dBuiltSites.slice(0, 14).map(s => `${idTag(s)}${s.siteName}::${s.zoneName}`).join('；'));
      }
      const wipZones = sitesAll.filter(s => s && s.stage === 'wip').map(s => {
        const pctTag = (s.pct !== null && s.pct !== undefined) ? `${s.pct}%` : '进行中';
        const winTag = s.targetWindow ? `·${s.targetWindow}` : '';
        return `${idTag(s)}${s.zoneName}[${pctTag}${winTag}]`;
      });
      if (wipZones.length) out.push(`• 进行中队列(${wipZones.length}项·竣工核销请带[#ID]，未交付严禁提前写入已落成实景)：${wipZones.join('；')}`);

      const dNodes = diffMap(db.nodes, frozenBase.nodes, r => `${r.status}|${r.threat}|${r.vector}`);
      if (dNodes.length) {
        out.push(`• 近期新增/变动周边节点(${dNodes.length}处)：` + dNodes.slice(0, 12).map(n => `${idTag(n)}${n.name}[${n.status || '已探明'}]`).join('；'));
      }
      const radarNow = analyzeSettlementPerimeterRadar(db);
      for (const a of radarNow.anchors) {
        const bucket = radarNow.byAnchor.get(a.key);
        const linked = bucket ? bucket.nodes : [];
        if (!linked.length && !(bucket?.coveredBy || bucket?.coveredReason)) {
          out.push(`• [待测绘] 核心聚集点「${a.label}」周边海陆空棋盘待补齐：请于本轮 apoc-delta 依真实世界地理输出 4~6 条 UPSERT | NODE（vector 严格用 "@${a.stem}·[海路/陆路/铁道/空域] 距${a.stem}<方位>约X公里·耗时"）`);
        }
      }

      if (typeof collectUnifiedTasks === 'function') {
        const unified = collectUnifiedTasks(db);
        const coreTasks = (unified.active || []).filter(t => t.source !== 'agenda' || t.status === '待决请示');
        if (coreTasks.length) {
          const fmtTaskList = coreTasks.slice(0, 14).map(t => {
            const tid = (t.id && t.source !== 'team_exp' && !isSynRecL1(t)) ? `[${t.id}]` : '';
            const teamRef = (t.id && t.source === 'team_exp') ? `[编队${t.id}]` : '';
            const st = t.status === '待决请示'
              ? '⚡待决请示'
              : (t.status === '返航推进' ? `返航·${t.progress || '推进中'}` : (t.progress || '进行中'));
            const dt = t.updatedDate ? `·更新${t.updatedDate}` : '';
            const sch = t.schedule ? `·排期:${sliceAtBoundary(t.schedule, 26, 12)}` : '';
            return `${tid}${t.title}${teamRef}(${t.category}｜${t.owner ? t.owner + '｜' : ''}${st}${sch}${dt})`;
          });
          out.push(`• 全局在途任务与工程总览(共${coreTasks.length}项·跨日后台静默走 apoc-news 与 Delta TASK/SITE 同步推进，严禁在正文逐项罗列百分比流水账；结项用COMPLETE|TASK)：${fmtTaskList.join('；')}`);
        }
      }

      const baseChronLen = Array.isArray(frozenBase.chronicle) ? frozenBase.chronicle.length : 0;
      const newChron = (db.chronicle || []).slice(Math.max(baseChronLen, (db.chronicle || []).length - 5));
      if (newChron.length) {
        out.push(`• 近期编年脉络(累计${db.chronicle.length}条)：` + newChron.map(c => `[${c.id} ${c.date}] ${sliceAtBoundary(c.summary, 60, 32)}`).join(' ｜ '));
      }
      if (Array.isArray(db.recent_undercurrents) && db.recent_undercurrents.length) {
        out.push(`• 未决世界暗流线索(近${db.recent_undercurrents.length}条·属屏外伏笔，未经电台/侦察实证前主角与在场NPC严禁未卜先知)：` + db.recent_undercurrents.map(u => `${u.date ? `[${u.date}]` : ''}${u.text}`).join(' ｜ '));
      }
      return out.join('\n');
    }

    const activeTeamBlob = [
      ...Object.values(db.teams_civ).map(t => `${t.leader || ''} ${t.count || ''} ${t.duty || ''}`),
      ...Object.values(db.teams_mil).map(t => `${t.commander || ''} ${t.strength || ''}`)
    ].join(' ');
    const teamLeaderBlob = [
      ...Object.values(db.teams_civ).map(t => t.leader || ''),
      ...Object.values(db.teams_mil).map(t => t.commander || '')
    ].join(' ');

    const allActiveNpcs = Object.values(db.npcs).filter(n => !n.archived);
    if (allActiveNpcs.length) {
      const coreNpcs = [];
      const dormantNpcs = [];
      for (const n of allActiveNpcs) {
        if (isDormantPreOutbreakContact(n, db, activeTeamBlob)) dormantNpcs.push(n);
        else coreNpcs.push(n);
      }
      // Relaxed 2-tier roster (Top 48 expanded with <=6-char personality micro-tag; overflow >48 kept in compact 1-line garrison index)
      const L1_CORE_NPC_CAP = 48;
      const rankedCoreNpcs = coreNpcs.length > L1_CORE_NPC_CAP
        ? [...coreNpcs].sort((a, b) => {
            const rankNpc = (n) => {
              let r = 0;
              if (coPresentSet.has(n.name)) r += 200;
              if (resolvedQuery && n.name && resolvedQuery.includes(n.name)) r += 180;
              const locCore = String(n.location || '').split(/[（(·\s]/)[0].replace(/^(?:加拿大|美国|中国)/, '').slice(0, 5);
              if (locCore.length >= 2 && focusBlob.includes(locCore)) r += 60;
              const rel = extractRelationNum(n.score);
              if (hasNsfwContent(n.nsfw) || rel >= 80) r += 75;
              else if (rel >= 65) r += 35;
              if (n.name && teamLeaderBlob.includes(n.name)) r += 45;
              r += Math.min(45, Math.max(0, (n.updatedFloor || 0) - Math.max(0, (db.lastFloor || 0) - 45)));
              return r;
            };
            return rankNpc(b) - rankNpc(a);
          })
        : coreNpcs;
      const primaryCoreNpcs = rankedCoreNpcs.slice(0, L1_CORE_NPC_CAP);
      const overflowGarrisonNpcs = rankedCoreNpcs.slice(L1_CORE_NPC_CAP);
      const formatFullL1Npc = (n) => {
        const cleanRole = String(n.role || '').split(/[（(]/)[0].trim().slice(0, 11).replace(/[、，,/]+$/, '');
        const orgRoleRaw = `${n.org || ''} ${n.role || ''}`.replace(/对接外聘/g, '');
        const orgRoleNoOrig = orgRoleRaw.replace(/[（(][^）)]*(?:原|前|曾任|对接|配合|协同)[^）)]*[）)]/g, '');
        const scoreClean = String(n.score || '').replace(/对接外聘/g, '').replace(/[（(][^）)]*(?:对接|配合|协同)[^）)]*[）)]/g, '');
        const isExplicitExternal = /(?:特聘外部|外部顾问|外聘|外部法律|律所|律师事务所|会计师事务所|经纪行|中介|猎头公司)/.test(`${orgRoleNoOrig} ${scoreClean}`)
          && !/(?:正式转入|常设体系|内部常设|受雇全职|直属核心|入编|并入)/.test(`${orgRoleNoOrig} ${scoreClean}`);
        const isPartnerOrAlly = /(?:^|[\s·(（])(?:LP|盟友|友方|外部友方|军港|联队|独立机构|联合会)(?:$|[\s·)）])/.test(orgRoleRaw) && !/(?:直属|受雇|运营公司|麾下)/.test(orgRoleRaw);
        const orgTag = isExplicitExternal
          ? '外部顾问'
          : (!isPartnerOrAlly && /(?:受雇|直属|驻岛|常驻|驻地|驻营|驻堡|运营公司|麾下|家族办公室|先遣组|防务部|运维中心|常设体系|全系|总院|创伤医院|水电运行|银行总部|法律事务与调解部|海铁物流|海铁实体|航空防务|陆域防务|海上防务)/.test(`${orgRoleNoOrig} ${scoreClean}`) ? '直属骨干' : '');
        const rawLocPart = n.location ? n.location.split(/[（(]/)[0].replace(/^(?:加拿大|美国|中国)/, '').trim().slice(0, 12) : '';
        const cleanLoc = rawLocPart ? '@' + rawLocPart : '';
        const cleanScore = String(n.score || '').replace(/\([^)]*\)|（[^）]*）/g, '');
        const shortPer = n.personality
          ? stripCompulsivePropTicsForL2(n.personality).split(/[、，,；;｜|]/)[0].trim().slice(0, 6)
          : '';
        const meta = [orgTag, n.genderAge, n.heritage, n.tier, cleanRole, shortPer, cleanLoc, cleanScore].filter(Boolean).join('·');
        return `${n.id ? '[' + n.id + ']' : ''}${n.name}(${meta || '在册'})`;
      };
      const items = primaryCoreNpcs.map(formatFullL1Npc);
      out.push(`• 在册人物与职权分流名册(核心活跃${primaryCoreNpcs.length}/${coreNpcs.length}人·外部顾问仅管本行契约禁跨界包办，内部骨干由主角直管)：${items.join('；')}`);
      if (overflowGarrisonNpcs.length) {
        const slimItems = overflowGarrisonNpcs.map(n => {
          const rShort = String(n.role || '').split(/[（(、/]/)[0].trim().slice(0, 9);
          const lShort = n.location ? '@' + n.location.split(/[（(·]/)[0].replace(/^(?:加拿大|美国|中国)/, '').trim().slice(0, 8) : '';
          const sShort = String(n.score || '').replace(/\([^)]*\)|（[^）]*）/g, '').trim();
          return `${n.id ? '[' + n.id + ']' : ''}${n.name}[${[rShort, lShort, sShort].filter(Boolean).join('·')}]`;
        });
        out.push(`• 其余在岗驻守骨干简册(${overflowGarrisonNpcs.length}人·完整人设语态由L2按需自动调出)：${slimItems.join('；')}`);
      }
      if (dormantNpcs.length) {
        out.push(`• 灾前旧识/暂未通联备查(${dormantNpcs.length}人)：` + dormantNpcs.map(n => `${n.id ? '[' + n.id + ']' : ''}${n.name}[${String(n.role || '旧识').split(/[（(]/)[0].slice(0, 12)}]`).join('、'));
      }
    }

    const tCiv = Object.values(db.teams_civ);
    if (tCiv.length) {
      const L1_TCIV_FULL_CAP = 26;
      if (tCiv.length <= L1_TCIV_FULL_CAP) {
        out.push(`• 民事团队(${tCiv.length}支·更新/改编请带[#ID])：` + tCiv.map(t => `${idTag(t)}${t.name}[${t.leader || '-'}·${String(t.count || '-').split(/[（(]/)[0].trim()}·${String(t.state || '在岗').split(/[（(]/)[0].trim()}]`).join('；'));
      } else {
        const rankedTCiv = [...tCiv].sort((a, b) => (b.updatedFloor || 0) - (a.updatedFloor || 0));
        const headCiv = rankedTCiv.slice(0, L1_TCIV_FULL_CAP).map(t => `${idTag(t)}${t.name}[${t.leader || '-'}·${String(t.count || '-').split(/[（(]/)[0].trim()}·${String(t.state || '在岗').split(/[（(]/)[0].trim()}]`).join('；');
        const tailCiv = rankedTCiv.slice(L1_TCIV_FULL_CAP).map(t => `${idTag(t)}${t.name}[${String(t.count || '-').split(/[（(]/)[0].trim()}]`).join('、');
        out.push(`• 民事团队(共${tCiv.length}支·主力${L1_TCIV_FULL_CAP}支·更新/改编请带[#ID])：${headCiv}；［另有常设工坊与后勤班组 ${rankedTCiv.length - L1_TCIV_FULL_CAP} 支：${tailCiv}］`);
      }
    }

    const tMil = Object.values(db.teams_mil);
    if (tMil.length) {
      out.push(`• 武装团队(${tMil.length}支·更新/改编请带[#ID])：` + tMil.map(t => `${idTag(t)}${t.name}[${t.commander || '-'}·${String(t.strength || '-').split(/[（(]/)[0].trim()}·${t.deployment || '待命'}]`).join('；'));
    }

    const partedFull = typeof partitionEquipTables === 'function'
      ? partitionEquipTables(db)
      : { superTech: [], regularMil: Object.values(db.equips_mil || {}), regularCiv: Object.values(db.equips_civ || {}) };
    const hasFullSt = partedFull.superTech.length > 0;
    if (hasFullSt) {
      out.push(`• ✦ 超时代科技专栏(${partedFull.superTech.length}项·全量常驻·变更请带[#ID]·内部推演严守已录能源/材料/耐候体制，禁降维套用现世锂电/柴油衰减；对外脱敏仍守03)：` + partedFull.superTech.map(({ item }) => fmtStTagL1(item)).join('；'));
    }

    const eCivAllFull = partedFull.regularCiv;
    const isFoldInstFull = (e) => typeof isFoldablePortableInstrumentEquip === 'function' && isFoldablePortableInstrumentEquip(e, db);
    const eCiv = eCivAllFull.filter(e => !isFoldInstFull(e));
    const eCivFoldedInstFull = eCivAllFull.filter(e => isFoldInstFull(e));
    if (eCivAllFull.length) {
      const rankedCiv = [...eCiv].sort((a, b) => scoreEquipImportance(b, false) - scoreEquipImportance(a, false));
      const L1_CIV_CAP = hasFullSt ? 22 : 26;
      const civLbl = hasFullSt ? '常规民用设备' : '民用设备';
      const instSummaryTail = (eCivFoldedInstFull.length && typeof summarizeFoldedPortableInstruments === 'function')
        ? `；${summarizeFoldedPortableInstruments(eCivFoldedInstFull)}`
        : '';
      if (rankedCiv.length <= L1_CIV_CAP) {
        const shownPart = rankedCiv.map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}`).join('；');
        out.push(`• ${civLbl}(${eCivAllFull.length}项·变更/民改军请带[#ID])：${shownPart}${shownPart ? instSummaryTail : instSummaryTail.replace(/^；/, '')}`);
      } else {
        const shownCiv = rankedCiv.slice(0, L1_CIV_CAP).map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}`).join('；');
        const foldedCiv = rankedCiv.slice(L1_CIV_CAP);
        const nVeh = foldedCiv.filter(e => /载具|交通/.test(e.category || '')).length;
        const nInd = foldedCiv.filter(e => /母机|产线|工业/.test(e.category || '')).length;
        const nMed = foldedCiv.length - nVeh - nInd;
        out.push(`• ${civLbl}(共${eCivAllFull.length}项·主力前${L1_CIV_CAP}项·变更请带[#ID])：${shownCiv}；［另有${db._hasStorageSpace ? '空间/库房储备设备' : '库房储备设备'}与专业工具 ${foldedCiv.length} 项（工业产线${nInd}/科研医疗民生${nMed}/载具${nVeh}），完整规格由L2按需自动调出］${instSummaryTail}`);
      }
    }

    const eMil = partedFull.regularMil;
    if (eMil.length) {
      const rankedMil = [...eMil].sort((a, b) => scoreEquipImportance(b, true) - scoreEquipImportance(a, true));
      const L1_MIL_CAP = hasFullSt ? 20 : 28;
      const milLbl = hasFullSt ? '常规军用设备' : '军用设备';
      if (rankedMil.length <= L1_MIL_CAP) {
        out.push(`• ${milLbl}(${eMil.length}项·变更/增减请带[#ID])：` + rankedMil.map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}${e.originCiv ? '[民改军]' : ''}`).join('；'));
      } else {
        const shownMil = rankedMil.slice(0, L1_MIL_CAP).map(e => `${idTag(e)}${e.model}×${String(e.count || '1').split(/[（(]/)[0].trim()}${e.originCiv ? '[民改军]' : ''}`).join('；');
        out.push(`• ${milLbl}(共${eMil.length}项·主力前${L1_MIL_CAP}项·变更请带[#ID])：${shownMil}；［另有库存单兵军械与战术配件储备 ${rankedMil.length - L1_MIL_CAP} 项，完整型号由L2按需自动调出］`);
      }
    }

    const sites = Object.values(db.sites);
    if (sites.length) {
      const builtSites = sites.filter(s => s.stage === 'built');
      const builtBySite = new Map();
      for (const s of builtSites) {
        const sn = s.siteName || '未名据点';
        if (!builtBySite.has(sn)) builtBySite.set(sn, []);
        const cleanZn = String(s.zoneName || '').replace(/[（(]100%竣工(?:交付)?[）)]/g, '').trim();
        builtBySite.get(sn).push(`${idTag(s)}${cleanZn}`);
      }
      const siteEntries = [...builtBySite.entries()];
      const primarySiteName = siteEntries.length ? siteEntries.slice().sort((a, b) => b[1].length - a[1].length)[0][0] : '';
      const builtZones = siteEntries.map(([sn, zs]) => {
        const snCore = sn.slice(0, Math.min(4, sn.length));
        const isFocusSite = sn === primarySiteName || (snCore.length >= 2 && focusBlob.includes(snCore));
        if (isFocusSite || zs.length <= 6) return `${sn}::${zs.join('/')}`;
        return `${sn}::${zs.slice(0, 5).join('/')}/...(共${zs.length}处·详档由L2调出)`;
      });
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
      // Relaxed 2-tier radar anchor folding: Top 5 focus anchors expanded + overflow distant anchors summarized in 1 line + single deduplicated disclaimer
      const L1_FOCUS_ANCHOR_CAP = 5;
      const perAnchorL1Cap = radar.anchors.length >= 5 ? 5 : (radar.anchors.length >= 2 ? 8 : 14);
      const anchorEntries = radar.anchors.map((a, idx) => {
        const bucket = radar.byAnchor.get(a.key);
        const linked = (bucket ? bucket.nodes : []).slice().sort((x, y) => {
          const rDiff = classifyNodePriority(x.node, isPost).rank - classifyNodePriority(y.node, isPost).rank;
          if (rDiff !== 0) return rDiff;
          const dx = isFinite(x.distanceKm) ? x.distanceKm : 99999;
          const dy = isFinite(y.distanceKm) ? y.distanceKm : 99999;
          if (Math.abs(dx - dy) >= 5) return dx - dy;
          return (y.node.updatedFloor || 0) - (x.node.updatedFloor || 0);
        });
        const needsSurvey = !linked.length && !(bucket?.coveredBy || bucket?.coveredReason);
        let focusScore = idx === 0 ? 35 : 0; // Home base baseline priority
        if (needsSurvey) focusScore += 500;
        if (a.stage !== 'built') focusScore += 90;
        if (a.stem && a.stem.length >= 2 && focusBlob.includes(a.stem)) focusScore += 220;
        if (linked.some(x => x.node.name && resolvedQuery.includes(x.node.name))) focusScore += 180;
        const maxFl = linked.reduce((mx, x) => Math.max(mx, x.node.updatedFloor || 0), 0);
        focusScore += Math.min(30, Math.max(0, maxFl - Math.max(0, (db.lastFloor || 0) - 30)));
        return { a, bucket, linked, needsSurvey, focusScore, idx };
      });
      const focusKeys = new Set(
        anchorEntries
          .slice()
          .sort((x, y) => y.focusScore - x.focusScore || x.idx - y.idx)
          .slice(0, Math.max(L1_FOCUS_ANCHOR_CAP, anchorEntries.filter(e => e.needsSurvey).length))
          .map(e => e.a.key)
      );
      const foldedAnchorSummaries = [];
      let hadHiddenNodes = false;
      for (const entry of anchorEntries) {
        const { a, bucket, linked } = entry;
        const stageTag = a.stage === 'built' ? '已落成核心聚集点' : `已锁定核心聚集点${a.pct ? '·进度' + a.pct + '%' : ''}`;
        if (!focusKeys.has(a.key) && linked.length) {
          const topIds = linked.slice(0, 2).map(({ node: n }) => `${idTag(n)}${n.name}`).join('、');
          foldedAnchorSummaries.push(`${a.label}(${linked.length}处:${topIds}${linked.length > 2 ? '..' : ''})`);
          hadHiddenNodes = true;
          continue;
        }
        if (linked.length) {
          const shownRing = linked.slice(0, perAnchorL1Cap);
          const formattedRing = shownRing.map(({ node: n, spatial }) => {
            const dimStr = spatial.dimLabels.slice(0, 2).join('/');
            return `${idTag(n)}${n.name}[${dimStr ? dimStr + '·' : ''}${String(spatial.cleanVector || '-').split(/[（(]/)[0].trim()}·${n.status || '已探明'}]`;
          }).join('；');
          const remCnt = linked.length - perAnchorL1Cap;
          if (remCnt > 0) hadHiddenNodes = true;
          const foldTail = remCnt > 0 ? `；［外围另有 ${remCnt} 处节点备查］` : '';
          out.push(`• 核心聚集点「${a.label}」(${stageTag})四周海陆空市镇棋盘(共${linked.length}处·近距主力${shownRing.length}处·更新请带[#ID])：${formattedRing}${foldTail}`);
        } else if (bucket?.coveredBy || bucket?.coveredReason) {
          out.push(`• 核心聚集点「${a.label}」(${stageTag})与邻近已测绘聚集点${bucket.coveredBy ? `「${bucket.coveredBy.label}」` : ''}共享周边海陆空市镇棋盘（无需重复新建周边NODE）`);
        } else {
          out.push(`• [待测绘] 核心聚集点「${a.label}」(${stageTag})周边海陆空棋盘待补齐：请于本轮 apoc-delta 依真实世界地理输出 4~6 条 UPSERT | NODE（vector 严格用 "@${a.stem}·[海路/陆路/铁道/空域] 距${a.stem}<方位>约X公里·耗时"），补齐四周海/水路、陆/铁道与空域邻近市镇与机场（禁测绘过渡工坊）`);
        }
      }
      if (foldedAnchorSummaries.length) {
        out.push(`• 其余已控战略聚集点棋盘(${foldedAnchorSummaries.length}座)：${foldedAnchorSummaries.join('；')}`);
      }
      if (hadHiddenNodes) {
        out.push(`  ↳ 棋盘检索锁：折叠节点在提及地名/方位时由L2自动调出详档，已探明区域严禁重复新建同名或细分NODE。`);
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

    if (typeof collectUnifiedTasks === 'function') {
      const unified = collectUnifiedTasks(db);
      const coreTasks = (unified.active || []).filter(t => t.source !== 'agenda' || t.status === '待决请示');
      if (coreTasks.length) {
        const fmtTaskList = coreTasks.slice(0, 14).map(t => {
          const tid = (t.id && t.source !== 'team_exp' && !isSynRecL1(t)) ? `[${t.id}]` : '';
          const teamRef = (t.id && t.source === 'team_exp') ? `[编队${t.id}]` : '';
          const st = t.status === '待决请示'
            ? '⚡待决请示'
            : (t.status === '返航推进' ? `返航·${t.progress || '推进中'}` : (t.progress || '进行中'));
          const dt = t.updatedDate ? `·更新${t.updatedDate}` : '';
          const sch = t.schedule ? `·排期:${sliceAtBoundary(t.schedule, 26, 12)}` : '';
          return `${tid}${t.title}${teamRef}(${t.category}｜${t.owner ? t.owner + '｜' : ''}${st}${sch}${dt})`;
        });
        out.push(`• 全局在途任务与工程总览(共${coreTasks.length}项·跨日后台静默走 apoc-news 与 Delta TASK/SITE 同步推进，严禁在正文逐项罗列百分比流水账；结项用COMPLETE|TASK)：${fmtTaskList.join('；')}`);
      }
    }

    if (db.chronicle.length) {
      const recentChron = db.chronicle.slice(-8).map(c => `[${c.id} ${c.date}] ${sliceAtBoundary(c.summary, 64, 34)}`);
      out.push(`• 关键编年脉络(共${db.chronicle.length}条)：${recentChron.join(' ｜ ')}`);
    }
    if (Array.isArray(db.recent_undercurrents) && db.recent_undercurrents.length) {
      out.push(`• 未决世界暗流线索(近${db.recent_undercurrents.length}条·属屏外上帝视角伏笔，未经电台/侦察实证前主角与在场NPC严禁未卜先知)：` + db.recent_undercurrents.map(u => `${u.date ? `[${u.date}]` : ''}${u.text}`).join(' ｜ '));
    }

    return out.join('\n');
  }

  function scoreRecord(recText, keyTokens, primaryQuery, contextQuery, activeDomains, bgDomains = null) {
    let score = 0;
    const hay = String(recText || '');
    let bestKeyBonus = 0;
    for (const kt of keyTokens) {
      if (!kt || kt.length < 2) continue;
      if (primaryQuery.includes(kt)) { bestKeyBonus = 30; break; }
      if (contextQuery.includes(kt) && bestKeyBonus < 12) bestKeyBonus = 12;
    }
    score += bestKeyBonus;
    const rDomains = getDomainTags(hay);
    let domBonus = 0;
    if (activeDomains) {
      for (const tag of activeDomains) {
        if (rDomains.has(tag)) domBonus += 9;
      }
    }
    if (bgDomains) {
      for (const tag of bgDomains) {
        if ((!activeDomains || !activeDomains.has(tag)) && rDomains.has(tag)) domBonus += 3;
      }
    }
    score += Math.min(18, domBonus);
    const cleanQ = primaryQuery.replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '');
    const seenBg = new Set();
    for (let i = 0; i < cleanQ.length - 1 && i < 320; i++) {
      const bg = cleanQ.slice(i, i + 2);
      if (bg.length === 2 && !seenBg.has(bg)) {
        seenBg.add(bg);
        if (hay.includes(bg)) score += 1.8;
      }
    }
    return score;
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

  function parseTaskTargetDateUtc(scheduleStr, refUtc) {
    const raw = String(scheduleStr || '').trim();
    if (!raw || refUtc === null || refUtc === undefined || isNaN(refUtc)) return null;
    const refDate = new Date(refUtc);
    const refYear = refDate.getUTCFullYear();

    // 1. Explicit full date: 2021年10月5日 / 2021.10.05 / 2021-10-5
    const fullM = raw.match(/(20\d{2})\s*[.年/-]\s*(\d{1,2})\s*[.月/-]\s*(\d{1,2})/);
    if (fullM) {
      const y = Number(fullM[1]), m = Number(fullM[2]), d = Number(fullM[3]);
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        return { utc: Date.UTC(y, m - 1, d), approx: false };
      }
    }

    // 2. Explicit month + day without year: 10月5日
    const mdM = raw.match(/(?<!\d)(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/);
    if (mdM) {
      const m = Number(mdM[1]), d = Number(mdM[2]);
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        let u = Date.UTC(refYear, m - 1, d);
        if (u < refUtc - 120 * 86400000) u = Date.UTC(refYear + 1, m - 1, d);
        return { utc: u, approx: false };
      }
    }

    // 3. Decade-of-month expression: 2021年10月中旬 / 10月上旬 / 10月底
    const decM = raw.match(/(?:(20\d{2})\s*年\s*)?(?<!\d)(\d{1,2})\s*月\s*(初|上旬|中旬|下旬|底|末)/);
    if (decM) {
      const y = decM[1] ? Number(decM[1]) : refYear;
      const m = Number(decM[2]);
      const dayMap = { '初': 3, '上旬': 5, '中旬': 15, '下旬': 25, '底': 28, '末': 28 };
      const d = dayMap[decM[3]] || 15;
      if (m >= 1 && m <= 12) {
        let u = Date.UTC(y, m - 1, d);
        if (!decM[1] && u < refUtc - 120 * 86400000) u = Date.UTC(refYear + 1, m - 1, d);
        return { utc: u, approx: true };
      }
    }
    return null;
  }

  function buildBackgroundTaskClockGuard(db, opts = {}) {
    if (!db || typeof collectUnifiedTasks !== 'function') return [];
    const unified = collectUnifiedTasks(db);
    const allActive = unified.active || [];
    const coreTasks = allActive.filter(t => t.source !== 'agenda');
    const pendingGateTasks = allActive.filter(t => t.status === '待决请示');
    if (!coreTasks.length && !pendingGateTasks.length) return [];

    const previewStr = String(opts.timeSkipPreview || '');
    const exactM = previewStr.match(/精确跨度=(\d+)天/);
    const fuzzyDeltas = [...previewStr.matchAll(/→跨(\d+)天/g)].map(m => Number(m[1])).filter(isFinite);
    let plannedJumpDays = exactM
      ? Number(exactM[1])
      : (fuzzyDeltas.length ? Math.round((Math.min(...fuzzyDeltas) + Math.max(...fuzzyDeltas)) / 2) : 0);
    if (!plannedJumpDays && opts.isTimeSkip) {
      plannedJumpDays = 3;
    }

    const projectedUtc = (db.currentUtc !== null && db.currentUtc !== undefined && !isNaN(db.currentUtc))
      ? (db.currentUtc + plannedJumpDays * 86400000)
      : null;

    const dueItems = [];
    for (const t of coreTasks) {
      if (t.status === '待决请示') continue; // HARD GATE: never auto-advance tasks paused for player decision!
      const ageDays = getRecordAgeDays(t.updatedDate, db.currentUtc);
      const baseAge = (ageDays !== null && ageDays > 0) ? ageDays : 0;
      const totalElapsed = baseAge + plannedJumpDays;
      const targetInfo = parseTaskTargetDateUtc(t.schedule, db.currentUtc);
      const daysToTarget = (targetInfo && projectedUtc !== null)
        ? Math.round((targetInfo.utc - projectedUtc) / 86400000)
        : null;
      const isDueOrOverdue = daysToTarget !== null && daysToTarget <= 0;
      const isApproachingDue = daysToTarget !== null && daysToTarget > 0 && daysToTarget <= 3 && (plannedJumpDays >= 1 || !targetInfo.approx);
      if (totalElapsed >= 2 || plannedJumpDays >= 1 || isDueOrOverdue || isApproachingDue) {
        dueItems.push({
          task: t,
          elapsed: Math.max(1, totalElapsed),
          daysToTarget,
          dueUrgency: isDueOrOverdue ? 2 : (isApproachingDue ? 1 : 0)
        });
      }
    }
    if (!dueItems.length && !(plannedJumpDays >= 1 && pendingGateTasks.length)) return [];

    const isSynClock = (r) => typeof isSyntheticId === 'function'
      ? isSyntheticId(r)
      : (Boolean(r && r._synthetic) || /^[A-Z]{1,2}9\d{3,}$/.test(String(r?.id || r || '')));
    const pendingClause = pendingGateTasks.length
      ? `；④【待决冻结锁】：${pendingGateTasks.slice(0, 4).map(t => `${t.id && t.source !== 'team_exp' && !isSynClock(t) ? '[' + t.id + ']' : ''}${t.title}`).join('、')} 现处「待决请示」门禁态，本轮未获玩家明确拍板前严禁擅自代签协议、代拨底牌或自动结项`
      : '';
    if (!dueItems.length) {
      return [`【⏸️ 在途待决事项防越权冻结锁】${pendingClause.slice(1)}！`];
    }

    dueItems.sort((a, b) => (b.dueUrgency - a.dueUrgency) || (b.elapsed - a.elapsed));
    const itemDesc = dueItems.slice(0, 7).map(({ task: t, elapsed, daysToTarget, dueUrgency }) => {
      const idStr = (t.id && t.source !== 'team_exp' && !isSynClock(t)) ? `[${t.id}]` : '';
      const tblHint = t.source === 'site_wip' ? 'SITE' : (t.source === 'team_exp' && t.id ? `TASK并更新[${t.id}]TEAM_MIL` : 'TASK');
      const dueNote = dueUrgency === 2
        ? '·⏰已达/越过排期节点(须落地结项COMPLETE|TASK或明示延误)'
        : (dueUrgency === 1 ? `·临近排期节点(距目标约${daysToTarget}天)` : '');
      return `${idStr}${t.title}(${t.category}·距上次更新已流逝约${elapsed}天·现态:${t.progress}${t.schedule ? '·排期:' + sliceAtBoundary(t.schedule, 22, 10) : ''}${dueNote}→同步${tblHint})`;
    }).join('；');

    const EXPLICIT_PROGRESS_REVIEW_RE = /(?:联席(?:例会|大会|会议)|(?:召开|召集)[^。！？\n]{0,14}(?:例会|会议|汇报会)|(?:汇报|汇总|盘点|调阅|查看|听取)[^。！？\n]{0,16}(?:全局|各线|所有|全部|各项|全境)[^。！？\n]{0,12}(?:进度|工程|任务|在建|排期)|全局进度(?:汇报|盘点|总览))/;
    const isExplicitProgressReview = EXPLICIT_PROGRESS_REVIEW_RE.test(String(opts.resolvedQuery || ''));
    const proseRollCallRule = isExplicitProgressReview
      ? '②【全局盘点/例会特许放行】：玩家本轮主动要求汇总全局进度或召开例会，允许通过会议主管发言或终端投屏自然呈现各线核心进展（仍须保持真人语态与叙事节奏，禁直接粘贴系统规则术语）'
      : '②【正文反政绩周报流水账硬锁】：凡玩家本轮未亲临现场且未发生重大竣工里程碑或突发险情的后台工程、例行周日疫苗与常规口岸接纳，一律静默更新至 apoc-news / apoc-world 与 apoc-delta，绝对禁止在正文中段逐条点名播报“A工程推至X%、B工程推至Y%、疫苗达Z剂、人口达W人”的工作总结流水账，亦严禁把“某待决事项保持冻结、下属有分寸未催问”这类系统规则写进小说正文（须把85%以上正文篇幅留给当轮主镜头现场的感官细节与人物双向对手戏）';

    return [
      `【⏰ 全局在途任务与工程后台推进钟（数据层按日历同步，正文严禁报百分比流水账！）】：算入本轮时间跨度后，以下已授权事项距上次刷新已流逝多日——${itemDesc}。执行铁律：①仅限已获授权的常规行军测绘、铺轨基建、试制生产、练兵与既有定额易货按真实日进度推进，并于 apoc-delta 输出 UPSERT | TASK（固定土木/铁轨同步更新 UPSERT | SITE，100%竣工则转正或 COMPLETE | TASK）；${proseRollCallRule}；③【越权分水岭硬停表】：凡遇首次接触未知势力/外交许诺、突发强敌或战损风险、需动用空间底牌/重火基数、核心主官任免或路线战略改道，严禁在跨期正文替主角代发无线电拍板，须停在分叉前夕将 TASK 标为「待决请示」浮出至 apoc-news 与底部 1~3 行动卡${pendingClause}！`
    ];
  }

  function buildActionCardCooldownGuard(db, opts = {}) {
    const hist = Array.isArray(db?.recent_act_history) ? db.recent_act_history : [];
    if (!hist.length && !(Array.isArray(opts.recentAiMsgs) && opts.recentAiMsgs.length >= 2)) return [];
    const curLocText = String(opts.curLocText || '');
    const parsed = opts.parsedSel || opts.parsedAction || (opts.userQuery ? parseActionCardSelection(opts.userQuery, opts.prevAiMes || '', db) : null);
    const selectedNums = new Set((opts.selectedNums || parsed?.selectedNums || []).map(String));
    const isTimeSkip = Boolean(opts.isTimeSkip);
    const resolvedQuery = String(opts.resolvedQuery || parsed?.resolvedQuery || opts.userQuery || '');
    const lines = [];

    // 1. 1-turn 5/6 card adult-female cooldown + same-night 5->6 active partner exemption (A3) + same-base rotation candidates
    const recent1 = hist.slice(-1);
    const rawCooldown1 = [];
    for (const h of recent1) {
      for (const nm of (h.targets56 || [])) {
        if (!rawCooldown1.includes(nm)) rawCooldown1.push(nm);
      }
    }

    const lookup = buildAdultFemaleAliasLookup(db);
    const activePartnerSet = new Set(Array.isArray(opts.activePartnerNames) ? opts.activePartnerNames.filter(Boolean) : []);
    if (!isTimeSkip || ((selectedNums.has('5') || selectedNums.has('6')) && !selectedNums.has('4'))) {
      if ((selectedNums.has('5') || selectedNums.has('6')) && !parsed?.soloDegraded56) {
        for (const nm of (parsed?.activePartners56 || [])) activePartnerSet.add(nm);
        if (!activePartnerSet.size && resolvedQuery) {
          for (const nm of matchNamedAdultFemales(resolvedQuery, lookup)) activePartnerSet.add(nm);
        }
      } else if (resolvedQuery && (detectNsfwIntent(resolvedQuery) || INTERPERSONAL_INTIMATE_CUE_RE.test(resolvedQuery))) {
        for (const nm of matchNamedAdultFemales(resolvedQuery, lookup)) activePartnerSet.add(nm);
      }
    }

    const exemptPartners = [...activePartnerSet];
    const cooldown1 = rawCooldown1.filter(nm => !activePartnerSet.has(nm));
    const exemptNote = exemptPartners.length
      ? `(注：若本轮正与${exemptPartners.join('、')}处于当晚未跨夜私密现场，6号深度留宿卡豁免冷却可自然续接同一人)`
      : '';

    const activeTeamBlob = [
      ...Object.values(db?.teams_civ || {}).map(t => `${t.leader || ''} ${t.count || ''} ${t.duty || ''}`),
      ...Object.values(db?.teams_mil || {}).map(t => `${t.commander || ''} ${t.strength || ''}`)
    ].join(' ');
    const locSegM = curLocText.match(/[▸►]\s*([^｜|]+)/);
    const rawLocSeg = (locSegM ? locSegM[1] : curLocText).trim();
    const strippedRegion = rawLocSeg
      .replace(/^(?:加拿大|美国|中国|日本|英国|法国|德国|俄罗斯|澳大利亚)[·•\s]*/, '')
      .replace(/^(?:[A-Za-z]{2}省|[\u4e00-\u9fa5]{1,6}(?:省|州|自治区|特别行政区))[·•\s]*/, '')
      .trim();
    const firstSeg = strippedRegion.split(/[·•—\-\s>＞]/)[0].trim();
    const corePlace = typeof extractSettlementPlaceCore === 'function' ? extractSettlementPlaceCore(strippedRegion) : '';
    const cityPrefixM = firstSeg.match(/^([\u4e00-\u9fa5]{2,6}(?:岛|市|城|港|镇|湾|谷|堡))/);
    const locStems = [...new Set([corePlace, cityPrefixM ? cityPrefixM[1] : '', firstSeg].filter(s => s && s.length >= 2))];
    const isSameBaseNpc = (npc) => locStems.length > 0 && locStems.some(st => String(npc?.location || '').includes(st));
    const proseTail = extractPureProseFromAiFloor(opts.prevAiMes || '').slice(-600);
    const isAcuteCombatField = /(?:交火|激战|枪声未歇|尸潮围|阵地血腥|突围途中|战地抢修)/.test(`${curLocText} ${proseTail}`);

    const eligible = Object.values(db?.npcs || {}).filter(n => {
      if (!isPartnerEligibleForIntimacy(n, db)) return false;
      if (isDormantPreOutbreakContact(n, db, activeTeamBlob)) return false;
      const rel = extractRelationNum(n.score);
      return rel >= 45 || hasNsfwContent(n.nsfw);
    });
    const last56FloorByName = new Map();
    for (const h of hist) {
      for (const nm of (h.targets56 || [])) last56FloorByName.set(nm, h.floor || 0);
    }
    const nonCooling = eligible.filter(n => !cooldown1.includes(n.name) && !activePartnerSet.has(n.name)).sort((a, b) => {
      const aSame = isSameBaseNpc(a) ? 1 : 0;
      const bSame = isSameBaseNpc(b) ? 1 : 0;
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
    const allSameBaseEligible = isAcuteCombatField ? [] : eligible.filter(isSameBaseNpc);
    const sameBaseCands = isAcuteCombatField ? [] : nonCooling.filter(isSameBaseNpc);
    const sameBaseActiveOrCooling = allSameBaseEligible.length > 0;
    const ownedBaseStemsHere = typeof extractOwnedBaseStems === 'function' ? extractOwnedBaseStems(db) : [];
    const isAtOwnedBase = !isAcuteCombatField && locStems.length > 0 && (
      ownedBaseStemsHere.some(os => os.length >= 2 && locStems.some(ls => os.includes(ls) || ls.includes(os))) ||
      Boolean(db?.player_ledger?.home && locStems.some(ls => String(db.player_ledger.home).includes(ls)))
    );
    const formalSameBasePartners = allSameBaseEligible.filter(n => /(?:正式伴侣|伴侣|妻子|夫人|丈夫|未婚妻|未婚夫|恋人|女友|男友)/.test(`${n.score || ''} ${n.role || ''}`));
    const otherHighIntimateSameBase = allSameBaseEligible.filter(n => !formalSameBasePartners.includes(n) && (hasNsfwContent(n.nsfw) || extractRelationNum(n.score) >= 70));
    const soleMonogamousPartner = (!isAcuteCombatField && (
      (allSameBaseEligible.length === 1) ||
      (formalSameBasePartners.length === 1 && otherHighIntimateSameBase.length === 0)
    )) ? (formalSameBasePartners[0] || allSameBaseEligible[0]) : null;

    if (cooldown1.length > 0 || exemptPartners.length > 0) {
      if (cooldown1.length > 0) {
        const cdStr = `${cooldown1.join('、')}${exemptNote ? ' ' + exemptNote : ''}`;
        if (soleMonogamousPartner && cooldown1.includes(soleMonogamousPartner.name)) {
          lines.push(`行动卡5/6专一伴侣场景轮换锁（当前同驻地唯一亲密伴侣为 ${soleMonogamousPartner.name}，豁免跨人强换以保护专一感情线；本轮5/6卡允许 ${soleMonogamousPartner.name} 续登，但必须100%切换全新生活场景、时段与互动切口，严禁复刻上轮相同场地/泡汤/夜宵桥段；另一张卡也可安排独处休整或日常新切面）`);
        } else if (sameBaseCands.length >= 2) {
          const topCands = sameBaseCands.slice(0, 5).map(n => n.name);
          lines.push(`行动卡5/6冷却锁（上一轮已登5/6，本轮5/6禁连续重复）：${cdStr}｜同驻地优先轮换候选：${topCands.join('、')}（切入多元私人生活场景，勿连轮温泉泡汤或提公文账本字眼）`);
        } else if (sameBaseCands.length === 1) {
          lines.push(`行动卡5/6冷却锁（上一轮已登5/6，本轮5/6禁连续重复）：${cdStr}｜当前同驻地可轮换候选：${sameBaseCands[0].name}（另一张卡须退化为就地独处休整或当地新见闻，严禁强塞跨城折返主基地行程）`);
        } else if (locStems.length > 0) {
          if (isAtOwnedBase) {
            lines.push(`行动卡5/6防复读与据点锁（上一轮已登5/6，本轮5/6禁连续重复：${cdStr}；当前自有据点（${locStems[0]}）暂无其他同驻地可轮换伴侣，本轮5/6卡须退化为据点内独处休整、个人雅好或领地烟火新见闻，严禁瞬移异地角色）`);
          } else {
            lines.push(`行动卡5/6防复读与驻地锁（上一轮已登5/6，本轮5/6禁连续重复：${cdStr}；当前外勤/战地现场无其他同驻地常驻亲密对象，本轮5/6卡须100%退化为前线独处休整、夜巡或当地新见闻，严禁强塞跨城专机折返主基地或瞬移异地角色）`);
          }
        } else if (nonCooling.length >= 1) {
          const topCands = nonCooling.slice(0, 5).map(n => n.name);
          lines.push(`行动卡5/6冷却锁（上一轮已登5/6，本轮5/6禁连续重复）：${cdStr}｜可轮换候选：${topCands.join('、')}（切入多元私人生活场景，禁跨城瞬移）`);
        } else {
          lines.push(`行动卡5/6防复读（上一轮已登5/6，本轮5/6禁连续重复：${cdStr}；可用候选较少时优先转入独处休整/寻访新契机）`);
        }
      } else if (exemptNote) {
        if (sameBaseCands.length >= 1 && !soleMonogamousPartner) {
          const topCands = sameBaseCands.slice(0, 5).map(n => n.name);
          lines.push(`行动卡5/6轮换与续接提示：${exemptNote}｜其余卡位同驻地优先轮换候选：${topCands.join('、')}（切入多元私人生活场景，勿连轮温泉泡汤）`);
        } else {
          lines.push(`行动卡5/6轮换与续接提示：${exemptNote}`);
        }
      }
    } else if (locStems.length > 0 && eligible.length > 0 && !sameBaseActiveOrCooling) {
      if (isAtOwnedBase) {
        lines.push(`行动卡5/6据点驻地锁：当前自有据点（${locStems[0]}）暂无常驻亲密对象在场，本轮5/6卡须退化为据点内独处休整、个人训练或日常新见闻，严禁跨城瞬移异地角色！`);
      } else {
        lines.push(`行动卡5/6外勤驻地硬锁：主角当前身处外勤/战地现场（${locStems[0]}），现场无已识常驻亲密对象同驻地，本轮5/6卡必须100%退化为前线独处休整、夜巡打磨或当地新见闻，严禁生成跨城折返主基地泡温泉/留宿卡！`);
      }
    }

    // 1B. Dynamic 3-turn 5/6 card scene-motif anti-homogenization guard (O5 — zero static WB bloat)
    if (!isAcuteCombatField) {
      const recentPool = [...(Array.isArray(opts.recentAiMsgs) ? opts.recentAiMsgs : [])];
      if (opts.prevAiMes && recentPool[recentPool.length - 1] !== opts.prevAiMes) recentPool.push(opts.prevAiMes);
      const last3Floors = recentPool.slice(-3);
      if (last3Floors.length >= 2) {
        const MOTIFS_56 = [
          { label: '壁炉火光', re: /壁炉|炉火|松木轻爆/ },
          { label: '林道/石板小径散步', re: /林道|林荫|红雪松[^，。；\n]{0,8}(?:坡道|小径|道)|石板(?:道|小径)/ },
          { label: '热茶/热可可/酒类饮品', re: /热茶|焙茶|热可可|意式浓缩|咖啡|热红酒|清酒|小酌/ },
          { label: '杏仁酥/烘焙糕点', re: /杏仁酥|曲奇|糕点|烤点心|面包坊/ },
          { label: '天穹花园/阳光房', re: /天穹(?:玻璃)?花园|阳光房/ }
        ];
        const overusedMotifs = [];
        for (const mf of MOTIFS_56) {
          let hitFl = 0;
          for (const flTxt of last3Floors) {
            const c5 = ((String(flTxt || '').match(/```5\s*([\s\S]*?)```/) || [])[1] || '');
            const c6 = ((String(flTxt || '').match(/```6\s*([\s\S]*?)```/) || [])[1] || '');
            if (mf.re.test(`${c5} ${c6}`)) hitFl++;
          }
          if (hitFl >= 2) overusedMotifs.push(mf.label);
        }
        if (overusedMotifs.length > 0) {
          lines.push(`行动卡5/6场景意象换新锁：近3轮5/6卡已连续高频使用【${overusedMotifs.join('、')}】，本轮5/6号卡须彻底避开上述意象，改切入其他鲜活生活场景（如手作工坊/暗房、温室果蔬采摘、琴房黑胶/书房对弈、室内靶场/机库夜检、私厨共同下厨正餐、游艇甲板/海钓或医务理疗等）`);
        }
      }
    }

    // 2. Unchosen 1~3 card stale-pitch detector (excludes prior chosen cards, strips shared place stems, & exempts 待决请示 gates!)
    const lastRec = hist[hist.length - 1];
    const prevRecs = hist.slice(0, -1);
    if (lastRec && Array.isArray(lastRec.cards13) && lastRec.cards13.length) {
      const unchosen = lastRec.cards13.filter(c => c && !selectedNums.has(String(c.num)));
      if (unchosen.length) {
        const sharedPlaceStems = [...new Set([...ownedBaseStemsHere, ...locStems].filter(s => s && s.length >= 2))].sort((a, b) => b.length - a.length);
        const stripSharedPlacesForPitch = (txt) => {
          let outS = String(txt || '');
          for (const st of sharedPlaceStems) {
            if (outS.includes(st)) outS = outS.split(st).join('');
          }
          return outS;
        };
        const pendingTaskTitles = (typeof collectUnifiedTasks === 'function' ? (collectUnifiedTasks(db).active || []) : [])
          .filter(t => t && t.status === '待决请示' && t.title)
          .map(t => stripSharedPlacesForPitch(t.title));
        const chosenMap = (db && db._actChosenByFloor && typeof db._actChosenByFloor === 'object') ? db._actChosenByFloor : {};

        const formatted = unchosen.map(c => {
          const cleanPitch = stripSharedPlacesForPitch(c.text);
          const isPendingDecisionPitch = /(?:待决|请示|拍板|定夺|核定底|决定是否|抉择)/.test(c.text) ||
            pendingTaskTitles.some(pt => pt.length >= 4 && calcClauseBigramOverlap(cleanPitch, pt) >= 0.35);
          const repeatedBefore = !isPendingDecisionPitch && prevRecs.some(pr => {
            const prChosen = new Set((chosenMap[String(pr?.floor)] || []).map(String));
            return (pr.cards13 || []).some(pc => {
              if (!pc || prChosen.has(String(pc.num))) return false;
              return calcClauseBigramOverlap(cleanPitch, stripSharedPlacesForPitch(pc.text)) >= 0.38;
            });
          });
          const disp = sliceAtBoundary(c.text, 34, 18);
          const badge = isPendingDecisionPitch
            ? '[待决请示项·未拍板前可换切口保留]'
            : (repeatedBefore ? '[已连2轮未选·本轮必撤换!]' : '');
          return `${c.num}号「${disp}」${badge}`;
        });
        lines.push(`上轮未选1~3卡备查（冷落1~2轮须换新支线，禁复推；待决请示项除外）：${formatted.join('；')}`);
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
    const PURE_PLACE_OR_FACILITY_RE = /^[\u4e00-\u9fa5A-Za-z0-9·-]{2,18}(?:高楼|大楼|主楼|副楼|主厅|大厅|办公楼|研究站|研究院|研究所|实验室|指挥部|指挥大楼|监听室|会议室|办公室|机房|营区|基地|医院|总院|学院|学校|银行|总署|船厂|船坞|农场|牧场|工坊|电站|水厂|电台|电视台|港口?|枢纽|码头|机场|海岸|海峡|河谷|岛|市|省|县|镇|广场|街|航次|民兵|哨所|防线|战区|营地|厂区|车间|仓库|车站|镇区|城区|辖区|实控)(?:[一二三四五六七八九十\d]+[层栋号]|[东西南北中][翼区段侧]|内部?|外围?)?$/;
    const QTY_HEADCOUNT_NOISE_RE = /^(?:\d+(?:\.\d+)?|[一二三四五六七八九十两百千万]+)\s*(?:名|个|位|人|层|栋|座|辆|架|艘|台|套|支|批|把|发|吨|公斤|公里|米|英亩|兆瓦|千瓦|万|亿)/;
    const TRANSLIT_NAME_RE = /^[\u4e00-\u9fa5·]{2,9}$/;
    const FOREIGN_SYLLABLE_RE = /[阿艾安奥巴贝比博布伯查达德迪杜多尔法菲弗福盖格哈赫霍加杰金卡凯克科拉兰雷里利林卢鲁罗洛马迈麦梅蒙米摩莫姆穆纳内尼诺帕佩皮普奇乔丘萨塞森沙斯苏塔泰特托瓦维威温沃西希夏亚伊尤约翰泽祖]/g;
    const isForeignTranslitWord = (w) => {
      if (!w || w.length < 2 || w.length > 9 || !TRANSLIT_NAME_RE.test(w)) return false;
      const hits = (w.match(FOREIGN_SYLLABLE_RE) || []).length;
      return hits >= Math.ceil(w.length * 0.65);
    };
    const CLICHE_STYLE_HINT_RE = /(?:轻轻|平稳|准时|稳妥|斜照|无声|静候|停在|厚重|沉入|弥漫|笼罩|泛着|寂静|虚空|识海|午夜|子夜|微触|印记|馈赠|海风|夜风|航标灯|路灯|一触|跨过)/;
    const WORLD_MECHANIC_STOPLIST_RE = /(?:无限储物空间|随身储物空间|时间静止保鲜|每日打卡系统|每日签到系统|离线工程计算|纯体液传播|四十八小时隔离|48小时隔离|高纬度永久冻土|记忆宫殿|战术全景感知|(?:零下|摄氏)[\d一二三四五六七八九十两百点]+(?:摄氏)?度)/;

    const isEntityOrDateNoise = (phrase) => {
      if (/^(?:20\d{2}年|\d{1,2}月\d{1,2}日|[一二三四五六七八九十]{1,2}月[一二三四五六七八九十]{1,3}日|星期[一二三四五六日天]|上午|下午|傍晚|清晨|深夜|凌晨)/.test(phrase)) return true;
      if (WORLD_MECHANIC_STOPLIST_RE.test(phrase)) return true;
      if (!CLICHE_STYLE_HINT_RE.test(phrase)) {
        if (QTY_HEADCOUNT_NOISE_RE.test(phrase)) return true;
        if (PURE_PLACE_OR_FACILITY_RE.test(phrase)) return true;
        // Reject proper-noun / foreign place-name conjunctions (e.g. "奇卡穆斯与麦克布莱德" or sliced "穆斯与麦克布莱德")
        const conjParts = phrase.split(/[与和及、]/).filter(Boolean);
        if (conjParts.length >= 2 && conjParts.every(p => isForeignTranslitWord(p) || sortedEntities.some(e => e.includes(p) || p.includes(e)))) {
          return true;
        }
        const strippedConj = phrase.replace(/[与和及、·\s]/g, '');
        if (strippedConj.length >= 4 && ((strippedConj.match(FOREIGN_SYLLABLE_RE) || []).length / strippedConj.length) >= 0.72) {
          return true;
        }
      }
      for (const ent of sortedEntities) {
        if (ent.includes(phrase)) return true;
      }
      let rem = phrase;
      for (const ent of sortedEntities) {
        if (rem.includes(ent)) rem = rem.split(ent).join('');
      }
      rem = rem.replace(/[\d一二三四五六七八九十两百千万年月日点分时号层栋楼室区东西南北内外中的了着在把将与和及或名个位人]/g, '');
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
            // 2-floor matches must occur in opening/closing 480-char windows (catching templates without flagging active mid-body plot nouns!); mid-body requires >=3 floors
            if (headF >= 2 || tailF >= 2 || totalF >= 3) {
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
      if (picked.length >= 5) break;
      const dup = picked.some(p => {
        if (p.includes(item.phrase) || item.phrase.includes(p)) return true;
        for (let i = 0; i <= item.phrase.length - 4; i++) {
          if (p.includes(item.phrase.slice(i, i + 4))) return true;
        }
        return false;
      });
      if (!dup) picked.push(item.phrase);
    }
    // Also scan quoted dialogue across >=3 recent floors to catch cross-character dialogue catchphrases (>=8 chars so natural polite/tactical phrases aren't gagged)
    if (msgs.length >= 3 && picked.length < 6) {
      const DLG_K = 8;
      const dlgGramMap = new Map();
      for (let fi = 0; fi < msgs.length; fi++) {
        const quotes = (msgs[fi].match(/「([^「」\n]{8,})」/g) || []).map(q => q.slice(1, -1));
        const seenDlg = new Set();
        for (const qt of quotes) {
          for (const cl of qt.split(/[。！？!?；;，,：:—…]+/).map(c => c.trim()).filter(c => c.length >= DLG_K)) {
            for (let i = 0; i <= cl.length - DLG_K; i++) {
              const g = cl.slice(i, i + DLG_K);
              if (seenDlg.has(g)) continue;
              seenDlg.add(g);
              if (!dlgGramMap.has(g)) dlgGramMap.set(g, new Set());
              dlgGramMap.get(g).add(fi);
            }
          }
        }
      }
      for (const [g, fSet] of dlgGramMap.entries()) {
        if (picked.length >= 6) break;
        if (fSet.size >= 3 && !isEntityOrDateNoise(g) && !picked.some(p => p.includes(g) || g.includes(p))) {
          picked.push(g);
        }
      }
    }
    return picked;
  }

  function buildPrevTurnHotContinuity(prevAiMes, opts = {}) {
    const raw = String(prevAiMes || '');
    const isTimeSkip = Boolean(opts && opts.isTimeSkip);
    const resolvedQuery = String((opts && opts.resolvedQuery) || '');
    const identityLock = String((opts && opts.identityLock) || '');
    const omitDuplicateIdentity = Boolean(opts && opts.omitDuplicateIdentity);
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
        (!omitDuplicateIdentity && identityLock) ? `固定身份:${identityLock}` : '',
        phys ? `生理衣着:${phys}` : '',
        goal ? `目标:${goal}` : ''
      ].filter(Boolean);
      if (sParts.length) bits.push(`主角即时态：${sParts.join(' ｜ ')}`);
    } else if (!omitDuplicateIdentity && identityLock) {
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
    const activeDomains = getDomainTags(resolvedQuery);
    const bgDomains = getDomainTags(recentContext.slice(-800));

    const coPresentNames = extractCoPresentNpcNames(prevAiMes);
    const timeSkipPreview = computeTimeSkipPreview(db, resolvedQuery);
    const isTimeSkipTurn = Boolean(timeSkipPreview);
    const barLocM = prevAiMes.match(/<div\b[^>]*class=["'][^"']*\b(?:custom-)?apoc-bar\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    const curLocText = barLocM ? barLocM[1].replace(/<[^>]+>/g, '') : '';
    const l1 = buildL1Index(db, {
      curLocText,
      resolvedQuery,
      coPresentNames,
      frozenBaselineDb: opts.frozenBaselineDb || null,
      frozenBaselineCutFloor: opts.frozenBaselineCutFloor
    });
    const hasFrozenL1 = Boolean(opts.frozenBaselineDb && !isDbEmpty(opts.frozenBaselineDb));
    const isSynL2 = (r) => typeof isSyntheticId === 'function'
      ? isSyntheticId(r)
      : (Boolean(r && r._synthetic) || /^[A-Z]{1,2}9\d{3,}$/.test(String(r?.id || r || '')));
    const idPfx = (r) => (r && r.id && !isSynL2(r)) ? `[${r.id}] ` : '';
    let fullNsfwNpcNames = new Set();

    const BLACKBOX_ASSET_RE = /(?:地下B[1-9]|秘密|绝密|极轨|轨道卫星|星穹|储物空间|随身空间|时间静止|振金|冷核聚变|重核聚变)/;

    const fmtNpc = (n) => {
      const allowAdultNsfw = nsfwOpen && !isMinorNpc(n) && fullNsfwNpcNames.has(n.name);
      const speechGuide = buildNpcSpeechGuide(n, { nsfwOpen: allowAdultNsfw });
      const isAdultFem = isPartnerEligibleForIntimacy(n, db);
      const displayScore = (!isAdultFem || (!hasNsfwContent(n.nsfw) && extractRelationNum(n.score) < 60))
        ? String(n.score || '-').replace(/[（(]未定名分[）)]/g, '').trim() || '-'
        : (n.score || '-');
      let line = `  - [人物] ${idPfx(n)}${n.name}｜${n.genderAge || '-'}｜人种:${n.heritage || '依出身自然推演'}｜${n.role || '-'}｜所属:${n.org || '-'}｜${displayScore}｜战力:${n.tier || 'E'}｜位置:${n.location || '-'}`;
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
        const softenNsfwSlotForPrompt = (s) => String(s || '')
          .replace(/(?:淫水|淫液)/g, '温润水泽')
          .replace(/潮吹/g, '剧烈战栗')
          .replace(/(?:骚穴|嫩穴|小穴|蜜穴|肉穴)/g, '私密深处')
          .replace(/(?:阴蒂|花核)/g, '敏感核心')
          .replace(/(?:阴唇|外阴|阴阜)/g, '私密轮廓')
          .replace(/(?:阴毛|白虎)/g, '修整洁净')
          .replace(/(?:肉棒|鸡巴|阴茎|龟头)/g, '炽热轮廓')
          .replace(/(?:口交|深喉|口爆|吞精|颜射|内射|射精|溢精)/g, '亲密契合')
          .replace(/(?:浪叫|淫语|淫态)/g, '低哑情动');
        const ns = n.nsfw;
        const pLines = [];
        for (const p of NSFW_PART_SCHEMA) {
          if (ns.parts && ns.parts[p.key]) pLines.push(`      · ${p.label}：${softenNsfwSlotForPrompt(ns.parts[p.key])}`);
        }
        if (ns.anatomy) pLines.push(`      · 补充特征：${softenNsfwSlotForPrompt(ns.anatomy)}`);
        pLines.push(`      · 亲密进展与名分锁：${formatNsfwStageDisplay(ns) || '依当前关系推进(未亲口确立名分禁封伴侣)'}`);
        if (ns.traits) pLines.push(`      · 专属偏好与默契：${softenNsfwSlotForPrompt(ns.traits)}`);
        const scCnt = Number(ns.sceneCount) || 1;
        const relN = extractRelationNum(n.score);
        const hasTitle = /(?:正式伴侣|女友|妻子|夫人|未婚妻)/.test(`${n.score || ''} ${ns.stage || ''}`);
        const phaseAnchor = relN < 45
          ? '依附博弈期（低情感高依附·写出权衡与防备松动）'
          : (scCnt <= 2
            ? `渐熟期（累计${scCnt}次·保留些许生涩反差与偏好探索，禁当成首次重写）`
            : `深度默契期（累计${scCnt}次·熟稔迎合与主动互动${hasTitle ? '' : '，未定名分时保留一丝克制留白'}，禁当成首次重写）`);
        pLines.push(`      · 亲密阶段锚点：${phaseAnchor}`);
        line += `\n    [私密详档·已解锁]\n${pLines.join('\n')}`;
      } else if (allowAdultNsfw && isPartnerEligibleForIntimacy(n, db)) {
        const relN = extractRelationNum(n.score);
        const initAnchor = relN < 45 ? '低关系初探（重心理权衡与边界试探，禁无故倒贴）' : '初探期（0次·重心理防线松动与试探分寸）';
        line += `\n    [待建库私密档案：${initAnchor}；若本轮实际发生深度亲密进展，apoc-npcs 保持常规4行免列生理表，仅在 apoc-delta 用12列 私密 | NPC 静默建库]`;
      }
      return line;
    };
    const fmtTeamCiv = (t) => `  - [民事团队] ${idPfx(t)}${t.name}（${t.category}）｜负责:${t.leader || '-'}｜编制:${t.count || '-'}｜驻地:${t.location || '-'}｜职能:${t.duty || '-'}｜状态:${t.state || '在岗'}`;
    const fmtTeamMil = (t) => `  - [武装团队] ${idPfx(t)}${t.name}（${t.branch}）｜主官:${t.commander || '-'}｜兵力:${t.strength || '-'}｜驻防:${t.deployment || '-'}${t.duty ? '｜职责:' + t.duty : ''}｜装备:${t.gear || '-'}｜状态:${t.readiness || '战备'}`;
    const fmtEqCiv = (e) => {
      const spTag = (typeof isPersonalSpaceEquip === 'function' && isPersonalSpaceEquip(e)) ? '［个人随身空间］' : '';
      const bbTag = BLACKBOX_ASSET_RE.test(`${e.model || ''} ${e.location || ''} ${e.spec || ''}`) ? '［黑箱底牌·未授权NPC仅知脱敏代称］' : '';
      return `  - [民用设备] ${idPfx(e)}${e.model} × ${e.count}（${e.category}）｜规格:${e.spec || '标准在役'}｜位置:${e.location || '-'}${spTag}${bbTag}`;
    };
    const fmtEqMil = (e) => {
      const spTag = (typeof isPersonalSpaceEquip === 'function' && isPersonalSpaceEquip(e)) ? '［个人随身空间］' : '';
      const bbTag = BLACKBOX_ASSET_RE.test(`${e.model || ''} ${e.location || ''} ${e.loadout || ''}`) ? '［黑箱底牌·未授权NPC仅知脱敏代称］' : '';
      return `  - [军用设备] ${idPfx(e)}${e.model} × ${e.count}（${e.category}${e.originCiv ? '·民改军' : ''}）｜挂载:${e.loadout || '制式列装'}｜部署:${e.location || '-'}${spTag}${bbTag}`;
    };
    const fmtSite = (s) => `  - [${s.stage === 'wip' ? '在建/在途(禁作实景)' : '已落成实景'}] ${idPfx(s)}${s.siteName} · ${s.zoneName}：${s.detail}`;
    const fmtNode = (n) => `  - [周边节点] ${idPfx(n)}${n.name}（${n.vector || '-'}）｜威胁：${n.threat || '-'}｜设施：${n.assets || '-'}｜状态：${n.status || '已探明'}`;
    const fmtChron = (c) => `  - [历史纪事 ${c.id}] ${c.date}（${c.place}）：${c.summary}`;

    const femaleLookup = buildAdultFemaleAliasLookup(db);
    const allAliasLookup = buildAllActiveNpcAliasLookup(db);
    const activeTeamBlobForL2 = [
      ...Object.values(db.teams_civ).map(t => `${t.leader || ''} ${t.count || ''} ${t.duty || ''}`),
      ...Object.values(db.teams_mil).map(t => `${t.commander || ''} ${t.strength || ''}`)
    ].join(' ');
    const rawCurLocSeg = ((curLocText.match(/[▸►]\s*([^｜|]+)/) || [])[1] || curLocText)
      .replace(/^(?:加拿大|美国|中国|日本|英国|法国|德国|俄罗斯|澳大利亚)[·•\s]*/, '')
      .replace(/^(?:[A-Za-z]{2}省|[\u4e00-\u9fa5]{1,6}(?:省|州|自治区|特别行政区))[·•\s]*/, '')
      .trim();
    const curPlaceStem = typeof extractSettlementPlaceCore === 'function' ? extractSettlementPlaceCore(rawCurLocSeg) : rawCurLocSeg.split(/[·•—\-\s>＞]/)[0].trim();
    const homePrimaryStem = (db.player_ledger?.home || '').split(/[·•\s]/)[0].slice(0, 4);

    // Save-agnostic unique short callsign lookup for all teams (segFreq === 1 filters out shared faction/base prefixes automatically!)
    const buildUniqueTeamAliasMap = (targetDb) => {
      const allTeams = [...Object.values(targetDb.teams_mil || {}), ...Object.values(targetDb.teams_civ || {})].filter(t => t && t.name);
      const candsByKey = new Map();
      const freq = new Map();
      const TEAM_ROLE_SPLIT_RE = /(?:跨陆|全地形|远征|合成|装甲|机械化|陆域|海上|航空|防务|联合|独立|民兵|特遣|先遣|侦察|护航|车队|编队|舰队|分队|支队|大队|中队|小组|部队|警务|消防|行政|商业|医疗|科研|工业|工坊|工程)/;
      for (const t of allTeams) {
        const nm = String(t.name || '').trim();
        const cands = new Set();
        for (const qm of nm.matchAll(/[「『]([^」』]{2,12})[」』]/g)) cands.add(qm[1]);
        for (const om of nm.matchAll(/(第[一二三四五六七八九十\d]+(?:远征|合成|装甲|机械化)?(?:师|旅|团|营|连|舰队|编队|车队|分队|支队))/g)) {
          cands.add(om[1]);
          const shortOrd = om[1].match(/^第[一二三四五六七八九十\d]+[师旅团营连]/);
          if (shortOrd) cands.add(shortOrd[0]);
        }
        const splitIdx = nm.search(TEAM_ROLE_SPLIT_RE);
        if (splitIdx >= 2 && splitIdx <= 6) {
          const lead = nm.slice(0, splitIdx).replace(/[·•\s]+$/, '');
          if (lead.length >= 2) cands.add(lead);
        }
        candsByKey.set(nm, [...cands]);
        for (const c of cands) freq.set(c, (freq.get(c) || 0) + 1);
      }
      const uniqueMap = new Map();
      for (const [nm, cands] of candsByKey.entries()) {
        uniqueMap.set(nm, cands.filter(c => freq.get(c) === 1));
      }
      return uniqueMap;
    };
    const uniqueTeamAliases = buildUniqueTeamAliasMap(db);
    const buildEquipDirectTokens = (e) => {
      const rawModel = String(e.model || '').trim();
      const baseNoParen = rawModel.replace(/[（(][^）)]*[）)]/g, '').trim();
      const qNames = [...rawModel.matchAll(/[「『]([^」』]{2,14})[」』]/g)].map(m => m[1]);
      const baseShort = qNames.map(q => q.replace(/-[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ\d]+型?$/, '').trim()).filter(x => x.length >= 2);
      const tailM = baseNoParen.match(/([\u4e00-\u9fa5]{3,10})$/);
      const tailNoun = tailM ? tailM[1] : '';
      return [...new Set([e.id && !isSynL2(e) ? e.id : '', rawModel, baseNoParen, ...qNames, ...baseShort, tailNoun].filter(x => x && x.length >= 2))];
    };

    const selCardNumsL2 = (parsedSel.selectedNums || []).map(String);
    const isPure56CardTurnL2 = selCardNumsL2.length > 0 && selCardNumsL2.every(n => n === '5' || n === '6');
    const userSuppL2 = resolvedQuery.includes('玩家补充要求：') ? resolvedQuery.split('玩家补充要求：').slice(1).join(' ') : '';
    const hasTechOrMilSuppL2 = Boolean(userSuppL2) && /(?:防卫|合成营|巡逻|清剿|交火|直升机|运输机|跑道|船队|码头|铁路|专列|五轴|CNC|母机|反应堆|聚变|基建|动工|竣工|水电站|大坝|BSL|毒株|测序|温室|农牧|宪章|联席|大会|工坊|车间|研发|蓝图|出征|出行|冬训|冬改|编队|车队)/.test(userSuppL2);

    const hasPluralCueGlobal = /(?:等人|众人|大家|一起|共同|她们|几位|两位|三位|四位|姐妹|几人|一起陪|共侍|双飞|全员)/.test(resolvedQuery);
    const hasTechOrMilQuery = /(?:防卫|合成营|巡逻|清剿|交火|直升机|运输机|跑道|船队|码头|铁路|专列|五轴|CNC|母机|反应堆|聚变|超导|战甲|基建|动工|竣工|水电站|大坝|BSL|毒株|测序|温室|农牧|宪章|联席|大会|工坊|车间|研发|蓝图|港口|舰|矿|产线|远征|出征|出行|起程|冬训|冬改|编队|车队|路线|排期|制定[^\n]{0,8}(?:目标|计划|方案|方向)|调兵|采购|扩建|修|造|查|巡|视察|检阅|汇报|开会|部署|出动|搜刮|突围|交易|部队|战备|武器|军火|弹药|厨房|主厨|食堂|口粮|罐头)/.test(resolvedQuery);
    const isPure1v1Nsfw = nsfwOpen && ((isPure56CardTurnL2 && !hasTechOrMilSuppL2) || (!hasPluralCueGlobal && !hasTechOrMilQuery));

    const PERSONAL_SPACE_INTENT_RE = /(?:(?:随身|储物|静止|次元)空间|空间(?:里|内|库|底牌|取出|拿出|清点|盘点|启封|调出)|我的库|自己的库|个人库|压箱底|换装战甲|着甲|穿甲|战甲|护盾|原型机|原锭|原生振金|钯铱|超导丝)/;
    const allStEntriesL2 = typeof partitionEquipTables === 'function' ? partitionEquipTables(db).superTech : [];
    const allStItemsL2 = allStEntriesL2.map(x => x.item);
    const parseStGenNumL2 = (g) => {
      const s = String(g || '').trim().toUpperCase();
      const map = { 'Ⅰ': 1, 'I': 1, 'Ⅱ': 2, 'II': 2, 'Ⅲ': 3, 'III': 3, 'Ⅳ': 4, 'IV': 4, 'Ⅴ': 5, 'V': 5, 'Ⅵ': 6, 'VI': 6, 'Ⅶ': 7, 'VII': 7, 'Ⅷ': 8, 'VIII': 8, 'Ⅸ': 9, 'IX': 9, 'Ⅹ': 10, 'X': 10 };
      if (map[s]) return map[s];
      const n = parseInt(s, 10);
      return isNaN(n) ? 0 : n;
    };
    const isStationaryHomeGridL2 = (eq) => {
      if (!eq) return false;
      const locSpec = `${eq.location || ''} ${eq.spec || ''} ${eq.loadout || ''}`;
      const cntBlob = `×${String(eq.count || '').trim()} ${locSpec}`;
      return /(?:主岛|大本营|园区|环岛|固定防线)/.test(locSpec) || /×\s*[4-9]\d\s*套/.test(cntBlob);
    };
    const stPeersByStemL2 = (() => {
      const m = new Map();
      for (const entry of allStEntriesL2) {
        const qList = [...String(entry.item?.model || '').matchAll(/[「『]([^」』]{2,14})[」』]/g)].map(x => x[1]);
        for (const qn of qList) {
          const gm = qn.match(/^(.+?)-([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩIVX\d]+)型?$/i);
          if (!gm) continue;
          const st = gm[1].trim();
          if (st.length < 2) continue;
          if (!m.has(st)) m.set(st, []);
          m.get(st).push({ item: entry.item, isMil: Boolean(entry.isMil), gen: gm[2], genNum: parseStGenNumL2(gm[2]) });
        }
      }
      return m;
    })();
    const matchGearQL2 = (gearStr, qn, itemRef, isMilRef) => {
      if (!gearStr || !qn) return false;
      if (gearStr.includes(qn)) return true;
      const genM = qn.match(/^(.+?)-([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩIVX\d]+)型?$/i);
      if (!genM) return false;
      const stem = genM[1].trim();
      const gen = genM[2];
      if (stem.length < 2 || !gearStr.includes(stem)) return false;
      const og = gearStr.match(new RegExp(`${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[-—]?([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩIVX\\d]+)型?`, 'i'));
      if (og) return og[1] === gen;
      const peers = stPeersByStemL2.get(stem) || [];
      const hasDistinctGens = peers.some(p => p.gen !== gen);
      if (hasDistinctGens && isStationaryHomeGridL2(itemRef)) {
        const myGenNum = parseStGenNumL2(gen);
        const supersededByTactical = peers.some(p =>
          p.item !== itemRef && (
            !isStationaryHomeGridL2(p.item) ||
            p.genNum > myGenNum ||
            (p.isMil && !isMilRef)
          )
        );
        if (supersededByTactical) return false;
      }
      return true;
    };
    const hasPersonalSpaceAssets = Boolean(db?._hasStorageSpace) || (typeof isPersonalSpaceEquip === 'function' && [...Object.values(db.equips_mil || {}), ...Object.values(db.equips_civ || {})].some(e => isPersonalSpaceEquip(e)));
    const personalSpaceIntent = hasPersonalSpaceAssets && PERSONAL_SPACE_INTENT_RE.test(resolvedQuery);

    // Check direct operational entity hits BEFORE deciding isCasualSoloTurn (fixes vacuous-truth bug when activeDomains is empty!)
    const directTeamHitInQuery = [...Object.values(db.teams_mil || {}), ...Object.values(db.teams_civ || {})].some(t => {
      if (!t || !t.name) return false;
      const al = uniqueTeamAliases.get(t.name) || [];
      return resolvedQuery.includes(t.name) || (t.id && resolvedQuery.includes(t.id)) || al.some(a => resolvedQuery.includes(a));
    });
    const directHitStItems = allStItemsL2.filter(item =>
      buildEquipDirectTokens(item).some(tk => tk.length >= 2 && resolvedQuery.includes(tk))
    );
    const directSuperTechHitInQuery = directHitStItems.length > 0;
    const unifiedActiveTasksL2 = typeof collectUnifiedTasks === 'function' ? (collectUnifiedTasks(db).active || []) : [];
    const hitActiveTasksL2 = unifiedActiveTasksL2.filter(tk => {
      if (!tk || !tk.title) return false;
      if (tk.id && resolvedQuery.includes(tk.id)) return true;
      if (resolvedQuery.includes(tk.title)) return true;
      return (uniqueTeamAliases.size > 0) && [...uniqueTeamAliases.values()].flat().some(a => a.length >= 2 && tk.title.includes(a) && resolvedQuery.includes(a));
    });
    const hasDirectOpsEntityHit = directTeamHitInQuery || directSuperTechHitInQuery || personalSpaceIntent || hitActiveTasksL2.length > 0;

    const LEISURE_ONLY_DOMAINS = new Set(['dom_food', 'dom_tcm', 'dom_art']);
    const onlyLeisureDomains = activeDomains.size > 0
      ? [...activeDomains].every(d => LEISURE_ONLY_DOMAINS.has(d))
      : !hasDirectOpsEntityHit;
    const hasAcuteDangerTurnL2 = /(?:尸潮|丧尸|感染体|交火|枪战|突围|伏击|袭击|破门|爆炸|重伤|抢救|警笛)/.test(`${resolvedQuery} ${extractPureProseFromAiFloor(prevAiMes).slice(-400)}`);
    const isCasualSoloTurn = !nsfwOpen && !isTimeSkipTurn && !hasAcuteDangerTurnL2 && onlyLeisureDomains && !hasTechOrMilQuery && !hasDirectOpsEntityHit && !/(?:全员|全体|联席|大会|大典|庆功|晚宴|聚餐|会议|召集|齐聚|各部门|各线主管|主管们|骨干们|众人|(?<!待|将|拟)检阅)/.test(resolvedQuery);
    const effNonNpcBgDomains = (isCasualSoloTurn || isPure1v1Nsfw) ? null : bgDomains;
    const effNonNpcContext = (isCasualSoloTurn || isPure1v1Nsfw) ? '' : recentContext;
    const cascadeAllowed = !isCasualSoloTurn && !isPure1v1Nsfw;
    const allowSuperTechL2 = cascadeAllowed || directSuperTechHitInQuery || personalSpaceIntent;

    const npcList = Object.values(db.npcs).filter(n => !n.archived).map(n => {
      const aliases = allAliasLookup.get(n.name) || [n.name, n.id].filter(Boolean);
      let sc = scoreRecord(`${n.name} ${n.heritage || ''} ${n.role} ${n.org} ${n.location} ${n.personality || ''} ${n.note || ''}`, aliases, resolvedQuery, recentContext, activeDomains, isCasualSoloTurn ? null : bgDomains);
      if (coPresentNames.has(n.name)) sc += isTimeSkipTurn ? 9 : 16;
      const npcLocCore = typeof extractSettlementPlaceCore === 'function' ? extractSettlementPlaceCore(n.location || '') : '';
      if (npcLocCore && npcLocCore.length >= 2 && resolvedQuery.includes(npcLocCore)) {
        sc += 22;
      } else if (curPlaceStem && curPlaceStem.length >= 2 && (!homePrimaryStem || !curPlaceStem.includes(homePrimaryStem)) && String(n.location || '').includes(curPlaceStem)) {
        sc += 16;
      }
      if (isDormantPreOutbreakContact(n, db, activeTeamBlobForL2) && !aliases.some(a => a && a.length >= 2 && resolvedQuery.includes(a))) {
        sc -= 18;
      }
      if (nsfwOpen && isPartnerEligibleForIntimacy(n, db) && (hasNsfwContent(n.nsfw) || extractRelationNum(n.score) >= 70)) sc += 18;
      return { item: n, score: sc + (n.updatedFloor || 0) * 0.02 };
    });

    const buildTeamKeyTokens = (t, leaderField) => {
      const stripped = typeof stripGenericTeamAffixes === 'function' ? stripGenericTeamAffixes(t.name || '') : '';
      const uAliases = uniqueTeamAliases.get(t.name) || [];
      return [...new Set([t.id, t.name, stripped.length >= 3 ? stripped : '', ...uAliases, leaderField].filter(x => x && x.length >= 2))];
    };

    const teamCivList = Object.values(db.teams_civ).map(t => ({
      item: t,
      score: scoreRecord(`${t.name} ${t.category} ${t.leader} ${t.location} ${t.duty}`, buildTeamKeyTokens(t, t.leader), resolvedQuery, effNonNpcContext, activeDomains, effNonNpcBgDomains)
    }));

    const teamMilList = Object.values(db.teams_mil).map(t => ({
      item: t,
      score: scoreRecord(`${t.name} ${t.branch} ${t.commander} ${t.deployment} ${t.duty || ''} ${t.gear}`, buildTeamKeyTokens(t, t.commander), resolvedQuery, effNonNpcContext, activeDomains, effNonNpcBgDomains)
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

    // Bidirectional Ownership Cascade: (A) directly hit teams/tasks -> super-tech kit, AND (B) directly hit super-tech -> owning convoy/team -> full convoy super-tech kit!
    const reverseOwnedTeamNames = new Set();
    if (cascadeAllowed && directHitStItems.length) {
      const allTeamEntries = [...teamMilList, ...teamCivList];
      for (const stItem of directHitStItems) {
        const stOwnerHay = `${stItem.location || ''} ${stItem.model || ''}`;
        const stRawQuoted = [...String(stItem.model || '').matchAll(/[「『]([^」』]{2,14})[」』]/g)].map(m => m[1]);
        const stIsMilRef = Boolean(db.equips_mil && stItem.model && db.equips_mil[stItem.model] === stItem);
        const ownerMatches = allTeamEntries.filter(({ item: t }) => {
          const al = uniqueTeamAliases.get(t.name) || [];
          return stOwnerHay.includes(t.name) || al.some(a => a.length >= 2 && stOwnerHay.includes(a));
        });
        const chosenOwners = ownerMatches.length
          ? ownerMatches
          : (stRawQuoted.length ? allTeamEntries.filter(({ item: t }) => t.gear && stRawQuoted.some(q => matchGearQL2(String(t.gear), q, stItem, stIsMilRef))) : []);
        for (const entry of chosenOwners) {
          reverseOwnedTeamNames.add(entry.item.name);
          entry.score += 24;
        }
      }
    }

    const hitTeams = cascadeAllowed
      ? [...teamMilList, ...teamCivList].filter(x => {
          const t = x.item;
          const al = uniqueTeamAliases.get(t.name) || [];
          const directHit = resolvedQuery.includes(t.name) || (t.id && resolvedQuery.includes(t.id)) || al.some(a => resolvedQuery.includes(a));
          return directHit || reverseOwnedTeamNames.has(t.name) || x.score >= 28;
        })
      : [];
    const hitTeamSet = new Set(hitTeams.map(x => x.item.name));
    const hitTeamStems = [];
    const hitGearTaskBlobParts = [];
    for (const { item: t } of hitTeams) {
      hitTeamStems.push(t.name);
      for (const a of (uniqueTeamAliases.get(t.name) || [])) hitTeamStems.push(a);
      if (t.gear) hitGearTaskBlobParts.push(t.gear);
    }
    for (const tk of hitActiveTasksL2) {
      hitGearTaskBlobParts.push(`${tk.title} ${tk.detail || ''}`);
    }
    const hitGearTaskBlob = hitGearTaskBlobParts.join(' ');
    const unhitTeamStems = [];
    for (const t of [...Object.values(db.teams_mil || {}), ...Object.values(db.teams_civ || {})]) {
      if (!t || !t.name || hitTeamSet.has(t.name)) continue;
      for (const a of (uniqueTeamAliases.get(t.name) || [])) {
        if (a.length >= 2) unhitTeamStems.push(a);
      }
    }

    const scoreEquipWithCascade = (e, isMil) => {
      const desc = isMil ? (e.loadout || '') : (e.spec || '');
      const keyTokens = buildEquipDirectTokens(e);
      let sc = scoreRecord(`${e.model} ${e.category} ${desc} ${e.location}`, keyTokens, resolvedQuery, effNonNpcContext, activeDomains, effNonNpcBgDomains);
      const isSt = typeof isSuperTechEquip === 'function' && isSuperTechEquip(e);
      const inPersonalSpace = typeof isPersonalSpaceEquip === 'function' && isPersonalSpaceEquip(e);
      const primaryDirectHit = keyTokens.some(tk => tk.length >= 2 && resolvedQuery.includes(tk));
      let cascadeReason = '';
      if (cascadeAllowed) {
        const ownerHay = `${e.location || ''} ${e.model || ''}`;
        const ownedByHitTeam = hitTeamStems.some(st => st.length >= 2 && ownerHay.includes(st));
        const ownedByUnhitTeam = !ownedByHitTeam && unhitTeamStems.some(st => ownerHay.includes(st));
        if (ownedByHitTeam) {
          sc += isSt ? 34 : 20;
          cascadeReason = 'team_owner';
        } else if (!ownedByUnhitTeam && hitGearTaskBlob) {
          const qNamesEq = isSt ? [...String(e.model || '').matchAll(/[「『]([^」』]{2,14})[」』]/g)].map(m => m[1]) : [];
          const hasGenQuotedEq = qNamesEq.some(qn => /^.+?-[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩIVX\d]+型?$/i.test(qn));
          const shortMatch = (isSt && hasGenQuotedEq)
            ? qNamesEq.some(qn => matchGearQL2(hitGearTaskBlob, qn, e, isMil))
            : keyTokens.some(tk => tk.length >= 2 && hitGearTaskBlob.includes(tk));
          if (shortMatch) {
            sc += isSt ? 26 : 14;
            cascadeReason = 'gear_task';
          }
        }
        if (personalSpaceIntent && isSt && inPersonalSpace) {
          sc += 32;
          if (!cascadeReason) cascadeReason = 'personal_space';
        }
        if (primaryDirectHit) {
          sc += isSt ? 14 : 8;
        }
      } else if (allowSuperTechL2 && isSt) {
        if (personalSpaceIntent && inPersonalSpace) {
          sc += 32;
          cascadeReason = 'personal_space';
        }
        if (primaryDirectHit) {
          sc += 28;
        }
      }
      return { item: e, isMil, isSt, score: sc, cascadeReason, primaryDirectHit };
    };

    const explicitPortableInstQuery = /(?:测量仪器|检测仪器|精密仪器|便携仪器|仪器包|工具箱|工具组|徕卡|福禄克|三丰|菲力尔|博世|喜利得|是德|泰克|奥林巴斯|梅特勒|哈希|德图|日置|示波器|万用表|探伤仪|热成像仪|测距仪|测厚仪|水准仪|内窥镜)/i.test(resolvedQuery);
    const equipCivScoredAll = Object.values(db.equips_civ).map(e => scoreEquipWithCascade(e, false));
    const equipMilScoredAll = Object.values(db.equips_mil).map(e => scoreEquipWithCascade(e, true));
    const superTechL2List = [...equipMilScoredAll, ...equipCivScoredAll].filter(x => x.isSt);
    const equipCivList = equipCivScoredAll.filter(x => {
      if (x.isSt) return false;
      if (typeof isFoldablePortableInstrumentEquip === 'function' && isFoldablePortableInstrumentEquip(x.item, db)) {
        return x.primaryDirectHit || explicitPortableInstQuery;
      }
      return true;
    });
    const equipMilList = equipMilScoredAll.filter(x => !x.isSt);

    const siteList = Object.values(db.sites).map(s => {
      const sCore = typeof extractSettlementPlaceCore === 'function' ? extractSettlementPlaceCore(s.siteName || '') : '';
      const zClean = String(s.zoneName || '').split(/[（(]/)[0].trim();
      const siteTokens = [...new Set([s.id, s.siteName, sCore, s.zoneName, zClean].filter(x => x && x.length >= 2))];
      let sc = scoreRecord(`${s.siteName} ${s.zoneName} ${s.detail}`, siteTokens, resolvedQuery, recentContext, activeDomains, effNonNpcBgDomains);
      if (s.stage === 'wip' && !isCasualSoloTurn && !isPure1v1Nsfw) sc += 14;
      if (curLocText && s.siteName && s.siteName.length >= 2 && curLocText.includes(s.siteName.slice(0, Math.min(4, s.siteName.length)))) sc += 10;
      return { item: s, score: sc };
    });

    const nodeList = Object.values(db.nodes || {}).map(n => {
      const nCore = typeof extractSettlementPlaceCore === 'function' ? extractSettlementPlaceCore(n.name || '') : '';
      const nClean = String(n.name || '').replace(/(?:深水枢纽|工业码头|商业中心|深水港|枢纽|外港|港口|码头|机场|市镇|小镇|镇区|城区)+$/, '').trim();
      const nodeTokens = [...new Set([n.id, n.name, nCore, nClean.length >= 3 ? nClean : ''].filter(x => x && x.length >= 2))];
      let sc = scoreRecord(`${n.name} ${n.vector} ${n.threat} ${n.assets} ${n.status}`, nodeTokens, resolvedQuery, recentContext, activeDomains, effNonNpcBgDomains);
      const pr = classifyNodePriority(n, db._postOutbreakFloor >= 0).rank;
      if (pr <= 2 && !isCasualSoloTurn && !isPure1v1Nsfw) sc += 10;
      return { item: n, score: sc };
    });

    const chronList = db.chronicle.map(c => ({
      item: c,
      score: scoreRecord(`${c.date} ${c.place} ${c.summary}`, [c.place, c.id], resolvedQuery, recentContext, activeDomains, effNonNpcBgDomains)
    }));

    const sortDesc = arr => arr.sort((a, b) => b.score - a.score);
    sortDesc(npcList); sortDesc(teamCivList); sortDesc(teamMilList);
    sortDesc(superTechL2List); sortDesc(equipCivList); sortDesc(equipMilList); sortDesc(siteList); sortDesc(nodeList); sortDesc(chronList);

    if (nsfwOpen) {
      const adultFemale = npcList.map(x => x.item).filter(n => isPartnerEligibleForIntimacy(n, db));
      const mentioned = adultFemale.filter(n => {
        const alList = femaleLookup.aliasesByName.get(n.name) || [n.name, ...n.name.split('·')];
        return alList.some(al => al && al.length >= 2 && resolvedQuery.includes(al));
      });
      const coPresentBonded = adultFemale.filter(n => coPresentNames.has(n.name) && (hasNsfwContent(n.nsfw) || extractRelationNum(n.score) >= 65));
      const hasPluralCue = /(?:等人?|众人|大家|一起|共同|她们|他们|几位|两位|三位|四位|姐妹|几人|一起陪|共侍|双飞|全员)/.test(resolvedQuery);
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

    const selNums = parsedSel.selectedNums || [];
    const coSelected4And56 = selNums.includes('4') && (selNums.includes('5') || selNums.includes('6')) && !parsedSel.soloDegraded56;
    const timingTail56 = coSelected4And56
      ? '【多选时序硬锁（3600~4600字）】：必须先完整写透当晚5/6号卡亲密互动，次日再按4号卡跨期收束，严禁先跨期再把亲密卡敷衍一句话跳过！'
      : '除非玩家明令，否则严禁快进至次日清晨或擅自跨日跳期。';
    let nsfwHiddenLinkage = '';
    if (parsedSel.soloDegraded56) {
      nsfwHiddenLinkage = '\n  ▸ 【5/6号卡独处休整/寻访态确认】：所选卡面无亲密交互对象，严禁跨地瞬移或捏造陌生人，须写实呈现独处休整或见闻。';
    } else if (selNums.includes('6')) {
      nsfwHiddenLinkage = `\n  ▸ 【6号卡深度亲密联动已激活】：玩家已点选执行，依模块 I 以电影级感官写实完整展开当晚深度亲密互动（写透空间光影、衣衫半解阻滞、肌肤贴合温度、呼吸断拍、双向贴耳私语与事后温存余韵，严禁写到拥吻即用“不知过了多久”敷衍拉灯跳戏！8:2镜头聚焦伴侣肌理微颤与[文化×性格]反差及第9槽已录偏好，禁刷“酸/涨/麻/烫”套话、亲密描写禁用“少女”二字，apoc-npcs保持常规4行免列生理表，仅于 apoc-delta 输出12列 私密 | NPC）；${timingTail56}`;
    } else if (selNums.includes('5')) {
      nsfwHiddenLinkage = nsfwOpen
        ? `\n  ▸ 【5号卡近身亲昵联动已激活】：玩家已点选执行，依模块 I 顺应当前空间与衣着情境，细腻具象展开近身暧昧张力、指尖衣料摩挲、双向试探低语与水到渠成的亲昵拥吻（8:2镜头聚焦对手戏反应与已录偏好，禁刷“酸/涨/麻/烫”套话、亲密描写禁用“少女”二字，贴合场地分寸不生硬突兀，禁敷衍写成公事汇报）；${timingTail56}`
        : `\n  ▸ 【5号卡私密独处与情感升温锚点】：玩家已点选执行，顺应卡面生活场景与双方亲疏默契，细腻写透两人独处时的近身生活气息、眼神呼吸微差、松弛体己交谈与自然暧昧升温（水到渠成时可自然牵手或轻拥，不脱离白天/半开放场景生硬强跳突兀性行为，亦禁写成枯燥工作汇报）；${timingTail56}`;
    }
    const extraNoteLenVal = parsedSel.extraNoteLen || 0;
    const bareClickSovereigntyGuard = (parsedSel.expandedCardsOnly && extraNoteLenVal < 30 && !isPure56CardTurnL2 && !nsfwOpen)
      ? (extraNoteLenVal > 0
          ? '\n  ▸ 【快捷选卡＋玩家补充决策执行锚点】：玩家在选卡同时附带了明确补充要求——凡「玩家补充要求」内已亲自指明的任免、馈赠、条件或拍板倾向，本轮必须100%正面落地执行！仅对卡面与补充要求均未提及的额外战略分叉严守防越权边界，同时放开「你」与在场角色自然有来有回的真人交谈（禁爹味分点训话与工具人打卡插嘴）。'
          : '\n  ▸ 【快捷选卡主权与真人双向互动锚点】：严守已选卡面边界——严禁替「你」越权拍板卡面未写明的主官任免、无偿物资赠送、外交许诺或开放分叉决策（若卡面含“决定是否…”开放分叉且玩家未注明倾向，写至幕僚呈报备选利弊即切镜收束，留待玩家下轮定夺），严禁替「你」捏造「第一、第二、第三」爹味分点训话或道德口号；但在已选行动意图内，放开「你」与在场角色自然有来有回的真人交谈（顺话头追问实操细节、简明探讨、人情寒暄或轻声接梗），严禁把「你」写成全程沉默站桩、只在戏尾蹦一句十字口令的木偶，亦严禁让无关角色没头没脑凑上来只冒一句工具人打卡台词！')
      : '';
    const actionHeaderBody = `${resolvedQuery}${nsfwHiddenLinkage}${bareClickSovereigntyGuard}${timeSkipPreview}`;
    const actionAnchor = parsedSel.expandedCardsOnly
      ? `[零、本轮玩家快捷点选行动卡精确指令（须完整串联落地执行）]：${actionHeaderBody}\n`
      : (nsfwOpen
        ? `[零、本轮玩家自定义亲密指令联动已激活]：${resolvedQuery}（依模块 I 与 [亲密阶段锚点] 贴合角色性格文化写实展开，2400~3800字，非明令禁快进次日）${timeSkipPreview}\n`
        : (timeSkipPreview ? `[零、本轮跨期指令系统日历预校验]：${timeSkipPreview.trim()}\n` : ''));
    const taskClockLines = buildBackgroundTaskClockGuard(db, {
      timeSkipPreview,
      isTimeSkip: isTimeSkipTurn,
      resolvedQuery
    });
    const actionGuardLines = [
      ...buildActionCardCooldownGuard(db, {
        curLocText,
        selectedNums: selNums,
        isTimeSkip: isTimeSkipTurn,
        userQuery: opts.userQuery || '',
        prevAiMes,
        recentAiMsgs: opts.recentAiMsgs || [],
        parsedSel,
        resolvedQuery
      }),
      ...taskClockLines
    ];
    const repetitionGuards = detectRecentProseRepetitions(opts.recentAiMsgs || [], db);
    const idLockForHot = formatPlayerIdentityLock(db);
    const hotContinuity = buildPrevTurnHotContinuity(prevAiMes, {
      isTimeSkip: isTimeSkipTurn,
      resolvedQuery,
      identityLock: idLockForHot,
      omitDuplicateIdentity: Boolean(l1 && idLockForHot),
      actionGuardLines,
      repetitionGuards
    });
    const starkAiSection = buildStarkAiPromptSection(db);

    // Intent-Adaptive L2 Budget (eliminates casual/1v1-NSFW noise & maximizes Gemini Helium 95% cache savings!)
    const hasExplicitMax = typeof opts.maxChars === 'number' && opts.maxChars > 0;
    const TOTAL_SOFT_CAP = hasExplicitMax ? opts.maxChars : (hasFrozenL1 ? 16500 : 28000);
    const fixedOverheadChars = l1.length + actionAnchor.length + hotContinuity.length + starkAiSection.length + 300;
    const intentL2Ceiling = isCasualSoloTurn ? 4200 : (isPure1v1Nsfw ? 6200 : 11200);
    const L2_MIN = isCasualSoloTurn ? 3200 : (isPure1v1Nsfw ? 4800 : (hasFrozenL1 ? 5600 : 8400));
    const L2_BUDGET = hasExplicitMax
      ? Math.max(0, TOTAL_SOFT_CAP - fixedOverheadChars)
      : Math.min(intentL2Ceiling, Math.max(L2_MIN, TOTAL_SOFT_CAP - fixedOverheadChars));
    const l2Sections = [];
    let usedL2Chars = 0;

    const totalEntities = npcList.length + teamCivList.length + teamMilList.length + equipCivList.length + equipMilList.length + siteList.length;
    const isSmallSave = totalEntities <= 35;

    const pickWithinBudget = (scoredArr, maxItems, minScore, formatter, maxSectionChars = Infinity, reserveTailChars = 0, minBackfill = 0) => {
      const lines = [];
      let secChars = 0;
      const effectiveCap = Math.max(usedL2Chars, L2_BUDGET - reserveTailChars);
      const guaranteedFloor = isSmallSave ? 3 : minBackfill;
      for (let i = 0; i < scoredArr.length && lines.length < maxItems; i++) {
        if (i >= guaranteedFloor && scoredArr[i].score < minScore) break;
        const formatted = formatter(scoredArr[i].item);
        if (usedL2Chars + formatted.length > effectiveCap) continue;
        if (lines.length > 0 && secChars + formatted.length > maxSectionChars) continue;
        lines.push(formatted);
        usedL2Chars += formatted.length + 1;
        secChars += formatted.length + 1;
      }
      return lines;
    };

    const minSc = isSmallSave ? 0 : (isCasualSoloTurn ? 9 : (hasFrozenL1 ? 8 : 6));
    const nonNpcMinSc = isSmallSave ? 0 : (isPure1v1Nsfw ? 14 : (isCasualSoloTurn ? 12 : minSc));
    const isLargeGathering = !isPure1v1Nsfw && /(?:全员|全体|联席|大会|大典|庆功|晚宴|聚餐|会议|召集|齐聚|各部门|各线主管|主管们|骨干们|众人|(?<!待|将|拟)检阅)/.test(resolvedQuery);
    const npcMax = isLargeGathering ? 12 : (isPure1v1Nsfw ? 4 : (isCasualSoloTurn ? 4 : 7));
    const npcMinSc = isLargeGathering ? minSc : (totalEntities <= 20 ? 0 : (isCasualSoloTurn ? 12 : 10));
    const tightL2 = L2_BUDGET <= 9600;
    const npcBudget = isLargeGathering
      ? (nsfwOpen ? 7200 : 6000)
      : (isPure1v1Nsfw ? 4600 : (nsfwOpen ? 5800 : (isCasualSoloTurn ? 2200 : (tightL2 ? 3200 : 4400))));
    const RES_AFTER_NPCS   = (isCasualSoloTurn || isPure1v1Nsfw) ? Math.min(1200, Math.floor(L2_BUDGET * 0.22)) : Math.min(3600, Math.floor(L2_BUDGET * 0.42));
    const RES_AFTER_TEAMS  = (isCasualSoloTurn || isPure1v1Nsfw) ? Math.min(700, Math.floor(L2_BUDGET * 0.14)) : Math.min(2500, Math.floor(L2_BUDGET * 0.30));
    const RES_AFTER_EQ_MIL = (isCasualSoloTurn || isPure1v1Nsfw) ? Math.min(350, Math.floor(L2_BUDGET * 0.08)) : Math.min(1400, Math.floor(L2_BUDGET * 0.17));
    const RES_AFTER_EQ_CIV = (isCasualSoloTurn || isPure1v1Nsfw) ? 200 : Math.min(550, Math.floor(L2_BUDGET * 0.07));

    const pickedSites = pickWithinBudget(siteList, isCasualSoloTurn || isPure1v1Nsfw ? 3 : 7, nonNpcMinSc, fmtSite, tightL2 ? 1300 : 1850, RES_AFTER_NPCS, 1);
    if (pickedSites.length) l2Sections.push(`▸ 相关落脚空间与进行中队列详档：\n${pickedSites.join('\n')}`);

    const pickedNodes = pickWithinBudget(nodeList, isCasualSoloTurn || isPure1v1Nsfw ? 2 : 6, nonNpcMinSc, fmtNode, tightL2 ? 950 : 1350, RES_AFTER_NPCS, 0);
    if (pickedNodes.length) l2Sections.push(`▸ 已探明周边环境与外部战略节点详档：\n${pickedNodes.join('\n')}`);

    const pickedNpcs = pickWithinBudget(npcList, npcMax, npcMinSc, fmtNpc, npcBudget, RES_AFTER_NPCS, isPure1v1Nsfw ? 1 : 0);
    if (pickedNpcs.length) {
      const nsfwHdr = nsfwOpen ? '；私密情感与感官档案已解锁（禁刷“酸/涨/麻/烫”与亲密描写“少女”二字）' : '';
      l2Sections.push(`▸ 本轮备查人物详档（【被动查表·非出场令】：未在场勿硬拉入戏；在场角色须围绕眼前实事与主角展开有来有回的真人双向互动，贴合[人种×性格×语态]与亲疏温度，严禁无交互支点突兀冒一句打卡感叹、严禁两下属当面自顾自演完晾着主角、严禁成段朗读报表或必刷小道具${nsfwHdr}）：\n${pickedNpcs.join('\n')}`);
    }

    const pickedTeamMil = pickWithinBudget(teamMilList, isCasualSoloTurn || isPure1v1Nsfw ? 2 : 6, nonNpcMinSc, fmtTeamMil, tightL2 ? 800 : 1200, RES_AFTER_TEAMS, 0);
    const pickedTeamCiv = pickWithinBudget(teamCivList, isCasualSoloTurn || isPure1v1Nsfw ? 2 : 7, nonNpcMinSc, fmtTeamCiv, tightL2 ? 800 : 1150, RES_AFTER_TEAMS, 0);
    if (pickedTeamCiv.length || pickedTeamMil.length) {
      l2Sections.push(`▸ 本轮关联民事与武装团队编制详档：\n${[...pickedTeamMil, ...pickedTeamCiv].join('\n')}`);
    }

    if (allowSuperTechL2 && superTechL2List.length) {
      const eligibleSuperTech = superTechL2List.filter(x => x.score >= 26 && (x.cascadeReason || x.primaryDirectHit));
      const pickedSuperTech = [];
      let stSecChars = 0;
      const stMaxChars = tightL2 ? 1650 : 2150;
      const stReserve = Math.min(900, Math.floor(L2_BUDGET * 0.11));
      const stCap = Math.max(usedL2Chars, L2_BUDGET - stReserve);
      for (let i = 0; i < eligibleSuperTech.length && pickedSuperTech.length < 8; i++) {
        const entry = eligibleSuperTech[i];
        const formatted = entry.isMil ? fmtEqMil(entry.item) : fmtEqCiv(entry.item);
        if (usedL2Chars + formatted.length > stCap) continue;
        if (pickedSuperTech.length > 0 && stSecChars + formatted.length > stMaxChars) continue;
        pickedSuperTech.push(formatted);
        usedL2Chars += formatted.length + 1;
        stSecChars += formatted.length + 1;
      }
      if (pickedSuperTech.length) {
        l2Sections.push(`▸ 本轮关联超时代科技专档（内部推演严守已录能源/材料/耐候体制，禁降维套用现世化学锂电低温衰减或柴油结蜡；对外脱敏仍守03）：\n${pickedSuperTech.join('\n')}`);
      }
    }

    const pickedEqMil = pickWithinBudget(equipMilList, isCasualSoloTurn || isPure1v1Nsfw ? 2 : 10, nonNpcMinSc, fmtEqMil, tightL2 ? 1100 : 1550, RES_AFTER_EQ_MIL, 0);
    const pickedEqCiv = pickWithinBudget(equipCivList, isCasualSoloTurn || isPure1v1Nsfw ? 2 : 9, nonNpcMinSc, fmtEqCiv, tightL2 ? 1000 : 1300, RES_AFTER_EQ_CIV, 0);
    if (pickedEqMil.length || pickedEqCiv.length) {
      const regEqHdr = superTechL2List.length > 0 ? '▸ 本轮关联常规军用与民用设备精确型号详档：' : '▸ 本轮关联军用与民用设备精确型号详档：';
      l2Sections.push(`${regEqHdr}\n${[...pickedEqMil, ...pickedEqCiv].join('\n')}`);
    }

    const pickedChron = pickWithinBudget(chronList, 4, isCasualSoloTurn ? 12 : 6, fmtChron, 650, 0, 0);
    if (pickedChron.length) l2Sections.push(`▸ 关联历史编年因果：\n${pickedChron.join('\n')}`);

    const assembledOut = [
      actionAnchor,
      '【档案总库 · 本轮自动检索与现场拼装上下文（系统实时生成 · 严禁在回复中全量复抄旧账，仅在末尾 apoc-delta 块输出本轮新增/变更增量）】',
      l1,
      hotContinuity,
      l2Sections.length ? `\n[二、本轮备查调出详档（L2 Passive Reference Dossiers · 仅作事实/驻地/语态查证，严禁将未在场条目强拉入戏${nsfwOpen ? ' ＋ 高张力成人情感与感官写实锚点[写透氛围余韵·禁敷衍跳过或擅自跨夜]' : ' · 日常正剧态已隔离私密栏'}）]\n` + l2Sections.join('\n\n') : '',
      starkAiSection
    ].filter(Boolean).join('\n');
    return (hasExplicitMax && assembledOut.length > opts.maxChars)
      ? sliceAtBoundary(assembledOut, opts.maxChars, Math.floor(opts.maxChars * 0.7))
      : assembledOut;
  }

  function buildStarkAiPromptSection(db) {
    if (!db || (!db._hasStarkTech && !db._hasOfflineAiSystem && !(db.ai_core && db.ai_core.online))) return '';
    if (!db.ai_core || !db.ai_core.online) {
      if (db._hasOfflineAiSystem) {
        return '\n[三、系统级离线战术AI中枢激活与面板契约（规则见 03/H3）]\n  - 主角已绑定【离线战术 AI 中枢】系统（由随身私密终端/意识链路原生承载，无需等待自建大型机房硬件组装即可实时响应；后续并网据点传感器与服务器集群可进一步扩展全域遥测半径）。一旦中枢在剧情中激活响应（名称与语调人设100%遵照玩家自定义），请紧接 apoc-self 后输出 <details class="apoc-aicore"> 遥测巡检折叠栏，并于当轮 apoc-delta 输出：UPSERT | AI_CORE | <AI名称> | <承载终端与算力层级> | <并网范围与权限> | <语调人设> | <初始后台课题>，完成正式建档。';
      }
      return '\n[三、自研离线AI中枢未建成门禁（当前严禁提前输出 apoc-aicore 面板！规则见 03/H3）]\n  - 主角拥有支持自研强AI的科技体系，但目前尚未完成离线AI服务器硬件组装与通电上线（若尚在在建进度WIP中亦算未建成）。一旦后续剧情中主角备齐服务器硬件、完成内核编译并正式上线自研AI（名称与语调人设100%遵照玩家自定义；仅当玩家未起名时按该科技树惯例命名），请于当轮 apoc-delta 输出：UPSERT | AI_CORE | <AI名称> | <硬件集群与算力层级> | <并网范围与权限> | <语调人设> | <初始后台课题>，即可正式解锁离线AI遥测巡检与量化执行系统。';
    }
    const ai = db.ai_core;
    const aiName = ai.name || '离线AI中枢';
    const spaceCovertClause = db._hasStorageSpace
      ? '（有随身空间时可异地持牌仓交割后直收带回，绕开跨洋集装箱海运与目的国海关扫描死结）'
      : '（明面受限时优先走第三国防务经纪或持牌PMSC隔离暗线）';
    const calClause = ai.calibration ? `｜校准提示=${ai.calibration.slice(0, 120)}` : '';
    return `\n[三、自研离线AI「${aiName}」运行档案与折叠栏契约（规则见 03/H3）]
  - 档案：名称=${aiName}｜硬件=${ai.hardware || '离线异构主机集群'}｜并网=${ai.network || '加密专网与私密终端'}｜语调=${ai.persona || '冷静克制、重实测数据的工程智脑语调'}｜课题=${ai.task || '跨据点遥测巡检与量化排程测算'}${calClause}
  - 执行锁：未经主角明确授权严禁擅自对外发声或挂马甲外联（主角主动下令语音代理通联或拉响防区广播威慑时按令执行），日常仅经私密终端呈报；离线AI仅据主角录入台账核算空间物料（禁写成传感器直扫意识空间）；未点名下属暗线属单线机密暗棋禁越权泄密；白线/隔离灰黑线/底牌正向闭环${spaceCovertClause}，零合规说教，交互语态严格贴合已建档「语调」人设；升级发 UPSERT | AI_CORE。
  - 折叠栏（紧接 apoc-self 后，默认折叠；**极简 2~3 行且总计 ≤180 字**；值内禁**、每项单行、硬件与拓扑用｜分隔）：
    <details class="apoc-aicore">
    <summary>${aiName} · 遥测巡检与量化执行</summary>

    - **算力与并网负载**：<硬件与功耗｜已并网节点拓扑（单行极简）（硬件与拓扑间用 · 或 ， 分隔，勿用 ；）>
    - **遥测与量化执行**：<本轮异常微调、精准排程或隔离改路（无异常一句话收口）>
    - **后台课题**：<脱敏图谱或仿真进度简况（未变可省）>

    </details>`;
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

  function getSteppedWindowRatchet() {
    return { ...steppedWindowRatchet };
  }

  function setSteppedWindowRatchet(nextObj) {
    if (!nextObj || typeof nextObj !== 'object') {
      resetSteppedWindowRatchet();
      return;
    }
    steppedWindowRatchet = {
      anchorSig: '',
      convLen: 0,
      dropConvCount: 0,
      ...nextObj
    };
  }

  function getApiMsgText(m) {
    if (!m) return '';
    if (typeof m.content === 'string') return m.content;
    if (Array.isArray(m.content)) {
      return m.content.map(p => String(p?.text || '')).join('\n');
    }
    return '';
  }

  function getApiMsgCharLen(m) {
    return getApiMsgText(m).length;
  }

  function applySteppedCacheWindowToApiChat(apiChat, opts = {}) {
    if (!Array.isArray(apiChat) || apiChat.length < 2) {
      return { trimmed: false, dropped: 0, anchorConvOffset: 0, strippedRefusals: 0 };
    }
    const DOSSIER_ANCHOR_RE = /(?:【世界观|【主角|生存档案|开局时间锚点|开局模式)/;
    // E4 Refusal Floor Context Isolation: strip upstream refusal assistant messages (+ their preceding non-dossier user prompt)
    // BEFORE cache-window stepping so a refused turn never poisons subsequent turns or breaks user/assistant role alternation!
    let strippedRefusals = 0;
    if (typeof isRefusalAiFloor === 'function') {
      const dropIndices = new Set();
      for (let i = 0; i < apiChat.length; i++) {
        const m = apiChat[i];
        if (!m || m.role !== 'assistant') continue;
        if (!isRefusalAiFloor(getApiMsgText(m))) continue;
        dropIndices.add(i);
        strippedRefusals++;
        // Find immediately preceding non-system message; if it's a non-dossier user prompt, strip the pair cleanly
        for (let j = i - 1; j >= 0; j--) {
          const prev = apiChat[j];
          if (!prev || prev.role === 'system') continue;
          if (prev.role === 'user' && !DOSSIER_ANCHOR_RE.test(getApiMsgText(prev))) {
            dropIndices.add(j);
          }
          break;
        }
      }
      if (dropIndices.size > 0) {
        const cleaned = apiChat.filter((_, idx) => !dropIndices.has(idx));
        apiChat.splice(0, apiChat.length, ...cleaned);
      }
    }

    if (apiChat.length < 10) {
      return { trimmed: false, dropped: 0, anchorConvOffset: 0, strippedRefusals };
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
      return { trimmed: false, dropped: 0, anchorConvOffset: 0, strippedRefusals };
    }

    const earlyConvIndices = [];
    for (let i = firstConvIdx; i < apiChat.length && earlyConvIndices.length < 8; i++) {
      const r = apiChat[i]?.role;
      if (r === 'user' || r === 'assistant') earlyConvIndices.push(i);
    }

    let pinnedEnd = firstConvIdx;
    let dossierUserIdx = -1;
    let openerAsstIdx = -1;
    for (const ci of earlyConvIndices) {
      const txt = getApiMsgText(apiChat[ci]);
      if (apiChat[ci]?.role === 'user' && DOSSIER_ANCHOR_RE.test(txt)) {
        dossierUserIdx = ci;
        break;
      }
      if (openerAsstIdx < 0 && apiChat[ci]?.role === 'assistant' && ((FLOOR_ZERO_OPENER_RE && FLOOR_ZERO_OPENER_RE.test(txt)) || DOSSIER_ANCHOR_RE.test(txt))) {
        openerAsstIdx = ci;
      }
    }
    if (dossierUserIdx >= 0) {
      pinnedEnd = dossierUserIdx + 1;
    } else if (openerAsstIdx >= 0) {
      const nextUserAfterOpener = earlyConvIndices.find(ci => ci > openerAsstIdx && apiChat[ci]?.role === 'user');
      pinnedEnd = nextUserAfterOpener !== undefined ? (nextUserAfterOpener + 1) : (openerAsstIdx + 1);
    } else if (apiChat[firstConvIdx]?.role === 'assistant' && apiChat[firstConvIdx + 1]?.role === 'user') {
      pinnedEnd = firstConvIdx + 2;
    } else if (apiChat[firstConvIdx]?.role === 'user') {
      pinnedEnd = firstConvIdx + 1;
    } else if (earlyConvIndices.length >= 2) {
      pinnedEnd = earlyConvIndices[1] + 1;
    } else if (earlyConvIndices.length === 1) {
      pinnedEnd = earlyConvIndices[0] + 1;
    }

    const anchorMsg = apiChat[pinnedEnd - 1];
    const anchorText = getApiMsgText(anchorMsg).slice(0, 96);
    const anchorSig = `${pinnedEnd}:${anchorText.length}:${anchorText}`;

    const tail = apiChat.slice(pinnedEnd);
    const convIndices = [];
    for (let i = 0; i < tail.length; i++) {
      const r = tail[i]?.role;
      if (r === 'user' || r === 'assistant') convIndices.push(i);
    }

    const lastTailMsg = convIndices.length > 0 ? tail[convIndices[convIndices.length - 1]] : null;
    const lastTailTxt = lastTailMsg && lastTailMsg.role === 'assistant' ? getApiMsgText(lastTailMsg) : '';
    const hasTrailingTruncatedAi = Boolean(
      lastTailMsg &&
      lastTailMsg.role === 'assistant' &&
      typeof isIncompleteTruncatedAiFloor === 'function' &&
      isIncompleteTruncatedAiFloor(lastTailTxt) &&
      !(typeof isRefusalAiFloor === 'function' && isRefusalAiFloor(lastTailTxt))
    );
    const effectiveConvLen = hasTrailingTruncatedAi ? Math.max(0, convIndices.length - 1) : convIndices.length;

    let dropConvCount = 0;
    if (effectiveConvLen > baseKeep + stepJump) {
      const excess = effectiveConvLen - baseKeep;
      const steps = Math.floor((excess - 1) / stepJump);
      dropConvCount = steps * stepJump;
    }

    // Strictly sum ONLY static leading prompts + real user/assistant conversation messages (capped per msg)
    // Excludes dynamic tail role==='system' injections (@Depth 1 Routed WB, @Depth 1 Dynamic RAG, @Depth 0 Execution Anchor — NEVER place dynamic blocks at @Depth >= 2!)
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

    // Monotonic forward ratchet: never jump backward to an earlier cut point during forward gameplay, Continue -> Swipe, or same-floor swipe/regen
    if (useRatchet) {
      if (steppedWindowRatchet.anchorSig === anchorSig && convIndices.length + 1 >= steppedWindowRatchet.convLen) {
        if (steppedWindowRatchet.dropConvCount > dropConvCount && steppedWindowRatchet.dropConvCount < convIndices.length - 20) {
          dropConvCount = steppedWindowRatchet.dropConvCount;
        }
      }
    }

    if (dropConvCount <= 0) {
      if (useRatchet) {
        steppedWindowRatchet = { anchorSig, convLen: convIndices.length, dropConvCount: 0 };
      }
      return { trimmed: false, dropped: 0, anchorConvOffset: 0, keptConvMsgs: convIndices.length, strippedRefusals };
    }

    let pinnedLastRole = null;
    for (let i = pinnedEnd - 1; i >= firstConvIdx; i--) {
      const r = apiChat[i]?.role;
      if (r === 'user' || r === 'assistant') { pinnedLastRole = r; break; }
    }
    if (pinnedLastRole === 'user' && tail[convIndices[dropConvCount]]?.role === 'user' && dropConvCount + 1 < convIndices.length) {
      dropConvCount += 1;
    }

    const tailCutIdx = convIndices[dropConvCount];
    if (!tailCutIdx || tailCutIdx <= 0) {
      return { trimmed: false, dropped: 0, anchorConvOffset: 0, keptConvMsgs: convIndices.length, strippedRefusals };
    }

    if (useRatchet) {
      steppedWindowRatchet = { anchorSig, convLen: convIndices.length, dropConvCount };
    }

    const firstTailConvIdx = convIndices.length > 0 ? convIndices[0] : 0;
    const preservedSystemMsgs = tail.slice(0, firstTailConvIdx).filter(m => m && m.role === 'system');
    const cutMeta = {
      pinnedEnd,
      dropConvCount,
      keptConvMsgs: convIndices.length - dropConvCount,
      totalTailConvMsgs: convIndices.length,
      tailCutIdx
    };
    let frozenText = typeof opts.frozenL1Text === 'string' ? opts.frozenL1Text.trim() : '';
    if (!frozenText && typeof opts.buildFrozenL1ForCut === 'function') {
      try {
        frozenText = String(opts.buildFrozenL1ForCut(cutMeta) || '').trim();
      } catch (_) {
        frozenText = '';
      }
    }
    const frozenMsgs = frozenText ? [{ role: 'system', content: frozenText }] : [];
    const rebuilt = [
      ...apiChat.slice(0, pinnedEnd),
      ...preservedSystemMsgs,
      ...frozenMsgs,
      ...tail.slice(tailCutIdx)
    ];
    apiChat.splice(0, apiChat.length, ...rebuilt);
    return {
      trimmed: true,
      dropped: dropConvCount,
      anchorConvOffset: dropConvCount,
      keptConvMsgs: convIndices.length - dropConvCount,
      frozenL1Injected: frozenMsgs.length > 0,
      strippedRefusals
    };
  }

  // =========================================================================
  // 4D Deterministic State × Intent Worldbook Micro-Module Router (26 Atomic Modules)
  // - Eliminates scan_depth=3 false triggers from CoT, panels, & unselected Action Cards
  // - Hard Gates: Era × Paradigm/Scale × Active-Intent × Clean-Domain
  // =========================================================================
  const ACTIVE_GUN_PERMIT_INTENT_RE = /(?:买枪|购枪|持枪|枪店|枪械|枪支|步枪|卡宾枪|手枪|霰弹枪|狙击枪|冲锋枪|左轮|机枪|重机枪|高炮|迫击炮|火炮|火箭筒|防空导弹|便携防空|单兵防空|装甲车|步战车|步兵火力|轻重.*火力|重火力|军规弹药|百万发.*弹|弹药.*(?:采购|货源|采买|锁定|囤)|实弹靶场|靶场.*(?:练|射|打)|FFL|PAL|RPAL|狩猎执照|狩猎证|狩猎安全|枪证|持枪证|消音器|军火|军火商|防务经纪|防务展|私营防务|私营安保|防务承包|军用设备|军用装备|军备|军品|军购|防务装备|制式武器|重武器|弹药采购|(?:灰线|灰市|暗线|黑市)[^，。；\n]{0,18}(?:买枪|枪|军|武|防务|弹|炮|械|火器)|(?:买枪|枪|军|武|防务|弹|炮|械|火器)[^，。；\n]{0,18}(?:灰线|灰市|暗线|黑市)(?:[^，。；\n]{0,12}(?:资金|采购|拿货|交割|渠道))?|武器采购|验货仓|保税军械|PMSC)/i;

  function purifySceneFor4DRouter(prevAiMes) {
    if (!prevAiMes) return '';
    let s = typeof stripApocCotBlocks === 'function' ? stripApocCotBlocks(String(prevAiMes)) : String(prevAiMes);
    // Strip CoT, Delta, System Blind-Box Banners, Vault/Base UI roots, Undercurrent boilerplate, and ALL unselected Action Cards!
    s = s
      .replace(/<details\b[^>]*apoc-(?:cot|delta|vault-root|base-overview-root|task-root)[^>]*>[\s\S]*?<\/details>/gi, '')
      .replace(/<apoc[-_]delta\b[^>]*>[\s\S]*?(?:<\/apoc[-_]delta>|$)/gi, '')
      .replace(/<div\b[^>]*apoc-(?:undercurrent|act|sys|trunc-warn)[^>]*>[\s\S]*?<\/div>/gi, '')
      .replace(/```[1-9][\s\S]*?```/g, '')
      .replace(/```(?:Delta|apoc[-_]delta)[\s\S]*?```/gi, '');
    const rawBar = (s.match(/<div\b[^>]*apoc-bar[^>]*>([\s\S]*?)<\/div>/i) || [])[1] || '';
    const barM = rawBar.replace(/✦\s*战力[^｜|]+/g, '').trim();
    const prosePart = (s.split(/\n---\s*\n/)[0] || '').replace(/<details[\s\S]*?<\/details>/gi, '').trim();
    return [barM, prosePart.slice(-750)].filter(Boolean).join('\n');
  }

  function compute4DWorldbookRouteSeed(db, opts = {}) {
    const rawUser = String(opts.userQuery || '').trim();
    const prevAi = String(opts.prevAiMes || '');
    const parsed = opts.parsedAction || parseActionCardSelection(rawUser, prevAi, db);
    const activeIntent = String(parsed.resolvedQuery || rawUser).trim();
    const cleanScene = purifySceneFor4DRouter(prevAi);
    const isTurn1 = !db || isDbEmpty(db);
    const intentForScan = isTurn1
      ? activeIntent.replace(/【世界观与时间轴载入】[\s\S]*?(?=\n【|$)/g, '').trim()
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
      const ymM = !dm ? activeIntent.match(/(201[0-9]|202\d)\s*[.年/-]\s*(\d{1,2})\s*月/) : null;
      const yOnlyM = (!dm && !ymM) ? activeIntent.match(/(201[5-9])\s*年\s*(春|夏|秋|冬|初|中|底|末)?/) : null;
      if (dm) {
        const u = Date.UTC(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]));
        diffD0 = Math.round((u - D0_UTC_MS) / 86400000);
      } else if (dTagM) {
        diffD0 = Number(dTagM[1]);
      } else if (ymM) {
        const yy = Number(ymM[1]), mm = Number(ymM[2]);
        const dayGuess = (yy === 2019 && mm === 8) ? (/(?:上旬|月初|初)/.test(activeIntent) ? 5 : (/(?:下旬|月底)/.test(activeIntent) ? 25 : 18)) : 15;
        const u = Date.UTC(yy, mm - 1, dayGuess);
        diffD0 = Math.round((u - D0_UTC_MS) / 86400000);
      } else if (yOnlyM) {
        const yy = Number(yOnlyM[1]);
        const season = yOnlyM[2] || '';
        let mm = 6;
        if (season === '春' || season === '初') mm = 3;
        else if (season === '夏' || season === '中') mm = 6;
        else if (season === '秋') mm = 10;
        else if (season === '冬' || season === '底' || season === '末') mm = 12;
        if (yy === 2019 && !season && /(?:爆发后|末世后|沦陷后)/.test(activeIntent)) mm = 10;
        const u = Date.UTC(yy, mm - 1, 15);
        diffD0 = Math.round((u - D0_UTC_MS) / 86400000);
      } else if (/(?:两年|一年|半年|灾前|和平期|筹备期)/.test(activeIntent)) {
        diffD0 = -365;
      }
    }

    // Check if an active time-skip crosses into the D-14..D+15 outbreak window (strip reference "距【2019.08.04冻土破土D-14】" clauses first!)
    const previewSkip = (!isTurn1 && db) ? computeTimeSkipPreview(db, activeIntent) : '';
    const previewTargetOnly = previewSkip.replace(/距【[^】]*】|当日即为[^；｜)\n]*/g, '');
    const allPreviewDs = [...previewTargetOnly.matchAll(/(?:精确标尺=|→跨\d+天·)D([+-]\d+)/g)].map(m => Number(m[1])).filter(isFinite);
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
    const posTurn1Intent = isTurn1 && typeof stripNegatedAbilityClauses === 'function'
      ? stripNegatedAbilityClauses(intentForScan)
      : intentForScan;
    const turn1NoSys = isTurn1 && /(?:无外挂系统|无系统|纯凡人)/.test(intentForScan);
    const turn1Mortal = isTurn1 && /(?:纯凡人|无超凡能力|无异能)/.test(intentForScan);
    const hasSystem = Boolean(
      db?._hasAnySystem ||
      db?._hasDailyCheckIn ||
      (isTurn1 && !turn1NoSys && /(?:［\s*系统|\[\s*系统|系统［|系统\s*\[|打卡系统|签到系统|商城系统|成就系统|里程碑系统|红警|基地车|返利系统|词条|领主系统|招募系统|盲盒系统)/.test(posTurn1Intent))
    );
    const hasBlackTech = Boolean(db?._hasBlackTech || db?._hasStarkTech || (isTurn1 && BLACK_TECH_RE.test(posTurn1Intent)));
    const hasOfflineAiSystem = Boolean(db?._hasOfflineAiSystem || (isTurn1 && /离线战术\s*AI\s*中枢/i.test(posTurn1Intent)));
    const aiCoreOnline = Boolean(db?.ai_core && db.ai_core.online);
    const hasSuperOrSpace = Boolean(
      db?._hasSuperpowerOrBloodline ||
      db?._hasStorageSpace ||
      (isTurn1 && !turn1Mortal && (SUPERPOWER_OR_BLOODLINE_RE.test(posTurn1Intent) || STORAGE_SPACE_RE.test(posTurn1Intent)))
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

    const selCardNums = (parsed.selectedNums || []).map(String);
    const isPure56CardTurn = selCardNums.length > 0 && selCardNums.every(n => n === '5' || n === '6');
    const userSupplementOnly = activeIntent.includes('玩家补充要求：') ? activeIntent.split('玩家补充要求：').slice(1).join(' ') : '';
    const hasTechOrMilSupplement = Boolean(userSupplementOnly) && /(?:防卫|合成营|巡逻|清剿|交火|直升机|运输机|跑道|船队|码头|铁路|专列|五轴|CNC|母机|反应堆|聚变|基建|动工|竣工|水电站|大坝|BSL|毒株|测序|温室|农牧|宪章|联席|大会|工坊|车间|研发|蓝图)/.test(userSupplementOnly);
    const dampenPassiveScene = isPure56CardTurn && nsfwActive && !hasTechOrMilSupplement;
    const paradigmScanBlob = dampenPassiveScene ? intentForScan : `${intentForScan}\n${cleanScene}`;

    // Paradigm H1~H4 Routing
    if (hasSystem) {
      const hasExplicitSysKeywords = /(?:打卡|签到|系统|商城|积分|兑换|抽奖|盲盒|词条|里程碑|成就|返利|基地车|红警)/.test(intentForScan);
      const hasDailyCheckInTrigger = Boolean(db?._hasDailyCheckIn) && (
        !db?._todayCheckedIn ||
        Boolean(previewSkip) ||
        /(?:推进至|跨过|次日|明早|明晨|明日|明天|明晚|明夜|明午|后天|翌日|次晨|睡到)/.test(intentForScan)
      );
      const isMultiDayOrSysIntent = isTurn1 || hasExplicitSysKeywords || hasDailyCheckInTrigger;
      if (isMultiDayOrSysIntent) routeSet.add('H1');
    }
    if (hasBlackTech) {
      const h2Re = /(?:工坊|车间|研发|立项|母机|反应堆|聚变|超导|微储能|轨道炮|等离子|量子惯导|战甲|外骨骼|反重力|蓝图|制造|切削|3D打印|算力|机房|报建|分包|设计|改装|冬改|升级模组|极寒改装|增产|试制|加产|超时代|振金|血清|科技树|科技点|纳米|义体|水滴|智子|高达|米诺夫斯基|炼金|实验室|冶炼|锻造)/;
      const h2PassiveHits = !dampenPassiveScene ? (cleanScene.match(new RegExp(h2Re.source, 'g')) || []).length : 0;
      let h2OpsBridge = false;
      if (!dampenPassiveScene && !nsfwActive && db && typeof partitionEquipTables === 'function') {
        const stItems = partitionEquipTables(db).superTech.map(x => x.item);
        const hitsStModelDirect = stItems.some(e => {
          const qm = [...String(e.model || '').matchAll(/[「『]([^」』]{2,14})[」』]/g)].map(m => m[1]);
          return intentForScan.includes(e.model) || qm.some(q => intentForScan.includes(q.replace(/-[ⅠⅡⅢⅣⅤ\d]+型?$/, '')));
        });
        const spaceStBridge = Boolean(
          typeof isPersonalSpaceEquip === 'function' &&
          stItems.some(e => isPersonalSpaceEquip(e)) &&
          /(?:(?:随身|储物|静止|次元)空间|空间(?:里|内|库|底牌|取出|拿出|清点|盘点|启封)|我的库|自己的库|个人库|压箱底|战甲|护盾|原型机)/.test(intentForScan)
        );
        const opsVerbRe = /(?:改装|冬改|冬训|升级|增产|试制|加产|检修|检查|评估|性能|衰减|极寒|抗寒|耐寒|出征|出行|筹备|配装|配置|规划|目标|盘点|调动|勘探|测绘|布设|海试|巡检|联络|通联|汇报|报告|作业|状态|推进|进展|调度|部署|敷设|巡查|视察)/;
        const allOpsTeams = [...Object.values(db.teams_mil || {}), ...Object.values(db.teams_civ || {})];
        const hitsStOwnerTeam = opsVerbRe.test(intentForScan) && allOpsTeams.some(t => {
          if (!t || !t.name) return false;
          const qm = [...String(t.name).matchAll(/[「『]([^」』]{2,12})[」』]/g)].map(m => m[1]);
          const leadM = String(t.name).match(/^([\u4e00-\u9fa5]{2,4})(?:跨陆|全地形|远征|合成|装甲|机械化|特遣|先遣|海事|深海|科考|勘探|测绘|工程|工坊|科研)/);
          const matchedTeam = intentForScan.includes(t.name) || (leadM && intentForScan.includes(leadM[1])) || qm.some(q => intentForScan.includes(q));
          if (!matchedTeam) return false;
          const matchTokens = [t.name, ...(leadM ? [leadM[1]] : []), ...qm].filter(x => x && x.length >= 2);
          return stItems.some(e => {
            const hay = `${e.location || ''} ${e.model || ''}`;
            return matchTokens.some(tk => hay.includes(tk));
          });
        });
        h2OpsBridge = hitsStModelDirect || hitsStOwnerTeam || spaceStBridge;
      }
      if (isTurn1 || h2Re.test(intentForScan) || h2PassiveHits >= 2 || h2OpsBridge) {
        routeSet.add('H2');
      }
    }
    const activeOnlineAiOpsRe = /(?:暗网|伪装身份|数字替身|语音代理|对外发声|接管[^\n，。]{0,12}(?:终端|频段|广播|网络)|电子战|入侵|渗透|算力扩容|扩建机柜|模型微调|AI外勤)/;
    if (
      (!aiCoreOnline && (hasOfflineAiSystem || (hasBlackTech && /(?:AI|人工智能|智脑|智能中枢|副脑|红后|MOSS|服务器集群|液冷集群)/i.test(paradigmScanBlob)))) ||
      (aiCoreOnline && activeOnlineAiOpsRe.test(intentForScan))
    ) {
      routeSet.add('H3');
    }
    if (hasSuperOrSpace) {
      if (isTurn1 || (db?._hasStorageSpace && routeSet.has('A4')) || /(?:特训|训练|血脉|异能|权能|电磁|念力|重力|靶场|交火|战斗|清剿|突围|折跃|信标|增幅|子弹时间|超频|(?:储物|随身|次元|异|折叠)空间|空间(?:异能|内|取出|存入|收容)|存入|取出|收入空间|收进空间|释放)/.test(paradigmScanBlob)) {
        routeSet.add('H4');
      }
    }

    // 4. Dimension 4 — Clean-Domain Active-First Top-K Scoring
    const candidates = [];
    const sceneWeight = dampenPassiveScene ? 0.25 : 1;
    const minDomainScore = dampenPassiveScene ? 3 : 0.01;
    const scorePair = (code, re, bonus = 0, passiveAlways = false) => {
      const actHits = (intentForScan.match(new RegExp(re.source, 'gi')) || []).length;
      const scnHits = (cleanScene.match(new RegExp(re.source, 'gi')) || []).length;
      const effBonus = (passiveAlways || actHits > 0) ? bonus : (scnHits > 0 ? bonus * sceneWeight : 0);
      const sc = effBonus + actHits * 12 + (Math.min(scnHits, 3) * 3) * sceneWeight;
      if (sc >= minDomainScore) candidates.push({ code, sc, actHits });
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
      scorePair('D2', /(?:逃生|突围|潜行|(?<!和风|中轴|居住|商业|生态)街区|城区|市区|废墟|弃城|死城|楼道|消防斧|撬棍|搜刮|拾荒|便利店|药店|五金店|商超|商场|医院废墟|仓库区|宠物医院|兽医|迷你仓|引怪|防咬|破门|破拆|摸排|清道|搜寻物资)/, diffD0 >= 0 && diffD0 <= 15 && !hasMacroSettlement ? 12 : 0);
    }

    const intimacyIntent = Boolean(nsfwActive || isPure56CardTurn || selCardNums.includes('6'));
    const hasBuildOrIndVerb = /(?:建造|施工|动工|扩建|改建|加固|装修|铺设|开挖|浇筑|吊装|封顶|竣工|修缮|改造|烧制|熔炼|冶炼|吹制|生产|制造|自制|量产|投产|产线|窑炉|车间|工坊)/.test(intentForScan);

    // B1 / B2 / B3 Settlement Construction & Hard Reality (allow B1 on explicit active expedition safehouse intent even after macro base exists)
    const b1Re = /(?:公寓|安全屋|防盗门|封窗|浴缸蓄水|静音发电|一氧化碳|楼道封堵|独栋加固|室内避难)/;
    if (!hasMacroSettlement || b1Re.test(intentForScan)) {
      scorePair('B1', b1Re, diffD0 >= 0 && diffD0 <= 10 && !hasMacroSettlement ? 6 : 0);
    }
    const b2Re = (intimacyIntent && !hasBuildOrIndVerb)
      ? /(?:庄园|山谷|农庄|小型掩体|地堡|冻土|保温|地源热泵|水井|双水源|化粪池|排污|暖通|副楼|围墙|铁丝网|光伏|蓄电|柴发|地暖|冷库|水塔|净水|蓄水池)/
      : /(?:庄园|山谷|农庄|小型掩体|地堡|冻土|保温|地源热泵|水井|双水源|化粪池|排污|暖通|主楼.*层|副楼|围墙|铁丝网|光伏|蓄电|柴发|地暖|冷库|水塔|净水|蓄水池)/;
    scorePair('B2', b2Re, 0);
    scorePair('B3', /(?:全岛|海岛|\d{2,5}\s*(?:英亩|公顷|平方公里)|要塞|多区|核心区|防务港|干船坞|重型跑道|机库|小镇.*管网|轻工业区|重工业|防爆隔离|(?:多线|分标段|全线|\d+线|十[二]?线).*动工|总基建|基建|竣工|封顶|土建|一期|二期|水电站|大坝|抽水蓄能|混凝土|围界|哨塔|工地)/, hasMacroSettlement ? 2 : 0);

    // C1 / C2 / C3 Mobility & Logistics
    scorePair('C1', /(?:越野车|重卡|皮卡|房车|装甲车|SUV|车队|高速|公路|加油站|抽油|死车|清障|防滑链|爆胎|油耗|油罐车|拖车|工程车|挖掘机|推土机|改装车|防撞梁)/, 0);
    scorePair('C2', /(?:火车|列车|铁路|铁轨|铁道|内燃机车|货运站|编组站|道岔|公铁两用|车皮|压轨|枕木|钢轨|机务段|车厢|专列|铁道线|短支线)/, 0);
    scorePair('C3', /(?:湾流|大力神|L-100|公务机|运输机|直升机|水上飞机|固定翼|机场|航油|Jet-A|起降|飞赴|航线|跑道|游艇|快艇|驳船|滚装|轮渡|货轮|破冰船|海运|渡口|海峡|泊位|码头|船队|机队|锚地|集装箱)/, 0);

    // E1 / E2 Medical & Virology (peacetime E1 requires active or acute trauma/surgery cues rather than background hospital mentions)
    const e1Re = diffD0 >= -14
      ? /(?:急救|外伤|止血|清创|缝合|手术|骨折|气胸|抗生素|感染(?!体)|咬伤|抓伤|高烧|霍乱|防疫|隔离|检疫|医生|护士|外科|医院|诊所|伤员|输血|ICU|消杀|麻醉)/
      : /(?:急救|外伤|止血|清创|缝合|手术|骨折|气胸|高烧|霍乱|伤员|输血|ICU|麻醉)/;
    scorePair('E1', e1Re, 0);
    scorePair('E2', /(?:病毒|BSL|P-0|毒株|实验站|隔离实验|测序|抗体|疫苗|血清|阻断剂|PEP|(?:细胞|毒株)?培养(?:基)?|离心机|动物实验|生物安全|冻存|灭活|突变|基因)/, 0);

    // F1 / F2 Infected Ecology, Disasters & Tactical Combat
    if (allowPostWasteland || maxD0 >= -7) {
      scorePair('F1', /(?:丧尸|感染体|行尸|尸潮|尸群|疾行体|胀尸|酸蚀体|畸行体|暴君|核电站|化工厂|毒气|辐射|柴油菌|腐败|冻僵|尸臭|变异|进化|极寒|暴雪)/, diffD0 >= 0 ? 2 : 0);
    }
    const f2Re = /(?:交火|枪战|清剿|清场|突击|狙击|CQB|消音|亚音速|弹药基数|合成营|防卫营|特遣|火力掩护|迫击炮|近防炮|防空|巡逻防线|伏击|侦察|拉练|演习|哨兵|防线|布防|增援|炮击|无人机侦察)/;
    const f2PeaceActiveRe = /(?:交火|枪战|突击|狙击|CQB|消音|亚音速|伏击|战术演练|实弹演习)/;
    if (allowOutbreakUrban || f2PeaceActiveRe.test(intentForScan)) {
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
    scorePair('J1', /(?:农业|农牧|立体农业|植物工厂|温室|大棚|水培|留种|传家宝种|主粮|冬麦|小麦|马铃薯|土豆|大豆|海水.*养殖|水产|渔业|畜牧|肉牛|奶牛|养猪|养羊|养鸡|猪场|鸡舍|种猪|种禽|家禽|孵化|饲草|越冬热量|千卡|收割|播种|耕地)/, 0);
    const j2Re = (intimacyIntent && !hasBuildOrIndVerb)
      ? /(?:精锻|五轴CNC|五轴|母机|车床|铣床|三酸两碱|硫酸|硝酸|烧碱|合成氨|化肥|复装弹|底火|发射药|冶金|炼钢|铸造|木炭气|生物柴油|青霉素发酵|产业链|备件自制|炼油|砖窑|水泥|玻璃(?:窑|厂|产线)|造纸|纺织)/
      : /(?:精锻|五轴CNC|五轴|母机|车床|铣床|三酸两碱|硫酸|硝酸|烧碱|合成氨|化肥|复装弹|底火|发射药|冶金|炼钢|铸造|木炭气|生物柴油|青霉素发酵|产业链|备件自制|炼油|砖窑|水泥|玻璃|造纸|纺织)/;
    scorePair('J2', j2Re, 0);

    candidates.sort((a, b) => b.sc - a.sc);
    const activeCands = candidates.filter(c => c.actHits > 0);
    const passiveCands = candidates.filter(c => !(c.actHits > 0));
    const isAcuteThreatScene = isCriticalWindow || /(?:尸潮|感染体|丧尸|行尸|交火|枪战|突围|围困|袭击|破门|咬人|急诊封锁|警笛|爆炸|重伤|血腥)/.test(`${intentForScan} ${cleanScene}`);
    const isCasualFreeRest = !nsfwActive && !isTurn1 && !previewSkip && !isAcuteThreatScene && activeCands.length === 0 && rawUser.length >= 6 && !/^\s*[1-6]/.test(rawUser);
    const maxActiveSlots = nsfwActive ? 3 : 5;
    const maxTotalDomainSlots = nsfwActive ? 3 : 5;
    const maxPassiveFill = (nsfwActive || isCasualFreeRest) ? 0 : 2;
    let domainPicked = 0;
    for (let i = 0; i < activeCands.length && domainPicked < maxActiveSlots; i++) {
      routeSet.add(activeCands[i].code);
      domainPicked++;
    }
    let passivePicked = 0;
    for (let i = 0; i < passiveCands.length && domainPicked < maxTotalDomainSlots && passivePicked < maxPassiveFill; i++) {
      routeSet.add(passiveCands[i].code);
      domainPicked++;
      passivePicked++;
    }

    // Fallback baseline whenever 0 domain modules were picked (prevents 0-module routing vacuum on freeform oral turns)
    if (domainPicked === 0 && !nsfwActive) {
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

    return {
      buildAdultFemaleAliasLookup,
      parseActionCardSelection,
      resolveUserQueryWithActionCard,
      detectNsfwIntent,
      isDormantPreOutbreakContact,
      buildFrozenL1Baseline,
      buildL1Index,
      scoreRecord,
      getRecordAgeDays,
      extractPureProseFromAiFloor,
      calcClauseBigramOverlap,
      parseTaskTargetDateUtc,
      buildBackgroundTaskClockGuard,
      buildActionCardCooldownGuard,
      detectRecentProseRepetitions,
      buildPrevTurnHotContinuity,
      extractCoPresentNpcNames,
      retrieveAndAssemblePrompt,
      buildStarkAiPromptSection,
      STEP_BASE_MSGS,
      STEP_JUMP_MSGS,
      STEP_SAFE_MAX_CHARS,
      STEP_PER_MSG_CAP_CHARS,
      resetSteppedWindowRatchet,
      getSteppedWindowRatchet,
      setSteppedWindowRatchet,
      getApiMsgCharLen,
      applySteppedCacheWindowToApiChat,
      ACTIVE_GUN_PERMIT_INTENT_RE,
      purifySceneFor4DRouter,
      compute4DWorldbookRouteSeed
    };
  }

  if (isNode) {
    const deps = Object.assign(
      {},
      require('./L1_core'),
      require('./L2_radar'),
      require('./L3_entities')
    );
    module.exports = factory(deps, globalThis);
  } else {
    const regToken = reg.define('L6', ['L1', 'L2', 'L3'], factory, localWin);
    if (localWin && typeof localWin.addEventListener === 'function') {
      const onUnload = () => reg.undefine('L6', regToken);
      localWin.addEventListener('pagehide', onUnload, { once: true });
      localWin.addEventListener('unload', onUnload, { once: true });
    }
  }
})();
