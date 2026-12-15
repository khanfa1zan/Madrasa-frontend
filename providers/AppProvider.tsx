"use client";

import { GoogleOAuthProvider } from "@react-oauth/google";
import StoreProvider from "@/providers/StoreProvider";

export default function AppProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}>
      <StoreProvider>{children}</StoreProvider>
    </GoogleOAuthProvider>
  );
}
