"use client";

import { Suspense, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/shared";
import { BookingSummaryCard } from "@/features/customer/components/booking-summary-card";
import { BookingLocationCard } from "@/features/customer/components/booking-location-card";
import { StepProgressBar } from "@/features/customer/components/step-progress-bar";
import { PayButton } from "@/features/customer/components/pay-button";
import { PromoCodeField } from "@/features/customer/components/promo-code-field";
import { priceWithPromo, useBookingStatus, useResolvedWashPrice } from "@/features/customer/hooks";
import { useTranslation } from "@/i18n";
import { sanitizePlateOrSlot } from "@/features/customer/utils/plate";

export default function ConfirmPage() {
  return (
    <Suspense>
      <ConfirmContent />
    </Suspense>
  );
}

function ConfirmContent() {
  const router = useRouter();
  const { qrId } = useParams<{ qrId: string }>();
  const { t } = useTranslation("customer");
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId");
  const token = searchParams.get("token");
  const plateParam = searchParams.get("plate");
  const slotParam = searchParams.get("slot");
  const plate = plateParam ? sanitizePlateOrSlot(plateParam) : null;
  const slot = slotParam ? sanitizePlateOrSlot(slotParam) : null;
  const phone = searchParams.get("phone");
  const loc = searchParams.get("loc");
  const addr = searchParams.get("addr");
  const siteId = searchParams.get("siteId");

  useEffect(() => {
    if (!bookingId || !token || !plate || !slot) {
      router.replace(`/q/${qrId}/capture`);
    }
  }, [bookingId, token, plate, slot, router, qrId]);

  // Fetch booking once to get price, site name, estimated ready time
  const { booking } = useBookingStatus({
    bookingId: bookingId ?? "",
    signedToken: token ?? "",
    pollIntervalMs: Infinity,
    enabled: !!bookingId && !!token,
  });
  const sitePrice = useResolvedWashPrice(
    siteId ?? booking?.siteId,
    booking?.priceAmount,
  );
  const priceAmount = priceWithPromo(sitePrice, booking);

  const locationName = loc ?? booking?.siteName ?? "";
  const locationAddress = addr ?? booking?.siteAddress ?? undefined;

  if (!bookingId || !token || !plate || !slot) {
    return null;
  }

  return (
    <AppShell surface='customer' className='pt-0! px-0!'>
      <StepProgressBar
        current={2}
        total={2}
        label={t("booking.step", { current: 2, total: 2 })}
      />

      <div className='space-y-4 px-4 pb-6'>
        <div>
          <h1 className='text-2xl font-bold text-foreground'>
            {t("booking.confirm.title")}
          </h1>
          <p className='mt-1 text-sm text-muted-foreground'>
            {t("booking.confirm.subtitle")}
          </p>
        </div>

        <div className='space-y-3'>
          <BookingSummaryCard
            plate={plate}
            slot={slot}
            siteName={locationName}
            priceAmount={priceAmount}
            currency={booking?.currency}
            estimatedReadyAt={booking?.estimatedReadyAt}
          />

          {locationName && (
            <BookingLocationCard
              locationName={locationName}
              locationAddress={locationAddress}
              phone={phone ?? undefined}
            />
          )}
        </div>

        <PromoCodeField
          bookingId={bookingId}
          signedToken={token}
          siteId={siteId}
          appliedCode={booking?.promoCode}
          discountAmount={booking?.discountAmount}
        />

        <PayButton
          bookingId={bookingId}
          signedToken={token}
          plateText={plate}
          slotText={slot}
          phone={phone ?? undefined}
          siteId={siteId ?? undefined}
        />
      </div>
    </AppShell>
  );
}
