import { expect } from "chai";
import { network } from "hardhat";
import type { Abi_CertChain } from "../generated/abis/CertChain.js";
import { loadAndExecuteDeploymentsFromFiles } from "../rocketh/environment.js";

const { provider, networkHelpers, ethers } = await network.create();

const CERTIFICATE_ID = "CERT-2026-001";
const DOCUMENT_HASH = "0x1111111111111111111111111111111111111111111111111111111111111111";
const OTHER_HASH = "0x2222222222222222222222222222222222222222222222222222222222222222";

async function deployFixture() {
  // Fixtures always use the local signer, even when a demo owner is configured.
  const configuredOwner = process.env.CERTCHAIN_OWNER;
  delete process.env.CERTCHAIN_OWNER;
  const env = await loadAndExecuteDeploymentsFromFiles({ provider }).finally(() => {
    if (configuredOwner !== undefined) process.env.CERTCHAIN_OWNER = configuredOwner;
  });
  const { address, abi } = env.get<Abi_CertChain>("CertChain");
  const certChain = await ethers.getContractAt(abi, address);
  const signers = await ethers.getSigners();
  const owner = signers[0];
  const stranger = signers[1];
  const asStranger = await ethers.getContractAt(abi, address, stranger);
  return { certChain, owner, asStranger };
}

describe("CertChain", function () {
  it("registers a certificate", async function () {
    const { certChain } = await networkHelpers.loadFixture(deployFixture);
    await certChain.registerCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    const record = await certChain.verifyCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    expect(record.exists).to.equal(true);
    expect(record.result).to.equal(1n);
  });

  it("stores hash, issuer and registration time", async function () {
    const { certChain, owner } = await networkHelpers.loadFixture(deployFixture);
    await certChain.registerCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    const record = await certChain.verifyCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    expect(record.storedHash).to.equal(DOCUMENT_HASH);
    expect(record.issuer).to.equal(owner.address);
    expect(record.registeredAt).to.be.greaterThan(0n);
    expect(record.revoked).to.equal(false);
  });

  it("emits CertificateRegistered", async function () {
    const { certChain, owner } = await networkHelpers.loadFixture(deployFixture);
    const tx = await certChain.registerCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    const receipt = await tx.wait();
    const block = await ethers.provider.getBlock(receipt!.blockNumber);
    await expect(tx)
      .to.emit(certChain, "CertificateRegistered")
      .withArgs(CERTIFICATE_ID, DOCUMENT_HASH, owner.address, block!.timestamp);
  });

  it("rejects registration from another address", async function () {
    const { asStranger } = await networkHelpers.loadFixture(deployFixture);
    await expect(asStranger.registerCertificate(CERTIFICATE_ID, DOCUMENT_HASH)).to.be.revertedWith("Not the owner");
  });

  it("only lets the owner revoke an existing certificate", async function () {
    const { certChain, owner, asStranger } = await networkHelpers.loadFixture(deployFixture);
    expect(await certChain.owner()).to.equal(owner.address);
    await certChain.registerCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    await expect(asStranger.revokeCertificate(CERTIFICATE_ID)).to.be.revertedWith("Not the owner");
    expect((await certChain.verifyCertificate(CERTIFICATE_ID, DOCUMENT_HASH)).revoked).to.equal(false);
  });

  it("limits the identifier to 64 UTF-8 bytes", async function () {
    const { certChain } = await networkHelpers.loadFixture(deployFixture);
    const id = "Я".repeat(32);
    await certChain.registerCertificate(id, DOCUMENT_HASH);
    expect((await certChain.verifyCertificate(id, DOCUMENT_HASH)).result).to.equal(1n);
    await expect(certChain.registerCertificate(id + "1", DOCUMENT_HASH)).to.be.revertedWith("Id too long");
  });

  it("rejects a duplicate identifier", async function () {
    const { certChain } = await networkHelpers.loadFixture(deployFixture);
    await certChain.registerCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    await expect(certChain.registerCertificate(CERTIFICATE_ID, OTHER_HASH)).to.be.revertedWith("Already registered");
  });

  it("rejects an empty id, a long id and a zero hash", async function () {
    const { certChain } = await networkHelpers.loadFixture(deployFixture);
    await expect(certChain.registerCertificate("", DOCUMENT_HASH)).to.be.revertedWith("Empty id");
    await expect(certChain.registerCertificate("a".repeat(65), DOCUMENT_HASH)).to.be.revertedWith("Id too long");
    await expect(certChain.registerCertificate(CERTIFICATE_ID, ethers.ZeroHash)).to.be.revertedWith("Empty hash");
  });

  it("revokes a certificate and emits CertificateRevoked", async function () {
    const { certChain, owner } = await networkHelpers.loadFixture(deployFixture);
    await certChain.registerCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    const tx = await certChain.revokeCertificate(CERTIFICATE_ID);
    await expect(tx).to.emit(certChain, "CertificateRevoked").withArgs(CERTIFICATE_ID, owner.address);
    const record = await certChain.verifyCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    expect(record.revoked).to.equal(true);
  });

  it("rejects a second revoke and a missing certificate", async function () {
    const { certChain } = await networkHelpers.loadFixture(deployFixture);
    await certChain.registerCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    await certChain.revokeCertificate(CERTIFICATE_ID);
    await expect(certChain.revokeCertificate(CERTIFICATE_ID)).to.be.revertedWith("Already revoked");
    await expect(certChain.revokeCertificate("missing")).to.be.revertedWith("Certificate not found");
    await expect(certChain.registerCertificate(CERTIFICATE_ID, OTHER_HASH)).to.be.revertedWith("Already registered");
  });

  it("returns revoked even when the hash still matches", async function () {
    const { certChain } = await networkHelpers.loadFixture(deployFixture);
    await certChain.registerCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    await certChain.revokeCertificate(CERTIFICATE_ID);
    const record = await certChain.verifyCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    expect(record.result).to.equal(3n);
    expect((await certChain.verifyCertificate(CERTIFICATE_ID, OTHER_HASH)).result).to.equal(3n);
  });

  it("returns a hash mismatch for a different document and not found for an unknown id", async function () {
    const { certChain } = await networkHelpers.loadFixture(deployFixture);
    await certChain.registerCertificate(CERTIFICATE_ID, DOCUMENT_HASH);
    const mismatch = await certChain.verifyCertificate(CERTIFICATE_ID, OTHER_HASH);
    expect(mismatch.result).to.equal(2n);
    const missing = await certChain.verifyCertificate("unknown", DOCUMENT_HASH);
    expect(missing.exists).to.equal(false);
    expect(missing.result).to.equal(0n);
  });
});
