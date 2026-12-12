import { RegistrationPolicyFormContainer } from "@/app/features/admin/registration-policy-form-container";

type Props = {
  policy: Parameters<typeof RegistrationPolicyFormContainer>[0]["policy"];
};

export function ServerSettingsPage({ policy }: Props) {
  return (
    <>
      <h1 className="px-4 py-3 text-title">サーバー設定</h1>
      <RegistrationPolicyFormContainer policy={policy} />
    </>
  );
}
