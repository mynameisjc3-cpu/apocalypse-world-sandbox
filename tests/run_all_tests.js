const { execFileSync } = require('child_process');
const path = require('path');

const suites = [
  'test_card_and_rag.js',
  'test_aicore_and_npc_tier.js',
  'test_4d_router_and_perimeter_radar.js',
  'test_scroll_resize_sim.js'
];

console.log('=== Running Apocalypse World V1.2 (Engine V2.3.1) Test Suites ===\n');
for (const file of suites) {
  console.log('>>> [' + file + ']');
  execFileSync(process.execPath, [path.join(__dirname, file)], { stdio: 'inherit' });
  console.log('');
}
console.log('=== ALL V1.2 / ENGINE V2.3.1 SUITES PASSED 100% ===');
