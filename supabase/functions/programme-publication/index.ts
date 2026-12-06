import { createPublicationHandler } from './handler.mjs';
// Keep gateway JWT verification enabled. Forward the authenticated user's bearer
// to PostgREST; the existing coach-only RPC authorization remains authoritative.
Deno.serve(createPublicationHandler({url:Deno.env.get('SUPABASE_URL'),key:Deno.env.get('SUPABASE_ANON_KEY')}));
