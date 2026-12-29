// 公開知識庫：/llms.txt、/llms-full.txt 與 /mcp 的唯一資料來源。
// 內容只改 knowledge.json，改完執行 npm run check:knowledge。
// 這裡不依賴 Astro，Cloudflare Worker 也能直接匯入。
import data from './knowledge.json';

export interface Dimension {
  /** 和 src/i18n/zh-TW.json 的卡片 id 一致 */
  id: string;
  name: string;
}

export interface Achievement {
  /** A01、A02… */
  id: string;
  title: string;
  organization: string;
  /** 在該組織的職稱 */
  role?: string;
  /** 在該組織的任職期間，不是這筆成果的執行期間 */
  period: string;
  dimensions?: string[];
  /** 是否由本人提出；沒有這個欄位代表未標示。note 是原文說明 */
  initiative?: { type: 'self' | 'partial' | 'not-self'; note: string };
  content: string;
  metrics?: string;
  details?: { label: string; text: string }[];
  /** 可公開查證的網址 */
  evidence?: string[];
  /** 證據記在其他成果裡時，那些成果的 id */
  evidenceRefs?: string[];
  relatedCase?: string;
}

export interface CaseStudy {
  /** C01、C02… */
  id: string;
  title: string;
  organization: string;
  background?: string;
  constraints?: string;
  role?: string;
  approach?: string;
  result?: string;
  reflection?: string;
}

export interface Topic {
  id: string;
  topic: string;
  /** 可能含有以「- 」開頭的條列 */
  content: string;
  relatedIds?: string[];
}

export interface Knowledge {
  meta: { lastUpdated: string; language: string };
  aiRules: string[];
  profile: {
    name: string;
    title: string;
    headline: string;
    location: string;
    languages: string;
    intro: string;
    positioning: string;
    credentials: string[];
    links: { label: string; url: string }[];
  };
  dimensions: Dimension[];
  achievements: Achievement[];
  caseStudies: CaseStudy[];
  workingStyle: Topic[];
  rolePreferences: Topic[];
  experienceScope: { topic: string; content: string }[];
  outOfScope: string[];
}

// JSON 匯入後 initiative.type 只會是 string，所以在這裡轉型；實際的值由 check:knowledge 檢查
export const knowledge = data as Knowledge;

/** 給 AI 的說明：編號對讀者沒有意義，回答時要換成標題 */
export const ID_NOTE =
  'A01、C01 這類編號只供查詢與對照，讀者看不懂，回答時不要寫出來；要指稱某項成果或案例時，請用它的標題或組織名稱。內容裡提到編號時，也請換成對應的標題。';

/** 一筆成果的所有證據網址，包含記在其他成果裡的 */
export function evidenceUrls(achievement: Achievement): string[] {
  const referenced = (achievement.evidenceRefs ?? []).flatMap(
    (id) => knowledge.achievements.find((a) => a.id === id)?.evidence ?? [],
  );
  return [...new Set([...(achievement.evidence ?? []), ...referenced])];
}
