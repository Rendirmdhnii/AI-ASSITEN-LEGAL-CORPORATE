"use client";

import React from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  ClipboardCheck,
  FileSignature,
  HeartHandshake,
  Landmark,
  Mic,
  Scale,
} from "lucide-react";
import { LexaNusaLogo } from "@/components/LexaNusaLogo";
import { VoiceNoteTrigger } from "@/components/VoiceNoteTrigger";
import { StaggerGroup, StaggerItem } from "@/components/motion/RevealSection";
import { TiltCard3D } from "@/components/motion/TiltCard3D";
import {
  INSTITUTION_PROFILES,
  getModulesForInstitution,
} from "@/lib/document-catalog";
import { LEGAL_DISCLAIMER_ID } from "@/lib/legal-prompts";
import type { InstitutionType, VoiceCommandResult } from "@/types/legal";

interface InstitutionPortalProps {
  currentInstitution?: InstitutionType | null;
  onSelectInstitution: (institution: InstitutionType) => void;
  onVoiceCommand: (result: VoiceCommandResult) => void;
  onCancelSwitch?: () => void;
}

const INSTITUTION_ICONS: Record<
  InstitutionType,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  perusahaan: Building2,
  lawfirm: Scale,
  lbh: HeartHandshake,
  audit: ClipboardCheck,
  pemerintahan: Landmark,
  kurator_pkpu: Briefcase,
  notaris_ppat: FileSignature,
};

export function InstitutionPortal({
  currentInstitution,
  onSelectInstitution,
  onVoiceCommand,
  onCancelSwitch,
}: InstitutionPortalProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FB] text-[#0B2545]">
      {/* Minimal Header */}
      <header className="border-b border-[#DCE4EF] bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <LexaNusaLogo variant="light" subtitle="Alur Kerja Hukum Indonesia" />

          {onCancelSwitch && currentInstitution && (
            <button
              type="button"
              onClick={onCancelSwitch}
              className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] transition hover:border-[#1D4ED8]"
            >
              Kembali ke Ruang Kerja
            </button>
          )}
        </div>
      </header>

      {/* Compact Navy Banner */}
      <section className="hero-navy-surface px-4 py-9 sm:px-8">
        <div
          aria-hidden="true"
          className="hero-navy-grid pointer-events-none absolute inset-0"
        />
        <div className="relative z-10 mx-auto max-w-5xl space-y-2">
          <h1 className="font-legal-serif text-2xl font-bold tracking-tight text-white sm:text-3xl">
            LexaNusa — Pilih Ruang Kerja Instansi Anda
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#DBEAFE]">
            Alur kerja hukum dari berkas masuk sampai laporan selesai. Pilih
            instansi agar menu dan berkas otomatis menyesuaikan.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 px-4 py-8 sm:px-8 sm:py-10">
        <div className="mx-auto max-w-5xl space-y-8">
          {/* 5 Crisp Institution Cards with 3D Tilt */}
          <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {INSTITUTION_PROFILES.map((profile) => {
              const Icon = INSTITUTION_ICONS[profile.id];
              const modules = getModulesForInstitution(profile.id);
              const isCurrent = currentInstitution === profile.id;

              return (
                <StaggerItem key={profile.id}>
                  <TiltCard3D
                    maxTilt={4.5}
                    className={
                      isCurrent ? "border-[#1D4ED8] ring-1 ring-[#1D4ED8]" : ""
                    }
                  >
                    <button
                      type="button"
                      onClick={() => onSelectInstitution(profile.id)}
                      className="group flex h-full w-full flex-col justify-between p-5 text-left"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE] transition group-hover:bg-[#1D4ED8] group-hover:text-white">
                            <Icon className="h-4 w-4" strokeWidth={1.75} />
                          </div>
                          <span className="rounded-md border border-[#DCE4EF] bg-[#F4F7FB] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                            {modules.length} Modul
                          </span>
                        </div>

                        <h2 className="mt-4 text-base font-semibold text-[#0B2545] group-hover:text-[#1D4ED8]">
                          {profile.label}
                        </h2>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                          {profile.description}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[#DCE4EF] pt-3">
                        <span className="text-xs font-semibold text-[#1D4ED8]">
                          {isCurrent ? "Ruang Kerja Aktif" : "Masuk Ruang Kerja"}
                        </span>
                        <ArrowRight
                          className="h-4 w-4 text-[#1D4ED8] transition group-hover:translate-x-1"
                          strokeWidth={1.75}
                        />
                      </div>
                    </button>
                  </TiltCard3D>
                </StaggerItem>
              );
            })}
          </StaggerGroup>

          {/* Subtle Compact VN Quick Action Bar */}
          <div className="rounded-xl border border-[#E5E5E3] bg-white p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E3] bg-[#F8F8F7] text-[#111827]">
                  <Mic className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#18181B]">
                    Pesan Suara Cepat (Rekam / Unggah Rekaman)
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#52525B]">
                    Rekam instruksi secara langsung atau unggah berkas rekaman
                    suara tanpa memilih modul terlebih dahulu. LexaNusa akan
                    mendeteksi instansi, menyamarkan data pribadi secara
                    otomatis, dan langsung menyusun draf atau kronologi.
                  </p>
                </div>
              </div>

              <div className="shrink-0">
                <VoiceNoteTrigger
                  institution={currentInstitution ?? "perusahaan"}
                  mode="auto"
                  label="Rekam Suara"
                  onResult={onVoiceCommand}
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Compliance Footer */}
      <footer className="border-t border-[#E5E5E3] bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto max-w-5xl text-[11px] leading-relaxed text-[#71717A]">
          {LEGAL_DISCLAIMER_ID}
        </div>
      </footer>
    </div>
  );
}
