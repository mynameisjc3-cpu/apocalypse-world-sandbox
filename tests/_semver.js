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
  const m = String(str || '').trim().match(/^Formal-V(\d+\.\d+\.\d+)-EngineV(\d+\.\d+\.\d+)$/);
  if (!m) return null;
  return { card: m[1], engine: m[2] };
}

function cardVersionGte(verStr, minCard, minEngine) {
  const p = parseFormalCardVersion(verStr);
  if (!p) return false;
  return semverGte(p.card, minCard) && semverGte(p.engine, minEngine);
}

module.exports = {
  parseSemver,
  cmpSemver,
  semverGte,
  parseFormalCardVersion,
  cardVersionGte
};
