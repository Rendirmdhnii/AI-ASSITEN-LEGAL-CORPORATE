"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Filter,
  History,
  Info,
  Lock,
  MapPin,
  MessageSquare,
  Scale,
  Search,
  Star,
  User,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  LEGAL_SPECIALTIES,
  LEGAL_SPECIALTY_MAP,
  PRACTICE_GROUPS,
  PRACTICE_GROUP_MAP,
  getSpecialtiesByGroup,
  type LegalSpecialtyId,
  type PracticeGroupId,
} from "@/lib/legal-practice-taxonomy";
import {
  ALL_PARTNER_PROVIDERS,
  formatRupiahIdr,
  type PartnerLawFirm,
  type ProviderType,
} from "@/lib/partner-lawyers";
import {
  ConsultationStore,
  getDefaultCorporateWallet,
  type ConsultationSession,
  type CorporateWalletState,
} from "@/lib/consultation-store";
import { ConsultationCheckoutModal } from "@/components/ConsultationCheckoutModal";
import {
  CorporateWalletModal,
  PartnerOnboardingModal,
} from "@/components/ConsultationEnterpriseModals";
import { ConsultationRoom } from "@/components/ConsultationRoom";

type SortMode =
  | "rekomendasi"
  | "tarif_terendah"
  | "tarif_tertinggi"
  | "pengalaman"
  | "rating";

interface LawyerMarketplaceProps {
  onRoomActiveChange?: (active: boolean) => void;
}

export function LawyerMarketplace({
  onRoomActiveChange,
}: LawyerMarketplaceProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [providerFilter, setProviderFilter] = useState<"all" | ProviderType>(
    "all"
  );
  const [activeGroup, setActiveGroup] = useState<"all" | PracticeGroupId>("all");
  const [selectedSpecialties, setSelectedSpecialties] = useState<
    LegalSpecialtyId[]
  >([]);
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("rekomendasi");

  const [firms, setFirms] = useState<PartnerLawFirm[]>(ALL_PARTNER_PROVIDERS);
  const [sessions, setSessions] = useState<ConsultationSession[]>([]);
  const [wallet, setWallet] = useState<CorporateWalletState>(
    getDefaultCorporateWallet
  );

  // Active modals & room
  const [checkoutTarget, setCheckoutTarget] = useState<{
    firm: PartnerLawFirm;
    initialStep: 1 | 2;
    preselectedSpecialtyId?: LegalSpecialtyId;
  } | null>(null);
  const [activeSession, setActiveSession] =
    useState<ConsultationSession | null>(null);
  const [activeRoleView, setActiveRoleView] = useState<"client" | "lawyer">(
    "client"
  );
  const [joiningDeepLink, setJoiningDeepLink] = useState(false);
  const [joinTicketInput, setJoinTicketInput] = useState("");
  const [joinTicketError, setJoinTicketError] = useState<string | null>(null);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);

  // Hydrate persisted + live Supabase data & handle ?session=...&role=lawyer deep-link
  useEffect(() => {
    setSessions(ConsultationStore.getSessions());
    setWallet(ConsultationStore.getWallet());

    void ConsultationStore.fetchLawyersLive().then((list) => setFirms(list));
    void ConsultationStore.fetchWalletLive().then((w) => setWallet(w));
    void ConsultationStore.fetchSessionsLive().then((list) =>
      setSessions(list)
    );

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const sessionIdParam = params.get("session")?.trim();
      const ticketParam = params.get("ticket")?.trim();
      const roleParam = params.get("role")?.trim();
      const tokenParam = params.get("token")?.trim();

      if (sessionIdParam || ticketParam) {
        setJoiningDeepLink(true);
        const resolvedRole: "client" | "lawyer" =
          roleParam === "lawyer" ? "lawyer" : "client";
        setActiveRoleView(resolvedRole);

        void ConsultationStore.fetchSessionByIdOrTicket({
          id: sessionIdParam || undefined,
          ticket: ticketParam || undefined,
          token: tokenParam || undefined,
        })
          .then((found) => {
            if (found?.session) {
              if (found.authorizedRole) setActiveRoleView(found.authorizedRole);
              setActiveSession(found.session);
            } else {
              setJoinTicketError(
                "Tautan sesi tidak valid atau token akses sesi diperlukan."
              );
            }
          })
          .finally(() => setJoiningDeepLink(false));
      }
    }
  }, []);

  useEffect(() => {
    onRoomActiveChange?.(activeSession !== null);
  }, [activeSession, onRoomActiveChange]);

  const toggleSpecialty = (sid: LegalSpecialtyId) => {
    setSelectedSpecialties((prev) =>
      prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid]
    );
  };

  const visibleSpecialties = useMemo(() => {
    if (activeGroup === "all") return LEGAL_SPECIALTIES;
    return getSpecialtiesByGroup(activeGroup);
  }, [activeGroup]);

  const filteredFirms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = firms.filter((firm) => {
      if (providerFilter !== "all" && firm.providerType !== providerFilter) {
        return false;
      }
      if (onlineOnly && firm.status !== "online") return false;

      if (activeGroup !== "all" && !firm.practiceGroups.includes(activeGroup)) {
        return false;
      }

      if (selectedSpecialties.length > 0) {
        const matchesAny = selectedSpecialties.some((sid) =>
          firm.specialtyIds.includes(sid)
        );
        if (!matchesAny) return false;
      }

      if (!q) return true;

      // Match firm name, branches, bio, advocate names, specialty labels, descriptions & keywords
      const baseMatch =
        firm.name.toLowerCase().includes(q) ||
        firm.firmType.toLowerCase().includes(q) ||
        firm.city.toLowerCase().includes(q) ||
        firm.province.toLowerCase().includes(q) ||
        firm.branches.some((b) => b.toLowerCase().includes(q)) ||
        firm.bio.toLowerCase().includes(q) ||
        firm.teamAdvocates.some((a) => a.name.toLowerCase().includes(q));

      if (baseMatch) return true;

      return firm.specialtyIds.some((sid) => {
        const def = LEGAL_SPECIALTY_MAP[sid];
        if (!def) return false;
        return (
          def.label.toLowerCase().includes(q) ||
          def.description.toLowerCase().includes(q) ||
          def.keywords.some((kw) => kw.includes(q) || q.includes(kw))
        );
      });
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortMode === "tarif_terendah") {
        return a.pricingPackages[0].priceIdr - b.pricingPackages[0].priceIdr;
      }
      if (sortMode === "tarif_tertinggi") {
        return b.pricingPackages[0].priceIdr - a.pricingPackages[0].priceIdr;
      }
      if (sortMode === "pengalaman") {
        return b.experienceYears - a.experienceYears;
      }
      if (sortMode === "rating") {
        return b.rating - a.rating;
      }
      // Rekomendasi: count matching selected specialties first, then online, then rating
      if (selectedSpecialties.length > 0) {
        const aHits = selectedSpecialties.filter((s) =>
          a.specialtyIds.includes(s)
        ).length;
        const bHits = selectedSpecialties.filter((s) =>
          b.specialtyIds.includes(s)
        ).length;
        if (bHits !== aHits) return bHits - aHits;
      }
      const statusScore = (s: PartnerLawFirm["status"]) =>
        s === "online" ? 2 : s === "sibuk" ? 1 : 0;
      const diff = statusScore(b.status) - statusScore(a.status);
      return diff !== 0 ? diff : b.rating - a.rating;
    });
    return sorted;
  }, [
    firms,
    providerFilter,
    searchQuery,
    activeGroup,
    selectedSpecialties,
    onlineOnly,
    sortMode,
  ]);

  const activeFirm = useMemo(() => {
    if (!activeSession) return null;
    return (
      firms.find((f) => f.id === activeSession.lawyerId) ??
      ALL_PARTNER_PROVIDERS.find((f) => f.id === activeSession.lawyerId) ??
      ALL_PARTNER_PROVIDERS[0]
    );
  }, [activeSession, firms]);

  const handleOpenSessionLive = async (
    s: ConsultationSession,
    role: "client" | "lawyer" = "client"
  ) => {
    setActiveRoleView(role);
    const tok =
      role === "lawyer"
        ? s.lawyerAccessToken || s.clientAccessToken
        : s.clientAccessToken || s.lawyerAccessToken;
    const fresh = await ConsultationStore.fetchSessionByIdOrTicket({
      id: s.id,
      token: tok,
    });
    setActiveSession(fresh?.session ?? s);
  };

  const handleJoinByTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinTicketInput.trim();
    if (!code) return;
    setJoinTicketError(null);
    const found = await ConsultationStore.fetchSessionByIdOrTicket({
      ticket: code,
    });
    if (!found?.session) {
      setJoinTicketError(
        `Sesi "${code}" memerlukan tautan bertoken atau tidak ditemukan di perangkat ini.`
      );
      return;
    }
    setShowHistoryDrawer(false);
    setJoinTicketInput("");
    setActiveRoleView(found.authorizedRole || "lawyer");
    setActiveSession(found.session);
  };

  if (joiningDeepLink) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#F4F7FB] p-6">
        <div className="rounded-2xl border border-[#DCE4EF] bg-white px-6 py-5 text-center shadow-sm">
          <p className="text-sm font-bold text-[#0B2545]">
            Menghubungkan ke Ruang Konsultasi...
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Memuat riwayat percakapan &amp; koneksi real-time Anda.
          </p>
        </div>
      </div>
    );
  }

  if (activeSession && activeFirm) {
    return (
      <ConsultationRoom
        session={activeSession}
        lawyer={{
          ...activeFirm,
          name: activeSession.lawyerName || activeFirm.name,
        }}
        initialRoleView={activeRoleView}
        onExit={() => {
          setActiveSession(null);
          if (typeof window !== "undefined" && window.location.search) {
            window.history.replaceState(null, "", "/konsultasi");
          }
          void ConsultationStore.fetchSessionsLive().then((list) =>
            setSessions(list)
          );
        }}
        onSessionChange={(updated) => {
          setActiveSession(updated);
          setSessions(ConsultationStore.getSessions());
        }}
      />
    );
  }

  const remainingQuota = Math.max(0, wallet.totalQuota - wallet.usedQuota);
  const lawFirmCount = firms.filter((f) => f.providerType === "law_firm").length;
  const soloCount = firms.filter((f) => f.providerType === "individual").length;
  const filteredLawFirmCount = filteredFirms.filter(
    (f) => f.providerType === "law_firm"
  ).length;
  const filteredSoloCount = filteredFirms.filter(
    (f) => f.providerType === "individual"
  ).length;

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0B2545] via-[#103563] to-[#164982] text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 80% 20%, rgba(59,130,246,0.45), transparent 45%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-8 sm:py-12">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#BFDBFE]">
                <Scale className="h-3.5 w-3.5" strokeWidth={1.75} />
                Kantor Hukum &amp; Advokat Perseorangan · 3 Kelompok &amp; 20
                Spesialisasi
              </div>
              <h1 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Konsultasi Advokat &amp; Kantor Hukum Mitra — Lintas Bidang,
                Transparan, Real-Time
              </h1>
              <p className="text-sm leading-relaxed text-[#CBD5E1]">
                Pilih Kantor Hukum multi-spesialisasi untuk perkara kompleks
                atau konsultasi langsung dengan Advokat Perseorangan (Praktik
                Mandiri) bertarif terjangkau. Chat, Pesan Suara, dan lampiran
                terhubung langsung ke Studio Berkas.
              </p>
            </div>

            {/* Enterprise Action Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowHistoryDrawer(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <History className="h-3.5 w-3.5" strokeWidth={1.75} />
                Riwayat Sesi ({sessions.length})
              </button>

              <button
                type="button"
                onClick={() => setShowWalletModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <Wallet
                  className="h-3.5 w-3.5 text-[#93C5FD]"
                  strokeWidth={1.75}
                />
                Kuota Korporasi ({remainingQuota} Sesi)
              </button>

              <button
                type="button"
                onClick={() => setShowOnboardingModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#0B2545] transition hover:bg-[#EFF6FF]"
              >
                <UserPlus
                  className="h-3.5 w-3.5 text-[#1D4ED8]"
                  strokeWidth={1.75}
                />
                Gabung Jadi Mitra
              </button>
            </div>
          </div>

          {/* 4 Trust Pillars */}
          <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Building2,
                title: `${lawFirmCount} Kantor Hukum · ${soloCount} Advokat Perseorangan`,
                desc: "Pilih tim firma lintas bidang atau praktik mandiri bertarif langsung.",
              },
              {
                icon: CheckCircle2,
                title: "Tarif Konsultasi Transparan",
                desc: "Lihat honorarium per advokat sejak awal beserta invoice PDF.",
              },
              {
                icon: Lock,
                title: "Rahasia Klien–Advokat",
                desc: "Mengacu Pasal 19 UU Advokat & UU PDP No. 27/2022.",
              },
              {
                icon: MessageSquare,
                title: "Real-Time Lintas Perangkat",
                desc: "Chat, Pesan Suara & bukti terhubung langsung ke Studio Berkas.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-2.5 rounded-xl border border-white/15 bg-white/8 px-3.5 py-3"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-[#93C5FD]">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#CBD5E1]">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2-TIER INTERACTIVE SPECIALTY NAVIGATOR */}
      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
        {/* Honest Showcase Disclosure Banner */}
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/75 px-4 py-3 text-xs text-[#0B2545]">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]"
            strokeWidth={1.8}
          />
          <p className="leading-relaxed">
            Direktori di bawah menampilkan{" "}
            <strong>profil simulasi kurasi</strong> untuk demonstrasi alur
            konsultasi. Advokat &amp; Kantor Hukum nyata dapat bergabung melalui
            tombol <strong>Gabung Jadi Mitra</strong> dengan verifikasi KTPA
            &amp; BAS.
          </p>
        </div>

        {/* Senior-Friendly Quick Problem Picker Strip */}
        <div className="mb-4 space-y-2.5 rounded-2xl border border-[#CBD5E1] bg-white p-4 shadow-2xs">
          <p className="text-sm font-bold text-[#0F172A]">
            Bingung Memilih Bidang Hukum? Klik Masalah yang Paling Sesuai:
          </p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                {
                  label: "Masalah Hutang / Kontrak",
                  specs: ["perdata", "korporasi", "kepailitan_pkpu"] as LegalSpecialtyId[],
                },
                {
                  label: "Masalah Tanah / Rumah",
                  specs: ["pertanahan_properti"] as LegalSpecialtyId[],
                },
                {
                  label: "Keluarga / Waris",
                  specs: ["keluarga"] as LegalSpecialtyId[],
                },
                {
                  label: "PHK / Ketenagakerjaan",
                  specs: ["ketenagakerjaan"] as LegalSpecialtyId[],
                },
                {
                  label: "Pidana / Kepolisian",
                  specs: ["pidana"] as LegalSpecialtyId[],
                },
                {
                  label: "Perusahaan / Bisnis",
                  specs: ["korporasi", "pajak", "perbankan_keuangan"] as LegalSpecialtyId[],
                },
              ]
            ).map((quick) => (
              <button
                key={quick.label}
                type="button"
                onClick={() => {
                  setActiveGroup("all");
                  setSelectedSpecialties(quick.specs);
                }}
                className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2 text-xs font-bold text-[#0F172A] transition hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] sm:text-sm"
              >
                {quick.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-[#DCE4EF] bg-white p-4 shadow-xs sm:p-5">
          {/* Search + Online Toggle + Sort */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari masalah: PHK, cerai, sertifikat tanah, IPO, PKPU, KPPU, sengketa medis, nama firma..."
                className="w-full rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-xs text-[#0B2545] outline-none focus:border-[#1D4ED8] focus:bg-white sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlineOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  onlineOnly
                    ? "border-[#047857] bg-[#ECFDF5] text-[#047857]"
                    : "border-[#DCE4EF] bg-[#F8FAFC] text-[#475569] hover:border-[#A7F3D0]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    onlineOnly ? "bg-[#047857]" : "bg-[#94A3B8]"
                  }`}
                />
                Tersedia Sekarang (Online)
              </button>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="rounded-xl border border-[#DCE4EF] bg-white px-3 py-2 text-xs font-semibold text-[#0B2545] outline-none focus:border-[#1D4ED8]"
              >
                <option value="rekomendasi">Rekomendasi &amp; Relevansi</option>
                <option value="tarif_terendah">Tarif Terendah</option>
                <option value="tarif_tertinggi">Tarif Tertinggi</option>
                <option value="pengalaman">Pengalaman Terlama</option>
                <option value="rating">Rating Tertinggi</option>
              </select>
            </div>
          </div>

          {/* ROW 1: 3 Major Practice Group Tabs + Semua Bidang */}
          <div className="flex flex-wrap items-center gap-2 border-t border-[#F1F5F9] pt-3">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <Filter className="h-3.5 w-3.5" strokeWidth={1.75} />
              Kelompok Bidang:
            </span>
            <button
              type="button"
              onClick={() => setActiveGroup("all")}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                activeGroup === "all"
                  ? "bg-[#0B2545] text-white"
                  : "border border-[#DCE4EF] bg-[#F8FAFC] text-[#475569] hover:bg-[#EFF6FF] hover:text-[#0B2545]"
              }`}
            >
              Semua Bidang (20)
            </button>
            {PRACTICE_GROUPS.map((grp) => {
              const count = getSpecialtiesByGroup(grp.id).length;
              const isActive = activeGroup === grp.id;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => setActiveGroup(grp.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? grp.activeTabClass
                      : "border border-[#DCE4EF] bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B2545]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isActive ? "bg-white" : grp.dotClass
                    }`}
                  />
                  {grp.shortLabel} ({count})
                </button>
              );
            })}
          </div>

          {/* ROW 2: Multi-Select Specialty Pills */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-[#64748B]">
                Pilih 1 atau lebih Spesialisasi Hukum{" "}
                {selectedSpecialties.length > 0 &&
                  `(${selectedSpecialties.length} dipilih)`}
                :
              </p>
              {(selectedSpecialties.length > 0 ||
                activeGroup !== "all" ||
                searchQuery.trim() !== "" ||
                onlineOnly) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSpecialties([]);
                    setActiveGroup("all");
                    setSearchQuery("");
                    setOnlineOnly(false);
                  }}
                  className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                >
                  Atur Ulang Semua Filter
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {visibleSpecialties.map((sp) => {
                const selected = selectedSpecialties.includes(sp.id);
                const grp = PRACTICE_GROUP_MAP[sp.groupId];
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => toggleSpecialty(sp.id)}
                    title={sp.description}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      selected
                        ? grp.pillActiveClass
                        : "border-[#DCE4EF] bg-white text-[#334155] hover:border-[#93C5FD] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        selected ? "bg-white" : grp.dotClass
                      }`}
                    />
                    {sp.label}
                  </button>
                );
              })}
            </div>

            {/* Crisp 1-line helper description bar for selected specialties */}
            {selectedSpecialties.length > 0 && (
              <div className="flex flex-wrap items-start gap-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/70 px-3 py-2 text-xs text-[#0B2545]">
                <Info
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8]"
                  strokeWidth={1.75}
                />
                <div className="space-y-0.5">
                  {selectedSpecialties.slice(-2).map((sid) => {
                    const def = LEGAL_SPECIALTY_MAP[sid];
                    return (
                      <p key={sid}>
                        <strong>{def.label}</strong> — {def.description}
                      </p>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* PROVIDER-TYPE SWITCHER + RESULTS COUNT BAR */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#DCE4EF] bg-white p-1 shadow-xs"
            role="tablist"
            aria-label="Filter jenis mitra hukum"
          >
            <button
              type="button"
              onClick={() => setProviderFilter("all")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                providerFilter === "all"
                  ? "bg-[#0B2545] text-white"
                  : "text-[#475569] hover:bg-[#F4F7FB] hover:text-[#0B2545]"
              }`}
            >
              Semua Mitra ({firms.length})
            </button>
            <button
              type="button"
              onClick={() => setProviderFilter("law_firm")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                providerFilter === "law_firm"
                  ? "bg-[#1D4ED8] text-white"
                  : "text-[#475569] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
              }`}
            >
              <Building2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Kantor Hukum (Law Firm) ({lawFirmCount})
            </button>
            <button
              type="button"
              onClick={() => setProviderFilter("individual")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                providerFilter === "individual"
                  ? "bg-[#0F766E] text-white"
                  : "text-[#475569] hover:bg-[#F0FDFA] hover:text-[#0F766E]"
              }`}
            >
              <User className="h-3.5 w-3.5" strokeWidth={1.75} />
              Advokat Perseorangan ({soloCount})
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#475569]">
            <p>
              {providerFilter === "all" ? (
                <>
                  Menampilkan{" "}
                  <strong className="text-[#0B2545]">
                    {filteredFirms.length} Mitra Terkurasi
                  </strong>{" "}
                  ({filteredLawFirmCount} Kantor Hukum · {filteredSoloCount}{" "}
                  Advokat Perseorangan)
                </>
              ) : providerFilter === "law_firm" ? (
                <>
                  Menampilkan{" "}
                  <strong className="text-[#0B2545]">
                    {filteredLawFirmCount} Kantor Hukum
                  </strong>{" "}
                  Mitra Terkurasi
                </>
              ) : (
                <>
                  Menampilkan{" "}
                  <strong className="text-[#0B2545]">
                    {filteredSoloCount} Advokat Perseorangan
                  </strong>{" "}
                  Terkurasi
                </>
              )}
            </p>
            {sessions.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  void handleOpenSessionLive(sessions[0], "client")
                }
                className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] hover:underline"
              >
                Lanjutkan Sesi Terakhir ({sessions[0].ticketNumber})
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>

        {/* LAW FIRM GRID */}
        {filteredFirms.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#DCE4EF] bg-white p-10 text-center">
            <p className="text-sm font-bold text-[#0B2545]">
              Tidak ditemukan Kantor Hukum yang sesuai dengan kombinasi filter
              Anda.
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Coba hapus sebagian filter spesialisasi atau ubah kata kunci.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveGroup("all");
                setSelectedSpecialties([]);
                setOnlineOnly(false);
              }}
              className="mt-4 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              Tampilkan Semua Kantor Hukum
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredFirms.map((firm) => {
              const pkg30 = firm.pricingPackages[0];
              const pkgDoc = firm.pricingPackages[2];

              // Prioritize any currently selected specialty chips first
              const orderedSpecs = [
                ...firm.specialtyIds.filter((sid) =>
                  selectedSpecialties.includes(sid)
                ),
                ...firm.specialtyIds.filter(
                  (sid) => !selectedSpecialties.includes(sid)
                ),
              ];
              const shownSpecs = orderedSpecs.slice(0, 5);
              const extraSpecCount = Math.max(
                0,
                orderedSpecs.length - shownSpecs.length
              );

              const leadAdvocate = firm.teamAdvocates[0];
              const otherAdvCount = Math.max(0, firm.teamAdvocates.length - 1);

              const statusMeta =
                firm.status === "online"
                  ? {
                      dot: "bg-[#047857]",
                      bg: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
                      label: "Tersedia Sekarang",
                    }
                  : firm.status === "sibuk"
                    ? {
                        dot: "bg-[#D97706]",
                        bg: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
                        label: "Sedang Konsultasi",
                      }
                    : {
                        dot: "bg-[#64748B]",
                        bg: "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]",
                        label: "Berdasarkan Jadwal",
                      };

              const preselectedSpec = selectedSpecialties.find((s) =>
                firm.specialtyIds.includes(s)
              );
              const isSolo = firm.providerType === "individual";

              return (
                <article
                  key={firm.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition hover:shadow-md ${
                    isSolo
                      ? "border-[#DCE4EF] hover:border-[#99F6E4]"
                      : "border-[#DCE4EF] hover:border-[#BFDBFE]"
                  }`}
                >
                  <div>
                    {/* Header: Distinct Circular Avatar for Solo vs Rounded-Square Emblem for Law Firm */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`relative flex h-12 w-12 shrink-0 items-center justify-center text-sm font-bold ${
                            isSolo ? "rounded-full ring-2 ring-[#CCFBF1]" : "rounded-xl"
                          } ${firm.avatarBg} ${firm.avatarText}`}
                        >
                          {firm.initials}
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${statusMeta.dot}`}
                          />
                        </div>
                        <div>
                          <h2 className="text-sm font-bold text-[#0B2545] sm:text-base">
                            {firm.name}
                          </h2>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                            {isSolo ? (
                              <span className="inline-flex items-center gap-1 rounded border border-[#99F6E4] bg-[#F0FDFA] px-2 py-0.5 font-semibold text-[#0F766E]">
                                <User className="h-3 w-3" strokeWidth={1.75} />
                                Advokat Perseorangan · Praktik Mandiri
                              </span>
                            ) : (
                              <span className="rounded bg-[#F1F5F9] px-2 py-0.5 font-semibold text-[#0B2545]">
                                {firm.firmType} · {firm.practiceGroups.length}{" "}
                                Kelompok Bidang
                              </span>
                            )}
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#F1F5F9] px-1.5 py-0.5 font-semibold text-[#475569]">
                              <Award className="h-3 w-3" strokeWidth={1.75} />
                              {firm.barAssociation} · Profil Kurasi Demo
                            </span>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${statusMeta.bg}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    {/* Meta Row: City/Branches, Rating, Team Count or Experience, SLA */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-y border-[#F1F5F9] py-2.5 text-xs text-[#475569]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#0B2545]">
                        <MapPin
                          className="h-3.5 w-3.5 text-[#64748B]"
                          strokeWidth={1.75}
                        />
                        {firm.branches.join(" · ")}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0B2545]">
                        <Star
                          className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]"
                          strokeWidth={1.75}
                        />
                        {firm.rating.toFixed(1)}
                        <span className="font-normal text-[#64748B]">
                          ({firm.completedSessions} sesi)
                        </span>
                      </span>
                      {isSolo ? (
                        <span className="inline-flex items-center gap-1">
                          <Briefcase
                            className="h-3.5 w-3.5 text-[#0F766E]"
                            strokeWidth={1.75}
                          />
                          {firm.experienceYears} tahun praktik
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Users
                            className="h-3.5 w-3.5 text-[#1D4ED8]"
                            strokeWidth={1.75}
                          />
                          {firm.teamAdvocates.length} Advokat Aktif
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock
                          className="h-3.5 w-3.5 text-[#64748B]"
                          strokeWidth={1.75}
                        />
                        Respons ~{firm.responseSlaMinutes} mnt
                      </span>
                    </div>

                    {/* Multi-Group Practice Badges */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {firm.practiceGroups.map((gid) => {
                        const grp = PRACTICE_GROUP_MAP[gid];
                        return (
                          <span
                            key={gid}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${grp.badgeClass}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${grp.dotClass}`}
                            />
                            {grp.shortLabel}
                          </span>
                        );
                      })}
                    </div>

                    {/* Specialty Chips */}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {shownSpecs.map((sid) => {
                        const def = LEGAL_SPECIALTY_MAP[sid];
                        const isMatched = selectedSpecialties.includes(sid);
                        return (
                          <span
                            key={sid}
                            title={def.description}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                              isMatched
                                ? "border-[#1D4ED8] bg-[#EFF6FF] font-semibold text-[#1D4ED8]"
                                : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]"
                            }`}
                          >
                            {def.label}
                          </span>
                        );
                      })}
                      {extraSpecCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCheckoutTarget({
                              firm,
                              initialStep: 1,
                              preselectedSpecialtyId: preselectedSpec,
                            })
                          }
                          className="rounded-md border border-dashed border-[#CBD5E1] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF]"
                        >
                          +{extraSpecCount} bidang lainnya
                        </button>
                      )}
                    </div>

                    {/* Solo Bio + Education OR Law Firm Team Preview Strip */}
                    {isSolo ? (
                      <div className="mt-3 space-y-1 text-xs text-[#475569]">
                        <p className="line-clamp-2 leading-relaxed">
                          {firm.bio}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          Pendidikan:{" "}
                          <strong className="font-medium text-[#0B2545]">
                            {firm.education}
                          </strong>
                        </p>
                      </div>
                    ) : (
                      leadAdvocate && (
                        <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] text-[#475569]">
                          <Scale
                            className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]"
                            strokeWidth={1.75}
                          />
                          <span className="truncate">
                            Tim Advokat:{" "}
                            <strong className="text-[#0B2545]">
                              {leadAdvocate.name}
                            </strong>{" "}
                            ({leadAdvocate.role})
                            {otherAdvCount > 0 &&
                              ` + ${otherAdvCount} advokat lainnya`}
                          </span>
                        </div>
                      )
                    )}
                  </div>

                  {/* Transparent Pricing Strip & CTA */}
                  <div className="mt-4 space-y-3 border-t border-[#F1F5F9] pt-3.5">
                    <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-2.5">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                          Tarif Konsultasi (30 Mnt)
                        </p>
                        <p className="text-sm font-bold text-[#0B2545]">
                          {isSolo ? "" : "Mulai "}
                          {formatRupiahIdr(pkg30.priceIdr)}
                        </p>
                      </div>
                      <div className="border-l border-[#DCE4EF] pl-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                          Telaah 1 Dokumen
                        </p>
                        <p
                          className={`text-sm font-bold ${
                            isSolo ? "text-[#0F766E]" : "text-[#1D4ED8]"
                          }`}
                        >
                          {isSolo ? "" : "Mulai "}
                          {formatRupiahIdr(pkgDoc.priceIdr)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCheckoutTarget({
                            firm,
                            initialStep: 1,
                            preselectedSpecialtyId: preselectedSpec,
                          })
                        }
                        className="flex-1 rounded-xl border border-[#DCE4EF] bg-white px-3 py-2 text-xs font-semibold text-[#0B2545] transition hover:bg-[#F4F7FB]"
                      >
                        {isSolo
                          ? "Lihat Profil & Tarif"
                          : "Lihat Profil Firma & Tim"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCheckoutTarget({
                            firm,
                            initialStep: 1,
                            preselectedSpecialtyId: preselectedSpec,
                          })
                        }
                        className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white transition ${
                          isSolo
                            ? "bg-[#0F766E] hover:bg-[#115E59]"
                            : "bg-[#1D4ED8] hover:bg-[#1E40AF]"
                        }`}
                      >
                        {isSolo
                          ? "Konsultasi Langsung"
                          : "Pilih Advokat & Konsultasi"}
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* ETHICS & COMPLIANCE FOOTER NOTICE */}
        <div className="mt-8 rounded-2xl border border-[#DCE4EF] bg-white p-5 text-xs leading-relaxed text-[#475569]">
          <p className="font-bold text-[#0B2545]">
            Kepatuhan Etik Profesi Advokat &amp; Pelindungan Data Pribadi
          </p>
          <p className="mt-1">
            Direktori di atas merupakan katalog Kantor Hukum &amp; Advokat Mitra
            Terkurasi LexaNusa. Seluruh sesi konsultasi tunduk pada kewajiban
            kerahasiaan jabatan (Pasal 19 UU No. 18 Tahun 2003 tentang Advokat),
            Kode Etik Advokat Indonesia (KEAI), prosedur Cek Benturan
            Kepentingan 2-tahap sebelum nasihat diberikan, serta pelindungan
            data pribadi berdasarkan UU No. 27 Tahun 2022 tentang Pelindungan
            Data Pribadi (UU PDP). Pembayaran ditampung secara aman melalui
            skema Penampungan Dana &amp; Split-Settlement Penyedia Jasa
            Pembayaran (PJP) Berizin Bank Indonesia.
          </p>
        </div>
      </section>

      {/* CHECKOUT MODAL */}
      {checkoutTarget && (
        <ConsultationCheckoutModal
          lawyer={checkoutTarget.firm}
          wallet={wallet}
          initialStep={checkoutTarget.initialStep}
          preselectedSpecialtyId={checkoutTarget.preselectedSpecialtyId}
          onClose={() => setCheckoutTarget(null)}
          onSessionStarted={(session, updatedWallet) => {
            setWallet(updatedWallet);
            setSessions(ConsultationStore.getSessions());
            setCheckoutTarget(null);
            setActiveRoleView("client");
            setActiveSession(session);
          }}
        />
      )}

      {/* CORPORATE WALLET MODAL */}
      {showWalletModal && (
        <CorporateWalletModal
          wallet={wallet}
          onClose={() => setShowWalletModal(false)}
        />
      )}

      {/* PARTNER LAW FIRM / ADVOCATE ONBOARDING MODAL */}
      {showOnboardingModal && (
        <PartnerOnboardingModal
          onClose={() => setShowOnboardingModal(false)}
        />
      )}

      {/* SESSION HISTORY DRAWER */}
      {showHistoryDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0B2545]/45 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#DCE4EF] px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-[#0B2545]">
                  Riwayat Sesi Konsultasi
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  Buka kembali ruang konsultasi aktif atau gabung via kode tiket.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryDrawer(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F4F7FB]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {/* Join by Ticket Code across devices */}
              <form
                onSubmit={handleJoinByTicket}
                className="space-y-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3"
              >
                <p className="text-[11px] font-bold text-[#0B2545]">
                  Gabung Sesi dari Perangkat Lain (Kode Tiket)
                </p>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={joinTicketInput}
                    onChange={(e) => setJoinTicketInput(e.target.value)}
                    placeholder="LXN-KONSUL-20261229-..."
                    className="flex-1 rounded-lg border border-[#DCE4EF] bg-white px-2.5 py-1.5 text-xs text-[#0B2545] outline-none focus:border-[#1D4ED8]"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                  >
                    Gabung
                  </button>
                </div>
                {joinTicketError && (
                  <p className="text-[11px] text-[#991B1B]">{joinTicketError}</p>
                )}
              </form>

              {sessions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] p-8 text-center text-xs text-[#64748B]">
                  Belum ada riwayat sesi konsultasi. Pilih Kantor Hukum Mitra
                  untuk memulai sesi pertama Anda.
                </div>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#0B2545]">
                          {s.lawyerName}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {s.lawyerFirm} · {s.ticketNumber}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          s.status === "active"
                            ? "bg-[#ECFDF5] text-[#047857]"
                            : "bg-[#E2E8F0] text-[#475569]"
                        }`}
                      >
                        {s.status === "active" ? "Aktif" : "Selesai"}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-[#334155]">
                      {s.caseTopic}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[11px] text-[#64748B]">
                        {s.messages.length} pesan
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowHistoryDrawer(false);
                          void handleOpenSessionLive(s, "client");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                      >
                        Buka Ruang Sesi
                        <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
