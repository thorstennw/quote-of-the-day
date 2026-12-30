const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match. Check both and try again.",
  INVALID_EMAIL: "Enter a valid email address.",
  PASSWORD_TOO_SHORT: "Choose a longer password.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "This email already has an account. Sign in instead.",
  INVALID_TOKEN: "This link has expired or was already used. Send yourself a new one.",
  TOKEN_EXPIRED: "This link has expired or was already used. Send yourself a new one.",
  over_request_rate_limit: "Too many requests. Wait a minute and try again.",
};
const UNREACHABLE = "Can't reach the server. Check your connection and try again.";
const UNKNOWN = "That didn't work. Try again in a moment.";
const NETWORK_FAILURE_STATUS = 0;

export function authErrorMessage(error: { code?: string; status?: number }): string {
  if (error.status === NETWORK_FAILURE_STATUS) return UNREACHABLE;
  return (error.code && MESSAGES[error.code]) || UNKNOWN;
}
