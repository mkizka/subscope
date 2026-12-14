import type { IListWriter } from "@/app/server/application/interfaces/list-writer";

export interface ICreateListUseCase {
  execute: IListWriter["create"];
}

export const createListUseCaseFactory = ({
  listWriter,
}: {
  listWriter: IListWriter;
}): ICreateListUseCase => ({
  execute: (did, input) => listWriter.create(did, input),
});
