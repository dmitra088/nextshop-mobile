const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+$/;

export const looksLikeEmail = (email: string) => EMAIL_PATTERN.test(email.trim());

export const PASSWORD_REQUIRED = "Enter your password.";
