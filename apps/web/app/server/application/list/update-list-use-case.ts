import type { IListWriter } from "@/app/server/application/interfaces/list-writer";

export const updateListUseCaseFactory = ({
  listWriter,
}: {
  listWriter: IListWriter;
}) => ({
  execute: (did: string, params: Parameters<IListWriter["update"]>[1]) =>
    listWriter.update(did, params),
});
