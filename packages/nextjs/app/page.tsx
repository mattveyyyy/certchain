"use client";

import type { NextPage } from "next";
import { VerifyCard } from "~~/components/certchain/VerifyCard";

const Home: NextPage = () => {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
      <div>
        <p className="m-0 text-sm font-semibold tracking-wide text-primary">CertChain</p>
        <h1 className="m-0 text-3xl font-semibold">Проверка сертификата</h1>
        <p className="mb-0 mt-2 text-sm text-base-content/70">
          Укажите идентификатор и выберите PDF. SHA-256 считается в браузере и сравнивается с записью в контракте. Файл
          в блокчейн не отправляется.
        </p>
      </div>
      <VerifyCard />
    </div>
  );
};

export default Home;
