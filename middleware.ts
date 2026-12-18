import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cleanPermissions, pagePermission } from "@/lib/team-permissions";

/** Permissions of an active team user, or null. Read with the service key (team_members is server-only). */
async function teamPermissions(userId: string, email: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  try {
    const filter = encodeURIComponent(`(user_id.eq.${userId},email.eq.${email})`);
    const res = await fetch(`${url}/rest/v1/team_members?select=permissions,active&or=${filter}&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as { permissions: string[]; active: boolean }[];
    const row = rows[0];
    return row && row.active ? cleanPermissions(row.permissions) : null;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (
          cookiesToSet: { name: string; value: string; options: CookieOptions }[],
        ) => {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isAdminRoute = path.startsWith("/admin");
  const isAdminLogin = path === "/admin/login";
  const isPortalRoute = path.startsWith("/portal");
  const isPortalAuth = path === "/portal/login" || path === "/portal/signup";
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
  const email = user?.email?.toLowerCase();

  const isOwner = Boolean(email && email === adminEmail);
  const teamAccess = user && email && !isOwner && (isAdminRoute || isAdminLogin) ? await teamPermissions(user.id, email) : null;
  const isStaff = isOwner || Boolean(teamAccess);

  if (isAdminRoute && !isAdminLogin) {
    if (!user || !isStaff) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("next", path);
      return NextResponse.redirect(url);
    }
    // Team users only open the pages their access allows.
    if (!isOwner && teamAccess && !teamAccess.includes(pagePermission(path))) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "?denied=1";
      return NextResponse.redirect(url);
    }
  }

  if (isAdminLogin && isStaff) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    return NextResponse.redirect(url);
  }

  if (isPortalRoute && !isPortalAuth && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/portal/login";
    return NextResponse.redirect(url);
  }

  if (isPortalAuth && user && email !== adminEmail) {
    const url = request.nextUrl.clone();
    const next = request.nextUrl.searchParams.get("next");
    url.pathname = next?.startsWith("/") ? next : "/portal";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (path === "/ptw/standard" && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/portal/signup";
    url.searchParams.set("next", "/ptw/standard");
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/portal/:path*", "/ptw/standard"],
};
