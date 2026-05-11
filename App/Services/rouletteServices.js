const mongoose = require('mongoose');
const RouletteRoom = mongoose.model("rouletteRoom");
const RouletteBet = mongoose.model("rouletteBet");

module.exports = {
    getRouletteRoom: async function (data, start, length, sort) {
        try {
            return await RouletteRoom.find(data).skip(start).limit(length).sort(sort);
        } catch (error) {
            console.log(error);
            return null;
        }   
    },
    
    getRouletteRoomCount: async function (data) {
        try {
            return await RouletteRoom.countDocuments(data);
        } catch (error) {
            console.log(error);
            return null;
        }
    },

    getRouletteRoomById: async function (id) {
        try {
            return await RouletteRoom.findById(id);
        } catch (error) {
            console.log(error);
            return null;
        }
    },

    getRouletteBet: async function (data, start, length, sort) {
        try {
            return await RouletteBet.find(data).skip(start).limit(length).sort(sort).populate('playerId');
        } catch (error) {
            console.log(error);
            return null;
        }
    },

    getRouletteBetCount: async function (data) {
        try {
            return await RouletteBet.countDocuments(data);
        } catch (error) {
            console.log(error);
            return null;
        }
    }
}