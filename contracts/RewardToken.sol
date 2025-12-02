 // SPDX-License-Identifier: MIT
 pragma solidity ^0.8.24;

 import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
 import "@openzeppelin/contracts/access/Ownable.sol";

 contract RewardToken is ERC20, Ownable {
     // Pass msg.sender to Ownable's constructor so the deployer becomes the owner
     constructor() ERC20("Splitwise Reward", "SWRD") Ownable(msg.sender) {}

     // onlyOwner can mint rewards (Splitwise contract can be set as owner later)
     function mintReward(address to, uint256 amount) external onlyOwner {
         _mint(to, amount);
     }
 }
