import type { IListWriter } from "@/app/server/application/interfaces/list-writer";

export interface IUpdateListUseCase {
  execute: IListWriter["update"];
}

export const updateListUseCaseFactory = ({
  listWriter,
}: {
  listWriter: IListWriter;
}): IUpdateListUseCase => ({
  execute: (did, params) => listWriter.update(did, params),
});
