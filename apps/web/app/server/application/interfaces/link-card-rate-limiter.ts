export interface ILinkCardRateLimiter {
  consume: (did: string) => Promise<boolean>;
}
