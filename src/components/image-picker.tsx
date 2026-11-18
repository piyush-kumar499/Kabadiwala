"use client";

import { useRef, useState } from "react";

/**
 * Reads a photo, downscales it in the browser and hands back a compact
 * data URL so listings stay light inside the Turso database.
 */
export function ImagePicker({ name = "image" }: { name?: string }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await compress(file, 900, 0.72);
      setPreview(dataUrl);
    } catch {
      setError("Could not read that image. Try another one.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <span className="label">
        Photo of the scrap <span className="font-normal text-stone-400">(optional, helps you get better bids)</span>
      </span>
      <input type="hidden" name={name} value={preview ?? ""} />

      {preview ? (
        <div className="relative overflow-hidden rounded-xl border border-stone-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Scrap preview" className="h-44 w-full object-cover" />
          <button
            type="button"
            onClick={() => {
              setPreview(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="absolute right-2 top-2 rounded-lg bg-stone-900/70 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur hover:bg-stone-900"
          >
            Remove
          </button>
        </div>
      ) : (
        <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-stone-300 bg-white text-center transition hover:border-brand-400 hover:bg-brand-50/40">
          <span className="text-2xl">{busy ? "⏳" : "📷"}</span>
          <span className="text-sm font-medium text-stone-700">
            {busy ? "Compressing…" : "Upload a photo"}
          </span>
          <span className="text-xs text-stone-500">JPG or PNG, compressed automatically</span>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
        </label>
      )}
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function compress(file: File, maxSize: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode failed"));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("no canvas"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
