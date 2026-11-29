export type ProviderProfile = { email?: string; name?: string };

const MAX_PROFILES = 4;

const profiles = new Map<string, ProviderProfile>();

export function rememberProviderProfile(token: string, profile: ProviderProfile) {
  profiles.delete(token);
  profiles.set(token, profile);
  for (const oldest of profiles.keys()) {
    if (profiles.size <= MAX_PROFILES) break;
    profiles.delete(oldest);
  }
}

export const providerProfile = (token: string) => profiles.get(token);
