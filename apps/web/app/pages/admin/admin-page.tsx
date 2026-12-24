import type { ReactNode } from "react";

import { AppLayout } from "@/app/components/app-layout";

export function AdminPage({ children }: { children: ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}
