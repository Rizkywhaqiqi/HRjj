import {test} from "node:test";
import assert from "node:assert/strict";
import {token,digest,validToken,validPassword} from "../src/modules/people/policy";
test("opaque tokens are distinct and hashed",()=>{const a=token(),b=token();assert.ok(validToken(a));assert.notEqual(a,b);assert.notEqual(digest(a),a);assert.equal(digest(a).length,64);assert.equal(validToken("123"),false)});
test("password policy respects bcrypt byte limit",()=>{assert.equal(validPassword("short"),false);assert.equal(validPassword("a".repeat(12)),true);assert.equal(validPassword("é".repeat(40)),false)});
