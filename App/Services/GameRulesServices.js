'use strict';

const mongoose = require('mongoose');
var Sys = require('../../Boot/Sys');
const gameRulesModel = mongoose.model('gameRules');

module.exports = {

  getGameRulesData: async function(data){
    try {
      return await gameRulesModel.findOne(data);
    } catch (e) {
      console.log("Error", e);
      return new Error(e);
    }
	 },

  getByData: async function(data){
        try {
          return  await gameRulesModel.find(data);
        } catch (e) {
          console.log("Error",e);
        }
  },

  updateGameRulesData: async function(condition, data){
        try {
         return await gameRulesModel.update(condition, data);
        } catch (e) {
          console.log("Error",e);
        }
  },

  insertGameRulesData: async function(data){
        try {
          await gameRulesModel.create(data);
        } catch (e) {
          console.log("Error",e);
        }
  },


}
