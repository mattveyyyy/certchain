import { getAddress } from "viem";

export const RESULT_NOT_FOUND = 0;
export const RESULT_AUTHENTIC = 1;
export const RESULT_HASH_MISMATCH = 2;
export const RESULT_REVOKED = 3;

export const ZERO_HASH = `0x${"0".repeat(64)}` as const;

export type ResultTone = "success" | "warning" | "error" | "neutral";

export const resultCopy: Record<number, { title: string; detail: string; tone: ResultTone }> = {
  [RESULT_NOT_FOUND]: {
    title: "Сертификат не найден",
    detail: "В реестре нет записи с таким идентификатором.",
    tone: "neutral",
  },
  [RESULT_AUTHENTIC]: {
    title: "Сертификат подлинный",
    detail: "Идентификатор найден, хеш документа совпадает, запись не отозвана.",
    tone: "success",
  },
  [RESULT_HASH_MISMATCH]: {
    title: "Хеш документа не совпадает",
    detail: "Запись есть, но выбранный файл отличается от зарегистрированного.",
    tone: "warning",
  },
  [RESULT_REVOKED]: {
    title: "Сертификат отозван",
    detail: "Запись найдена, но владелец контракта отозвал сертификат.",
    tone: "error",
  },
};

const contractErrors: Record<string, string> = {
  "Not the owner": "Эту операцию может выполнить только владелец контракта.",
  "Empty id": "Укажите идентификатор сертификата.",
  "Empty hash": "Хеш документа пустой. Выберите файл ещё раз.",
  "Id too long": "Идентификатор превышает 64 байта в UTF-8.",
  "Already registered": "Сертификат с таким идентификатором уже зарегистрирован.",
  "Certificate not found": "Сертификат с таким идентификатором не найден.",
  "Already revoked": "Сертификат уже отозван.",
};

export function idTooLong(id: string) {
  return new TextEncoder().encode(id.trim()).length > 64;
}

export function explainContractError(error: unknown) {
  const text =
    error instanceof Error
      ? `${error.message} ${"shortMessage" in error ? String(error.shortMessage) : ""}`
      : String(error);
  if (/user rejected|user denied|rejected the request/i.test(text)) {
    return "Подпись транзакции отклонена в кошельке.";
  }
  for (const [reason, message] of Object.entries(contractErrors)) {
    if (text.includes(reason)) return message;
  }
  return "Транзакция не выполнена. Проверьте сеть Hardhat и повторите попытку.";
}

export type VerificationTuple = readonly [string, string, bigint, boolean, boolean, number | bigint];

export function readVerification(data: VerificationTuple) {
  return {
    storedHash: data[0],
    issuer: getAddress(data[1]),
    registeredAt: data[2],
    revoked: data[3],
    exists: data[4],
    result: Number(data[5]),
  };
}

export function shortHash(value: string) {
  if (value.length < 16) return value;
  return `${value.slice(0, 10)}…${value.slice(-8)}`;
}
