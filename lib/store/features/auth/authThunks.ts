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

interface RegisterCredentials {
  fullName: string;
  email: string;
  password: string;
}

interface RegisterResponse {
  message: string;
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

    const user = {
      ...decodeToken(response.accessToken),
      fullName: response.name,
    };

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

    const user = {
      ...decodeToken(response.accessToken),
      fullName: response.name,
    };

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

export const loginWithGoogle = createAsyncThunk<
  LoginPayload,
  string,
  { rejectValue: string }
>("auth/loginWithGoogle", async (idToken, { rejectWithValue }) => {
  try {
    const response = await apiRequest<LoginResponse>("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ idToken }),
    });

    const user = {
      ...decodeToken(response.accessToken),
      fullName: response.name,
    };

    setAccessToken(response.accessToken);

    return {
      user,
      accessToken: response.accessToken,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      const data = error.data as { message?: string } | null;

      return rejectWithValue(data?.message ?? "Google sign-in failed.");
    }

    return rejectWithValue("Unable to connect to the server.");
  }
});

export const registerUser = createAsyncThunk<
  RegisterResponse,
  RegisterCredentials,
  { rejectValue: string }
>("auth/register", async (credentials, { rejectWithValue }) => {
  try {
    return await apiRequest<RegisterResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        fullName: credentials.fullName.trim(),
        email: credentials.email.trim(),
        password: credentials.password,
      }),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      const data = error.data as { message?: string } | null;

      return rejectWithValue(
        data?.message ?? "Registration failed. Please try again.",
      );
    }

    return rejectWithValue("Unable to connect to the server.");
  }
});
