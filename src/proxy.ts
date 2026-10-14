import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE,
  localizedPath,
  negotiateLocale,
  stripLocale,
} from "@/lib/i18n/config";

const PROTECTED_PATH = /^\/account(?:\/|$)/;
const NON_PAGE_PREFIXES = ["/api", "/trpc", "/_", "/.well-known"];
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * The saved or browser language only applies to unprefixed (English) URLs reached from outside the site:
 * typed, bookmarked or linked. Links inside the site, iframes and router fetches keep the URL's language.
 */
function arrivesFromOutside(request: NextRequest) {
  const destination = request.headers.get("sec-fetch-dest");
  return (destination === null || destination === "document") && request.headers.get("sec-fetch-site") !== "same-origin";
}

export default clerkMiddleware(async (auth, request) => {
  const { pathname, search } = request.nextUrl;
  if (NON_PAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return;

  const firstSegment = pathname.split("/")[1];
  const urlLocale = isLocale(firstSegment) ? firstSegment : null;
  const publicPath = stripLocale(pathname);

  // English has no prefix; /en/... is an old or explicit English link, so it also counts as a language choice.
  if (urlLocale === defaultLocale) {
    const url = request.nextUrl.clone();
    url.pathname = publicPath;
    const response = NextResponse.redirect(url, 308);
    response.cookies.set(LOCALE_COOKIE, defaultLocale, { path: "/", maxAge: ONE_YEAR_SECONDS, sameSite: "lax" });
    return response;
  }

  if (!urlLocale && arrivesFromOutside(request)) {
    // An explicit choice from the language switcher wins over the browser/system language.
    const preferred = request.cookies.get(LOCALE_COOKIE)?.value;
    const locale = isLocale(preferred) ? preferred : negotiateLocale(request.headers.get("accept-language"));
    if (locale !== defaultLocale) {
      const url = request.nextUrl.clone();
      url.pathname = localizedPath(locale, pathname);
      return NextResponse.redirect(url);
    }
  }

  if (PROTECTED_PATH.test(publicPath)) {
    const { userId } = await auth();
    if (!userId) {
      const signIn = new URL(localizedPath(urlLocale ?? defaultLocale, "/sign-in"), request.url);
      signIn.searchParams.set("redirect_url", `${pathname}${search}`);
      return NextResponse.redirect(signIn);
    }
  }

  if (!urlLocale) {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|txt|xml|mp4|webm)).*)",
    "/(api|trpc)(.*)",
  ],
};
