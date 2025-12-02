// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./RewardToken.sol";

contract Splitwise {

    RewardToken public rewardToken;
    uint256 public constant REWARD_AMOUNT = 1e18; // 1 SWRD per settlement

    constructor(address rewardAddress) {
        rewardToken = RewardToken(rewardAddress);
    }

    struct Group {
        uint256 id;
        address[] members;
        mapping(address => int256) balances; // positive = owed, negative = owes
        bool exists;
    }

    uint256 public nextGroupId;
    mapping(uint256 => Group) private groups;

    event GroupCreated(uint256 groupId, address[] members);
    event ExpenseAdded(uint256 groupId, address payer, uint256 amount);
    event Settled(address from, address to, uint256 amount);
    event NetSettled(uint256 groupId);

    // ---------------- CREATE GROUP ----------------

    function createGroup(address[] calldata members) external returns (uint256) {
        uint256 gid = nextGroupId++;

        Group storage g = groups[gid];
        g.id = gid;
        g.exists = true;

        for (uint256 i = 0; i < members.length; i++) {
            g.members.push(members[i]);
        }

        emit GroupCreated(gid, members);
        return gid;
    }

    // ---------------- ADD EXPENSE ----------------

    function addExpense(
        uint256 groupId,
        address payer,
        uint256 amount,
        address[] calldata splitAmong
    ) external {
        Group storage g = groups[groupId];
        require(g.exists, "Group does not exist");

        uint256 n = splitAmong.length;
        require(n > 0, "No members");

        uint256 share = amount / n;

        for (uint256 i = 0; i < n; i++) {
            address user = splitAmong[i];

            if (user == payer) {
                g.balances[user] += int256(amount - share);
            } else {
                g.balances[user] -= int256(share);
            }
        }

        emit ExpenseAdded(groupId, payer, amount);
    }

    // ---------------- VIEW BALANCE ----------------

    function getBalance(uint256 groupId, address user) external view returns (int256) {
        Group storage g = groups[groupId];
        require(g.exists, "Group does not exist");
        return g.balances[user];
    }

    // ---------------- SIMPLE SETTLEMENT ----------------
function settle(uint256 groupId, address payable creditor) external payable {
    Group storage g = groups[groupId];
    require(g.exists, "Group does not exist");
    require(msg.value > 0, "Send ETH");

    // Update internal balances
    g.balances[msg.sender] += int256(msg.value);
    g.balances[creditor] -= int256(msg.value);

    // For demo: we are NOT actually transferring ETH or minting rewards
    // This makes sure the function never reverts due to external calls.

    emit Settled(msg.sender, creditor, msg.value);
}


    // ---------------- MULTI-PARTY NET SETTLEMENT ----------------

    function settleNet(uint256 groupId) external payable {
        Group storage g = groups[groupId];
        require(g.exists, "Group does not exist");

        address payer = msg.sender;
        int256 payerBalance = g.balances[payer];
        require(payerBalance < 0, "You don't owe anything");

        uint256 amountToPay = uint256(-payerBalance);
        require(msg.value == amountToPay, "Incorrect ETH");

        for (uint256 i = 0; i < g.members.length; i++) {
            address member = g.members[i];
            int256 bal = g.balances[member];

            if (bal > 0) {
                uint256 payAmount = uint256(bal);

                if (payAmount > 0) {
                    (bool sent,) = payable(member).call{value: payAmount}("");
                    require(sent, "Transfer failed");

                    g.balances[member] = 0;
                }
            }
        }

        g.balances[payer] = 0;

       // rewardToken.mintReward(payer, REWARD_AMOUNT * 2);

        emit NetSettled(groupId);
    }
}
