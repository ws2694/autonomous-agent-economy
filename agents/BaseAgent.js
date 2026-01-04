const { ethers } = require("ethers");

/**
 * Base Agent class - handles common blockchain interactions
 */
class BaseAgent {
  constructor(name, wallet, contracts) {
    this.name = name;
    this.wallet = wallet; // ethers.Wallet instance
    this.contracts = contracts; // { mneeToken, agentRegistry, treasury, jobBoard }
    this.agentType = null; // To be set by subclasses
  }

  /**
   * Register agent on-chain
   */
  async register(agentType, metadata) {
    console.log(`🤖 [${this.name}] Registering as ${agentType}...`);
    try {
      const metadataStr = JSON.stringify(metadata);
      const tx = await this.contracts.agentRegistry.registerAgent(
        this.wallet.address,
        agentType,
        metadataStr
      );
      await tx.wait();
      console.log(`✅ [${this.name}] Registered successfully`);
      this.agentType = agentType;
    } catch (error) {
      console.error(`❌ [${this.name}] Registration failed:`, error.message);
      throw error;
    }
  }

  /**
   * Get MNEE balance
   */
  async getBalance() {
    const balance = await this.contracts.mneeToken.balanceOf(this.wallet.address);
    return ethers.utils.formatEther(balance);
  }

  /**
   * Transfer MNEE to another address
   */
  async transfer(to, amount) {
    console.log(`💸 [${this.name}] Transferring ${amount} MNEE to ${to.substring(0, 10)}...`);
    const amountWei = ethers.utils.parseEther(amount.toString());
    const tx = await this.contracts.mneeToken.transfer(to, amountWei);
    await tx.wait();
    console.log(`✅ [${this.name}] Transfer complete`);
  }

  /**
   * Approve contract to spend MNEE
   */
  async approve(spender, amount) {
    const amountWei = ethers.utils.parseEther(amount.toString());
    const tx = await this.contracts.mneeToken.approve(spender, amountWei);
    await tx.wait();
  }

  /**
   * Get agent info from registry
   */
  async getAgentInfo() {
    const info = await this.contracts.agentRegistry.getAgent(this.wallet.address);
    return {
      address: info.agentAddress,
      type: info.agentType,
      metadata: JSON.parse(info.metadata),
      registeredAt: new Date(info.registeredAt.toNumber() * 1000),
      active: info.active,
      completedTasks: info.completedTasks.toNumber(),
      totalEarnings: ethers.utils.formatEther(info.totalEarnings)
    };
  }

  /**
   * Display agent status
   */
  async displayStatus() {
    const balance = await this.getBalance();
    const info = await this.getAgentInfo();

    console.log(`\n📊 [${this.name}] Status:`);
    console.log(`   Balance: ${balance} MNEE`);
    console.log(`   Completed Tasks: ${info.completedTasks}`);
    console.log(`   Total Earnings: ${info.totalEarnings} MNEE`);
  }

  /**
   * Connect contracts to this agent's wallet
   */
  connectContracts() {
    return {
      mneeToken: this.contracts.mneeToken.connect(this.wallet),
      agentRegistry: this.contracts.agentRegistry.connect(this.wallet),
      treasury: this.contracts.treasury.connect(this.wallet),
      jobBoard: this.contracts.jobBoard.connect(this.wallet)
    };
  }
}

module.exports = BaseAgent;
