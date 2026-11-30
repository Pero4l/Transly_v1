"use client";

import { useJsApiLoader } from "@react-google-maps/api";
import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";

const libraries: "places"[] = ["places"];
const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

type MapsState = {
  /** Maps JS is loaded and the key was accepted — safe to use google.maps.* */
  isLoaded: boolean;
  /** Loading finished without a usable map (no key, bad key, blocked script). Address fields still work. */
  failed: boolean;
};

const GoogleMapsContext = createContext<MapsState>({ isLoaded: false, failed: false });

export const useGoogleMaps = () => useContext(GoogleMapsContext);

declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

function Loader({ children }: { children: ReactNode }) {
  const { isLoaded, loadError } = useJsApiLoader({ id: "google-map-script", googleMapsApiKey: API_KEY, libraries });
  const [authFailed, setAuthFailed] = useState(false);

  useEffect(() => {
    // Google calls this global when the key is invalid, restricted for this domain, or billing is off
    window.gm_authFailure = () => {
      console.error("Google Maps rejected the API key — check key restrictions and billing.");
      setAuthFailed(true);
    };
    return () => {
      delete window.gm_authFailure;
    };
  }, []);

  if (loadError) console.error("Google Maps failed to load:", loadError);
  const failed = !!loadError || authFailed;

  return <GoogleMapsContext.Provider value={{ isLoaded: isLoaded && !failed, failed }}>{children}</GoogleMapsContext.Provider>;
}

export const GoogleMapsProvider = ({ children }: { children: ReactNode }) => {
  if (!API_KEY) {
    if (typeof window !== "undefined") console.warn("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not set — maps and place search are disabled.");
    return <GoogleMapsContext.Provider value={{ isLoaded: false, failed: true }}>{children}</GoogleMapsContext.Provider>;
  }
  return <Loader>{children}</Loader>;
};
