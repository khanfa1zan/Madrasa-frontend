import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthenticatedUser } from "@/types/user";
import {
  loginUser,
  logoutUser,
  restoreSession,
  loginWithGoogle,
} from "./authThunks";

interface AuthState {
  user: AuthenticatedUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  status: "idle" | "loading" | "failed";
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isInitialized: false,
  status: "idle",
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        user: AuthenticatedUser;
        accessToken: string;
      }>,
    ) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.isAuthenticated = true;
    },

    clearCredentials: (state) => {
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.status = "idle";
      state.error = null;
    },

    setInitialized: (state) => {
      state.isInitialized = true;
    },

    updateUserProfileName: (state, action: PayloadAction<string>) => {
      if (state.user) {
        state.user.fullName = action.payload;
      }
    },
  },

  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        state.isInitialized = true;
        state.status = "idle";
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.status = "failed";
        state.error = action.payload ?? "Login failed";
      })

      // Restore session
      // .addCase(restoreSession.fulfilled, (state, action) => {
      //   state.user = action.payload.user;
      //   state.accessToken = action.payload.accessToken;
      //   state.isAuthenticated = true;
      //   state.isInitialized = true;
      //   state.status = "idle";
      //   state.error = null;
      // })
      // .addCase(restoreSession.rejected, (state) => {
      //   state.user = null;
      //   state.accessToken = null;
      //   state.isAuthenticated = false;
      //   state.isInitialized = true;
      //   state.status = "idle";
      //   state.error = null;
      // })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.isInitialized = true;
        state.status = "idle";
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state) => {
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.isInitialized = true;
        state.status = "idle";
        state.error = null;
      })
      // Google Login
      .addCase(loginWithGoogle.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginWithGoogle.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        state.isInitialized = true;
        state.status = "idle";
        state.error = null;
      })
      .addCase(loginWithGoogle.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload ?? "Google login failed";
      })
      .addCase(restoreSession.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.isAuthenticated = true;
        state.isInitialized = true;
        state.status = "idle";
        state.error = null;
      })
      .addCase(restoreSession.rejected, (state, action) => {
        const error = action.payload;

        if (error === "Session temporarily unavailable") {
          // Preserve existing authentication during temporary server failure.
          state.status = "idle";
          state.isInitialized = true;
          state.error = null;
          return;
        }

        // Actual expired or invalid session.
        state.user = null;
        state.accessToken = null;
        state.isAuthenticated = false;
        state.isInitialized = true;
        state.status = "idle";
        state.error = null;
      })
      ;
  },
});

export const {
  setCredentials,
  clearCredentials,
  setInitialized,
  updateUserProfileName,
} = authSlice.actions;

export default authSlice.reducer;
