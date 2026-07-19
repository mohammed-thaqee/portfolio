import { createClient } from "@supabase/supabase-js";

// TODO (Step 3): create a Supabase project at https://supabase.com,
// then fill in .env.local with the values it gives you (copy
// .env.local.example to .env.local — never commit .env.local).
//
// NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are safe
// to expose to the browser (read-only, respects row-level security).
// SUPABASE_SERVICE_ROLE_KEY bypasses row-level security — only ever
// use it in server-side code (API routes, Server Components), never
// in a client component, never sent to the browser.

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Use this client in Server Components and the recruiter path (Step 5)
// for read-only queries.
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Use this client only inside API routes that need write access,
// e.g. the ingest endpoint (Step 9). Never import this into a
// component that runs in the browser.
export function getServiceRoleClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(supabaseUrl, serviceRoleKey);
}
