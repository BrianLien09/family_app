import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compareVersions, pendingVersions, releaseNotes } from '../scripts/publish-release.mjs';
import { buildVersions } from '../scripts/update-changelog.mjs';

/* ---------- 測試資料 ---------- */

const DATE = '2027-01-10';

/** 只填測試在意的欄位，其餘用預設值 */
function commit(short, subject, body = '', date = DATE) {
  return { hash: `${short}-full`, short, date, subject, body };
}

const build = (commits, notes = {}) => buildVersions(commits, notes, '0.4.0');
const versionsOf = releases => releases.map(({ version }) => version);

/* ---------- 歸版與合併 ---------- */

test('版本號從歷史檔的最後一版接著算，新到舊排列', () => {
  const releases = build([
    commit('a1', 'feat(expenses): 新增預算', '- [新增] 預算：可設定每月上限'),
    commit('b2', 'fix(recipes): 修正份量', '- [修正] 份量：小數點顯示正確', '2027-01-11'),
  ]);
  assert.deepEqual(versionsOf(releases), ['0.5.1', '0.5.0']);
  assert.equal(releases[1].level, 'minor');
});

test('同一天同一塊功能併成一版，不同功能分開', () => {
  const releases = build([
    commit('a1', 'feat(calendar): 新增週檢視', '- [新增] 週檢視：一次看七天'),
    commit('b2', 'feat(purchases): 新增匯出', '- [新增] 匯出：可下載清單'),
    commit('c3', 'fix(schedule): 修正週檢視', '- [修正] 週檢視：跨月日期正確'),
  ]);
  assert.deepEqual(versionsOf(releases), ['0.6.1', '0.6.0']);
  assert.deepEqual(releases[0].commits.map(({ hash }) => hash), ['a1', 'c3']);
  assert.equal(releases[0].title, '新增週檢視');
});

test('只有標題的新功能也算小版本，併進同一張卡片時照樣升小版本', () => {
  const releases = build([
    commit('a1', 'feat(ui): 新增深色模式'),
    commit('b2', 'feat(ui): 新增字級設定', '- [新增] 字級：可放大文字'),
  ]);
  assert.deepEqual(versionsOf(releases), ['0.6.0']);
  assert.equal(releases[0].level, 'minor');
});

test('內部維護不會產生新版本，條列裡的維護項目也不列出', () => {
  const releases = build([
    commit('a1', 'docs(changelog): 更新開發日誌', '- 重點：說明'),
    commit('b2', 'chore: 升級套件', '- 套件：升級'),
    commit('c3', 'fix(ui): 修正按鈕', '- [修正] 按鈕：可以點了\n- [維護] 測試：補案例'),
  ]);
  assert.deepEqual(versionsOf(releases), ['0.4.1']);
  assert.deepEqual(releases[0].items, [{ type: 'fixed', text: '按鈕：可以點了' }]);
});

test('可用 notes 略過、改等級或拆開合併', () => {
  const releases = build([
    commit('a1', 'feat(ui): 甲', '- [新增] 甲：說明'),
    commit('b2', 'feat(ui): 乙', '- [新增] 乙：說明'),
    commit('c3', 'fix(ui): 丙'),
  ], { a1: { level: 'patch' }, b2: { merge: false }, c3: { skip: true } });
  assert.deepEqual(versionsOf(releases), ['0.5.0', '0.4.1']);
});

test('固定的歷史檔版本不重複，且由新到舊排列', () => {
  const { versions } = JSON.parse(readFileSync(new URL('../scripts/changelog-history.json', import.meta.url), 'utf8'));
  const sorted = [...versions].sort((a, b) => compareVersions(b.version, a.version));
  assert.deepEqual(versionsOf(versions), versionsOf(sorted));
  assert.equal(new Set(versionsOf(versions)).size, versions.length);
  // 等級要和號碼的樣子一致，避免小版本又被編成修補版本
  const levelOf = version => (version.endsWith('.0.0') ? 'major' : version.endsWith('.0') ? 'minor' : 'patch');
  assert.ok(versions.every(({ level, version }) => level === levelOf(version)));
  assert.ok(versions.every(({ items, commits }) => items.length > 0 && commits.length > 0));
});

/* ---------- 發布 Release ---------- */

test('版本號逐段比數字，不是比字串', () => {
  assert.ok(compareVersions('0.10.0', '0.9.0') > 0);
  assert.equal(compareVersions('1.2.3', '1.2.3'), 0);
});

test('只發布比最新 Release 更新的版本，已發布過的條列不重複', () => {
  const versions = [
    { version: '0.6.1', title: '週檢視', items: [{ type: 'added', text: '舊', version: '0.5.0' }, { type: 'fixed', text: '新' }] },
    { version: '0.4.0', title: '更早', items: [{ type: 'added', text: '更早' }] },
  ];
  const pending = pendingVersions(versions, ['v0.4.0', 'v0.5.0']);
  assert.deepEqual(pending, [{ version: '0.6.1', title: '週檢視（後續更新）', items: [{ type: 'fixed', text: '新' }] }]);
  assert.deepEqual(pendingVersions(versions, ['v0.6.1']), []);
});

test('Release 說明依分類分組，並加粗冒號前的重點', () => {
  const notes = releaseNotes([{ version: '0.5.0', title: '標題', items: [{ type: 'fixed', text: '按鈕：可以點了' }] }]);
  assert.equal(notes, '## 0.5.0 標題\n\n### 修正\n\n- **按鈕**：可以點了\n');
});
