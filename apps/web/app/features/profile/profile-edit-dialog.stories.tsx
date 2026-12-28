import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useEffect, useRef } from "react";

import { ProfileEditDialog } from "./profile-edit-dialog";

function OpenProfileEditDialog(args: ComponentProps<typeof ProfileEditDialog>) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => ref.current?.querySelector("button")?.click(), []);

  return (
    <div ref={ref}>
      <ProfileEditDialog {...args} />
    </div>
  );
}

const meta = {
  component: ProfileEditDialog,
  args: {
    ref: { current: null },
    displayName: "Alice",
    description: "Blueskyを使っています。",
    onSubmit: () => {},
  },
  render: (args) => <OpenProfileEditDialog {...args} />,
} satisfies Meta<typeof ProfileEditDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const BrokenImage: Story = {
  args: { error: "読み込めない画像があります" },
};

export const Saving: Story = { args: { loading: true } };
