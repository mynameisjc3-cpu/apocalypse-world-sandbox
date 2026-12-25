// META: {"id":"apoc-l3-entities","name":"【L3·实体模型层】人物人种语态、NSFW子档、军民建制与双层空间","enabled":true,"type":"script"}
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
    ANATOMY_SPLIT_RE,
    NSFW_PART_SCHEMA,
    assignEntityId,
    assignTaskId,
    findKeyByEntityId,
    cleanKey,
    canonicalNpcName,
    isUnchangedToken,
    sliceAtBoundary,
    isMinorNpc,
    normalizePowerTierValue,
    mergeField,
    extractModelSignature,
    charBagContainment,
    stripGenericTeamAffixes,
    hasDistinctTeamDesignator,
    isSameTeamEntity,
    normalizeZoneMatchSlug,
    isSameWipTopic,
    stripOwnedLandmarkSuffix,
    stripCompulsivePropTicsForL2,
    isSyntheticId,
    isSuperTechEquip,
    extractSuperTechTraits,
    CONJUNCTION_AND_RE
  } = deps;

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

  // Age & Gender Anti-Drift Lock (Honors explicit authorial gender corrections e.g. "修正：女" & multi-year campaign aging!)
  function mergeGenderAgeLocked(prevGA, nextGA, explicitGenderFix = false, maxAgeStep = 2) {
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
        const allowedStep = Math.max(2, Number(maxAgeStep) || 2);
        if (diff >= 0 && diff <= allowedStep) finalAge = `${nextM[2]}岁`;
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

  const EVENT_NOISE_IN_TRAIT_RE = /(?:被你|(?:向你|对你|为你)(?:汇报|请示|复命|移交|报备|求援|致谢|敬礼|引路|递交|讲解|说明|展示)|(?:今早|刚才|昨日|本轮|正|刚|已)(?:对你|向你|为你)|在.{1,6}面前(?:汇报|请示|拘束站立|低头汇报|宣誓)|正核对|核对|准备接管|统筹\d|计划\d|求援|中继|手台|电台|(?:赴|往|守|查|修|建|回)大坝|大坝(?:抢修|巡检|值守)|东岸|西岸|南岸|北岸|抵达|撤离|(?:负压|48h|48小时|14天|方舱|检疫|观察楼|入港|飞岛|正在|进入)隔离|隔离(?:检疫|观察|排查|期满|督造|税筹)|出舱|完工|入库|驾驶|率领|随行|留守|驻守|抢修|押运|清点|尚不知外情|今早|明早|昨晚)/;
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
    if (/(?:中校|少将|少校|上校|准将|大校|总参谋|参谋长|司令|国防|(?:军事|防务|武装|营区|战术|联防)(?:主官|总长|总监|副总监|部长|官|总顾问|部)|(?:防务|作战|战术)统筹|(?:远征|突击|侦察|护卫)[^，。；\n]{0,8}队长|陆战|特战|特种(?:突击|作战|飞行)|尖刀|空军|海军|联队|舰长|防卫营|民兵|连长|营长|团长|旅长|师长|护航|战术实训|安保主管|安保队长)/.test(roleHead)) {
      rhythmCues.push('军官口吻（庄重准确、礼节分明、不背冗长括号清单）');
    } else if (/法律|律所|法务|律师|司法|仲裁|法官|检察|宪章|核算|银行|执董|财政|财贸|金融|外交|新闻|传媒|(?<!防务|作战|战术)统筹|家族|掌舵|教授|学者|行政|政务|秘书|总长|部长|司长|署长|局长|总监|(?<!(?:工程|维保|重工|机械|农艺|海事|技术)总?)顾问|经纪|掮客/.test(roleHead)) {
      rhythmCues.push('专业精英口吻（端重清晰、主动破局解难、禁PPT黑话）');
    }
    if (/医|外科|护士|(?<![弹火炸毒农药])药(?!品仓|械仓)|护理|博士|实验室|病毒|BSL|理疗|瑜伽|中医/.test(roleHead) && !/仓储|物流|仓库/.test(roleHead)) {
      rhythmCues.push('学者/医护口吻（客观细致、沉静平和、温雅有边界）');
    }
    if (!rhythmCues.length && /重工|工程|电力|电网|机修|铁路|铁道|矿|木匠|铁匠|焊|施工|市政|渔|牧|农|水手|船长|机长|飞行员|雷达|改装|匠|主厨|裁缝|酿酒|警长|警务|仓储|物流|管事/.test(roleHead)) {
      rhythmCues.push('一线骨干口吻（聚焦物理工况与实操、朴实干脆）');
    }

    const isAdultFemale = /^女/.test(npc.genderAge || '') && !isMinorNpc(npc);
    const isIntimateEligible = isAdultFemale || Boolean(opts && opts.isEligiblePartner) || (!isMinorNpc(npc) && hasNsfwContent(npc.nsfw));
    const warmthCue = (rel >= 75 && isIntimateEligible)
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
      temperamentCue = (isIntimateEligible && rel >= 55)
        ? '语速轻缓温润、体贴周全，私下对亲近者流露自然柔和与含蓄真性情'
        : '语速轻缓平稳、礼数周全有原则，温和从容';
    } else if (/(?:精明|老辣|见机|阔绰|大班|圆融|通透)/.test(per)) {
      temperamentCue = '人情练达、措辞从容体面，善察局势替主角稳妥周旋';
    } else if (per) {
      temperamentCue = '公事踏实有主见，私下自然鲜活有烟火气';
    }

    let intimateCue = '';
    if (nsfwOpen && isIntimateEligible) {
      if (/(?:温婉|温柔|温润|温雅|害羞|慢热|恬静|日裔|日本|京都|东京)/.test(`${per} ${her}`) && !/(?:飒爽|泼辣|狂野)/.test(per)) {
        intimateCue = '私密语态：端庄礼数与情动微颤间的含蓄反差，轻声试探与细腻贴近，禁突兀套用粗野腔';
      } else if (/(?:清冷|克制|高冷|严谨|一丝不苟|强迫症|医|科研|博士|军官|中校|上校|特勤|安保)/.test(`${per} ${roleHead}`)) {
        intimateCue = '私密语态：维持理智分寸却在敏感处失守的克制喘息，贴耳低语，余韵细心体贴';
      } else if (/(?:飒爽|直爽|爽朗|统御|强势|御姐|冷幽默|律所|法务|司法|总长|执董|掌舵)/.test(`${per} ${roleHead}`)) {
        intimateCue = '私密语态：成熟坦率直视、带从容风趣或主动把控节奏，余韵慵懒笃定';
      } else if (/(?:明快|灵动|俏皮|活泼|爽利)/.test(per)) {
        intimateCue = '私密语态：神采灵动鲜活，自然耳语与娇嗔试探并存，余韵松弛亲昵';
      } else {
        intimateCue = '私密语态：严守自身年龄阅历与性格底色自然互动，拒绝千人一面模板腔';
      }
    }

    if (explicitVoice) {
      const cleanedVoice = stripCompulsivePropTicsForL2(explicitVoice)
        .replace(/大白话|糙劲|甩半句实话/g, '平实干练')
        .replace(/(?:极简|乒乓|平白|冷硬极简|平直)短句/g, '平实自然语感')
        .replace(/，?砍已知定语[^，；|｜]*/g, '')
        .trim();
      if (cleanedVoice.length >= 6) {
        // Lead with the character's bespoke voice while preserving non-redundant temperament & medical/scholarly nuance
        const hasCultureInVoice = /(?:日系|日本|东京|京都|港式|中式|华裔|欧美|美式|英式|英加|英裔|德系|北欧|东欧|俄|法裔|意式|欧陆|拉美|西式|南半球|苏格兰|加国|澳式|中东|阿拉伯|巴伐利亚|北美)/.test(cleanedVoice);
        const hasTempInVoice = /(?:幽默|风趣|打趣|豪爽|痛快|话少|清冷|护短|轻缓|慢热|老辣)/.test(cleanedVoice);
        const slimTemp = (!hasTempInVoice && temperamentCue) ? temperamentCue : '';
        const slimCulture = hasCultureInVoice ? '' : cultureCue;
        const preferredRhythm = rhythmCues.find(c => c.startsWith('学者/医护')) || rhythmCues[0] || '';
        const slimRhythm = preferredRhythm ? preferredRhythm.replace(/[（(][^）)]*[）)]/g, '').trim() : '';
        const slimWarmth = warmthCue ? '高好感私下温和熟稔' : '';
        return [cleanedVoice, slimTemp, slimCulture, slimRhythm, slimWarmth, intimateCue].filter(Boolean).join('；');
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
      : String(p.role || '').replace(/[（(]\s*未(?:确立|定)名分[^）)]*[）)]/g, '').trim();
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

    const maxAgeStep = Math.max(2, Math.floor((Number(db?.elapsedCalendarDays) || 0) / 365));
    db.npcs[name] = {
      id: prev.id || p.id || undefined,
      name,
      genderAge: mergeGenderAgeLocked(prev.genderAge, gaParsed.genderAge || p.genderAge, gaParsed.explicitGenderFix, maxAgeStep),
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
    const canKeepNsfw = !resolvedMinor && (
      typeof deps.isEligibleIntimatePartnerNpc === 'function'
        ? deps.isEligibleIntimatePartnerNpc(db.npcs[name], db, { includeUnavailable: true })
        : !/^男/.test(db.npcs[name].genderAge || '')
    );
    if (!canKeepNsfw) {
      db.npcs[name].nsfw = null;
      if (db.npcs[name].score) {
        db.npcs[name].score = String(db.npcs[name].score)
          .replace(/[（(]\s*未(?:确立|定)名分[^）)]*[）)]/g, '')
          .trim();
      }
      if (db.npcs[name].role) {
        db.npcs[name].role = String(db.npcs[name].role)
          .replace(/[（(]\s*未(?:确立|定)名分[^）)]*[）)]/g, '')
          .trim();
      }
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
      if (!isEquip && typeof hasDistinctTeamDesignator === 'function' && hasDistinctTeamDesignator(k, candidate)) continue;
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

    const extractTeamBasePrefix = (tName) => {
      const s = cleanKey(tName).replace(/^\d+人(?:编制)?/, '').replace(/^(?:常驻|直属|独立|驻)/, '');
      const m = s.match(/^([\u4e00-\u9fa5]{1,8}?(?:群岛|半岛|海岛|岛|母港|工业港|深水港|港区|港口|港|大坝|水坝|水电站|基地|要塞|地堡|庄园|农场|牧场|农庄|矿区|园区|厂区|机场|空港|城|镇|谷|湾))/) ||
        s.match(/^(主岛|本岛|主港|母港|大陆|北岸|南岸|东岸|西岸|内城|外城)/);
      return m ? m[1] : '';
    };

    const metaText = `${parenNotes} ${record.strength || ''} ${record.duty || ''} ${record.readiness || ''} ${record.state || ''}`;
    const reorgM = metaText.match(/(?:由)?原[「【]?([^，,；;)）\]改扩并升]{2,30}?)[」】]?(?:整体)?(?:合并升格|改组|改编|扩编|并入|升级|升格)/);
    if (reorgM) {
      const newBase = extractTeamBasePrefix(name);
      const oldRefs = cleanKey(reorgM[1]).split(/[与及和、+＋/／]/).map(s => s.trim()).filter(s => s.length >= 2);
      for (const oldRefRaw of oldRefs) {
        const oldStem = stripGenericTeamAffixes(oldRefRaw);
        if (oldStem.length < 3) continue;
        const refOwnBase = extractTeamBasePrefix(oldRefRaw);
        const refBase = refOwnBase || newBase;
        for (const oldK of Object.keys(mapObj)) {
          if (oldK === name) continue;
          const kStem = stripGenericTeamAffixes(oldK);
          if (!kStem) continue;
          const stemMatches = kStem === oldStem || (oldStem.length >= 4 && (kStem.includes(oldStem) || oldStem.includes(kStem)));
          if (!stemMatches) continue;
          const kBase = extractTeamBasePrefix(oldK);
          if (kBase && refBase && kBase !== refBase && !kBase.includes(refBase) && !refBase.includes(kBase)) continue;
          if (!refBase && kBase && kStem !== oldStem) continue;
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
    const redlineM = sNorm.match(/(?:工期)?(?:稳守|死守|锁定|锁|定于|预计|力争|拟于?)\s*(20\d{2}(?:年(?:春末夏初|秋冬季|冬春季|[春夏秋冬]季?|(?:上半|下半)年|[初底末]前?)|[.年/-]\d{1,2}(?:[~～至-]\d{1,2})?(?:[.月/-]\d{1,2}日?|月(?:[上中下]旬|[初底末前])*|[前底末]|(?=\s*(?:[前底末初]|全面|全数|全线)?(?:完工|竣工|交付|合龙|合拢|投产|投运|通车|通航|并网|封顶|落成|收官))))(?:[^，,。；;)）|｜\n]{0,14}?(?:全面竣工|全数收官|竣工|完工|封顶|落成|合龙|合拢|通车|通航|并网|交付|收官|投产|投运|合装|套壳集成|集成|驶抵[^，,。；;)）|｜\n]{0,6}|清场|签发|获批|过户|登岛|入库|红线))?)/);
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
      const recTopic = effectiveWipTopic(rec.siteName, rec.zoneName);
      if (rec.stage === 'wip' && areWipSitesCompatible(siteName, rec.siteName, zoneName) && (isSameWipTopic(rec.zoneName, zoneName) || isSameWipTopic(recTopic, zoneName))) {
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

  function mergeEquipSpecPreservingTraits(prevSpec, nextSpec, equipCtx = null) {
    const prev = String(prevSpec || '').trim();
    const next = String(nextSpec || '').trim();
    if (!next || isUnchangedToken(next)) return prev;
    if (/^(?:修正|重写)[：:]/.test(next)) return next.replace(/^(?:修正|重写)[：:]\s*/, '').trim();

    const model = String(equipCtx?.model || '');
    const cat = String(equipCtx?.category || '');
    const flagged = Boolean(equipCtx?.superTech);
    const isSt = typeof isSuperTechEquip === 'function' && (
      isSuperTechEquip({ model, category: cat, spec: prev, loadout: prev, superTech: flagged }) ||
      isSuperTechEquip({ model, category: cat, spec: next, loadout: next, superTech: flagged })
    );
    if (!isSt) return mergeField(prev, next);
    if (!prev) return next;
    if (next.includes(prev)) return next;
    if (prev.includes(next)) return prev;

    const liveIdx = prev.indexOf('｜近况：');
    const prevCore = (liveIdx >= 0 ? prev.slice(0, liveIdx) : prev).trim();
    const prevLive = (liveIdx >= 0 ? prev.slice(liveIdx + 4) : '').trim();
    if (prevCore.includes(next)) return prev;
    if (next.includes(prevCore)) return next;

    const pTr = typeof extractSuperTechTraits === 'function' ? extractSuperTechTraits({ model, spec: prevCore }) : {};
    const nTr = typeof extractSuperTechTraits === 'function' ? extractSuperTechTraits({ model, spec: next }) : {};
    const countDims = (tr) => [tr.energy, tr.material, tr.weather, tr.output].filter(Boolean).length;
    const pDimCnt = countDims(pTr);
    const nDimCnt = countDims(nTr);

    // 1. Full technical spec rephrase: next carries rich super-tech traits (>= 2 dims or covers all prev dims)
    const nextIsFullSpec = nDimCnt >= 2 || (nDimCnt >= pDimCnt && nDimCnt >= 1 && next.length >= Math.min(prevCore.length, 32));
    if (nextIsFullSpec) {
      const lost = [];
      if (pTr.energy && !nTr.energy) lost.push(pTr.energy);
      if (pTr.material && !nTr.material) lost.push(pTr.material);
      if (pTr.weather && !nTr.weather) lost.push(pTr.weather);
      const grafted = lost.length ? `${next}（原特性：${lost.join('·')}）` : next;
      return grafted.length <= 420 ? grafted : (typeof sliceAtBoundary === 'function' ? sliceAtBoundary(grafted, 416, 200) : grafted.slice(0, 416));
    }

    // 2. Permanent upgrade/retrofitting delta or adds a brand-new 4D trait dimension -> append into prevCore
    const addsNewDim = Boolean(
      (nTr.energy && !pTr.energy) ||
      (nTr.material && !pTr.material) ||
      (nTr.weather && !pTr.weather) ||
      (nTr.output && !pTr.output)
    );
    const isUpgradeClause = /^(?:新增|加装|升级|换装|补录|冬改|扩容|强化|增配|改装)/.test(next);
    if (addsNewDim || isUpgradeClause) {
      let mergedCore = `${prevCore}；${next}`;
      if (mergedCore.length > 400) {
        mergedCore = typeof sliceAtBoundary === 'function' ? sliceAtBoundary(mergedCore, 396, 180) : mergedCore.slice(0, 396);
      }
      return prevLive ? `${mergedCore}｜近况：${prevLive}` : mergedCore;
    }

    // 3. Short deployment / relocation / status update -> preserve prevCore intact, replace only trailing live slot!
    return `${prevCore}｜近况：${next}`;
  }

  function normDateCompactForSched(s) {
    return String(s || '')
      .replace(/(20\d{2})[.年/-]0?(\d{1,2})[.月/-]0?(\d{1,2})日?/g, '$1.$2.$3')
      .replace(/(\d{1,2})[.月/-]0?(\d{1,2})日/g, '$1.$2')
      .replace(/^预计/, '')
      .replace(/\s+/g, '');
  }

  function mergeTaskSchedulePreservingRange(prevSched, nextSched) {
    const prev = String(prevSched || '').trim();
    const next = String(nextSched || '').trim();
    if (!next || isUnchangedToken(next)) return prev;
    if (!prev) return next;
    const pNorm = normDateCompactForSched(prev);
    const nNorm = normDateCompactForSched(next);
    if (pNorm === nNorm) return prev.length >= next.length ? prev : next;
    // Refuse truncating a range or richer schedule to a single-point/season prefix sharing the same start anchor
    const prevIsRange = /(?:至|到|~|～|—)/.test(prev);
    const nextIsRange = /(?:至|到|~|～|—)/.test(next);
    const pAnchor = (pNorm.match(/^(20\d{2}\.\d{1,2}(?:\.\d{1,2})?|20\d{2}年[春夏秋冬])/) || [])[1] || '';
    const nAnchor = (nNorm.match(/^(20\d{2}\.\d{1,2}(?:\.\d{1,2})?|20\d{2}年[春夏秋冬])/) || [])[1] || '';
    if (prevIsRange && !nextIsRange && pAnchor && nAnchor && (pAnchor === nAnchor || pAnchor.startsWith(nAnchor) || nAnchor.startsWith(pAnchor))) {
      return prev;
    }
    if (pNorm.startsWith(nNorm) && prev.length > next.length) return prev;
    return next;
  }

  // =========================================================================
  // Table 9: Universal All-Domain Tasks, Projects & Expeditions (db.tasks / TASK)
  // =========================================================================
  function normalizeTaskCategory(rawCat, textBlob = '') {
    const c = String(rawCat || '').trim();
    const hay = `${c} ${textBlob || ''}`;
    const CIVIL_INFRA_OVERRIDE_RE = /(?:铁路|铁道|铁轨|路基|桥隧|检修站|铺轨|合轨|清轨|公路|大坝|船坞)/;
    const MIL_RND_GUARD_RE = /(?:装甲列车|机车[^\n]{0,8}(?:试制|研发|量产)|火炮|榴弹炮|战甲|无人机|反应堆|超算|疫苗|抗体|科研|研发|试制|量产|实验|攻关)/;
    if (/^(?:远征机动|远征|外派|探索|搜刮|测绘|侦察|车队|船队|巡航)/.test(c)) {
      if (CIVIL_INFRA_OVERRIDE_RE.test(textBlob) && !/(?:远征|车队|船队|巡查|巡航|护航|防务|战斗|清剿)/.test(textBlob) && !MIL_RND_GUARD_RE.test(textBlob)) return '基建工程';
      return '远征机动';
    }
    if (/^(?:基建工程|基建|工程|土木|铁道|铁路|电网|船坞|修筑|扩建)/.test(c)) return '基建工程';
    if (/^(?:军工科研|军工|科研|研发|试制|量产|制造|生防|医疗攻关)/.test(c)) {
      if (CIVIL_INFRA_OVERRIDE_RE.test(textBlob) && !MIL_RND_GUARD_RE.test(textBlob)) return '基建工程';
      return '军工科研';
    }
    if (/^(?:外交商贸|外交|商贸|贸易|易货|采购|交割|金融|续约)/.test(c)) return '外交商贸';
    if (/^(?:内政整训|内政|整训|练兵|扩编|招募|民生|农业|行政|排期)/.test(c)) return '内政整训';
    if (CIVIL_INFRA_OVERRIDE_RE.test(hay) && !/(?:远征|车队|船队|巡查)/.test(hay) && !MIL_RND_GUARD_RE.test(hay)) return '基建工程';
    if (/(?:远征|跨陆|大环线|前出|搜刮|侦察|测绘|巡航|护航|车队|探索)/.test(hay)) return '远征机动';
    if (/(?:铁轨|铁道|铁路|铺轨|合轨|清轨|走廊|电网|大坝|船坞|砖窑|防波堤|机库|营房|跑道|基建|施工|建造|改造工程)/.test(hay)) return '基建工程';
    if (/(?:试制|量产|研发|疫苗|抗体|机车|火炮|榴弹炮|战甲|反应堆|超算|攻关|实验)/.test(hay)) return '军工科研';
    if (/(?:外交|会晤|公海|易货|续约|通商|交易所|采购|尾款|过户|银团|询价)/.test(hay)) return '外交商贸';
    return '内政整训';
  }

  function hasIncompleteTaskSubClause(rawStr) {
    const str = String(rawStr || '');
    if (!str) return false;
    if (/(?<!\d)[1-9]?\d(?:\.\d+)?\s*%/.test(str)) return true;
    const clauses = str.split(/[；;｜|]+/);
    if (clauses.length > 1) {
      return clauses.some(c => !/100%|已到岗|已完成|已结项|已竣工/.test(c) && /(?:在途|推进中|进行中|施工中|铺设中|待决|待拍板|候拍板|尚未)/.test(c));
    }
    return false;
  }

  function extractTaskPct(rawStr) {
    const str = String(rawStr || '');
    const allPcts = [...str.matchAll(/(?<!\d)(100|[1-9]?\d)(?:\.\d+)?\s*%/g)].map(m => Math.min(100, Math.max(0, Math.round(Number(m[1])))));
    if (!allPcts.length) return null;
    // O3: If a multi-clause progress has both 100% and a <100% in-flight sub-clause (e.g. "警消已到岗(100%)；春播专列在途(40%)"), return the incomplete sub-clause pct!
    const sub100 = allPcts.filter(p => p < 100);
    if (sub100.length > 0 && hasIncompleteTaskSubClause(str)) {
      return sub100[0];
    }
    return allPcts[0];
  }

  const PENDING_TASK_STATUS_RE = /(?:待决|请示|仍候拍板|候拍板|待拍板|待定夺|待定调|待裁决|待定|待批|待复|待议|急待回复|待回复|(?:仍候|静候|等候|留待)[^，。；;\n]{0,12}(?:定调|拍板|定夺|回复|批复|批示|裁定|指令)|遇阻待命|挂起待命|等待指令)/;
  const PENDING_AGENDA_RE = /(?:待决|请示|仍候拍板|候拍板|待敲定|待定夺|待定调|待拍板|待裁决|待定|待批|待复|待议|待返岛|待核定|待拨付|待配发|急待回复|待回复|(?:仍候|静候|等候|留待)[^，。；;\n]{0,12}(?:定调|拍板|定夺|回复|批复|批示|裁定|指令)|探询|正式询价|加密询价|发来[^，。；;\n]{0,12}询价)/;
  const RETURN_LEG_RE = /(?:返航|归途|回撤|北返|西返|东返|南返|返程|回拢|凯旋归建|启程归建)/;

  function normalizeTaskStatus(rawStatus, pct = null, detailBlob = '') {
    const s = String(rawStatus || '').trim();
    const hay = `${s} ${detailBlob || ''}`;
    const hasSubIncomplete = hasIncompleteTaskSubClause(detailBlob || s);
    if (!hasSubIncomplete && (/(?:^已完成$|^已结项$|^已竣工$|^已贯通$|全线贯通交付|圆满收官归建|100%竣工交付|已归建结项|100%·已结项)/.test(s) || pct === 100)) {
      return '已完成';
    }
    if (PENDING_TASK_STATUS_RE.test(hay)) return '待决请示';
    if (RETURN_LEG_RE.test(hay)) return '返航推进';
    return '进行中';
  }

  function normalizeTaskMatchSlug(title) {
    return cleanKey(title || '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/(?:任务|工程|计划|专项|行动|排期|事项|推进|跟踪|追踪)+$/g, '')
      .replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '')
      .toLowerCase();
  }

  function normalizeTaskCoreSlug(title) {
    return normalizeTaskMatchSlug(title)
      .replace(/(?:跨陆|全地形|远征|特遣|先遣|重装|联合|区域|联邦|体系|建设|扩建|改建|新建|筹建|建校|规划|工程|计划|项目|专项|任务|行动|排期|事项|全境|推进|工作|方案|统筹|整体|综合|与|及|和|的)/g, '');
  }

  function calcTextBigramOverlap(a, b) {
    const na = String(a || '').replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '').toLowerCase();
    const nb = String(b || '').replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '').toLowerCase();
    if (na.length < 4 || nb.length < 4) return 0;
    const setA = new Set();
    for (let i = 0; i < na.length - 1; i++) setA.add(na.slice(i, i + 2));
    const setB = new Set();
    for (let i = 0; i < nb.length - 1; i++) setB.add(nb.slice(i, i + 2));
    let hit = 0;
    for (const g of setA) if (setB.has(g)) hit++;
    return hit / Math.max(1, Math.min(setA.size, setB.size));
  }

  const GENERIC_WIP_SITE_RE = /^(?:进行中工程与行动队列|当前落脚空间|全境|全联邦|多地|跨区)$/;
  const GENERIC_WIP_ZONE_RE = /^(?:全境推进|全境建校|全境铺开|全线推进|持续推进|推进中|总体推进|整体推进|主工程|总工程)$/;
  const PROJECT_LIKE_SITE_RE = /(?:规划|计划|工程|建设|扩建|建校|通航|专项|行动|队列|体系|改造|研发|试制|远征|车队)/;

  function areTaskTitlesEquivalent(titleA, titleB) {
    if (!titleA || !titleB) return false;
    if (typeof hasDistinctTeamDesignator === 'function' && hasDistinctTeamDesignator(titleA, titleB)) return false;

    const partsA = String(titleA).split(/\s*·\s*/).map(s => s.trim()).filter(Boolean);
    const partsB = String(titleB).split(/\s*·\s*/).map(s => s.trim()).filter(Boolean);
    if (partsA.length >= 2 && partsB.length >= 2) {
      const siteSlugA = normalizeTaskMatchSlug(partsA[0]);
      const siteSlugB = normalizeTaskMatchSlug(partsB[0]);
      const zoneA = partsA.slice(1).join('·');
      const zoneB = partsB.slice(1).join('·');
      if (siteSlugA && siteSlugA === siteSlugB && !GENERIC_WIP_ZONE_RE.test(zoneA) && !GENERIC_WIP_ZONE_RE.test(zoneB)) {
        const zCoreA = normalizeTaskCoreSlug(zoneA);
        const zCoreB = normalizeTaskCoreSlug(zoneB);
        if (!zCoreA || !zCoreB) return false;
        if (zCoreA === zCoreB) return true;
        if (Math.min(zCoreA.length, zCoreB.length) >= 4 && (zCoreA.includes(zCoreB) || zCoreB.includes(zCoreA))) return true;
        return Math.min(zCoreA.length, zCoreB.length) >= 5 && calcTextBigramOverlap(zCoreA, zCoreB) >= 0.65;
      }
    }

    const slugA = normalizeTaskMatchSlug(titleA);
    const slugB = normalizeTaskMatchSlug(titleB);
    if (!slugA || !slugB) return false;
    if (slugA === slugB) return true;
    if (Math.min(slugA.length, slugB.length) >= 5 && (slugA.includes(slugB) || slugB.includes(slugA))) return true;

    const coreA = normalizeTaskCoreSlug(titleA);
    const coreB = normalizeTaskCoreSlug(titleB);
    if (coreA.length >= 3 && coreB.length >= 3) {
      if (coreA === coreB) return true;
      const minCore = Math.min(coreA.length, coreB.length);
      const maxCore = Math.max(coreA.length, coreB.length);
      if (minCore >= 4 && (minCore >= 6 || maxCore / minCore <= 1.8) && (coreA.includes(coreB) || coreB.includes(coreA))) {
        return true;
      }
      if (minCore >= 6 && calcTextBigramOverlap(coreA, coreB) >= 0.65) {
        return true;
      }
    }
    return false;
  }

  function findExistingTaskKey(db, candidateTitle, explicitId = '') {
    if (!db || !db.tasks) return '';
    if (explicitId && typeof findKeyByEntityId === 'function') {
      const hitById = findKeyByEntityId(db.tasks, explicitId);
      if (hitById) return hitById;
    }
    if (db.tasks[candidateTitle]) return candidateTitle;
    const cSlug = normalizeTaskMatchSlug(candidateTitle);
    if (!cSlug || cSlug.length < 3) return '';
    for (const k of Object.keys(db.tasks)) {
      if (areTaskTitlesEquivalent(k, candidateTitle)) return k;
    }
    return '';
  }

  function upsertTaskRecord(db, titleRaw, fields = {}, floor = 0) {
    if (!db) return null;
    if (!db.tasks || typeof db.tasks !== 'object') db.tasks = {};
    const cleanTitle = cleanKey(titleRaw || fields.title || '');
    const incomingTaskId = /^TK\d+$/i.test(String(fields.id || '').trim()) ? String(fields.id).trim().toUpperCase() : '';
    const existK = findExistingTaskKey(db, cleanTitle, incomingTaskId);
    const key = existK || cleanTitle;
    if (!key || key.length < 2) return null;

    const prev = (existK && db.tasks[existK]) ? db.tasks[existK] : {};
    if (existK && existK !== key) delete db.tasks[existK];

    const progRaw = isUnchangedToken(fields.progress) ? (prev.progress || '') : String(fields.progress || '').trim();
    const detailStr = mergeField(prev.detail, fields.detail);
    const schedStr = mergeTaskSchedulePreservingRange(prev.schedule, fields.schedule);
    const ownerStr = mergeField(prev.owner, fields.owner);
    const parsedPct = extractTaskPct(progRaw) ?? extractTaskPct(detailStr) ?? (prev.pct ?? null);
    const statusStr = normalizeTaskStatus(progRaw || fields.status || prev.status || '', parsedPct, `${progRaw} ${detailStr}`);
    const catStr = normalizeTaskCategory(isUnchangedToken(fields.category) ? (prev.category || '') : fields.category, `${key} ${ownerStr} ${detailStr}`);
    const curDate = fields.updatedDate || db._lastFloorDate || db.currentDate || prev.updatedDate || '';

    db.tasks[key] = {
      id: prev.id || incomingTaskId || undefined,
      title: key,
      category: catStr,
      owner: ownerStr,
      progress: progRaw || (parsedPct !== null ? `${parsedPct}%` : (prev.progress || '持续推进')),
      pct: statusStr === '已完成' ? 100 : parsedPct,
      status: statusStr,
      schedule: schedStr,
      detail: detailStr,
      startDate: prev.startDate || curDate,
      updatedFloor: floor || prev.updatedFloor || 0,
      updatedDate: curDate,
      completedDate: statusStr === '已完成' ? (prev.completedDate || curDate) : ''
    };
    if (typeof assignTaskId === 'function') assignTaskId(db, db.tasks[key]);
    return db.tasks[key];
  }

  function completeTaskRecord(db, targetIdOrTitle, summary = '', floor = 0) {
    if (!db || !db.tasks) return null;
    const tok = (typeof deps.parseEntityIdToken === 'function') ? deps.parseEntityIdToken(targetIdOrTitle) : { id: '', cleanText: cleanKey(targetIdOrTitle) };
    const existK = findExistingTaskKey(db, tok.cleanText || cleanKey(targetIdOrTitle), tok.id);
    if (!existK || !db.tasks[existK]) return null;
    const rec = db.tasks[existK];
    const curDate = db._lastFloorDate || db.currentDate || rec.updatedDate || '';
    rec.status = '已完成';
    rec.pct = 100;
    rec.progress = '100%·已结项';
    if (summary && !isUnchangedToken(summary)) rec.detail = summary;
    rec.updatedFloor = floor || rec.updatedFloor || 0;
    rec.updatedDate = curDate;
    rec.completedDate = curDate;
    return rec;
  }

  function collectUnifiedTasks(db) {
    if (!db) return { active: [], completed: [], all: [] };
    const active = [];
    const completed = [];

    const hasMatchingActive = (candTitle, opts = {}) => {
      const mode = opts.mode || 'title';
      const allowDetailMatch = Boolean(opts.allowDetailMatch);
      const candNorm = normalizeTaskMatchSlug(candTitle);
      let bestDetailItem = null;
      let bestDetailScore = 0;

      for (const item of active) {
        if (typeof hasDistinctTeamDesignator === 'function' && hasDistinctTeamDesignator(item.title, candTitle)) continue;
        if (areTaskTitlesEquivalent(item.title, candTitle)) return item;

        if (mode === 'agenda') {
          // Universal short-alias check: e.g. core("某代号跨陆全地形远征车队") = "某代号车队" contained inside agenda sentence
          const itemCore = normalizeTaskCoreSlug(item.title);
          if (itemCore.length >= 4 && !/^(?:进行中|全境|联邦|核心|重点|综合|主要|首批|常规)/.test(itemCore) && candNorm.includes(itemCore)) {
            return item;
          }
          if (allowDetailMatch) {
            const itemFull = `${item.title || ''} ${item.schedule || ''} ${item.detail || ''} ${item._aliasBlobs || ''}`;
            const ov = calcTextBigramOverlap(candTitle, itemFull);
            if (ov >= 0.48 && ov > bestDetailScore) {
              bestDetailScore = ov;
              bestDetailItem = item;
            } else {
              // Secondary matcher: quoted vehicle/vessel/project callsign + shared date or destination token
              const qCallsigns = [...String(candTitle || '').matchAll(/[「『]([^」』]{3,16})[」』]/g)].map(m => m[1]);
              if (qCallsigns.length && qCallsigns.some(cs => itemFull.includes(cs))) {
                const candDates = [...String(candTitle || '').matchAll(/\d{1,2}月\d{1,2}日/g)].map(m => m[0]);
                const sharedDate = candDates.some(dt => itemFull.includes(dt));
                if ((sharedDate || ov >= 0.25) && bestDetailScore < 0.49) {
                  bestDetailScore = 0.49;
                  bestDetailItem = item;
                }
              }
            }
          }
        }
      }
      return bestDetailItem;
    };

    // 1. Explicit db.tasks records
    for (const t of Object.values(db.tasks || {})) {
      if (!t || !t.title) continue;
      const normalizedStatus = normalizeTaskStatus(t.status || t.progress || '', t.pct ?? null, `${t.progress || ''} ${t.detail || ''}`);
      const cleanProg = (normalizedStatus === '已完成' && PENDING_TASK_STATUS_RE.test(t.progress || ''))
        ? '100%·已结项'
        : (t.progress || (t.pct !== null && t.pct !== undefined ? `${t.pct}%` : '进行中'));
      const item = {
        id: t.id || '',
        source: 'task',
        title: t.title,
        category: t.category || normalizeTaskCategory('', `${t.title} ${t.detail || ''}`),
        owner: t.owner || '',
        progress: cleanProg,
        pct: t.pct ?? null,
        status: normalizedStatus,
        schedule: t.schedule || '',
        detail: t.detail || '',
        startDate: t.startDate || t.updatedDate || '',
        updatedFloor: t.updatedFloor || 0,
        updatedDate: t.updatedDate || '',
        completedDate: t.completedDate || '',
        _aliasBlobs: ''
      };
      if (item.status === '已完成') completed.push(item);
      else active.push(item);
    }

    // 2. Live mirror of active db.sites (stage === 'wip') — rail lines, construction, passport/recruitment queues
    for (const s of Object.values(db.sites || {})) {
      if (!s || s.stage !== 'wip') continue;
      const cleanSn = cleanKey(s.siteName || '');
      const cleanZn = cleanKey(s.zoneName || '');
      const hasValidSite = Boolean(cleanSn && !GENERIC_WIP_SITE_RE.test(cleanSn));
      const sameSnZn = hasValidSite && Boolean(cleanZn) && normalizeTaskMatchSlug(cleanSn) === normalizeTaskMatchSlug(cleanZn);
      const isGenericZone = Boolean(cleanZn && GENERIC_WIP_ZONE_RE.test(cleanZn));
      const fullTitle = !hasValidSite
        ? (cleanZn || cleanSn || '')
        : (!cleanZn || sameSnZn || isGenericZone ? cleanSn : `${cleanSn} · ${cleanZn}`);
      if (!fullTitle) continue;
      const cleanDetail = String(s.detail || '')
        .replace(/^\s*\d+(?:\.\d+)?%\s*[｜|·]\s*/, '')
        .trim();
      const dup = hasMatchingActive(fullTitle, { mode: 'title' });
      if (dup) {
        if (dup.detail) dup._aliasBlobs = `${dup._aliasBlobs || ''} ${dup.detail}`.trim();
        if (cleanDetail) dup._aliasBlobs = `${dup._aliasBlobs || ''} ${cleanDetail}`.trim();
        const sFloor = s.updatedFloor || 0;
        const dFloor = dup.updatedFloor || 0;
        // Explicit db.tasks is authoritative on the same floor; only refresh it if site_wip is strictly newer
        const shouldRefresh = dup.source === 'task' ? (sFloor > dFloor) : (sFloor >= dFloor);
        if (shouldRefresh) {
          if (s.pct !== null && s.pct !== undefined) { dup.pct = s.pct; dup.progress = `${s.pct}%`; }
          if (s.targetWindow) dup.schedule = mergeTaskSchedulePreservingRange(dup.schedule, s.targetWindow);
          if (cleanDetail) dup.detail = cleanDetail;
          dup.updatedFloor = Math.max(dFloor, sFloor);
          dup.updatedDate = s.updatedDate || dup.updatedDate;
        }
        continue;
      }
      const ownerVal = (hasValidSite && !PROJECT_LIKE_SITE_RE.test(cleanSn)) ? cleanSn : '';
      active.push({
        id: (typeof isSyntheticId === 'function' && isSyntheticId(s)) ? '' : (s.id || ''),
        source: 'site_wip',
        title: fullTitle,
        category: normalizeTaskCategory('', `${fullTitle} ${s.detail || ''}`),
        owner: ownerVal,
        progress: (s.pct !== null && s.pct !== undefined) ? `${s.pct}%` : '推进中',
        pct: s.pct ?? null,
        status: normalizeTaskStatus('', s.pct ?? null, cleanDetail || s.detail || ''),
        schedule: s.targetWindow || '',
        detail: cleanDetail || s.detail || '',
        startDate: s.updatedDate || '',
        updatedFloor: s.updatedFloor || 0,
        updatedDate: s.updatedDate || '',
        completedDate: '',
        _aliasBlobs: ''
      });
    }

    // 3. Active off-base expeditionary / scouting detachments in teams_mil & teams_civ (seamless backfill for existing saves)
    const EXPEDITION_UNIT_RE = /(?:(?:远征|跨陆|大环线|先遣|勘探|测绘|特遣|外派|搜刮).*(?:车队|支队|分队|小队|队|组|专班|船队|舰队)|特遣队|先遣队|先遣组)/;
    const ACTIVE_FIELD_STATE_RE = /(?:推进|南进|北进|东进|西进|环线|在途|摸排|测绘|前出|巡航|收拢态|远征|候命|驻留|接洽|待命)/;
    const AT_HOME_IDLE_RE = /(?:归建完毕|主岛休整|封闭车库待命|满编待命|常态驻岛|大本营待命|主基地待命|港区待命|营区待命)/;
    const allExpeditionTeams = [
      ...Object.values(db.teams_mil || {}).map(tm => ({ rec: tm, isMil: true })),
      ...Object.values(db.teams_civ || {}).map(tc => ({ rec: tc, isMil: false }))
    ];
    for (const { rec: tm, isMil } of allExpeditionTeams) {
      if (!tm || !tm.name || !EXPEDITION_UNIT_RE.test(tm.name)) continue;
      const locVal = isMil ? (tm.deployment || '') : (tm.location || '');
      const stVal = isMil ? (tm.readiness || '') : (tm.state || '');
      const ownerVal = isMil ? (tm.commander || '') : (tm.leader || '');
      const stateBlob = `${locVal} ${stVal}`;
      if (!ACTIVE_FIELD_STATE_RE.test(stateBlob) || AT_HOME_IDLE_RE.test(stateBlob)) continue;
      if (hasMatchingActive(tm.name, { mode: 'title' })) continue;
      const pct = extractTaskPct(stateBlob);
      active.push({
        id: tm.id || '',
        source: 'team_exp',
        title: tm.name,
        category: '远征机动',
        owner: ownerVal,
        progress: (stVal && stVal.length <= 26) ? stVal : '外派推进中',
        pct,
        status: normalizeTaskStatus(stVal, pct, stateBlob),
        schedule: '',
        detail: [locVal ? `当前位置：${locVal}` : '', stVal ? `态势：${stVal}` : ''].filter(Boolean).join(' ｜ '),
        startDate: tm.updatedDate || '',
        updatedFloor: tm.updatedFloor || 0,
        updatedDate: tm.updatedDate || '',
        completedDate: '',
        _aliasBlobs: ''
      });
    }

    // 4. Latest apoc-news "活跃事务/排期" pending items (enriches matching active tasks' schedule, or surfaces standalone diplomatic/allocation agendas)
    if (db._latestNewsAgenda) {
      const clauses = String(db._latestNewsAgenda)
        .split(/[；;]+/)
        .map(s => s.replace(/^(?:[①-⑩][.、\s]*|[（(]\d{1,2}[）)]\s*|\d{1,2}(?:[、)）]\s*|\.(?!\d)\s*)|\s+)+/, '').replace(/[。；;！!\s]+$/, '').trim())
        .filter(s => s.length >= 6 && !/^(?:无|暂无|本轮无)/.test(s));
      for (const cl of clauses) {
        const isPendingDecision = PENDING_AGENDA_RE.test(cl);
        // Never absorb a pending-decision agenda item loosely via detail overlap; only match by title/core alias
        const matched = hasMatchingActive(cl, { mode: 'agenda', allowDetailMatch: !isPendingDecision });
        if (matched) {
          if (!matched.schedule) matched.schedule = cl.length <= 54 ? cl : ((typeof sliceAtBoundary === 'function' ? sliceAtBoundary(cl, 52, 24) : cl.slice(0, 52)) + '…');
          if (isPendingDecision && matched.status !== '待决请示') {
            matched.status = '待决请示';
            if (!matched.detail || !matched.detail.includes(cl.slice(0, 10))) {
              matched.detail = matched.detail ? `${matched.detail} ｜ 待决：${cl}` : cl;
            }
          }
          continue;
        }
        const shortTitle = cl.length <= 36 ? cl : ((typeof sliceAtBoundary === 'function' ? sliceAtBoundary(cl, 34, 18) : cl.slice(0, 34)) + '…');
        active.push({
          id: '',
          source: 'agenda',
          title: shortTitle,
          category: normalizeTaskCategory('', cl),
          owner: '',
          progress: isPendingDecision ? '待决请示' : '排期推进',
          pct: extractTaskPct(cl),
          status: isPendingDecision ? '待决请示' : '进行中',
          schedule: '',
          detail: cl !== shortTitle ? cl : '',
          startDate: db.currentDate || '',
          updatedFloor: db.lastFloor || 0,
          updatedDate: db.currentDate || '',
          completedDate: '',
          _aliasBlobs: ''
        });
      }
    }

    // Strip internal dedup helper property before returning
    for (const item of active) delete item._aliasBlobs;
    for (const item of completed) delete item._aliasBlobs;

    // Sort active: 待决请示 first -> explicit/WIP/expedition over agenda -> most recently updated
    const statusRank = (st) => (st === '待决请示' ? 0 : (st === '返航推进' ? 1 : 2));
    const sourceRank = (src) => (src === 'agenda' ? 1 : 0);
    active.sort((a, b) =>
      (statusRank(a.status) - statusRank(b.status)) ||
      (sourceRank(a.source) - sourceRank(b.source)) ||
      ((b.updatedFloor || 0) - (a.updatedFloor || 0))
    );
    completed.sort((a, b) => (b.updatedFloor || 0) - (a.updatedFloor || 0));

    return { active, completed, all: [...active, ...completed] };
  }

  return {
    parseGenderAgeAndHeritage,
    mergeGenderAgeLocked,
    inferHeritageFromFields,
    inferFallbackHeritageByName,
    EVENT_NOISE_IN_TRAIT_RE,
    VOICE_DESC_IN_TRAIT_RE,
    JOB_SKILL_NOISE_IN_TRAIT_RE,
    CORE_TRAIT_STEMS,
    GENERIC_FILLER_TRAIT_RE,
    hasSharedFourCharPhrase,
    mergePersonalityClean,
    parsePersonalityVoiceAndNote,
    extractRelationNum,
    buildNpcSpeechGuide,
    composeLegacyTraitDisplay,
    createEmptyNsfw,
    hasNsfwContent,
    ingestFreeformAnatomy,
    mergeNsfwTraitsClean,
    formatNsfwStageDisplay,
    mergeNsfwSubVault,
    splitAnatomyFromLook,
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
    stripUnsolicitedOpsecClause,
    upsertNodeRecord,
    classifyNodePriority,
    extractWipMeta,
    isValidOwnedPhysicalSiteName,
    registerOwnedSiteName,
    trackBundledMainHouse,
    isNonPhysicalSiteBucket,
    areWipSitesCompatible,
    upsertSiteRecord,
    sanitizeAiCoreRecord,
    extractCustomAiFromBuiltHardware,
    mergeEquipSpecPreservingTraits,
    mergeTaskSchedulePreservingRange,
    normalizeTaskCategory,
    extractTaskPct,
    normalizeTaskStatus,
    normalizeTaskMatchSlug,
    normalizeTaskCoreSlug,
    areTaskTitlesEquivalent,
    findExistingTaskKey,
    upsertTaskRecord,
    completeTaskRecord,
    collectUnifiedTasks
  };
  }

  if (isNode) {
    const deps = Object.assign({}, require('./L1_core'), require('./L2_radar'));
    module.exports = factory(deps, globalThis);
  } else {
    const regToken = reg.define('L3', ['L1', 'L2'], factory, localWin);
    if (localWin && typeof localWin.addEventListener === 'function') {
      const onUnload = () => reg.undefine('L3', regToken);
      localWin.addEventListener('pagehide', onUnload, { once: true });
      localWin.addEventListener('unload', onUnload, { once: true });
    }
  }
})();
