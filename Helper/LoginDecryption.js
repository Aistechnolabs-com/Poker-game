const crypto = require('crypto');
const encryptionType = 'aes-256-cbc';
const encryptionEncoding = 'base64';
const bufferEncryption = 'utf-8';
const moment = require('moment');

class LoginDecryption {

  constructor() {
    this.AesKey = '6oXaHd88sjQhiL8cjOu7AUwsgi4IaZU2';
    this.AesIV = '37bOysXvYlM32WmO';
  }

  encrypt (jsonObject){
    try {
      const val = JSON.stringify(jsonObject);
      const key = Buffer.from(this.AesKey, bufferEncryption);
      const iv = Buffer.from(this.AesIV, bufferEncryption);
      const cipher = crypto.createCipheriv(encryptionType, key, iv);
      let encrypted = cipher.update(val, bufferEncryption, encryptionEncoding);
      encrypted += cipher.final(encryptionEncoding);
      // console.log("encrypted", encrypted);
      return encrypted;
    } catch (error) {
      console.log("Catched error in encrypt function", error);
      return "";
    }
  }

  decrypt(base64String){
    try {
      const buff = Buffer.from(base64String, encryptionEncoding);
      const key = Buffer.from(this.AesKey, bufferEncryption);
      const iv = Buffer.from(this.AesIV, bufferEncryption);
      const decipher = crypto.createDecipheriv(encryptionType, key, iv);
      const deciphered = decipher.update(buff) + decipher.final();
      // console.log("deciphered", deciphered);
      return deciphered;
    } catch (error) {
      console.log("Catched error in decrypt function", error);
      return "";
    }
  }

  getLoginData(authToken){
    try {
      // console.log("authToken", authToken);

      let decryptedToken = this.decrypt(authToken);
      // console.log("decryptedToken", typeof decryptedToken, decryptedToken);
      let tokenJson = JSON.parse(decryptedToken);
      // console.log("tokenJson", typeof tokenJson, tokenJson);
      // let tokenDate = new Date(tokenJson.timestamp * 1000);
      // console.log("tokenDate", tokenDate);

      // let tokenUTC = moment(tokenDate).utc();
      // console.log("tokenUTC", tokenUTC.format());

      // let currentUTC = moment(new Date()).utc();
      // console.log("currentUTC", currentUTC.format());

      // let currentLessTenSecUTC = moment(new Date()).utc().subtract('10', 'seconds');
      // let currentPlusOneSecUTC = currentUTC.add('1', 'seconds');

      // if(tokenUTC <= currentUTC && tokenUTC >= currentLessTenSecUTC){
      // if(tokenUTC <= currentUTC){
      // if((tokenUTC <= currentUTC || tokenUTC <= currentPlusOneSecUTC) && tokenUTC >= currentLessTenSecUTC){
        // console.log("Authenticated User");
        // console.log("=======================================");
        return tokenJson;
      // } else {
      //   console.log('Failed to emit the event : invalid timestamp');
      //   console.log("=======================================");
      //   return false;
      // }
    } catch (error) {
      // console.log('Failed to emit the event : ', error);
      // console.log("=======================================");
      return false;
    }
  }
}

module.exports = new LoginDecryption
