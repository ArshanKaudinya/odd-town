"use client";
import { AuthKitProvider, useAccessToken, useAuth } from "@workos-inc/authkit-nextjs/components";
import { ConvexProviderWithAuth, ConvexReactClient } from "convex/react";
import { unstable_isUnrecognizedActionError as isFromOlderRelease } from "next/navigation";
import { useCallback, type ReactNode } from "react";
import { untilAnswered } from "@/lib/until-answered";
import { VisitorProvider } from "@/lib/visitor";

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

/** A null token signs the person out until the page is reloaded, so it is only for a session that is really over. A lost connection or a broken server is waited out. */
const useWorkOSAuth = () => {
  const { user, loading } = useAuth();
  const { getAccessToken, refresh } = useAccessToken();
  const fetchAccessToken = useCallback(async ({ forceRefreshToken }: { forceRefreshToken: boolean }) => {
    if (!user) return null;
    try {
      return (await untilAnswered(forceRefreshToken ? refresh : getAccessToken, isFromOlderRelease)) ?? null;
    } catch (error) {
      console.error("could not get an access token:", error);
      return null;
    }
  }, [user, getAccessToken, refresh]);
  return { isLoading: loading, isAuthenticated: Boolean(user), fetchAccessToken };
};

export const ConvexClientProvider = ({ children }: { children: ReactNode }) => (
  // Its check for an expired session reloads the page whenever the network is down, and takes unsaved text with it.
  <AuthKitProvider onSessionExpired={false}>
    <ConvexProviderWithAuth client={convex} useAuth={useWorkOSAuth}>
      <VisitorProvider>{children}</VisitorProvider>
    </ConvexProviderWithAuth>
  </AuthKitProvider>
);
