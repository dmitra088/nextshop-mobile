export const APP_ERROR_KINDS = [
  "network",
  "timeout",
  "unavailable",
  "not_found",
  "unauthorized",
  "invalid_credentials",
  "not_invited",
  "exists",
  "account_not_linked",
  "rate_limited",
  "provider_unavailable",
  "cancelled",
  "validation",
  "unknown",
] as const;

export type AppErrorKind = (typeof APP_ERROR_KINDS)[number];

const UNREACHABLE = "Can't reach NextShop. Check your connection and try again.";

export const ERROR_MESSAGES = {
  network: UNREACHABLE,
  timeout: UNREACHABLE,
  unavailable: "NextShop is having trouble right now. Try again in a moment.",
  not_found: "We couldn't find what you were looking for.",
  unauthorized: "Your session has ended. Sign in again.",
  invalid_credentials: "That email and password don't match.",
  not_invited: "NextShop is invite-only right now. Ask the shop owner to add your email.",
  exists: "There's already an account with that email. Sign in instead.",
  account_not_linked: "That email uses a password — sign in with email instead.",
  rate_limited: "Too many attempts. Wait a moment and try again.",
  provider_unavailable: "That sign-in option isn't set up yet — use email.",
  cancelled: "Cancelled.",
  validation: "Check the details and try again.",
  unknown: "Something went wrong. Please try again.",
} as const satisfies Record<AppErrorKind, string>;

export type AppErrorOptions = {
  message?: string;
  status?: number;
  code?: string;
  detail?: string;
  cause?: unknown;
};

export class AppError extends Error {
  readonly kind: AppErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly detail?: string;

  constructor(kind: AppErrorKind, options: AppErrorOptions = {}) {
    super(options.message ?? ERROR_MESSAGES[kind], { cause: options.cause });
    this.name = "AppError";
    this.kind = kind;
    this.status = options.status;
    this.code = options.code;
    this.detail = options.detail;
  }
}

const KINDS: ReadonlySet<string> = new Set(APP_ERROR_KINDS);

function looksLikeAppError(error: unknown): error is AppError {
  if (error instanceof AppError) return true;
  return (
    error instanceof Error &&
    error.name === "AppError" &&
    "kind" in error &&
    typeof error.kind === "string" &&
    KINDS.has(error.kind)
  );
}

export const isAppError = (error: unknown, kind?: AppErrorKind): error is AppError =>
  looksLikeAppError(error) && (kind === undefined || error.kind === kind);

export const toAppError = (error: unknown): AppError =>
  isAppError(error) ? error : new AppError("unknown", { cause: error });

type UnauthorizedHandler = (token: string) => void;

let unauthorizedHandler: UnauthorizedHandler | undefined;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | undefined) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = undefined;
  };
}

export function reportUnauthorized(token: string) {
  try {
    unauthorizedHandler?.(token);
  } catch (error) {
    console.error(error);
  }
}
