// SPDX-License-Identifier: MIT
pragma solidity >=0.8.0 <0.9.0;

contract CertChain {
    struct Certificate {
        bytes32 documentHash;
        address issuer;
        uint256 registeredAt;
        bool revoked;
        bool exists;
    }

    address private immutable _owner;
    mapping(string => Certificate) private certificates;

    event CertificateRegistered(string certificateId, bytes32 documentHash, address indexed issuer, uint256 registeredAt);
    event CertificateRevoked(string certificateId, address indexed issuer);

    modifier onlyOwner() {
        require(msg.sender == _owner, "Not the owner");
        _;
    }

    constructor(address owner_) {
        require(owner_ != address(0), "Empty owner");
        _owner = owner_;
    }

    function owner() external view returns (address) {
        return _owner;
    }

    function registerCertificate(string calldata certificateId, bytes32 documentHash) external onlyOwner {
        require(bytes(certificateId).length > 0, "Empty id");
        require(bytes(certificateId).length <= 64, "Id too long");
        require(documentHash != bytes32(0), "Empty hash");
        require(!certificates[certificateId].exists, "Already registered");

        certificates[certificateId] = Certificate({
            documentHash: documentHash,
            issuer: msg.sender,
            registeredAt: block.timestamp,
            revoked: false,
            exists: true
        });

        emit CertificateRegistered(certificateId, documentHash, msg.sender, block.timestamp);
    }

    function revokeCertificate(string calldata certificateId) external onlyOwner {
        Certificate storage certificate = certificates[certificateId];
        require(certificate.exists, "Certificate not found");
        require(!certificate.revoked, "Already revoked");

        certificate.revoked = true;
        emit CertificateRevoked(certificateId, msg.sender);
    }

    function verifyCertificate(
        string calldata certificateId,
        bytes32 documentHash
    )
        external
        view
        returns (bytes32 storedHash, address issuer, uint256 registeredAt, bool revoked, bool exists, uint8 result)
    {
        Certificate storage certificate = certificates[certificateId];
        storedHash = certificate.documentHash;
        issuer = certificate.issuer;
        registeredAt = certificate.registeredAt;
        revoked = certificate.revoked;
        exists = certificate.exists;

        if (!certificate.exists) {
            result = 0;
        } else if (certificate.revoked) {
            result = 3;
        } else if (certificate.documentHash != documentHash) {
            result = 2;
        } else {
            result = 1;
        }
    }
}
