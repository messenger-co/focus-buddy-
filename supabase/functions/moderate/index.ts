import {
  DEFAULT_MODERATION_MODEL,
  ModerationQuota,
  handleModerateRequest,
  type ModerateEnv,
} from "./handler.ts";

const read = (name: string) => Deno.env.get(name) || "";

const env: ModerateEnv = {
  SUPABASE_URL: read("SUPABASE_URL"),
  SUPABASE_PUBLISHABLE_KEY: read("SUPABASE_ANON_KEY"),
  // Khóa Groq riêng biệt cho kiểm duyệt cộng đồng — KHÔNG dùng chung GROQ_API_KEY của trợ lý AI.
  GROQ_MODERATION_API_KEY: read("GROQ_MODERATION_API_KEY"),
  GROQ_MODERATION_MODEL:
    read("GROQ_MODERATION_MODEL") || DEFAULT_MODERATION_MODEL,
  ALLOWED_ORIGIN: read("ALLOWED_ORIGIN"),
  QUOTA: new ModerationQuota(),
};

Deno.serve((request) => handleModerateRequest(request, env));
