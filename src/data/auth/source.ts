import type { AuthProvider, Session, User } from "@/domain/types";

export type AppleCredential = { identityToken: string; nonce: string; name?: string };

export type ProfileChanges = { name: string };

export type AuthSource = {
  signInWithEmail(email: string, password: string): Promise<Session>;
  register(name: string, email: string, password: string): Promise<Session>;
  requestPasswordReset(email: string): Promise<void>;
  signInWithGoogle(idToken: string): Promise<Session>;
  signInWithApple(credential: AppleCredential): Promise<Session>;
  getSession(token: string): Promise<Session | null>;
  signOut(token: string): Promise<void>;
  updateProfile(token: string, changes: ProfileChanges): Promise<User>;
  listConnectedAccounts(token: string): Promise<AuthProvider[]>;
};
