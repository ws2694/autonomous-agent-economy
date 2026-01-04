// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title Treasury
 * @dev Manages the MNEE treasury for the autonomous agent economy
 */
contract Treasury is Ownable, ReentrancyGuard {
    IERC20 public immutable mneeToken;

    // Treasury metrics
    uint256 public totalDeposited;
    uint256 public totalWithdrawn;
    uint256 public totalFeesCollected;

    // Fee configuration (in basis points, e.g., 100 = 1%)
    uint256 public taxRate;
    uint256 public constant MAX_TAX_RATE = 1000; // 10% max

    // Authorized spenders (contracts that can withdraw from treasury)
    mapping(address => bool) public authorizedSpenders;

    // Subscription management
    struct Subscription {
        uint256 amount;
        uint256 interval; // in seconds
        uint256 lastPayment;
        bool active;
    }
    mapping(address => mapping(address => Subscription)) public subscriptions; // subscriber => provider => Subscription

    // Events
    event Deposited(address indexed from, uint256 amount);
    event Withdrawn(address indexed to, uint256 amount);
    event TaxCollected(uint256 amount);
    event TaxRateUpdated(uint256 newRate);
    event SpenderAuthorized(address indexed spender);
    event SpenderRevoked(address indexed spender);
    event SubscriptionCreated(address indexed subscriber, address indexed provider, uint256 amount, uint256 interval);
    event SubscriptionCancelled(address indexed subscriber, address indexed provider);
    event SubscriptionPaymentProcessed(address indexed subscriber, address indexed provider, uint256 amount);

    constructor(address _mneeToken, uint256 _initialTaxRate) Ownable(msg.sender) {
        require(_mneeToken != address(0), "Invalid token address");
        require(_initialTaxRate <= MAX_TAX_RATE, "Tax rate too high");
        mneeToken = IERC20(_mneeToken);
        taxRate = _initialTaxRate;
    }

    /**
     * @dev Deposit MNEE into the treasury
     */
    function deposit(uint256 _amount) external nonReentrant {
        require(_amount > 0, "Amount must be > 0");
        require(mneeToken.transferFrom(msg.sender, address(this), _amount), "Transfer failed");

        totalDeposited += _amount;
        emit Deposited(msg.sender, _amount);
    }

    /**
     * @dev Withdraw MNEE from treasury (only authorized spenders)
     */
    function withdraw(address _to, uint256 _amount) external nonReentrant {
        require(authorizedSpenders[msg.sender] || msg.sender == owner(), "Not authorized");
        require(_to != address(0), "Invalid recipient");
        require(_amount > 0, "Amount must be > 0");
        require(getBalance() >= _amount, "Insufficient balance");

        totalWithdrawn += _amount;
        require(mneeToken.transfer(_to, _amount), "Transfer failed");

        emit Withdrawn(_to, _amount);
    }

    /**
     * @dev Withdraw with tax deduction
     */
    function withdrawWithTax(address _to, uint256 _amount) external nonReentrant returns (uint256) {
        require(authorizedSpenders[msg.sender] || msg.sender == owner(), "Not authorized");
        require(_to != address(0), "Invalid recipient");
        require(_amount > 0, "Amount must be > 0");

        uint256 tax = (_amount * taxRate) / 10000;
        uint256 amountAfterTax = _amount - tax;

        require(getBalance() >= _amount, "Insufficient balance");

        totalWithdrawn += amountAfterTax;
        totalFeesCollected += tax;

        require(mneeToken.transfer(_to, amountAfterTax), "Transfer failed");

        emit TaxCollected(tax);
        emit Withdrawn(_to, amountAfterTax);

        return amountAfterTax;
    }

    /**
     * @dev Authorize a contract to spend from treasury
     */
    function authorizeSpender(address _spender) external onlyOwner {
        require(_spender != address(0), "Invalid address");
        authorizedSpenders[_spender] = true;
        emit SpenderAuthorized(_spender);
    }

    /**
     * @dev Revoke spending authorization
     */
    function revokeSpender(address _spender) external onlyOwner {
        authorizedSpenders[_spender] = false;
        emit SpenderRevoked(_spender);
    }

    /**
     * @dev Update tax rate
     */
    function setTaxRate(uint256 _newRate) external onlyOwner {
        require(_newRate <= MAX_TAX_RATE, "Tax rate too high");
        taxRate = _newRate;
        emit TaxRateUpdated(_newRate);
    }

    /**
     * @dev Create a subscription
     */
    function createSubscription(
        address _provider,
        uint256 _amount,
        uint256 _interval
    ) external {
        require(_provider != address(0), "Invalid provider");
        require(_amount > 0, "Amount must be > 0");
        require(_interval > 0, "Interval must be > 0");
        require(!subscriptions[msg.sender][_provider].active, "Subscription exists");

        // Approve the treasury to spend subscriber's MNEE
        subscriptions[msg.sender][_provider] = Subscription({
            amount: _amount,
            interval: _interval,
            lastPayment: block.timestamp,
            active: true
        });

        emit SubscriptionCreated(msg.sender, _provider, _amount, _interval);
    }

    /**
     * @dev Cancel a subscription
     */
    function cancelSubscription(address _provider) external {
        require(subscriptions[msg.sender][_provider].active, "No active subscription");
        subscriptions[msg.sender][_provider].active = false;
        emit SubscriptionCancelled(msg.sender, _provider);
    }

    /**
     * @dev Process subscription payment
     */
    function processSubscription(address _subscriber, address _provider) external nonReentrant {
        Subscription storage sub = subscriptions[_subscriber][_provider];
        require(sub.active, "Subscription not active");
        require(block.timestamp >= sub.lastPayment + sub.interval, "Payment not due");

        // Transfer from subscriber to provider
        require(mneeToken.transferFrom(_subscriber, _provider, sub.amount), "Transfer failed");

        sub.lastPayment = block.timestamp;
        emit SubscriptionPaymentProcessed(_subscriber, _provider, sub.amount);
    }

    /**
     * @dev Get current treasury balance
     */
    function getBalance() public view returns (uint256) {
        return mneeToken.balanceOf(address(this));
    }

    /**
     * @dev Get net balance (deposited - withdrawn)
     */
    function getNetBalance() external view returns (uint256) {
        return totalDeposited - totalWithdrawn;
    }

    /**
     * @dev Emergency withdraw (owner only)
     */
    function emergencyWithdraw(address _to) external onlyOwner {
        uint256 balance = getBalance();
        require(balance > 0, "No balance");
        require(mneeToken.transfer(_to, balance), "Transfer failed");
        emit Withdrawn(_to, balance);
    }
}
