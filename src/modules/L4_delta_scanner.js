// META: {"id":"apoc-l4-delta-scanner","name":"【L4·增量解析层】apoc-delta指令编译器与历史楼层对账扫描","enabled":true,"type":"script"}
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
    AI_CAPABLE_TECH_RE,
    BLACK_TECH_RE,
    UNAMBIGUOUS_MIL_TACTICAL_RE,
    NSFW_PART_SCHEMA,
    MIL_EQUIP_HINT_RE,
    MIL_TEAM_HINT_RE,
    normPipe,
    assignEntityId,
    parseEntityIdToken,
    findKeyByEntityId,
    cleanKey,
    canonicalNpcName,
    isUnchangedToken,
    joinTailParts,
    sliceAtBoundary,
    stripNegatedAbilityClauses,
    isSyntheticId,
    EXPLICIT_SUPER_TECH_CAT_RE,
    isSuperTechEquip,
    isMinorNpc,
    isEntityIdNameCompatible,
    isValidPowerTierToken,
    extractFloorTimelineMeta,
    parseCountNum,
    formatDeductedCount,
    mergeField,
    charBagContainment,
    normalizeZoneMatchSlug,
    isSameWipTopic,
    stripOwnedLandmarkSuffix,
    extractCanonicalSettlementStem,
    EVENT_NOISE_IN_TRAIT_RE,
    extractRelationNum,
    hasNsfwContent,
    mergeNsfwSubVault,
    upsertNpc,
    findExactEquipKey,
    findSimilarKey,
    canonicalizeTeamNameAndNotes,
    upsertTeam,
    composeSiteDetail,
    canonicalNodeName,
    findSimilarNodeKey,
    upsertNodeRecord,
    extractWipMeta,
    areWipSitesCompatible,
    upsertSiteRecord,
    sanitizeAiCoreRecord,
    mergeEquipSpecPreservingTraits,
    findExistingTaskKey,
    upsertTaskRecord,
    completeTaskRecord
  } = deps;

  // Apply structured ```Delta block lines
  function applyDeltaBlock(db, deltaText, floor, deltaOpts = {}) {
    const lines = String(deltaText || '').split(/\r?\n/);
    for (const rawLine of lines) {
      let line = normPipe(rawLine);
      if (!line || line.startsWith('//') || line.startsWith('```')) continue;
      if (line.startsWith('#')) {
        // Recover concrete Delta instructions where the model copied leading "# " from schema comments,
        // while keeping prose section headers ("# 人员更新") and template placeholder rows ignored.
        const uncommented = line.replace(/^#+\s*/, '');
        const isConcreteDeltaCmd = /^(?:UPSERT|ADD|UPDATE|INSERT|新增|更新|NSFW|私密|RECLASS|民转军|民改军|ARCHIVE|归档|COMPLETE|FINISH|DONE|结项|完工|REMOVE|CONSUME|核销|移除)\s*\|/i.test(uncommented);
        const hasSchemaPlaceholder = /<[^>\n]{1,40}>|(?:标准全名|标准型号全称|已有可?带#Pxx|已有可?带#EC)/i.test(uncommented);
        if (!isConcreteDeltaCmd || hasSchemaPlaceholder) continue;
        line = uncommented;
      }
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
        const allowExplicitNsfw = db.npcs[name] && !isMinorNpc(db.npcs[name]) && (
          String(db?.player_ledger?.originGender || '').trim() !== '男' ||
          !/^男/.test(db.npcs[name].genderAge || '') ||
          (typeof deps.isEligibleIntimatePartnerNpc === 'function' && deps.isEligibleIntimatePartnerNpc(db.npcs[name], db, { includeUnavailable: true }))
        );
        if (!allowExplicitNsfw) continue;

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
        if (deltaOpts && deltaOpts.touchedNsfw && typeof deltaOpts.touchedNsfw.add === 'function') deltaOpts.touchedNsfw.add(name);
        db.npcs[name].updatedFloor = floor;
        db.npcs[name].updatedDate = db._lastFloorDate || db.npcs[name].updatedDate || '';
        continue;
      }

      // 2. RECLASS (Civilian -> Military Reclassification — supports both "RECLASS | EQUIP | [#ECxx]..." and shorthand "RECLASS | [#ECxx]...")
      if (actRaw === 'RECLASS' || actRaw === '民转军' || actRaw === '民改军') {
        const hasExplicitEquipTbl = /^(?:EQUIP|EQUIP_CIV|EQUIP_MIL|设备|民用设备|军用设备)$/i.test(tblRaw);
        const cIdx = hasExplicitEquipTbl ? 2 : 1;
        const rTok = hasExplicitEquipTbl ? idTok2 : parseEntityIdToken(parts[1]);
        const rawIdHitCiv = rTok.id ? findKeyByEntityId(db.equips_civ, rTok.id) : '';
        const idHitCiv = (rawIdHitCiv && (!rTok.cleanText || isEntityIdNameCompatible(rawIdHitCiv, rTok.cleanText, 'equips_civ'))) ? rawIdHitCiv : '';
        const civRaw = cleanKey(rTok.cleanText || idHitCiv || parts[cIdx]);
        const civKey = idHitCiv || findSimilarKey(db.equips_civ, civRaw, true) || civRaw;
        const civRec = civKey ? db.equips_civ[civKey] : null;
        const qtyStr = parts[cIdx + 1] || '1';
        const effectiveQty = /^(?:ALL|全部)$/i.test(qtyStr) ? (civRec?.count || '1') : qtyStr;
        const milKey = cleanKey(parts[cIdx + 2] || parts[cIdx]);
        const milCatRaw = parts[cIdx + 3] || '';
        const loadout = parts[cIdx + 4] || '[民改军] 战术改装列装';
        const loc = joinTailParts(parts, cIdx + 5);

        if (civKey && civRec) {
          if (/^(?:ALL|全部)$/i.test(qtyStr)) {
            delete db.equips_civ[civKey];
          } else {
            const rem = formatDeductedCount(civRec.count, qtyStr);
            if (rem === 0) {
              delete db.equips_civ[civKey];
            } else if (rem !== null) {
              civRec.count = String(rem);
              civRec.updatedFloor = floor;
              Object.defineProperty(civRec, '_partialReclass', {
                value: true,
                enumerable: false,
                writable: true,
                configurable: true
              });
            }
          }
        }
        if (milKey) {
          const prevM = db.equips_mil[milKey];
          let nextCount = effectiveQty;
          if (prevM && parseCountNum(prevM.count) !== null && parseCountNum(effectiveQty) !== null) {
            const extractLeadUnit = (s) => ((String(s || '').match(/^\s*[\d,.]+\s*([^\s（(［\[+＋\d]*)/) || [])[1] || '').trim();
            const unit = extractLeadUnit(prevM.count) || extractLeadUnit(effectiveQty);
            nextCount = `${+(parseCountNum(prevM.count) + parseCountNum(effectiveQty)).toFixed(2)}${unit}`;
          }
          const finalLoadoutRaw = loadout.includes('民改军') ? loadout : `[民改军] ${loadout}`;
          const explicitStReclass = Boolean(EXPLICIT_SUPER_TECH_CAT_RE && EXPLICIT_SUPER_TECH_CAT_RE.test(String(milCatRaw || '').trim()));
          const safeMilCatRaw = explicitStReclass ? '' : milCatRaw;
          const inheritedSt = Boolean(prevM?.superTech || civRec?.superTech || explicitStReclass);
          const mergedReclassLoadout = typeof mergeEquipSpecPreservingTraits === 'function'
            ? mergeEquipSpecPreservingTraits(prevM?.loadout || civRec?.spec || '', finalLoadoutRaw, { model: milKey, superTech: inheritedSt })
            : finalLoadoutRaw;
          db.equips_mil[milKey] = {
            id: prevM?.id,
            model: milKey,
            category: normalizeMilEquipCategory(mergeField(prevM?.category, safeMilCatRaw), milKey, mergedReclassLoadout),
            count: nextCount,
            loadout: mergedReclassLoadout,
            location: mergeField(prevM?.location, loc || civRec?.location || ''),
            originCiv: civRaw || prevM?.originCiv || '',
            superTech: inheritedSt || undefined,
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
        const archiveReason = joinTailParts(parts, 3);
        const isPermanentExitNpc = /(?:阵亡|牺牲|战死|身亡|死亡|遇难|殉职|丧生|已故|死于|殒命|尸变|处决|击毙|叛逃|背叛|决裂|驱逐|流放|永别|永久退场|彻底断联)/.test(archiveReason);
        const isMissingOrCapturedNpc = /(?:失踪|失联|下落不明|被俘|被掳|滞留外域)/.test(archiveReason);
        if (db.npcs[key]) {
          const isLowBond = extractRelationNum(db.npcs[key].score) < 60 && !hasNsfwContent(db.npcs[key].nsfw);
          if (isPermanentExitNpc || (isLowBond && !isMissingOrCapturedNpc)) {
            db.npcs[key].archived = true;
            db.npcs[key].status = archiveReason || '已归档/离队';
            db.npcs[key].updatedFloor = floor;
            db.npcs[key].updatedDate = db._lastFloorDate || db.npcs[key].updatedDate || '';
          } else if (archiveReason) {
            // High-bond missing/captured NPC: keep unarchived so full dossier & NSFW sub-vault survive for rescue, while updating status so 5/6 cards skip them
            db.npcs[key].status = archiveReason;
            db.npcs[key].updatedFloor = floor;
            db.npcs[key].updatedDate = db._lastFloorDate || db.npcs[key].updatedDate || '';
          }
        }
        continue;
      }

      // 3B. COMPLETE / FINISH TASK
      if (actRaw === 'COMPLETE' || actRaw === 'FINISH' || actRaw === 'DONE' || actRaw === '结项' || actRaw === '完工') {
        if (/^(?:TASK|MISSION|任务|委派任务|远征任务|工程任务|长线任务)$/i.test(tblRaw)) {
          if (typeof completeTaskRecord === 'function') {
            completeTaskRecord(db, parts[2], joinTailParts(parts, 3), floor);
          }
          // If the AI referenced a WIP site ID (e.g. [#S192]) surfaced in the unified task board, also retire the WIP site cleanly
          if (idTok2.id && /^S\d+$/i.test(idTok2.id) && !(typeof isSyntheticId === 'function' && isSyntheticId(idTok2.id))) {
            const hitSiteK = findKeyByEntityId(db.sites, idTok2.id);
            if (hitSiteK && db.sites[hitSiteK] && db.sites[hitSiteK].stage === 'wip') {
              const zRem = db.sites[hitSiteK].zoneName || '';
              const sRem = db.sites[hitSiteK].siteName || '';
              if (zRem) {
                if (!Array.isArray(db._removedWipTopics)) db._removedWipTopics = [];
                db._removedWipTopics.push({ siteName: cleanKey(sRem), zoneName: cleanKey(zRem), floor });
              }
              delete db.sites[hitSiteK];
            }
          }
          continue;
        }
      }

      // 4. REMOVE / CONSUME
      if (actRaw === 'REMOVE' || actRaw === 'CONSUME' || actRaw === '核销' || actRaw === '移除') {
        if (/^(?:TASK|MISSION|任务|委派任务|远征任务|工程任务|长线任务)$/i.test(tblRaw)) {
          const hasAllCol = /^ALL$/i.test(String(parts[3] || '').trim());
          const reasonStr = (parts.length >= 5 && hasAllCol)
            ? joinTailParts(parts, 4)
            : (parts.length === 4 && hasAllCol ? '' : joinTailParts(parts, 3));
          if (/(?:取消|作废|终止|废弃|撤销)/.test(reasonStr) && db.tasks) {
            const hitTk = typeof findExistingTaskKey === 'function'
              ? findExistingTaskKey(db, idTok2.cleanText || cleanKey(parts[2]), idTok2.id)
              : (idTok2.id ? findKeyByEntityId(db.tasks, idTok2.id) : (db.tasks[cleanKey(parts[2])] ? cleanKey(parts[2]) : ''));
            if (hitTk && db.tasks[hitTk]) delete db.tasks[hitTk];
          } else if (typeof completeTaskRecord === 'function') {
            completeTaskRecord(db, parts[2], reasonStr, floor);
          }
          continue;
        }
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
          const validLookupId = (idTok2.id && !(typeof isSyntheticId === 'function' && isSyntheticId(idTok2.id))) ? idTok2.id : '';
          const idHitK = validLookupId ? findKeyByEntityId(db[mapName], validLookupId) : '';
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
          const PURE_QTY_TOKEN_RE = /^\s*-?\s*\d+(?:\.\d+)?\s*(?:辆|台|套|艘|架|支|挺|发|枚|箱|批|具|部|门|座|只|个|条|人|名|吨|公斤|kg|升|L)?\s*$/i;
          const isExplicitPureQty = PURE_QTY_TOKEN_RE.test(qty);
          // Auto-retire matching transit/incorporation WIP site entries when a unit completes arrival/reorganization!
          const reasonBlob = `${rawK} ${(!isExplicitPureQty && !/^(?:ALL|全部)$/i.test(qty)) ? qty : ''} ${joinTailParts(parts, 4)}`;
          const unitNumM = reasonBlob.match(/(?<!\d)(第\d+(?:步兵师|装甲师|师|旅|团|营)|\d+(?:步兵师|装甲师))/);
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
            if (/^(?:ALL|全部)$/i.test(qty) || !isExplicitPureQty || !db[mapName][key][qtyField]) {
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
          const NPC_TITLE_SUFFIX_RE = /(?:顾问|队长|博士|教授|医生|医师|主任|总监|总工|工长|师傅|老板|经理|秘书|助理|警长|探长|连长|营长|团长|排长|班长|科长|处长|局长|老伯|大叔|大姐|阿姨|先生|女士|小姐|老总|主管|工程师|律师)$/;
          const isTitleToGivenUpgrade = (oldNm, newNm) => {
            if (!oldNm || !newNm || oldNm === newNm) return false;
            const tm = oldNm.match(/^([\u4e00-\u9fa5]{1,2})(?:顾问|队长|博士|教授|医生|医师|主任|总监|总工|工长|师傅|老板|经理|秘书|助理|警长|探长|连长|营长|团长|排长|班长|科长|处长|局长|老伯|大叔|大姐|阿姨|先生|女士|小姐|老总|主管|工程师|律师)$/);
            if (!tm || NPC_TITLE_SUFFIX_RE.test(newNm)) return false;
            return /^[\u4e00-\u9fa5]{2,4}$/.test(newNm) && newNm.startsWith(tm[1]);
          };
          const rawIdHitNpc = idTok2.id ? findKeyByEntityId(db.npcs, idTok2.id) : '';
          const cleanCanonNpc = canonicalNpcName(idTok2.cleanText || '');
          const npcNameCompat = !cleanCanonNpc || isEntityIdNameCompatible(rawIdHitNpc, cleanCanonNpc, 'npcs') || isTitleToGivenUpgrade(rawIdHitNpc, cleanCanonNpc);
          let idHitNpc = (rawIdHitNpc && (!(db.npcs[cleanCanonNpc] && cleanCanonNpc !== rawIdHitNpc) && npcNameCompat)) ? rawIdHitNpc : '';
          if (
            idHitNpc &&
            cleanCanonNpc &&
            cleanCanonNpc !== idHitNpc &&
            !db.npcs[cleanCanonNpc] &&
            cleanCanonNpc.length >= 2 &&
            cleanCanonNpc.length <= 18 &&
            !/[/／&＆]/.test(cleanCanonNpc) &&
            (
              (cleanCanonNpc.length > idHitNpc.length && cleanCanonNpc.includes(idHitNpc) && !NPC_TITLE_SUFFIX_RE.test(cleanCanonNpc)) ||
              isTitleToGivenUpgrade(idHitNpc, cleanCanonNpc)
            )
          ) {
            db.npcs[cleanCanonNpc] = { ...db.npcs[idHitNpc], name: cleanCanonNpc };
            delete db.npcs[idHitNpc];
            idHitNpc = cleanCanonNpc;
          }
          const resolvedNpcName = idHitNpc || cleanCanonNpc || idTok2.cleanText || parts[2];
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
          const EXPLICIT_VOICE_DESC_RE = /(?:语感|语态|口吻|声线|腔调|语调|说话|言谈|措辞|口音|句式|冷冽|温婉|干练|沉稳|爽朗|克制|毒舌|幽默|柔和|凌厉)/;
          const DATED_TASK_VERB_RE = /(?:20\d{2}|率队|驻守|前往|完成|负责|押运|巡逻|清障|待命|接管|装配)/;
          const voiceColNoCoast = String(parts[11] || '').replace(/[东西南北]岸/g, '');
          const hasExplicitVoiceCol = parts.length >= 13 && (
            isUnchangedToken(parts[11]) ||
            (EXPLICIT_VOICE_DESC_RE.test(parts[11]) && !EVENT_NOISE_IN_TRAIT_RE.test(voiceColNoCoast) && !DATED_TASK_VERB_RE.test(parts[11]))
          );
          if (hasExplicitVoiceCol) {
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
            const mergedNote = parts.length >= 13
              ? parts.slice(11).map(s => String(s || '').trim()).filter(s => s && !isUnchangedToken(s)).join('｜')
              : joinTailParts(parts, 11, true);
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
              voice: '',
              note: mergedNote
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
          const isSynEqId = Boolean(idTok2.id && typeof isSyntheticId === 'function' && isSyntheticId(idTok2.id));
          const safeEqId = isSynEqId ? '' : idTok2.id;
          const idKey = safeEqId ? findKeyByEntityId(db.equips_civ, safeEqId) : '';
          const model = cleanKey(idTok2.cleanText || idKey || parts[2]);
          if (!model) continue;
          if (isSynEqId && /^随身空间·|^无限储物空间·/.test(model)) continue;
          const cleanEqCount = (raw, prevCnt) => {
            const s = String(raw || '').replace(/\[(?:民改军|NEW|↑|↓)\]/gi, '').replace(/［(?:民改军|NEW|↑|↓)］/gi, '').trim();
            return s || (prevCnt ? '不变' : '1');
          };
          const explicitStCol3 = Boolean(EXPLICIT_SUPER_TECH_CAT_RE && EXPLICIT_SUPER_TECH_CAT_RE.test(String(parts[3] || '').trim()));
          if (!PURE_CIV_IND_RE.test(model) && UNAMBIGUOUS_MIL_TACTICAL_RE.test(model)) {
            const mKey = findExactEquipKey(db.equips_mil, model) || model;
            const prevM = db.equips_mil[mKey] || {};
            const idCivCompat = Boolean(idKey && db.equips_civ[idKey] && (!idTok2.cleanText || isEntityIdNameCompatible(idKey, model, 'equips_civ')));
            const oldCivKey = idCivCompat ? idKey : (db.equips_civ[model] ? model : findExactEquipKey(db.equips_civ, model));
            const oldCiv = oldCivKey ? db.equips_civ[oldCivKey] : null;
            const baseCount = prevM.count || oldCiv?.count || '';
            const baseLoadout = prevM.loadout || oldCiv?.spec || '';
            const baseLoc = prevM.location || oldCiv?.location || '';
            const stFlag = Boolean(prevM.superTech || oldCiv?.superTech || explicitStCol3);
            const nextPromLoadout = typeof mergeEquipSpecPreservingTraits === 'function'
              ? mergeEquipSpecPreservingTraits(baseLoadout, parts[5], { model: mKey, superTech: stFlag })
              : mergeField(baseLoadout, parts[5]);
            if (oldCivKey) delete db.equips_civ[oldCivKey];
            db.equips_mil[mKey] = {
              id: prevM.id,
              model: mKey,
              category: classifyMilEquipCategory(mKey),
              count: mergeField(baseCount, cleanEqCount(parts[4], baseCount)),
              loadout: nextPromLoadout,
              location: mergeField(baseLoc, joinTailParts(parts, 6)),
              originCiv: prevM.originCiv || oldCivKey || '',
              superTech: stFlag || undefined,
              updatedFloor: floor,
              updatedDate: db._lastFloorDate || prevM.updatedDate || oldCiv?.updatedDate || ''
            };
            assignEntityId(db, 'equips_mil', db.equips_mil[mKey]);
          } else {
            const exactMatchOther = findExactEquipKey(db.equips_civ, model);
            const idCompat = Boolean(idKey && (!idTok2.cleanText || isEntityIdNameCompatible(idKey, model, 'equips_civ')));
            const useIdKey = (idCompat && (!exactMatchOther || exactMatchOther === idKey)) ? idKey : '';
            const key = (useIdKey && !idTok2.cleanText) ? useIdKey : (exactMatchOther || model);
            const prev = (useIdKey && db.equips_civ[useIdKey]) ? db.equips_civ[useIdKey] : (db.equips_civ[key] || {});
            if (useIdKey && useIdKey !== key) delete db.equips_civ[useIdKey];
            const stFlag = Boolean(prev.superTech || explicitStCol3);
            const nextCivSpec = typeof mergeEquipSpecPreservingTraits === 'function'
              ? mergeEquipSpecPreservingTraits(prev.spec, parts[5], { model: key, category: prev.category, superTech: stFlag })
              : mergeField(prev.spec, parts[5]);
            const rawCivCat = mergeField(prev.category, explicitStCol3 ? '' : (parts[3] || ''));
            const nextCivLoc = mergeField(prev.location, joinTailParts(parts, 6));
            const bornInStorage = Boolean(
              prev._bornInStorage ||
              (!prev.model && /(?:无限储物空间|随身.*空间|时间静止|未部署|待配发)/.test(nextCivLoc || ''))
            );
            db.equips_civ[key] = {
              id: prev.id || (!idKey ? (safeEqId || undefined) : undefined),
              model: key,
              category: normalizeCivEquipCategory(rawCivCat, `${key} ${nextCivSpec}`),
              count: mergeField(prev.count, cleanEqCount(parts[4], prev.count)),
              spec: nextCivSpec,
              location: nextCivLoc,
              superTech: stFlag || undefined,
              updatedFloor: floor,
              updatedDate: db._lastFloorDate || prev.updatedDate || ''
            };
            Object.defineProperty(db.equips_civ[key], '_bornInStorage', {
              value: bornInStorage,
              enumerable: false,
              writable: true,
              configurable: true
            });
            assignEntityId(db, 'equips_civ', db.equips_civ[key]);
          }
        } else if (tblRaw === 'EQUIP_MIL' || tblRaw === '军用设备') {
          const isSynMilId = Boolean(idTok2.id && typeof isSyntheticId === 'function' && isSyntheticId(idTok2.id));
          const safeMilId = isSynMilId ? '' : idTok2.id;
          const idKey = safeMilId ? findKeyByEntityId(db.equips_mil, safeMilId) : '';
          const model = cleanKey(idTok2.cleanText || idKey || parts[2]);
          if (!model) continue;
          const cleanEqCount = (raw, prevCnt) => {
            const s = String(raw || '').replace(/\[(?:民改军|NEW|↑|↓)\]/gi, '').replace(/［(?:民改军|NEW|↑|↓)］/gi, '').trim();
            return s || (prevCnt ? '不变' : '1');
          };
          const explicitStCol3 = Boolean(EXPLICIT_SUPER_TECH_CAT_RE && EXPLICIT_SUPER_TECH_CAT_RE.test(String(parts[3] || '').trim()));
          const exactMatchOther = findExactEquipKey(db.equips_mil, model);
          const idCompat = Boolean(idKey && (!idTok2.cleanText || isEntityIdNameCompatible(idKey, model, 'equips_mil')));
          const useIdKey = (idCompat && (!exactMatchOther || exactMatchOther === idKey)) ? idKey : '';
          const key = (useIdKey && !idTok2.cleanText) ? useIdKey : (exactMatchOther || model);
          const prev = (useIdKey && db.equips_mil[useIdKey]) ? db.equips_mil[useIdKey] : (db.equips_mil[key] || {});
          if (useIdKey && useIdKey !== key) delete db.equips_mil[useIdKey];
          const stFlag = Boolean(prev.superTech || explicitStCol3);
          const nextMilLoadout = typeof mergeEquipSpecPreservingTraits === 'function'
            ? mergeEquipSpecPreservingTraits(prev.loadout, parts[5], { model: key, category: prev.category, superTech: stFlag })
            : mergeField(prev.loadout, parts[5]);
          const rawMilCat = mergeField(prev.category, explicitStCol3 ? '' : (parts[3] || ''));
          db.equips_mil[key] = {
            id: prev.id || (!idKey ? (safeMilId || undefined) : undefined),
            model: key,
            category: normalizeMilEquipCategory(rawMilCat, key, nextMilLoadout),
            count: mergeField(prev.count, cleanEqCount(parts[4], prev.count)),
            loadout: nextMilLoadout,
            location: mergeField(prev.location, joinTailParts(parts, 6)),
            originCiv: prev.originCiv || '',
            superTech: stFlag || undefined,
            updatedFloor: floor,
            updatedDate: db._lastFloorDate || prev.updatedDate || ''
          };
          assignEntityId(db, 'equips_mil', db.equips_mil[key]);
        } else if (tblRaw === 'SITE' || tblRaw === '据点' || tblRaw === '空间') {
          const isSynSiteId = Boolean(idTok2.id && typeof isSyntheticId === 'function' && isSyntheticId(idTok2.id));
          const stRawPre = String(parts[3] || '').trim();
          const isWipPre = /在建|待建|在途|施工|规划|待并编|起草|wip/i.test(stRawPre);
          // Drop synthetic WIP echo lines (e.g. [S9002]/[S9003] echoed from panel) so they never mint duplicate WIP sites; built promotions strip synthetic ID and resolve by name
          if (isSynSiteId && isWipPre) continue;
          const safeSiteId = isSynSiteId ? '' : idTok2.id;
          const idSiteKey = safeSiteId ? findKeyByEntityId(db.sites, safeSiteId) : '';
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
            const refSite = useIdTarget || existingNameMatch;
            if (
              refSite &&
              refSite.siteName &&
              !/^(?:进行中工程与行动队列|当前落脚空间)$/.test(refSite.siteName) &&
              refSite.siteName !== rawKey &&
              isSameWipTopic(refSite.zoneName, rawKey)
            ) {
              siteName = refSite.siteName;
              zoneName = rawKey;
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
        } else if (/^(?:TASK|MISSION|任务|委派任务|远征任务|工程任务|长线任务)$/i.test(tblRaw)) {
          if (typeof upsertTaskRecord === 'function') {
            const rawSiteId = (idTok2.id && /^S\d+$/i.test(idTok2.id)) ? idTok2.id : '';
            const isSynSiteId = Boolean(rawSiteId && typeof isSyntheticId === 'function' && isSyntheticId(rawSiteId));
            const refSiteId = (rawSiteId && !isSynSiteId) ? rawSiteId : '';
            // Guard F1-A: Any synthetic #S9xxx or cross-table #Sxx (built or missing) must NEVER mint a ghost db.tasks record!
            if (isSynSiteId) continue;
            const validTkIdRaw = (idTok2.id && /^TK\d+$/i.test(idTok2.id) && !(typeof isSyntheticId === 'function' && isSyntheticId(idTok2.id))) ? idTok2.id : '';
            const oldTaskKey = (validTkIdRaw && db.tasks) ? findKeyByEntityId(db.tasks, validTkIdRaw) : '';
            // Guard F1-B: Reject #TKxx hijack if incoming title is incompatible with the existing #TKxx task!
            const tkIdCompatible = !oldTaskKey || !idTok2.cleanText || isEntityIdNameCompatible(oldTaskKey, idTok2.cleanText, 'tasks');
            const effectiveTkId = tkIdCompatible ? validTkIdRaw : '';
            const taskTitle = idTok2.cleanText || (tkIdCompatible ? oldTaskKey : '') || cleanKey(parts[2]);
            if (taskTitle) {
              // Standard 8-col: UPSERT | TASK | [#TKxx]任务名 | 类别 | 负责人/编队 | 进度或状态 | 排期/目标日 | 最新实况
              // Compact 6/7-col fallback supported seamlessly
              let tCat = parts[3] || '';
              let tOwner = parts[4] || '';
              let tProg = parts[5] || '';
              let tSched = parts.length >= 8 ? (parts[6] || '') : '';
              let tDetail = parts.length >= 8 ? joinTailParts(parts, 7) : joinTailParts(parts, 6);
              if (parts.length === 6) {
                tProg = parts[4] || '';
                tOwner = '';
                tDetail = parts[5] || '';
              }
              if (refSiteId) {
                // Route WIP #Sxx to db.sites; ignore built/missing #Sxx so it NEVER creates a duplicate ghost task
                const hitSiteKey = db.sites ? findKeyByEntityId(db.sites, refSiteId) : '';
                if (hitSiteKey && db.sites[hitSiteKey] && db.sites[hitSiteKey].stage === 'wip') {
                  const sRec = db.sites[hitSiteKey];
                  if ((sRec.updatedFloor || 0) < floor) {
                    const composedWipText = [tProg, tSched, tDetail].filter(x => x && !isUnchangedToken(x)).join(' ｜ ');
                    if (composedWipText) {
                      upsertSiteRecord(db, sRec.siteName, sRec.zoneName, 'wip', composedWipText, floor, false, sRec.id);
                    }
                  }
                }
              } else {
                upsertTaskRecord(db, taskTitle, {
                  id: effectiveTkId || undefined,
                  category: tCat,
                  owner: tOwner,
                  progress: tProg,
                  schedule: tSched,
                  detail: tDetail,
                  updatedDate: db._lastFloorDate || ''
                }, floor);
              }
            }
          }
        } else if (tblRaw === 'CHRONICLE' || tblRaw === '纪事' || tblRaw === '大事记') {
          let id = cleanKey(parts[2]) || `C-F${floor}`;
          const date = parts[3] || '';
          const place = parts[4] || '';
          const summary = joinTailParts(parts, 5);
          if (!summary) continue;
          const normChronDate = (d) => ((String(d || '').match(/(20\d{2}\s*[.年/-]\s*\d{1,2}\s*[.月/-]\s*\d{1,2})/) || [])[1] || '')
            .replace(/\s+/g, '')
            .replace(/[年/-]/g, '.')
            .replace(/月/g, '.')
            .replace(/\.0*(\d)/g, '.$1');
          const existIdx = db.chronicle.findIndex(c => c.id === id);
          if (existIdx >= 0) {
            const prevEntry = db.chronicle[existIdx];
            const prevDateKey = normChronDate(prevEntry?.date);
            const nextDateKey = normChronDate(date);
            const isDistinctLaterEvent = Boolean(
              prevDateKey &&
              nextDateKey &&
              prevDateKey !== nextDateKey &&
              prevEntry.floor &&
              floor &&
              prevEntry.floor !== floor
            );
            if (isDistinctLaterEvent && /^C-\d+$/i.test(id)) {
              let maxC = 0;
              for (const c of db.chronicle) {
                const cm = String(c?.id || '').match(/^C-0*(\d+)$/i);
                if (cm) maxC = Math.max(maxC, parseInt(cm[1], 10));
              }
              id = `C-${String(maxC + 1).padStart(2, '0')}`;
              db.chronicle.push({ id, date, place, summary, floor });
            } else {
              db.chronicle[existIdx] = { id, date, place, summary, floor };
            }
          } else {
            db.chronicle.push({ id, date, place, summary, floor });
          }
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
    if (!c || isUnchangedToken(c) || c === '民用设施设备' || (EXPLICIT_SUPER_TECH_CAT_RE && EXPLICIT_SUPER_TECH_CAT_RE.test(c))) return classifyCivEquipCategory(mSpec);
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
        loadout: typeof mergeEquipSpecPreservingTraits === 'function'
          ? mergeEquipSpecPreservingTraits(prev.loadout, originCiv ? `[民改军] ${specStr || '战术改装列装'}` : specStr, { model: key, superTech: prev.superTech })
          : mergeField(prev.loadout, originCiv ? `[民改军] ${specStr || '战术改装列装'}` : specStr),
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
        spec: typeof mergeEquipSpecPreservingTraits === 'function'
          ? mergeEquipSpecPreservingTraits(prev.spec, specStr, { model: key, superTech: prev.superTech })
          : mergeField(prev.spec, specStr),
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
    if (selfPanelM) {
      const posSelfBody = typeof stripNegatedAbilityClauses === 'function' ? stripNegatedAbilityClauses(selfPanelM[1]) : selfPanelM[1];
      if (AI_CAPABLE_TECH_RE.test(posSelfBody)) db._hasStarkTech = true;
      if (BLACK_TECH_RE && BLACK_TECH_RE.test(posSelfBody)) db._hasBlackTech = true;
      if (/离线战术\s*AI\s*中枢/i.test(posSelfBody)) db._hasOfflineAiSystem = true;
    }
    const aiCorePanelM = mesText.match(/<details[^>]*apoc-(?:aicore|jarvis)[^>]*>([\s\S]*?)<\/details>/i);
    if (aiCorePanelM) {
      const innerAi = aiCorePanelM[1];
      const sumM = innerAi.match(/<summary>\s*([^<｜|]+?)\s*(?:\s+·\s+[^<]*|[｜|][^<]*)?<\/summary>/i) || innerAi.match(/<summary>\s*([^<·｜|]+?)\s*(?:[·｜|][^<]*)?<\/summary>/i);
      const rawTitleName = cleanKey(sumM ? sumM[1] : '').replace(/(?:离线)?(?:智能)?中枢$/, '').trim();
      const hwM = innerAi.match(/\*\*(?:算力与并网负载|算力与硬件挂载|算力与节点)\*\*[：:]\s*([^\n]+)/);
      const calM = innerAi.match(/\*\*(?:遥测与量化执行|全局遥测与后台微调|遥测巡检与量化执行|量化测算与路线提示|方案验算与矫正建议|本轮方案验算与矫正|方案矫正)\*\*[：:]\s*([^\n]+)/);
      const taskM = innerAi.match(/\*\*(?:脱敏图谱与后台课题|后台持续课题|工程图谱脱敏|后台课题)\*\*[：:]\s*([^\n]+)/);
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

    // 1. Native V2.9 ~ V3.2 ```Delta / ```apoc-delta block (+ <details class="apoc-delta"> raw fallback before Step 1Z)
    const touchedNsfw = new Set();
    const deltaBlocks = mesText.match(/```(?:Delta|apoc-delta)\s*([\s\S]*?)```/gi) || [];
    let hasAnyDelta = deltaBlocks.length > 0;
    if (deltaBlocks.length > 0) {
      for (const blk of deltaBlocks) {
        const inner = blk.replace(/^```(?:Delta|apoc-delta)\s*/i, '').replace(/```$/, '');
        applyDeltaBlock(db, inner, floor, { touchedNsfw });
      }
    } else {
      const rawDeltaDetails = mesText.match(/<details[^>]*apoc-delta[^>]*>([\s\S]*?)<\/details>/i);
      if (rawDeltaDetails) {
        const rawInner = rawDeltaDetails[1].replace(/<summary>[\s\S]*?<\/summary>/i, '').trim();
        if (rawInner) {
          applyDeltaBlock(db, rawInner, floor, { touchedNsfw });
          hasAnyDelta = true;
        }
      }
    }
    // 1Z. Flush buffered apoc-npcs NSFW rows ONLY when no same-floor NSFW Delta row touched this NPC (or slot is empty)
    for (const item of pendingPanelNsfw) {
      const curNpc = db.npcs[item.name];
      const okPanelNsfw = curNpc && !isMinorNpc(curNpc) && (
        typeof deps.isEligibleIntimatePartnerNpc === 'function'
          ? deps.isEligibleIntimatePartnerNpc(curNpc, db, { includeUnavailable: true })
          : !/^男/.test(curNpc.genderAge || '')
      );
      if (!okPanelNsfw) continue;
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
        const toUcBigrams = (str) => {
          const c = String(str || '').replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '');
          const set = new Set();
          for (let i = 0; i < c.length - 1; i++) set.add(c.slice(i, i + 2));
          return set;
        };
        const ucBigramOverlap = (a, b) => {
          const ba = toUcBigrams(a), bb = toUcBigrams(b);
          if (Math.min(ba.size, bb.size) < 6) return 0;
          let hits = 0;
          for (const g of ba) if (bb.has(g)) hits++;
          return hits / Math.min(ba.size, bb.size);
        };
        const extractLeadPlaceHub = (str) => {
          const head = String(str || '').replace(/^[，,、；;\s]+/, '').slice(0, 8);
          const cleanHead = head.replace(/[^\u4e00-\u9fa5]/g, '');
          if (cleanHead.length < 3) return '';
          if (/^(?:二零[一二]\d|今日|今夜|今晨|昨日|明日|与此同时|数千公里|万里之外|遥远的?极)/.test(cleanHead)) return '';
          return cleanHead.slice(0, 4);
        };
        const isSameUcThread = (oldText, newText) => {
          if (!oldText || !newText) return false;
          if (oldText.includes(newText.slice(0, 20)) || newText.includes(oldText.slice(0, 20))) return true;
          if (ucBigramOverlap(oldText, newText) >= 0.45) return true;
          const oldC1 = oldText.split(/[；;]/)[0] || oldText;
          const newC1 = newText.split(/[；;]/)[0] || newText;
          if (ucBigramOverlap(oldC1, newC1) >= 0.45) return true;
          const hubA = extractLeadPlaceHub(oldText);
          const hubB = extractLeadPlaceHub(newText);
          if (hubA && hubB && (hubA === hubB || (Math.min(hubA.length, hubB.length) >= 3 && (String(newText).slice(0, 8).includes(hubA) || String(oldText).slice(0, 8).includes(hubB))))) {
            return true;
          }
          return false;
        };
        db.recent_undercurrents = db.recent_undercurrents.filter(u => u && u.text && !isSameUcThread(u.text, snippet));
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
    if (!/[|｜]\s*(?:NODE|周边节点|PERIMETER|AREA|外部节点)\s*[|｜]/i.test(mesText)) {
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

    if (hasAnyDelta) {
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
    const eligiblePartners = allActive.filter(n =>
      typeof deps.isEligibleIntimatePartnerNpc === 'function'
        ? deps.isEligibleIntimatePartnerNpc(n, db)
        : (!isMinorNpc(n) && /(?:^|[·･•｜|\s])女/.test(n.genderAge || ''))
    );
    if (!eligiblePartners.length) return [];
    const shortCount = new Map();
    const getShortAliases = (nm) => {
      const out = [];
      if (nm.includes('·')) {
        const first = nm.split('·')[0].trim();
        const last = nm.split('·').pop().trim();
        if (first.length >= 2) out.push(first);
        if (last.length >= 2 && last !== first) out.push(last);
      } else if (nm.length === 3 && /^[\u4e00-\u9fa5]{3}$/.test(nm)) {
        out.push(nm.slice(1));
      } else if (nm.length === 4 && /^[\u4e00-\u9fa5]{4}$/.test(nm)) {
        out.push(nm.slice(-2));
      }
      return out;
    };
    for (const n of allActive) {
      const seenForNpc = new Set(getShortAliases(n.name));
      if (n.name.length === 2) seenForNpc.add(n.name);
      for (const al of seenForNpc) {
        if (al.length >= 2) shortCount.set(al, (shortCount.get(al) || 0) + 1);
      }
    }
    const found = [];
    for (const n of eligiblePartners) {
      const aliases = getShortAliases(n.name);
      const hit = s.includes(n.name) || aliases.some(al => al.length >= 2 && (shortCount.get(al) || 0) === 1 && s.includes(al));
      if (hit && !found.includes(n.name)) found.push(n.name);
    }
    return found;
  }

  return {
    applyDeltaBlock,
    canonicalEquipModel,
    PURE_CIV_IND_RE,
    classifyCivEquipCategory,
    classifyMilEquipCategory,
    normalizeCivEquipCategory,
    normalizeMilEquipCategory,
    registerEquipItem,
    extractEquipsFromClause,
    extractCleanSiteHeaderTitle,
    splitTopLevelSemicolons,
    compactMatchChars,
    isMatchingRemovedWipTopic,
    findMatchingWipKeyForPanelItem,
    reconcileFromApocSitePanel,
    scanMainHouseMilestonesInFloor,
    scanLegacyFloor,
    parseApocActCards,
    matchAdultFemaleNamesInText
  };
  }

  if (isNode) {
    const deps = Object.assign({}, require('./L1_core'), require('./L2_radar'), require('./L3_entities'));
    module.exports = factory(deps, globalThis);
  } else {
    const regToken = reg.define('L4', ['L1', 'L2', 'L3'], factory, localWin);
    if (localWin && typeof localWin.addEventListener === 'function') {
      const onUnload = () => reg.undefine('L4', regToken);
      localWin.addEventListener('pagehide', onUnload, { once: true });
      localWin.addEventListener('unload', onUnload, { once: true });
    }
  }
})();
