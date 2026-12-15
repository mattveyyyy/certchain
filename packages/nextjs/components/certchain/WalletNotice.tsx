"use client";

import { useEffect, useState } from "react";
import { useAccount } from "wagmi";

export const WalletNotice = () => {
  const { isConnected } = useAccount();
  const [hasWallet, setHasWallet] = useState(true);

  useEffect(() => {
    setHasWallet("ethereum" in window);
  }, []);

  if (hasWallet || isConnected) return null;

  return (
    <div role="status" className="alert alert-warning shadow-sm">
      <span>Для записи подключите кошелёк владельца, например MetaMask.</span>
    </div>
  );
};
