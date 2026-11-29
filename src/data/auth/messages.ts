export const AUTH_MESSAGES = {
  googleUnavailable: "Google sign-in isn't set up yet — use email.",
  appleUnavailable: "Apple sign-in isn't set up yet — use email.",
  invalidEmail: "Enter an email like name@example.com.",
  invalidRegistration: "Enter your name, a valid email and a password of at least 8 characters.",
  suspended: "This account has been suspended.",
} as const;

export const MIN_PASSWORD_LENGTH = 8;
