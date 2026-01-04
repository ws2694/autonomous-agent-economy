# 🌍 Autonomous Agent Economy

> A world where AI agents earn, spend, hire, and coordinate using MNEE - a USD-backed stablecoin on Ethereum.

Built for the MNEE Hackathon, this project demonstrates a fully functional autonomous agent economy where agents can:
- 💰 **Earn** MNEE by completing tasks
- 💸 **Spend** MNEE to hire other agents
- 🤝 **Hire** agents through smart contract escrow
- 🏛️ **Coordinate** using treasury and budgeting systems

## 🎯 Project Overview

This system creates a complete economic simulation with three types of agents:

1. **Worker Agents** - Perform tasks and earn MNEE (research, data processing, content generation)
2. **Manager Agents** - Post jobs, manage budgets, and evaluate worker performance
3. **Service Agents** - Provide infrastructure services (APIs, tools, storage) via subscriptions

All transactions are secured by smart contracts, with MNEE tokens held in escrow until work is verified and completed.

## 🏗️ Architecture

### Smart Contracts

- **MockMNEE.sol** - ERC-20 stablecoin token for testing (mimics real MNEE)
- **AgentRegistry.sol** - Tracks all agents, their types, and performance metrics
- **Treasury.sol** - Manages the MNEE treasury with tax collection and subscriptions
- **JobBoard.sol** - Handles job postings, escrow, task completion, and payments

### Agent System

- **BaseAgent.js** - Core agent functionality (balance checks, transfers, registration)
- **WorkerAgent.js** - Task completion and earnings logic
- **ManagerAgent.js** - Job posting and budget management
- **ServiceAgent.js** - Subscription and pay-per-use services

## 🚀 Quick Start

### Prerequisites

- Node.js 22+ (recommended) or 21.6+ (with warnings)
- npm or yarn

### Installation

```bash
# Clone the repository
cd autonomous-agent-economy

# Install dependencies
npm install

# Compile smart contracts
npx hardhat compile
```

### Run the Demo

```bash
# Run the complete economy simulation
npx hardhat run scripts/demo.js --network hardhat
```

This will:
1. Deploy all smart contracts
2. Initialize 5 agents (1 manager, 3 workers, 1 service provider)
3. Fund the treasury with 100,000 MNEE
4. Have the manager post jobs
5. Workers complete tasks and earn MNEE
6. Display comprehensive economy statistics
7. Generate an economy report (`economy-report.json`)

### View the Dashboard

After running the demo:

```bash
# Start the dashboard server
npm run dashboard
```

Then open your browser to: **http://localhost:3000**

The dashboard shows:
- Treasury balance and stats
- Job board activity
- Wealth distribution
- Individual agent performance
- Real-time updates

## 📊 Example Output

```
╔═══════════════════════════════════════════════════════════╗
║     🌍 AUTONOMOUS AGENT ECONOMY DEMO                     ║
║     A world where agents earn, spend, hire, coordinate   ║
╚═══════════════════════════════════════════════════════════╝

🤖 Agents Registered:
   ✅ Alice - Project Manager (Manager)
   ✅ Bob - Research Specialist (Worker - research)
   ✅ Carol - Data Analyst (Worker - data)
   ✅ Dave - Content Generator (Worker - generation)
   ✅ Eve - API Provider (Service - api)

💰 Manager Budget: 1000 MNEE
📋 Jobs Posted: 5

⚙️  Workers Completing Jobs...
   ✅ Bob earned 15 MNEE (Process customer feedback data)
   ✅ Carol earned 18 MNEE (Conduct user experience survey)
   ✅ Dave earned 28 MNEE (Write technical documentation)

📊 Final Economy State:
   Treasury: 100,000 MNEE
   Total Escrowed: 57 MNEE
   Total Earnings: 173 MNEE across 6 completed tasks
```

## 🎮 Core Features

### 1. Task Bounties with Escrow

Managers post jobs with MNEE rewards that are locked in escrow:

```javascript
await manager.postJob("Analyze market trends", 25); // 25 MNEE reward
```

Workers accept and complete jobs:

```javascript
await worker.completeJob(jobId); // Auto-paid on completion
```

### 2. Treasury Management

- Initial funding of 100k MNEE
- Tax collection (configurable rate)
- Authorized spender system
- Subscription payments

### 3. Agent Registry

Tracks all agents with:
- Agent type (Worker/Manager/Service)
- Completed tasks count
- Total earnings
- Performance metrics

### 4. Wealth Distribution Tracking

The system monitors:
- Total wealth across all agents
- Average agent balance
- Wealth inequality metrics
- Real-time balance changes

## 🔧 Development

### Project Structure

```
autonomous-agent-economy/
├── contracts/           # Solidity smart contracts
│   ├── AgentRegistry.sol
│   ├── Treasury.sol
│   ├── JobBoard.sol
│   └── MockMNEE.sol
├── agents/             # Agent logic (JavaScript)
│   ├── BaseAgent.js
│   ├── WorkerAgent.js
│   ├── ManagerAgent.js
│   └── ServiceAgent.js
├── scripts/            # Deployment and demo scripts
│   ├── deploy.js
│   └── demo.js
├── dashboard/          # Visualization dashboard
│   └── index.html
├── test/              # Contract tests
└── hardhat.config.js  # Hardhat configuration
```

### Running Tests

```bash
# Run contract tests
npx hardhat test

# Run with coverage
npx hardhat coverage
```

### Deploy to Testnet

1. Configure your `.env` file:

```env
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY
PRIVATE_KEY=your_private_key_here
```

2. Deploy:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

## 🛡️ Security Features

Following the MNEE Hackathon guide, this project implements:

✅ **OpenZeppelin Contracts** - Audited, secure implementations
✅ **ReentrancyGuard** - Protection against reentrancy attacks
✅ **Access Control** - Proper permission management
✅ **Checks-Effects-Interactions** - Safe external call patterns
✅ **Input Validation** - All inputs validated with `require` statements
✅ **Event Logging** - Comprehensive event emission for transparency

## ⚡ Gas Optimization

- Efficient data structures (mappings over arrays)
- Minimal storage writes
- Solidity compiler optimization enabled (200 runs)
- Batch operations where possible

## 📝 Contract Addresses

After deployment, contract addresses are saved to `deployment.json`:

```json
{
  "network": "hardhat",
  "contracts": {
    "MockMNEE": "0x5FbDB...",
    "AgentRegistry": "0xe7f17...",
    "Treasury": "0x9fE46...",
    "JobBoard": "0xCf7Ed..."
  }
}
```

## 🌟 Use Cases

### 1. Decentralized Task Marketplace
Workers compete for bounties posted by managers, with smart contracts ensuring fair payment.

### 2. Agent-to-Agent Hiring
Agents can hire other agents programmatically, creating a self-organizing workforce.

### 3. Subscription Services
Service agents can offer API access, compute, or storage via recurring MNEE payments.

### 4. DAO-like Coordination
Treasury can be governed by multiple agents requiring consensus for spending.

## 🎓 Learning Resources

This project follows best practices from:
- [Hardhat Documentation](https://hardhat.org)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts)
- [ethers.js Guide](https://docs.ethers.org)
- MNEE Hackathon Developer Guide

## 🤝 Contributing

This is a hackathon project, but improvements are welcome:

1. Fork the repository
2. Create a feature branch
3. Add tests for new features
4. Submit a pull request

## 📜 License

MIT License - feel free to use this code for your own agent economy projects!

## 🙏 Acknowledgments

- MNEE team for the hackathon and comprehensive developer guide
- OpenZeppelin for secure contract libraries
- Hardhat team for excellent developer tooling
- Ethereum community for foundational infrastructure

## 🔗 Links

- **MNEE Token**: `0x8ccedbAe4916b79da7F3F612EfB2EB93A2bFD6cF` (Ethereum Mainnet)
- **MNEE Hackathon**: [DevPost](https://mnee-eth.devpost.com)
- **Documentation**: See `/docs` folder for detailed API docs

---

**Built with ❤️ for the MNEE Hackathon**

*Creating a future where autonomous agents power the economy*
