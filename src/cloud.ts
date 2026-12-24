import { createClient } from "@supabase/supabase-js";
import { cloudAddress, cloudConfigured, SESSION_KEY } from "./cloudConfig";

export { apiBaseUrl, apiConfigured, authRedirectUrl, cloudConfigured, friendlyError } from "./cloudConfig";

export const supabase = cloudConfigured
  ? createClient(cloudAddress.url, cloudAddress.publishableKey, {
      auth: {
        flowType: "pkce",
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
        storageKey: SESSION_KEY,
      },
    })
  : null;
