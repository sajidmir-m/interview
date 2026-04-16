import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  const bootstrapSecret = process.env.BOOTSTRAP_ADMIN_SECRET;
  if (!bootstrapSecret) {
    return NextResponse.json(
      { error: "Missing BOOTSTRAP_ADMIN_SECRET in environment." },
      { status: 500 },
    );
  }

  const providedSecret = request.headers.get("x-bootstrap-secret");
  if (!providedSecret || providedSecret !== bootstrapSecret) {
    return NextResponse.json({ error: "Invalid bootstrap secret." }, { status: 401 });
  }

  let supabaseAdmin;
  try {
    supabaseAdmin = createSupabaseAdminClient();
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Missing admin credentials." },
      { status: 500 },
    );
  }

  const body = (await request.json()) as { email?: string; fullName?: string };
  if (!body.email) {
    return NextResponse.json({ error: "email is required." }, { status: 400 });
  }

  const { data: existingAdmin } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("role", "admin")
    .limit(1)
    .maybeSingle();

  if (existingAdmin) {
    return NextResponse.json(
      { error: "Admin already exists. Bootstrap endpoint is one-time use." },
      { status: 409 },
    );
  }

  const usersResponse = await supabaseAdmin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (usersResponse.error) {
    return NextResponse.json({ error: usersResponse.error.message }, { status: 500 });
  }

  const existingUser = usersResponse.data.users.find(
    (user) => user.email?.toLowerCase() === body.email?.toLowerCase(),
  );

  if (existingUser) {
    const { error } = await supabaseAdmin.from("profiles").upsert({
      id: existingUser.id,
      full_name: body.fullName ?? existingUser.user_metadata.full_name ?? "Admin",
      role: "admin",
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, message: "Existing user promoted to admin." });
  }

  const invite = await supabaseAdmin.auth.admin.inviteUserByEmail(body.email, {
    data: {
      role: "admin",
      full_name: body.fullName ?? "Admin",
    },
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth`,
  });

  if (invite.error) {
    return NextResponse.json({ error: invite.error.message }, { status: 500 });
  }

  if (invite.data.user) {
    await supabaseAdmin.from("profiles").upsert({
      id: invite.data.user.id,
      full_name: body.fullName ?? "Admin",
      role: "admin",
    });
  }

  return NextResponse.json({ ok: true, message: "Admin invite sent by email." });
}

