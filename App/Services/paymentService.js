'use strict'; 
const mongoose = require('mongoose');
var Sys = require('../../Boot/Sys');
const paymentModel = mongoose.model('payment');

module.exports = {

	createPaymentData: async function(data){
		try {
			console.log('data from Service Page', data);
			return await paymentModel.create(data);
		} catch (e) {
			console.log("PaymentServices Error", e);
			return new Error(e);
		}
	},

	getOnePaymentData: async function(data){
		try {
			return await paymentModel.findOne(data);
		} catch (e) {
			console.log("PaymentServices Error", e);
			return new Error(e);
		}
	},

	getPaymentData: async function(data){
		try {
			let a = await paymentModel.find(data);
			console.log('a', typeof(a));
			return a;
		} catch (e) {
			console.log("PaymentServices Error", e);
		}
	},

	getPaymentCount: async function(data){
		try {
			return await paymentModel.countDocuments(data);
		} catch (e) {
			console.log("PaymentServices Error in getPaymentCount", e);
			return new Error(e);
		}
	},

	getPaymentDatatable: async function(query, length, start, column){
		try {
			query.deleted = {$ne:true};
			return  await paymentModel.find(query).skip(start).limit(length).select(column).lean();
		} catch (e) {
			console.log("PaymentServices in getPaymentDataTable", e);
			return new Error(e);
		}
	},

	updateOnePaymentData: async function(condition, data){
		try {
			return await paymentModel.updateOne(condition, data);
		} catch (e) {
			console.log("PaymentServices Error in updateOnePaymentData", e);
			return new Error(e);
		}
	},

}
