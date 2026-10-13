import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isLocale, LOCALE_COOKIE, negotiateLocale } from "@/lib/i18n/config";

const PROTECTED_PATH = /^\/[a-z]{2}\/account(?:\/|$)/;
const NON_PAGE_PREFIXES = ["/api", "/trpc", "/_", "/.well-known"];

export default clerkMiddleware(async (auth, request) => {
  const { pathname, search } = request.nextUrl;
  if (NON_PAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return;

  const firstSegment = pathname.split("/")[1];

  if (!isLocale(firstSegment)) {
    // An explicit choice from the language switcher wins over the browser/system language.
    const preferred = request.cookies.get(LOCALE_COOKIE)?.value;
    const locale = isLocale(preferred) ? preferred : negotiateLocale(request.headers.get("accept-language"));
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  if (PROTECTED_PATH.test(pathname)) {
    const { userId } = await auth();
    if (!userId) {
      const signIn = new URL(`/${firstSegment}/sign-in`, request.url);
      signIn.searchParams.set("redirect_url", `${pathname}${search}`);
      return NextResponse.redirect(signIn);
    }
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|txt|xml|mp4|webm)).*)",
    "/(api|trpc)(.*)",
  ],
};
