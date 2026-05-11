const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const betRecordsSchema = new Schema({
        casinoId : {
            type: 'string',
            required: true
        },
        brandId : {
            type: 'string',
            default: ''
        },
        totalBet : {
            type: 'number',
            required: true
        },
        gameId : {
            type: 'string',
            required: true
        },
        playerId : {
            type: 'string',
            required: true
        },
        roomId : {
            type : 'string',
            required: true
        },
        winAmount : {
            type: 'number',
            required: true
        },
        rakeAmount : {
            type: 'number',
            required: true
        },
        affiliateRake : {
            type: 'number',
            default : 0
        },
        pokerRake : {
            type: 'number',
            default : 0
        },
        isSettled : {
            type: 'boolean',
            default: false
        },
        settleTime : {
            type: 'Date'
        },
        isFailed : {
            type : 'boolean',
            default : false
        }
},{ collection: 'betrecords', timestamps: true});

mongoose.model('betrecords', betRecordsSchema);
 
