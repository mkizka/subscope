import "@/app/app.css";
import "./preview.css";

import type { Preview } from "@storybook/react-vite";
import { QueryClientProvider } from "@tanstack/react-query";
import { createRoutesStub } from "react-router";

import type { loader as followedAccountsLoader } from "@/app/routes/api.followed-accounts";
import type { loader as meLoader } from "@/app/routes/api.me";
import type { loader as unreadCountLoader } from "@/app/routes/api.notifications.unread-count";
import type { loader as serverInfoLoader } from "@/app/routes/api.server-info";
import type { loader as serverMembersLoader } from "@/app/routes/api.server-members";

import { alice, bob, type Data, queryClient } from "./query-client";

const preview: Preview = {
  beforeEach: () => {
    queryClient.clear();
    queryClient.setQueryData<NonNullable<Data<typeof meLoader>>>(["me"], {
      did: alice.did,
      avatarUrl: undefined,
      handle: alice.handle,
      isAdmin: true,
      canWrite: true,
      accountUrl: "https://bsky.social/account",
    });
    queryClient.setQueryData<Data<typeof unreadCountLoader>>(
      ["notifications", "unread-count"],
      { count: 2 },
    );
    queryClient.setQueryData<Data<typeof serverMembersLoader>>(
      ["clientServerMembers", ""],
      {
        serverMembers: [
          { ...alice, isAdmin: true },
          { did: "did:plc:carol", handle: "handle.invalid", isAdmin: false },
        ],
      },
    );
    queryClient.setQueryData<Data<typeof followedAccountsLoader>>(
      ["followedAccounts", ""],
      {
        accounts: [
          { ...bob, memberFollowersCount: 3 },
          { ...alice, memberFollowersCount: 1 },
          {
            did: "did:plc:carol",
            handle: "handle.invalid",
            memberFollowersCount: 0,
          },
        ],
      },
    );
    queryClient.setQueryData<Data<typeof serverInfoLoader>>(["server"], {
      serviceDid: "did:web:subsco.me",
      operator: undefined,
    });
  },
  decorators: [
    (Story, { parameters }) => {
      /* eslint-disable @typescript-eslint/no-unsafe-argument */
      const Stub = createRoutesStub([
        {
          id: "root",
          path: "*",
          ...parameters.route,
          Component: Story,
          action: () => null,
        },
      ]);
      /* eslint-enable @typescript-eslint/no-unsafe-argument */
      return (
        <QueryClientProvider client={queryClient}>
          <Stub
            initialEntries={[parameters.path ?? "/"]}
            hydrationData={{
              loaderData: { root: { serverDid: "did:web:subsco.me" } },
            }}
          />
        </QueryClientProvider>
      );
    },
  ],
};

export default preview;
