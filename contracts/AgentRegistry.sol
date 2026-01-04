// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title AgentRegistry
 * @dev Registry for tracking AI agents in the economy
 */
contract AgentRegistry is Ownable {
    enum AgentType { Worker, Manager, Service }

    struct Agent {
        address agentAddress;
        AgentType agentType;
        string metadata; // JSON metadata (name, capabilities, etc.)
        uint256 registeredAt;
        bool active;
        uint256 completedTasks;
        uint256 totalEarnings;
    }

    mapping(address => Agent) public agents;
    address[] public agentList;

    // Events
    event AgentRegistered(address indexed agent, AgentType agentType, string metadata);
    event AgentDeactivated(address indexed agent);
    event AgentReactivated(address indexed agent);
    event AgentUpdated(address indexed agent, string metadata);
    event TaskCompleted(address indexed agent, uint256 earnings);

    constructor() Ownable(msg.sender) {}

    /**
     * @dev Register a new agent
     */
    function registerAgent(
        address _agent,
        AgentType _agentType,
        string memory _metadata
    ) external {
        require(_agent != address(0), "Invalid agent address");
        require(!agents[_agent].active, "Agent already registered");

        agents[_agent] = Agent({
            agentAddress: _agent,
            agentType: _agentType,
            metadata: _metadata,
            registeredAt: block.timestamp,
            active: true,
            completedTasks: 0,
            totalEarnings: 0
        });

        agentList.push(_agent);

        emit AgentRegistered(_agent, _agentType, _metadata);
    }

    /**
     * @dev Update agent metadata
     */
    function updateAgent(string memory _metadata) external {
        require(agents[msg.sender].active, "Agent not registered");
        agents[msg.sender].metadata = _metadata;
        emit AgentUpdated(msg.sender, _metadata);
    }

    /**
     * @dev Deactivate an agent
     */
    function deactivateAgent(address _agent) external onlyOwner {
        require(agents[_agent].active, "Agent not active");
        agents[_agent].active = false;
        emit AgentDeactivated(_agent);
    }

    /**
     * @dev Reactivate an agent
     */
    function reactivateAgent(address _agent) external onlyOwner {
        require(!agents[_agent].active, "Agent already active");
        agents[_agent].active = true;
        emit AgentReactivated(_agent);
    }

    /**
     * @dev Record task completion (only callable by JobBoard contract)
     */
    function recordTaskCompletion(address _agent, uint256 _earnings) external {
        require(agents[_agent].active, "Agent not active");
        agents[_agent].completedTasks++;
        agents[_agent].totalEarnings += _earnings;
        emit TaskCompleted(_agent, _earnings);
    }

    /**
     * @dev Get agent details
     */
    function getAgent(address _agent) external view returns (Agent memory) {
        return agents[_agent];
    }

    /**
     * @dev Get all registered agents
     */
    function getAllAgents() external view returns (address[] memory) {
        return agentList;
    }

    /**
     * @dev Get agents by type
     */
    function getAgentsByType(AgentType _agentType) external view returns (address[] memory) {
        uint256 count = 0;
        for (uint256 i = 0; i < agentList.length; i++) {
            if (agents[agentList[i]].agentType == _agentType && agents[agentList[i]].active) {
                count++;
            }
        }

        address[] memory result = new address[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < agentList.length; i++) {
            if (agents[agentList[i]].agentType == _agentType && agents[agentList[i]].active) {
                result[index] = agentList[i];
                index++;
            }
        }

        return result;
    }

    /**
     * @dev Check if an agent is registered and active
     */
    function isAgentActive(address _agent) external view returns (bool) {
        return agents[_agent].active;
    }
}
