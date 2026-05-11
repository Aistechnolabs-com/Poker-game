'use strict';
const mongoose = require('mongoose');
const chipModel = mongoose.model('chipsHistory');
const transactionModel = mongoose.model('transactions');
const allUsersTransactionHistoryModel = mongoose.model('allUsersTransactionHistory');

module.exports = {

	create: async function(data){
		try {
			let gameSave = new chipModel(data);
			game = await chipModel.save();
			return await chipModel.find(data);
		} catch (error) {
			console.log('Room Service Error in getByData :', error);
			return new Error(error);
		}
	},

	createTransaction: async function(data){
		try {
			// let transactionSave = new transactionModel(data);
			// transaction = await transactionModel.save();
			return await transactionModel.create(data);
		} catch (error) {
			console.log('Room Service Error in createTransaction :', error);
			return new Error(error);
		}
	},

	createAgentTransaction: async function(data){
		try {
			// let transactionSave = new transactionModel(data);
			// transaction = await transactionModel.save();
			return await allUsersTransactionHistoryModel.create(data);
		} catch (error) {
			console.log('Room Service Error in createTransaction :', error);
			return new Error(error);
		}
	},
	updateTransactionData: async function(condition, data){
		try {
			return await transactionModel.update(condition, data);
		} catch (e) {
			console.log("ChipsServices Error in updateTransactionData", e);
			return new Error(error);
		}
	},
	insertData: async function(data){
		try {
			return await allUsersTransactionHistoryModel.create(data);
		} catch (error) {
			console.log("AllUsersTransactionHistoryServices Error in insertData", error);
			return new Error(error);
		}
	},

	getSingleData: async function(query){
		try {
			return await allUsersTransactionHistoryModel.findOne(query).lean();
		}
		catch (error) {
			console.log('ChipsServices Error in getSingleData :', error);
			return new Error(error);
		}
	}

}
