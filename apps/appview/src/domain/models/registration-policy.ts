export type RegistrationMode = "inviteCode" | "memberLimit" | "open";

export class MaxMembersRequiredError extends Error {
  constructor() {
    super("maxMembers is required in memberLimit mode");
    this.name = "MaxMembersRequired";
  }
}

export class RegistrationPolicy {
  private constructor(
    readonly mode: RegistrationMode,
    readonly maxMembers: number | null,
  ) {}

  static create(params: {
    mode: RegistrationMode;
    maxMembers?: number | null;
  }): RegistrationPolicy {
    if (params.mode !== "memberLimit") {
      return new RegistrationPolicy(params.mode, null);
    }
    if (!params.maxMembers) {
      throw new MaxMembersRequiredError();
    }
    return new RegistrationPolicy(params.mode, params.maxMembers);
  }

  requiresInviteCode(): boolean {
    return this.mode === "inviteCode";
  }

  isFull(memberCount: number): boolean {
    return this.availableSlots(memberCount) === 0;
  }

  availableSlots(memberCount: number): number | null {
    if (this.maxMembers === null) {
      return null;
    }
    return Math.max(0, this.maxMembers - memberCount);
  }
}
