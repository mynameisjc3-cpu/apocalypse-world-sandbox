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

  function isGeminiCompatModel(modelName) {
    return /^(?:models\/)?gemini-(?:[34]|helium|neon|carbon|hydrogen)/i.test(String(modelName || '').trim());
  }

  function mapStEffortToGemini4(rawEffort, modelName = '') {
    const e = String(rawEffort || '').trim().toLowerCase();
    const isHeliumOrG4 = /(?:helium|neon|carbon|hydrogen|gemini-4)/i.test(String(modelName || ''));
    if (e === 'min' || e === 'minimal') return 'minimal';
    if (e === 'none' || e === 'off' || e === 'disabled') return isHeliumOrG4 ? 'minimal' : 'none';
    if (e === 'low') return 'low';
    if (e === 'high') return 'high';
    if (e === 'max' || e === 'xhigh') return 'xhigh';
    return 'medium'; // 'medium' or 'auto' or empty -> sweet-spot 'medium'
  }

  // Single-pass O(N) DOM TextNode Highlighter (replaces 7 O(N^2) markdownOnly regexes -> <2ms on 40KB, 0ms on Floor 0!)
  const HL_UNWRAP_CODE_RE = /^(?:P-0[αβ]?(?:病毒|毒株)?(?:\s*(?:→|->|~|\/|、|与|和)\s*P-0[αβ]?(?:病毒|毒株)?)*|D[-−+]\d{1,4}(?:\s*(?:~|—|-|–|\/|→)\s*D[-−+]\d{1,4})*|(?:[EDCBAS]|SS|SSS|UR)[+-]?(?=\s*级?$))$/;
  const HL_INLINE_RE = /((?:「(?:[^「」\n]|「[^「」\n]{1,120}」){1,800}」))|((?:\$|USD\s*|RMB\s*|¥)[\d,]+(?:\.\d+)?[万亿元美刀美元]*(?:美元|美金|英镑|欧元|日元|港币|港元|瑞郎|加元|澳元|RMB)?|\b\d[\d,]*(?:\.\d+)?[万亿千百十]*(?:美元|美金|英镑|欧元|日元|港币|港元|瑞郎|加元|澳元|韩元|RMB|人民币|(?:联邦|北星|基地|营地|避难所|贡献|信用|交易|商城|系统|生存|战功|黑市)?(?:铸币|金币|银币|铜币|硬币|纸币|代币|通券|信用点|贡献点|商城点|技能点|属性点|成就点|兑换点|积分|工分)|(?:美|加|澳|欧|日|港|新)?币))|((?:(?<![A-Za-z0-9_]|(?:维生素|维他命|型号|代号)\s*)D[-−+]\d{1,4}\b(?!\s*(?:[片粒滴毫克μgIU层栋室座区号型级]|[A-Za-z]|毫米|mm|榴弹炮|火炮|重炮|推土机|装载机|挖掘机|拖拉机|工具钢|模具钢|合金钢|钢材|柴油机|发动机)))|(?:2019[年./-]0?8[月./-](?:0?[4-9]|1[0-9]|20)日?))|(【[^】\n]{2,48}】|『[^』\n]{2,40}』)|((?:P-0[αβ]?(?:病毒|毒株|病)|P-0[αβ]|P-0(?![\dαβ])|丧尸(?:潮|群)?|尸潮|尸变体?|感染体|疾行体|胀尸|酸蚀体|畸行体|暴君(?:级(?:巨兽|感染体|变异体)?|巨兽|丧尸|感染体|尸王|变异体)))/g;
  const HL_INNER_RE = /((?:\$|USD\s*|RMB\s*|¥)[\d,]+(?:\.\d+)?[万亿元美刀美元]*(?:美元|美金|英镑|欧元|日元|港币|港元|瑞郎|加元|澳元|RMB)?|\b\d[\d,]*(?:\.\d+)?[万亿千百十]*(?:美元|美金|英镑|欧元|日元|港币|港元|瑞郎|加元|澳元|韩元|RMB|人民币|(?:联邦|北星|基地|营地|避难所|贡献|信用|交易|商城|系统|生存|战功|黑市)?(?:铸币|金币|银币|铜币|硬币|纸币|代币|通券|信用点|贡献点|商城点|技能点|属性点|成就点|兑换点|积分|工分)|(?:美|加|澳|欧|日|港|新)?币))|((?:(?<![A-Za-z0-9_]|(?:维生素|维他命|型号|代号)\s*)D[-−+]\d{1,4}\b(?!\s*(?:[片粒滴毫克μgIU层栋室座区号型级]|[A-Za-z]|毫米|mm|榴弹炮|火炮|重炮|推土机|装载机|挖掘机|拖拉机|工具钢|模具钢|合金钢|钢材|柴油机|发动机)))|(?:2019[年./-]0?8[月./-](?:0?[4-9]|1[0-9]|20)日?))|(【[^】\n]{2,48}】|『[^』\n]{2,40}』)|((?:P-0[αβ]?(?:病毒|毒株|病)|P-0[αβ]|P-0(?![\dαβ])|丧尸(?:潮|群)?|尸潮|尸变体?|感染体|疾行体|胀尸|酸蚀体|畸行体|暴君(?:级(?:巨兽|感染体|变异体)?|巨兽|丧尸|感染体|尸王|变异体)))/g;
  const HL_SKIP_TAGS = new Set(['PRE', 'CODE', 'SCRIPT', 'STYLE', 'A', 'SUMMARY', 'TEXTAREA', 'INPUT', 'BUTTON', 'SVG']);
  const HL_SKIP_CLASS_RE = /\b(?:hl-dlg|hl-money|hl-time|hl-term|hl-bio|(?:custom-)?apoc-(?:cot|delta|act|task-root|base-overview-root|vault-root|trunc-warn))\b/;

  function appendHighlightedTextTokens(parentFrag, text, docRef, innerOnly) {
    const rx = innerOnly ? HL_INNER_RE : HL_INLINE_RE;
    rx.lastIndex = 0;
    let last = 0;
    let m;
    let hitCount = 0;
    while ((m = rx.exec(text)) !== null) {
      if (m.index > last) {
        parentFrag.appendChild(docRef.createTextNode(text.slice(last, m.index)));
      }
      hitCount++;
      const span = docRef.createElement('span');
      if (!innerOnly && m[1]) {
        span.className = 'hl-dlg';
        const innerFrag = docRef.createDocumentFragment ? docRef.createDocumentFragment() : span;
        const innerHits = appendHighlightedTextTokens(innerFrag, m[1], docRef, true);
        if (innerHits > 0) {
          if (innerFrag !== span) span.appendChild(innerFrag);
        } else {
          span.textContent = m[1];
        }
      } else {
        const cls = innerOnly
          ? (m[1] ? 'hl-money' : m[2] ? 'hl-time' : m[3] ? 'hl-term' : 'hl-bio')
          : (m[2] ? 'hl-money' : m[3] ? 'hl-time' : m[4] ? 'hl-term' : 'hl-bio');
        span.className = cls;
        span.textContent = m[0];
      }
      parentFrag.appendChild(span);
      last = m.index + m[0].length;
    }
    if (hitCount > 0 && last < text.length) {
      parentFrag.appendChild(docRef.createTextNode(text.slice(last)));
    }
    return hitCount;
  }

  function highlightApocStoryDom(rootEl, docRef) {
    if (!rootEl || !docRef || typeof docRef.createElement !== 'function') return 0;
    const rawLen = (rootEl.textContent || '').length;
    const childCnt = rootEl.childElementCount || (rootEl.children ? rootEl.children.length : 0);
    const sig = `${rawLen}:${childCnt}`;
    if (rootEl._apocHlSig === sig) return 0;

    let changes = 0;
    // Step A: Unwrap single-token backticked P-0 / D±N / tier-only inline <code> (skipping <pre> blocks)
    if (typeof rootEl.querySelectorAll === 'function') {
      const codes = Array.from(rootEl.querySelectorAll('code') || []);
      for (const codeEl of codes) {
        if (!codeEl || !codeEl.parentNode) continue;
        if (typeof codeEl.closest === 'function' && codeEl.closest('pre, .apoc-cot, .apoc-delta, .apoc-act, .apoc-vault-root, .apoc-base-overview-root, .apoc-task-root')) continue;
        if (codeEl.parentNode.tagName === 'PRE') continue;
        const txt = String(codeEl.textContent || '');
        const nextTxt = codeEl.nextSibling && codeEl.nextSibling.nodeType === 3 ? String(codeEl.nextSibling.nodeValue || '') : '';
        const isTierWithSuffix = /^(?:[EDCBAS]|SS|SSS|UR)[+-]?$/.test(txt) && /^\s*级/.test(nextTxt);
        const isUnwrapTarget = isTierWithSuffix || (HL_UNWRAP_CODE_RE.test(txt) && !/^(?:[EDCBAS]|SS|SSS|UR)[+-]?$/.test(txt));
        if (isUnwrapTarget) {
          codeEl.parentNode.replaceChild(docRef.createTextNode(txt), codeEl);
          changes++;
        }
      }
      if (changes > 0 && typeof rootEl.normalize === 'function') {
        try { rootEl.normalize(); } catch (_) {}
      }

      // Step B: Render raw **bold** inside apoc-undercurrent / apoc-sys / apoc-bar div blocks
      const divs = Array.from(rootEl.querySelectorAll('.apoc-undercurrent, .custom-apoc-undercurrent, .apoc-sys, .custom-apoc-sys, .apoc-bar, .custom-apoc-bar') || []);
      for (const dv of divs) {
        const divTexts = [];
        const collectDivText = (node) => {
          if (!node || !node.childNodes) return;
          for (let i = 0; i < node.childNodes.length; i++) {
            const ch = node.childNodes[i];
            if (ch.nodeType === 3) {
              if (String(ch.nodeValue || '').includes('**')) divTexts.push(ch);
            } else if (ch.nodeType === 1 && !HL_SKIP_TAGS.has(String(ch.tagName || '').toUpperCase())) {
              collectDivText(ch);
            }
          }
        };
        collectDivText(dv);
        for (const tn of divTexts) {
          const val = String(tn.nodeValue || '');
          const boldRe = /\*\*([^*\n]+?)\*\*/g;
          let last = 0, bm, matched = false;
          const frag = typeof docRef.createDocumentFragment === 'function' ? docRef.createDocumentFragment() : null;
          if (!frag) continue;
          while ((bm = boldRe.exec(val)) !== null) {
            matched = true;
            if (bm.index > last) frag.appendChild(docRef.createTextNode(val.slice(last, bm.index)));
            const strong = docRef.createElement('strong');
            strong.textContent = bm[1];
            frag.appendChild(strong);
            last = bm.index + bm[0].length;
          }
          if (matched && tn.parentNode) {
            if (last < val.length) frag.appendChild(docRef.createTextNode(val.slice(last)));
            tn.parentNode.replaceChild(frag, tn);
            changes++;
          }
        }
      }
    }

    // Step C: Linear O(N) TextNode traversal highlighting dialogue (including across inline <code>/<em> splits!), money, D±N/dates, 【】/『』, and P-0/infected terms
    const BLOCK_TAGS = new Set(['P', 'LI', 'DIV', 'BLOCKQUOTE', 'DD', 'TD', 'TH']);
    const highlightBlockInline = (blockEl) => {
      const nodes = [];
      const collect = (node) => {
        if (!node || !node.childNodes) return;
        for (let i = 0; i < node.childNodes.length; i++) {
          const ch = node.childNodes[i];
          if (ch.nodeType === 3) {
            if (String(ch.nodeValue || '').length >= 1) nodes.push(ch);
          } else if (ch.nodeType === 1) {
            const tag = String(ch.tagName || '').toUpperCase();
            if (HL_SKIP_TAGS.has(tag)) continue;
            const cls = typeof ch.className === 'string' ? ch.className : '';
            if (cls && HL_SKIP_CLASS_RE.test(cls)) continue;
            if (BLOCK_TAGS.has(tag)) {
              highlightBlockInline(ch);
            } else {
              collect(ch);
            }
          }
        }
      };
      collect(blockEl);
      if (!nodes.length) return;

      // Fast check: do any unmatched 「...」 span across multiple text nodes (e.g. split by inline <code>)?
      let totalOpen = 0, totalClose = 0, hasSplitQuote = false;
      let runningDepth = 0;
      for (const tn of nodes) {
        const s = String(tn.nodeValue || '');
        for (let i = 0; i < s.length; i++) {
          const c = s[i];
          if (c === '「') { totalOpen++; runningDepth++; }
          else if (c === '」' && runningDepth > 0) { totalClose++; runningDepth--; }
        }
        if (runningDepth > 0) hasSplitQuote = true;
      }
      const useCrossNodeDlg = hasSplitQuote && totalOpen > 0 && totalOpen === totalClose;

      if (!useCrossNodeDlg) {
        for (const tn of nodes) {
          if (!tn.parentNode) continue;
          const val = String(tn.nodeValue || '');
          if (val.length < 2) continue;
          const frag = typeof docRef.createDocumentFragment === 'function' ? docRef.createDocumentFragment() : null;
          if (!frag) continue;
          const hits = appendHighlightedTextTokens(frag, val, docRef, false);
          if (hits > 0) {
            tn.parentNode.replaceChild(frag, tn);
            changes += hits;
          }
        }
        return;
      }

      // Cross-node O(N) state machine for dialogues containing inline <code>/<em>/<b> elements
      let dlgDepth = 0;
      for (const tn of nodes) {
        if (!tn.parentNode) continue;
        const val = String(tn.nodeValue || '');
        if (!val) continue;
        const frag = typeof docRef.createDocumentFragment === 'function' ? docRef.createDocumentFragment() : null;
        if (!frag) continue;
        let segStart = 0;
        let mutated = false;
        const flushSegment = (segText, inDlg) => {
          if (!segText) return;
          if (inDlg) {
            mutated = true;
            const span = docRef.createElement('span');
            span.className = 'hl-dlg';
            const innerFrag = docRef.createDocumentFragment ? docRef.createDocumentFragment() : span;
            const ih = appendHighlightedTextTokens(innerFrag, segText, docRef, true);
            if (ih > 0) {
              if (innerFrag !== span) span.appendChild(innerFrag);
            } else {
              span.textContent = segText;
            }
            frag.appendChild(span);
          } else {
            const h = appendHighlightedTextTokens(frag, segText, docRef, true);
            if (h > 0) mutated = true;
            else frag.appendChild(docRef.createTextNode(segText));
          }
        };
        for (let i = 0; i < val.length; i++) {
          const ch = val[i];
          if (ch === '「') {
            if (dlgDepth === 0 && i > segStart) {
              flushSegment(val.slice(segStart, i), false);
              segStart = i;
            }
            dlgDepth++;
          } else if (ch === '」' && dlgDepth > 0) {
            dlgDepth--;
            if (dlgDepth === 0) {
              flushSegment(val.slice(segStart, i + 1), true);
              segStart = i + 1;
            }
          }
        }
        if (segStart < val.length) {
          flushSegment(val.slice(segStart), dlgDepth > 0);
        }
        if (mutated) {
          tn.parentNode.replaceChild(frag, tn);
          changes++;
        }
      }
    };
    highlightBlockInline(rootEl);

    rootEl._apocHlSig = `${(rootEl.textContent || '').length}:${rootEl.childElementCount || (rootEl.children ? rootEl.children.length : 0)}`;
    return changes;
  }

  function factory(deps, hostRoot) {
    const {
      FLOOR_ZERO_OPENER_RE,
      isRefusalAiFloor,
      isIncompleteTruncatedAiFloor
    } = deps || {};

    // Deterministic stepped cut calculator mirroring L6 applySteppedCacheWindowToApiChat 1:1 (STEP_BASE_MSGS=36, STEP_JUMP_MSGS=24)
    function computeSteppedCutChatIdx(chatArr, ratchetDropConv = 0, baseKeep = 36, stepJump = 24) {
      if (!Array.isArray(chatArr) || chatArr.length <= baseKeep + stepJump) return 0;
      const DOSSIER_ANCHOR_RE = /(?:【世界观|【主角|生存档案|开局时间锚点|开局模式)/;
      const dropChatIndices = new Set();
      if (typeof isRefusalAiFloor === 'function') {
        for (let i = 0; i < chatArr.length; i++) {
          const m = chatArr[i];
          if (!m || m.is_user || m.is_system) continue;
          if (!isRefusalAiFloor(String(m.mes || ''))) continue;
          dropChatIndices.add(i);
          for (let j = i - 1; j >= 0; j--) {
            const prev = chatArr[j];
            if (!prev || prev.is_system) continue;
            if (prev.is_user && !DOSSIER_ANCHOR_RE.test(String(prev.mes || ''))) {
              dropChatIndices.add(j);
            }
            break;
          }
        }
      }
      const validChatIndices = [];
      for (let i = 0; i < chatArr.length; i++) {
        const m = chatArr[i];
        if (!m || m.is_system || dropChatIndices.has(i)) continue;
        validChatIndices.push(i);
      }
      if (validChatIndices.length <= baseKeep + stepJump) return 0;

      const earlyValid = validChatIndices.slice(0, 8);
      let pinnedValidCount = 1;
      let dossierPos = -1;
      let openerPos = -1;
      for (let p = 0; p < earlyValid.length; p++) {
        const m = chatArr[earlyValid[p]];
        const txt = String(m?.mes || '');
        if (m?.is_user && DOSSIER_ANCHOR_RE.test(txt)) {
          dossierPos = p;
          break;
        }
        if (openerPos < 0 && !m?.is_user && ((FLOOR_ZERO_OPENER_RE && FLOOR_ZERO_OPENER_RE.test(txt)) || DOSSIER_ANCHOR_RE.test(txt))) {
          openerPos = p;
        }
      }
      if (dossierPos >= 0) {
        pinnedValidCount = dossierPos + 1;
      } else if (openerPos >= 0) {
        let nextUserPos = -1;
        for (let p = openerPos + 1; p < earlyValid.length; p++) {
          if (chatArr[earlyValid[p]]?.is_user) { nextUserPos = p; break; }
        }
        pinnedValidCount = nextUserPos >= 0 ? (nextUserPos + 1) : (openerPos + 1);
      } else if (validChatIndices.length >= 2 && !chatArr[validChatIndices[0]]?.is_user && chatArr[validChatIndices[1]]?.is_user) {
        pinnedValidCount = 2;
      } else {
        pinnedValidCount = 1;
      }

      const pinnedLastIdx = validChatIndices[pinnedValidCount - 1];
      const convChatIndices = validChatIndices.slice(pinnedValidCount);
      if (!convChatIndices.length) return 0;

      const lastConvMsg = chatArr[convChatIndices[convChatIndices.length - 1]];
      const lastConvTxt = lastConvMsg && !lastConvMsg.is_user ? String(lastConvMsg.mes || '') : '';
      const hasTrailingTruncatedAi = Boolean(
        lastConvMsg &&
        !lastConvMsg.is_user &&
        typeof isIncompleteTruncatedAiFloor === 'function' &&
        isIncompleteTruncatedAiFloor(lastConvTxt) &&
        !(typeof isRefusalAiFloor === 'function' && isRefusalAiFloor(lastConvTxt))
      );
      const effectiveConvLen = hasTrailingTruncatedAi ? Math.max(0, convChatIndices.length - 1) : convChatIndices.length;

      let dropConvCount = 0;
      if (effectiveConvLen > baseKeep + stepJump) {
        const excess = effectiveConvLen - baseKeep;
        const steps = Math.floor((excess - 1) / stepJump);
        dropConvCount = steps * stepJump;
      }
      if (ratchetDropConv > dropConvCount && ratchetDropConv < convChatIndices.length - 20) {
        dropConvCount = ratchetDropConv;
      }
      if (dropConvCount <= 0 || dropConvCount >= convChatIndices.length) return 0;
      if (chatArr[pinnedLastIdx]?.is_user && chatArr[convChatIndices[dropConvCount]]?.is_user && dropConvCount + 1 < convChatIndices.length) {
        dropConvCount += 1;
      }
      return convChatIndices[dropConvCount] || 0;
    }

    if (!hostRoot || !hostRoot.SillyTavern || !hostRoot.document) {
      return {
        headless: true,
        isGeminiCompatModel,
        mapStEffortToGemini4,
        computeSteppedCutChatIdx,
        highlightApocStoryDom
      };
    }
    const {
      RUNTIME_KEY,
      LEGACY_RUNTIME_KEYS,
      EXT_PROMPT_KEY,
      WI_SCAN_SEED_KEY,
      LEGACY_EXT_PROMPT_KEYS,
      DB_VERSION = '2.6.2',
      AUDIT_INTERVAL_ROUNDS,
      MAX_AUDIT_DESTRUCTIVE,
      findRecordAcrossTablesById,
      stripApocCotBlocks,
      createEmptyDb,
      APOC_BAR_RE,
      extractFloorTimelineMeta,
      isDbEmpty,
      partitionEquipTables,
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
      buildFrozenL1Baseline,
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
  let prevRawCheckpoint = null;
  let prevScannedCount = 0;
  let prevIncrementalPrefixFp = '';
  let cachedFrozenBaseline = { key: '', chatId: '', cutChatIdx: 0, cutFloor: -1, prefixFp: '', rawDb: null, db: null, text: '' };
  let lastAiFingerprint = '';
  let lastIncrementalPrefixFp = '';
  let lastChatId = '';
  let lastChatChangedAt = 0;
  let lastChatChangedId = '';
  let recentlyAbortedAuditAt = 0;
  let activeTab = 'npcs';
  let searchFilter = '';
  let vaultEquipScope = 'all';
  let showFullBaseHardware = true;
  let showPerimeterNodes = true;
  let selectedBaseAnchorKey = '';
  let selectedBaseDimFilter = 'all';
  let selectedTaskCategory = 'all';
  let latestSiteMacroSnapshot = '';
  let renderTimer = null;
  let periodicAuditTimer = null;
  let activeAuditStartedAt = 0;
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
    recentlyAbortedAuditAt = Date.now();
    const th = getTavernHelperApi();
    if (activeAuditGenId && th && typeof th.stopGenerationById === 'function') {
      try { th.stopGenerationById(activeAuditGenId); } catch (_) {}
    }
    isAuditorInFlight = false;
    activeAuditGenId = '';
    activeAuditMode = 'turn';
    activeAuditStartedAt = 0;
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
  let touchStartY = null;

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
    if (/末日大世界/.test(name)) return true;
    if (ch && typeof ch === 'object') {
      if (/末日大世界/.test(String(ch.avatar || ''))) return true;
      const ext = ch.data?.extensions;
      if (ext?.world === '末日大世界·纯丧尸沙盒世界书') return true;
      if (Array.isArray(ext?.tavern_helper?.scripts) && ext.tavern_helper.scripts.some(s => /^apoc-l\d-/.test(String(s?.id || '')))) return true;
      return false;
    }
    return false;
  }

  function computeAiOnlyFingerprint(chat, upToLen = chat.length) {
    if (!Array.isArray(chat) || !upToLen) return '0';
    const bound = Math.min(upToLen, chat.length);
    let aiCount = 0;
    let lastAiIdx = -1;
    let prevAiIdx = -1;
    let rollingHash = 0;
    for (let i = bound - 1; i >= 0; i--) {
      if (chat[i] && !chat[i].is_user) {
        aiCount++;
        const len = String(chat[i].mes || '').length;
        rollingHash = ((rollingHash * 31) ^ (len + i * 17)) | 0;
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
    return `${aiCount}:${rollingHash}:${lastAiIdx}:${lastMes.length}:${lastMes.slice(-48)}:${prevAiIdx}:${prevMes.length}${userDossierFp}`;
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
    const storedMetaVer = ctx.chatMetadata?.apoc_v31_db_meta?.version || ctx.chatMetadata?.apoc_v31_db?.version;
    const metaVerMismatch = Boolean(storedMetaVer && storedMetaVer !== DB_VERSION);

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

      const canRollbackFastPath =
        !forceRebuild &&
        !prunedStalePatches &&
        !metaVerMismatch &&
        isRollbackGen &&
        prevRawCheckpoint &&
        curChatId === lastChatId &&
        effectiveScanLen === prevScannedCount &&
        `${curChatId}::${computeAiOnlyFingerprint(chat, effectiveScanLen)}::p[${computePatchesFp(activePatchesObj, chat.slice(0, effectiveScanLen))}]` === prevIncrementalPrefixFp;

      const maxValidFloor = effectiveScanLen - 1;
      const curRatchetPre = typeof deps.getSteppedWindowRatchet === 'function' ? deps.getSteppedWindowRatchet() : null;
      const preCutIdx = (typeof buildFrozenL1Baseline === 'function' && chat.length > 62)
        ? computeSteppedCutChatIdx(chat, curRatchetPre ? (curRatchetPre.dropConvCount || 0) : 0)
        : 0;

      let scannedPatchFloor = 0;
      if (canRollbackFastPath) {
        const rbClone = cloneDbDeep(prevRawCheckpoint);
        scannedPatchFloor = rbClone._lastScannedPatchIdx ?? rbClone.lastFloor ?? 0;
        activeDb = finalizeDbAfterScan(rbClone);
      } else if (canIncremental) {
        prevRawCheckpoint = cloneDbDeep(lastRawCheckpoint);
        prevScannedCount = lastScannedCount;
        prevIncrementalPrefixFp = lastIncrementalPrefixFp;
        scanRawDbRange(lastRawCheckpoint, chat.slice(0, effectiveScanLen), lastScannedCount, activePatchesObj);
        scannedPatchFloor = lastRawCheckpoint._lastScannedPatchIdx ?? lastRawCheckpoint.lastFloor ?? 0;
        activeDb = finalizeDbAfterScan(cloneDbDeep(lastRawCheckpoint));
      } else {
        let freshRaw;
        if (preCutIdx > 2 && preCutIdx < effectiveScanLen) {
          const cutSlicePre = chat.slice(0, preCutIdx);
          const rawBase = scanRawDbRange(createEmptyDb(), cutSlicePre, 0, activePatchesObj);
          const rawAtCutSnap = cloneDbDeep(rawBase);
          freshRaw = scanRawDbRange(rawBase, chat.slice(0, effectiveScanLen), preCutIdx, activePatchesObj);
          const preAiFp = computeAiOnlyFingerprint(cutSlicePre);
          const prePatchFp = computePatchesFp(activePatchesObj, cutSlicePre);
          const prePrefixFp = `${curChatId}::${preAiFp}::p[${prePatchFp}]`;
          const preCutFp = `${curChatId}::cut[${preCutIdx}]::${preAiFp}::p[${prePatchFp}]`;
          const baseFinalPre = finalizeDbAfterScan(cloneDbDeep(rawAtCutSnap));
          replayDeferredPostFinalizeOps(baseFinalPre);
          const baseTextPre = buildFrozenL1Baseline(baseFinalPre, { cutFloor: preCutIdx - 1 });
          cachedFrozenBaseline = {
            key: preCutFp,
            chatId: curChatId,
            cutChatIdx: preCutIdx,
            cutFloor: preCutIdx - 1,
            prefixFp: prePrefixFp,
            rawDb: cloneDbDeep(rawAtCutSnap),
            db: baseFinalPre,
            text: baseTextPre
          };
        } else {
          freshRaw = scanRawDbRange(createEmptyDb(), chat.slice(0, effectiveScanLen), 0, activePatchesObj);
        }
        scannedPatchFloor = freshRaw._lastScannedPatchIdx ?? freshRaw.lastFloor ?? 0;
        if (!isRollbackGen) {
          if (lastRawCheckpoint && curChatId === lastChatId && effectiveScanLen > lastScannedCount) {
            prevRawCheckpoint = cloneDbDeep(lastRawCheckpoint);
            prevScannedCount = lastScannedCount;
            prevIncrementalPrefixFp = lastIncrementalPrefixFp;
          }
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
        ctx.chatMetadata.apoc_v31_db_meta = { version: DB_VERSION, updatedFloor: chat.length - 1 };
        delete ctx.chatMetadata.apoc_v31_db;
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
    const anyLatestAiTruncated = Boolean(latestAi && isIncompleteTruncatedAiFloor(latestAi));
    const actionRefAi = (anyLatestAiTruncated && latestCompletedAi) ? latestCompletedAi : latestAi;
    const nonRefusalChat = typeof isRefusalAiFloor === 'function'
      ? chat.filter((m, idx) => {
          if (!m) return false;
          if (!m.is_user && !m.is_system && isRefusalAiFloor(m.mes || '')) return false;
          if (m.is_user && idx + 1 < chat.length && chat[idx + 1] && !chat[idx + 1].is_user && !chat[idx + 1].is_system && isRefusalAiFloor(chat[idx + 1].mes || '')) return false;
          return true;
        })
      : chat;
    const recentSlice = nonRefusalChat.slice(-4).map(m => {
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

    // Step-Aligned Frozen L1 Cache: for long saves (>30 rounds), deterministically freeze the baseline DB at the exact stepped window cut floor!
    let frozenBaselineDb = null;
    let frozenBaselineCutFloor = -1;
    if (typeof buildFrozenL1Baseline === 'function' && chat.length > 62) {
      const curRatchet = typeof deps.getSteppedWindowRatchet === 'function' ? deps.getSteppedWindowRatchet() : null;
      const cutChatIdx = computeSteppedCutChatIdx(chat, curRatchet ? (curRatchet.dropConvCount || 0) : 0);
      if (cutChatIdx > 2 && cutChatIdx < effectiveScanLen) {
        const cutSlice = chat.slice(0, cutChatIdx);
        const cutAiFp = computeAiOnlyFingerprint(cutSlice);
        const cutPatchFp = computePatchesFp(activePatchesObj, cutSlice);
        const cutFp = `${curChatId}::cut[${cutChatIdx}]::${cutAiFp}::p[${cutPatchFp}]`;
        if (cachedFrozenBaseline.key !== cutFp) {
          const prevCutIdx = cachedFrozenBaseline.cutChatIdx || 0;
          const canAdvanceFromPrevCut = Boolean(
            cachedFrozenBaseline.rawDb &&
            cachedFrozenBaseline.chatId === curChatId &&
            prevCutIdx > 0 &&
            cutChatIdx > prevCutIdx &&
            `${curChatId}::${computeAiOnlyFingerprint(chat, prevCutIdx)}::p[${computePatchesFp(activePatchesObj, chat.slice(0, prevCutIdx))}]` === cachedFrozenBaseline.prefixFp
          );
          const baseRaw = canAdvanceFromPrevCut
            ? scanRawDbRange(cloneDbDeep(cachedFrozenBaseline.rawDb), cutSlice, prevCutIdx, activePatchesObj)
            : scanRawDbRange(createEmptyDb(), cutSlice, 0, activePatchesObj);
          const rawSnapAtCut = cloneDbDeep(baseRaw);
          const baseFinal = finalizeDbAfterScan(baseRaw);
          replayDeferredPostFinalizeOps(baseFinal);
          const baseText = buildFrozenL1Baseline(baseFinal, { cutFloor: cutChatIdx - 1 });
          cachedFrozenBaseline = {
            key: cutFp,
            chatId: curChatId,
            cutChatIdx,
            cutFloor: cutChatIdx - 1,
            prefixFp: `${curChatId}::${cutAiFp}::p[${cutPatchFp}]`,
            rawDb: rawSnapAtCut,
            db: baseFinal,
            text: baseText
          };
        }
        if (cachedFrozenBaseline.db && cachedFrozenBaseline.text) {
          frozenBaselineDb = cachedFrozenBaseline.db;
          frozenBaselineCutFloor = cachedFrozenBaseline.cutFloor;
        }
      }
    }

    const assembled = retrieveAndAssemblePrompt(activeDb, {
      userQuery: effectiveUserQuery,
      prevAiMes: actionRefAi,
      recentContext: recentSlice,
      recentAiMsgs,
      parsedAction,
      frozenBaselineDb,
      frozenBaselineCutFloor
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

  let vaultExpandAllCiv = false;
  let vaultOpenFoldInst = false;

  function buildVaultHtml(db) {
    const res = renderVaultHtmlCore(db, activeTab, searchFilter, auditUiState, {
      equipScope: vaultEquipScope,
      expandAllCiv: vaultExpandAllCiv,
      openFoldInst: vaultOpenFoldInst
    });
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
        if (!/<div\b[^>]*apoc-sys/i.test(rb.prevMes)) {
          const mesDom = doc.querySelector && doc.querySelector(`#chat .mes[mesid="${rb.floor}"] .mes_text`);
          if (mesDom && typeof mesDom.querySelectorAll === 'function') {
            Array.from(mesDom.querySelectorAll('.apoc-sys, .custom-apoc-sys') || []).forEach(n => {
              if (n && typeof n.remove === 'function') n.remove();
            });
          }
        }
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
    activeAuditStartedAt = Date.now();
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

    let auditWatchdogTimer = null;
    try {
      const AUDIT_TIMEOUT_MS = 150000;
      const watchdogPromise = new Promise((_, reject) => {
        auditWatchdogTimer = setHostTimeout(() => {
          if (activeAuditGenId === genId && th && typeof th.stopGenerationById === 'function') {
            try { th.stopGenerationById(genId); } catch (_) {}
          }
          reject(new Error('audit_watchdog_timeout'));
        }, AUDIT_TIMEOUT_MS);
      });
      const rawResp = await Promise.race([
        th.generateRaw({
          generation_id: genId,
          ordered_prompts: orderedPrompts,
          max_chat_history: 0,
          should_stream: false,
          should_silence: true
        }),
        watchdogPromise
      ]);
      clearHostTimeout(auditWatchdogTimer);
      auditWatchdogTimer = null;

      if (disposed || !isAuditorInFlight || activeAuditGenId !== genId || isGenerating) return;
      const liveCtx = getStContext();
      if (liveCtx.chatId !== ctx.chatId || !liveCtx.chat?.[targetFloor]) return;
      if (String(liveCtx.chat[targetFloor].mes || '') !== latestMes) return;

      lastAuditedTurnKey = turnKey;
      const parsed = parseAuditorJsonResponse(rawResp);
      if (!parsed) {
        const failRounds = countCompletedAiRounds(liveCtx.chat);
        auditUiState = {
          state: 'warn',
          badge: '! AI 返回格式异常',
          summary: '本地 #ID 硬检已生效，但后台 AI 复检返回未能解析为 JSON（未改动账本，5 轮后自动重试或可手动触发）',
          canUndo: Boolean(liveCtx.chatMetadata?.apoc_audit_rollback)
        };
        if (liveCtx.chatMetadata) {
          liveCtx.chatMetadata.apoc_last_audit_ui = auditUiState;
          if (mode === 'periodic5') liveCtx.chatMetadata.apoc_audit_backoff_until_round = failRounds + 5;
          if (typeof liveCtx.saveMetadataDebounced === 'function') liveCtx.saveMetadataDebounced();
        }
        renderFrontendUi(true);
        return;
      }

      const hasOps = parsed.ops.length > 0;
      const needsBanner = Boolean(parsed.missing_sys_banner && gateReport.missingSysBanner && !/<div\b[^>]*apoc-sys/i.test(stripApocCotBlocks(liveCtx.chat[targetFloor].mes || '')));

      const completedRoundsNow = countCompletedAiRounds(liveCtx.chat);
      const isDeepMode = mode === 'deep';

      if (!hasOps && !needsBanner) {
        if (liveCtx.chatMetadata) {
          if (!isDeepMode) liveCtx.chatMetadata.apoc_last_audited_ai_round = completedRoundsNow;
          delete liveCtx.chatMetadata.apoc_audit_backoff_until_round;
        }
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

      // Capture entity name guards BEFORE applyVerifiedAuditOps removes/merges them!
      const preGuardNamesById = new Map();
      if (hasOps) {
        for (const opObj of parsed.ops) {
          for (const idv of [opObj?.id, opObj?.keep_id, opObj?.drop_id].filter(Boolean)) {
            if (!preGuardNamesById.has(idv)) {
              const hit = findRecordAcrossTablesById(activeDb, idv);
              if (hit && hit.key && activeDb[hit.table]?.[hit.key]) {
                const rec = activeDb[hit.table][hit.key];
                preGuardNamesById.set(idv, rec.model || rec.name || (rec.siteName && rec.zoneName ? `${rec.siteName}::${rec.zoneName}` : hit.key));
              }
            }
          }
        }
      }

      let appliedCount = 0;
      let appliedLogs = [];
      if (hasOps) {
        const res = applyVerifiedAuditOps(activeDb, parsed.ops, targetFloor, MAX_AUDIT_DESTRUCTIVE);
        appliedCount = res.applied;
        appliedLogs = res.logs;
        if (appliedCount > 0 && Array.isArray(res.appliedOps) && res.appliedOps.length) {
          const taggedOps = res.appliedOps.map(opObj => {
            if (!opObj) return opObj;
            let nextOp = opObj;
            if (opObj.id && !opObj.match_name && preGuardNamesById.has(opObj.id)) {
              nextOp = { ...nextOp, match_name: preGuardNamesById.get(opObj.id) };
            }
            if (!lastRawCheckpoint || nextOp.phase === 'post_finalize') return nextOp;
            const ids = [nextOp.id, nextOp.keep_id, nextOp.drop_id].filter(Boolean);
            const missingInRaw = ids.length > 0 && ids.some(idv => !findRecordAcrossTablesById(lastRawCheckpoint, idv));
            return missingInRaw ? { ...nextOp, phase: 'post_finalize' } : nextOp;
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
        if (liveCtx.chatMetadata) {
          if (!isDeepMode) liveCtx.chatMetadata.apoc_last_audited_ai_round = completedRoundsNow;
          delete liveCtx.chatMetadata.apoc_audit_backoff_until_round;
        }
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
        liveCtx.chatMetadata.apoc_v31_db_meta = { version: DB_VERSION, updatedFloor: (Array.isArray(liveCtx.chat) ? liveCtx.chat.length : 1) - 1 };
        delete liveCtx.chatMetadata.apoc_v31_db;
        delete liveCtx.chatMetadata.apoc_v30_db;
        delete liveCtx.chatMetadata.apoc_v29_db;
        if (typeof liveCtx.saveMetadataDebounced === 'function') liveCtx.saveMetadataDebounced();
        syncDatabaseAndPrompt(true);
      } else {
        auditUiState = {
          state: 'warn',
          badge: '! 复检建议未落地',
          summary: 'AI 提出的修正未通过本地 #ID 校验（已安全跳过，未改动账本）',
          canUndo: Boolean(liveCtx.chatMetadata?.apoc_audit_rollback)
        };
        liveCtx.chatMetadata.apoc_last_audit_ui = auditUiState;
        if (typeof liveCtx.saveMetadataDebounced === 'function') liveCtx.saveMetadataDebounced();
      }
    } catch (err) {
      if (!disposed && activeAuditGenId === genId) {
        const isTimeout = err && err.message === 'audit_watchdog_timeout';
        const errMsg = String(err?.message || err || '').slice(0, 80);
        console.warn('[ApocAudit] background audit skipped/aborted:', errMsg);
        const errCtx = getStContext();
        const errRounds = Array.isArray(errCtx?.chat) ? countCompletedAiRounds(errCtx.chat) : 0;
        auditUiState = {
          state: isTimeout ? 'warn' : 'idle',
          badge: isTimeout ? '! 复检超时已释放' : '✓ 本地 #ID 硬检生效',
          summary: isTimeout
            ? '后台 AI 复检超过 150 秒已自动释放锁（5 轮后自动重试，也可随时手动触发）'
            : `本轮已由本地 #ID 守门员完成确定性校验（后台复检跳过：${errMsg || '接口中断'}）`,
          canUndo: Boolean(errCtx?.chatMetadata?.apoc_audit_rollback)
        };
        if (errCtx?.chatMetadata) {
          errCtx.chatMetadata.apoc_last_audit_ui = auditUiState;
          if (mode === 'periodic5' && errRounds > 0) {
            errCtx.chatMetadata.apoc_audit_backoff_until_round = errRounds + 5;
          }
          if (typeof errCtx.saveMetadataDebounced === 'function') errCtx.saveMetadataDebounced();
        }
      }
    } finally {
      if (auditWatchdogTimer) {
        clearHostTimeout(auditWatchdogTimer);
        auditWatchdogTimer = null;
      }
      if (activeAuditGenId === genId) {
        isAuditorInFlight = false;
        activeAuditGenId = '';
        activeAuditMode = 'turn';
        activeAuditStartedAt = 0;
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

  function patchVaultLiveDom(drawer, res) {
    if (!drawer || !res) return;
    const sumEl = drawer.querySelector('summary');
    if (sumEl && res.summaryText && sumEl.textContent !== res.summaryText) sumEl.textContent = res.summaryText;
    const tabsEl = drawer.querySelector('.apoc-v-tabs');
    if (tabsEl && typeof res.tabsHtml === 'string') tabsEl.innerHTML = res.tabsHtml;
    const listEl = drawer.querySelector('.apoc-v-list');
    if (listEl) listEl.innerHTML = res.bodyHtml;
    drawer._apocLastHtml = res.html;
    if (drawer.dataset) drawer.dataset.apocLazy = '0';
  }

  function bindVaultDrawerControls(drawer, latestEl) {
    const vaultRenderOpts = () => ({
      equipScope: vaultEquipScope,
      expandAllCiv: vaultExpandAllCiv,
      openFoldInst: vaultOpenFoldInst
    });
    const onVaultActionDelegate = (ev) => {
      const expandBtn = ev.target && typeof ev.target.closest === 'function' ? ev.target.closest('[data-vexpand]') : null;
      if (expandBtn && drawer.contains(expandBtn)) {
        ev.preventDefault();
        ev.stopPropagation();
        if (expandBtn.dataset.vexpand === 'civ') vaultExpandAllCiv = true;
        drawer.open = true;
        const res = renderVaultHtmlCore(activeDb, activeTab, searchFilter, auditUiState, vaultRenderOpts());
        activeTab = res.resolvedTab;
        patchVaultLiveDom(drawer, res);
        return;
      }
      const scopeBtn = ev.target && typeof ev.target.closest === 'function' ? ev.target.closest('[data-vscope]') : null;
      if (scopeBtn && drawer.contains(scopeBtn)) {
        ev.preventDefault();
        ev.stopPropagation();
        vaultEquipScope = scopeBtn.dataset.vscope || 'all';
        drawer.open = true;
        const res = renderVaultHtmlCore(activeDb, activeTab, searchFilter, auditUiState, vaultRenderOpts());
        activeTab = res.resolvedTab;
        patchVaultLiveDom(drawer, res);
        return;
      }
      const btn = ev.target && typeof ev.target.closest === 'function' ? ev.target.closest('[data-vtab]') : null;
      if (!btn || !drawer.contains(btn)) return;
      ev.preventDefault();
      ev.stopPropagation();
      activeTab = btn.dataset.vtab || 'npcs';
      if (btn.dataset && typeof btn.dataset.vsearch === 'string') {
        searchFilter = btn.dataset.vsearch;
        vaultEquipScope = 'all';
        const inp = drawer.querySelector('.apoc-v-search');
        if (inp) inp.value = searchFilter;
      }
      drawer.open = true;
      const searchFocused = Boolean(doc.activeElement && drawer.contains && drawer.contains(doc.activeElement) && doc.activeElement.classList && doc.activeElement.classList.contains('apoc-v-search'));
      if (searchFocused || (btn.dataset && typeof btn.dataset.vsearch === 'string')) {
        const res = renderVaultHtmlCore(activeDb, activeTab, searchFilter, auditUiState, vaultRenderOpts());
        activeTab = res.resolvedTab;
        patchVaultLiveDom(drawer, res);
      } else {
        renderFrontendUi(true);
      }
    };
    const tabsBox = drawer.querySelector('.apoc-v-tabs');
    if (tabsBox) tabsBox.addEventListener('click', onVaultActionDelegate);
    const listBox = drawer.querySelector('.apoc-v-list');
    if (listBox) {
      listBox.addEventListener('click', onVaultActionDelegate);
      listBox.addEventListener('toggle', (ev) => {
        const det = ev && ev.target;
        if (!det || !det.classList || !det.classList.contains('apoc-v-fold-inst')) return;
        vaultOpenFoldInst = Boolean(det.open);
        if (det.open && det.dataset && det.dataset.vfoldLazy === '1') {
          const res = renderVaultHtmlCore(activeDb, activeTab, searchFilter, auditUiState, vaultRenderOpts());
          activeTab = res.resolvedTab;
          patchVaultLiveDom(drawer, res);
        }
      }, true);
    }

    const searchInput = drawer.querySelector('.apoc-v-search');
    if (searchInput) {
      searchInput.addEventListener('input', (ev) => {
        searchFilter = ev.target.value || '';
        const chatEl = getChatScrollEl();
        const prevDrawerTop = drawer.getBoundingClientRect().top;
        const res = renderVaultHtmlCore(activeDb, activeTab, searchFilter, auditUiState, vaultRenderOpts());
        activeTab = res.resolvedTab;
        patchVaultLiveDom(drawer, res);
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
      highlightApocStoryDom(el, doc);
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
      const isRefusalTail = Boolean(latestChatAiMes) && typeof isRefusalAiFloor === 'function' && isRefusalAiFloor(latestChatAiMes);
      const isTruncTail = !isGenerating && Boolean(latestChatAiMes) && !isRefusalTail && isIncompleteTruncatedAiFloor(latestChatAiMes);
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

      const bindLazyDrawerToggle = (drawerEl) => {
        if (!drawerEl || drawerEl._apocLazyToggleBound || typeof drawerEl.addEventListener !== 'function') return;
        drawerEl._apocLazyToggleBound = true;
        drawerEl.addEventListener('toggle', () => {
          if (!disposed && drawerEl.open && drawerEl.dataset && drawerEl.dataset.apocLazy === '1') {
            renderFrontendUi(true);
          }
        });
      };

      const unifiedTasks = typeof deps.collectUnifiedTasks === 'function' ? deps.collectUnifiedTasks(activeDb) : null;
      const activeTaskCnt = unifiedTasks ? (unifiedTasks.active || []).length : 0;
      const pendingTaskCnt = unifiedTasks ? (unifiedTasks.active || []).filter(t => t.status === '待决请示').length : 0;
      const completedTaskCnt = unifiedTasks ? (unifiedTasks.completed || []).length : 0;
      let taskDrawer = latestEl.querySelector('.apoc-task-root');
      if (activeTaskCnt > 0 || completedTaskCnt > 0) {
        const wasTaskOpen = taskDrawer ? taskDrawer.open : false;
        if (!taskDrawer) {
          taskDrawer = doc.createElement('details');
          taskDrawer.className = 'apoc-task-root';
          if (anchor && anchor.parentElement === latestEl) latestEl.insertBefore(taskDrawer, anchor);
          else latestEl.appendChild(taskDrawer);
        }
        bindLazyDrawerToggle(taskDrawer);
        taskDrawer.open = wasTaskOpen;
        if (wasTaskOpen) {
          const nextTaskHtml = buildTaskBoardHtml(activeDb);
          if (taskDrawer._apocLastHtml !== nextTaskHtml) {
            taskDrawer.innerHTML = nextTaskHtml;
            taskDrawer._apocLastHtml = nextTaskHtml;
            if (taskDrawer.dataset) taskDrawer.dataset.apocLazy = '0';
            bindTaskDrawerControls(taskDrawer);
          }
        } else {
          const lazyTaskHtml = `<summary>全局任务与在途工程追踪 [TASK] · ${activeTaskCnt} 项在途${pendingTaskCnt ? ` · ⚡ ${pendingTaskCnt} 项待决` : ''}${completedTaskCnt ? ` / ${completedTaskCnt} 项已结` : ''}</summary>`;
          if (taskDrawer._apocLastHtml !== lazyTaskHtml) {
            taskDrawer.innerHTML = lazyTaskHtml;
            taskDrawer._apocLastHtml = lazyTaskHtml;
            if (taskDrawer.dataset) taskDrawer.dataset.apocLazy = '1';
          }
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
      bindLazyDrawerToggle(baseDrawer);
      baseDrawer.open = wasBaseOpen;
      if (wasBaseOpen) {
        const nextBaseHtml = buildBaseOverviewHtml(activeDb);
        if (baseDrawer._apocLastHtml !== nextBaseHtml) {
          baseDrawer.innerHTML = nextBaseHtml;
          baseDrawer._apocLastHtml = nextBaseHtml;
          if (baseDrawer.dataset) baseDrawer.dataset.apocLazy = '0';
          bindBaseDrawerControls(baseDrawer);
        }
      } else {
        const sitesArr = Object.values(activeDb.sites || {});
        const bCnt = sitesArr.filter(s => s && s.stage === 'built').length;
        const wCnt = sitesArr.filter(s => s && s.stage === 'wip').length;
        const nCnt = Object.keys(activeDb.nodes || {}).length;
        const lazyBaseHtml = `<summary>全局态势与周边棋盘 [BASE] · ${bCnt}实景 / ${wCnt}在建 / ${nCnt}节点 · ${auditUiState.badge || ''}</summary>`;
        if (baseDrawer._apocLastHtml !== lazyBaseHtml) {
          baseDrawer.innerHTML = lazyBaseHtml;
          baseDrawer._apocLastHtml = lazyBaseHtml;
          if (baseDrawer.dataset) baseDrawer.dataset.apocLazy = '1';
        }
      }

      let drawer = latestEl.querySelector('.apoc-vault-root');
      const wasOpen = drawer ? drawer.open : false;
      if (!drawer) {
        drawer = doc.createElement('details');
        drawer.className = 'apoc-vault-root';
        if (anchor && anchor.parentElement === latestEl) latestEl.insertBefore(drawer, anchor);
        else latestEl.appendChild(drawer);
      }
      bindLazyDrawerToggle(drawer);
      drawer.open = wasOpen;
      const searchFocusedInVault = Boolean(doc.activeElement && drawer.contains && drawer.contains(doc.activeElement) && doc.activeElement.classList && doc.activeElement.classList.contains('apoc-v-search'));
      if (wasOpen) {
        if (searchFocusedInVault) {
          const res = renderVaultHtmlCore(activeDb, activeTab, searchFilter, auditUiState, {
            equipScope: vaultEquipScope,
            expandAllCiv: vaultExpandAllCiv,
            openFoldInst: vaultOpenFoldInst
          });
          activeTab = res.resolvedTab;
          patchVaultLiveDom(drawer, res);
        } else {
          const nextVaultHtml = buildVaultHtml(activeDb);
          if (drawer._apocLastHtml !== nextVaultHtml) {
            drawer.innerHTML = nextVaultHtml;
            drawer._apocLastHtml = nextVaultHtml;
            if (drawer.dataset) drawer.dataset.apocLazy = '0';
            bindVaultDrawerControls(drawer, latestEl);
          }
        }
      } else {
        const npcCnt = Object.values(activeDb.npcs || {}).filter(n => n && !n.archived).length;
        const teamCnt = Object.keys(activeDb.teams_civ || {}).length + Object.keys(activeDb.teams_mil || {}).length;
        const partedLazy = typeof partitionEquipTables === 'function' ? partitionEquipTables(activeDb) : null;
        const stCnt = partedLazy ? partedLazy.superTech.length : 0;
        const regEqCnt = partedLazy
          ? (partedLazy.regularMil.length + partedLazy.regularCiv.length)
          : (Object.keys(activeDb.equips_civ || {}).length + Object.keys(activeDb.equips_mil || {}).length);
        const eqSummarySeg = stCnt > 0 ? `✦超时代${stCnt} / 设备${regEqCnt}` : `设备${regEqCnt}`;
        const lazyVaultHtml = `<summary>档案总库检索图鉴 [VAULT] · 人物${npcCnt} / 团队${teamCnt} / ${eqSummarySeg} / 纪事${(activeDb.chronicle || []).length}</summary>`;
        if (drawer._apocLastHtml !== lazyVaultHtml) {
          drawer.innerHTML = lazyVaultHtml;
          drawer._apocLastHtml = lazyVaultHtml;
          if (drawer.dataset) drawer.dataset.apocLazy = '1';
        }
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
  const onGenStart = (genType, opts, dryRun) => {
    if (dryRun === true) return;
    if (isAuditorInFlight) {
      const gt = String(genType || '').toLowerCase();
      const optGenId = opts && typeof opts === 'object' ? String(opts.generation_id || opts.generationId || '') : '';
      const isOwnAuditEvent = (
        gt === 'quiet' ||
        gt === 'impersonate' ||
        gt === 'raw' ||
        (activeAuditGenId && optGenId && optGenId === activeAuditGenId) ||
        (!gt && activeAuditStartedAt && (Date.now() - activeAuditStartedAt) < 3500)
      );
      if (isOwnAuditEvent) return;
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

  const isAuditMessageList = (msgs) => {
    if (!Array.isArray(msgs) || msgs.length === 0 || msgs.length > 6) return false;
    return msgs.some(m => {
      const txt = typeof m?.content === 'string' ? m.content : '';
      return /九维账本|后台书记员|apoc_ledger_audit|仅输出严格\s*JSON/.test(txt);
    });
  };

  const onGenStopped = () => {
    if (isAuditorInFlight) return;
    if (recentlyAbortedAuditAt && (Date.now() - recentlyAbortedAuditAt) < 2500) {
      if (!isGenerating || (activeMainGenStartedAt && (Date.now() - activeMainGenStartedAt) < 1200)) {
        return;
      }
    }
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
      const endedRefusal = Boolean(lastChatMsg && !lastChatMsg.is_user && typeof isRefusalAiFloor === 'function' && isRefusalAiFloor(lastChatMsg.mes || ''));
      if (endedRefusal && host.toastr && typeof host.toastr.warning === 'function') {
        host.toastr.warning('检测到上游模型拒答楼层，已自动隔离（未写入档案库、下轮发送将自动剥离防连锁拒答）。建议删除或微调本轮指令后重试。', '末日大世界 · 拒答防污染', { timeOut: 7000 });
      }
      const endedTruncated = endedRefusal || Boolean(lastChatMsg && !lastChatMsg.is_user && isIncompleteTruncatedAiFloor(lastChatMsg.mes || ''));
      if (!endedTruncated && isApocCharacter(ctxNow) && Array.isArray(ctxNow.chat)) {
        const curRounds = countCompletedAiRounds(ctxNow.chat);
        const lastAudited = typeof ctxNow.chatMetadata?.apoc_last_audited_ai_round === 'number'
          ? Math.min(curRounds, ctxNow.chatMetadata.apoc_last_audited_ai_round)
          : 0;
        const deltaRounds = curRounds - lastAudited;

        const backoffUntil = Number(ctxNow.chatMetadata?.apoc_audit_backoff_until_round) || 0;
        if (deltaRounds >= AUDIT_INTERVAL_ROUNDS && curRounds >= backoffUntil) {
          clearHostTimeout(periodicAuditTimer);
          periodicAuditTimer = setHostTimeout(() => {
            periodicAuditTimer = null;
            if (!disposed && !isGenerating && !lastTurnWasStopped) {
              runAsyncAiLedgerAudit('periodic5');
            }
          }, 450);
        } else {
          const remRounds = deltaRounds >= AUDIT_INTERVAL_ROUNDS
            ? Math.max(1, backoffUntil - curRounds)
            : (AUDIT_INTERVAL_ROUNDS - deltaRounds);
          auditUiState = {
            state: 'idle',
            badge: deltaRounds >= AUDIT_INTERVAL_ROUNDS
              ? `✓ 本地 #ID 硬检已过 (待复检·${remRounds}轮后重试)`
              : `✓ 本地 #ID 硬检已过 (${deltaRounds}/${AUDIT_INTERVAL_ROUNDS})`,
            summary: deltaRounds >= AUDIT_INTERVAL_ROUNDS
              ? `本轮已由本地 #ID 守门员实时校验 · 后台复检冷却中（${remRounds} 轮后自动重试，也可随时手动触发）`
              : `本轮已由本地 #ID 守门员实时校验 · 再过 ${remRounds} 轮自动执行 AI 九维核算`,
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
    if (disposed || !eventData || eventData.dryRun === true || !Array.isArray(eventData.chat)) return;
    if (isAuditorInFlight && isAuditMessageList(eventData.chat)) return;
    const ctx = getStContext();
    if (!isApocCharacter(ctx)) return;
    applySteppedCacheWindowToApiChat(eventData.chat, {
      buildFrozenL1ForCut: (cutMeta) => {
        if (
          cutMeta &&
          typeof cutMeta.dropConvCount === 'number' &&
          cutMeta.dropConvCount > 0 &&
          typeof buildFrozenL1Baseline === 'function' &&
          Array.isArray(ctx.chat) &&
          ctx.chat.length > 62
        ) {
          const actualCutIdx = computeSteppedCutChatIdx(ctx.chat, cutMeta.dropConvCount);
          if (actualCutIdx > 2 && actualCutIdx < ctx.chat.length && (actualCutIdx - 1) !== cachedFrozenBaseline.cutFloor) {
            const cutSlice = ctx.chat.slice(0, actualCutIdx);
            const curId = String(ctx.chatId || '');
            const rawPatches = ctx.chatMetadata?.apoc_audit_patches;
            const patchesObj = (() => {
              if (!rawPatches || typeof rawPatches !== 'object') return null;
              const f = {};
              let cnt = 0;
              for (const fk of Object.keys(rawPatches)) {
                if (isAuditPatchEntryValidForChat(rawPatches[fk], fk, ctx.chat)) { f[fk] = rawPatches[fk]; cnt++; }
              }
              return cnt > 0 ? f : null;
            })();
            const calcPfp = (obj, refArr) => {
              if (!obj || typeof obj !== 'object') return '';
              return Object.keys(obj)
                .filter(k => isAuditPatchEntryValidForChat(obj[k], k, refArr))
                .sort()
                .map(k => {
                  const v = obj[k];
                  const ops = Array.isArray(v) ? v : (Array.isArray(v?.ops) ? v.ops : []);
                  const mfp = (!Array.isArray(v) && typeof v?.msgFp === 'string') ? v.msgFp : '';
                  return `${k}:${ops.length}:${JSON.stringify(ops).length}:${mfp}`;
                }).join(',');
            };
            const prevCutIdx = cachedFrozenBaseline.cutChatIdx || 0;
            const canAdvanceDyn = Boolean(
              cachedFrozenBaseline.rawDb &&
              cachedFrozenBaseline.chatId === curId &&
              prevCutIdx > 0 &&
              actualCutIdx > prevCutIdx &&
              `${curId}::${computeAiOnlyFingerprint(ctx.chat, prevCutIdx)}::p[${calcPfp(patchesObj, ctx.chat.slice(0, prevCutIdx))}]` === cachedFrozenBaseline.prefixFp
            );
            const baseRaw = canAdvanceDyn
              ? scanRawDbRange(cloneDbDeep(cachedFrozenBaseline.rawDb), cutSlice, prevCutIdx, patchesObj)
              : scanRawDbRange(createEmptyDb(), cutSlice, 0, patchesObj);
            const rawSnapDyn = cloneDbDeep(baseRaw);
            const baseFinal = finalizeDbAfterScan(baseRaw);
            replayDeferredPostFinalizeOps(baseFinal);
            const baseText = buildFrozenL1Baseline(baseFinal, { cutFloor: actualCutIdx - 1 });
            const dynAiFp = computeAiOnlyFingerprint(cutSlice);
            const dynPatchFp = calcPfp(patchesObj, cutSlice);
            cachedFrozenBaseline = {
              key: `${curId}::cut[${actualCutIdx}]::${dynAiFp}::p[${dynPatchFp}]`,
              chatId: curId,
              cutChatIdx: actualCutIdx,
              cutFloor: actualCutIdx - 1,
              prefixFp: `${curId}::${dynAiFp}::p[${dynPatchFp}]`,
              rawDb: rawSnapDyn,
              db: baseFinal,
              text: baseText
            };
          }
        }
        return cachedFrozenBaseline && cachedFrozenBaseline.text ? cachedFrozenBaseline.text : '';
      }
    });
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
    const nextChatId = String(getStContext()?.chatId || '');
    const nowTs = Date.now();
    if (nextChatId && nextChatId === lastChatChangedId && (nowTs - lastChatChangedAt) < 180) {
      return;
    }
    lastChatChangedId = nextChatId;
    lastChatChangedAt = nowTs;
    abortActiveAudit();
    clearHostTimeout(periodicAuditTimer);
    periodicAuditTimer = null;
    if (lastChatId) ratchetByChatId.set(lastChatId, { ...deps.getSteppedWindowRatchet() });
    if (nextChatId && ratchetByChatId.has(nextChatId)) {
      deps.setSteppedWindowRatchet({ ...ratchetByChatId.get(nextChatId) });
    } else {
      resetSteppedWindowRatchet();
    }
    lastRawCheckpoint = null;
    lastScannedCount = 0;
    prevRawCheckpoint = null;
    prevScannedCount = 0;
    prevIncrementalPrefixFp = '';
    cachedFrozenBaseline = { key: '', chatId: '', cutChatIdx: 0, cutFloor: -1, prefixFp: '', rawDb: null, db: null, text: '' };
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
  // Cumulative touch-scroll delta fixes 120Hz displays (e.g. Fold 8) where per-frame dy is only 4~8px!
  const onChatTouchStart = (ev) => {
    if (ev?.touches?.length === 1) touchStartY = ev.touches[0].clientY;
  };
  const onChatTouchMove = (ev) => {
    if (touchStartY !== null && ev?.touches?.length === 1) {
      const curY = ev.touches[0].clientY;
      const cumDy = curY - touchStartY;
      if (cumDy > 14) cancelFollowBottom();
      else if (curY < touchStartY) touchStartY = curY;
    }
  };
  const onChatTouchCancel = () => {
    touchStartY = null;
  };
  const isFocusInsideChatInput = () => {
    const ae = doc && doc.activeElement;
    if (!ae || !boundChatScrollNode || typeof boundChatScrollNode.contains !== 'function') return false;
    const tag = String(ae.tagName || '').toUpperCase();
    return (tag === 'INPUT' || tag === 'TEXTAREA') && boundChatScrollNode.contains(ae);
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
        if (isFocusInsideChatInput()) {
          // Pause bottom-snap while user is typing in [VAULT] search input (prevents Android soft-keyboard jump!)
          savedBottomGap = Math.max(0, newScrollH - newH - boundChatScrollNode.scrollTop);
        } else if (followBottomActive) {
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

  // Live Gemini 4 / Helium Reasoning-Effort Dropdown Bridge via non-leaking thin trampoline
  // Supports gemini-helium, gemini-4-neon/carbon/hydrogen, gemini-3* on Official Google OpenAI-Compatible Endpoint
  const myFetchDelegate = async function apocGemini4CompatFetch(origFetch, input, init) {
    if (disposed || !isApocCharacter(getStContext())) {
      return origFetch.call(this, input, init);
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
          isGeminiCompatModel(payload.model)
        ) {
          isGeminiCustom = true;
          const isAuditReq = isAuditorInFlight && (
            (activeAuditGenId && payload.generation_id === activeAuditGenId) ||
            isAuditMessageList(payload.messages)
          );
          const uiEffort = isAuditReq
            ? (activeAuditMode === 'deep' ? 'medium' : 'low')
            : (payload.reasoning_effort || getStContext()?.chatCompletionSettings?.reasoning_effort || 'medium');
          if (isAuditReq) {
            payload.max_tokens = Math.max(Number(payload.max_tokens) || 0, 16384);
          }
          const mappedEffort = mapStEffortToGemini4(uiEffort, payload.model);
          const rawInc = String(payload.custom_include_body || '').trim();
          let userIncludedKeys = new Set();
          if (rawInc.startsWith('{')) {
            try {
              const incObj = JSON.parse(rawInc);
              if (incObj && typeof incObj === 'object' && !Array.isArray(incObj)) {
                userIncludedKeys = new Set(Object.keys(incObj));
                const hasCustomThinking = Object.prototype.hasOwnProperty.call(incObj, 'thinking_config') ||
                  Object.prototype.hasOwnProperty.call(incObj, 'thinkingConfig') ||
                  (!isAuditReq && typeof incObj.reasoning_effort === 'string' && incObj.reasoning_effort.trim() && incObj.reasoning_effort !== 'auto');
                if (!hasCustomThinking) {
                  incObj.reasoning_effort = mappedEffort;
                }
                payload.custom_include_body = JSON.stringify(incObj);
              }
            } catch (_) {
              payload.custom_include_body = `reasoning_effort: ${mappedEffort}`;
            }
          } else {
            for (const mKey of rawInc.matchAll(/^\s*([A-Za-z0-9_]+)\s*:/gm)) {
              userIncludedKeys.add(mKey[1]);
            }
            const hasExplicitYamlThinking = !isAuditReq && (
              userIncludedKeys.has('thinking_config') ||
              userIncludedKeys.has('thinkingConfig') ||
              /^\s*reasoning_effort\s*:\s*(?!auto\b)[A-Za-z]+/m.test(rawInc)
            );
            if (!hasExplicitYamlThinking) {
              const prevInc = rawInc
                .split(/\r?\n/)
                .filter(l => l.trim() && !/^\s*reasoning_effort\s*:/.test(l));
              prevInc.push(`reasoning_effort: ${mappedEffort}`);
              payload.custom_include_body = prevInc.join('\n');
            }
          }
          const rawPostProc = payload.custom_prompt_post_processing;
          if (rawPostProc === undefined || rawPostProc === null || (isAuditReq && !rawPostProc)) {
            payload.custom_prompt_post_processing = 'semi';
          } else if (rawPostProc === '' && getStContext()?.chatCompletionSettings?.custom_prompt_post_processing === undefined) {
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
            if (!isAuditReq && userIncludedKeys.has(k)) continue;
            curEx.add(k);
            delete payload[k];
          }
          payload.custom_exclude_body = [...curEx].map(k => `- ${k}`).join('\n');
          init = Object.assign({}, init, { body: JSON.stringify(payload) });
        }
      }
    } catch (_) {}
    const resp = await origFetch.call(this, input, init);
    try {
      const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
      if (!resp.ok && isGeminiCustom && (resp.status === 401 || resp.status === 403) && /\/api\/backends\/chat-completions\/generate\b/.test(urlStr)) {
        const cloned = resp.clone();
        cloned.text().then(txt => {
          if (/API_KEY_INVALID|API key not valid|UNAUTHENTICATED|401|403/i.test(txt) && host.toastr?.warning) {
            host.toastr.warning('请点开顶部【插头图标 → Custom → API Key】，粘贴一次你的 Google AI Studio 密钥并点 Connect，即可启用 Gemini Helium / G4 思考档位直连！', '需在 Custom 填入一次 Google 密钥', { timeOut: 9000 });
          }
        }).catch(() => {});
      }
    } catch (_) {}
    return resp;
  };
  if (typeof host.fetch === 'function') {
    if (!host.__apocFetchTrampoline) {
      let baseHostFetch = host.fetch;
      while (baseHostFetch && baseHostFetch.__apocIsDisposed && typeof baseHostFetch.__apocOrigFetch === 'function') {
        baseHostFetch = baseHostFetch.__apocOrigFetch;
      }
      const origTrampolineFetch = baseHostFetch;
      const trampoline = function apocFetchTrampoline(input, init) {
        const del = host.__apocFetchDelegate;
        if (typeof del === 'function') {
          return del.call(this, origTrampolineFetch, input, init);
        }
        return origTrampolineFetch.call(this, input, init);
      };
      trampoline.__apocOrigFetch = origTrampolineFetch;
      trampoline.__apocIsTrampoline = true;
      host.__apocFetchTrampoline = trampoline;
      host.fetch = trampoline;
    }
    host.__apocFetchDelegate = myFetchDelegate;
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
    inputTimer = setHostTimeout(() => {
      if (!disposed) refreshActionCardHighlights();
    }, 220);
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
    if (host.__apocFetchDelegate === myFetchDelegate) {
      host.__apocFetchDelegate = null;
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
    engineRelease: '2.6.2-modular',
    layers: typeof host.Array === 'function' ? host.Array.from(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8']) : ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'],
    dispose,
    getDb: () => activeDb,
    rescan: () => syncDatabaseAndPrompt(true),
    audit: (mode = 'deep') => runAsyncAiLedgerAudit(mode),
    undoAudit: () => undoLastAuditPatch(),
    highlightStoryDom: (el) => highlightApocStoryDom(el, doc),
    getTavernHelper: () => getTavernHelperApi()
  };
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', dispose, { once: true });
    window.addEventListener('unload', dispose, { once: true });
  }
  syncApocBodyTheme(isApocCharacter(getStContext()));
  scheduleRender();
  return { dispose, isGeminiCompatModel, mapStEffortToGemini4, computeSteppedCutChatIdx, highlightApocStoryDom };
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
