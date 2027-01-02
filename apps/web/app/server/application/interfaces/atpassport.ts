export interface IAtPassport {
  // 戻り値は @passport のURLと Set-Cookie ヘッダーの値
  start: (options: {
    readonly: boolean;
  }) => Promise<{ url: string; setCookie: string }>;
  // Cookieと一致しない戻り、キャンセル、不正な戻りは null
  finish: (
    url: string,
    cookieHeader: string | null,
  ) => Promise<{ handle: string; readonly: boolean } | null>;
}
