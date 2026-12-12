"use client";

import { useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import { Pencil, Plus, Ticket } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { DataTable } from "@/components/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/i18n";
import { useAdminSites } from "@/features/admin/hooks";
import {
  useAdminPromoCodes,
  type AdminPromoCode,
  type PromoCodePayload,
  type PromoDiscountType,
} from "@/features/admin/hooks/use-admin-promo-codes";

function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDiscount(promo: AdminPromoCode): string {
  if (promo.discountType === "PERCENT") return `${promo.discountValue}%`;
  return `Rp ${promo.discountValue.toLocaleString("id-ID")}`;
}

interface FormState {
  code: string;
  description: string;
  discountType: PromoDiscountType;
  discountValue: string;
  allSites: boolean;
  siteIds: string[];
  expiresAt: string;
  quota: string;
  active: boolean;
}

function emptyForm(): FormState {
  const expires = new Date();
  expires.setDate(expires.getDate() + 30);
  return {
    code: "",
    description: "",
    discountType: "PERCENT",
    discountValue: "10",
    allSites: true,
    siteIds: [],
    expiresAt: toLocalInput(expires.toISOString()),
    quota: "100",
    active: true,
  };
}

function formFromPromo(promo: AdminPromoCode): FormState {
  return {
    code: promo.code,
    description: promo.description ?? "",
    discountType: promo.discountType,
    discountValue: String(promo.discountValue),
    allSites: promo.allSites,
    siteIds: promo.siteIds,
    expiresAt: toLocalInput(promo.expiresAt),
    quota: String(promo.quota),
    active: promo.active,
  };
}

function PromoFormDialog({
  open,
  initial,
  saving,
  onClose,
  onSubmit,
}: Readonly<{
  open: boolean;
  initial: FormState;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: PromoCodePayload) => Promise<void>;
}>) {
  const { t } = useTranslation("admin");
  const { sites } = useAdminSites();
  const [form, setForm] = useState(initial);

  function patch(next: Partial<FormState>) {
    setForm((current) => ({ ...current, ...next }));
  }

  function toggleSite(siteId: string) {
    patch({
      siteIds: form.siteIds.includes(siteId)
        ? form.siteIds.filter((id) => id !== siteId)
        : [...form.siteIds, siteId],
    });
  }

  async function submit() {
    const discountValue = Number.parseInt(form.discountValue, 10);
    const quota = Number.parseInt(form.quota, 10);
    if (!form.code.trim() || !form.expiresAt || !Number.isFinite(discountValue) || !Number.isFinite(quota)) {
      toast.error(t("promoCodes.saveFailed"));
      return;
    }
    if (!form.allSites && form.siteIds.length === 0) {
      toast.error(t("promoCodes.saveFailed"));
      return;
    }
    await onSubmit({
      code: form.code.trim(),
      description: form.description.trim() || null,
      discountType: form.discountType,
      discountValue,
      allSites: form.allSites,
      siteIds: form.allSites ? [] : form.siteIds,
      expiresAt: new Date(form.expiresAt).toISOString(),
      quota,
      active: form.active,
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial.code ? t("promoCodes.editTitle") : t("promoCodes.createTitle")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label>{t("promoCodes.code")}</Label>
            <Input
              value={form.code}
              className="uppercase"
              onChange={(event) => patch({ code: event.target.value.toUpperCase() })}
            />
            <p className="text-xs text-muted-foreground">{t("promoCodes.codeHint")}</p>
          </div>
          <div className="space-y-1.5">
            <Label>{t("promoCodes.description")}</Label>
            <Input
              value={form.description}
              placeholder={t("promoCodes.descriptionPlaceholder")}
              onChange={(event) => patch({ description: event.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("promoCodes.discountType")}</Label>
              <Select
                value={form.discountType}
                onValueChange={(value) => patch({ discountType: value as PromoDiscountType })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENT">{t("promoCodes.percent")}</SelectItem>
                  <SelectItem value="FIXED">{t("promoCodes.fixed")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("promoCodes.discountValue")}</Label>
              <Input
                inputMode="numeric"
                value={form.discountValue}
                onChange={(event) => patch({ discountValue: event.target.value.replace(/[^\d]/g, "") })}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("promoCodes.scope")}</Label>
            <Select
              value={form.allSites ? "all" : "specific"}
              onValueChange={(value) => patch({ allSites: value === "all" })}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("promoCodes.allSites")}</SelectItem>
                <SelectItem value="specific">{t("promoCodes.specificSites")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {!form.allSites && (
            <div className="space-y-2 rounded-lg border border-border p-3">
              <p className="text-xs font-medium text-muted-foreground">{t("promoCodes.sites")}</p>
              <div className="max-h-40 space-y-2 overflow-y-auto">
                {sites.map((site) => (
                  <label key={site.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.siteIds.includes(site.id)}
                      onChange={() => toggleSite(site.id)}
                    />
                    {site.name}
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("promoCodes.expiresAt")}</Label>
              <Input
                type="datetime-local"
                value={form.expiresAt}
                onChange={(event) => patch({ expiresAt: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("promoCodes.quotaLabel")}</Label>
              <Input
                inputMode="numeric"
                value={form.quota}
                onChange={(event) => patch({ quota: event.target.value.replace(/[^\d]/g, "") })}
              />
              <p className="text-xs text-muted-foreground">{t("promoCodes.quotaHint")}</p>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[#7d919a] bg-[#f4f8fa] px-3 py-2.5">
            <span className={form.active ? "text-sm font-semibold text-emerald-700" : "text-sm font-semibold text-[#3d4c53]"}>
              {form.active ? t("promoCodes.active") : t("promoCodes.inactive")}
            </span>
            <Switch
              checked={form.active}
              onCheckedChange={(checked) => patch({ active: checked })}
              aria-label={form.active ? t("promoCodes.deactivate") : t("promoCodes.activate")}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t("promoCodes.cancel")}</Button>
          <Button disabled={saving} onClick={() => void submit()}>
            {t("promoCodes.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function PromoCodesPage() {
  const { t } = useTranslation("admin");
  const { promoCodes, isLoading, createPromo, updatePromo, isSaving } = useAdminPromoCodes();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminPromoCode | null>(null);

  async function saveNew(payload: PromoCodePayload) {
    try {
      await createPromo(payload);
      toast.success(t("promoCodes.saved"));
      setCreating(false);
    } catch {
      toast.error(t("promoCodes.saveFailed"));
    }
  }

  async function saveEdit(payload: PromoCodePayload) {
    if (!editing) return;
    try {
      await updatePromo({ id: editing.id, payload });
      toast.success(t("promoCodes.saved"));
      setEditing(null);
    } catch {
      toast.error(t("promoCodes.saveFailed"));
    }
  }

  async function toggleActive(promo: AdminPromoCode) {
    try {
      await updatePromo({ id: promo.id, payload: { active: !promo.active } });
      toast.success(t("promoCodes.statusUpdated"));
    } catch {
      toast.error(t("promoCodes.saveFailed"));
    }
  }

  const columns = useMemo<ColumnDef<AdminPromoCode>[]>(
    () => [
      {
        id: "code",
        header: t("promoCodes.columns.code"),
        cell: ({ row }) => (
          <div>
            <p className="font-mono text-sm font-semibold">{row.original.code}</p>
            {row.original.description ? (
              <p className="text-xs text-muted-foreground">{row.original.description}</p>
            ) : null}
          </div>
        ),
      },
      {
        id: "discount",
        header: t("promoCodes.columns.discount"),
        cell: ({ row }) => formatDiscount(row.original),
      },
      {
        id: "scope",
        header: t("promoCodes.columns.scope"),
        cell: ({ row }) =>
          row.original.allSites
            ? t("promoCodes.allSites")
            : row.original.sites.map((site) => site.name).join(", ") || "—",
      },
      {
        id: "expires",
        header: t("promoCodes.columns.expires"),
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs">{formatWhen(row.original.expiresAt)}</span>
        ),
      },
      {
        id: "usage",
        header: t("promoCodes.columns.usage"),
        cell: ({ row }) => (
          <span className="font-mono text-xs">
            {row.original.usedCount}/{row.original.quota}
          </span>
        ),
      },
      {
        id: "status",
        header: t("promoCodes.columns.status"),
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Switch
              checked={row.original.active}
              onCheckedChange={() => void toggleActive(row.original)}
              aria-label={row.original.active ? t("promoCodes.deactivate") : t("promoCodes.activate")}
            />
            <span
              className={
                row.original.active
                  ? "text-sm font-semibold text-emerald-700"
                  : "text-sm font-semibold text-[#3d4c53]"
              }
            >
              {row.original.active ? t("promoCodes.active") : t("promoCodes.inactive")}
            </span>
          </div>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setEditing(row.original)}>
              <Pencil className="h-3.5 w-3.5" />
              {t("promoCodes.edit")}
            </Button>
          </div>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-foreground">
            <Ticket className="h-5 w-5 text-primary" />
            {t("promoCodes.title")}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("promoCodes.subtitle")}</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" />
          {t("promoCodes.add")}
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={promoCodes}
        isLoading={isLoading}
        emptyMessage={t("promoCodes.empty")}
      />

      {creating && (
        <PromoFormDialog
          open
          initial={emptyForm()}
          saving={isSaving}
          onClose={() => setCreating(false)}
          onSubmit={saveNew}
        />
      )}
      {editing && (
        <PromoFormDialog
          key={editing.id}
          open
          initial={formFromPromo(editing)}
          saving={isSaving}
          onClose={() => setEditing(null)}
          onSubmit={saveEdit}
        />
      )}
    </div>
  );
}
