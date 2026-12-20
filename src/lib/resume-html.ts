/**
 * 在建置時加工 resume.md 編譯出的 HTML（不改動 md 本身）：
 * 1. 取出開頭的 <h1>（名字），交給頁首顯示，避免重複。
 * 2. 外部連結開新分頁並加上 rel="noopener"。
 * 3. 標題與段落結尾的日期區間 `(March 2026 - May 2026)` 包成 <span class="date">。
 * 4. 每個職位（<h4> 或沒有 <h4> 的 <h3>，加上其後內容）包成 <section class="role">，
 *    列印時用 break-inside: avoid 避免一個職位被切到兩頁。公司名稱 <h3> 若後面直接接職位，
 *    就併進第一個職位的 section，不會單獨留在上一頁底部。
 *
 * Astro 7 預設的 Sätteri Markdown 處理器不跑 rehype 外掛，為了不多裝套件，這裡直接處理
 * Sätteri 輸出的 HTML：每個區塊元素都在頂層、各占一行，結構可預期。
 */

const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December)';
const DATE_RANGE = new RegExp(
  `\\s*\\((${MONTH} \\d{4}\\s*-\\s*(?:present|${MONTH} \\d{4})(?:,[^)<]*)?)\\)(?=\\s*</(?:h[1-6]|p)>)`,
  'g',
);

export interface ResumeParts {
  name: string;
  body: string;
}

function stripHtmlTagsSafely(input: string): string {
  let previous: string;
  let output = input;
  do {
    previous = output;
    output = output.replace(/<[^>]*>/g, '');
  } while (output !== previous);
  return output.replace(/[<>]/g, '').trim();
}

export function enhanceResumeHtml(html: string): ResumeParts {
  let name = '';
  let body = html.replace(/<h1[^>]*>([\s\S]*?)<\/h1>\s*/, (_, inner: string) => {
    name = stripHtmlTagsSafely(inner);
    return '';
  });

  body = body.replace(/<a href="(https?:\/\/[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener"');
  body = body.replace(DATE_RANGE, ' <span class="date">$1</span>');

  return { name, body: wrapRoles(body) };
}

function wrapRoles(html: string): string {
  // 以 h2 / h3 / h4 的開頭切段，每段 = 一個標題 + 它到下一個標題之間的內容
  const parts = html.split(/(?=<h[234][\s>])/);
  const out: string[] = [];
  let pendingOrg = ''; // 後面直接接 <h4> 的公司名稱 <h3>

  for (const part of parts) {
    const level = part.match(/^<h([234])/)?.[1];
    if (!level) {
      out.push(part);
      continue;
    }
    const hasContent = part.replace(/^<h[234][\s\S]*?<\/h[234]>/, '').trim() !== '';

    if (level === '2') {
      out.push(pendingOrg, part);
      pendingOrg = '';
    } else if (level === '3' && !hasContent) {
      out.push(pendingOrg);
      pendingOrg = part;
    } else {
      out.push(`<section class="role">${pendingOrg}${part}</section>\n`);
      pendingOrg = '';
    }
  }
  out.push(pendingOrg);
  return out.join('');
}
