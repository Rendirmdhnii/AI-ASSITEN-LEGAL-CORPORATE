"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  History,
  Lock,
  MapPin,
  MessageSquare,
  Scale,
  Search,
  ShieldCheck,
  Star,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import {
  CONSULTATION_CATEGORIES,
  PARTNER_LAWYERS,
  formatRupiahIdr,
  type PartnerLawyer,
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
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [sortMode, setSortMode] = useState<SortMode>("rekomendasi");

  const [lawyers, setLawyers] = useState<PartnerLawyer[]>(PARTNER_LAWYERS);
  const [sessions, setSessions] = useState<ConsultationSession[]>([]);
  const [wallet, setWallet] = useState<CorporateWalletState>(
    getDefaultCorporateWallet
  );

  // Active modals & room
  const [checkoutTarget, setCheckoutTarget] = useState<{
    lawyer: PartnerLawyer;
    initialStep: 1 | 2;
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

    void ConsultationStore.fetchLawyersLive().then((list) => setLawyers(list));
    void ConsultationStore.fetchWalletLive().then((w) => setWallet(w));
    void ConsultationStore.fetchSessionsLive().then((list) =>
      setSessions(list)
    );

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const sessionIdParam = params.get("session")?.trim();
      const ticketParam = params.get("ticket")?.trim();
      const roleParam = params.get("role")?.trim();

      if (sessionIdParam || ticketParam) {
        setJoiningDeepLink(true);
        const resolvedRole: "client" | "lawyer" =
          roleParam === "lawyer" ? "lawyer" : "client";
        setActiveRoleView(resolvedRole);

        void ConsultationStore.fetchSessionByIdOrTicket({
          id: sessionIdParam || undefined,
          ticket: ticketParam || undefined,
        })
          .then((found) => {
            if (found) {
              setActiveSession(found);
            } else {
              setJoinTicketError(
                "Sesi konsultasi dari tautan tidak ditemukan atau sudah berakhir."
              );
            }
          })
          .finally(() => setJoiningDeepLink(false));
      }
    }
  }, []);

  const handleOpenSessionLive = async (
    s: ConsultationSession,
    role: "client" | "lawyer" = "client"
  ) => {
    setActiveRoleView(role);
    const fresh = await ConsultationStore.fetchSessionByIdOrTicket({ id: s.id });
    setActiveSession(fresh ?? s);
  };

  const handleJoinByTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinTicketInput.trim();
    if (!code) return;
    setJoinTicketError(null);
    const found = await ConsultationStore.fetchSessionByIdOrTicket({
      ticket: code,
    });
    if (!found) {
      setJoinTicketError(
        `Kode sesi "${code}" tidak ditemukan. Periksa kembali kode tiket Anda.`
      );
      return;
    }
    setShowHistoryDrawer(false);
    setJoinTicketInput("");
    setActiveRoleView("lawyer");
    setActiveSession(found);
  };

  useEffect(() => {
    onRoomActiveChange?.(activeSession !== null);
  }, [activeSession, onRoomActiveChange]);

  const filteredLawyers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = lawyers.filter((l) => {
      if (selectedCategory === "Tersedia Sekarang (Online)") {
        if (l.status !== "online") return false;
      } else if (selectedCategory !== "Semua") {
        const matchesCat =
          l.primaryCategory === selectedCategory ||
          l.specialties.some((s) =>
            s.toLowerCase().includes(selectedCategory.split(" ")[0].toLowerCase())
          );
        if (!matchesCat) return false;
      }

      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.province.toLowerCase().includes(q) ||
        l.lawFirm.toLowerCase().includes(q) ||
        l.primaryCategory.toLowerCase().includes(q) ||
        l.specialties.some((s) => s.toLowerCase().includes(q))
      );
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
      // Rekomendasi: online first, then rating
      const statusScore = (s: PartnerLawyer["status"]) =>
        s === "online" ? 2 : s === "sibuk" ? 1 : 0;
      const diff = statusScore(b.status) - statusScore(a.status);
      return diff !== 0 ? diff : b.rating - a.rating;
    });
    return sorted;
  }, [lawyers, searchQuery, selectedCategory, sortMode]);

  const activeLawyer = useMemo(() => {
    if (!activeSession) return null;
    return (
      lawyers.find((l) => l.id === activeSession.lawyerId) ??
      PARTNER_LAWYERS.find((l) => l.id === activeSession.lawyerId) ??
      PARTNER_LAWYERS[0]
    );
  }, [activeSession, lawyers]);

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

  if (activeSession && activeLawyer) {
    return (
      <ConsultationRoom
        session={activeSession}
        lawyer={activeLawyer}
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
                Jaringan Advokat Mitra Terkurasi Seluruh Indonesia
              </div>
              <h1 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Konsultasi Advokat Mitra — Cepat, Transparan, Terhubung Studio
                Berkas
              </h1>
              <p className="text-sm leading-relaxed text-[#CBD5E1]">
                Diskusikan persoalan hukum melalui chat, Pesan Suara, dan
                lampiran dokumen bersama advokat berlisensi. Lihat tarif jelas
                di awal, terima Ringkasan Konsultasi Resmi (PDF/Word), lalu
                lanjutkan penyusunan berkas langsung di ruang kerja LexaNusa.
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
                <Wallet className="h-3.5 w-3.5 text-[#93C5FD]" strokeWidth={1.75} />
                Kuota Korporasi ({remainingQuota} Sesi)
              </button>

              <button
                type="button"
                onClick={() => setShowOnboardingModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#0B2545] transition hover:bg-[#EFF6FF]"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#1D4ED8]" strokeWidth={1.75} />
                Gabung Jadi Mitra Advokat
              </button>
            </div>
          </div>

          {/* 4 Trust Pillars */}
          <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: "Advokat Terverifikasi Mitra",
                desc: "Lisensi organisasi advokat (PERADI/KAI/AAI/IKAPI).",
              },
              {
                icon: CheckCircle2,
                title: "Tarif Transparan di Awal",
                desc: "Tanpa biaya tersembunyi, dilengkapi bukti tagihan PDF.",
              },
              {
                icon: Lock,
                title: "Rahasia Klien–Advokat",
                desc: "Mengacu Pasal 19 UU Advokat & UU PDP No. 27/2022.",
              },
              {
                icon: MessageSquare,
                title: "Chat, Pesan Suara & Bukti",
                desc: "Hasil sesi terhubung langsung ke Studio Berkas.",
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

      {/* FILTER & SEARCH BAR */}
      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
        <div className="rounded-2xl border border-[#DCE4EF] bg-white p-4 shadow-xs">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama advokat, kota (Jakarta, Surabaya, Malang...), kantor hukum, atau bidang keahlian..."
                className="w-full rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-xs text-[#0B2545] outline-none focus:border-[#1D4ED8] focus:bg-white sm:text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-[#475569]">
                Urutkan:
              </label>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="rounded-xl border border-[#DCE4EF] bg-white px-3 py-2 text-xs font-semibold text-[#0B2545] outline-none focus:border-[#1D4ED8]"
              >
                <option value="rekomendasi">Rekomendasi &amp; Tersedia</option>
                <option value="tarif_terendah">Tarif Terendah</option>
                <option value="tarif_tertinggi">Tarif Tertinggi</option>
                <option value="pengalaman">Pengalaman Terlama</option>
                <option value="rating">Rating Tertinggi</option>
              </select>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {CONSULTATION_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#1D4ED8] text-white"
                      : "border border-[#DCE4EF] bg-[#F8FAFC] text-[#475569] hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* RESULTS COUNT */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
          <p>
            Menampilkan{" "}
            <strong className="text-[#0B2545]">{filteredLawyers.length}</strong>{" "}
            Advokat Mitra Terkurasi
          </p>
          {sessions.length > 0 && (
            <button
              type="button"
              onClick={() => void handleOpenSessionLive(sessions[0], "client")}
              className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] hover:underline"
            >
              Lanjutkan Sesi Terakhir ({sessions[0].ticketNumber})
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* LAWYER GRID */}
        {filteredLawyers.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#DCE4EF] bg-white p-10 text-center">
            <p className="text-sm font-bold text-[#0B2545]">
              Tidak ditemukan advokat yang cocok dengan pencarian Anda.
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Coba hapus kata kunci atau pilih kategori &ldquo;Semua&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("Semua");
              }}
              className="mt-4 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              Atur Ulang Filter
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredLawyers.map((lawyer) => {
              const pkg30 = lawyer.pricingPackages[0];
              const pkgDoc = lawyer.pricingPackages[2];
              const statusMeta =
                lawyer.status === "online"
                  ? {
                      dot: "bg-[#047857]",
                      bg: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
                      label: "Tersedia Sekarang",
                    }
                  : lawyer.status === "sibuk"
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

              return (
                <article
                  key={lawyer.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#DCE4EF] bg-white p-5 shadow-xs transition hover:border-[#BFDBFE] hover:shadow-md"
                >
                  <div>
                    {/* Header: Avatar + Identity + Status */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${lawyer.avatarBg} ${lawyer.avatarText}`}
                        >
                          {lawyer.initials}
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${statusMeta.dot}`}
                          />
                        </div>
                        <div>
                          <h2 className="text-sm font-bold text-[#0B2545] sm:text-base">
                            {lawyer.name}
                          </h2>
                          <p className="text-xs font-medium text-[#475569]">
                            {lawyer.lawFirm}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" strokeWidth={1.75} />
                              {lawyer.city}
                            </span>
                            <span>·</span>
                            <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 font-semibold text-[#1D4ED8]">
                              {lawyer.barAssociation}
                            </span>
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#ECFDF5] px-1.5 py-0.5 font-semibold text-[#047857]">
                              <Award className="h-3 w-3" strokeWidth={1.75} />
                              {lawyer.licenseStatus}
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

                    {/* Metrics Row */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-y border-[#F1F5F9] py-2.5 text-xs text-[#475569]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0B2545]">
                        <Star
                          className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]"
                          strokeWidth={1.75}
                        />
                        {lawyer.rating.toFixed(1)}
                        <span className="font-normal text-[#64748B]">
                          ({lawyer.completedSessions} sesi)
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5 text-[#64748B]" strokeWidth={1.75} />
                        {lawyer.experienceYears} tahun praktik
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#64748B]" strokeWidth={1.75} />
                        Respons ~{lawyer.responseSlaMinutes} menit
                      </span>
                    </div>

                    {/* Specialties */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {lawyer.specialties.slice(0, 3).map((sp) => (
                        <span
                          key={sp}
                          className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#334155]"
                        >
                          {sp}
                        </span>
                      ))}
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-[#475569]">
                      {lawyer.bio}
                    </p>
                  </div>

                  {/* Transparent Pricing Strip & CTA */}
                  <div className="mt-4 space-y-3 border-t border-[#F1F5F9] pt-3.5">
                    <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#DCE4EF] bg-[#F8FAFC] p-2.5">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                          Tarif Konsultasi (30 Mnt)
                        </p>
                        <p className="text-sm font-bold text-[#0B2545]">
                          {formatRupiahIdr(pkg30.priceIdr)}
                        </p>
                      </div>
                      <div className="border-l border-[#DCE4EF] pl-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                          Telaah 1 Dokumen
                        </p>
                        <p className="text-sm font-bold text-[#1D4ED8]">
                          {formatRupiahIdr(pkgDoc.priceIdr)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCheckoutTarget({ lawyer, initialStep: 1 })
                        }
                        className="flex-1 rounded-xl border border-[#DCE4EF] bg-white px-3 py-2 text-xs font-semibold text-[#0B2545] transition hover:bg-[#F4F7FB]"
                      >
                        Lihat Profil &amp; Tarif
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCheckoutTarget({ lawyer, initialStep: 2 })
                        }
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1E40AF]"
                      >
                        Mulai Konsultasi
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
            Profil mitra di atas merupakan katalog kurasi layanan Konsultasi
            Advokat Mitra LexaNusa. Seluruh sesi konsultasi tunduk pada kewajiban
            kerahasiaan jabatan (Pasal 19 UU No. 18 Tahun 2003 tentang Advokat),
            Kode Etik Advokat Indonesia (KEAI), prosedur Cek Benturan
            Kepentingan sebelum sesi dimulai, serta pelindungan data pribadi
            berdasarkan UU No. 27 Tahun 2022 &amp; PP No. 33 Tahun 2026.
          </p>
        </div>
      </section>

      {/* CHECKOUT MODAL */}
      {checkoutTarget && (
        <ConsultationCheckoutModal
          lawyer={checkoutTarget.lawyer}
          wallet={wallet}
          initialStep={checkoutTarget.initialStep}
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

      {/* PARTNER ADVOCATE ONBOARDING MODAL */}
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
                  Buka kembali ruang konsultasi aktif atau arsip ringkasan.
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
                  Belum ada riwayat sesi konsultasi. Pilih Advokat Mitra untuk
                  memulai sesi pertama Anda.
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
                          {s.ticketNumber} · {s.packageName}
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
