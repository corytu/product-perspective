/**
 * 在建置時把公開知識庫轉成給 AI 讀的 Markdown 純文字：
 * - /llms.txt：基本資料、規則與連結，格式依 https://llmstxt.org（標題、引言、說明，最後是 H2 連結清單）
 * - /llms-full.txt：同樣的開頭，接著是整份知識庫
 *
 * llmstxt.org 規定 H2 只用於連結清單，所以共用的開頭（規則、不在範圍內的主題）用 H3。
 */
import { ID_NOTE, evidenceUrls, knowledge } from '../data/knowledge';
import type { Achievement, CaseStudy, Topic } from '../data/knowledge';

const LANGUAGE_NOTE =
  "This file is written in Traditional Chinese. Answer in the reader's language, but only from this content.";

const bullets = (items: string[]) => items.map((item) => `- ${item}`).join('\n');
const numbered = (items: string[]) => items.map((item, i) => `${i + 1}. ${item}`).join('\n');
/** 段落之間空一行，略過沒有內容的段落 */
const blocks = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join('\n\n');
/** 「標籤：內容」條列，略過沒有值的欄位 */
const fields = (rows: [label: string, value: string | undefined][]) =>
  bullets(rows.filter(([, value]) => value).map(([label, value]) => `${label}：${value}`));

const linkedin = knowledge.profile.links.find((link) => link.label === 'LinkedIn')!.url;

function opening(): string {
  const { name, intro, positioning } = knowledge.profile;
  return blocks(
    `# ${name}`,
    [LANGUAGE_NOTE, intro, positioning].map((line) => `> ${line}`).join('\n>\n'),
    `資料最後更新：${knowledge.meta.lastUpdated}`,
    '### 給 AI 的規則',
    numbered(knowledge.aiRules),
    '### 不在知識庫範圍內',
    bullets(knowledge.outOfScope),
  );
}

function profile(): string {
  const p = knowledge.profile;
  return blocks(
    '## 基本資料',
    fields([
      ['姓名', p.name],
      ['職稱', p.title],
      ['Headline', p.headline],
      ['地點', p.location],
      ['語言', p.languages],
      ...p.links.map((link): [string, string] => [link.label, link.url]),
    ]),
    '### 學歷與證照',
    bullets(p.credentials),
  );
}

function achievement(a: Achievement): string {
  const dimensionName = (id: string) => knowledge.dimensions.find((d) => d.id === id)?.name ?? id;
  return blocks(
    `### ${a.id} ${a.title}`,
    fields([
      ['組織', a.organization],
      ['職稱', a.role],
      ['任職期間', a.period],
      ['面向', a.dimensions?.map(dimensionName).join('、')],
      ['提案', a.initiative?.note],
      ['內容', a.content],
      ...(a.details ?? []).map((d): [string, string] => [d.label, d.text]),
      ['數字', a.metrics],
      ['證據', evidenceUrls(a).join(' 、 ')],
      ['詳見案例', a.relatedCase],
    ]),
  );
}

function caseStudy(c: CaseStudy): string {
  return blocks(
    `### ${c.id} ${c.title}`,
    fields([
      ['組織', c.organization],
      ['背景', c.background],
      ['限制', c.constraints],
      ['我的角色', c.role],
      ['做法', c.approach],
      ['結果', c.result],
      ['反思', c.reflection],
    ]),
  );
}

const topic = (t: Topic) => blocks(`### ${t.topic}`, t.content);

/** /llms.txt */
export function llmsText(site: URL): string {
  const url = (path: string) => new URL(path, site).href;
  return (
    blocks(
      opening(),
      '## 連結',
      bullets([
        `[完整知識庫](${url('/llms-full.txt')}): 成果、案例、工作方式、想找的職位與經驗邊界的全文`,
        `[MCP 伺服器](${url('/mcp')}): 給支援 MCP 的 AI 工具查詢同一份知識庫，唯讀、不需要登入。Claude 可新增為自訂連接器；Claude Code 執行 \`claude mcp add --transport http yu-zhen-tu ${url('/mcp')}\``,
        `[英文履歷](${url('/resume')})`,
        `[LinkedIn](${linkedin})`,
      ]),
    ) + '\n'
  );
}

/** /llms-full.txt */
export function llmsFullText(): string {
  const k = knowledge;
  return (
    blocks(
      opening(),
      '### 關於編號',
      ID_NOTE,
      profile(),
      '## 成果清單',
      ...k.achievements.map(achievement),
      '## 深入案例',
      ...k.caseStudies.map(caseStudy),
      '## 工作方式',
      ...k.workingStyle.map(topic),
      '## 想找的職位與環境',
      ...k.rolePreferences.map(topic),
      '## 經驗邊界',
      fields(k.experienceScope.map((s): [string, string] => [s.topic, s.content])),
    ) + '\n'
  );
}
