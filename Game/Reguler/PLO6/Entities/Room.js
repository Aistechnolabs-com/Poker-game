const Sys = require('../../../../Boot/Sys');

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
    lastFoldedPlayerIdArray,
    currentBlindIndex = 0,
    breakTimeCheck,
    roomStatusCheckOnBreak,
    updateAt,
    gameBountyWinners,
    lastBreakOnLevel,
    playerBalance,
    playerTransfer = false,
    startGameCalled = false,
  ) {
    this.id = id;
    this.tableType = tableType;
    this.currencyType = currencyType;
    this.name = name;
    this.smallBlind = smallBlind;
    this.bigBlind = bigBlind;
    this.dealerIndex = dealerIndex || 0;
    this.smallBlindIndex = smallBlindIndex || 0;
    this.bigBlindIndex = bigBlindIndex || 0;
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
      for (const player of players) {
        this.players.push(
          new Sys.Game.Reguler.PLO6.Entities.Player().createObject(player)
        );
      }
    }
    this.gameWinners = [];
    if (gameWinners && Array.isArray(gameWinners)) {
      this.gameWinners = gameWinners;
    }
    this.gameLosers = [];
    if (gameLosers) {
      for (const player of gameLosers) {
        this.gameLosers.push(
          new Sys.Game.Reguler.PLO6.Entities.Player().createObject(player)
        );
      }
    }
    this.gameBountyWinners = [];
    if (gameBountyWinners && Array.isArray(gameBountyWinners)) {
      this.gameBountyWinners = gameBountyWinners;
    }
    this.turnBet = {};
    if (turnBet) {
      this.turnBet = turnBet;
    }
    // other variables
    this.game = null;

    if (game) {
      this.game = new Sys.Game.Reguler.PLO6.Entities.Game().createObject(game);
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
    this.lastFoldedPlayerIdArray = [];
    this.currentBlindIndex = currentBlindIndex;
    this.breakTimeCheck = breakTimeCheck ? breakTimeCheck : false;
    this.updateAt = updateAt || new Date().valueOf();
    this.roomStatusCheckOnBreak = roomStatusCheckOnBreak ? roomStatusCheckOnBreak : false;
    if (lastFoldedPlayerIdArray && Array.isArray(lastFoldedPlayerIdArray)) {
      this.lastFoldedPlayerIdArray = lastFoldedPlayerIdArray;
    }
    this.lastBreakOnLevel = lastBreakOnLevel ? lastBreakOnLevel : null;
    this.playerBalance = playerBalance ? playerBalance : [];
    this.playerTransfer = playerTransfer ? playerTransfer : false;
    this.startGameCalled = startGameCalled ? startGameCalled : false;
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
      room.lastFoldedPlayerIdArray,
      room.currentBlindIndex,
      room.breakTimeCheck,
      room.roomStatusCheckOnBreak,
      room.updateAt,
      room.gameBountyWinners,
      room.lastBreakOnLevel,
      room.playerBalance,
      room.playerTransfer,
      room.startGameCalled
    );
  }

  /*
   * Helper Methods Public
   */
  toJson() {
    let room = {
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
      lastFoldedPlayerIdArray: [],
      currentBlindIndex: this.currentBlindIndex,
      breakTimeCheck: this.breakTimeCheck,
      roomStatusCheckOnBreak: this.roomStatusCheckOnBreak,
      updateAt: this.updateAt || new Date().valueOf(),
      gameBountyWinners: this.gameBountyWinners,
      lastBreakOnLevel: this.lastBreakOnLevel,
      playerBalance: this.playerBalance,
      playerTransfer: this.playerTransfer,
      startGameCalled: this.startGameCalled
    };
    if (this.players.length > 0) {
      this.players.forEach(function (player) {
        room.players.push(
          new Sys.Game.Reguler.PLO6.Entities.Player().createObject(player)
        );
      });
    }
    if (this.gameLosers.length > 0) {
      this.gameLosers.forEach(function (player) {
        room.gameLosers.push(
          new Sys.Game.Reguler.PLO6.Entities.Player().createObject(player)
        );
      });
    }
    if (this.game) {
      room.game = this.game.toJson();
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

  getPreviousPlayerAction() {
    return this.turnBet;
  }

  // Player actions: Check(), Fold(), Bet(bet), Call(), AllIn()
  check(id, hasRaised) {
    console.log("Action Called :: [-CHECK-] ");
    let currentPlayer = this.currentPlayer;
    if (id === this.players[currentPlayer].id) {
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
    let currentPlayer = this.currentPlayer;
    console.log("CURRENT PLAYER", currentPlayer);
    if (id === this.players[currentPlayer].id) {
      this.players[currentPlayer].Fold(this.id, hasRaised);
      return true;
    } else {
      Sys.Log.info("wrong user has made a move");
      return false;
    }
  }

  call(id, hasRaised) {
    console.log("Action Called :: [-CALL-] ");
    let currentPlayer = this.currentPlayer;
    if (id === this.players[currentPlayer].id) {
      this.players[currentPlayer].Call(this.id, hasRaised);
      return true;
    } else {
      Sys.Log.info("wrong user has made a move");
      return false;
    }
  }

  bet(id, amt, hasRaised) {
    console.log("Action Called :: [-BET-] ");
    let currentPlayer = this.currentPlayer;
    if (id === this.players[currentPlayer].id) {
      this.players[currentPlayer].Bet(this.id, amt, hasRaised);
      return true;
    } else {
      console.log("wrong user has made a move");
      return false;
    }
  }

  AllIn(id, hasRaised) {
    console.log("Action Called :: [-ALLIN-] ");
    let currentPlayer = this.currentPlayer;
    if (id === this.players[currentPlayer].id) {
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
    let all = this.losers.concat(this.players);
    let allHands = [];
    for (var i in all) {
      allHands.push({
        playerName: all[i].playerName,
        chips: all[i].chips,
        hand: all[i].cards,
      });
    }
    return allHands;
  }

  AddPlayer(id,socketId,playerName,avatar,fb_avatar,chips,seatIndex,autoBuyin,isIdeal,isSuperPlayer,status, characterData) {
    if (chips >= this.minBuyIn || status == "ReBuyIn") {
      let playerStatus = status == "ReBuyIn" ? status : "Waiting";
      playerStatus = status == "ReBuyWait" ? status : playerStatus;
      let player = new Sys.Game.Reguler.PLO6.Entities.Player(
        id,
        socketId,
        seatIndex,
        playerName,
        avatar,
        "",
        fb_avatar,
        playerStatus,
        parseFloat(chips),
        0,
        parseFloat(chips),
        false,
        false,
        false,
        [],
        autoBuyin,
        0,
        false,
        false,
        false,
        false,
        false,
        null,
        false,
        0,
        false,
        false,
        false,
        false,
        isIdeal,
        0,
        false,
        isSuperPlayer,
        characterData
      );
      let playerGameObj = {
        player: id,
        room: this.id,
        isTournament: true,
        tournamentType: "regular",
        tournament: this.tournament,
        type: this.tableType,
        status: "Running",
      };
      Sys.Game.Reguler.PLO6.Services.playerGameHistoryServices.create(
        playerGameObj
      );
      this.players.push(player);
    }
    return this; // Return Room
  }

  removePlayer(id) {
    for (let i in this.players) {
      if (this.players[i].id === id) {
        this.players[i].status = "Left";
        this.players[i].Fold(this.id, false); // Set hasRais False
        break;
      }
    }
  }

  async StartGame() {
    try {
      console.log("/$$$$$$$$$$$$$$$$$$NEW GAME START$$$$$$$$$$$$$$$$$$$$$$$$/");
      console.log("||  ROOM ");
      console.log("/$$$$$$$$$$$$$$$$$$NEW GAME START$$$$$$$$$$$$$$$$$$$$$$$$/");

      let room = this;
      console.log(`Game Started ${room.id} : ${room.startGameCalled || false} : ${room?.game?.gameNumber || null}`);
      if (room.startGameCalled || room.game) {
        console.log(`Game already started ${room.id}`);
        console.error(`Game already started ${room.id} : ${new Date()}`);
        return;
      }else{
        room.startGameCalled = true;
      }

      if (!room.otherData) {
        room.otherData = {};
      }
      room.otherData.startGameCalled = true;
      clearTimeout(Sys.Timers[`game-${room.id}`]);
      Sys.Timers[`game-${room.id}`] = setTimeout(async function(room){
        try {
          clearTimeout(Sys.Timers[`game-${room.id}`]);
          room = await Sys.Game.Reguler.PLO6.Services.RoomServices.get(room.id);
          let playingCounter = 0;
          let playingKey = 0;
          console.log("/************** Removed Left Player ***********************/");
          // console.log(room.players);
          for (let i = room.players.length - 1; i >= 0; i--) {
            if (room.players[i].status == "Left") {
              console.log(`Removed Id  : ${room.players[i].id} from ${room.id} in start game`);
              room.players.splice(i, 1);
            }
          }
          let remainPlayerArray = [];
          for (let i = 0; i < room.players.length; i += 1) {
            if (
              room.players[i].status != "Ideal" &&
              room.players[i].status != "ReBuyIn"
            ) {
              if (room.players[i].status == "ReBuyWait") {
                room.players[i].status = "Waiting";
              }
              remainPlayerArray.push(room.players[i]);
            }
          }

          // Player Sort By SeatIndex.
          remainPlayerArray.sort(function (a, b) {
            return a.seatIndex - b.seatIndex;
          });

          for (let i = 0; i < room.players.length; i += 1) {
            if (
              room.players[i].status == "Ideal" ||
              room.players[i].status == "ReBuyIn"
            ) {
              remainPlayerArray.push(room.players[i]);
            }
          }
          // Set New Player Arrray : last all Players  Ideals

          room.players = remainPlayerArray;

          await Sys.Game.Reguler.PLO6.Services.RoomServices.update(room);

          for (let i = 0; i < room.players.length; i++) {
            console.log(`player count : ${room.id} : ${room.players[i].id} : ${room.players[i].status}`);
            if (
              room.players[i].status != "Left" &&
              room.players[i].status != "Ideal" &&
              room.players[i].status != "ReBuyIn"
            ) {
              playingCounter++; // Count How Many Player Playing Game.
              playingKey = i;
            }
          }

          if (playingCounter == 1) {
            // if Only One Player in Table
            room.players[playingKey].status = "Waiting"; // When Player is One Then Change Player Status
            room.startGameCalled = false;
          }

          let playersLength = await room.roomPlayerLength(room);
          // Remove Player Which Have Status Left

          await Sys.Game.Reguler.PLO6.Services.RoomServices.update(room);

          if (room.game == null && playersLength >= room.minPlayers) {
            // Tournament Update new Small Blind & BigBlind For Room.

            room.smallBlind = Sys.Tournaments[room.tournament].smallBlind;
            room.bigBlind = Sys.Tournaments[room.tournament].bigBlind;
            const gameobj = {
              roomId: room.id,
              smallBlind: room.smallBlind,
              bigBlind: room.bigBlind,
              status: "Running",
              gameType: room.gameType,
              isTournamentTable: room.isTournamentTable,
              tournamentType: room.tournamentType,
              tournament: room.tournament,
              tableType: room.tableType,
              isCashGame: room.isCashGame,
              otherData: room.otherData,
            };

            let game = await Sys.Game.Reguler.PLO6.Services.GameServices.create(gameobj);
            console.log(`Game Created in Room:> ${room.id} :`,game?.id,game?.gameNumber);
            if (game) {
              let playersLength = await room.roomPlayerLength();
              for (const player of room.players) {
                if (player.status !== "Left" && player.extraChips !== 0) {
                  const extraChips = parseFloat(player.extraChips);
                  player.chips = parseFloat(player.chips) + extraChips; // Add Rebuyin Chips to Original Account
                  player.entryChips = parseFloat(player.entryChips) + extraChips;
                  player.extraChips = 0;

                  console.log("/************** EXTRA CHIPS ***********************/");
                  console.log("| Name  :", player.playerName);
                  console.log("| Extra Chips :", extraChips);
                  console.log("| Chips :", player.chips);
                  console.log("/**************************************************/");

                  if (player.status !== "Ideal") {
                    player.status = "Playing";
                    player.idealPlayer = false;
                  }
                }
              }

              // Select Dealer/SB/BB
              await room.roomDealerPositionSet(room, false, playersLength);

              // Send Brodcast For New Updated Chips
              room = await Sys.Game.Reguler.PLO6.Controllers.RoomProcess.broadcastPlayerInfo(room);
              room.game = game;
              room.game.status = "Running";
              room.game.pot = 0;
              room.game.roundName = "Preflop"; //Start the first round
              room.game.betName = "bet"; //bet,raise,re-raise,cap
              room.game.bets.splice(0, room.players.length);
              room.game.deck.splice(0, room.game.deck.length);
              room.game.board.splice(0, room.game.board.length);
              room.game.history.splice(0, room.game.history.length);
              room.game.otherData.startGameCalled = false;
              room.otherData.startGameCalled = false;
              room.startGameCalled = false;

              // Reset Player
              for (let i = 0; i < room.players.length; i++) {
                room.game.bets[i] = 0;
                room.game.roundBets[i] = 0;
                room.players[i].folded = false;
                room.players[i].talked = false;
                room.players[i].allIn = false;
                room.players[i].isSidepot = false;
                room.players[i].cards.splice(0, room.players[i].cards.length);
              }
              console.log("room.game.roundBets",room.game.gameNumber,room.game.roundBets);
              let sbChips = 0;
              let bbChips = 0;

              if (room.players[room.smallBlindIndex].chips <= room.smallBlind) {
                sbChips = room.players[room.smallBlindIndex].chips;
                room.players[room.smallBlindIndex].allIn = true;
                room.players[room.smallBlindIndex].talked = true;
                room.game.bets[room.smallBlindIndex] = parseFloat(
                  room.players[room.smallBlindIndex].chips
                );
                room.game.history.push({
                  time: new Date(),
                  playerId: room.players[room.smallBlindIndex].id,
                  playerName: room.players[room.smallBlindIndex].playerName,
                  gameRound: room.game.roundName,
                  betAmount: parseFloat(parseFloat(room.players[room.smallBlindIndex].chips).toFixed(4)),
                  totalBetAmount: parseFloat(parseFloat(room.smallBlind).toFixed(4)),
                  playerAction: Sys.Config.Texas.AllIn,
                  remaining: 0,
                });
                room.players[room.smallBlindIndex].chips = 0;
              } else {
                sbChips = room.smallBlind;
                room.players[room.smallBlindIndex].chips -= room.smallBlind;
                room.game.bets[room.smallBlindIndex] = room.smallBlind;
                room.game.history.push({
                  time: new Date(),
                  playerId: room.players[room.smallBlindIndex].id,
                  playerName: room.players[room.smallBlindIndex].playerName,
                  gameRound: room.game.roundName,
                  betAmount: parseFloat(parseFloat(room.smallBlind).toFixed(4)),
                  totalBetAmount: parseFloat(
                    parseFloat(room.smallBlind).toFixed(4)
                  ),
                  playerAction: Sys.Config.Texas.SmallBlind,
                  remaining: parseFloat(
                    parseFloat(room.players[room.smallBlindIndex].chips).toFixed(4)
                  ),
                });
              }

              console.log("room.players[room.smallBlindIndex].playerName",room.game.gameNumber,room.players[room.smallBlindIndex].playerName);
          
              if (room.players[room.bigBlindIndex].chips <= room.bigBlind) {
                bbChips = room.players[room.bigBlindIndex].chips;
                room.players[room.bigBlindIndex].allIn = true;
                room.players[room.bigBlindIndex].talked = true;
                room.game.bets[room.bigBlindIndex] = parseFloat(room.players[room.bigBlindIndex].chips);
                room.game.history.push({
                  time: new Date(),
                  playerId: room.players[room.bigBlindIndex].id,
                  playerName: room.players[room.bigBlindIndex].playerName,
                  gameRound: room.game.roundName,
                  betAmount: parseFloat(
                    parseFloat(room.players[room.bigBlindIndex].chips).toFixed(4)
                  ),
                  totalBetAmount: parseFloat(parseFloat(room.bigBlind).toFixed(4)),
                  playerAction: Sys.Config.Texas.AllIn,
                  remaining: 0,
                });
                room.players[room.bigBlindIndex].chips = 0;
              } else {
                bbChips = room.bigBlind;
                room.players[room.bigBlindIndex].chips -= room.bigBlind;
                room.game.bets[room.bigBlindIndex] = parseFloat(room.bigBlind);
                room.game.history.push({
                  time: new Date(),
                  playerId: room.players[room.bigBlindIndex].id,
                  playerName: room.players[room.bigBlindIndex].playerName,
                  gameRound: room.game.roundName,
                  betAmount: parseFloat(parseFloat(room.bigBlind).toFixed(4)),
                  totalBetAmount: parseFloat(parseFloat(room.bigBlind).toFixed(4)),
                  playerAction: Sys.Config.Texas.BigBlind,
                  remaining: parseFloat(
                    parseFloat(room.players[room.bigBlindIndex].chips).toFixed(4)
                  ),
                });
              }

              console.log("room.players[room.bigBlindIndex].playerName",room.game.gameNumber,room.players[room.bigBlindIndex].playerName);
              // Save Dealer, Small Blind and BigBlind Id in Game History
              room.game.dealerId=room.players[room.dealerIndex].id;
              room.game.smallBlindId=room.players[room.smallBlindIndex].id;
              room.game.bigBlindId=room.players[room.bigBlindIndex].id;
              const message = [];
              message.push({
                playerName : "System",
                message: `Hand #${game.gameNumber}`
              },{
                playerName : "System",
                message : `${room.players[room.dealerIndex].playerName} is dealer.`
               }, {
                 playerName: "System",
                 message: `${room.players[room.smallBlindIndex].playerName} small blind bet ${room.smallBlind}.`
               }, {
                 playerName: "System",
                 message: `${room.players[room.bigBlindIndex].playerName} big blind bet ${room.bigBlind}.`
              })
              Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashRegularPLO6, room.id);
              playersLength = await room.roomPlayerLength();

              if (playersLength >= room.minPlayers) {
                room.game.status = "Running";
                room.status = "Running";
                await Sys.Game.Reguler.PLO6.Controllers.RoomProcess.newGameStarted(room);
                console.log("Befour Initiatet game :",room.game.gameNumber,room.game.roundBets,room.game.bets);
                room.initNewRound();
              }
            } else {
              return new Error(`Game could not start in ${room.id}`);
            }
          } else {
            console.log(`Removing room ${room.id} from mergingRooms in StartGameFunction`,room?.game?.gameNumber,playersLength);
            //remove room from merging rooms
            const index = Sys.Tournaments[room.tournament].mergingRooms.indexOf(room.id);
            if (index > -1) {
              Sys.Tournaments[tournament.id].mergingRooms.splice(index, 1);
            }
            room.otherData.startGameCalled = false;
            room.startGameCalled = false;
          }
        } catch (error) {
          console.error(`Error In start Game Timer: ${room?.id} : `, error);
        }
      },1000,room)
      
    } catch (e) {
      console.error(`Error In start Game : ${this.id} : `, e);
    }
  }

  async initNewRound() {
    console.log("Init new Round");
    let room = this;

    // Update Player Statistics
    await this.updatePlayerStatistics(room);

    console.log("Befor Fill Deck");
    room.game.deck = [];
    await new Sys.Game.Reguler.PLO6.Entities.Deck().fillDeck(room.game.deck);
    room.NewRound();
  }

  async updatePlayerStatistics(room) {
    for (const player of room.players) {
      let playerData =
        await Sys.Game.Reguler.PLO6.Services.PlayerServices.getById(player.id);

      playerData.statistics.tournament.noOfPlayedGames++;
      playerData.statistics.tournament.totalLoseGame =
        playerData.statistics.tournament.noOfPlayedGames -
        playerData.statistics.tournament.totalWonGame;

      await Sys.Game.Reguler.PLO6.Services.PlayerServices.update(
        playerData.id,
        {
          statistics: playerData.statistics,
        }
      );
    }
  }

  async NewRound() {
    console.log("New Round");
    let room = this;
    for (let i in room.players) {
      if (room.players[i].status == "Waiting") {
        room.players[i].status = "Playing";
      }
      if (room.game.bets[i] == undefined || room.game.bets[i] == null) {
        room.game.bets[i] = 0;
      }

      if (room.game.roundBets[i] == undefined || room.game.roundBets[i] == null) {
        room.game.roundBets[i] = 0;
      }
      //Deal 5 cards to each player
      if (!["Ideal", "Left", "ReBuyIn", "ReBuyWait","Waiting"].includes(room.players[i].status)) {
        room.players[i].cards.push(room.game.deck.pop());
        room.players[i].cards.push(room.game.deck.pop());
        room.players[i].cards.push(room.game.deck.pop());
        room.players[i].cards.push(room.game.deck.pop());
        room.players[i].cards.push(room.game.deck.pop());
        room.players[i].cards.push(room.game.deck.pop());
      }
    }
    room.gameWinners = [];
    room.gameLosers = [];
    room.gameBountyWinners = [];

   

    // For Advance board cards
    for (let i = 1; room.game.advanceBoard.length < 5; i++) {
      // console.log("card", room.game.deck[room.game.deck.length - i]);
      if (![1, 5, 7].includes(i)) {
        room.game.advanceBoard.push(room.game.deck[room.game.deck.length - i]);
      }
    }

    let playersLength = await room.roomPlayerLength(room);

    // get currentPlayer
    room.currentPlayer = room.dealerIndex + 3;
    if (room.currentPlayer >= playersLength) {
      room.currentPlayer -= playersLength;
    }
    if (room.currentPlayer >= playersLength) {
      room.currentPlayer -= playersLength;
    }
    //Force Blind Bets

    console.log("--------------------After SB and BB assign----------------------------------");
    console.log(`SBBB : ${room?.id} : ${room?.game?.gameNumber} :${room?.status} : ${room?.game?.roundName} : ${room?.currentPlayer}`,JSON.stringify(room?.players));
    console.log("----------------------------------------------------------------------");
    console.log(room.game.bets);

    room.status = "Running";

    for (let i = 0; i < room.players.length; i++) {
      if (room.players[i].status == "ReBuyWait") {
        room.players[i].status = "Waiting";
      }
    }

    Sys.Game.Reguler.PLO6.Controllers.RoomProcess.newRoundStarted(room);
  }


  /** Start : Current  Player  Turn Button Action  */

  async getCurrentTurnButtonAction() {
    try {
      const maxBet = parseFloat(this.getMaxBet(this.game.bets));
      const currentPlayerBet = this.game.bets[this.currentPlayer] || 0;
      const yourBet = parseFloat(currentPlayerBet);
      const raisedAmount = this.turnBet.raisedAmount || 0;
      console.log(`Get Current Turn Button Action :${this.game.gameNumber} : ${this.game.roundName} : ${this.currentPlayer} :`,this.game.bets,maxBet,currentPlayerBet,raisedAmount);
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
        console.log("PREVIOUS", previousPlayerAction.action);
        playerChips = previousAction
          ? parseFloat(3 * lastPlayerTotalBet) +
            otherPlayersTotalBet +
            this.game.pot
          : this.game.pot;
        playerChips -= yourBet;
        console.log("playerChips=>", playerChips);
        if (playerChips > parseFloat(this.players[this.currentPlayer].chips)) {
          playerChips = parseFloat(this.players[this.currentPlayer].chips);
        }
      } else {
        playerChips = parseFloat(this.players[this.currentPlayer].chips);
      }

      let minRaisedAmount;

      if (lastPlayerBet) {
        const maxBetDouble = parseFloat(this.game.maxBetOnRaise) * 2;
        const lastPlayerBetDouble = parseFloat(lastPlayerBet.betAmount) * 2;
        minRaisedAmount = (maxBetDouble - yourBet) > 0 ?  maxBetDouble - yourBet : lastPlayerBetDouble;
      } else {
        const maxBetDouble = parseFloat(this.game.maxBetOnRaise) * 2;
        minRaisedAmount = (maxBetDouble - yourBet) > 0 ?  maxBetDouble - yourBet : parseFloat(this.game.maxBetOnRaise + raisedAmount) - yourBet;
      }

      let isUnqualifiedRaise = this.game.isUnqualifiedRaise;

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

      const playerRoundRaised = parseFloat(
        this.players[this.currentPlayer].roundRaisedAmount
      );

      console.log(
        "/------------------------------------------------------------------------------------------/"
      );
      console.log(
        "player Name        : ",
        this.players[this.currentPlayer].playerName
      );
      console.log("Max Bet            : ", maxBet);
      console.log("Your Bet           : ", yourBet);
      console.log("Player Chips       : ", playerChips);
      console.log("RaisedAmount       : ", raisedAmount);
      console.log("Call Value         : ", parseFloat(maxBet - yourBet));
      console.log("Min Raised Amount  : ", minRaisedAmount);
      console.log("isUnqualified  : ", isUnqualifiedRaise);
      console.log("playerRoundRaised  : ", playerRoundRaised);
      console.log(
        "/------------------------------------------------------------------------------------------/"
      );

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
        console.log("ROUND NAMES", room.game.roundName);
        console.log("room.game.bets: ", room.game.bets);

        let totalBetAmt = 0.0;
        if (room.game.bets.length > 0) {
          totalBetAmt = room.game.bets.reduce((acc, bet) => acc + bet, 0);
          console.log("Check ....... totalBetAmt: ", totalBetAmt);
        }

        minRaisedAmount = Math.min(minRaisedAmount, parseFloat(playerChips));
        if (this.game.roundName !== "Preflop" && parseFloat(totalBetAmt) === 0) {
          if (room.limit === "pot_limit") {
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
              Math.min(
                parseFloat(room.game.pot),
                parseFloat(this.players[this.currentPlayer].chips)
              ),
              callANY
            );
          } else {
            return createActionObject(
              false,
              0,
              true,
              false,
              0.0,
              true,
              false,
              parseFloat(minRaisedAmount),
              parseFloat(minRaisedAmount),
              parseFloat(playerChips),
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
      console.error(
        "Catched error in PLO6 room.getCurrentTurnButtonAction :",
        e
      );
      throw new Error(
        e.message || "getCurrentTurnButtonAction Error in ",
        this?.id
      );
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


   // Playing Player Lenght
  async roomPlayerLength() {
    if (!Array.isArray(this.players)) {
      throw new Error("Invalid room or players array");
    }
    const validStatuses = ["Left", "Ideal", "ReBuyIn", "ReBuyWait"];
    // Count players who are not in valid statuses
    return this.players.reduce((acc, player) => (!validStatuses.includes(player.status) ? acc + 1 : acc), 0);
  }


  async roomDealerPositionSet(room, idDealerIgnore, playersLength) {
    if (this.dealer == -1) {
      // console.log("First Time Game Play :");
      this.dealer = this.players.length ? this.players[0].seatIndex : this.dealer;
    }

    // console.log("Old Dealer Seatindex :", this.dealer);
    // Find Next Dealer By Seatindex
    let newDealerFound = false;

    const validStatuses = ["Left", "Ideal", "ReBuyIn", "ReBuyWait"];
    for (let i = 0; i < this.players.length; i++) {
      if (!validStatuses.includes(this.players[i].status)) {
        if (this.players[i].seatIndex > this.dealer) {
          this.dealer = this.players[i].seatIndex;
          newDealerFound = true;
          this.dealerIndex = i;
          break;
        }
      }
    }

    if (newDealerFound == false) {
      for (let i = 0; i < this.players.length; i++) {
        if (!validStatuses.includes(this.players[i].status)) {
          if (this.players[i].seatIndex < this.dealer) {
            this.dealer = this.players[i].seatIndex;
            this.dealerIndex = i;
            break;
          }
        }
      }
    }

    // console.log("New Dealer Seatindex :", this.dealerIndex);
    playersLength = await this.roomPlayerLength()

    //Identify Small and Big Blind player index
    if (this.dealerIndex >= playersLength) {
      this.dealerIndex = 0;
    }

    this.smallBlindIndex = this.dealerIndex + 1;
    if (this.smallBlindIndex >= playersLength) {
      this.smallBlindIndex = 0;
    }
    if (this.smallBlindIndex >= playersLength) {
      this.smallBlindIndex -= playersLength;
    }

    this.bigBlindIndex = this.dealerIndex + 2;
    if (this.bigBlindIndex >= playersLength) {
      //this.bigBlindIndex -= playersLength;
      this.bigBlindIndex == this.smallBlindIndex + 1;
    }
    if (this.bigBlindIndex >= playersLength) {
      this.bigBlindIndex -= playersLength;
    }
    this.currentPlayer = this.dealerIndex + 3;
    if (this.currentPlayer >= playersLength) {
      this.currentPlayer -= playersLength;
    }
    if (this.currentPlayer >= playersLength) {
      this.currentPlayer -= playersLength;
    }

    // console.log(
    //   "--------------------After SB and BB assign----------------------------------"
    // );
    // console.log("---Dealer :::", this.players[this.dealerIndex].playerName);
    // console.log("--- SB    :::", this.players[this.smallBlindIndex].playerName);
    // console.log("--- BB    :::", this.players[this.bigBlindIndex].playerName);
    // console.log("-- current player", this.currentPlayer);
    // console.log(
    //   "----------------------------------------------------------------------"
    // );
    return true;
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


module.exports = Room



