import type { ISubscopeWriter } from "@/app/server/application/interfaces/subscope-writer";

import type { memberDataServiceFactory } from "./member-data-service";

export const leaveMemberUseCaseFactory = ({
  subscopeWriter,
  memberDataService,
}: {
  subscopeWriter: ISubscopeWriter;
  memberDataService: ReturnType<typeof memberDataServiceFactory>;
}) => ({
  async execute(did: string) {
    await subscopeWriter.unsubscribe(did);
    await memberDataService.clear(did);
  },
});
