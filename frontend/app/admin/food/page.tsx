"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Pencil, Plus, Trash2, Utensils } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/Feedback";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/cn";

interface FoodItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
}

const EMPTY = { name: "", description: "", price: "" };

export default function AdminFoodPage() {
  const { token } = useSession();
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<FoodItem | "new" | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<FoodItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/food?all=1");
      const data = await res.json();
      setFoods(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Couldn't load the menu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openForm = (item: FoodItem | "new") => {
    setEditing(item);
    setForm(item === "new" ? EMPTY : { name: item.name, description: item.description || "", price: String(item.price) });
    setImage(null);
    setPreview(item === "new" ? null : item.imageUrl || null);
  };

  const onImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setImage(file);
    if (file) setPreview(URL.createObjectURL(file));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const body = new FormData();
      body.append("name", form.name);
      body.append("description", form.description);
      body.append("price", form.price);
      if (image) body.append("image", image);
      const isNew = editing === "new";
      const res = await apiFetch(isNew ? "/food" : `/food/${editing.id}`, { method: isNew ? "POST" : "PUT", body }, token);
      if (res.ok) {
        toast.success(isNew ? `${form.name} added to the menu` : `${form.name} updated`);
        setEditing(null);
        load();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.message || "Couldn't save the item");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (item: FoodItem) => {
    setTogglingId(item.id);
    const next = !item.isAvailable;
    setFoods((prev) => prev.map((f) => (f.id === item.id ? { ...f, isAvailable: next } : f)));
    try {
      const body = new FormData();
      body.append("isAvailable", String(next));
      const res = await apiFetch(`/food/${item.id}`, { method: "PUT", body }, token);
      if (!res.ok) throw new Error();
      toast.success(next ? `${item.name} is available` : `${item.name} marked sold out`);
    } catch {
      setFoods((prev) => prev.map((f) => (f.id === item.id ? { ...f, isAvailable: item.isAvailable } : f)));
      toast.error("Couldn't update availability");
    } finally {
      setTogglingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const res = await apiFetch(`/food/${deleting.id}`, { method: "DELETE" }, token);
      if (res.ok) {
        toast.success(`${deleting.name} removed`);
        setFoods((prev) => prev.filter((f) => f.id !== deleting.id));
        setDeleting(null);
      } else {
        toast.error("Couldn't delete the item");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Food menu"
        description="Manage dishes, prices and availability for Transly Food."
        actions={
          <Button onClick={() => openForm("new")}>
            <Plus className="h-4 w-4" /> Add dish
          </Button>
        }
      />

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}
        </div>
      ) : foods.length === 0 ? (
        <EmptyState icon={Utensils} title="Your menu is empty" description="Add your first dish so customers can start ordering." action={<Button onClick={() => openForm("new")}><Plus className="h-4 w-4" /> Add dish</Button>} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {foods.map((f) => (
            <Card key={f.id} className={cn("flex flex-col overflow-hidden", !f.isAvailable && "opacity-75")}>
              <div className="relative aspect-[16/10] shrink-0 overflow-hidden bg-slate-100">
                {f.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={f.imageUrl} alt={f.name} className={cn("absolute inset-0 h-full w-full object-cover", !f.isAvailable && "grayscale")} />
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-300"><Utensils className="h-10 w-10" /></div>
                )}
                <span className={cn("absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold", f.isAvailable ? "bg-white/95 text-emerald-700" : "bg-slate-900/85 text-white")}>
                  {f.isAvailable ? "● Available" : "Sold out"}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-slate-900">{f.name}</h3>
                  <span className="shrink-0 font-semibold text-orange-600">{formatNaira(f.price)}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-slate-500">{f.description}</p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={f.isAvailable}
                      disabled={togglingId === f.id}
                      onClick={() => toggleAvailability(f)}
                      className={cn("relative h-6 w-10 rounded-full transition-colors", f.isAvailable ? "bg-emerald-500" : "bg-slate-300")}
                    >
                      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", f.isAvailable ? "left-[18px]" : "left-0.5")} />
                    </button>
                    In stock
                  </label>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon-sm" onClick={() => openForm(f)} aria-label={`Edit ${f.name}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => setDeleting(f)} aria-label={`Delete ${f.name}`} className="text-red-500 hover:bg-red-50 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Add a dish" : "Edit dish"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" form="food-form" loading={saving}>{saving ? "Saving…" : editing === "new" ? "Add to menu" : "Save changes"}</Button>
          </>
        }
      >
        <form id="food-form" onSubmit={save} className="space-y-5">
          <label className="group relative flex aspect-[16/8] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 transition-colors hover:border-orange-300 hover:bg-orange-50/40">
            {preview ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" />
                <span className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow">Change photo</span>
              </>
            ) : (
              <div className="text-center text-slate-500">
                <ImagePlus className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-medium">Upload a photo</p>
                <p className="text-xs text-slate-400">JPG or PNG, landscape works best</p>
              </div>
            )}
            <input type="file" accept="image/*" onChange={onImage} className="sr-only" />
          </label>
          <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
            <div>
              <Label htmlFor="fname">Name</Label>
              <Input id="fname" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Jollof Rice & Chicken" />
            </div>
            <div>
              <Label htmlFor="fprice">Price (₦)</Label>
              <Input id="fprice" type="number" min={0} step="any" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="3500" />
            </div>
          </div>
          <div>
            <Label htmlFor="fdesc">Description</Label>
            <Textarea id="fdesc" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What makes this dish great?" />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteBusy}
        destructive
        title={`Delete ${deleting?.name}?`}
        description="This removes the dish from the menu permanently. Tip: use the 'In stock' switch to hide it temporarily instead."
        confirmLabel="Delete"
      />
    </>
  );
}
