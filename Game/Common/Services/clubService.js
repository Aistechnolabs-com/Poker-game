'use strict';

const mongoose = require('mongoose');
const clubResultModel  = mongoose.model('clubResult');
module.exports = {


	getClubSingleDataResult: async function(data){
		try {
		  return await clubResultModel.findOne(data);
		}catch(e){
			return new Error(e);
		}
	},

    updateClubDataResult: async function(condition,data){
		try {
		  return await clubResultModel.findOneAndUpdate(condition,data, {new: true});
		}catch(e){
			return new Error(e);
		}
	},

	insertClubResultData: async function(data){
		try {
		  return await clubResultModel.create(data);
		}catch(e){
			return new Error(e);
		}
	}
}
