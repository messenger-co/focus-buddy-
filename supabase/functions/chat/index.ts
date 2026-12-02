import {
  handleRequest,
  MemoryQuota,
  CHAT_MODEL,
  BUDDY_MODEL,
  BUDDY_FALLBACK_MODEL,
  type Env,
} from "./handler.ts";
const read = (name: string) => Deno.env.get(name) || "";
const env: Env = {
  SUPABASE_URL: read("SUPABASE_URL"),
  SUPABASE_PUBLISHABLE_KEY: read("SUPABASE_ANON_KEY"),
  GROQ_API_KEY: read("GROQ_API_KEY"),
  BUDDY__GROQ_API: read("BUDDY__GROQ_API"),
  GROQ_MODEL: read("GROQ_MODEL") || CHAT_MODEL,
  GROQ_BUDDY_MODEL: read("GROQ_BUDDY_MODEL") || BUDDY_MODEL,
  GROQ_BUDDY_FALLBACK_MODEL:
    read("GROQ_BUDDY_FALLBACK_MODEL") || BUDDY_FALLBACK_MODEL,
  ALLOWED_ORIGIN: read("ALLOWED_ORIGIN"),
  QUOTA: new MemoryQuota(),
};
// JWT vẫn bắt buộc và được xác minh qua Supabase Auth trước mỗi lượt hỏi.
// Không gọi SQL, REST cơ sở dữ liệu hoặc dùng khóa service_role.
Deno.serve((request) => handleRequest(request, env));
