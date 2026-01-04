// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./AgentRegistry.sol";

/**
 * @title JobBoard
 * @dev Manages task bounties, escrow, and payments in the agent economy
 */
contract JobBoard is ReentrancyGuard {
    IERC20 public immutable mneeToken;
    AgentRegistry public immutable agentRegistry;

    enum JobStatus { Open, InProgress, Completed, Cancelled, Disputed }

    struct Job {
        uint256 id;
        address employer;
        address worker;
        string description;
        uint256 reward;
        uint256 createdAt;
        uint256 deadline;
        JobStatus status;
        bool paid;
    }

    uint256 public nextJobId;
    mapping(uint256 => Job) public jobs;
    uint256[] public jobList;

    // Mapping of worker to their active jobs
    mapping(address => uint256[]) public workerJobs;
    mapping(address => uint256[]) public employerJobs;

    // Events
    event JobPosted(uint256 indexed jobId, address indexed employer, uint256 reward, string description);
    event JobAccepted(uint256 indexed jobId, address indexed worker);
    event JobCompleted(uint256 indexed jobId, address indexed worker, uint256 reward);
    event JobCancelled(uint256 indexed jobId, address indexed employer);
    event JobDisputed(uint256 indexed jobId);
    event DisputeResolved(uint256 indexed jobId, address indexed winner);

    constructor(address _mneeToken, address _agentRegistry) {
        require(_mneeToken != address(0), "Invalid token address");
        require(_agentRegistry != address(0), "Invalid registry address");
        mneeToken = IERC20(_mneeToken);
        agentRegistry = AgentRegistry(_agentRegistry);
        nextJobId = 1;
    }

    /**
     * @dev Post a new job with MNEE reward in escrow
     */
    function postJob(
        string memory _description,
        uint256 _reward,
        uint256 _deadline
    ) external nonReentrant returns (uint256) {
        require(_reward > 0, "Reward must be > 0");
        require(_deadline > block.timestamp, "Deadline must be in future");
        require(agentRegistry.isAgentActive(msg.sender), "Employer not registered");

        // Transfer reward to escrow
        require(mneeToken.transferFrom(msg.sender, address(this), _reward), "Transfer failed");

        uint256 jobId = nextJobId++;

        jobs[jobId] = Job({
            id: jobId,
            employer: msg.sender,
            worker: address(0),
            description: _description,
            reward: _reward,
            createdAt: block.timestamp,
            deadline: _deadline,
            status: JobStatus.Open,
            paid: false
        });

        jobList.push(jobId);
        employerJobs[msg.sender].push(jobId);

        emit JobPosted(jobId, msg.sender, _reward, _description);

        return jobId;
    }

    /**
     * @dev Worker accepts a job
     */
    function acceptJob(uint256 _jobId) external {
        Job storage job = jobs[_jobId];
        require(job.status == JobStatus.Open, "Job not available");
        require(agentRegistry.isAgentActive(msg.sender), "Worker not registered");
        require(msg.sender != job.employer, "Cannot accept own job");

        job.worker = msg.sender;
        job.status = JobStatus.InProgress;
        workerJobs[msg.sender].push(_jobId);

        emit JobAccepted(_jobId, msg.sender);
    }

    /**
     * @dev Worker submits completed work
     */
    function submitWork(uint256 _jobId) external {
        Job storage job = jobs[_jobId];
        require(job.status == JobStatus.InProgress, "Job not in progress");
        require(msg.sender == job.worker, "Not assigned worker");

        job.status = JobStatus.Completed;

        // For demo purposes, auto-approve and pay
        // In production, this would wait for employer approval
        _payWorker(_jobId);
    }

    /**
     * @dev Employer approves completed work (triggers payment)
     */
    function approveWork(uint256 _jobId) external {
        Job storage job = jobs[_jobId];
        require(msg.sender == job.employer, "Not employer");
        require(job.status == JobStatus.Completed, "Job not completed");
        require(!job.paid, "Already paid");

        _payWorker(_jobId);
    }

    /**
     * @dev Internal function to pay worker
     */
    function _payWorker(uint256 _jobId) internal nonReentrant {
        Job storage job = jobs[_jobId];
        require(!job.paid, "Already paid");

        job.paid = true;

        // Transfer reward from escrow to worker
        require(mneeToken.transfer(job.worker, job.reward), "Transfer failed");

        // Record in agent registry
        agentRegistry.recordTaskCompletion(job.worker, job.reward);

        emit JobCompleted(_jobId, job.worker, job.reward);
    }

    /**
     * @dev Cancel a job (only if not started or employer cancels)
     */
    function cancelJob(uint256 _jobId) external nonReentrant {
        Job storage job = jobs[_jobId];
        require(msg.sender == job.employer, "Not employer");
        require(job.status == JobStatus.Open || job.status == JobStatus.InProgress, "Cannot cancel");
        require(!job.paid, "Already paid");

        job.status = JobStatus.Cancelled;

        // Refund employer
        require(mneeToken.transfer(job.employer, job.reward), "Transfer failed");

        emit JobCancelled(_jobId, msg.sender);
    }

    /**
     * @dev Raise a dispute
     */
    function raiseDispute(uint256 _jobId) external {
        Job storage job = jobs[_jobId];
        require(
            msg.sender == job.employer || msg.sender == job.worker,
            "Not involved in job"
        );
        require(job.status == JobStatus.InProgress || job.status == JobStatus.Completed, "Invalid status");

        job.status = JobStatus.Disputed;

        emit JobDisputed(_jobId);
    }

    /**
     * @dev Resolve dispute (simple version - could be enhanced with voting/oracle)
     */
    function resolveDispute(uint256 _jobId, address _winner) external {
        Job storage job = jobs[_jobId];
        require(job.status == JobStatus.Disputed, "Not disputed");
        require(_winner == job.employer || _winner == job.worker, "Invalid winner");
        require(!job.paid, "Already paid");

        job.paid = true;

        // Transfer reward to winner
        require(mneeToken.transfer(_winner, job.reward), "Transfer failed");

        if (_winner == job.worker) {
            agentRegistry.recordTaskCompletion(job.worker, job.reward);
        }

        emit DisputeResolved(_jobId, _winner);
    }

    /**
     * @dev Get job details
     */
    function getJob(uint256 _jobId) external view returns (Job memory) {
        return jobs[_jobId];
    }

    /**
     * @dev Get all open jobs
     */
    function getOpenJobs() external view returns (uint256[] memory) {
        uint256 count = 0;
        for (uint256 i = 0; i < jobList.length; i++) {
            if (jobs[jobList[i]].status == JobStatus.Open) {
                count++;
            }
        }

        uint256[] memory openJobs = new uint256[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < jobList.length; i++) {
            if (jobs[jobList[i]].status == JobStatus.Open) {
                openJobs[index] = jobList[i];
                index++;
            }
        }

        return openJobs;
    }

    /**
     * @dev Get jobs by worker
     */
    function getWorkerJobs(address _worker) external view returns (uint256[] memory) {
        return workerJobs[_worker];
    }

    /**
     * @dev Get jobs by employer
     */
    function getEmployerJobs(address _employer) external view returns (uint256[] memory) {
        return employerJobs[_employer];
    }

    /**
     * @dev Get total escrowed MNEE
     */
    function getTotalEscrow() external view returns (uint256) {
        return mneeToken.balanceOf(address(this));
    }
}
