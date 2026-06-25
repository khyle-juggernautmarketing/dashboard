"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import type { ActivityLog, LoginHistory } from "@/lib/types/database";
import { formatDateTime } from "@/lib/utils/format";

interface ActivityPageClientProps {
  loginHistory: LoginHistory[];
  activityLogs: ActivityLog[];
}

function LoginHistoryTable({ rows }: { rows: LoginHistory[] }) {
  return (
    <div className="rounded-lg border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead className="bg-muted/30">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Time
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Email
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Action
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                IP Address
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No login history yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3">{formatDateTime(row.created_at)}</td>
                  <td className="px-4 py-3 font-medium">{row.email}</td>
                  <td className="px-4 py-3 capitalize">{row.action}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.ip_address ?? "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ActivityLogTable({ rows }: { rows: ActivityLog[] }) {
  return (
    <div className="rounded-lg border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead className="bg-muted/30">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Time
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                User
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Action
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Entity
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No activity logged yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3">{formatDateTime(row.created_at)}</td>
                  <td className="px-4 py-3">
                    {row.user_email ?? row.user_id ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-medium">{row.action}</span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.entity_type
                      ? `${row.entity_type}${row.entity_id ? ` · ${row.entity_id.slice(0, 8)}…` : ""}`
                      : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ActivityPageClient({
  loginHistory,
  activityLogs,
}: ActivityPageClientProps) {
  return (
    <Tabs defaultValue="login-history">
      <TabsList>
        <TabsTrigger value="login-history">Login History</TabsTrigger>
        <TabsTrigger value="activity-log">Activity Log</TabsTrigger>
      </TabsList>

      <TabsContent value="login-history">
        <LoginHistoryTable rows={loginHistory} />
      </TabsContent>

      <TabsContent value="activity-log">
        <ActivityLogTable rows={activityLogs} />
      </TabsContent>
    </Tabs>
  );
}
