"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/axios-admin";
import { queryKeys } from "@/lib/query-keys";

export type PromoDiscountType = "PERCENT" | "FIXED";

export interface AdminPromoCode {
  id: string;
  code: string;
  description: string | null;
  discountType: PromoDiscountType;
  discountValue: number;
  allSites: boolean;
  siteIds: string[];
  sites: { id: string; name: string }[];
  expiresAt: string;
  quota: number;
  usedCount: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromoCodePayload {
  code: string;
  description?: string | null;
  discountType: PromoDiscountType;
  discountValue: number;
  allSites: boolean;
  siteIds?: string[];
  expiresAt: string;
  quota: number;
  active?: boolean;
}

export type PromoCodePatch = Partial<PromoCodePayload>;

export function useAdminPromoCodes() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.admin.promoCodes(),
    queryFn: async () => {
      const res = await api.get<{ promoCodes: AdminPromoCode[] }>("/v1/admin/promo-codes");
      return res.data.promoCodes;
    },
  });

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.promoCodes() });
  }

  const createMutation = useMutation({
    mutationFn: async (payload: PromoCodePayload) => {
      const res = await api.post<{ promoCode: AdminPromoCode }>("/v1/admin/promo-codes", payload);
      return res.data.promoCode;
    },
    onSuccess: refresh,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: PromoCodePatch }) => {
      const res = await api.patch<{ promoCode: AdminPromoCode }>(
        `/v1/admin/promo-codes/${id}`,
        payload,
      );
      return res.data.promoCode;
    },
    onSuccess: refresh,
  });

  return {
    promoCodes: query.data ?? [],
    isLoading: query.isLoading,
    createPromo: createMutation.mutateAsync,
    updatePromo: updateMutation.mutateAsync,
    isSaving: createMutation.isPending || updateMutation.isPending,
  };
}
