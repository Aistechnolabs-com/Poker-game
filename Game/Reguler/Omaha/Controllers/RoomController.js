const Sys = require("../../../../Boot/Sys");
const moment = require("moment-timezone");

module.exports = {
  roomInfo: async function (socket, data) {
    try {
      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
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
      room.players.forEach(function (player) {
        if (player.status != "Left") {
          result.joinedPlayer.push(player.id);
        }
      });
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
      // console.log("Subscribe Room is called", data);
      let player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(data.playerId);
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player detail not found",
          statusCode: 404,
        };
      }
      let room = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.checkRoomSeatAvilability(socket, data);
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Data not found",
          statusCode: 404,
        };
      }
      socket.join(room.id); // Subscribe Room.

      let result = {};
      let gameNumber = "";
      if (room.game && room.status == "Running") {
        let sidePot = room.game.gamePot;
        // console.log("sidepot and gamepot updates", sidePot);

        result.history = room.game.history;
        result.currentRound = room.game.roundName;
        result.cards = room.game.board;
        result.potAmount = room.game.pot;
        result.PlayerSidePot = {
          sidePot: sidePot,
          mainPot: room.game.gameMainPot,
        };
        result.totalTablePotAmount = room.game.gameMainPot;
        if ((sidePot != undefined || sidePot != null) && sidePot.length > 0) {
          // console.log("inside sidepot", sidePot);
          result.totalTablePotAmount = +parseFloat(
            sidePot.reduce(
              (partial_sum, a) =>
                parseFloat(partial_sum) + parseFloat(a.sidePotAmount),
              0
            ) + room.game.gameMainPot
          ).toFixed(4);
        }
        // console.log("result.totalTablePotAmount", result.totalTablePotAmount);

        if (room.game.roundName == "Preflop") {
          result.totalTablePotAmount = room.game.bets.reduce(
            (partial_sum, a) => parseFloat(partial_sum) + parseFloat(a),
            0
          );
        }
        gameNumber = room.game.gameNumber;
      } else {
        result.history = [];
        result.currentRound = "";
        result.cards = [];
        result.potAmount = 0;
        result.PlayerSidePot = { sidepot: [], mainPot: 0 };
        result.totalTablePotAmount = 0;
      }
      socket.myData = {};

      room = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.broadcastPlayerInfo(room);
      if (room.game) {
        let playersCards = [];
        for (let plr of room.players) {
          if (plr.status == "Playing" && !plr.folded) {
            playersCards.push({
              playerId: plr.id,
              cards: ["BC", "BC", "BC", "BC"],
            });
          }
        }
        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
          .to([socket.id])
          .emit("OnSubscibePlayersCards", {
            playersCards: playersCards,
            roomId: room.id,
          });

        // Send Player Cards in his Socket.
        for (let roomPlr of room.players) {
          // console.log("#################### cards:-", roomPlr.cards);
          if (
            roomPlr.id == data.playerId &&
            roomPlr.status == "Playing" &&
            roomPlr.cards.length == 4 &&
            roomPlr.folded == false
          ) {
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
              .to([socket.id])
              .emit("OnPlayerCards", {
                playerId: roomPlr.id,
                cards: roomPlr.cards,
                roomId: room.id,
              });
            Sys.Helper.Poker.getHandRanking(roomPlr.cards, room.game.board, room.id).then((result) => {
              try {
                Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to([socket.id]).emit('PokerPlayerHandRanking', result);
              } catch (error) {
                console.error(`Error while sending hand rank of broadcast: ${error}`);
              }
            }).catch((error) => {
              console.error(`Error while getting hand rank of player: ${error}`);
            });
          }
        }
      }

      let minBuyIn = 0;
      let maxBuyIn = 0;
      if (room.limit == "limit") {
        // Limit Game
        minBuyIn = parseFloat(parseFloat(room.bigBlind) * 10); // minimun Buy in Amount
        maxBuyIn = 0; // No Limit in Max Buyin Game.
      } else if (room.limit == "no_limit") {
        // No Limit
        minBuyIn = parseFloat(parseFloat(room.smallBlind) * 40);
        maxBuyIn = parseFloat(parseFloat(room.bigBlind) * 200);
      } else {
        // Pot Limit
        minBuyIn = parseFloat(parseFloat(room.smallBlind) * 40);
        maxBuyIn = parseFloat(parseFloat(room.bigBlind) * 200);
      }

      let tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(room.tournament);
      if (!tournament) {
        return {
          status: "fail",
          result: null,
          message: "Tournament detail not found!",
          statusCode: 404,
        };
      }
      if (["Finished", "Cancel", "Closed"].includes(tournament.status)) {
        let msg = "Tournament has finished.";
        if (tournament.status === "Finished") {
          msg = "Tournament has finished."
        } else if (tournament.status === "Closed") {
          msg = "Tournament is closed."
        } else if (tournament.status === "Cancel") {
          msg = "Tournament has been cancelled"
        }
        return {
          status: "fail",
          result: null,
          message: msg,
          statusCode: 404,
        };
      }
      socket.join(tournament.id);
      const tournament_time = moment(new Date(tournament.tournament_date_time)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
      const currentTimeUtc = moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();

      let rebuyAllowed = false;
      if (currentTimeUtc > tournament_time && Sys.Tournaments[tournament.id] && tournament.rebuy_level >= Sys.Tournaments[tournament.id].currentBlindLevel) {
        if (tournament.tournamentLosers.includes(data.playerId)) {
          rebuyAllowed = true;
          const rebuyPlr = tournament.reBuyInPlayers.find(x => x.playerId == data.playerId);
          if (rebuyPlr && rebuyPlr.rebuyTimes >= tournament.rebuy_limit && tournament.rebuy_limit != 0) {
            rebuyAllowed = false;
          }
        }
      }
      console.log("rebuyAllowed", rebuyAllowed);

      let remainRebuySec = 0;
      if (rebuyAllowed) {
        remainRebuySec = parseFloat(tournament.rebuy_level * tournament.blind_levels_rise_time * 60); // total rebuy time in seconds
        remainRebuySec = parseFloat(remainRebuySec - Sys.TimeCounter[tournament.id]); // deduct current tournament duration in seconds
        let totalBreakTime = 0;
        if (tournament.breakFrequency != 0) {
          totalBreakTime = Math.floor(parseFloat(tournament.rebuy_level / tournament.breakFrequency)); // check how many break will occur in between rebuy period
          totalBreakTime = parseFloat(totalBreakTime * tournament.breakPeriod * 60); // getting total break time occurring in between rebuy period in seconds
          remainRebuySec = remainRebuySec + totalBreakTime; // add total break time in remaining rebuy time
        }
      }

      if (tournament.banPlayers.includes(data.playerId)) {
        rebuyAllowed = false;
      }

      if(rebuyAllowed && remainRebuySec <= 1){
        rebuyAllowed = false;
      }
      // console.log("room.limit :", room.limit);
      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
        .to([socket.id])
        .emit("OnSubscribeRoom", {
          roomId: room.id,
          tableNumber: room.game
            ? `${room.name} ${room.tableNumber} ${room.game.gameNumber}`
            : "",
          // tableNumber: room.game ? `${room.name} ${room.tableNumber}` : '',
          gameHistory: result,
          turnTime: parseFloat(Sys.Config.Texas.RegularTimer),
          limitType: room.limit,
          minBuyIn: minBuyIn,
          maxBuyIn: maxBuyIn,
          smallBlindChips: parseFloat(room.smallBlind),
          bigBlindChips: parseFloat(room.bigBlind),
          gameId: room.game ? room.game.id : "",
          tournamentTableWaitMessage: room.roomStatusCheckOnBreak ? "Please wait for break time other rooms game is still running" : "",
          isRebuyIn: rebuyAllowed,
          remainRebuySec: remainRebuySec,
          // previousGameNumber : room.previousGameNumber,
          // previousGameId : room.previousGameId,
        });

      if (Sys.Tournaments[tournament.id]) {
        let newBlinds = await Sys.Game.Common.Services.blindLevelsServices.getBlindLevelsData(tournament.blindLevels);

        let breakLevel = "";
        if (tournament.breakFrequency != 0) {
          breakLevel = Math.ceil(Sys.Tournaments[tournament.id].currentBlindLevel / tournament.breakFrequency);
          breakLevel = tournament.breakFrequency * breakLevel;
          if (breakLevel > newBlinds[0].blindLevels.length) {
            breakLevel = "";
          } else {
            if (breakLevel == Sys.Tournaments[tournament.id].currentBlindLevel && Sys.Tournaments[tournament.id].breakLevelTimerZero) {
              breakLevel = "Now";
            } else {
              breakLevel = "#" + breakLevel;
            }
          }
        }

        // Fetch tournament data
        let tourData = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(tournament.id);

        // Fetch all room data concurrently
        // let roomPromises = tourData.rooms.map((roomId) =>Sys.Game.Reguler.Omaha.Services.RoomServices.get(roomId));
        // let tourRooms = await Promise.all(roomPromises);

        // Filter out closed rooms
        // let activeRooms = tourRooms.filter((room) => room && room.status !== "Closed");

        // Count players who haven't left
        // totalPlayingPlayers = activeRooms.reduce((total, room) => {return (total +room.players.filter((player) => player.status !== "Left").length);}, 0);
        const playerOfTournament = (tourData.players.length - tourData.tournamentLosers.length) + "/" + tourData.players.length;

        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
          .to(tourData.id)
          .emit("OnBlindLevels", {
            roomId: room.id,
            current: {
              smallBlind: Sys.Tournaments[tournament.id].smallBlind,
              bigBlind: Sys.Tournaments[tournament.id].bigBlind,
              level: Sys.Tournaments[tournament.id].currentBlindLevel
            },
            next: {
              smallBlind: newBlinds[0].blindLevels[Sys.Tournaments[tournament.id].currentBlindLevel]?.minBlind || '--',
              bigBlind: newBlinds[0].blindLevels[Sys.Tournaments[tournament.id].currentBlindLevel]?.maxBlind || '--',
            },
            remain: parseFloat(parseFloat(Sys.Tournaments[tournament.id].blind_levels_rise_time * 60) - parseFloat(Sys.BlindTime[tournament.id])),
            breakLevel: breakLevel,
            players: playerOfTournament,
            tournamentId: tourData.id
          });

        /* Waiting Broadcast for single player in the room */
        // console.log("Checking for Table Balance Notice", room.status);
        if (room.status == "Waiting") {
          // console.log("ROom is in waiting mode");
          const waitingPlr = room.players.filter((player) => player.status !== "Ideal" && player.status !== "Left").length;
          // console.log("waitingPlr", waitingPlr);
          if (waitingPlr <= 1) {
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
              .to(room.id)
              .emit("TableBalanceNotice", {
                roomId: room.id,
                isVisible: true,
                message: "Waiting for table balancing",
              });
          }
        }
      }

      // End
      return {
        status: "success",
        result: {
          roomId: room.id,
          tableNumber: `${room.name} ${room.tableNumber} ${gameNumber}`,
          // tableNumber: `${room.name} ${room.tableNumber}`,
          gameHistory: result,
          turnTime: parseFloat(Sys.Config.Texas.RegularTimer),
          limitType: room.limit,
          minBuyIn: minBuyIn,
          maxBuyIn: maxBuyIn,
          smallBlindChips: parseFloat(room.smallBlind),
          bigBlindChips: parseFloat(room.bigBlind),
          isTournament: true,
          gameStatus: room.game ? room.game.status : room.status,
        },
        message: "Player subscribed successfuly.",
      };
    } catch (e) {
      console.error("Error in subscribeRoom :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error.",
      };
    }
  },

  playerOnline: async function (socket, data) {
    try {
      // console.log("PlayerOnline Room is called in regular texas tournament");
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

      for (let plr of room.players) {
        if (plr.id == data.playerId && plr.status != "Left") {
          // console.log("onIdealPlayer called", data.playerId);
          plr.isIdeal = false;
          plr.defaultActionCount = 0;
          Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
            .to(room.id)
            .emit("onIdealPlayer", {
              playerId: plr.id,
              status: false,
              roomId: room.id,
            });
        }
      }

      return {
        status: "success",
        result: data.playerId,
        message: "Player Live now",
      };
    } catch (e) {
      console.error("Error in playerOnline : ", e);
      return new Error(e);
    }
  },

  getReBuyInChips: async function (socket, data) {
    try {
      console.log("getReBuyInChips Room is called......", data);
      let player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(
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
      // Retrieve tournament by ID
      let tournament =
        await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(
          data.tournamentId
        );
      if (!tournament) {
        return {
          status: "fail",
          result: null,
          message: "Tournament not found",
          statusCode: 401,
        };
      }

      // Check if tournament is running
      if (tournament.status !== "Running") {
        return {
          status: "fail",
          result: null,
          message: "Not allowed to rebuy, This Tournament is not Running",
          statusCode: 401,
        };
      }

      // Check if player is banned from the tournament
      if (tournament.banPlayers.includes(data.playerId)) {
        return {
          status: "fail",
          result: null,
          message: "Not allowed to rebuy, Admin has blocked you",
          statusCode: 401,
        };
      }

      // Check if it's break time in the current room
      let room = Sys.Rooms[data.roomId];
      if (data.roomId !== "" && room?.breakTimeCheck) {
        return {
          status: "fail",
          result: null,
          message: "It's Break time. Come back later.",
        };
      }

      // Check if it's break time in other rooms
      const otherRooms = await Promise.all(tournament.rooms.map((roomId) => Sys.Game.Reguler.Omaha.Services.RoomServices.get(roomId)));
      const activeRooms = otherRooms.filter((room) => room.status !== "Closed");
      const isBreakTime = activeRooms.some((room) => room.breakTimeCheck || room.roomStatusCheckOnBreak);

      if (isBreakTime) {
        return {
          status: "fail",
          result: null,
          message: "It's break time. Come back later.",
        };
      }

      // Check if the player has enough chips for rebuy
      if (player.chips < parseInt(tournament.re_buy)) {
        return {
          status: "fail",
          result: null,
          message: "Player Has Low Chips",
        };
      }

      // Successful rebuy, return the relevant details
      return {
        status: "success",
        result: {
          roomId: data.roomId,
          tournamentId: data.tournamentId,
          buyIn: parseInt(tournament.re_buy),
          playerChips: player.chips,
        },
        message: "Player Re-BuyIn Chips.",
      };
    } catch (e) {
      console.error("Error in getReBuyInChips: ", e);
      return { status: "error", message: e.message };
    }
  },

  playerReBuyIn: async function (socket, data) {
    try {
      console.log("playerReBuyIn Room is called..", data);
      const player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(data.playerId);
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player Not found!",
          statusCode: 404,
        };
      }

      const tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(data.tournamentId);

      if (!tournament || tournament instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Tournament not found",
          statusCode: 401,
        };
      }

      if (!tournament.tournamentLosers.includes(data.playerId)) {
        return {
          status: "fail",
          result: null,
          message: "Not allowed to rebuy",
          statusCode: 401,
        };
      }

      if (tournament.status !== "Running") {
        return {
          status: "fail",
          result: null,
          message: "Not allowed to rebuy, This Tournament is not Running",
          statusCode: 401,
        };
      }

      if (tournament.banPlayers.includes(data.playerId)) {
        return {
          status: "fail",
          result: null,
          message: "Not allowed to rebuy, Admin has blocked you",
          statusCode: 401,
        };
      }

      const room = Sys.Rooms[data.roomId];
      if (data.roomId && (room?.breakTimeCheck || room?.roomStatusCheckOnBreak) && room.status !== "Closed") {
        return {
          status: "fail",
          result: null,
          message: "Its break time, Come back later.",
        };
      }

      if (data.roomId && room.status === "Finished" && !room.players.length) {
        return {
          status: "fail",
          result: null,
          message: "Current game is Finished, Come back later.",
        };
      }

      const otherRooms = await Promise.all(tournament.rooms.map((roomId) => Sys.Game.Reguler.Omaha.Services.RoomServices.get(roomId)));
      const activeRooms = otherRooms.filter((room) => room.status !== "Closed");
      const isBreakTime = activeRooms.some((room) => room.breakTimeCheck || room.roomStatusCheckOnBreak);

      if (isBreakTime) {
        return {
          status: "fail",
          result: null,
          message: "Its break time. Come back later.",
        };
      }

      // console.log("activeRooms....", activeRooms);
      if (activeRooms.length === 1 && activeRooms[0].status === "Finished") {
        return {
          status: "fail",
          result: null,
          message: "Tournament will be finished soon, Not allowed to rebuy now.",
        };
      }

      const tournamentTime = moment(new Date(tournament.tournament_date_time))
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format();
      const currentTimeUtc = moment()
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format();

      if (
        currentTimeUtc > tournamentTime &&
        Sys.Tournaments[tournament.id] &&
        tournament.rebuy_level >= Sys.Tournaments[tournament.id].currentBlindLevel
      ) {
        const reBuyInPlayers = tournament.reBuyInPlayers;
        let rebuyInPlayerExist = false;

        for (let playerData of reBuyInPlayers) {
          if (playerData.playerId === data.playerId) {
            if (tournament.rebuy_limit !== 0 && playerData.rebuyTimes >= tournament.rebuy_limit) {
              return {
                status: "fail",
                result: null,
                message: "Rebuy Limit Reached",
              };
            } else {
              rebuyInPlayerExist = true;
            }
            break;
          }
        }

        if (player.chips < tournament.re_buy) {
          return {
            status: "fail",
            result: null,
            message: "Player Have Low Chips",
          };
        }


        await Sys.App.Services.PlayerServices.FindOneUpdatePlayerData({ _id: data.playerId }, { $inc: { chips: -tournament.re_buy } });

        const sessionId = `${player.uniqId}-${tournament.tournamentNumber}-${Date.now()}`;
        const transactionNumber = `DE-${Date.now()}`;
        const sessionData = {
          sessionId,
          uniqId: player.uniqId,
          username: player.username,
          chips: tournament.re_buy,
          beforeBalance: player.chips,
          previousBalance: player.chips,
          afterBalance: player.chips - tournament.re_buy,
          type: "entry",
          category: "debit",
          user_id: data.playerId,
          transactionNumber,
          remark: "Tournament Rebuyin Fee",
          isTournament: "true",
          gameNumber: data.tournamentId,
          gameId: data.tournamentId,
        };

        // console.log("playerRebutIn", sessionData);
        await Sys.Game.Common.Services.ChipsServices.insertData(sessionData);

        const query = {
          _id: tournament.id
        }
        const update = {
          $pull: { tournamentLosers: data.playerId },
          $inc: { tournamentTotalChips: tournament.re_buy },
        };
        if (!rebuyInPlayerExist) {
          update[`$push`] = { reBuyInPlayers: { playerId: data.playerId, rebuyTimes: 1 } }
        } else {
          query[`reBuyInPlayers.playerId`] = data.playerId;
          update[`$inc`][`reBuyInPlayers.$.rebuyTimes`] = 1;
        }
        await Sys.Game.Reguler.Omaha.Services.TournamentServices.updateTourData(query, update);

        let newRoomId;
        if (currentTimeUtc >= tournamentTime) {
          // console.log("Player Rebuy in Tournament");
          socket.join(tournament.id);

          const playerObj = {
            id: player.id,
            socketId: socket.id,
            username: player.username,
            avatar: player.profilePic,
            profilePicUrl: player.profilePicUrl,
            appid: player.appid,
            chips: tournament.stacks_chips,
            autoBuyin: false,
            isIdeal: false,
            isSuperPlayer: player.isSuperPlayer,
            status: "ReBuyWait",
            CharacterData: player.CharacterData,
          };

          let seatAssigned = false;
          for (let room of activeRooms) {
            if (room.otherData?.playersInReBuy?.includes(player.id)) {
              room.otherData.playersInReBuy = room.otherData.playersInReBuy.filter((playerId) => playerId !== player.id);
              await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
            }

            const playingPlayers = room.players.filter((player) => player.status !== "Left").length;
            if (playingPlayers + 1 <= room.maxPlayers && !Sys.Tournaments[tournament.id].mergingRooms.includes(room.id)) {
              seatAssigned = true;
              newRoomId = room.id;
              await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.joinTournamentRoom(playerObj, room.id);
              emitLateJoinTournament(player, room, tournament);
              if (
                !room.game &&
                room.status === "Waiting" &&
                playingPlayers + 1 >= room.minPlayers &&
                !room.breakTimeCheck &&
                !room.roomStatusCheckOnBreak
              ) {
                room.StartGame();
              }
              break;
            }
          }

          if (!seatAssigned) {
            const tableNumber = await Sys.Helper.Poker.randomTableNumber();
            const roomObj = createRoomObject(tournament, tableNumber);
            const newRoom = await Sys.Game.Reguler.Omaha.Services.RoomServices.create(roomObj);
            await newRoom.AddPlayer(
              playerObj.id,
              playerObj.socketId,
              playerObj.username,
              playerObj.avatar,
              playerObj.profilePicUrl,
              // playerObj.appid,
              tournament.stacks_chips,
              0,
              playerObj.autoBuyin,
              playerObj.isIdeal,
              playerObj.isSuperPlayer,
              playerObj.status,
              playerObj.CharacterData
            );
            emitLateJoinTournament(player, newRoom, tournament);
            await Sys.Game.Reguler.Omaha.Services.TournamentServices.updateTourData(
              { _id: tournament.id },
              { $push: { rooms: newRoom.id } }
            );
            await Sys.Game.Reguler.Omaha.Services.RoomServices.update(newRoom);
            newRoomId = newRoom.id;
          }
          // send player profile update
          Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(player.id);
        }

        return {
          status: "success",
          result: {
            roomId: newRoomId,
            playerId: data.playerId,
            chips: tournament.stacks_chips,
          },
          message: "Player Re-BuyIn.",
        };
      } else {
        return {
          status: "fail",
          result: null,
          message: "Re-BuyIn Time Has Been Exceeded.",
        };
      }
    } catch (e) {
      console.error("Error in Re-BuyIn : ", e);
      return new Error(e);
    }
  },

  playerMuckAction: async function (socket, data) {
    try {
      // console.log("playerMuckAction Room is called");
      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(data.roomId);
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }

      for (let i = 0; i < room.players.length; i++) {
        if (
          room.players[i].id == data.playerId &&
          room.players[i].status != "Left"
        ) {
          room.players[i].muck = data.action;
        }
      }

      return {
        status: "success",
        result: data.playerId,
        message: "Player Muck Option Done",
      };
    } catch (e) {
      console.error("Error in playerMuckAction : ", e);
      return new Error(e);
    }
  },

  playersCards: async function (socket, data) {
    try {
      // console.log("reconnectGame Room is called");
      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(data.roomId);
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found",
          statusCode: 401,
        };
      }

      // Check Player Found!
      let cards = [];
      for (let i = 0; i < room.players.length; i++) {
        if (
          room.players[i].id == data.playerId &&
          room.players[i].status == "Playing"
        ) {
          cards = room.players[i].cards;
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
      console.error("Error in playersCards : ", e);
      return new Error(e);
    }
  },

  reconnectGame: async function (socket, data) {
    try {
      console.log("Reconnect Room socket ID ############################: ", socket.id);
      // console.log("reconnectGame Room is called");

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
      let tournament_data = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(room.tournament);
      if (!tournament_data || tournament_data instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Tournament not found",
          statusCode: 401,
        };
      }

      let message =
        (
          moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format() > moment(new Date(tournament_data.tournament_date_time)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format() &&
          Sys.Tournaments[tournament_data.id] && tournament_data.rebuy_level >= Sys.Tournaments[tournament_data.id].currentBlindLevel
        ) == false ? "You`ve been knocked out of the tournament." : " You can take rebuy option and play again tournament";

      let roomIdChanged = false;
      if (room.status == "Closed") {
        let tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(room.tournament);
        if (tournament.status == "Finished") {
          Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
            .to([socket.id])
            .emit("RegularTournamentFinished", {
              winners: tournament.tournamentWinners,
              roomId: data.roomId,
              tournamentId: tournament.id,
            });
          return {
            status: "success",
            result: {},
            message: "Tournament Finished!",
          };
        } else if (tournament.status == "Cancel") {
          return {
            status: "fail",
            result: null,
            message: "tournament Canceled!",
          };
        } else {
          let newRooms = await Sys.Game.Reguler.Omaha.Services.RoomServices.getByData({
            isTournamentTable: true,
            tournament: room.tournament,
            status: { $ne: "Closed" },
            players: {
              $elemMatch: { id: data.playerId, status: { $ne: "Left" } },
            },
          });
          // console.log("newRooms while reconnection ", newRooms);
          if (newRooms.length > 0) {
            roomIdChanged = true;
            room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(newRooms[0].id);
          } else {
            console.error("opps game not running in reconnect");
            return {
              status: "fail",
              result: null,
              message: message,
            };
          }
        }
      }

      // Check Player Found!
      let playerFound = false;
      for (let i = 0; i < room.players.length; i++) {
        if (
          room.players[i].id == data.playerId &&
          room.players[i].status != "Left"
        ) {
          playerFound = true;
          room.players[i].socketId = socket.id; // Update Player Socket.
        }
      }

      if (!playerFound) {
        return {
          status: "fail",
          result: null,
          message: message,
        };
      }

      room = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
      socket.join(room.id); // Subscribe Room.
      socket.join(tournament_data.id); //Subscribe Tournament
      let result = {};
      if (room.game && room.status == "Running") {
        let sidePot = room.game.gamePot;
        result.history = room.game.history;
        result.currentRound = room.game.roundName;
        result.cards = room.game.board;
        result.potAmount = room.game.pot;
        result.PlayerSidePot = {
          sidePot: sidePot,
          mainPot: room.game.gameMainPot,
        };
        result.totalTablePotAmount = room.game.gameMainPot;
        if ((sidePot != undefined || sidePot != null) && sidePot.length > 0) {
          // console.log("inside sidepot", sidePot);
          result.totalTablePotAmount = +parseFloat(
            sidePot.reduce(
              (partial_sum, a) =>
                parseFloat(partial_sum) + parseFloat(a.sidePotAmount),
              0
            ) + room.game.gameMainPot
          ).toFixed(4);
        }
        // console.log("result.totalTablePotAmount", result.totalTablePotAmount);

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
        result.potAmount = 0;
        result.PlayerSidePot = { sidepot: [], mainPot: 0 };
        result.totalTablePotAmount = 0;
      }
      socket.myData = {};

      // console.log("Reconnect Game ........ Reset Game ContentBrodcast Send.");
      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(socket.id).emit("ResetGame", { roomId: room.id });

      room = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.broadcastPlayerInfo(room);

      if (room.game) {
        let playersCards = [];
        for (let plr of room.players) {
          if (plr.status == "Playing" && plr.folded == false) {
            playersCards.push({
              playerId: plr.id,
              cards: ["BC", "BC", "BC", "BC"],
            });
          }
        }
        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
          .to([socket.id])
          .emit("OnSubscibePlayersCards", {
            playersCards: playersCards,
            roomId: room.id,
          });

        // Send Player Cards in his Socket.
        for (let plr of room.players) {
          if (
            plr.id == data.playerId &&
            plr.status == "Playing" &&
            plr.folded == false
          ) {
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
              .to([socket.id])
              .emit("OnPlayerCards", {
                playerId: plr.id,
                cards: plr.cards,
                roomId: room.id,
              });
            Sys.Helper.Poker.getHandRanking(plr.cards, room.game.board, room.id).then((result) => {
              try {
                Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to([socket.id]).emit('PokerPlayerHandRanking', result);
              } catch (error) {
                console.error(`Error while sending hand rank of broadcast: ${error}`);
              }
            }).catch((error) => {
              console.error(`Error while getting hand rank of player: ${error}`);
            });
          }
        }
      }

      let minBuyIn = 0;
      let maxBuyIn = 0;
      if (room.limit == "limit") {
        // Limit Game
        minBuyIn = parseFloat(parseFloat(room.bigBlind) * 10); // minimun Buy in Amount
        maxBuyIn = 0; // No Limit in Max Buyin Game.
      } else if (room.limit == "no_limit") {
        // No Limit
        minBuyIn = parseFloat(parseFloat(room.smallBlind) * 40);
        maxBuyIn = parseFloat(parseFloat(room.bigBlind) * 200);
      } else {
        // Pot Limit
        minBuyIn = parseFloat(parseFloat(room.smallBlind) * 40);
        maxBuyIn = parseFloat(parseFloat(room.bigBlind) * 200);
      }

      let tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(room.tournament);
      const tournament_time = moment(new Date(tournament.tournament_date_time)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
      const currentTimeUtc = moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();

      let rebuyAllowed = false;
      if (currentTimeUtc > tournament_time && Sys.Tournaments[tournament.id] && tournament.rebuy_level >= Sys.Tournaments[tournament.id].currentBlindLevel) {
        if (tournament.tournamentLosers.includes(data.playerId)) {
          rebuyAllowed = true;
          const rebuyPlr = tournament.reBuyInPlayers.find(x => x.playerId == data.playerId);
          if (rebuyPlr && rebuyPlr.rebuyTimes >= tournament.rebuy_limit && tournament.rebuy_limit != 0) {
            rebuyAllowed = false;
          }
        }
      }
      console.log("rebuyAllowed", rebuyAllowed);

      let remainRebuySec = 0;
      if (rebuyAllowed) {
        remainRebuySec = parseFloat(
          tournament.rebuy_level * tournament.blind_levels_rise_time * 60
        ); // total rebuy time in seconds
        remainRebuySec = parseFloat(
          remainRebuySec - Sys.TimeCounter[tournament.id]
        ); // deduct current tournament duration in seconds
        let totalBreakTime = 0;
        if (tournament.breakFrequency != 0) {
          totalBreakTime = Math.floor(
            parseFloat(tournament.rebuy_level / tournament.breakFrequency)
          ); // check how many break will occur in between rebuy period
          totalBreakTime = parseFloat(
            totalBreakTime * tournament.breakPeriod * 60
          ); // getting total break time occurring in between rebuy period in seconds
          remainRebuySec = remainRebuySec + totalBreakTime; // add total break time in remaining rebuy time
        }
      }
      if (tournament.banPlayers.includes(data.playerId)) {
        rebuyAllowed = false;
      }

      if(rebuyAllowed && remainRebuySec <= 1){
        rebuyAllowed = false;
      }

      // console.log("room.limit :", room.limit);
      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
        .to([socket.id])
        .emit("OnSubscribeRoom", {
          roomId: room.id,
          tableNumber: room.game
            ? `${room.name} ${room.tableNumber} ${room.game.gameNumber}`
            : "",
          // tableNumber: room.game ? `${room.name} ${room.tableNumber}` : '',
          gameHistory: result,
          turnTime: parseFloat(Sys.Config.Texas.RegularTimer),
          limitType: room.limit,
          minBuyIn: minBuyIn,
          maxBuyIn: maxBuyIn,
          smallBlindChips: parseFloat(room.smallBlind),
          bigBlindChips: parseFloat(room.bigBlind),
          gameId: room.game ? room.game.id : "",
          tournamentTableWaitMessage: room.roomStatusCheckOnBreak
            ? "Please wait for break time other rooms game is still running"
            : "",
          isRebuyIn: rebuyAllowed,
          remainRebuySec: remainRebuySec,
          // previousGameNumber : room.previousGameNumber,
          // previousGameId : room.previousGameId,
        });

      if (Sys.Tournaments[tournament.id]) {
        let newBlinds = await Sys.Game.Common.Services.blindLevelsServices.getBlindLevelsData(tournament.blindLevels);

        let breakLevel = "";
        if (tournament.breakFrequency != 0) {
          breakLevel = Math.ceil(Sys.Tournaments[tournament.id].currentBlindLevel / tournament.breakFrequency);
          breakLevel = tournament.breakFrequency * breakLevel;
          if (breakLevel > newBlinds[0].blindLevels.length) {
            breakLevel = "";
          } else {
            if (breakLevel == Sys.Tournaments[tournament.id].currentBlindLevel && Sys.Tournaments[tournament.id].breakLevelTimerZero) {
              breakLevel = "Now";
            } else {
              breakLevel = "#" + breakLevel;
            }
          }
        }

        // Fetch tournament data
        let tourData = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(tournament.id);

        const playerOfTournament = (tourData.players.length - tourData.tournamentLosers.length) + "/" + tourData.players.length;

        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
          .to(tourData.id)
          .emit("OnBlindLevels", {
            current: {
              smallBlind: Sys.Tournaments[tournament.id].smallBlind,
              bigBlind: Sys.Tournaments[tournament.id].bigBlind,
              level: Sys.Tournaments[tournament.id].currentBlindLevel
            },
            next: {
              smallBlind: newBlinds[0].blindLevels[Sys.Tournaments[tournament.id].currentBlindLevel]?.minBlind || '--',
              bigBlind: newBlinds[0].blindLevels[Sys.Tournaments[tournament.id].currentBlindLevel]?.maxBlind || '--',
            },
            remain: parseFloat(parseFloat(Sys.Tournaments[tournament.id].blind_levels_rise_time * 60) - parseFloat(Sys.BlindTime[tournament.id])),
            breakLevel: breakLevel,
            players: playerOfTournament,
            tournamentId: tourData.id
          });

        /* Waiting Broadcast for single player in the room */
        // console.log("Checking for Table Balance Notice", room.status);
        if (room.status == "Waiting") {
          const waitingPlr = room.players.filter((player) => player.status !== "Ideal" && player.status !== "Left").length;
          if (waitingPlr <= 1) {
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
              .to(room.id)
              .emit("TableBalanceNotice", {
                roomId: room.id,
                isVisible: true,
                message: "Waiting for table balancing",
              });
          }
        }
      }

      // End
      return {
        status: "success",
        result: {
          roomId: room.id,
          tableNumber: room.game
            ? `${room.name} ${room.tableNumber} ${room.game.gameNumber}`
            : "",
          // tableNumber: room.game ? `${room.name} ${room.tableNumber}` : '',
          gameHistory: result,
          turnTime: parseFloat(Sys.Config.Texas.RegularTimer),
          limitType: room.limit,
          minBuyIn: minBuyIn,
          maxBuyIn: maxBuyIn,
          smallBlindChips: parseFloat(room.smallBlind),
          bigBlindChips: parseFloat(room.bigBlind),
          isTournament: true,
          roomIdChanged: roomIdChanged,
          gameStatus: room.game ? room.game.status : room.status,
        },
        message: "Player subscribed successfuly.",
      };
    } catch (e) {
      console.error("Error in reconnectGame :", e);
      return new Error(e);
    }
  },

  unSubscribeRoom: async function (socket, data) {
    try {
      console.log("unSubscribeRoom data : ", socket.id, data);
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

  leaveRoom: async function (socket, data) {
    try {
      return {
        status: "success",
        message: "Player Leave successfuly.",
        result: null,
      };
    } catch (e) {
      console.log("Error in leaveRoom :", e);
      return new Error(e);
    }
  },

  CheckLeaveRoomEligibility: async function (socket, data) {
    try {
      return {
        status: "success",
        message: "allow to player left ",
      };
    } catch (e) {
      console.log("Error in CheckLeaveRoomEligibility : ", e);
      return new Error(e);
    }
  },

  sitOutNextHand: async function (socket, data) {
    try {
      let responce =
        await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.sitOutNextHand(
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
        await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.sitOutNextBigBlind(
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

  getPlayerReBuyInChips: async function (socket, data) {
    try {
      console.log("getPlayerReBuyInChips Room is called");
      let player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(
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
      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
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
      let gamePlayer = room.players.find(player => player.id === data.playerId && player.status !== "Left");
      if (!gamePlayer) {
        return {
          status: "fail",
          result: null,
          message: "Player Not found!",
          statusCode: 404,
        };
      }

      //
      let minBuyIn = room.bigBlind;
      let maxBuyIn = 0;

      if (room.limit == "limit") {
        // Limit Game
        // maxBuyIn = 0; // No Limit in Max Buyin Game.
        maxBuyIn = player.chips; // No Limit in Max Buyin Game. // shubham
      } else if (room.limit == "no_limit") {
        // No Limit
        maxBuyIn = parseFloat(parseFloat(room.bigBlind) * 200);
      } else {
        // Pot Limit
        maxBuyIn = parseFloat(parseFloat(room.bigBlind) * 200);
      }
      //check player adding chips had 0 chips or not
      if (gamePlayer.chips <= 0) {
        minBuyIn = parseFloat(parseFloat(room.smallBlind) * 40);
        // console.log("player had 0 chips so add minbuy in", minBuyIn);
      }

      //Check Player Chips Here.
      if (player.chips < minBuyIn) {
        return {
          status: "fail",
          result: null,
          message: "Player Have Low Chips",
        };
      }

      maxBuyIn = player.chips < maxBuyIn ? player.chips : maxBuyIn;

      // End
      return {
        status: "success",
        result: {
          roomId: room.id,
          minBuyIn: minBuyIn,
          maxBuyIn: Math.floor(maxBuyIn),
          playerChips: player.chips,
        },
        message: "Player Re-BuyIn Chips.",
      };
    } catch (e) {
      console.error("Error in Re-BuyIn Chips : ", e);
      return new Error(e);
    }
  },

  playerAddChips: async function (socket, data) {
    try {
      console.log("playerAddChips Room is called");
      let message = "Chips will be added at the beginning of the next hand";

      let player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(data.playerId);
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player Not found!",
          statusCode: 404,
        };
      }

      const room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(data.roomId);
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room Not found!",
          statusCode: 404,
        };
      }

      const chipsToAdd = parseFloat(data.chips);
      if (player.chips < chipsToAdd) {
        return {
          status: "fail",
          result: null,
          message: "Player Have Low Chips",
        };
      }

      const gamePlayer = room.players.find(p => p.id === data.playerId && p.status !== "Left");
      if (!gamePlayer) {
        return {
          status: "fail",
          result: null,
          message: "Player Not found!",
          statusCode: 404,
        };
      }


      const updatedChip = player.chips - chipsToAdd;
      await Sys.Game.Reguler.Texas.Services.PlayerServices.update(player.id, { chips: updatedChip });

      if (gamePlayer.status === "Ideal") {
        gamePlayer.status = "Waiting";
        gamePlayer.folded = true;
      }

      gamePlayer.extraChips = parseFloat(gamePlayer.extraChips) + chipsToAdd;
      if (gamePlayer.status !== "Playing" || gamePlayer.folded || room.status !== "Running") {
        gamePlayer.chips += gamePlayer.extraChips;
        gamePlayer.entryChips += gamePlayer.extraChips;
        gamePlayer.extraChips = 0;

        await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.broadcastPlayerInfo(room);
        message = "";
        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
          .to(room.id)
          .emit("onIdealPlayer", {
            playerId: gamePlayer.id,
            status: false,
            roomId: room.id,
          });
      }

      await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
      const updatedChips = player.chips - chipsToAdd;
      await Sys.Game.Reguler.Omaha.Services.PlayerServices.update(player.id, { chips: updatedChips });

      const totalPlayers = room.players.filter(p => p.status !== "Left" && p.status !== "Ideal").length;
      if (room.status !== "Running" && totalPlayers >= room.minPlayers) {
        if (!room.game && !room.timerStart) {
          clearTimeout(Sys.Timers[room.id]);
          room.StartGame();
        }
      }

      // send player profile update
      Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(player.id);

      return {
        status: "success",
        result: { roomId: room.id },
        message: message,
      };
    } catch (e) {
      console.error("Error in Re-BuyIn Chips : ", e);
      return new Error(e);
    }
  },

  showMyCards: async function (socket, data) {
    try {
      if (data.gameId) {
        const player =
          await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(
            data.playerId
          );
        console.log("show card player", player, data.gameId);
        if (!player) {
          return {
            status: "fail",
            result: null,
            message: "Player Not found!",
            statusCode: 404,
          };
        }
        let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
          data.roomId
        );
        if (!room) {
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
        Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
          .to(room.id)
          .emit("ShowCardResult", {
            playerId: data.playerId,
            cards: playerCards,
            roomId: room.id,
          });
        return {
          status: "success",
          result: {
            gameId: data.gameId,
            cards: playerCards,
          },
        };
      } else {
        console.log("gameID ie empty", data.roomID, data.playerId);
        Sys.Log.info("gameID ie empty", data.roomID, data.playerId);
        return {
          status: "success",
        };
      }
    } catch (e) {
      console.error("Error in showMyCards : ", e);
      return new Error(e);
    }
  },

  defaultActionSelection: async function (socket, data) {
    try {
      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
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
      console.error("Error in defaultActionSelection : ", error);
      return new Error(error);
    }
  },

  showOtherPlayersCard: async function (socket, data) {
    try {
      const { playerId, roomId } = data;
      const player =
        await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(playerId);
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

      let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(roomId);
      if (!room || room instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Room Not found!",
          statusCode: 404,
        };
      }

      let playersCards = [];
      for (let i = 0; i < room.players.length; i++) {
        playersCards.push({
          playerId: room.players[i].id,
          cards: room.players[i].cards,
        });
        if (room.players[i].id == playerId) {
          // room.players[i].cardSeen = true
        }
        if (room.players[i].id == playerId && room.players[i].isIdeal) {
          Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
            .to(room.id)
            .emit("onIdealPlayer", {
              playerId: room.players[i].id,
              status: true,
              roomId: room.id,
            });
        }
      }
      await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
      return {
        status: "success",
        result: {
          playersCards: playersCards,
          roomId: room.id,
          tableCards: room.game ? room.game.board : [],
          advanceTableCards: room.game ? room.game.advanceBoard : [],
        },
      };
    } catch (err) {
      console.error("Error in showOtherPlayersCard : ", err);
      return new Error(err);
    }
  },

  // declinedReBuyIn: async function (socket, data) {
  //   try {
  //     if (!data.roomId || data.roomId == "") {
  //       return {
  //         status: "fail",
  //         result: null,
  //         message: "Room Not Found",
  //         statusCode: 401,
  //       };
  //     }
  //     if (!data.tournamentId) {
  //       return {
  //         status: "fail",
  //         result: null,
  //         message: "Tournament Not Found",
  //         statusCode: 401,
  //       };
  //     }
  //     let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
  //       data.roomId
  //     );
  //     if (!room) {
  //       return {
  //         status: "fail",
  //         result: null,
  //         message: "Room Not Found",
  //         statusCode: 401,
  //       };
  //     }

  //     const tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(data.tournamentId);
  //     if (!tournament) {
  //       return {
  //         status: "fail",
  //         result: null,
  //         message: "tournament Not Found",
  //         statusCode: 401,
  //       };
  //     }
  //     for (const player of room.players) {
  //       if (player.status == "ReBuyIn" && player.id == data.playerId) {
  //         room.gameLosers.push(player);
  //         player.status = "Left";
  //         Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
  //         .to(room.id)
  //         .emit("PlayerLeft", {
  //           playerId: player.id,
  //           roomId: room.id,
  //         });
  //         Sys.Game.Reguler.Omaha.Services.playerGameHistoryServices.updatePlayerStatus(player.id,"Finished");
  //       }
  //     }
  //     room = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
  //     room = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.broadcastPlayerInfo(room);

  //     return {
  //       status: "success",
  //       result: room.id,
  //       message: "Room Left Successfully",
  //       statusCode: 200,
  //     };
  //   } catch (err) {
  //     console.error("Error in declinedReBuyIn : ", err);
  //     return new Error(err);
  //   }
  // },
};

/* PlayerReBuyIn Method */
function emitLateJoinTournament(player, room, tournament) {
  const playerCount = room.players.filter(
    (player) => player.status !== "Left"
  ).length;
  const isPasswordProtected = room.tablePrivacy === "private";
  // console.log("LateJoinTournament...");
  Sys.Io.to(Sys.ConnectedPlayers[player.id].socketId).emit(
    "LateJoinTournament",
    {
      roomId: room.id,
      tournamentId: tournament.id,
      isTournament: true,
      type: room.gameType,
      roomName: room.name,
      status: room.status,
      smallBlind: room.smallBlind,
      bigBlind: room.bigBlind,
      stake: `${room.smallBlind}/${room.bigBlind}`,
      playerCount,
      pot: room.game ? room.game.pot : 0,
      maxPlayers: room.maxPlayers,
      gameLimit: room.limit,
      minBuyIn: room.minBuyIn,
      maxBuyIn: room.maxBuyIn,
      isPasswordProtected,
      pokerGameType: room.tableType,
      namespaceString: getNamespaceString(room.tableType),
    }
  );
}

function createRoomObject(tournament, tableNumber) {
  return {
    isTournamentTable: true,
    tournamentType: "regular",
    tournament: tournament.id,
    name: tournament.name,
    gameType: tournament.gameType,
    smallBlind: Sys.Tournaments[tournament.id].smallBlind,
    bigBlind: Sys.Tournaments[tournament.id].bigBlind,
    smallBlindIndex: 0,
    bigBlindIndex: 0,
    minPlayers: 2,
    maxPlayers: tournament.table_size,
    rackPercent: 0,
    minBuyIn: 0,
    maxBuyIn: 0,
    tableNumber,
    status: "Waiting",
    owner: "admin",
    dealer: 0,
    turnBet: [],
    players: [],
    gameWinners: [],
    gameLosers: [],
    game: null,
    currentPlayer: 0,
    limit: tournament.limit,
    tableType: tournament.gameType,
    timerStart: false,
    otherData: { startGameCalled: false },
    currentBlindIndex: Sys.Tournaments[tournament.id].currentBlindLevel - 1,
  };
}

function getNamespaceString(tableType) {
  switch (tableType) {
    case "texas":
      return Sys.Config.Namespace.CashRegularTexas;
    case "omaha":
      return Sys.Config.Namespace.CashRegularOmaha;
    case "PLO6":
      return Sys.Config.Namespace.CashRegularPLO6;
    default:
      return Sys.Config.Namespace.CashRegularPLO5;
  }
}
