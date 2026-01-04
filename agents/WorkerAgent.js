const BaseAgent = require("./BaseAgent");
const { ethers } = require("ethers");

/**
 * Worker Agent - performs tasks and earns MNEE
 */
class WorkerAgent extends BaseAgent {
  constructor(name, wallet, contracts, specialty) {
    super(name, wallet, contracts);
    this.specialty = specialty; // e.g., "research", "data", "generation"
    this.activeJobs = [];
  }

  /**
   * Register as a worker agent
   */
  async register() {
    const metadata = {
      name: this.name,
      specialty: this.specialty,
      skills: this.getSkills(),
      hourlyRate: this.getHourlyRate()
    };
    await super.register(0, metadata); // 0 = Worker type
  }

  /**
   * Get skills based on specialty
   */
  getSkills() {
    const skillMap = {
      research: ["data analysis", "information gathering", "web scraping"],
      data: ["data processing", "ETL", "database management"],
      generation: ["content creation", "code generation", "report writing"]
    };
    return skillMap[this.specialty] || ["general tasks"];
  }

  /**
   * Get hourly rate in MNEE
   */
  getHourlyRate() {
    const rateMap = {
      research: 10,
      data: 15,
      generation: 12
    };
    return rateMap[this.specialty] || 10;
  }

  /**
   * Browse available jobs
   */
  async browseJobs() {
    console.log(`🔍 [${this.name}] Browsing available jobs...`);
    const connectedJobBoard = this.contracts.jobBoard.connect(this.wallet);
    const openJobIds = await connectedJobBoard.getOpenJobs();

    const jobs = [];
    for (const jobId of openJobIds) {
      const job = await connectedJobBoard.getJob(jobId);
      jobs.push({
        id: job.id.toNumber(),
        employer: job.employer,
        description: job.description,
        reward: ethers.utils.formatEther(job.reward),
        deadline: new Date(job.deadline.toNumber() * 1000)
      });
    }

    console.log(`   Found ${jobs.length} open jobs`);
    return jobs;
  }

  /**
   * Accept a job
   */
  async acceptJob(jobId) {
    console.log(`🤝 [${this.name}] Accepting job #${jobId}...`);
    try {
      const connectedJobBoard = this.contracts.jobBoard.connect(this.wallet);
      const tx = await connectedJobBoard.acceptJob(jobId);
      await tx.wait();
      this.activeJobs.push(jobId);
      console.log(`✅ [${this.name}] Job #${jobId} accepted`);
      return true;
    } catch (error) {
      console.error(`❌ [${this.name}] Failed to accept job:`, error.message);
      return false;
    }
  }

  /**
   * Perform work (simulated)
   */
  async performWork(jobId) {
    console.log(`⚙️  [${this.name}] Performing work on job #${jobId}...`);

    // Simulate work with a delay
    const workTime = Math.random() * 2000 + 1000; // 1-3 seconds
    await new Promise(resolve => setTimeout(resolve, workTime));

    console.log(`✅ [${this.name}] Work completed on job #${jobId}`);
  }

  /**
   * Submit completed work
   */
  async submitWork(jobId) {
    console.log(`📤 [${this.name}] Submitting work for job #${jobId}...`);
    try {
      const connectedJobBoard = this.contracts.jobBoard.connect(this.wallet);
      const tx = await connectedJobBoard.submitWork(jobId);
      await tx.wait();

      // Remove from active jobs
      this.activeJobs = this.activeJobs.filter(id => id !== jobId);

      console.log(`✅ [${this.name}] Work submitted and payment received`);
      return true;
    } catch (error) {
      console.error(`❌ [${this.name}] Failed to submit work:`, error.message);
      return false;
    }
  }

  /**
   * Complete a job (accept, perform, submit)
   */
  async completeJob(jobId) {
    const accepted = await this.acceptJob(jobId);
    if (!accepted) return false;

    await this.performWork(jobId);
    const submitted = await this.submitWork(jobId);

    if (submitted) {
      await this.displayStatus();
    }

    return submitted;
  }

  /**
   * Auto-work mode: continuously look for and complete jobs
   */
  async autoWork(maxJobs = 5) {
    console.log(`🤖 [${this.name}] Starting auto-work mode (max ${maxJobs} jobs)...`);

    let completedCount = 0;
    while (completedCount < maxJobs) {
      const jobs = await this.browseJobs();

      if (jobs.length === 0) {
        console.log(`⏸️  [${this.name}] No jobs available, waiting...`);
        await new Promise(resolve => setTimeout(resolve, 5000));
        continue;
      }

      // Pick a random job
      const job = jobs[Math.floor(Math.random() * jobs.length)];
      console.log(`\n🎯 [${this.name}] Selected job #${job.id}: ${job.description}`);

      const success = await this.completeJob(job.id);
      if (success) {
        completedCount++;
      }

      // Small delay between jobs
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log(`\n🎉 [${this.name}] Auto-work complete! Completed ${completedCount} jobs`);
    await this.displayStatus();
  }
}

module.exports = WorkerAgent;
