"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  ChevronRight,
  PauseCircle,
  PlayCircle,
  MapPin,
  QrCode,
  Printer,
  Building2,
} from "lucide-react";
import QRCode from "react-qr-code";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/i18n";
import { useAdminSites } from "@/features/admin/hooks";
import { DEFAULT_BOOKING_THEME } from "@/features/customer/types";
import type {
  AdminSiteDetail,
  CreateSitePayload,
  UpdateSitePayload,
} from "@/features/admin/types";
import { LocationPickerModal } from "@/features/admin/components/location-picker-modal";
import { formatRupiah } from "@/features/admin/utils/reports/format";

const CUSTOMER_APP_URL = "https://parknshine.net";

function parseOptionalSitePrice(raw: string): number | null | "invalid" {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const digits = trimmed.replace(/\D/g, "");
  const n = Number(digits);
  if (!Number.isFinite(n) || n <= 0) return "invalid";
  return n;
}

function GenericSiteQrModal({ onClose }: Readonly<{ onClose: () => void }>) {
  const { t } = useTranslation("admin");
  const url = CUSTOMER_APP_URL;

  function handlePrint() {
    const svgEl = globalThis.document.getElementById("generic-site-qr");
    if (!svgEl) return;

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);

    const safeUrl = CUSTOMER_APP_URL;
    const encodedUrl = safeUrl
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

    const html = [
      "<!DOCTYPE html><html><head>",
      "<title>Park &amp; Shine — Site QR</title>",
      "<style>body{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;margin:0;font-family:sans-serif;}",
      "h2{font-size:16px;margin-bottom:12px;}p{font-size:11px;color:#666;margin-top:8px;}</style>",
      "</head><body>",
      "<h2>Park &amp; Shine</h2>",
      svgString,
      `<p>${encodedUrl}</p>`,
      "<script>window.onload=function(){window.print();window.close();}<\/script>",
      "</body></html>",
    ].join("");

    const blob = new Blob([html], { type: "text/html" });
    const blobUrl = URL.createObjectURL(blob);
    const win = globalThis.window.open(
      blobUrl,
      "_blank",
      "width=400,height=500",
    );
    win?.addEventListener("unload", () => URL.revokeObjectURL(blobUrl));
  }

  return (
    <div className='fixed inset-0 z-40 flex items-center justify-center bg-black/40'>
      <div className='w-full max-w-sm rounded-lg border border-border bg-background p-6 shadow-lg space-y-5'>
        <div className='space-y-1'>
          <h2 className='text-base font-semibold text-foreground'>
            {t("sitesPage.genericQrModal.title")}
          </h2>
          <p className='text-xs text-muted-foreground'>
            {t("sitesPage.genericQrModal.description")}
          </p>
        </div>

        <div className='flex flex-col items-center gap-3 rounded-lg border border-border bg-muted/30 p-6'>
          <QRCode id='generic-site-qr' value={url} size={180} />
          <p className='text-xs text-muted-foreground break-all text-center'>
            {url}
          </p>
        </div>

        <div className='flex gap-2'>
          <Button onClick={handlePrint} className='flex-1 gap-2'>
            <Printer className='h-4 w-4' />{" "}
            {t("sitesPage.genericQrModal.printQr")}
          </Button>
          <Button variant='outline' onClick={onClose}>
            {t("sitesPage.genericQrModal.close")}
          </Button>
        </div>
      </div>
    </div>
  );
}

interface CreateFormState {
  name: string;
  address: string;
  timezone: string;
  code: string | null;
  cutoffTime: string | null;
  lat: number | null;
  lng: number | null;
  priceInput: string;
}

function CreateSiteModal({
  onClose,
  onCreate,
  isCreating,
}: Readonly<{
  onClose: () => void;
  onCreate: (payload: CreateSitePayload) => Promise<unknown>;
  isCreating: boolean;
}>) {
  const { t } = useTranslation("admin");
  const [form, setForm] = useState<CreateFormState>({
    name: "",
    address: "",
    timezone: "Asia/Jakarta",
    code: null,
    cutoffTime: null,
    lat: null,
    lng: null,
    priceInput: "",
  });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [priceError, setPriceError] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedPrice = parseOptionalSitePrice(form.priceInput);
    if (parsedPrice === "invalid") {
      setPriceError(true);
      return;
    }
    setPriceError(false);
    try {
      await onCreate({
        name: form.name,
        address: form.address,
        timezone: form.timezone,
        code: form.code,
        cutoffTime: form.cutoffTime,
        lat: form.lat,
        lng: form.lng,
        ...(parsedPrice !== null ? { price: parsedPrice } : {}),
      });
      onClose();
    } catch {
      // error surfaced by mutation/toast layer; keep modal open
    }
  }

  return (
    <>
      <div className='fixed inset-0 z-40 flex items-center justify-center bg-black/40'>
        <div className='w-full max-w-md rounded-lg bg-background border border-border p-6 shadow-lg space-y-4'>
          <h2 className='text-base font-semibold text-foreground'>
            {t("sitesPage.create.title")}
          </h2>
          <form onSubmit={handleSubmit} className='space-y-3'>
            <div className='space-y-1'>
              <Label htmlFor='site-name'>
                {t("sitesPage.create.nameLabel")}
              </Label>
              <Input
                id='site-name'
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                required
              />
            </div>
            <div className='space-y-1'>
              <Label htmlFor='site-address'>
                {t("sitesPage.create.addressLabel")}
              </Label>
              <div className='relative'>
                <Input
                  id='site-address'
                  value={form.address}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      address: e.target.value,
                      lat: null,
                      lng: null,
                    }))
                  }
                  required
                  className='pr-10'
                />
                <button
                  type='button'
                  onClick={() => setPickerOpen(true)}
                  className='absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground'
                  aria-label='Pick from map'
                >
                  <MapPin className='h-4 w-4' />
                </button>
              </div>
              {form.lat !== null && form.lng !== null && (
                <p className='text-xs text-muted-foreground'>
                  {form.lat.toFixed(5)}, {form.lng.toFixed(5)}
                </p>
              )}
            </div>
            <div className='space-y-1'>
              <Label htmlFor='site-timezone'>
                {t("sitesPage.create.timezoneLabel")}
              </Label>
              <Input
                id='site-timezone'
                value={form.timezone}
                onChange={(e) =>
                  setForm((f) => ({ ...f, timezone: e.target.value }))
                }
              />
            </div>
            <div className='space-y-1'>
              <Label htmlFor='site-code'>
                {t("sitesPage.create.codeLabel")}
              </Label>
              <Input
                id='site-code'
                placeholder='01'
                inputMode='numeric'
                maxLength={2}
                value={form.code ?? ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    code: e.target.value.replace(/\D/g, "").slice(0, 2) || null,
                  }))
                }
              />
            </div>
            <div className='space-y-1'>
              <Label htmlFor='site-cutoff'>
                {t("sitesPage.create.cutoffLabel")}
              </Label>
              <Input
                id='site-cutoff'
                placeholder='22:00'
                value={form.cutoffTime ?? ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, cutoffTime: e.target.value || null }))
                }
              />
            </div>
            <div className='space-y-1'>
              <Label htmlFor='site-price'>
                {t("sitesPage.create.priceLabel")}
              </Label>
              <div className='flex items-center gap-2'>
                <span className='text-xs text-muted-foreground'>Rp</span>
                <Input
                  id='site-price'
                  inputMode='numeric'
                  placeholder='50000'
                  value={form.priceInput}
                  onChange={(e) => {
                    setPriceError(false);
                    setForm((f) => ({ ...f, priceInput: e.target.value }));
                  }}
                />
              </div>
              <p className='text-xs text-muted-foreground'>
                {t("sitesPage.create.priceHint")}
              </p>
              {priceError && (
                <p className='text-xs text-destructive'>
                  Enter a positive amount or leave empty.
                </p>
              )}
            </div>
            <div className='flex gap-2 pt-2'>
              <Button type='submit' disabled={isCreating}>
                {isCreating
                  ? t("sitesPage.create.creating")
                  : t("sitesPage.create.create")}
              </Button>
              <Button type='button' variant='outline' onClick={onClose}>
                {t("sitesPage.create.cancel")}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {pickerOpen && (
        <LocationPickerModal
          onClose={() => setPickerOpen(false)}
          initialLat={form.lat}
          initialLng={form.lng}
          initialAddress={form.address || undefined}
          onConfirm={(result) => {
            setForm((f) => ({
              ...f,
              name: f.name.trim() === "" ? result.name : f.name,
              address: result.address,
              lat: result.lat,
              lng: result.lng,
            }));
            setPickerOpen(false);
          }}
        />
      )}
    </>
  );
}

interface EditFormState {
  name: string;
  address: string;
  timezone: string;
  code: string | null;
  cutoffTime: string | null;
  pausedMessage: string | null;
  lat: number | null;
  lng: number | null;
  priceInput: string;
  themePrimary: string | null;
  themePrimaryBright: string | null;
  themeBackground: string | null;
}

function EditSiteModal({
  site,
  onClose,
  onUpdate,
  isUpdating,
}: Readonly<{
  site: AdminSiteDetail;
  onClose: () => void;
  onUpdate: (args: {
    siteId: string;
    payload: UpdateSitePayload;
  }) => Promise<unknown>;
  isUpdating: boolean;
}>) {
  const { t } = useTranslation("admin");
  const [form, setForm] = useState<EditFormState>({
    name: site.name,
    address: site.address,
    timezone: site.timezone,
    code: site.code,
    cutoffTime: site.cutoffTime,
    pausedMessage: site.pausedMessage,
    lat: site.lat ?? null,
    lng: site.lng ?? null,
    priceInput:
      site.price != null ? String(site.price) : "",
    themePrimary: site.themePrimary ?? null,
    themePrimaryBright: site.themePrimaryBright ?? null,
    themeBackground: site.themeBackground ?? null,
  });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [priceError, setPriceError] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedPrice = parseOptionalSitePrice(form.priceInput);
    if (parsedPrice === "invalid") {
      setPriceError(true);
      return;
    }
    setPriceError(false);
    try {
      await onUpdate({
        siteId: site.id,
        payload: {
          name: form.name,
          address: form.address,
          timezone: form.timezone,
          code: form.code,
          cutoffTime: form.cutoffTime,
          pausedMessage: form.pausedMessage,
          lat: form.lat,
          lng: form.lng,
          price: parsedPrice,
          themePrimary: form.themePrimary,
          themePrimaryBright: form.themePrimaryBright,
          themeBackground: form.themeBackground,
        },
      });
      onClose();
    } catch {
      // error surfaced by mutation/toast layer; keep modal open
    }
  }

  return (
    <>
      <div className='fixed inset-0 z-40 flex items-center justify-center bg-black/40'>
        <div className='max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-background border border-border p-6 shadow-lg space-y-4'>
          <h2 className='text-base font-semibold text-foreground'>
            {t("sitesPage.editModal.title")}
          </h2>
          <form onSubmit={handleSubmit} className='space-y-3'>
            <div className='space-y-1'>
              <Label htmlFor='edit-site-name'>
                {t("sitesPage.editModal.nameLabel")}
              </Label>
              <Input
                id='edit-site-name'
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                required
              />
            </div>
            <div className='space-y-1'>
              <Label htmlFor='edit-site-address'>
                {t("sitesPage.editModal.addressLabel")}
              </Label>
              <div className='relative'>
                <Input
                  id='edit-site-address'
                  value={form.address}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      address: e.target.value,
                      lat: null,
                      lng: null,
                    }))
                  }
                  required
                  className='pr-10'
                />
                <button
                  type='button'
                  onClick={() => setPickerOpen(true)}
                  className='absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground'
                  aria-label='Pick from map'
                >
                  <MapPin className='h-4 w-4' />
                </button>
              </div>
              {form.lat !== null && form.lng !== null && (
                <p className='text-xs text-muted-foreground'>
                  {form.lat.toFixed(5)}, {form.lng.toFixed(5)}
                </p>
              )}
            </div>
            <div className='space-y-1'>
              <Label htmlFor='edit-site-timezone'>
                {t("sitesPage.editModal.timezoneLabel")}
              </Label>
              <Input
                id='edit-site-timezone'
                value={form.timezone}
                onChange={(e) =>
                  setForm((f) => ({ ...f, timezone: e.target.value }))
                }
              />
            </div>
            <div className='space-y-1'>
              <Label htmlFor='edit-site-code'>
                {t("sitesPage.editModal.codeLabel")}
              </Label>
              <Input
                id='edit-site-code'
                placeholder='01'
                inputMode='numeric'
                maxLength={2}
                value={form.code ?? ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    code: e.target.value.replace(/\D/g, "").slice(0, 2) || null,
                  }))
                }
              />
            </div>
            <div className='space-y-1'>
              <Label htmlFor='edit-site-cutoff'>
                {t("sitesPage.editModal.cutoffLabel")}
              </Label>
              <Input
                id='edit-site-cutoff'
                placeholder='22:00'
                value={form.cutoffTime ?? ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, cutoffTime: e.target.value || null }))
                }
              />
            </div>
            <div className='space-y-1'>
              <Label htmlFor='edit-site-paused-message'>
                {t("sitesPage.editModal.pausedMessageLabel")}
              </Label>
              <Textarea
                id='edit-site-paused-message'
                placeholder={t("sitesPage.editModal.pausedMessagePlaceholder")}
                maxLength={500}
                rows={3}
                value={form.pausedMessage ?? ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    pausedMessage: e.target.value || null,
                  }))
                }
              />
              <p className='text-xs text-muted-foreground'>
                {t("sitesPage.editModal.pausedMessageHint")}
              </p>
            </div>
            <div className='space-y-1'>
              <Label htmlFor='edit-site-price'>
                {t("sitesPage.editModal.priceLabel")}
              </Label>
              <div className='flex items-center gap-2'>
                <span className='text-xs text-muted-foreground'>Rp</span>
                <Input
                  id='edit-site-price'
                  inputMode='numeric'
                  placeholder='50000'
                  value={form.priceInput}
                  onChange={(e) => {
                    setPriceError(false);
                    setForm((f) => ({ ...f, priceInput: e.target.value }));
                  }}
                />
              </div>
              <p className='text-xs text-muted-foreground'>
                {t("sitesPage.editModal.priceHint")}
              </p>
              <button
                type='button'
                className='text-xs text-muted-foreground underline hover:text-foreground'
                onClick={() => {
                  setPriceError(false);
                  setForm((f) => ({ ...f, priceInput: "" }));
                }}
              >
                {t("sitesPage.editModal.priceClear")}
              </button>
              {priceError && (
                <p className='text-xs text-destructive'>
                  Enter a positive amount or clear to use the global default.
                </p>
              )}
            </div>
            <div className='space-y-2 rounded-lg border border-border p-3'>
              <div>
                <p className='text-sm font-medium text-foreground'>
                  {t("sitesPage.editModal.themeTitle")}
                </p>
                <p className='text-xs text-muted-foreground'>
                  {t("sitesPage.editModal.themeHint")}
                </p>
              </div>
              <div
                className='h-8 overflow-hidden rounded-md border border-border'
                style={{
                  background: `linear-gradient(90deg, ${form.themeBackground ?? DEFAULT_BOOKING_THEME.background} 0 40%, ${form.themePrimary ?? DEFAULT_BOOKING_THEME.primary} 40% 70%, ${form.themePrimaryBright ?? DEFAULT_BOOKING_THEME.primaryBright} 70% 100%)`,
                }}
              />
              {(
                [
                  ["themePrimary", "themePrimary", DEFAULT_BOOKING_THEME.primary],
                  ["themePrimaryBright", "themeAccent", DEFAULT_BOOKING_THEME.primaryBright],
                  ["themeBackground", "themeBackground", DEFAULT_BOOKING_THEME.background],
                ] as const
              ).map(([key, labelKey, fallback]) => (
                <label key={key} className='flex items-center justify-between gap-3 text-sm'>
                  <span>
                    {t(`sitesPage.editModal.${labelKey}`)}
                    <span className='ml-2 font-mono text-xs text-muted-foreground'>
                      {form[key] ?? fallback}
                    </span>
                  </span>
                  <input
                    type='color'
                    aria-label={t(`sitesPage.editModal.${labelKey}`)}
                    value={form[key] ?? fallback}
                    onChange={(e) =>
                      setForm((current) => ({ ...current, [key]: e.target.value }))
                    }
                    className='h-9 w-12 cursor-pointer rounded border border-[#7d919a] bg-white p-0.5'
                  />
                </label>
              ))}
              <button
                type='button'
                className='text-xs font-medium text-primary hover:underline'
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    themePrimary: null,
                    themePrimaryBright: null,
                    themeBackground: null,
                  }))
                }
              >
                {t("sitesPage.editModal.themeReset")}
              </button>
            </div>
            <div className='flex gap-2 pt-2'>
              <Button type='submit' disabled={isUpdating}>
                {isUpdating
                  ? t("sitesPage.editModal.saving")
                  : t("sitesPage.editModal.save")}
              </Button>
              <Button type='button' variant='outline' onClick={onClose}>
                {t("sitesPage.editModal.cancel")}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {pickerOpen && (
        <LocationPickerModal
          onClose={() => setPickerOpen(false)}
          initialLat={form.lat}
          initialLng={form.lng}
          initialAddress={form.address || undefined}
          onConfirm={(result) => {
            setForm((f) => ({
              ...f,
              address: result.address,
              lat: result.lat,
              lng: result.lng,
            }));
            setPickerOpen(false);
          }}
        />
      )}
    </>
  );
}

export default function SitesPage() {
  const { t } = useTranslation("admin");
  const router = useRouter();
  const { sites, isLoading, create, isCreating, update, isUpdating } =
    useAdminSites();
  const [showCreate, setShowCreate] = useState(false);
  const [showGenericQr, setShowGenericQr] = useState(false);
  const [editSite, setEditSite] = useState<AdminSiteDetail | null>(null);
  const [confirmPauseId, setConfirmPauseId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"name" | "code">("name");

  const normalizeCode = (code: string | null) => {
    if (code == null || code === "") return Infinity;
    const num = Number(code);
    return Number.isNaN(num) ? Infinity : num;
  };

  const sortedSites = [...sites].sort((a, b) => {
    if (sortBy === "name") {
      return a.name.localeCompare(b.name);
    }
    return normalizeCode(a.code) - normalizeCode(b.code);
  });

  async function handleToggleIntake(siteId: string, currentPaused: boolean) {
    await update({ siteId, payload: { intakePaused: !currentPaused } });
  }

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-xl font-bold text-foreground'>
            {t("sitesPage.title")}
          </h1>
          <p className='text-sm text-muted-foreground'>
            {t("sitesPage.subtitle")}
          </p>
        </div>
        <div className='flex items-center gap-2'>
          <Select
            value={sortBy}
            onValueChange={(v) => setSortBy(v as "name" | "code")}
          >
            <SelectTrigger className='h-9 w-[170px] text-xs' aria-label='Sort sites'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='name'>{t("sitesPage.sortName")}</SelectItem>
              <SelectItem value='code'>{t("sitesPage.sortCode")}</SelectItem>
            </SelectContent>
          </Select>
          <Button
            size='sm'
            variant='outline'
            onClick={() => setShowGenericQr(true)}
          >
            <QrCode className='mr-2 h-4 w-4' /> {t("sitesPage.genericQr")}
          </Button>
          <Button size='sm' onClick={() => setShowCreate(true)}>
            <Plus className='mr-2 h-4 w-4' /> {t("sitesPage.newSite")}
          </Button>
        </div>
      </div>

      {isLoading && (
        <p className='text-sm text-muted-foreground'>
          {t("sitesPage.loading")}
        </p>
      )}

      {!isLoading && sites.length === 0 && (
        <div className='flex h-40 items-center justify-center rounded-lg border border-dashed border-border'>
          <p className='text-sm text-muted-foreground'>
            {t("sitesPage.empty")}
          </p>
        </div>
      )}

      {!isLoading && sites.length > 0 && (
        <div className='space-y-3'>
          {sortedSites.map((site) => (
            <div
              key={site.id}
              className='flex items-center gap-4 rounded-xl border border-border bg-[#FBFDFE] px-5 py-10 shadow'
            >
              <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50'>
                <Building2 className='h-5 w-5 text-blue-400' />
              </div>
              <div className='min-w-0 flex-1'>
                <div className='flex items-center gap-2'>
                  <p className='text-sm font-semibold text-foreground'>
                    {site.name}
                  </p>
                  {site.code && (
                    <span className='rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-mono font-medium text-blue-600'>
                      #PS-{site.code}
                    </span>
                  )}
                </div>
                <p className='text-xs text-muted-foreground leading-snug mt-0.5'>
                  {site.address}
                </p>
                <p className='text-xs text-muted-foreground mt-1'>
                  {site.price != null
                    ? t("sitesPage.priceSiteOverride", {
                        amount: formatRupiah(site.price),
                      })
                    : t("sitesPage.priceGlobalDefault")}
                </p>
              </div>
              <div className='flex items-center gap-3 shrink-0'>
                {site.intakePaused ? (
                  <span className='flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive'>
                    <PauseCircle className='h-3 w-3' />{" "}
                    {t("sitesPage.status.paused")}
                  </span>
                ) : (
                  <span className='flex items-center gap-1.5 rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-medium text-green-600'>
                    <PlayCircle className='h-3 w-3' />{" "}
                    {t("sitesPage.status.active")}
                  </span>
                )}
                {confirmPauseId === site.id ? (
                  <div className='flex items-center gap-1'>
                    <Button
                      variant='destructive'
                      size='sm'
                      disabled={isUpdating}
                      onClick={async () => {
                        await handleToggleIntake(site.id, site.intakePaused);
                        setConfirmPauseId(null);
                      }}
                    >
                      Yakin
                    </Button>
                    <Button
                      variant='ghost'
                      size='sm'
                      onClick={() => setConfirmPauseId(null)}
                    >
                      Batal
                    </Button>
                  </div>
                ) : (
                  <button
                    type='button'
                    className={`text-xs font-medium ${site.intakePaused ? "text-green-600 hover:text-green-700" : "text-destructive hover:text-destructive/80"}`}
                    onClick={() => {
                      if (site.intakePaused) {
                        void handleToggleIntake(site.id, site.intakePaused);
                      } else {
                        setConfirmPauseId(site.id);
                      }
                    }}
                  >
                    {site.intakePaused ? "Aktifkan" : "Nonaktifkan"}
                  </button>
                )}
                <button
                  type='button'
                  className='text-xs font-medium text-foreground hover:text-muted-foreground'
                  onClick={() => setEditSite(site)}
                >
                  {t("sitesPage.actions.edit")}
                </button>
                <Button
                  variant='outline'
                  size='sm'
                  className='text-xs'
                  onClick={() => router.push(`/sites/${site.id}`)}
                >
                  {t("sitesPage.actions.manageQr")}{" "}
                  <ChevronRight className='ml-1 h-3 w-3' />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateSiteModal
          onClose={() => setShowCreate(false)}
          onCreate={create}
          isCreating={isCreating}
        />
      )}

      {editSite && (
        <EditSiteModal
          site={editSite}
          onClose={() => setEditSite(null)}
          onUpdate={update}
          isUpdating={isUpdating}
        />
      )}

      {showGenericQr && (
        <GenericSiteQrModal onClose={() => setShowGenericQr(false)} />
      )}
    </div>
  );
}
