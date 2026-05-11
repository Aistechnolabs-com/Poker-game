const systemSettings = require("./currency");
const paykassaUtils = require("./paykassaUtils");

class PaykassaSCI {
  constructor(sci_id, sci_key, test = false) {
    this.version = "0.4";
    this.url = `https://paykassa.app/sci/${this.version}/index.php`;
    this.params = {
      sci_id: sci_id,
      sci_key: sci_key,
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
    
    if (systemSettings[currencyName]) {
      return this.ok("Ok", systemSettings[currencyName]);
    }
    return this.err(
      `System not found. Available systems: ${Object.keys(systemSettings)
        .map(
          (key) =>
            `${systemSettings[key].system}: [ ${systemSettings[
              key
            ].currency_list.join(", ")} ]`
        )
        .join(", ")}`
    );
  }

  //Get link for deposit
  async createOrder(data) {
    const { amount, system, currency, order_id, comment = "" } = data;

    const res = await this.getSystemSettingsBySystemName(system);
    if (res.error) {
      return res;
    }

    const system_settings = res.data;
    if (!system_settings.currency_list.includes(currency)) {
      return this.err(
        `Currency(${currency}) is not found. You can use next currencies: ${system_settings.currency_list.join(
          ", "
        )}`
      );
    }

    return await this.query(this.url, {
      func: "sci_create_order",
      amount,
      system: system_settings.system_id,
      currency,
      order_id,
      comment,
    });
  }

  async createAddress(params) {
    const { currencyName, currency, order_id, comment, amount } = params;
    const res = await this.getSystemSettingsBySystemName(currencyName);
    if (res.error) {
      return res;
    }    
    const system_settings = res.data;
    console.log("system_settings:-",system_settings)
    
    if (!["crypto", "emoney"].includes(system_settings.type)) {
      return this.err("You can use only crypto with the method");
    }

    if (!system_settings.currency_list.includes(currency)) {
      return this.err(
        `Currency(${currency}) is not found. You can use next currencies: ${system_settings.currency_list.join(
          ", "
        )}`
      );
    }

    return await this.query(this.url, {
      func: "sci_create_order_get_data",
      amount: amount,
      system: system_settings.system_id,
      currency,
      order_id,
      comment,
    });
  }

  async checkOrderIpn(private_hash) {
    return await this.query(this.url, {
      func: "sci_confirm_order",
      private_hash,
    });
  }

  async checkTransactionIpn(private_hash) {
    return await this.query(this.url, {
      func: "sci_confirm_transaction_notification",
      private_hash,
    });
  }
}

module.exports = PaykassaSCI;
