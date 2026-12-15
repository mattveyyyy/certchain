"use client";

import { useState } from "react";
import { Address } from "@scaffold-ui/components";
import { PdfField } from "~~/components/certchain/PdfField";
import { StatusBanner } from "~~/components/certchain/StatusBanner";
import { useDeployedContractInfo, useScaffoldReadContract, useTargetNetwork } from "~~/hooks/scaffold-eth";
import { ZERO_HASH, idTooLong, readVerification, resultCopy } from "~~/utils/certchain/results";

export const VerifyCard = () => {
  const [certificateId, setCertificateId] = useState("");
  const { targetNetwork } = useTargetNetwork();
  const { data: contract, isLoading: checking } = useDeployedContractInfo({ contractName: "CertChain" });
  const tooLong = idTooLong(certificateId);
  const [fileHash, setFileHash] = useState<`0x${string}` | "">("");

  const [queryArgs, setQueryArgs] = useState<readonly [string, `0x${string}`] | undefined>(undefined);

  const { data, isFetching, isError, refetch } = useScaffoldReadContract({
    contractName: "CertChain",
    functionName: "verifyCertificate",
    args: queryArgs ?? [certificateId.trim(), fileHash || ZERO_HASH],
    query: {
      enabled: queryArgs !== undefined,
    },
  });

  const onVerify = async () => {
    const id = certificateId.trim();
    if (!id || !fileHash) return;
    const next = [id, fileHash] as const;
    if (queryArgs && queryArgs[0] === next[0] && queryArgs[1] === next[1]) {
      await refetch();
      return;
    }
    setQueryArgs(next);
  };

  const record = data ? readVerification(data) : undefined;
  const copy = record ? resultCopy[record.result] : undefined;
  const canVerify = Boolean(contract) && !tooLong && certificateId.trim().length > 0 && fileHash !== "" && !isFetching;

  return (
    <section className="card border border-base-300 bg-base-100 shadow-sm">
      <div className="card-body gap-4">
        <h2 className="card-title text-xl">Проверить документ</h2>
        <label className="form-control w-full gap-1">
          <span className="text-sm font-medium">Идентификатор сертификата</span>
          <input
            className="input input-bordered w-full"
            value={certificateId}
            placeholder="Например, CERT-2026-001"
            onChange={event => {
              setCertificateId(event.target.value);
              setQueryArgs(undefined);
            }}
          />
        </label>
        {tooLong && (
          <p role="alert" className="m-0 text-sm text-error">
            Допустимо до 64 байт в UTF-8. Одна русская буква занимает два байта.
          </p>
        )}
        <PdfField
          onHash={hash => {
            setFileHash(hash);
            setQueryArgs(undefined);
          }}
        />
        {fileHash ? (
          <div>
            <p className="m-0 text-sm font-medium">SHA-256</p>
            <p className="m-0 mt-1 break-all font-mono text-xs">{fileHash}</p>
          </div>
        ) : null}
        <button className="btn btn-primary" type="button" disabled={!canVerify} onClick={() => void onVerify()}>
          {isFetching ? "Проверка…" : "Проверить"}
        </button>
        {!checking && !contract && (
          <StatusBanner
            tone="error"
            title="Реестр недоступен"
            detail="Запустите локальную сеть, разверните контракт и обновите страницу."
          />
        )}
        {isFetching ? (
          <StatusBanner tone="info" title="Запрос к контракту" detail="Читаем запись из локальной сети." />
        ) : null}
        {!isFetching && queryArgs && isError ? (
          <StatusBanner
            tone="error"
            title="Не удалось прочитать контракт"
            detail="Убедитесь, что запущены локальная сеть и deploy."
          />
        ) : null}
        {!isFetching && !isError && queryArgs && copy ? (
          <StatusBanner tone={copy.tone} title={copy.title} detail={copy.detail} />
        ) : null}
        {!isFetching && !isError && queryArgs && record?.exists ? (
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-base-content/60">Создатель</dt>
              <dd className="m-0">
                <Address address={record.issuer} onlyEnsOrAddress chain={targetNetwork} />
              </dd>
            </div>
            <div>
              <dt className="text-base-content/60">Время регистрации</dt>
              <dd className="m-0">{new Date(Number(record.registeredAt) * 1000).toLocaleString("ru-RU")}</dd>
            </div>
          </dl>
        ) : null}
      </div>
    </section>
  );
};
