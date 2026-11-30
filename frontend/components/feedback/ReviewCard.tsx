"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Star } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { StarRating } from "./StarRating";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

interface Review {
  rating: number;
  comment?: string | null;
  createdAt?: string;
}

/** Lets the customer rate a delivered shipment or food order, or shows the review they left. */
export function ReviewCard({ shipmentId, isFood, existing }: { shipmentId: string; isFood: boolean; existing?: Review | null }) {
  const { token } = useSession();
  const [review, setReview] = useState<Review | null>(existing || null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const what = isFood ? "food order" : "delivery";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) {
      toast.error("Tap a star to rate your " + what + ".");
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch("/feedback/reviews", { method: "POST", body: JSON.stringify({ shipmentId, rating, comment }) }, token);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        toast.error(data.error || "We couldn't save your review.");
        return;
      }
      setReview(data.review);
      toast.success("Thanks for your review!");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Star className="h-4 w-4 text-orange-600" />
        {review ? "Your review" : `How was your ${what}?`}
      </h3>

      {review ? (
        <div>
          <StarRating value={review.rating} />
          {review.comment && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">{review.comment}</p>}
          {review.createdAt && <p className="mt-2 text-xs text-slate-400">Reviewed {formatDateTime(review.createdAt)}</p>}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <StarRating value={rating} onChange={setRating} />
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={2000}
            rows={3}
            placeholder={isFood ? "Tell us about the food and the delivery (optional)" : "Tell us about the rider and the delivery (optional)"}
          />
          <div className="flex justify-end">
            <Button type="submit" loading={saving} disabled={!rating}>
              Submit review
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
