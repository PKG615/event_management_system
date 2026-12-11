/**
 * FILE: HTTP interceptor that runs for every call to the backend.
 */
import { HttpInterceptorFn, HttpResponse } from "@angular/common/http";
import { inject } from "@angular/core";
import { map } from "rxjs";
import {
  API_BASE,
  mapStringsDeep,
  normalizeLegacyAssetUrl,
  toAbsoluteAssetUrl,
  toStoredAssetUrl,
} from "./api.config";
import { AuthStore } from "./auth.store";

/**
 * Applies to backend calls only:
 *  - attaches the org/admin bearer token (never to third-party hosts)
 *  - sends cookies (CORS credentials) and the CSRF marker header
 *  - converts uploaded-file URLs: relative -> absolute on responses, absolute -> relative on requests
 */
/**
 * WHAT:  Adds the Bearer token (organization or admin by URL), X-Requested-With and credentials; converts asset URLs both ways.
 * WHY:   Pages never handle tokens or URL formats themselves. Third-party URLs are untouched so tokens never leak.
 * WHERE: Registered in app.config.ts via provideHttpClient(withInterceptors(...)).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_BASE)) {
    return next(req);
  }

  const auth = inject(AuthStore);
  const isAdminApi = req.url.startsWith(`${API_BASE}/admin`);
  const token = isAdminApi ? auth.getAdminToken() : auth.getOrgToken();

  let headers = req.headers.set("X-Requested-With", "XMLHttpRequest");
  if (token && !headers.has("Authorization")) {
    headers = headers.set("Authorization", `Bearer ${token}`);
  }

  const body =
    req.body !== null &&
    typeof req.body === "object" &&
    !(req.body instanceof FormData)
      ? mapStringsDeep(req.body, toStoredAssetUrl)
      : req.body;

  const cloned = req.clone({ withCredentials: true, headers, body });

  return next(cloned).pipe(
    map((event) => {
      if (
        event instanceof HttpResponse &&
        event.body !== null &&
        typeof event.body === "object"
      ) {
        return event.clone({
          body: mapStringsDeep(event.body, (v) =>
            toAbsoluteAssetUrl(normalizeLegacyAssetUrl(v)),
          ),
        });
      }
      return event;
    }),
  );
};
