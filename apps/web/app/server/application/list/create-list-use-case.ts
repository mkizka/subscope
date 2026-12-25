import type { IListWriter } from "@/app/server/application/interfaces/list-writer";

export const createListUseCaseFactory = ({
  listWriter,
}: {
  listWriter: IListWriter;
}) => ({
  execute: (did: string, input: Parameters<IListWriter["create"]>[1]) =>
    listWriter.create(did, input),
});
