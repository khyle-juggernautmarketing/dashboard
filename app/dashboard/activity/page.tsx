import { ActivityPageClient } from "@/components/activity/ActivityPageClient";
import { fetchActivityLogs, fetchLoginHistory } from "@/lib/data/activity";

export default async function ActivityPage() {
  const [loginHistory, activityLogs] = await Promise.all([
    fetchLoginHistory(),
    fetchActivityLogs(),
  ]);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Activity</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review login events and dashboard activity.
        </p>
      </div>

      <ActivityPageClient
        loginHistory={loginHistory}
        activityLogs={activityLogs}
      />
    </main>
  );
}
