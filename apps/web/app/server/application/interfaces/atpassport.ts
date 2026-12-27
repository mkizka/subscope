export interface IAtPassport {
  // 戻り値は @passport のURLと Set-Cookie ヘッダーの値
  start: (options: {
    readonly: boolean;
    register: boolean;
  }) => Promise<{ url: string; setCookie: string }>;
  // Cookieと一致しない戻りや、ハンドルを含まない戻りは null
  finish: (
    url: string,
    cookieHeader: string | null,
  ) => Promise<{ handle: string; readonly: boolean; register: boolean } | null>;
}
