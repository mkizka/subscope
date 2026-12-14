export type LinkCard = {
  title: string;
  description: string;
  thumb?: Blob;
};

export interface ILinkCardQuery {
  find: (url: string) => Promise<LinkCard | undefined>;
}
