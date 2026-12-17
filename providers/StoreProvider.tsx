"use client";

import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import ColdStartBanner from "@/components/ui/ColdStartBanner";
import { makeStore, type AppStore } from "@/lib/store/store";
import { PageTransitionProvider } from "./PageTransitionProvider";
import SessionInitializer from "./SessionInitializer";
import { ToastProvider } from "./ToastProvider";

interface StoreProviderProps {
  children: React.ReactNode;
}

export default function StoreProvider({ children }: StoreProviderProps) {
  const [store, setStore] = useState<AppStore | null>(null);

  useEffect(() => {
    setStore(makeStore());
  }, []);

  if (!store) {
    return null;
  }

  return (
    <Provider store={store}>
      <SessionInitializer />
      <ColdStartBanner />
      <ToastProvider>
        <PageTransitionProvider>{children}</PageTransitionProvider>
      </ToastProvider>
    </Provider>
  );
}
