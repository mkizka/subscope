import type { IListWriter } from "@/app/server/application/interfaces/list-writer";

export interface IDeleteListUseCase {
  execute: IListWriter["delete"];
}

export const deleteListUseCaseFactory = ({
  listWriter,
}: {
  listWriter: IListWriter;
}): IDeleteListUseCase => ({
  execute: (did, rkey) => listWriter.delete(did, rkey),
});
