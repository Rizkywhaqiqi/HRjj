import {test} from "node:test";
import assert from "node:assert/strict";
import {OUTLET_CATALOG,findOutletOwnership,normalizeOutletName} from "../src/modules/master-data/outlet-catalog";

test("reviewed catalog has 35 unique outlets with complete ownership",()=>{
  assert.equal(OUTLET_CATALOG.length,35);
  assert.equal(new Set(OUTLET_CATALOG.map(o=>normalizeOutletName(o.name))).size,35);
  for(const o of OUTLET_CATALOG) assert.deepEqual(findOutletOwnership(o.name),o);
  assert.equal(findOutletOwnership('JOJO AYANI')?.companyName,'CV Multi Rasa Sentosa');
  assert.equal(findOutletOwnership('JOJO MERDEKA')?.companyName,'CV Jojo Natura Sentosa');
  assert.equal(findOutletOwnership('JOJO X JLY SUWIGNYO')?.brandCode,'JLY');
});

test("full outlet names allow spacing aliases but never guess brand or partial matches",()=>{
  assert.equal(findOutletOwnership('  ana saltbread juanda ')?.companyName,'CV Ana Bakery Indonesia');
  assert.equal(findOutletOwnership('Guulak-Citra Garden Aneka')?.brandCode,'GUULAK');
  for(const name of ['GAIA MALL','MERDEKA','JOJO BARU','AYANI','JOJO JUANDA',null,'A'.repeat(151)]) assert.equal(findOutletOwnership(name),null);
  assert.notEqual(findOutletOwnership('JOJO MERDEKA')?.companyName,findOutletOwnership('JLY MERDEKA')?.companyName);
});
