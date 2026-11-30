"use client";

import { useRef, useState } from "react";
import { Autocomplete } from "@react-google-maps/api";
import { toast } from "sonner";
import { Crosshair, Loader2, MapPin } from "lucide-react";
import { useGoogleMaps } from "@/components/providers/GoogleMapsProvider";
import { getCurrentPosition, reverseGeocode, coordsLabel, JOS_BOUNDS, type Place } from "@/lib/geo";
import { cn } from "@/lib/cn";

const AUTOCOMPLETE_OPTIONS: google.maps.places.AutocompleteOptions = {
  componentRestrictions: { country: "ng" },
  bounds: JOS_BOUNDS,
  strictBounds: false,
  fields: ["formatted_address", "geometry", "name"],
};

/** Name + address for a Places result, so landmarks ("Ahmadu Bello Way Mall") keep their name. */
export function placeLabel(place: google.maps.places.PlaceResult) {
  const addr = place.formatted_address || "";
  if (place.name && !addr.toLowerCase().startsWith(place.name.toLowerCase())) return addr ? `${place.name}, ${addr}` : place.name;
  return addr || place.name || "";
}

/** True while Google's suggestion list is open, so Enter picks a suggestion instead of submitting the form. */
const suggestionsOpen = () =>
  Array.from(document.querySelectorAll<HTMLElement>(".pac-container")).some((el) => el.offsetParent !== null && el.childElementCount > 0);

export function useDetectLocation(onFound: (place: Place) => void) {
  const [detecting, setDetecting] = useState(false);
  const detect = async () => {
    setDetecting(true);
    try {
      const pos = await getCurrentPosition();
      const address = (await reverseGeocode(pos)) || coordsLabel(pos);
      onFound({ lat: pos.lat, lng: pos.lng, address });
      if (pos.accuracy > 500) toast.warning("Your location is approximate — please double-check the address.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't get your location.");
    } finally {
      setDetecting(false);
    }
  };
  return { detect, detecting };
}

/**
 * Address field with Google Places suggestions when Maps is available, and a plain input otherwise (never blocked).
 * `onPlaceSelect` fires with coordinates when a suggestion or the current location is chosen.
 */
export function AddressInput({
  value,
  onChange,
  onPlaceSelect,
  onBlur,
  onFocus,
  detectLocation = false,
  id,
  name,
  placeholder = "Start typing your address",
  required,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  onPlaceSelect?: (place: Place) => void;
  onBlur?: () => void;
  onFocus?: () => void;
  /** Show a "use my current location" button inside the field */
  detectLocation?: boolean;
  id?: string;
  name?: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
}) {
  const { isLoaded } = useGoogleMaps();
  const ref = useRef<google.maps.places.Autocomplete | null>(null);
  const { detect, detecting } = useDetectLocation((place) => {
    onChange(place.address);
    onPlaceSelect?.(place);
  });

  const input = (
    <input
      id={id}
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      onFocus={onFocus}
      onKeyDown={(e) => {
        if (e.key === "Enter" && isLoaded && suggestionsOpen()) e.preventDefault();
      }}
      placeholder={placeholder}
      required={required}
      autoComplete="street-address"
      className={cn("field pl-9", detectLocation && "pr-11", className)}
    />
  );

  return (
    <div className="relative">
      <MapPin className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
      {isLoaded ? (
        <Autocomplete
          onLoad={(ac) => (ref.current = ac)}
          onPlaceChanged={() => {
            const place = ref.current?.getPlace();
            const loc = place?.geometry?.location;
            if (!place || !loc) return; // user pressed Enter on free text — keep what they typed
            const address = placeLabel(place);
            onChange(address);
            onPlaceSelect?.({ lat: loc.lat(), lng: loc.lng(), address });
          }}
          options={AUTOCOMPLETE_OPTIONS}
        >
          {input}
        </Autocomplete>
      ) : (
        input
      )}
      {detectLocation && (
        <button
          type="button"
          onClick={detect}
          disabled={detecting}
          title="Use my current location"
          aria-label="Use my current location"
          className="absolute right-1.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-orange-50 hover:text-orange-600 disabled:opacity-60"
        >
          {detecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}
