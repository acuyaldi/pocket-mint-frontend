import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { NextIntlClientProvider } from "next-intl";
import { expect, fn, userEvent, within } from "storybook/test";

import { CategoryBreakdown } from "./CategoryBreakdown";

const messages = {
  analytics: {
    categories: {
      title: "Pengeluaran per kategori",
      subtitle: "Distribusi pengeluaran",
      empty: "Tidak ada transaksi {type}.",
      percentageOfTotal: "{percent} dari total",
      options: { EXPENSE: "pengeluaran", INCOME: "pemasukan" },
    },
  },
};

const meta = {
  title: "Analytics/CategoryBreakdown",
  component: CategoryBreakdown,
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
      type: "EXPENSE",
      total: 1_500_000,
      categories: [
        { categoryId: "food", name: "Makanan", amount: 1_000_000, transactionCount: 8, percentage: 66.67 },
        { categoryId: null, name: "Tanpa kategori", amount: 500_000, transactionCount: 2, percentage: 33.33 },
      ],
    },
    intlLocale: "id-ID",
    onCategoryClick: fn(),
  },
} satisfies Meta<typeof CategoryBreakdown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OpensCategoryDrillDown: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Makanan" }));
    await expect(args.onCategoryClick).toHaveBeenCalledWith("food");
    await expect(canvas.queryByRole("button", { name: "Tanpa kategori" })).not.toBeInTheDocument();
  },
};
