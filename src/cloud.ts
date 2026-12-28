import { createClient } from "@supabase/supabase-js";
import { cloudAddress, cloudConfigured, SESSION_KEY } from "./cloudConfig";
import { cloudFetch } from "./cloudFetch";
import { sampleRole } from "./sample/role";

export { apiBaseUrl, apiConfigured, authRedirectUrl, cloudConfigured, friendlyError } from "./cloudConfig";

export const supabase = cloudConfigured
  ? createClient(cloudAddress.url, cloudAddress.publishableKey, {
      auth: {
        flowType: "pkce",
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
        // The library tells every tab about a key that changes. A look round with made-up data has its own.
        storageKey: sampleRole() ? `${SESSION_KEY}-sample` : SESSION_KEY,
      },
      global: { fetch: cloudFetch },
    })
  : null;
