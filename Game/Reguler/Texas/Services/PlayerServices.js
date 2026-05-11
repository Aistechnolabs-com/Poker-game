'use strict';
var Sys = require('../../../../Boot/Sys');

const mongoose = require('mongoose');
const playerModel  = mongoose.model('player');
const socketModel  = mongoose.model('socket');

module.exports = {
    getOneByData: async function(data){
        console.log('Find By Data:',data)
        try {
			return  await playerModel.findOne(data);
        } catch (error) {
            Sys.Log.info('Error in getOneByData : ' + error);
        }
    },

    updatePlayerData: async function(condition, data){
        try {
          return await playerModel.findOneAndUpdate(condition, data,{new : true});
        } catch (e) {
          console.log("Error",e);
        }
    },
    
    getByData: async function(data){
        try {
            return  await playerModel.find(data);
        } catch (error) {
            Sys.Log.info('Error in getByData : ' + error);
        }
    },

    getById: async function(id){
        try {
			return  await playerModel.findById(id);
        } catch (error) {
            Sys.Log.info('Error in getByData : ' + error);
        }
	},

    getByIds: async function(ids) {
        try {
          return  await playerModel.find({_id: ids});
        } catch (error) {
          Sys.Log.info('Error in getByData : ' + error);
        }
	},

    update: async function(id,query){
        try {
			return await playerModel.findByIdAndUpdate({_id: id},query, {new: true});
        } catch (error) {
            console.log("Error in Update Player",error);
            // Sys.Log.info('Error in Update Player : ' + error);
        }
	},

}