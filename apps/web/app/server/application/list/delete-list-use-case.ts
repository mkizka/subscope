import type { IListWriter } from "@/app/server/application/interfaces/list-writer";

export const deleteListUseCaseFactory = ({
  listWriter,
}: {
  listWriter: IListWriter;
}) => ({
  execute: (did: string, rkey: string) => listWriter.delete(did, rkey),
});
