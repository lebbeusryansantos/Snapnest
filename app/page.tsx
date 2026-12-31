import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { AppShell } from "@/components/layout/AppShell";

export default function HomePage() {
  return (
    <AppShell>
      <DashboardClient />
    </AppShell>
  );
}
