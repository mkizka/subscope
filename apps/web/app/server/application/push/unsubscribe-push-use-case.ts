import type { IPushSubscriptionCommand } from "@/app/server/application/interfaces/push-subscription-command";

export const unsubscribePushUseCaseFactory = ({
  pushSubscriptionCommand,
}: {
  pushSubscriptionCommand: IPushSubscriptionCommand;
}) => ({
  execute: (did: string, endpoint: string) =>
    pushSubscriptionCommand.delete(did, endpoint),
});
