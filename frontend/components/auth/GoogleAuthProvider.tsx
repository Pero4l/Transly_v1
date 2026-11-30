"use client";

import { createContext, useContext } from "react";
import { GoogleOAuthProvider } from "@react-oauth/google";

const GoogleEnabledContext = createContext(false);

/** True when a Google Client ID is configured and the OAuth provider is mounted. */
export const useGoogleEnabled = () => useContext(GoogleEnabledContext);

export function GoogleAuthProvider({ children }: { children: React.ReactNode }) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

  if (!clientId) {
    return <GoogleEnabledContext.Provider value={false}>{children}</GoogleEnabledContext.Provider>;
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <GoogleEnabledContext.Provider value={true}>{children}</GoogleEnabledContext.Provider>
    </GoogleOAuthProvider>
  );
}
