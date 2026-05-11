const axios = require("axios");
const qs = require("qs");

class PaykassaCurrency {
  static ok(message, data = []) {
    return {
      error: false,
      message: message,
      data: data,
    };
  }

  static err(message, data = []) {
    return {
      error: true,
      message: message,
      data: data,
    };
  }

  static async request(action, method = "GET", params = {}) {
    const baseUrl = "https://currency.paykassa.pro/";
    const url = `${baseUrl}${action}${
      method === "GET" ? `?${qs.stringify(params)}` : ""
    }`;

    try {
      const response = await axios({
        url: url,
        method: method,
        action,
        data: method === "POST" ? qs.stringify(params) : null,
        headers: { "Content-type": "application/x-www-form-urlencoded" },
        http2: true,
      });

      const data = response.data;
      if (!data || typeof data !== "object") {
        throw new Error("Json parse error");
      }

      if (!("error" in data && "message" in data)) {
        throw new Error("Bad response format");
      }

      return data;
    } catch (error) {
      return this.err(error.message);
    }
  }

  static async getCurrencyPairs(pairs = []) {
    return await this.request("pairs.php", "POST", { pairs: pairs });
  }

  static async getAvailableCurrencies() {
    return await this.request("currency.php");
  }
}
module.exports = PaykassaCurrency;
