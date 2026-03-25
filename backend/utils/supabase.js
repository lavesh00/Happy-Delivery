const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
// Anon key is optional — falls back to service key if not set
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error(
    'Missing Supabase environment variables. Required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY'
  );
  process.exit(1);
}

// Admin client: uses the service role key.
// ONLY use this for: token verification, storage uploads, and socket-layer
// operations that legitimately need cross-user access (e.g. finding nearby partners).
// This key BYPASSES Row-Level Security — do not use it for user-scoped queries.
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Per-request user client factory.
// Creates a Supabase client that authenticates as the requesting user,
// so all Row-Level Security policies are fully enforced.
const createUserClient = (accessToken) => {
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

// Verify a Supabase JWT and return the user object.
// Uses the admin client because getUser() is an admin-level check.
const verifyToken = async (token) => {
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error) throw error;
  return data.user;
};

// Keep supabase as an alias for supabaseAdmin for backward compatibility
// with any existing imports that use { supabase }
const supabase = supabaseAdmin;

module.exports = { supabase, supabaseAdmin, createUserClient, verifyToken };
