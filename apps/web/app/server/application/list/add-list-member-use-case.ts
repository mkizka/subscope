import type { AtIdentifierString, AtUriString } from "@atproto/syntax";

import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IListWriter } from "@/app/server/application/interfaces/list-writer";

export interface IAddListMemberUseCase {
  execute: (
    did: string,
    params: { listUri: AtUriString; handle: AtIdentifierString },
  ) => Promise<void>;
}

export const addListMemberUseCaseFactory = ({
  accountFetcher,
  listWriter,
}: {
  accountFetcher: IAccountFetcher;
  listWriter: IListWriter;
}): IAddListMemberUseCase => ({
  async execute(did, { listUri, handle }) {
    const profile = await accountFetcher.findProfile(did, handle);
    await listWriter.addMember(did, { listUri, subject: profile.did });
  },
});
