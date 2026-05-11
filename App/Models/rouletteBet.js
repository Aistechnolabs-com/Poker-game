const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const RouletteBetSchema = new Schema({

    roomId: {
        type: Schema.Types.ObjectId,
        ref: 'rouletteRoom',
        required: true
    },
    playerId: {
        type: Schema.Types.ObjectId,
        ref: 'player',
        required: true
    },
    // Bet Details
    betType: {
        type: String,
        enum: ['Straight', 'Split', 'Street', 'Corner', 'Line', 'Dozen', 'Column', 'Red', 'Black', 'Even', 'Odd', 'Low', 'High', 'Zero','SixLine','Trio'],
        required: true
    },
    betValue: {
        type: Array,
        required: true
    },
    betAmount: {
        type: Number,
        required: true,
        min: 0
    },
    winAmount: {
        type: Number,
        default: 0
    },
    // Bet Status
    status: {
        type: String,
        enum: ['placed', 'won', 'lost', 'cancelled'],
        default: 'placed'
    },
    deviceId: {
        type: String,
        default: ''
    },
    gameData: {
        type: Object,
        default: {}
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
    collection: 'rouletteBets',
    versionKey: false,
    timestamps: true
});

// Indexes for better query performance
RouletteBetSchema.index({ roomId: 1, roundId: 1 });
RouletteBetSchema.index({ playerId: 1, status: 1 });
RouletteBetSchema.index({ gameId: 1, createdAt: -1 });
RouletteBetSchema.index({ status: 1, createdAt: -1 });

// Update the updatedAt field before saving
RouletteBetSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('rouletteBet', RouletteBetSchema); 