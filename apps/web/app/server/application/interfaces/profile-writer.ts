export interface IProfileWriter {
  update: (
    did: string,
    input: {
      displayName?: string;
      description?: string;
      avatar?: File;
      banner?: File;
    },
  ) => Promise<void>;
}
