"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GoogleMap, Marker, Autocomplete, DirectionsRenderer } from "@react-google-maps/api";
import { Search, MousePointerClick, MapPinOff, Hand } from "lucide-react";
import { useGoogleMaps } from "@/components/providers/GoogleMapsProvider";
import { placeLabel } from "@/components/ui/AddressInput";
import { JOS_BOUNDS, JOS_CENTER, type LatLng } from "@/lib/geo";
import { cn } from "@/lib/cn";

const containerStyle = { width: "100%", height: "100%" };
const HEIGHT = "h-[380px] md:h-[460px]";

export type PointType = "origin" | "destination";

export interface MapPickerProps {
  /** Fired with the point straight away; `address` follows once it's resolved (undefined = still resolving). */
  onPick: (type: PointType, point: LatLng, address?: string) => void;
  origin: LatLng | null;
  destination: LatLng | null;
  activeType: PointType;
  /** Change this object to pan the map (e.g. after "use my location"). */
  focus?: LatLng | null;
  directions?: google.maps.DirectionsResult | null;
}

const pin = (color: string): google.maps.Symbol => ({
  path: "M12 0C5.4 0 0 5.2 0 11.7 0 20.5 12 32 12 32s12-11.5 12-20.3C24 5.2 18.6 0 12 0z",
  fillColor: color,
  fillOpacity: 1,
  strokeColor: "#ffffff",
  strokeWeight: 2,
  scale: 1.15,
  anchor: new google.maps.Point(12, 32),
  labelOrigin: new google.maps.Point(12, 12),
});

export default function MapPicker({ onPick, origin, destination, activeType, focus, directions }: MapPickerProps) {
  const { isLoaded, failed } = useGoogleMaps();
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const geocodeSeq = useRef({ origin: 0, destination: 0 });
  const [searchValue, setSearchValue] = useState("");
  const [initialCenter] = useState(() => focus || origin || JOS_CENTER);

  // Pan when the parent asks (new object), without re-centring on every render
  useEffect(() => {
    if (map && focus) {
      map.panTo(focus);
      if ((map.getZoom() || 0) < 15) map.setZoom(16);
    }
  }, [map, focus]);

  const onLoad = useCallback((m: google.maps.Map) => setMap(m), []);
  const onUnmount = useCallback(() => setMap(null), []);

  /** Report a point, then its address once reverse-geocoded (latest request wins). */
  const pick = (type: PointType, lat: number, lng: number) => {
    const point = { lat, lng };
    onPick(type, point);
    const seq = ++geocodeSeq.current[type];
    new google.maps.Geocoder()
      .geocode({ location: point })
      .then(({ results }) => {
        if (seq !== geocodeSeq.current[type]) return;
        const best = results.find((r) => !r.types.includes("plus_code")) || results[0];
        onPick(type, point, best?.formatted_address || "");
      })
      .catch(() => seq === geocodeSeq.current[type] && onPick(type, point, ""));
  };

  const handleMapClick = (e: google.maps.MapMouseEvent) => {
    if (e.latLng) pick(activeType, e.latLng.lat(), e.latLng.lng());
  };

  const onPlaceChanged = () => {
    const place = autocompleteRef.current?.getPlace();
    const loc = place?.geometry?.location;
    if (!place || !loc) return;
    const point = { lat: loc.lat(), lng: loc.lng() };
    map?.panTo(point);
    map?.setZoom(16);
    geocodeSeq.current[activeType]++; // cancel any pending reverse-geocode for an older pin
    onPick(activeType, point, placeLabel(place));
    setSearchValue("");
  };

  if (failed) {
    return (
      <div className={cn("flex w-full flex-col items-center justify-center gap-2 bg-slate-50 px-6 text-center", HEIGHT)}>
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
          <MapPinOff className="h-5 w-5" />
        </span>
        <p className="font-semibold text-slate-800">The map isn&apos;t available right now</p>
        <p className="max-w-sm text-sm text-slate-500">Type the pickup and drop-off addresses below, or use your current location. We&apos;ll find them for you.</p>
      </div>
    );
  }

  if (!isLoaded) {
    return <div className={cn("flex w-full animate-pulse items-center justify-center bg-slate-100 text-sm font-medium text-slate-400", HEIGHT)}>Loading map…</div>;
  }

  const markers: { type: PointType; at: LatLng | null; label: string; color: string }[] = [
    { type: "origin", at: origin, label: "A", color: "#0f172a" },
    { type: "destination", at: destination, label: "B", color: "#ea580c" },
  ];

  return (
    <div className={cn("relative z-0 w-full overflow-hidden", HEIGHT)}>
      <div className="absolute left-3 right-3 top-3 z-10 md:left-4 md:right-auto md:top-4 md:w-96">
        <Autocomplete
          onLoad={(ac) => (autocompleteRef.current = ac)}
          onPlaceChanged={onPlaceChanged}
          options={{ componentRestrictions: { country: "ng" }, bounds: JOS_BOUNDS, strictBounds: false, fields: ["formatted_address", "geometry", "name"] }}
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
              placeholder={activeType === "origin" ? "Search pickup location…" : "Search drop-off location…"}
              className="h-11 w-full rounded-xl border border-white/60 bg-white/95 pl-10 pr-4 text-[15px] text-slate-900 shadow-lg backdrop-blur placeholder:text-slate-400 focus:ring-4 focus:ring-orange-500/25"
            />
          </div>
        </Autocomplete>
      </div>

      <GoogleMap
        mapContainerStyle={containerStyle}
        center={initialCenter}
        zoom={13}
        onLoad={onLoad}
        onUnmount={onUnmount}
        onClick={handleMapClick}
        options={{ disableDefaultUI: true, zoomControl: true, clickableIcons: false, gestureHandling: "greedy" }}
      >
        {directions && (
          <DirectionsRenderer
            directions={directions}
            options={{ suppressMarkers: true, preserveViewport: false, polylineOptions: { strokeColor: "#ea580c", strokeWeight: 5, strokeOpacity: 0.85 } }}
          />
        )}
        {markers.map(
          (m) =>
            m.at && (
              <Marker
                key={m.type}
                position={m.at}
                draggable
                icon={pin(m.color)}
                label={{ text: m.label, color: "#ffffff", fontWeight: "700", fontSize: "12px" }}
                title={`${m.type === "origin" ? "Pickup" : "Drop-off"} — drag to adjust`}
                onDragEnd={(e) => e.latLng && pick(m.type, e.latLng.lat(), e.latLng.lng())}
                zIndex={m.type === "destination" ? 2 : 1}
              />
            ),
        )}
      </GoogleMap>

      <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-col items-start gap-1.5">
        {(origin || destination) && (
          <div className="flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 shadow">
            <Hand className="h-3 w-3" /> Drag a pin to fine-tune it
          </div>
        )}
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-lg",
            activeType === "origin" ? "bg-slate-900/90" : "bg-orange-600",
          )}
        >
          <MousePointerClick className="h-3.5 w-3.5" />
          Tap the map to set {activeType === "origin" ? "pickup (A)" : "drop-off (B)"}
        </div>
      </div>
    </div>
  );
}
