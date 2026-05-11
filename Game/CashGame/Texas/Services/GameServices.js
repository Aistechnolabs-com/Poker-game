'use strict';
const Sys = require('../../../../Boot/Sys');

const mongoose = require('mongoose');
const gameModel  = mongoose.model('game');


module.exports = {
  create: async function(data){
    try {
      let gameNumber = `H${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3,'0')}`;
      while (await gameModel.findOne({gameNumber})) {
        gameNumber = `H${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3,'0')}`;
      }

      let gameObj = {
        "roomId"        : data.roomId,
        "dealerId":data.dealerId,
        "smallBlindId":data.smallBlindId,
        "bigBlindId":data.bigBlindId,
        "smallBlind"    : data.smallBlind,
        "bigBlind"      : data.bigBlind,
        "isTournamentTable" : data.isTournamentTable,
        "tournamentType" : data.tournamentType,
        "tournament" : data.tournament,
        "tableType" : data.tableType,
        "isCashGame" : data.isCashGame,
        "otherData" : data.otherData,
        "gameType"      : data.gameType,
        "pot"           : 0,
        "roundName"     : "Preflop",
        "betName"       : "bet",
        "players"       : [],
        "winners"       : [],
        "bets"          : [],
        "roundBets"     : [],
        "deck"          : [],
        "board"         : [],
        "history"       : [],
        "gameNumber"    : gameNumber,
        "sidePotAmount" : [],
        "playerSidePot" : [],
        "gamePot"       : [],
        "gameMainPot"   : 0,
        "gameRevertPoint" : [],
        "createdAt"     : new Date(),
        "maxBetOnRaise" : 0,
        "stopReraise"   : false,
        "aggressorIdArray": [],
        "isUnqualifiedRaise": false,
        "tempSidepot": [],
        "rakePercenage": data.rakePercenage,
        "rakeDistribution":data.rakeDistribution,
        "adminExtraRakePercentage":data.adminExtraRakePercentage,
        "startAllPlayerCurrency":data.startAllPlayerCurrency,
        "endAllPlayerCurrency":[]
      }

      let gameSave = new gameModel(gameObj);
      let game = await gameSave.save(); // Save Game
      return new Sys.Game.CashGame.Texas.Entities.Game().createObject(game) // return Game
    } catch (error) {
      console.error('Error in Create Game : ',error);
      throw error
    }
  },

  getSingleGameData: async function(data){
      try {
        return  await gameModel.findOne(data);
      } catch (e) {
        console.error("Error while getting game",e);
        throw new Error(error.message || 'game not found')
      }
  },
  
}
