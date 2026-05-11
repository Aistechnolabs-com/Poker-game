const Sys = require('../../../../Boot/Sys');
let moment = require('moment');

module.exports = {

  test: async function (socket, data) {
    try {
      return {
        status: 'success',
        message: "Player Room Joind successfuly.",
        result: {
          roomId: 'done'
        }
      };
    } catch (e) {
      console.log("Erro", e);
    }

  },

  tip: async function (socket, data) {
    /* try {

      let player = await Sys.Game.CashGame.PLO5.Services.PlayerServices.getByData({ _id :socket.playerId })
      if (player) {
          var chips = player.chips - parseFloat(data.chips);
          let update = await Sys.Game.CashGame.PLO5.Services.PlayerServices.update(socket.playerId, {chips: chips} );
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
          //await Sys.Game.CashGame.PLO5.Services.ChipsServices.createTransaction(transactionData);
          data.playerId = socket.playerId;
          // load('Server/WsFacade').io.in(request.body.roomId).emit('PokerTip', request.body);
        // channel.socket.io.to(data.roomId).emit('Tip', data)
        await Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(data.roomId).emit('Tip', data)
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
        status: 'success',
        result: null,
        message: 'We have sent Buy Chips Request Email'
      }
    } catch (e) {
      console.log('Error: ', e);
    }

  },

  chat: async function (socket, data) {
    try {

      const { roomId, message, playerId, isEmoji } = data;
      if (!roomId || !message || !playerId) {
        return {
          status: 'fail',
          result: null,
          message: 'Data not found',
          statusCode: 401
        }
      }

      let player = await Sys.Game.CashGame.PLO5.Services.PlayerServices.getById(data.id);
      if (!player) {
        return {
          status: 'fail',
          result: null,
          message: 'No Such Player Found.',
          statusCode: 401
        }
      }

      const chat = await Sys.Helper.Poker.chatWithRoom({
        roomId,
        message,
        playerId,
        playerName: player.username,
        isEmoji: isEmoji || false,
        profilePic: player.profilePic,
        nameSpace: Sys.Config.Namespace.CashPLO5
      });

      if (!chat) {
        return {
          status: 'fail',
          result: null,
          message: 'Message broadcast failed.',
          statusCode: 500
        }
      }

      return {
        status: 'success',
        result: null,
        message: 'Message broadcast successfuly'
      };
    } catch (e) {
      console.log("Error while sending chat: ", e);
      return {
        status: 'fail',
        result: null,
        message: 'Something went wrong.'
      };
    }
  },


  chatList: async function (socket, data) {
    try {
      if (!data.roomId) {
        return {
          status: 'fail',
          result: null,
          message: 'Data not found'
        };
      }
      const page = data.page || 1;
      const limit = page * 50;
      const skip = data.skip || 0;
      const chatList = await Sys.Helper.Poker.getChatMessage(data.roomId, skip, limit);
      return {
        status: 'success',
        result: chatList,
        message: 'Chat list found.'
      };
    } catch (e) {
      console.log("Error while sending chat: ", e);
      return {
        status: 'fail',
        result: null,
        message: 'Something went wrong.'
      };
    }
  },

  gift: async function (socket, data) {
    try {
      Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(data.roomId).emit('PlayerGift', data)
      return {
        status: 'success',
        result: null,
        message: 'Gift broadcast successfuly'
      };
    } catch (e) {
      console.log("Error: ", e);
    }

  },

  inviteFriend: async function (socket, data) {
    try {
      let player = await Sys.Game.CashGame.PLO5.Services.PlayerServices.getById(data.friendId);
      if (!player) {
        return {
          status: 'fail',
          result: null,
          message: 'No Such Player Found.',
          statusCode: 401
        }
      }
      var gamePlayer = {
        game: 1,
        player: player.id,
        status: 'not playing',
        room: data.roomId,
        createdAt: new Date(),
        updatedAt: new Date(),
        id: 0
      };
      let sender = await Sys.Game.CashGame.PLO5.Services.PlayerServices.getById(data.playerId);
      if (!sender) {
        return {
          status: 'fail',
          result: null,
          message: 'No Such Player Found.',
          statusCode: 401
        }
      }
      gamePlayer.sender = sender;
      let room = await Sys.Game.CashGame.PLO5.Services.RoomServices.get(gamePlayer.room);
      if (!room) {
        return {
          status: 'fail',
          result: null,
          message: 'No Such Room Found.',
          statusCode: 401
        }
      }
      gamePlayer.blindAmount = room.smallBlind
      gamePlayer.minBuyinAmount = room.minBuyIn
      gamePlayer.maxBuyinAmount = room.maxBuyIn

      await Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(data.roomId).emit('InviteFriend', gamePlayer)
      return {
        status: 'success',
        result: 'ok',
        message: 'Invite reques sent successfully.'
      }
    } catch (e) {
      console.log("Error: ", e);
    }

  },

  playerAction: async function (socket, data) {
    try {
      const action = await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.playerAction(data);
      return {
        status: "success",
        result: null,
        data: action,
        message: "Player action successful.",
      };
    } catch (e) {
      console.error("Error in PlayerController playerAction module: ", e);
      return {
        status: "fail",
        result: null,
        message: "Something went wrong.",
      };
    }
  },

  playerDetails: async function (socket, data) {
    try {
      const player = await Sys.Game.CashGame.PLO5.Services.PlayerServices.getById(data.id);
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

  // remove player fro rooms if player is ideal for more than 5 minutes
  removePlayerFromRooms: async function () {
    try {
      console.log("PLO5 remove player calles")

      let rooms = Sys.Rooms;

      let allRooms = await Sys.Game.CashGame.PLO5.Services.RoomServices.getAllRoom({});

      if (allRooms.length > 0) {
        for (let r = 0; r < allRooms.length; r++) {
          let tId = allRooms[r]._id;
          var room = rooms[tId];
          if (room) {
            //console.log("working rooms ---->", room);
            var players = room.players;
            console.log("player", players.length)
            if (players.length > 0) {
              for (let p = 0; p < players.length; p++) {
                var playerTimeout = room.players[p].idealTime;

                if (playerTimeout != null) {

                  let idealAt = moment(playerTimeout);
                  //let removeAt =  moment(playerTimeout).add('8','minutes')
                  let removeAt = moment(playerTimeout).add('8', 'minutes')
                  if (removeAt < moment()) {
                    console.log("date comes");
                    room.players[p].status = "Left";
                    room.players[p].sitOutNextHand = false;
                    room.players[p].sitOutNextBigBlind = false;
                    room.players[p].defaultActionCount = 0;
                    room.players[p].oldPlayerLeftTime = new Date();
                    room.players[p].idealTime = null;
                    await Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('PlayerLeft', { 'playerId': room.players[p].id, roomId: room.id });
                    console.log("ideal player status", room.players[p].isAllinPlayersChipsAssigned)
                    let dataPlayer = await Sys.Game.CashGame.PLO5.Services.PlayerServices.getById(room.players[p].id);

                    if (dataPlayer && room.players[p].isAllinPlayersChipsAssigned == false) {
                      console.log("Chips", dataPlayer.chips, room.players[p].chips);
                      let chips = parseFloat(dataPlayer.chips) + parseFloat(room.players[p].chips) + parseFloat(room.players[p].extraChips);
                      var playerUpdate = await Sys.Game.CashGame.PLO5.Services.PlayerServices.update(room.players[p].id, { chips: chips });
                      // added by K@Y
                      let transactionData = {
                        user_id: room.players[p].id,
                        username: room.players[p].playerName,
                        // gameId						:
                        chips: parseFloat(room.players[p].chips),
                        previousBalance: parseFloat(dataPlayer.chips),
                        afterBalance: chips,
                        category: 'credit',
                        type: 'remove',
                        remark: 'Remove player from rooms if player is ideal for more than 5 minutes'
                      }
                      //await Sys.Game.CashGame.PLO5.Services.ChipsServices.createTransaction(transactionData);
                      room.players[p].isAllinPlayersChipsAssigned = true;
                      room.players[p].extraChips = 0;

                      var transGameId = "";
                      var transGameNum = "";
                      if (room.game != null) {
                        var transGameId = room.game.id;
                        var transGameNum = room.game.gameNumber;
                      }

                      let transactionLeftData = {
                        user_id: room.players[p].id,
                        username: room.players[p].playerName,
                        gameId: transGameId,
                        gameNumber: transGameNum,
                        tableId: room.id,
                        tableName: room.name,
                        chips: parseFloat(room.players[p].chips),
                        previousBalance: parseFloat(dataPlayer.chips),
                        afterBalance: parseFloat(chips),
                        category: 'debit',
                        type: 'entry',
                        remark: 'Left',
                        isTournament: 'No',
                        isGamePot: 'no'
                      }
                      let traNumber = + new Date()

                      let sessionData = {
                        sessionId: room.players[p].sessionId,
                        uniqId: room.players[p].uniqId,
                        user_id: room.players[p].id,
                        username: room.players[p].playerName,
                        chips: room.players[p].chips,
                        previousBalance: parseFloat(dataPlayer.chips),
                        afterBalance: parseFloat(chips),
                        type: "leftChips",
                        remark: "game left",
                        transactionNumber: 'DEP-' + traNumber,
                        category: "credit"
                      }

                      await Sys.Game.CashGame.PLO5.Services.ChipsServices.insertData(sessionData);
                      if (room) {
                        console.log("rooommm1111111111111111111111111111111111111111111116")

                        let startSessionData = await Sys.Game.CashGame.PLO5.Services.ChipsServices.getDatalog({ sessionId: room.players[p].sessionId, category: "debit" })
                        let SessionCount = await Sys.Game.CashGame.PLO5.Services.ChipsServices.countData({ sessionId: room.players[p].sessionId, type: { '$in': ['winner', 'lose'] } })
                        let profit = parseFloat(room.players[p].chips) - parseFloat(startSessionData.chips)
                        console.log(profit);
                        let lastChips = parseFloat(room.players[p].chips)
                        let clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult({ club_id: room.id })
                        let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex((e => e.table_id == room.id))
                        let playerDetailsIndex = clubResultGetData.clubHandsDetails[tableDetailsIndex].players.findIndex(e => e.playerId === room.players[p].id)
                        clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit = parseFloat(clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit) + parseFloat(profit)
                        clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].lastChips = parseFloat(lastChips)
                        clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]['hand'] = clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]['hand'] + SessionCount
                        console.log("clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit", clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit)
                        let clubResultResponse = await Sys.Game.Common.Services.clubService.updateClubDataResult({ club_id: room.id }, { clubHandsDetails: clubResultGetData['clubHandsDetails'] })
                        console.log("clubResultResponse", clubResultResponse)
                      }
                      console.log("PLO5 5 minutes left player transactionLeftData: ", transactionLeftData);
                      await Sys.Game.CashGame.PLO5.Services.PlayerAllTransectionService.createTransaction(transactionLeftData);
                    }
                    let playerUpdated = await Sys.Game.CashGame.PLO5.Services.RoomServices.update(room)
                    console.log("player updated in ideal player remove", playerUpdated);
                  } else {
                    console.log("waiting");
                  }
                } else {
                  console.log("ideal time else", playerTimeout, room.players[p].id, room.players[p].playerName);
                }
              }
            } else {
              console.log("player not found");
            }

            // remove singlr player
            let totalPlayingPlayers = 0;
            let removePlayerIndex;
            for (i = 0; i < room.players.length; i++) {
              if (room.players[i].status != 'Ideal' && room.players[i].status != 'Left') {
                removePlayerIndex = i;
                totalPlayingPlayers++;
              }
            }

            console.log("remove player index", removePlayerIndex, totalPlayingPlayers)
            if (room.status != 'Running' && totalPlayingPlayers == 1) {
              let subscribePlayerTIme = room.players[removePlayerIndex].subscribeTime;
              if (subscribePlayerTIme != null) {

                let idealAt = moment(room.players[removePlayerIndex].subscribeTime);
                console.log("single player eideal at", idealAt)
                let removeAt = moment(room.players[removePlayerIndex].subscribeTime).add('30', 'minutes')
                console.log("single player remove at", removeAt);
                if (removeAt < moment()) {
                  console.log("single player date comes");
                  room.players[removePlayerIndex].status = "Left";
                  room.players[removePlayerIndex].subscribeTime = null;
                  room.players[removePlayerIndex].sitOutNextHand = false;
                  room.players[removePlayerIndex].sitOutNextBigBlind = false;
                  room.players[removePlayerIndex].defaultActionCount = 0;
                  room.players[removePlayerIndex].oldPlayerLeftTime = new Date();
                  await Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('PlayerLeft', { 'playerId': room.players[removePlayerIndex].id, roomId: room.id });
                  let dataPlayer = await Sys.Game.CashGame.PLO5.Services.PlayerServices.getById(room.players[removePlayerIndex].id);
                  console.log("single player status", room.players[removePlayerIndex].isAllinPlayersChipsAssigned)
                  if (dataPlayer && room.players[removePlayerIndex].isAllinPlayersChipsAssigned == false) {
                    console.log("Chips", dataPlayer.chips, room.players[removePlayerIndex].chips, room.players[removePlayerIndex].extraChips);
                    let chips = parseFloat(dataPlayer.chips) + parseFloat(room.players[removePlayerIndex].chips) + parseFloat(room.players[removePlayerIndex].extraChips);
                    var playerUpdate = await Sys.Game.CashGame.PLO5.Services.PlayerServices.update(room.players[removePlayerIndex].id, { chips: chips });

                    // added by K@Y
                    let transactionData = {
                      user_id: room.players[removePlayerIndex].id,
                      username: room.players[removePlayerIndex].playerName,
                      // gameId						:
                      chips: parseFloat(room.players[removePlayerIndex].chips) + parseFloat(room.players[removePlayerIndex].extraChips),
                      previousBalance: parseFloat(dataPlayer.chips),
                      afterBalance: chips,
                      category: 'debit',
                      type: 'remove',
                      remark: 'Remove player from rooms if player is ideal for more than 5 minutes'
                    }
                    //await Sys.Game.CashGame.PLO5.Services.ChipsServices.createTransaction(transactionData);
                    room.players[removePlayerIndex].isAllinPlayersChipsAssigned = true;

                    var transGameId = "";
                    var transGameNum = "";
                    if (room.game != null) {
                      var transGameId = room.game.id;
                      var transGameNum = room.game.gameNumber;
                    }

                    let transactionDataLeft = {
                      user_id: room.players[removePlayerIndex].id,
                      username: room.players[removePlayerIndex].playerName,
                      gameId: transGameId,
                      gameNumber: transGameNum,
                      tableId: room.id,
                      tableName: room.name,
                      chips: (parseFloat(room.players[removePlayerIndex].chips) + parseFloat(room.players[removePlayerIndex].extraChips)),
                      previousBalance: parseFloat(dataPlayer.chips),
                      afterBalance: parseFloat(chips),
                      category: 'credit',
                      type: 'entry',
                      remark: 'Left',
                      isTournament: 'No',
                      isGamePot: 'no'
                    }
                    let traNumber = + new Date()
                    let sessionData = {
                      sessionId: room.players[removePlayerIndex].sessionId,
                      uniqId: room.players[removePlayerIndex].uniqId,
                      user_id: room.players[removePlayerIndex].id,
                      username: room.players[removePlayerIndex].playerName,
                      chips: room.players[removePlayerIndex].chips,
                      previousBalance: parseFloat(dataPlayer.chips),
                      afterBalance: parseFloat(chips),
                      type: "leftChips",
                      remark: "game left",
                      transactionNumber: 'DEP-' + traNumber,
                      category: "credit"
                    }
                    await Sys.Game.CashGame.PLO5.Services.ChipsServices.insertData(sessionData);
                    if (room) {

                      console.log("rooommm1111111111111111111111111111111111111111111117")

                      let startSessionData = await Sys.Game.CashGame.PLO5.Services.ChipsServices.getDatalog({ sessionId: room.players[removePlayerIndex].sessionId, category: "debit" })
                      let SessionCount = await Sys.Game.CashGame.PLO5.Services.ChipsServices.countData({ sessionId: room.players[removePlayerIndex].sessionId, type: { '$in': ['winner', 'lose'] } })
                      let profit = parseFloat(room.players[removePlayerIndex].chips) - parseFloat(startSessionData.chips)
                      console.log(profit);
                      let lastChips = parseFloat(room.players[removePlayerIndex].chips)
                      let clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult({ club_id: room.id })
                      let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex((e => e.table_id == room.id))
                      let playerDetailsIndex = clubResultGetData.clubHandsDetails[tableDetailsIndex].players.findIndex(e => e.playerId === room.players[removePlayerIndex].id)
                      clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit = parseFloat(clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit) + parseFloat(profit)
                      clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].lastChips = parseFloat(lastChips)
                      clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]['hand'] = clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]['hand'] + SessionCount
                      console.log("clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit", clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit)
                      let clubResultResponse = await Sys.Game.Common.Services.clubService.updateClubDataResult({ club_id: room.id }, { clubHandsDetails: clubResultGetData['clubHandsDetails'] })
                      console.log("clubResultResponse", clubResultResponse)
                    }
                    console.log("PLO5 idel Player left for game: ", transactionDataLeft);

                    room.players[removePlayerIndex].extraChips = 0;
                    console.log("extra chips test", room.players[removePlayerIndex].extraChips);

                    await Sys.Game.CashGame.PLO5.Services.PlayerAllTransectionService.createTransaction(transactionDataLeft);
                  }

                  let playerUpdated = await Sys.Game.CashGame.PLO5.Services.RoomServices.update(room)
                  console.log("player updated in sinble player remove ", playerUpdated)
                } else {
                  console.log("waiting for removing single player");
                }
              } else {
                console.log("single player time else", room.players[removePlayerIndex].subscribeTime, room.players[removePlayerIndex].id, room.players[removePlayerIndex].playerName);
              }
            }
          }
        }
      }
    } catch (error) {
      console.log("Error when ideal player auto remove error: ", error);
    }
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
      const dataPlayer = await Sys.Game.CashGame.PLO5.Services.PlayerServices.getById(removedPlayerID);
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
          const chips = +(playerChips + playerExtraChips).toFixed(4);

          const response = await Sys.Helper.Poker.Transaction({
            from: removedPlayerID,
            chips,
            fromRole: "player",
            action: "Add",
            toRole: "table",
            extraChips: playerExtraChips,
          });

          if (response.status !== "success") throw response;

          await Sys.Game.CashGame.PLO5.Services.RoomServices.update(room);

          const traNumber = Date.now();
          const sessionData = {
            sessionId,
            uniqId,
            user_id: removedPlayerID,
            username: playerName,
            chips: playerChips,
            previousBalance: dataPlayer.chips,
            afterBalance: response.fromDetailsChips,
            type: "leftChips",
            remark: "game left",
            category: "credit",
            transactionNumber: `DEP-${traNumber}`,
          };
          await Sys.Game.CashGame.PLO5.Services.ChipsServices.insertData(sessionData);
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
            gameType: tableType === "texas" ? "TEXAS" : "PLO5",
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
  assignCashToPlayers: async function (room, removedPlayerID, considerflags) {
    try {
      if (
        room.getPlayerById(removedPlayerID) &&
        room.getPlayerById(removedPlayerID).isAssignCashToPlayer == true
      ) {
        console.log(
          "can not execute this call as this call is currently in progress, so terminate!"
        );
        return false;
      }
      room.getPlayerById(removedPlayerID).isAssignCashToPlayer = true;
      let dataPlayer =
        await Sys.Game.CashGame.PLO5.Services.PlayerServices.getById(
          removedPlayerID
        );
      if (dataPlayer) {
        for (let t = room.players.length - 1; t >= 0; t--) {
          if (
            removedPlayerID == room.players[t].id &&
            room.players[t].isAllinPlayersChipsAssigned == false
          ) {
            let playerExtraChips = parseFloat(
              room.getPlayerById(removedPlayerID).extraChips
            );
            let playerChips = parseFloat(
              room.getPlayerById(removedPlayerID).chips
            );
            room.getPlayerById(
              removedPlayerID
            ).isAllinPlayersChipsAssigned = true;
            room.getPlayerById(removedPlayerID).extraChips = 0;
            if (considerflags == true) {
              room.getPlayerById(removedPlayerID).sitOutNextHand = false;
              room.getPlayerById(removedPlayerID).sitOutNextBigBlind = false;
              room.getPlayerById(removedPlayerID).defaultActionCount = 0;
              room.getPlayerById(removedPlayerID).oldPlayerLeftTime =
                new Date();
              room.getPlayerById(removedPlayerID).idealTime = null;
              room.getPlayerById(removedPlayerID).subscribeTime = null;
              room.getPlayerById(
                removedPlayerID
              ).waitForBigBlindCheckbox = false;
              room.getPlayerById(
                removedPlayerID
              ).waitForBigBlindCheckboxValue = false;
              room.getPlayerById(removedPlayerID).status = "Left";
            }
            let found = room.allPlayerCurrency.findIndex(
              (player) => player.id == removedPlayerID
            );
            room.allPlayerCurrency.splice(found, 1);
            let removePlayerName =
              room.getPlayerById(removedPlayerID).playerName;
            let removePlayerSessionId =
              room.getPlayerById(removedPlayerID).sessionId;
            let removePlayerUniqId = room.getPlayerById(removedPlayerID).uniqId;
            let chips = parseFloat(playerChips) + parseFloat(playerExtraChips);
            chips = +parseFloat(chips).toFixed(4);
            //let playerUpdated = await Sys.Game.CashGame.PLO5.Services.PlayerServices.getOneByData({"_id": removedPlayerID});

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

            await Sys.Game.CashGame.PLO5.Services.RoomServices.update(room);

            let traNumber = +new Date();
            let sessionData = {
              sessionId: removePlayerSessionId,
              uniqId: removePlayerUniqId,
              user_id: removedPlayerID,
              username: removePlayerName,
              chips: parseFloat(playerChips),
              previousBalance: parseFloat(dataPlayer.chips),
              //afterBalance: parseFloat(playerUpdated.chips),
              afterBalance: parseFloat(response.fromDetailsChips),
              type: "leftChips",
              remark: "game left",
              category: "credit",
              transactionNumber: "DEP-" + traNumber,
            };
            await Sys.Game.CashGame.PLO5.Services.ChipsServices.insertData(
              sessionData
            );
            //  console.log("minutes left player transactionLeftData: ", sessionData);
            // await Sys.Game.CashGame.PLO5.Services.PlayerAllTransectionService.createTransaction(transactionLeftData);
            if (room) {
              let startSessionData =
                await Sys.Game.CashGame.PLO5.Services.ChipsServices.getDatalog(
                  { sessionId: room.players[t].sessionId, category: "debit" }
                );
              let SessionCount =
                await Sys.Game.CashGame.PLO5.Services.ChipsServices.countData({
                  sessionId: room.players[t].sessionId,
                  type: { $in: ["winner", "lose"] },
                });
              let profit =
                parseFloat(playerChips) - parseFloat(startSessionData.chips);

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
              console.log(
                "player status is not left even if chips is assigned",
                removedPlayerID
              );
              room.getPlayerById(removedPlayerID).status = "Left";
            }
          }
        }
      }
      if (room.getPlayerById(removedPlayerID)) {
        room.getPlayerById(removedPlayerID).isAssignCashToPlayer = false;
      }
      console.log("assignCashToPlayers function call complete");
      return; true;
    } catch (e) {
      console.log(
        "error when ideal and single player assignCashToPlayers automatically: ",
        e
      );
      return false;
    }
  },
}
