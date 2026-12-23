"use client";

import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { apiRequest } from "@/lib/api/api-client";

interface DownloadUrlResponse {
  downloadUrl: string;
  expiresInSeconds: number;
}

interface CachedPhoto {
  url: string | null;
  expiresAt: number;
}

const photoCache = new Map<number, CachedPhoto>();

interface StudentPhotoAvatarProps {
  studentId: number;
  fullName: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  onClick?: (photoUrl: string | null) => void;
}

function getInitials(fullName: string): string {
  return fullName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

const sizeClasses: Record<"sm" | "md" | "lg", string> = {
  sm: "h-10 w-10 text-xs",
  md: "h-12 w-12 text-sm",
  lg: "h-24 w-24 text-2xl sm:h-28 sm:w-28",
};

function getFreshCachedPhoto(studentId: number): CachedPhoto | null {
  const cached = photoCache.get(studentId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }
  return null;
}

function StudentPhotoAvatarInner({
  studentId,
  fullName,
  size = "lg",
  className = "",
  onClick,
}: StudentPhotoAvatarProps) {
  const initialCached = getFreshCachedPhoto(studentId);

  const [photoUrl, setPhotoUrl] = useState<string | null>(
    initialCached?.url ?? null,
  );
  const [fetching, setFetching] = useState<boolean>(!initialCached);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (getFreshCachedPhoto(studentId)) {
      return;
    }

    let active = true;

    async function loadPhotoUrl() {
      try {
        const response = await apiRequest<DownloadUrlResponse>(
          `/api/students/files/${studentId}/STUDENT_PHOTO/download-url`,
        );

        if (!active) return;

        const ttlMs = Math.max(30, response.expiresInSeconds - 15) * 1000;
        photoCache.set(studentId, {
          url: response.downloadUrl,
          expiresAt: Date.now() + ttlMs,
        });
        setPhotoUrl(response.downloadUrl);
      } catch {
        if (!active) return;
        photoCache.set(studentId, {
          url: null,
          expiresAt: Date.now() + 60_000,
        });
        setPhotoUrl(null);
      } finally {
        if (active) setFetching(false);
      }
    }

    void loadPhotoUrl();

    return () => {
      active = false;
    };
  }, [studentId]);

  const initials = getInitials(fullName);
  const showImage = Boolean(photoUrl) && !imageError;

  const inner = (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-light font-bold text-primary ${sizeClasses[size]} ${className}`}
    >
      {showImage ? (
        <>
          {!imageLoaded && (
            <span
              aria-hidden="true"
              className="skeleton-shimmer absolute inset-0 rounded-full"
            />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl!}
            alt={`${fullName} profile photo`}
            onLoad={() => setImageLoaded(true)}
            onError={() => {
              setImageError(true);
              setImageLoaded(false);
            }}
            className={`h-full w-full object-cover object-center transition-opacity duration-200 ${
              imageLoaded ? "opacity-100" : "opacity-0"
            }`}
          />
        </>
      ) : fetching ? (
        <span
          aria-hidden="true"
          className="skeleton-shimmer absolute inset-0 rounded-full"
        />
      ) : initials ? (
        <span>{initials}</span>
      ) : (
        <UserRound size={size === "lg" ? 36 : size === "md" ? 20 : 16} />
      )}
    </div>
  );

  if (onClick && showImage && imageLoaded) {
    return (
      <button
        type="button"
        onClick={() => onClick(photoUrl)}
        className="shrink-0 cursor-zoom-in rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        aria-label="View full photo"
      >
        {inner}
      </button>
    );
  }

  return inner;
}

/**
 * Circular student profile avatar that fetches the presigned Cloudflare R2 photo URL
 * and gracefully falls back to initials/avatar when loading, missing, or broken.
 */
export default function StudentPhotoAvatar(props: StudentPhotoAvatarProps) {
  return <StudentPhotoAvatarInner key={props.studentId} {...props} />;
}
