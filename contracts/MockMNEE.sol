// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockMNEE
 * @dev Mock MNEE token for testing purposes
 */
contract MockMNEE is ERC20 {
    constructor() ERC20("Mock MNEE", "MNEE") {
        // Mint 1 million MNEE for testing
        _mint(msg.sender, 1_000_000 * 10**18);
    }

    /**
     * @dev Mint tokens for testing (anyone can mint in this mock)
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    /**
     * @dev Get decimals (18 like real MNEE)
     */
    function decimals() public pure override returns (uint8) {
        return 18;
    }
}
