import type {
  IPushSubscriptionCommand,
  PushSubscriptionDto,
} from "@/app/server/application/interfaces/push-subscription-command";

export const subscribePushUseCaseFactory = ({
  pushSubscriptionCommand,
}: {
  pushSubscriptionCommand: IPushSubscriptionCommand;
}) => ({
  execute: (did: string, subscription: PushSubscriptionDto) =>
    pushSubscriptionCommand.upsert(did, subscription),
});
