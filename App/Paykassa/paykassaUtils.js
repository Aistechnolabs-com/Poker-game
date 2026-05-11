const axios = require("axios");
const qs = require("qs");
const QRCode = require("qrcode");
const systemSettings = require("./currency");
module.exports = {
  async requestPost(url, data = {}) {
    try {
      const response = await axios.post(url, qs.stringify(data), {
        headers: { "Content-type": "application/x-www-form-urlencoded" },
        http2: true,
      });

      const responseData = response.data;
      if (!responseData || typeof responseData !== "object") {
        throw new Error("Json parse error");
      }

      if (!("error" in responseData && "message" in responseData)) {
        throw new Error("Bad format response");
      }

      return responseData;
    } catch (error) {
      return this.err(error.message);
    }
  },

  async query(url, data = {}, params = {}) {
    return await this.requestPost(url, { ...params, ...data });
  },

  getPaymentSystems(type = null) {
    if (!type) {
      return systemSettings;
    }
    return Object.values(systemSettings).filter((item) => item.type === type);
  },
  err(message) {
    return { status: "error", message };
  },

  ok(message, data) {
    return { status: "success", message, data };
  },
  generateQRCode(currency, address, amount = 0) {
    const qrstring = `${currency}:${address}?currency=${amount}`;
    return new Promise((resolve, reject) => {
      QRCode.toDataURL(qrstring, function (err, url) {
        if (err) {
          return reject({ status: false, message: "QR Code not generated" });
        }
        return resolve({ status: true, message: "QR Code generated", url });
      });
    });
  },
};
