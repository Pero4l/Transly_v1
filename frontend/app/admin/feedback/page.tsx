"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckCheck, Lightbulb, RotateCcw, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, PageHeader, Skeleton, StatCard } from "@/components/ui/Feedback";
import { Avatar, SearchInput, Tabs } from "@/components/admin/Table";
import { StarRating } from "@/components/feedback/StarRating";
import { SUGGESTION_CATEGORIES } from "@/components/feedback/SuggestionBox";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { timeAgo } from "@/lib/format";

interface Person {
  id: string;
  name: string;
  email: string;
  role?: string;
}
interface Review {
  id: string;
  kind: "food" | "delivery";
  rating: number;
  comment: string | null;
  createdAt: string;
  user?: Person;
  shipment?: { trackingNumber: string; destination?: string };
}
interface Suggestion {
  id: string;
  category: string;
  message: string;
  status: "new" | "reviewed";
  createdAt: string;
  user?: Person;
}

type View = "suggestions" | "reviews";
type SuggestionFilter = "new" | "reviewed" | "all";
type ReviewFilter = "all" | "food" | "delivery" | "low";

const categoryLabel = (c: string) => SUGGESTION_CATEGORIES.find((x) => x.value === c)?.label || "Other";

export default function AdminFeedbackPage() {
  const { token } = useSession();
  const [view, setView] = useState<View>("suggestions");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [sFilter, setSFilter] = useState<SuggestionFilter>("new");
  const [rFilter, setRFilter] = useState<ReviewFilter>("all");
  const [updating, setUpdating] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [sRes, rRes] = await Promise.all([apiFetch("/feedback/suggestions", {}, token), apiFetch("/feedback/reviews", {}, token)]);
      const [sData, rData] = await Promise.all([sRes.json(), rRes.json()]);
      if (sData.success) setSuggestions(sData.suggestions || []);
      if (rData.success) setReviews(rData.reviews || []);
    } catch {
      toast.error("Couldn't load feedback.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (s: Suggestion, status: Suggestion["status"]) => {
    setUpdating(s.id);
    try {
      const res = await apiFetch(`/feedback/suggestions/${s.id}`, { method: "PATCH", body: JSON.stringify({ status }) }, token);
      const data = await res.json();
      if (data.success) setSuggestions((prev) => prev.map((x) => (x.id === s.id ? { ...x, status } : x)));
      else toast.error(data.error || "Update failed");
    } catch {
      toast.error("Network error");
    } finally {
      setUpdating(null);
    }
  };

  const q = query.trim().toLowerCase();
  const matches = (...vals: Array<string | null | undefined>) => !q || vals.some((v) => String(v || "").toLowerCase().includes(q));

  const visibleSuggestions = useMemo(
    () => suggestions.filter((s) => (sFilter === "all" || s.status === sFilter) && matches(s.message, s.user?.name, s.user?.email)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [suggestions, sFilter, q],
  );
  const visibleReviews = useMemo(
    () =>
      reviews.filter((r) => {
        if (rFilter === "food" && r.kind !== "food") return false;
        if (rFilter === "delivery" && r.kind !== "delivery") return false;
        if (rFilter === "low" && r.rating > 2) return false;
        return matches(r.comment, r.user?.name, r.shipment?.trackingNumber);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reviews, rFilter, q],
  );

  const avg = (list: Review[]) => (list.length ? (list.reduce((a, r) => a + r.rating, 0) / list.length).toFixed(1) : "—");
  const foodReviews = reviews.filter((r) => r.kind === "food");
  const deliveryReviews = reviews.filter((r) => r.kind === "delivery");
  const newCount = suggestions.filter((s) => s.status === "new").length;

  return (
    <>
      <PageHeader title="Reviews & ideas" description="Customer ratings on deliveries and food orders, plus suggestions from the suggestion box." />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[118px] rounded-2xl" />)
        ) : (
          <>
            <StatCard label="New suggestions" value={newCount} icon={Lightbulb} tone="amber" hint={`${suggestions.length} total`} />
            <StatCard label="Reviews" value={reviews.length} icon={Star} tone="orange" hint={`Average ${avg(reviews)} ★`} />
            <StatCard label="Food rating" value={avg(foodReviews)} icon={Star} tone="emerald" hint={`${foodReviews.length} reviews`} />
            <StatCard label="Delivery rating" value={avg(deliveryReviews)} icon={Star} tone="sky" hint={`${deliveryReviews.length} reviews`} />
          </>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Tabs<View>
              value={view}
              onChange={setView}
              options={[
                { value: "suggestions", label: "Suggestions", count: suggestions.length },
                { value: "reviews", label: "Reviews", count: reviews.length },
              ]}
            />
            {view === "suggestions" ? (
              <Tabs<SuggestionFilter>
                value={sFilter}
                onChange={setSFilter}
                options={[
                  { value: "new", label: "New", count: newCount },
                  { value: "reviewed", label: "Reviewed" },
                  { value: "all", label: "All" },
                ]}
              />
            ) : (
              <Tabs<ReviewFilter>
                value={rFilter}
                onChange={setRFilter}
                options={[
                  { value: "all", label: "All" },
                  { value: "food", label: "Food" },
                  { value: "delivery", label: "Deliveries" },
                  { value: "low", label: "1–2 stars" },
                ]}
              />
            )}
          </div>
          <SearchInput value={query} onChange={setQuery} placeholder={view === "suggestions" ? "Search suggestions…" : "Search reviews…"} className="lg:w-72" />
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
          </div>
        ) : view === "suggestions" ? (
          visibleSuggestions.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={Lightbulb} title={suggestions.length ? "Nothing here" : "No suggestions yet"} description={suggestions.length ? "Try another filter or search term." : "Suggestions from customers will appear here."} className="border-0" />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {visibleSuggestions.map((s) => (
                <li key={s.id} className="flex gap-4 p-5">
                  <Avatar name={s.user?.name} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">{s.user?.name || "Unknown user"}</span>
                      <span className="text-xs text-slate-400">{s.user?.email}</span>
                      <Badge variant="outline">{categoryLabel(s.category)}</Badge>
                      {s.status === "new" && <Badge variant="brand" dot>New</Badge>}
                      <span className="text-xs text-slate-400">· {timeAgo(s.createdAt)}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{s.message}</p>
                  </div>
                  <div className="shrink-0">
                    {s.status === "new" ? (
                      <Button variant="ghost" size="sm" loading={updating === s.id} onClick={() => setStatus(s, "reviewed")}>
                        <CheckCheck className="h-4 w-4" /> <span className="hidden sm:inline">Mark reviewed</span>
                      </Button>
                    ) : (
                      <Button variant="ghost" size="sm" loading={updating === s.id} onClick={() => setStatus(s, "new")}>
                        <RotateCcw className="h-4 w-4" /> <span className="hidden sm:inline">Mark new</span>
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : visibleReviews.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Star} title={reviews.length ? "Nothing here" : "No reviews yet"} description={reviews.length ? "Try another filter or search term." : "Customers can rate an order once it's delivered."} className="border-0" />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {visibleReviews.map((r) => (
              <li key={r.id} className="flex gap-4 p-5">
                <Avatar name={r.user?.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{r.user?.name || "Unknown user"}</span>
                    <StarRating value={r.rating} size="sm" />
                    <Badge variant={r.kind === "food" ? "success" : "info"}>{r.kind === "food" ? "Food order" : "Delivery"}</Badge>
                    {r.shipment?.trackingNumber && <span className="font-mono text-xs text-slate-500">{r.shipment.trackingNumber}</span>}
                    <span className="text-xs text-slate-400">· {timeAgo(r.createdAt)}</span>
                  </div>
                  {r.comment ? <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{r.comment}</p> : <p className="mt-2 text-sm italic text-slate-400">No comment</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
