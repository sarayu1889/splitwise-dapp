// scripts/getAddress.js
const { ethers } = require("hardhat");
require("dotenv").config();

async function main() {
  // read private key from env
  const pk = process.env.DEPLOYER_PRIVATE_KEY;
  if (!pk || pk.length < 10) {
    console.log("DEPLOYER_PRIVATE_KEY is missing in .env");
    return;
  }
  const wallet = new ethers.Wallet(pk.startsWith("0x") ? pk : "0x" + pk);
  console.log("Deployer address:", wallet.address);
}
main();
