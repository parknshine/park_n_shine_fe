"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Tag, X } from "lucide-react";
import api from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { queryKeys } from "@/lib/query-keys";
import { useTranslation } from "@/i18n";

const ERROR_KEYS: Record<string, string> = {
  PROMO_NOT_FOUND: "booking.promo.errors.notFound",
  PROMO_INVALID: "booking.promo.errors.notFound",
  PROMO_INACTIVE: "booking.promo.errors.inactive",
  PROMO_EXPIRED: "booking.promo.errors.expired",
  PROMO_QUOTA_EXHAUSTED: "booking.promo.errors.quota",
  PROMO_SITE_MISMATCH: "booking.promo.errors.site",
  PROMO_SITE_REQUIRED: "booking.promo.errors.site",
  PROMO_ALREADY_CHARGED: "booking.promo.errors.charged",
  PROMO_BOOKING_NOT_EDITABLE: "booking.promo.errors.generic",
};

function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

function errorMessage(error: unknown, t: (key: string) => string): string {
  const code = (error as { code?: string } | null)?.code;
  if (code && ERROR_KEYS[code]) return t(ERROR_KEYS[code]);
  if (error instanceof Error && error.message) return error.message;
  return t("booking.promo.errors.generic");
}

export function PromoCodeField({
  bookingId,
  signedToken,
  appliedCode,
  discountAmount,
  siteId,
  disabled = false,
}: Readonly<{
  bookingId: string;
  signedToken: string;
  appliedCode?: string | null;
  discountAmount?: number;
  siteId?: string | null;
  disabled?: boolean;
}>) {
  const { t } = useTranslation("customer");
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refreshBooking() {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.customer.booking(bookingId),
    });
  }

  async function apply() {
    const next = code.trim();
    if (!next || pending) return;
    setPending(true);
    setError(null);
    try {
      await api.post(
        `/v1/bookings/${bookingId}/promo`,
        { code: next, ...(siteId ? { siteId } : {}) },
        { headers: { "X-Booking-Token": signedToken } },
      );
      setCode("");
      await refreshBooking();
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await api.delete(`/v1/bookings/${bookingId}/promo`, {
        headers: { "X-Booking-Token": signedToken },
      });
      await refreshBooking();
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
        <Tag className="h-4 w-4 text-primary" />
        {t("booking.promo.label")}
      </div>
      {appliedCode ? (
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-foreground">{appliedCode}</p>
            {discountAmount ? (
              <p className="text-xs text-muted-foreground">
                {t("booking.promo.off", { amount: formatIDR(discountAmount) })}
              </p>
            ) : null}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || pending}
            onClick={() => void remove()}
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
            {t("booking.promo.remove")}
          </Button>
        </div>
      ) : (
        <div className="flex gap-2">
          <Input
            value={code}
            disabled={disabled || pending}
            placeholder={t("booking.promo.placeholder")}
            className="uppercase"
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void apply();
              }
            }}
          />
          <Button type="button" disabled={disabled || pending || !code.trim()} onClick={() => void apply()}>
            {pending ? t("booking.promo.applying") : t("booking.promo.apply")}
          </Button>
        </div>
      )}
      {error ? <p className="mt-2 text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
