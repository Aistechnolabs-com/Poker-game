'use strict';
const Sys = require('../../../../Boot/Sys');

const mongoose = require('mongoose');
const roomModel  = mongoose.model('room');
const gameModel  = mongoose.model('game');

module.exports = {
  getAllRoom: async function(data){
    try {
      return await roomModel.find({});
    }
    catch (error) {
      console.log('Room Service Error in getAllRoom :', error);
    }
  },

  getByData: async function(data){
    try {
      return await roomModel.find(data);
    }
    catch (error) {
      console.log('Room Service Error in getByData :', error);
    }
  },

  getCount: async function(){
    try {
      return await roomModel.countDocuments({});
    }
    catch (error) {
      console.log('Room Service Error in getCount :', error);
    }
  },

  get: async function(id){
    try {
      if(Sys.Rooms[id]){
        return Sys.Rooms[id];
      }
      else{
        let room = await roomModel.findOne({'_id': id});
        console.log("RoomService Get function", id);

        Sys.Rooms[room.id] = new Sys.Game.Reguler.Texas.Entities.Room().createObject(room); // Save room in Game object
        return Sys.Rooms[room.id];
      }
    }
    catch (error) {
      console.error('Error in Get Room : ', error);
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
          // console.log("tempRoom.game.updatedAt ",tempRoom.game);
          let updatedGame = await gameModel.updateOne({
            _id: tempRoom.game.id
          }, {$set:tempRoom.game}, {
            new: true
          });
          tempRoom.game = updatedGame.id; // Store Game ID for Save Room
        }
        // console.log("Now Room Updates")
        let updatedtempRoom = await roomModel.updateOne({
          _id: tempRoom.id
        }, tempRoom, {
          new: true
        });
        return room;
      }
      else{
        Sys.Log.info('No Room Updated : ');
        return room;
      }
    }
    catch (error) {
      Sys.Log.info('Error in Update Room : ' + error);
    }
  },

  create: async function(data){
    console.log('Create Room Called -------:')
    try {
      let roomSave = new roomModel(data);
      let room = await roomSave.save(); // Save Room

      if(room){
        Sys.Rooms[room.id] = new Sys.Game.Reguler.Texas.Entities.Room().createObject(room);
        return Sys.Rooms[room.id]; // return Room
      }
      else{
        return new Error("Room Not Created !");
      }
    }
    catch (error) {
      console.error("Error in creating room",error);
      Sys.Log.error('Error in Create Room : ' + error);
      // return  error;
    }
  },
  getLastTable: async function () {
    try {
      return await roomModel.find({}).limit(1).sort({$natural:-1});
    } catch (err) {
      console.log("Error in getRoomDataColumns",e)
    }
  }


}
