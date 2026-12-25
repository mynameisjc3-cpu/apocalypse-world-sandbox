const { execFileSync } = require('child_process');
const path = require('path');

const suites = [
  'test_card_and_rag.js',
  'test_aicore_and_npc_tier.js',
  'test_4d_router_and_perimeter_radar.js',
  'test_scroll_resize_sim.js',
  'test_full_logic_audit_v234.js',
  'test_cache_window_and_v235_fixes.js',
  'test_nsfw_v236_and_truncation_guard.js',
  'test_v237_vault_integrity_and_multi_anchor.js',
  'test_v238_multi_anchor_dist_and_dedupe.js',
  'test_v2310_audit_fixes.js',
  'test_v250_step3_and_helium.js',
  'test_v152_swarm_fixes.js'
];

console.log('=== Running Apocalypse World V1.5.2 (Engine V2.6.2-Modular · Gemini Helium/G4) Test Suites ===\n');
for (const file of suites) {
  console.log('>>> [' + file + ']');
  execFileSync(process.execPath, [path.join(__dirname, file)], { stdio: 'inherit' });
  console.log('');
}
console.log('=== ALL 12/12 V1.5.2 / ENGINE V2.6.2-MODULAR SUITES PASSED 100% ===');
