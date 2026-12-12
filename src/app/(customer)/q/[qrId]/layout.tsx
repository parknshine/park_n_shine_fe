import type { ReactNode } from "react";
import { BookingTheme } from "@/features/customer/components/booking-theme";
import type { SiteBookingTheme, SiteQrResolution } from "@/features/customer/types";
import { serverApiBaseUrl } from "@/lib/server-api-base-url";

async function qrTheme(qrId: string): Promise<SiteBookingTheme | null> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(qrId)) return null;
  try {
    const res = await fetch(`${serverApiBaseUrl()}/v1/qr/${qrId}`, { cache: "no-store" });
    const body = (await res.json()) as {
      data?: SiteQrResolution;
      error?: { details?: { theme?: SiteBookingTheme | null } };
    };
    if (!res.ok) return body.error?.details?.theme ?? null;
    return body.data?.theme ?? null;
  } catch {
    return null;
  }
}

export default async function QrBookingLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ qrId: string }>;
}>) {
  const { qrId } = await params;
  const theme = await qrTheme(qrId);
  return <BookingTheme theme={theme}>{children}</BookingTheme>;
}
