"use client";

import { useRef, useState } from "react";
import { hashFile, isPdfFile } from "~~/utils/certchain/hashFile";

type PdfFieldProps = {
  disabled?: boolean;
  onHash: (hash: `0x${string}` | "") => void;
};

export const PdfField = ({ disabled, onHash }: PdfFieldProps) => {
  const request = useRef(0);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const select = async (file?: File) => {
    // A previous file can finish hashing after the next selection.
    const current = ++request.current;
    onHash("");
    setName(file?.name ?? "");
    setError("");
    setBusy(false);
    if (!file) return;
    if (!isPdfFile(file)) {
      setError("Выберите PDF-файл.");
      return;
    }
    setBusy(true);
    try {
      const hash = await hashFile(file);
      if (current === request.current) onHash(hash);
    } catch {
      if (current === request.current) setError("Не удалось прочитать PDF. Проверьте файл и выберите его заново.");
    } finally {
      if (current === request.current) setBusy(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-sm font-medium">PDF-файл</span>
      <label
        className={`btn btn-outline justify-start font-normal focus-within:outline-2 ${disabled ? "btn-disabled" : ""}`}
      >
        <span className="truncate">{name || "Выбрать PDF"}</span>
        <input
          className="sr-only"
          type="file"
          accept="application/pdf,.pdf"
          disabled={disabled}
          onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void select(file);
          }}
        />
      </label>
      {busy && (
        <p role="status" className="m-0 text-sm">
          Вычисляем SHA-256…
        </p>
      )}
      {error && (
        <p role="alert" className="m-0 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
};
