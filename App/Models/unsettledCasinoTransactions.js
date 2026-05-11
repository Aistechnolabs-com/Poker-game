const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const unsettled = new Schema({
        transactionId : {
            type: 'string',
            required: true
        },
        casinoId : {
            type: 'string',
            required: true
        },
        brandId : {
            type: 'string',
            default: ''
        },
        reason : {
            type : "string",
            default : "bet"
        },
        amount : {
            type: 'number',
        },
        gameId : {
            type: 'string',
            default : ""
        },
        roomId : {
            type : 'string',
            default : ""
        },
        tournamentId : {
            type : 'string',
            default : ""
        },

        tournamentName : {
            type : 'string',
            default : ""
        },
        gameType : {
            type : 'string',
            default : ""
        },
        roomName: {
            type : 'string',
            default : ""
        },
        tournamentType : {
            type : 'string',
            default : ""
        },
        
        isSettled : {
            type: 'boolean',
            default: false
        },

        type : {
            type : "string",
            default : "betwin"
        },

        totalBet : {
            type: 'number',
        },

        winAmount : {
            type: 'number',
        },

        rakeAmount :{
            type: 'number',
        },

        affiliateRake : {
            type: 'number',
        },
        pokerRake : {
            type: 'number',
        },

        settleTime : {
            type: 'Date'
        },
       
},{ collection: 'unsettled', timestamps: true});

mongoose.model('unsettled', unsettled);
 
