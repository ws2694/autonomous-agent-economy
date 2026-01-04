const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Autonomous Agent Economy", function () {
  let mneeToken, agentRegistry, treasury, jobBoard;
  let owner, manager, worker1, worker2;

  beforeEach(async function () {
    [owner, manager, worker1, worker2] = await ethers.getSigners();

    // Deploy MockMNEE
    const MockMNEE = await ethers.getContractFactory("MockMNEE");
    mneeToken = await MockMNEE.deploy();
    await mneeToken.deployed();

    // Deploy AgentRegistry
    const AgentRegistry = await ethers.getContractFactory("AgentRegistry");
    agentRegistry = await AgentRegistry.deploy();
    await agentRegistry.deployed();

    // Deploy Treasury
    const Treasury = await ethers.getContractFactory("Treasury");
    treasury = await Treasury.deploy(mneeToken.address, 100); // 1% tax
    await treasury.deployed();

    // Deploy JobBoard
    const JobBoard = await ethers.getContractFactory("JobBoard");
    jobBoard = await JobBoard.deploy(mneeToken.address, agentRegistry.address);
    await jobBoard.deployed();

    // Fund treasury
    const fundAmount = ethers.utils.parseEther("10000");
    await mneeToken.approve(treasury.address, fundAmount);
    await treasury.deposit(fundAmount);

    // Authorize JobBoard
    await treasury.authorizeSpender(jobBoard.address);
  });

  describe("AgentRegistry", function () {
    it("Should register agents correctly", async function () {
      await agentRegistry.registerAgent(
        worker1.address,
        0, // Worker type
        JSON.stringify({ name: "Worker 1", specialty: "research" })
      );

      const agent = await agentRegistry.getAgent(worker1.address);
      expect(agent.active).to.be.true;
      expect(agent.agentType).to.equal(0);
      expect(agent.completedTasks).to.equal(0);
    });

    it("Should track multiple agent types", async function () {
      // Register worker
      await agentRegistry.registerAgent(worker1.address, 0, "{}");
      // Register manager
      await agentRegistry.registerAgent(manager.address, 1, "{}");

      const workers = await agentRegistry.getAgentsByType(0);
      const managers = await agentRegistry.getAgentsByType(1);

      expect(workers.length).to.equal(1);
      expect(managers.length).to.equal(1);
    });
  });

  describe("Treasury", function () {
    it("Should accept deposits", async function () {
      const depositAmount = ethers.utils.parseEther("1000");
      await mneeToken.approve(treasury.address, depositAmount);
      await treasury.deposit(depositAmount);

      const balance = await treasury.getBalance();
      expect(balance).to.equal(ethers.utils.parseEther("11000")); // 10000 + 1000
    });

    it("Should allow authorized spenders to withdraw", async function () {
      await treasury.authorizeSpender(manager.address);

      const withdrawAmount = ethers.utils.parseEther("100");
      await treasury.connect(manager).withdraw(manager.address, withdrawAmount);

      const managerBalance = await mneeToken.balanceOf(manager.address);
      expect(managerBalance).to.equal(withdrawAmount);
    });

    it("Should apply tax on withdrawals", async function () {
      const amount = ethers.utils.parseEther("100");
      await treasury.authorizeSpender(manager.address);

      await treasury.connect(manager).withdrawWithTax(manager.address, amount);

      const managerBalance = await mneeToken.balanceOf(manager.address);
      const expectedAfterTax = ethers.utils.parseEther("99"); // 100 - 1% tax
      expect(managerBalance).to.equal(expectedAfterTax);
    });
  });

  describe("JobBoard", function () {
    beforeEach(async function () {
      // Register agents
      await agentRegistry.registerAgent(manager.address, 1, "{}");
      await agentRegistry.registerAgent(worker1.address, 0, "{}");

      // Fund manager
      await mneeToken.mint(manager.address, ethers.utils.parseEther("1000"));
    });

    it("Should post a job with escrow", async function () {
      const reward = ethers.utils.parseEther("50");
      const deadline = Math.floor(Date.now() / 1000) + 86400; // 24 hours

      await mneeToken.connect(manager).approve(jobBoard.address, reward);
      await jobBoard.connect(manager).postJob("Test Job", reward, deadline);

      const job = await jobBoard.getJob(1);
      expect(job.employer).to.equal(manager.address);
      expect(job.reward).to.equal(reward);
      expect(job.status).to.equal(0); // Open status
    });

    it("Should allow worker to accept job", async function () {
      const reward = ethers.utils.parseEther("50");
      const deadline = Math.floor(Date.now() / 1000) + 86400;

      await mneeToken.connect(manager).approve(jobBoard.address, reward);
      await jobBoard.connect(manager).postJob("Test Job", reward, deadline);

      await jobBoard.connect(worker1).acceptJob(1);

      const job = await jobBoard.getJob(1);
      expect(job.worker).to.equal(worker1.address);
      expect(job.status).to.equal(1); // InProgress status
    });

    it("Should pay worker on job completion", async function () {
      const reward = ethers.utils.parseEther("50");
      const deadline = Math.floor(Date.now() / 1000) + 86400;

      await mneeToken.connect(manager).approve(jobBoard.address, reward);
      await jobBoard.connect(manager).postJob("Test Job", reward, deadline);

      await jobBoard.connect(worker1).acceptJob(1);
      await jobBoard.connect(worker1).submitWork(1);

      const workerBalance = await mneeToken.balanceOf(worker1.address);
      expect(workerBalance).to.equal(reward);

      const job = await jobBoard.getJob(1);
      expect(job.paid).to.be.true;
    });

    it("Should track worker earnings in registry", async function () {
      const reward = ethers.utils.parseEther("50");
      const deadline = Math.floor(Date.now() / 1000) + 86400;

      await mneeToken.connect(manager).approve(jobBoard.address, reward);
      await jobBoard.connect(manager).postJob("Test Job", reward, deadline);

      await jobBoard.connect(worker1).acceptJob(1);
      await jobBoard.connect(worker1).submitWork(1);

      const agent = await agentRegistry.getAgent(worker1.address);
      expect(agent.completedTasks).to.equal(1);
      expect(agent.totalEarnings).to.equal(reward);
    });

    it("Should allow job cancellation by employer", async function () {
      const reward = ethers.utils.parseEther("50");
      const deadline = Math.floor(Date.now() / 1000) + 86400;

      await mneeToken.connect(manager).approve(jobBoard.address, reward);
      await jobBoard.connect(manager).postJob("Test Job", reward, deadline);

      const balanceBefore = await mneeToken.balanceOf(manager.address);
      await jobBoard.connect(manager).cancelJob(1);
      const balanceAfter = await mneeToken.balanceOf(manager.address);

      // Manager should get refund
      expect(balanceAfter.sub(balanceBefore)).to.equal(reward);

      const job = await jobBoard.getJob(1);
      expect(job.status).to.equal(3); // Cancelled status
    });

    it("Should prevent double payment", async function () {
      const reward = ethers.utils.parseEther("50");
      const deadline = Math.floor(Date.now() / 1000) + 86400;

      await mneeToken.connect(manager).approve(jobBoard.address, reward);
      await jobBoard.connect(manager).postJob("Test Job", reward, deadline);

      await jobBoard.connect(worker1).acceptJob(1);
      await jobBoard.connect(worker1).submitWork(1);

      // Try to submit work again
      await expect(
        jobBoard.connect(worker1).submitWork(1)
      ).to.be.reverted;
    });
  });

  describe("Complete Economy Flow", function () {
    it("Should demonstrate full agent economy cycle", async function () {
      // Register agents
      await agentRegistry.registerAgent(manager.address, 1, JSON.stringify({ role: "manager" }));
      await agentRegistry.registerAgent(worker1.address, 0, JSON.stringify({ specialty: "research" }));
      await agentRegistry.registerAgent(worker2.address, 0, JSON.stringify({ specialty: "data" }));

      // Fund manager
      await mneeToken.mint(manager.address, ethers.utils.parseEther("500"));

      // Manager posts multiple jobs
      const jobs = [
        { description: "Job 1", reward: ethers.utils.parseEther("25") },
        { description: "Job 2", reward: ethers.utils.parseEther("30") },
        { description: "Job 3", reward: ethers.utils.parseEther("35") }
      ];

      for (const job of jobs) {
        await mneeToken.connect(manager).approve(jobBoard.address, job.reward);
        await jobBoard.connect(manager).postJob(
          job.description,
          job.reward,
          Math.floor(Date.now() / 1000) + 86400
        );
      }

      // Workers complete jobs
      await jobBoard.connect(worker1).acceptJob(1);
      await jobBoard.connect(worker1).submitWork(1);

      await jobBoard.connect(worker2).acceptJob(2);
      await jobBoard.connect(worker2).submitWork(2);

      // Verify earnings
      const worker1Earnings = await mneeToken.balanceOf(worker1.address);
      const worker2Earnings = await mneeToken.balanceOf(worker2.address);

      expect(worker1Earnings).to.equal(ethers.utils.parseEther("25"));
      expect(worker2Earnings).to.equal(ethers.utils.parseEther("30"));

      // Verify registry tracking
      const worker1Info = await agentRegistry.getAgent(worker1.address);
      const worker2Info = await agentRegistry.getAgent(worker2.address);

      expect(worker1Info.completedTasks).to.equal(1);
      expect(worker2Info.completedTasks).to.equal(1);

      // Verify open jobs
      const openJobs = await jobBoard.getOpenJobs();
      expect(openJobs.length).to.equal(1); // Job 3 still open
    });
  });
});
