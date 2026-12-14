import type { IListWriter } from "@/app/server/application/interfaces/list-writer";

export interface IRemoveListMemberUseCase {
  execute: IListWriter["removeMember"];
}

export const removeListMemberUseCaseFactory = ({
  listWriter,
}: {
  listWriter: IListWriter;
}): IRemoveListMemberUseCase => ({
  execute: (did, listItemUri) => listWriter.removeMember(did, listItemUri),
});
