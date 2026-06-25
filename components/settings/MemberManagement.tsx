"use client";

import { KeyRound, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { AddUserForm } from "@/components/settings/AddUserForm";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  changeRoleAction,
  removeUserAction,
  sendPasswordResetAction,
} from "@/lib/actions/users";
import type { Profile, UserRole } from "@/lib/types/database";
import { formatDateTime } from "@/lib/utils/format";

interface MemberManagementProps {
  users: Profile[];
  currentUserId: string;
  canManageUsers?: boolean;
}

export function MemberManagement({
  users,
  currentUserId,
  canManageUsers = false,
}: MemberManagementProps) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function runAction(key: string, action: () => Promise<{ error?: string; success?: string }>) {
    setPendingKey(key);
    setMessage(null);
    setError(null);

    startTransition(async () => {
      const result = await action();

      if (result.error) {
        setError(result.error);
      } else if (result.success) {
        setMessage(result.success);
        router.refresh();
      }

      setPendingKey(null);
    });
  }

  return (
    <div className="space-y-6">
      {canManageUsers ? <AddUserForm /> : null}

      {message ? <p className="text-sm text-success">{message}</p> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="rounded-lg border bg-card shadow-sm">
        <div className="border-b border-border px-4 py-3">
          <h3 className="text-base font-semibold">Team Members</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {canManageUsers
              ? "Manage roles, send password resets, or remove users."
              : "View team members. User management requires the service role key."}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-muted/30">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Email
                </th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Role
                </th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Created
                </th>
                {canManageUsers ? (
                  <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManageUsers ? 4 : 3}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No team members loaded.
                  </td>
                </tr>
              ) : (
                users.map((member) => {
                const isSelf = member.id === currentUserId;
                const roleKey = `role:${member.id}`;
                const resetKey = `reset:${member.id}`;
                const removeKey = `remove:${member.id}`;

                return (
                  <tr key={member.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{member.email}</span>
                        {isSelf ? (
                          <Badge variant="outline">You</Badge>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={member.role}
                        disabled={
                          !canManageUsers ||
                          isSelf ||
                          (pendingKey === roleKey && isPending)
                        }
                        onChange={(event) => {
                          const nextRole = event.target.value as UserRole;
                          runAction(roleKey, () =>
                            changeRoleAction(member.id, nextRole),
                          );
                        }}
                        className="h-8 rounded-md border border-border bg-card px-2 text-sm capitalize disabled:opacity-60"
                      >
                        <option value="member">Member</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDateTime(member.created_at)}
                    </td>
                    {canManageUsers ? (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {pendingKey === resetKey && isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                          ) : null}
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() =>
                              runAction(resetKey, () =>
                                sendPasswordResetAction(member.email),
                              )
                            }
                          >
                            <KeyRound className="h-4 w-4" />
                            Reset
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={isSelf || isPending}
                            onClick={() => {
                              if (
                                !window.confirm(
                                  `Remove ${member.email}? This cannot be undone.`,
                                )
                              ) {
                                return;
                              }

                              runAction(removeKey, () =>
                                removeUserAction(member.id),
                              );
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                            Remove
                          </Button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
