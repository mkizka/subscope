import type { AtIdentifierString, AtUriString } from "@atproto/syntax";

import type { IAccountFetcher } from "@/app/server/application/interfaces/account-fetcher";
import type { IListCommand } from "@/app/server/application/interfaces/list-command";

export interface IAddListMemberUseCase {
  execute: (
    did: string,
    params: { listUri: AtUriString; handle: AtIdentifierString },
  ) => Promise<void>;
}

export const addListMemberUseCaseFactory = ({
  accountFetcher,
  listCommand,
}: {
  accountFetcher: IAccountFetcher;
  listCommand: IListCommand;
}): IAddListMemberUseCase => ({
  async execute(did, { listUri, handle }) {
    const profile = await accountFetcher.findProfile(did, handle);
    await listCommand.addMember(did, { listUri, subject: profile.did });
  },
});
