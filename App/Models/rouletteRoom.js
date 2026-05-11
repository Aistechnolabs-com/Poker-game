const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const RouletteRoomSchema = new Schema({
    gameId: {
        type: Schema.Types.ObjectId,
        ref: 'rouletteGame',
        required: true
    },
    gameType: {
        type: String,
        enum: ['singleplayer', 'multiplayer','private'],
        required: true,
        default: 'singleplayer'
    },
    roomType: {
        type: String,
        enum: ['private', 'public'],
        default: 'public'
    },
    betAmount: {
        type: String,
        default: ''
    },
    buyIn: {
        type: String,
        default: ''
    },
    minBetAmount: {
        type: Number,
        default: 0
    },
    maxBetAmount: {
        type: Number,
        default: 0
    },
    minBuyIn: {
        type: Number,
        default: 0
    },
    maxBuyIn: {
        type: Number,
        default: 0
    },
    buyInAmount: {
        type: Number,
        default: 0
    },
    adminCommission: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    status: {
        type: String,
        enum: ['waiting', 'running', 'finished', 'cancelled'],
        default: 'waiting'
    },
    maxPlayers: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
        default: 1
    },
    players: {
        type: Array,
        default: []
    },
    winNumber: {
        type: Number,
        default: 0
    },
    totalBets: {
        type: Number,
        default: 0
    },
    totalWins: {
        type: Number,
        default: 0
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    collection: 'rouletteRooms',
    versionKey: false
});

// Update the updatedAt field before saving
RouletteRoomSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('rouletteRoom', RouletteRoomSchema); 