const BaseAgent = require("./BaseAgent");
const { ethers } = require("ethers");

/**
 * Service Agent - provides infrastructure, APIs, tools
 * Earns through subscriptions or pay-per-use
 */
class ServiceAgent extends BaseAgent {
  constructor(name, wallet, contracts, serviceType) {
    super(name, wallet, contracts);
    this.serviceType = serviceType; // e.g., "api", "storage", "compute"
    this.subscribers = new Set();
    this.subscriptionPrice = this.getSubscriptionPrice();
  }

  /**
   * Register as a service agent
   */
  async register() {
    const metadata = {
      name: this.name,
      serviceType: this.serviceType,
      pricing: this.getPricing(),
      features: this.getFeatures()
    };
    await super.register(2, metadata); // 2 = Service type
  }

  /**
   * Get subscription price based on service type
   */
  getSubscriptionPrice() {
    const priceMap = {
      api: 50,
      storage: 75,
      compute: 100,
      tools: 40
    };
    return priceMap[this.serviceType] || 50;
  }

  /**
   * Get service features
   */
  getFeatures() {
    const featureMap = {
      api: ["REST API access", "Rate limiting", "Authentication"],
      storage: ["Decentralized storage", "Data redundancy", "Fast retrieval"],
      compute: ["GPU access", "Parallel processing", "Auto-scaling"],
      tools: ["Developer tools", "SDKs", "Documentation"]
    };
    return featureMap[this.serviceType] || ["Basic service"];
  }

  /**
   * Get pricing model
   */
  getPricing() {
    return {
      subscription: `${this.subscriptionPrice} MNEE/month`,
      payPerUse: "Available",
      freeTier: "Limited access"
    };
  }

  /**
   * Create a subscription for a customer
   */
  async createSubscription(customerAddress, intervalDays = 30) {
    console.log(`📝 [${this.name}] Creating subscription for ${customerAddress.substring(0, 10)}...`);

    try {
      const connectedTreasury = this.contracts.treasury.connect(this.wallet);
      const intervalSeconds = intervalDays * 24 * 60 * 60;
      const amountWei = ethers.utils.parseEther(this.subscriptionPrice.toString());

      const tx = await connectedTreasury.createSubscription(
        this.wallet.address,
        amountWei,
        intervalSeconds
      );
      await tx.wait();

      this.subscribers.add(customerAddress);
      console.log(`✅ [${this.name}] Subscription created`);
      console.log(`   Price: ${this.subscriptionPrice} MNEE every ${intervalDays} days`);
    } catch (error) {
      console.error(`❌ [${this.name}] Subscription creation failed:`, error.message);
      throw error;
    }
  }

  /**
   * Provide service to a customer (pay-per-use)
   */
  async provideService(customerAddress, usageUnits, pricePerUnit = 1) {
    console.log(`⚙️  [${this.name}] Providing service to ${customerAddress.substring(0, 10)}...`);
    console.log(`   Usage: ${usageUnits} units @ ${pricePerUnit} MNEE/unit`);

    const totalCost = usageUnits * pricePerUnit;

    // Simulate service provision
    await new Promise(resolve => setTimeout(resolve, 1000));

    console.log(`✅ [${this.name}] Service delivered`);
    console.log(`   Total cost: ${totalCost} MNEE`);

    return totalCost;
  }

  /**
   * Process subscription payments
   */
  async processSubscriptions() {
    console.log(`💳 [${this.name}] Processing subscription payments...`);

    const connectedTreasury = this.contracts.treasury.connect(this.wallet);

    for (const subscriber of this.subscribers) {
      try {
        const tx = await connectedTreasury.processSubscription(
          subscriber,
          this.wallet.address
        );
        await tx.wait();
        console.log(`   ✅ Payment received from ${subscriber.substring(0, 10)}`);
      } catch (error) {
        console.log(`   ⏭️  Payment not due for ${subscriber.substring(0, 10)}`);
      }
    }
  }

  /**
   * Display service metrics
   */
  async displayMetrics() {
    console.log(`\n📊 Service Metrics - ${this.name}`);
    console.log(`   Service Type: ${this.serviceType}`);
    console.log(`   Subscribers: ${this.subscribers.size}`);
    console.log(`   Monthly Revenue: ${this.subscribers.size * this.subscriptionPrice} MNEE`);

    const balance = await this.getBalance();
    console.log(`   Balance: ${balance} MNEE`);
  }

  /**
   * Offer free trial
   */
  async offerFreeTrial(customerAddress, durationDays = 7) {
    console.log(`🎁 [${this.name}] Offering ${durationDays}-day free trial to ${customerAddress.substring(0, 10)}...`);

    // Simulate trial activation
    this.subscribers.add(customerAddress);

    console.log(`✅ [${this.name}] Free trial activated`);
    return true;
  }

  /**
   * Generate service usage report
   */
  generateUsageReport() {
    const report = {
      serviceName: this.name,
      serviceType: this.serviceType,
      activeSubscribers: this.subscribers.size,
      monthlyRevenue: this.subscribers.size * this.subscriptionPrice,
      features: this.getFeatures(),
      pricing: this.getPricing()
    };

    return report;
  }
}

module.exports = ServiceAgent;
