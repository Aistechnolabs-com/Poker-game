'use strict';
const mongoose = require('mongoose');
const betsModel  = mongoose.model('betrecords');
const unsettleModel  = mongoose.model('unsettled');

module.exports = {
    getBets: async function(data){
        try {
            return  await betsModel.find(data).exec(); //return only js objects
        } catch (e) {
            console.error("Error while getting bets: ", e);
            throw new Error(e.message)
        }
    },

    getUnsettlledBets: async function(data){
        try {
            return  await unsettleModel.find(data).exec(); //return only js objects
        } catch (e) {
            console.error("Error while getting bets: ", e);
            throw new Error(e.message)
        }
    },

    insertBet: async function(data){
        try {
            return  await betsModel.insertMany(data);
        } catch (e) {
            console.error("Error while inserting bets: ", e);
            throw new Error(e.message)
        }
    },

    updateBet : async function(condition,data){
        try {
            return  await betsModel.updateMany(condition,data);
        } catch (e) {
            console.error("Error while updating bets: ", e);
            throw new Error(e.message)
        }
    },

    updateUnsettlledBet : async function(condition,data){
        try {
            return  await unsettleModel.updateMany(condition,data);
        } catch (e) {
            console.error("Error while updating bets: ", e);
            throw new Error(e.message)
        }
    },
}