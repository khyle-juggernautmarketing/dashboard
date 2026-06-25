"use client";

import { Loader2, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { SyncAccountsButton } from "@/components/ad-accounts/SyncAccountsButton";
import { Input } from "@/components/ui/Input";
import { Toggle } from "@/components/ui/Toggle";
import { toggleAccountAction } from "@/lib/actions/accounts";
import type { AdAccount } from "@/lib/types/database";
import { formatDateTime } from "@/lib/utils/format";

interface AccountToggleListProps {
  accounts: AdAccount[];
}

export function AccountToggleList({ accounts }: AccountToggleListProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredAccounts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return accounts;
    }

    return accounts.filter((account) =>
      account.account_name.toLowerCase().includes(query),
    );
  }, [accounts, search]);

  function handleToggle(account: AdAccount, isEnabled: boolean) {
    setPendingId(account.id);
    startTransition(async () => {
      try {
        await toggleAccountAction(account.id, isEnabled);
        router.refresh();
      } finally {
        setPendingId(null);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search accounts..."
            className="pl-9"
          />
        </div>
        <SyncAccountsButton />
      </div>

      <div className="rounded-lg border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-muted/30">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Account
                </th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Last Synced
                </th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                  Enabled
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No accounts match your search.
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((account) => {
                  const isRowPending = pendingId === account.id && isPending;

                  return (
                    <tr key={account.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">
                        {account.account_name}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {account.last_synced_at
                          ? formatDateTime(account.last_synced_at)
                          : "Never"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {isRowPending ? (
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                          ) : null}
                          <Toggle
                            checked={account.is_enabled}
                            disabled={isRowPending}
                            onCheckedChange={(checked) =>
                              handleToggle(account, checked)
                            }
                            aria-label={`Toggle ${account.account_name}`}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        {filteredAccounts.filter((account) => account.is_enabled).length} of{" "}
        {accounts.length} accounts enabled
      </p>
    </div>
  );
}
