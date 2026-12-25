
import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  apiRequest,
  ApiError,
  refreshSession,
} from "@/lib/api/api-client";
import { decodeToken } from "@/lib/auth/decode-token";
import {
  clearUserActivity,
  isSessionInactiveExpired,
  recordUserActivity,
} from "@/lib/auth/inactivity";
import { setAccessToken } from "@/lib/auth/token-store";
import { publishAuthMessage } from "@/lib/auth/auth-sync";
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

interface ForgotPasswordCredentials {
  email: string;
}

interface ResetPasswordCredentials {
  email: string;
  otp: string;
  newPassword: string;
}

interface ChangePasswordCredentials {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

// Normal login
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
    recordUserActivity(true);

    publishAuthMessage({
      type: "LOGIN",
      user,
      accessToken: response.accessToken,
    });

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

// Restore session
export const restoreSession = createAsyncThunk<
  LoginPayload,
  void,
  { rejectValue: string }
>("auth/restoreSession", async (_, { rejectWithValue }) => {
  try {
    if (isSessionInactiveExpired()) {
      await apiRequest<void>("/api/auth/logout", {
        method: "POST",
      }).catch(() => { });

      setAccessToken(null);
      clearUserActivity();

      return rejectWithValue(
        "Session expired due to 7 days of inactivity",
      );
    }

    const result = await refreshSession();

    if (result.status === "unauthorized") {
      return rejectWithValue("Session expired");
    }

    if (result.status === "temporary-failure") {
      return rejectWithValue("Session temporarily unavailable");
    }

    const response = result.data;

    const user = {
      ...decodeToken(response.accessToken),
      fullName: response.name,
    };

    setAccessToken(response.accessToken);
    recordUserActivity(true);

    return {
      user,
      accessToken: response.accessToken,
    };
  } catch {
    setAccessToken(null);
    return rejectWithValue("Session temporarily unavailable");
  }
});

// Logout
export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, { dispatch }) => {
    try {
      await apiRequest<void>("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      setAccessToken(null);
      clearUserActivity();
      dispatch(clearCredentials());

      publishAuthMessage({ type: "LOGOUT" });
    }
  },
);

// Google login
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
    recordUserActivity(true);

    publishAuthMessage({
      type: "LOGIN",
      user,
      accessToken: response.accessToken,
    });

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

// Register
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

// Forgot password
export const forgotPassword = createAsyncThunk<
  string,
  ForgotPasswordCredentials,
  { rejectValue: string }
>("auth/forgotPassword", async (credentials, { rejectWithValue }) => {
  try {
    return await apiRequest<string>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({
        email: credentials.email.trim(),
      }),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      const data = error.data;

      return rejectWithValue(
        typeof data === "string"
          ? data
          : ((data as { message?: string } | null)?.message ??
            "Unable to process your request."),
      );
    }

    return rejectWithValue("Unable to connect to the server.");
  }
});

// Reset password
export const resetPassword = createAsyncThunk<
  string,
  ResetPasswordCredentials,
  { rejectValue: string }
>("auth/resetPassword", async (credentials, { rejectWithValue }) => {
  try {
    return await apiRequest<string>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      const data = error.data;

      return rejectWithValue(
        typeof data === "string"
          ? data
          : ((data as { message?: string } | null)?.message ??
            "Password reset failed."),
      );
    }

    return rejectWithValue("Unable to connect to the server.");
  }
});

// Change password
export const changePassword = createAsyncThunk<
  string,
  ChangePasswordCredentials,
  { rejectValue: string }
>(
  "auth/changePassword",
  async (credentials, { rejectWithValue, dispatch }) => {
    try {
      const response = await apiRequest<string>(
        "/api/auth/change-password",
        {
          method: "PUT",
          body: JSON.stringify(credentials),
        },
      );

      // Backend has revoked all refresh-token sessions.
      setAccessToken(null);
      clearUserActivity();
      dispatch(clearCredentials());

      publishAuthMessage({ type: "LOGOUT" });

      return response;
    } catch (error) {
      if (error instanceof ApiError) {
        return rejectWithValue(
          typeof error.data === "string"
            ? error.data
            : ((error.data as { message?: string } | null)?.message ??
              "Unable to change password."),
        );
      }

      return rejectWithValue("Unable to connect to the server.");
    }
  },
);

