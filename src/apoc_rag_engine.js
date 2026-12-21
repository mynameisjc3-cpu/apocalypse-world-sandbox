'use strict';
// Node.js compatibility facade aggregating the 8-layer modular TavernHelper engine (L1..L7)
// Browser / SillyTavern runtime loads L1_core.js .. L8_runtime.js as independent TavernHelper scripts via __apocModReg v2.
const path = require('path');
const fs = require('fs');
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'modules', 'manifest.json'), 'utf8'));

const L1 = require('./modules/L1_core.js');
const L2 = require('./modules/L2_radar.js');
const L3 = require('./modules/L3_entities.js');
const L4 = require('./modules/L4_delta_scanner.js');
const L5 = require('./modules/L5_healer_auditor.js');
const L6 = require('./modules/L6_rag_router.js');
const L7 = require('./modules/L7_ui_views.js');
const L8 = require('./modules/L8_runtime.js');

module.exports = Object.assign(
  {},
  L1,
  L2,
  L3,
  L4,
  L5,
  L6,
  L7,
  L8,
  {
    MODULAR_ENGINE_VERSION: '2.5.0-Modular',
    MODULES_MANIFEST: manifest
  }
);
