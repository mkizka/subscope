import type { Did } from "@atproto/did";
import type { UriString } from "@atproto/syntax";

export interface IAssetUrlBuilder {
  getAvatarUrl: (accountDid: Did, cid: string) => UriString;
  getBannerUrl: (accountDid: Did, cid: string) => UriString;
  getFeedThumbnailUrl: (accountDid: Did, cid: string) => UriString;
  getFeedFullsizeUrl: (accountDid: Did, cid: string) => UriString;
  getVideoPlaylistUrl: (accountDid: Did, cid: string) => UriString;
  getVideoThumbnailUrl: (accountDid: Did, cid: string) => UriString;
}
