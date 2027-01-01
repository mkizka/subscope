import type { Did } from "@atproto/did";
import {
  type ITransactionManager,
  type TransactionContext,
} from "@repo/common/interface";

import { Account } from "../../../domain/models/account.js";
import type { IAccountRepository } from "../../interfaces/account-repository.js";
import type { IInviteCodeRepository } from "../../interfaces/invite-code-repository.js";
import type { IAccountQuery } from "../../interfaces/queries/account-query.js";
import type { IRegistrationQuery } from "../../interfaces/queries/registration-query.js";
import type { IRegistrationPolicyRepository } from "../../interfaces/registration-policy-repository.js";
import type { CreateAdminService } from "../../service/admin/create-admin-service.js";
import type { CreateRegistrationService } from "../../service/sync/create-registration-service.js";
import type { ValidateRegistrationService } from "../../service/sync/validate-registration-service.js";

export class InvalidInviteCodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidInviteCode";
  }
}

export class MemberLimitReachedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MemberLimitReached";
  }
}

export class RegisterAccountUseCase {
  constructor(
    private readonly deps: {
      transactionManager: ITransactionManager;
      accountQuery: IAccountQuery;
      accountRepository: IAccountRepository;
      inviteCodeRepository: IInviteCodeRepository;
      registrationPolicyRepository: IRegistrationPolicyRepository;
      registrationQuery: IRegistrationQuery;
      validateRegistrationService: ValidateRegistrationService;
      createAdminService: CreateAdminService;
      createRegistrationService: CreateRegistrationService;
    },
  ) {}

  private async admitNewMember(
    code: string | undefined,
    ctx: TransactionContext,
  ): Promise<string | undefined> {
    const policy = await this.deps.registrationPolicyRepository.find({ ctx });
    if (policy.requiresInviteCode()) {
      await this.useInviteCode(code, ctx);
      return code;
    }
    const memberCount = await this.deps.registrationQuery.count();
    if (policy.isFull(memberCount)) {
      throw new MemberLimitReachedError("Member limit has been reached");
    }
    return undefined;
  }

  private async useInviteCode(
    code: string | undefined,
    ctx: TransactionContext,
  ): Promise<void> {
    if (!code) {
      throw new InvalidInviteCodeError("Invite code is required");
    }

    const inviteCode = await this.deps.inviteCodeRepository.find({ code, ctx });

    if (!inviteCode) {
      throw new InvalidInviteCodeError("Invalid invite code");
    }
    if (!inviteCode.canBeUsed()) {
      throw new InvalidInviteCodeError(
        "Invite code has expired or already been used",
      );
    }
    inviteCode.markAsUsed();
    await this.deps.inviteCodeRepository.save({ inviteCode, ctx });
  }

  private async registerFirstAdmin(accountDid: Did): Promise<void> {
    await this.deps.transactionManager.transaction(async (ctx) => {
      await this.deps.createAdminService.create({ ctx, did: accountDid });
      await this.deps.createRegistrationService.create({ ctx, accountDid });
    });
  }

  async execute({
    accountDid,
    code,
  }: {
    accountDid: Did;
    code?: string;
  }): Promise<void> {
    const hasAnyAdmin = await this.deps.accountQuery.hasAnyAdmin();
    if (!hasAnyAdmin) {
      await this.registerFirstAdmin(accountDid);
      return;
    }

    const existingAccount =
      await this.deps.validateRegistrationService.validate(accountDid);

    await this.deps.transactionManager.transaction(async (ctx) => {
      const inviteCode = existingAccount?.isAdmin
        ? undefined
        : await this.admitNewMember(code, ctx);
      if (!existingAccount) {
        const account = Account.create({ did: accountDid });
        await this.deps.accountRepository.save({ ctx, account });
      }
      await this.deps.createRegistrationService.create({
        ctx,
        accountDid,
        inviteCode,
      });
    });
  }
}
