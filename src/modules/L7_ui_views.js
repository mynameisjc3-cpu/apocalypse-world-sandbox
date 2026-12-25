// META: {"id":"apoc-l7-ui-views","name":"【L7·战术视图层】[BASE]全景棋盘与[VAULT]八表图鉴渲染器","enabled":true,"type":"script"}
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
      AUDIT_INTERVAL_ROUNDS,
      NSFW_PART_SCHEMA,
      ensureAllEntityIds,
      ensureAllTaskIds,
      isMinorNpc,
      isSyntheticId,
      escHtml,
      scoreEquipImportance,
      isPersonalSpaceEquip,
      isFoldablePortableInstrumentEquip,
      summarizeFoldedPortableInstruments,
      extractSuperTechTraits,
      partitionEquipTables,
      parseNodeTransportDimensions,
      analyzeSettlementPerimeterRadar,
      buildNpcSpeechGuide,
      hasNsfwContent,
      formatNsfwStageDisplay,
      classifyNodePriority,
      collectUnifiedTasks
    } = deps;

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
    const eqPart = typeof partitionEquipTables === 'function'
      ? partitionEquipTables(db)
      : { superTech: [], regularMil: Object.values(db.equips_mil || {}), regularCiv: Object.values(db.equips_civ || {}) };
    const stBaseList = eqPart.superTech;
    const eMil = eqPart.regularMil;
    const eCiv = eqPart.regularCiv;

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
    if (stBaseList.length) kpis.push(`<span class="apoc-b-kpi apoc-b-kpi-st">✦ 超时代科技 <b>${stBaseList.length}</b></span>`);
    if (eMil.length && eCiv.length) kpis.push(`<span class="apoc-b-kpi">${stBaseList.length ? '常规军/民装备' : '军用/民用装备设施'} <b>${eMil.length}/${eCiv.length}</b></span>`);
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

    const totalRegEq = eMil.length + eCiv.length;
    const totalEq = stBaseList.length + totalRegEq;
    const shortChipCnt = (s) => {
      const str = String(s || '').trim();
      return str.length > 18 ? str.replace(/[（(][^）)]{10,}[）)]/g, '').trim() : str;
    };
    let superTechStripHtml = '';
    if (stBaseList.length > 0) {
      const stQuota = Math.min(stBaseList.length, 10);
      const stChips = stBaseList.slice(0, stQuota).map(({ item }) => {
        const tag = typeof extractSuperTechTraits === 'function' ? extractSuperTechTraits(item).compactTag : '';
        const spMark = (typeof isPersonalSpaceEquip === 'function' && isPersonalSpaceEquip(item)) ? '📦 ' : '';
        return `<span class="apoc-b-eqchip apoc-b-eq-st">✦ ${spMark}${escHtml(item.model)} × ${escHtml(shortChipCnt(item.count))}${tag ? `（${escHtml(tag)}）` : ''}</span>`;
      });
      if (stBaseList.length > stQuota) {
        stChips.push(`<span class="apoc-b-eqchip apoc-b-eq-st">+ 其余 ${stBaseList.length - stQuota} 项见档案总库「✦ 超时代科技」</span>`);
      }
      superTechStripHtml = `
        <div class="apoc-b-st-strip">
          <div class="apoc-b-st-lbl">✦ 超时代科技核心资产（共 ${stBaseList.length} 项 · 详见档案总库专栏）</div>
          <div class="apoc-b-eqwrap">${stChips.join('')}</div>
        </div>`;
    }

    const eqChips = [];
    const rankMil = eMil;
    const rankCiv = eCiv;
    if (totalRegEq <= 28) {
      for (const e of rankMil) eqChips.push(`<span class="apoc-b-eqchip apoc-b-eq-mil">${escHtml(e.model)} × ${escHtml(e.count)}</span>`);
      for (const e of rankCiv) eqChips.push(`<span class="apoc-b-eqchip">${escHtml(e.model)} × ${escHtml(e.count)}</span>`);
    } else {
      const milQuota = Math.min(rankMil.length, 16);
      const civQuota = Math.min(rankCiv.length, 38 - milQuota);
      for (const e of rankMil.slice(0, milQuota)) eqChips.push(`<span class="apoc-b-eqchip apoc-b-eq-mil">${escHtml(e.model)} × ${escHtml(shortChipCnt(e.count))}</span>`);
      for (const e of rankCiv.slice(0, civQuota)) eqChips.push(`<span class="apoc-b-eqchip">${escHtml(e.model)} × ${escHtml(shortChipCnt(e.count))}</span>`);
      if (totalRegEq > eqChips.length) {
        eqChips.push(`<span class="apoc-b-eqchip">+ 其余 ${totalRegEq - eqChips.length} 项详见下方档案总库</span>`);
      }
    }

    const hasTeams = (tMil.length + tCiv.length) > 0;
    const showNpcRows = !hasTeams && activeNpcs.length > 0;
    const hasGearDisplay = Boolean(superTechStripHtml || eqChips.length);
    const secTitle =
      hasTeams && hasGearDisplay ? '◆ 在编团队与核心装备设施速览' :
      hasTeams ? '◆ 在编团队建制速览' :
      showNpcRows && hasGearDisplay ? '◆ 关联人物动态与现有装备设施速览' :
      showNpcRows ? '◆ 关联人物动态速览' :
      '◆ 现有装备、载具与设施速览';

    const rosterAndGearHtml = (hasTeams || showNpcRows || hasGearDisplay) ? `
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
          ${superTechStripHtml}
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
          <summary>过渡落脚点·专项工程线与远域备选归档（${radar.secondaryNodes.length} 处 · 已隔离免干扰主棋盘）</summary>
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

  function renderVaultHtmlCore(db, reqTab = 'npcs', rawQuery = '', auditUi = null, opts = {}) {
    ensureAllEntityIds(db);
    const qRaw = String(rawQuery || '').trim().toLowerCase();
    const q = qRaw.replace(/^#(?=[a-z]{1,2}\d)/i, '');
    const matchQ = (txt) => !q || String(txt || '').toLowerCase().includes(q);
    const isPost = db._postOutbreakFloor >= 0;
    const hideSynId = (rec) => Boolean(typeof isSyntheticId === 'function' && isSyntheticId(rec));
    const isSpaceEq = (e) => Boolean(typeof isPersonalSpaceEquip === 'function' && isPersonalSpaceEquip(e));
    const reqScope = opts && (opts.equipScope === 'space' || opts.equipScope === 'field') ? opts.equipScope : 'all';
    const eqPart = typeof partitionEquipTables === 'function'
      ? partitionEquipTables(db)
      : { superTech: [], regularMil: Object.values(db.equips_mil || {}), regularCiv: Object.values(db.equips_civ || {}) };

    const npcs = Object.values(db.npcs)
      .filter(n => !n.archived && matchQ(`${n.id || ''} ${n.name} ${n.heritage || ''} ${n.role} ${n.org} ${n.location} ${n.personality || ''} ${n.voice || ''} ${n.note || ''}`))
      .sort((a, b) => (b.updatedFloor || 0) - (a.updatedFloor || 0));
    const tCiv = Object.values(db.teams_civ).filter(t => matchQ(`${t.id || ''} ${t.name} ${t.category} ${t.leader} ${t.location} ${t.duty}`));
    const tMil = Object.values(db.teams_mil).filter(t => matchQ(`${t.id || ''} ${t.name} ${t.branch} ${t.commander} ${t.deployment} ${t.gear}`));
    const eMil = eqPart.regularMil
      .filter(e => matchQ(`${e.id || ''} ${e.model} ${e.category} ${e.loadout} ${e.location} ${isSpaceEq(e) ? '随身空间 个人库' : ''}`));
    const eCiv = eqPart.regularCiv
      .filter(e => matchQ(`${e.id || ''} ${e.model} ${e.category} ${e.spec} ${e.location} ${isSpaceEq(e) ? '随身空间 个人库' : ''}`));
    const stAll = eqPart.superTech;
    const stFiltered = stAll.filter(({ item, isMil }) => {
      const tr = typeof extractSuperTechTraits === 'function' ? extractSuperTechTraits(item) : null;
      const traitTxt = tr ? `${tr.energy} ${tr.material} ${tr.weather} ${tr.output} ${tr.missing.join(' ')}` : '';
      return matchQ(`${item.id || ''} ${item.model} ${item.category} ${isMil ? '军用' : '民用'} ${item.loadout || item.spec || ''} ${item.location} ${traitTxt} ${isSpaceEq(item) ? '随身空间 个人库' : ''}`);
    });

    // Save-agnostic team -> super-tech asset linkage (for clickable chips on team cards)
    const teamUniqueAliases = (() => {
      const allT = [...Object.values(db.teams_mil || {}), ...Object.values(db.teams_civ || {})].filter(t => t && t.name);
      const candsByNm = new Map();
      const freq = new Map();
      const splitRe = /(?:跨陆|全地形|远征|合成|装甲|机械化|陆域|海上|航空|防务|联合|独立|民兵|特遣|先遣|侦察|护航|车队|编队|舰队|分队|支队|大队|中队|小组|部队|警务|消防|行政|商业|医疗|科研|工业|工坊|工程)/;
      for (const t of allT) {
        const nm = String(t.name || '').trim();
        const cs = new Set();
        for (const m of nm.matchAll(/[「『]([^」』]{2,12})[」』]/g)) cs.add(m[1]);
        const idx = nm.search(splitRe);
        if (idx >= 2 && idx <= 6) {
          const lead = nm.slice(0, idx).replace(/[·•\s]+$/, '');
          if (lead.length >= 2) cs.add(lead);
        }
        candsByNm.set(nm, [...cs]);
        for (const c of cs) freq.set(c, (freq.get(c) || 0) + 1);
      }
      const uMap = new Map();
      for (const [nm, cs] of candsByNm.entries()) uMap.set(nm, cs.filter(c => freq.get(c) === 1));
      return uMap;
    })();
    const otherTeamAliasPool = (selfName) => {
      const out = [];
      for (const [nm, cs] of teamUniqueAliases.entries()) {
        if (nm === selfName) continue;
        for (const c of cs) if (c.length >= 2) out.push(c);
      }
      return out;
    };
    const parseStGenNumV = (g) => {
      const s = String(g || '').trim().toUpperCase();
      const map = { 'Ⅰ': 1, 'I': 1, 'Ⅱ': 2, 'II': 2, 'Ⅲ': 3, 'III': 3, 'Ⅳ': 4, 'IV': 4, 'Ⅴ': 5, 'V': 5, 'Ⅵ': 6, 'VI': 6, 'Ⅶ': 7, 'VII': 7, 'Ⅷ': 8, 'VIII': 8, 'Ⅸ': 9, 'IX': 9, 'Ⅹ': 10, 'X': 10 };
      if (map[s]) return map[s];
      const n = parseInt(s, 10);
      return isNaN(n) ? 0 : n;
    };
    const isStationaryHomeGridV = (eq) => {
      if (!eq) return false;
      const locSpec = `${eq.location || ''} ${eq.spec || ''} ${eq.loadout || ''}`;
      const cntBlob = `×${String(eq.count || '').trim()} ${locSpec}`;
      return /(?:主岛|大本营|园区|环岛|固定防线)/.test(locSpec) || /×\s*[4-9]\d\s*套/.test(cntBlob);
    };
    const stPeersByStemV = (() => {
      const m = new Map();
      for (const entry of stAll) {
        const qList = [...String(entry.item?.model || '').matchAll(/[「『]([^」』]{2,14})[」』]/g)].map(x => x[1]);
        for (const qn of qList) {
          const gm = qn.match(/^(.+?)-([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩIVX\d]+)型?$/i);
          if (!gm) continue;
          const st = gm[1].trim();
          if (st.length < 2) continue;
          if (!m.has(st)) m.set(st, []);
          m.get(st).push({ item: entry.item, isMil: Boolean(entry.isMil), gen: gm[2], genNum: parseStGenNumV(gm[2]) });
        }
      }
      return m;
    })();
    const matchGearQV = (gearStr, qn, itemRef, isMilRef) => {
      if (!gearStr || !qn) return false;
      if (gearStr.includes(qn)) return true;
      const genM = qn.match(/^(.+?)-([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩIVX\d]+)型?$/i);
      if (!genM) return false;
      const stem = genM[1].trim();
      const gen = genM[2];
      if (stem.length < 2 || !gearStr.includes(stem)) return false;
      const og = gearStr.match(new RegExp(`${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[-—]?([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩIVX\\d]+)型?`, 'i'));
      if (og) return og[1] === gen;
      const peers = stPeersByStemV.get(stem) || [];
      const hasDistinctGens = peers.some(p => p.gen !== gen);
      if (hasDistinctGens && isStationaryHomeGridV(itemRef)) {
        const myGenNum = parseStGenNumV(gen);
        const supersededByTactical = peers.some(p =>
          p.item !== itemRef && (
            !isStationaryHomeGridV(p.item) ||
            p.genNum > myGenNum ||
            (p.isMil && !isMilRef)
          )
        );
        if (supersededByTactical) return false;
      }
      return true;
    };
    const findTeamLinkedSuperTech = (team) => {
      if (!team || !stAll.length) return [];
      const selfAliases = [team.name, ...(teamUniqueAliases.get(team.name) || [])].filter(x => x && x.length >= 2);
      const otherAliases = otherTeamAliasPool(team.name);
      const gearBlob = String(team.gear || '');
      return stAll.filter(({ item, isMil }) => {
        const ownerHay = `${item.location || ''} ${item.model || ''}`;
        if (selfAliases.some(a => ownerHay.includes(a))) return true;
        if (otherAliases.some(a => ownerHay.includes(a))) return false;
        if (!gearBlob) return false;
        const qNames = [...String(item.model || '').matchAll(/[「『]([^」』]{2,14})[」』]/g)].map(m => m[1]);
        return qNames.some(qn => matchGearQV(gearBlob, qn, item, isMil));
      });
    };
    const renderTeamSuperLinks = (team) => {
      const linked = findTeamLinkedSuperTech(team);
      if (!linked.length) return '';
      return `<div class="apoc-v-linkrow"><span class="apoc-v-linklbl">✦ 联动超时代配置 (${linked.length})：</span>${linked.map(({ item }) => {
        const qm = String(item.model || '').match(/[「『]([^」』]{2,14})[」』]/);
        const lbl = qm ? qm[1] : String(item.model || '').slice(0, 12);
        const targetQ = item.id && !hideSynId(item) ? `#${item.id}` : lbl;
        return `<button type="button" class="apoc-v-linkchip" data-vtab="equips_super" data-vsearch="${escHtml(targetQ)}" title="跳转查看 ${escHtml(item.model)} 四维档案">✦ ${escHtml(lbl)} × ${escHtml(splitChipDetail(item.count).head)}</button>`;
      }).join('')}</div>`;
    };
    const renderEquipScopeBar = (list, getItem) => {
      const spCnt = list.filter(x => isSpaceEq(getItem(x))).length;
      const fdCnt = list.length - spCnt;
      if (!spCnt || !fdCnt) return { barHtml: '', scoped: list, effScope: 'all' };
      const effScope = reqScope;
      const scoped = effScope === 'space'
        ? list.filter(x => isSpaceEq(getItem(x)))
        : (effScope === 'field' ? list.filter(x => !isSpaceEq(getItem(x))) : list);
      const barHtml = `<div class="apoc-v-scopebar">
        <button type="button" class="apoc-v-scopebtn ${effScope === 'all' ? 'active' : ''}" data-vscope="all">全部 (${list.length})</button>
        <button type="button" class="apoc-v-scopebtn ${effScope === 'space' ? 'active' : ''}" data-vscope="space">📦 随身空间 (${spCnt})</button>
        <button type="button" class="apoc-v-scopebtn ${effScope === 'field' ? 'active' : ''}" data-vscope="field">基地/车队实装 (${fdCnt})</button>
      </div>`;
      return { barHtml, scoped, effScope };
    };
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
    const unifiedTasksObj = typeof collectUnifiedTasks === 'function' ? collectUnifiedTasks(db) : { active: [], completed: [], all: [] };
    const vTasks = (unifiedTasksObj.all || []).filter(t => matchQ(`${t.id || ''} ${t.title} ${t.category} ${t.owner} ${t.progress} ${t.schedule} ${t.detail}`));

    const allTabs = [
      { id: 'npcs', label: '人物档案', count: Object.values(db.npcs).filter(n => !n.archived).length, items: npcs },
      { id: 'tasks', label: '全局任务', count: (unifiedTasksObj.all || []).length, items: vTasks },
      { id: 'nodes', label: '周边节点', count: Object.keys(db.nodes || {}).length, items: nodes },
      { id: 'teams_civ', label: '民事团队', count: Object.keys(db.teams_civ).length, items: tCiv },
      { id: 'teams_mil', label: '武装团队', count: Object.keys(db.teams_mil).length, items: tMil },
      { id: 'equips_mil', label: '军用设备', count: eqPart.regularMil.length, items: eMil },
      { id: 'equips_civ', label: '民用设备', count: eqPart.regularCiv.length, items: eCiv },
      { id: 'equips_super', label: '✦ 超时代科技', count: stAll.length, items: stFiltered, isSuperTab: true },
      { id: 'sites', label: '空间与实景', count: Object.keys(db.sites).length, items: sites },
      { id: 'chronicle', label: '编年记事', count: db.chronicle.length, items: chrons }
    ].filter(tb => tb.count > 0 || tb.id === 'npcs');

    const resolvedTab = allTabs.some(t => t.id === reqTab) ? reqTab : (allTabs[0]?.id || 'npcs');

    const renderEmptyWithJump = (msg) => {
      if (!q) return `<div class="apoc-v-empty">${escHtml(msg)}</div>`;
      const otherHits = allTabs.filter(tb => tb.id !== resolvedTab && tb.items.length > 0);
      if (!otherHits.length) return `<div class="apoc-v-empty">${escHtml(msg)}</div>`;
      return `<div class="apoc-v-empty">${escHtml(msg)}<div class="apoc-v-jumpbar"><span>其他分栏命中：</span>${otherHits.map(tb => `<button type="button" class="apoc-v-jumpbtn" data-vtab="${tb.id}">${escHtml(tb.label)} (${tb.items.length})</button>`).join('')}</div></div>`;
    };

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
            ${n.id && !hideSynId(n) ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(n.id)}</span>` : ''}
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
                ${n.nsfw.traits ? `<div class="apoc-v-nsfw-part"><span class="apoc-v-nsfw-lbl">专属偏好与默契</span><span class="apoc-v-nsfw-val">${escHtml(n.nsfw.traits)}</span></div>` : ''}
              </div>
            </details>` : ''}
        </div>`;
      }).join('') : renderEmptyWithJump('暂无匹配人物档案');
    } else if (resolvedTab === 'teams_civ') {
      bodyHtml = tCiv.length ? tCiv.map(t => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${t.id && !hideSynId(t) ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(t.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(t.name)}</span>
            <span class="apoc-v-chip">${escHtml(t.category)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">${escHtml(splitChipDetail(t.count || '专班').head)}</span>
            <span class="apoc-v-chip apoc-v-chip-blue">${escHtml(t.state || '在岗')}</span>
          </div>
          <div class="apoc-v-meta">负责人：${escHtml(t.leader || '-')} ｜ 驻地：${escHtml(t.location || '-')}${splitChipDetail(t.count).note ? ` ｜ 编制备注：${escHtml(splitChipDetail(t.count).note)}` : ''}</div>
          ${t.duty ? `<div class="apoc-v-row">核心职能与产出：${escHtml(t.duty)}</div>` : ''}
          ${renderTeamSuperLinks(t)}
        </div>`).join('') : renderEmptyWithJump('暂无匹配民事团队');
    } else if (resolvedTab === 'teams_mil') {
      bodyHtml = tMil.length ? tMil.map(t => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${t.id && !hideSynId(t) ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(t.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(t.name)}</span>
            <span class="apoc-v-chip apoc-v-chip-red">${escHtml(t.branch)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">${escHtml(splitChipDetail(t.strength || '在编').head)}</span>
            <span class="apoc-v-chip apoc-v-chip-blue">${escHtml(t.readiness || '战备')}</span>
          </div>
          <div class="apoc-v-meta">主官：${escHtml(t.commander || '-')} ｜ 驻防/任务：${escHtml(t.deployment || '-')}${splitChipDetail(t.strength).note ? ` ｜ 兵力备注：${escHtml(splitChipDetail(t.strength).note)}` : ''}</div>
          ${t.duty ? `<div class="apoc-v-row">防务职责：${escHtml(t.duty)}</div>` : ''}
          ${t.gear ? `<div class="apoc-v-row">配属重装：${escHtml(t.gear)}</div>` : ''}
          ${renderTeamSuperLinks(t)}
        </div>`).join('') : renderEmptyWithJump('暂无匹配武装团队');
    } else if (resolvedTab === 'equips_mil') {
      const scM = renderEquipScopeBar(eMil, x => x);
      bodyHtml = scM.barHtml + (scM.scoped.length ? scM.scoped.map(e => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${e.id && !hideSynId(e) ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(e.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(e.model)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">数量 ${escHtml(splitChipDetail(e.count).head)}</span>
            <span class="apoc-v-chip apoc-v-chip-red">${escHtml(e.category)}</span>
            ${e.originCiv ? `<span class="apoc-v-chip apoc-v-chip-blue">民改军</span>` : ''}
            ${isSpaceEq(e) ? `<span class="apoc-v-chip apoc-v-chip-space">📦 随身空间</span>` : ''}
          </div>
          <div class="apoc-v-meta">部署归属：${escHtml(e.location || '-')} ${splitChipDetail(e.count).note ? `｜ 数量备注：${escHtml(splitChipDetail(e.count).note)} ` : ''}${e.loadout ? `｜ 挂载参数：${escHtml(e.loadout)}` : ''}</div>
        </div>`).join('') : renderEmptyWithJump('暂无匹配军用设备'));
    } else if (resolvedTab === 'equips_civ') {
      const scC = renderEquipScopeBar(eCiv, x => x);
      const isFoldable = (item) => typeof isFoldablePortableInstrumentEquip === 'function' && isFoldablePortableInstrumentEquip(item, db);
      const primaryCiv = [];
      const foldedInst = [];
      for (const e of scC.scoped) {
        if (isFoldable(e)) foldedInst.push(e);
        else primaryCiv.push(e);
      }
      const renderCivCard = (e) => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${e.id && !hideSynId(e) ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(e.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(e.model)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">数量 ${escHtml(splitChipDetail(e.count).head)}</span>
            <span class="apoc-v-chip">${escHtml(e.category)}</span>
            ${isSpaceEq(e) ? `<span class="apoc-v-chip apoc-v-chip-space">📦 随身空间</span>` : ''}
          </div>
          <div class="apoc-v-meta">部署位置：${escHtml(e.location || '-')} ${splitChipDetail(e.count).note ? `｜ 数量备注：${escHtml(splitChipDetail(e.count).note)} ` : ''}${e.spec ? `｜ 规格：${escHtml(e.spec)}` : ''}</div>
        </div>`;
      const foldSummaryLabel = typeof summarizeFoldedPortableInstruments === 'function'
        ? summarizeFoldedPortableInstruments(foldedInst)
        : `随身空间便携测量与检测仪器（共 ${foldedInst.length} 项）`;
      const showFoldOpen = Boolean(q || (opts && opts.openFoldInst));
      const foldedHtml = foldedInst.length
        ? (showFoldOpen
            ? `<details class="apoc-v-fold-inst" open>
                <summary>📦 ${escHtml(foldSummaryLabel)}</summary>
                <div class="apoc-v-fold-inst-body">${foldedInst.map(renderCivCard).join('')}</div>
              </details>`
            : `<details class="apoc-v-fold-inst" data-vfold-lazy="1">
                <summary>📦 ${escHtml(foldSummaryLabel)}</summary>
                <div class="apoc-v-fold-inst-body"></div>
              </details>`)
        : '';
      const CIV_FIRST_PAINT_CAP = 80;
      const shouldCapCiv = !q && !(opts && opts.expandAllCiv) && primaryCiv.length > CIV_FIRST_PAINT_CAP;
      const shownPrimaryCiv = shouldCapCiv ? primaryCiv.slice(0, CIV_FIRST_PAINT_CAP) : primaryCiv;
      const expandMoreBtn = shouldCapCiv
        ? `<div class="apoc-v-jumpbar"><button type="button" class="apoc-v-jumpbtn" data-vexpand="civ">▾ 展开其余 ${primaryCiv.length - CIV_FIRST_PAINT_CAP} 项储备民用设备（顶部搜索框可直接检索全库）</button></div>`
        : '';
      bodyHtml = scC.barHtml + ((primaryCiv.length || foldedInst.length)
        ? (shownPrimaryCiv.map(renderCivCard).join('') + expandMoreBtn + foldedHtml)
        : renderEmptyWithJump('暂无匹配民用设备'));
    } else if (resolvedTab === 'equips_super') {
      const scS = renderEquipScopeBar(stFiltered, x => x.item);
      bodyHtml = scS.barHtml + (scS.scoped.length ? scS.scoped.map(({ item: e, isMil }) => {
        const cntSplit = splitChipDetail(e.count);
        const tr = typeof extractSuperTechTraits === 'function' ? extractSuperTechTraits(e) : { pills: [] };
        const descTxt = isMil ? (e.loadout || e.spec || '') : (e.spec || e.loadout || '');
        const pillsHtml = tr.pills && tr.pills.length
          ? `<div class="apoc-v-traits">${tr.pills.map(p => `<span class="apoc-v-trait ${p.kind === 'missing' ? 'apoc-v-trait-miss' : `apoc-v-trait-${p.kind}`}">${escHtml(p.label)}</span>`).join('')}</div>`
          : '';
        return `
        <div class="apoc-v-card apoc-v-card-st">
          <div class="apoc-v-head">
            ${e.id && !hideSynId(e) ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(e.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(e.model)}</span>
            <span class="apoc-v-chip apoc-v-chip-gold">数量 ${escHtml(cntSplit.head)}</span>
            <span class="apoc-v-chip ${isMil ? 'apoc-v-chip-red' : 'apoc-v-chip-teal'}">${isMil ? '军用' : '民用'} · ${escHtml(e.category)}</span>
            ${e.originCiv ? `<span class="apoc-v-chip apoc-v-chip-blue">民改军</span>` : ''}
            ${isSpaceEq(e) ? `<span class="apoc-v-chip apoc-v-chip-space">📦 随身空间</span>` : ''}
          </div>
          ${pillsHtml}
          <div class="apoc-v-meta">${isMil ? '部署归属' : '部署位置'}：${escHtml(e.location || '-')}${cntSplit.note ? ` ｜ 数量备注：${escHtml(cntSplit.note)}` : ''}</div>
          ${descTxt ? `<div class="apoc-v-row">${isMil ? '挂载与技术参数' : '规格与特性'}：${escHtml(descTxt)}</div>` : ''}
        </div>`;
      }).join('') : renderEmptyWithJump('暂无匹配超时代科技档案'));
    } else if (resolvedTab === 'sites') {
      bodyHtml = sites.length ? sites.map(s => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${s.id && !hideSynId(s) ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(s.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(s.siteName)} · ${escHtml(s.zoneName)}</span>
            <span class="apoc-v-chip ${s.stage === 'wip' ? 'apoc-v-chip-red' : 'apoc-v-chip-blue'}">${s.stage === 'wip' ? (s.pct !== null && s.pct !== undefined ? `进行中 ${escHtml(s.pct)}%` : '进行中队列') : `已落成实景${s.updatedDate ? ` · ${escHtml(s.updatedDate)}` : ''}`}</span>
            ${s.stage === 'wip' && s.targetWindow ? `<span class="apoc-v-chip apoc-v-chip-gold">${escHtml(s.targetWindow)}</span>` : ''}
          </div>
          ${s.stage === 'built' && s.liveNote ? `<div class="apoc-b-livenote">▸ 最新实时态势：${escHtml(s.liveNote)}</div>` : ''}
          <div class="apoc-v-row apoc-v-preline">${escHtml(s.stage === 'built' ? (s.baseSpec || s.detail) : s.detail)}</div>
        </div>`).join('') : renderEmptyWithJump('暂无匹配空间与实景记录');
    } else if (resolvedTab === 'nodes') {
      bodyHtml = nodes.length ? nodes.map(nd => {
        const pr = classifyNodePriority(nd, isPost);
        const sp = parseNodeTransportDimensions(nd);
        return `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            ${nd.id && !hideSynId(nd) ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(nd.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(nd.name)}</span>
            ${sp.explicitAnchor ? `<span class="apoc-v-chip apoc-v-chip-blue">@${escHtml(sp.explicitAnchor)}</span>` : ''}
            ${sp.dimLabels.map(dl => `<span class="apoc-v-chip apoc-v-chip-teal">${escHtml(dl)}</span>`).join('')}
            <span class="apoc-v-chip ${pr.chip}">${escHtml(pr.label)}</span>
            ${sp.cleanVector ? `<span class="apoc-v-chip">${escHtml(sp.cleanVector)}</span>` : ''}
          </div>
          ${nd.assets ? `<div class="apoc-v-row">设施与资源：${escHtml(nd.assets)}</div>` : ''}
          <div class="apoc-v-row">威胁与现状：${escHtml([nd.threat, nd.status].filter(Boolean).join(' ｜ '))}</div>
        </div>`;
      }).join('') : renderEmptyWithJump('暂无已探明周边节点');
    } else if (resolvedTab === 'tasks') {
      bodyHtml = vTasks.length ? vTasks.map(t => `
        <div class="apoc-v-card ${t.status === '待决请示' ? 'apoc-t-card-pending' : ''}">
          <div class="apoc-v-head">
            ${t.id && !hideSynId(t) ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(t.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(t.title)}</span>
            <span class="apoc-v-chip apoc-v-chip-teal">${escHtml(t.category)}</span>
            <span class="apoc-v-chip ${t.status === '待决请示' ? 'apoc-v-chip-red' : (t.status === '已完成' ? 'apoc-v-chip-teal' : 'apoc-v-chip-gold')}">${escHtml(t.status === '待决请示' ? '⚡ 待决请示' : (t.status === '已完成' ? '✓ 已结项' : t.progress))}</span>
            ${t.updatedDate ? `<span class="apoc-v-chip">更新 ${escHtml(t.updatedDate)}</span>` : ''}
          </div>
          ${(t.owner || t.schedule) ? `<div class="apoc-v-meta">${t.owner ? `负责/执行：${escHtml(t.owner)}` : ''}${t.owner && t.schedule ? ' ｜ ' : ''}${t.schedule ? `节点排期：${escHtml(t.schedule)}` : ''}</div>` : ''}
          ${t.pct !== null && t.pct !== undefined ? `<div class="apoc-t-bar"><div class="apoc-t-fill ${t.pct >= 85 ? 'apoc-t-fill-hi' : ''}" style="width:${Math.min(100, Math.max(2, Number(t.pct)))}%"></div></div>` : ''}
          ${t.detail ? `<div class="apoc-v-row">${escHtml(t.detail)}</div>` : ''}
        </div>`).join('') : renderEmptyWithJump('暂无匹配任务或工程');
    } else if (resolvedTab === 'chronicle') {
      bodyHtml = chrons.length ? chrons.slice().reverse().map(c => `
        <div class="apoc-v-card">
          <div class="apoc-v-head">
            <span class="apoc-v-chip apoc-v-chip-gold">${escHtml(c.id)}</span>
            <span class="apoc-v-title">${escHtml(c.date)}</span>
            ${c.place ? `<span class="apoc-v-chip">${escHtml(c.place)}</span>` : ''}
          </div>
          <div class="apoc-v-row">${escHtml(c.summary)}</div>
        </div>`).join('') : renderEmptyWithJump('暂无编年大事记');
    }

    const totalCount =
      Object.values(db.npcs).filter(n => !n.archived).length +
      Object.keys(db.teams_civ).length +
      Object.keys(db.teams_mil).length +
      Object.keys(db.equips_civ).length +
      Object.keys(db.equips_mil).length +
      Object.keys(db.sites || {}).length +
      Object.keys(db.nodes || {}).length +
      Object.keys(db.tasks || {}).length +
      db.chronicle.length;

    const summaryText = stAll.length > 0
      ? `档案总库 · 九表检索图鉴（已收录 ${totalCount} 项 · ✦超时代 ${stAll.length}）`
      : `档案总库 · 八表检索图鉴（已收录 ${totalCount} 项）`;

    const tabsHtml = allTabs.map(tb => {
      const cls = ['apoc-v-tab'];
      if (tb.isSuperTab) cls.push('apoc-v-tab-st');
      if (tb.id === resolvedTab) cls.push('active');
      if (q) cls.push(tb.items.length > 0 ? 'apoc-v-tab-hit' : 'apoc-v-tab-zero');
      const badge = q ? `${tb.items.length}/${tb.count}` : `${tb.count}`;
      return `<button type="button" class="${cls.join(' ')}" data-vtab="${tb.id}">${escHtml(tb.label)} <em>${badge}</em></button>`;
    }).join('');

    const searchPlaceholder = stAll.length > 0
      ? '筛选 #ID / 姓名 / 团队 / 装备 / 超时代特性 / 空间...'
      : '筛选 #ID / 姓名 / 节点 / 团队 / 装备型号 / 空间...';

    const html = `
      <summary>${summaryText}</summary>
      <div class="apoc-v-wrap">
        <div class="apoc-v-toolbar">
          <input type="text" class="apoc-v-search" placeholder="${searchPlaceholder}" value="${escHtml(rawQuery)}">
          <button type="button" class="apoc-v-rescan apoc-audit-run" ${auditUi?.state === 'running' ? 'disabled' : ''}>${auditUi?.state === 'running' ? '复检中…' : 'AI复检'}</button>
          <button type="button" class="apoc-v-rescan">重扫全档</button>
          <button type="button" class="apoc-v-rescan apoc-theme-toggle" title="切换暗夜战术底 / 纸质日间底">☀/🌙</button>
        </div>
        <div class="apoc-v-tabs">
          ${tabsHtml}
        </div>
        <div class="apoc-v-list">${bodyHtml}</div>
      </div>
    `;
    return { html, bodyHtml, tabsHtml, summaryText, resolvedTab };
  }

  function computeTaskClockChip(task, currentUtc) {
    if (!task) return '';
    if (currentUtc !== null && currentUtc !== undefined && task.updatedDate) {
      const dm = String(task.updatedDate).match(/^(20\d{2})[.年/-](\d{1,2})[.月/-](\d{1,2})/);
      if (dm) {
        const u = Date.UTC(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]));
        if (!isNaN(u)) {
          const diff = Math.round((currentUtc - u) / 86400000);
          if (diff === 0) return `本轮同步 · ${task.updatedDate}`;
          if (diff > 0) return `${diff}天前更新 · ${task.updatedDate}`;
        }
      }
    }
    return task.updatedDate ? `记录于 ${task.updatedDate}` : '';
  }

  function renderUniversalTaskBoardHtml(db, opts = {}) {
    if (!db || typeof collectUnifiedTasks !== 'function') return '';
    if (typeof ensureAllTaskIds === 'function') ensureAllTaskIds(db);
    const unified = collectUnifiedTasks(db);
    const activeList = unified.active || [];
    const completedList = unified.completed || [];
    if (!activeList.length && !completedList.length) return '';

    const pendingCount = activeList.filter(t => t.status === '待决请示').length;
    const reqCat = opts.selectedCategory || 'all';
    const catOrder = ['基建工程', '远征机动', '军工科研', '外交商贸', '内政整训'];
    const catPills = [{ key: 'all', label: `全部在途 (${activeList.length})` }];
    if (pendingCount > 0) {
      catPills.push({ key: 'pending', label: `⚡ 待决请示 (${pendingCount})` });
    }
    for (const c of catOrder) {
      const cnt = activeList.filter(t => t.category === c).length;
      if (cnt > 0) catPills.push({ key: c, label: `${c} (${cnt})` });
    }
    const validCat = catPills.some(p => p.key === reqCat) ? reqCat : 'all';
    const filteredActive = validCat === 'all'
      ? activeList
      : (validCat === 'pending'
        ? activeList.filter(t => t.status === '待决请示')
        : activeList.filter(t => t.category === validCat));

    const renderCard = (t, isDone = false) => {
      const clockStr = isDone
        ? (t.completedDate ? `结项于 ${t.completedDate}` : '')
        : computeTaskClockChip(t, db.currentUtc);
      const isPend = !isDone && t.status === '待决请示';
      const statusChipCls = isDone
        ? 'apoc-v-chip-teal'
        : (isPend ? 'apoc-v-chip-red' : (t.pct !== null && t.pct >= 80 ? 'apoc-v-chip-gold' : 'apoc-v-chip-blue'));
      const statusLabel = isDone
        ? '✓ 已结项'
        : (isPend ? '⚡ 待决请示' : (t.status === '返航推进' ? `返航 · ${t.progress || '推进中'}` : (t.progress || '推进中')));
      return `
        <div class="apoc-t-card ${isPend ? 'apoc-t-card-pending' : ''}">
          <div class="apoc-v-head">
            ${t.id ? `<span class="apoc-v-chip apoc-v-idchip">#${escHtml(t.id)}</span>` : ''}
            <span class="apoc-v-title">${escHtml(t.title)}</span>
            <span class="apoc-v-chip apoc-v-chip-teal">${escHtml(t.category)}</span>
            <span class="apoc-v-chip ${statusChipCls}">${escHtml(statusLabel)}</span>
            ${clockStr ? `<span class="apoc-v-chip apoc-t-clock">${escHtml(clockStr)}</span>` : ''}
          </div>
          ${!isDone && t.pct !== null && t.pct !== undefined ? `
            <div class="apoc-t-bar" title="当前进度 ${escHtml(t.pct)}%">
              <div class="apoc-t-fill ${t.pct >= 85 ? 'apoc-t-fill-hi' : ''}" style="width:${Math.min(100, Math.max(2, Number(t.pct)))}%"></div>
            </div>` : ''}
          ${(t.owner || t.schedule) ? `<div class="apoc-v-meta">${t.owner ? `负责/执行：${escHtml(t.owner)}` : ''}${t.owner && t.schedule ? ' ｜ ' : ''}${t.schedule ? `节点排期：${escHtml(t.schedule)}` : ''}</div>` : ''}
          ${t.detail ? `<div class="apoc-v-row">▸ ${escHtml(t.detail)}</div>` : ''}
        </div>`;
    };

    const summaryBadges = [
      `进行中 ${activeList.length}`,
      pendingCount > 0 ? `待决 ${pendingCount}` : '',
      completedList.length > 0 ? `已结项 ${completedList.length}` : ''
    ].filter(Boolean).join(' · ');

    return `
      <summary>全局任务与在途工程追踪（${summaryBadges}）</summary>
      <div class="apoc-t-wrap">
        <div class="apoc-t-hint">跨日回合后台自动按实际流逝日历推进在途基建、远征、试制与外交排期；遇越权重大抉择自动挂起为「⚡待决请示」。</div>
        ${catPills.length > 2 ? `
          <div class="apoc-b-pillbar">
            ${catPills.map(p => `<button type="button" class="apoc-b-pill apoc-t-cat-pill ${p.key === validCat ? 'active' : ''}" data-tcat="${escHtml(p.key)}">${escHtml(p.label)}</button>`).join('')}
          </div>` : ''}
        <div class="apoc-t-grid">
          ${filteredActive.length ? filteredActive.slice(0, 30).map(t => renderCard(t, false)).join('') : '<div class="apoc-v-empty">当前分类下暂无在途事项</div>'}
        </div>
        ${filteredActive.length > 30 ? `<div class="apoc-t-hint">显示前 30 / 共 ${filteredActive.length} 项（其余可在下方档案总库「全局任务」分栏检索）</div>` : ''}
        ${completedList.length > 0 ? `
          <details class="apoc-b-subfold">
            <summary>已完工与结项归档记录（${completedList.length > 30 ? `显示前 30 / 共 ${completedList.length} 项` : `${completedList.length} 项`}）</summary>
            <div class="apoc-t-grid" style="margin-top:6px;">
              ${completedList.slice(0, 30).map(t => renderCard(t, true)).join('')}
            </div>
          </details>` : ''}
      </div>
    `;
  }

  function buildTaskBoardHtmlCore(db, opts) {
    return renderUniversalTaskBoardHtml(db, opts);
  }

  function buildBaseOverviewHtmlCore(db, opts) {
    return renderUniversalBaseOverviewHtml(db, opts);
  }

  function buildVaultHtmlCore(db, tab, q) {
    return renderVaultHtmlCore(db, tab, q).html;
  }

    return {
      extractLiveSituationSnapshot,
      renderUniversalTaskBoardHtml,
      renderUniversalBaseOverviewHtml,
      renderVaultHtmlCore,
      buildTaskBoardHtmlCore,
      buildBaseOverviewHtmlCore,
      buildVaultHtmlCore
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
    const regToken = reg.define('L7', ['L1', 'L2', 'L3'], factory, localWin);
    if (localWin && typeof localWin.addEventListener === 'function') {
      const onUnload = () => reg.undefine('L7', regToken);
      localWin.addEventListener('pagehide', onUnload, { once: true });
      localWin.addEventListener('unload', onUnload, { once: true });
    }
  }
})();
