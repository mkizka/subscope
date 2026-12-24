import { PageHeader } from "@/app/components/page-header";
import { RegistrationPolicyFormContainer } from "@/app/features/admin/registration-policy-form-container";

type Props = {
  policy: Parameters<typeof RegistrationPolicyFormContainer>[0]["policy"];
};

export function ServerSettingsPage({ policy }: Props) {
  return (
    <>
      <PageHeader>
        <h1 className="text-title">サーバー設定</h1>
      </PageHeader>
      <RegistrationPolicyFormContainer policy={policy} />
    </>
  );
}
