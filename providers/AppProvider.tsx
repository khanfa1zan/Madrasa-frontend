"use client";

import { GoogleOAuthProvider } from "@react-oauth/google";
import StoreProvider from "@/providers/StoreProvider";
import { LanguageProvider } from "@/providers/LanguageProvider";

export default function AppProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LanguageProvider>
      <GoogleOAuthProvider
        clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!}
      >
        <StoreProvider>{children}</StoreProvider>
      </GoogleOAuthProvider>
    </LanguageProvider>
  );
}
