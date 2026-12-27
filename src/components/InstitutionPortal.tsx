"use client";

import React from "react";
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  HeartHandshake,
  Landmark,
  Mic,
  Scale,
} from "lucide-react";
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
};

export function InstitutionPortal({
  currentInstitution,
  onSelectInstitution,
  onVoiceCommand,
  onCancelSwitch,
}: InstitutionPortalProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8F8F7] text-[#18181B]">
      {/* Minimal Header */}
      <header className="border-b border-[#E5E5E3] bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#111827] text-white">
              <Scale className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-[#18181B]">
                LexaNusa
              </p>
              <p className="text-[11px] text-[#71717A]">
                Alur Kerja Hukum Indonesia
              </p>
            </div>
          </div>

          {onCancelSwitch && currentInstitution && (
            <button
              type="button"
              onClick={onCancelSwitch}
              className="rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B] transition hover:border-[#111827] hover:text-[#18181B]"
            >
              Kembali ke Ruang Kerja
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 py-10 sm:px-8 sm:py-14">
        <div className="mx-auto max-w-5xl space-y-8">
          {/* Hero Heading */}
          <div className="max-w-2xl space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-[#18181B] sm:text-3xl">
              LexaNusa — Pilih Ruang Kerja Instansi Anda
            </h1>
            <p className="text-sm leading-relaxed text-[#52525B]">
              Alur kerja hukum dari berkas masuk sampai laporan selesai. Pilih
              instansi agar menu dan berkas otomatis menyesuaikan.
            </p>
          </div>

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
                      isCurrent ? "border-[#111827] ring-1 ring-[#111827]" : ""
                    }
                  >
                    <button
                      type="button"
                      onClick={() => onSelectInstitution(profile.id)}
                      className="group flex h-full w-full flex-col justify-between p-5 text-left"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E5E3] bg-[#F7F6F3] text-[#111827] transition group-hover:bg-[#111827] group-hover:text-white">
                            <Icon className="h-4 w-4" strokeWidth={1.75} />
                          </div>
                          <span className="rounded-md border border-[#E5E5E3] bg-[#F7F6F3] px-2 py-0.5 text-[11px] font-medium text-[#52525B]">
                            {modules.length} Modul
                          </span>
                        </div>

                        <h2 className="mt-4 text-base font-semibold text-[#18181B]">
                          {profile.label}
                        </h2>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                          {profile.description}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[#E5E5E3] pt-3">
                        <span className="text-xs font-medium text-[#111827]">
                          {isCurrent ? "Ruang Kerja Aktif" : "Masuk Ruang Kerja"}
                        </span>
                        <ArrowRight
                          className="h-4 w-4 text-[#71717A] transition group-hover:translate-x-1 group-hover:text-[#111827]"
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
