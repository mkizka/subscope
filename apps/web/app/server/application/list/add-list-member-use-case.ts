import type { AtIdentifierString, AtUriString } from "@atproto/syntax";

import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IListWriter } from "@/app/server/application/interfaces/list-writer";

export const addListMemberUseCaseFactory = ({
  accountFetcher,
  listWriter,
}: {
  accountFetcher: IAccountFetcher;
  listWriter: IListWriter;
}) => ({
  async execute(
    did: string,
    { listUri, handle }: { listUri: AtUriString; handle: AtIdentifierString },
  ): Promise<void> {
    const profile = await accountFetcher.findProfile(did, handle);
    await listWriter.addMember(did, { listUri, subject: profile.did });
  },
});
