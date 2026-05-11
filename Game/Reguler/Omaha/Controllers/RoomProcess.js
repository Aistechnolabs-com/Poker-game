const Sys = require("../../../../Boot/Sys");
const rolesArray = ["admin", "master", "agent", "childAgent"];
const moment = require("moment");

module.exports = {
  checkRoomSeatAvilability: async function (socket, data) {
    try {
      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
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
      for (let i = 0; i < room.players.length; i++) {
        if (room.players[i].id == data.playerId) {
          room.players[i].socketId = socket.id; // Update Socket Id if Old Player Found!.
          room = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(
            room
          );
          break;
        }
      }
      return room;
    } catch (e) {
      console.error("Error in checkRoomSeatAvilability: ", e);
    }
  },

  joinTournamentRoom: async function (player, roomId) {
    try {
      console.log("Texas joinTournamentRoom function called", player, roomId);
      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(roomId);
      if (!room || !room.players) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }

      // check seat in players array
      let seatAvailable = false;
      let playerCount = 0;
      let allSeatIndex = [];
      let seatIndex = 0;
      for (let plr of room.players) {
        if (plr.status != "Left") {
          playerCount++;
          allSeatIndex.push(parseInt(plr.seatIndex));
        }
      }      
      console.log("allSeatInde mergerRoom", allSeatIndex,playerCount,playerCount,allSeatIndex.length);
      if (playerCount < room.maxPlayers) {
        // let Find Free SeatIndex
        for (let k = 0; k < room.maxPlayers; k++) {
          if (!allSeatIndex.includes(k)) {
            seatAvailable = true;
            seatIndex = k;
            break;
          }
        }
      }

      // When Fist User Wants to Push on Table.
      if (allSeatIndex.length == 0) {
        seatAvailable = true;
        seatIndex = 0;
      }

      console.log(
        "------------------------------------------------------------"
      );
      console.log("---------- seatAvailable :", seatAvailable,seatIndex,room.id,player.id);
      console.log(
        "------------------------------------------------------------"
      );

      // if seat is available add player
      if (seatAvailable) {
        console.log(
          "Added Player while merging room",
          player.id,
          player.socketId,
          player.username,
          player.avatar,
          player.appid,
          parseFloat(player.chips),
          seatIndex,
          player.autoBuyin,
          player.isIdeal,
          player.isSuperPlayer,
          player.status
        );
        await room.AddPlayer(
          player.id,
          player.socketId,
          player.username,
          player.avatar,
          player.appid,
          parseFloat(player.chips),
          seatIndex,
          player.autoBuyin,
          player.isIdeal,
          player.isSuperPlayer,
          player.status,
          player.characterData
        );
        // console.log("joinTournamentRoom Before Room Updated",room)
        console.log("joinTournamentRoom Before Room Updated",seatIndex,room.id,player.id)
        room = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
        room =
          await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.broadcastPlayerInfo(
            room
          );

        if (room.game) {
          let playersCards = [];
          for (let plr of room.players) {
            if (plr.status == "Playing" && plr.folded == false) {
              playersCards.push({
                playerId: plr.id,
                cards: ["BC", "BC","BC", "BC"],
              });
            }
          }
          Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
            .to([player.socketId])
            .emit("OnSubscibePlayersCards", {
              playersCards: playersCards,
              roomId: room.id,
            });

          // Send Player Cards in his Socket.
          for (const p of room.players) {
            console.log(
              "####################3Socket ID ################:-",
              p.socketId
            );
            console.log("####################p.status :-", p.status);
            console.log("#################### cards:-", p.cards);
            if (
              p.id === player.id &&
              p.status === "Playing" &&
              p.cards.length === 4 &&
              !p.folded
            ) {
              Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                .to([p.socketId])
                .emit("OnPlayerCards", {
                  playerId: p.id,
                  cards: p.cards,
                  roomId: room.id,
                });
            }
          }
        }

        return room;
      } else {
        console.log("Seat is not available.");
        return new Error("Seat is not available");
      }
    } catch (error) {
      console.error("Error in j-oinTournamentRoom :", error);
      return new Error("Error in j-oinTournamentRoom Process", error);
    }
  },

  leftRoom: async function (data) {
    try {
      console.log("LeftRoom Data", data);
      if (!data.roomId) {
        return {
          status: "fail",
          result: null,
          message: "Room Not Found",
          statusCode: 401,
        };
      }

      const room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room Not Found",
          statusCode: 401,
        };
      }

      let player = room.players.find(
        (p) => p.id === data.playerId && p.status !== "Left"
      );
      if (player) {
        player.status = "Left";
        player.idealTime = null;

        if (room.game && room.game.status === "Running" && !player.folded) {
          room.removePlayer(player.id);
        }

        await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
        console.log("Player Left", player.id);

        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
          .to(room.id)
          .emit("PlayerLeft", { playerId: player.id, roomId: room.id });

        const dataPlayer =
          await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(
            player.id
          );
        if (dataPlayer) {
          return {
            status: "success",
            result: room.id,
            message: "Room Left Success",
            statusCode: 200,
          };
        } else {
          return {
            status: "fail",
            result: null,
            message: "Player not found",
            statusCode: 401,
          };
        }
      } else {
        console.log("No Player Found -----####");
        return {
          status: "fail",
          result: null,
          message: "Player not found",
          statusCode: 401,
        };
      }
    } catch (error) {
      console.error("Error:", error);
      return new Error("Error in Left Room");
    }
  },
  /*
  New Round Started
  */
  newRoundStarted: async function (room) {
    try {
      console.log("New round Started", room.id, room.game.gameNumber);
      room = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }

      const bootGameData = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.getBootGameData(room);
      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
        .to(room.id)
        .emit("OnGameBoot", bootGameData);

      Sys.Game.Reguler.Omaha.Controllers.RoomProcess.setRoomTimer(
        room.id,
        async () => { await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.distributeCards(room) },
        1000 * parseFloat(Sys.Config.Texas.waitBeforeCardDistribut)
      );
    } catch (e) {
      console.error(`Error in newRoundStarted : ${room.id} : ${room?.game?.id}`, e);
      return {
        status: "error",
        result: null,
        message: e.message,
        statusCode: 500,
      };
    }
  },

  newGameStarted: async function (room) {
    try {
      console.log("Game Started Brodcast");
      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
        .to(room.id)
        .emit("GameStarted", {
          message: "starting first round",
          gameId: room.game.id,
          gameNumber: `${room.name} ${room.tableNumber} ${room.game.gameNumber}`,
          // gameNumber: `${room.name} ${room.tableNumber}`,
          roomId: room.id,
        });

      /* Closing Waiting Broadcast for single player in the room */
      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
        .to(room.id)
        .emit("TableBalanceNotice", {
          roomId: room.id,
          isVisible: false,
          message: "Waiting for table balancing.",
        });
      return true;
    } catch (e) {
      console.error("Error in newGameStarted:", e);
    }
  },

  playerUpdateAutoBuyIn: async function (data) {
    try {
      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Player not found",
          statusCode: 401,
        };
      }
      var currentPlayer = room.getPlayerById(data.playerId);
      if (!currentPlayer) {
        return {
          status: "fail",
          result: null,
          message: "Player not in table",
          statusCode: 401,
        };
      }
      currentPlayer.autoBuyin = data.autoBuyin;
      room = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
      return {};
    } catch (e) {
      console.error("Error in playerUpdateAutoBuyIn:", e);
    }
  },

  playerAction: async function (data) {
    try {
      const room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(data.roomId);
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }

      const currentPlayer = room.getCurrentPlayer();
      console.log("currentPlayer.isAlreadyActed", currentPlayer?.isAlreadyActed);
      if ((currentPlayer?.id != data.playerId) || currentPlayer?.isAlreadyActed) {
        console.log("Its not your turn or your turn expired");
        return {
          status: "fail",
          result: null,
          message: "Its not your turn or your turn expired",
          statusCode: 403,
        };
      }

      if (room.game.status !== "Running") {
        console.log("Game is not running");
        return {
          status: "fail",
          result: null,
          message: "Game is not running",
          statusCode: 403,
        };
      }

      currentPlayer.defaultActionCount = 0;
      currentPlayer.idealTime = null;

      clearTimeout(Sys.Timers[room.id]);
      clearInterval(Sys.Timers[room.id]);
      currentPlayer.isAlreadyActed = true;

      console.log("Player Actions..", data.action, room.id, data.playerId, room.game.gameNumber);
      const actionResult = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.handlePlayerAction(room, data.action, data.playerId, data.hasRaised, data.betAmount);

      if (actionResult) {
        console.log("currentPlayer.turnBet", room.id, room.game.gameNumber, currentPlayer.turnBet);
        return currentPlayer.turnBet;
      } else {
        console.error('This is not your turn', room.id, data.playerId, room.game.gameNumber);
        return;
      }
    } catch (e) {
      console.error("Error in playerAction :", e);
      return {
        status: "error",
        result: null,
        message: e.message,
        statusCode: 500,
      };
    }
  },

  handlePlayerAction: async function (room, action, playerId, hasRaised, betAmount) {
    switch (action) {
      case Sys.Config.Texas.Check:
        return room.check(playerId, hasRaised);
      case Sys.Config.Texas.Fold:
        return room.fold(playerId, hasRaised);
      case Sys.Config.Texas.Call:
        return room.call(playerId, hasRaised);
      case Sys.Config.Texas.Bet:
        return room.bet(playerId, betAmount, hasRaised);
      case Sys.Config.Texas.AllIn:
        return room.AllIn(playerId, hasRaised);
      default:
        console.log('Selected action not found');
        return false;
    }
  },

  turnFinished: async function (room) {
    try {
      for (let i = 0; i < room.players.length; i++) {
        room.players[i].isAlreadyActed = false;
      }

      clearTimeout(Sys.Timers[room.id]);
      clearInterval(Sys.Timers[room.id]);
      // console.log("Room Data.....",JSON.stringify(room));

      await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
      console.log("TurnFinished", Sys.Config.Texas.Regular, room.game.gameNumber);
      const currentPlayer = room.getCurrentPlayer()
      if (currentPlayer) {
        let turnBetData = room.getPreviousPlayerAction();
        console.log("turnBetData", turnBetData);

        await Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(room.id).emit("PlayerAction", {
          action: turnBetData,
          roomId: room.id,
          playerBuyIn: turnBetData.playerId ? parseFloat(room.getPlayerById(turnBetData.playerId).chips) : 0,
          totalTablePotAmount: +parseFloat(room.game.bets.reduce((partial_sum, a) => partial_sum + a) + room.game.pot).toFixed(4),
        });
        // reset prebet options
        for (let p = 0; p < room.players.length; p++) {
          if (room.players[p].id == turnBetData.playerId) {
            room.players[p].isCheck = false;
            room.players[p].isFold = false;
            room.players[p].isCall = false;
            // room.players[p].cardSeen = false;
          }
        }
        let timer = parseFloat(Sys.Config.Texas.RegularTimer);
        // console.log("Timer Sta",timer);

        let buttonAction = await room.getCurrentTurnButtonAction();

        const totalPlayingPlayers = room.players.filter((player) => player.status === "Playing" && !player.folded).length;

        if (totalPlayingPlayers > 1) {
          clearInterval(Sys.Timers[room.id]);
          Sys.Timers[room.id] = setInterval(
            async function (room) {
              try {
                console.log("Player Turn timer in ", timer, room?.game?.gameNumber);
                if (room.getCurrentPlayer().isIdeal == true) {
                  clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
                  clearInterval(Sys.Timers[room.id]);
                  if (room.players[room.currentPlayer]) {
                    room.players[room.currentPlayer].isAlreadyActed = true;
                  }
                  await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerDefaultAction(room.id);
                } else {
                  timer--;
                  // For Player Default Action
                  let maxBet = parseFloat(room.getMaxBet(room.game.bets));
                  let yourBet = parseFloat(room.game.bets[room.currentPlayer]);
                  let playerChips = parseFloat(
                    room.players[room.currentPlayer].chips
                  );

                  if (timer < 0) {
                    clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
                    clearInterval(Sys.Timers[room.id]);
                    if (room.players[room.currentPlayer]) {
                      room.players[room.currentPlayer].isAlreadyActed = true;
                    }
                    await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerDefaultAction(
                      room.id
                    );
                  } else if (room.getCurrentPlayer().isCheck == true) {
                    clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
                    clearInterval(Sys.Timers[room.id]);

                    await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(
                      {
                        playerId: room.getCurrentPlayer().id,
                        betAmount: 0,
                        action: maxBet == yourBet ? 2 : 6,
                        roomId: room.id,
                        hasRaised: false,
                        productName: Sys.Config.App.details.name,
                      }
                    );
                  } else if (room.getCurrentPlayer().isCall == true) {
                    clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
                    clearInterval(Sys.Timers[room.id]);

                    if (parseFloat(maxBet - yourBet) == 0) {
                      await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(
                        {
                          playerId: room.getCurrentPlayer().id,
                          betAmount: 0,
                          action: 2,
                          roomId: room.id,
                          hasRaised: false,
                          productName: Sys.Config.App.details.name,
                        }
                      );
                    } else if (playerChips <= parseFloat(maxBet - yourBet)) {
                      await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(
                        {
                          playerId: room.getCurrentPlayer().id,
                          betAmount: playerChips,
                          action: 8,
                          roomId: room.id,
                          hasRaised: false,
                          productName: Sys.Config.App.details.name,
                        }
                      );
                    } else {
                      await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(
                        {
                          playerId: room.getCurrentPlayer().id,
                          betAmount: maxBet - yourBet,
                          action: 4,
                          roomId: room.id,
                          hasRaised: false,
                          productName: Sys.Config.App.details.name,
                        }
                      );
                    }
                  } else if (room.getCurrentPlayer().isFold == true) {
                    // room.fold(room.getCurrentPlayer().id);
                    clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
                    clearInterval(Sys.Timers[room.id]);

                    await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(
                      {
                        playerId: room.getCurrentPlayer().id,
                        betAmount: 0,
                        action: 6,
                        roomId: room.id,
                        hasRaised: false,
                        productName: Sys.Config.App.details.name,
                      }
                    );
                  } else {
                    Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                      .to(room.id)
                      .emit("OnTurnTimer", {
                        playerId: room.getCurrentPlayer().id,
                        timer: timer,
                        roomId: room.id,
                        maxTimer: parseFloat(Sys.Config.Texas.RegularTimer),
                        buttonAction: buttonAction,
                        defaultButtons: room.getDefaultButtons(),
                      });
                  }
                }
              } catch (e) {
                clearInterval(Sys.Timers[room.id]);// Clear Turn Timer
                clearTimeout(Sys.Timers[room.id]);
                console.log(`Clearing timer due to error in turnFineshed interval in ${room?.id}`, e, JSON.stringify(room, null, 2));
                console.error("Clearing timer due to error in turnFineshed interval", room?.id, room?.game?.gameNumber, e);
              }
            }, 1000, room);
        }
      }
    } catch (e) {
      clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
      clearInterval(Sys.Timers[room.id]);
      console.error("Error turnFinished room process ::", e);
    }
  },

  roundFinished: async function (room, sidePot) {
    try {
      console.log(
        "<=> Round Finished ||  Omaha GAME-NUMBER [" +
        room.game.gameNumber +
        "] || Player SidePot : ",
        sidePot
      );
      room.timerStart = false;
      clearTimeout(Sys.Timers[room.id]);
      clearInterval(Sys.Timers[room.id]);
      for (let i = 0; i < room.players.length; i++) {
        room.players[i].isAlreadyActed = false;
      }
      room = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
      // console.log("round finished main pot",room.game.bets.reduce((partial_sum, a) => partial_sum + a));
      let turnBetData = room.getPreviousPlayerAction();
      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
        .to(room.id)
        .emit("PlayerAction", {
          action: turnBetData,
          roomId: room.id,
          playerBuyIn: turnBetData.playerId ? parseFloat(room.getPlayerById(turnBetData.playerId).chips) : 0,
          totalTablePotAmount: room.game.pot,
        });
      // reset prebet options
      for (let p = 0; p < room.players.length; p++) {
        if (room.players[p].id == turnBetData.playerId) {
          room.players[p].isCheck = false;
          room.players[p].isFold = false;
          room.players[p].isCall = false;
          // room.players[p].cardSeen = false;
        }
      }

      let roundFinishTime = Sys.Helper.Poker.getRoundFinishTime(room.getPreviousPlayerAction().action);
      Sys.Timers[room.id] = setTimeout(
        async function (room) {
          try {
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
              .to(room.id)
              .emit("RoundComplete", {
                roundStarted: room.game.roundName,
                cards: room.game.board,
                potAmount: room.game.pot,
                PlayerSidePot: {
                  sidePot: sidePot,
                  mainPot: +room.game.gameMainPot.toFixed(2),
                },
                roomId: room.id,
              });
            const message = [{
              playerName : "System",
              message: `Dealing ${room.game.roundName}`,
              data: room.game.board
            }]
    
            Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashRegularOmaha, room.id);

            const playingPlayers = room.players.filter(p => p.status == 'Playing' && p.folded == false && !p.isBot);
            Promise.all(playingPlayers.map(player => {
              return Sys.Helper.Poker.getHandRanking(player.cards, room.game.board,room.id);
            })).then((result) => {
              try {
                result.forEach(async (hand, index) => {
                  Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to([playingPlayers[index].socketId]).emit('PokerPlayerHandRanking', hand);
                })
              } catch (error) {
                console.error(`Error while sending hand rank of broadcast: ${error}`);
              }
            }).catch((error) => {
              console.error(`Error while getting hand rank of player: ${error}`);
            })

            for (const revertPoint of room.game.gameRevertPoint) {
              if (revertPoint.amount > 0) {
                const winplr = room.players[revertPoint.playerIndex];
                const winAmount = parseFloat(revertPoint.amount);

                // Update player chips
                winplr.chips += winAmount;

                const dataObj = {
                  playerId: winplr.id,
                  playerName: winplr.playerName,
                  amount: winAmount,
                  chips: parseFloat(winplr.chips),
                  winnerSeatIndex: winplr.seatIndex,
                  sidePotPlayerIndex: -1, // main Port index
                  roomId: room.id,
                };

                // Update chips for the corresponding winner in gameWinners
                const winner = room.gameWinners.find(
                  (w) => w.playerId === revertPoint.playerID
                );
                if (winner) {
                  winner.chips += winAmount;
                  // console.log(
                  //   "check long value revertpoint",
                  //   winner.chips,
                  //   typeof winner.chips
                  // );
                }

                // console.log(
                //   "revert point win amount",
                //   winAmount,
                //   room.game.gameNumber
                // );
                // console.log(
                //   "final winning amount sum",
                //   winplr.chips,
                //   room.game.gameNumber
                // );
                console.log(
                  `<=> Game RevertPoint Broadcast || Omaha GAME-NUMBER [${room.game.gameNumber}] || RevertPoint :`,
                  dataObj
                );

                Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                  .to(room.id)
                  .emit("RevertPoint", dataObj);
              }
            }

            if (room.getCurrentPlayer()) {
              Sys.Timers[room.id] = setTimeout(
                async function (room) {
                  try {
                    // Form New Round Set Turn Bet in Raised Amount is BB
                    Sys.Rooms[room.id].turnBet = {
                      action: Sys.Config.Texas.Bet,
                      playerId: room.players[room.currentPlayer].id,
                      betAmount: 0,
                      raisedAmount: room.bigBlind,
                      hasRaised: false,
                    };
                    let timer = parseFloat(Sys.Config.Texas.RegularTimer);
                    let buttonAction = await room.getCurrentTurnButtonAction();
                    let totalPlayingPlayers = 0;
                    for (i = 0; i < room.players.length; i++) {
                      if (
                        room.players[i].status == "Playing" &&
                        room.players[i].folded == false
                      ) {
                        totalPlayingPlayers++;
                      }
                    }
                    if (totalPlayingPlayers > 1) {
                      clearInterval(Sys.Timers[room.id]);
                      Sys.Timers[room.id] = setInterval(
                        async function (room) {
                          try {
                            console.log(
                              "Player Timer Send 3 : ",
                              timer,
                              room.game.gameNumber
                            );

                            timer--;
                            // For Player Default Action
                            let maxBet = parseFloat(
                              room.getMaxBet(room.game.bets)
                            );
                            let yourBet = parseFloat(
                              room.game.bets[room.currentPlayer]
                            );
                            let playerChips = parseFloat(
                              room.players[room.currentPlayer].chips
                            );

                            if (timer < 0) {
                              clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
                              clearInterval(Sys.Timers[room.id]);
                              if (room.players[room.currentPlayer]) {
                                room.players[
                                  room.currentPlayer
                                ].isAlreadyActed = true;
                              }
                              // console.log(
                              //   "room players in roundFinished",
                              //   room.players
                              // );
                              await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerDefaultAction(
                                room.id
                              );
                            } else if (room.getCurrentPlayer().isCheck == true) {
                              if (maxBet == yourBet) {
                                // room.check(room.getCurrentPlayer().id);
                                Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(
                                  {
                                    playerId: room.getCurrentPlayer().id,
                                    betAmount: 0,
                                    action: 2,
                                    roomId: room.id,
                                    hasRaised: false,
                                    productName: Sys.Config.App.details.name,
                                  }
                                );
                              } else {
                                // room.fold(room.getCurrentPlayer().id);
                                Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(
                                  {
                                    playerId: room.getCurrentPlayer().id,
                                    betAmount: 0,
                                    action: 6,
                                    roomId: room.id,
                                    hasRaised: false,
                                    productName: Sys.Config.App.details.name,
                                  }
                                );
                              }
                            } else if (room.getCurrentPlayer().isCall == true) {
                              if (parseFloat(maxBet - yourBet) == 0) {
                                // room.check(room.getCurrentPlayer().id);
                                Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(
                                  {
                                    playerId: room.getCurrentPlayer().id,
                                    betAmount: 0,
                                    action: 2,
                                    roomId: room.id,
                                    hasRaised: false,
                                    productName: Sys.Config.App.details.name,
                                  }
                                );
                              } else if (playerChips <= parseFloat(maxBet - yourBet)) {
                                // room.AllIn(room.getCurrentPlayer().id, false);
                                Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(
                                  {
                                    playerId: room.getCurrentPlayer().id,
                                    betAmount: playerChips,
                                    action: 8,
                                    roomId: room.id,
                                    hasRaised: false,
                                    productName: Sys.Config.App.details.name,
                                  }
                                );
                              } else {
                                // room.call(room.getCurrentPlayer().id, false);
                                Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(
                                  {
                                    playerId: room.getCurrentPlayer().id,
                                    betAmount: maxBet - yourBet,
                                    action: 4,
                                    roomId: room.id,
                                    hasRaised: false,
                                    productName: Sys.Config.App.details.name,
                                  }
                                );
                              }
                            } else if (room.getCurrentPlayer().isFold == true) {
                              // room.fold(room.getCurrentPlayer().id);
                              Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(
                                {
                                  playerId: room.getCurrentPlayer().id,
                                  betAmount: 0,
                                  action: 6,
                                  roomId: room.id,
                                  hasRaised: false,
                                  productName: Sys.Config.App.details.name,
                                }
                              );
                            } else {
                              Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                                .to(room.id)
                                .emit("OnTurnTimer", {
                                  playerId: room.getCurrentPlayer().id,
                                  timer: timer,
                                  roomId: room.id,
                                  maxTimer: parseFloat(
                                    Sys.Config.Texas.RegularTimer
                                  ),
                                  buttonAction: buttonAction,
                                  defaultButtons: room.getDefaultButtons(),
                                });
                            }
                          } catch (e) {
                            clearInterval(Sys.Timers[room.id]);
                            clearTimeout(Sys.Timers[room.id]);
                            console.log(`Catched error in omaha roundFinished function timer in ${room?.id}:`, e, JSON.stringify(room, null, 2));
                            console.error(`Catched error in omaha roundFinished function timer in ${room?.id}:`, e);
                          }
                        },
                        1000,
                        room
                      );
                    }
                  } catch (e) {
                    console.error("Catched error in omaha roundFinished function timer :", e);
                  }
                },
                Sys.Config.Texas.waitAfterRoundComplete / 2,
                room
              );
            } else {
              console.error("Could not find current player in room :", room.id, room?.game?.gameNumber);
            }
          } catch (e) {
            console.error("Catched error in omaha roundFinished function timer :", e);
          }
        },
        roundFinishTime + 1000,
        room
      );
    } catch (e) {
      clearInterval(Sys.Timers[room?.id]);
      clearTimeout(Sys.Timers[room?.id]);
      console.log(`Error in roundFinished : ${room?.id} : ${room?.game?.gameNumber}`, e);
      console.error(`Error in roundFinished : ${room.id}`, e);
    }
  },

  gameFinished: async function (room, sidePot) {
    try {
      clearTimeout(Sys.Timers[room.id]);
      clearInterval(Sys.Timers[room.id]);

      let tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(room.tournament);

      const showCardsPlayerIds = [];
      if (room.players.length > 0) {
        for (let pl = 0; pl < room.players.length; pl++) {
          if (room.players[pl].status == "Playing" && room.players[pl].folded == false) {
            showCardsPlayerIds.push(room.players[pl].id);
          }
        }
      }
      // console.log("after push player showCardsPlayerIds: ", showCardsPlayerIds);

      let roundFinishTime = Sys.Helper.Poker.getRoundFinishTime(room.getPreviousPlayerAction().action)
      if(room.game.status == 'ForceFinishedFolded'){
        roundFinishTime = 1000;
      }

      Sys.Timers[room.id] = setTimeout( async function (room, showCardsPlayerIds) {
        try {

          let originalGameStatus = room.game.status;
          if (room.game.status != "Finished") {
            room.game.status = "Finished";
            room = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
            console.log("<=> Game Finished Called ||  Omaha GAME-NUMBER [" + room.game.gameNumber + "] ||");
            const dataObj = {
              roundStarted: room.game.roundName,
              cards: room.game.board,
              potAmount: room.game.pot,
            };
            console.log(
              "<=> Game Finished Round Complete Broadcast ||  Omaha GAME-NUMBER [" +
              room.game.gameNumber +
              "] || RoundComplete : ",
              dataObj
            );
            console.log(
              "gamefinished Roundcomplete broadcast",
              room.game.pot,
              room.game.gameMainPot,
              sidePot
            );
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
              .to(room.id)
              .emit("RoundComplete", {
                roundStarted: room.game.roundName,
                cards: room.game.board,
                potAmount: room.game.pot,
                PlayerSidePot: {
                  sidePot: sidePot,
                  mainPot: +room.game.gameMainPot.toFixed(2),
                },
                roomId: room.id,
              });
          }

          setTimeout(async (room, showCardsPlayerIds) => {
            try {

                // Send All Players Cards. Declare Winner
                let playersCards = [];
                // show player cards after aggressor
                if (originalGameStatus != "Finished AllIn" && originalGameStatus != "ForceFinishedFolded") {
                  //1) decide aggressor
                  console.log("aggressorIdArray", room.game.aggressorIdArray);
                  if (room.game.aggressorIdArray.length > 0) {
                    for (
                      let a = room.game.aggressorIdArray.length - 1;
                      a >= 0;
                      a--
                    ) {
                      let player = room.getPlayerById(
                        room.game.aggressorIdArray[a]
                      );
                      // console.log("aggressor player", player);
                      if (player.status == "Playing") {
                        room.game.aggressorIdArray = [player.id];
                        playersCards.push({
                          playerId: player.id,
                          cards: player.cards,
                        });
                        const targetPlayer = room.players.find(
                          (p) => p.id === player.id
                        );
                        if (targetPlayer) {
                          targetPlayer.isDisplayedCard = true;
                        }
                        break;
                      }
                    }
                    // console.log(
                    //   "Afterr deciding aggressor",
                    //   room.game.aggressorIdArray.length
                    // );
                  }

                  if (room.game.aggressorIdArray.length <= 0) {
                    //2) decide left of the dealer
                    let playerFound = false;
                    for (let i = room.smallBlindIndex; i < room.players.length; i += 1) {
                      // console.log(
                      //   "room.players in deciding left of the dealer",
                      //   room.players[i].playerName,
                      //   room.players[i].id,
                      //   room.players[i].folded,
                      //   room.players[i].allIn,
                      //   room.players[i].status
                      // );
                      if (room.players[i].folded === false && room.players[i].status === "Playing") {
                        room.players[i].isDisplayedCard = true;
                        playersCards.push({
                          playerId: room.players[i].id,
                          cards: room.players[i].cards,
                        });
                        // console.log("left of the dealer", room.players[i].id);
                        playerFound = true;
                        break;
                      }
                    }
                    if (playerFound == false) {
                      // console.log("player not found so search again");
                      // console.log("dealer index", room.dealerIndex);
                      for (let i = 0; i < room.dealerIndex; i += 1) {
                        // console.log(
                        //   "room.players in deciding left of the dealer",
                        //   room.players[i].playerName,
                        //   room.players[i].id,
                        //   room.players[i].folded,
                        //   room.players[i].allIn,
                        //   room.players[i].status
                        // );
                        if (room.players[i].folded === false && room.players[i].status === "Playing") {
                          room.players[i].isDisplayedCard = true;
                          playersCards.push({
                            playerId: room.players[i].id,
                            cards: room.players[i].cards,
                          });
                          // console.log(
                          //   "left of the dealer",
                          //   room.players[i].id
                          // );
                          playerFound = true;
                          break;
                        }
                      }
                    }
                  }
                  // console.log("playersCards before gameWinner", playersCards);

                  //3) check for winnerarray
                  // console.log("gameWinners-----", room.gameWinners);
                  if (originalGameStatus !== "Finished AllIn") {
                    for (const player of room.players) {
                      // console.log("game status", originalGameStatus);

                      if (player.status === "Playing" && !player.folded) {
                        const isWinner = room.gameWinners.some(
                          (winner) => winner.playerId === player.id
                        );
                        const isAlreadyAdded = playersCards.some(
                          (card) => card.playerId === player.id
                        );

                        if (isWinner && !isAlreadyAdded) {
                          // console.log(
                          //   "inside the gameWinners",
                          //   player.id,
                          //   player.playerName
                          // );
                          player.isDisplayedCard = true;
                          playersCards.push({
                            playerId: player.id,
                            cards: player.cards,
                          });
                        }
                      }
                    }
                  }

                  console.log("GameFinishedPlayersCards", playersCards);
                }

                // send show cards broadcast
                // let showCardsPlayerIds = [];
                if (originalGameStatus != "Finished AllIn") {
                  Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                    .to(room.id)
                    .emit("GameFinishedPlayersCards", {
                      playersCards: playersCards,
                      roomId: room.id,
                    });
                }

                let isRiverRound = 0;
                // console.log("showCardsPlayerIds: ", showCardsPlayerIds);
                if (room.game.history.length > 0) {
                  for (let h = room.game.history.length - 1; h >= 0; h--) {
                    if (room.game.history[h].gameRound == "River") {
                      // console.log(
                      //   "room.game.history[h]: ",
                      //   room.game.history[h].playerAction
                      // );
                      if (room.game.history[h].playerAction == 6) {
                        isRiverRound = 1;
                        showCardsPlayerIds.push(
                          room.game.history[h].playerId
                        );
                        break;
                      }
                    }
                  }
                }

                // console.log("isRiverRound: ", isRiverRound);

                for (let gw of room.gameWinners) {
                  if (showCardsPlayerIds.indexOf(gw.playerId) > -1) {
                    let indexOfWinner = showCardsPlayerIds.indexOf(
                      gw.playerId
                    );
                    showCardsPlayerIds.splice(indexOfWinner, 1);
                  }
                }

                for (let ag = 0; ag < room.game.aggressorIdArray.length; ag++) {
                  if (showCardsPlayerIds.indexOf(room.game.aggressorIdArray[ag]) > -1) {
                    let indexOfWinner = showCardsPlayerIds.indexOf(room.game.aggressorIdArray[ag]);
                    showCardsPlayerIds.splice(indexOfWinner, 1);
                  }
                }
                let playersLength = 0
                let isPlayerFold = false;
                room.players.map(function (obj) {
                  if (obj.status == 'Playing') {
                    playersLength++
                    if(obj.folded){
                      isPlayerFold = true;
                    }
                  }
                })
                console.log("gameFinished showCardsPlayerIds: ", showCardsPlayerIds);
                if((playersLength > 2 || (playersLength == 2 && isPlayerFold)) && originalGameStatus !== 'Finished AllIn') {
                  Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                  .to(room.id)
                  .emit("DisplayShowCardButton", {
                    playerIdList: showCardsPlayerIds,
                    gameId: room.game.id,
                    roomId: room.id,
                  });
                  }

                let gameFinishedWaitTime = Sys.Config.Texas.gameFinishedPlayerCardWaitTime;
                if (originalGameStatus == 'ForceFinishedFolded') {
                  gameFinishedWaitTime = 0;
                }

                Sys.Timers[room.id] = setTimeout(async function (room) {
                  try {
                    let winnerPlayerIds = [];
                    let winnerPlayerAmount = [];
                    for (let wplr of room.gameWinners) {
                      winnerPlayerIds.push(wplr.playerId);
                      winnerPlayerAmount.push(wplr.amount);
                    }

                    for (let rp = 0; rp < room.players.length; rp++) {
                      let transactionData = await Sys.Game.Reguler.Omaha.Services.ChipsServices.getSingleData({ user_id: room.players[rp].id, gameId: room.game.id, });
                      let totalBetAmount = room.game.roundBets[rp];
                      if (
                        winnerPlayerIds.indexOf(room.players[rp].id) > -1 &&
                        parseFloat(totalBetAmount) > 0
                      ) {
                        let winnerAmount = 0;
                        for (let wp = 0; wp < winnerPlayerIds.length; wp++) {
                          if (winnerPlayerIds[wp] == room.players[rp].id) {
                            winnerAmount += winnerPlayerAmount[wp];
                          }
                        }

                        console.log("winner Amount new: ", winnerAmount);
                        console.log("parseFloat(totalBetAmount): ", parseFloat(totalBetAmount));
                        console.log("parseFloat(winnerAmount): ", parseFloat(winnerAmount));

                        let transactionDetail = await Sys.Game.Reguler.Omaha.Services.ChipsServices.getSingleData({ user_id: room.players[rp].id, gameId: room.game.id, });
                        console.log("transactionDetail: ", transactionDetail);

                        if (transactionDetail == null) {
                          let traNumber = +new Date();
                          let transactionDataWinData = {
                            user_id: room.players[rp].id,
                            transactionNumber: "DEP-" + traNumber,
                            username: room.players[rp].playerName,
                            gameId: room.game.id,
                            gameNumber: room.game.gameNumber,
                            chips: parseFloat(winnerAmount),
                            bet_amount: parseFloat(totalBetAmount),
                            afterBalance: parseFloat(
                              room.players[rp].chips
                            ),
                            previousBalance:
                              parseFloat(room.players[rp].chips) +
                              parseFloat(totalBetAmount) -
                              parseFloat(winnerAmount),
                            category: "credit",
                            type: "winner",
                            remark: "Winner for game finished",
                            uniqId: room.players[rp].uniqId,
                            // sessionId:room.players[rp].sessionId
                            sessionId: tournament.playersSestionIds[tournament.players.indexOf(room.players[rp].id)],
                          };
                          await Sys.Game.Reguler.Omaha.Services.ChipsServices.insertData(transactionDataWinData);

                        } else {
                          let newChips = parseFloat(transactionDetail.chips) + parseFloat(winnerAmount);
                          let previousBalance = parseFloat(transactionDetail.previousBalance) - parseFloat(winnerAmount);
                          console.log("transactionDetail exist newChips: ", newChips);
                          console.log("transactionDetail exist previousBalance: ", previousBalance);
                          await Sys.Game.Reguler.Omaha.Services.ChipsServices.updateTransactionData({ _id: transactionDetail._id },
                            {
                              previousBalance: parseFloat(previousBalance),
                              chips: parseFloat(newChips).toFixed(2),
                            });
                        }
                      } else if (winnerPlayerIds.indexOf(room.players[rp].id) == -1 && parseFloat(totalBetAmount) > 0) {
                        if (transactionData == null) {
                          let traNumber = +new Date();
                          let transactionDataWinData = {
                            user_id: room.players[rp].id,
                            username: room.players[rp].playerName,
                            gameId: room.game.id,
                            gameNumber: room.game.gameNumber,
                            chips: parseFloat(totalBetAmount),
                            bet_amount: parseFloat(totalBetAmount),
                            afterBalance: parseFloat(room.players[rp].chips),
                            previousBalance: parseFloat(room.players[rp].chips) + parseFloat(totalBetAmount),
                            category: "debit",
                            type: "lose",
                            remark: "Lose for game",
                            transactionNumber: "DE-" + traNumber,
                            uniqId: room.players[rp].uniqId,
                            sessionId: tournament.playersSestionIds[tournament.players.indexOf(room.players[rp].id)],
                          };
                          await Sys.Game.Reguler.Omaha.Services.ChipsServices.insertData(transactionDataWinData);
                        }
                      }
                    }
                    const dataObj = {
                      winners: room.gameWinners,
                    };
                    console.log("<=> Game Finished Broadcast || Omaha GAME-NUMBER [" + room.game.gameNumber + "] || GameFinished : ",
                      dataObj,
                      room.gameBountyWinners
                    );


                    const messgae = [];
                    for (let i = 0; i < room.gameWinners.length; i++) {
                      messgae.push({
                        playerName : "System",
                        message: `${room.gameWinners[i].playerName} won pot ${parseFloat(room.gameWinners[i].amount).toFixed(2)} | ${room.gameWinners[i].winningType}`
                      })
                    }
        
                    if (messgae.length) {
                      Sys.Helper.Poker.sendChatMessage(messgae, Sys.Config.Namespace.CashRegularOmaha, room.id);
                    }

                    Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                      .to(room.id)
                      .emit("GameFinished", {
                        winners: room.gameWinners,
                        roomId: room.id,
                      });

                    room.updateAt = new Date().valueOf();
                    console.log("<=> Game Start Saving History ||  Omaha GAME-NUMBER [" + room.game.gameNumber + "] ||");

                    await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.saveGameToHistry(room);

                    // timeout condition for folded players
                    let gameWinningTime = room.gameWinners.length * 300 + parseFloat(Sys.Config.Texas.waitBeforeGameReset);
                    if (originalGameStatus == "ForceFinishedFolded") {
                      gameWinningTime = 300;
                    }

                    Sys.Timers[room.id] = setTimeout(async function (room) {
                      try {
                        console.log("<=> Game ResetGame Broadcast ||  Omaha GAME-NUMBER [] || ResetGame : ", room.id);
                        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(room.id).emit("ResetGame", { roomId: room.id });
                        const losers = [];
                        // Check For Sit Out Next Hand. & Remove Player & Check For Bankcrupt
                        for (let i = 0; i < room.players.length; i++) {
                          // console.log(`
                          //   Game Finish in Room : ${room.id} :\n
                          //   Player: ${room.players[i].id} :  ${room.players[i].playerName} \n
                          //   Status: ${room.players[i].status} \n
                          //   Chips: ${room.players[i].chips} \n
                          //   ExtraChips: ${room.players[i].extraChips} \n
                          // `);
                          // Check For Bankrupt
                          if (room.players[i].chips == 0 && room.players[i].extraChips == 0 && room.players[i].status != "ReBuyIn" && room.players[i].status != "Left") {
                            tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(room.tournament);
                            if (!tournament) {
                              return {
                                status: "fail",
                                result: null,
                                message: "Tournament not found",
                                statusCode: 401,
                              };
                            }
                            room.gameLosers.push(room.players[i]);
                            console.log("<=> Player " + room.players[i].playerName + " is going Bankrupt");
                            losers.push(room.players[i].id)
                            // room.players.splice(i, 1);
                            room.players[i].status = "Left";

                            await Sys.Game.Reguler.Omaha.Services.playerGameHistoryServices.updatePlayerStatus(room.players[i].id, "Finished");
                            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                              .to(room.id)
                              .emit("PlayerLeft", {
                                playerId: room.players[i].id,
                                roomId: room.id,
                              });
                            let tournament_time = moment(new Date(tournament.tournament_date_time)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
                            let currentTimeUtc = moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
                            let rebuyAllowed = false;
                            let remainRebuySec = 0;
                            if (currentTimeUtc > tournament_time && Sys.Tournaments[tournament.id]  && tournament.rebuy_level >= Sys.Tournaments[tournament.id].currentBlindLevel) {
                              let reBuyInPlayers = tournament.reBuyInPlayers;
                              rebuyAllowed = true;
                              for (let rb = 0; rb < reBuyInPlayers.length; rb++) {
                                if (reBuyInPlayers[rb].playerId == room.players[i].id && reBuyInPlayers[rb].rebuyTimes >= tournament.rebuy_limit && tournament.rebuy_limit != 0) {
                                  rebuyAllowed = false;
                                  break;
                                }
                              }
                            }

                            if (rebuyAllowed) {
                              let theLastRoom = false;
                              let runningRoom = 0;
                              let runningRoomId = null;
                              let singleRoomPlayersCount = 0;
                              for (let r = 0; r < tournament.rooms.length; r++) {
                                let roomStatus = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(tournament.rooms[r]);
                                if (roomStatus.status != "Closed") {
                                  runningRoom++;
                                  runningRoomId = roomStatus.id;
                                }
                              }

                              if (runningRoom == 1) {
                                let singleRoom = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(runningRoomId);
                                for (let s = 0; s < singleRoom.players.length; s++) {
                                  if (
                                    singleRoom.players[s].chips != 0 &&
                                    singleRoom.players[s].status != "Left"
                                  ) {
                                    singleRoomPlayersCount++;
                                  }
                                }
                                if (singleRoomPlayersCount < singleRoom.minPlayers) {
                                  theLastRoom = true;
                                }
                              }

                              if (!theLastRoom) {
                                remainRebuySec = parseFloat(tournament.rebuy_level * tournament.blind_levels_rise_time * 60); // total rebuy time in seconds
                                remainRebuySec = parseFloat(remainRebuySec - Sys.TimeCounter[tournament.id]); // deduct current tournament duration in seconds
                                let totalBreakTime = 0;
                                if (tournament.breakFrequency != 0) {
                                  totalBreakTime = Math.floor(parseFloat(tournament.rebuy_level / tournament.breakFrequency)); // check how many break will occur in between rebuy period
                                  totalBreakTime = parseFloat(totalBreakTime * tournament.breakPeriod * 60); // getting total break time occurring in between rebuy period in seconds
                                  remainRebuySec = remainRebuySec + totalBreakTime; // add total break time in remaining rebuy time
                                }
                                remainRebuySec = remainRebuySec - 1
                                Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                                  .to(room.id)
                                  .emit("OnReBuyIn", {
                                    playerId: room.players[i].id,
                                    roomId: room.id,
                                    tournamentId: room.tournament,
                                    buyIn: tournament.buy_in,
                                    buyInChips: tournament.stacks_chips,
                                    remainRebuySec: remainRebuySec,
                                  });

                                if (room.otherData.playersInReBuy) {
                                  if (Array.isArray(room.otherData.playersInReBuy)) {
                                    room.otherData.playersInReBuy.push(room.players[i].id);
                                  } else {
                                    room.otherData.playersInReBuy = [];
                                    room.otherData.playersInReBuy.push(room.players[i].id);
                                  }
                                } else {
                                  room.otherData.playersInReBuy = [];
                                  room.otherData.playersInReBuy.push(room.players[i].id);
                                }
                              }
                            }
                            // }
                          } else {
                            let totalBountyWin = 0;
                            room.gameBountyWinners.forEach((bounty) => {
                              if (bounty.bountyWinners.findIndex((element) => element.playerId == room.players[i].id) >= 0) {
                                totalBountyWin += (bounty.totalBounty / bounty.bountyWinners.length);
                              }
                            });
                            //
                            if (totalBountyWin > 0) {
                              Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                                .to([room.players[i].socketId])
                                .emit("TournamentBounty", {
                                  message: `You won ${parseFloat(totalBountyWin).toFixed(2)} cash bounty`,
                                });
                            }
                          }
                        }

                        if (losers.length) {
                          console.log("Pushing losers", losers);
                          await Sys.Game.Reguler.Omaha.Services.TournamentServices.updateTourData(
                            {
                              _id: tournament.id,
                            },
                            {
                              $addToSet: {
                                tournamentLosers: {
                                  $each: losers
                                }
                              },
                            }
                          );
                        }

                        // remove lefted player also
                        room.status = "Finished";
                        room.startGameCalled = false;
                        room.game = null;
                        // Game Finished update fold/allin/talked value.
                        for (const player of room.players) {
                          player.folded = false;
                          player.allIn = false;
                          player.talked = false;
                          player.muck = false;
                          player.isSidepot = false;
                          player.isDisplayedCard = false;
                          player.roundRaisedAmount = 0;
                          player.cards = [];
                          player.isFold = false;
                          player.isCheck = false;
                          player.isCall = false;
                          player.considerLeftedPlayer = false;
                          player.isAlreadyActed = false;
                        }
                        room.lastFoldedPlayerIdArray = [];
                        room.timerStart = false;
                        room.turnBet = {};
                        await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);

                        // timeout condition for folded players
                        let waitAfterGameReset = parseFloat(Sys.Config.Texas.waitAfterGameReset) + 1000;
                        if (originalGameStatus == "ForceFinishedFolded") {
                          waitAfterGameReset = 1000;
                        }

                        if (room.gameBountyWinners.length > 0) {
                          waitAfterGameReset = 5000;
                        }
                        // check if some one going for rebuyin
                        for (let i = 0; i < room.players.length; i++) {
                          if (room.players[i].status == "ReBuyIn") {
                            waitAfterGameReset = 5000;
                          }
                        }
                        console.log(`Wait After GameReset room : ${room.id} :`, waitAfterGameReset);

                        Sys.Timers[room.id] = setTimeout(async function (room) {
                          try {
                            // await Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(room.id).emit('OnCloseReBuyIn', {roomId: room.id});
                            tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(room.tournament);
                            if (!tournament) {
                              console.log("<=> tournament not Found: <=>");
                              return {
                                status: "fail",
                                result: null,
                                message: "Tournament not found",
                                statusCode: 401,
                              };
                            }

                            //add bankrupt players into tournament losers
                            const losers = room.players.filter(p => p.status === 'ReBuyIn').map(p => p.id);
                            if (losers.length) {
                              await Sys.Game.Reguler.Omaha.Services.TournamentServices.updateTourData(
                                {
                                  _id: tournament.id,
                                },
                                {
                                  $addToSet: {
                                    tournamentLosers: { $each: losers }
                                  },
                                }
                              );
                            }


                            let totalPlayers = 0;
                            let totalReBuyInPlayers = 0;
                            for (i = 0; i < room.players.length; i++) {
                              if (room.players[i].status != "Left") {
                                totalPlayers++;
                              }
                              if (room.players[i].status == "ReBuyIn") {
                                totalReBuyInPlayers++;
                              }
                            }

                            console.log("<===============================>");
                            console.log("<=> Ramain Players Before Transfer : <=>", totalPlayers);
                            console.log("<===============================>");

                            totalPlayers = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.tableBalancing(room, tournament);

                            console.log("<===============================>");
                            console.log("<=> Ramain Players After Transfer : <=>", totalPlayers);
                            console.log("<===============================>");

                            // Find Empty table
                            if (totalPlayers) {
                              tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(room.tournament);
                              if (!tournament) {
                                console.log("<=> tournament not Found: <=>");
                                return {
                                  status: "fail",
                                  result: null,
                                  message: "Tournament not found",
                                  statusCode: 401,
                                };
                              }
                              console.log("<=> tournament.rooms.length <=>", tournament.rooms.length);
                              console.log("<=> before merger roomId <=>", room.id);

                              let otherRooms = [];
                              for (let i = 0; i < tournament.rooms.length; i++) {
                                const roomId = tournament.rooms[i];
                                if (room.id !== roomId) {
                                  const tourRoom = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(roomId);
                                  if (
                                    tourRoom &&
                                    tourRoom.status !== "Closed" &&
                                    tourRoom.players.length
                                  ) {
                                    const playingPlayers = tourRoom.players.reduce((count, player) => player.status !== "Left" ? count + 1 : count, 0);
                                    let playerBalance = 0;
                                    for (let j = 0; j < tournament.rooms.length; j++) {
                                      if (room.id !== tournament.rooms[j]) {
                                        const searchRoom = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(tournament.rooms[j]);
                                        searchRoom.playerBalance.forEach((element) => {
                                          if (tourRoom.id === element.toRoom) {
                                            playerBalance++;
                                          }
                                        });
                                      }
                                    }

                                    otherRooms.push({
                                      id: tourRoom.id,
                                      players: playingPlayers,
                                      maxPlayers: tourRoom.maxPlayers,
                                      playerBalance: playerBalance,
                                    });
                                  }
                                }
                              }
                              otherRooms = otherRooms.sort((a, b) => a.players - b.players).filter(r => r.playerBalance === 0); // sort by players length ascending

                              let mergeRoom = null;
                              for (const roomTomerge of otherRooms) {
                                if (
                                  !mergeRoom &&
                                  totalPlayers &&
                                  roomTomerge.players > 0 &&
                                  totalPlayers + roomTomerge.players + 1 <= roomTomerge.maxPlayers &&
                                  roomTomerge.playerBalance === 0
                                ) {
                                  if (
                                    !Sys.Tournaments[tournament.id].mergingRooms.includes(roomTomerge.id) &&
                                    !Sys.Tournaments[tournament.id].mergingRooms.includes(room.id)
                                  ) {
                                    Sys.Tournaments[tournament.id].mergingRooms.push(roomTomerge.id, room.id)
                                    mergeRoom = roomTomerge.id;
                                    break;
                                  }
                                }
                              }

                              // Room found for merging so merge room & close current table.
                              if (mergeRoom && (!room.startGameCalled || !room.game)) {
                                await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.mergeRoom(room, mergeRoom, tournament);
                              } else {
                                // Check if remaining players are less than or equal to triggerring point
                                console.log(`No room found for merging. Going to check if players are less than or equal to triggerPoint in ${room.id}`);
                                if (mergeRoom) {
                                  //remove room from merging rooms
                                  const index = Sys.Tournaments[tournament.id].mergingRooms.indexOf(mergeRoom);
                                  if (index > -1) {
                                    Sys.Tournaments[tournament.id].mergingRooms.splice(index, 1);
                                  }
                                }
                                const triggerPoint = 5;
                                console.log("triggerPoint", triggerPoint);
                                console.log("totalPlayers", totalPlayers);
                                if (totalPlayers <= triggerPoint) {
                                  await module.exports.playerDistribution(room, otherRooms);
                                }
                                let runningTable = 0;
                                let allOnBreak = true;
                                for (let i = 0; i < tournament.rooms.length; i++) {
                                  // console.log("Check Tournamet All Room Finished :",tournament.rooms[i])
                                  let roomStatus = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(tournament.rooms[i]);
                                  if (roomStatus.status != "Closed") {
                                    runningTable++;
                                  }
                                  if (!roomStatus.roomStatusCheckOnBreak && roomStatus.id != room.id) {
                                    allOnBreak = false;
                                  }
                                }
                                //
                                if (totalPlayers - totalReBuyInPlayers >= room.minPlayers || (totalPlayers - totalReBuyInPlayers == 1 && runningTable != 1 && allOnBreak)) {

                                  console.log('Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0', Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0);
                                  console.log('Sys.Tournaments[tournament.id].breakLevelTimerZero', Sys.Tournaments[tournament.id].breakLevelTimerZero);
                                  console.log('Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel', Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel);

                                  /* New Code for Level wise break in tournament */
                                  if (
                                    (
                                      Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0 &&
                                      Sys.Tournaments[tournament.id].breakLevelTimerZero &&
                                      Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel
                                    )
                                  ) {
                                    // const isBreak = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.breakStart(room,tournament)
                                    const isBreak = false; //Testing Purpose {remove this after testing}
                                    room.playerTransfer = false;
                                    if (!isBreak) {
                                      if (room.status == "Finished") {
                                        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                                          .to(room.id)
                                          .emit("OnTournamentTableBreakMessage", {
                                            roomId: room.id,
                                            message: "Please wait for break time other rooms game is still running",
                                          });
                                        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                                          .to(room.id)
                                          .emit("TableBalanceNotice", {
                                            roomId: room.id,
                                            isVisible: false,
                                            message: "Waiting for table balancing.",
                                          });
                                        room.roomStatusCheckOnBreak = true;
                                        //remove room from merging rooms
                                        const index = Sys.Tournaments[tournament.id].mergingRooms.indexOf(room.id);
                                        if (index > -1) {
                                          Sys.Tournaments[tournament.id].mergingRooms.splice(index, 1);
                                        }
                                        // Sys.Game.Reguler.Omaha.Controllers.TournamentProcess.stopBlindTimer(tournament);
                                      }
                                    }
                                  } else {
                                    console.log("<==========================================================================================================================================>");
                                    console.log(`<=> New game starting after successfully checking all the conditions and Table Balance and Room Merge and Break Time in ${room.id}<=>`, room.startGameCalled, room?.game?.id);
                                    console.log("<==========================================================================================================================================>");
                                    Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                                      .to(room.id)
                                      .emit("TableBalanceNotice", {
                                        roomId: room.id,
                                        isVisible: false,
                                        message: "Waiting for table balancing.",
                                      });
                                    room.playerTransfer = false;
                                    room.StartGame();
                                    //remove room from merging rooms
                                    const index = Sys.Tournaments[tournament.id].mergingRooms.indexOf(room.id);
                                    if (index > -1) {
                                      Sys.Tournaments[tournament.id].mergingRooms.splice(index, 1);
                                    }
                                  }
                                } else {
                                  // Remove Player Which Have Status Left
                                  for (let i = 0; i < room.players.length; i++) {
                                    if (room.players[i].status == "Left") {
                                      room.players.splice(i, 1);
                                    }
                                  }

                                  // Check Tournament All Table Finished.
                                  let runningTable = 0;
                                  for (let i = 0; i < tournament.rooms.length; i++) {
                                    // console.log("Check Tournamet All Room Finished :",tournament.rooms[i])
                                    let roomStatus = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(tournament.rooms[i]);
                                    if (roomStatus.status != "Closed") {
                                      runningTable++;
                                    }
                                  }

                                  if (runningTable == 1) {
                                    room.status = "Closed";
                                    room.game = null;

                                    // Room Status Finished.
                                    Sys.Game.Reguler.Omaha.Services.playerGameHistoryServices.updateRoomStatus(room.id, "Finished");

                                    roomUpdated = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
                                    console.log("<===============================>");
                                    console.log("<=> Tournament Finished ");
                                    console.log("<===============================>");

                                    let remainigPlayer = null;
                                    for (i = 0; i < room.players.length; i++) {
                                      if (room.players[i].status != "Left" && room.players[i].status != "ReBuyIn") {
                                        remainigPlayer = room.players[i];
                                      }
                                    }
                                    if (remainigPlayer) {
                                      tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(room.tournament);
                                      if (!tournament) {
                                        console.log("<=> tournament not Found: <=>");
                                        return {
                                          status: "fail",
                                          result: null,
                                          message: "Tournament not found",
                                          statusCode: 401,
                                        };
                                      }

                                      await Sys.Game.Reguler.Omaha.Services.TournamentServices.updateTourData({ _id: tournament.id }, { $addToSet: { tournamentLosers: remainigPlayer.id } });
                                    }

                                    // Tournament Finished.
                                    await Sys.Game.Reguler.Omaha.Controllers.TournamentProcess.finishTournament(room.id, room.tournament);
                                  } else {
                                    room.status = "Waiting";
                                    if (
                                      (
                                        Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0 &&
                                        Sys.Tournaments[tournament.id].breakLevelTimerZero &&
                                        Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel
                                      )
                                    ) {
                                      room.roomStatusCheckOnBreak = true;
                                    }
                                    room.playerTransfer = false;
                                    room.startGameCalled = false;
                                    console.log("<===============================>");
                                    console.log("<=> Tournament Single Player in Table But Another Table have no Space So ... Wait For Another Table Finished..");
                                    console.log("<===============================>");
                                    Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                                      .to(room.id)
                                      .emit("TableBalanceNotice", {
                                        roomId: room.id,
                                        isVisible: true,
                                        message: "Waiting for table balancing",
                                      });
                                    //remove room from merging rooms
                                    const index = Sys.Tournaments[tournament.id].mergingRooms.indexOf(room.id);
                                    if (index > -1) {
                                      Sys.Tournaments[tournament.id].mergingRooms.splice(index, 1);
                                    }
                                  }
                                }
                              }
                            } else {
                              console.log("<**********************************************************>");
                              console.log(`<=> room ${room.id} is closed : <=>`, totalPlayers);
                              console.log("<**********************************************************>");

                              room.status = "Closed"; // Close current room
                              //remove room from merging rooms
                              const index = Sys.Tournaments[tournament.id].mergingRooms.indexOf(room.id);
                              if (index > -1) {
                                Sys.Tournaments[tournament.id].mergingRooms.splice(index, 1);
                              }
                              // Update Room Status.
                              Sys.Game.Reguler.Omaha.Services.playerGameHistoryServices.updateRoomStatus(room.id, "Finished");
                            }
                          } catch (error) {
                            console.error(`catched error in game finish timer 5 : ${room.id} `, error);
                          }
                        },
                          waitAfterGameReset,
                          room
                        );
                      } catch (e) {
                        console.error(`catched error in game finish timer 4 : ${room.id}`, e);
                      }
                    },gameWinningTime,room);
                  } catch (e) {
                    console.error(`catched error in game finish timer 3 : ${room?.id}`, e);
                  }
                }, gameFinishedWaitTime, room);
                
              } catch (error) {
                console.error(`catched error in game finish timer 1.1 in room : ${room?.id}`, e);
              }
              
            }, 1000, room);
              
        } catch (e) {
          console.error(`catched error in game finish timer 1 in room : ${room?.id}`, e);
        }
      },roundFinishTime,room,showCardsPlayerIds);
    } catch (e) {
      console.error(`Error in Game Finished for room ${room?.id}:`, e);
    }
  },

  //not used but it's important. so keep it.
  // breakStart: async function (room,tournament) {
  //  try {
  //   let OtherRoom = await Promise.all(tournament.rooms.map(r=>Sys.Game.Reguler.Omaha.Services.RoomServices.get(r)));
  //   OtherRoom = OtherRoom.filter(r=>(r&&r.status !== "Closed"&&r.updateAt));
  //   console.log("Most Recent Room Length",OtherRoom.length);
  //   const compareTime = OtherRoom.reduce(
  //     function (prev, current) {
  //       return prev.updateAt > current.updateAt ? prev : current;
  //     }
  //   );
  //   console.log("Most Recent Room",compareTime.id);
  //   if (OtherRoom.every((val, i, arr) =>(val.status === "Finished" || val.status == "Waiting"))) {

  //     if (compareTime.id == room.id ||(compareTime.id != room.id && compareTime.roomStatusCheckOnBreak == true) || room.status == "Waiting") {
  //       Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(room.id)
  //       .emit("TableBalanceNotice", {
  //         roomId: room.id,
  //         isVisible: false,
  //         message:"Waiting for table balancing.",
  //       });
  //       let breakTime = parseFloat(parseFloat(Sys.Tournaments[tournament.id].breakPeriod) * 60);
  //       clearInterval(Sys.Timers[`Break_${tournament.id}`]);
  //       Sys.Timers[`Break_${tournament.id}`] = setInterval(async function (room) {
  //         try {
  //           console.log("Break Start :",breakTime);
  //           Sys.Game.Reguler.Omaha.Controllers.TournamentProcess.stopBlindTimer(tournament);
  //           room.breakTimeCheck = true;
  //           OtherRoom.map((val) => {
  //             val.roomStatusCheckOnBreak = false;
  //             val.breakTimeCheck = true;
  //           });
  //           OtherRoom.forEach(
  //             function (allRooms) {
  //               Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
  //               .to(allRooms.id)
  //               .emit("OnBreak", {
  //                 timer: breakTime,
  //                 name: "break",
  //                 roomId: allRooms.id,
  //               });
  //             }
  //           );
  //           breakTime--;
  //           if (breakTime < 1) {
  //             clearInterval(Sys.Timers[`Break_${tournament.id}`]); // Clear Break Timer
  //             Sys.Tournaments[tournament.id].lastBreakOnLevel = Sys.Tournaments[tournament.id].currentBlindLevel;
  //             Sys.Tournaments[tournament.id].breakLevelTimerZero = false;
  //             Sys.Game.Reguler.Omaha.Controllers.TournamentProcess.startBlindTimer(tournament,tournament.rooms);
  //             room.breakTimeCheck = false;
  //             console.log("<===============================>");
  //             console.log("<=> After Timer New Game Starting [] <=>");
  //             console.log("<===============================>");
  //             console.log("OtherRoom:-",OtherRoom.length);
  //             OtherRoom.forEach(async function (room,index) {
  //               room.breakTimeCheck = false;
  //               room.lastBreakOnLevel = Sys.Tournaments[tournament.id].currentBlindLevel;
  //               setTimeout(() => {
  //                 Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
  //                   .to(room.id)
  //                   .emit("TableBalanceNotice",{
  //                     roomId: room.id,
  //                     isVisible: false,
  //                     message:"Waiting for table balancing.",
  //                   }
  //                 );                  
  //                 room.StartGame();
  //                 // room.breakTime = new Date().getTime();
  //               }, 500 * index);
  //             });
  //           }
  //         } catch (error) {
  //           console.error(`Error while starting game after break in ${room.id}:`,error);
  //         }
  //       },1000,room);
  //     }
  //     return true;
  //   } else{
  //     return false;
  //   }
  //  } catch (error) {
  //    console.error("Error while starting tournament break:",error);
  //    throw error;
  //  }
  // },

  playerDefaultAction: async function (id) {
    try {
      // console.log("playerDefaultAction called");
      clearTimeout(Sys.Timers[id]);
      clearInterval(Sys.Timers[id]);

      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(id);
      const currentPlayer = room.getCurrentPlayer();

      if (currentPlayer) {
        let maxBet = Math.max(...room.game.bets);
        // console.log("room.game.bets :", room.game.bets);

        // Check if the current player's bet matches the max bet
        if (room.game.bets[room.currentPlayer] === maxBet) {
          room.check(currentPlayer.id, false);
        } else {
          currentPlayer.defaultActionCount += 1;

          if (currentPlayer.defaultActionCount >= 3) {
            // When Player is idle, mark as idle and notify
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
              .to(room.id)
              .emit("onIdealPlayer", {
                playerId: currentPlayer.id,
                status: true,
                roomId: room.id,
              });

            currentPlayer.isIdeal = true;
          }

          room.fold(currentPlayer.id, false);
        }
      } else {
        console.error("current player not found", room?.id, room?.game?.gameNumber, room?.currentPlayer, currentPlayer);
      }
    } catch (e) {
      console.log(`Error in playerDefaultAction : ${id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e);
      console.error(`Error in playerDefaultAction : ${id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e);
    }
  },

  saveGameToHistry: async function (room) {
    try {
      console.log("Save game histry called");
      room.players = [...new Set(room.players)];
      // console.log("room players when saving history", room.players);
      room.players.forEach(function (player) {
        room.game.players.push(player.toJson());
      });
      room.gameLosers.forEach(function (player) {
        room.game.players.push(player.toJson());
      });
      room.game.winners = room.gameWinners; // Just Push Winner.
      return await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
    } catch (e) {
      console.error(`Error in saveGameToHistry: ${room.id} : ${room?.game?.gameNumber}`, e);
    }
  },

  calculateRake: async function (room) {
    try {
      // console.log("Calculating rake for game");
      let rackAmount = room.rackAmount;
      let rakeByPercent = 0;
      if (room.rackPercent > 0) {
        rakeByPercent = parseFloat(room.game.pot * (room.rackPercent / 100));
      }
      if (rackAmount > rakeByPercent || rackAmount == 0) {
        rackAmount = rakeByPercent;
      }
      rakeByPercent = (rackAmount / room.game.pot) * 100;
      let adminChips = 0;
      for (const winner of room.gameWinners) {
        const commission = parseFloat(winner.chips * (rakeByPercent / 100));
        adminChips += commission;
        winner.chips -= commission;

        const player = room.getPlayerById(winner.playerId);
        if (player) {
          player.chips -= commission;
        }
      }
      // console.log("Admin User got : " + adminChips + " Chips");

      return await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
    } catch (e) {
      console.error("Error calculateRake :", e);
    }
  },

  sitOutNextHand: async function (data) {
    try {
      console.log(
        "================================================================="
      );
      console.log("sitOutNextHand->", data);
      console.log(
        "================================================================="
      );
      if (!data.roomId) {
        return {
          status: "fail",
          result: null,
          message: "Room Not Found",
          statusCode: 401,
        };
      }
      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room Not Found",
          statusCode: 401,
        };
      }

      if (room && room.players && room.players.length > 0) {
        for (let i = 0; i < room.players.length; i++) {
          if (
            room.players[i].id == data.playerId &&
            room.players[i].status != "Left"
          ) {
            room.players[i].sitOutNextHand = data.actionValue;
          }
        }
      }
      room = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
      return {
        status: "success",
        result: null,
        message: "Player Updated",
        statusCode: 200,
      };
    } catch (error) {
      console.log("Error in SitOut:", error);
    }
  },

  sitOutNextBigBlind: async function (data) {
    try {
      console.log(
        "================================================================="
      );
      console.log("sitOutNextBigBlind->", data);
      console.log(
        "================================================================="
      );
      if (!data.roomId) {
        return {
          status: "fail",
          result: null,
          message: "Room Not Found",
          statusCode: 401,
        };
      }
      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
        data.roomId
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room Not Found",
          statusCode: 401,
        };
      }

      if (room && room.players && room.players.length > 0) {
        for (let i = 0; i < room.players.length; i++) {
          if (
            room.players[i].id == data.playerId &&
            room.players[i].status != "Left"
          ) {
            console.log("Name Updated :", room.players[i].playerName);
            console.log(
              "?????????????????????????????????????????????????????????/"
            );
            room.players[i].sitOutNextBigBlind = data.actionValue;
          }
        }
      }
      room = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
      return {
        status: "success",
        result: null,
        message: "Player Updated",
        statusCode: 200,
      };
    } catch (error) {
      console.log("Error in SitOut:", error);
    }
  },

  broadcastPlayerInfo: async function (room) {
    try {
      const playerInfoDummy = [];
      // Collect Player Info for Remaining Players
      const gameBets = room.game ? room.game.bets : [];
      const roundBets = room.game ? room.game.roundBets : [];

      for (const index in room.players) {
        const player = room.players[index];
        if (player.status !== "Left") {
          // console.log("room.players[i].avatar:", player.playerName);

          const bets = gameBets[index] || 0;
          roundBets[index] = roundBets[index] || 0;

          playerInfoDummy.push({
            id: player.id,
            status: player.status,
            username: player.playerName,
            characterName: player.characterData?.name || "M-01",
            chips: parseFloat(player.chips),
            appId: player.appid,
            avatar: player.avatar,
            profilePicUrl: player.profilePicUrl,
            fb_avatar: player.fb_avatar,
            folded: player.folded,
            allIn: player.allIn,
            seatIndex: player.seatIndex,
            idealPlayer: !!player.isIdeal,
            betAmount: bets,
            isSuperPlayer: player.isSuperPlayer,
            isRebuyIn: player.status === "ReBuyIn",
            avatarDetails: player.characterData
          });
        }
      }

      let dealerPlayerId = "";
      let sidePot = [];
      let gameMainPot = [];

      if (room.status === "Running") {
        dealerPlayerId = room.getDealer().id;
        sidePot = room.game.gamePot;
        gameMainPot = room.game.gameMainPot;
      }

      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
        .to(room.id)
        .emit("playerInfoList", {
          playerInfo: playerInfoDummy,
          dealerPlayerId: dealerPlayerId,
          roomId: room.id,
          tournamentId: room.tournament,
          PlayerSidePot: {
            sidePot: sidePot,
            mainPot: gameMainPot,
          },
        });

      return room;
    } catch (error) {
      console.error("Error in broadcastPlayerInfo:", error,JSON.stringify(room));
      return new Error("Error in broadcastPlayerInfo");
    }
  },

  // rack distribution
  rackDeductionUpdate: async function (
    playerId,
    gameId,
    won,
    rackPercent,
    totalRack,
    rackFrom,
    rackTo,
    rackFromId,
    rackToId,
    gameNumber
  ) {
    try {
      await Sys.App.Services.RackHistoryServices.insertData({
        player: playerId,
        game: gameId,
        gameNumber: gameNumber,
        rackFromId: rackFromId,
        rackToId: rackToId,
        rackFrom: rackFrom,
        rackTo: rackTo,
        won: eval(parseFloat(won).toFixed(4)),
        rackPercent: rackPercent,
        totalRack: eval(parseFloat(totalRack).toFixed(4)),
        createdAt: new Date(),
        type: "rake",
      });
      if (rackTo == "admin") {
        let admin =
          await Sys.Game.Common.Services.UserServices.getSingleUserData({
            _id: rackToId,
          });
        console.log("Admin chips--", admin.chips);
        await Sys.Game.Common.Services.UserServices.updateUserData(
          { _id: rackToId },
          { chips: eval(parseFloat(admin.chips + totalRack).toFixed(4)) }
        );
      } else {
        let agent =
          await Sys.Game.Common.Services.agentServices.getSingleAgentData({
            _id: rackToId,
          });
        console.log("agent chips--", agent.chips);
        await Sys.Game.Common.Services.agentServices.updateAgentData(
          { _id: rackToId },
          { chips: eval(parseFloat(agent.chips + totalRack).toFixed(4)) }
        );
      }
    } catch (e) {
      console.error("Error in RackDeduction Update", e);
    }
  },

  rackDeduction: async function (room) {
    try {
      // console.log("rack called");
      let totalRackOfTheGame = 0;

      const rack = await Sys.Setting;
      const adminRack = rack.rakePercenage;
      const rakePercentage = parseFloat(adminRack);

      for (const winner of room.gameWinners) {
        winner.amount = parseFloat(winner.amount).toFixed(4);
        // console.log("*******************Rack**********************");
        // console.log("playerId", winner.playerId);
        // console.log("game id", room.game.id, room.game.gameNumber);
        // console.log("won amount", winner.amount);
        // console.log("*******************Rack***********************");

        const totalRackDeductionWinner = parseFloat(
          (winner.amount * rakePercentage) / 100
        ).toFixed(4);

        console.log(
          "total rack deduction",
          totalRackDeductionWinner,
          rack,
          winner.chips
        );

        for (let winnerPlr of room.gameWinners) {
          if (winner.playerId == winnerPlr.playerId) {
            winnerPlr.chips -= parseFloat(totalRackDeductionWinner);
          }
        }
        room.getPlayerById(winner.playerId).chips -= parseFloat(
          totalRackDeductionWinner
        );
        totalRackOfTheGame += parseFloat(totalRackDeductionWinner);
      }

      if (totalRackOfTheGame > 0) {
        let totalOfRoundBets = 0;
        let allAgentsRole = ["player"];

        let tempRoundBets = room.game.roundBets.slice();
        // console.log("tempRoundBets 2", tempRoundBets);
        tempRoundBets.sort((a, b) => a - b);
        if (
          tempRoundBets[tempRoundBets.length - 1] >
          tempRoundBets[tempRoundBets.length - 2]
        ) {
          room.game.roundBets[
            room.game.roundBets.indexOf(tempRoundBets[tempRoundBets.length - 1])
          ] = tempRoundBets[tempRoundBets.length - 2];
          tempRoundBets[tempRoundBets.length - 1] =
            tempRoundBets[tempRoundBets.length - 2];
        }

        // console.log("roundbetss", room.game.roundBets);
        totalOfRoundBets = parseFloat(
          tempRoundBets.reduce((a, b) => a + b, 0).toFixed(4)
        );

        for (const player of room.players) {
          if (
            player.status === "Playing" ||
            (player.folded && player.talked) ||
            (player.status === "Left" && player.talked) ||
            (player.status === "Ideal" && player.talked)
          ) {
            console.log(
              "player name and round bets",
              player.playerName,
              room.game.roundBets[room.players.indexOf(player)]
            );

            const totalRackDeduction = parseFloat(
              (
                (room.game.roundBets[room.players.indexOf(player)] /
                  totalOfRoundBets) *
                totalRackOfTheGame
              ).toFixed(4)
            );

            console.log(
              "totalRackDeduction",
              player.playerName,
              totalRackDeduction
            );

            const playerData =
              await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData(
                {
                  _id: player.id,
                }
              );

            console.log(
              "inside rack",
              playerData.username,
              playerData.agentRole,
              playerData.agentId
            );

            if (playerData.agentId) {
              const agentRoleId = rolesArray.indexOf(playerData.agentRole);
              const allAgents = [playerData.agentId];
              const allAgentsFromToIds = [player.id, playerData.agentId];

              console.log(
                "consoleee",
                agentRoleId,
                allAgents,
                allAgentsFromToIds
              );

              for (let rd = agentRoleId; rd >= 0; rd--) {
                if (rd === 0) {
                  console.log("in first");
                  const master =
                    await Sys.Game.Common.Services.agentServices.getSingleAgentData(
                      { _id: allAgents[allAgents.length - 1] }
                    );

                  allAgentsRole.push("admin");

                  await module.exports.rackDeductionUpdate(
                    player.id,
                    room.game.id,
                    totalOfRoundBets,
                    adminRack,
                    totalRackDeduction,
                    allAgentsRole[allAgentsRole.length - 2],
                    allAgentsRole[allAgentsRole.length - 1],
                    allAgentsFromToIds[allAgentsFromToIds.length - 2],
                    allAgentsFromToIds[allAgentsFromToIds.length - 1],
                    room.game.gameNumber
                  );
                } else {
                  console.log("in second");
                  const agent =
                    await Sys.Game.Common.Services.agentServices.getSingleAgentData(
                      { _id: allAgents[allAgents.length - 1] }
                    );

                  allAgents.push(agent.parentId);
                  allAgentsRole.push(agent.role + " ( " + agent.email + ")");

                  const tempRackDeduction = parseFloat(
                    (
                      (totalRackDeduction * (100 - agent.commission)) /
                      100
                    ).toFixed(4)
                  );

                  console.log("tempRackDeduction", tempRackDeduction);
                  totalRackDeduction -= tempRackDeduction;
                  adminRack = agent.commission;

                  await module.exports.rackDeductionUpdate(
                    player.id,
                    room.game.id,
                    totalOfRoundBets,
                    100 - agent.commission,
                    tempRackDeduction,
                    allAgentsRole[allAgentsRole.length - 2],
                    allAgentsRole[allAgentsRole.length - 1],
                    allAgentsFromToIds[allAgentsFromToIds.length - 2],
                    allAgentsFromToIds[allAgentsFromToIds.length - 1],
                    room.game.gameNumber
                  );

                  allAgentsFromToIds.push(agent.parentId);
                }
              }
            } else {
              console.log("Agent not available");
              const playerAgent =
                await Sys.Game.Common.Services.UserServices.getSingleUserData(
                  {}
                );

              console.log("admin rack agent", playerAgent);
              const playerEmail = "player ( " + playerData.email + ")";

              await module.exports.rackDeductionUpdate(
                player.id,
                room.game.id,
                totalOfRoundBets,
                adminRack,
                totalRackDeduction,
                playerEmail,
                "admin",
                player.id,
                playerAgent._id,
                room.game.gameNumber
              );
            }
          }
          allAgentsRole = ["player"];
        }
      }

      return await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
    } catch (e) {
      console.log("Error in Rack Deduction", e);
    }
  },

  /**
   * Check if players need to be merged when game finish
   * @param {Object} room : is the room reference object
   * @param {Array} otherRooms : is the tournament's other room object
   */
  playerDistribution: async function (room, otherRooms) {
    try {
      console.log(
        "Texas playerDistribution function called",
        room.id,
        otherRooms.length
      );

      const tournament =
        await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(
          room.tournament
        );
      if (!tournament) {
        console.log("tournament", tournament);
        return {
          status: "fail",
          result: null,
          message: "Tournament not found",
        };
      }
      console.log("tournament.rooms.length", tournament.rooms.length);

      const currentPlayers = room.players.filter(
        (player) => player.status !== "Left"
      ).length;
      console.log("currentPlayers", currentPlayers);

      let playerBalance = {};

      otherRooms.sort((a, b) => b.players - a.players); // sort by players length descending
      for (const otherRoom of otherRooms) {
        // console.log("otherRoom", otherRoom);
        if (otherRoom.players > currentPlayers + 1) {
          const totalPlayers = otherRoom.players + currentPlayers;
          const playersPerTable = Math.ceil(totalPlayers / 2);
          const playersToBeMerged = otherRoom.players - playersPerTable;
          // console.log("playersToBeMerged", playersToBeMerged);
          if (playersToBeMerged > 1) {
            playerBalance = {
              players: playersToBeMerged,
              toRoom: room.id,
            };
            await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.updatePlayerBalance(
              otherRoom.id,
              playerBalance
            );
            break;
          }
        } else if (otherRoom.players === 1) {
          // console.log("else if otherRoom.players == 1");
          const totalPlayers = currentPlayers + otherRoom.players;
          const playersPerTable = Math.ceil(totalPlayers / 2);
          const playersToBeMerged = currentPlayers - playersPerTable;
          // console.log("playersToBeMerged", playersToBeMerged);
          playerBalance = {
            players: playersToBeMerged,
            toRoom: otherRoom.id,
            status: "Waiting",
          };
          await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.updatePlayerBalance(
            room.id,
            playerBalance
          );
          break;
        }
      }

      return {
        status: "success",
        result: playerBalance,
        message: "Function Executed successfully",
      };
    } catch (error) {
      console.error(
        "Caught error in Omaha playerDistribution function:",
        error
      );
      return {
        status: "error",
        message: error.message,
      };
    }
  },

  /* Start: Method for New Round Started */

  getBootGameData: async (room) => {
    return {
      smallBlindPlayerId: room.getSmallBliendPlayer().id,
      smallBlindChips: parseFloat(room.game.bets[room.smallBlindIndex]),
      smallBlindPlayerChips: parseFloat(room.getSmallBliendPlayer().chips),
      bigBlindPlayerId: room.getBigBliendPlayer().id,
      bigBlindChips: parseFloat(room.game.bets[room.bigBlindIndex]),
      bigBlindPlayerChips: parseFloat(room.getBigBliendPlayer().chips),
      dealerPlayerId: room.getDealer().id,
      roomId: room.id,
      totalTablePotAmount: +parseFloat(
        room.game.bets.reduce((partial_sum, a) => partial_sum + a) +
        room.game.pot
      ).toFixed(4),
    };
  },

  distributeCards: async (room) => {
    try {
      const { playersCards, allPlayersCards } = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.getPlayersCards(room);
      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
        .to(room.id)
        .emit("OnPlayersCardsDistribution", { playersCards, roomId: room.id });

      Sys.Game.Reguler.Omaha.Controllers.RoomProcess.setRoomTimer(
        room.id,
        async () => {
          await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.sendPlayerCards(
            room,
            allPlayersCards
          );
        },
        250
      );
    } catch (e) {
      console.error("Error in distributeCards:", e);
      return {
        status: "error",
        result: null,
        message: e.message,
        statusCode: 500,
      };
    }
  },

  getPlayersCards: async (room) => {
    const playersCards = [];
    const allPlayersCards = [];
    for (const player of room.players) {
      console.log(`Player : ${player.id} : ${player.playerName} : ${player.status} : ${room.game.gameNumber}`);
      if (player.status === "Playing") {
        playersCards.push({
          playerId: player.id,
          cards: ["BC", "BC","BC", "BC"],
        });
        allPlayersCards.push({
          playerId: player.id,
          cards: player.cards,
        });
      }
    }
    return { playersCards, allPlayersCards };
  },

  sendPlayerCards: async (room, allPlayersCards) => {
    try {
      const messages = [];
      for (const player of room.players) {
        if (player.status === "Playing") {
          // console.log("Status broadcast cards:-",player.playerName,room.id,room.game.gameNumber);
          messages.push({
            playerName : "System",
            playerId: player.id,
            data: player.cards,
            message : "Your cards",
            isUserSpecific : true
          })
          if (player.isSuperPlayer) {
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
              .to([player.socketId])
              .emit("superPlayerData", {
                playersCards: allPlayersCards,
                roomId: room.id,
                tableCards: room.game.advanceBoard,
              });

            if (player.isIdeal) {
              Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                .to(room.id)
                .emit("onIdealPlayer", {
                  playerId: player.id,
                  status: true,
                  roomId: room.id,
                });
            }
          } else {
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
              .to([player.socketId])
              .emit("OnPlayerCards", {
                playerId: player.id,
                cards: player.cards,
                roomId: room.id,
                flipAnimation: true,
              });
          }
        }
      }
      Sys.Helper.Poker.sendChatMessage(messages, Sys.Config.Namespace.CashRegularOmaha, room.id);
      const playingPlayers = room.players.filter(p => p.status == 'Playing' && p.folded == false && !p.isBot);
      Promise.all(playingPlayers.map(player => {
        return Sys.Helper.Poker.getHandRanking(player.cards, room.game.board,room.id);
      })).then((result) => {
        try {
          result.forEach(async (hand, index) => {
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to([playingPlayers[index].socketId]).emit('PokerPlayerHandRanking', hand);
          })
        } catch (error) {
          console.error(`Error while sending hand rank of broadcast: ${error}`);
        }
      }).catch((error) => {
        console.error(`Error while getting hand rank of player: ${error}`);
      })
      await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.handleTurnTimer(room);
    } catch (e) {
      console.error(`Error in sendPlayerCards: ${room.id} : ${room?.game?.id}`, e);
      return {
        status: "error",
        result: null,
        message: e.message,
        statusCode: 500,
      };
    }
  },

  handleTurnTimer: async (room) => {
    try {
      const timer = parseFloat(Sys.Config.Texas.RegularTimer);
      const buttonAction = await room.getCurrentTurnButtonAction();
      // console.log(
      //   "......Actionssss.........",
      //   room.game.gameNumber,
      //   buttonAction
      // );

      const totalPlayingPlayers = room.players.filter((player) => player.status === "Playing" && !player.folded).length;
      const tempCurrentPlayer = room.currentPlayer;

      // console.log("...totalPlayingPlayers.....", room.id,room.game.gameNumber,totalPlayingPlayers);
      if (totalPlayingPlayers === 2 && (await Sys.Game.Reguler.Omaha.Controllers.PlayerProcess.checkForEndOfRound(room))) {
        Sys.Game.Reguler.Omaha.Controllers.RoomProcess.setRoomTimer(
          room.id,
          async () => {
            try {
              console.log("Player Timer Send 4 when two players and forcefinshallin: ", room.game.gameNumber);
              Sys.Game.Reguler.Omaha.Controllers.PlayerProcess.progress(room);
            } catch (e) {
              clearInterval(Sys.Timers[room?.id]);
              clearTimeout(Sys.Timers[room?.id]);
              console.log("Error in handleTurnTimer progress:", e, room?.id);
              console.error("Error in handleTurnTimer progress:", e, room?.id);
              return {
                status: "error",
                result: null,
                message: e.message,
                statusCode: 500,
              };
            }
          },
          1000
        );
        return;
      } else {
        console.log("Player else me he");
        room.currentPlayer = tempCurrentPlayer;
      }

      if (totalPlayingPlayers > 1) {
        if (room.getCurrentPlayer().isIdeal) {
          Sys.Game.Reguler.Omaha.Controllers.RoomProcess.setRoomTimer(
            room.id,
            async () => {
              Sys.Game.Reguler.Omaha.Controllers.RoomProcess.setRoomInterval(
                room.id,
                async (count) => {
                  try {
                    await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.handleIdealPlayer(
                      room,
                      count,
                      buttonAction
                    );
                  } catch (error) {
                    clearInterval(Sys.Timers[room?.id]);
                    clearTimeout(Sys.Timers[room?.id]);
                    console.log(`Error in handleIdealPlayer Outer: ${room?.id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e, JSON.stringify(room, null, 2));
                    console.error(`Error in handleIdealPlayer Outer: ${room?.id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e);
                  }
                },
                1000,
                timer
              );
            },
            500
          );
        } else {
          Sys.Game.Reguler.Omaha.Controllers.RoomProcess.setRoomInterval(
            room.id,
            async (count) => {
              try {
                await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.handleRegularPlayer(
                  room,
                  count,
                  buttonAction
                );
              } catch (error) {
                clearInterval(Sys.Timers[room?.id]);
                clearTimeout(Sys.Timers[room?.id]);
                console.log(`Error in handleRegularPlayer: ${room?.id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e, JSON.stringify(room, null, 2));
                console.error(`Error in handleRegularPlayer: ${room?.id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e);
              }
            },
            1000,
            timer
          );
        }
      }
    } catch (e) {
      clearInterval(Sys.Timers[room?.id]);
      clearTimeout(Sys.Timers[room?.id]);
      console.log(`Error in handleTurnTimer: ${room?.id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e, JSON.stringify(room, null, 2));
      console.error(`Error in handleTurnTimer: ${room?.id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e);
      return {
        status: "error",
        result: null,
        message: e.message,
        statusCode: 500,
      };
    }
  },

  handleIdealPlayer: async (room, timer, buttonAction) => {
    try {
      console.log("Ideal Player Timer: %s , roomId: %s , gameNumber: %s , roundName: %s", timer, room.id, room.game.gameNumber, room?.game?.roundName);
      console.log("room.getCurrentPlayer().isIdeal ", room.getCurrentPlayer());
      if (room.getCurrentPlayer().isIdeal) {
        // Sys.Game.Reguler.Omaha.Controllers.RoomProcess.clearRoomTimer(room.id);
        // Sys.Game.Reguler.Omaha.Controllers.RoomProcess.clearRoomInterval(room.id);
        clearInterval(Sys.Timers[room.id]); //Clear Turn Timer
        if (room.players[room.currentPlayer]) {
          room.players[room.currentPlayer].isAlreadyActed = true;
        }
        Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerDefaultAction(room.id);
      } else {
        timer--;
        if (timer < 0) {
          Sys.Game.Reguler.Omaha.Controllers.RoomProcess.clearRoomTimer(room.id); // Clear Turn Timer
          Sys.Game.Reguler.Omaha.Controllers.RoomProcess.clearRoomInterval(room.id);
          if (room.players[room.currentPlayer]) {
            room.players[room.currentPlayer].isAlreadyActed = true;
          }
          // console.log("room players in newRoundStarted", room.players);
          Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerDefaultAction(room.id);
        } else {
          Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
            .to(room.id)
            .emit("OnTurnTimer", {
              playerId: room.getCurrentPlayer().id,
              timer: timer,
              maxTimer: parseFloat(Sys.Config.Texas.RegularTimer),
              buttonAction: buttonAction,
              roomId: room.id,
            });
        }
      }
    } catch (e) {
      clearInterval(Sys.Timers[room?.id]);
      clearTimeout(Sys.Timers[room?.id]);
      console.log(`Error in handleIdealPlayer: ${room?.id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e, JSON.stringify(room, null, 2));
      console.error(`Error in handleIdealPlayer: ${room?.id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e);
      return {
        status: "error",
        result: null,
        message: e.message,
        statusCode: 500,
      };
    }
  },

  handleRegularPlayer: async (room, timer, buttonAction) => {
    try {
      console.log("Reguler Player Timer: %s , roomId: %s , gameNumber: %s , roundName: %s", timer, room.id, room.game.gameNumber, room?.game?.roundName);
      timer--;
      if (timer < 0) {
        // Sys.Game.Reguler.Omaha.Controllers.RoomProcess.clearRoomTimer(room.id); // Clear Turn Timer
        // Sys.Game.Reguler.Omaha.Controllers.RoomProcess.clearRoomInterval(room.id);
        clearInterval(Sys.Timers[room.id]); //Clear Turn Timer
        if (room.players[room.currentPlayer]) {
          room.players[room.currentPlayer].isAlreadyActed = true;
        }
        // console.log("room players in newRoundStarted", room.players);
        Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerDefaultAction(room.id);
      } else {
        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
          .to(room.id)
          .emit("OnTurnTimer", {
            playerId: room.getCurrentPlayer().id,
            timer: timer,
            maxTimer: parseFloat(Sys.Config.Texas.RegularTimer),
            buttonAction: buttonAction,
            roomId: room.id,
          });
      }
    } catch (e) {
      if (room) {
        Sys.Game.Reguler.Omaha.Controllers.RoomProcess.clearRoomTimer(room?.id); // Clear Turn Timer
        Sys.Game.Reguler.Omaha.Controllers.RoomProcess.clearRoomInterval(room?.id);
      }
      console.log(`Error in handleRegularPlayer: ${room?.id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e, JSON.stringify(room, null, 2));
      console.error(`Error in handleRegularPlayer: ${room?.id} : ${room?.game?.gameNumber} : ${room?.currentPlayer}`, e);
      return {
        status: "error",
        result: null,
        message: e.message,
        statusCode: 500,
      };
    }
  },

  setRoomTimer: (roomId, callback, delay) => {
    Sys.Timers[roomId] = setTimeout(async () => {
      try {
        await callback();
      } catch (e) {
        clearTimeout(Sys.Timers[roomId]);
        console.error(`Error in setRoomTimer for room ${roomId}:`, e);
      }
    }, delay);
  },

  setRoomInterval: (roomId, callback, interval, count) => {
    let counter = count;
    clearInterval(Sys.Timers[roomId]);
    Sys.Timers[roomId] = setInterval(async () => {
      try {
        await callback(counter);
        counter--;
      } catch (e) {
        clearInterval(Sys.Timers[roomId]);
        console.error(`Error in setRoomInterval for room ${roomId}:`, e);
      }
    }, interval);
  },

  clearRoomTimer: (roomId) => {
    clearTimeout(Sys.Timers[roomId]);
  },

  clearRoomInterval: (roomId) => {
    clearInterval(Sys.Timers[roomId]);
  },
  /* End: */

  /* playerDistribution*/
  updatePlayerBalance: async (roomId, playerBalance) => {
    let balancingRoom = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
      roomId
    );
    if (balancingRoom) {
      if (!balancingRoom.playerBalance || !balancingRoom.playerBalance.length) {
        balancingRoom.playerBalance = [];
      }
      balancingRoom.playerBalance.push(playerBalance);
      // console.log("balancingRoom.playerBalance", balancingRoom.playerBalance);
      await Sys.Game.Reguler.Omaha.Services.RoomServices.update(balancingRoom);
    }
  },

  tableBalancing: async function (room, tournament) {
    try {
      let totalPlayers = 0;
      for (let i = 0; i < room.players.length; i++) {
        if (room.players[i].status != "Left") {
          totalPlayers++;
        }
      }
      let otherRooms = [];
      let tourRooms = await Promise.all(tournament.rooms.map(r => Sys.Game.Reguler.Omaha.Services.RoomServices.get(r)));
      tourRooms = tourRooms.filter(r => r.status !== "Closed");
      for (const tourRoom of tourRooms) {
        if (room.id !== tourRoom.id && tourRoom.status != "Closed") {
          let playingPlayers = 0;
          for (let j = 0; j < tourRoom.players.length; j++) {
            if (tourRoom.players[j].status != "Left") {
              playingPlayers++;
            }
          }
          otherRooms.push({
            id: tourRoom.id,
            players: playingPlayers,
            maxPlayers: tourRoom.maxPlayers,
          });
        }
      }

      otherRooms = otherRooms.sort((a, b) => a.players - b.players).filter(r => r.players == 1);
      const triggerPoint = 5;
      if (totalPlayers > triggerPoint) {
        for (let i = 0; i < otherRooms.length; i++) {
          if (otherRooms[i].players == 1 && parseFloat(totalPlayers + otherRooms[i].players) <= parseFloat(otherRooms[i].maxPlayers) + 1 && (!room.playerBalance || !room.playerBalance.length)) {
            await module.exports.playerDistribution(room, [otherRooms[i]]);
            break;
          }
        }
      }

      //filter out room.playerbalance
      room.playerBalance = room.playerBalance?.filter((val, index, arr) => {
        return (arr.findIndex((t) => t.toRoom == val.toRoom) == index && val.players > 0 && val.status != "Closed")
      })

      // Check if there is any data to balance players & transfer player from this room
      console.log("room.playerBalance in game finish", room.id, ' ', room.playerBalance);

      if (room.playerBalance && room.playerBalance.length && !Sys.Tournaments[tournament.id].mergingRooms.includes(room.id)) {
        console.log(`Going for table balancing from room : ${room.id}`);
        const tournamentRooms = await Promise.all(tournament.rooms.map(r => Sys.Game.Reguler.Omaha.Services.RoomServices.get(r)));
        playerBalanceLable:
        for (let i = 0; i < room.playerBalance.length; i++) {
          console.log(`Transfer players from room : ${room.id} : to ${JSON.stringify(room.playerBalance, null, 2)} iteration ${i}`);
          let finalRoom = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(room.playerBalance[i].toRoom);
          if (finalRoom.status == "Closed" || Sys.Tournaments[tournament.id].mergingRooms.includes(finalRoom.id)) {
            console.log(`removed iteration ${i} from ${room.id} for ${room.playerBalance[i].toRoom} room`);
            room.playerBalance.splice(i, 1);
            i--;
            break playerBalanceLable;
          }
          let breakLoop = false;
          if (!finalRoom.roomStatusCheckOnBreak && room.playerBalance[i].players > 0) {
            room.playerTransfer = true;
            for (let j = 0; j < room.playerBalance[i].players; j++) {
              if (totalPlayers > 0) {
                for (let k = 0; k < room.players.length; k++) {
                  if (room.players[k].status != "Left") {
                    const playerObj = {
                      id: room.players[k].id,
                      socketId: room.players[k].socketId,
                      username: room.players[k].playerName,
                      avatar: room.players[k].avatar,
                      profilePicUrl: room.players[k].profilePicUrl,
                      appid: room.players[k].appid,
                      chips: room.players[k].chips,
                      autoBuyin: room.players[k].autoBuyin,
                      isIdeal: room.players[k].isIdeal,
                      isSuperPlayer: room.players[k].isSuperPlayer,
                      status: room.players[k].status,
                      characterData: room.players[k].characterData
                    };
                    if (tournamentRooms.every((val) => val.status != "Running")) {
                      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(room.playerBalance[i].toRoom)
                        .emit("OnTournamentTableBreakMessage", {
                          roomId: room.playerBalance[i].toRoom,
                          message: "",
                        });
                      let finalRoom = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(room.playerBalance[i].toRoom);
                      finalRoom.roomStatusCheckOnBreak = false;
                    }
                    console.log(`Sending ${playerObj.username} : ${playerObj.id} To Room ${room.playerBalance[i].toRoom} from ${room.id} while table balancing.`);
                    let joinTournamentRoom = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.joinTournamentRoom(playerObj, room.playerBalance[i].toRoom);
                    if (!(joinTournamentRoom instanceof Error) && joinTournamentRoom.status != "fail") {
                      // console.log("if joinTournamentRoom");
                      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(room.id)
                        .emit("PlayerLeft", {
                          playerId: room.players[k].id,
                          roomId: room.id,
                        });
                      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to([room.players[k].socketId])
                        .emit("OnSwitchRoom", {
                          newRoomId: room.playerBalance[i].toRoom,
                          roomId: room.id,
                        });
                      const index = room.players.findIndex(player => player.id == playerObj.id);
                      if (index > -1) {
                        room.players.splice(index, 1);
                        totalPlayers--;
                      }
                      console.log(`totalPlayers after transfer one player from ${room.id} to ${room.playerBalance[i].toRoom}`, totalPlayers);
                      break;
                    } else {
                      break playerBalanceLable;
                    }
                  }
                }
              } else {
                console.log(`There are no players remaining in room : ${room.id} : to transfer`);
                breakLoop = true;
              }
            }
            finalRoom = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(room.playerBalance[i].toRoom);
            if (room.playerBalance[i].status == "Waiting" || (finalRoom.status == "Waiting" && finalRoom.players.length > 1)) {
              let finalRoom = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(room.playerBalance[i].toRoom);
              console.log('Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0', Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0);
              console.log('Sys.Tournaments[tournament.id].breakLevelTimerZero', Sys.Tournaments[tournament.id].breakLevelTimerZero);
              console.log('Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel', Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel);

              if (
                finalRoom.players.filter((player) => player.status !== "Left").length > 1 &&
                finalRoom.status != "Running" &&
                finalRoom.roomStatusCheckOnBreak == false &&
                !(
                  Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0 &&
                  Sys.Tournaments[tournament.id].breakLevelTimerZero &&
                  Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel
                )
              ) {
                Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                  .to(finalRoom.id)
                  .emit("TableBalanceNotice", {
                    roomId: finalRoom.id,
                    isVisible: false,
                    message: "Waiting for table balancing.",
                  });
                finalRoom.status = "Waiting";
                console.log(`Starting Game in Room ${finalRoom.id} from ${room.id}`, finalRoom.startGameCalled, finalRoom?.game?.id);
                finalRoom.StartGame();
                //remove room from merging rooms
                const index = Sys.Tournaments[tournament.id].mergingRooms.indexOf(room.id);
                if (index > -1) {
                  Sys.Tournaments[tournament.id].mergingRooms.splice(index, 1);
                }
                // let roomIds = [finalRoom.id];
                // Sys.Game.Reguler.Omaha.Controllers.TournamentProcess.startBlindTimer(tournament,roomIds);
              } else if (
                finalRoom.roomStatusCheckOnBreak == false &&
                (
                  Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0 &&
                  Sys.Tournaments[tournament.id].breakLevelTimerZero &&
                  Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel
                )
              ) {
                // console.log("called else if");
                if (
                  finalRoom.status == "Finished" ||
                  finalRoom.status == "Waiting" ||
                  room.playerBalance[i].status == "Waiting"
                ) {
                  Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                    .to(finalRoom.id)
                    .emit("OnTournamentTableBreakMessage",
                      {
                        roomId: finalRoom.id,
                        message: "Please wait for break time other rooms game is still running",
                      });
                  Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                    .to(finalRoom.id)
                    .emit("TableBalanceNotice", {
                      roomId: finalRoom.id,
                      isVisible: false,
                      message: "Waiting for table balancing.",
                    });
                  finalRoom.roomStatusCheckOnBreak = true;
                  //remove room from merging rooms
                  const index = Sys.Tournaments[tournament.id].mergingRooms.indexOf(room.id);
                  if (index > -1) {
                    Sys.Tournaments[tournament.id].mergingRooms.splice(index, 1);
                  }
                }
              }
            }
          }
          if (breakLoop) {
            break;
          }
        }

        room.playerBalance = [];
        room.playerTransfer = false;
      }

      // After players transferred, check total remaining players again
      totalPlayers = 0;
      for (i = 0; i < room.players.length; i++) {
        if (room.players[i].status != "Left") {
          totalPlayers++;
        }
      }
      return totalPlayers;
    } catch (error) {
      console.log(`Error in Table Balancing Function : ${room.id}`, error);
      console.error(`Error in Table Balancing Function : ${room.id}`, error);
      throw error;
    }
  },

  mergeRoom: async function (room, mergeRoom, tournament) {
    try {
      console.log("<**********************************************************>");
      console.log(`<=> Room Found for Merge With : ${room.id} <=> ${mergeRoom}`);
      console.log("<**********************************************************>");
      let normalMerge = true;
      let mergePlayerCount = 0;
      room.status = "Closed"; // Close current room
      const tournamentRooms = await Promise.all(tournament.rooms.map(r => Sys.Game.Reguler.Omaha.Services.RoomServices.get(r)));
      const allRoomsNotRunning = tournamentRooms.every((val) => val.status != "Running")
      for (const player of room.players) {
        console.log(`
          Player in Room : ${room.id} while merging with ${mergeRoom}:\n
          Player: ${player.id} :  ${player.playerName} \n
          Status: ${player.status} \n
          Chips: ${player.chips} \n
        `);
        if (player.status != "Left") {
          const playerObj = {
            id: player.id,
            socketId: player.socketId,
            username: player.playerName,
            avatar: player.avatar,
            profilePicUrl: player.profilePicUrl,
            appid: player.appid,
            chips: player.chips,
            autoBuyin: player.autoBuyin,
            isIdeal: player.isIdeal,
            isSuperPlayer: player.isSuperPlayer,
            status: player.status,
            seatIndex: player.seatIndex,
            characterData: player.characterData
          };

          if (allRoomsNotRunning) {
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
              .to(mergeRoom)
              .emit("OnTournamentTableBreakMessage", {
                roomId: mergeRoom,
                message: "",
              });
          }
          console.log(`Sending ${playerObj.username} : ${playerObj.id} To Room ${mergeRoom} from ${room.id} while merging table ${room.id}`);
          const joinRoomResult = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.joinTournamentRoom(playerObj, mergeRoom);
          console.log(`Join Room Result of ${playerObj.username} : ${playerObj.id} To Room ${mergeRoom} from ${room.id} while merging table ${room.id}:`, joinRoomResult);
          if (!joinRoomResult || joinRoomResult instanceof Error || joinRoomResult.status == "fail") {
            console.log(`Could not merge room ${room.id} with ${mergeRoom}`);
            normalMerge = false;
            break;
          }
          Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(room.id)
            .emit("PlayerLeft", {
              playerId: player.id,
              roomId: room.id,
            });
          Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to([player.socketId])
            .emit("OnSwitchRoom", {
              newRoomId: mergeRoom,
              roomId: room.id,
            });
          player.status = 'Left';
          mergePlayerCount++;
          console.log(mergePlayerCount);
        }
      }

      if (!normalMerge) {
        // Update Room Status.
        Sys.Game.Reguler.Omaha.Controllers.RoomProcess.reviveRoom(room, tournament.id);
      } else {
        // Update Room Status.
        Sys.Game.Reguler.Omaha.Services.playerGameHistoryServices.updateRoomStatus(room.id, "Finished");
        // Room going to close, so making all player's status left. This is for sorting mini table issue of closed/merged table
        for (let i = 0; i < room.players.length; i++) {
          if (room.players[i].status != "Left") {
            room.players[i].status = "Left";
          }
        }

        console.log("<===============================>");
        console.log("<=> Room Closed [] <=>", room.id, ' ', mergePlayerCount);
        console.log("<===============================>");

        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(room.id).emit("OnSwitchRoom", { newRoomId: mergeRoom, roomId: room.id, });
        room.playerTransfer = false;
        await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
      }

      if (mergePlayerCount) {
        const mergerRoom = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(mergeRoom);
        if (!mergerRoom || mergerRoom == undefined) {
          return {
            status: "fail",
            result: null,
            message: "Room Not found!",
            statusCode: 404,
          };
        }
        console.log(`Players of room ${room.id} merged into :`, mergerRoom.id);
        // Appending playersInReBuy from old table to merged table
        if (mergerRoom.otherData.playersInReBuy) {
          if (Array.isArray(mergerRoom.otherData.playersInReBuy)) {
            mergerRoom.otherData.playersInReBuy.concat(room.otherData.playersInReBuy);
          } else {
            mergerRoom.otherData.playersInReBuy = room.otherData.playersInReBuy;
          }
        } else {
          mergerRoom.otherData.playersInReBuy = room.otherData.playersInReBuy;
        }

        room.otherData.playersInReBuy = [];

        let playingPlayers = 0;
        for (let j = 0; j < mergerRoom.players.length; j++) {
          if (
            mergerRoom.players[j].status != "Left"
          ) {
            playingPlayers++;
          }
        }

        console.log(`<=>[ Merger ] ${room.id}<=>`, room.status, mergerRoom.status);
        console.log(`<=>[ Merger ] ${room.id}<=>`, room.startGameCalled, mergerRoom.startGameCalled);
        console.log(`<=>[ Merger ] ${room.id}<=>`, JSON.stringify(room.game, null, 2), JSON.stringify(mergerRoom.game, null, 2));
        console.log('Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0', Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0);
        console.log('Sys.Tournaments[tournament.id].breakLevelTimerZero', Sys.Tournaments[tournament.id].breakLevelTimerZero);
        console.log('Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel', Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel);
        // mergerRoom.status != "Running" &&
        // mergerRoom.status != "Closed" &&
        if (
          mergerRoom.status == "Waiting" &&
          (mergerRoom.startGameCalled == false || mergerRoom.game == null) &&
          playingPlayers >= mergerRoom.minPlayers &&
          mergerRoom.roomStatusCheckOnBreak == false &&
          !mergerRoom.playerTransfer &&
          !(
            Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0 &&
            Sys.Tournaments[tournament.id].breakLevelTimerZero &&
            Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel
          )
        ) {
          clearTimeout(Sys.Timers[mergerRoom.id]); // Clear Turn Timer
          Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(mergerRoom.id)
            .emit("TableBalanceNotice", {
              roomId: mergerRoom.id,
              isVisible: false,
              message: "Waiting for table balancing.",
            });
          console.log("<===============================>");
          console.log("<=> [ Tournament Table Finished Merger Room Start ] <=>", mergerRoom.startGameCalled, mergerRoom?.game?.id);
          console.log("<===============================>");
          mergerRoom.StartGame();
        } else {
          if (
            Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0 &&
            Sys.Tournaments[tournament.id].breakLevelTimerZero &&
            Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel
          ) {
            mergerRoom.roomStatusCheckOnBreak = true;
            if (mergerRoom.status != "Running") {
              Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                .to(mergerRoom.id)
                .emit("TableBalanceNotice", {
                  roomId: mergerRoom.id,
                  isVisible: false,
                  message: "Waiting for table balancing.",
                });
              Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                .to(mergerRoom.id)
                .emit(
                  "OnTournamentTableBreakMessage",
                  {
                    roomId: mergerRoom.id,
                    message: "Please wait for break time other rooms game is still running",
                  });
              // Sys.Game.Reguler.Omaha.Controllers.TournamentProcess.stopBlindTimer(tournament);
            }
          }
        }
      }
      //remove merger room from merging rooms
      const index1 = Sys.Tournaments[tournament.id].mergingRooms.indexOf(mergeRoom);
      if (index1 > -1) {
        Sys.Tournaments[tournament.id].mergingRooms.splice(index1, 1);
        console.log(`merger room ${mergeRoom} removed from Sys.Tournaments[tournament.id].mergingRooms with ${room.id}`);
      }
      //remove room from merging rooms
      const index2 = Sys.Tournaments[tournament.id].mergingRooms.indexOf(room.id);
      if (index2 > -1) {
        Sys.Tournaments[tournament.id].mergingRooms.splice(index2, 1);
      }
      return true;
    } catch (error) {
      console.log(`Error while merging ${room?.id} into ${mergerRoom}`, error);
      console.error(`Error while merging ${room?.id} into ${mergerRoom}`, error);
      //remove merger room from merging rooms
      const index1 = Sys.Tournaments[tournament.id].mergingRooms.indexOf(mergerRoom);
      if (index1 > -1) {
        Sys.Tournaments[tournament.id].mergingRooms.splice(index1, 1);
      }
      //remove room from merging rooms
      const index2 = Sys.Tournaments[tournament.id].mergingRooms.indexOf(room.id);
      if (index2 > -1) {
        Sys.Tournaments[tournament.id].mergingRooms.splice(index2, 1);
      }
      throw error;
    }
  },

  reviveRoom: async function (room, tournamentId) {
    try {
      console.log("<**********************************************************>");
      console.log(`<=>Reviving the Room ${room.id} <=>`);
      console.log("<**********************************************************>");
      room.status = 'Waiting';
      room.roomStatusCheckOnBreak = false;
      if (
        (room.startGameCalled == false || mergerRoom.game == null) &&
        room.players.filter(p => p.status !== 'Left').length >= room.minPlayers &&
        !(
          Sys.Tournaments[tournamentId].currentBlindLevel % Sys.Tournaments[tournamentId].breakFrequency == 0 &&
          Sys.Tournaments[tournamentId].breakLevelTimerZero &&
          Sys.Tournaments[tournamentId].lastBreakOnLevel < Sys.Tournaments[tournamentId].currentBlindLevel
        )
      ) {
        clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(room.id)
          .emit("TableBalanceNotice", {
            roomId: room.id,
            isVisible: false,
            message: "Waiting for table balancing.",
          });
        console.log("<===============================>");
        console.log("<=> [ Tournament Table Finished Revival Room Start ] <=>", room.startGameCalled, room?.game?.id);
        console.log("<===============================>");
        room.StartGame();
      } else {
        if (
          Sys.Tournaments[tournamentId].currentBlindLevel % Sys.Tournaments[tournamentId].breakFrequency == 0 &&
          Sys.Tournaments[tournamentId].breakLevelTimerZero &&
          Sys.Tournaments[tournamentId].lastBreakOnLevel < Sys.Tournaments[tournamentId].currentBlindLevel
        ) {
          room.roomStatusCheckOnBreak = true;
        }
        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
          .to(room.id)
          .emit("TableBalanceNotice", {
            roomId: room.id,
            isVisible: false,
            message: "Waiting for table balancing.",
          });
        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
          .to(room.id)
          .emit(
            "OnTournamentTableBreakMessage",
            {
              roomId: room.id,
              message: "Please wait for break time other rooms game is still running",
            });
      }

    } catch (error) {
      console.log(`Error while reviving ${room?.id}`, error, JSON.stringify(room, null, 2));
      console.error(`Error while reviving ${room?.id}`, error);
    }
  }
};
