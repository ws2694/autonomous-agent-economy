const BaseAgent = require("./BaseAgent");
const { ethers } = require("ethers");

/**
 * Manager Agent - posts jobs, manages budget, evaluates work
 */
class ManagerAgent extends BaseAgent {
  constructor(name, wallet, contracts) {
    super(name, wallet, contracts);
    this.postedJobs = [];
    this.budget = 0;
  }

  /**
   * Register as a manager agent
   */
  async register() {
    const metadata = {
      name: this.name,
      role: "manager",
      responsibilities: ["hiring", "budgeting", "evaluation"]
    };
    await super.register(1, metadata); // 1 = Manager type
  }

  /**
   * Request budget from treasury
   */
  async requestBudget(amount) {
    console.log(`💰 [${this.name}] Requesting ${amount} MNEE budget...`);
    try {
      // In a real scenario, this would require approval
      // For demo, we'll mint tokens directly
      const connectedMnee = this.contracts.mneeToken.connect(this.wallet);
      const amountWei = ethers.utils.parseEther(amount.toString());

      // Mint tokens to this manager (only works with MockMNEE)
      const tx = await connectedMnee.mint(this.wallet.address, amountWei);
      await tx.wait();

      this.budget += parseFloat(amount);
      console.log(`✅ [${this.name}] Budget approved: ${amount} MNEE`);
      console.log(`   Total budget: ${this.budget} MNEE`);
    } catch (error) {
      console.error(`❌ [${this.name}] Budget request failed:`, error.message);
      throw error;
    }
  }

  /**
   * Post a job with bounty
   */
  async postJob(description, reward, durationHours = 24) {
    console.log(`📝 [${this.name}] Posting job: "${description}"`);
    console.log(`   Reward: ${reward} MNEE`);

    try {
      const rewardWei = ethers.utils.parseEther(reward.toString());
      const deadline = Math.floor(Date.now() / 1000) + (durationHours * 3600);

      // Approve JobBoard to spend the reward
      const connectedMnee = this.contracts.mneeToken.connect(this.wallet);
      const approveTx = await connectedMnee.approve(
        this.contracts.jobBoard.address,
        rewardWei
      );
      await approveTx.wait();

      // Post the job
      const connectedJobBoard = this.contracts.jobBoard.connect(this.wallet);
      const postTx = await connectedJobBoard.postJob(description, rewardWei, deadline);
      const receipt = await postTx.wait();

      // Extract job ID from event
      const event = receipt.events.find(e => e.event === "JobPosted");
      const jobId = event.args.jobId.toNumber();

      this.postedJobs.push(jobId);
      this.budget -= parseFloat(reward);

      console.log(`✅ [${this.name}] Job #${jobId} posted successfully`);
      console.log(`   Remaining budget: ${this.budget} MNEE\n`);

      return jobId;
    } catch (error) {
      console.error(`❌ [${this.name}] Failed to post job:`, error.message);
      throw error;
    }
  }

  /**
   * Post multiple jobs
   */
  async postJobs(jobDescriptions) {
    console.log(`📋 [${this.name}] Posting ${jobDescriptions.length} jobs...\n`);

    const jobIds = [];
    for (const { description, reward } of jobDescriptions) {
      try {
        const jobId = await this.postJob(description, reward);
        jobIds.push(jobId);

        // Small delay between posts
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`   Failed to post job: ${description}`);
      }
    }

    console.log(`✅ [${this.name}] Posted ${jobIds.length} jobs total\n`);
    return jobIds;
  }

  /**
   * Check status of posted jobs
   */
  async checkJobsStatus() {
    console.log(`\n📊 [${this.name}] Checking job statuses...`);

    const connectedJobBoard = this.contracts.jobBoard.connect(this.wallet);

    for (const jobId of this.postedJobs) {
      const job = await connectedJobBoard.getJob(jobId);

      const statusMap = ["Open", "InProgress", "Completed", "Cancelled", "Disputed"];
      const status = statusMap[job.status];

      console.log(`   Job #${jobId}: ${status}`);
      if (job.worker !== ethers.constants.AddressZero) {
        console.log(`      Worker: ${job.worker.substring(0, 10)}...`);
      }
    }
  }

  /**
   * Evaluate worker performance (get stats)
   */
  async evaluateWorker(workerAddress) {
    console.log(`📈 [${this.name}] Evaluating worker ${workerAddress.substring(0, 10)}...`);

    try {
      const connectedRegistry = this.contracts.agentRegistry.connect(this.wallet);
      const workerInfo = await connectedRegistry.getAgent(workerAddress);

      const stats = {
        completedTasks: workerInfo.completedTasks.toNumber(),
        totalEarnings: ethers.utils.formatEther(workerInfo.totalEarnings),
        active: workerInfo.active
      };

      console.log(`   Completed Tasks: ${stats.completedTasks}`);
      console.log(`   Total Earnings: ${stats.totalEarnings} MNEE`);
      console.log(`   Status: ${stats.active ? "Active" : "Inactive"}`);

      return stats;
    } catch (error) {
      console.error(`❌ [${this.name}] Evaluation failed:`, error.message);
      return null;
    }
  }

  /**
   * Generate task templates for different job types
   */
  generateTaskTemplates(count = 5) {
    const templates = [
      { description: "Analyze market trends for Q4 2024", reward: 25 },
      { description: "Research competitor pricing strategies", reward: 20 },
      { description: "Generate monthly financial report", reward: 30 },
      { description: "Process customer feedback data", reward: 15 },
      { description: "Create content for marketing campaign", reward: 22 },
      { description: "Optimize database queries", reward: 35 },
      { description: "Conduct user experience survey", reward: 18 },
      { description: "Write technical documentation", reward: 28 },
      { description: "Perform security audit", reward: 40 },
      { description: "Design new feature mockups", reward: 25 }
    ];

    // Shuffle and pick
    const shuffled = templates.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }

  /**
   * Display manager dashboard
   */
  async displayDashboard() {
    console.log(`\n═══════════════════════════════════════════`);
    console.log(`📊 Manager Dashboard - ${this.name}`);
    console.log(`═══════════════════════════════════════════`);

    const balance = await this.getBalance();
    console.log(`💰 Balance: ${balance} MNEE`);
    console.log(`📋 Budget: ${this.budget} MNEE`);
    console.log(`📝 Posted Jobs: ${this.postedJobs.length}`);

    await this.checkJobsStatus();

    console.log(`═══════════════════════════════════════════\n`);
  }
}

module.exports = ManagerAgent;
