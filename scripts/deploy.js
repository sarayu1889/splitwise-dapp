const hre = require("hardhat");

async function main() {

  const RewardToken = await hre.ethers.getContractFactory("RewardToken");
  const reward = await RewardToken.deploy();
  await reward.waitForDeployment();
  console.log("RewardToken deployed at:", await reward.getAddress());

  const Splitwise = await hre.ethers.getContractFactory("Splitwise");
  const splitwise = await Splitwise.deploy(await reward.getAddress());
  await splitwise.waitForDeployment();
  console.log("Splitwise deployed at:", await splitwise.getAddress());
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
