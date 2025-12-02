const ethers = require("ethers");
require("dotenv").config();

async function main() {
  const pk = process.env.DEPLOYER_PRIVATE_KEY;
  if (!pk || pk.length < 5) {
    console.error("DEPLOYER_PRIVATE_KEY missing or invalid in .env");
    process.exit(1);
  }
  const priv = pk.startsWith("0x") ? pk : "0x" + pk;
  const wallet = new ethers.Wallet(priv);

  const alchemyKey = process.env.ALCHEMY_API_KEY;
  if (!alchemyKey || alchemyKey.length < 5) {
    console.error("ALCHEMY_API_KEY missing or invalid in .env");
    process.exit(1);
  }

  const uri = "https://eth-sepolia.g.alchemy.com/v2/" + alchemyKey;

  // Support ethers v6 and v5
  let provider;
  if (ethers.JsonRpcProvider) {
    // ethers v6
    provider = new ethers.JsonRpcProvider(uri);
  } else if (ethers.providers && ethers.providers.JsonRpcProvider) {
    // ethers v5
    provider = new ethers.providers.JsonRpcProvider(uri);
  } else {
    throw new Error("Unsupported ethers version. Please install ethers.");
  }

  const balance = await provider.getBalance(wallet.address);

  // formatEther for v5 vs v6
  let formatted;
  if (ethers.utils && ethers.utils.formatEther) {
    formatted = ethers.utils.formatEther(balance);
  } else if (ethers.formatEther) {
    formatted = ethers.formatEther(balance);
  } else {
    formatted = balance.toString();
  }

  console.log("Address:", wallet.address);
  console.log("Balance (wei):", balance.toString());
  console.log("Balance (ETH):", formatted);
}

main().catch((err) => {
  console.error("Script error:", err.message || err);
  process.exit(1);
});
