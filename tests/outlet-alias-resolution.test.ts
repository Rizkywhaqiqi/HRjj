import {test} from "node:test";
import assert from "node:assert/strict";
import {normalizeOutletKey} from "../src/modules/master-data/outlet-keys";
import {resolveOrganizationName} from "../src/modules/employees/import-format";

test("legacy outlet names resolve to the canonical import ID without confusing brands",()=>{
 const options=[{id:1,name:'ANA SALT BREAD GREEN LAKE'},{id:2,name:'JOJO NIAGA SINGKAWANG'},{id:3,name:'JOJO SUNGAI PINYUH'},{id:4,name:'JOJO MERDEKA'},{id:5,name:'JLY MERDEKA'}];
 assert.equal(resolveOrganizationName('Ana Greenlake City',options,'Lokasi'),1);
 assert.equal(resolveOrganizationName('JOJO Niaga SKW',options,'Lokasi'),2);
 assert.equal(resolveOrganizationName('JOJO Sui Pinyuh',options,'Lokasi'),3);
 assert.notEqual(normalizeOutletKey('JOJO MERDEKA'),normalizeOutletKey('JLY MERDEKA'));
 assert.throws(()=>resolveOrganizationName('MERDEKA',options,'Lokasi'));
 assert.throws(()=>resolveOrganizationName('ANA Greenlake City',options,'Perusahaan'));
 assert.throws(()=>resolveOrganizationName('JOJO-NIAGA-SKW',[...options,{id:6,name:'JOJO NIAGA SKW'}],'Lokasi'));
});
