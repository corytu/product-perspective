// 檢查 src/data/knowledge.json 的 id、參照與網址是否正確
// 用法：npm run check:knowledge
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const readJson = async (file) => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const k = await readJson('src/data/knowledge.json');
const { cards } = (await readJson('src/i18n/zh-TW.json')).success;

const problems = [];

// id 在整份知識庫裡不能重複
const ids = [k.dimensions, k.achievements, k.caseStudies, k.workingStyle, k.rolePreferences].flat().map((x) => x.id);
for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) problems.push(`id 重複：${id}`);

const idSet = (list) => new Set(list.map((x) => x.id));
const dimensions = idSet(k.dimensions);
const achievements = idSet(k.achievements);
const cases = idSet(k.caseStudies);
const entries = new Set([...achievements, ...cases]);

function checkRefs(owner, field, refs, valid) {
  for (const ref of refs ?? []) if (!valid.has(ref)) problems.push(`${owner}：${field} 指向不存在的 ${ref}`);
}

function checkUrl(owner, url) {
  if (!URL.canParse(url) || new URL(url).protocol !== 'https:') problems.push(`${owner}：不是 https 網址 ${url}`);
}

const initiativeTypes = ['self', 'partial', 'not-self'];
for (const a of k.achievements) {
  checkRefs(a.id, 'dimensions', a.dimensions, dimensions);
  checkRefs(a.id, 'evidenceRefs', a.evidenceRefs, achievements);
  checkRefs(a.id, 'relatedCase', a.relatedCase && [a.relatedCase], cases);
  for (const url of a.evidence ?? []) checkUrl(a.id, url);
  if (a.initiative && !initiativeTypes.includes(a.initiative.type)) {
    problems.push(`${a.id}：initiative.type 必須是 ${initiativeTypes.join('、')}，目前是 ${a.initiative.type}`);
  }
}
for (const t of [...k.workingStyle, ...k.rolePreferences]) checkRefs(t.id, 'relatedIds', t.relatedIds, entries);
for (const link of k.profile.links) checkUrl(`profile.links「${link.label}」`, link.url);

// 五個面向要和首頁卡片一致
const signature = (list, name) => list.map((x) => `${x.id}=${x[name]}`).join('、');
if (signature(k.dimensions, 'name') !== signature(cards, 'title')) {
  problems.push('dimensions 的 id 或名稱和 src/i18n/zh-TW.json 的 success.cards 不一致');
}

if (problems.length > 0) {
  console.error(['knowledge.json 有問題：', ...problems.map((p) => `  - ${p}`)].join('\n'));
  process.exit(1);
}
console.log(
  `knowledge.json 沒有問題：${k.achievements.length} 筆成果、${k.caseStudies.length} 個案例、${k.workingStyle.length} 個工作方式主題`,
);
