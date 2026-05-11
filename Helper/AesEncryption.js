const crypto = require('crypto');
const encryptionType = 'aes-256-cbc';
const encryptionEncoding = 'base64';
const bufferEncryption = 'utf-8';
const moment =require('moment');
var Sys = require('../Boot/Sys');

class AesEncryption {

  constructor() {
    // this.AesKey = 'A60A5770FE5E7AB200BA9CFC94E4E8B0';
    // this.AesIV = '1234567887654321';
    this.AesKey = 'pZpK2nWyxj9mvqyEyWRETGqTAmLYmbyX';
    this.AesIV = 'RRfC77zAybcqTXNQ';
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

  eventAuthentication(authToken, playerId){
    try {
      // console.log("authToken", authToken);

      let decryptedToken = this.decrypt(authToken);
      // console.log("decryptedToken", typeof decryptedToken, decryptedToken);
      let tokenJson = JSON.parse(decryptedToken);
      // console.log("tokenJson", typeof tokenJson, tokenJson);
      let tokenDate = new Date(tokenJson.timestamp * 1000);
      // console.log("playerId tokenDate",playerId, tokenDate);

      let tokenUTC = moment(tokenDate).utc();
      // console.log("tokenUTC", tokenUTC.format());

      let currentUTC = moment(new Date()).utc();
      // console.log("currentUTC", currentUTC.format());

      // let currentLessTenSecUTC = moment(new Date()).utc().subtract('10', 'seconds');
      currentUTC.add('60', 'seconds');

      // if(tokenUTC <= currentUTC && tokenUTC >= currentLessTenSecUTC){                  
      if(tokenUTC <= currentUTC ){
      // if((tokenUTC <= currentUTC || tokenUTC <= currentPlusOneSecUTC) && tokenUTC >= currentLessTenSecUTC){
        if(tokenJson.userId && tokenJson.userId == playerId){
          // console.log("Authenticated User");
          // console.log("=======================================");
          return {status:true,message:"Authenticated User"};
        } else {
          // console.log('Failed to emit the event : invalid userId');
          // console.log("=======================================");          
          return {status:false,message:"Authenticated Invalid"};
        }
      } else {
        // console.log('Failed to emit the event : invalid timestamp');
        // console.log("=======================================");
        return {status:false,message:"We have detected that the automatic time and timezone selection setting is not enabled on your device. For security reasons and proper functioning of app please enable this setting."};
      }
    } catch (error) {
      // console.log('Failed to emit the event : ', error);
      // console.log("=======================================");      
      return {status:false,message:"Authenticated Invalid"};
    }
  }
}

module.exports = new AesEncryption
