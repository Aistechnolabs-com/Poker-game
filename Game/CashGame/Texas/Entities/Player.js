const Sys = require('../../../../Boot/Sys');

class Player {
    constructor (id, socketId,seatIndex, playerName, avatar,profilePicUrl, fb_avatar,status, chips,extraChips,entryChips,folded,allIn,talked,cards,autoBuyin,defaultActionCount,isBot,isSidepot,sitOutNextHand,sitOutNextBigBlind,muck,idealTime, oldPlayerLeftTime, subscribeTime, isAllinPlayersChipsAssigned, isAllInLefted, isDisplayedCard, roundRaisedAmount, isFold, isCheck, isCall, considerLeftedPlayer,longitude, latitude, foldedPlayerRemainingCount, waitForBigBlindCheckbox, waitForBigBlindCheckboxValue,skipDealer,uniqId, sessionId, isAlreadyActed, isAssignCashToPlayer, isSuperPlayer,extraTimer,isExtraTimeActive, isCasinoPlayer = false,casinoId = '', characterData, cardSeen, runItTwice, isKicked, kickedTime, absoluteTime,smartBotActive) {
      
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
      this.folded = (folded)?folded:false;
      this.allIn = (allIn)?allIn:false;
      this.talked = (talked)?talked:false;
      this.cards = (cards)?cards:[];
      this.autoBuyin = autoBuyin|0;
      this.defaultActionCount = (defaultActionCount)?defaultActionCount:0;
      this.isBot = isBot || false;
      this.isSidepot = isSidepot || false;
      this.sitOutNextHand = sitOutNextHand || false;
      this.sitOutNextBigBlind = sitOutNextBigBlind || false;
      this.muck = muck;
      this.idealTime = idealTime;
      this.oldPlayerLeftTime = oldPlayerLeftTime;
      this.subscribeTime = subscribeTime;
      this.isAllinPlayersChipsAssigned = (isAllinPlayersChipsAssigned) ? isAllinPlayersChipsAssigned : false;
      this.isAllInLefted =(isAllInLefted) ? isAllInLefted: false;
      this.isDisplayedCard = (isDisplayedCard) ? isDisplayedCard : false;
      this.roundRaisedAmount = (roundRaisedAmount) ? roundRaisedAmount : 0;
      this.isFold       = isFold;
      this.isCheck      = isCheck;
      this.isCall       = isCall;
      this.considerLeftedPlayer = considerLeftedPlayer || false;
      this.longitude = longitude;
      this.latitude = latitude;

      this.foldedPlayerRemainingCount = ( foldedPlayerRemainingCount ) ? foldedPlayerRemainingCount : 0;
      this.waitForBigBlindCheckbox = waitForBigBlindCheckbox || false;
      this.waitForBigBlindCheckboxValue = waitForBigBlindCheckboxValue || false;
      this.skipDealer = skipDealer || false;
      this.uniqId = uniqId; 
      this.sessionId=sessionId;
      this.isAlreadyActed = ( isAlreadyActed ) ? isAlreadyActed: false;
      this.isAssignCashToPlayer = ( isAssignCashToPlayer ) ? isAssignCashToPlayer : false;
      this.isSuperPlayer = isSuperPlayer;
      this.extraTimer = extraTimer;
      this.isExtraTimeActive = isExtraTimeActive;
      this.cardSeen = cardSeen;
      this.runItTwice = false;
      this.isKicked  = isKicked || false;
      this.kickedTime  = kickedTime || false;
      this.absoluteTime = absoluteTime || false;
      this.smartBotActive = smartBotActive || false;
      this.isCasinoPlayer = isCasinoPlayer;
      this.casinoId = casinoId;
      this.characterData = characterData;
    }

    createObject (player) {
        return new Player(
            player.id,
            player.socketId,
            player.seatIndex,
            player.playerName,
            player.avatar,
            player.profilePicUrl,
            player.fb_avatar,
            player.status,
            player.chips ,
            player.extraChips,
            player.entryChips,
            player.folded ,
            player.allIn ,
            player.talked ,
            player.cards,
            player.autoBuyin,
            player.defaultActionCount,
            player.isBot,
            player.isSidepot,
            player.sitOutNextHand,
            player.sitOutNextBigBlind,
            player.muck,
            player.idealTime,
            player.oldPlayerLeftTime,
            player.subscribeTime,
            player.isAllinPlayersChipsAssigned,
            player.isAllInLefted,
            player.isDisplayedCard,
            player.roundRaisedAmount,
            player.isFold,
            player.isCheck,
            player.isCall,
            player.considerLeftedPlayer,
            player.longitude,
            player.latitude,
            player.foldedPlayerRemainingCount,
            player.waitForBigBlindCheckbox,
            player.waitForBigBlindCheckboxValue,
            player.skipDealer,
            player.uniqId,
            player.sessionId,
            player.isAlreadyActed,
            player.isAssignCashToPlayer,
            player.isSuperPlayer,
            player.extraTimer,
            player.isExtraTimeActive,
            player.isCasinoPlayer,
            player.casinoId,
            player.characterData,
            player.cardSeen,
            player.runItTwice,
            player.isKicked,
            player.kickedTime,
            player.absoluteTime,
            player.smartBotActive,
                       
        )
    }
    toJson() {
        const player = {
            id                  : this.id,
            socketId            : this.socketId,
            seatIndex           : this.seatIndex,
            playerName          : this.playerName,
            avatar              : this.avatar,
            profilePicUrl       : this.profilePicUrl,
            fb_avatar           : this.fb_avatar,
            status              : this.status,
            chips               : this.chips,
            extraChips          : this.extraChips,
            entryChips          : this.entryChips,
            folded              : this.folded,
            allIn               : this.allIn,
            talked              : this.talked,
            cards               : this.cards,
            autoBuyin           : this.autoBuyin,
            defaultActionCount  : this.defaultActionCount,
            isBot               : this.isBot,
            isSidepot           : this.isSidepot,
            sitOutNextHand      : this.sitOutNextHand,
            sitOutNextBigBlind  : this.sitOutNextBigBlind,
            muck                : this.muck,
            idealTime           : this.idealTime,
            oldPlayerLeftTime   : this.oldPlayerLeftTime,
            subscribeTime       : this.subscribeTime,
            isAllinPlayersChipsAssigned: this.isAllinPlayersChipsAssigned,
            isAllInLefted       : this.isAllInLefted,
            isDisplayedCard     : this.isDisplayedCard,
            roundRaisedAmount   : this.roundRaisedAmount,
            isFold              : this.isFold,
            isCheck             : this.isCheck,
            isCall              : this.isCall,
            considerLeftedPlayer: this.considerLeftedPlayer,
            longitude           : this.longitude,
            latitude            : this.latitude,
            
            foldedPlayerRemainingCount: this.foldedPlayerRemainingCount,
            waitForBigBlindCheckbox : this.waitForBigBlindCheckbox,
            waitForBigBlindCheckboxValue : this.waitForBigBlindCheckboxValue,
            skipDealer          : this.skipDealer,
            uniqId              :this.uniqId,
            sessionId           :this.sessionId,
            isAlreadyActed      :this.isAlreadyActed,
            isAssignCashToPlayer: this.isAssignCashToPlayer,
            isSuperPlayer       : this.isSuperPlayer,
            extraTimer          : this.extraTimer,
            isExtraTimeActive   : this.isExtraTimeActive,
            cardSeen            : this.cardSeen,
            runItTwice          : this.runItTwice,
            isKicked            : this.isKicked,
            kickedTime          : this.kickedTime,   
            absoluteTime        : this.absoluteTime,
            smartBotActive      : this.smartBotActive,
            isCasinoPlayer      : this.isCasinoPlayer,
            casinoId            : this.casinoId,
            characterData       : this.characterData
      }
        return player
    }
    getChips (cash) {
        this.chips += cash;
    }

    // Player actions: Check(), Fold(), Bet(bet), Call(), AllIn()
    async Check ( roomId,hasRaised ) {
      try {
        const room = Sys.Rooms[roomId];
        const maxBet = this.getMaxBet(room.game.bets);
        const currentPlayerIndex = room.currentPlayer;
        const oldRaisedAmount = (room.turnBet.raisedAmount == undefined) ? 0 : room.turnBet.raisedAmount;
        if (room.game.bets[currentPlayerIndex] == maxBet) {
            this.talked = true;
            room.turnBet = {
                action: Sys.Config.Texas.Check, 
                playerId: this.id,
                betAmount: 0, 
                raisedAmount : oldRaisedAmount, 
                hasRaised: hasRaised, 
                totalBetAmount:parseFloat(room.game.bets[room.currentPlayer])
            }
            let cards=" ";
            cards= room.game.board ? room.game.board.join(","): ""
            cards= cards ? cards.split(","):"";
            room.game.history.push({
                "time": new Date(),
                "playerId": this.id,
                "playerName": this.playerName,
                "gameRound": room.game.roundName,
                "betAmount": 0,
                "totalBetAmount": parseFloat( parseFloat( this.getTotalBet(roomId) ).toFixed(4) ),
                "playerAction": Sys.Config.Texas.Check,
                "totalPot":room.game.pot,
                "hasRaised":   hasRaised ,
                "remaining": parseFloat( parseFloat( this.chips ).toFixed(4) ),
                "boardCard":cards
            })
            const message = [{
                playerName: "System",
                message: `${this.playerName} Checked.`
            }]
            Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashTexas, roomId);
            Sys.Game.CashGame.Texas.Controllers.PlayerProcess.progress(room);

        } else {
            console.log("Check not allowed, replay please");
        }
      } catch (error) {
        console.error("Error while check action player :: ", error);
        return false;
      }
    }

    async Fold ( roomId,hasRaised) {
        try {
            const room = Sys.Rooms[roomId];
            //Mark the player as folded
            this.folded = true;
            this.talked = true;
            let cards="";
            cards= room?.game?.board ? room.game.board.join(","): ""
            cards= cards ? cards.split(","):"";
            let oldRaisedAmount = room.turnBet.raisedAmount;
            room.turnBet = {action: Sys.Config.Texas.Fold, playerId: this.id,betAmount: 0, raisedAmount : oldRaisedAmount, hasRaised: hasRaised, totalBetAmount:parseFloat(room.game.bets[room.currentPlayer])}
            room.game.history.push({
                "time": new Date(),
                "playerId": this.id,
                "playerName": this.playerName,
                "gameRound": room.game.roundName,
                "betAmount": 0,
                "totalBetAmount": parseFloat( parseFloat( this.getTotalBet(roomId) ).toFixed(4) ),
                "playerAction": Sys.Config.Texas.Fold,
                "totalPot":room.game.pot,
                "hasRaised": hasRaised ,
                "remaining": parseFloat( parseFloat( this.chips ).toFixed(4) ),
                "boardCard":cards
            })

            if(this.folded ==true && this.status == 'Playing'){
                room.otherData.lastFoldedPlayerId =  this.id;
            }

            //Attemp to progress the game
            if( (room.game.status == "Running" || room.status == "TempRunningForLeftedPlayer" ) && room.game.roundName != "Showdown"){
                const currentPlayer = room.getCurrentPlayer();
                console.log("player fold action data", this.id,room.status, currentPlayer?.id);
                if(currentPlayer?.id == this.id){
                    console.log("Game left or folded by current player");
                    const message = [{
                        playerName: "System",
                        message: `${this.playerName} Folded.`
                    }]
                    Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashTexas, roomId);
                    Sys.Game.CashGame.Texas.Controllers.PlayerProcess.progress(room);
                }else{
                    // game left or fold by other player, no need to call progress()
                    console.log("Dont change player turn")
                    const currentPlayerTemp = room.currentPlayer;
                    let tempRoom =room;
                    let checkForEndOfRoundTemp = await Sys.Game.CashGame.Texas.Controllers.PlayerProcess.checkForEndOfRound(tempRoom)
                    if (checkForEndOfRoundTemp === true || tempRoom.game.status == "ForceFinishedFolded" || tempRoom.game.status == "ForceFinishedAllIn") {
                        Sys.Game.CashGame.Texas.Controllers.PlayerProcess.progress(room);
                    }
                    room.currentPlayer = currentPlayerTemp;
                }
            }
          return true;
        } catch (error) {
          console.error("Error while fold action player :: ", error);
          return false;
        }
    }

    async Bet ( roomId, bet, hasRaised) {
       try {
        const remainingChips = this.chips - bet;
        const room = Sys.Rooms[roomId];
        console.log("Game Id----------- : " + room.game.id,room.game.gameNumber);
        console.log("Remaining Chips", room.game.gameNumber,this.chips,bet,remainingChips);
        if(parseFloat(remainingChips) < 0.05){
            console.log('You don\'t have enought chips --> ALL IN amount near to zero !!!',remainingChips);
            this.AllIn(roomId,true); //hasRaised
        }else{
            if (eval(parseFloat(this.chips).toFixed(2) ) > eval( parseFloat( bet).toFixed(2) ) ) {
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
                if(room.game.roundName == 'River'){
                    room.game.aggressorIdArray.push(this.id);
                }


                console.log("/*************************************/");
                console.log("My Raised Amount       : ",myRaisedAmount)
                console.log("Bet                    : ",bet)
                console.log("/*************************************/")


                let previousBalance = 0;
                let deductChips = parseFloat(bet);
                let afterBalance = 0;
                for (let i = 0; i < room.players.length; i += 1) {
                    if (this.id === room.players[i].id) {
                        previousBalance = parseFloat(room.players[i].chips);
                        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.gameInternalTransactions("Bet", room, this.id, bet, 0, i )
                        afterBalance = room.players[i].chips;
                        this.talked = true;
                        break;
                    }
                }
                let cards=" ";
                cards= room.game.board ? room.game.board.join(","): ""
                cards= cards ? cards.split(","):"";

                //Attemp to progress the game
                room.turnBet = {
                    action: Sys.Config.Texas.Bet, 
                    playerId: this.id, 
                    betAmount: parseFloat(bet), 
                    raisedAmount : myRaisedAmount, 
                    hasRaised: hasRaised, 
                    totalBetAmount:parseFloat(room.game.bets[room.currentPlayer])
                }
                room.game.history.push({
                    "time": new Date(),
                    "playerId": this.id,
                    "playerName": this.playerName,
                    "gameRound": room.game.roundName,
                    "betAmount": parseFloat( parseFloat( bet ).toFixed(4) ),
                    "totalBetAmount":  parseFloat( parseFloat( this.getTotalBet(roomId) ).toFixed(4) )+parseFloat( parseFloat( bet ).toFixed(4) ),
                    "playerAction": Sys.Config.Texas.Bet,
                    "totalPot": room.game.pot,
                    "boardCard":cards,
                    "hasRaised": true,  //hasRaised ,
                    "remaining": parseFloat( parseFloat( this.chips ).toFixed(4) )
                })
                
                const gameId = room.game.id;
                const gameNumber = room.game.gameNumber;

                const transactionData = {
                    user_id: this.id,
                    username: this.playerName,
                    gameId: gameId,
                    gameNumber: gameNumber,
                    tableId: room.id,
                    tableName: room.name,
                    chips: parseFloat(deductChips),
                    previousBalance: parseFloat(previousBalance),
                    afterBalance: parseFloat(afterBalance),
                    category: 'debit',
                    type: 'entry',
                    remark: 'Raise',
                    isTournament: 'No',
                    isGamePot: 'no'
                }
                await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionData);

                const gamePortData = await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.getSingleData({isGamePot: 'yes', gameId: gameId});
                const currentTotalChips = (parseFloat(gamePortData.afterBalance) + parseFloat(deductChips));

                const transactionDataPot = {
                    user_id: this.id,
                    username: this.playerName,
                    gameId: gameId,
                    gameNumber: gameNumber,
                    tableId: room.id,
                    tableName: room.name,
                    chips:  parseFloat(deductChips),
                    previousBalance: parseFloat(gamePortData.afterBalance),
                    afterBalance: parseFloat(currentTotalChips),
                    category: 'credit',
                    type: 'entry',
                    remark: 'Game Pot',
                    isTournament: 'No',
                    isGamePot: 'yes'
                }
                await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionDataPot);
                if(room){                
                    console.log("rooommm1111111texas111111111111111111111111111111111111111343")
                    let lastChips = parseFloat(currentTotalChips)
                    let clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult({club_id:room.id})
                    let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex((e => e.table_id == room.id))
                    let playerDetailsIndex = clubResultGetData.clubHandsDetails[tableDetailsIndex].players.findIndex(e=>e.playerId === this.id )
                    clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].lastChips = parseFloat(lastChips)	
                    await Sys.Game.Common.Services.clubService.updateClubDataResult({club_id:room.id},{clubHandsDetails:clubResultGetData['clubHandsDetails']});
                }
                const message = [{
                    playerName : "System",
                    message : `${this.playerName} raised amount ${bet}`
                }]
                Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashTexas, roomId);
                Sys.Game.CashGame.Texas.Controllers.PlayerProcess.progress(room);
            } else {
                console.log('You don\'t have enought chips --> ALL IN !!!');
                this.AllIn(roomId,false); //hasRaised
            }
        }

       } catch (error) {
        console.error("Error while bet action player :: ", error);
        return false;
       }
    }

    async Call ( roomId, hasRaised) {
        try {
            let playerRemainChips = 0;
            const room = Sys.Rooms[roomId];
            const maxBet =  parseFloat(this.getMaxBet(room.game.bets));
            for (let i = 0; i < room.players.length; i += 1) {
                if (this.id === room.players[i].id) {
                    if (room.game.bets[i] >= 0) {
                       playerRemainChips = maxBet - parseFloat(room.game.bets[i]);
                    }
                }
            }
    
            let previousBalance = 0;
            if (this.chips > playerRemainChips) {
                //Match the highest bet
                for (i = 0; i < room.players.length; i += 1) {
                    if (this.id === room.players[i].id) {
                        previousBalance = this.chips;
                        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.gameInternalTransactions("Call", room, this.id, playerRemainChips, maxBet, i )
                        this.talked = true;
                        // check for roundRaisedAmount if player calls on raised amount
                        this.roundRaisedAmount = ( room.turnBet.raisedAmount == undefined) ? 0 :  room.turnBet.raisedAmount;
                    }
                }
    
    
                //Attemp to progress the game
                let cards=" ";
                cards= room.game.board ? room.game.board.join(","): ""
                cards= cards ? cards.split(","):"";
                const oldRaisedAmount = room.turnBet.raisedAmount;
                room.turnBet = {
                    action: Sys.Config.Texas.Call, 
                    playerId: this.id, 
                    betAmount: parseFloat(playerRemainChips), 
                    raisedAmount : oldRaisedAmount, 
                    hasRaised: hasRaised, 
                    totalBetAmount:parseFloat(room.game.bets[room.currentPlayer])
                }
                room.game.history.push({
                    "time": new Date(),
                    "playerId": this.id,
                    "playerName": this.playerName,
                    "gameRound": room.game.roundName,
                    "betAmount": parseFloat( parseFloat( playerRemainChips ).toFixed(4) ),
                    "totalBetAmount": parseFloat( parseFloat( this.getTotalBet(roomId) ).toFixed(4) )+ parseFloat( parseFloat( playerRemainChips ).toFixed(4) ),
                    "playerAction": Sys.Config.Texas.Call,
                    "totalPot":room.game.pot,
                    "boardCard":cards,
                    "hasRaised":  hasRaised,
                    "remaining": parseFloat( parseFloat(this.chips).toFixed(4) )
                })
                const message = [{
                    playerName: "System",
                    message: `${this.playerName} Called Amount ${parseFloat(playerRemainChips).toFixed(2)}`
                }]
                Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashTexas, roomId);
                Sys.Game.CashGame.Texas.Controllers.PlayerProcess.progress(room);
                return true
            } else {
                console.log('You don\'t have enought chips -->(CALL) ALL IN !!!');
                return this.AllIn(roomId, hasRaised);
            }
        } catch (error) {
            console.error("Error while call action player :: ", error);
            return false;
            
        }
    }

    async AllIn(roomId, hasRaised) {
        try {
            console.log(`AllIn called with roomId: ${roomId}, hasRaised: ${hasRaised} for ${this.id}`);
            const room = Sys.Rooms[roomId];
            let allInValue = 0, myRaisedAmount = 0;
            const maxBet = parseFloat(this.getMaxBet(room.game.bets));
            const yourBetOld = parseFloat(room.game.bets[room.currentPlayer]);
            for (let i = 0; i < room.players.length; i += 1) {
                if (this.id === room.players[i].id) {
                    if (room.players[i].chips !== 0) {
                        allInValue = parseFloat(room.players[i].chips);
                        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.gameInternalTransactions("AllIn", room, this.id, room.players[i].chips, 0, i)
                        this.allIn = true;
                        this.talked = true;
    
                        // if (hasRaised == false && parseFloat(maxBet - yourBetOld) < allInValue) {
                        //     hasRaised = true;
                        // }
    
                        if (hasRaised == true) {
                            myRaisedAmount = parseFloat(allInValue - parseFloat(maxBet - yourBetOld));
                            let maxBetOnRaise = parseFloat(allInValue) + parseFloat(yourBetOld)
                            room.game.maxBetOnRaise = maxBetOnRaise;
                            console.log(`Player ${this.id} has raised. My raised amount: ${myRaisedAmount}, Max bet on raise: ${room.game.maxBetOnRaise}`);
                            // add to aggressor
                            if (room.game.roundName == 'River') {
                                room.game.aggressorIdArray.push(this.id);
                                console.log(`Aggressor added for River round: ${this.id}`);
                            }
                        } else {
                            myRaisedAmount = room.turnBet.raisedAmount;
                            room.game.isUnqualifiedRaise = true;
                            console.log(`Unqualified raise detected. isUnqualifiedRaise: ${room.game.isUnqualifiedRaise}`);
                        }
                    }else{
                        console.log("player don't have chips while all in");
                        // return false;
                    }
                    break;
                }
            }
    
            const cards = room.game?.board?.join(",") || "";
    
            room.turnBet = {
                action: Sys.Config.Texas.AllIn,
                playerId: this.id,
                betAmount: parseFloat(allInValue),
                raisedAmount: myRaisedAmount,
                hasRaised: hasRaised,
                totalBetAmount: parseFloat(room.game.bets[room.currentPlayer])
            }

            room.game.history.push({
                "time": new Date(),
                "playerId": this.id,
                "playerName": this.playerName,
                "gameRound": room.game.roundName,
                "betAmount": parseFloat(parseFloat(allInValue).toFixed(4)),
                "totalBetAmount": parseFloat(parseFloat(this.getTotalBet(roomId)).toFixed(4)) + parseFloat(parseFloat(allInValue).toFixed(4)),
                "playerAction": Sys.Config.Texas.AllIn,
                "totalPot": room.game.pot,
                "boardCard": cards,
                "hasRaised": hasRaised,
                "remaining": parseFloat(parseFloat(this.chips).toFixed(4))
            })
            const message = [{
                playerName: "System",
                message: `${this.playerName} AllIn Amount ${parseFloat(allInValue).toFixed(2)}`
            }]
            Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashTexas, roomId);
            Sys.Game.CashGame.Texas.Controllers.PlayerProcess.progress(room);
            return true;
        } catch (error) {
            console.error("Error while all in action player :: ", error);
            return false;
        }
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
module.exports = Player
