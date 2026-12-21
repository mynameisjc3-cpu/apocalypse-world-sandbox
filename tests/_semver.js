const vm = require('vm');

function parseSemver(v) {
  const m = String(v || '').trim().match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function cmpSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return NaN;
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

function semverGte(a, b) {
  return cmpSemver(a, b) >= 0;
}

function parseFormalCardVersion(str) {
  const m = String(str || '').trim().match(/^Formal-V(\d+\.\d+\.\d+)-EngineV(\d+\.\d+\.\d+)(?:-[A-Za-z0-9._-]+)?$/);
  if (!m) return null;
  return { card: m[1], engine: m[2] };
}

function cardVersionGte(verStr, minCard, minEngine) {
  const p = parseFormalCardVersion(verStr);
  if (!p) return false;
  return semverGte(p.card, minCard) && semverGte(p.engine, minEngine);
}

// Loads either a legacy single-script or 8-layer modular (L1..L7) TavernHelper card directly in an isolated VM
function loadCardEngine(card) {
  const scripts = (card?.data?.extensions?.tavern_helper?.scripts || []);
  if (!scripts.length) throw new Error('No tavern_helper scripts found in card');
  if (scripts.length === 1) {
    const sandbox = { module: { exports: {} }, console };
    vm.runInNewContext(scripts[0].content, sandbox);
    return sandbox.module.exports;
  }
  const idToKey = {
    'apoc-l1-core': './L1_core',
    'apoc-l2-radar': './L2_radar',
    'apoc-l3-entities': './L3_entities',
    'apoc-l4-delta-scanner': './L4_delta_scanner',
    'apoc-l5-healer-auditor': './L5_healer_auditor',
    'apoc-l6-rag-router': './L6_rag_router',
    'apoc-l7-ui-views': './L7_ui_views'
  };
  const loaded = {};
  const merged = {};
  for (const s of scripts) {
    const reqKey = idToKey[s.id];
    if (!reqKey) continue; // skip L8 browser runtime in pure Node harness
    const mod = { exports: {} };
    const localRequire = (p) => {
      const clean = String(p).replace(/\.js$/, '');
      if (loaded[clean]) return loaded[clean];
      throw new Error('Unexpected module require in card VM: ' + p);
    };
    const sandbox = { module: mod, exports: mod.exports, require: localRequire, console };
    vm.runInNewContext(s.content, sandbox, { filename: s.id + '.js' });
    loaded[reqKey] = mod.exports;
    Object.assign(merged, mod.exports);
  }
  return merged;
}

module.exports = {
  parseSemver,
  cmpSemver,
  semverGte,
  parseFormalCardVersion,
  cardVersionGte,
  loadCardEngine
};
