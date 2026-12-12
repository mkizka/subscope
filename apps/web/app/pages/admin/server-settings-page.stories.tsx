import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { AdminPage } from "./admin-page";
import { ServerSettingsPage } from "./server-settings-page";

const meta = {
  component: ServerSettingsPage,
  parameters: {
    layout: "fullscreen",
  },
  decorators: [
    (Story) => (
      <AdminPage>
        <Story />
      </AdminPage>
    ),
  ],
  args: {
    policy: { mode: "inviteCode" },
  },
} satisfies Meta<typeof ServerSettingsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MemberLimit: Story = {
  args: {
    policy: { mode: "memberLimit", maxMembers: 10, availableSlots: 3 },
  },
};

export const MaxMembersInput: Story = {
  name: "adminSettings-s1: 最大人数制を選んだときだけ、最大人数の入力欄を出す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.queryByLabelText("最大人数", { exact: true }),
    ).not.toBeInTheDocument();

    await userEvent.click(canvas.getByLabelText(/最大人数制/));

    await expect(
      canvas.getByLabelText("最大人数", { exact: true }),
    ).toBeVisible();
  },
};
