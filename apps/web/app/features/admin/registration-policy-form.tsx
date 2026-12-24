import type { ComponentProps } from "react";
import { Form } from "react-router";

import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";

export type RegistrationMode = "inviteCode" | "memberLimit" | "open";

export type RegistrationPolicy = {
  mode: RegistrationMode;
  maxMembers?: number;
  availableSlots?: number;
};

const MODES = [
  {
    value: "inviteCode",
    label: "招待コード制",
    description: "管理者が発行した招待コードを持つ人だけが登録できます",
  },
  {
    value: "memberLimit",
    label: "最大人数制",
    description: "メンバーが最大人数に達するまで、誰でも登録できます",
  },
  {
    value: "open",
    label: "無制限",
    description: "誰でも登録できます",
  },
] as const;

type Props = {
  formProps: ComponentProps<typeof Form>;
  mode: string | undefined;
  modeName: string;
  maxMembersInputProps: ComponentProps<"input">;
  maxMembersError?: string;
  availableSlots?: number;
  saved: boolean;
  loading: boolean;
};

export function RegistrationPolicyForm({
  formProps,
  mode,
  modeName,
  maxMembersInputProps,
  maxMembersError,
  availableSlots,
  saved,
  loading,
}: Props) {
  return (
    <Form
      method="post"
      className="
        flex flex-col gap-3 p-4
        lg:p-6
      "
      {...formProps}
    >
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-heading">新規登録の方式</legend>
        {MODES.map((m) => (
          <label
            key={m.value}
            className="
              flex cursor-pointer items-start gap-3 rounded-xl border
              border-line p-3
              has-checked:bg-surface-2
            "
          >
            <input
              type="radio"
              name={modeName}
              value={m.value}
              defaultChecked={mode === m.value}
              className="mt-1.5 accent-brand"
            />
            <span className="flex flex-col">
              <span className="font-bold">{m.label}</span>
              <span className="text-label text-muted">{m.description}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {mode === "memberLimit" && (
        <div className="flex items-end gap-3 pl-3">
          <Input
            label="最大人数"
            error={maxMembersError}
            {...maxMembersInputProps}
          />
          {availableSlots !== undefined && (
            <span className="pb-2 text-label text-muted">
              あと{availableSlots}人登録できます
            </span>
          )}
        </div>
      )}
      <div className="flex items-center gap-3">
        <Button type="submit" loading={loading}>
          保存
        </Button>
        {saved && <span className="text-label text-muted">保存しました</span>}
      </div>
    </Form>
  );
}
