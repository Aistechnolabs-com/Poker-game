const paykassaUtils = require("./paykassaUtils");
const systemSettings = require("./currency");

class PaykassaAPI {
  constructor(api_id, api_password, test = false) {
    this.version = "0.9";
    this.url = `https://paykassa.app/api/${this.version}/index.php`;
    this.params = {
      api_id: api_id,
      api_key: api_password,
      test: test,
      domain: "",
    };
  }

  err(message) {
    return paykassaUtils.err(message);
  }

  ok(message, data) {
    return paykassaUtils.ok(message, data);
  }

  getPaymentSystems(type = null) {
    return paykassaUtils.getPaymentSystems(type);
  }

  async requestPost(url, data = {}) {
    return paykassaUtils.requestPost.call(this, url, data);
  }

  async query(url, data = {}) {
    return paykassaUtils.query.call(this, url, data, this.params);
  }

  async getSystemSettingsBySystemName(currencyName) {    
    if (matchDisplayName(systemSettings, currencyName)) {
      return this.ok("Ok", matchDisplayName(systemSettings, currencyName));
    }
    return this.err(
      `System not found. Available systems: ${Object.keys(systemSettings)
        .map(
          (key) =>
            `${matchDisplayName(systemSettings, currencyName).system}: [ ${matchDisplayName(systemSettings, currencyName).currency_list.join(", ")} ]`
        )
        .join(", ")}`
    );
  }
  async matchDisplayName(systemSettings, displayName) {
    for (const key in systemSettings) {
      if (systemSettings[key].displayName.toLowerCase() === displayName.toLowerCase()) {
        return systemSettings[key];
      }
    }
    return null;
  }
  

  async sendMoney(data) {
    const {
      merchant_id,
      wallet,
      amount,
      system_name,
      currency,
      comment,
      priority,
    } = data;
    const res = await this.getSystemSettingsBySystemName(system_name);
    if (res.error) {
      return res;
    }

    const systemSettings = res.data;

    if (!systemSettings.currency_list.includes(currency)) {
      return this.err(
        `Currency(${currency}) not found. Available currencies: ${systemSettings.currency_list.join(
          ", "
        )}`
      );
    }

    return await this.query(this.url, {
      func: "api_payment",
      shop_id: merchant_id,
      number: wallet.address || "",
      tag: wallet.tag || "",
      amount: amount,
      system: systemSettings.system_id,
      currency: currency,
      comment: comment,
      priority: priority,
    });
  }

  async getMerchantBalances(merchant_id) {
    return await this.query(this.url, {
      func: "api_get_shop_balance",
      shop_id: merchant_id,
    });
  }

  async getHistory(filters = {}) {
    return await this.query(this.url, {
      func: "api_get_history",
      ...filters,
    });
  }

  async getMerchantInfo(merchant_id) {
    return await this.query(this.url, {
      func: "api_get_merchant_info",
      shop_id: merchant_id,
    });
  }
}

module.exports = PaykassaAPI;
