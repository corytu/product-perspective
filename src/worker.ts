// Cloudflare Worker 進入點。靜態檔案由 Cloudflare 直接提供，找不到對應檔案的請求才會進到這裡。
import { createMcpHandler } from '@modelcontextprotocol/server';
import { createServer } from './mcp/server';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

// 無狀態：每個請求都建立新的伺服器。不檢查 Origin、不需要登入，因為資料全部公開且唯讀，每個人看到的都相同。
const mcp = createMcpHandler(createServer);

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname === '/mcp') return mcp.fetch(request);
    // 其他網址沒有對應的檔案，交回靜態資源回傳 404
    return env.ASSETS.fetch(request);
  },
};
