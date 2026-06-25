"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { addUserAction, type UserActionState } from "@/lib/actions/users";
import type { UserRole } from "@/lib/types/database";

const initialState: UserActionState = {};

export function AddUserForm() {
  const [state, formAction, isPending] = useActionState(
    addUserAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4 rounded-lg border bg-card p-4 shadow-sm">
      <div>
        <h3 className="text-base font-semibold">Add User</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a new dashboard user with email and password.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span className="text-muted-foreground">Email</span>
          <Input
            name="email"
            type="email"
            required
            autoComplete="off"
            placeholder="user@example.com"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="text-muted-foreground">Password</span>
          <Input
            name="password"
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
            placeholder="Minimum 12 characters"
          />
        </label>
      </div>

      <label className="block space-y-1.5 text-sm">
        <span className="text-muted-foreground">Role</span>
        <select
          name="role"
          defaultValue={"member" satisfies UserRole}
          className="flex h-9 w-full rounded-md border border-border bg-card px-3 py-1 text-sm"
        >
          <option value="member">Member</option>
          <option value="admin">Admin</option>
        </select>
      </label>

      {state.error ? (
        <p className="text-sm text-destructive">{state.error}</p>
      ) : null}
      {state.success ? (
        <p className="text-sm text-success">{state.success}</p>
      ) : null}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Creating..." : "Add User"}
      </Button>
    </form>
  );
}
