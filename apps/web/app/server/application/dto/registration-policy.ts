export type RegistrationPolicyDto = {
  mode: "inviteCode" | "memberLimit" | "open";
  maxMembers?: number;
  availableSlots?: number;
};
