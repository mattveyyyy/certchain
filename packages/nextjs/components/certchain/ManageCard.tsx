"use client";

import { useState } from "react";
import { Address } from "@scaffold-ui/components";
import { useAccount } from "wagmi";
import { PdfField } from "~~/components/certchain/PdfField";
import { StatusBanner } from "~~/components/certchain/StatusBanner";
import {
  useDeployedContractInfo,
  useScaffoldReadContract,
  useScaffoldWriteContract,
  useTargetNetwork,
} from "~~/hooks/scaffold-eth";
import {
  ZERO_HASH,
  explainContractError,
  idTooLong,
  readVerification,
  resultCopy,
  shortHash,
} from "~~/utils/certchain/results";

type TxState = {
  phase: "idle" | "awaiting" | "success" | "error";
  hash: string;
  message: string;
};

const idleTx: TxState = { phase: "idle", hash: "", message: "" };

export const ManageCard = () => {
  const { address, isConnected, chain } = useAccount();
  const { data: contractOwner, isError: ownerError } = useScaffoldReadContract({
    contractName: "CertChain",
    functionName: "owner",
  });
  const { writeContractAsync, isMining } = useScaffoldWriteContract({
    contractName: "CertChain",
  });

  const [certificateId, setCertificateId] = useState("");
  const { targetNetwork } = useTargetNetwork();
  const { data: contract, isLoading: checking } = useDeployedContractInfo({ contractName: "CertChain" });
  const tooLong = idTooLong(certificateId);
  const [fileHash, setFileHash] = useState<`0x${string}` | "">("");

  const [registerTx, setRegisterTx] = useState<TxState>(idleTx);
  const [revokeId, setRevokeId] = useState("");
  const [revokeTx, setRevokeTx] = useState<TxState>(idleTx);

  const ownerAddress = typeof contractOwner === "string" ? contractOwner : "";
  const wrongNetwork = isConnected && chain?.id !== targetNetwork.id;
  const isOwner = Boolean(
    !wrongNetwork &&
    !ownerError &&
    contract &&
    address &&
    ownerAddress &&
    address.toLowerCase() === ownerAddress.toLowerCase(),
  );
  const revokeLookupId = revokeId.trim();

  const {
    data: revokeRecord,
    isError: lookupError,
    isFetching: searching,
    refetch: refreshRecord,
  } = useScaffoldReadContract({
    contractName: "CertChain",
    functionName: "verifyCertificate",
    args: [revokeLookupId, ZERO_HASH],
    query: {
      enabled: revokeLookupId.length > 0 && !idTooLong(revokeLookupId),
    },
  });

  const send = async (action: "register" | "revoke") => {
    const setTx = action === "register" ? setRegisterTx : setRevokeTx;
    if (!isConnected) {
      setTx({ phase: "error", hash: "", message: "Сначала подключите кошелёк." });
      return;
    }
    if (!isOwner) {
      setTx({ phase: "error", hash: "", message: "Подключённый адрес не является владельцем контракта." });
      return;
    }
    setTx({ phase: "awaiting", hash: "", message: "" });
    try {
      const hash =
        action === "register"
          ? await writeContractAsync({
              functionName: "registerCertificate",
              args: [certificateId.trim(), fileHash || ZERO_HASH],
            })
          : await writeContractAsync({
              functionName: "revokeCertificate",
              args: [revokeLookupId],
            });
      if (!hash) {
        setTx({ phase: "error", hash: "", message: "Транзакция не отправлена. Проверьте сеть Hardhat." });
        return;
      }
      setTx({ phase: "success", hash, message: "" });
      if (revokeLookupId && !idTooLong(revokeLookupId)) void refreshRecord();
    } catch (error) {
      setTx({ phase: "error", hash: "", message: explainContractError(error) });
    }
  };

  const revokeInfo = revokeRecord ? readVerification(revokeRecord) : undefined;
  const pending = isMining || registerTx.phase === "awaiting" || revokeTx.phase === "awaiting";
  const canRegister = isOwner && !pending && !tooLong && certificateId.trim().length > 0 && fileHash !== "";
  const canRevoke =
    isOwner &&
    !pending &&
    !searching &&
    !lookupError &&
    !idTooLong(revokeLookupId) &&
    revokeLookupId.length > 0 &&
    revokeInfo?.exists &&
    !revokeInfo.revoked;

  return (
    <div className="flex flex-col gap-6">
      <section className="card border border-base-300 bg-base-100 shadow-sm">
        <div className="card-body gap-3">
          <h2 className="card-title text-xl">Доступ</h2>
          <p className="m-0 text-sm">
            Сеть: <span className="font-medium">{chain?.name ?? "не подключена"}</span>
          </p>
          <div className="flex flex-wrap gap-2 text-sm">
            Ваш адрес:{" "}
            {address ? <Address address={address} chain={targetNetwork} onlyEnsOrAddress /> : "кошелёк не подключён"}
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            Владелец контракта:{" "}
            {ownerAddress ? (
              <Address address={ownerAddress} chain={targetNetwork} onlyEnsOrAddress />
            ) : (
              "адрес ещё не прочитан"
            )}
          </div>
          {checking || (contract && !ownerAddress && !ownerError) ? (
            <StatusBanner tone="info" title="Проверяем права доступа…" />
          ) : !contract || ownerError ? (
            <StatusBanner
              tone="error"
              title="Реестр недоступен"
              detail="Запустите локальную сеть, разверните контракт и обновите страницу."
            />
          ) : wrongNetwork ? (
            <StatusBanner tone="warning" title="Переключите кошелёк на сеть Hardhat" />
          ) : isOwner ? (
            <StatusBanner
              tone="success"
              title="Вы владелец контракта"
              detail="Можно регистрировать и отзывать сертификаты."
            />
          ) : (
            <StatusBanner
              tone="warning"
              title="Запись недоступна"
              detail={
                isConnected
                  ? "Подключённый адрес не является владельцем контракта."
                  : "Подключите кошелёк владельца контракта."
              }
            />
          )}
        </div>
      </section>

      <section className="card border border-base-300 bg-base-100 shadow-sm">
        <div className="card-body gap-4">
          <h2 className="card-title text-xl">Регистрация</h2>
          <label className="form-control w-full gap-1">
            <span className="text-sm font-medium">Идентификатор</span>
            <input
              className="input input-bordered w-full"
              value={certificateId}
              disabled={!isOwner || pending}
              placeholder="Уникальный ID сертификата"
              onChange={event => {
                setCertificateId(event.target.value);
                setRegisterTx(idleTx);
              }}
            />
          </label>
          {tooLong && (
            <p role="alert" className="m-0 text-sm text-error">
              Допустимо до 64 байт в UTF-8. Одна русская буква занимает два байта.
            </p>
          )}
          <PdfField
            disabled={!isOwner || pending}
            onHash={hash => {
              setFileHash(hash);
              setRegisterTx(idleTx);
            }}
          />
          {fileHash ? (
            <div>
              <p className="m-0 text-sm font-medium">SHA-256 перед отправкой</p>
              <p className="m-0 mt-1 break-all font-mono text-xs">{fileHash}</p>
            </div>
          ) : null}
          <button
            className="btn btn-primary"
            type="button"
            disabled={!canRegister}
            onClick={() => void send("register")}
          >
            Зарегистрировать
          </button>
          <TxStatus
            tx={registerTx}
            isMining={isMining && registerTx.phase === "awaiting"}
            successTitle="Сертификат зарегистрирован"
          />
        </div>
      </section>

      <section className="card border border-base-300 bg-base-100 shadow-sm">
        <div className="card-body gap-4">
          <h2 className="card-title text-xl">Отзыв</h2>
          <label className="form-control w-full gap-1">
            <span className="text-sm font-medium">Идентификатор</span>
            <input
              className="input input-bordered w-full"
              value={revokeId}
              disabled={!isOwner || pending}
              placeholder="ID существующего сертификата"
              onChange={event => {
                setRevokeId(event.target.value);
                setRevokeTx(idleTx);
              }}
            />
          </label>
          {idTooLong(revokeLookupId) ? (
            <StatusBanner tone="error" title="Идентификатор превышает 64 байта в UTF-8." />
          ) : revokeLookupId && lookupError ? (
            <StatusBanner tone="error" title="Не удалось прочитать запись" />
          ) : revokeLookupId && !revokeInfo ? (
            <StatusBanner tone="info" title="Поиск записи…" />
          ) : revokeLookupId && revokeInfo ? (
            <StatusBanner
              tone={revokeInfo?.exists ? (revokeInfo.revoked ? "error" : "success") : "neutral"}
              title={
                revokeInfo.exists ? (revokeInfo.revoked ? resultCopy[3].title : "Запись активна") : resultCopy[0].title
              }
              detail={
                revokeInfo?.exists ? `Сохранённый хеш: ${revokeInfo.storedHash}` : "Запись с таким ID не найдена."
              }
            />
          ) : null}
          <button
            className="btn btn-outline btn-error"
            type="button"
            disabled={!canRevoke}
            onClick={() => void send("revoke")}
          >
            Отозвать
          </button>
          <TxStatus
            tx={revokeTx}
            isMining={isMining && revokeTx.phase === "awaiting"}
            successTitle="Сертификат отозван"
          />
        </div>
      </section>
    </div>
  );
};

const TxStatus = ({ tx, isMining, successTitle }: { tx: TxState; isMining: boolean; successTitle: string }) => {
  if (isMining) {
    return (
      <StatusBanner
        tone="info"
        title="Транзакция выполняется"
        detail="Подтвердите операцию в кошельке и дождитесь включения в блок."
      />
    );
  }
  if (tx.phase === "awaiting") {
    return <StatusBanner tone="info" title="Ожидание подтверждения" detail="Подтвердите транзакцию в кошельке." />;
  }
  if (tx.phase === "success") {
    return <StatusBanner tone="success" title={successTitle} detail={`Транзакция ${shortHash(tx.hash)}`} />;
  }
  if (tx.phase === "error") {
    return <StatusBanner tone="error" title="Операция не выполнена" detail={tx.message} />;
  }
  return null;
};
