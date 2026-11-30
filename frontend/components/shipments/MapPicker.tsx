"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { GoogleMap, Marker, Autocomplete, DirectionsRenderer } from "@react-google-maps/api";
import { Search, MousePointerClick } from "lucide-react";
import { useGoogleMaps } from "@/components/providers/GoogleMapsProvider";
import { cn } from "@/lib/cn";

export const JOS_CENTER: [number, number] = [9.8965, 8.8583];

const containerStyle = { width: "100%", height: "100%" };

export interface MapPickerProps {
  onLocationSelect: (lat: number, lng: number, type: "origin" | "destination", address?: string) => void;
  origin?: [number, number] | null;
  destination?: [number, number] | null;
  activeType: "origin" | "destination";
  mapCenter?: [number, number];
}

export default function MapPicker({ onLocationSelect, origin, destination, activeType, mapCenter }: MapPickerProps) {
  const { isLoaded } = useGoogleMaps();
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const [directions, setDirections] = useState<google.maps.DirectionsResult | null>(null);
  const [searchValue, setSearchValue] = useState("");

  const [initialCenter] = useState(() => {
    const c = mapCenter || JOS_CENTER;
    return { lat: c[0], lng: c[1] };
  });

  // Pan when the parent changes the centre (e.g. "use my location") without re-centring on every render
  useEffect(() => {
    if (map && mapCenter) map.panTo({ lat: mapCenter[0], lng: mapCenter[1] });
  }, [map, mapCenter]);

  // Only show a route while both points are set
  const route = origin && destination ? directions : null;

  const onLoad = useCallback((m: google.maps.Map) => setMap(m), []);
  const onUnmount = useCallback(() => setMap(null), []);

  const handleMapClick = (e: google.maps.MapMouseEvent) => {
    if (!e.latLng) return;
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    const type = activeType;
    onLocationSelect(lat, lng, type);
    // Resolve a human-readable address for the pin
    new google.maps.Geocoder()
      .geocode({ location: { lat, lng } })
      .then(({ results }) => {
        if (results?.[0]) onLocationSelect(lat, lng, type, results[0].formatted_address);
      })
      .catch(() => {});
  };

  const onPlaceChanged = () => {
    const place = autocompleteRef.current?.getPlace();
    const loc = place?.geometry?.location;
    if (!loc) return;
    const lat = loc.lat();
    const lng = loc.lng();
    map?.panTo({ lat, lng });
    map?.setZoom(15);
    onLocationSelect(lat, lng, activeType, place?.formatted_address || place?.name);
    setSearchValue("");
  };

  useEffect(() => {
    if (!(origin && destination && isLoaded)) return;
    new google.maps.DirectionsService()
      .route({
        origin: { lat: origin[0], lng: origin[1] },
        destination: { lat: destination[0], lng: destination[1] },
        travelMode: google.maps.TravelMode.DRIVING,
      })
      .then(setDirections)
      .catch(() => setDirections(null));
  }, [origin, destination, isLoaded]);

  if (!isLoaded) {
    return (
      <div className="flex h-[380px] w-full animate-pulse items-center justify-center bg-slate-100 text-sm font-medium text-slate-400 md:h-[460px]">
        Loading map…
      </div>
    );
  }

  return (
    <div className="relative z-0 h-[380px] w-full overflow-hidden md:h-[460px]">
      <div className="absolute left-3 right-3 top-3 z-10 md:left-4 md:right-auto md:top-4 md:w-96">
        <Autocomplete onLoad={(ac) => (autocompleteRef.current = ac)} onPlaceChanged={onPlaceChanged} options={{ componentRestrictions: { country: "ng" } }}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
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
        {origin && !route && <Marker position={{ lat: origin[0], lng: origin[1] }} label={{ text: "A", color: "white", fontWeight: "700" }} />}
        {destination && !route && <Marker position={{ lat: destination[0], lng: destination[1] }} label={{ text: "B", color: "white", fontWeight: "700" }} />}
        {route && (
          <DirectionsRenderer directions={route} options={{ polylineOptions: { strokeColor: "#ea580c", strokeWeight: 5, strokeOpacity: 0.85 } }} />
        )}
      </GoogleMap>

      <div className="pointer-events-none absolute bottom-3 left-3 z-10">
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
