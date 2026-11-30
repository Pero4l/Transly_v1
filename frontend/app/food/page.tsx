"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertCircle, ArrowRight, Clock, Loader2, Lock, MapPin, Minus, Plus, Search, ShoppingBag, Truck, User, Utensils, X } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { EmptyState, Skeleton } from "@/components/ui/Feedback";
import { useGoogleMaps } from "@/components/providers/GoogleMapsProvider";
import { AddressInput } from "@/components/ui/AddressInput";
import { useSession } from "@/lib/sessionContext";
import { apiFetch } from "@/lib/api";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/cn";
import { geocodeAddress, pointKey, roundKm, routeBetween, JOS_CENTER, type LatLng } from "@/lib/geo";

interface FoodItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
}
interface CartItem extends FoodItem {
  quantity: number;
}

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800&auto=format&fit=crop";
// Same fallbacks the backend uses when pricing a food order
const DEFAULT_SETTINGS = { FOOD_BASE_FARE: 100, FOOD_PRICE_PER_KM: 200, FOOD_ORIGIN_LOCATION: "Transly Kitchen, Jos" };

export default function FoodStorePage() {
  const { user, token, setUserData } = useSession();
  const router = useRouter();
  const { isLoaded, failed: mapsFailed } = useGoogleMaps();

  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [ordering, setOrdering] = useState(false);

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [deliveryType, setDeliveryType] = useState<"self" | "third_party">("self");
  const [address, setAddress] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  // Google sign-ups start without a phone number; collect it here instead of failing the order
  const [myPhone, setMyPhone] = useState("");
  const needsMyPhone = deliveryType === "self" && !!user && !user.phone;
  // Pins are keyed by the text they were resolved from, so stale results never price a different address
  const [kitchen, setKitchen] = useState<{ for: string; at: LatLng } | null>(null);
  const [dest, setDest] = useState<{ for: string; at: LatLng } | null>(null);
  const [destStatus, setDestStatus] = useState<"idle" | "locating" | "notfound">("idle");
  const [route, setRoute] = useState<{ key: string; km: number } | null>(null);
  const geocodeSeq = useRef(0);

  // Menu + public pricing
  useEffect(() => {
    apiFetch("/food")
      .then((res) => res.json())
      .then((data) => setFoods(Array.isArray(data) ? data : data.foodItems || []))
      .catch(() => toast.error("We couldn't load the menu. Please refresh."))
      .finally(() => setLoading(false));

    apiFetch("/food/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data.settings) {
          setSettings({
            FOOD_BASE_FARE: Number(data.settings.FOOD_BASE_FARE ?? DEFAULT_SETTINGS.FOOD_BASE_FARE),
            FOOD_PRICE_PER_KM: Number(data.settings.FOOD_PRICE_PER_KM ?? DEFAULT_SETTINGS.FOOD_PRICE_PER_KM),
            FOOD_ORIGIN_LOCATION: data.settings.FOOD_ORIGIN_LOCATION || DEFAULT_SETTINGS.FOOD_ORIGIN_LOCATION,
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.address) setAddress((a) => a || user.address || "");
  }, [user]);

  const mapsSettled = isLoaded || mapsFailed;

  /** Find coordinates for a typed delivery address (latest request wins). */
  const locateAddress = useCallback(async (text: string) => {
    const query = text.trim();
    if (!query) return;
    const seq = ++geocodeSeq.current;
    setDestStatus("locating");
    const hit = await geocodeAddress(query);
    if (seq !== geocodeSeq.current) return;
    if (hit) {
      setDest({ for: query, at: hit });
      setDestStatus("idle");
    } else {
      // Keep an earlier pin if they only appended notes (gate colour, landmark) to a found address
      setDest((prev) => (prev && query.toLowerCase().startsWith(prev.for.toLowerCase()) ? { ...prev, for: query } : null));
      setDestStatus((prev) => (prev === "locating" ? "notfound" : prev));
    }
  }, []);

  // Only geocode while the cart is open — no Maps calls for people just browsing the menu
  const kitchenText = settings.FOOD_ORIGIN_LOCATION;
  useEffect(() => {
    if (!cartOpen || !mapsSettled || kitchen?.for === kitchenText) return;
    let cancelled = false;
    geocodeAddress(kitchenText).then((hit) => {
      if (!cancelled) setKitchen({ for: kitchenText, at: hit || JOS_CENTER });
    });
    return () => {
      cancelled = true;
    };
  }, [cartOpen, mapsSettled, kitchenText, kitchen?.for]);

  // Saved / previously typed address: locate it whenever the cart opens
  useEffect(() => {
    if (cartOpen && mapsSettled && address.trim() && dest?.for !== address.trim()) locateAddress(address);
    // Only on open — typing is handled by suggestions and blur
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartOpen, mapsSettled]);

  const trimmed = address.trim();
  const destAt = dest && dest.for === trimmed ? dest.at : null;
  const kitchenAt = kitchen?.for === kitchenText ? kitchen.at : null;
  const routeKey = destAt && kitchenAt ? `${pointKey(kitchenAt)}|${pointKey(destAt)}` : "";

  useEffect(() => {
    if (!routeKey || !kitchenAt || !destAt) return;
    let cancelled = false;
    routeBetween(kitchenAt, destAt).then(({ km }) => {
      if (!cancelled) setRoute({ key: routeKey, km: roundKm(km) });
    });
    return () => {
      cancelled = true;
    };
    // kitchenAt/destAt are captured by routeKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  const quoted = !!routeKey && route?.key === routeKey;
  const distance = quoted ? route.km : 0;
  const locating = destStatus === "locating" || (!!trimmed && !!destAt && !quoted);

  const addToCart = (food: FoodItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === food.id);
      if (existing) return prev.map((i) => (i.id === food.id ? { ...i, quantity: i.quantity + 1 } : i));
      return [...prev, { ...food, quantity: 1 }];
    });
    toast.success(`${food.name} added`, {
      action: { label: "View cart", onClick: () => setCartOpen(true) },
    });
  };

  const updateQuantity = (id: string, delta: number) =>
    setCart((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i)).filter((i) => i.quantity > 0));

  const qtyInCart = (id: string) => cart.find((i) => i.id === id)?.quantity || 0;
  const itemCount = cart.reduce((n, i) => n + i.quantity, 0);
  const subtotal = cart.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);
  const deliveryFee = settings.FOOD_BASE_FARE + distance * settings.FOOD_PRICE_PER_KM;

  const visibleFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? foods.filter((f) => `${f.name} ${f.description}`.toLowerCase().includes(q)) : foods;
  }, [foods, query]);

  // Lock page scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = cartOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [cartOpen]);

  const placeOrder = async () => {
    if (!user) {
      toast.error("Please sign in to place your order.");
      router.push("/login");
      return;
    }
    if (!address.trim()) {
      toast.error("Add a delivery address.");
      return;
    }
    if (!quoted) {
      toast.error(locating ? "Still working out the delivery fee — one moment." : "Choose your address from the suggestions so we can price delivery.");
      return;
    }
    if (deliveryType === "third_party" && (!receiverName.trim() || !receiverPhone.trim())) {
      toast.error("Add the receiver's name and phone number.");
      return;
    }

    if (needsMyPhone && myPhone.replace(/\D/g, "").length < 7) {
      toast.error("Add your phone number so the rider can reach you.");
      document.getElementById("myphone")?.focus();
      return;
    }

    setOrdering(true);
    try {
      let selfPhone = user.phone;
      if (needsMyPhone) {
        selfPhone = myPhone.trim();
        const saved = await apiFetch("/auth/profile", { method: "PUT", body: JSON.stringify({ phone: selfPhone }) }, token);
        const savedData = await saved.json().catch(() => ({}));
        if (!saved.ok || !savedData.success) {
          toast.error("We couldn't save your phone number. Please add it on your profile page.", {
            action: { label: "Open profile", onClick: () => router.push("/profile") },
          });
          return;
        }
        setUserData({ phone: selfPhone });
      }

      const res = await apiFetch(
        "/foodOrders",
        {
          method: "POST",
          body: JSON.stringify({
            deliveryType,
            deliveryAddress: address,
            receiverName: deliveryType === "self" ? user.name : receiverName,
            receiverPhone: deliveryType === "self" ? selfPhone : receiverPhone,
            items: cart.map((i) => ({ foodItemId: i.id, quantity: i.quantity })),
            distance,
            destCoords: destAt,
          }),
        },
        token,
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.code === "PHONE_REQUIRED" && deliveryType === "self") {
          toast.error(data.message, { action: { label: "Add phone", onClick: () => router.push("/profile") } });
        } else {
          toast.error(data.message || "We couldn't place your order.");
        }
        return;
      }

      if (data.shipmentId) {
        toast.success("Order placed! Taking you to payment…");
        const payRes = await apiFetch("/payment/initialize", { method: "POST", body: JSON.stringify({ shipmentId: data.shipmentId }) }, token);
        const payData = await payRes.json().catch(() => ({}));
        if (payRes.ok && payData.authorization_url) {
          window.location.href = payData.authorization_url;
          return;
        }
        toast.error("Payment couldn't start — you can pay from your dashboard.");
      } else {
        toast.success("Order placed!");
      }
      setCart([]);
      setCartOpen(false);
      router.push("/dashboard");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setOrdering(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <Navbar />

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:pt-8">
        <div className="relative overflow-hidden rounded-3xl bg-slate-950">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1600&auto=format&fit=crop"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-transparent" />
          <div className="relative max-w-xl px-6 py-12 sm:px-10 sm:py-16">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-orange-300 ring-1 ring-white/15 backdrop-blur">
              <Utensils className="h-3.5 w-3.5" /> Transly Kitchen
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl">Hungry? We&apos;ll bring it hot.</h1>
            <p className="mt-3 text-slate-300">Freshly prepared meals delivered to your door anywhere in Jos.</p>
            <div className="mt-6 flex flex-wrap gap-4 text-sm text-slate-300">
              <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-orange-400" /> Fast delivery</span>
              <span className="flex items-center gap-1.5"><Lock className="h-4 w-4 text-orange-400" /> Secure checkout</span>
            </div>
          </div>
        </div>
      </section>

      {/* Menu */}
      <main className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Today&apos;s menu</h2>
            <p className="mt-1 text-sm text-slate-500">{loading ? "Loading…" : `${foods.length} dishes available`}</p>
          </div>
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search dishes" className="field pl-9" />
          </div>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <Skeleton className="aspect-[4/3] rounded-none" />
                <div className="space-y-2 p-5">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="mt-4 h-10 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleFoods.length === 0 ? (
          <EmptyState
            icon={Utensils}
            title={foods.length === 0 ? "The kitchen is closed right now" : "No dishes match your search"}
            description={foods.length === 0 ? "Check back soon — new dishes are added regularly." : "Try another name or ingredient."}
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleFoods.map((food, idx) => {
              const qty = qtyInCart(food.id);
              const available = food.isAvailable !== false;
              return (
                <article
                  key={food.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[var(--shadow-soft)] card-hover animate-fade-up"
                  style={{ animationDelay: `${Math.min(idx, 8) * 40}ms` }}
                >
                  <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={food.imageUrl || FALLBACK_IMAGE}
                      alt={food.name}
                      loading="lazy"
                      className={cn("absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105", !available && "grayscale")}
                    />
                    {!available && (
                      <span className="absolute left-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-white">Sold out</span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-semibold leading-snug text-slate-900">{food.name}</h3>
                      <span className="shrink-0 font-semibold text-orange-600">{formatNaira(food.price)}</span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-500">{food.description}</p>
                    <div className="mt-auto pt-5">
                      {qty > 0 ? (
                        <div className="flex items-center justify-between rounded-xl bg-orange-50 p-1 ring-1 ring-orange-100">
                          <button onClick={() => updateQuantity(food.id, -1)} aria-label={`Remove one ${food.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-orange-700 shadow-sm hover:bg-orange-100">
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="text-sm font-semibold text-orange-800">{qty} in cart</span>
                          <button onClick={() => updateQuantity(food.id, 1)} aria-label={`Add one ${food.name}`} className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-orange-700 shadow-sm hover:bg-orange-100">
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <Button variant={available ? "subtle" : "outline"} className="w-full" disabled={!available} onClick={() => addToCart(food)}>
                          {available ? <><Plus className="h-4 w-4" /> Add to cart</> : "Unavailable"}
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Floating cart bar */}
      {itemCount > 0 && !cartOpen && (
        <div className="fixed inset-x-0 bottom-5 z-40 flex justify-center pl-4 pr-20 animate-fade-up sm:px-4">
          <button
            onClick={() => setCartOpen(true)}
            className="flex w-full max-w-md items-center gap-3 rounded-2xl bg-slate-900 py-3 pl-3 pr-5 text-white shadow-[0_20px_40px_-12px_rgb(15_23_42/0.5)] transition-transform hover:-translate-y-0.5"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-sm font-bold">{itemCount}</span>
            <span className="flex-1 text-left text-sm font-semibold">View cart</span>
            <span className="text-sm font-semibold">{formatNaira(subtotal)}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label="Your cart">
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] animate-fade-in" onClick={() => setCartOpen(false)} />
          <div className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-[fade-in_0.2s_ease-out]">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Your order</h2>
                <p className="text-xs text-slate-500">{itemCount} item{itemCount === 1 ? "" : "s"}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setCartOpen(false)} aria-label="Close cart">
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <EmptyState icon={ShoppingBag} title="Your cart is empty" description="Add a dish from the menu to get started." className="border-0" />
              ) : (
                <div className="space-y-8">
                  <ul className="space-y-4">
                    {cart.map((item) => (
                      <li key={item.id} className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.imageUrl || FALLBACK_IMAGE} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                          <p className="text-xs text-slate-500">{formatNaira(Number(item.price) * item.quantity)}</p>
                        </div>
                        <div className="flex items-center gap-1 rounded-xl border border-slate-200 p-1">
                          <button onClick={() => updateQuantity(item.id, -1)} aria-label="Decrease" className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, 1)} aria-label="Increase" className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-slate-900">Delivery</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {([
                        { key: "self", label: "For me", icon: User },
                        { key: "third_party", label: "For someone else", icon: Truck },
                      ] as const).map(({ key, label, icon: Icon }) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setDeliveryType(key)}
                          className={cn(
                            "flex items-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-all",
                            deliveryType === key ? "border-orange-500 bg-orange-50 text-orange-800 ring-4 ring-orange-500/10" : "border-slate-200 text-slate-600 hover:border-slate-300",
                          )}
                        >
                          <Icon className={cn("h-4 w-4", deliveryType === key ? "text-orange-600" : "text-slate-400")} />
                          {label}
                        </button>
                      ))}
                    </div>

                    {needsMyPhone && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 animate-fade-up">
                        <Label htmlFor="myphone" className="text-amber-900">Your phone number</Label>
                        <Input id="myphone" type="tel" value={myPhone} onChange={(e) => setMyPhone(e.target.value)} placeholder="080…" className="bg-white" />
                        <p className="mt-1.5 text-xs text-amber-800">Your profile doesn&apos;t have a phone number yet. The rider will call this number — we&apos;ll save it to your profile.</p>
                      </div>
                    )}

                    {deliveryType === "third_party" && (
                      <div className="grid grid-cols-2 gap-3 animate-fade-up">
                        <div>
                          <Label htmlFor="rname">Receiver name</Label>
                          <Input id="rname" value={receiverName} onChange={(e) => setReceiverName(e.target.value)} placeholder="Full name" />
                        </div>
                        <div>
                          <Label htmlFor="rphone">Receiver phone</Label>
                          <Input id="rphone" type="tel" value={receiverPhone} onChange={(e) => setReceiverPhone(e.target.value)} placeholder="080…" />
                        </div>
                      </div>
                    )}

                    <div>
                      <Label htmlFor="address">Delivery address</Label>
                      <AddressInput
                        id="address"
                        value={address}
                        onChange={(text) => {
                          setAddress(text);
                          if (destStatus === "notfound") setDestStatus("idle");
                        }}
                        onPlaceSelect={(place) => {
                          geocodeSeq.current++;
                          setDest({ for: place.address.trim(), at: place });
                          setDestStatus("idle");
                        }}
                        onBlur={() => trimmed && !destAt && locateAddress(address)}
                        detectLocation
                        placeholder="Where should we deliver in Jos?"
                      />
                      {destStatus === "notfound" && !destAt ? (
                        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-red-600">
                          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" /> We couldn&apos;t find that address. Pick one of the suggestions or use your current location.
                        </p>
                      ) : locating ? (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
                          <Loader2 className="h-3 w-3 animate-spin" /> Working out the delivery fee…
                        </p>
                      ) : (
                        quoted && (
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
                            <MapPin className="h-3 w-3 text-emerald-600" /> {distance} km from our kitchen
                          </p>
                        )
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="space-y-3 border-t border-slate-100 bg-slate-50/60 px-6 py-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="font-medium text-slate-900">{formatNaira(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivery {distance > 0 && `(${distance} km)`}</span>
                  <span className="font-medium text-slate-900">{locating ? "Calculating…" : quoted ? formatNaira(deliveryFee) : trimmed ? "Address needed" : `From ${formatNaira(settings.FOOD_BASE_FARE)}`}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-base">
                  <span className="font-semibold text-slate-900">Total</span>
                  <span className="font-bold text-slate-900">{formatNaira(subtotal + deliveryFee)}</span>
                </div>
                <Button size="lg" className="mt-2 w-full" onClick={placeOrder} loading={ordering} disabled={locating}>
                  {ordering ? "Placing order…" : <>Place order <ArrowRight className="h-4 w-4" /></>}
                </Button>
                <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                  <Lock className="h-3 w-3" /> Secure payment via Paystack
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
