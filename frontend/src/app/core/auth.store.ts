/**
 * FILE: Signal-based session store for the organization and the platform admin (two independent sessions).
 * Tokens are kept in localStorage so a refresh keeps the user signed in; the server validates them on every call.
 */
import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import {
  computed,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
} from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { firstValueFrom } from "rxjs";
import type {
  Organization,
  OtpChannel,
  PendingVerification,
} from "../../shared/models";
import { API_BASE } from "./api.config";

const ORG_TOKEN_KEY = "eventforge.orgToken";
const ADMIN_TOKEN_KEY = "eventforge.adminToken";
const PENDING_KEY = "eventforge.pendingVerification";
const SUPPORT_KEY = "eventforge.supportSession";

/**
 * WHAT:  Reads/writes the "verification in progress" info (masked e-mail, channels) in sessionStorage.
 * WHY:   Lets the verify page survive a refresh. It holds no code and no token, and disappears when the tab closes.
 * WHERE: AuthStore.pendingVerification
 */
function readPending(): PendingVerification | null {
  try {
    const raw =
      typeof sessionStorage === "undefined"
        ? null
        : sessionStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as PendingVerification) : null;
  } catch {
    return null;
  }
}
function writePending(value: PendingVerification | null): void {
  try {
    if (typeof sessionStorage === "undefined") return;
    if (value) sessionStorage.setItem(PENDING_KEY, JSON.stringify(value));
    else sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // storage unavailable - the verify page simply will not survive a reload
  }
}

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

function readSupport(): { token: string; orgName: string } | null {
  try {
    if (typeof sessionStorage === "undefined") return null;
    const raw = sessionStorage.getItem(SUPPORT_KEY);
    return raw ? (JSON.parse(raw) as { token: string; orgName: string }) : null;
  } catch {
    return null;
  }
}

function writeSupport(value: { token: string; orgName: string } | null): void {
  try {
    if (typeof sessionStorage === "undefined") return;
    if (value) sessionStorage.setItem(SUPPORT_KEY, JSON.stringify(value));
    else sessionStorage.removeItem(SUPPORT_KEY);
  } catch {
    // storage unavailable: the support session simply will not survive a reload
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
  /** Admin "support session": a short-lived organization token kept only in this tab (sessionStorage), so a real organization login in the same browser is never overwritten. */
  private readonly supportSignal = signal<{ token: string; orgName: string } | null>(
    readSupport(),
  );
  private readonly orgTokenSignal = signal<string | null>(
    readSupport()?.token ?? readStored(ORG_TOKEN_KEY),
  );
  /** Set while a platform admin is working inside an organization's workspace. */
  readonly supportSession = this.supportSignal.asReadonly();
  private readonly orgCheckedSignal = signal(false);

  private readonly adminSignal = signal<AdminIdentity | null>(null);
  private readonly adminTokenSignal = signal<string | null>(
    readStored(ADMIN_TOKEN_KEY),
  );
  private readonly adminCheckedSignal = signal(false);

  private readonly pendingSignal = signal<PendingVerification | null>(
    readPending(),
  );
  /** Set while an account must still enter its OTP code(s). Read by the /verify page. */
  readonly pendingVerification = this.pendingSignal.asReadonly();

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
    if (this.supportSignal()) return; // a support token never touches the saved organization login
    writeStored(ORG_TOKEN_KEY, token);
  }

  /**
   * WHAT:  Asks the server for a support session of one organization and switches this tab into it.
   * WHY:   Lets a platform admin use the normal organization screens (events, page builder, forms, tickets, participants, profile) for any organization.
   * WHERE: admin-dashboard.ts "Manage" buttons.
   */
  async startSupportSession(organizationId: string): Promise<void> {
    const res = await firstValueFrom(
      this.http.post<{ token: string; organization: Organization }>(
        `${API_BASE}/admin/organizations/${organizationId}/support-session`,
        {},
      ),
    );
    const session = { token: res.token, orgName: res.organization.name };
    writeSupport(session);
    this.supportSignal.set(session);
    this.orgTokenSignal.set(res.token);
    this.orgSignal.set(res.organization);
    this.orgCheckedSignal.set(true);
  }

  /**
   * WHAT:  Leaves the support session and forgets its token (nothing is revoked on the server, so the organization's own sessions keep working).
   * WHERE: Support banner in workspace-shell.ts.
   */
  endSupportSession(): void {
    writeSupport(null);
    this.supportSignal.set(null);
    this.orgTokenSignal.set(readStored(ORG_TOKEN_KEY));
    this.orgSignal.set(null);
    this.orgCheckedSignal.set(false);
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
   * WHAT:  POST /auth/signup as multipart (fields + optional logo).
   * WHY:   When OTP verification is on (default) the server sends a code and returns no token: the result is { verificationRequired: true } and the page goes to /verify. If no OTP channel is enabled the session starts at once, as before.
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
  ): Promise<{ verificationRequired: boolean }> {
    const body = new FormData();
    Object.entries(payload).forEach(([key, value]) => body.append(key, value));
    if (logoFile) body.append("logo", logoFile, logoFile.name);
    const res = await firstValueFrom(
      this.http.post<
        Partial<PendingVerification> & {
          verificationRequired?: boolean;
          organization?: Organization;
          token?: string;
        }
      >(`${API_BASE}/auth/signup`, body),
    );
    if (res.verificationRequired) {
      this.setPending({
        email: res.email ?? payload.email,
        channels: res.channels ?? [],
        resendAfterSeconds: res.resendAfterSeconds ?? 60,
        emailDelivery: res.emailDelivery,
      });
      return { verificationRequired: true };
    }
    this.startOrgSession(res.organization!, res.token!);
    return { verificationRequired: false };
  }

  /**
   * WHAT:  POST /auth/login and stores the session.
   * WHY:   Organization sign-in. If the password is right but the account is not verified yet, the server has sent a new code and answers NOT_VERIFIED: this method then stores the pending state and returns null so the page opens /verify.
   * WHERE: pages/auth/login.ts
   */
  async login(email: string, password: string): Promise<Organization | null> {
    try {
      const res = await firstValueFrom(
        this.http.post<{ organization: Organization; token: string }>(
          `${API_BASE}/auth/login`,
          { email, password },
        ),
      );
      this.startOrgSession(res.organization, res.token);
      return res.organization;
    } catch (err) {
      const apiError =
        err instanceof HttpErrorResponse
          ? (err.error as { error?: { code?: string; details?: PendingVerification } } | null)?.error
          : undefined;
      if (apiError?.code === "NOT_VERIFIED" && apiError.details) {
        this.setPending(apiError.details);
        return null;
      }
      throw err;
    }
  }

  /**
   * WHAT:  POST /auth/otp/verify for one channel (email or phone).
   * WHY:   When every required channel is verified the server returns the token: the session starts and the pending state is cleared. Otherwise the pending state is refreshed so the page shows what is still missing.
   * WHERE: pages/auth/verify-otp.ts
   */
  async verifyOtp(
    channel: OtpChannel,
    code: string,
  ): Promise<{ complete: boolean }> {
    const pending = this.pendingSignal();
    if (!pending) throw new Error("There is no verification in progress.");
    const res = await firstValueFrom(
      this.http.post<{
        complete: boolean;
        token?: string;
        organization?: Organization;
        channels?: PendingVerification["channels"];
      }>(`${API_BASE}/auth/otp/verify`, { email: pending.email, channel, code }),
    );
    if (res.complete && res.token && res.organization) {
      this.startOrgSession(res.organization, res.token);
      this.setPending(null);
      return { complete: true };
    }
    this.setPending({ ...pending, channels: res.channels ?? pending.channels });
    return { complete: false };
  }

  /**
   * WHAT:  POST /auth/otp/resend for one channel. Returns how many seconds the person must wait before asking again.
   * WHY:   Codes expire after 10 minutes and the server limits how often they can be re-sent.
   * WHERE: Resend button on pages/auth/verify-otp.ts
   */
  async resendOtp(channel: OtpChannel): Promise<number> {
    const pending = this.pendingSignal();
    if (!pending) throw new Error("There is no verification in progress.");
    const res = await firstValueFrom(
      this.http.post<{ resendAfterSeconds: number }>(
        `${API_BASE}/auth/otp/resend`,
        { email: pending.email, channel },
      ),
    );
    return res.resendAfterSeconds;
  }

  /**
   * WHAT:  Forgets the verification in progress (e.g. "use a different email").
   * WHERE: pages/auth/verify-otp.ts
   */
  cancelVerification(): void {
    this.setPending(null);
  }

  private setPending(value: PendingVerification | null): void {
    this.pendingSignal.set(value);
    writePending(value);
  }

  private startOrgSession(organization: Organization, token: string): void {
    this.orgSignal.set(organization);
    this.setOrgToken(token);
    this.orgCheckedSignal.set(true);
  }

  /**
   * WHAT:  POST /auth/logout (revokes tokens on the server) and clears local state.
   * WHY:   Real sign-out.
   * WHERE: workspace-shell.ts
   */
  async logout(): Promise<void> {
    if (this.supportSignal()) {
      // Never revoke the organization's real sessions from a support session.
      this.endSupportSession();
      return;
    }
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
