// META: {"id":"apoc-l8-runtime","name":"【L8·运行控制层】酒馆事件总线、Fold8防跳屏锁、多卡直填与G4桥接","enabled":true,"type":"script"}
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
    if (!hostRoot || !hostRoot.SillyTavern || !hostRoot.document) {
      return { headless: true };
    }
    const {
      RUNTIME_KEY,
      LEGACY_RUNTIME_KEYS,
      EXT_PROMPT_KEY,
      WI_SCAN_SEED_KEY,
      LEGACY_EXT_PROMPT_KEYS,
      DB_VERSION,
      AUDIT_INTERVAL_ROUNDS,
      MAX_AUDIT_DESTRUCTIVE,
      findRecordAcrossTablesById,
      stripApocCotBlocks,
      createEmptyDb,
      isIncompleteTruncatedAiFloor,
      APOC_BAR_RE,
      extractFloorTimelineMeta,
      isDbEmpty,
      applyVerifiedAuditOps,
      runLocalDeterministicGatekeeper,
      countCompletedAiRounds,
      buildRecentWindowDigest,
      buildAuditorOrderedPrompts,
      parseAuditorJsonResponse,
      injectMissingSysBannerIntoMes,
      finalizeDbAfterScan,
      cloneDbDeep,
      scanRawDbRange,
      replayPersistedAuditPatches,
      replayDeferredPostFinalizeOps,
      parseActionCardSelection,
      extractPureProseFromAiFloor,
      retrieveAndAssemblePrompt,
      resetSteppedWindowRatchet,
      applySteppedCacheWindowToApiChat,
      compute4DWorldbookRouteSeed,
      extractLiveSituationSnapshot,
      renderUniversalTaskBoardHtml,
      renderUniversalBaseOverviewHtml,
      renderVaultHtmlCore
    } = deps;
    const computeAuditMsgFp = typeof deps.computeAuditMsgFp === 'function'
      ? deps.computeAuditMsgFp
      : function computeAuditMsgFpLocal(mes) {
          const s = String(mes || '');
          return `${s.length}:${s.slice(0, 48)}:${s.slice(-48)}`;
        };

    const host = hostRoot;
    const doc = host.document;
    const st = host.SillyTavern;
    const getStContext = () => (st && typeof st.getContext === 'function' ? (st.getContext() || {}) : {});
    const setHostTimeout = typeof host.setTimeout === 'function' ? host.setTimeout.bind(host) : setTimeout;
    const clearHostTimeout = typeof host.clearTimeout === 'function' ? host.clearTimeout.bind(host) : clearTimeout;

    for (const rk of [RUNTIME_KEY, ...(LEGACY_RUNTIME_KEYS || [])]) {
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
  let selectedTaskCategory = 'all';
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
    let frameAlive = true;
    try {
      if (typeof window !== 'undefined' && window !== host && window.frameElement && window.frameElement.isConnected === false) {
        frameAlive = false;
      }
    } catch (_) {
      frameAlive = false;
    }
    if (frameAlive) {
      if (typeof TavernHelper !== 'undefined' && TavernHelper && typeof TavernHelper.generateRaw === 'function') return TavernHelper;
      if (typeof window !== 'undefined' && window.TavernHelper && typeof window.TavernHelper.generateRaw === 'function') return window.TavernHelper;
    }
    if (host && host.TavernHelper && typeof host.TavernHelper.generateRaw === 'function') return host.TavernHelper;
    return null;
  }

  const APOC_THEME_STORAGE_KEY = 'apoc_chat_theme_v2';
  let apocManagedLightClass = false;

  function readSavedApocTheme() {
    try {
      const ls = host.localStorage || (typeof localStorage !== 'undefined' ? localStorage : null);
      return ls && typeof ls.getItem === 'function' ? String(ls.getItem(APOC_THEME_STORAGE_KEY) || '') : '';
    } catch (_) {
      return '';
    }
  }

  function writeSavedApocTheme(mode) {
    try {
      const ls = host.localStorage || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (ls && typeof ls.setItem === 'function') ls.setItem(APOC_THEME_STORAGE_KEY, mode);
    } catch (_) {}
  }

  function syncApocBodyTheme(isApocActive) {
    if (!doc || !doc.body || !doc.body.classList) return;
    if (!isApocActive) {
      if (apocManagedLightClass) {
        try { doc.body.classList.remove('apoc-light'); } catch (_) {}
        apocManagedLightClass = false;
      }
      return;
    }
    const saved = readSavedApocTheme();
    if (saved === 'paper') {
      const hadBefore = typeof doc.body.classList.contains === 'function' && doc.body.classList.contains('apoc-light');
      try { doc.body.classList.toggle('apoc-light', true); } catch (_) {}
      if (!hadBefore) apocManagedLightClass = true;
    } else {
      try { doc.body.classList.toggle('apoc-light', false); } catch (_) {}
      apocManagedLightClass = false;
    }
  }

  function abortActiveAudit() {
    if (periodicAuditTimer) {
      clearHostTimeout(periodicAuditTimer);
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
      canUndo: Boolean(getStContext()?.chatMetadata?.apoc_audit_rollback)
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
    if (typeof doc.getElementById === 'function') return doc.getElementById('chat');
    if (typeof doc.querySelector === 'function') return doc.querySelector('#chat');
    return null;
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
    clearHostTimeout(followBottomExpireTimer);
    if (durationMs > 0) {
      followBottomExpireTimer = setHostTimeout(() => {
        followBottomActive = false;
        snapshotChatScrollMetrics(getChatScrollEl());
      }, durationMs);
    }
  }

  function cancelFollowBottom() {
    followBottomActive = false;
    clearHostTimeout(followBottomExpireTimer);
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
    const bound = Math.min(upToLen, chat.length);
    let aiCount = 0;
    let lastAiIdx = -1;
    let prevAiIdx = -1;
    for (let i = bound - 1; i >= 0; i--) {
      if (chat[i] && !chat[i].is_user) {
        aiCount++;
        if (lastAiIdx < 0) lastAiIdx = i;
        else if (prevAiIdx < 0) prevAiIdx = i;
      }
    }
    const lastMes = lastAiIdx >= 0 ? String(chat[lastAiIdx]?.mes || '') : '';
    const prevMes = prevAiIdx >= 0 ? String(chat[prevAiIdx]?.mes || '') : '';
    const u1 = (bound > 1 && chat[1]?.is_user) ? String(chat[1].mes || '') : '';
    const u2 = (bound > 2 && chat[2]?.is_user) ? String(chat[2].mes || '') : '';
    const userDossierFp = (u1 || u2)
      ? `::u1[${computeAuditMsgFp(u1)}]:u2[${computeAuditMsgFp(u2)}]`
      : '';
    return `${aiCount}:${lastAiIdx}:${lastMes.length}:${lastMes.slice(-48)}:${prevAiIdx}:${prevMes.length}${userDossierFp}`;
  }

  function isAuditPatchEntryValidForChat(entry, fk, chatArr) {
    if (!entry) return false;
    const idx = Number(fk);
    if (isNaN(idx) || idx < 0) return false;
    if (Array.isArray(chatArr) && idx > chatArr.length - 1) return false;
    if (!Array.isArray(entry) && typeof entry === 'object' && typeof entry.msgFp === 'string' && entry.msgFp) {
      if (Array.isArray(chatArr) && chatArr[idx]) {
        if (computeAuditMsgFp(chatArr[idx].mes || '') !== entry.msgFp) return false;
      }
    }
    return true;
  }

  function syncDatabaseAndPrompt(forceRebuild = false, genType = '') {
    if (disposed) return;
    const ctx = getStContext();
    if (!isApocCharacter(ctx)) {
      syncApocBodyTheme(false);
      clearAllExtensionPrompts(ctx);
      return;
    }
    syncApocBodyTheme(true);

    const rawChat = ctx.chat || [];
    const isRollbackGen = (genType === 'swipe' || genType === 'regenerate') && rawChat.length > 0 && !rawChat[rawChat.length - 1]?.is_user;
    const chat = isRollbackGen ? rawChat.slice(0, -1) : rawChat;

    const curChatId = String(ctx.chatId || '');
    const hasTrailingTruncatedAi = chat.length > 1 && !chat[chat.length - 1]?.is_user && isIncompleteTruncatedAiFloor(chat[chat.length - 1]?.mes || '');
    const effectiveScanLen = hasTrailingTruncatedAi ? (chat.length - 1) : chat.length;
    const metaPatches = ctx.chatMetadata?.apoc_audit_patches;
    let prunedStalePatches = false;
    if (!isRollbackGen && metaPatches && typeof metaPatches === 'object') {
      for (const fk of Object.keys(metaPatches)) {
        if (!isAuditPatchEntryValidForChat(metaPatches[fk], fk, chat)) {
          delete metaPatches[fk];
          prunedStalePatches = true;
        }
      }
      if (prunedStalePatches && !Object.keys(metaPatches).length && ctx.chatMetadata) {
        delete ctx.chatMetadata.apoc_audit_patches;
      }
    }
    const activePatchesObj = (() => {
      const src = ctx.chatMetadata?.apoc_audit_patches;
      if (!src || typeof src !== 'object') return null;
      const filtered = {};
      let count = 0;
      for (const fk of Object.keys(src)) {
        if (isAuditPatchEntryValidForChat(src[fk], fk, chat)) {
          filtered[fk] = src[fk];
          count++;
        }
      }
      return count > 0 ? filtered : null;
    })();
    const computePatchesFp = (obj, chatRef = chat) => {
      if (!obj || typeof obj !== 'object') return '';
      return Object.keys(obj)
        .filter(k => isAuditPatchEntryValidForChat(obj[k], k, chatRef))
        .sort()
        .map(k => {
          const v = obj[k];
          const ops = Array.isArray(v) ? v : (Array.isArray(v?.ops) ? v.ops : []);
          const mfp = (!Array.isArray(v) && typeof v?.msgFp === 'string') ? v.msgFp : '';
          return `${k}:${ops.length}:${JSON.stringify(ops).length}:${mfp}`;
        }).join(',');
    };
    const patchesFp = computePatchesFp(activePatchesObj, chat);
    const curAiFp = `${curChatId}::${isRollbackGen ? 'rb:' : ''}${computeAiOnlyFingerprint(chat)}::p[${patchesFp}]`;
    const metaVerMismatch = Boolean(ctx.chatMetadata?.apoc_v31_db && ctx.chatMetadata.apoc_v31_db.version !== DB_VERSION);

    if (forceRebuild || prunedStalePatches || metaVerMismatch || curAiFp !== lastAiFingerprint) {
      // Incremental fast-path: if same chat, not rollback, and strictly appending new completed floor(s) with intact prefix AI & patch fingerprint!
      const canIncremental =
        !forceRebuild &&
        !prunedStalePatches &&
        !metaVerMismatch &&
        !isRollbackGen &&
        lastRawCheckpoint &&
        curChatId === lastChatId &&
        effectiveScanLen > lastScannedCount &&
        `${curChatId}::${computeAiOnlyFingerprint(chat, lastScannedCount)}::p[${computePatchesFp(activePatchesObj, chat.slice(0, lastScannedCount))}]` === lastIncrementalPrefixFp;

      const maxValidFloor = effectiveScanLen - 1;

      let scannedPatchFloor = 0;
      if (canIncremental) {
        scanRawDbRange(lastRawCheckpoint, chat.slice(0, effectiveScanLen), lastScannedCount, activePatchesObj);
        scannedPatchFloor = lastRawCheckpoint._lastScannedPatchIdx ?? lastRawCheckpoint.lastFloor ?? 0;
        activeDb = finalizeDbAfterScan(cloneDbDeep(lastRawCheckpoint));
      } else {
        const freshRaw = scanRawDbRange(createEmptyDb(), chat.slice(0, effectiveScanLen), 0, activePatchesObj);
        scannedPatchFloor = freshRaw._lastScannedPatchIdx ?? freshRaw.lastFloor ?? 0;
        if (!isRollbackGen) {
          lastRawCheckpoint = freshRaw;
          activeDb = finalizeDbAfterScan(cloneDbDeep(freshRaw));
        } else {
          activeDb = finalizeDbAfterScan(freshRaw);
        }
      }
      replayDeferredPostFinalizeOps(activeDb);
      if (activePatchesObj && typeof activePatchesObj === 'object' && maxValidFloor > scannedPatchFloor) {
        replayPersistedAuditPatches(activeDb, activePatchesObj, maxValidFloor, scannedPatchFloor);
      }
      if (!isRollbackGen && lastRawCheckpoint && activeDb && activeDb._idSeq) {
        if (!lastRawCheckpoint._idSeq || typeof lastRawCheckpoint._idSeq !== 'object') {
          lastRawCheckpoint._idSeq = {};
        }
        for (const [k, v] of Object.entries(activeDb._idSeq)) {
          lastRawCheckpoint._idSeq[k] = Math.max(lastRawCheckpoint._idSeq[k] || 0, v || 0);
        }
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
        lastIncrementalPrefixFp = `${curChatId}::${computeAiOnlyFingerprint(chat, effectiveScanLen)}::p[${computePatchesFp(activePatchesObj, chat.slice(0, effectiveScanLen))}]`;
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
    // On empty Continue, inherit the original player instruction latestUser + truncated reply prose tail so Module I / A4 / H1 & L2 dossiers never vanish mid-turn!
    const isEmptyContinue = genType === 'continue' && !draftVal;
    const effectiveUserQuery = draftVal || latestUser;
    const parsedAction = parseActionCardSelection(effectiveUserQuery, actionRefAi, activeDb);
    const continueSceneAi = (isEmptyContinue && trailingAiIsTruncatedReply && latestAi && latestAi !== actionRefAi)
      ? `${actionRefAi}\n${extractPureProseFromAiFloor(stripApocCotBlocks(latestAi)).slice(-900)}`
      : actionRefAi;
    const routeRes = compute4DWorldbookRouteSeed(activeDb, {
      userQuery: effectiveUserQuery,
      prevAiMes: continueSceneAi,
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

  function buildTaskBoardHtml(db) {
    if (typeof renderUniversalTaskBoardHtml !== 'function') return '';
    return renderUniversalTaskBoardHtml(db, {
      selectedCategory: selectedTaskCategory
    });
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
    const ctx = getStContext();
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
    const ctx = getStContext();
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
      const liveCtx = getStContext();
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
          liveCtx.chatMetadata.apoc_audit_patches[fkStr] = {
            ops: [...prevFloorOps, ...taggedOps],
            msgFp: computeAuditMsgFp(liveCtx.chat[targetFloor]?.mes || '')
          };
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
          const savedPatchEntry = liveCtx.chatMetadata.apoc_audit_patches?.[fkStr];
          if (savedPatchEntry && !Array.isArray(savedPatchEntry) && typeof savedPatchEntry === 'object') {
            savedPatchEntry.msgFp = computeAuditMsgFp(patchedMes);
          }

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
          canUndo: Boolean(getStContext()?.chatMetadata?.apoc_audit_rollback)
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
    const pfx = t.match(/^(?:选|选择|执行)\s*/);
    if (!pfx && /^\d\s*(?:\.(?=\s*\S)|[)）：:]\s*\S|、\s*(?![1-6](?:$|[\s,，、/+＋（(\[【])))/.test(t)) {
      return { isCardDraft: false, nums: [], noteSuffix: t };
    }
    const isValidDraftBoundary = (afterStr) => {
      if (!afterStr) return true;
      if (/^[（(\[【]/.test(afterStr)) return true;
      if (/^\s*\//.test(afterStr)) {
        return /^\s*\/\s*[1-6](?=$|[\s,，、+＋/（(\[【])(?!\s*(?:的|成|分|折|\d))/.test(afterStr);
      }
      return /^[\s,，、+＋]/.test(afterStr);
    };
    let idx = pfx ? pfx[0].length : 0;
    const firstRest = t.slice(idx);
    if (!/^([1-6])/.test(firstRest) || !isValidDraftBoundary(firstRest.slice(1))) {
      return { isCardDraft: false, nums: [], noteSuffix: t };
    }
    const nums = [];
    const notes = [];
    while (idx < t.length) {
      const rest = t.slice(idx);
      const slashM = rest.match(/^\s*\/\s*(?=[1-6](?=$|[\s,，、+＋/（(\[【])(?!\s*(?:的|成|分|折|\d)))/);
      if (slashM) { idx += slashM[0].length; continue; }
      const dunM = rest.match(/^、\s*(?=[1-6](?=$|[\s,，、/+＋（(\[【]))/);
      if (dunM) { idx += dunM[0].length; continue; }
      const sepM = rest.match(/^[\s,，+＋]+/);
      if (sepM) { idx += sepM[0].length; continue; }
      const numM = rest.match(/^([1-6])/);
      if (numM && isValidDraftBoundary(rest.slice(1))) {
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
    if (typeof doc.querySelectorAll !== 'function') return [];
    const strict = Array.from(doc.querySelectorAll('#chat .mes:not([is_user="true"]):not([is_system="true"]):not(.smallSysMes)') || []);
    return strict.length ? strict : Array.from(doc.querySelectorAll('#chat .mes:not([is_user="true"])') || []);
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

    const ctx = getStContext();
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
    clearHostTimeout(inputTimer);
    inputTimer = setHostTimeout(() => syncDatabaseAndPrompt(false), 180);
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
      'details.apoc-task-root, details.custom-apoc-task-root',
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

  function bindTaskDrawerControls(taskDrawer) {
    taskDrawer.querySelectorAll('.apoc-t-cat-pill').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        selectedTaskCategory = btn.dataset.tcat || 'all';
        taskDrawer.open = true;
        renderFrontendUi(true);
      });
    });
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

    const rescanBtn = drawer.querySelector('.apoc-v-rescan:not(.apoc-audit-run):not(.apoc-theme-toggle)');
    if (rescanBtn) {
      rescanBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        syncDatabaseAndPrompt(true);
        drawer.open = true;
        renderFrontendUi(true);
      });
    }

    drawer.querySelectorAll('.apoc-theme-toggle').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (doc && doc.body && doc.body.classList) {
          let nextLight;
          if (typeof doc.body.classList.contains === 'function') {
            nextLight = !doc.body.classList.contains('apoc-light');
            doc.body.classList.toggle('apoc-light', nextLight);
          } else {
            const toggled = doc.body.classList.toggle('apoc-light');
            nextLight = typeof toggled === 'boolean' ? toggled : (readSavedApocTheme() !== 'paper');
          }
          apocManagedLightClass = Boolean(nextLight);
          writeSavedApocTheme(nextLight ? 'paper' : 'dark');
        } else {
          const nextMode = readSavedApocTheme() === 'paper' ? 'dark' : 'paper';
          writeSavedApocTheme(nextMode);
        }
      });
    });
  }

  function renderFrontendUi(isInteractiveToggle = false) {
    if (disposed) return;
    ensureChatDomBound();
    if (isGenerating && !isInteractiveToggle) return;
    const ctx = getStContext();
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
        const staleNodes = el.querySelectorAll('.apoc-task-root, .apoc-vault-root, .apoc-base-overview-root, .apoc-trunc-warn');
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

      const nextTaskHtml = buildTaskBoardHtml(activeDb);
      let taskDrawer = latestEl.querySelector('.apoc-task-root');
      if (nextTaskHtml) {
        const wasTaskOpen = taskDrawer ? taskDrawer.open : false;
        if (!taskDrawer) {
          taskDrawer = doc.createElement('details');
          taskDrawer.className = 'apoc-task-root';
          if (anchor && anchor.parentElement === latestEl) latestEl.insertBefore(taskDrawer, anchor);
          else latestEl.appendChild(taskDrawer);
        }
        taskDrawer.open = wasTaskOpen;
        if (taskDrawer._apocLastHtml !== nextTaskHtml) {
          taskDrawer.innerHTML = nextTaskHtml;
          taskDrawer._apocLastHtml = nextTaskHtml;
          bindTaskDrawerControls(taskDrawer);
        }
      } else if (taskDrawer) {
        taskDrawer.remove();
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
      const staleLatest = latestEl.querySelectorAll('.apoc-task-root, .apoc-vault-root, .apoc-base-overview-root, .apoc-trunc-warn');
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
    clearHostTimeout(renderTimer);
    renderTimer = setHostTimeout(() => renderFrontendUi(false), 90);
  }

  const initCtx = getStContext();
  const evTypes = initCtx.eventTypes || initCtx.event_types || {};
  const boundEvents = [];

  let lastTurnWasStopped = false;
  let activeMainGenType = '';
  let activeMainGenStartedAt = 0;
  const onGenStart = (genType, _opts, dryRun) => {
    if (dryRun === true) return;
    if (isAuditorInFlight) {
      if (genType === 'quiet' || genType === 'impersonate') return;
      abortActiveAudit();
    }
    const ctx = getStContext();
    if (!isApocCharacter(ctx)) return;
    lastTurnWasStopped = false;
    isGenerating = true;
    activeMainGenType = typeof genType === 'string' ? genType : 'normal';
    activeMainGenStartedAt = Date.now();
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
    const ctx = getStContext();
    if (!isApocCharacter(ctx)) return;
    lastTurnWasStopped = false;
    isGenerating = true;
    activeMainGenType = 'normal';
    activeMainGenStartedAt = Date.now();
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
    activeMainGenType = '';
    activeMainGenStartedAt = 0;
    scheduleRender(false);
  };
  const onGenEndedNormal = () => {
    if (isAuditorInFlight) return;
    const wasMainGen = isGenerating;
    isGenerating = false;
    activeMainGenType = '';
    activeMainGenStartedAt = 0;
    scheduleRender(false);
    if (followBottomActive) {
      snapChatToBottom();
      armFollowBottom(500);
    }
    if (wasMainGen && !lastTurnWasStopped) {
      const ctxNow = getStContext();
      const lastChatMsg = Array.isArray(ctxNow?.chat) && ctxNow.chat.length > 1 ? ctxNow.chat[ctxNow.chat.length - 1] : null;
      const endedTruncated = Boolean(lastChatMsg && !lastChatMsg.is_user && isIncompleteTruncatedAiFloor(lastChatMsg.mes || ''));
      if (!endedTruncated && isApocCharacter(ctxNow) && Array.isArray(ctxNow.chat)) {
        const curRounds = countCompletedAiRounds(ctxNow.chat);
        const lastAudited = typeof ctxNow.chatMetadata?.apoc_last_audited_ai_round === 'number'
          ? Math.min(curRounds, ctxNow.chatMetadata.apoc_last_audited_ai_round)
          : 0;
        const deltaRounds = curRounds - lastAudited;

        if (deltaRounds >= AUDIT_INTERVAL_ROUNDS) {
          clearHostTimeout(periodicAuditTimer);
          periodicAuditTimer = setHostTimeout(() => {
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
    const ctx = getStContext();
    if (!isApocCharacter(ctx)) return;
    applySteppedCacheWindowToApiChat(eventData.chat);
  };
  bindStEvent(promptReadyEv, onPromptReady);

  const onForceRescanRender = () => {
    if (isGenerating && activeMainGenType === 'regenerate' && (Date.now() - activeMainGenStartedAt) < 5000) {
      syncDatabaseAndPrompt(true, 'regenerate');
      return;
    }
    abortActiveAudit();
    isGenerating = false;
    activeMainGenType = '';
    activeMainGenStartedAt = 0;
    ensureChatDomBound();
    scheduleRender(true);
  };
  const onChatChanged = () => {
    abortActiveAudit();
    clearHostTimeout(periodicAuditTimer);
    periodicAuditTimer = null;
    if (lastChatId) ratchetByChatId.set(lastChatId, { ...deps.getSteppedWindowRatchet() });
    const nextChatId = String(getStContext()?.chatId || '');
    if (nextChatId && ratchetByChatId.has(nextChatId)) {
      deps.setSteppedWindowRatchet({ ...ratchetByChatId.get(nextChatId) });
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
      canUndo: Boolean(getStContext()?.chatMetadata?.apoc_audit_rollback)
    };
    syncApocBodyTheme(isApocCharacter(getStContext()));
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
    if (typeof node.addEventListener === 'function') {
      node.addEventListener('wheel', onChatWheel, { passive: true });
      node.addEventListener('touchstart', onChatTouchStart, { passive: true });
      node.addEventListener('touchmove', onChatTouchMove, { passive: true });
      node.addEventListener('touchcancel', onChatTouchCancel, { passive: true });
      node.addEventListener('scroll', onChatScroll, { passive: true });
    }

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
          if (typeof host.queueMicrotask === 'function' || typeof queueMicrotask === 'function') {
            (typeof host.queueMicrotask === 'function' ? host.queueMicrotask.bind(host) : queueMicrotask)(applyEnforce);
          }
        }
      });
      chatResizeObs.observe(node);
    }
  }

  // Live Gemini 4 Reasoning-Effort Dropdown Bridge for Google Official OpenAI-Compatible Endpoint
  // Ensures SillyTavern's UI Reasoning Effort dropdown (low/medium/high/max) dynamically syncs to reasoning_effort
  let baseHostFetch = typeof host.fetch === 'function' ? host.fetch : null;
  while (baseHostFetch && baseHostFetch.__apocIsDisposed && typeof baseHostFetch.__apocOrigFetch === 'function') {
    baseHostFetch = baseHostFetch.__apocOrigFetch;
  }
  const origHostFetch = baseHostFetch;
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
      if (disposed || !isApocCharacter(getStContext())) {
        return origHostFetch.call(this, input, init);
      }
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
              : (payload.reasoning_effort || getStContext()?.chatCompletionSettings?.reasoning_effort || 'medium');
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
    patchedFetchFn.__apocOrigFetch = origHostFetch;
    Object.defineProperty(patchedFetchFn, '__apocIsDisposed', {
      get: () => disposed,
      configurable: true
    });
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
    clearHostTimeout(inputTimer);
    inputTimer = setHostTimeout(() => syncDatabaseAndPrompt(false), 220);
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
    clearHostTimeout(renderTimer);
    clearHostTimeout(inputTimer);
    clearHostTimeout(periodicAuditTimer);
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
    if (patchedFetchFn && origHostFetch) {
      if (host.fetch === patchedFetchFn) {
        host.fetch = origHostFetch;
      }
    }
    if (apocManagedLightClass && doc && doc.body && doc.body.classList) {
      try { doc.body.classList.remove('apoc-light'); } catch (_) {}
      apocManagedLightClass = false;
    }
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('pagehide', dispose);
      window.removeEventListener('unload', dispose);
    }
    if (typeof doc.querySelectorAll === 'function') {
      Array.from(doc.querySelectorAll('#chat .apoc-vault-root, #chat .apoc-base-overview-root, #chat .apoc-task-root, #chat .custom-apoc-task-root, #chat .apoc-trunc-warn') || []).forEach(n => {
        if (n && typeof n.remove === 'function') n.remove();
      });
    }
    clearAllExtensionPrompts(getStContext());
    if (host[RUNTIME_KEY]?.dispose === dispose) delete host[RUNTIME_KEY];
  }

  host[RUNTIME_KEY] = {
    version: DB_VERSION,
    engineRelease: '2.4.1-modular',
    layers: typeof host.Array === 'function' ? host.Array.from(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8']) : ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'],
    dispose,
    getDb: () => activeDb,
    rescan: () => syncDatabaseAndPrompt(true),
    audit: (mode = 'deep') => runAsyncAiLedgerAudit(mode),
    undoAudit: () => undoLastAuditPatch(),
    getTavernHelper: () => getTavernHelperApi()
  };
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', dispose, { once: true });
    window.addEventListener('unload', dispose, { once: true });
  }
  syncApocBodyTheme(isApocCharacter(getStContext()));
  scheduleRender();
  return { dispose };
  }

  if (isNode) {
    const deps = Object.assign(
      {},
      require('./L1_core'),
      require('./L2_radar'),
      require('./L3_entities'),
      require('./L4_delta_scanner'),
      require('./L5_healer_auditor'),
      require('./L6_rag_router'),
      require('./L7_ui_views')
    );
    module.exports = factory(deps, globalThis);
  } else {
    const regToken = reg.define('L8', ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'], factory, localWin);
    if (localWin && typeof localWin.addEventListener === 'function') {
      const onUnload = () => reg.undefine('L8', regToken);
      localWin.addEventListener('pagehide', onUnload, { once: true });
      localWin.addEventListener('unload', onUnload, { once: true });
    }
  }
})();
