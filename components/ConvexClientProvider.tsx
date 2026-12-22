"use client";
import { AuthKitProvider, useAccessToken, useAuth } from "@workos-inc/authkit-nextjs/components";
import { ConvexProviderWithAuth, ConvexReactClient } from "convex/react";
import { useCallback, type ReactNode } from "react";
import { VisitorProvider } from "@/lib/visitor";

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

const useWorkOSAuth = () => {
  const { user, loading } = useAuth();
  const { getAccessToken, refresh } = useAccessToken();
  const fetchAccessToken = useCallback(async ({ forceRefreshToken }: { forceRefreshToken: boolean }) => {
    if (!user) return null;
    try {
      return (await (forceRefreshToken ? refresh() : getAccessToken())) ?? null;
    } catch (error) {
      console.error("could not get an access token:", error);
      return null;
    }
  }, [user, getAccessToken, refresh]);
  return { isLoading: loading, isAuthenticated: Boolean(user), fetchAccessToken };
};

export const ConvexClientProvider = ({ children }: { children: ReactNode }) => (
  <AuthKitProvider>
    <ConvexProviderWithAuth client={convex} useAuth={useWorkOSAuth}>
      <VisitorProvider>{children}</VisitorProvider>
    </ConvexProviderWithAuth>
  </AuthKitProvider>
);
