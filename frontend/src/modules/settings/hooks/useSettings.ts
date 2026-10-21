import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  settingsApi,
  EmailConfig,
  EmailRecipient,
  NotificationPreference,
} from "../../../services/settingsApi";
import { twoFactorApi, TwoFactorStatus } from "../../../services/twoFactorApi";

// ─── Queries ────────────────────────────────────────────────────────────────

export function useEmailConfig() {
  return useQuery<EmailConfig | null>({
    queryKey: ["settings", "email"],
    queryFn: settingsApi.getEmailConfig,
  });
}

export function useRecipients() {
  return useQuery<EmailRecipient[]>({
    queryKey: ["settings", "recipients"],
    queryFn: settingsApi.getRecipients,
  });
}

export function useNotificationPreferences() {
  return useQuery<NotificationPreference>({
    queryKey: ["settings", "notifications"],
    queryFn: settingsApi.getNotificationPreferences,
  });
}

export function useTwoFactorStatus() {
  return useQuery<TwoFactorStatus>({
    queryKey: ["settings", "2fa"],
    queryFn: twoFactorApi.getStatus,
  });
}

// ─── Mutations: Email Config ────────────────────────────────────────────────

export function useUpdateEmailConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      smtpHost: string;
      smtpPort?: number;
      smtpSecure?: boolean;
      smtpUser: string;
      smtpPassword?: string;
      smtpFromEmail: string;
      smtpFromName?: string;
    }) => settingsApi.updateEmailConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings", "email"] });
    },
  });
}

export function useTestEmail() {
  return useMutation({
    mutationFn: (recipientEmail: string) =>
      settingsApi.testEmail(recipientEmail),
  });
}

// ─── Mutations: Recipients ──────────────────────────────────────────────────

export function useCreateRecipient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      email: string;
      name?: string;
      notifyOnBackupSuccess?: boolean;
      notifyOnBackupFailure?: boolean;
      notifyOnRestoreSuccess?: boolean;
      notifyOnRestoreFailure?: boolean;
    }) => settingsApi.createRecipient(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings", "recipients"] });
    },
  });
}

export function useUpdateRecipient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: {
        email?: string;
        name?: string;
        notifyOnBackupSuccess?: boolean;
        notifyOnBackupFailure?: boolean;
        notifyOnRestoreSuccess?: boolean;
        notifyOnRestoreFailure?: boolean;
      };
    }) => settingsApi.updateRecipient(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings", "recipients"] });
    },
  });
}

export function useToggleRecipient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => settingsApi.toggleRecipient(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings", "recipients"] });
    },
  });
}

export function useDeleteRecipient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => settingsApi.deleteRecipient(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings", "recipients"] });
    },
  });
}

// ─── Mutations: Notification Preferences ────────────────────────────────────

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      notifyOnBackupSuccess?: boolean;
      notifyOnBackupFailure?: boolean;
      notifyOnRestoreSuccess?: boolean;
      notifyOnRestoreFailure?: boolean;
      notifyOnScheduleMissed?: boolean;
      maxEmailsPerHour?: number;
      missingBackupDays?: number;
      storageWarningPercent?: number;
    }) => settingsApi.updateNotificationPreferences(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings", "notifications"] });
    },
  });
}
