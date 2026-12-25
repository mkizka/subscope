import type { IListWriter } from "@/app/server/application/interfaces/list-writer";

export const removeListMemberUseCaseFactory = ({
  listWriter,
}: {
  listWriter: IListWriter;
}) => ({
  execute: (did: string, listItemUri: string) =>
    listWriter.removeMember(did, listItemUri),
});
