import { getAddress, ZeroAddress } from "ethers";
import { deployScript, artifacts } from "../rocketh/deploy.js";

export default deployScript(
  async env => {
    const { deployer } = env.namedAccounts;

    const owner = getAddress(process.env.CERTCHAIN_OWNER?.trim() || deployer);
    if (owner === ZeroAddress) throw new Error("CERTCHAIN_OWNER must be a non-zero address");

    const certChain = await env.deploy("CertChain", {
      account: deployer,
      artifact: artifacts.CertChain,
      args: [owner as `0x${string}`],
    });

    const contractOwner = await env.read(certChain, { functionName: "owner" });
    console.log("CertChain owner:", contractOwner);
  },
  {
    tags: ["CertChain"],
  },
);
