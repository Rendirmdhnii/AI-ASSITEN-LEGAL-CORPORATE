"use client";

import React, { useState } from "react";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { LawyerMarketplace } from "@/components/LawyerMarketplace";

export default function KonsultasiPage() {
  const [roomActive, setRoomActive] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7FB]">
      {!roomActive && <PortalHeader />}
      <main className="flex-1">
        <LawyerMarketplace onRoomActiveChange={setRoomActive} />
      </main>
      {!roomActive && <PortalFooter />}
    </div>
  );
}
