import { createBrowserClient } from "@supabase/ssr";

// Use @supabase/ssr in the browser so sessions are stored in cookies.
// This allows server routes (createServerClient) to read the logged-in user.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "placeholder-anon-key";

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);

