const Sys = require("../../../../Boot/Sys");
const moment = require("moment-timezone");

module.exports = {
  roomInfo: async function (socket, data) {
    try {
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room || room.length == 0) {
        return {
          status: "fail",
          result: null,
          message: "Table not found",
          statusCode: 404,
        };
      }
      let result = {
        id: room.id,
        tableNumber: room.tableNumber,
        name: room.name,
        smallBlind: parseFloat(room.smallBlind),
        bigBlind: parseFloat(room.bigBlind),
        minPlayers: parseFloat(room.minPlayers),
        maxPlayers: parseFloat(room.maxPlayers),
        minBuyIn: parseFloat(room.minBuyIn),
        maxBuyIn: parseFloat(room.maxBuyIn),
        type: room.type,
        gameLimit: room.gameLimit,
        joinedPlayer: [],
      };
      for (const player of room.players) {
        if (player.status !== "Left") {
          result.joinedPlayer.push(player.id);
        }
      }
      return {
        status: "success",
        message: "table detail",
        result: result,
      };
    } catch (e) {
      console.log("Error in roomInfo : ", e);
      return new Error(e);
    }
  },

  subscribeRoom: async function (socket, data) {
    try {
      console.log("Subscribe Room is called");
      let player =
        await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(
          data.playerId
        );
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player detail not found",
          statusCode: 404,
        };
      }
      let room =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.checkRoomSeatAvilability(
          socket,
          data
        );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Data not found",
          statusCode: 404,
        };
      }
      console.log(
        "room and player type",
        room.isCashGame,
        player.isCash,
        typeof room.isCashGame,
        typeof player.isCash
      );
      if (room.isCashGame != player.isCash) {
        return {
          status: "fail",
          result: null,
          message: "Not allowed to play in this table.",
          statusCode: 404,
        };
      }
      socket.join(room.id); // Subscribe Room.
      let result = {};
      let gameNumber = "";
      let gameId = "";

      const playerInRoom = room.players.find((p) => p.id === player.id && p.status !== "Left") || room.waitingPlayers.find((p) => p.id === player.id && p.status !== "Left");
      if (playerInRoom) {
        playerInRoom.socketId = socket.id;
        playerInRoom.avatar = parseFloat(player.profilePic);
        playerInRoom.profilePicUrl = player.profilePicUrl;
        playerInRoom.characterData = player.characterData;
      }

      console.log("check, subsctibe", room.status, room.game);
      if (room.game && room.status == "Running") {
        let sidePot = room.game.gamePot;
        console.log("sidepot and gamepot updates", sidePot);
        result.history = room.game.history;
        result.currentRound = room.game.roundName;
        result.cards = room.game.board;
        result.extraCards = [];
        if (
          room.runItTwice == "On-Mandatory" ||
          (room.runItTwice == "On-Optional" && room.game.roundName != "River")
        ) {
          result.extraCards = room.game.extraBoard;
        }
        result.potAmount = room.game.pot;
        result.PlayerSidePot = {
          sidePot: sidePot,
          mainPot: room.game.gameMainPot,
        };

        result.totalTablePotAmount = room.game.gameMainPot;
        if ((sidePot != undefined || sidePot != null) && sidePot.length > 0) {
          console.log("inside sidepot", sidePot);
          result.totalTablePotAmount = +parseFloat(
            sidePot.reduce(
              (partial_sum, a) =>
                parseFloat(partial_sum) + parseFloat(a.sidePotAmount),
              0
            ) + room.game.gameMainPot
          ).toFixed(4);
        }
        console.log("result.totalTablePotAmount", result.totalTablePotAmount);

        if (room.game.roundName == "Preflop") {
          result.totalTablePotAmount = room.game.bets.reduce(
            (partial_sum, a) => parseFloat(partial_sum) + parseFloat(a),
            0
          );
        }
        gameNumber = room.game.gameNumber;
        gameId = room.game.id;
      } else {
        result.history = [];
        result.currentRound = "";
        result.cards = [];
        result.extraCards = [];
        result.potAmount = 0;
        result.PlayerSidePot = { sidepot: [], mainPot: 0 };
        result.totalTablePotAmount = 0;
      }
      socket.myData = {};

      room =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastPlayerInfo(
          room
        );
      if (room.queue == true) {
        room =
          await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(
            room
          );
      }

      if (room.game) {
        let playersCards = [];
        let sendBroadcast = true;
        if (
          room.straddle == "On-Optional" &&
          room.straddleEventTriggered == false &&
          room.status != "Running"
        ) {
          sendBroadcast = false;
        }
        if (sendBroadcast) {
          for (const player of room.players) {
            if (player.status === "Playing" && !player.folded) {
              playersCards.push({
                playerId: player.id,
                cards: ["BC", "BC"],
              });
            }
          }

          Sys.Io.of(Sys.Config.Namespace.CashTexas)
            .to([socket.id])
            .emit("OnSubscibePlayersCards", {
              playersCards: playersCards,
              roomId: room.id,
            });

          // Send Player Cards in his Socket.
          let allPlayersCards = [];
          let superPlayer = [];
          for (const player of room.players) {
            console.log(
              "####################3Socket ID ################:-",
              socket.id
            );
            console.log("####################player.status :-", player.status);
            console.log("#################### cards:-", player.cards);

            if (
              player.id === data.playerId &&
              player.status === "Playing" &&
              player.cards.length === 2
            ) {
              Sys.Io.of(Sys.Config.Namespace.CashTexas)
                .to([socket.id])
                .emit("OnPlayerCards", {
                  playerId: player.id,
                  cards: player.cards,
                  roomId: room.id,
                  showFoldedCards: player.folded,
                });

              if (!player.folded) {
                Sys.Helper.Poker.getHandRanking(
                  player.cards,
                  room.game.board,
                  room.id
                )
                  .then((result) => {
                    Sys.Io.of(Sys.Config.Namespace.CashTexas)
                      .to([socket.id])
                      .emit("PokerPlayerHandRanking", result);
                  })
                  .catch((error) => {
                    console.error(
                      `Error while getting hand rank of player: ${error}`
                    );
                    throw error;
                  });
              }
            }

            allPlayersCards.push({
              playerId: player.id,
              cards: player.cards,
            });

            if (player.isSuperPlayer) {
              superPlayer.push(player);
            }
          }

          if (player.isSuperPlayer) {
            await Sys.Io.of(Sys.Config.Namespace.CashTexas)
              .to([socket.id])
              .emit('superPlayerData', {
                playersCards: allPlayersCards,
                roomId: room.id,
                tableCards: room.game ? room.game.advanceBoard : [],
              });
          }
        }
      }

      //check if player alredy in array
      let oldPlayer = null;
      let oldPlayerLeftTimeDiff = null;
      if (room) {
        oldPlayer = room.players.find(
          (p) => p.id === player.id && p.status === "Left"
        );
        if (!oldPlayer) {
          oldPlayer = room.oldPlayers.find(
            (p) => p.id === player.id && p.status === "Left"
          );
        }
      }
      let minBuyIn = room.minBuyIn;
      let maxBuyIn = room.maxBuyIn;
      let oldPlayerBuyIn = 0;
      let playerLastChips = 0;

      // check for old player joiningchips
      if (oldPlayer) {
        console.log("oldplayer****");
        let oldPlayerLeftTime = moment(new Date(oldPlayer.oldPlayerLeftTime))
          .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
          .format();
        oldPlayerLeftTimeDiff = moment
          .duration(
            moment()
              .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
              .diff(
                moment(new Date(oldPlayer.oldPlayerLeftTime)).tz(
                  Intl.DateTimeFormat().resolvedOptions().timeZone
                )
              )
          )
          .asMinutes();
        console.log("oldPlayerLeftTime", oldPlayerLeftTime);
        console.log(
          "Current time",
          moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format()
        );
        console.log("oldPlayerLeftTimeDiff", oldPlayerLeftTimeDiff);
        if (
          oldPlayer.chips > minBuyIn &&
          player.chips >= oldPlayer.chips &&
          Sys.Config.Texas.oldPlayerLeftTimeInMin >= oldPlayerLeftTimeDiff
        ) {
          let clubResultGetData =
            await Sys.Game.Common.Services.clubService.getClubSingleDataResult({
              club_id: data.roomId,
            });
          if (clubResultGetData) {
            let tableDetailsIndex =
              clubResultGetData.clubHandsDetails.findIndex(
                (e) => JSON.stringify(e.table_id) == JSON.stringify(data.roomId)
              );
            if (clubResultGetData.clubHandsDetails[tableDetailsIndex]) {
              let players =
                clubResultGetData.clubHandsDetails[tableDetailsIndex].players;
              if (players) {
                for (let player of players) {
                  if (data.playerId == player.playerId) {
                    playerLastChips = parseFloat(player.lastChips).toFixed(2);
                  }
                }
                if (
                  playerLastChips > minBuyIn &&
                  player.chips > playerLastChips
                ) {
                  oldPlayerBuyIn = playerLastChips;
                }
              }
            }
          }
          oldPlayerBuyIn = oldPlayer.chips;
          if (
            playerLastChips >= oldPlayer.chips &&
            playerLastChips > minBuyIn &&
            player.chips > playerLastChips
          ) {
            oldPlayerBuyIn = playerLastChips;
          }
        } else {
          oldPlayerBuyIn = 0;
          room.oldPlayers = room.oldPlayers.filter((x) => x.id != oldPlayer.id);
        }
      } else {
        oldPlayerBuyIn = 0;
      }

      console.log(
        "subscribe player min and max buyin",
        minBuyIn,
        maxBuyIn,
        playerLastChips
      );
      console.log(
        "subscribe player min and max buyin",
        minBuyIn,
        maxBuyIn,
        oldPlayerBuyIn
      );
      console.log("room.limit :", room.limit);

      // prebet options
      let defaultButtons = {
        playerId: data.playerId,
        sitOutNextHand: false,
        sitOutNextBigBlind: false,
        isFold: false,
        isCheck: false,
        isCall: false,
      };
      for (let player of room.players) {
        if (
          player.id == player.id &&
          player.status != "Left" &&
          player.status != "Ideal"
        ) {
          defaultButtons = {
            playerId: player.id,
            sitOutNextHand: player.sitOutNextHand,
            sitOutNextBigBlind: player.sitOutNextBigBlind,
            isFold: player.isFold,
            isCheck: player.isCheck,
            isCall: player.isCall,
          };
          break;
        }
      }

      Sys.Io.of(Sys.Config.Namespace.CashTexas)
        .to([socket.id])
        .emit("OnSubscribeRoom", {
          roomId: room.id,
          tableNumber: `${room.name} ${room.tableNumber} ${gameNumber}`,
          gameHistory: result,
          turnTime: parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
          limitType: room.limit,
          minBuyIn: minBuyIn,
          maxBuyIn: maxBuyIn,
          smallBlindChips: parseFloat(room.smallBlind),
          bigBlindChips: parseFloat(room.bigBlind),
          oldPlayerBuyIn: parseFloat(oldPlayerBuyIn),
          gameId: gameId,
          defaultButtons: defaultButtons,
          straddlePlayerId:
            room.straddleIndex != null && room.straddleEventTriggered
              ? room.getStraddlePlayer().id
              : null,
          straddleChips:
            room.straddleIndex != null && room.straddleEventTriggered
              ? (room.game && room.game.bets.length) > room.straddleIndex
                ? parseFloat(room.game.bets[room.straddleIndex])
                : 0
              : 0,
          //straddleChips: (room.straddleIndex != null && room.straddleEventTriggered) ? parseFloat(room.game.bets[room.straddleIndex]) : null,
          straddlePlayerChips:
            room.straddleIndex != null && room.straddleEventTriggered
              ? parseFloat(room.getStraddlePlayer().chips)
              : null,
        });

      if (room.queue == true) {
        console.log("room.queue of subscribe room calling ");
        room =
          await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(
            room
          );
      }
      // End
      return {
        status: "success",
        result: {
          roomId: room.id,
          tableNumber: `${room.name} ${room.tableNumber} ${gameNumber}`,
          gameHistory: result,
          turnTime: parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
          limitType: room.limit,
          minBuyIn: minBuyIn,
          maxBuyIn: maxBuyIn,
          smallBlindChips: parseFloat(room.smallBlind),
          bigBlindChips: parseFloat(room.bigBlind),
          oldPlayerBuyIn: parseFloat(oldPlayerBuyIn),
          gameId: gameId,
          defaultButtons: defaultButtons,
          gameStatus: room.game ? room.game.status : room.status,
          previousGameNumber: room.previousGameNumber || null,
          previousGameId: room.previousGameId || null,
        },
        message: "Player subscribed successfuly.",
      };
    } catch (e) {
      console.log("Error in subscribeRoom : ", e);
      return new Error(e);
    }
  },

  playerOnline: async function (socket, data) {
    try {
      console.log("PlayerOnline Room is called");
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }

      let totalPlayers = 0;
      let dontStarttGameIfLowChips = false;

      let totalWaitingPlayers = room.waitingPlayers.filter(
        (player) => player.waitForBigBlindCheckbox
      ).length;
      if (totalWaitingPlayers > 0 && room.players.length == 1) {
        room.players.push(room.waitingPlayers[0]);
        room.waitingPlayers.splice(0, 1);
      }

      let playingPlayers = room.players.filter(
        (player) => player.status === "Playing"
      ).length;

      for (let player of room.players) {
        console.log("ROOM PLAYERS", player.playerName, player.status);
        if (player.id == data.playerId && player.status != "Left") {
          player.defaultActionCount = 0;
          player.status = "Waiting";
          player.oldPlayerLeftTime = null;
          player.subscribeTime = new Date();
          player.idealTime = null;
          player.sitOutNextHand = false;
          player.sitOutNextBigBlind = false;
          if (playingPlayers >= 2 && player.isBot == false) {
            player.waitForBigBlindCheckbox = true;
            player.waitForBigBlindCheckboxValue = true;
          }
          Sys.Io.of(Sys.Config.Namespace.CashTexas)
            .to(room.id)
            .emit("onIdealPlayer", {
              playerId: player.id,
              status: false,
              roomId: room.id,
            });
          if (player.chips <= 0) {
            // console.log("popup open for player from playerOnline", player.id);
            player.status = "Ideal";
            Sys.Io.of(Sys.Config.Namespace.CashTexas)
              .to(player.socketId)
              .emit("OnOpenBuyInPanel", {
                playerId: player.id,
                roomId: room.id,
              });
            dontStarttGameIfLowChips = true;
          }
        }
        console.log(
          "ROOM PLAYERS AFTER",
          player.playerName,
          player.status,
          player.waitForBigBlindCheckbox,
          player.waitForBigBlindCheckboxValue
        );
        if (player.status != "Left" && player.status != "Ideal") {
          totalPlayers++;
        }
      }
      room =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastPlayerInfo(
          room
        );
      if (room.queue == true) {
        room =
          await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(
            room
          );
      }
      // Start Room if not running
      if (room.game) {
        console.log("room.game is present in playeronline", room.game.status);
        if (
          room.status != "Running" &&
          room.game.status == "Finished" &&
          totalPlayers >= room.minPlayers &&
          room.timerStart == false &&
          dontStarttGameIfLowChips == false &&
          room.tempStatus != "inTransit"
        ) {
          console.log("**************************************");
          console.log("New Game Startin from PlayeroNLINE");
          room.timerStart = true;
          room.StartGame();
        }
      } else {
        if (
          room.status != "Running" &&
          totalPlayers >= room.minPlayers &&
          room.timerStart == false &&
          dontStarttGameIfLowChips == false &&
          room.tempStatus != "inTransit"
        ) {
          console.log("**************************************");
          console.log("game started from PlayeroNLINE");
          console.log("**************************************");
          room.timerStart = true;
          room.StartGame();
        }
      }
      return {
        status: "success",
        result: data.playerId,
        message: "Player Live now",
      };
    } catch (e) {
      console.log("Error in playerOnline : ", e);
      return new Error(e);
    }
  },

  playerMuckAction: async function (socket, data) {
    try {
      console.log("playerMuckAction Room is called");
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }
      for (let player of room.players) {
        if (player.id == data.playerId && player.status != "Left") {
          player.muck = data.action;
        }
      }
      return {
        status: "success",
        result: data.playerId,
        message: "Player Muck Option Done",
      };
    } catch (e) {
      console.log("Error in playerMuckAction : ", e);
      return new Error(e);
    }
  },

  playersCards: async function (socket, data) {
    try {
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }
      let cards = [];
      for (let player of room.players) {
        if (player.id == data.playerId && player.status == "Playing") {
          cards = player.cards;
        }
      }
      return {
        status: "success",
        result: {
          cards: cards,
        },
        message: "Player Cards.",
      };
    } catch (e) {
      console.log("Error in playersCards : ", e);
      return new Error(e);
    }
  },

  reconnectGame: async function (socket, data) {
    try {
      console.log(
        "Reconnect Room socket ID ############################: ",
        socket.id
      );
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }
      let playerFound = false;
      for (let i = 0; i < room.players.length; i++) {
        if (
          room.players[i].id == data.playerId &&
          room.players[i].status != "Left"
        ) {
          playerFound = true;
          room.players[i].socketId = socket.id;
        }
      }
      if (!playerFound) {
        return {
          status: "fail",
          result: null,
          message: "Oops Game Not Running!",
        };
      }

      room = await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
      socket.join(room.id); // Subscribe Room.

      let result = {};
      if (room.game && room.status == "Running") {
        let sidePot = room.game.gamePot;
        result.history = room.game.history;
        result.currentRound = room.game.roundName;
        result.cards = room.game.board;
        result.extraCards = [];
        if (
          (room.runItTwice == "On-Mandatory" ||
            room.runItTwice == "On-Optional") &&
          room.game.roundName != "River"
        ) {
          result.extraCards = room.game.extraBoard;
        }
        result.potAmount = room.game.pot;
        result.PlayerSidePot = {
          sidePot: sidePot,
          mainPot: room.game.gameMainPot,
        };
        result.totalTablePotAmount = room.game.gameMainPot;
        if ((sidePot != undefined || sidePot != null) && sidePot.length > 0) {
          console.log("inside sidepot", sidePot);
          result.totalTablePotAmount = +parseFloat(
            sidePot.reduce(
              (partial_sum, a) =>
                parseFloat(partial_sum) + parseFloat(a.sidePotAmount),
              0
            ) + room.game.gameMainPot
          ).toFixed(4);
        }
        console.log("result.totalTablePotAmount", result.totalTablePotAmount);

        if (room.game.roundName == "Preflop") {
          result.totalTablePotAmount = room.game.bets.reduce(
            (partial_sum, a) => parseFloat(partial_sum) + parseFloat(a),
            0
          );
        }
      } else {
        result.history = [];
        result.currentRound = "";
        result.cards = [];
        result.extraCards = [];
        result.potAmount = 0;
        result.PlayerSidePot = { sidepot: [], mainPot: 0 };
        result.totalTablePotAmount = 0;
      }
      socket.myData = {};
      Sys.Io.of(Sys.Config.Namespace.CashTexas)
        .to(socket.id)
        .emit("ResetGame", { roomId: room.id });


      room =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastPlayerInfo(
          room
        );
      if (room.queue == true) {
        room =
          await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(
            room
          );
      }

      let minBuyIn = room.minBuyIn;
      let maxBuyIn = room.maxBuyIn;

      setTimeout(async () => {

        if (room.game) {
          let playersCards = [];
          let sendBroadcast = true;
          if (
            room.straddle == "On-Optional" &&
            room.straddleEventTriggered == false &&
            room.status != "Running"
          ) {
            sendBroadcast = false;
          }
          if (sendBroadcast) {
            for (let i = 0; i < room.players.length; i++) {
              if (
                room.players[i].status == "Playing" &&
                room.players[i].folded == false
              ) {
                playersCards.push({
                  playerId: room.players[i].id,
                  cards: ["BC", "BC"],
                });
              }
            }
            Sys.Io.of(Sys.Config.Namespace.CashTexas)
              .to([socket.id])
              .emit("OnSubscibePlayersCards", {
                playersCards: playersCards,
                roomId: room.id,
              });

            // Send Player Cards in his Socket.
            let allPlayersCards = [];
            let superPlayer = [];
            for (let i = 0; i < room.players.length; i++) {
              console.log(
                "####################room.players[i].status :-",
                socket.id,
                room.players[i].status,
                room.players[i].cards
              );
              if (
                room.players[i].id == data.playerId &&
                room.players[i].status == "Playing"
              ) {
                Sys.Io.of(Sys.Config.Namespace.CashTexas)
                  .to([socket.id])
                  .emit("OnPlayerCards", {
                    playerId: room.players[i].id,
                    cards: room.players[i].cards,
                    roomId: room.id,
                    showFoldedCards: room.players[i].folded,
                  });
                if (!room.players[i].folded) {
                  Sys.Helper.Poker.getHandRanking(
                    room.players[i].cards,
                    room.game.board,
                    room.id
                  )
                    .then((result) => {
                      Sys.Io.of(Sys.Config.Namespace.CashTexas)
                        .to([socket.id])
                        .emit("PokerPlayerHandRanking", result);
                    })
                    .catch((error) => {
                      console.error(
                        `Error while getting hand rank of player: ${error}`
                      );
                      throw error;
                    });
                }
              }
              if (room.players[i]) {
                allPlayersCards.push({
                  playerId: room.players[i].id,
                  cards: room.players[i].cards,
                });
                if (room.players[i].isSuperPlayer == true) {
                  superPlayer.push(room.players[i]);
                }
              }
            }

            if (player.isSuperPlayer) {
              await Sys.Io.of(Sys.Config.Namespace.CashTexas)
                .to([socket.id])
                .emit('superPlayerData', {
                  playersCards: allPlayersCards,
                  roomId: room.id,
                  tableCards: room.game ? room.game.advanceBoard : [],
                });
            }
          }
        }


        Sys.Io.of(Sys.Config.Namespace.CashTexas)
          .to([socket.id])
          .emit("OnSubscribeRoom", {
            roomId: room.id,
            tableNumber: room.game
              ? `${room.name} ${room.tableNumber} ${room.game.gameNumber}`
              : "",
            gameHistory: result,
            turnTime: parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
            limitType: room.limit,
            minBuyIn: minBuyIn,
            maxBuyIn: maxBuyIn,
            smallBlindChips: parseFloat(room.smallBlind),
            bigBlindChips: parseFloat(room.bigBlind),
            gameId: room.game ? room.game.id : "",
            straddlePlayerId:
              room.straddleIndex != null && room.straddleEventTriggered
                ? room.getStraddlePlayer().id
                : null,
            straddleChips:
              room.straddleIndex != null && room.straddleEventTriggered
                ? room.game.bets.length > room.straddleIndex
                  ? parseFloat(room.game.bets[room.straddleIndex])
                  : 0
                : 0,
            //straddleChips: (room.straddleIndex != null && room.straddleEventTriggered) ? parseFloat(room.game.bets[room.straddleIndex]) : null,
            straddlePlayerChips:
              room.straddleIndex != null && room.straddleEventTriggered
                ? parseFloat(room.getStraddlePlayer().chips)
                : null,

            previousGameNumber: room.previousGameNumber || null,
            previousGameId: room.previousGameId || null,
          });

      }, 1000);


      return {
        status: "success",
        result: {
          roomId: room.id,
          tableNumber: room.game
            ? `${room.name} ${room.tableNumber} ${room.game.gameNumber}`
            : "",
          gameHistory: result,
          turnTime: parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
          limitType: room.limit,
          minBuyIn: minBuyIn,
          maxBuyIn: maxBuyIn,
          smallBlindChips: parseFloat(room.smallBlind),
          bigBlindChips: parseFloat(room.bigBlind),
          gameId: room.game ? room.game.id : "",
          gameStatus: room.game ? room.game.status : room.status,
          previousGameNumber: room.previousGameNumber || null,
          previousGameId: room.previousGameId || null,
        },
        message: "Player subscribed successfuly.",
      };
    } catch (e) {
      console.log("Error in subscribeRoom : ", e);
      return new Error(e);
    }
  },

  unSubscribeRoom: async function (socket, data) {
    try {
      console.log("unSubscribeRoom data : ", socket.id, data);
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "success",
          result: null,
          message: "Room not found",
        };
      }

      if (room.waitingList.length > 0 && room.queue == true) {
        for (let i = 0; i < room.waitingList.length; i++) {
          if (room.waitingList[i].playerId == data.playerId) {
            clearInterval(Sys.Timers["WaitingList_" + data.playerId]);
            room.waitingList.splice(i, 1);
          }
        }
        room =
          await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(
            room
          );
      }
      socket.leave(data.roomId);
      return {
        status: "success",
        message: "Player unsubscribed successfuly.",
        result: null,
      };
    } catch (e) {
      console.log("Error in unSubscribeRoom : ", e);
      return new Error(e);
    }
  },

  joinRoom: async function (socket, data) {
    try {
      let m_start_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_start_date)
      )
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_end_date)
      )
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format("YYYY-MM-DD HH:mm");
      let current_date = moment()
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format("YYYY-MM-DD HH:mm");
      //END: Chirag 31-08-2019 code add to check if system under maintenance if not so game continue running and if under maintenance show game not running

      if (
        data.playerId != "623c8a8c6ee5956f7de29db1" &&
        data.playerId != "622aeee242c0a16b3aa9e642" &&
        data.playerId != "620b60265d348c1b34bb5179" &&
        data.playerId != "620b7a6e5d348c1b34bb520e" &&
        data.playerId != "620b7c0d5d348c1b34bb5214" &&
        data.playerId != "620c964ebf140d1cb94a7b22" &&
        ((current_date >= m_start_date &&
          current_date <= m_end_date &&
          Sys.Setting.maintenance.status == "active") ||
          Sys.Setting.maintenance.quickMaintenance == "active")
      ) {
        return {
          status: "fail",
          result: null,
          message:
            "System under maintenance you are not allow to join the room",
          statusCode: 401,
        };
      } else {
        console.log("1 controller Join Room:", data);

        let player =
          await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(
            data.playerId
          );
        data.socketId = socket.id;
        if (player.chips < data.chips) {
          return {
            status: "fail",
            message: "Insufficient chips.",
          };
        }
        let room = null;
        let testRoomPlayers =
          await Sys.Game.CashGame.Texas.Services.RoomServices.get(data.roomId);

        let playersLength = 0;
        if (testRoomPlayers.players) {
          for (let i = 0; i < testRoomPlayers.players.length; i++) {
            if (testRoomPlayers.players[i].status != "Left") {
              playersLength++;
            }
          }
        }
        playersLength = testRoomPlayers.waitingPlayers.reduce(
          (accumulator, plr) =>
            plr.status != "Left" ? accumulator + 1 : accumulator,
          playersLength
        );
        if (playersLength >= testRoomPlayers.maxPlayers) {
          return {
            status: "fail",
            result: null,
            message:
              "Maximum " + testRoomPlayers.maxPlayers + " Players are allowed.",
            statusCode: 401,
          };
        }
        console.log("joinRoom player: ", data, player.id);
        room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.joinRoom(
          player,
          data
        );

        if (room instanceof Error) {
          return {
            status: "fail",
            result: null,
            message: room.message,
            statusCode: 401,
          };
        }

        if (room.queue == true) {
          for (let i = 0; i < room.waitingList.length; i++) {
            if (room.waitingList[i].playerId == data.playerId) {
              room.waitingList.splice(i, 1);
              break;
            }
          }
          room =
            await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(
              room
            );
          Sys.Game.CashGame.Texas.Controllers.RoomProcess.waitingListBroadcast(
            room
          );
        }

        // Add roomID and playerID to Player Socket Data
        socket.myData = {};
        socket.myData.playerID = data.playerId;
        socket.myData.roomID = room.id;
        socket.myData.gameType = "texas";
        if (room.game) {
          let playersCards = [];
          let allPlayersCards = [];
          for (let i = 0; i < room.players.length; i++) {
            if (room.players[i].status == "Playing") {
              playersCards.push({
                playerId: room.players[i].id,
                cards: ["BC", "BC"],
              });
            }
            if (room.players[i]) {
              allPlayersCards.push({
                playerId: room.players[i].id,
                cards: room.players[i].cards,
              });
            }
          }
          if (player.isSuperPlayer) {
            await Sys.Io.of(Sys.Config.Namespace.CashTexas)
              .to([socket.id])
              .emit('superPlayerData', {
                playersCards: allPlayersCards,
                roomId: room.id,
                tableCards: room.game ? room.game.advanceBoard : [],
              });
          } else {
            Sys.Io.of(Sys.Config.Namespace.CashTexas)
              .to([socket.id])
              .emit("OnSubscibePlayersCards", {
                playersCards: playersCards,
                roomId: room.id,
              });
          }
        }

        Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(room);

        Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(data.playerId);

        return {
          status: "success",
          message: "Player Room Joind successfuly.",
          result: {
            roomId: room.id,
            turnTime: parseFloat(parseFloat(Sys.Config.Texas.Regular) / 1000),
            gameStatus: room.status,
          },
        };
      }
    } catch (error) {
      console.log("Error in JoinRoom : ", error);
      return new Error("Error in JoinRoom", error);
    }
  },

  leaveRoom: async function (socket, data) {
    try {
      let responce =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom(data);

      if (!responce) {
        return {
          status: "fail",
          result: null,
          message: "Something Went Wrong",
          statusCode: 401,
        };
      }

      if (responce instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Something Went Wrong",
          statusCode: 401,
        };
      }
      if (responce.status == "success") {
        if (data.standUp == 0) {
          console.log(
            "Player ID",
            data.playerId,
            "Is Going To Leave The Socket Room",
            data.roomId
          );
          if (!responce.absoluteTimeCheck) {
            socket.leave(data.roomId);
          } else {
            if (responce.absoluteTimeCheck == false) {
              socket.leave(data.roomId);
            }
          }
        }
        let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
          data.roomId
        );
        Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(room);
        Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(data.playerId);

        return {
          status: "success",
          message: "Player Leave successfuly.",
          result: {
            oldPlayerBuyIn: responce.player
              ? parseFloat(responce.player.chips) < room.minBuyIn
                ? 0
                : parseFloat(responce.player.chips)
              : 0,
          },
        };
      } else {
        return {
          status: "success",
          message: responce.message,
          result: {
            oldPlayerBuyIn: responce.player
              ? parseFloat(responce.player.chips) < room.minBuyIn
                ? 0
                : parseFloat(responce.player.chips)
              : 0,
          },
        };
      }
    } catch (e) {
      console.log("Error in leaveRoom : ", e);
      return new Error(e);
    }
  },

  CheckLeaveRoomEligibility: async function (socket, data) {
    try {
      let player =
        await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(
          data.playerId
        );
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player Not found!",
          statusCode: 404,
        };
      }
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room || room == undefined) {
        return {
          status: "fail",
          result: null,
          message: "Room Not found!",
          statusCode: 404,
        };
      }
      let found = room.players.findIndex(
        (player) => player.id == data.playerId
      );
      if (found >= 0) {
        console.log(
          "room.players[found].status",
          room.players[found].status,
          "room.otherData.leaveRoom",
          room.otherData.leaveRoom
        );
        if (
          room.players[found].status == "Playing" &&
          room.otherData.leaveRoom == false
        ) {
          return {
            status: "fail",
            message: "not allow to player left ",
          };
        } else {
          return {
            status: "success",
            message: "allow to player left ",
          };
        }
      } else {
        return {
          status: "success",
          message: "allow to player left ",
        };
      }
    } catch (e) {
      console.log("Error in CheckLeaveRoomEligibility : ", e);
      return new Error(e);
    }
  },

  sitOutNextHand: async function (socket, data) {
    try {
      let responce =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.sitOutNextHand(
          data
        );
      return {
        status: "success",
        result: null,
        message: responce.message,
        statusCode: 200,
      };
    } catch (e) {
      console.log("Error in JoinRoom : ", e);
      return new Error(e);
    }
  },

  sitOutNextBigBlind: async function (socket, data) {
    try {
      let responce =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.sitOutNextBigBlind(
          data
        );
      return {
        status: "success",
        result: null,
        message: responce.message,
        statusCode: 200,
      };
    } catch (e) {
      console.log("Error in JoinRoom : ", e);
      return new Error(e);
    }
  },

  extraTimer: async function (socket, data) {
    try {
      let responce =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.extraTimer(data);
      return {
        status: "success",
        result: null,
        message: responce.message,
        statusCode: 200,
      };
    } catch (e) {
      console.log("Error in extraTimer : ", e);
      return new Error(e);
    }
  },

  getPlayerReBuyInChips: async function (socket, data) {
    try {
      console.log("getPlayerReBuyInChips Room is called");
      let player =
        await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(
          data.playerId
        );
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player Not found!",
          statusCode: 404,
        };
      }

      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room || room == undefined) {
        return {
          status: "fail",
          result: null,
          message: "Room Not found!",
          statusCode: 404,
        };
      }

      let gamePlayer = null;
      for (let i = 0; i < room.players.length; i++) {
        if (room.players[i].id == data.playerId && room.players[i].status != 'Left') {
          gamePlayer = room.players[i];
          break;
        }
      }

      //Add chips for waiting players in SBBB functionality 
      for (let j = 0; j < room.waitingPlayers.length; j++) {
        if (room.waitingPlayers[j].id == data.playerId && room.waitingPlayers[j].status != 'Left') {
          gamePlayer = room.waitingPlayers[j];
        }
      }
      if (gamePlayer == null) {
        return {
          status: "fail",
          result: null,
          message: "Player Not found!",
          statusCode: 404,
        };
      }

      if (gamePlayer.extraChips) {
        return {
          status: "fail",
          result: null,
          message: "You have already requested for the chips.",
        };
      }

      let minBuyIn = room.minBuyIn;
      let maxBuyIn = room.maxBuyIn;

      maxBuyIn = player.chips < maxBuyIn ? player.chips : maxBuyIn;
      console.log("maxbuyin gameplayer entrychips", maxBuyIn, gamePlayer, gamePlayer.entryChips);
      if (player.chips < minBuyIn) {
        return {
          status: "fail",
          result: null,
          message: "Player Have Low Chips",
        };
      }
      console.log("can not add more Chip before", gamePlayer.chips, maxBuyIn);
      if (parseFloat(gamePlayer.chips) >= parseFloat(maxBuyIn)) {
        return {
          status: "fail",
          result: null,
          message: "Can't add more chips",
        };
      }
      let currentMaxBuyIn = parseFloat(maxBuyIn - gamePlayer.chips).toFixed(4);
      let finalMaxBuyIn =
        player.chips < currentMaxBuyIn ? player.chips : currentMaxBuyIn;
      // End
      return {
        status: "success",
        result: {
          roomId: room.id,
          minBuyIn: minBuyIn,
          maxBuyIn: parseFloat(finalMaxBuyIn),
          playerChips: player.chips,
        },
        message: "Player Re-BuyIn Chips.",
      };
    } catch (e) {
      console.log("Error in Re-BuyIn Chips : ", e);
      return new Error(e);
    }
  },

  playerAddChips: async function (socket, data) {
    try {
      console.log("playerAddChips Room is called", data);
      let message = "Chips will be added at the begining of the next hand";
      let player =
        await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(
          data.playerId
        );
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player Not found!",
          statusCode: 404,
        };
      }
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room || room == undefined) {
        return {
          status: "fail",
          result: null,
          message: "Room Not found!",
          statusCode: 404,
        };
      }
      if (player.chips < parseFloat(data.chips)) {
        return {
          status: "fail",
          result: null,
          message: "Player Have Low Chips",
        };
      }
      let chips = parseFloat(player.chips) - parseFloat(data.chips);
      let response = await Sys.Helper.Poker.Transaction({
        from: data.playerId,
        chips: parseFloat(data.chips),
        fromRole: "player",
        action: "deduct",
        toRole: "table",
      });
      if (response.status != "success") {
        return {
          status: response.status,
          result: null,
          message: response.message,
        };
      }

      let roomData = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.gameInternalTransactions(
        "playerAddChips",
        room,
        player,
        data,
        message,
        null
      );

      room = roomData.room,
        message = roomData.message;
      room = await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
      let transactionAdminDebitData = {
        user_id: player.id,
        username: player.username,
        chips: parseFloat(data.chips),
        previousBalance: parseFloat(chips + data.chips),
        afterBalance: parseFloat(chips),
        category: "debit",
        type: "entry",
        remark: "Chips added by player",
        isTournament: "No",
        isGamePot: "no",
      };
      await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(
        transactionAdminDebitData
      );

      // start game if already not running state @chetan
      let totalPlayers = 0;
      for (i = 0; i < room.players.length; i++) {
        if (
          room.players[i].status != "Left" &&
          room.players[i].status != "Ideal"
        ) {
          totalPlayers++;
        }
      }

      if (room.status != "Running" && totalPlayers >= room.minPlayers) {
        if (room.game == null && room.timerStart == false) {
          room.timerStart = true;
          room = await Sys.Game.CashGame.Texas.Services.RoomServices.update(
            room
          );

          Sys.Io.of(Sys.Config.Namespace.CashTexas)
            .to(room.id)
            .emit("OnGameStartWait", { roomId: room.id });

          Sys.Timers[room.id] = setTimeout(function () {
            room.timerStart = false; // Reset Timer Variable
            clearTimeout(Sys.Timers[room.id]); // Clear Room Timer
            clearInterval(Sys.Timers[room.id]);
            totalPlayers = 0;
            for (i = 0; i < room.players.length; i++) {
              if (
                room.players[i].status != "Left" &&
                room.players[i].status != "Ideal"
              ) {
                totalPlayers++;
              }
            }
            console.log("<===============================>");
            console.log(
              "<=> Game Starting [] New in add chips <=>",
              totalPlayers, room.status
            );
            if (totalPlayers >= room.minPlayers && room.status != "Running") {
              console.log("room started by add chips");
              console.log("**************************************");
              room.timerStart = true;
              room.StartGame();
            } else {
              console.log(
                "<=> Some Player Leave So not Start Game. in add chips <=>",
                totalPlayers
              );
            }
          }, Sys.Config.Texas.waitBeforeGameStart);
        }
      }

      Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(room);
      Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(data.playerId);

      // End
      return {
        status: "success",
        result: {
          roomId: room.id,
        },
        message: message,
      };
    } catch (e) {
      console.log("Error in Re-BuyIn Chips : ", e);
      return new Error(e);
    }
  },

  showMyCards: async function (socket, data) {
    try {
      // if( data.gameId ){
      let player =
        await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(
          data.playerId
        );
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player Not found!",
          statusCode: 404,
        };
      }
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room || room == undefined) {
        return {
          status: "fail",
          result: null,
          message: "Room Not found!",
          statusCode: 404,
        };
      }
      for (let g = 0; g < Sys.Rooms[data.roomId].players.length; g++) {
        if (Sys.Rooms[data.roomId].players[g].id == data.playerId) {
          playerCards = Sys.Rooms[data.roomId].players[g].cards;
          break;
        }
      }
      console.log("show my cards card", playerCards);
      Sys.Io.of(Sys.Config.Namespace.CashTexas)
        .to(room.id)
        .emit("ShowCardResult", {
          playerId: data.playerId,
          cards: playerCards,
          roomId: room.id,
        });
      return {
        status: "success",
        result: {
          gameId: data.gameId || null,
          cards: playerCards,
        },
      };
    } catch (e) {
      console.log("Error in showMyCards : ", e);
      return new Error(e);
    }
  },

  defaultActionSelection: async function (socket, data) {
    try {
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Table not found",
          statusCode: 404,
        };
      }

      for (let i = 0; i < room.players.length; i++) {
        if (
          room.players[i].id == data.playerId &&
          room.players[i].status != "Left" &&
          room.players[i].status != "Ideal"
        ) {
          if (data.option == "isFold") {
            room.players[i].isFold = true;
            room.players[i].isCheck = false;
            room.players[i].isCall = false;
          }

          if (data.option == "removeIsFold") {
            room.players[i].isFold = false;
            room.players[i].isCheck = false;
            room.players[i].isCall = false;
          }

          if (data.option == "isCheck") {
            room.players[i].isFold = false;
            room.players[i].isCheck = true;
            room.players[i].isCall = false;
          }

          if (data.option == "removeIsCheck") {
            room.players[i].isFold = false;
            room.players[i].isCheck = false;
            room.players[i].isCall = false;
          }

          if (data.option == "isCall") {
            room.players[i].isFold = false;
            room.players[i].isCheck = false;
            room.players[i].isCall = true;
          }
          if (data.option == "removeIsCall") {
            room.players[i].isFold = false;
            room.players[i].isCheck = false;
            room.players[i].isCall = false;
          }
        }
      }

      return {
        status: "success",
        result: data.playerId,
        message: "Player Default Action  Done",
      };
    } catch (error) {
      console.log("Error in defaultActionSelection : ", error);
      return new Error(error);
    }
  },

  waitForBigBlindEvent: async function (socket, data) {
    try {
      let player =
        await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(
          data.playerId
        );
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player Not found!",
          statusCode: 404,
        };
      }
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }

      let updated = false;

      for (let g = 0; g < room.waitingPlayers.length; g++) {
        if (room.waitingPlayers[g].id == data.playerId) {
          room.waitingPlayers[g].waitForBigBlindCheckboxValue = data.checkboxValue;
          updated = true;
          break;
        }
      }

      if (!updated) {
        for (let k = 0; k < room.players.length; k++) {
          if (room.players[k].id == data.playerId) {
            room.players[k].waitForBigBlindCheckboxValue = data.checkboxValue;
            break;
          }
        }
      }
      return {
        status: "success",
      };
    } catch (e) {
      console.error("Error in waitForBigBlindEvent : ", e);
      return new Error(e);
    }
  },

  showOtherPlayersCard: async function (socket, data) {
    try {
      const { playerId, roomId } = data;
      const player =
        await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(playerId);

      if (!player || player instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Player Not found!",
          statusCode: 404,
        };
      }

      if (!player.isSuperPlayer) {
        return {
          status: "fail",
          result: null,
          message: "Player is Not super player!",
        };
      }
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        roomId
      );

      if (!room || room instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Room Not found!",
          statusCode: 404,
        };
      }

      if (room) {
        if (room.game) {
          if (room.game.status == "Waiting") {
            return {
              status: "waiting",
              result: [],
            };
          }
        } else {
          return {
            status: "waiting",
            result: [],
          };
        }
      }
      let playersCards = [];
      for (let i = 0; i < room.players.length; i++) {
        playersCards.push({
          playerId: room.players[i].id,
          cards: room.players[i].cards,
        });
      }
      await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
      return {
        status: "success",
        result: {
          playersCards: playersCards,
          roomId: room.id,
          // tableCards: room.game ? room.game.advanceBoard : [],
          tableCards: room.game ? room.game.board : [],
          advanceTableCards: room.game ? room.game.advanceBoard : [],
        },
      };
    } catch (err) {
      console.log("Error in showOtherPlayersCard : ", err);
      return new Error(err);
    }
  },

  runItTwiceRequest: async function (socket, data) {
    try {
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
        };
      }

      if (data.twice == false) {
        let isPlayerAlreadyRequest = false;
        for (let i = 0; i < room.players.length; i++) {
          if (
            room.players[i].id == data.playerId &&
            room.players[i].status == "Playing" &&
            room.players[i].runItTwice == true
          ) {
            isPlayerAlreadyRequest = true;
            break;
          }
        }
        if (isPlayerAlreadyRequest) {
          return {
            status: "fail",
            result: null,
            message: "You are already requested for twice",
          };
        } else {
          clearInterval(Sys.Timers[room.id]);
          Sys.Io.of(Sys.Config.Namespace.CashTexas)
            .to(room.id)
            .emit("TurnOffRunItTwice", {
              message: "Running it Once",
              displayTime: 10,
              roomId: room.id,
            });
          return {
            status: "success",
            result: null,
            message: "Request Accepted.",
          };
        }
      }

      if (data.twice == true) {
        let isPlayerAlreadyRequest = false;
        for (let i = 0; i < room.players.length; i++) {
          if (
            room.players[i].id == data.playerId &&
            room.players[i].status == "Playing" &&
            room.players[i].runItTwice == true
          ) {
            isPlayerAlreadyRequest = true;
            break;
          }
        }
        if (isPlayerAlreadyRequest) {
          return {
            status: "fail",
            result: null,
            message: "You are already requested for twice",
          };
        } else {
          for (let i = 0; i < room.players.length; i++) {
            if (
              room.players[i].id == data.playerId &&
              room.players[i].status == "Playing" &&
              data.twice == true
            ) {
              room.players[i].runItTwice = true;
              break;
            }
          }
          room = await Sys.Game.CashGame.Texas.Services.RoomServices.update(
            room
          );
          Sys.Io.of(Sys.Config.Namespace.CashTexas)
            .to(room.id)
            .emit("RunItTwiceResponse", {
              playerId: data.playerId,
              roomId: room.id,
              twice: data.twice,
            });

          let runItTwiceReady = false;
          for (let i = 0; i < room.players.length; i++) {
            console.log(
              "PlayerName : Folded : Status : RIT",
              room.players[i].playerName,
              room.players[i].folded,
              room.players[i].status,
              room.players[i].runItTwice
            );
            if (
              room.players[i].status == "Playing" &&
              room.players[i].folded == false
            ) {
              if (room.players[i].runItTwice == true) {
                runItTwiceReady = true;
              }
              if (room.players[i].runItTwice == false) {
                runItTwiceReady = false;
                break;
              }
            }
          }

          if (runItTwiceReady) {
            clearInterval(Sys.Timers[room.id]);
            Sys.Io.of(Sys.Config.Namespace.CashTexas)
              .to(room.id)
              .emit("TurnOffRunItTwice", {
                message: "Players have agreed to Run it Twice",
                displayTime: 10,
                roomId: room.id,
              });
          }

          return {
            status: "success",
            result: null,
            message: "Request Accepted.",
          };
        }
      }

      return {
        status: "fail",
        result: null,
        message: "Invalid Twice Data.",
      };
    } catch (e) {
      console.log("Error in runItTwiceRequest :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error.",
      };
    }
  },

  straddleRequest: async function (socket, data) {
    try {
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return { status: "fail", result: null, message: "Room not found" };
      }

      room.straddleEventTriggered = true;
      Sys.Io.of(Sys.Config.Namespace.CashTexas)
        .to(data.roomId)
        .emit("TurnOffStraddle", {
          playerId: data.playerId,
          roomId: data.roomId,
          displayTime: 5, //10
        });

      if (data.straddle == false) {
        room.straddleIndex = null;
        room = await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
      }

      return {
        status: "success",
        result: null,
        message: "Straddle request successfully",
      };
    } catch (e) {
      console.log("Error in straddleRequest:", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
      };
    }
  },

  joinWaitingList: async function (socket, data) {
    try {
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }

      if (room.waitingList.indexOf(data.playerId) == -1 && room.queue == true) {
        room.waitingList.push({
          playerId: data.playerId,
          socketId: socket.id,
          isSentRequest: false,
        });
        room =
          await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(
            room
          );
        return {
          status: "success",
          result: data.playerId,
          message: "Player Added To Waiting List",
        };
      } else {
        return {
          status: "fail",
          result: data.playerId,
          message: "Player Already Exists",
        };
      }
    } catch (e) {
      console.log("Error in joinWaitingList : ", e);
      return new Error(e);
    }
  },

  acceptSeatRequest: async function (socket, data) {
    try {
      clearInterval(Sys.Timers["WaitingList_" + data.playerId]);
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }
      let player =
        await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(
          data.playerId
        );
      data.socketId = socket.id;
      if (player.chips < data.chips) {
        return { status: "fail", message: "Insufficient chips." };
      }

      room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.joinRoom(
        player,
        data
      );
      if (room instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: room.message,
          statusCode: 401,
        };
      }

      for (let i = 0; i < room.waitingList.length; i++) {
        if (room.waitingList[i].playerId == data.playerId) {
          room.waitingList.splice(i, 1);
          break;
        }
      }

      // Add roomID and playerID to Player Socket Data
      console.log("socket.myData", socket.myData);
      socket.myData = {};
      socket.myData.playerID = data.playerId;
      socket.myData.roomID = room.id;
      socket.myData.gameType = "texas";

      if (room.game) {
        let playersCards = [];
        for (let i = 0; i < room.players.length; i++) {
          if (room.players[i].status == "Playing") {
            playersCards.push({
              playerId: room.players[i].id,
              cards: ["BC", "BC"],
            });
          }
        }
        Sys.Io.of(Sys.Config.Namespace.CashTexas)
          .to([socket.id])
          .emit("OnSubscibePlayersCards", {
            playersCards: playersCards,
            roomId: room.id,
          });
      }

      room =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(
          room
        );
      Sys.Game.CashGame.Texas.Controllers.RoomProcess.waitingListBroadcast(
        room
      );

      Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(room);
      Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(data.playerId);

      return {
        status: "success",
        message: "Player Room Joined successfully.",
        result: {
          roomId: room.id,
          turnTime: parseInt(parseInt(Sys.Config.Texas.Regular) / 1000),
        },
      };
    } catch (e) {
      console.log("Error in acceptSeatRequest : ", e);
      return new Error(e);
    }
  },

  leaveWaitingList: async function (socket, data) {
    try {
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }

      for (let i = 0; i < room.waitingList.length; i++) {
        if (room.waitingList[i].playerId == data.playerId) {
          room.waitingList.splice(i, 1);
          break;
        }
      }
      console.log("room.queue of leaveWaitingList room calling ");

      room =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(
          room
        );

      return {
        status: "success",
        result: data.playerId,
        message: "Player Removed From Waiting List",
      };
    } catch (e) {
      console.log("Error in leaveWaitingList : ", e);
      return new Error(e);
    }
  },

  rejectSeatRequest: async function (socket, data) {
    try {
      clearInterval(Sys.Timers["WaitingList_" + data.playerId]);
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }

      for (let i = 0; i < room.waitingList.length; i++) {
        if (room.waitingList[i].playerId == data.playerId) {
          room.waitingList.splice(i, 1);
          break;
        }
      }

      room =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(
          room
        );
      Sys.Game.CashGame.Texas.Controllers.RoomProcess.waitingListBroadcast(
        room,
        data.seatIndex
      );

      return {
        status: "success",
        message: "Player Room Reject successfully.",
        result: {
          roomId: room.id,
          turnTime: parseInt(parseInt(Sys.Config.Texas.Regular) / 1000),
        },
      };
    } catch (e) {
      console.log("Error in rejectSeatRequest : ", e);
      return new Error(e);
    }
  },

  waitingListPlayers: async function (socket, data) {
    try {
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
        };
      }

      let waitingList = [];
      for (let player of room.waitingList) {
        let player =
          await Sys.Game.CashGame.Texas.Services.PlayerServices.getByIdWithSelect(
            player.playerId,
            { username: 1, avatar: 1, profilePic: 1 }
          );
        if (player) {
          let waitingObject = {
            id: player.playerId,
            position: parseInt(i) + 1,
            username: player.username,
            avatar: player.avatar,
            profilePic: player.profilePic,
          };
          waitingList.push(waitingObject);
        }
      }

      return {
        status: "success",
        result: waitingList,
        message: "Waiting List Players Data Sent Successfully",
      };
    } catch (e) {
      console.log("Error in waitingListPlayers :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error.",
      };
    }
  },

  inGamePlayerGameHistory: async function (socket, data) {
    try {
      const pageNo = parseInt(data.pageNo) || 1;
      const resPerPage = 25;
      let query = { roomId: data.roomId };
      if (data.startDate && data.endDate) {
        query = {
          // history: { $elemMatch: { playerId: data.playerId }},
          roomId: data.roomId,
          createdAt: {
            $gte: data.startDate,
            $lt: data.endDate,
          },
        };
      }

      let games = await Sys.Game.Common.Services.GameServices.getByDatalog(
        query,
        null,
        { sort: { _id: -1 } }
      );
      //let games = await Sys.Game.Common.Services.GameServices.getByData(query, null, { sort: {_id:-1}, limit:resPerPage, skip: ( resPerPage* (pageNo - 1) ) });
      let totalRecords =
        await Sys.Game.Common.Services.GameServices.getGameCount(query);
      if (games && games.length > 0) {
        var result = [];
        games.forEach(function (game) {
          let winner = game.winners;
          let player = game.players;
          let handCards = [];
          let winnerResult = {};
          for (var w = 0; w < winner.length; w++) {
            if (winner[w].playerId == data.playerId) {
              winnerResult = {
                winningAmount: parseFloat(winner[w].amount),
                winningHands: game.winners[w].bestCards,
              };
            }
          }
          for (var p = 0; p < player.length; p++) {
            if (player[p].id == data.playerId) {
              handCards = player[p].cards;
            }
          }

          result.push({
            gameId: game._id,
            gameName: game.gameNumber,
            dateTime: moment(game.createdAt).format("YYYY/MM/DD, h:mm a"),
            handCards: handCards,
            winner: winnerResult,
          });
        });

        return {
          status: "success",
          result: {
            gamesHistoryList: result,
            recordsTotal: totalRecords,
            currentPage: pageNo,
            totalPages: Math.ceil(totalRecords / resPerPage),
            resultPerPage: resPerPage,
          },
          message: "Player's InGamePlayerGameHistory Found",
        };
      }

      return {
        status: "fail",
        result: null,
        message: "No InGamePlayerGameHistory Found for this player.",
        statusCode: 400,
      };
    } catch (e) {
      Sys.Log.info("Error in getting InGamePlayerGameHistory: " + e);
    }
  },

  inGameHistory: async function (socket, data) {
    try {
      let game = await Sys.Game.Common.Services.GameServices.getSingleGameData({
        _id: data.gameId,
      });

      if (game) {
        let startTime = moment(game.createdAt);
        let endTime = moment(game.updatedAt);
        var duration = endTime.diff(startTime, "minutes", true);
        let playerArray = [];
        let winnersArray = [];
        let handsEventsArray = [];
        let handsEventsArrayCard = [];
        for (var j = 0; j < game.players.length; j++) {
          // show only opened cards on table
          if (
            game.players[j].id != data.playerId &&
            game.players[j].isDisplayedCard != true
          ) {
            game.players[j].cards = ["BC", "BC"];
          }
          playerArray.push({
            id: game.players[j].id,
            playerName: game.players[j].playerName,
            cards: game.players[j].cards,
          });
        }

        for (var w = 0; w < game.winners.length; w++) {
          winnersArray.push({
            id: game.winners[w].playerId,
            playerName: game.winners[w].playerName,
            winningAmount: parseFloat(game.winners[w].amount),
            winningHands: game.winners[w].bestCards,
          });
        }

        for (var h = 0; h < game.history.length; h++) {
          handsEventsArray.push({
            id: game.history[h].playerId,
            playerName: game.history[h].playerName,
            gameRound: game.history[h].gameRound,
            playerAction: "" + game.history[h].playerAction,
            betAmount: parseFloat(game.history[h].betAmount),
            card: handsEventsArrayCard,
          });
        }
        let tableCards = {};
        if (game.board.length > 0) {
          tableCards.Flop = game.board.slice(0, 3);
          if (game.board.length > 3) {
            tableCards.Turn = game.board.slice(3, 4);
          }
          if (game.board.length > 4) {
            tableCards.River = game.board.slice(4, 5);
          }
        }

        return {
          status: "success",
          result: {
            gameHistory: {
              dataTime: moment(new Date(game.createdAt)).format(
                "YYYY/MM/DD,h:mm:ss a"
              ),
              gameName: game.gameNumber,
              stack: game.smallBlind + "/" + game.bigBlind,
              gameId: game._id,
              players: playerArray,
              winners: winnersArray,
              handsEvents: handsEventsArray,
              tableCards: tableCards,
            },
          },
          message: "In Game History Found",
        };
      }
      return {
        status: "fail",
        result: null,
        message: "No In Game History Found.",
        statusCode: 400,
      };
    } catch (e) {
      Sys.Log.info("Error in getting In GameHistory: " + e);
      return {
        status: "fail",
        result: null,
        message: "Something	went wrong",
        statusCode: 400,
      };
    }
  },

  absolutePlayer: async function (socket, data) {
    try {
      console.log("absolutePlayer Room is called");

      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }
      let clockPress = false;
      let gameStatus = false;

      let clubResultGetData =
        await Sys.Game.Common.Services.clubService.getClubSingleDataResult({
          club_id: data.roomId,
        });
      let playerProfit = 0;
      if (clubResultGetData) {
        let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex(
          (e) => JSON.stringify(e.table_id) == JSON.stringify(data.roomId)
        );
        if (clubResultGetData.clubHandsDetails[tableDetailsIndex]) {
          let players =
            clubResultGetData.clubHandsDetails[tableDetailsIndex].players;
          if (players) {
            for (let p = 0; p < players.length; p++) {
              if (data.playerId == players[p].playerId) {
                playerProfit = parseFloat(players[p].profit).toFixed(2);
              }
            }
            if (playerProfit > 0) {
              clockPress = true;
            }
          }
        }
      }
      if (clockPress == true) {
        if (room.players.length > 1) {
          for (let i = 0; i < room.players.length; i++) {
            if (room.players[i].id == data.playerId) {
              if (
                room.players[i].status != "Left" &&
                room.players[i].status != "Waiting"
              ) {
                gameStatus = true;
                room.players[i].absoluteTime = new Date().getTime();
                console.log(
                  "absolutePlayer is called",
                  room.players[i].absoluteTime
                );
                let currentTime = await dateConvert(new Date(Date.now()));
                let startTime = await dateConvert(room.players[i].absoluteTime);
                let dueSeconds = await Sys.Helper.Poker.getSecondsDiff(
                  room.players[i].absoluteTime
                );
                if (dueSeconds instanceof Error) {
                  dueSeconds = 300;
                }
                Sys.Io.of(Sys.Config.Namespace.CashTexas)
                  .to(room.id)
                  .emit("onAbsolutePlayer", {
                    playerId: room.players[i].id,
                    dueSeconds: dueSeconds,
                    status: true,
                    roomId: room.id,
                    startTime: await dateConvert(room.players[i].absoluteTime),
                    currentTime: await dateConvert(new Date(Date.now())),
                  });
              }
            }
          }
        }
      }

      if (clockPress == false) {
        return {
          status: "fail",
          result: data.playerId,
          message: "You are not allow to click button",
        };
      } else {
        if (clockPress == true && gameStatus == true) {
          return {
            status: "success",
            result: data.playerId,
            message: "Player Absolute Time Done",
          };
        } else {
          return {
            status: "fail",
            result: data.playerId,
            message: "Please wait for game start",
          };
        }
      }
    } catch (e) {
      console.log("Error in absolutePlayer : ", e);
      return new Error(e);
    }
  },
};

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
