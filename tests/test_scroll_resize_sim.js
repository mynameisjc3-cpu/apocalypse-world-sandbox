const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function runSim(rossRegistersAfterEngine) {
  const resizeCallbacks = [];
  const scrollListeners = [];
  const eventMap = {};
  const taListeners = {};
  const chatListeners = {};

  const chatEl = {
    clientWidth: 760,
    clientHeight: 900,
    offsetHeight: 902, // 2px border / fractional DPR difference on Fold 8!
    scrollHeight: 100000,
    _scrollTop: 99100, // exact bottom: 100000 - 900 = 99100 (note: 100000 - 99100 - 902 = -2 -> abs = 2 > 1 threshold!)
    get scrollTop() { return this._scrollTop; },
    set scrollTop(v) {
      const max = Math.max(0, this.scrollHeight - this.clientHeight);
      this._scrollTop = Math.max(0, Math.min(max, v));
    },
    addEventListener(ev, fn) {
      (chatListeners[ev] = chatListeners[ev] || []).push(fn);
      if (ev === 'scroll') scrollListeners.push(fn);
    },
    removeEventListener() {},
    querySelectorAll() { return []; }
  };

  const sendTa = {
    value: '',
    addEventListener(ev, fn) { (taListeners[ev] = taListeners[ev] || []).push(fn); },
    removeEventListener() {},
    dispatchEvent(ev) { (taListeners[ev.type] || []).forEach(fn => fn(ev)); }
  };

  // SillyTavern 1.19.1 scrollLock handler
  let stScrollLock = false;
  scrollListeners.push(() => {
    const atBottom = Math.abs(chatEl.scrollHeight - chatEl.clientHeight - chatEl.scrollTop) < 5;
    if (stScrollLock && atBottom) stScrollLock = false;
    if (!stScrollLock && !atBottom) stScrollLock = true;
  });

  // SillyTavern 1.19.1 RossAscends-mods.js chatBlockResizeObserver (exact lines 866-883)
  function registerRossObserver() {
    let lastHeight = chatEl.offsetHeight;
    resizeCallbacks.push(() => {
      const threshold = 1;
      const newHeight = chatEl.offsetHeight;
      const deltaHeight = newHeight - lastHeight;
      const isScrollAtBottom = Math.abs(chatEl.scrollHeight - chatEl.scrollTop - newHeight) <= threshold;
      if (!isScrollAtBottom && Math.abs(deltaHeight) > threshold) {
        chatEl.scrollTop -= deltaHeight;
      }
      lastHeight = newHeight;
    });
  }

  if (!rossRegistersAfterEngine) registerRossObserver();

  const microtasks = [];
  const rafs = [];
  const docListeners = {};
  let mockLatestAiMes = null;
  let mockLatestMesText = null;
  const hostWin = {
    getSelection: () => 'lingering stale selection elsewhere on page!',
    document: {
      addEventListener(ev, fn) { (docListeners[ev] = docListeners[ev] || []).push(fn); },
      removeEventListener() {},
      getElementById(id) { return id === 'chat' ? chatEl : null; },
      querySelector(sel) { return sel === '#send_textarea' ? sendTa : null; },
      querySelectorAll(sel) {
        if (sel.includes('#chat .mes:not([is_user="true"])') && !sel.includes('.mes_text') && !sel.includes('.apoc-act') && mockLatestAiMes) return [mockLatestAiMes];
        if (sel.includes('.mes_text') && mockLatestMesText) return [mockLatestMesText];
        return [];
      },
      createElement() { return { querySelectorAll: () => [] }; }
    },
    ResizeObserver: class {
      constructor(cb) { this.cb = cb; }
      observe() { resizeCallbacks.push(this.cb); }
      disconnect() {
        const idx = resizeCallbacks.indexOf(this.cb);
        if (idx >= 0) resizeCallbacks.splice(idx, 1);
      }
    },
    Event: class { constructor(t) { this.type = t; } },
    setTimeout: () => 1,
    clearTimeout: () => {},
    requestAnimationFrame: (fn) => { rafs.push(fn); return rafs.length; },
    cancelAnimationFrame: () => {},
    addEventListener: () => {},
    SillyTavern: {
      getContext() {
        return {
          characterId: 0,
          characters: [{ name: '末日大世界' }],
          chatId: 'sim',
          chat: [{ is_user: false, mes: 'opener' }],
          chatMetadata: {},
          setExtensionPrompt() {},
          eventTypes: {
            GENERATION_STARTED: 'generation_started',
            MESSAGE_SENT: 'message_sent',
            USER_MESSAGE_RENDERED: 'user_message_rendered',
            STREAM_TOKEN_RECEIVED: 'stream_token_received',
            GENERATION_ENDED: 'generation_ended',
            APP_READY: 'app_ready'
          },
          eventSource: {
            on(ev, fn) { (eventMap[ev] = eventMap[ev] || []).push(fn); },
            removeListener() {}
          }
        };
      }
    }
  };
  hostWin.parent = hostWin;

  const modDir = path.join(__dirname, '..', 'src', 'modules');
  const manifest = JSON.parse(fs.readFileSync(path.join(modDir, 'manifest.json'), 'utf8'));
  const sandbox = {
    window: hostWin,
    globalThis: hostWin,
    queueMicrotask: (fn) => microtasks.push(fn),
    console
  };
  for (const mod of manifest) {
    const code = fs.readFileSync(path.join(modDir, mod.file), 'utf8');
    vm.runInNewContext(code, sandbox, { filename: mod.file });
  }

  if (rossRegistersAfterEngine) registerRossObserver();

  function resizeChatBox(newClientH) {
    chatEl.clientHeight = newClientH;
    chatEl.offsetHeight = newClientH + 2;
    // Browser layout clamps scrollTop first:
    chatEl.scrollTop = chatEl.scrollTop;
    // Deliver all ResizeObservers:
    for (const cb of [...resizeCallbacks]) cb([{ target: chatEl }]);
    // Drain microtasks before paint:
    while (microtasks.length) microtasks.shift()();
    // Next frame dispatches scroll events:
    for (const fn of scrollListeners) fn();
  }

  // TEST 1: At bottom -> focus -> keyboard opens (900 -> 400 in 5 steps) -> Pinyin wrap (400 -> 340) -> Pinyin commit (340 -> 400) -> keyboard closes (400 -> 900 in 5 steps)
  (taListeners.focusin || []).forEach(fn => fn());
  for (const h of [780, 650, 520, 440, 400, 368, 340, 400, 480, 590, 710, 820, 900]) {
    resizeChatBox(h);
    const expectedMax = chatEl.scrollHeight - h;
    assert.strictEqual(chatEl.scrollTop, expectedMax, `Order=${rossRegistersAfterEngine} Test1 failed at h=${h}: got ${chatEl.scrollTop}, expected ${expectedMax}`);
  }
  assert.strictEqual(stScrollLock, false, 'scrollLock must remain false at bottom!');

  // TEST 2: User scrolls up 160px to view Action Cards 1-4 -> opens keyboard -> types Pinyin -> closes keyboard
  chatEl.scrollTop = (chatEl.scrollHeight - chatEl.clientHeight) - 160; // 98940
  for (const fn of scrollListeners) fn();
  (taListeners.focusin || []).forEach(fn => fn());
  for (const h of [750, 550, 400, 350, 400, 600, 900]) {
    resizeChatBox(h);
    const expected = (chatEl.scrollHeight - h) - 160;
    assert.strictEqual(chatEl.scrollTop, expected, `Order=${rossRegistersAfterEngine} Test2 (160px gap) failed at h=${h}: got ${chatEl.scrollTop}, expected ${expected}`);
  }

  // TEST 3: User sends text with keyboard open (h=360), then closes keyboard mid-streaming!
  resizeChatBox(360);
  (eventMap.generation_started || []).forEach(fn => fn('normal'));
  (eventMap.message_sent || []).forEach(fn => fn());
  chatEl.scrollHeight = 100250; // user msg added
  (eventMap.user_message_rendered || []).forEach(fn => fn());
  while (rafs.length) rafs.shift()();
  // Keyboard closes 1.5s later while waiting for Gemini reasoning:
  for (const h of [480, 660, 900]) {
    resizeChatBox(h);
    assert.strictEqual(chatEl.scrollTop, chatEl.scrollHeight - h, `Order=${rossRegistersAfterEngine} Test3 send+keyboard-close failed at h=${h}`);
  }
  assert.strictEqual(stScrollLock, false, 'scrollLock must be false during streaming!');

  // Streaming grows scrollHeight:
  chatEl.scrollHeight = 102400;
  (eventMap.stream_token_received || []).forEach(fn => fn());
  while (rafs.length) rafs.shift()();
  assert.strictEqual(chatEl.scrollTop, 102400 - 900, 'Streaming rAF follow failed');

  // TEST 4: User touches screen and drags downward (scrolling up to read) mid-streaming -> follow immediately yields!
  (chatListeners.touchstart || []).forEach(fn => fn({ touches: [{ clientY: 300 }] }));
  (chatListeners.touchmove || []).forEach(fn => fn({ touches: [{ clientY: 340 }] })); // dy = +40 > 10
  chatEl.scrollTop = 98000;
  for (const fn of scrollListeners) fn();
  chatEl.scrollHeight = 103500;
  (eventMap.stream_token_received || []).forEach(fn => fn());
  while (rafs.length) rafs.shift()();
  assert.strictEqual(chatEl.scrollTop, 98000, 'Manual upward touch swipe must yield immediately!');

  // TEST 5: Action Card Tap-to-Fill after optimize_hljs replaces <pre> DOM nodes & with lingering getSelection()!
  function buildMockActionCards() {
    const mesEl = {};
    const actContainer = {};
    const pres = [1, 2, 3, 4, 5, 6].map((n) => {
      const classes = new Set();
      const codeNode = { className: `hljs custom-language-${n}` };
      const preNode = {
        className: '',
        classList: {
          contains: (c) => classes.has(c),
          toggle: (c, force) => {
            const next = force !== undefined ? Boolean(force) : !classes.has(c);
            if (next) classes.add(c); else classes.delete(c);
          }
        },
        querySelector: (s) => (s === 'code' ? codeNode : null),
        closest: (s) => {
          if (s.includes('pre')) return preNode;
          if (s.includes('apoc-act')) return actContainer;
          if (s.includes('.mes')) return mesEl;
          return null;
        }
      };
      const innerSpan = {
        nodeType: 1,
        closest: (s) => preNode.closest(s)
      };
      preNode._innerSpan = innerSpan;
      return preNode;
    });
    actContainer.querySelectorAll = (s) => (s === 'pre' ? pres : []);
    mockLatestMesText = {
      querySelectorAll: (s) => (s.includes('pre') ? pres : []),
      querySelector: (s) => (s.includes('apoc-act') ? actContainer : null)
    };
    mesEl.contains = (node) => pres.includes(node);
    mesEl.querySelector = (s) => {
      if (s === '.mes_text') return mockLatestMesText;
      if (s.includes('apoc-act')) return actContainer;
      return null;
    };
    mesEl.querySelectorAll = (s) => (s.includes('pre') ? pres : []);
    mockLatestAiMes = mesEl;
    return pres;
  }

  buildMockActionCards();
  // Simulate optimize_hljs completely destroying and replacing all <pre> nodes lazily on scroll!
  const replacedPres = buildMockActionCards();
  sendTa.value = '';
  const fireDocClick = (targetNode) => {
    for (const fn of (docListeners.click || [])) {
      fn({ target: targetNode, preventDefault() {}, stopPropagation() {} });
    }
  };
  fireDocClick(replacedPres[0]._innerSpan);
  assert.strictEqual(sendTa.value, '1', 'Clicking Card 1 after <pre> replacement & with lingering selection must fill "1"!');
  assert.strictEqual(replacedPres[0].classList.contains('apoc-act-selected'), true, 'Card 1 must highlight!');
  fireDocClick(replacedPres[3]._innerSpan);
  assert.strictEqual(sendTa.value, '1 4', 'Clicking Card 4 must multi-select "1 4"!');
  fireDocClick(replacedPres[0]._innerSpan);
  assert.strictEqual(sendTa.value, '4', 'Tapping Card 1 again must toggle it off leaving "4"!');
}

runSim(false);
runSim(true);
console.log('[OK] All 5 scroll-resize, keyboard/Pinyin & capture-delegated Action Card click scenarios PASSED 100%!');
