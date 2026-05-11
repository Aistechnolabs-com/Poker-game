const Sys = require("../../../../Boot/Sys");
let moment = require("moment");

module.exports = {
  test: async function (socket, data) {
    try {
      return {
        status: "success",
        message: "Player Room Joind successfuly.",
        result: {
          roomId: "done",
        },
      };
    } catch (e) {
      return {
        status: "error",
        message: e.message ? e.message : e,
      };
    }
  },

  tip: async function (socket, data) {
    /* try {

          let player = await Sys.Game.CashGame.Texas.Services.PlayerServices.getByData({ _id :socket.playerId })
          if (player) {
             var chips = player.chips - parseFloat(data.chips);
             let update = await Sys.Game.CashGame.Texas.Services.PlayerServices.update(socket.playerId, {chips: chips} );
             // added by K@Y
              let transactionData = {
                user_id						:	player.id,
                username					: player.username,
                // gameId						:
                chips							:	parseFloat(data.chips),
                previousBalance		:	parseFloat(player.chips),
                afterBalance      : chips,
                category					:	'debit',
                type							:	'tip',
                remark						: 'Player Has given tip'
              }
              //await Sys.Game.CashGame.Texas.Services.ChipsServices.createTransaction(transactionData);
              data.playerId = socket.playerId;
             // load('Server/WsFacade').io.in(request.body.roomId).emit('PokerTip', request.body);
            // channel.socket.io.to(data.roomId).emit('Tip', data)
            await Sys.Io.of(Sys.Config.Namespace.CashTexas).to(data.roomId).emit('Tip', data)
             return {
               status: 'success',
               result:  null,
               message: 'Tip recieved.'
             }
         }else {
           return {
             status: 'fail',
             result:  null,
             message: 'Player Not Found.'
           }
         }
        } catch (e) {
            console.log("Error: ",e);
        }*/
  },

  requestChips: async function (socket, player) {
    try {
      // var hostname = load('Iniv/Config').get('app.host');
      // let data = {
      //     to :'aistechnolabs14@gmail.com', // list of receivers
      //     // to: 'bar@blurdybloop.com, baz@blurdybloop.com', // list of receivers
      //     subject : 'Chips Request -'+channel.socket.myData.firstname +' '+ channel.socket.myData.lastname, // Subject line
      //     text : 'Hello Admin', // plain text body
      //     html : '<b> Requesting You to Add '+player.chips+' Chips to My Account.' // html body
      // };
      // load('Iniv/Mail').send(data);
      return {
        status: "success",
        result: null,
        message: "We have sent Buy Chips Request Email",
      };
    } catch (e) {
      console.error("Error on requestChips: ", e);
      return {
        status: "fail",
        result: null,
        message: "Something went wrong.",
      };
    }
  },

  chat: async function (socket, data) {
    try {

      let { roomId, message, playerId, isEmoji } = data;
      if (!roomId || !message || !playerId) {
        return {
          status: "fail",
          result: null,
          message: "Data not found",
        };
      }

      let player = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(playerId);
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "No Such Player Found.",
          statusCode: 401,
        };
      }

      let chat = await Sys.Helper.Poker.chatWithRoom({
        roomId,
        message,
        playerId,
        playerName: player.username,
        isEmoji,
        profilePic: player.profilePic,
        nameSpace: Sys.Config.Namespace.CashTexas
      });

      if (!chat) {
        return {
          status: "fail",
          result: null,
          message: "Chat not send.",
          statusCode: 401,
        };
      }

      return {
        status: "success",
        result: null,
        message: "Message broadcast successfuly",
      };
    } catch (e) {
      console.error("Error in PlayerController chat module : ", e);
      return {
        status: "fail",
        result: null,
        message: "Something went wrong.",
      };
    }
  },

  chatList: async function (socket, data) {
    try {
      if (!data.roomId) {
        return {
          status: "fail",
          result: null,
          message: "Data not found",
        };
      }
      const page = data.page || 1;
      const limit = page * 50;
      const skip = data.skip || 0;
      const chatList = await Sys.Helper.Poker.getChatMessage(
        data.roomId,
        skip,
        limit
      );
      return {
        status: "success",
        result: chatList,
        message: "Chat list found.",
      };
    } catch (e) {
      console.error("Error while sending chat: ", e);
      return {
        status: "fail",
        result: null,
        message: "Something went wrong.",
      };
    }
  },

  gift: async function (socket, data) {
    try {
      Sys.Io.of(Sys.Config.Namespace.CashTexas)
        .to(data.roomId)
        .emit("PlayerGift", data);
      return {
        status: "success",
        result: null,
        message: "Gift broadcast successfuly",
      };
    } catch (e) {
      console.error("Error in PlayerController gift module: ", e);
      return {
        status: "fail",
        result: null,
        message: "Something went wrong.",
      };
    }
  },

  inviteFriend: async function (socket, data) {
    try {
      let player =
        await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(
          data.friendId
        );
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "No Such Player Found.",
          statusCode: 401,
        };
      }
      let gamePlayer = {
        game: 1,
        player: player.id,
        status: "not playing",
        room: data.roomId,
        createdAt: new Date(),
        updatedAt: new Date(),
        id: 0,
      };
      let sender =
        await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(
          data.playerId
        );
      if (!sender) {
        return {
          status: "fail",
          result: null,
          message: "No Such Player Found.",
          statusCode: 401,
        };
      }
      gamePlayer.sender = sender;
      let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(
        gamePlayer.room
      );
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "No Such Room Found.",
          statusCode: 401,
        };
      }
      gamePlayer.blindAmount = room.smallBlind;
      gamePlayer.minBuyinAmount = room.minBuyIn;
      gamePlayer.maxBuyinAmount = room.maxBuyIn;

      await Sys.Io.of(Sys.Config.Namespace.CashTexas)
        .to(data.roomId)
        .emit("InviteFriend", gamePlayer);
      return {
        status: "success",
        result: "ok",
        message: "Invite reques sent successfully.",
      };
    } catch (e) {
      console.error("Error in PlayerController inviteFriend module: ", e);
      return {
        status: "fail",
        result: null,
        message: "Something went wrong.",
      };
    }
  },

  playerAction: async function (socket, data) {
    try {
      const action =
        await Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction(
          data
        );
      return {
        status: "success",
        result: null,
        data: action,
        message: "Player action successful.",
      };
    } catch (e) {
      console.log("Error in PlayerController playerAction module: ", e);
      return {
        status: "fail",
        result: null,
        message: "Something went wrong.",
      };
    }
  },

  playerDetails: async function (socket, data) {
    try {
      let player =
        await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(data.id);
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "No Such Player Found.",
          statusCode: 401,
        };
      }
      return {
        status: "success",
        result: data,
        message: "Successfully get player detail",
      };
    } catch (e) {
      console.error("Error in PlayerController playerDetails module: ", e);
      return {
        status: "fail",
        result: null,
        message: "No Such Player Found.",
        statusCode: 401,
      };
    }
  },

  assignCashToPlayers: async function (room, removedPlayerID, considerflags) {
    try {
      const player = room.getPlayerById(removedPlayerID);
      if (
        player &&
        player.isAssignCashToPlayer == true
      ) {
        console.log(
          "can not execute this call as this call is currently in progress, so terminate!"
        );
        return false;
      }
      player.isAssignCashToPlayer = true;
      let dataPlayer = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(removedPlayerID);
      if (dataPlayer) {
        for (let t = room.players.length - 1; t >= 0; t--) {
          if (removedPlayerID == room.players[t].id && room.players[t].isAllinPlayersChipsAssigned == false) {
            let playerExtraChips = parseFloat(player.extraChips);
            let playerChips = parseFloat(player.chips);
            player.isAllinPlayersChipsAssigned = true;
            player.extraChips = 0;
            if (considerflags == true) {
              player.sitOutNextHand = false;
              player.sitOutNextBigBlind = false;
              player.defaultActionCount = 0;
              player.oldPlayerLeftTime = new Date();
              player.idealTime = null;
              player.subscribeTime = null;
              player.waitForBigBlindCheckbox = false;
              player.waitForBigBlindCheckboxValue = false;
              player.status = "Left";
            }
            let found = room.allPlayerCurrency.findIndex(
              (player) => player.id == removedPlayerID
            );
            room.allPlayerCurrency.splice(found, 1);
            let removePlayerName = player.playerName;
            let removePlayerSessionId = player.sessionId;
            let removePlayerUniqId = player.uniqId;
            let chips = parseFloat(playerChips) + parseFloat(playerExtraChips);
            chips = +parseFloat(chips).toFixed(4);
            let response = await Sys.Helper.Poker.Transaction({
              from: removedPlayerID,
              chips: chips,
              fromRole: "player",
              action: "Add",
              toRole: "table",
              extraChips: playerExtraChips,
            });
            // console.log(response);
            if (response.status != "success") {
              throw response;
            }
            chips = response.fromDetailsChips;

            await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);

            let traNumber = +new Date();
            let sessionData = {
              sessionId: removePlayerSessionId,
              uniqId: removePlayerUniqId,
              user_id: removedPlayerID,
              username: removePlayerName,
              chips: parseFloat(playerChips) + parseFloat(playerExtraChips),
              previousBalance: parseFloat(chips) - (parseFloat(playerChips) + parseFloat(playerExtraChips)),
              afterBalance: parseFloat(chips),
              type: "leftChips",
              remark: "game left",
              category: "credit",
              transactionNumber: "DEP-" + traNumber,
            };
            await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(
              sessionData
            );
            //  console.log("minutes left player transactionLeftData: ", sessionData);
            // await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionLeftData);
            if (room) {
              let startSessionData =
                await Sys.Game.CashGame.Texas.Services.ChipsServices.getDatalog(
                  { sessionId: room.players[t].sessionId, category: "debit" }
                );
              let SessionCount =
                await Sys.Game.CashGame.Texas.Services.ChipsServices.countData({
                  sessionId: room.players[t].sessionId,
                  type: { $in: ["winner", "lose"] },
                });
              let profit = parseFloat(playerChips) - parseFloat(startSessionData.chips);

              let lastChips = parseFloat(playerChips);
              let clubResultGetData =
                await Sys.Game.Common.Services.clubService.getClubSingleDataResult(
                  { club_id: room.id }
                );
              let tableDetailsIndex =
                clubResultGetData.clubHandsDetails.findIndex(
                  (e) => e.table_id == room.id
                );
              let playerDetailsIndex = clubResultGetData.clubHandsDetails[
                tableDetailsIndex
              ].players.findIndex((e) => e.playerId === room.players[t].id);

              clubResultGetData.clubHandsDetails[tableDetailsIndex].players[
                playerDetailsIndex
              ].profit =
                parseFloat(
                  clubResultGetData.clubHandsDetails[tableDetailsIndex].players[
                    playerDetailsIndex
                  ].profit
                ) + parseFloat(profit);

              clubResultGetData.clubHandsDetails[tableDetailsIndex].players[
                playerDetailsIndex
              ].lastChips = parseFloat(lastChips);

              clubResultGetData.clubHandsDetails[tableDetailsIndex].players[
                playerDetailsIndex
              ]["hand"] =
                clubResultGetData.clubHandsDetails[tableDetailsIndex].players[
                playerDetailsIndex
                ]["hand"] + SessionCount;
              await Sys.Game.Common.Services.clubService.updateClubDataResult(
                { club_id: room.id },
                { clubHandsDetails: clubResultGetData["clubHandsDetails"] }
              );
            }
            break;
          } else {
            if (
              removedPlayerID == room.players[t].id &&
              room.players[t].isAllinPlayersChipsAssigned == true &&
              room.players[t].status == "Ideal"
            ) {
              console.log("player status is not left even if chips is assigned", removedPlayerID);
              player.status = "Left";
            }
          }
        }
      }
      if (player) {
        player.isAssignCashToPlayer = false;
      }
      console.log("assignCashToPlayers function call complete");
      Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(removedPlayerID);
      return true;
    } catch (e) {
      console.log(
        "error when ideal and single player assignCashToPlayers automatically: ",
        e
      );
      return false;
    }
  },

  /**
   * Remove player from room (Cash Game). If Room is not running and single player in room
  */
  removePlayerFromRooms: async function () {
    try {
      console.log("removePlayerFromRooms player calles")
      const rooms = Sys.Rooms;
      const allRooms = await Sys.Game.CashGame.Texas.Services.RoomServices.getByData({
        isTournamentTable: false,
        isDelete: false,
      });
      if (allRooms.length > 0) {
        for (let roomData of allRooms) {
          const room = rooms[roomData._id];
          if (!room) {
            continue;
          }
          const { players } = room;
          if (players.length > 0) {
            for (let player of players) {
              let playerTimeout = player.idealTime;
              if (playerTimeout != null && player.status == "Ideal" && player.chips <= 0) {
                let removeAt = moment(playerTimeout).add("1", "minutes");
                let removedPlayerID = player.id;
                if (removeAt < moment()) {
                  await Sys.Game.CashGame.Texas.Controllers.PlayerController.handlePlayerLeft(room, removedPlayerID, player.chips <= 0);
                  await module.exports.assignCashToPlayers(
                    room,
                    removedPlayerID,
                    true
                  );
                  let dataPlayer = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(player.id);
                  if (
                    dataPlayer && player.isAllinPlayersChipsAssigned == false
                  ) {
                    let chips = parseFloat(dataPlayer.chips) + parseFloat(player.chips) + parseFloat(player.extraChips);

                    const totalChips = parseFloat(player.chips) + parseFloat(player.extraChips);

                    await Sys.Game.CashGame.Texas.Services.PlayerServices.update(
                      player.id,
                      { chips: chips }
                    );

                    player.isAllinPlayersChipsAssigned = true;
                    player.extraChips = 0;

                    let transGameId = "";
                    let transGameNum = "";
                    if (room.game != null) {
                      transGameId = room.game.id;
                      transGameNum = room.game.gameNumber;
                    }

                    let transactionLeftData = {
                      user_id: player.id,
                      username: player.playerName,
                      gameId: transGameId,
                      gameNumber: transGameNum,
                      tableId: room.id,
                      tableName: room.name,
                      chips: parseFloat(totalChips),
                      previousBalance: parseFloat(chips - totalChips),
                      afterBalance: parseFloat(chips),
                      category: "debit",
                      type: "entry",
                      remark: "Left",
                      isTournament: "No",
                      isGamePot: "no",
                    };
                    let traNumber = +new Date();
                    let sessionData = {
                      sessionId: player.sessionId,
                      uniqId: player.uniqId,
                      user_id: player.id,
                      username: player.playerName,
                      chips: parseFloat(totalChips),
                      previousBalance: parseFloat(chips - totalChips),
                      afterBalance: parseFloat(chips),
                      type: "leftChips",
                      remark: "game left",
                      category: "credit",
                      transactionNumber: "DEP-" + traNumber,
                    };
                    await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(
                      sessionData
                    );
                    if (room) {
                      const [startSessionData, sessionCount] = await Promise.all([
                        Sys.Game.CashGame.Texas.Services.ChipsServices.getDatalog({
                          sessionId: player.sessionId,
                          category: "debit",
                        }),
                        Sys.Game.CashGame.Texas.Services.ChipsServices.countData({
                          sessionId: player.sessionId,
                          type: { $in: ["winner", "lose"] },
                        }),
                      ]);
                      if (!startSessionData) {
                        console.error(`Start session data not found for player sessionId: ${player.sessionId}`);
                        return;
                      }

                      const profit = parseFloat(chips) - parseFloat(startSessionData.chips);
                      const lastChips = parseFloat(player.chips);

                      let clubResultGetData =
                        await Sys.Game.Common.Services.clubService.getClubSingleDataResult(
                          { club_id: room.id }
                        );
                      if (!clubResultGetData) {
                        console.error(`Club data not found for club_id: ${room.id}`);
                        return;
                      }
                      const tableDetails = clubResultGetData.clubHandsDetails.find(
                        (e) => e.table_id === room.id
                      );
                      if (tableDetails) {
                        const playerDetails = tableDetails.players.find(
                          (e) => e.playerId === player.id
                        );

                        if (playerDetails) {
                          // Update player's profit and session data
                          playerDetails.profit = parseFloat(playerDetails.profit) + profit;
                          playerDetails.lastChips = lastChips;
                          playerDetails.hand += sessionCount;

                          // Save updated club data
                          await Sys.Game.Common.Services.clubService.updateClubDataResult(
                            { club_id: room.id },
                            { clubHandsDetails: clubResultGetData.clubHandsDetails }
                          );
                        } else {
                          console.warn(`Player details not found for playerId: ${player.id}`);
                        }
                      } else {
                        console.warn(`Table details not found for table_id: ${room.id}`);
                      }
                    }
                    await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(
                      transactionLeftData
                    );
                  }
                  await Sys.Game.CashGame.Texas.Services.RoomServices.update(
                    room
                  );
                  Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(room);
                }
              } else if (playerTimeout != null && player.status == "Ideal" && player.chips != 0) {
                let backInAt = moment(playerTimeout).add("10", "minutes");
                let removedPlayerID = player.id;
                if (backInAt < moment()) {
                  await Sys.Game.CashGame.Texas.Controllers.PlayerController.handlePlayerLeft(room, removedPlayerID, false);
                  let dataPlayer = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(player.id);
                  if (dataPlayer && player.isAllinPlayersChipsAssigned == false) {
                    let chips = dataPlayer.chips + parseFloat(player.chips) + parseFloat(player.extraChips);
                    const totalChips = parseFloat(player.chips) + parseFloat(player.extraChips);

                    await Sys.Game.CashGame.Texas.Services.PlayerServices.update(
                      player.id,
                      { chips: chips }
                    );
                    player.isAllinPlayersChipsAssigned = true;

                    let transGameId = "";
                    let transGameNum = "";
                    if (room.game != null) {
                      transGameId = room.game.id;
                      transGameNum = room.game.gameNumber;
                    }
                    let transactionDataLeft = {
                      user_id: player.id,
                      username: player.playerName,
                      gameId: transGameId,
                      gameNumber: transGameNum,
                      tableId: room.id,
                      tableName: room.name,
                      chips: parseFloat(totalChips),
                      previousBalance: parseFloat(chips - totalChips),
                      afterBalance: parseFloat(chips),
                      category: "credit",
                      type: "entry",
                      remark: "Left",
                      isTournament: "No",
                      isGamePot: "no",
                    };
                    // console.log("Player left for game: ", transactionDataLeft);
                    let traNumber = +new Date();
                    let sessionData = {
                      sessionId: player.sessionId,
                      uniqId: player.uniqId,
                      user_id: player.id,
                      username: player.playerName,
                      chips: parseFloat(totalChips),
                      previousBalance: parseFloat(chips - totalChips),
                      afterBalance: parseFloat(chips),
                      type: "leftChips",
                      remark: "game left",
                      category: "credit",
                      transactionNumber: "DEP-" + traNumber,
                    };
                    await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(sessionData);
                    if (room) {
                      const [startSessionData, sessionCount] = await Promise.all([
                        Sys.Game.CashGame.Texas.Services.ChipsServices.getDatalog({
                          sessionId: player.sessionId,
                          category: "debit",
                        }),
                        Sys.Game.CashGame.Texas.Services.ChipsServices.countData({
                          sessionId: player.sessionId,
                          type: { $in: ["winner", "lose"] },
                        }),
                      ]);
                      if (!startSessionData) {
                        console.error(`Start session data not found for player sessionId: ${player.sessionId}`);
                        return;
                      }

                      const profit = parseFloat(chips) - parseFloat(startSessionData.chips);
                      const lastChips = parseFloat(player.chips);

                      let clubResultGetData =
                        await Sys.Game.Common.Services.clubService.getClubSingleDataResult(
                          { club_id: room.id }
                        );
                      if (!clubResultGetData) {
                        console.error(`Club data not found for club_id: ${room.id}`);
                        return;
                      }
                      const tableDetails = clubResultGetData.clubHandsDetails.find(
                        (e) => e.table_id === room.id
                      );
                      if (tableDetails) {
                        const playerDetails = tableDetails.players.find(
                          (e) => e.playerId === player.id
                        );

                        if (playerDetails) {
                          // Update player's profit and session data
                          playerDetails.profit = parseFloat(playerDetails.profit) + profit;
                          playerDetails.lastChips = lastChips;
                          playerDetails.hand += sessionCount;

                          // Save updated club data
                          await Sys.Game.Common.Services.clubService.updateClubDataResult(
                            { club_id: room.id },
                            { clubHandsDetails: clubResultGetData.clubHandsDetails }
                          );
                        } else {
                          console.warn(`Player details not found for playerId: ${player.id}`);
                        }
                      } else {
                        console.warn(`Table details not found for table_id: ${room.id}`);
                      }
                    }
                    player.extraChips = 0;
                    await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionDataLeft);
                  }
                  await module.exports.assignCashToPlayers(room, removedPlayerID, true);
                  await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
                  Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(room);
                }
              }
            }
          }
          let totalPlayingPlayers = 0;
          let removePlayerIndex;
          let removablePlayer = null;

          for (const player of players) {
            if (player.status !== "Ideal" && player.status !== "Left") {
              removePlayerIndex = player.id;
              totalPlayingPlayers++;
              removablePlayer = player;
            }
          }
          if (room.status !== "Running" && totalPlayingPlayers === 1) {
            if (removablePlayer.id === removePlayerIndex && !removablePlayer.isBot && room.status != "Running") {
              const subscribeTime = removablePlayer.subscribeTime;
              if (subscribeTime && room.status !== "Running") {
                const removeAt = moment(subscribeTime).add(10, "minutes");
                if (removeAt < moment() && room.status != "Running") {
                  console.log("single player date comes", removablePlayer.id);
                  const removedPlayerID = removablePlayer.id;
                  const namespaceMap = {
                    omaha: Sys.Config.Namespace.CashOmaha,
                    texas: Sys.Config.Namespace.CashTexas,
                    // PLO5: Sys.Config.Namespace.CashPLO5,
                    // PLO6: Sys.Config.Namespace.CashPLO6,
                  };

                  const namespace = namespaceMap[room.tableType] || Sys.Config.Namespace.CashPLO6;
                  Sys.Io.of(namespace).to(room.id).emit("PlayerLeft", {
                    playerId: removedPlayerID,
                    roomId: room.id,
                  });

                  console.log("single player status", removedPlayerID, removablePlayer.isAllinPlayersChipsAssigned);

                  await module.exports.assignCashToPlayers(room, removedPlayerID, true);
                  Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
                  Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(room);
                }
              }
            }
          }
        }
      }
      return {
        status: "success",
        message: "done"
      }
    } catch (error) {
      console.error("Error in removePlayerFromRooms CronJob: ", error);
      return {
        status: "fail",
        message: error,
      };
    }
  },
  handlePlayerLeft: async function (room, removedPlayerID, isQueue = false) {
    const config = await Sys.Game.CashGame.Texas.Controllers.PlayerController.getTableConfig(room.tableType);
    if (!config) return false; // Exit if no matching table type is found

    // Emit "PlayerLeft" event
    Sys.Io.of(config.namespace).to(room.id).emit("PlayerLeft", {
      playerId: removedPlayerID,
      roomId: room.id,
    });

    // Handle queue logic if enabled
    if (room.queue && isQueue) {
      room = await config.controller.broadcastReservedSeat(room);
      // Broadcast waiting list if there are players waiting
      if (room.waitingList.length > 0) {
        config.controller.waitingListBroadcast(room);
      }
    }
    return true;
  },
  getTableConfig: async function (tableType) {
    const tableConfigs = {
      omaha: {
        namespace: Sys.Config.Namespace.CashOmaha,
        controller: Sys.Game.CashGame.Omaha.Controllers.RoomProcess,
      },
      texas: {
        namespace: Sys.Config.Namespace.CashTexas,
        controller: Sys.Game.CashGame.Texas.Controllers.RoomProcess,
      },
      PLO6: {
        namespace: Sys.Config.Namespace.CashPLO6,
        controller: Sys.Game.CashGame.PLO6.Controllers.RoomProcess,
      },
      PLO5: {
        namespace: Sys.Config.Namespace.CashPLO5,
        controller: Sys.Game.CashGame.PLO5.Controllers.RoomProcess,
      },
    };
    return tableConfigs[tableType];
  },
  assignCashToWaitingPlayers: async function (
    room,
    removedPlayerID,
    considerflags
  ) {
    try {
      const waitingPlayer = room.getWaitingPlayerById(removedPlayerID);
      if (!waitingPlayer || waitingPlayer.isAssignCashToPlayer) {
        console.log("Cannot execute this call as it is currently in progress, terminating assignCashToWaitingPlayers!");
        return false;
      }
      waitingPlayer.isAssignCashToPlayer = true;
      let dataPlayer = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(removedPlayerID);
      if (dataPlayer) {
        if (
          waitingPlayer.isAllinPlayersChipsAssigned == false
        ) {
          const playerExtraChips = parseFloat(waitingPlayer.extraChips);
          const playerChips = parseFloat(waitingPlayer.chips);
          waitingPlayer.isAllinPlayersChipsAssigned = true;
          waitingPlayer.extraChips = 0;

          if (considerflags) {
            waitingPlayer.sitOutNextHand = false
            waitingPlayer.sitOutNextBigBlind = false
            waitingPlayer.defaultActionCount = 0
            waitingPlayer.oldPlayerLeftTime = new Date()
            waitingPlayer.idealTime = null
            waitingPlayer.subscribeTime = null
            waitingPlayer.waitForBigBlindCheckbox = false
            waitingPlayer.waitForBigBlindCheckboxValue = false
            waitingPlayer.status = "Left"
          }

          const foundIndex = room.allPlayerCurrency.findIndex(player => player.id === removedPlayerID);
          if (foundIndex !== -1) room.allPlayerCurrency.splice(foundIndex, 1);

          const { playerName, sessionId, uniqId } = waitingPlayer;
          let chips = +(playerChips + playerExtraChips).toFixed(4);

          let response = await Sys.Helper.Poker.Transaction({
            from: removedPlayerID,
            chips: chips,
            fromRole: "player",
            action: "Add",
            toRole: "table",
            extraChips: playerExtraChips,
          });
          // console.log(response);
          if (response.status != "success") {
            throw response;
          }
          chips = response.fromDetailsChips;

          await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);

          const traNumber = Date.now();
          const sessionData = {
            sessionId,
            uniqId,
            user_id: removedPlayerID,
            username: playerName,
            chips: +(playerChips + playerExtraChips).toFixed(4),
            previousBalance: parseFloat(chips) - (playerChips + playerExtraChips).toFixed(4),
            afterBalance: parseFloat(chips),
            type: "leftChips",
            remark: "game left",
            category: "credit",
            transactionNumber: `DEP-${traNumber}`,
          };
          await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(sessionData);
          Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(room);
        } else {
          if (
            waitingPlayer.isAllinPlayersChipsAssigned == true &&
            waitingPlayer.status == "Ideal"
          ) {
            waitingPlayer.status = "Left";
          }
        }
      }
      waitingPlayer.isAssignCashToPlayer = false;
      return true;
    } catch (e) {
      console.error("error when ideal and single player assignCashToWaitingPlayers automatically: ", e);
      return false;
    }
  },

  UserClubHandHistory: async function (socket, data) {
    try {
      let query = {
        history: { $elemMatch: { playerId: data.playerId } },
        roomId: data["roomId"],
      };
      const games = await Sys.Game.Common.Services.GameServices.getByData(
        query,
        null,
        { sort: { _id: -1 } }
      );
      const result = [];
      if (games && games.length > 0) {
        for (const game of games) {
          const { winners, history, id, createdAt, tableType } = game;
          let isWinner = false;
          let amount = 0;

          const winnerEntry = winners.find(w => w.playerId === data.playerId);
          if (winnerEntry) {
            isWinner = true;
            amount = parseFloat(winnerEntry.amount).toFixed(2);
          } else {
            const historyEntry = history.reverse().find(h => h.playerId === data.playerId);
            if (historyEntry) {
              if (historyEntry.totalBetAmount !== "-") {
                amount = parseFloat(historyEntry.totalBetAmount).toFixed(2);
              } else {
                amount = parseFloat(historyEntry.betAmount).toFixed(2);
                isWinner = true;
              }
            }
          }

          result.push({
            gameId: id,
            dateTime: moment(createdAt).format("YYYY/MM/DD, h:mm a"),
            gameType: tableType === "texas" ? "TEXAS" : "OMAHA",
            amount: isWinner ? amount : `-${amount}`,
          });
        }
        return {
          status: "success",
          result: result,
          message: "Player's Game History Found",
        };
      } else {
        return {
          status: "fail",
          result: null,
          message: "No Game History Found for this player.",
          statusCode: 400,
        };
      }
    } catch (e) {
      console.error("Error UserClubHandHistory Method: ", e);

      return {
        status: "fail",
        result: null,
        message: "Something Went Wrong",
        statusCode: 400,
      };
    }
  },

  clubTablesResult: async function (socket, data) {
    try {
      const { roomId } = data;
      const clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult({ club_id: roomId });

      if (!clubResultGetData) {
        return {
          status: "failed",
          result: null,
          message: "No Rooms Found.",
          statusCode: 401,
        };
      }
      const { clubHandsDetails } = clubResultGetData;
      const tableDetailsIndex = clubHandsDetails.findIndex(
        (e) => JSON.stringify(e.table_id) === JSON.stringify(roomId)
      );

      const tableDetails = clubHandsDetails[tableDetailsIndex];
      if (!tableDetails) {
        return {
          status: "failed",
          result: null,
          message: "Table Details Not Found.",
          statusCode: 404,
        };
      }

      const { players, tableName, smallBlind, bigBlind } = tableDetails;
      players.sort((a, b) => a.profit - b.profit);
      players.forEach((element, index) => {
        element.rank = index + 1;
      });

      return {
        status: "success",
        result: {
          players,
          name: tableName,
          stake: `${smallBlind}/${bigBlind}`,
        },
        message: "Club Result Details",
        statusCode: 200,
      };
    } catch (e) {
      console.log("Error clubTablesResult: ", e);
      return {
        status: "failed",
        result: null,
        message: "Something Went Wrong",
        statusCode: 401,
      };
    }
  },
};
