/**
 * FILE: Signal-based session store for the organization and the platform admin (two independent sessions).
 * Tokens are kept in localStorage so a refresh keeps the user signed in; the server validates them on every call.
 */
import { HttpClient } from "@angular/common/http";
import {
  computed,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
} from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { firstValueFrom } from "rxjs";
import type { Organization } from "../../shared/models";
import { API_BASE } from "./api.config";

const ORG_TOKEN_KEY = "eventforge.orgToken";
const ADMIN_TOKEN_KEY = "eventforge.adminToken";

/**
 * WHAT:  Reads a value from localStorage safely.
 * WHY:   Private browsing or SSR can make localStorage unavailable.
 * WHERE: AuthStore token signals.
 */
function readStored(key: string): string | null {
  try {
    return typeof localStorage === "undefined"
      ? null
      : localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * WHAT:  Writes or removes a localStorage value safely.
 * WHY:   Same reason; failure only means the session will not survive a reload.
 * WHERE: setOrgToken, setAdminToken.
 */
function writeStored(key: string, value: string | null): void {
  try {
    if (typeof localStorage === "undefined") return;
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // storage unavailable (private mode / blocked) - session simply won't survive a reload
  }
}

/**
 * WHAT:  Shape of the signed-in admin (id, email).
 * WHY:   Typed admin session.
 * WHERE: AuthStore.
 */
export interface AdminIdentity {
  id: string;
  email: string;
}

@Injectable({ providedIn: "root" })
/**
 * WHAT:  Holds who is signed in and offers login/signup/logout/profile calls.
 * WHY:   One shared source of truth for guards, header menus and pages.
 * WHERE: Injected by guards.ts, pages/auth/*, workspace-shell, dashboard, organization-profile, admin pages.
 */
export class AuthStore {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly orgSignal = signal<Organization | null>(null);
  private readonly orgTokenSignal = signal<string | null>(
    readStored(ORG_TOKEN_KEY),
  );
  private readonly orgCheckedSignal = signal(false);

  private readonly adminSignal = signal<AdminIdentity | null>(null);
  private readonly adminTokenSignal = signal<string | null>(
    readStored(ADMIN_TOKEN_KEY),
  );
  private readonly adminCheckedSignal = signal(false);

  readonly organization = this.orgSignal.asReadonly();
  readonly isOrgAuthenticated = computed(() => this.orgSignal() !== null);
  readonly orgChecked = this.orgCheckedSignal.asReadonly();

  readonly admin = this.adminSignal.asReadonly();
  readonly isAdminAuthenticated = computed(() => this.adminSignal() !== null);
  readonly adminChecked = this.adminCheckedSignal.asReadonly();

  /**
   * WHAT:  Stores or clears the organization token (signal + localStorage).
   * WHY:   Keeps the session after a page refresh.
   * WHERE: login(), signup(), logout() and session check in this file
   */
  private setOrgToken(token: string | null): void {
    this.orgTokenSignal.set(token);
    writeStored(ORG_TOKEN_KEY, token);
  }

  /**
   * WHAT:  Stores or clears the admin token (signal + localStorage).
   * WHY:   Admin and organization sessions are independent.
   * WHERE: admin login/logout and session check in this file
   */
  private setAdminToken(token: string | null): void {
    this.adminTokenSignal.set(token);
    writeStored(ADMIN_TOKEN_KEY, token);
  }

  /**
   * WHAT:  Returns the organization token.
   * WHY:   Read by the interceptor.
   * WHERE: auth.interceptor.ts
   */
  getOrgToken(): string | null {
    return this.orgTokenSignal();
  }

  /**
   * WHAT:  Returns the admin token.
   * WHY:   Read by the interceptor for /admin URLs.
   * WHERE: auth.interceptor.ts
   */
  getAdminToken(): string | null {
    return this.adminTokenSignal();
  }

  /**
   * WHAT:  Calls GET /auth/me once to confirm the stored token is still valid.
   * WHY:   Restores the session after refresh and clears an expired token.
   * WHERE: orgAuthGuard, home.ts.
   */
  async ensureOrgSessionChecked(): Promise<Organization | null> {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }
    if (this.orgCheckedSignal()) {
      return this.orgSignal();
    }
    try {
      const res = await firstValueFrom(
        this.http.get<{ organization: Organization }>(`${API_BASE}/auth/me`),
      );
      this.orgSignal.set(res.organization);
    } catch {
      this.orgSignal.set(null);
      this.setOrgToken(null);
    } finally {
      this.orgCheckedSignal.set(true);
    }
    return this.orgSignal();
  }

  /**
   * WHAT:  Calls GET /admin/auth/me once.
   * WHY:   Admin version of the check above.
   * WHERE: adminAuthGuard.
   */
  async ensureAdminSessionChecked(): Promise<AdminIdentity | null> {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }
    if (this.adminCheckedSignal()) {
      return this.adminSignal();
    }
    try {
      const res = await firstValueFrom(
        this.http.get<{ admin: AdminIdentity }>(`${API_BASE}/admin/auth/me`),
      );
      this.adminSignal.set(res.admin);
    } catch {
      this.adminSignal.set(null);
      this.setAdminToken(null);
    } finally {
      this.adminCheckedSignal.set(true);
    }
    return this.adminSignal();
  }

  /**
   * WHAT:  POST /auth/signup as multipart (fields + optional logo), then stores the session.
   * WHY:   Logo and details are sent together so a new account does not need a token first.
   * WHERE: pages/auth/signup.ts
   */
  async signup(
    payload: {
      name: string;
      email: string;
      phone: string;
      password: string;
      description: string;
    },
    logoFile?: File | null,
  ): Promise<Organization> {
    const body = new FormData();
    Object.entries(payload).forEach(([key, value]) => body.append(key, value));
    if (logoFile) body.append("logo", logoFile, logoFile.name);
    const res = await firstValueFrom(
      this.http.post<{ organization: Organization; token: string }>(
        `${API_BASE}/auth/signup`,
        body,
      ),
    );
    this.orgSignal.set(res.organization);
    this.setOrgToken(res.token);
    this.orgCheckedSignal.set(true);
    return res.organization;
  }

  /**
   * WHAT:  POST /auth/login and stores the session.
   * WHY:   Organization sign-in.
   * WHERE: pages/auth/login.ts
   */
  async login(email: string, password: string): Promise<Organization> {
    const res = await firstValueFrom(
      this.http.post<{ organization: Organization; token: string }>(
        `${API_BASE}/auth/login`,
        { email, password },
      ),
    );
    this.orgSignal.set(res.organization);
    this.setOrgToken(res.token);
    this.orgCheckedSignal.set(true);
    return res.organization;
  }

  /**
   * WHAT:  POST /auth/logout (revokes tokens on the server) and clears local state.
   * WHY:   Real sign-out.
   * WHERE: workspace-shell.ts
   */
  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${API_BASE}/auth/logout`, {}));
    } catch {
      // ignore logout error
    }
    this.orgSignal.set(null);
    this.setOrgToken(null);
  }

  /**
   * WHAT:  PATCH /organizations/me and refreshes the stored organization.
   * WHY:   Profile page save.
   * WHERE: pages/organization/organization-profile.ts
   */
  async updateProfile(payload: {
    name: string;
    phone: string;
    description: string;
    logoUrl: string;
  }): Promise<Organization> {
    const res = await firstValueFrom(
      this.http.patch<{ organization: Organization }>(
        `${API_BASE}/organizations/me`,
        payload,
      ),
    );
    this.orgSignal.set(res.organization);
    return res.organization;
  }

  /**
   * WHAT:  GET /admin/auth/status.
   * WHY:   Shows whether an admin exists.
   * WHERE: pages/admin/admin-login.ts
   */
  async getAdminStatus(): Promise<{
    configured: boolean;
    mode: "env" | "claimed" | "unclaimed";
  }> {
    return firstValueFrom(
      this.http.get<{
        configured: boolean;
        mode: "env" | "claimed" | "unclaimed";
      }>(`${API_BASE}/admin/auth/status`),
    );
  }

  /**
   * WHAT:  Legacy call to POST /admin/auth/claim.
   * WHY:   The backend intentionally has no public claim route (admins come from `npm run admin:create`), so this will return 404.
   * WHERE: Not used by the current admin login flow.
   */
  async claimAdmin(email: string, password: string): Promise<AdminIdentity> {
    const res = await firstValueFrom(
      this.http.post<{ admin: AdminIdentity; token: string }>(
        `${API_BASE}/admin/auth/claim`,
        { email, password },
      ),
    );
    this.adminSignal.set(res.admin);
    this.setAdminToken(res.token);
    this.adminCheckedSignal.set(true);
    return res.admin;
  }

  /**
   * WHAT:  POST /admin/auth/login and stores the admin session.
   * WHY:   Admin sign-in.
   * WHERE: pages/admin/admin-login.ts
   */
  async adminLogin(email: string, password: string): Promise<AdminIdentity> {
    const res = await firstValueFrom(
      this.http.post<{ admin: AdminIdentity; token: string }>(
        `${API_BASE}/admin/auth/login`,
        { email, password },
      ),
    );
    this.adminSignal.set(res.admin);
    this.setAdminToken(res.token);
    this.adminCheckedSignal.set(true);
    return res.admin;
  }

  /**
   * WHAT:  POST /admin/auth/logout and clears admin state.
   * WHY:   Admin sign-out.
   * WHERE: pages/admin/admin-dashboard.ts
   */
  async adminLogout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${API_BASE}/admin/auth/logout`, {}));
    } catch {
      // ignore
    }
    this.adminSignal.set(null);
    this.setAdminToken(null);
  }
}
