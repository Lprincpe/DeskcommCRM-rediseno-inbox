"use client";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { showApiError } from "@/components/feedback/ApiErrorToast";

/** POST /api/v1/team/[user_id]/password — a senha que quem administra digita. */
export function useSetMemberPassword() {
  return useMutation({
    mutationFn: async (input: { userId: string; password: string; exigirTroca: boolean }) =>
      apiClient.post(`/api/v1/team/${input.userId}/password`, {
        password: input.password,
        exigir_troca: input.exigirTroca,
      }),
    onError: showApiError,
  });
}
