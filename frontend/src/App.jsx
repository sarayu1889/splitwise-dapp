import React, { useState, useEffect } from "react";
import { Container, Row, Col, Button, Form, Card } from "react-bootstrap";
import { ethers } from "ethers";
import SplitwiseABI from "./abis/Splitwise.json";
import RewardABI from "./abis/RewardToken.json";

const SPLITWISE_ADDRESS = "0xc4ed7e1c869bc6c9aa8080ff5ae3b700b55f90ce";

const REWARD_ADDRESS = "0xbb4022113ca3721642ff81860513c66f5b7d9701";

function App() {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [account, setAccount] = useState(null);

  const [splitwise, setSplitwise] = useState(null);
  const [reward, setReward] = useState(null);

  const [groupMembersInput, setGroupMembersInput] = useState("");
  const [groupIdInput, setGroupIdInput] = useState("");

  const [addExpenseData, setAddExpenseData] = useState({
    amount: "",
    splitAmong: "",
  });

  const [balances, setBalances] = useState([]);
  const [rewardBalance, setRewardBalance] = useState("0");

  // Load contract when provider + signer available
  useEffect(() => {
    if (provider && signer) {
      const sw = new ethers.Contract(SPLITWISE_ADDRESS, SplitwiseABI, signer);
      const rt = new ethers.Contract(REWARD_ADDRESS, RewardABI, signer);
      setSplitwise(sw);
      setReward(rt);
    }
  }, [provider, signer]);

  async function connectWallet() {
    if (!window.ethereum) return alert("Install MetaMask first.");
    const prov = new ethers.providers.Web3Provider(window.ethereum);
    await prov.send("eth_requestAccounts", []);
    const s = prov.getSigner();
    const addr = await s.getAddress();

    setProvider(prov);
    setSigner(s);
    setAccount(addr);

    alert("Wallet connected: " + addr);
  }

async function createGroup() {
  if (!splitwise) return alert("Contract not loaded yet.");

  const members = groupMembersInput
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  if (members.length === 0) return alert("Enter at least one member address.");

  try {
    // 1️⃣ Simulate the transaction to get the groupId that will be created
    const gidBN = await splitwise.callStatic.createGroup(members);
    const groupId = gidBN.toString();

    // 2️⃣ Send the real transaction
    const tx = await splitwise.createGroup(members);
    await tx.wait();

    // 3️⃣ Use the simulated groupId
    alert(`Group created! ID = ${groupId} | Tx: ${tx.hash}`);
    setGroupIdInput(groupId);
  } catch (err) {
    console.error(err);
    alert("Error: " + (err.message || err));
  }
}





  async function addExpense() {
  if (!splitwise) return alert("Contract not loaded.");

  const gid = Number(groupIdInput);
  if (isNaN(gid)) return alert("Invalid group ID");

  const amountETH = addExpenseData.amount;
  const amountWei = ethers.utils.parseEther(amountETH);

  let splitAmong = addExpenseData.splitAmong
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  // 🔥 Ensure payer (current account) is included
  if (!splitAmong.includes(account)) {
    splitAmong.unshift(account);
  }

  // 🔍 Debug logs to verify execution
  console.log("---------- ADD EXPENSE DEBUG -----------");
  console.log("gid:", gid);
  console.log("account (payer):", account);
  console.log("amountETH:", amountETH);
  console.log("amountWei:", amountWei.toString());
  console.log("splitAmong:", splitAmong);
  console.log("----------------------------------------");

  try {
    const tx = await splitwise.addExpense(
      gid,
      account,
      amountWei,    // correct type
      splitAmong
    );

    console.log("TX OBJECT:", tx);
    await tx.wait();
    alert("Expense successfully added! Tx: " + tx.hash);
  } catch (err) {
    console.error("ERROR ADDING EXPENSE:", err);
    alert("Error: " + err.message);
  }
}



  async function fetchBalances() {
    if (!splitwise) return alert("Contract not loaded.");

    const gid = Number(groupIdInput);
    if (isNaN(gid)) return alert("Invalid group ID");

    const members = groupMembersInput
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);

    const res = [];

    for (let m of members) {
      const bal = await splitwise.getBalance(gid, m);
      res.push({ address: m, balance: bal.toString() });
    }

    setBalances(res);
  }

  async function getRewardBalance() {
    if (!reward) return;

    const bal = await reward.balanceOf(account);
    setRewardBalance(ethers.utils.formatEther(bal));
  }

  async function settle(creditor, amountEth) {
    if (!splitwise) return;

    const gid = Number(groupIdInput);
    const amountWei = ethers.utils.parseEther(amountEth);

    try {
      const tx = await splitwise.settle(gid, creditor, {
        value: amountWei,
      });
      await tx.wait();

      alert("Settlement complete: " + tx.hash);
    } catch (err) {
      console.error(err);
      alert("Error: " + err.message);
    }
  }

  return (
    <Container className="py-4">
      <Row className="mb-4">
        <Col>
          <h2>Splitwise DApp — Sepolia</h2>
          <p>
            <strong>Account:</strong> {account || "Not connected"}
          </p>
          <Button onClick={connectWallet}>Connect MetaMask</Button>
        </Col>
      </Row>

      {/* Create Group */}
      <Row className="mb-4">
        <Col md={6}>
          <Card className="p-3">
            <h5>Create Group</h5>
            <Form.Group className="mb-2">
              <Form.Label>Members (comma separated)</Form.Label>
              <Form.Control
                value={groupMembersInput}
                onChange={(e) => setGroupMembersInput(e.target.value)}
              />
            </Form.Group>
            <Button onClick={createGroup}>Create Group</Button>
          </Card>
        </Col>

        {/* Add Expense */}
        <Col md={6}>
          <Card className="p-3">
            <h5>Add Expense</h5>
            <Form.Group className="mb-2">
              <Form.Label>Group ID</Form.Label>
              <Form.Control
                value={groupIdInput}
                onChange={(e) => setGroupIdInput(e.target.value)}
                placeholder="0"
              />
            </Form.Group>

            <Form.Group className="mb-2">
              <Form.Label>Amount (ETH)</Form.Label>
              <Form.Control
                value={addExpenseData.amount}
                onChange={(e) =>
                  setAddExpenseData({
                    ...addExpenseData,
                    amount: e.target.value,
                  })
                }
              />
            </Form.Group>

            <Form.Group className="mb-2">
              <Form.Label>Split Among</Form.Label>
              <Form.Control
                value={addExpenseData.splitAmong}
                onChange={(e) =>
                  setAddExpenseData({
                    ...addExpenseData,
                    splitAmong: e.target.value,
                  })
                }
                placeholder="0x..., 0x..."
              />
            </Form.Group>

            <Button onClick={addExpense}>Add Expense</Button>
          </Card>
        </Col>
      </Row>

      {/* Balances & Settlement */}
      <Row className="mb-4">
        <Col md={6}>
          <Card className="p-3">
            <h5>View Balances</h5>
            <Button onClick={fetchBalances} className="mb-3">
              Fetch Balances
            </Button>

            {balances.map((b) => (
              <p key={b.address}>
                <strong>{b.address}</strong>: {b.balance}
              </p>
            ))}
          </Card>
        </Col>

        <Col md={6}>
          <Card className="p-3">
            <h5>Settle Balance</h5>
            <Form.Group className="mb-2">
              <Form.Label>Creditor Address</Form.Label>
              <Form.Control id="creditor" placeholder="0x..." />
            </Form.Group>

            <Form.Group className="mb-2">
              <Form.Label>Amount (ETH)</Form.Label>
              <Form.Control id="settleAmount" placeholder="0.01" />
            </Form.Group>

           <Button
  onClick={() => {
    const creditor = document
      .getElementById("creditor")
      .value
      .trim();                // 👈 important
    const amount = document
      .getElementById("settleAmount")
      .value
      .trim();
    settle(creditor, amount);
  }}
>
  Settle
</Button>


            <hr />

            <h6>Your Reward Tokens</h6>
            <p>
              {rewardBalance} SWRD{" "}
              <Button size="sm" onClick={getRewardBalance}>
                Refresh
              </Button>
            </p>
          </Card>
        </Col>
      </Row>

      <Row>
        <Col>
          <p className="text-muted">
            Splitwise Contract: {SPLITWISE_ADDRESS}
            <br />
            Reward Token: {REWARD_ADDRESS}
          </p>
        </Col>
      </Row>
    </Container>
  );
}

export default App;
