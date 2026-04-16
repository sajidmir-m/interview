// Supabase Edge Function: create-interviewer-password
// Creates an interviewer account with email+password (no invitation email).
//
// Deploy:
//   supabase functions deploy create-interviewer-password --no-verify-jwt=false
//
// Caller must be logged in and have `profiles.role = 'admin'`.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type Body = {
  email?: string;
  password?: string;
  fullName?: string;
};

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Missing Supabase edge secrets" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const token = authHeader.replace("Bearer ", "");
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  // Verify caller (JWT).
  const { data: caller, error: callerError } = await supabase.auth.getUser(token);
  if (callerError || !caller?.user) {
    return new Response(JSON.stringify({ error: "Invalid user token" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, id")
    .eq("id", caller.user.id)
    .maybeSingle();

  if (profileError) {
    return new Response(JSON.stringify({ error: profileError.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (profile?.role !== "admin") {
    return new Response(JSON.stringify({ error: "Only admin can create interviewers" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  const body = (await req.json().catch(() => ({}))) as Body;
  if (!body.email || !body.password) {
    return new Response(JSON.stringify({ error: "email and password are required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const fullName = body.fullName ?? body.email.split("@")[0] ?? "Interviewer";

  // Create interviewer user.
  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email: body.email,
    password: body.password,
    email_confirm: true,
    user_metadata: { role: "interviewer", full_name: fullName },
  });

  if (createError) {
    return new Response(JSON.stringify({ error: createError.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Ensure profile exists with correct role/email.
  if (created?.user?.id) {
    await supabase.from("profiles").upsert({
      id: created.user.id,
      email: body.email,
      full_name: fullName,
      role: "interviewer",
    });
  }

  return new Response(JSON.stringify({ ok: true, message: "Interviewer created." }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});

