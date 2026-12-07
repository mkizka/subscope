export interface IMemberCache {
  has: (did: string) => Promise<boolean>;
  add: (did: string) => Promise<void>;
  delete: (did: string) => Promise<void>;
}
