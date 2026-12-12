"use client";

import { Suspense } from "react";
import type { ReactNode } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { BookingTheme } from "@/features/customer/components/booking-theme";
import { useBookingStatus } from "@/features/customer/hooks";

function QrBookingTheme({
  bookingId,
  children,
}: Readonly<{
  bookingId: string;
  children: ReactNode;
}>) {
  const token = useSearchParams().get("token") ?? "";
  const { booking } = useBookingStatus({
    bookingId,
    signedToken: token,
    enabled: Boolean(bookingId && token),
  });
  // Theme is returned only when this booking was created from a site QR.
  return <BookingTheme theme={booking?.theme}>{children}</BookingTheme>;
}

export default function BookingIdLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { id } = useParams<{ id: string }>();
  return (
    <Suspense fallback={children}>
      <QrBookingTheme bookingId={id}>{children}</QrBookingTheme>
    </Suspense>
  );
}
