
"use client";

export type AuthSyncMessage =
    | {
        type: "LOGIN";
        user: unknown;
        accessToken: string;
    }
    | {
        type: "LOGOUT";
    }
    | {
        type: "TOKEN_UPDATED";
        accessToken: string;
    }
    | {
        type: "TOKEN_REQUEST";
    }
    | {
        type: "TOKEN_RESPONSE";
        accessToken: string;
        name: string;
    };

const CHANNEL_NAME = "madrasa-auth";

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
    if (
        typeof window === "undefined" ||
        !("BroadcastChannel" in window)
    ) {
        return null;
    }

    if (!channel) {
        channel = new BroadcastChannel(CHANNEL_NAME);
    }

    return channel;
}

export function publishAuthMessage(message: AuthSyncMessage): void {
    getChannel()?.postMessage(message);
}

export function subscribeToAuthMessages(
    callback: (message: AuthSyncMessage) => void,
): () => void {
    const authChannel = getChannel();

    if (!authChannel) return () => { };

    const handler = (event: MessageEvent<AuthSyncMessage>) => {
        callback(event.data);
    };

    authChannel.addEventListener("message", handler);

    return () => {
        authChannel.removeEventListener("message", handler);
    };
}

// Request a valid access token from another open tab.
export function requestAccessTokenFromOtherTab(
    timeoutMs = 700,
): Promise<{ accessToken: string; name: string } | null> {
    const authChannel = getChannel();

    if (!authChannel) {
        return Promise.resolve(null);
    }

    return new Promise((resolve) => {
        let settled = false;

        const cleanup = () => {
            authChannel.removeEventListener("message", handler);
            clearTimeout(timeout);
        };

        const finish = (
            token: { accessToken: string; name: string } | null,
        ) => {
            if (settled) return;

            settled = true;
            cleanup();
            resolve(token);
        };

        const handler = (event: MessageEvent<AuthSyncMessage>) => {
            if (event.data.type === "TOKEN_RESPONSE") {
                finish({
                    accessToken: event.data.accessToken,
                    name: event.data.name,
                });
            }
        };

        const timeout = setTimeout(() => finish(null), timeoutMs);

        authChannel.addEventListener("message", handler);

        authChannel.postMessage({ type: "TOKEN_REQUEST" });
    });
}
