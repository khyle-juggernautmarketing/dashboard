"use client";

import { Loader2, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

import { LeadDetailDrawer } from "@/components/leads/LeadDetailDrawer";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { Input } from "@/components/ui/Input";
import { loadLeadByIdAction, loadLeadsAction } from "@/lib/actions/leads";
import { useDateRange } from "@/contexts/DateRangeContext";
import type { EnabledAccountFilter } from "@/lib/data/accounts";
import type { LeadWithAppointments } from "@/lib/data/leads";
import type { Lead } from "@/lib/types/database";
import { formatDate } from "@/lib/utils/format";

interface LeadsPageClientProps {
  initialLeads: Lead[];
  accounts: EnabledAccountFilter[];
}

function getLeadName(lead: Lead): string {
  const name = [lead.first_name, lead.last_name].filter(Boolean).join(" ");
  return name || "—";
}

export function LeadsPageClient({
  initialLeads,
  accounts,
}: LeadsPageClientProps) {
  const { range } = useDateRange();
  const [leads, setLeads] = useState(initialLeads);
  const [search, setSearch] = useState("");
  const [account, setAccount] = useState("");
  const [selectedLead, setSelectedLead] = useState<LeadWithAppointments | null>(
    null,
  );
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isPending, startTransition] = useTransition();

  const reloadLeads = useCallback(() => {
    startTransition(async () => {
      const rows = await loadLeadsAction(
        range.start.toISOString(),
        range.end.toISOString(),
        search || undefined,
        account || null,
      );
      setLeads(rows);
    });
  }, [account, range.end, range.start, search]);

  useEffect(() => {
    reloadLeads();
  }, [reloadLeads]);

  useEffect(() => {
    setLeads(initialLeads);
  }, [initialLeads]);

  const accountOptions = useMemo(
    () => accounts.map((row) => row.account_name),
    [accounts],
  );

  async function handleViewLead(leadNo: number) {
    setIsLoadingDetail(true);
    try {
      const lead = await loadLeadByIdAction(leadNo);
      setSelectedLead(lead);
    } finally {
      setIsLoadingDetail(false);
    }
  }

  function handleLeadUpdated(updated: Lead) {
    setLeads((current) =>
      current.map((lead) => (lead.lead_no === updated.lead_no ? updated : lead)),
    );
    setSelectedLead((current) =>
      current?.lead_no === updated.lead_no
        ? { ...current, ...updated }
        : current,
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
          <p className="mt-1 text-sm text-muted-foreground">{range.label}</p>
        </div>
        <DateRangePicker />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-[220px] flex-1 flex-col gap-1.5 text-xs text-muted-foreground">
          Search
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, email, phone, address…"
              className="pl-9"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
          Account
          <select
            value={account}
            onChange={(event) => setAccount(event.target.value)}
            className="h-9 rounded-md border border-border bg-card px-3 text-sm"
          >
            <option value="">All enabled accounts</option>
            {accountOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <p className="pb-2 text-sm text-muted-foreground">
          {isPending ? "Loading…" : `${leads.length} lead${leads.length === 1 ? "" : "s"}`}
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="min-w-full text-sm">
          <thead className="bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Address</th>
              <th className="px-4 py-3 font-medium">Account</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Created</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  {isPending ? "Loading leads…" : "No leads match your filters."}
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr key={lead.lead_no} className="border-t">
                  <td className="px-4 py-3 font-medium">{getLeadName(lead)}</td>
                  <td className="px-4 py-3">{lead.email ?? "—"}</td>
                  <td className="px-4 py-3">{lead.phone ?? "—"}</td>
                  <td className="max-w-[200px] truncate px-4 py-3">
                    {lead.address ?? "—"}
                  </td>
                  <td className="px-4 py-3">{lead.partner_name ?? "—"}</td>
                  <td className="px-4 py-3">{lead.lead_status ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDate(lead.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleViewLead(lead.lead_no)}
                      disabled={isLoadingDetail}
                      className="rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
                    >
                      {isLoadingDetail ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "View"
                      )}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <LeadDetailDrawer
        lead={selectedLead}
        open={selectedLead != null}
        onClose={() => setSelectedLead(null)}
        onUpdated={handleLeadUpdated}
      />
    </div>
  );
}
