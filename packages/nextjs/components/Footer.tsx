import Link from "next/link";
import { hardhat } from "viem/chains";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { SwitchTheme } from "~~/components/SwitchTheme";
import { Faucet } from "~~/components/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth/useTargetNetwork";

/**
 * Site footer
 */
export const Footer = () => {
  const { targetNetwork } = useTargetNetwork();
  const isLocalNetwork = targetNetwork.id === hardhat.id;

  return (
    <div className="mt-auto border-t border-base-300 px-4 py-4">
      <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {isLocalNetwork && (
            <>
              <Faucet />
              <Link href="/blockexplorer" className="btn btn-primary btn-sm font-normal gap-1">
                <MagnifyingGlassIcon className="h-4 w-4" />
                <span>Обозреватель</span>
              </Link>
            </>
          )}
        </div>
        <SwitchTheme />
      </div>
      <div className="mx-auto w-full max-w-3xl">
        <div className="menu menu-horizontal w-full">
          <div className="flex justify-center items-center gap-2 text-sm w-full">
            <p className="m-0 text-center text-base-content/70">
              CertChain сохраняет хеш и сведения о регистрации. PDF остаётся у вас.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
