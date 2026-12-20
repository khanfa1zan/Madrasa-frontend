"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { apiRequest } from "@/lib/api/api-client";
import LoadingButton from "@/components/ui/LoadingButton";
import {
  ListSkeleton,
  LoadingReveal,
  Skeleton,
} from "@/components/ui/Skeleton";
import { useAppSelector } from "@/lib/store/hooks";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";

interface RegistrationRequest {
  id: number;
  fullName: string;
  email: string;
  createdAt: string;
}
interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
  teacher: { id: number; fullName: string } | null;
}
interface ApproveRegistrationResponse {
  message: string;
  userId: number;
}

type UserRole = "ADMIN" | "TEACHER";

export default function RegistrationRequestsScreen() {
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const [requests, setRequests] = useState<RegistrationRequest[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<Record<number, UserRole>>(
    {},
  );
  const [assignmentTeacher, setAssignmentTeacher] = useState<{
    id: number;
    fullName: string;
  } | null>(null);

  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [batchLoading, setBatchLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processingAction, setProcessingAction] = useState<{
    id: number;
    type: "approve" | "reject";
  } | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const isInitialized = useAppSelector((state) => state.auth.isInitialized);

  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  function handleBatchSelection(batchId: number) {
    setSelectedBatchId(selectedBatchId === batchId ? null : batchId);
  }

  async function handleAssignBatch() {
    if (!assignmentTeacher || selectedBatchId === null || assigning) return;

    try {
      setAssigning(true);
      setError("");

      await apiRequest(`/api/batches/${selectedBatchId}`, {
        method: "PUT",
        body: JSON.stringify({
          teacherId: assignmentTeacher.id,
        }),
      });

      const teacherName = assignmentTeacher.fullName;
      setAssignmentTeacher(null);
      setSelectedBatchId(null);
      setSuccess(`${teacherName} — ${t.registrationPage.teacherApprovedDesc}`);
      showToast({
        variant: "success",
        title: t.registrationPage.teacherApprovedToast,
        description: `${teacherName} · ${t.registrationPage.teacherApprovedDesc}`,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : t.registrationPage.failedToAssignBatches;
      setError(message);
      showToast({
        variant: "error",
        title: t.registrationPage.failedToAssignBatches,
        description: message,
      });
    } finally {
      setAssigning(false);
    }
  }
  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest<RegistrationRequest[]>(
        "/api/super-admin/registration-requests",
      );

      setRequests(data);
      window.dispatchEvent(
        new CustomEvent("madrasa:registration-requests-updated", {
          detail: { count: data.length },
        }),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t.registrationPage.failedToLoadRequests,
      );
    } finally {
      setLoading(false);
    }
  }, [t.registrationPage.failedToLoadRequests]);
  const fetchAvailableBatches = async () => {
    try {
      setBatchLoading(true);

      const data = await apiRequest<Batch[]>("/api/batches");

      setBatches(
        data.filter((batch) => batch.isActive && batch.teacher === null),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t.batchesPage.failedToLoadBatches,
      );
    } finally {
      setBatchLoading(false);
    }
  };

  useEffect(() => {
    if (!isInitialized) return;

    if (!isAuthenticated) {
      setLoading(false);
      setError(t.registrationPage.failedToLoadRequests);
      return;
    }

    void fetchRequests();
  }, [
    isInitialized,
    isAuthenticated,
    fetchRequests,
    t.registrationPage.failedToLoadRequests,
  ]);

  async function handleApprove(requestId: number) {
    if (processingAction !== null) return;

    try {
      setProcessingAction({ id: requestId, type: "approve" });
      setError("");
      setSuccess("");

      const selectedRole = selectedRoles[requestId] ?? "TEACHER";
      const request = requests.find((item) => item.id === requestId);

      const approvalResponse = await apiRequest<ApproveRegistrationResponse>(
        `/api/super-admin/registration-requests/${requestId}/approve`,
        {
          method: "PATCH",
          body: JSON.stringify({ role: selectedRole }),
        },
      );
      setRequests((previous) => {
        const next = previous.filter((item) => item.id !== requestId);
        window.dispatchEvent(
          new CustomEvent("madrasa:registration-requests-updated", {
            detail: { count: next.length },
          }),
        );
        return next;
      });

      const roleLabel =
        selectedRole === "TEACHER"
          ? t.registrationPage.teacher
          : t.registrationPage.admin;
      const approvalTitle =
        selectedRole === "TEACHER"
          ? t.registrationPage.teacherApprovedToast
          : t.registrationPage.adminApprovedToast;
      const approvalDesc = request
        ? `${request.fullName} (${roleLabel}) — ${t.registrationPage.approvedToastDesc}`
        : undefined;

      setSuccess(approvalDesc ?? approvalTitle);
      showToast({
        variant: "success",
        title: approvalTitle,
        description: approvalDesc,
      });

      if (selectedRole === "TEACHER" && request) {
        setAssignmentTeacher({
          id: approvalResponse.userId,
          fullName: request.fullName,
        });

        setSelectedBatchId(null);
        await fetchAvailableBatches();
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t.registrationPage.failedToApprove;
      setError(message);
      showToast({
        variant: "error",
        title: t.registrationPage.failedToApprove,
        description: message,
      });
    } finally {
      setProcessingAction(null);
    }
  }

  async function handleReject(requestId: number) {
    if (processingAction !== null) return;

    try {
      setProcessingAction({ id: requestId, type: "reject" });
      setError("");
      setSuccess("");

      const rejectedRequest = requests.find((item) => item.id === requestId);

      await apiRequest(
        `/api/super-admin/registration-requests/${requestId}/reject`,
        { method: "PATCH" },
      );

      setRequests((previous) => {
        const next = previous.filter((request) => request.id !== requestId);
        window.dispatchEvent(
          new CustomEvent("madrasa:registration-requests-updated", {
            detail: { count: next.length },
          }),
        );
        return next;
      });
      setSuccess(
        rejectedRequest
          ? `${rejectedRequest.fullName} — ${t.registrationPage.requestRejectedDesc}`
          : t.registrationPage.requestRejectedToast,
      );
      showToast({
        variant: "info",
        title: t.registrationPage.requestRejectedToast,
        description: rejectedRequest
          ? `${rejectedRequest.fullName} — ${t.registrationPage.requestRejectedDesc}`
          : undefined,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t.registrationPage.failedToReject;
      setError(message);
      showToast({
        variant: "error",
        title: t.registrationPage.failedToReject,
        description: message,
      });
    } finally {
      setProcessingAction(null);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="fix space-y-5 pt-5 pb-[calc(7.5rem+env(safe-area-inset-bottom))]"
    >
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-text-primary">
          {t.registrationPage.title}
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          {t.registrationPage.subtitle}
        </p>
      </div>

      {/* Overview */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1, duration: 0.3 }}
        className="rounded-xl border border-border bg-surface p-4 shadow-sm"
      >
        <p className="text-sm text-text-muted">
          {t.registrationPage.pendingRequests}
        </p>
        {loading ? (
          <Skeleton className="mt-1.5 h-8 w-12" />
        ) : (
          <p className="mt-1 text-2xl font-bold text-primary">
            {requests.length}
          </p>
        )}
      </motion.div>

      {/* Feedback */}
      <AnimatePresence mode="sync">
        {error && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </motion.div>
        )}

        {success && (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="rounded-lg border border-primary-light bg-primary-light p-3 text-sm text-primary-dark"
          >
            {success}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Requests */}
      {loading ? (
        <ListSkeleton
          count={3}
          variant="card"
          label={t.registrationPage.loadingRequests}
        />
      ) : requests.length === 0 ? (
        <LoadingReveal>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-border bg-surface p-8 text-center shadow-sm"
          >
            <p className="font-semibold text-text-primary">
              {t.registrationPage.noPendingRequests}
            </p>
            <p className="mt-1 text-sm text-text-muted">
              {t.registrationPage.newRequestsHint}
            </p>
          </motion.div>
        </LoadingReveal>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {requests.map((request, index) => (
              <motion.div
                key={request.id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: -25, scale: 0.97 }}
                transition={{
                  duration: 0.25,
                  delay: index * 0.04,
                  layout: { duration: 0.25 },
                }}
                whileHover={{ y: -2 }}
                className="rounded-xl border border-border bg-surface p-4 shadow-sm"
              >
                {/* User Details */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-text-primary">
                      {request.fullName}
                    </h2>

                    <p
                      dir="ltr"
                      className="mt-1 w-fit break-all text-sm text-text-secondary"
                    >
                      {request.email}
                    </p>

                    <p className="mt-2 text-xs text-text-muted">
                      {t.registrationPage.submitted}{" "}
                      {new Date(request.createdAt).toLocaleDateString(
                        language === "ur" ? "ur-PK" : "en-IN",
                      )}
                    </p>
                  </div>

                  <span className="w-fit rounded-full bg-primary-light px-3 py-1 text-xs font-medium text-primary-dark">
                    {t.registrationPage.pending}
                  </span>
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center">
                  <select
                    value={selectedRoles[request.id] ?? "TEACHER"}
                    onChange={(event) =>
                      setSelectedRoles((previous) => ({
                        ...previous,
                        [request.id]: event.target.value as UserRole,
                      }))
                    }
                    disabled={processingAction?.id === request.id}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary outline-none transition focus:border-primary sm:w-auto"
                  >
                    <option value="TEACHER">
                      {t.registrationPage.teacher}
                    </option>
                    <option value="ADMIN">{t.registrationPage.admin}</option>
                  </select>

                  <div className="flex gap-2 sm:ms-auto">
                    <LoadingButton
                      type="button"
                      onClick={() => handleReject(request.id)}
                      isLoading={
                        processingAction?.id === request.id &&
                        processingAction.type === "reject"
                      }
                      loadingText={t.registrationPage.rejecting}
                      disabled={processingAction !== null}
                      className="flex-1 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50 sm:flex-none"
                    >
                      {t.registrationPage.reject}
                    </LoadingButton>

                    <LoadingButton
                      type="button"
                      onClick={() => handleApprove(request.id)}
                      isLoading={
                        processingAction?.id === request.id &&
                        processingAction.type === "approve"
                      }
                      loadingText={t.registrationPage.approving}
                      disabled={processingAction !== null}
                      className="flex-1 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-50 sm:flex-none"
                    >
                      {t.registrationPage.approve}
                    </LoadingButton>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      <AnimatePresence>
        {assignmentTeacher && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-2xl bg-surface p-5 shadow-xl"
            >
              <h2 className="text-lg font-bold text-text-primary">
                {t.registrationPage.assignBatchesTitle}
              </h2>

              <p className="mt-1 text-sm text-text-secondary">
                {assignmentTeacher.fullName}{" "}
                {t.registrationPage.approvedTeacherHint}
              </p>

              <div className="mt-5 max-h-64 space-y-2 overflow-y-auto">
                {batchLoading ? (
                  <ListSkeleton
                    count={3}
                    variant="checkbox"
                    label={t.common.loading}
                  />
                ) : batches.length === 0 ? (
                  <p className="py-5 text-center text-sm text-text-muted">
                    {t.common.noActiveBatchesFound}
                  </p>
                ) : (
                  batches.map((batch) => (
                    <label
                      key={batch.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition hover:bg-surface-muted"
                    >
                      <input
                        type="radio"
                        name="batch-selection"
                        checked={selectedBatchId === batch.id}
                        onChange={() => handleBatchSelection(batch.id)}
                        disabled={assigning}
                        className="h-4 w-4 accent-primary"
                      />

                      <div>
                        <p className="text-sm font-semibold text-text-primary">
                          {batch.batchName}
                        </p>
                        <p dir="ltr" className="w-fit text-xs text-text-muted">
                          {batch.startTime} - {batch.endTime}
                        </p>
                      </div>
                    </label>
                  ))
                )}
              </div>

              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setAssignmentTeacher(null);
                    setSelectedBatchId(null);
                  }}
                  disabled={assigning}
                  className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-surface-muted disabled:opacity-50"
                >
                  {t.registrationPage.skipForNow}
                </button>

                <LoadingButton
                  type="button"
                  onClick={handleAssignBatch}
                  isLoading={assigning}
                  loadingText={t.registrationPage.assigning}
                  disabled={batchLoading || selectedBatchId === null}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                >
                  {t.registrationPage.assignBatchesButton}
                </LoadingButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
