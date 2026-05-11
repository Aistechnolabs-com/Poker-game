const Sys = require("../../../../Boot/Sys");
class Player {
  constructor(id, socketId, seatIndex, playerName, avatar, profilePicUrl, fb_avatar, status, chips, extraChips, entryChips, folded, allIn, talked, cards, autoBuyin, defaultActionCount, isBot, isSidepot, sitOutNextHand, sitOutNextBigBlind, muck, idealTime, isDisplayedCard, roundRaisedAmount, isFold, isCheck, isCall, considerLeftedPlayer, isIdeal, foldedPlayerRemainingCount, isAlreadyActed, isSuperPlayer, characterData) {
    this.id = id;
    this.socketId = socketId;
    this.seatIndex = seatIndex;
    this.playerName = playerName;
    this.avatar = avatar;
    this.profilePicUrl = profilePicUrl;
    this.fb_avatar = fb_avatar;
    this.status = status;
    this.chips = parseFloat(chips);
    this.extraChips = parseFloat(extraChips);
    this.entryChips = parseFloat(entryChips);
    this.folded = folded ? folded : false;
    this.allIn = allIn ? allIn : false;
    this.talked = talked ? talked : false;
    this.cards = cards ? cards : [];
    this.autoBuyin = autoBuyin | 0;
    this.defaultActionCount = defaultActionCount ? defaultActionCount : 0;
    this.isBot = isBot || false;
    this.isSidepot = isSidepot || false;
    this.sitOutNextHand = sitOutNextHand || false;
    this.sitOutNextBigBlind = sitOutNextBigBlind || false;
    this.muck = muck;
    this.idealTime = idealTime;
    this.isDisplayedCard = isDisplayedCard ? isDisplayedCard : false;
    this.roundRaisedAmount = roundRaisedAmount ? roundRaisedAmount : 0;
    this.isFold = isFold;
    this.isCheck = isCheck;
    this.isCall = isCall;
    this.considerLeftedPlayer = considerLeftedPlayer || false;
    this.isIdeal = isIdeal || false;
    this.foldedPlayerRemainingCount = foldedPlayerRemainingCount
      ? foldedPlayerRemainingCount
      : 0;
    this.isAlreadyActed = isAlreadyActed ? isAlreadyActed : false;
    this.cardSeen = false;
    this.isSuperPlayer = isSuperPlayer;
    this.characterData = characterData;
  }

  createObject(player) {
    return new Player(
      player.id,
      player.socketId,
      player.seatIndex,
        player.playerName,
        player.avatar,
        player.profilePicUrl,
        player.fb_avatar,
      player.status,
      player.chips,
      player.extraChips,
      player.entryChips,
      player.folded,
      player.allIn,
      player.talked,
      player.cards,
      player.autoBuyin,
      player.defaultActionCount,
      player.isBot,
      player.isSidepot,
      player.sitOutNextHand,
      player.sitOutNextBigBlind,
      player.muck,
      player.idealTime,
      player.isDisplayedCard,
      player.roundRaisedAmount,
      player.isFold,
      player.isCheck,
      player.isCall,
      player.considerLeftedPlayer,
      player.isIdeal,
      player.foldedPlayerRemainingCount,
      player.isAlreadyActed,
      player.cardSeen,
      player.isSuperPlayer,
      player.characterData
    );
  }
  toJson() {
    return {
      id: this.id,
      socketId: this.socketId,
      seatIndex: this.seatIndex,
      playerName: this.playerName,
      avatar: this.avatar,
      profilePicUrl: this.profilePicUrl,
      fb_avatar: this.fb_avatar,
      status: this.status,
      chips: this.chips,
      extraChips: this.extraChips,
      entryChips: this.entryChips,
      folded: this.folded,
      allIn: this.allIn,
      talked: this.talked,
      cards: this.cards,
      autoBuyin: this.autoBuyin,
      defaultActionCount: this.defaultActionCount,
      isBot: this.isBot,
      isSidepot: this.isSidepot,
      sitOutNextHand: this.sitOutNextHand,
      sitOutNextBigBlind: this.sitOutNextBigBlind,
      muck: this.muck,
      idealTime: this.idealTime,
      isDisplayedCard: this.isDisplayedCard,
      roundRaisedAmount: this.roundRaisedAmount,
      isFold: this.isFold,
      isCheck: this.isCheck,
      isCall: this.isCall,
      considerLeftedPlayer: this.considerLeftedPlayer,
      isIdeal: this.isIdeal,
      foldedPlayerRemainingCount: this.foldedPlayerRemainingCount,
      isAlreadyActed: this.isAlreadyActed,
      cardSeen: this.cardSeen,
      isSuperPlayer: this.isSuperPlayer,
      characterData: this.characterData
    };
  }
  getChips(cash) {
    this.chips += cash;
  }

  // Player actions: Check(), Fold(), Bet(bet), Call(), AllIn()

  async Check(roomId, hasRaised) {
    try {
      const room = Sys.Rooms[roomId];
      const maxBet = this.getMaxBet(room.game.bets);
      const oldRaisedAmount = room.turnBet.raisedAmount == undefined ? 0 : room.turnBet.raisedAmount;
      if (room.game.bets[room.currentPlayer] == maxBet) {
        this.talked = true;
        room.turnBet = {
          action: Sys.Config.Texas.Check,
          playerId: this.id,
          betAmount: 0,
          raisedAmount: oldRaisedAmount,
          hasRaised: hasRaised,
          totalBetAmount: parseFloat(room.game.bets[room.currentPlayer]),
        };
        room.game.history.push({
          time: new Date(),
          playerId: this.id,
          playerName: this.playerName,
          gameRound: room.game.roundName,
          betAmount: 0,
          totalBetAmount: parseFloat(
            parseFloat(this.getTotalBet(roomId)).toFixed(4)
          ),
          playerAction: Sys.Config.Texas.Check,
          hasRaised: hasRaised,
          remaining: parseFloat(parseFloat(this.chips).toFixed(4)),
        });
        const message = [{
          playerName: "System",
          message: `${this.playerName} Checked.`
        }]
        Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashRegularTexas, roomId);
        Sys.Game.Reguler.Texas.Controllers.PlayerProcess.progress(room);
      } else {
        console.log("Check not allowed, replay please");
      }
      return true;
    } catch (error) {
      console.error("Error while check action player :: ", error);
      return false;
    }
  }

  async Fold(roomId, hasRaised) {
    try {
      const room = Sys.Rooms[roomId];
      //Mark the player as folded
      this.folded = true;
      this.talked = true;
      const oldRaisedAmount = room.turnBet.raisedAmount;
      room.turnBet = {
        action: Sys.Config.Texas.Fold,
        playerId: this.id,
        betAmount: 0,
        raisedAmount: oldRaisedAmount,
        hasRaised: hasRaised,
        totalBetAmount: parseFloat(room.game.bets[room.currentPlayer]),
      };
      room.game.history.push({
        time: new Date(),
        playerId: this.id,
        playerName: this.playerName,
        gameRound: room.game.roundName,
        betAmount: 0,
        totalBetAmount: parseFloat(
          parseFloat(this.getTotalBet(roomId)).toFixed(4)
        ),
        playerAction: Sys.Config.Texas.Fold,
        hasRaised: hasRaised,
        remaining: parseFloat(parseFloat(this.chips).toFixed(4)),
      });

      if (this.status == "Playing" && room.game.roundName == "River") {
        room.lastFoldedPlayerIdArray.push(this.id);
      }
      const message = [{
        playerName: "System",
        message: `${this.playerName} Folded.`
      }]
      Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashRegularTexas, roomId);
      //Attemp to progress the game
      Sys.Game.Reguler.Texas.Controllers.PlayerProcess.progress(room);
      return true;
    } catch (error) {
      console.error("Error while fold action player :: ", error);
      return false;
    }
  }

  async Bet(roomId, bet, hasRaised) {
    try {
      const remainingChips = this.chips - bet;
      const room = Sys.Rooms[roomId];
      console.log("Game Id----------- : " + room.game.id,room.game.gameNumber);
      console.log("Remaining Chips", room.game.gameNumber,this.chips,bet,remainingChips);
      if (parseFloat(remainingChips) < 0.05) {
        console.log("You don't have enought chips --> ALL IN amount near to zero !!!",room.game.gameNumber,remainingChips);
        this.AllIn(roomId, true); //hasRaised
      } else {
        if (
          eval(parseFloat(this.chips).toFixed(2)) >
          eval(parseFloat(bet).toFixed(2))
        ) {
          const maxBet = parseFloat(room.getMaxBet(room.game.bets));
          const yourBetOld = parseFloat(room.game.bets[room.currentPlayer]);
          let myRaisedAmount = 0;
          if (
            room.game.maxBetOnRaise != 0 &&
            room.game.isUnqualifiedRaise == true
          ) {
            myRaisedAmount = parseFloat(
              bet - parseFloat(room.game.maxBetOnRaise - yourBetOld)
            );
          } else {
            myRaisedAmount = parseFloat(bet - parseFloat(maxBet - yourBetOld));
          }
          const maxBetOnRaise = parseFloat(bet) + parseFloat(yourBetOld);
          console.log("maxBetOnRaise", maxBetOnRaise);
          room.game.maxBetOnRaise = maxBetOnRaise;
          // set roundRaisedAmount
          this.roundRaisedAmount = parseFloat(bet - (maxBet - yourBetOld));
          console.log(
            "roundRaisedAmount",
            bet,
            maxBet,
            yourBetOld,
            maxBet - yourBetOld,
            this.roundRaisedAmount
          );

          // add to aggressor
          if (room.game.roundName == "River") {
            room.game.aggressorIdArray.push(this.id);
          }
          console.log("/*************************************/");
          console.log("My Raised Amount       : ", myRaisedAmount);
          console.log("Bet                    : ", bet);
          console.log("/*************************************/");

          for (let i = 0; i < room.players.length; i += 1) {
            if (this === room.players[i]) {
              room.game.bets[i] = parseFloat(
                parseFloat(room.game.bets[i]) + parseFloat(bet)
              );
              room.players[i].chips = parseFloat(
                parseFloat(room.players[i].chips) - parseFloat(bet)
              );
              this.talked = true;
            }
          }

          //Attemp to progress the game
          room.turnBet = {
            action: Sys.Config.Texas.Bet,
            playerId: this.id,
            betAmount: parseFloat(bet),
            raisedAmount: myRaisedAmount,
            hasRaised: hasRaised,
            totalBetAmount: parseFloat(room.game.bets[room.currentPlayer]),
          };
          room.game.history.push({
            time: new Date(),
            playerId: this.id,
            playerName: this.playerName,
            gameRound: room.game.roundName,
            betAmount: parseFloat(parseFloat(bet).toFixed(4)),
            totalBetAmount: parseFloat(
              parseFloat(this.getTotalBet(roomId)).toFixed(4)
            ),
            playerAction: Sys.Config.Texas.Bet,
            hasRaised: true, //hasRaised,
            remaining: parseFloat(parseFloat(this.chips).toFixed(4)),
          });
          const message = [{
            playerName : "System",
            message : `${this.playerName} raised amount ${bet}`
          }]
          Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashRegularTexas, roomId);
          //Progress the game
          Sys.Game.Reguler.Texas.Controllers.PlayerProcess.progress(room);
        } else {
          console.log("You don't have enought chips --> ALL IN !!!");
          this.AllIn(roomId, false); //hasRaised
        }
      }
      return true;
    } catch (error) {
      console.error("Error while bet action player :: ", error);
      return false;
    }
  }

  async Call(roomId, hasRaised) {
    try {
      let playerRemainChips = 0;
      const room = Sys.Rooms[roomId];
      const maxBet = parseFloat(this.getMaxBet(room.game.bets));
  
      for (let i = 0; i < room.players.length; i += 1) {
        if (this === room.players[i]) {
          if (room.game.bets[i] >= 0) {
            playerRemainChips = maxBet - parseFloat(room.game.bets[i]);
          }
        }
      }
      if (this.chips > playerRemainChips) {
        //Match the highest bet
        for (let i = 0; i < room.players.length; i += 1) {
          if (this === room.players[i]) {
            this.chips = parseFloat(
              parseFloat(this.chips) - parseFloat(playerRemainChips)
            );
            room.game.bets[i] = parseFloat(maxBet);
            this.talked = true;
            this.roundRaisedAmount =
              room.turnBet.raisedAmount == undefined
                ? 0
                : room.turnBet.raisedAmount;
          }
        }
  
        //Attemp to progress the game
        const oldRaisedAmount = room.turnBet.raisedAmount;
        room.turnBet = {
          action: Sys.Config.Texas.Call,
          playerId: this.id,
          betAmount: parseFloat(playerRemainChips),
          raisedAmount: oldRaisedAmount,
          hasRaised: hasRaised,
          totalBetAmount: parseFloat(room.game.bets[room.currentPlayer]),
        };
        room.game.history.push({
          time: new Date(),
          playerId: this.id,
          playerName: this.playerName,
          gameRound: room.game.roundName,
          betAmount: parseFloat(parseFloat(playerRemainChips).toFixed(4)), //Shiv!@#  maxBet-oldBet,
          totalBetAmount: parseFloat(
            parseFloat(this.getTotalBet(roomId)).toFixed(4)
          ),
          playerAction: Sys.Config.Texas.Call,
          hasRaised: hasRaised,
          remaining: parseFloat(parseFloat(this.chips).toFixed(4)),
        });
        const message = [{
          playerName: "System",
          message: `${this.playerName} Called Amount ${parseFloat(playerRemainChips).toFixed(2)}`
        }]
        Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashRegularTexas, roomId);
        //Progress the game
        Sys.Game.Reguler.Texas.Controllers.PlayerProcess.progress(room);
      } else {
        console.log("You don't have enought chips -->(CALL) ALL IN !!!");
        this.AllIn(roomId, hasRaised);
      }
      return true;
    } catch (error) {
      console.error("Error while call action player :: ", error);
      return false;
    }
  }

  async AllIn(roomId, hasRaised) {
    console.log(`AllIn called with roomId: ${roomId}, hasRaised: ${hasRaised} for ${this.id}`);
    
    let allInValue = 0;
    let myRaisedAmount = 0;
    const room = Sys.Rooms[roomId];
    console.log(`Current bets for this round are : ${room.game.bets}`);
    const maxBet = parseFloat(this.getMaxBet(room.game.bets));
    console.log(`Max bet calculated: ${maxBet}`);
    
    const yourBetOld = parseFloat(room.game.bets[room.currentPlayer] || 0);
    console.log(`Your old bet ${this.id} : ${yourBetOld}`);
  
    if (this.chips !== 0) {
      allInValue = parseFloat(this.chips);
      console.log(`All-in value set to: ${allInValue}`);
      
      const plrIndex = room.players.findIndex((x) => x.id === this.id);
      console.log(`Player index found: ${plrIndex}`);
      
      if (plrIndex > -1) {
        room.game.bets[plrIndex] ? (room.game.bets[plrIndex] += parseFloat(this.chips)) : (room.game.bets[plrIndex] = parseFloat(this.chips));
      }
      this.chips = 0;
      this.allIn = true;
      this.talked = true;
      console.log(`Player ${this.id} is now all-in with 0 chips left.`);
  
      if (hasRaised == true) {
        myRaisedAmount = parseFloat(allInValue - parseFloat(maxBet - yourBetOld));
        room.game.maxBetOnRaise = parseFloat(allInValue) + parseFloat(yourBetOld);
        console.log(`Player ${this.id} has raised. My raised amount: ${myRaisedAmount}, Max bet on raise: ${room.game.maxBetOnRaise}`);
        
        if (room.game.roundName == "River") {
          room.game.aggressorIdArray.push(this.id);
          console.log(`Aggressor added for River round: ${this.id}`);
        }
      } else {
        myRaisedAmount = room.turnBet.raisedAmount;
        room.game.isUnqualifiedRaise = true;
        console.log(`Unqualified raise detected. isUnqualifiedRaise: ${room.game.isUnqualifiedRaise}`);
      }
    }else{
      console.log("player have zero chips while all in");
    }
  
    room.turnBet = {
      action: Sys.Config.Texas.AllIn,
      playerId: this.id,
      betAmount: parseFloat(allInValue),
      raisedAmount: myRaisedAmount,
      hasRaised: hasRaised,
      totalBetAmount: parseFloat(room.game.bets[room.currentPlayer]),
    };

    room.game.history.push({
      time: new Date(),
      playerId: this.id,
      playerName: this.playerName,
      gameRound: room.game.roundName,
      betAmount: parseFloat(parseFloat(allInValue).toFixed(4)),
      totalBetAmount: parseFloat(parseFloat(this.getTotalBet(roomId)).toFixed(4)),
      playerAction: Sys.Config.Texas.AllIn,
      hasRaised: hasRaised,
      remaining: parseFloat(parseFloat(this.chips).toFixed(4)),
    });
    const message = [{
      playerName: "System",
      message: `${this.playerName} AllIn Amount ${parseFloat(allInValue).toFixed(2)}`
    }]
    Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashRegularTexas, roomId);
    // Progress the game
    Sys.Game.Reguler.Texas.Controllers.PlayerProcess.progress(room);
    
    return true;
  }

  getTotalBet(roomId) {
    const id = this.id;
    return (
      Sys.Rooms[roomId]?.game?.history
        .filter((element) => element.playerId == id)
        .reduce((a, b) => a + b.betAmount, 0) || 0
    );
  }

  getMaxBet(bets) {
    return Array.isArray(bets) && bets.length ? Math.max(...bets.map(b=>!isNaN(b) ? b : 0)) : 0;
  }
}
module.exports = Player;
