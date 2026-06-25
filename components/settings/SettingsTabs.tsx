"use client";

import { AccountToggleList } from "@/components/settings/AccountToggleList";
import { MemberManagement } from "@/components/settings/MemberManagement";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import type { AdAccount, Profile } from "@/lib/types/database";

interface SettingsTabsProps {
  accounts: AdAccount[];
  users: Profile[];
  currentUserId: string;
  isAdmin: boolean;
  setupWarnings?: string[];
  canManageUsers?: boolean;
}

export function SettingsTabs({
  accounts,
  users,
  currentUserId,
  isAdmin,
  setupWarnings = [],
  canManageUsers = false,
}: SettingsTabsProps) {
  return (
    <div className="space-y-4">
      {setupWarnings.length > 0 ? (
        <div className="space-y-2">
          {setupWarnings.map((warning) => (
            <p
              key={warning}
              className="rounded-lg border border-warning/40 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              {warning}
            </p>
          ))}
        </div>
      ) : null}

      <Tabs defaultValue="accounts">
      <TabsList>
        <TabsTrigger value="accounts">Ad Accounts</TabsTrigger>
        {isAdmin ? <TabsTrigger value="members">Members</TabsTrigger> : null}
      </TabsList>

      <TabsContent value="accounts">
        <AccountToggleList accounts={accounts} />
      </TabsContent>

      {isAdmin ? (
        <TabsContent value="members">
          <MemberManagement
            users={users}
            currentUserId={currentUserId}
            canManageUsers={canManageUsers}
          />
        </TabsContent>
      ) : null}
    </Tabs>
    </div>
  );
}
