import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const candidatePrefix = "/candidate";
const interviewerPrefix = "/interviewer";
const adminPrefix = "/admin";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://placeholder.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "placeholder-anon-key",
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/auth", request.url));
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const pathname = request.nextUrl.pathname;
  if (pathname.startsWith(candidatePrefix) && profile?.role !== "candidate") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (pathname.startsWith(interviewerPrefix) && profile?.role !== "interviewer") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (pathname.startsWith(adminPrefix) && profile?.role !== "admin") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/candidate/:path*", "/interviewer/:path*", "/admin/:path*"],
};

