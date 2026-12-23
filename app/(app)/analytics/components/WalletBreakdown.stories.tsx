import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { NextIntlClientProvider } from "next-intl";
import { expect, fn, userEvent, within } from "storybook/test";

import { WalletBreakdown } from "./WalletBreakdown";

const messages = {
  analytics: {
    wallets: {
      title: "Arus kas per dompet",
      empty: "Belum ada data dompet.",
      columns: { wallet: "Dompet", income: "Pemasukan", expense: "Pengeluaran", net: "Bersih" },
    },
  },
};

const meta = {
  title: "Analytics/WalletBreakdown",
  component: WalletBreakdown,
  decorators: [
    (Story) => (
      <NextIntlClientProvider locale="id" messages={messages} timeZone="Asia/Jakarta">
        <Story />
      </NextIntlClientProvider>
    ),
  ],
  args: {
    data: {
      period: "current-month",
      periodStart: "2026-08-01T00:00:00.000Z",
      periodEnd: "2026-09-01T00:00:00.000Z",
      wallets: [
        { id: "wallet-bank", name: "Rekening Utama", income: 5_000_000, expense: 2_000_000, netCashFlow: 3_000_000, transactionCount: 12 },
      ],
    },
    intlLocale: "id-ID",
    onWalletClick: fn(),
  },
} satisfies Meta<typeof WalletBreakdown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OpensWalletDrillDown: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Rekening Utama" }));
    await expect(args.onWalletClick).toHaveBeenCalledWith("wallet-bank");
  },
};
