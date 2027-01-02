"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

export function QrBadge({ code }: { code: string }) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    QRCode.toDataURL(code, { width: 96, margin: 1 })
      .then(setDataUrl)
      .catch(() => {});
  }, [code]);

  if (!dataUrl) return null;

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={dataUrl}
      alt={`Handover QR for OTP ${code}`}
      className="h-16 w-16 rounded-lg border border-amber-300 bg-white p-1 shadow-2xs"
    />
  );
}
