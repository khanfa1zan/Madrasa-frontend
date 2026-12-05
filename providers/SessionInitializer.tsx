"use client";

import { useEffect, useRef } from "react";
import { restoreSession } from "@/lib/store/features/auth/authThunks";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";

export default function SessionInitializer() {
  const dispatch = useAppDispatch();
  const isInitialized = useAppSelector((state) => state.auth.isInitialized);

  const started = useRef(false);

  useEffect(() => {
    if (!started.current && !isInitialized) {
      started.current = true;
      dispatch(restoreSession());
    }
  }, [dispatch, isInitialized]);

  return null;
}
