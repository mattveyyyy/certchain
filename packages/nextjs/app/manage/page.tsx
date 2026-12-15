"use client";

import type { NextPage } from "next";
import { ManageCard } from "~~/components/certchain/ManageCard";
import { WalletNotice } from "~~/components/certchain/WalletNotice";

const ManagePage: NextPage = () => {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
      <div>
        <p className="m-0 text-sm font-semibold tracking-wide text-primary">CertChain</p>
        <h1 className="m-0 text-3xl font-semibold">Управление сертификатами</h1>
        <p className="mb-0 mt-2 text-sm text-base-content/70">
          Регистрация и отзыв доступны только владельцу контракта. Перед записью проверьте хеш PDF.
        </p>
      </div>
      <WalletNotice />
      <ManageCard />
    </div>
  );
};

export default ManagePage;
