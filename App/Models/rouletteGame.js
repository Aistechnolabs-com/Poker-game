const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const RouletteGameSchema = new Schema({
    gameName: {
        type: String,
        required: true,
        trim: true
    },
    gameType: {
        type: String,
        enum: ['singleplayer', 'multiplayer', 'private'],
        required: true,
        default: 'singleplayer'
    },
    passcode: {
        type: String,
        default: null
    },
    betAmount: {
        type: String,
        required: true,
        // enum: ['100/400', '200/500', '500/1k', '1k/2k', '2k/5k', '5k/10k'],
        default: ""
    },
    buyIn: {
        type: String,
        required: true,
        // enum: ['1k/50k', '2k/50k', '5k/100k', '10k/200k', '20k/500k', '50k/1000k']
        default: ""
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
    adminCommission: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    },
    viewPlayers: {
        type: Array,
        default: []
    },
    players: [{
        id: {
            type: Schema.Types.ObjectId,
            ref: 'player',
            required: true
        },
        chips: {
            type: Number,
            required: true,
            default: 0
        },
        username: {
            type: String,
            required: true
        },
        email: {
            type: String,
            required: true
        },
        profilePicUrl: {
            type: String,
            default: ""
        },
        profilePic: {
            type: String,
            default: ""
        },
        status: {
            type: String,
            required: true,
            enum: ['waiting', 'playing', 'left', 'idel'],
            default: 'waiting'
        },
        idelTime: {
            type: Date,
            default: null
        },
        betRevert:{
            type: Boolean,
            default: false
        },
        socketId: {
            type: String,
            default: ""
        }
    }],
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
    },
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'player',
        default: null
    }
}, {
    collection: 'rouletteGames',
    versionKey: false
});

// Update the updatedAt field before saving
RouletteGameSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

mongoose.model('rouletteGame', RouletteGameSchema); 