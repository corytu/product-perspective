import type { APIRoute } from 'astro';
import { llmsFullText } from '../lib/llms-text';

// 靜態輸出只保留內容，Content-Type 由 public/_headers 設定
export const GET: APIRoute = () => new Response(llmsFullText());
