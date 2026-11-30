"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Mail, Phone, UserCheck, Users, UserX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Avatar, SearchInput, Table, Tabs, Td, Th, THead, Tr } from "@/components/admin/Table";
import { useSuspend } from "@/components/admin/useSuspend";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { downloadCsv } from "@/lib/csv";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Customer = any;
type Filter = "all" | "active" | "suspended";

export default function AdminCustomersPage() {
  const { token } = useSession();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/admin/customers", {}, token);
      const data = await res.json();
      if (data.success) setCustomers(data.customers || []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const suspend = useSuspend(token, (id, is_suspended) => setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, is_suspended } : c))));

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      if (filter === "active" && c.is_suspended) return false;
      if (filter === "suspended" && !c.is_suspended) return false;
      return !q || `${c.name} ${c.email} ${c.phone} ${c.id}`.toLowerCase().includes(q);
    });
  }, [customers, query, filter]);

  const suspendedCount = customers.filter((c) => c.is_suspended).length;

  return (
    <>
      <PageHeader
        title="Customers"
        description="Everyone who has signed up to send packages or order food."
        actions={
          <Button
            variant="outline"
            disabled={visible.length === 0}
            onClick={() =>
              downloadCsv(
                "transly-customers.csv",
                ["ID", "Name", "Email", "Phone", "Address", "Status", "Joined"],
                visible.map((c) => [c.id, c.name, c.email, c.phone, c.address, c.is_suspended ? "Suspended" : "Active", c.createdAt]),
              )
            }
          >
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All", count: customers.length },
              { value: "active", label: "Active", count: customers.length - suspendedCount },
              { value: "suspended", label: "Suspended", count: suspendedCount },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, email, phone…" className="sm:w-72" />
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
          </div>
        ) : visible.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Users} title="No customers found" description="Try another filter or search term." className="border-0" />
          </div>
        ) : (
          <Table>
            <THead>
              <Th>Customer</Th>
              <Th className="hidden md:table-cell">Contact</Th>
              <Th className="hidden lg:table-cell">Joined</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </THead>
            <tbody>
              {visible.map((c) => (
                <Tr key={c.id} className={c.is_suspended ? "bg-slate-50/50" : ""}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar name={c.name} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{c.name}</p>
                        <p className="truncate text-xs text-slate-500 md:hidden">{c.email}</p>
                      </div>
                    </div>
                  </Td>
                  <Td className="hidden md:table-cell">
                    <p className="flex items-center gap-1.5 text-slate-600"><Mail className="h-3.5 w-3.5 text-slate-400" /> {c.email}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500"><Phone className="h-3 w-3 text-slate-400" /> {c.phone || "—"}</p>
                  </Td>
                  <Td className="hidden text-slate-500 lg:table-cell">{c.createdAt ? new Date(c.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—"}</Td>
                  <Td>
                    <Badge variant={c.is_suspended ? "error" : "success"} dot>
                      {c.is_suspended ? "Suspended" : "Active"}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => suspend.ask(c)}
                      className={c.is_suspended ? "text-emerald-700 hover:bg-emerald-50" : "text-red-600 hover:bg-red-50"}
                    >
                      {c.is_suspended ? <><UserCheck className="h-4 w-4" /> Reactivate</> : <><UserX className="h-4 w-4" /> Suspend</>}
                    </Button>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <ConfirmDialog
        open={!!suspend.target}
        onClose={suspend.cancel}
        onConfirm={suspend.confirm}
        loading={suspend.busy}
        destructive={!suspend.target?.is_suspended}
        title={suspend.target?.is_suspended ? `Reactivate ${suspend.target?.name}?` : `Suspend ${suspend.target?.name}?`}
        description={
          suspend.target?.is_suspended
            ? "They'll be able to sign in and place orders again."
            : "They won't be able to sign in or place new orders until reactivated."
        }
        confirmLabel={suspend.target?.is_suspended ? "Reactivate" : "Suspend"}
      />
    </>
  );
}
