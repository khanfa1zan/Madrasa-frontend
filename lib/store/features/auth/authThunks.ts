import { createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest, ApiError, refreshSession } from "@/lib/api/api-client";
import { decodeToken } from "@/lib/auth/decode-token";
import { setAccessToken } from "@/lib/auth/token-store";
import type { LoginResponse } from "@/types/user";
import { clearCredentials } from "./authSlice";

interface LoginCredentials {
  email: string;
  password: string;
}

interface LoginPayload {
  user: ReturnType<typeof decodeToken>;
  accessToken: string;
}

export const loginUser = createAsyncThunk<
  LoginPayload,
  LoginCredentials,
  { rejectValue: string }
>("auth/login", async (credentials, { rejectWithValue }) => {
  try {
    const response = await apiRequest<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });

    const user = decodeToken(response.accessToken);

    setAccessToken(response.accessToken);

    return {
      user,
      accessToken: response.accessToken,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      const data = error.data as { message?: string } | null;

      return rejectWithValue(
        data?.message ?? "Login failed. Please check your credentials.",
      );
    }

    return rejectWithValue("Unable to connect to the server.");
  }
});

export const restoreSession = createAsyncThunk<
  LoginPayload,
  void,
  { rejectValue: string }
>("auth/restoreSession", async (_, { rejectWithValue }) => {
  try {
    const response = await refreshSession();

    if (!response?.accessToken) {
      return rejectWithValue("Session expired or unavailable");
    }

    const user = decodeToken(response.accessToken);

    return {
      user,
      accessToken: response.accessToken,
    };
  } catch {
    setAccessToken(null);
    return rejectWithValue("Session expired or unavailable");
  }
});

export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, { dispatch }) => {
    try {
      await apiRequest<void>("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      setAccessToken(null);
      dispatch(clearCredentials());
    }
  },
);
