'use strict';
const Sys = require('../../../../Boot/Sys');
const mongoose = require('mongoose');
const roomModel  = mongoose.model('room');
const gameModel  = mongoose.model('game');

module.exports = {
  getAllRoom: async function(data){
    try {
      return await roomModel.find({isDelete : false,isTournamentTable : false});
    }
    catch (error) {
      console.log('Room Service Error in getAllRoom : ', error);
			return new Error(error);
    }
  },

  getByData: async function(data){
    try {
      return await roomModel.find(data);
    }
    catch (error) {
      console.log('Room Service Error in getByData : ', error);
			return new Error(error);
    }
  },

  getCount: async function(){
    try {
      return await roomModel.countDocuments({});
    }
    catch (error) {
      console.log('Room Service Error in getCount : ', error);
			return new Error(error);
    }
  },

  get: async function(id){
    try {
      if(Sys.Rooms[id]){
        return Sys.Rooms[id];
      }
      else{
        let room = await roomModel.findOne({'_id' :id});
				if(!room){
					return room;
				}

        // console.log("MMMMMMMMMMMMMMMMMMMMMMMMMM",{room});

        Sys.Rooms[room.id] = new Sys.Game.CashGame.Texas.Entities.Room().createObject(room); // Save room in Game object
        return Sys.Rooms[room.id];
      }
    }
    catch (error) {
      console.log('Error in Get Room : ', error);
			return new Error(error);
    }
  },

  update: async function(room){
    try {
      console.log("Room Update Called");
      let tempRoom = room.toJson();
      //console.log("Room Converted yo json")
      if(tempRoom){
        if (tempRoom.game) {
          tempRoom.game.updatedAt = new Date(); // Update game With Updated Time.
          console.log("tempRoom.game.updatedAt ", tempRoom.game.updatedAt);
          let updatedGame = await gameModel.updateOne({
            _id: tempRoom.game.id
          }, tempRoom.game, {
            new: true
          });
          tempRoom.game = updatedGame.id; // Store Game ID for Save Room
        }
        // console.log("Now Room Updates")
        await roomModel.updateOne({
          _id: tempRoom.id
        }, tempRoom, {
          new: true
        });
        return room;
      }
      else{
        console.log('No Room Updated : ');
        return room;
      }
    }
    catch (error) {
      console.error('Error in Update Room PLO6: ', error,JSON.stringify(room,null,2));
      throw new Error(error);
    }
  },
}
