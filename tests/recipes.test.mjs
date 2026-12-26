import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const source = ts.transpileModule(fs.readFileSync(new URL('../src/lib/recipes.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const loadedModule = { exports: {} };
vm.runInNewContext(source, { module: loadedModule, exports: loadedModule.exports });
const { formatCookingTime } = loadedModule.exports;

test('烹飪設定只顯示有填的部分', () => {
  assert.equal(formatCookingTime({ value: 180, unit: '度', minutes: 30 }), '180度／30 分鐘');
  assert.equal(formatCookingTime({ value: null, unit: '度', minutes: 30 }), '30 分鐘');
  assert.equal(formatCookingTime({ value: 180, unit: '度', minutes: null }), '180度');
  assert.equal(formatCookingTime(null), '');
  assert.equal(formatCookingTime(undefined), '');
});
