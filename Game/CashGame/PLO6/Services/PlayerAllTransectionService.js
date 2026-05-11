'use strict';
var Sys = require('../../../../Boot/Sys');

const mongoose = require('mongoose');
const playerAllTransactionModel = mongoose.model('playerAllTransactions');

// const gameModel = mongoose.model('game');

module.exports = {

	createTransaction: async function(data){
		try {
			return await playerAllTransactionModel.create(data);
		} catch (error) {
			console.log(' Error in save player all createTransaction :', error);
		}
	},

	getSingleData: async function(query){
		try {
			return await playerAllTransactionModel.findOne(query).sort({'createdAt':'-1'}).lean();
		}
		catch (error) {
			console.log('Chips Service Error in getSingleData :', error);
		}
	}
}
