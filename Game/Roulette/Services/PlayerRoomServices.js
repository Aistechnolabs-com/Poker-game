const mongoose = require('mongoose');
const Player = mongoose.model('player');
const RouletteRoom = mongoose.model('rouletteRoom');
const RouletteGame = mongoose.model('rouletteGame');
const RouletteBet = mongoose.model('rouletteBet');

module.exports = {
    // Player Services
    getPlayerDetails: async function (data) {
        try {
            const player = await Player.findOne(data);
            return player;
        } catch (error) {
            console.error("Error in getPlayerDetails:", error);
            return null;
        }
    },

    updatePlayerDetails: async function (condition, data) {
        try {
            const player = await Player.updateOne(condition, data);
            return player;
        } catch (error) {
            console.error("Error in updatePlayerDetails:", error);
            return null;
        }
    },

    getPlayersDetails: async function (data) {
        try {
            const playerRoom = await Player.find(data);
            return playerRoom;
        } catch (error) {
            console.error("Error in getPlayersDetails:", error);
            return null;
        }
    },

    // Room Services

    createRoom: async function (data) {
        try {
            const room = await RouletteRoom.create(data);
            return room;
        } catch (error) {
            console.error("Error in createRoom:", error);   
            return null;
        }
    },
    
    getRoomDetails: async function (data) {
        try {
            const room = await RouletteRoom.findOne(data).sort({ createdAt: -1 });
            return room;
        } catch (error) {
            console.error("Error in getRoomDetails:", error);
            return null;
        }
    },

    getRoomsData: async function (data) {
        try {
            const rooms = await RouletteRoom.find(data);
            return rooms;
        } catch (error) {
            console.error("Error in getRoomsData:", error);
            return null;
        }
    },
    

    getRoomsDetails: async function (data, limit = 5) {
        try {
            const rooms = await RouletteRoom.find(data).limit(limit).sort({ createdAt: -1 });
            return rooms;
        } catch (error) {
            console.error("Error in getRoomsDetails:", error);
            return null;
        }
    },

    updateRoomDetails: async function (condition, data) {
        try {
            const room = await RouletteRoom.updateOne(condition, data);
            return room;
        } catch (error) {
            console.error("Error in updateRoomDetails:", error);
            return null;
        }
    },


    // Game Services

    createGame: async function (data) {
        try {
            const game = await RouletteGame.create(data);
            return game;
        } catch (error) {
            console.error("Error in createGame:", error);
            return null;
        }
    },

    getGameDetails: async function (data) {
        try {
            const game = await RouletteGame.findOne(data).lean();
            return game;
        } catch (error) {
            console.error("Error in getGameDetails:", error);
            return null;
        }
    },

    getGamesDetails: async function (data) {
        try {
            const games = await RouletteGame.find(data).lean();
            return games;
        } catch (error) {
            console.error("Error in getGamesDetails:", error);
            return null;
        }
    },

    findGamesDetails: async function (data) {
        try {
            const games = await RouletteGame.find(data).lean();
            return games;
        } catch (error) {
            console.error("Error in getGamesDetails:", error);
            return null;
        }
    },

    updateGameDetails: async function (condition, data) {
        try {
            const game = await RouletteGame.updateOne(condition, data);
            return game;
        } catch (error) {
            console.error("Error in updateGameDetails:", error);
            return null;
        }
    },

    updateManyGameDetails: async function (condition, data) {
        try {
            const game = await RouletteGame.updateMany(condition, data);
            return game;
        } catch (error) {
            console.error("Error in updateGameDetails:", error);
            return null;
        }
    },
    
    
    // Bet Services

    createBet: async function (data) {
        try {
            const bet = await RouletteBet.create(data);
            return bet;
        } catch (error) {
            console.error("Error in createBet:", error);
            return null;
        }
    },

    getBetDetails: async function (data) {
        try {
            return await RouletteBet.findOne(data).sort({ createdAt: -1 });
        } catch (error) {
            console.error("Error in getBetDetails:", error);
            return null;
        }
    },

    getBetsDetails: async function (data) {
        try {
            const bets = await RouletteBet.find(data);
            return bets;
        } catch (error) {
            console.error("Error in getBetsDetails:", error);
            return null;
        }
    },

    getRemainingBetsCount: async function (data) {
        try {
            const bets = await RouletteBet.countDocuments(data);
            return bets;
        } catch (error) {
            console.error("Error in getRemainingBetsDetails:", error);
            return null;
        }
    },

    updateBetDetails: async function (condition, data) {
        try {
            const bet = await RouletteBet.updateMany(condition, data);
            return bet;
        } catch (error) {
            console.error("Error in updateBetDetails:", error);
            return null;
        }
    },

    updateManyBetDetails: async function (condition, data) {
        try {
            return await RouletteBet.updateMany(condition, data);
        } catch (error) {
            console.error("Error in updateManyBetDetails:", error);
            return null;
        }
    },

    aggregateBetDetails: async function (data) {
        try {
            return await RouletteBet.aggregate(data);
        } catch (error) {
            console.error("Error in aggregateBetDetails:", error);
            return null;
        }
    },

    getGameByDataSort: async function (data,sort = { createdAt: -1 }) {
        try {
            return await RouletteGame.find(data).sort(sort).lean();
        } catch (error) {
            console.error("Error in getRoomByDataSort:", error);
            return null;
        }
    },
}
