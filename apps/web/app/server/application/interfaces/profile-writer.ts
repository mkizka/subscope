export interface IProfileWriter {
  update: (
    did: string,
    input: { displayName?: string; description?: string },
  ) => Promise<void>;
}
