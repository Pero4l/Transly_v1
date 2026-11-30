"use client";

import { useRef } from "react";
import { Autocomplete } from "@react-google-maps/api";
import { MapPin } from "lucide-react";
import { useGoogleMaps } from "@/components/providers/GoogleMapsProvider";
import { cn } from "@/lib/cn";

/** Address field with Google Places suggestions when Maps is available; a plain input otherwise (never blocked). */
export function AddressInput({
  value,
  onChange,
  id,
  placeholder = "Start typing your address",
  required,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
}) {
  const { isLoaded } = useGoogleMaps();
  const ref = useRef<google.maps.places.Autocomplete | null>(null);

  const input = (
    <input
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      autoComplete="street-address"
      className={cn("field pl-9", className)}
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
            if (place?.formatted_address) onChange(place.formatted_address);
          }}
          options={{ componentRestrictions: { country: "ng" } }}
        >
          {input}
        </Autocomplete>
      ) : (
        input
      )}
    </div>
  );
}
