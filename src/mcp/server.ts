/**
 * 唯讀的 MCP 伺服器：讓 AI 工具查詢公開知識庫。
 * 資料一律來自 src/data/knowledge.ts；這裡只負責查詢、排版與給 AI 的使用說明。
 */
import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { ID_NOTE, evidenceUrls, knowledge } from '../data/knowledge';
import type { Achievement } from '../data/knowledge';

// aiRules 與 outOfScope 的文字用這些標題互相指稱，回傳資料時要附上同樣的標題，AI 才對得上
const TITLES = {
  rolePreferences: '想找的職位與環境',
  experienceScope: '經驗邊界',
  outOfScope: '不在知識庫範圍內',
} as const;

const outOfScope = { title: TITLES.outOfScope, answer: '請直接洽詢本人', topics: knowledge.outOfScope };

const INSTRUCTIONS = `這個伺服器提供 ${knowledge.profile.name} 公開的職涯資料（繁體中文，最後更新：${knowledge.meta.lastUpdated}）。請用提問者的語言回答，但只根據這裡的內容。

規則：
${knowledge.aiRules.map((rule, i) => `${i + 1}. ${rule}`).join('\n')}

「${TITLES.outOfScope}」清單：
${knowledge.outOfScope.map((topic) => `- ${topic}`).join('\n')}

${ID_NOTE}

條目沒有證據連結時，說明沒有公開連結即可。條目沒有標示是否為本人提案時，不要說成本人提案。

比對職缺時，請呼叫 list_achievements、get_role_preferences、get_experience_scope，以及 get_profile（語言、學歷證照），並用 get_achievement 查看相關成果的細節；逐條引用證據，並標出查不到證據的需求。`;

const USAGE =
  '只根據回傳內容回答，並引用證據連結；回答時不要寫出 A01、C01 這類編號，改用標題；團隊成果不要寫成個人獨力完成；查不到就說「沒有記錄，建議在面試時直接詢問本人」。';

/** 摘要給人看；JSON 同時放進文字與 structuredContent，因為有些用戶端只把文字交給模型 */
function reply(summary: string, data: Record<string, unknown>) {
  return {
    content: [
      { type: 'text' as const, text: summary },
      { type: 'text' as const, text: JSON.stringify(data) },
    ],
    structuredContent: data,
  };
}

function notFound(message: string, available: string[]) {
  return {
    content: [{ type: 'text' as const, text: `${message}\n可用的值：\n${available.map((x) => `- ${x}`).join('\n')}` }],
    isError: true,
  };
}

/** 只記錄工具名稱與時間，不記錄參數 */
function logCall(tool: string) {
  console.log({ tool, time: new Date().toISOString() });
}

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const includesText = (text: string, query: string) => text.toLowerCase().includes(query.trim().toLowerCase());

const caseTitle = (id: string | undefined) => {
  const found = knowledge.caseStudies.find((c) => c.id === id);
  return found && { id: found.id, title: found.title };
};

function achievementSummary(a: Achievement) {
  return {
    id: a.id,
    title: a.title,
    organization: a.organization,
    // 改名避免誤讀：這是在該組織的期間，不是成果本身花的時間
    organizationPeriod: a.period,
    dimensions: knowledge.dimensions.filter((d) => a.dimensions?.includes(d.id)),
    metrics: a.metrics,
    evidence: evidenceUrls(a),
  };
}

const achievementDetail = (a: Achievement) => ({
  ...achievementSummary(a),
  role: a.role,
  initiative: a.initiative,
  content: a.content,
  details: a.details,
  relatedCase: caseTitle(a.relatedCase),
});

const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const dimensionIds = knowledge.dimensions.map((d) => d.id) as [string, ...string[]];
const dimensionList = knowledge.dimensions.map((d) => `${d.id}（${d.name}）`).join('、');

export function createServer(): McpServer {
  const server = new McpServer(
    { name: 'product-perspective', version: '1.0.0' },
    // 工具清單固定，不提供變更通知；worker.ts 也不開放 subscriptions/listen
    { instructions: INSTRUCTIONS, capabilities: { tools: { listChanged: false } } },
  );

  server.registerTool(
    'get_profile',
    {
      title: '基本資料',
      description: `取得基本資料、一段話介紹、職涯定位、衡量產品成功的五個面向、學歷證照與連結。${USAGE}`,
      inputSchema: z.object({}),
      annotations,
    },
    () => {
      logCall('get_profile');
      return reply(`${knowledge.profile.name} 的基本資料。`, {
        profile: knowledge.profile,
        dimensions: knowledge.dimensions,
        lastUpdated: knowledge.meta.lastUpdated,
      });
    },
  );

  server.registerTool(
    'list_achievements',
    {
      title: '成果清單',
      description: `列出成果，可依面向、組織、關鍵字篩選，條件同時成立才會列出；不帶參數時列出全部。清單不含完整內容，也不含是否為本人提案，引用前請用 get_achievement 查看。${USAGE}`,
      inputSchema: z.object({
        dimension: z.enum(dimensionIds).optional().describe(`面向的 id：${dimensionList}`),
        organization: z.string().optional().describe('組織名稱，可只寫一部分，例如 Health2Sync、宏碁'),
        keyword: z.string().optional().describe('單一關鍵字，搜尋成果的所有文字，例如 TFDA、定價；不搜尋語言、證照、工具技能與工作方式'),
      }),
      annotations,
    },
    ({ dimension, organization, keyword }) => {
      logCall('list_achievements');
      const found = knowledge.achievements.filter(
        (a) =>
          (!dimension || a.dimensions?.includes(dimension)) &&
          (!organization || includesText(a.organization, organization)) &&
          (!keyword || includesText(JSON.stringify(a), keyword)),
      );
      const total = knowledge.achievements.length;
      const summary =
        found.length > 0
          ? `符合條件的成果有 ${found.length} 筆（全部共 ${total} 筆）。`
          : `沒有符合條件的成果（全部共 ${total} 筆）。這不代表沒有相關經驗：請換個關鍵字，或不帶參數列出全部；語言與證照在 get_profile，工具技能與經驗範圍在 get_experience_scope。`;
      return reply(summary, { achievements: found.map(achievementSummary) });
    },
  );

  server.registerTool(
    'get_achievement',
    {
      title: '單筆成果',
      description: `依 id 取得一筆成果的完整內容，包含是否為本人提案（initiative）、分析方法或限制等細節，以及相關案例。沒有 initiative 代表未標示，不要說成本人提案。${USAGE}`,
      inputSchema: z.object({ id: z.string().describe('成果 id，例如 A01；可用 list_achievements 查詢') }),
      annotations,
    },
    ({ id }) => {
      logCall('get_achievement');
      const found = knowledge.achievements.find((a) => sameText(a.id, id));
      if (!found) return notFound('找不到這個成果 id。', knowledge.achievements.map((a) => `${a.id} ${a.title}`));
      return reply(`${found.id} ${found.title}（${found.organization}）`, { achievement: achievementDetail(found) });
    },
  );

  server.registerTool(
    'get_case_study',
    {
      title: '深入案例',
      description: `不帶參數時列出所有案例的 id 與標題；帶 id 時取得完整案例（背景、限制、角色、做法、結果、反思），適合回答「怎麼判斷、怎麼處理」這類問題。${USAGE}`,
      inputSchema: z.object({ id: z.string().optional().describe('案例 id，例如 C01') }),
      annotations,
    },
    ({ id }) => {
      logCall('get_case_study');
      if (!id) {
        return reply(`共有 ${knowledge.caseStudies.length} 個案例，請帶 id 取得完整內容。`, {
          caseStudies: knowledge.caseStudies.map((c) => ({ id: c.id, title: c.title, organization: c.organization })),
        });
      }
      const found = knowledge.caseStudies.find((c) => sameText(c.id, id));
      if (!found) return notFound('找不到這個案例 id。', knowledge.caseStudies.map((c) => `${c.id} ${c.title}`));
      const related = knowledge.achievements.filter((a) => a.relatedCase === found.id).map(achievementSummary);
      return reply(`${found.id} ${found.title}（${found.organization}）`, {
        caseStudy: found,
        relatedAchievements: related,
      });
    },
  );

  server.registerTool(
    'get_working_style',
    {
      title: '工作方式',
      description: `不帶參數時列出所有工作方式主題；帶 topic 時取得內容與相關的成果、案例，適合回答「遇到某種情況會怎麼做」。${USAGE}`,
      inputSchema: z.object({
        topic: z.string().optional().describe('主題的 id 或名稱，例如 cross-functional-conflict 或 跨部門衝突'),
      }),
      annotations,
    },
    ({ topic }) => {
      logCall('get_working_style');
      const topics = knowledge.workingStyle;
      if (!topic) {
        return reply(`共有 ${topics.length} 個工作方式主題，請帶 topic 取得內容。`, {
          topics: topics.map((t) => ({ id: t.id, topic: t.topic })),
        });
      }
      const found = topics.find((t) => sameText(t.id, topic) || sameText(t.topic, topic));
      if (!found) return notFound('找不到這個主題。', topics.map((t) => `${t.id}（${t.topic}）`));
      const isRelated = (x: { id: string }) => found.relatedIds?.includes(x.id);
      return reply(`工作方式：${found.topic}`, {
        workingStyle: { id: found.id, topic: found.topic, content: found.content },
        relatedAchievements: knowledge.achievements.filter(isRelated).map(achievementSummary),
        relatedCaseStudies: knowledge.caseStudies.filter(isRelated),
      });
    },
  );

  server.registerTool(
    'get_role_preferences',
    {
      title: TITLES.rolePreferences,
      description: `取得想找的職位、環境、主管、職涯目標與工作型態。${USAGE}`,
      inputSchema: z.object({}),
      annotations,
    },
    () => {
      logCall('get_role_preferences');
      return reply(`${TITLES.rolePreferences}。`, {
        rolePreferences: { title: TITLES.rolePreferences, topics: knowledge.rolePreferences },
      });
    },
  );

  server.registerTool(
    'get_experience_scope',
    {
      title: '經驗邊界與不在範圍內的主題',
      description: `取得經驗邊界（各領域實際經驗的範圍），以及「${TITLES.outOfScope}」清單。被問到領導、商業、技術工具或產業經驗，或比對職缺時，請先查看；沒有寫到的（例如團隊人數）就是沒有記錄，不要從職稱推論。${USAGE}`,
      inputSchema: z.object({}),
      annotations,
    },
    () => {
      logCall('get_experience_scope');
      return reply(`${TITLES.experienceScope}，以及「${TITLES.outOfScope}」清單。`, {
        experienceScope: { title: TITLES.experienceScope, topics: knowledge.experienceScope },
        outOfScope,
      });
    },
  );

  return server;
}
