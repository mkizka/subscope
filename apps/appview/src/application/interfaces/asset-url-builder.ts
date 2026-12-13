import type { UriString } from "@atproto/syntax";

export interface IAssetUrlBuilder {
  getAvatarUrl: (accountDid: string, cid: string) => UriString;
  getBannerUrl: (accountDid: string, cid: string) => UriString;
  getFeedThumbnailUrl: (accountDid: string, cid: string) => UriString;
  getFeedFullsizeUrl: (accountDid: string, cid: string) => UriString;
  getVideoPlaylistUrl: (accountDid: string, cid: string) => UriString;
  getVideoThumbnailUrl: (accountDid: string, cid: string) => UriString;
}
