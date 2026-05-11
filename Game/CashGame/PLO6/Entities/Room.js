const Sys = require("../../../../Boot/Sys");
class Room {
  constructor(
    id,
    tableType,
    currencyType,
    name,
    smallBlind,
    bigBlind,
    dealerIndex,
    smallBlindIndex,
    bigBlindIndex,
    minPlayers,
    maxPlayers,
    minBuyIn,
    maxBuyIn,
    type,
    gameLimit,
    status,
    dealer,
    players,
    gameWinners,
    gameLosers,
    turnBet,
    game,
    currentPlayer,
    rackPercent,
    rackAmount,
    expireTime,
    owner,
    tableNumber,
    timerStart,
    limit,
    gameType,
    isCashGame,
    otherData,
    isTournamentTable,
    tournamentType,
    tournament,
    oldPlayers,
    lastFoldedPlayerIdArray,
    tempStatus,
    oldDealerIndex,
    oldSmallBlindIndex,
    oldBigBlindIndex,
    waitingPlayers,
    turnTime,
    allPlayerCurrency,
    runItTwice,
    straddle,
    queue,
    straddleIndex,
    straddleEventTriggered,
    waitingList,
    availableSeats,
    muck,
    smartBotActive
  ) {
    this.id = id;
    this.tableType = tableType;
    this.currencyType = currencyType;
    this.name = name;
    this.smallBlind = smallBlind;
    this.bigBlind = bigBlind;
    this.dealerIndex = dealerIndex;
    this.smallBlindIndex = smallBlindIndex;
    this.bigBlindIndex = bigBlindIndex;
    this.minPlayers = minPlayers;
    this.maxPlayers = maxPlayers;
    this.minBuyIn = minBuyIn;
    this.maxBuyIn = maxBuyIn;
    this.type = type;
    this.gameLimit = gameLimit;
    this.status = status ? status : "Waiting";

    //Track the dealer position between games
    this.dealer = -1;
    if (dealer) {
      this.dealer = dealer;
    }
    this.players = [];
    if (players && Array.isArray(players)) {
      this.players = [];
      for (let i = 0; i < players.length; i++) {
        this.players.push(
          new Sys.Game.CashGame.PLO6.Entities.Player().createObject(players[i])
        );
      }
    }
    this.gameWinners = [];
    if (gameWinners && Array.isArray(gameWinners)) {
      this.gameWinners = gameWinners;
    }
    this.gameLosers = [];
    if (gameLosers) {
      for (let i = 0; i < gameLosers.length; i++) {
        this.gameLosers.push(
          new Sys.Game.CashGame.PLO6.Entities.Player().createObject(gameLosers[i])
        );
      }
    }
    this.turnBet = {};
    if (turnBet) {
      this.turnBet = turnBet;
    }
    // other variables
    this.game = null;

    if (game) {
      this.game = new Sys.Game.CashGame.PLO6.Entities.Game().createObject(game);
    }

    this.currentPlayer = currentPlayer;
    this.rackPercent = rackPercent;
    this.rackAmount = rackAmount;
    this.expireTime = expireTime;
    this.owner = owner;
    this.tableNumber = tableNumber;
    this.timerStart = timerStart;
    this.limit = limit;
    this.gameType = gameType;
    this.isCashGame = isCashGame;
    this.otherData = otherData;
    this.isTournamentTable = isTournamentTable;
    this.tournamentType = tournamentType;
    this.tournament = tournament;
    this.oldPlayers = [];
    this.allPlayerCurrency = [];
    if (allPlayerCurrency && Array.isArray(allPlayerCurrency)) {
      this.allPlayerCurrency = allPlayerCurrency;
    }
    if (oldPlayers && Array.isArray(oldPlayers)) {
      this.oldPlayers = [];
      for (let i = 0; i < oldPlayers.length; i++) {
        this.oldPlayers.push(
          new Sys.Game.CashGame.PLO6.Entities.Player().createObject(oldPlayers[i])
        );
      }
    }
    this.lastFoldedPlayerIdArray = [];
    if (lastFoldedPlayerIdArray && Array.isArray(lastFoldedPlayerIdArray)) {
      this.lastFoldedPlayerIdArray = lastFoldedPlayerIdArray;
    }
    //this.previousGameNumber = previousGameNumber;
    //this.previousGameId = previousGameId;
    this.tempStatus = tempStatus ? tempStatus : "Waiting";
    this.oldDealerIndex = oldDealerIndex;
    this.oldSmallBlindIndex = oldSmallBlindIndex;
    this.oldBigBlindIndex = oldBigBlindIndex;
    this.runItTwice = runItTwice;
    this.straddle = straddle;
    this.queue = queue;
    this.straddleIndex = null;
    this.straddleEventTriggered = straddleEventTriggered;
    this.waitingList = [];
    this.availableSeats = [];
    this.muck = muck;
    this.waitingPlayers = [];
    if (waitingPlayers && Array.isArray(waitingPlayers)) {
      this.waitingPlayers = [];
      for (let i = 0; i < waitingPlayers.length; i++) {
        this.waitingPlayers.push(
          new Sys.Game.CashGame.PLO6.Entities.Player().createObject(waitingPlayers[i])
        );
      }
    }
    (this.turnTime = turnTime), this, (smartBotActive = smartBotActive);
  }

  createObject(room) {
    return new Room(
      room.id,
      room.tableType,
      room.currencyType,
      room.name,
      room.smallBlind,
      room.bigBlind,
      room.dealerIndex,
      room.smallBlindIndex,
      room.bigBlindIndex,
      room.minPlayers,
      room.maxPlayers,
      room.minBuyIn,
      room.maxBuyIn,
      room.type,
      room.gameLimit,
      room.status,
      room.dealer,
      room.players,
      room.gameWinners,
      room.gameLosers,
      room.turnBet,
      room.game,
      room.currentPlayer,
      room.rackPercent,
      room.rackAmount,
      room.expireTime,
      room.owner,
      room.tableNumber,
      room.timerStart,
      room.limit,
      room.gameType,
      room.isCashGame,
      room.otherData,
      room.isTournamentTable,
      room.tournamentType,
      room.tournament,
      room.oldPlayers,
      room.lastFoldedPlayerIdArray,
      //room.previousGameNumber,
      //room.previousGameId,
      room.tempStatus,
      room.oldDealerIndex,
      room.oldSmallBlindIndex,
      room.oldBigBlindIndex,
      room.waitingPlayers,
      room.turnTime,
      room.allPlayerCurrency,
      room.runItTwice,
      room.straddle,
      room.queue,
      room.straddleIndex,
      room.straddleEventTriggered,
      room.waitingList,
      room.availableSeats,
      room.muck,
      room.smartBotActive
    );
  }

  /*
   * Helper Methods Public
   */
  toJson() {
    const room = {
      id: this.id,
      tableType: this.tableType,
      currencyType: this.currencyType,
      name: this.name,
      smallBlind: this.smallBlind,
      bigBlind: this.bigBlind,
      dealerIndex: this.dealerIndex,
      smallBlindIndex: this.smallBlindIndex,
      bigBlindIndex: this.bigBlindIndex,
      minPlayers: this.minPlayers,
      maxPlayers: this.maxPlayers,
      minBuyIn: this.minBuyIn,
      maxBuyIn: this.maxBuyIn,
      type: this.type,
      gameLimit: this.gameLimit,
      status: this.status,
      dealer: this.dealer,
      turnBet: this.turnBet,
      players: [],
      gameWinners: this.gameWinners,
      gameLosers: [],
      game: null,
      currentPlayer: this.currentPlayer,
      rackPercent: this.rackPercent,
      rackAmount: this.rackAmount,
      expireTime: this.expireTime,
      owner: this.owner,
      tableNumber: this.tableNumber,
      timerStart: this.timerStart,
      limit: this.limit,
      gameType: this.gameType,
      isCashGame: this.isCashGame,
      otherData: this.otherData,
      isTournamentTable: this.isTournamentTable,
      tournamentType: this.tournamentType,
      tournament: this.tournament,
      oldPlayers: [],
      lastFoldedPlayerIdArray: [],
      //previousGameNumber: this.previousGameNumber,
      //previousGameId: this.previousGameId,
      tempStatus: this.tempStatus,
      oldDealerIndex: this.oldDealerIndex,
      oldSmallBlindIndex: this.oldSmallBlindIndex,
      oldBigBlindIndex: this.oldBigBlindIndex,
      waitingPlayers: [],
      turnTime: this.turnTime,
      allPlayerCurrency: this.allPlayerCurrency,
      runItTwice: this.runItTwice,
      straddle: this.straddle,
      queue: this.queue,
      straddleIndex: this.straddleIndex,
      straddleEventTriggered: this.straddleEventTriggered,
      waitingList: [],
      availableSeats: [],
      muck: this.muck,
      smartBotActive: this.smartBotActive,
    };
    if (this.players.length > 0) {
      this.players.forEach(function (player) {
        room.players.push(
          new Sys.Game.CashGame.PLO6.Entities.Player().createObject(player)
        );
      });
    }
    if (this.gameLosers.length > 0) {
      this.gameLosers.forEach(function (player) {
        room.gameLosers.push(
          new Sys.Game.CashGame.PLO6.Entities.Player().createObject(player)
        );
      });
    }
    if (this.game) {
      room.game = this.game.toJson();
    }
    if (this.oldPlayers.length > 0) {
      this.oldPlayers.forEach(function (player) {
        room.oldPlayers.push(
          new Sys.Game.CashGame.PLO6.Entities.Player().createObject(player)
        );
      });
    }
    if (this.waitingPlayers.length > 0) {
      this.waitingPlayers.forEach(function (player) {
        room.waitingPlayers.push(
          new Sys.Game.CashGame.PLO6.Entities.Player().createObject(player)
        );
      });
    }
    return room;
  }
  // newRound helper
  getHandForPlayerName(playerName) {
    for (let i in this.players) {
      if (this.players[i].playerName === playerName) {
        return this.players[i].cards;
      }
    }
    return [];
  }

  getDeal() {
    return this.game.board;
  }

  getDealer() {
    return this.players[this.dealerIndex];
  }

  getSmallBliendPlayer() {
    return this.players[this.smallBlindIndex];
  }

  getBigBliendPlayer() {
    return this.players[this.bigBlindIndex];
  }

  getStraddlePlayer() {
    return this.players[this.straddleIndex];
  }

  getCurrentPlayer() {
    return this.players[this.currentPlayer];
  }

  getPlayerById(id) {
    let player = null;
    for (let i = 0; i < this.players.length; i++) {
      if (id == this.players[i].id) {
        player = this.players[i];
        break;
      }
    }
    return player;
  }

  getWaitingPlayerById(id) {
    return this.waitingPlayers.find(player => player.id === id) || null;
  }

  getPreviousPlayerAction() {
    return this.turnBet;
  }

  // Player actions: Check(), Fold(), Bet(bet), Call(), AllIn()
  check(id, hasRaised) {
    console.log("Action Called :: [-CHECK-] ");
    const currentPlayer = this.currentPlayer;
    if (currentPlayer >= 0 && id === this.players[currentPlayer]?.id) {
      this.players[currentPlayer].Check(this.id, hasRaised);
      return true;
    } else {
      // todo: check if something went wrong ( not enough money or things )
      Sys.Log.info("wrong user has made a move");
      return false;
    }
  }

  fold(id, hasRaised) {
    console.log("Action Called :: [-FOLD-] ");
    const currentPlayer = this.currentPlayer;
    if (currentPlayer >= 0 && id === this.players[currentPlayer]?.id) {
      this.players[currentPlayer].Fold(this.id, hasRaised);
      return true;
    } else {
      Sys.Log.info("wrong user has made a move");
      return false;
    }
  }

  call(id, hasRaised) {
    console.log("Action Called :: [-CALL-] ",this.currentPlayer);
    const currentPlayer = this.currentPlayer;
    if (currentPlayer >= 0 && id === this.players[currentPlayer]?.id) {
      this.players[currentPlayer].Call(this.id, hasRaised);
      return true;
    } else {
      Sys.Log.info("wrong user has made a move");
      return false;
    }
  }

  bet(id, amt, hasRaised) {
    console.log("Action Called :: [-BET-] ", hasRaised, amt);
    const currentPlayer = this.currentPlayer;
    if (currentPlayer >= 0 && id === this.players[currentPlayer]?.id) {
      this.players[currentPlayer].Bet(this.id, amt, hasRaised);
      return true;
    } else {
      console.log("wrong user has made a move");
      return false;
    }
  }

  AllIn(id, hasRaised) {
    console.log("Action Called :: [-ALLIN-] ");
    const currentPlayer = this.currentPlayer;
    if (currentPlayer >= 0 && id === this.players[currentPlayer]?.id) {
      this.players[currentPlayer].AllIn(this.id, hasRaised);
      return true;
    } else {
      console.log("wrong user has made a move");
      return false;
    }
  }

  getWinners() {
    return this.gameWinners;
  }

  getLosers() {
    return this.gameLosers;
  }

  getAllHands() {
    const all = this.losers.concat(this.players);
    const allHands = [];
    for (const i in all) {
      allHands.push({
        playerName: all[i].playerName,
        chips: all[i].chips,
        hand: all[i].cards,
      });
    }
    return allHands;
  }

  AddPlayer(
    id,
    socketId,
    playerName,
    avatar,
    profilePicUrl,
    fb_avatar,
    chips,
    seatIndex,
    autoBuyin,
    isBot,
    subscribeTime,
    longitude,
    latitude,
    waitForBigBlindCheckbox,
    waitForBigBlindCheckboxValue,
    uniqId,
    sessionId,
    isSuperPlayer,
    extraTimer,
    isExtraTimeActive,
    isCasinoPlayer = false,
    casinoId = '',
    characterData,
    cardSeen,
  ) {
    let room = this;
    console.log("AddPlayer room.minBuyIn: ", room.minBuyIn);
    if (chips >= room.minBuyIn) {
      let player = new Sys.Game.CashGame.PLO6.Entities.Player(
        id,
        socketId,
        seatIndex,
        playerName,
        avatar,
        profilePicUrl,
        fb_avatar,
        "Waiting",
        parseFloat(chips),
        0,
        parseFloat(chips),
        false,
        false,
        false,
        [],
        autoBuyin,
        0,
        isBot,
        false,
        false,
        false,
        false,
        null,
        null,
        subscribeTime,
        false,
        false,
        false,
        0,
        false,
        false,
        false,
        false,
        longitude,
        latitude,
        0,
        waitForBigBlindCheckbox,
        waitForBigBlindCheckboxValue,
        false,
        uniqId,
        sessionId,
        false,
        false,
        isSuperPlayer,
        extraTimer,
        isExtraTimeActive,
        isCasinoPlayer,
        casinoId,
        characterData,
        cardSeen,
      );
      console.log("Player -> :", player);
      this.players.push(player);
    }
    return room; // Return Room
  }

  waitingAddPlayer(
    id,
    socketId,
    playerName,
    avatar,
    profilePicUrl,
    fb_avatar,
    chips,
    seatIndex,
    autoBuyin,
    isBot,
    subscribeTime,
    longitude,
    latitude,
    waitForBigBlindCheckbox,
    waitForBigBlindCheckboxValue,
    uniqId,
    sessionId,
    isSuperPlayer,
    extraTimer,
    isExtraTimeActive,
    isCasinoPlayer = false,
    casinoId = '',
    characterData,
    cardSeen,
  ) {
    let room = this;
    console.log("AddPlayer room.minBuyIn: ", room.minBuyIn);
    if (chips >= room.minBuyIn) {
      let waitingPlayer = new Sys.Game.CashGame.PLO6.Entities.Player(
        id,
        socketId,
        seatIndex,
        playerName,
        avatar,
        profilePicUrl,
        fb_avatar,
        "Waiting",
        parseFloat(chips),
        0,
        parseFloat(chips),
        false,
        false,
        false,
        [],
        autoBuyin,
        0,
        isBot,
        false,
        false,
        false,
        false,
        null,
        null,
        subscribeTime,
        false,
        false,
        false,
        0,
        false,
        false,
        false,
        false,
        longitude,
        latitude,
        0,
        waitForBigBlindCheckbox,
        waitForBigBlindCheckboxValue,
        false,
        uniqId,
        sessionId,
        false,
        false,
        isSuperPlayer,
        extraTimer,
        isExtraTimeActive,
        isCasinoPlayer,
        casinoId,
        characterData,
        cardSeen,
      );
      console.log("Waiting Player -> :", waitingPlayer);
      this.waitingPlayers.push(waitingPlayer);

      this.waitingPlayers.sort(function (a, b) {
        return a.seatIndex - b.seatIndex;
      });
    }
    return room; // Return Room
  }

  removePlayer(id) {
    for (let i in this.players) {
      if (this.players[i].id === id) {
        this.players[i].status = "Left";
        this.players[i].Fold(this.id, false); // Set hasRais False
      }
    }
  }

  async StartGame() {
    try {
      console.log("/$$$$$$$$$$$$$$$$$$NEW GAME START$$$$$$$$$$$$$$$$$$$$$$$$/");
      console.log("||  PLO6 ROOM ");
      console.log("/$$$$$$$$$$$$$$$$$$NEW GAME START$$$$$$$$$$$$$$$$$$$$$$$$/");
  
      console.log(`Players in Room Before StartGame :: ${this.id}`,JSON.stringify(this.players,null,2),JSON.stringify(this.waitingPlayers,null,2));
      let playingCounter = 0;
      let playingKey = 0;
      this.allPlayerCurrency = [];
      this.otherData.isPreventMultipleTurn = false;
      this.straddleIndex = null;
      this.straddleEventTriggered = false;
      this.otherData.isCardDistributed = false;
      this.otherData.leaveRoom = false;
      this.otherData.isRoundCompleted = false;
      for (let w = this.waitingPlayers.length - 1; w >= 0; w--) {
        if (
          this.waitingPlayers[w].waitForBigBlindCheckbox == true &&
          this.waitingPlayers[w].waitForBigBlindCheckboxValue == false
        ) {
          this.waitingPlayers[w].waitForBigBlindCheckbox = false;
          this.players.push(...this.waitingPlayers.splice(w, 1));
        }
      }
      for (let p = 0; p < this.waitingPlayers.length; p++) {
        if (
          this.waitingPlayers[p].status == "Waiting" &&
          this.waitingPlayers[p].waitForBigBlindCheckbox == true &&
          this.waitingPlayers[p].waitForBigBlindCheckboxValue == true
        ) {
          this.allPlayerCurrency.push({
            id: this.waitingPlayers[p].id,
            playerName: this.waitingPlayers[p].playerName,
            uniqId: this.waitingPlayers[p].uniqId,
            sessionId: this.waitingPlayers[p].sessionId,
            chips:
              parseFloat(this.waitingPlayers[p].chips) +
              parseFloat(this.waitingPlayers[p].extraChips),
            status: this.waitingPlayers[p].status,
          });
        }
      }

      let checkSmartBotActive = false;
      for (let p = this.players.length - 1; p >= 0; p--) {
        if (this.players[p].isBot && this.players[p].status == "Playing" && this.players[p].chips > 0) {
          let botPlayer = await Sys.Game.CashGame.PLO6.Services.PlayerServices.getById(this.players[p].id);
          console.log("botPlayer", botPlayer.id);
          if (this.players[p].chips <= botPlayer.botData.lowerLimit) {
            this.players[p].smartBotActive = true;
            checkSmartBotActive = true;
          } else if (this.players[p].chips >= botPlayer.botData.upperLimit) {
            this.players[p].smartBotActive = false;
            checkSmartBotActive = false;
          }

          if (this.players[p].smartBotActive == null) {
            this.players[p].smartBotActive = false;
          }
        }
        if (
          this.players[p].status == "Waiting" &&
          this.players[p].waitForBigBlindCheckbox == true &&
          this.players[p].waitForBigBlindCheckboxValue == true
        ) {
          this.waitingPlayers.push(this.players[p]);
          this.allPlayerCurrency.push({
            id: this.players[p].id,
            playerName: this.players[p].playerName,
            uniqId: this.players[p].uniqId,
            sessionId: this.players[p].sessionId,
            chips:
              parseFloat(this.players[p].chips) +
              parseFloat(this.players[p].extraChips),
            status: this.players[p].status,
          });
          this.players.splice(p, 1);
        }else if(
          this.players[p].status == "Waiting" &&
          this.players[p].waitForBigBlindCheckboxValue == false
        ){
          this.players[p].waitForBigBlindCheckbox = false;
          this.players[p].waitForBigBlindCheckboxValue = false
        }
      }

      this.smartBotActive = checkSmartBotActive;
      await this.sbBb(this);

      for (const player of this.players) {
        if (player.status == "Waiting") {
          player.status = "Playing";
        }
        player.considerLeftedPlayer = false;
        player.runItTwice = false;
      }

      console.log("room players while starting game",this.players.length,this.waitingPlayers.length);
      console.log("/************** Removed Left Player ***********************/");
      console.log("room.allPlayerCurrency", this.allPlayerCurrency.length);
      for (let i = this.players.length - 1; i >= 0; i--) {
        const player = this.players[i];
        let date = new Date();
        let timestamp1 = date.getTime();
        // player.cardSeen = false;
        let sessionId = player.uniqId + "-" + this.tableNumber + "-" + timestamp1;
        if (player.status == "Left") {
          console.log("Removed Name  : ",player.playerName,player.id);
          player.sitOutNextHand = false;
          player.sitOutNextBigBlind = false;
          player.defaultActionCount = 0;
          player.oldPlayerLeftTime = new Date();
          player.considerLeftedPlayer = false;
          console.log("player.isAllinPlayersChipsAssigned in game finish",player.isAllinPlayersChipsAssigned);
          if (player.isAllinPlayersChipsAssigned == false && player.status == "Left") {
            await Sys.Game.CashGame.Texas.Controllers.PlayerController.assignCashToPlayers(
              this,
              player.id,
              false
            );
          }

          const dataPlayer = await Sys.Game.CashGame.PLO6.Services.PlayerServices.getById(player.id);

          if (
            dataPlayer &&
            player.isAllinPlayersChipsAssigned == false
          ) {
            console.log(`Chips for ${player?.playerName}`, dataPlayer.chips, player.chips,player.extraChips);

            let chips = 0;
            if (player.extraChips > 0) {
              chips =
                parseFloat(dataPlayer.chips) +
                parseFloat(player.chips) +
                parseFloat(player.extraChips);
              let traNumber = +new Date();
              await Sys.Game.CashGame.PLO6.Services.ChipsServices.insertData(
                {
                  sessionId: player.sessionId,
                  uniqId: player.uniqId,
                  username: player.username,
                  user_id: player.id,
                  chips: parseFloat(player.chips),
                  previousBalance:
                    parseFloat(dataPlayer.chips) +
                    parseFloat(player.extraChips),
                  afterBalance:
                    parseFloat(dataPlayer.chips) +
                    parseFloat(player.extraChips) +
                    parseFloat(player.chips),
                  type: "leftChips",
                  remark: "game left",
                  transactionNumber: "DEP-" + traNumber,
                  category: "credit",
                }
              );

              await updateClubData(this,player);

              player.sessionId = sessionId;
              await Sys.Game.CashGame.PLO6.Services.PlayerServices.update(
                player.id,
                { chips: chips, extraChips: 0 }
              );
              traNumber = +new Date();
              await Sys.Game.CashGame.PLO6.Services.ChipsServices.insertData(
                {
                  sessionId: sessionId,
                  uniqId: player.uniqId,
                  username: player.username,
                  chips: parseFloat(
                    parseFloat(player.chips) +
                    parseFloat(player.extraChips)
                  ),
                  previousBalance:
                    parseFloat(dataPlayer.chips) +
                    parseFloat(player.extraChips) +
                    parseFloat(player.chips),
                  afterBalance:
                    parseFloat(dataPlayer.chips) -
                    parseFloat(player.chips) +
                    parseFloat(player.extraChips),
                  type: "addChips",
                  user_id: player.id,
                  transactionNumber: "DE-" + traNumber,
                  remark: "re Buy-in add chips",
                  category: "debit",
                }
              );
              traNumber = +new Date();
              await Sys.Game.CashGame.PLO6.Services.ChipsServices.insertData(
                {
                  sessionId: player.sessionId,
                  uniqId: player.uniqId,
                  username: player.username,
                  user_id: player.id,
                  chips:
                    parseFloat(player.extraChips) +
                    parseFloat(player.chips),
                  previousBalance: dataPlayer.chips,
                  afterBalance: parseFloat(chips),
                  type: "leftChips",
                  remark: "game left",
                  transactionNumber: "DEP-" + traNumber,
                  category: "credit",
                }
              );
              player.extraChips = 0;
            } else {
              chips = parseFloat(dataPlayer.chips) + parseFloat(player.chips);
              await Sys.Game.CashGame.PLO6.Services.PlayerServices.update(
                player.id,
                { chips: chips }
              );
              let traNumber = +new Date();
              await Sys.Game.CashGame.PLO6.Services.ChipsServices.insertData(
                {
                  sessionId: player.sessionId,
                  uniqId: player.uniqId,
                  username: player.username,
                  user_id: player.id,
                  chips: parseFloat(player.chips),
                  previousBalance: dataPlayer.chips,
                  afterBalance: parseFloat(chips),
                  type: "leftChips",
                  remark: "game left",
                  transactionNumber: "DEP-" + traNumber,
                  category: "credit",
                }
              );

              await updateClubData(this,player);
            }
          }

          if (
            player.status == "Left" &&
            player.isAllinPlayersChipsAssigned == true
          ) {
            if (this.oldPlayers && this.oldPlayers.length > 0) {
              const index = this.oldPlayers.findIndex(
                (e) => e.id === player.id
              );
              if (index === -1) {
                this.oldPlayers.push(player.toJson());
              } else {
                this.oldPlayers[index] = player.toJson();
              }
            } else {
              this.oldPlayers = [];
              this.oldPlayers.push(player.toJson());
            }
            console.log("remove player from playerArray in startGame",player.id);
            this.players.splice(i, 1);
          }
        }
      }

      for (let j = this.waitingPlayers.length - 1; j >= 0; j--) {
        if (this.waitingPlayers[j].status == "Left") {
          console.log("Removed Name Waiting player in room : ",
            this.waitingPlayers[j].playerName,
            this.waitingPlayers[j].id
          );
          this.waitingPlayers[j].sitOutNextHand = false;
          this.waitingPlayers[j].sitOutNextBigBlind = false;
          this.waitingPlayers[j].defaultActionCount = 0;
          this.waitingPlayers[j].oldPlayerLeftTime = new Date();
          this.waitingPlayers[j].considerLeftedPlayer = false;
          this.waitingPlayers[j].waitForBigBlindCheckbox = false;
          this.waitingPlayers[j].waitForBigBlindCheckboxValue = false;

          if (
            this.waitingPlayers[j].isAllinPlayersChipsAssigned == false &&
            this.waitingPlayers[j].status == "Left"
          ) {
            await Sys.Game.CashGame.Texas.Controllers.PlayerController.assignCashToWaitingPlayers(
              this,
              this.waitingPlayers[j].id,
              false
            );
          }

          if (
            this.waitingPlayers[j].status == "Left" &&
            this.waitingPlayers[j].isAllinPlayersChipsAssigned == true
          ) {
            if (this.oldPlayers && this.oldPlayers.length > 0) {
              const index = this.oldPlayers.findIndex(
                (e) => e.id === this.waitingPlayers[j].id
              );
              if (index === -1) {
                this.oldPlayers.push(this.waitingPlayers[j].toJson());
              } else {
                this.oldPlayers[index] = this.waitingPlayers[j].toJson();
              }
            } else {
              this.oldPlayers = [];
              this.oldPlayers.push(this.waitingPlayers[j].toJson());
            }
            console.log("remove WaitingPlayer from playerArray in startGame ",this.waitingPlayers[j]?.id);
            this.waitingPlayers.splice(j, 1);
          }
        }
      }
      console.log("/**************************************************/");

      let remainPlayerArray = [];
      for (let i = 0; i < this.players.length; i += 1) {
        if (
          this.players[i].status != "Ideal" &&
          this.players[i].status != "Left" &&
          this.players[i].status != "Waiting"
        ) {
          remainPlayerArray.push(this.players[i]);
        }
      }

      // Player Sort By SeatIndex.
      remainPlayerArray.sort(function (a, b) {
        return a.seatIndex - b.seatIndex;
      });

      for (let i = 0; i < this.players.length; i += 1) {
        if (this.players[i].status == "Ideal") {
          remainPlayerArray.push(this.players[i]);
        }
      }
      // Set New Player Arrray : last all Players  Ideals

      console.log(`Final players to play game in room ${this.id}`,JSON.stringify(remainPlayerArray,null,2));
      
      this.players = remainPlayerArray;

      await Sys.Game.CashGame.PLO6.Services.RoomServices.update(this);

      let playersLength = await this.roomPlayerLength();
      console.log("BEFORE",this.players.length, this.waitingPlayers.length, playersLength);
      if (playersLength == 1 && this.waitingPlayers.length > 0) {
        for (let j = 0; j < this.waitingPlayers.length; j++) {
          this.waitingPlayers[j].status = "Playing";
          this.players.splice(
            this.players.findIndex((x) => x.status == "Ideal"),
            0,
            this.waitingPlayers[j]
          );
        }
        this.waitingPlayers = [];
      }
      playersLength = await this.roomPlayerLength();
      console.log(
        "ROOM AFTER UPDATE",
        this.players.length,
        this.waitingPlayers.length,
        playersLength
      );

      await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.gameInternalTransactions(
        "playerAddChipsOnGameStart",
        this,
        null,
        0,
        0,
        0
      );

      for (let i = 0; i < this.players.length; i++) {
        let date = new Date();
        let timestamp1 = date.getTime();
        let sessionId =
          this.players[i].uniqId + "-" + this.tableNumber + "-" + timestamp1;
        if (
          this.players[i].status != "Left" &&
          this.players[i].extraChips != 0
        ) {
          let dataPlayer = await Sys.Game.CashGame.PLO6.Services.PlayerServices.getById(this.players[i].id);
          let traNumber = +new Date();
          await Sys.Game.CashGame.PLO6.Services.ChipsServices.insertData({
            sessionId: this.players[i].sessionId,
            uniqId: this.players[i].uniqId,
            username: this.players[i].playerName,
            user_id: this.players[i].id,
            chips: parseFloat(this.players[i].chips),
            previousBalance:
              parseFloat(dataPlayer.chips) +
              parseFloat(this.players[i].extraChips),
            afterBalance:
              parseFloat(dataPlayer.chips) +
              parseFloat(this.players[i].chips) +
              parseFloat(this.players[i].extraChips),
            type: "leftChips",
            remark: "game left",
            transactionNumber: "DEP-" + traNumber,
            category: "credit",
          });

          await updateClubData(this,this.players[i]);

          this.players[i].chips = parseFloat(this.players[i].chips) + parseFloat(this.players[i].extraChips); // Add Rebuyin Chips to Orignal Account.
          this.players[i].sessionId = sessionId;
          traNumber = +new Date();
          await Sys.Game.CashGame.PLO6.Services.ChipsServices.insertData({
            sessionId: this.players[i].sessionId,
            uniqId: this.players[i].uniqId,
            username: this.players[i].playerName,
            chips: this.players[i].chips,
            user_id: this.players[i].id,
            previousBalance:
              parseFloat(dataPlayer.chips) +
              parseFloat(this.players[i].chips),
            afterBalance:
              parseFloat(dataPlayer.chips) +
              parseFloat(this.players[i].chips) -
              parseFloat(this.players[i].chips),
            type: "addChips",
            transactionNumber: "DE-" + traNumber,
            remark: "re Buy-in add chips",
            category: "debit",
          });

          //insert club data
          let clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult(
            { club_id: this.id }
          );
          let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex(
            (e) => e.table_id == this.id
          );
          let playerDetailsIndex = clubResultGetData.clubHandsDetails[tableDetailsIndex].players.findIndex((e) => e.playerId === this.players[i].id);
          clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].buyin =
          parseFloat(clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].buyin) + parseFloat(this.players[i].extraChips);
          await Sys.Game.Common.Services.clubService.updateClubDataResult(
            { club_id: this.id },
            { clubHandsDetails: clubResultGetData["clubHandsDetails"] }
          );
          //clubdata inserted

          console.log("| Name  : ", this.players[i].playerName);
          console.log("| Extra Chips : ", this.players[i].extraChips);
          console.log("| Chips : ", this.players[i].chips);

          this.players[i].entryChips = parseFloat(this.players[i].entryChips) + parseFloat(this.players[i].extraChips);
          this.players[i].extraChips = 0;
          if (
            this.players[i].status != "Ideal" &&
            this.players[i].status != "Waiting"
          ) {
            this.players[i].status = "Playing";
            this.players[i].idealPlayer = false;
          }
        }
      }

      // Select Dealer/SB/BB
      if (playersLength >= this.minPlayers) {
        await this.roomDealerPositionSet(this, false);
      } else {
        clearTimeout(Sys.Timers[this.id]);
        clearInterval(Sys.Timers[this.id]);
        console.log("removed error", this.game, playersLength);
        this.status = "Finished";
        this.game = null;
        this.timerStart = false;
        console.log("Minimum player not found while calculating dealer position");
        await Sys.Game.CashGame.PLO6.Services.RoomServices.update(this);
        return false;
      }

      console.log("--------------------Bib Blind Remove----------------------------------");
      console.log("---", this.players[this.bigBlindIndex].playerName);
      console.log("----------------------------------------------------------------------");

      console.log("--------------------Smalll Bliende----------------------------------");
      console.log("---", this.players[this.smallBlindIndex].playerName);
      console.log("----------------------------------------------------------------------");

      if (this.players[this.bigBlindIndex].sitOutNextBigBlind == true) {
        console.log("--------------------IN Big Blind Remove----------------------------------");
        console.log("---", this.players[this.bigBlindIndex].playerName);
        console.log("----------------------------------------------------------------------");

        this.gameLosers.push(this.players[this.bigBlindIndex]);

        this.players[this.bigBlindIndex].status = "Ideal";
        this.players[this.bigBlindIndex].idealTime =
        this.players[this.bigBlindIndex].idealTime == null? new Date().getTime(): this.players[this.bigBlindIndex].idealTime;
        let idealRemoveAt = this.players[this.bigBlindIndex].chips > 0 ? 10 : 1; // if bankrupt then will remove in 1 minutes otherwise 10 minutes
        let dueSeconds = await Sys.Helper.Poker.getSecondsDiffDynamic(this.players[this.bigBlindIndex].idealTime,idealRemoveAt);
        console.log("dueSeconds", dueSeconds);
        if (dueSeconds instanceof Error) {
          dueSeconds = 300;
        }
        Sys.Io.of(Sys.Config.Namespace.CashPLO6)
        .to(this.id)
        .emit("onIdealPlayer", {
          playerId: this.players[this.bigBlindIndex].id,
          status: true,
          roomId: this.id,
          dueSeconds: dueSeconds,
          startTime: await dateConvert(
            this.players[this.bigBlindIndex].idealTime
          ),
          currentTime: await dateConvert(new Date(Date.now())),
        });
        // Big Blind Remove So Find New Big Blind Player.
        this.players[this.bigBlindIndex].defaultActionCount = 3;
        let remainPlayerArray = [];
        for (let i = 0; i < this.players.length; i += 1) {
          if (
            this.players[i].status != "Ideal" &&
            this.players[i].status != "Waiting"
          ) {
            remainPlayerArray.push(this.players[i]);
          }
        }
        if (remainPlayerArray.length == 1 && this.waitingPlayers.length > 0) {
          for (let i = 0; i < this.waitingPlayers.length; i++) {
            this.waitingPlayers[i].status = "Playing";
            remainPlayerArray.push(this.waitingPlayers[i]);
          }
          this.waitingPlayers = [];
        }
        // Player Sort By SeatIndex.
        remainPlayerArray.sort(function (a, b) {
          return a.seatIndex - b.seatIndex;
        });

        for (let i = 0; i < this.players.length; i += 1) {
          if (this.players[i].status == "Ideal") {
            remainPlayerArray.push(this.players[i]);
          }
        }
        // Set New Player Arrray : last all Players  Ideals
        console.log(`Final Players to play game in Room : ${this.id}`,JSON.stringify(remainPlayerArray,null,2), this.waitingPlayers);
        this.players = remainPlayerArray;

        await this.roomDealerPositionSet(this, true);
      }

      console.log("--------------------Bib Blind Remove----------------------------------");
      console.log("---", this.players[this.bigBlindIndex]?.playerName);
      console.log("----------------------------------------------------------------------");

      console.log("--------------------Smalll Bliende----------------------------------");
      console.log("---", this.players[this.smallBlindIndex].playerName);
      console.log("----------------------------------------------------------------------");

      for (let i = 0; i < this.players.length; i++) {
        if (
          this.players[i].status != "Left" &&
          this.players[i].status != "Ideal"
        ) {
          playingCounter++; // Count How Many Player Playing Game.
          playingKey = i;
          if (
            this.players[i].waitForBigBlindCheckbox == true &&
            this.players[i].waitForBigBlindCheckboxValue == true
          ) {
            this.players[i].waitForBigBlindCheckbox = false;
            this.players[i].waitForBigBlindCheckboxValue = false;
            this.players[i].skipDealer = false;
          }
        }
      }
      if (playingCounter == 1) {
        // if Only One Player in Table
        this.players[playingKey].status = "Waiting"; // When Player is One Then Change Player Status
      }

      playersLength = await this.roomPlayerLength();
      this.otherData.playingPlayer = playersLength;
      // Remove Player Which Have Status Left

      //assign currentplayer
      this.status = "TempRunningForLeftedPlayer";
      if (playersLength > 0) {
        this.currentPlayer = (this.dealerIndex + 3) % playersLength;
      }

      await Sys.Game.CashGame.PLO6.Services.RoomServices.update(this);

      const rack = await Sys.App.Services.SettingsServices.getSettingsData({}); //get Application rack
      if (playersLength >= this.minPlayers) {
        const gameobj = {
          roomId: this.id,
          dealerId: this.players[this.dealerIndex].id,
          smallBlindId: this.players[this.smallBlindIndex].id,
          bigBlindId: this.players[this.bigBlindIndex].id,
          smallBlind: this.smallBlind,
          bigBlind: this.bigBlind,
          status: "Running",
          gameType: this.gameType,
          isTournamentTable: this.isTournamentTable,
          tournamentType: this.tournamentType,
          tournament: this.tournament,
          tableType: this.tableType,
          isCashGame: this.isCashGame,
          otherData: this.otherData,
          rakePercenage: parseFloat(rack.rakePercenage),
          adminExtraRakePercentage: parseFloat(rack.adminExtraRakePercentage),
          startAllPlayerCurrency: this.allPlayerCurrency,
        };
        const game = await Sys.Game.CashGame.PLO6.Services.GameServices.create(gameobj);
        console.log(`Game Created for Room : ${this.id} :>`, game?.gameNumber);
        if (game) {
          const message = [];

          message.push({
            playerName: "System",
            message: `Hand #${game.gameNumber}`,
          });
          // Send Brodcast For New Updated Chips
          await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.broadcastPlayerInfo(this);
          if (this.queue == true) {
            await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.broadcastReservedSeat(this);
          }

          this.game = game;
          this.game.status = "Running";
          this.game.pot = 0;
          this.game.roundName = "Preflop"; //Start the first round
          this.game.betName = "bet"; //bet,raise,re-raise,cap
          this.game.bets.splice(0, this.game.bets.length);
          this.game.deck.splice(0, this.game.deck.length);
          this.game.board.splice(0, this.game.board.length);
          this.game.history.splice(0, this.game.history.length);
          for (let i = 0; i < this.players.length; i++) {
            this.game.bets[i] = 0;
            this.game.roundBets[i] = 0;
          }

          for (let rp = 0; rp < this.players.length; rp++) {
            if (this.players[rp].status != "Left") {
              if (
                !this.allPlayerCurrency.find(
                  (player) => player.id === this.players[rp].id
                )
              ) {
                this.allPlayerCurrency.push({
                  id: this.players[rp].id,
                  playerName: this.players[rp].playerName,
                  uniqId: this.players[rp].uniqId,
                  sessionId: this.players[rp].sessionId,
                  chips: this.players[rp].chips,
                  status: this.players[rp].status,
                });
              } else {
                let index = this.allPlayerCurrency.findIndex(
                  (player) => player.id === this.players[rp].id
                );
                this.allPlayerCurrency[index].status = this.players[rp].status;
              }
            }
          }

          console.log("--------------------Bib Blind Remove----------------------------------");
          console.log("---Dealer :::",this.players[this.dealerIndex].playerName,this.game.gameNumber);
          console.log("--- SB    :::",this.players[this.smallBlindIndex].playerName,this.game.gameNumber);
          console.log("--- BB    :::",this.players[this.bigBlindIndex].playerName,this.game.gameNumber);
          console.log("----------------------------------------------------------------------");

          for (let i = 0; i < this.players.length; i += 1) {
            this.players[i].folded = false;
            this.players[i].talked = false;
            this.players[i].allIn = false;
            this.players[i].isSidepot = false;
            this.players[i].cards.splice(0, this.players[i].cards.length);
          }

          // reset Turn  Bet When New Game Start
          this.turnBet = {
            action: "-",
            playerId: this.players[this.dealerIndex].id,
            betAmount: 0,
            raisedAmount: 0,
            hasRaised: false,
          };

          if (this.straddle == "On-Mandatory") {
            this.straddleEventTriggered = true;
          }
          console.log("room.straddle == 'On-Mandatory'",this.straddle == "On-Mandatory");
          console.log("room.straddleIndex ==", this.straddleIndex);
          console.log("room.players[room.straddleIndex]",this.players[this.straddleIndex]);
          console.log("if condition",this.straddle == "On-Optional" &&this.straddleIndex != null &&this.players[this.straddleIndex].status == "Playing");
          if (
            this.straddle == "On-Optional" &&
            this.straddleIndex != null &&
            this.players[this.straddleIndex].status == "Playing"
          ) {
            console.log("called If Condition from start Game");
            const bootGameData = {
              smallBlindPlayerId: this.getSmallBliendPlayer().id,
              smallBlindChips: parseFloat(this.smallBlind),
              smallBlindPlayerChips: parseFloat(
                this.getSmallBliendPlayer().chips -
                parseFloat(this.smallBlind)
              ),
              bigBlindPlayerId: this.getBigBliendPlayer().id,
              bigBlindChips: parseFloat(this.bigBlind),
              bigBlindPlayerChips: parseFloat(
                this.getBigBliendPlayer().chips - parseFloat(this.bigBlind)
              ),
              straddlePlayerId:
                this.straddleIndex != null && this.straddleEventTriggered
                  ? this.getStraddlePlayer().id
                  : "",
              straddleChips:
                this.straddleIndex != null && this.straddleEventTriggered
                  ? this.game.bets.length > this.straddleIndex
                    ? parseFloat(this.game.bets[this.straddleIndex])
                    : 0
                  : 0,
              //straddleChips: (this.straddleIndex != null && this.straddleEventTriggered) ? parseFloat(this.game.bets[this.straddleIndex]) : 0,
              straddlePlayerChips:
                this.straddleIndex != null && this.straddleEventTriggered
                  ? parseFloat(this.getStraddlePlayer().chips)
                  : 0,
              dealerPlayerId: this.getDealer().id,
              thisId: this.id,
              totalTablePotAmount: parseFloat(
                parseFloat(
                  parseFloat(this.bigBlind) + parseFloat(this.smallBlind)
                ).toFixed(4)
              ),
              // bigBlindPlayerList : bigBlindPlayerList
            };
            console.log("bootGameData:-", bootGameData);
            Sys.Io.of(Sys.Config.Namespace.CashPLO6).to(this.id).emit("OnGameBoot", bootGameData);
            Sys.Io.of(Sys.Config.Namespace.CashPLO6).to(this.id)
            .emit("TurnOnStraddle", {
              playerId: this.players[this.straddleIndex].id,
              roomId: this.id,
              displayTime: 5, //10,
              message: "Game will start in next",
            });
            await this.straddleTimerFunction(this);
          }
          console.log("Starting game after straddle check");
          let sbChips = 0;
          let bbChips = 0;
          console.log("room.smallBlindIndex player status:-",this.players[this.smallBlindIndex].status);
          if (this.players[this.smallBlindIndex].status == "Playing") {
            if (
              this.players[this.smallBlindIndex].waitForBigBlindCheckbox == true &&
              this.players[this.smallBlindIndex].waitForBigBlindCheckboxValue == false
            ) {
              console.log("small blind player is waiting for bigblind", this.players[this.smallBlindIndex]?.id);
              if (this.players[this.smallBlindIndex].chips <= this.bigBlind) {
                bbChips = this.players[this.smallBlindIndex].chips;
                var previousBalance = this.players[this.smallBlindIndex].chips;
                this.players[this.smallBlindIndex].allIn = true;
                this.players[this.smallBlindIndex].talked = true;
                this.game.bets[this.smallBlindIndex] = parseFloat(
                  this.players[this.smallBlindIndex].chips
                );
                this.game.history.push({
                  time: new Date(),
                  playerId: this.players[this.smallBlindIndex].id,
                  playerName: this.players[this.smallBlindIndex].playerName,
                  gameRound: this.game.roundName,
                  totalPot: 0,
                  boardCard: this.game.board.length ? this.game.board : "",
                  betAmount: parseFloat(
                    parseFloat(
                      this.players[this.smallBlindIndex].chips
                    ).toFixed(4)
                  ),
                  totalBetAmount: parseFloat(
                    parseFloat(this.bigBlind).toFixed(4)
                  ),
                  playerAction: Sys.Config.Texas.AllIn,
                  remaining: 0,
                });
                this.game.gameTotalChips = parseFloat(
                  parseFloat(this.game.gameTotalChips) +
                  parseFloat(this.players[this.smallBlindIndex].chips)
                );
                this.players[this.smallBlindIndex].chips = 0;
              } else {
                bbChips = this.bigBlind;
                var previousBalance = this.players[this.smallBlindIndex].chips;
                this.players[this.smallBlindIndex].chips -= this.bigBlind;
                this.game.gameTotalChips = parseFloat(
                  parseFloat(this.game.gameTotalChips) + parseFloat(bbChips)
                );
                this.game.bets[this.smallBlindIndex] = parseFloat(
                  this.bigBlind
                );
                this.game.history.push({
                  time: new Date(),
                  playerId: this.players[this.smallBlindIndex].id,
                  playerName: this.players[this.smallBlindIndex].playerName,
                  gameRound: this.game.roundName,
                  totalPot: 0,
                  boardCard: this.game.board.length ? this.game.board : "",
                  betAmount: parseFloat(parseFloat(this.bigBlind).toFixed(4)),
                  totalBetAmount: parseFloat(
                    parseFloat(this.bigBlind).toFixed(4)
                  ),
                  playerAction: Sys.Config.Texas.BigBlind,
                  remaining: parseFloat(
                    parseFloat(
                      this.players[this.smallBlindIndex].chips
                    ).toFixed(4)
                  ),
                });
              }
            } else {
              console.log("Deducting amount from small blind", this.players[this.smallBlindIndex]?.id);
              if (
                this.players[this.smallBlindIndex].chips <= this.smallBlind
              ) {
                sbChips = this.players[this.smallBlindIndex].chips;
                var previousBalance = this.players[this.smallBlindIndex].chips;
                this.players[this.smallBlindIndex].allIn = true;
                this.players[this.smallBlindIndex].talked = true;
                this.game.bets[this.smallBlindIndex] = parseFloat(
                  this.players[this.smallBlindIndex].chips
                );
                this.game.history.push({
                  time: new Date(),
                  playerId: this.players[this.smallBlindIndex].id,
                  playerName: this.players[this.smallBlindIndex].playerName,
                  gameRound: this.game.roundName,
                  totalPot: 0,
                  betAmount: parseFloat(
                    parseFloat(
                      this.players[this.smallBlindIndex].chips
                    ).toFixed(4)
                  ),
                  totalBetAmount: parseFloat(
                    parseFloat(this.smallBlind).toFixed(4)
                  ),
                  playerAction: Sys.Config.Texas.AllIn,
                  remaining: 0,
                  boardCard: this.game.board.length ? this.game.board : "",
                });
                this.game.gameTotalChips = parseFloat(
                  parseFloat(this.game.gameTotalChips) +
                  parseFloat(this.players[this.smallBlindIndex].chips)
                );
                this.players[this.smallBlindIndex].chips = 0;
              } else {
                var previousBalance = this.players[this.smallBlindIndex].chips;
                sbChips = this.smallBlind;
                this.players[this.smallBlindIndex].chips -= this.smallBlind;
                this.game.gameTotalChips = parseFloat(
                  parseFloat(this.game.gameTotalChips) + parseFloat(sbChips)
                );
                this.game.bets[this.smallBlindIndex] = this.smallBlind;
                this.game.history.push({
                  time: new Date(),
                  playerId: this.players[this.smallBlindIndex].id,
                  playerName: this.players[this.smallBlindIndex].playerName,
                  gameRound: this.game.roundName,
                  betAmount: parseFloat(
                    parseFloat(this.smallBlind).toFixed(4)
                  ),
                  totalBetAmount: parseFloat(
                    parseFloat(this.smallBlind).toFixed(4)
                  ),
                  totalPot: 0,
                  boardCard: this.game.board.length ? this.game.board : "",
                  playerAction: Sys.Config.Texas.SmallBlind,
                  remaining: parseFloat(
                    parseFloat(
                      this.players[this.smallBlindIndex].chips
                    ).toFixed(4)
                  ),
                });
              }
            }
          }

          let transactionDataSB = {
            user_id: this.players[this.smallBlindIndex].id,
            username: this.players[this.smallBlindIndex].playerName,
            tableId: this.id,
            tableName: this.name,
            gameId: this.game.id,
            gameNumber: this.game.gameNumber,
            chips: parseFloat(sbChips),
            previousBalance: parseFloat(previousBalance),
            afterBalance: parseFloat(
              this.players[this.smallBlindIndex].chips
            ),
            category: "debit",
            type: "entry",
            remark: "Small Blind",
            isTournament: "No",
            isGamePot: "yes",
          };
          await Sys.Game.CashGame.PLO6.Services.PlayerAllTransectionService.createTransaction(
            transactionDataSB
          );

          let totalGamePot = 0;
          for (let gp = 0; gp < this.game.bets.length; gp++) {
            totalGamePot += parseFloat(this.game.bets[gp]);
          }

          const transactionDataSBP = {
            user_id: this.players[this.smallBlindIndex].id,
            username: this.players[this.smallBlindIndex].playerName,
            tableId: this.id,
            tableName: this.name,
            gameId: this.game.id,
            gameNumber: this.game.gameNumber,
            chips: parseFloat(totalGamePot),
            previousBalance: parseFloat(0),
            afterBalance: parseFloat(totalGamePot),
            category: "credit",
            type: "entry",
            remark: "Game Pot",
            isTournament: "No",
            isGamePot: "yes",
          };
          await Sys.Game.CashGame.PLO6.Services.PlayerAllTransectionService.createTransaction(transactionDataSBP);
          console.log("small blind totalGamePot: ", totalGamePot);
          console.log("room.bigBlindIndex player status:-",this.players[this.bigBlindIndex].status);
          if (this.players[this.bigBlindIndex].status == "Playing") {
            if (this.players[this.bigBlindIndex].chips <= this.bigBlind) {
              bbChips = this.players[this.bigBlindIndex].chips;
              var previousBalance = this.players[this.bigBlindIndex].chips;
              this.players[this.bigBlindIndex].allIn = true;
              this.players[this.bigBlindIndex].talked = true;
              this.game.bets[this.bigBlindIndex] = parseFloat(
                this.players[this.bigBlindIndex].chips
              );
              this.game.history.push({
                time: new Date(),
                playerId: this.players[this.bigBlindIndex].id,
                playerName: this.players[this.bigBlindIndex].playerName,
                gameRound: this.game.roundName,
                totalPot: 0,
                boardCard: this.game.board.length ? this.game.board : "",
                betAmount: parseFloat(parseFloat(this.players[this.bigBlindIndex].chips).toFixed(4)),
                totalBetAmount: parseFloat(
                  parseFloat(this.bigBlind).toFixed(4)
                ),
                playerAction: Sys.Config.Texas.AllIn,
                remaining: 0,
              });
              this.game.gameTotalChips = parseFloat(
                parseFloat(this.game.gameTotalChips) +
                parseFloat(this.players[this.bigBlindIndex].chips)
              );
              this.players[this.bigBlindIndex].chips = 0;
            } else {
              bbChips = this.bigBlind;
              var previousBalance = this.players[this.bigBlindIndex].chips;
              this.players[this.bigBlindIndex].chips -= this.bigBlind;
              this.game.gameTotalChips = parseFloat(
                parseFloat(this.game.gameTotalChips) + parseFloat(bbChips)
              );
              this.game.bets[this.bigBlindIndex] = parseFloat(this.bigBlind);
              this.game.history.push({
                time: new Date(),
                playerId: this.players[this.bigBlindIndex].id,
                playerName: this.players[this.bigBlindIndex].playerName,
                gameRound: this.game.roundName,
                totalPot: 0,
                boardCard: this.game.board.length ? this.game.board : "",
                betAmount: parseFloat(parseFloat(this.bigBlind).toFixed(4)),
                totalBetAmount: parseFloat(
                  parseFloat(this.bigBlind).toFixed(4)
                ),
                playerAction: Sys.Config.Texas.BigBlind,
                remaining: parseFloat(
                  parseFloat(this.players[this.bigBlindIndex].chips).toFixed(
                    4
                  )
                ),
              });
            }
          }

          const transactionDataBB = {
            user_id: this.players[this.bigBlindIndex].id,
            username: this.players[this.bigBlindIndex].playerName,
            tableId: this.id,
            tableName: this.name,
            gameId: this.game.id,
            gameNumber: this.game.gameNumber,
            chips: parseFloat(bbChips),
            previousBalance: parseFloat(previousBalance),
            afterBalance: parseFloat(this.players[this.bigBlindIndex].chips),
            category: "debit",
            type: "entry",
            remark: "Big Blind",
            isTournament: "No",
            isGamePot: "no",
          };
          await Sys.Game.CashGame.PLO6.Services.PlayerAllTransectionService.createTransaction(transactionDataBB);

          const gamePortData = await Sys.Game.CashGame.PLO6.Services.PlayerAllTransectionService.getSingleData(
            { isGamePot: "yes", gameId: this.game.id }
          );
          const currentTotalChips = parseFloat(gamePortData.afterBalance) + parseFloat(bbChips);

          const transactionDataBBPot = {
            user_id: this.players[this.bigBlindIndex].id,
            username: this.players[this.bigBlindIndex].playerName,
            tableId: this.id,
            tableName: this.name,
            gameId: this.game.id,
            gameNumber: this.game.gameNumber,
            chips: parseFloat(bbChips),
            previousBalance: parseFloat(gamePortData.afterBalance),
            afterBalance: parseFloat(currentTotalChips),
            category: "credit",
            type: "entry",
            remark: "Game Pot",
            isTournament: "No",
            isGamePot: "yes",
          };
          await Sys.Game.CashGame.PLO6.Services.PlayerAllTransectionService.createTransaction(transactionDataBBPot);

          console.log("big blind gamePortData: ", gamePortData);

          let straddleChips = 0;
          if (
            (this.straddle == "On-Mandatory" || (this.straddle == "On-Optional" && this.straddleEventTriggered)) &&
            this.straddleIndex != null
          ) {
            if (this.players[this.straddleIndex].chips <= this.bigBlind * 2) {
              straddleChips = this.players[this.straddleIndex].chips;
              var previousBalance = this.players[this.straddleIndex].chips;
              this.players[this.straddleIndex].allIn = true;
              this.players[this.straddleIndex].talked = true;
              this.game.bets[this.straddleIndex] = parseFloat(
                this.players[this.straddleIndex].chips
              );
              this.game.history.push({
                time: new Date(),
                playerId: this.players[this.straddleIndex].id,
                playerName: this.players[this.straddleIndex].playerName,
                gameRound: this.game.roundName,
                totalPot: 0,
                boardCard: this.game.board.length ? this.game.board : "",
                betAmount: parseFloat(
                  parseFloat(this.players[this.straddleIndex].chips).toFixed(
                    4
                  )
                ),
                totalBetAmount: parseFloat(
                  parseFloat(this.bigBlind * 2).toFixed(4)
                ),
                playerAction: Sys.Config.Texas.AllIn,
                remaining: 0,
              });
              this.game.gameTotalChips = parseFloat(
                parseFloat(this.game.gameTotalChips) +
                parseFloat(this.players[this.straddleIndex].chips)
              );
              this.players[this.straddleIndex].chips = 0;
            } else {
              straddleChips = this.bigBlind * 2;
              var previousBalance = this.players[this.straddleIndex].chips;
              this.players[this.straddleIndex].chips -= this.bigBlind * 2;
              this.game.gameTotalChips = parseFloat(
                parseFloat(this.game.gameTotalChips) +
                parseFloat(straddleChips)
              );
              this.game.bets[this.straddleIndex] = parseFloat(
                this.bigBlind * 2
              );
              this.game.history.push({
                time: new Date(),
                playerId: this.players[this.straddleIndex].id,
                playerName: this.players[this.straddleIndex].playerName,
                gameRound: this.game.roundName,
                totalPot: 0,
                boardCard: this.game.board.length ? this.game.board : "",
                betAmount: parseFloat(
                  parseFloat(this.bigBlind * 2).toFixed(4)
                ),
                totalBetAmount: parseFloat(
                  parseFloat(this.bigBlind * 2).toFixed(4)
                ),
                playerAction: Sys.Config.Texas.Straddle,
                remaining: parseFloat(
                  parseFloat(this.players[this.straddleIndex].chips).toFixed(
                    4
                  )
                ),
              });
            }

            const transactionDataStraddle = {
              user_id: this.players[this.straddleIndex].id,
              username: this.players[this.straddleIndex].playerName,
              tableId: this.id,
              tableName: this.name,
              gameId: this.game.id,
              gameNumber: this.game.gameNumber,
              chips: parseFloat(straddleChips),
              previousBalance: parseFloat(previousBalance),
              afterBalance: parseFloat(
                this.players[this.straddleIndex].chips
              ),
              category: "debit",
              type: "entry",
              remark: "Straddle",
              isTournament: "No",
              isGamePot: "no",
            };
            await Sys.Game.CashGame.PLO6.Services.PlayerAllTransectionService.createTransaction(transactionDataStraddle);

            const gamePotData = await Sys.Game.CashGame.PLO6.Services.PlayerAllTransectionService.getSingleData(
              { 
                isGamePot: "yes", 
                gameId: this.game.id 
              }
            );
            const currentTotalChips = parseFloat(gamePotData.afterBalance) + parseFloat(straddleChips);

            const transactionDataStraddlePot = {
              user_id: this.players[this.straddleIndex].id,
              username: this.players[this.straddleIndex].playerName,
              tableId: this.id,
              tableName: this.name,
              gameId: this.game.id,
              gameNumber: this.game.gameNumber,
              chips: parseFloat(straddleChips),
              previousBalance: parseFloat(gamePotData.afterBalance),
              afterBalance: parseFloat(currentTotalChips),
              category: "credit",
              type: "entry",
              remark: "Game Pot",
              isTournament: "No",
              isGamePot: "yes",
            };
            await Sys.Game.CashGame.PLO6.Services.PlayerAllTransectionService.createTransaction(transactionDataStraddlePot);
            console.log("straddle gamePotData: ", gamePotData);
          }

          for (let i = 0; i < this.players.length; i++) {
            if (
              this.players[i].waitForBigBlindCheckbox == true &&
              this.players[i].waitForBigBlindCheckboxValue == false &&
              this.players[i].status != "Waiting" &&
              i != this.smallBlindIndex &&
              i != this.bigBlindIndex &&
              i != this.straddleIndex
            ) {
              if (this.players[i].chips <= this.bigBlind) {
                bbChips = this.players[i].chips;
                var previousBalance = this.players[i].chips;
                this.players[i].allIn = true;
                this.players[i].talked = true;
                this.game.bets[i] = parseFloat(this.players[i].chips);
                this.game.history.push({
                  time: new Date(),
                  playerId: this.players[i].id,
                  playerName: this.players[i].playerName,
                  gameRound: this.game.roundName,
                  totalPot: 0,
                  boardCard: this.game.board.length ? this.game.board : "",
                  betAmount: parseFloat(
                    parseFloat(this.players[i].chips).toFixed(4)
                  ),
                  totalBetAmount: parseFloat(
                    parseFloat(this.bigBlind).toFixed(4)
                  ),
                  playerAction: Sys.Config.Texas.AllIn,
                  remaining: 0,
                });
                this.game.gameTotalChips = parseFloat(
                  parseFloat(this.game.gameTotalChips) +
                  parseFloat(this.players[i].chips)
                );
                this.players[i].chips = 0;
              } else {
                bbChips = this.bigBlind;
                var previousBalance = this.players[i].chips;
                this.players[i].chips -= this.bigBlind;
                this.game.gameTotalChips = parseFloat(
                  parseFloat(this.game.gameTotalChips) + parseFloat(bbChips)
                );
                this.game.bets[i] = parseFloat(this.bigBlind);
                this.game.history.push({
                  time: new Date(),
                  playerId: this.players[i].id,
                  playerName: this.players[i].playerName,
                  gameRound: this.game.roundName,
                  totalPot: 0,
                  boardCard: this.game.board.length ? this.game.board : "",
                  betAmount: parseFloat(parseFloat(this.bigBlind).toFixed(4)),
                  totalBetAmount: parseFloat(
                    parseFloat(this.bigBlind).toFixed(4)
                  ),
                  playerAction: Sys.Config.Texas.BigBlind,
                  remaining: parseFloat(
                    parseFloat(this.players[i].chips).toFixed(4)
                  ),
                });
              }
            }
          }

          message.push(
            {
              playerName: "System",
              message: `${this.players[this.dealerIndex].playerName
                } is dealer.`,
            },
            {
              playerName: "System",
              message: `${this.players[this.smallBlindIndex].playerName
                } small blind bet ${this.smallBlind}.`,
            },
            {
              playerName: "System",
              message: `${this.players[this.bigBlindIndex].playerName
                } big blind bet ${this.bigBlind}.`,
            }
          );

          if (
            (this.straddle == "On-Mandatory" ||
            (this.straddle == "On-Optional" && this.straddleEventTriggered)) &&
            this.straddleIndex != null
          ) {
            message.push({
              playerName: "System",
              message: `${this.players[this.straddleIndex].playerName
                } straddle player bet ${this.bigBlind * 2}.`,
            });
          }

          Sys.Helper.Poker.sendChatMessage(
            message,
            Sys.Config.Namespace.CashPLO6,
            this.id
          );

          playersLength = await this.roomPlayerLength();

          if (playersLength >= this.minPlayers) {
            this.game.status = "Running";
            this.status = "Running";
            // let gameStarted =
              await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.newGameStarted(
                this
              );
            this.initNewRound();
          } else {
            console.log(`game finished before card distribution room : ${this.id} : ${this.game?.gameNumber}`);
            this.game.deck = [];
            this.gameWinners = [];
            this.gameLosers = [];
            await new Sys.Game.CashGame.PLO6.Entities.Deck().fillDeck(
              this.game.deck
            );
            for (let i = 0; i < this.players.length; i += 1) {
              if (
                this.players[i].status == "Playing" &&
                this.players[i].folded == false
              ) {
                this.players[i].cards.push(this.game.deck.pop());
                this.players[i].cards.push(this.game.deck.pop());
                this.players[i].cards.push(this.game.deck.pop());
                this.players[i].cards.push(this.game.deck.pop());
                this.players[i].cards.push(this.game.deck.pop());
                this.players[i].cards.push(this.game.deck.pop());
              }
            }
            console.log("room here", JSON.stringify(this.players));
            this.currentPlayer = this.dealerIndex + 3;
            let checkForEndOfRoundTemp = await Sys.Game.CashGame.PLO6.Controllers.PlayerProcess.checkForEndOfRound(this);
            console.log("checkForEndOfRoundTemp",this.game.status,checkForEndOfRoundTemp);
            if (
              checkForEndOfRoundTemp === true ||
              this.game.status == "ForceFinishedFolded" ||
              this.game.status == "ForceFinishedAllIn"
            ) {
              console.log("progress called event if other player lefts the game");
              Sys.Game.CashGame.PLO6.Controllers.PlayerProcess.progress(this);
            }
          }
        } else {
          console.log("Game Not Created. So Try Again...");
          this.StartGame();
        }
      } else {
        clearTimeout(Sys.Timers[this.id]);
        clearInterval(Sys.Timers[this.id]);
        console.log("removed error", this.game, playersLength);
        this.status = "Finished";
        this.game = null;
        this.timerStart = false;
        // console.log("sitout next hand room", room);
        console.log(
          "single Player Remain After Bib Blind Player Left. So Game Not starting..."
        );
        await Sys.Game.CashGame.PLO6.Services.RoomServices.update(
          this
        );
        //console.log("sitout next hand after room", room)
      }

    } catch (e) {
      console.log("Error In start Game : ", e);
      console.error(`Error In start Game with Room Id ${this?.id}: ${e}`,JSON.stringify(this,null,2));
    }
  }

  async initNewRound() {
    try {
      console.log("called initNewRound ");
      let smartBot = await this.SmartBotCard();
      if (smartBot) {
        this.NewRound();
        return true;
      } else {
        console.log("error on room.SmartBotCard", smartBot);
        return false;
      }
    } catch (error) {
      console.log("initNewRound PLO6 Error", error);
      console.error(`initNewRound PLO6 Error room : ${this?.id}`, error);
    }
  }

  async SmartBotCard() {
    try {
      if (!this.smartBotActive) {
        this.game.deck = [];
        await new Sys.Game.CashGame.PLO6.Entities.Deck().fillDeck(this.game.deck);
        for (let i = 0; i < this.players.length; i++) {
          console.log("room.players[i].isbot", this.players[i].isBot);
          if (
            this.players[i].status != "Ideal" &&
            this.players[i].status != "Left"
          ) {
            let cards = [];
            cards.push(this.game.deck.pop());
            cards.push(this.game.deck.pop());
            cards.push(this.game.deck.pop());
            cards.push(this.game.deck.pop());
            cards.push(this.game.deck.pop());
            cards.push(this.game.deck.pop());
            this.game.playersCard.push({
              playerId: this.players[i].id,
              cards: cards,
            });
            console.log("Cards>>>>", cards);
          }
        }
        for (let i = 1; this.game.advanceCardBoard.length < 5; i++) {
          if (![1, 5, 7].includes(i)) {
            console.log(this.game.deck[this.game.deck.length - i]);
            this.game.advanceCardBoard.push(
              this.game.deck[this.game.deck.length - i]
            );
          }
        }
        console.log("Smart bot is not active");
        return true;
      } else {
        console.log("Smart bot is active");
        await this.deckCardGet();
        return false;
      }
    } catch (error) {
      console.log("Error on SmartBotCard PLO6 ", error);
      console.error(`Error In SmartBotCard with Room Id ${this?.id}: ${error}`,JSON.stringify(this,null,2));
    }
  }
  async deckCardGet() {
    try {
      let SidePotPlayerIndex = [];
      let PokerWinnnerHands = [];
      let winplr;
      this.game.advanceCardBoard = [];
      this.game.deck = [];
      this.game.playersCard = [];
      await new Sys.Game.CashGame.PLO6.Entities.Deck().fillDeck(this.game.deck);
      for (let i = 0; i < this.players.length; i++) {
        if (this.players[i].status != "Ideal" && this.players[i].status != "Left") {
          let cards = [];
          cards.push(this.game.deck.pop());
          cards.push(this.game.deck.pop());
          cards.push(this.game.deck.pop());
          cards.push(this.game.deck.pop());
          cards.push(this.game.deck.pop());
          cards.push(this.game.deck.pop());
          this.game.playersCard.push({
            playerId: this.players[i].id,
            cards: cards,
          });
        }
      }
      for (let i = 1; this.game.advanceCardBoard.length < 5; i++) {
        if (![1, 5, 7].includes(i)) {
          this.game.advanceCardBoard.push(this.game.deck[this.game.deck.length - i]);
        }
      }
      if (this.game.advanceCardBoard.length == 5) {
        for (let r = 0; r < this.game.playersCard.length; r++) {
          let maxHand = null;
          let playerCombineCards = combine(this.game.playersCard[r].cards,2);
          let bordCombineCards = combine(this.game.advanceCardBoard,3);
          let hand = []
          for(let x=0; x < playerCombineCards.length; x++){
            for(let y=0; y < bordCombineCards.length; y++){
             hand.push(Sys.Poker.solve(bordCombineCards[y].concat(playerCombineCards[x])));
            }
          }
          let PLO6WinnerResult = Sys.Poker.winners(hand);
          maxHand = Sys.Poker.solve(PLO6WinnerResult[0].cards);
          SidePotPlayerIndex.push({
            index : r,
            hand : maxHand
          })
          PokerWinnnerHands.push(maxHand);
        }
        let PokerWinnerResult = Sys.Poker.winners(PokerWinnnerHands);
        for (let s = 0; s < PokerWinnerResult.length; s++) {
          if (PokerWinnerResult.length == PokerWinnnerHands.length) {
            winplr = this.players[SidePotPlayerIndex[s].index];
          } else {
            for (let k = 0; k < SidePotPlayerIndex.length; k++) {
              if (
                JSON.stringify(SidePotPlayerIndex[k].hand.cards) ==
                JSON.stringify(PokerWinnerResult[s].cards)
              ) {
                winplr = this.players[SidePotPlayerIndex[k].index];
              }
            }
          }
        }
        console.log(`winner player is ${winplr.playerName} : Bot ? ${winplr.isBot}`);
        if (!winplr.isBot) {
          await this.deckCardGet();
        } else {
          this.NewRound();
        }
      } else {
        console.log("Advance board is not ready");
        console.error("Advance board is not ready");
      }
    } catch (error) {
      console.log(`Error on deckCardGet room : ${this?.id} : ${this?.game?.gameNumber}`, error);
      console.error(`Error on deckCardGet room : ${this?.id} : ${this?.game?.gameNumber}`, error, JSON.stringify(this,null,2));
    }
  }

  async NewRound() {
    try {
      console.log("New Round",this?.game?.playersCard);
      this.gameWinners = [];
      this.gameLosers = [];
      for (let i = 0; i < this.players.length; i += 1) {
        console.log('Debug logs for possible undefined values',this.players[i]?.id,this.game.playersCard[i]);
        const player = this.players[i];
        const playerCardData = this.game.playersCard.find(data=>data.playerId == player.id);
        if (
          player.status != "Ideal" &&
          player.status != "Left" &&
          playerCardData
        ) {
          player.cards = playerCardData.cards;
        }
      }
      this.game.advanceBoard = this.game.advanceCardBoard;
  
      const playersLength = await this.roomPlayerLength();
  
      if (playersLength == 2 && this.game.roundName == "Preflop") {
        this.currentPlayer = (this.dealerIndex + 2) % playersLength;
      } else {
        let startIndex = this.dealerIndex + ((this.straddle === "On-Mandatory" || this.straddleEventTriggered) ? 4 : 3);
        this.currentPlayer = startIndex % playersLength;
      }
  
      console.log("--------------------After SB and BB assign----------------------------------");
      console.log("---Dealer :::",this.players[this.dealerIndex].playerName, this.game.gameNumber);
      console.log("--- SB    :::",this.players[this.smallBlindIndex].playerName,this.game.gameNumber);
      console.log("--- BB    :::",this.players[this.bigBlindIndex].playerName,this.game.gameNumber);
      console.log("-- current player", this.currentPlayer, this.game.gameNumber);
      console.log("----------------------------------------------------------------------");
  
      this.status = "Running";
  
      console.log(`Initial Bets in Room : ${this?.id} : ${this?.game?.gameNumber} :`, this?.game?.bets);
      Sys.Game.CashGame.PLO6.Controllers.RoomProcess.newRoundStarted(this);
      // send table list update
      Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(this);
    } catch (error) {
      console.error("Error In NewRound : ", error,JSON.stringify(this));
    }
  }

  /** Start : Current  Player  Turn Button Action  */
  getCurrentTurnButtonAction() {
    try {
      const maxBet = parseFloat(this.getMaxBet(this.game.bets));
      const currentPlayerBet = this.game.bets[this.currentPlayer] || 0;
      const yourBet = parseFloat(currentPlayerBet);
      const raisedAmount = this.turnBet.raisedAmount || 0;
      console.log(`Get Current Turn Button Action :${this.game.gameNumber} : ${this.game.roundName} : ${this.currentPlayer} :`, this.game.bets, maxBet, currentPlayerBet, raisedAmount);
      const oldBet = parseFloat(currentPlayerBet);
      let callANY = true;
      for (const historyEntry of this.game.history) {
        if (
          historyEntry.gameRound === this.game.roundName &&
          historyEntry.playerAction === 3
        ) {
          callANY = false;
          break;
        }
      }

      let lastPlayerBet;
      let previousAction;
      let lastPlayerId;
      let lastPlayerTotalBet = 0;
      const otherPlayersId = [];
      let otherPlayersTotalBet = 0;
      let currentRoundBets = [];

      console.log("game history", JSON.stringify(this.game.history, null, 2));
      
      for (let i = this.game.history.length - 1; i >= 0; i--) {
        const element = this.game.history[i];
        if (
          !previousAction &&
          element.gameRound === this.game.roundName &&
          element.playerAction !== 6
        ) {
          previousAction = element;
          lastPlayerId = element.playerId;
        }
        if (
          previousAction &&
          previousAction.playerId !== element.playerId &&
          this.players[this.currentPlayer].id !== element.playerId &&
          element.gameRound === this.game.roundName
        ) {
          if (
            !currentRoundBets.some((cr) => cr.playerId === element.playerId)
          ) {
            currentRoundBets.push(element);
            otherPlayersId.push(element.playerId);
          }
        }
        if (!lastPlayerBet && element.hasRaised && element.gameRound === this.game.roundName) {
          lastPlayerBet = element;
        }
      }

      console.log('lastPlayerId', lastPlayerId);
      console.log('lastPlayerBet', lastPlayerBet);

      for (const element of this.game.history) {
        if (element.gameRound === this.game.roundName) {
          if (lastPlayerId === element.playerId) {
            lastPlayerTotalBet += element.betAmount;
          } else if (otherPlayersId.includes(element.playerId)) {
            otherPlayersTotalBet += element.betAmount;
          }
        }
      }

      let playerChips;
      if (this.limit === "pot_limit") {
        const previousPlayerAction = this.getPreviousPlayerAction();
        console.log("PREVIOUS turnbet", previousPlayerAction);
        console.log("previousAction", previousAction);
        console.log("game pot",this.game.pot);
        console.log("lastPlayerTotalBet",lastPlayerTotalBet);
        console.log("otherPlayersTotalBet",otherPlayersTotalBet);
        
        
        playerChips = previousAction ? (parseFloat(3 * lastPlayerTotalBet) + otherPlayersTotalBet + this.game.pot) : this.game.pot;

        console.log("playerChips=> before", playerChips);
        console.log("yourBet=>", yourBet);
        
        playerChips -= yourBet;
        console.log("playerChips=> after", playerChips);
        if (playerChips > parseFloat(this.players[this.currentPlayer].chips)) {
          playerChips = parseFloat(this.players[this.currentPlayer].chips);
        }
      } else {
        playerChips = parseFloat(this.players[this.currentPlayer].chips);
      }
      console.log("playerChips=> final", playerChips);
      

      let minRaisedAmount;
      console.log("maxBetOnRaise", this.game.maxBetOnRaise);
      if (lastPlayerBet) {
        const maxBetDouble = parseFloat(this.game.maxBetOnRaise) * 2;
        const lastPlayerBetDouble = parseFloat(lastPlayerBet.betAmount) * 2;
        console.log("maxBetDouble,lastPlayerBetDouble",maxBetDouble,lastPlayerBetDouble);
        minRaisedAmount = (maxBetDouble - yourBet) > 0 ?  maxBetDouble - yourBet : lastPlayerBetDouble;
      } else {
        const maxBetDouble = parseFloat(this.game.maxBetOnRaise) * 2;
        console.log("maxBetDouble",maxBetDouble);
        minRaisedAmount = (maxBetDouble - yourBet) > 0 ?  maxBetDouble - yourBet : parseFloat(this.game.maxBetOnRaise + raisedAmount) - yourBet;
      }
      console.log("minRaisedAmount===>before", minRaisedAmount);

      let isUnqualifiedRaise = this.game.isUnqualifiedRaise;
      console.log("isUnqualifiedRaise", isUnqualifiedRaise);
      if (raisedAmount === 0) {
        if (this.straddleIndex != null && this.straddleEventTriggered) {
          const straddleBetDouble =
            this.game.bets.length > this.straddleIndex
              ? parseFloat(this.game.bets[this.straddleIndex] * 2)
              : parseFloat(this.bigBlind * 2);
          minRaisedAmount = straddleBetDouble - parseFloat(yourBet);
        } else {
          minRaisedAmount = parseFloat(this.bigBlind * 2) - parseFloat(yourBet);
        }
      }
      console.log("minRaisedAmount===>before2", minRaisedAmount);
      const playerRoundRaised = parseFloat(
        this.players[this.currentPlayer].roundRaisedAmount
      );

      console.log("/------------------------------------------------------------------------------------------/");
      console.log("player Name        : ",this.players[this.currentPlayer].playerName);
      console.log("Max Bet            : ", maxBet);
      console.log("Your Bet           : ", yourBet);
      console.log("Player Chips       : ", playerChips);
      console.log("RaisedAmount       : ", raisedAmount);
      console.log("Call Value         : ", parseFloat(maxBet - yourBet));
      console.log("Min Raised Amount  : ", minRaisedAmount);
      console.log("isUnqualified  : ", isUnqualifiedRaise);
      console.log("playerRoundRaised  : ", playerRoundRaised);
      console.log("/------------------------------------------------------------------------------------------/");

      if (playerChips <= parseFloat(maxBet - yourBet)) {
        console.log("ALL In.......");
        if (
          (playerRoundRaised > 0 &&
            playerRoundRaised >= minRaisedAmount &&
            isUnqualifiedRaise) ||
          this.game.stopReraise
        ) {
          console.log(
            "**************reraise or allin is not allowed through allin******",
            playerRoundRaised,
            maxBet,
            yourBet,
            parseFloat(maxBet - yourBet)
          );
          this.game.stopReraise = true;
          console.log("stopreraise or allin inn", this.game.stopReraise);
          return createActionObject(
            false,
            0,
            false,
            true,
            parseFloat(maxBet - yourBet),
            false,
            false,
            0.0,
            0.0,
            0.0,
            callANY
          );
        }
        return createActionObject(
          true,
          parseFloat(playerChips),
          false,
          false,
          0.0,
          false,
          false,
          0.0,
          0.0,
          0.0,
          callANY
        );
      }

      if (yourBet < maxBet) {
        console.log("Call .......");
        if (
          parseFloat(maxBet - yourBet) < parseFloat(playerChips) &&
          minRaisedAmount < parseFloat(playerChips)
        ) {
          minRaisedAmount = Math.min(minRaisedAmount, parseFloat(playerChips));
          console.log("stopreraise", this.game.stopReraise);
          if (
            (playerRoundRaised > 0 &&
              playerRoundRaised >= minRaisedAmount &&
              isUnqualifiedRaise) ||
            this.game.stopReraise
          ) {
            console.log(
              "**************reraise is not allowed******",
              playerRoundRaised,
              maxBet,
              yourBet,
              parseFloat(maxBet - yourBet)
            );
            this.game.stopReraise = true;
            console.log("stopreraise inn", this.game.stopReraise);

            return createActionObject(
              false,
              0,
              false,
              true,
              parseFloat(maxBet - yourBet),
              false,
              false,
              0.0,
              0.0,
              0.0,
              callANY
            );
          }
          console.log("in call raise function");
          if (this.limit === "pot_limit") {
            if (minRaisedAmount > this.players[this.currentPlayer].chips) {
              return createActionObject(
                true,
                parseFloat(playerChips),
                false,
                false,
                0.0,
                false,
                false,
                0.0,
                0.0,
                0.0,
                callANY
              );
            } else {
              return createActionObject(
                false,
                0,
                false,
                true,
                parseFloat(maxBet - yourBet),
                true,
                false,
                0.0,
                parseFloat(minRaisedAmount),
                parseFloat(playerChips),
                callANY
              );
            }
          } else {
            return createActionObject(
              false,
              0,
              false,
              true,
              parseFloat(maxBet - yourBet),
              true,
              false,
              0.0,
              parseFloat(minRaisedAmount),
              parseFloat(playerChips),
              callANY
            );
          }
        } else {
          if (
            (playerRoundRaised > 0 &&
              playerRoundRaised >= minRaisedAmount &&
              isUnqualifiedRaise) ||
            this.game.stopReraise
          ) {
            console.log(
              "**************reraise is not allowed through call in else function******",
              playerRoundRaised,
              maxBet,
              yourBet,
              parseFloat(maxBet - yourBet)
            );
            this.game.stopReraise = true;
            console.log("stopreraise inn else ", this.game.stopReraise);
            return createActionObject(
              false,
              0,
              false,
              true,
              parseFloat(maxBet - yourBet),
              false,
              false,
              0.0,
              0.0,
              0.0,
              callANY
            );
          }
          return createActionObject(
            true,
            parseFloat(playerChips),
            false,
            true,
            parseFloat(maxBet - yourBet),
            false,
            false,
            0.0,
            0.0,
            0.0,
            callANY
          );
        }
      }

      if (yourBet === maxBet) {
        console.log("Check .......");
        const room = this;
        let totalBetAmt = 0.0;
        if (room.game.bets.length > 0) {
          totalBetAmt = room.game.bets.reduce((acc, bet) => acc + bet, 0);
        }
        
        console.log("Check ....... totalBetAmt: ", totalBetAmt);
        console.log("Check ....... minRaisedAmount before: ", minRaisedAmount);
        minRaisedAmount = Math.min(minRaisedAmount, parseFloat(playerChips));
        console.log("Check ....... minRaisedAmount after: ", minRaisedAmount);
        console.log("Check ....... Player Balance: ", this.players[this.currentPlayer].chips);
        console.log("Check ....... playerChips ", playerChips);
        if (this.game.roundName !== "Preflop" && parseFloat(totalBetAmt) === 0) {
          const maxBetAmount = room.limit === "pot_limit" ? Math.min(parseFloat(room.game.pot),parseFloat(this.players[this.currentPlayer].chips)) :  parseFloat(playerChips);
          if (minRaisedAmount >= parseFloat(this.players[this.currentPlayer].chips)) {
            return createActionObject(
              true,
              parseFloat(this.players[this.currentPlayer].chips),
              true,
              false,
              0.0,
              false,
              false,
              0.0,
              0.0,
              0.0,
              callANY
            );
          } else {
            return createActionObject(
              false,
              0,
              true,
              false,
              0.0,
              false,
              true,
              parseFloat(minRaisedAmount),
              parseFloat(minRaisedAmount),
              parseFloat(maxBetAmount),
              callANY
            );
          }
        } else {
          return createActionObject(
            false,
            0,
            true,
            false,
            0.0,
            true,
            false,
            0.0,
            parseFloat(minRaisedAmount),
            parseFloat(playerChips),
            callANY
          );
        }
      }
    } catch (e) {
      console.error("Catched error in PLO6 room.getCurrentTurnButtonAction :",e);
      throw new Error(e.message || "getCurrentTurnButtonAction Error in ",this?.id);
    }
  }

  getDefaultButtons() {
    let buttonArray = [];
    const currentPlayerId = this.players[this.currentPlayer].id;

    for (const player of this.players) {
      if (player.id !== currentPlayerId) {
        buttonArray.push({
          playerId: player.id,
          sitOutNextHand: player.sitOutNextHand,
          sitOutNextBigBlind: player.sitOutNextBigBlind,
          isFold: player.isFold,
          isCheck: player.isCheck,
          isCall: player.isCall,
        });
      }
    }
    return buttonArray;
  }

  getMaxBet(bets) {
    return Array.isArray(bets) && bets.length ? Math.max(...bets.map(b=>!isNaN(b) ? b : 0)) : 0;
  }

  /** End : Current  Player  Turn Button Action */

  // Playing Player Length
  async roomPlayerLength() {
    const validStatuses = ["Left", "Ideal", "Waiting"];
    const playersLength = this.players.reduce((acc, player) => !validStatuses.includes(player.status) ? acc + 1 : acc, 0);
    if (
      playersLength <= 2 &&
      (this.straddle == "On-Mandatory" || this.straddle == "On-Optional")
    ) {
      this.straddleIndex = null;
    }
    return playersLength;
  }

  async roomDealerPositionSetOld(room, idDealerIgnore) {
    let playersLength = 0;
    for (let i = 0; i < room.players.length; i++) {
      if (
        room.players[i].status != "Left" &&
        room.players[i].status != "Ideal" &&
        room.players[i].status != "Waiting"
      ) {
        playersLength++;
      }
    }

    console.log("ROOM PLAYERS LENGTH", playersLength);

    if (idDealerIgnore == false) {
      if (room.dealer == -1) {
        console.log("First Time Game Play :");
        room.dealer = room.players[0].seatIndex;
      }

      console.log("Old Dealer Seatindex :", room.dealer);
      // Find Next Dealer By Seatindex
      let newDealerFound = false;

      for (let i = 0; i < room.players.length; i++) {
        console.log(
          "waitForBigblindevent data1",
          room.players.length,
          i,
          room.players[i].playerName,
          room.players[i].waitForBigBlindCheckboxValue,
          room.players[i].waitForBigBlindCheckbox,
          room.players[i].status
        );
        if (
          room.players[i].status != "Left" &&
          room.players[i].status != "Ideal" &&
          room.players[i].status != "Waiting"
        ) {
          if (room.players[i].seatIndex > room.dealer) {
            room.dealer = room.players[i].seatIndex;
            newDealerFound = true;
            room.dealerIndex = i;
            console.log("ROOM OF PALYERS", room.players.length, i);
            break;
          }
        }
      }

      if (newDealerFound == false) {
        for (let i = 0; i < room.players.length; i++) {
          if (
            room.players[i].status != "Left" &&
            room.players[i].status != "Ideal" &&
            room.players[i].status != "Waiting"
          ) {
            if (room.players[i].seatIndex < room.dealer) {
              room.dealer = room.players[i].seatIndex;
              room.dealerIndex = i;
            }
          }
        }
      }
    } else {
      for (let i = 0; i < room.players.length; i++) {
        console.log(
          "waitForBigblindevent data2",
          room.players[i].playerName,
          room.players[i].waitForBigBlindCheckboxValue,
          room.players[i].waitForBigBlindCheckbox
        );
        if (
          room.players[i].status != "Left" &&
          room.players[i].status != "Ideal" &&
          room.players[i].status != "Waiting"
        ) {
          if (room.players[i].seatIndex == room.dealer) {
            room.dealerIndex = i;
          }
          console.log("ROOM OF PALYERS", room.players.length, i);
        }
      }
    }

    console.log("New Dealer Seatindex :", room.dealerIndex);

    //Identify Small and Big Blind player index
    if (playersLength == 2) {
      room.smallBlindIndex = room.dealerIndex;
      if (room.smallBlindIndex >= playersLength) {
        room.smallBlindIndex = 0;
      }
      if (room.smallBlindIndex >= playersLength) {
        room.smallBlindIndex -= playersLength;
      }
      room.bigBlindIndex = room.dealerIndex + 1;
      if (room.bigBlindIndex >= playersLength) {
        //room.bigBlindIndex -= playersLength;
        room.bigBlindIndex == room.smallBlindIndex + 1;
      }
      if (room.bigBlindIndex >= playersLength) {
        room.bigBlindIndex -= playersLength;
      }
    } else {
      if (
        (room.straddle == "On-Mandatory" || room.straddle == "On-Optional") &&
        playersLength >= 2
      ) {
        //Identify Small and Big Blind and straddle player index
        room.smallBlindIndex = room.dealerIndex + 1;
        if (room.smallBlindIndex >= playersLength) {
          room.smallBlindIndex = 0;
        }
        if (room.smallBlindIndex >= playersLength) {
          room.smallBlindIndex -= playersLength;
        }
        room.bigBlindIndex = room.dealerIndex + 2;
        if (room.bigBlindIndex >= playersLength) {
          //room.bigBlindIndex -= playersLength;
          room.bigBlindIndex == room.smallBlindIndex + 1;
        }
        if (room.bigBlindIndex >= playersLength) {
          room.bigBlindIndex -= playersLength;
        }
        room.straddleIndex = room.dealerIndex + 3;
        if (room.straddleIndex >= playersLength) {
          room.straddleIndex == room.bigBlindIndex + 1;
        }
        if (room.straddleIndex >= playersLength) {
          room.straddleIndex -= playersLength;
        }
      } else {
        //Identify Small and Big Blind player index
        room.smallBlindIndex = room.dealerIndex + 1;
        if (room.smallBlindIndex >= playersLength) {
          room.smallBlindIndex = 0;
        }
        if (room.smallBlindIndex >= playersLength) {
          room.smallBlindIndex -= playersLength;
        }
        room.bigBlindIndex = room.dealerIndex + 2;
        if (room.bigBlindIndex >= playersLength) {
          //room.bigBlindIndex -= playersLength;
          room.bigBlindIndex == room.smallBlindIndex + 1;
        }
        if (room.bigBlindIndex >= playersLength) {
          room.bigBlindIndex -= playersLength;
        }
      }
    }

    let totalPlayers = 0;
    for (i = 0; i < room.players.length; i++) {
      if (
        room.players[i].status != "Left" &&
        room.players[i].status != "Ideal"
      ) {
        totalPlayers++;
      }
    }

    for (let i = 0; i < room.players.length; i++) {
      if (room.players[i].skipDealer == true) {
        let skipDealerIndexes = [];
        skipDealerIndexes.push(i);
        console.log("SKIP DEALER", room.dealerIndex);
        if (i == room.dealerIndex) {
          console.log("ITS HERE 1");
          room.dealerIndex = room.dealerIndex + 1;
          room.smallBlindIndex = room.smallBlindIndex + 1;
          room.bigBlindIndex = room.bigBlindIndex + 1;
          room.straddleIndex = room.straddleIndex + 1;
          await this.skipDealer(skipDealerIndexes);
          if (
            room.straddle == "On-Mandatory" ||
            room.straddle == "On-Optional"
          ) {
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex = 0;
            }
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex -= playersLength;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex = 0;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex -= playersLength;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex == room.smallBlindIndex + 1;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex -= playersLength;
            }
            if (room.straddleIndex >= playersLength) {
              room.straddleIndex == room.bigBlindIndex + 1;
            }
            if (room.straddleIndex >= playersLength) {
              room.straddleIndex -= playersLength;
            }
          } else {
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex = 0;
            }
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex -= playersLength;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex = 0;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex -= playersLength;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex == room.smallBlindIndex + 1;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex -= playersLength;
            }
          }
        }
      } else {
        if (
          i == room.dealerIndex &&
          totalPlayers > 2 &&
          room.players[i].waitForBigBlindCheckbox == true &&
          room.players[i].waitForBigBlindCheckboxValue == true
        ) {
          let skipDealerIndexes = [];
          skipDealerIndexes.push(i);
          console.log("ITS HERE 2", i, room.dealerIndex, totalPlayers);
          room.dealerIndex = room.dealerIndex + 1;
          room.smallBlindIndex = room.smallBlindIndex + 1;
          room.bigBlindIndex = room.bigBlindIndex + 1;
          room.straddleIndex = room.straddleIndex + 1;
          await this.skipDealer(skipDealerIndexes);
          if (
            room.straddle == "On-Mandatory" ||
            room.straddle == "On-Optional"
          ) {
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex = 0;
            }
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex -= playersLength;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex = 0;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex -= playersLength;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex == room.smallBlindIndex + 1;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex -= playersLength;
            }
            if (room.straddleIndex >= playersLength) {
              room.straddleIndex == room.bigBlindIndex + 1;
            }
            if (room.straddleIndex >= playersLength) {
              room.straddleIndex -= playersLength;
            }
          } else {
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex = 0;
            }
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex -= playersLength;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex = 0;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex -= playersLength;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex == room.smallBlindIndex + 1;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex -= playersLength;
            }
          }
        } else if (
          i == room.dealerIndex + 1 &&
          totalPlayers == 2 &&
          room.players[i].waitForBigBlindCheckbox == true &&
          room.players[i].waitForBigBlindCheckboxValue == true
        ) {
          let skipDealerIndexes = [];
          skipDealerIndexes.push(i);
          console.log("IT IS SMALL BLIND INDEX");
          room.dealerIndex = room.dealerIndex + 1;
          room.smallBlindIndex = room.smallBlindIndex + 1;
          room.bigBlindIndex = room.bigBlindIndex + 1;
          room.straddleIndex = room.straddleIndex + 1;
          // await this.skipDealer(room, skipDealerIndexes);
          if (
            room.straddle == "On-Mandatory" ||
            room.straddle == "On-Optional"
          ) {
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex = 0;
            }
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex -= playersLength;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex = 0;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex -= playersLength;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex == room.smallBlindIndex + 1;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex -= playersLength;
            }
            if (room.straddleIndex >= playersLength) {
              room.straddleIndex == room.bigBlindIndex + 1;
            }
            if (room.straddleIndex >= playersLength) {
              room.straddleIndex -= playersLength;
            }
          } else {
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex = 0;
            }
            if (room.dealerIndex >= playersLength) {
              room.dealerIndex -= playersLength;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex = 0;
            }
            if (room.smallBlindIndex >= playersLength) {
              room.smallBlindIndex -= playersLength;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex == room.smallBlindIndex + 1;
            }
            if (room.bigBlindIndex >= playersLength) {
              room.bigBlindIndex -= playersLength;
            }
          }
        }
      }
    }
    if (room.dealer == room.oldDealerIndex) {
      console.log("ITS HERE 3");
      room.dealerIndex = room.dealerIndex + 1;
      room.smallBlindIndex = room.smallBlindIndex + 1;
      room.bigBlindIndex = room.bigBlindIndex + 1;
      room.straddleIndex = room.straddleIndex + 1;
      if (room.straddle == "On-Mandatory" || room.straddle == "On-Optional") {
        if (room.dealerIndex >= playersLength) {
          room.dealerIndex = 0;
        }
        if (room.dealerIndex >= playersLength) {
          room.dealerIndex -= playersLength;
        }
        if (room.smallBlindIndex >= playersLength) {
          room.smallBlindIndex = 0;
        }
        if (room.smallBlindIndex >= playersLength) {
          room.smallBlindIndex -= playersLength;
        }
        if (room.bigBlindIndex >= playersLength) {
          room.bigBlindIndex == room.smallBlindIndex + 1;
        }
        if (room.bigBlindIndex >= playersLength) {
          room.bigBlindIndex -= playersLength;
        }
        if (room.straddleIndex >= playersLength) {
          room.straddleIndex == room.bigBlindIndex + 1;
        }
        if (room.straddleIndex >= playersLength) {
          room.straddleIndex -= playersLength;
        }
      } else {
        if (room.dealerIndex >= playersLength) {
          room.dealerIndex = 0;
        }
        if (room.dealerIndex >= playersLength) {
          room.dealerIndex -= playersLength;
        }
        if (room.smallBlindIndex >= playersLength) {
          room.smallBlindIndex = 0;
        }
        if (room.smallBlindIndex >= playersLength) {
          room.smallBlindIndex -= playersLength;
        }
        if (room.bigBlindIndex >= playersLength) {
          room.bigBlindIndex == room.smallBlindIndex + 1;
        }
        if (room.bigBlindIndex >= playersLength) {
          room.bigBlindIndex -= playersLength;
        }
      }
    }

    room.dealer = room.players[room.dealerIndex].seatIndex;

    console.log("ROOM PLAYERS LENGTH", room.players.length);
    console.log("DEALER INDEX", room.dealerIndex);
    console.log("SMALL BLIND INDEX", room.smallBlindIndex);
    console.log("CURRENT PLAYER", room.currentPlayer);
    console.log("BIG BLIND INDEX", room.bigBlindIndex);
    console.log("STRADDLE INDEX", room.straddleIndex);
    console.log("UPDATED DEALAR", room.dealer);
    console.log("-------------------");
    console.log("ROOM OLD DEALER INDEX", room.oldDealerIndex);
    console.log("ROOM OLD SB INDEX", room.oldSmallBlindIndex);
    console.log("ROOM OLD BB INDEX", room.oldBigBlindIndex);
    console.log(
      "--------------------After SB and BB assign----------------------------------"
    );
    console.log("---Dealer :::", room.players[room.dealerIndex].playerName);
    console.log("--- SB    :::", room.players[room.smallBlindIndex].playerName);
    //console.log("--- BB    :::", room.players[room.bigBlindIndex].playerName);
    console.log("-- current player", room.players[room.currentPlayer]);
    console.log(
      "----------------------------------------------------------------------"
    );

    return room;
  }

  async roomDealerPositionSet(room, idDealerIgnore) {
    const validStatuses = ["Left", "Ideal", "Waiting"];
    const playingPlayers = this.players.filter(player => !validStatuses.includes(player.status));
    const playersLength = playingPlayers.length;

    console.log("ROOM PLAYERS LENGTH", playersLength);
    if (idDealerIgnore == false) {
      if (!this.dealer || this.dealer < 0) {
        console.log("First Time Game Play :");
        this.dealer = playingPlayers[0].seatIndex;
      }

      console.log(`Old Dealer seat index in room ${this.id} : ${this.dealer}`);
      // Find Next Dealer By Seatindex
      let newDealerFound = false;

      for (let i = 0; i < this.players.length; i++) {
        if (!validStatuses.includes(this.players[i].status) && this.players[i].seatIndex > this.dealer) {
          this.dealer = this.players[i].seatIndex;
          newDealerFound = true;
          this.dealerIndex = i;
          console.log(`Dealer index found in room ${this.id} : ${this.dealerIndex} : ${this.players[i].playerName}`);
          break;
        }
      }

      if (newDealerFound == false) {
        for (let i = 0; i < this.players.length; i++) {
          if (!validStatuses.includes(this.players[i].status) && this.players[i].seatIndex < this.dealer) {
            this.dealer = this.players[i].seatIndex;
            this.dealerIndex = i;
            console.log(`Dealer index found in room ${this.id} : ${this.dealerIndex} : ${this.players[i].playerName}`);
            break;
          }
        }
      }
    } else {
      for (let i = 0; i < this.players.length; i++) {
        if (!validStatuses.includes(this.players[i].status) && this.players[i].seatIndex == this.dealer) {
          this.dealerIndex = i;
          console.log(`Dealer index found in room ${this.id} : ${this.dealerIndex} : ${this.players[i].playerName}`);
          break;
        }
      }
    }

    console.log(`Final Dealer index found in room ${this.id} : ${this.dealerIndex} : ${this.players[this.dealerIndex]?.playerName}`);
    //Identify Small and Big Blind player index
    if (playersLength == 2) {
      this.smallBlindIndex = this.dealerIndex % playersLength;
      this.bigBlindIndex = (this.dealerIndex + 1) % playersLength;
      if (this.bigBlindIndex === this.smallBlindIndex) {
        this.bigBlindIndex = (this.smallBlindIndex + 1) % playersLength;
      }
    } else {
      //Identify Small and Big Blind and straddle player index
      this.smallBlindIndex = (this.dealerIndex + 1) % playersLength;
      this.bigBlindIndex = (this.dealerIndex + 2) % playersLength;
      if (['On-Mandatory', 'On-Optional'].includes(this.straddle) && playersLength >= 2) {
        this.straddleIndex = (this.dealerIndex + 3) % playersLength;
      }
    }

    const totalPlayers = this.players.filter(player => player.status !== "Left" && player.status !== "Ideal").length;
    for (let i = 0; i < this.players.length; i++) {
      if (this.players[i].skipDealer == true) {
        let skipDealerIndexes = [];
        skipDealerIndexes.push(i);
        console.log("SKIP DEALER", this.dealerIndex);
        if (i == this.dealerIndex) {
          console.log("ITS HERE 1");
          this.dealerIndex = this.dealerIndex + 1;
          this.smallBlindIndex = this.smallBlindIndex + 1;
          this.bigBlindIndex = this.bigBlindIndex + 1;
          this.straddleIndex = this.straddleIndex + 1;
          await this.skipDealer(skipDealerIndexes);
          this.dealerIndex %= playersLength;
          this.smallBlindIndex %= playersLength;
          this.bigBlindIndex = (this.smallBlindIndex + 1) % playersLength;
          if (this.straddle == "On-Mandatory" || this.straddle == "On-Optional") {
            this.straddleIndex = (this.bigBlindIndex + 1) % playersLength;
          }
        }
      } else {
        if (
          i == this.dealerIndex &&
          totalPlayers > 2 &&
          this.players[i].waitForBigBlindCheckbox == true &&
          this.players[i].waitForBigBlindCheckboxValue == true
        ) {
          let skipDealerIndexes = [];
          skipDealerIndexes.push(i);
          console.log("ITS HERE 2", i, this.dealerIndex, totalPlayers);
          this.dealerIndex = this.dealerIndex + 1;
          this.smallBlindIndex = this.smallBlindIndex + 1;
          this.bigBlindIndex = this.bigBlindIndex + 1;
          this.straddleIndex = this.straddleIndex + 1;
          await this.skipDealer(skipDealerIndexes);
          this.dealerIndex %= playersLength;
          this.smallBlindIndex %= playersLength;
          this.bigBlindIndex = (this.smallBlindIndex + 1) % playersLength;
          if (this.straddle == "On-Mandatory" || this.straddle == "On-Optional") {
            this.straddleIndex = (this.bigBlindIndex + 1) % playersLength;
          }
        } else if (
          i == this.dealerIndex + 1 &&
          totalPlayers == 2 &&
          this.players[i].waitForBigBlindCheckbox == true &&
          this.players[i].waitForBigBlindCheckboxValue == true
        ) {
          console.log("IT IS SMALL BLIND INDEX");
          this.dealerIndex = this.dealerIndex + 1;
          this.smallBlindIndex = this.smallBlindIndex + 1;
          this.bigBlindIndex = this.bigBlindIndex + 1;
          this.straddleIndex = this.straddleIndex + 1;

          this.dealerIndex = this.dealerIndex % playersLength;
          this.smallBlindIndex = this.smallBlindIndex % playersLength;
          this.bigBlindIndex = (this.smallBlindIndex + 1) % playersLength;
          if (this.straddle == "On-Mandatory" || this.straddle == "On-Optional") {
            this.straddleIndex = (this.bigBlindIndex + 1) % playersLength;
          }
        }
      }
    }
    if (this.dealer == this.oldDealerIndex) {
      console.log("ITS HERE 3");
      this.dealerIndex = this.dealerIndex + 1;
      this.smallBlindIndex = this.smallBlindIndex + 1;
      this.bigBlindIndex = this.bigBlindIndex + 1;
      this.straddleIndex = this.straddleIndex + 1;

      this.dealerIndex = this.dealerIndex % playersLength;
      this.smallBlindIndex = this.smallBlindIndex % playersLength;
      this.bigBlindIndex = (this.smallBlindIndex + 1) % playersLength;
      if (this.straddle == "On-Mandatory" || this.straddle == "On-Optional") {
        this.straddleIndex = (this.bigBlindIndex + 1) % playersLength;
      }
    }

    this.dealer = this.players[this.dealerIndex].seatIndex;

    console.log("ROOM PLAYERS LENGTH", this.players.length);
    console.log("DEALER INDEX", this.dealerIndex);
    console.log("SMALL BLIND INDEX", this.smallBlindIndex);
    console.log("CURRENT PLAYER", this.currentPlayer);
    console.log("BIG BLIND INDEX", this.bigBlindIndex);
    console.log("STRADDLE INDEX", this.straddleIndex);
    console.log("UPDATED DEALAR", this.dealer);
    console.log("-------------------");
    console.log("ROOM OLD DEALER INDEX", this.oldDealerIndex);
    console.log("ROOM OLD SB INDEX", this.oldSmallBlindIndex);
    console.log("ROOM OLD BB INDEX", this.oldBigBlindIndex);
    console.log(
      "--------------------After SB and BB assign----------------------------------"
    );
    console.log("---Dealer :::", this.players[this.dealerIndex].playerName);
    console.log("--- SB    :::", this.players[this.smallBlindIndex].playerName);
    //console.log("--- BB    :::", this.players[this.bigBlindIndex].playerName);
    console.log("-- current player", this.players[this.currentPlayer]);
    console.log(
      "----------------------------------------------------------------------"
    );

    return this;
  }

  async sbBb(room) {
    for (let i = 0; i < this.waitingPlayers.length; i++) {
      if (
        this.waitingPlayers[i].waitForBigBlindCheckbox == true &&
        this.waitingPlayers[i].waitForBigBlindCheckboxValue == true
      ) {
        let isConsiderAsPlayer = false;
        let seatIndex = [];
        seatIndex.push(this.waitingPlayers[i].seatIndex);
        console.log("SEAT INDEX", seatIndex);
        let playerOfCondition = [];
        for (let j = 0; j < seatIndex.length; j++) {
          playerOfCondition = this.players.filter((x) => {
            return x.seatIndex < seatIndex[j] && x.status != "Ideal";
          });
          if (playerOfCondition.length == 0) {
            playerOfCondition = this.players.filter((x) => {
              return x.seatIndex > seatIndex[j] && x.status != "Ideal";
            });
          }
        }

        console.log("ALL PLAYERS", playerOfCondition);
        for (let k = 0; k < playerOfCondition.length; k++) {
          if (playerOfCondition[k].seatIndex == this.oldBigBlindIndex) {
            console.log("PLAYER OF CONDITION", playerOfCondition[k]);
            for (let l = 0; l < this.players.length; l++) {
              if (
                this.waitingPlayers[i].seatIndex != 0 &&
                playerOfCondition[playerOfCondition.length - 1].seatIndex !=
                this.oldBigBlindIndex
              ) {
                isConsiderAsPlayer = false;
              } else if (
                this.waitingPlayers[i].seatIndex == 0 &&
                playerOfCondition[playerOfCondition.length - 1].seatIndex != this.oldBigBlindIndex
              ) {
                isConsiderAsPlayer = false;
              } else {
                isConsiderAsPlayer = true;
                if (playerOfCondition[k].seatIndex == this.oldDealerIndex) {
                  this.waitingPlayers[i].skipDealer = true;
                }
              }
              console.log("IS CONSIDER PLAYER", isConsiderAsPlayer);
            }
            if (isConsiderAsPlayer == true) {
              this.players.push(this.waitingPlayers[i]);
              this.waitingPlayers.splice(i, 1);
            }
            break;
          }
        }
      }
    }
    return this;
  }

  async skipDealer(skipDealerIndexes) {
    try {
      console.log(
        "skipDealer function called",
        this.dealerIndex,
        this.straddleIndex,
        skipDealerIndexes
      );
      if (skipDealerIndexes.includes(this.dealerIndex)) {
        for (let j = this.dealerIndex; j < this.players.length; j++) {
          this.dealerIndex = this.dealerIndex + 1;
          this.smallBlindIndex = this.smallBlindIndex + 1;
          this.bigBlindIndex = this.bigBlindIndex + 1;
          this.straddleIndex = this.straddleIndex + 1;
          if (!skipDealerIndexes.includes(this.dealerIndex)) {
            break;
          }
        }
      }
      console.log("Roles after skipDealer function");
      console.log("D", this.dealerIndex);
      console.log("SB", this.smallBlindIndex);
      console.log("BB", this.bigBlindIndex);
      console.log("STRADDLE", this.straddleIndex);
      console.log("-------------------------------");
      return;
    } catch (error) {
      console.log(`Error in skipDealer room : ${this?.id}`, error);
      console.error(`Error in skipDealer room : ${this?.id} players : ${JSON.stringify(this?.players,null,2)}`, error);
      return;
    }
  }

  async straddleTimerFunction(room) {
    return new Promise((resolve) => {
      try {
        let straddleTimer = 5; //10;
        Sys.Timers[room.id] = setInterval(
          async function (room) {
            straddleTimer--;
            console.log("------------------");
            console.log("straddleTimer :", straddleTimer);
            console.log("------------------");

            // when timer finished declared timing OR if straddle player took action
            if (straddleTimer < 0 || room.straddleEventTriggered) {
              clearInterval(Sys.Timers[room.id]);
              resolve(room);
            } else if (straddleTimer == 0) {
              await Sys.Io.of(Sys.Config.Namespace.CashPLO6)
                .to(room.id)
                .emit("TurnOffStraddle", {
                  playerId: room.players[room.straddleIndex].id,
                  roomId: room.id,
                  displayTime: straddleTimer,
                });
            } else {
              await Sys.Io.of(Sys.Config.Namespace.CashPLO6)
                .to(room.id)
                .emit("StraddleTwiceTimer", {
                  isStraddle: true,
                  isRIT: false,
                  playerId: room.players[room.straddleIndex].id,
                  roomId: room.id,
                  message: "Game will start in next",
                  totalTimer: 5, //10,
                  currentTimer: straddleTimer,
                });
            }
          },
          1000,
          room
        );
      } catch (error) {
        console.log("Catched Error in straddleTimerFunction :", error);
        console.error(`Catched Error in straddleTimerFunction room : ${room?.id} :`, error);
        clearInterval(Sys.Timers[room.id]);
        resolve(room);
      }
    });
  }
}
function combine(set, k){
  var i, j, combs, head, tailcombs;
  console.log("combine function 1",set.length,k);
  // There is no way to take e.g. sets of 5 elements from
  // a set of 4.
  if (k > set.length || k <= 0) {
      return [];
  }
  // K-sized set has only one K-sized subset.
  if (k == set.length) {
      return [set];
  }
  // There is N 1-sized subsets in a N-sized set.
  if (k == 1) {
      combs = [];
      for (i = 0; i < set.length; i++) {
          combs.push([set[i]]);
      }
      return combs;
  }
  combs = [];
  console.log("combine function called  set.length - k + 1", set.length - k + 1);
  console.log("combine function called set.length", set.length);
  console.log("combine function called k", k);


  for (i = 0; i < set.length - k + 1; i++) {
      // head is a list that includes only our current element.
      head = set.slice(i, i + 1);
      // We take smaller combinations from the subsequent elements
      tailcombs = combine(set.slice(i + 1), k - 1);
      // For each (k-1)-combination we join it with the current
      // and store it to the set of k-combinations.
      for (j = 0; j < tailcombs.length; j++) {
          combs.push(head.concat(tailcombs[j]));
      }
  }
  return combs;
} 
async function dateConvert(newDate) {
  let dt = new Date(newDate);
  let date = dt.getDate();
  let month = parseInt(dt.getMonth() + 1);
  let year = dt.getFullYear();
  let hours = dt.getHours();
  let minutes = dt.getMinutes();
  let seconds = dt.getSeconds();
  let ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12;
  minutes = minutes < 10 ? "0" + minutes : minutes;
  return (
    month +
    "/" +
    date +
    "/" +
    year +
    " " +
    hours +
    ":" +
    minutes +
    ":" +
    seconds +
    " " +
    ampm
  );
}

async function updateClubData(room,player) {
  try {
    let startSessionData = await Sys.Game.CashGame.PLO6.Services.ChipsServices.getDatalog(
      {
        sessionId: player.sessionId,
        category: "debit",
      }
    );
    let SessionCount = await Sys.Game.CashGame.PLO6.Services.ChipsServices.countData(
      { 
        sessionId: player.sessionId,
        type: { $in: ["winner", "lose"] },
      }
    );
    let profit = parseFloat(player.chips) - parseFloat(startSessionData.chips);
    let lastChips = parseFloat(player.chips);
    let clubResultGetData =await Sys.Game.Common.Services.clubService.getClubSingleDataResult({ club_id: room.id });
    let tableDetailsIndex =clubResultGetData.clubHandsDetails.findIndex((e) => e.table_id == room.id);
    let playerDetailsIndex = clubResultGetData.clubHandsDetails[tableDetailsIndex].players.findIndex((e) => e.playerId == player.id);
    clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit =parseFloat(clubResultGetData?.clubHandsDetails[tableDetailsIndex]?.players[playerDetailsIndex]?.profit || 0) + parseFloat(profit);
    clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].lastChips = parseFloat(lastChips);
    clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]["hand"] = clubResultGetData?.clubHandsDetails[tableDetailsIndex]?.players[playerDetailsIndex]?.hand || 0 + SessionCount;
    
    await Sys.Game.Common.Services.clubService.updateClubDataResult(
      { club_id: room.id },
      {
        clubHandsDetails: clubResultGetData["clubHandsDetails"],
      }
    );
  } catch (error) {
    console.error(`Error in updateClubData: room : ${room?.id} player : ${player?.id}`,error,JSON.stringify(room, null, 2));
  }
}

function createActionObject(
  allIn,
  allInAmount,
  check,
  call,
  callAmount,
  raise,
  bet,
  betAmount,
  minRaise,
  maxRaise,
  callANY
) {
  return {
    allIn,
    allInAmount,
    check,
    call,
    callAmount,
    raise,
    bet,
    betAmount,
    minRaise,
    maxRaise,
    callANY,
  };
}

module.exports = Room;
