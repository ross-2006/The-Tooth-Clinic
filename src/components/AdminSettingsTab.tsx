"use client";

import { useState } from "react";
import {
  Check,
  Image as ImageIcon,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import {
  ClinicConfig,
  HeroSlide,
  SERVICE_CATEGORIES,
  ServiceCategory,
  ServiceItem,
} from "@/lib/constants";
import { compressImageFile } from "@/lib/client-image";

interface AdminSettingsTabProps {
  config: ClinicConfig;
  services: ServiceItem[];
  heroSlides: HeroSlide[];
  onConfigUpdated: (next: ClinicConfig) => void;
  onServicesUpdated: (next: ServiceItem[]) => void;
  onHeroUpdated: (next: HeroSlide[]) => void;
  onToast: (message: string, tone?: "ok" | "err") => void;
}

export default function AdminSettingsTab({
  config,
  services,
  heroSlides,
  onConfigUpdated,
  onServicesUpdated,
  onHeroUpdated,
  onToast,
}: AdminSettingsTabProps) {
  // Clinic config form
  const [formConfig, setFormConfig] = useState<ClinicConfig>(config);
  const [savingConfig, setSavingConfig] = useState(false);

  // QR upload loading
  const [uploadingQr, setUploadingQr] = useState<"gcash" | "bdo" | null>(null);

  // New Service form
  const [newSvc, setNewSvc] = useState({
    category: "Cosmetic Dentistry" as ServiceCategory,
    name: "",
    description: "",
    duration_minutes: 45,
    buffer_minutes: 15,
    price_label: "Upon assessment",
  });
  const [creatingSvc, setCreatingSvc] = useState(false);

  // Service inline edits
  const [editingSvcId, setEditingSvcId] = useState<number | null>(null);
  const [editSvcDraft, setEditSvcDraft] = useState<ServiceItem | null>(null);

  // Hero slides drafts
  const [heroDrafts, setHeroDrafts] = useState<HeroSlide[]>(heroSlides);
  const [savingHeroIdx, setSavingHeroIdx] = useState<number | null>(null);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitDetail: formConfig.unitDetail,
          openTime: formConfig.openTime,
          closeTime: formConfig.closeTime,
          lunchEnabled: formConfig.lunchEnabled,
          lunchStart: formConfig.lunchStart,
          lunchEnd: formConfig.lunchEnd,
          depositEnabled: formConfig.depositEnabled,
          depositAmount: Number(formConfig.depositAmount) || 0,
          depositHoldHours: Number(formConfig.depositHoldHours) || 4,
          gcashAccountName: formConfig.gcashAccountName,
          gcashAccountNumber: formConfig.gcashAccountNumber,
          bdoAccountName: formConfig.bdoAccountName,
          bdoAccountNumber: formConfig.bdoAccountNumber,
          specialistName: formConfig.specialistName,
          specialistRole: formConfig.specialistRole,
          specialistBio: formConfig.specialistBio,
        }),
      });
      const data = (await res.json()) as { config?: ClinicConfig; error?: string };
      if (!res.ok || !data.config) {
        throw new Error(data.error || "Failed to save settings.");
      }
      setFormConfig(data.config);
      onConfigUpdated(data.config);
      onToast("Clinic settings & booking mode saved.");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to save settings.", "err");
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleQrAction(
    provider: "gcash" | "bdo",
    file: File | null,
    remove = false
  ) {
    setUploadingQr(provider);
    try {
      const fd = new FormData();
      fd.append("provider", provider);
      fd.append("action", remove ? "remove" : "upload");
      if (file && !remove) {
        const compressed = await compressImageFile(file, {
          maxDimension: 1024,
          preservePng: true, // Keep QR codes crisp PNG
        });
        fd.append("file", compressed);
      }
      const res = await fetch("/api/admin/qr", { method: "POST", body: fd });
      const data = (await res.json()) as { config?: ClinicConfig; error?: string };
      if (!res.ok || !data.config) throw new Error(data.error || "QR update failed.");
      setFormConfig(data.config);
      onConfigUpdated(data.config);
      onToast(
        remove
          ? `${provider.toUpperCase()} QR removed.`
          : `${provider.toUpperCase()} QR uploaded.`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : "QR update failed.", "err");
    } finally {
      setUploadingQr(null);
    }
  }

  async function handleAddService(e: React.FormEvent) {
    e.preventDefault();
    if (!newSvc.name.trim()) return;
    setCreatingSvc(true);
    try {
      const res = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSvc),
      });
      const data = (await res.json()) as { services?: ServiceItem[]; error?: string };
      if (!res.ok || !data.services) {
        throw new Error(data.error || "Unable to add service.");
      }
      onServicesUpdated(data.services);
      setNewSvc({
        category: newSvc.category,
        name: "",
        description: "",
        duration_minutes: 45,
        buffer_minutes: 15,
        price_label: "Upon assessment",
      });
      onToast("New dental service added.");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Unable to add service.", "err");
    } finally {
      setCreatingSvc(false);
    }
  }

  async function handleUpdateService(svc: ServiceItem) {
    try {
      const res = await fetch(`/api/admin/services/${svc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: svc.category,
          name: svc.name,
          description: svc.description,
          duration_minutes: Number(svc.duration_minutes),
          buffer_minutes: Number(svc.buffer_minutes),
          price_label: svc.price_label,
          is_active: svc.is_active,
        }),
      });
      const data = (await res.json()) as { services?: ServiceItem[]; error?: string };
      if (!res.ok || !data.services) {
        throw new Error(data.error || "Unable to update service.");
      }
      onServicesUpdated(data.services);
      setEditingSvcId(null);
      setEditSvcDraft(null);
      onToast("Service updated.");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Unable to update service.", "err");
    }
  }

  async function handleDeleteService(id: number) {
    if (!window.confirm("Remove this service from the clinic list?")) return;
    try {
      const res = await fetch(`/api/admin/services/${id}`, { method: "DELETE" });
      const data = (await res.json()) as { services?: ServiceItem[]; error?: string };
      if (!res.ok || !data.services) {
        throw new Error(data.error || "Unable to delete service.");
      }
      onServicesUpdated(data.services);
      onToast("Service removed.");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Unable to delete service.", "err");
    }
  }

  async function handleHeroSave(index: number, file?: File) {
    setSavingHeroIdx(index);
    try {
      const draft = heroDrafts[index];
      const fd = new FormData();
      fd.append("index", String(index));
      fd.append("action", "update");
      fd.append("tag", draft.tag);
      fd.append("caption", draft.caption);
      if (file) {
        const compressed = await compressImageFile(file, {
          maxDimension: 1400,
          quality: 0.84,
          preservePng: false,
        });
        fd.append("file", compressed);
      }

      const res = await fetch("/api/admin/hero", { method: "POST", body: fd });
      const data = (await res.json()) as { heroSlides?: HeroSlide[]; error?: string };
      if (!res.ok || !data.heroSlides) {
        throw new Error(data.error || "Unable to update showcase slide.");
      }
      setHeroDrafts(data.heroSlides);
      onHeroUpdated(data.heroSlides);
      onToast(`Showcase slide #${index + 1} updated.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to update slide.", "err");
    } finally {
      setSavingHeroIdx(null);
    }
  }

  async function handleHeroReset(index: number) {
    setSavingHeroIdx(index);
    try {
      const fd = new FormData();
      fd.append("index", String(index));
      fd.append("action", "reset");
      const res = await fetch("/api/admin/hero", { method: "POST", body: fd });
      const data = (await res.json()) as { heroSlides?: HeroSlide[]; error?: string };
      if (!res.ok || !data.heroSlides) {
        throw new Error(data.error || "Unable to reset slide.");
      }
      setHeroDrafts(data.heroSlides);
      onHeroUpdated(data.heroSlides);
      onToast(`Slide #${index + 1} reset to default photo.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Reset failed.", "err");
    } finally {
      setSavingHeroIdx(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* 1. Clinic Hours, Unit Detail, Lunch Break & Dual-Mode Deposit Switch */}
      <form
        onSubmit={saveSettings}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0F172A]">
              Clinic Hours, Address & Reservation Mode
            </h3>
            <p className="text-xs text-slate-500">
              Changes take effect immediately across the public website and booking
              calendar.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0F766E] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingConfig ? "Saving..." : "Save Clinic Settings"}
          </button>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          {/* Address & Hours */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Location & Operating Hours
            </h4>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Room / Unit Detail (prepended to Chere Building address)
              </label>
              <input
                type="text"
                value={formConfig.unitDetail}
                onChange={(e) =>
                  setFormConfig({ ...formConfig, unitDetail: e.target.value })
                }
                placeholder="e.g., 2nd Floor, Room 206"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Open Time (Sun – Fri)
                </label>
                <input
                  type="time"
                  value={formConfig.openTime}
                  onChange={(e) =>
                    setFormConfig({ ...formConfig, openTime: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Close Time (Sun – Fri)
                </label>
                <input
                  type="time"
                  value={formConfig.closeTime}
                  onChange={(e) =>
                    setFormConfig({ ...formConfig, closeTime: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            {/* Lunch Break Toggle */}
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between">
                <div>
                  <span className="block text-sm font-semibold text-[#0F172A]">
                    Daily Lunch & Sterilization Block
                  </span>
                  <span className="block text-xs text-slate-500">
                    Automatically blocks lunch window on the patient calendar.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={formConfig.lunchEnabled}
                  onChange={(e) =>
                    setFormConfig({ ...formConfig, lunchEnabled: e.target.checked })
                  }
                  className="h-5 w-5 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
                />
              </label>

              {formConfig.lunchEnabled && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Lunch Start
                    </label>
                    <input
                      type="time"
                      value={formConfig.lunchStart}
                      onChange={(e) =>
                        setFormConfig({ ...formConfig, lunchStart: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Lunch End
                    </label>
                    <input
                      type="time"
                      value={formConfig.lunchEnd}
                      onChange={(e) =>
                        setFormConfig({ ...formConfig, lunchEnd: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Dual-Mode Deposit Switch */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Booking Confirmation Mode (Mode A vs. Mode B)
            </h4>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <div>
                  <span className="block text-sm font-semibold text-[#0F172A]">
                    Require Reservation Deposit (Mode B)
                  </span>
                  <span className="block text-xs text-slate-500">
                    OFF = Mode A (Request Approval, no upfront fee). ON = Mode B
                    (4-hour deposit hold + QR & receipt upload).
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={formConfig.depositEnabled}
                  onChange={(e) =>
                    setFormConfig({ ...formConfig, depositEnabled: e.target.checked })
                  }
                  className="h-5 w-5 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Deposit Amount (₱)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={formConfig.depositAmount}
                    onChange={(e) =>
                      setFormConfig({
                        ...formConfig,
                        depositAmount: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Auto-Expiry Hold (Hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={48}
                    value={formConfig.depositHoldHours}
                    onChange={(e) =>
                      setFormConfig({
                        ...formConfig,
                        depositHoldHours: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    GCash Account Name
                  </label>
                  <input
                    type="text"
                    value={formConfig.gcashAccountName}
                    onChange={(e) =>
                      setFormConfig({ ...formConfig, gcashAccountName: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    GCash Number
                  </label>
                  <input
                    type="text"
                    value={formConfig.gcashAccountNumber}
                    onChange={(e) =>
                      setFormConfig({ ...formConfig, gcashAccountNumber: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    BDO Account Name
                  </label>
                  <input
                    type="text"
                    value={formConfig.bdoAccountName}
                    onChange={(e) =>
                      setFormConfig({ ...formConfig, bdoAccountName: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    BDO Account Number
                  </label>
                  <input
                    type="text"
                    value={formConfig.bdoAccountNumber}
                    onChange={(e) =>
                      setFormConfig({ ...formConfig, bdoAccountNumber: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Specialist / Dentist Profile */}
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
              <span className="block text-sm font-semibold text-[#0F172A]">
                Lead Dentist / Specialist Profile (Homepage Credibility Section)
              </span>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Dentist / Team Name
                  </label>
                  <input
                    type="text"
                    value={formConfig.specialistName}
                    onChange={(e) =>
                      setFormConfig({ ...formConfig, specialistName: e.target.value })
                    }
                    placeholder="e.g., Dr. [Name], DMD"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Title / Specialty Focus
                  </label>
                  <input
                    type="text"
                    value={formConfig.specialistRole}
                    onChange={(e) =>
                      setFormConfig({ ...formConfig, specialistRole: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Short Clinical Bio
                </label>
                <textarea
                  rows={2}
                  value={formConfig.specialistBio}
                  onChange={(e) =>
                    setFormConfig({ ...formConfig, specialistBio: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* 2. Payment QR Code Uploader */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4">
          <h3 className="font-display text-lg font-bold text-[#0F172A]">
            GCash & BDO QR Code Manager
          </h3>
          <p className="text-xs text-slate-500">
            Uploaded QR images are kept crisp as PNG and displayed automatically when
            Reservation Deposit Mode is enabled.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {(["gcash", "bdo"] as const).map((provider) => {
            const url =
              provider === "gcash" ? formConfig.gcashQrUrl : formConfig.bdoQrUrl;
            const busy = uploadingQr === provider;
            return (
              <div
                key={provider}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                    {provider === "gcash" ? "GCash QR Code" : "BDO QR Code"}
                  </span>
                  {url && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleQrAction(provider, null, true)}
                      className="text-xs font-medium text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="flex h-44 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-white p-2">
                  {url ? (
                    <img
                      src={url}
                      alt={`${provider.toUpperCase()} QR`}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="text-center text-xs text-slate-400">
                      <QrCode className="mx-auto mb-1 h-7 w-7 text-slate-300" />
                      No {provider.toUpperCase()} QR uploaded yet
                    </div>
                  )}
                </div>

                <label className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E]">
                  <Upload className="h-3.5 w-3.5" />
                  {busy
                    ? "Uploading..."
                    : url
                    ? `Replace ${provider.toUpperCase()} QR`
                    : `Upload ${provider.toUpperCase()} QR`}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={busy}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleQrAction(provider, f, false);
                    }}
                  />
                </label>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Dental Services CRUD Manager */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h3 className="font-display text-lg font-bold text-[#0F172A]">
            Dental Services, Durations & Sterilization Buffers
          </h3>
          <p className="text-xs text-slate-500">
            Edit estimated durations, per-service sterilization buffer minutes, price
            labels, or hide/add procedures.
          </p>
        </div>

        {/* Add Service Form */}
        <form
          onSubmit={handleAddService}
          className="mb-6 grid gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:grid-cols-12"
        >
          <div className="sm:col-span-3">
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Category
            </label>
            <select
              value={newSvc.category}
              onChange={(e) =>
                setNewSvc({ ...newSvc, category: e.target.value as ServiceCategory })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
            >
              {SERVICE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-4">
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Procedure Name
            </label>
            <input
              type="text"
              required
              value={newSvc.name}
              onChange={(e) => setNewSvc({ ...newSvc, name: e.target.value })}
              placeholder="e.g., Pediatric Dental Check-up"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Est. Mins
            </label>
            <input
              type="number"
              min={15}
              max={240}
              step={15}
              value={newSvc.duration_minutes}
              onChange={(e) =>
                setNewSvc({ ...newSvc, duration_minutes: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs tabular-nums"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Buffer
            </label>
            <input
              type="number"
              min={0}
              max={60}
              step={5}
              value={newSvc.buffer_minutes}
              onChange={(e) =>
                setNewSvc({ ...newSvc, buffer_minutes: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Fee Label
            </label>
            <input
              type="text"
              value={newSvc.price_label}
              onChange={(e) => setNewSvc({ ...newSvc, price_label: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-9">
            <input
              type="text"
              value={newSvc.description}
              onChange={(e) => setNewSvc({ ...newSvc, description: e.target.value })}
              placeholder="Short patient-friendly description (optional)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={creatingSvc}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0D5F59] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {creatingSvc ? "Adding..." : "Add Service"}
            </button>
          </div>
        </form>

        {/* Services List */}
        <div className="space-y-2.5">
          {services.map((svc) => {
            const isEditing = editingSvcId === svc.id && editSvcDraft;
            if (isEditing && editSvcDraft) {
              return (
                <div
                  key={svc.id}
                  className="grid gap-2.5 rounded-xl border border-[#0F766E] bg-[#E6F4F1]/30 p-3.5 sm:grid-cols-12"
                >
                  <select
                    value={editSvcDraft.category}
                    onChange={(e) =>
                      setEditSvcDraft({
                        ...editSvcDraft,
                        category: e.target.value as ServiceCategory,
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs sm:col-span-3"
                  >
                    {SERVICE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={editSvcDraft.name}
                    onChange={(e) =>
                      setEditSvcDraft({ ...editSvcDraft, name: e.target.value })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold sm:col-span-4"
                  />
                  <input
                    type="number"
                    min={15}
                    max={240}
                    step={15}
                    value={editSvcDraft.duration_minutes}
                    onChange={(e) =>
                      setEditSvcDraft({
                        ...editSvcDraft,
                        duration_minutes: Number(e.target.value),
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs tabular-nums sm:col-span-1"
                    title="Est. duration (mins)"
                  />
                  <input
                    type="number"
                    min={0}
                    max={60}
                    step={5}
                    value={editSvcDraft.buffer_minutes}
                    onChange={(e) =>
                      setEditSvcDraft({
                        ...editSvcDraft,
                        buffer_minutes: Number(e.target.value),
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs tabular-nums sm:col-span-1"
                    title="Sterilization buffer (mins)"
                  />
                  <input
                    type="text"
                    value={editSvcDraft.price_label}
                    onChange={(e) =>
                      setEditSvcDraft({ ...editSvcDraft, price_label: e.target.value })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs sm:col-span-3"
                  />
                  <input
                    type="text"
                    value={editSvcDraft.description}
                    onChange={(e) =>
                      setEditSvcDraft({ ...editSvcDraft, description: e.target.value })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-8"
                  />
                  <div className="flex items-center justify-end gap-2 sm:col-span-4">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSvcId(null);
                        setEditSvcDraft(null);
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleUpdateService(editSvcDraft)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E]"
                    >
                      <Check className="h-3.5 w-3.5" /> Save
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={svc.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                  svc.is_active
                    ? "border-slate-200 bg-white"
                    : "border-slate-200 bg-slate-50 opacity-70"
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#E6F4F1] px-2 py-0.5 text-[10px] font-semibold text-[#0F766E]">
                      {svc.category}
                    </span>
                    <span className="text-sm font-bold text-[#0F172A]">{svc.name}</span>
                    {!svc.is_active && (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        Hidden
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Est. {svc.duration_minutes}m + {svc.buffer_minutes}m buffer ·{" "}
                    <span className="font-medium text-slate-700">{svc.price_label}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void handleUpdateService({ ...svc, is_active: !svc.is_active })
                    }
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {svc.is_active ? "Hide" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSvcId(svc.id);
                      setEditSvcDraft({ ...svc });
                    }}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteService(svc.id)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50"
                    title="Delete service"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Hero & Clinic Showcase Photos Manager */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h3 className="font-display text-lg font-bold text-[#0F172A]">
            Homepage Clinic Showcase Photos & Captions
          </h3>
          <p className="text-xs text-slate-500">
            Swap any hero showcase photo (compressed automatically to ~150–300 KB JPEG)
            or update badge tags and captions live.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {heroDrafts.map((slide, idx) => {
            const busy = savingHeroIdx === idx;
            return (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC]"
              >
                <div className="relative aspect-[16/10] bg-slate-200">
                  <img
                    src={slide.src}
                    alt={slide.tag}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-[#0F172A]/80 px-2.5 py-1 text-[10px] font-semibold text-white">
                    Slide #{idx + 1}
                  </span>
                </div>
                <div className="space-y-3 p-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Badge Tag
                    </label>
                    <input
                      type="text"
                      value={slide.tag}
                      onChange={(e) => {
                        const next = [...heroDrafts];
                        next[idx] = { ...next[idx], tag: e.target.value };
                        setHeroDrafts(next);
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Caption
                    </label>
                    <textarea
                      rows={2}
                      value={slide.caption}
                      onChange={(e) => {
                        const next = [...heroDrafts];
                        next[idx] = { ...next[idx], caption: e.target.value };
                        setHeroDrafts(next);
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#0F766E] hover:text-[#0F766E]">
                      <ImageIcon className="h-3.5 w-3.5" />
                      Replace Photo
                      <input
                        type="file"
                        accept="image/*"
                        disabled={busy}
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleHeroSave(idx, f);
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleHeroSave(idx)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E] disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {busy ? "Saving..." : "Save Text"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleHeroReset(idx)}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
                      title="Reset to default clinic photo"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
