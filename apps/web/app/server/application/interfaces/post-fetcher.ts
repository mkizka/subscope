export interface IPostFetcher {
  exists: (did: string, uri: string) => Promise<boolean>;
}
