
class Game {
  constructor(id, roomId, currencyType, dealerId,smallBlindId,bigBlindId,smallBlind, bigBlind, status, pot, roundName, betName, bets, roundBets, deck, board, players, winners, history, gameNumber, gameType, sidePotAmount, playerSidePot, gamePot, gameMainPot, gameRevertPoint, isTournamentTable, tournamentType, tournament, tableType, isCashGame, otherData, maxBetOnRaise, stopReraise, aggressorIdArray, isUnqualifiedRaise, tempSidepot, rakePercenage, rakeDistribution,winnerDetails,rakeCap,gameTotalChips,adminExtraRakePercentage,startAllPlayerCurrency,endAllPlayerCurrency,extraBoard, advanceBoard,playersCard,advanceCardBoard) {

    this.id = id;
    this.roomId = roomId;
    this.currencyType = currencyType;
    this.dealerId         = dealerId;
    this.smallBlindId     = smallBlindId;
    this.bigBlindId       = bigBlindId;
    this.smallBlind = smallBlind;
    this.bigBlind = bigBlind;
    this.status = (status) ? status : 'Waiting';
    this.pot = (pot) ? pot : 0;
    this.roundName = (roundName) ? roundName : 'Preflop';
    this.betName = (betName) | 'bet';
    this.bets = (bets) ? bets : [];
    this.roundBets = (roundBets) ? roundBets : [];
    this.deck = (deck) ? deck : [];
    this.board = (board) ? board : [];
    this.players = (players) ? players : [];
    this.winners = (winners) ? winners : [];
    this.history = (history) ? history : [];
    this.gameNumber = gameNumber;
    this.gameType = gameType || 'cash';
    this.sidePotAmount = sidePotAmount,
    this.playerSidePot = playerSidePot,
    this.gamePot = gamePot,
    this.gameMainPot = gameMainPot,
    this.gameRevertPoint = gameRevertPoint,
    this.isTournamentTable = isTournamentTable,
    this.tournamentType = tournamentType,
    this.tournament = tournament,
    this.tableType = tableType,
    this.isCashGame = isCashGame,
    this.otherData = otherData,
    this.maxBetOnRaise = (maxBetOnRaise) ? maxBetOnRaise : 0; // maximum bet value when raised
    this.stopReraise = (stopReraise) ? stopReraise : false;
    this.aggressorIdArray = (aggressorIdArray) ? aggressorIdArray : [];
    this.isUnqualifiedRaise = (isUnqualifiedRaise) ? isUnqualifiedRaise : false;
    this.tempSidepot = (tempSidepot) ? tempSidepot : [];
    this.rakePercenage = rakePercenage;
    this.rakeDistribution=rakeDistribution;
    this.winnerDetails=winnerDetails
    this.rakeCap=rakeCap;
    this.gameTotalChips=gameTotalChips;
    this.adminExtraRakePercentage=adminExtraRakePercentage;
    this.startAllPlayerCurrency=startAllPlayerCurrency;
    this.endAllPlayerCurrency=endAllPlayerCurrency;
    this.extraBoard = (extraBoard) ? extraBoard : [];
    this.advanceBoard = advanceBoard || [];
    this.playersCard = playersCard || [];
    this.advanceCardBoard = advanceCardBoard || [];

  }

  createObject(game) {
    return new Game(
      game.id,
      game.roomId,
      game.currencyType,
      game.dealerId,
      game.smallBlindId,
      game.bigBlindId,
      game.smallBlind,
      game.bigBlind,
      game.status,
      game.pot,
      game.roundName,
      game.betName,
      game.bets,
      game.roundBets,
      game.deck,
      game.board,
      game.players,
      game.winners,
      game.history,
      game.gameNumber,
      game.gameType,
      game.sidePotAmount,
      game.playerSidePot,
      game.gamePot,
      game.gameMainPot,
      game.gameRevertPoint,
      game.isTournamentTable,
      game.tournamentType,
      game.tournament,
      game.tableType,
      game.isCashGame,
      game.otherData,
      game.maxBetOnRaise,
      game.stopReraise,
      game.aggressorIdArray,
      game.isUnqualifiedRaise,
      game.tempSidepot,
      game.rakePercenage,
      game.rakeDistribution,
      game.winnerDetails,
      game.rakeCap,
      game.gameTotalChips,
      game.adminExtraRakePercentage,
      game.startAllPlayerCurrency,
      game.endAllPlayerCurrency,
      game.extraBoard,
      game.advanceBoard,
      game.playersCard,
      game.advanceCardBoard
    );
  }

  toJson() {
    return {
      id: this.id,
      roomId: this.roomId,
      currencyType: this.currencyType,
      dealerId: this.dealerId,
      smallBlindId: this.smallBlindId,
      bigBlindId: this.bigBlindId,
      smallBlind: this.smallBlind,
      bigBlind: this.bigBlind,
      status: this.status,
      pot: this.pot,
      roundName: this.roundName,
      betName: this.betName,
      bets: this.bets,
      roundBets: this.roundBets,
      deck: this.deck,
      board: this.board,
      players: this.players,
      winners: this.winners,
      history: this.history,
      gameNumber: this.gameNumber,
      gameType: this.gameType,
      sidePotAmount: this.sidePotAmount,
      playerSidePot: this.playerSidePot,
      gamePot: this.gamePot,
      gameMainPot: this.gameMainPot,
      gameRevertPoint: this.gameRevertPoint,
      isTournamentTable: this.isTournamentTable,
      tournamentType: this.tournamentType,
      tournament: this.tournament,
      tableType: this.tableType,
      isCashGame: this.isCashGame,
      otherData: this.otherData,
      maxBetOnRaise: this.maxBetOnRaise,
      stopReraise: this.stopReraise,
      aggressorIdArray: this.aggressorIdArray,
      isUnqualifiedRaise: this.isUnqualifiedRaise,
      tempSidepot: this.tempSidepot,
      rakePercenage: this.rakePercenage,
      rakeDistribution: this.rakeDistribution,
      winnerDetails: this.winnerDetails,
      rakeCap: this.rakeCap,
      gameTotalChips: this.gameTotalChips,
      adminExtraRakePercentage: this.adminExtraRakePercentage,
      startAllPlayerCurrency: this.startAllPlayerCurrency,
      endAllPlayerCurrency: this.endAllPlayerCurrency,
      extraBoard: this.extraBoard,
      advanceBoard: this.advanceBoard,
      playersCard: this.playersCard,
      advanceCardBoard: this.advanceCardBoard

    };
  }

  async getSidePotAmount(room) {
    try {
      
      console.log('<=> Save Side Pot Data ||  Omaha GAME-NUMBER [' + room.game.gameNumber + '] || Room Round Name : ', room.game.roundName);

      const game = room.game;
      const allInPlayers = [];
      let allInPlayersSidePot = [];
      let gameMainPot = 0;
      let mainPortAddMore = 0;
      let allFoldedPlayers = [];
      if (game?.tempSidepot?.length > 0) {
        allFoldedPlayers = game.tempSidepot[game.tempSidepot.length - 1].foldedPlayerIds.allFoldedPlayers;
      }
  
      for (let i = 0; i < room.players.length; i++) {
        if (room.players[i].allIn == true && room.players[i].status === 'Playing') {
          allInPlayers.push(i);
          allInPlayersSidePot.push({ id: room.players[i].id, bet: game.roundBets[i], seatIndex: room.players[i].seatIndex, index: i });
        }
      }
      
      if (allInPlayers.length > 0) {

        // Just sort By Bet Amount
        allInPlayersSidePot.sort((a, b)=>a.bet - b.bet);

        let allInValue = 0;
        const tempSidepot = [];

        for (let i = 0; i < game.roundBets.length; i++) {
          if( (room.players[i].folded == true || room.players[i].status === 'Left' || room.players[i].considerLeftedPlayer == true) ){
            room.players[i].foldedPlayerRemainingCount = game.roundBets[i];
          }
        }

        for (let j = 0; j < allInPlayersSidePot.length; j++) {
          let sumOfBet = 0;
          let particularPlayerBetInSidepot = 0;
          const playerIndexes = [];
          const playerIdsInPot = [];

          for (let i = 0; i < game.roundBets.length; i++) {
            if(room.players[i]){
              if (game.roundBets[i] >= allInPlayersSidePot[j].bet) {
                sumOfBet += allInPlayersSidePot[j].bet - allInValue;
                particularPlayerBetInSidepot = allInPlayersSidePot[j].bet - allInValue;
    
                if (!room.players[i].isSidepot && (room.players[i].folded || room.players[i].status === 'Left' || room.players[i].considerLeftedPlayer)) {
                  room.players[i].foldedPlayerRemainingCount -= (allInPlayersSidePot[j].bet - allInValue);
                }
              } else {
                if (!room.players[i].isSidepot && room.players[i].foldedPlayerRemainingCount > 0 && (room.players[i].folded || room.players[i].status === 'Left' || room.players[i].considerLeftedPlayer)) {
                  sumOfBet += room.players[i].foldedPlayerRemainingCount;
                  room.players[i].foldedPlayerRemainingCount = 0;
                  room.players[i].isSidepot = true;
                }
              }
    
              if (!room.players[i].isSidepot && room.players[i].status === 'Playing' && !room.players[i].folded) {
                playerIndexes.push(i);
                playerIdsInPot.push(room.players[i].id);
              }
            }            
          }

          if (playerIndexes.length == 1) { 
            // When Side Pot Palyer is Single One Then We not Add This Amount in side Pot. Just Add this Amount in Main Port
            // Add GameRevertPoint to Players Chips 
            const forceFinishedFolded = game.status === 'ForceFinishedFolded';
            const revertPoint = {
              playerID: allInPlayersSidePot[j].id,
              amount: +parseFloat(sumOfBet).toFixed(4),
              playerIndex: allInPlayersSidePot[j].index,
              forcefinishfolded: forceFinishedFolded,
            };
            game.gameRevertPoint.push(revertPoint);

          } else {
            // Save All in Player Side Pot in Single Variable
            const sidePotPlayer = game.gamePot.find(pot=>pot.sidePotPlayerID == allInPlayersSidePot[j].id);
            if(sidePotPlayer){
              sidePotPlayer.playerIds = playerIdsInPot;
              sidePotPlayer.playerIndex = playerIndexes;
            }else if (sumOfBet > 0) {
              game.gamePot.push({
                playerIds: playerIdsInPot,
                playerIndex: playerIndexes,
                sidePotPlayerID: allInPlayersSidePot[j].id,
                sidePotPlayerSeatIndex: allInPlayersSidePot[j].seatIndex,
                sidePotAmount: parseFloat(sumOfBet).toFixed(4)
              });
  
              tempSidepot.push({
                playerIds: playerIdsInPot,
                playerIndex: playerIndexes,
                sidePotPlayerID: allInPlayersSidePot[j].id,
                sidePotPlayerSeatIndex: allInPlayersSidePot[j].seatIndex,
                sidePotAmount: parseFloat(sumOfBet).toFixed(4),
                sidepotPlayerBet: parseFloat(particularPlayerBetInSidepot),
                foldedPlayerIds: { allFoldedPlayers: allFoldedPlayers },
              });
            }
          }
          allInValue = allInPlayersSidePot[j].bet;
          room.players[allInPlayersSidePot[j].index].isSidepot = true; // When Player side Pot is Calculate then we set variable true.
        }

        game.tempSidepot.push(...tempSidepot);

        for (let i = 0; i < game.roundBets.length; i++) {
          if (game.roundBets[i] >= allInValue) {
            gameMainPot += game.roundBets[i] - (allInValue);
          }
        }
      }
      else {
        // Save All Bet Amount in Main Port
        gameMainPot = game.roundBets.reduce((acc, bet) => acc + bet, 0);
      }

      gameMainPot += mainPortAddMore;  // RefundCoin Add in Main Port
      console.log("------------------------------------------------");
      game.gameMainPot = + parseFloat(gameMainPot).toFixed(4);
      console.log("gameMainPot :", game.gameMainPot, room.game.gameNumber);
      console.log("Game POT :", game.gamePot, room.game.gameNumber);
      console.log("Game REvert Point :", game.gameRevertPoint, room.game.gameNumber);
      console.log("-------------getSidePortAmount Finished-----------------------------------");
      return game.gamePot;
    } catch (error) {
      console.error("Error in calculation of game sidepot amount: " + room.game.gameNumber +" ", error);
    }
  }

}


module.exports = Game
