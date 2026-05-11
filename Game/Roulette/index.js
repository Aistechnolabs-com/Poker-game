// Roulette Game Module Index
// This file exports all roulette game components for easy importing

module.exports = {
    // Services
    Services: {
        PlayerRoomServices: require('./Services/PlayerRoomServices'),
        BetServices: require('./Services/BetServices')
    },

    // Controllers
    Controllers: {
        RoomController: require('./Controllers/RoomController'),
        PlayerController: require('./Controllers/PlayerController')
    },

    // Sockets
    Sockets: {
        Roulette: require('./Sockets/roulette'),
    },

    // Configuration
    Config: require('../../Config/Roulette')
}; 