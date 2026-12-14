export type LinkCard = {
  title: string;
  description: string;
  thumb?: Blob;
};

export interface ILinkCardFetcher {
  find: (url: string) => Promise<LinkCard | undefined>;
}
