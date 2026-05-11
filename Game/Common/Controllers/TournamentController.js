const Sys = require("../../../Boot/Sys");
const moment = require("moment-timezone");
const TournamentLeaderboard = require("../../../App/Models/tournamentLeaderboard");
module.exports = {
  // Sng
  listSngRooms: async function (socket, data) {
    try {
      let query = {
        status: { $ne: "Closed" },
      };

      if (data.game.toLowerCase() != "all") {
        query.limit = data.game;
      }
      if (data.stacks.toLowerCase() != "all") {
        let stac = data.stacks.split("/");
        query.smallBlind = stac[0];
        query.bigBlind = stac[1];
      }
      if (data.maxPlayer.toLowerCase() != "all") {
        query.maxPlayers = parseInt(data.maxPlayer);
      }
      // console.log("Query :",query);
      let player =
        await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData({
          _id: data.playerId,
        });
      if (player) {
        query.isCashGame = player.isCash;
      } else {
        return {
          status: "fail",
          result: null,
          message: "No Player Found!",
          statusCode: 401,
        };
      }
      let rooms = await Sys.Game.Common.Services.RoomServices.getByData(query);

      if (rooms) {
        var result = [];
        for (let i = 0; i < rooms.length; i++) {
          //rooms.forEach(function (room) {
          if (rooms[i].tournament != "-") {
            // console.log("rooms[i].tournament", rooms[i])
            let sngTournament =
              await Sys.Game.Common.Services.sngTournamentServices.getTourData({
                _id: rooms[i].tournament,
                isDelete: false,
              });
            if (sngTournament) {
              // console.log({sngTournament})
              let type = "LO";
              console.log("type", sngTournament.gameType, sngTournament.game);
              if (
                sngTournament.gameType == "texas" &&
                sngTournament.game == "limit"
              ) {
                type = "LH";
              } else if (
                sngTournament.gameType == "texas" &&
                sngTournament.game == "no_limit"
              ) {
                type = "NLH";
              } else if (
                sngTournament.gameType == "texas" &&
                sngTournament.game == "pot_limit"
              ) {
                type = "PLH";
              } else if (
                sngTournament.gameType == "omaha" &&
                sngTournament.game == "pot_limit"
              ) {
                type = "PLO";
              } else if (
                sngTournament.gameType == "omaha" &&
                sngTournament.game == "no_limit"
              ) {
                type = "NLO";
              } else if (
                sngTournament.gameType == "PLO5" &&
                sngTournament.game == "pot_limit"
              ) {
                type = "PLO5";
              } else if (
                sngTournament.gameType == "PLO6" &&
                sngTournament.game == "pot_limit"
              ) {
                type = "PLO6";
              }
              if (sngTournament) {
                result.push({
                  id: rooms[i].id,
                  tournamentId: rooms[i].tournament,
                  type: type,
                  name: rooms[i].name,
                  seat: rooms[i].players.length + "/" + rooms[i].maxPlayers,
                  blinds: rooms[i].smallBlind + "/" + rooms[i].bigBlind,
                  buyIn: sngTournament.buy_in + "+" + sngTournament.entry_fee,
                  status: rooms[i].status,
                  namespaceString:
                    rooms[i].tableType == "texas"
                      ? Sys.Config.Namespace.CashSngTexas
                      : rooms[i].tableType == "omaha"
                        ? Sys.Config.Namespace.CashSngOmaha
                        : rooms[i].tableType == "PLO5"
                          ? Sys.Config.Namespace.CashSngPLO5
                          : rooms[i].tableType == "PLO6"
                            ? Sys.Config.Namespace.CashSngPLO6
                            : "",
                  pokerGameType: rooms[i].tableType,
                  pokerGameFormat: "sng",
                });
              }
            }
          }
        }

        console.log({ result });
        return {
          status: "success",
          result: result,
          message: "Table Available",
          statusCode: 200,
        };
      }
      return {
        status: "fail",
        result: null,
        message: "No Rooms Found.",
        statusCode: 401,
      };
    } catch (e) {
      console.log("Error in listRooms :", e);
      return new Error(e);
    }
  },

  registerSngTournament: async function (socket, data) {
    try {
      let type = await checkSNGRoomType(data.pokerGameType);
      console.log("type", type);
      let room = await Sys.Game.Sng[type.gameType].Services.RoomServices.get(
        data.tournamentId
      );
      if (room instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching room.",
          statusCode: 500,
        };
      }

      let tournament =
        await Sys.Game.Common.Services.sngTournamentServices.getById(
          room.tournament
        );
      if (tournament instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching tournament.",
          statusCode: 500,
        };
      }

      let registeredPlayersArray = tournament.players;
      let playersSestionIds = tournament.playersSestionIds;
      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        _id: data.playerId,
      });
      if (player instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching player.",
          statusCode: 500,
        };
      }

      if (player) {
        if (registeredPlayersArray.includes(data.playerId)) {
          return {
            status: "success",
            result: null,
            message: "You are already registered for this tournament.",
            statusCode: 200,
          };
        }

        if (tournament.status != "Waiting") {
          return {
            status: "fail",
            result: null,
            message:
              "Tournament Started,You are not allowed to register for this tournament.",
            statusCode: 400,
          };
        }

        if (player.chips >= tournament.entry_fee + tournament.buy_in) {
          let seatAvailable = false;
          let playerCount = room.players.length;
          let allSeatIndex = [];
          for (let i = 0; i < room.players.length; i++) {
            allSeatIndex.push(room.players[i].seatIndex);
          }

          if (playerCount < room.maxPlayers) {
            // let Find Free SeatIndex
            for (let k = 0; k < room.maxPlayers; k++) {
              if (!allSeatIndex.includes(k)) {
                seatAvailable = true;
                data.seatIndex = k;
                break;
              }
            }
          }

          // When Fist User Wants to Push on Table.
          if (allSeatIndex.length == 0) {
            seatAvailable = true;
            data.seatIndex = 0;
          }
          console.log("----------seatAvailable :", seatAvailable);
          console.log(
            "------------------------------------------------------------"
          );

          if (seatAvailable) {

            await Sys.Game.Common.Services.PlayerServices.update(
              data.playerId,
              {
                chips:
                  parseFloat(player.chips) -
                  parseFloat(tournament.entry_fee + tournament.buy_in),
              }
            );


            // push player to tournament database
            registeredPlayersArray.push(data.playerId);

            let date = new Date();
            let timestamp1 = date.getTime();
            let sessionId =
              player.uniqId +
              "-" +
              tournament.tournamentNumber +
              "-" +
              timestamp1;
            playersSestionIds.push(sessionId);
            await Sys.Game.Common.Services.sngTournamentServices.updateTourData(
              {
                _id: room.tournament,
              },
              {
                players: registeredPlayersArray,
                rooms: room.id,
                tournamentTotalChips: eval(
                  tournament.tournamentTotalChips +
                  parseFloat(tournament.buy_in)
                ),
                playersSestionIds: playersSestionIds,
              }
            );

            let traNumber = +new Date();
            let sessionData = {
              sessionId: sessionId,
              uniqId: player.uniqId,
              username: player.username,
              chips: parseFloat(tournament.entry_fee + tournament.buy_in),
              beforeBalance: player.chips,
              previousBalance: player.chips,
              afterBalance: parseFloat(
                player.chips -
                parseFloat(tournament.entry_fee + tournament.buy_in)
              ),
              type: "entry",
              category: "debit",
              user_id: data.playerId,
              transactionNumber: "DE-" + traNumber,
              remark: "Tournament Entry Fee",
              isTournament: "true",
              gameNumber: room.tableNumber,
              gameId: room.tournamentId,
            };
            await Sys.Game.Common.Services.ChipsServices.insertData(
              sessionData
            );

            let transactionData = {
              user_id: player.id,
              username: player.username,
              tableId: tournament.id,
              tableName: tournament.name,
              chips:
                parseFloat(tournament.entry_fee) +
                parseFloat(tournament.buy_in),
              previousBalance: parseFloat(player.chips),
              afterBalance: parseFloat(
                player.chips -
                parseFloat(tournament.entry_fee + tournament.buy_in)
              ),
              category: "debit",
              type: "entry",
              remark: "Joined",
              isTournament: "Yes",
              isGamePot: "no",
            };

            console.log(
              "regular tournament register player transactionData: ",
              transactionData
            );
            await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(
              transactionData
            );

            room.AddPlayer(
              player.id,
              socket.id,
              player.username,
              player.profilePic,
              0,
              tournament.stacks_chips,
              data.seatIndex,
              false,
              false,
              player.isSuperPlayer
            );
            console.log("UPDATED IIFFF", data.pokerGameType);
            room =
              data.pokerGameType == "texas"
                ? await Sys.Game.Sng.Texas.Services.RoomServices.update(room)
                : await Sys.Game.Sng.Omaha.Services.RoomServices.update(room);

            let counter = 0;
            for (let i = 0; i < room.players.length; i++) {
              if (room.players[i].status != "Left") {
                counter++;
              }
            }

            Sys.Log.info("*****************************************************");
            Sys.Log.info("Counter : ", counter);
            console.log("Room ID : ", room.id);
            console.log("Tournament ID_id : ", tournament._id);
            Sys.Log.info("Starting Soon.....");
            Sys.Log.info(
              "*****************************************************"
            );
            if (counter == room.maxPlayers) {
              // room.maxPlayers replace with
              // Check For Tournament Start.
              let srtObj = {
                tournamentId: tournament.id,
                roomId: room.id,
              };
              // console.log("////////////////////////////////////////////");
              // console.log("////////////////////////////////////////////");
              // console.log("////////////////////////////////////////////");
              // console.log("tournament.gameType", tournament.gameType);
              // console.log("////////////////////////////////////////////");
              // console.log("////////////////////////////////////////////");
              // console.log("////////////////////////////////////////////");
              // console.log("tournament.gameType ifff", tournament.gameType);
              // console.log("type", type);

              await Sys.Game.Sng[type.gameType].Controllers.TournamentController.startTournament(srtObj);
            }

            // send tournament list update
            Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(tournament._id, 'sng');
            // send player profile update
            Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(player.id);

            return {
              status: "success",
              result: { roomId: room.id },
              message: "You have successfully registered for the tournament!",
              statusCode: 200,
            };
          } else {
            return {
              status: "fail",
              result: null,
              message: "Seat Not Avilable",
              statusCode: 400,
            };
          }
        } else {
          return {
            status: "fail",
            result: null,
            message: "You don't have sufficient chips to register for this tournament.",
            statusCode: 400,
          };
        }
      } else {
        return {
          status: "fail",
          result: null,
          message: "Player Not Found",
          statusCode: 400,
        };
      }
    } catch (error) {
      console.log("Error in registerSngTournament tournament : ", error);
      return new Error(error);
    }
  },

  sngTournamentPlayers: async function (socket, data) {
    try {
      console.log("sngTournamentPlayers", data);

      let type = await checkSNGRoomType(data.pokerGameType);
      console.log("type", type);

      let room = await Sys.Game.Sng[type.gameType].Services.RoomServices.get(
        data.tournamentId
      );
      if (room instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching room.",
          statusCode: 500,
        };
      }
      let playerDetails = [];
      for (let i = 0; i < room.players.length; i++) {
        let player =
          await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(
            room.players[i].id
          );
        playerDetails.push({
          id: player.id,
          rank: 1,
          name: player.username,
          avatar: player.profilePicId,
          cash: 0,
          winning: 0,
          tableId: 0,
        });
      }
      return {
        status: "success",
        result: playerDetails,
        message: "Tournament Players Details",
      };
    } catch (error) {
      console.log("Error in regular tournament : ", error);
      return new Error(error);
    }
  },

  sngTournamentTables: async function (socket, data) {
    try {
      let type = await checkSNGRoomType(data.pokerGameType);
      console.log("type", type);
      let room = await Sys.Game.Sng[type.gameType].Services.RoomServices.get(
        data.tournamentId
      );
      if (room instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching room.",
          statusCode: 500,
        };
      }

      return {
        status: "success",
        result: {
          roomId: room.id,
          name: room.name,
          tableNumber: room.tableNumber,
          gameNumber: room?.game?.gameNumber || '',
          maxPlayers: room.maxPlayers,
          players: room.players,
          namespaceString:
            room.tableType == "texas"
              ? Sys.Config.Namespace.CashSngTexas
              : room.tableType == "omaha"
                ? Sys.Config.Namespace.CashSngOmaha
                : room.tableType == "PLO5"
                  ? Sys.Config.Namespace.CashSngPLO5
                  : room.tableType == "PLO6"
                    ? Sys.Config.Namespace.CashSngPLO6
                    : "",
          pokerGameType: room.tableType,
          pokerGameFormat: "sng",
          isTournament: true,
        },
        message: "Tournament Tables Details",
      };
    } catch (error) {
      console.log("Error in regular tournament : ", error);
      return new Error(error);
    }
  },

  sngTournamentPayout: async function (socket, data) {
    try {
      let type = await checkSNGRoomType(data.pokerGameType);
      console.log("type", type);
      let room = await Sys.Game.Sng[type.gameType].Services.RoomServices.get(
        data.tournamentId
      );
      if (room instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching room.",
          statusCode: 500,
        };
      }

      console.log("Room ID :", room.tournament);
      let tournament =
        await Sys.Game.Common.Services.sngTournamentServices.getById(
          room.tournament
        );
      if (tournament instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching tournament.",
          statusCode: 500,
        };
      }

      let payoutDetails = [];
      if (tournament.players.length > 0) {
        let payout =
          await Sys.Game.Common.Services.pricePoolServices.getSngPricePooldata(
            {}
          );
        console.log("sng payout", payout);
        if (
          payout &&
          tournament.isFreeRoll == false &&
          tournament.pricePoolType != "custom"
        ) {
          let totalPayout = parseFloat(
            tournament.buy_in * tournament.max_players
          );
          console.log("totalPayout", totalPayout);
          let winnerAmount = {
            position: 1,
            amount: eval(
              parseFloat((totalPayout * payout[0].winner) / 100).toFixed(2)
            ),
          };
          let firstRunnerUp = {
            position: 2,
            amount: eval(
              parseFloat((totalPayout * payout[0].firstRunnerUp) / 100).toFixed(
                2
              )
            ),
          };
          let secondRunnerUp = {
            position: 3,
            amount: eval(
              parseFloat(
                (totalPayout * payout[0].secondRunnerUp) / 100
              ).toFixed(2)
            ),
          };
          payoutDetails.push(winnerAmount, firstRunnerUp, secondRunnerUp);
        } else if (
          payout &&
          tournament.isFreeRoll == false &&
          tournament.pricePoolType == "custom"
        ) {
          let totalPayout = parseFloat(
            parseFloat(payout[0].cust_winner) +
            parseFloat(payout[0].cust_firstRunnerUp) +
            parseFloat(payout[0].cust_secondRunnerUp)
          );
          console.log("totalPayout", totalPayout);
          let winnerAmount = { position: 1, amount: payout[0].cust_winner };
          let firstRunnerUp = {
            position: 2,
            amount: payout[0].cust_firstRunnerUp,
          };
          let secondRunnerUp = {
            position: 3,
            amount: payout[0].cust_secondRunnerUp,
          };
          payoutDetails.push(winnerAmount, firstRunnerUp, secondRunnerUp);
        } else if (payout && tournament.isFreeRoll == true) {
          let totalPayout = parseFloat(
            parseFloat(payout[0].fr_winner) +
            parseFloat(payout[0].fr_firstRunnerUp) +
            parseFloat(payout[0].fr_secondRunnerUp)
          );
          console.log("totalPayout", totalPayout);
          let winnerAmount = { position: 1, amount: payout[0].fr_winner };
          let firstRunnerUp = {
            position: 2,
            amount: payout[0].fr_firstRunnerUp,
          };
          let secondRunnerUp = {
            position: 3,
            amount: payout[0].fr_secondRunnerUp,
          };
          payoutDetails.push(winnerAmount, firstRunnerUp, secondRunnerUp);
        }
      }

      return {
        status: "success",
        result: payoutDetails,
        message: "Tournament Payout Details",
      };
    } catch (error) {
      console.log("Error in regular tournament : ", error);
      return new Error(error);
    }
  },

  sngTournamentBlinds: async function (socket, data) {
    try {
      let type = await checkSNGRoomType(data.pokerGameType);
      console.log("type", type);
      let room = await Sys.Game.Sng[type.gameType].Services.RoomServices.get(
        data.tournamentId
      );
      if (room instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching room.",
          statusCode: 500,
        };
      }

      console.log("Room ID : ", room.tournament);
      let tournament =
        await Sys.Game.Common.Services.sngTournamentServices.getById(
          room.tournament
        );
      console.log("tourblind", tournament);
      if (tournament instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching tournament.",
          statusCode: 500,
        };
      }

      let blinds =
        await Sys.Game.Common.Services.blindLevelsServices.getBlindLevelsData(
          tournament.blindLevels
        );
      console.log("blinds", blinds);

      let blindsDetails = [];
      for (let j = 0; j < blinds[0].blindLevels.length; j++) {
        blindsDetails.push({
          index: j + 1,
          blinds:
            blinds[0].blindLevels[j].minBlind +
            "/" +
            blinds[0].blindLevels[j].maxBlind,
          duaration: tournament.blind_levels_rise_time,
        });
      }

      return {
        status: "success",
        result: blindsDetails,
        message: "Tournament Blinds Details",
      };
    } catch (error) {
      console.log("Error in regular tournament : ", error);
      return new Error(e);
    }
  },

  unRegisterSngTournament: async function (socket, data) {
    try {
      let type = await checkSNGRoomType(data.pokerGameType);
      console.log("type", type);
      let room = await Sys.Game.Sng[type.gameType].Services.RoomServices.get(
        data.tournamentId
      );
      if (room instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching room.",
          statusCode: 500,
        };
      }

      let tournament =
        await Sys.Game.Common.Services.sngTournamentServices.getById(
          room.tournament
        );
      if (tournament instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching tournament.",
          statusCode: 500,
        };
      }

      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        _id: data.playerId,
      });
      if (player instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching player.",
          statusCode: 500,
        };
      }

      let registeredPlayersArray = tournament.players;
      let playersSestionIds = tournament.playersSestionIds;

      if (tournament.status == "Running") {
        if (registeredPlayersArray.includes(data.playerId)) {
          return {
            status: "fail",
            result: null,
            message: "Tournament is started,you can not leave.",
            statusCode: 400,
          };
        }
      }

      if (!registeredPlayersArray.includes(data.playerId)) {
        return {
          status: "success",
          result: { playerId: data.playerId },
          message: "You are not registered in this Tournaments.",
          statusCode: 200,
        };
      }

      if (player) {
        let sesstionId = playersSestionIds.splice(
          registeredPlayersArray.indexOf(data.playerId),
          1
        );
        registeredPlayersArray.splice(
          registeredPlayersArray.indexOf(data.playerId),
          1
        );
        room.players.splice(
          room.players.findIndex((x) => x.id === data.playerId),
          1
        );


        await Sys.App.Services.PlayerServices.FindOneUpdatePlayerData({ _id: player.id }, {
          $inc: {
            chips: parseFloat(tournament.entry_fee + tournament.buy_in)
          }
        }, {
          new: true
        });

        await Sys.Game.Common.Services.sngTournamentServices.updateTourData(
          {
            _id: room.tournament,
          },
          {
            players: registeredPlayersArray,
            rooms: room.id,
            tournamentTotalChips: eval(tournament.tournamentTotalChips - parseFloat(tournament.buy_in)),
            playersSestionIds: playersSestionIds,
          }
        );

        let transactionDataLeft = {
          user_id: player.id,
          username: player.username,
          gameId: tournament.id,
          gameNumber: tournament.name,
          tableId: tournament.id,
          tableName: tournament.name,
          chips:
            parseFloat(tournament.entry_fee) + parseFloat(tournament.buy_in),
          previousBalance: parseFloat(player.chips),
          afterBalance: parseFloat(
            player.chips + parseFloat(tournament.entry_fee + tournament.buy_in)
          ),
          category: "credit",
          type: "entry",
          remark: "Un-Register",
          isTournament: "Yes",
          isGamePot: "no",
        };
        console.log(
          "Player regular tournament unRegister transactionDataLeft: ",
          transactionDataLeft
        );
        await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(
          transactionDataLeft
        );

        let traNumber = +new Date();
        let sessionData = {
          sessionId: sesstionId[0],
          uniqId: player.uniqId,
          user_id: data.playerId,
          username: player.username,
          chips: parseFloat(tournament.entry_fee + tournament.buy_in),
          beforeBalance: parseFloat(player.chips),
          previousBalance: parseFloat(player.chips),
          afterBalance: parseFloat(
            player.chips + parseFloat(tournament.entry_fee + tournament.buy_in)
          ),
          type: "leave",
          category: "credit",
          remark: "Return Entry Fee on tournament leave",
          isTournament: "true",
          gameNumber: room.tableNumber,
          gameId: data.tournamentId,
          transactionNumber: "DEP-" + traNumber,
        };
        await Sys.Game.Common.Services.ChipsServices.insertData(sessionData);

        room = await Sys.Game.Sng[type.gameType].Services.RoomServices.update(
          room
        );

        // send tournament list update
        Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(tournament._id, 'sng');
        // send player profile update
        Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(player.id);

        return {
          status: "success",
          result: { playerId: data.playerId },
          message: "You have successfully unregistered from the tournament.",
          statusCode: 200,
        };
      } else {
        return {
          status: "fail",
          result: null,
          message: "Player Not Found",
          statusCode: 400,
        };
      }
    } catch (error) {
      console.log("Error in UnRegisterSngTournament tournament :", error);
      return new Error(error);
    }
  },

  sngTournamentInfo: async function (socket, data) {
    try {
      let type = await checkSNGRoomType(data.pokerGameType);
      let room = await Sys.Game.Sng[type.gameType].Services.RoomServices.get(
        data.tournamentId
      );
      if (room instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching room.",
          statusCode: 500,
        };
      }

      let tournament =
        await Sys.Game.Common.Services.sngTournamentServices.getById(
          room.tournament
        );
      if (tournament instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Server error fetching tournament.",
          statusCode: 500,
        };
      }

      let isRegistered = false;
      for (let i = 0; i < room.players.length; i++) {
        if (data.playerId == room.players[i].id) {
          isRegistered = true;
        }
      }
      let prizePool = 0;
      if (
        tournament.isFreeRoll ||
        (tournament.isFreeRoll == false && tournament.pricePoolType == "custom")
      ) {
        let payOutRecords =
          await Sys.Game.Common.Services.pricePoolServices.getPricePoolDataSelect(
            {
              isFreeRoll: tournament.isFreeRoll,
              pricePoolType: tournament.pricePoolType,
              minPlayers: { $lte: tournament.players.length },
            }
          );
        if (
          (payOutRecords.length == 0 && tournament.isFreeRoll) ||
          (tournament.isFreeRoll == false &&
            tournament.pricePoolType == "custom")
        ) {
          payOutRecords =
            await Sys.Game.Common.Services.pricePoolServices.getPricePoolData(
              {
                isFreeRoll: tournament.isFreeRoll,
                pricePoolType: tournament.pricePoolType,
              },
              null,
              { sort: { minPlayers: 1 }, limit: 1 }
            );
        }
        prizePool = 0;
        if (payOutRecords[0]) {
          for (let [key, value] of Object.entries(
            payOutRecords[0].toObject()
          )) {
            if (value === 0) {
              break;
            }
            if (key.includes("place_") && value) {
              prizePool += parseFloat(value);
            }
          }
        }
      }

      let responsedata = {
        tournamentId: tournament._id,
        id: room.id,
        isRegistered: isRegistered,
        players: room.players.length,
        registrationStatus: "Open",
        name: room.name,
        gameType: room.limit,
        prizePool:
          tournament.isFreeRoll ||
            (tournament.isFreeRoll == false &&
              tournament.pricePoolType == "custom")
            ? prizePool
            : parseFloat(tournament.buy_in * tournament.max_players),
        stacks: tournament.stacks.minStack + "/" + tournament.stacks.maxStack,
        buyIn: tournament.buy_in + "+" + tournament.entry_fee,
        min_players: room.minPlayers,
        max_players: room.maxPlayers,
        status: tournament.status,
        dateTime: tournament.status,
        reBuy: "No",
        reBuyEnds: "-",
        reBuyLimit: "-",
        namespaceString:
          tournament.gameType == "texas"
            ? Sys.Config.Namespace.CashSngTexas
            : tournament.gameType == "omaha"
              ? Sys.Config.Namespace.CashSngOmaha
              : tournament.gameType == "PLO5"
                ? Sys.Config.Namespace.CashSngPLO5
                : tournament.gameType == "PLO6"
                  ? Sys.Config.Namespace.CashSngPLO6
                  : "",
        pokerGameType: tournament.gameType,
      };

      return {
        status: "success",
        result: responsedata,
        message: "Tournament Details",
      };
    } catch (error) {
      console.error("Error in sng tournament :", error);
      return new Error(error);
    }
  },

  // common
  rejectTournament: async function (socket, data) {
    try {
      // console.log("socket in reject", socket.id, socket);
      socket.leave(data.tournamentId);
      return {
        status: "success",
        result: null,
        message: "Leave Success.",
        statusCode: 200,
      };
    } catch (error) {
      console.error("Error in registerSngTournament tournament :", error);
      return new Error(error);
    }
  },

  // Reguler
  checkRegularTournamentStatus: async function () {
    try {
      const gameTypes = {
        texas: Sys.Game.Reguler.Texas,
        omaha: Sys.Game.Reguler.Omaha,
        PLO5: Sys.Game.Reguler.PLO5,
        PLO6: Sys.Game.Reguler.PLO6,
      };
      // const currentTimeUtc = moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
      const getTournament = await Sys.App.Services.TournamentServices.getByData(
        {
          status: "Waiting",
          tournament_date_time: { $lte: new Date() },
        }
      );

      if (getTournament.length) {
        for (const tournament of getTournament) {
          // const tournamentTime = moment(new Date(tournament.tournament_date_time))
          //   .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
          //   .format();
          //   if (currentTimeUtc >= tournamentTime) {

          //   }
          console.log("Tournament ID", tournament._id);
          // check for players limit,if minimum player is not available revert back entry back
          if (tournament.players.length < tournament.min_players) {
            console.log(
              "/****************************************************/"
            );
            console.log(
              "* Tournament Minimum Player Not Found So Revert Cash."
            );
            console.log(
              "* Tournament Players Length",
              tournament.players.length
            );
            console.log(
              "/****************************************************/"
            );
            await Sys.App.Services.TournamentServices.updateTourData(
              { _id: tournament._id },
              { status: "Cancel" }
            );

            this.refundPlayers(tournament).catch((error) => {
              console.error(
                `error while refund players in tournament ${tournament._id}`,
                error
              );
            });
          } else {
            console.log(
              "/****************************************************/"
            );
            console.log("Tournament Start :", tournament._id);
            console.log(
              "/****************************************************/"
            );
            await Sys.App.Services.TournamentServices.updateTourData(
              { _id: tournament._id },
              { status: "Running" }
            );
            gameTypes[
              tournament.gameType
            ].Controllers.TournamentController.startTournament({
              tournamentId: tournament._id,
            });
          }
        }
      }

      /**
       * Code for late registered players seat assigned
       * First fetch "Running" tournaments then check there are any late registered players.
       * then check all running table in tournament if there are any  seat available assign to player
       * else create new table
       */
      const getRunningTournament =
        await Sys.App.Services.TournamentServices.getTourDataColumns(
          {
            status: "Running",
            // $expr: { $gt: [{ $size: "$lateRegisteredPlayers" }, 0] },
            tournament_date_time: { $lte: new Date() },
          },
          [
            "name",
            "lateRegisteredPlayers",
            "tournament_date_time",
            "stacks_chips",
            "gameType",
            "rooms",
            "table_size",
            "stacks",
            "blindLevels",
            "breakFrequency",
          ]
        );

      if (getRunningTournament.length) {
        console.log(
          "currently running tournaments with late registered players",
          getRunningTournament.length
        );
        for (const tournament of getRunningTournament) {
          if (tournament.lateRegisteredPlayers.length) {
            const lateRegisterLength = tournament.lateRegisteredPlayers.length;
            let seatNotAssignPlayer = [];
            for (let i = 0; i < lateRegisterLength; i++) {
              const player = await gameTypes[
                tournament.gameType
              ].Services.PlayerServices.getById(
                tournament.lateRegisteredPlayers[i]
              );

              // console.log("Player in late register", player.id,' ', player.username);

              // Join Player Socekt To Tournament
              if (Sys.Io.sockets.connected[player.socketId]) {
                Sys.Io.sockets.connected[player.socketId].join(tournament.id);
              }
              const playerObj = {
                id: player.id,
                socketId: player.socketId,
                username: player.username,
                avatar: player.profilePic,
                appid: player.appid,
                chips: tournament.stacks_chips,
                autoBuyin: false,
                isIdeal: false,
                isSuperPlayer: player.isSuperPlayer,
              };
              let seatAssigned = false;
              let totalPlayers = 1;
              const tourlength = tournament.rooms.length;
              for (let i = 0; i < tourlength; i++) {
                const TourRoom = await gameTypes[
                  tournament.gameType
                ].Services.RoomServices.get(tournament.rooms[i]);
                // console.log("Room :", TourRoom.id);
                if (TourRoom.status != "Closed") {
                  let playingPlayers = 0;
                  for (let j = 0; j < TourRoom.players.length; j++) {
                    if (
                      !["Left", "ReBuyIn"].includes(TourRoom.players[j].status)
                    ) {
                      playingPlayers++;
                    }
                  }

                  if (
                    parseFloat(totalPlayers + playingPlayers) <=
                    parseFloat(TourRoom.maxPlayers) &&
                    !Sys.Tournaments[tournament.id].mergingRooms.includes(
                      TourRoom.id
                    )
                  ) {
                    console.log(
                      "Room Total Player :",
                      playingPlayers,
                      " ",
                      TourRoom.id
                    );
                    console.log(
                      "=========================> :",
                      totalPlayers + playingPlayers,
                      " ",
                      TourRoom.id
                    );
                    seatAssigned = true;
                    await gameTypes[
                      tournament.gameType
                    ].Controllers.RoomProcess.joinTournamentRoom(
                      playerObj,
                      TourRoom.id
                    );

                    let playerCount = 0;
                    for (let i = 0; i < TourRoom.players.length; i++) {
                      if (
                        !["Left", "ReBuyIn"].includes(
                          TourRoom.players[i].status
                        )
                      ) {
                        playerCount++;
                      }
                    }

                    let isPasswordProtected = false;
                    if (TourRoom.tablePrivacy == "private") {
                      isPasswordProtected = true;
                    }

                    Sys.Io.to([player.socketId]).emit("LateJoinTournament", {
                      roomId: TourRoom.id,
                      tournamentId: tournament.id,
                      isTournament: true,
                      type: TourRoom.gameType,
                      roomName: TourRoom.name,
                      status: TourRoom.status,
                      smallBlind: TourRoom.smallBlind,
                      bigBlind: TourRoom.bigBlind,
                      stake: TourRoom.smallBlind + "/" + TourRoom.bigBlind,
                      playerCount: playerCount,
                      pot: TourRoom.game != null ? TourRoom.game.pot : 0,
                      maxPlayers: TourRoom.maxPlayers,
                      gameLimit: TourRoom.limit,
                      minBuyIn: TourRoom.minBuyIn,
                      maxBuyIn: TourRoom.maxBuyIn,
                      isPasswordProtected: isPasswordProtected,
                      pokerGameType: TourRoom.tableType,
                      namespaceString:
                        TourRoom.tableType == "texas"
                          ? Sys.Config.Namespace.CashRegularTexas
                          : TourRoom.tableType == "omaha"
                            ? Sys.Config.Namespace.CashRegularOmaha
                            : TourRoom.tableType == "PLO6"
                              ? Sys.Config.Namespace.CashRegularPLO6
                              : Sys.Config.Namespace.CashRegularPLO5,
                      isGPSRestriction: TourRoom.isGPSRestriction,
                      isIPAddressRestriction: TourRoom.isIPAddressRestriction,
                      muck: TourRoom.muck,
                    });

                    await Sys.App.Services.TournamentServices.updateTourData(
                      { _id: tournament.id },
                      {
                        $pull: {
                          lateRegisteredPlayers: player.id,
                        },
                      }
                    );

                    // console.log("Remove player from late register", player.id,' ', player.username, ' ', tourResponse);

                    if (!TourRoom.game && !TourRoom.otherData.startGameCalled) {
                      // let tourRoomPlayerCount = 0;
                      // for (let r = 0; r < TourRoom.players.length; r++) {
                      //   if (TourRoom.players[r].status != "Left") {
                      //     tourRoomPlayerCount++;
                      //   }
                      // }

                      // const OtherRoom = await gameTypes[tournament.gameType].Services.RoomServices.get(tournament.rooms[tournament.rooms.length -1]);

                      // console.log("Getting latest room from tournament for lastbreak level",OtherRoom.id);

                      if (playerCount >= TourRoom.minPlayers) {
                        // TourRoom.lastBreakOnLevel = Sys.Tournaments[tournament.id].lastBreakOnLevel;
                        // TourRoom.currentBlindIndex = Sys.Tournaments[tournament.id].currentBlindLevel -1;
                        TourRoom.StartGame();
                        gameTypes[
                          tournament.gameType
                        ].Controllers.TournamentProcess.startBlindTimer(
                          tournament,
                          [TourRoom.id]
                        );
                      }
                    }

                    // console.log("Player added in room successfully", player.id,' ', player.username, ' ', TourRoom.id);

                    break;
                  }
                }
              }
              // console.log("seatAssigned", seatAssigned);

              /**
               * Late Registration
               */
              // const roomIds = [];
              if (!seatAssigned) {
                seatNotAssignPlayer = tournament.lateRegisteredPlayers.slice(
                  i,
                  lateRegisterLength
                );
                break;
                // console.log("Seat not assigned to in late register", player.id,' ', player.username);
                // let tableMaxPlayer = tournament.table_size;
                // let tableNumber = await Sys.Helper.Poker.randomTableNumber();
                // console.log("tableNumber", tableNumber);
                // let tourmentStack = await Sys.App.Services.StacksServices.getStacksData({_id: tournament.stacks});
                // if (!tourmentStack) {
                //   tourmentStack = {
                //     minStack: 1,
                //     maxStack: 2,
                //   };
                // }
                // const roomObj = {
                //   isTournamentTable: true,
                //   tournamentType: "regular",
                //   tournament: tournament.id,
                //   name: tournament.name,
                //   gameType: tournament.gameType,
                //   smallBlind: Sys.Tournaments[tournament.id].smallBlind,
                //   bigBlind: Sys.Tournaments[tournament.id].bigBlind,
                //   smallBlindIndex: 0,
                //   bigBlindIndex: 0,
                //   minPlayers: 2,
                //   maxPlayers: tableMaxPlayer,
                //   rackPercent: 0,
                //   minBuyIn: 0,
                //   maxBuyIn: 0,
                //   tableNumber: tableNumber,
                //   status: "Waiting",
                //   owner: "admin",
                //   dealer: 0,
                //   turnBet: [],
                //   players: [],
                //   gameWinners: [],
                //   gameLosers: [],
                //   game: null,
                //   currentPlayer: 0,
                //   limit: tournament.limit,
                //   tableType: tournament.gameType,
                //   timerStart: false,
                //   otherData: {},
                //   currentBlindIndex: Sys.Tournaments[tournament.id].currentBlindLevel - 1,
                // };
                // const room = await gameTypes[tournament.gameType].Services.RoomServices.create(roomObj);
                // room.updateAt = new Date().valueOf();
                // room.smallBlindIndex = 0;
                // room.lastBreakOnLevel = Sys.Tournaments[tournament.id].currentBlindLevel;
                // room.bigBlindIndex = 0;
                // if (room) {
                //   await room.AddPlayer(
                //     playerObj.id,
                //     playerObj.socketId,
                //     playerObj.username,
                //     playerObj.avatar,
                //     playerObj.appid,
                //     tournament.stacks_chips,
                //     0,
                //     playerObj.autoBuyin,
                //     playerObj.isIdeal,
                //     playerObj.isSuperPlayer
                //   );
                //   let playerCount = 0;
                //   for (let i = 0; i < room.players.length; i++) {
                //     if (!["Left","ReBuyIn"].includes(room.players[i].status)) {
                //       playerCount++;
                //     }
                //   }

                //   let isPasswordProtected = false;
                //   if (room.tablePrivacy == "private") {
                //     isPasswordProtected = true;
                //   }

                //   Sys.Io.to([player.socketId]).emit("LateJoinTournament", {
                //     roomId: room.id,
                //     tournamentId: tournament.id,
                //     isTournament: true,
                //     type: room.gameType,
                //     roomName: room.name,
                //     status: room.status,
                //     smallBlind: room.smallBlind,
                //     bigBlind: room.bigBlind,
                //     stake: room.smallBlind + "/" + room.bigBlind,
                //     playerCount: playerCount,
                //     pot: room.game != null ? room.game.pot : 0,
                //     maxPlayers: room.maxPlayers,
                //     gameLimit: room.limit,
                //     minBuyIn: room.minBuyIn,
                //     maxBuyIn: room.maxBuyIn,
                //     isPasswordProtected: isPasswordProtected,
                //     pokerGameType: room.tableType,
                //     namespaceString:
                //       room.tableType == "texas"
                //         ? Sys.Config.Namespace.CashRegularTexas
                //         : room.tableType == "omaha"
                //         ? Sys.Config.Namespace.CashRegularOmaha
                //         : room.tableType == "PLO6"
                //         ? Sys.Config.Namespace.CashRegularPLO6
                //         : Sys.Config.Namespace.CashRegularPLO5,
                //     isGPSRestriction: room.isGPSRestriction,
                //     isIPAddressRestriction: room.isIPAddressRestriction,
                //     muck: room.muck,
                //   });
                //   await Sys.App.Services.TournamentServices.updateTourData({_id: tournament.id,},{
                //     $pull : {
                //       lateRegisteredPlayers : player.id
                //     }
                //   });
                //   tournament.rooms.push(room.id);
                //   roomIds.push(room.id);
                //   await gameTypes[tournament.gameType].Services.RoomServices.update(room);
                //   // console.log("Player added in room successfully", player.id,' ', player.username,' ',room.id);
                // }
              }
              // if (roomIds.length) {

              //   const updateTour = {
              //     $push : {
              //       rooms : {$each: roomIds}
              //     }
              //   }
              //   // console.log("Adding new room in tournament document",updateTour);
              //   await Sys.App.Services.TournamentServices.updateTourData({_id: tournament.id,},updateTour);
              // }

              /**
               * Finished Late Registration
               */
            }

            if (seatNotAssignPlayer.length > 0) {
              const rooms =
                await Sys.Game.Common.Controllers.TournamentController.lateRegisterPlayer(
                  tournament,
                  seatNotAssignPlayer
                );
              if (rooms.length) {
                tournament.rooms.push(...rooms);
              }
            }
          }
          // console.log('Sys.Tournaments[tournament.id]',Sys.Tournaments[tournament.id]? true : false );
          // if (Sys.Tournaments[tournament.id]) {
          //   console.log('Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency == 0',Sys.Tournaments[tournament.id].currentBlindLevel % Sys.Tournaments[tournament.id].breakFrequency == 0 );
          //   console.log('Sys.Tournaments[tournament.id].breakLevelTimerZero', Sys.Tournaments[tournament.id].breakLevelTimerZero);
          //   console.log('Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel',Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel);
          //   console.log('Sys.Tournaments[tournament.id].ongoingBreak',Sys.Tournaments[tournament.id].ongoingBreak);
          // }
          //Check for Break
          if (
            Sys.Tournaments[tournament.id] &&
            Sys.Tournaments[tournament.id].currentBlindLevel %
            Sys.Tournaments[tournament.id].breakFrequency ==
            0 &&
            Sys.Tournaments[tournament.id].breakLevelTimerZero &&
            Sys.Tournaments[tournament.id].lastBreakOnLevel <
            Sys.Tournaments[tournament.id].currentBlindLevel &&
            !Sys.Tournaments[tournament.id].ongoingBreak
          ) {
            await gameTypes[
              tournament.gameType
            ].Controllers.TournamentProcess.checkForBreak(tournament);
          }
        }
      }
      return true;
    } catch (error) {
      console.error("Error in regular tournament status change :", error);
      return true;
    }
  },

  lateRegisterPlayer: async (tournament, seatNotAssignPlayer) => {
    try {
      const gameTypes = {
        texas: Sys.Game.Reguler.Texas,
        omaha: Sys.Game.Reguler.Omaha,
        PLO5: Sys.Game.Reguler.PLO5,
        PLO6: Sys.Game.Reguler.PLO6,
      };
      let playerDetails =
        await Sys.Game.Common.Services.PlayerServices.getByData(
          { _id: { $in: seatNotAssignPlayer } },
          {
            socketId: 1,
            id: 1,
            username: 1,
            profilePic: 1,
            appid: 1,
            isSuperPlayer: 1,
          }
        );
      const tableMaxPlayer = tournament.table_size;
      // Create Empty Rooms
      const tableNumber = await Sys.Helper.Poker.randomTableNumber();
      console.log("tableNumber", tableNumber);
      const roomObj = {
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
        maxPlayers: tableMaxPlayer,
        rackPercent: 0,
        minBuyIn: 0,
        maxBuyIn: 0,
        tableNumber: tableNumber,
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
        otherData: {},
        currentBlindIndex: Sys.Tournaments[tournament.id].currentBlindLevel,
      };

      const tournamentRooms = await gameTypes[
        tournament.gameType
      ].Controllers.TournamentProcess.playerDistribution(
        tableMaxPlayer,
        playerDetails.length
      );
      console.log("tournamentRooms", tournamentRooms.length);
      if (tournamentRooms instanceof Error) {
        return false;
      }

      // Push Player in Room;
      const roomIds = [];
      const roomLength = tournamentRooms.length;
      for (let i = 0; i < roomLength; i++) {
        roomObj.tableNumber = await Sys.Helper.Poker.randomTableNumber();
        console.log("roomObj.tableNumber", roomObj.tableNumber);
        const room = await gameTypes[
          tournament.gameType
        ].Services.RoomServices.create(roomObj);
        if (!room) {
          return {
            status: "fail",
            result: room,
            message: "issue with room",
            statusCode: 400,
          };
        }
        // roomIds.push(room.id);

        for (let j = 0; j < tournamentRooms[i].players; j++) {
          if (playerDetails.length > 0) {
            const plr = playerDetails[playerDetails.length - 1];
            if (Sys.Io?.sockets?.connected[plr.socketId]) {
              Sys.Io.sockets.connected[plr.socketId].join(tournament.id);
            }
            // Add Last Player To Room.
            await room.AddPlayer(
              plr.id,
              plr.socketId,
              plr.username,
              plr.profilePic,
              plr.profilePicUrl,
              plr.appid,
              tournament.stacks_chips,
              j,
              false,
              false,
              plr.isSuperPlayer,
              "Waiting"
            );
            let isPasswordProtected = false;
            if (room.tablePrivacy == "private") {
              isPasswordProtected = true;
            }
            Sys.Io.to([plr.socketId]).emit("LateJoinTournament", {
              roomId: room.id,
              tournamentId: tournament.id,
              isTournament: true,
              type: room.gameType,
              roomName: room.name,
              status: room.status,
              smallBlind: room.smallBlind,
              bigBlind: room.bigBlind,
              stake: room.smallBlind + "/" + room.bigBlind,
              playerCount: room.players.length,
              pot: room.game != null ? room.game.pot : 0,
              maxPlayers: room.maxPlayers,
              gameLimit: room.limit,
              minBuyIn: room.minBuyIn,
              maxBuyIn: room.maxBuyIn,
              isPasswordProtected: isPasswordProtected,
              pokerGameType: room.tableType,
              namespaceString:
                room.tableType == "texas"
                  ? Sys.Config.Namespace.CashRegularTexas
                  : room.tableType == "omaha"
                    ? Sys.Config.Namespace.CashRegularOmaha
                    : room.tableType == "PLO6"
                      ? Sys.Config.Namespace.CashRegularPLO6
                      : Sys.Config.Namespace.CashRegularPLO5,
              isGPSRestriction: room.isGPSRestriction,
              isIPAddressRestriction: room.isIPAddressRestriction,
              muck: room.muck,
            });
            // Remove Last Player
            console.log("Player Lenght", playerDetails.length);

            playerDetails.splice(playerDetails.length - 1, 1);
            console.log("After Player Lenght", playerDetails.length);
          }
        }
        await gameTypes[tournament.gameType].Services.RoomServices.update(room);
        roomIds.push(room);
      }
      if (roomIds.length) {
        if (
          !(
            Sys.Tournaments[tournament.id].currentBlindLevel %
            tournament.breakFrequency ==
            0 &&
            Sys.Tournaments[tournament.id].breakLevelTimerZero &&
            Sys.Tournaments[tournament.id].lastBreakOnLevel <
            Sys.Tournaments[tournament.id].currentBlindLevel
          )
        ) {
          for (let i = 0; i < roomIds.length; i++) {
            const room = roomIds[i];
            console.log("Late Register Player Room Started : ", room.id);
            if (room.players.length >= room.minPlayers) {
              // room.lastBreakOnLevel = Sys.Tournaments[tournament.id].currentBlindLevel;
              // room.currentBlindIndex = Sys.Tournaments[tournament.id].currentBlindLevel - 1;
              room.StartGame();
            }
          }
          // module.exports.startBlindTimer(tournament, roomIds);
          gameTypes[
            tournament.gameType
          ].Controllers.TournamentProcess.startBlindTimer(
            tournament,
            roomIds.map((r) => r.id)
          );
        } else {
          roomIds.map((r) => {
            r.roomStatusCheckOnBreak = true;
          });
        }

        await gameTypes[
          tournament.gameType
        ].Services.TournamentServices.updateTourData(
          { _id: tournament.id },
          {
            $push: { rooms: { $each: roomIds.map((r) => r.id) } },
            $pull: {
              lateRegisteredPlayers: { $in: seatNotAssignPlayer },
            },
          }
        );

        // Update tournament leaderboard with late registered players
        // try {
        //   // Get players that were just added
        //   const addedPlayers = [];
        //   for (const room of roomIds) {
        //     for (const player of room.players) {
        //       if (seatNotAssignPlayer.includes(player.id)) {
        //         addedPlayers.push({
        //           id: player.id,
        //           username: player.playerName || player.username
        //         });
        //       }
        //     }
        //   }

        //   if (addedPlayers.length > 0) {
        //     // Update leaderboard with late registered players
        //     await Sys.App.Services.LeaderBoardServices.addLateRegisteredPlayers(
        //       tournament.id,
        //       addedPlayers,
        //       tournament.stacks_chips
        //     );
        //     console.log(`Updated leaderboard with ${addedPlayers.length} late registered players`);
        //   }
        // } catch (leaderboardError) {
        //   console.error("Error updating leaderboard with late registered players:", leaderboardError);
        // }
      }
      return roomIds.map((r) => r.id);
    } catch (error) {
      console.error("Error Late Register Player :", error);
      return [];
    }
  },

  tournamentInfo: async function (socket, data) {
    try {
      let tournament =
        await Sys.Game.Common.Services.TournamentServices.getById(
          data.tournamentId
        );
      if (!tournament || tournament instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Tournament not Found!",
          statusCode: 400,
        };
      }

      let isRegistered = false;
      let registeredPlayersArray = tournament.players;
      if (registeredPlayersArray.includes(data.playerId)) {
        isRegistered = true;
      }

      let TournamentDT = new Date(tournament.tournament_date_time);
      let tournament_time = moment(new Date(tournament.tournament_date_time))
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format();
      let currentTimeUtc = moment()
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format();
      let timeZone = data.timezone;
      let TournamentDateTime;
      if (timeZone) {
        TournamentDateTime = moment(
          tournament.tournament_date_time,
          "DD-MM-YYYY h:mm:ss a"
        )
          .tz(timeZone)
          .format("DD-MM-YYYY h:mm:ss a");
      } else {
        let TournamentDateTimeUtc = moment(
          new Date(tournament.tournament_date_time)
        )
          .tz("UTC")
          .format("DD-MM-YYYY h:mm:ss a");
        TournamentDateTime = TournamentDateTimeUtc + " (UTC)";
      }

      // console.log("time", TournamentDateTime);
      let gameType = "No Limit";
      if (tournament.limit == "limit") {
        gameType = "Limit";
      } else if (tournament.limit == "pot_limit") {
        gameType = "Pot Limit";
      }
      let registrationStatus;
      if (tournament.status == "Waiting") {
        registrationStatus = "Open";
      } else if (["Cancel", "Finished"].includes(tournament.status)) {
        registrationStatus = "Closed";
      } else if (
        currentTimeUtc > tournament_time &&
        Sys.Tournaments[tournament.id] &&
        tournament.late_register >=
        Sys.Tournaments[tournament.id].currentBlindLevel
      ) {
        registrationStatus = "Open";
      } else {
        registrationStatus = "Closed";
      }

      let reBuyData = "NA";
      if (tournament.rebuy_level > 0) {
        if (tournament.rebuy_limit > 0) {
          reBuyData =
            tournament.rebuy_limit + "X / Level " + tournament.rebuy_level;
        } else {
          reBuyData = "Unlimited / Level " + tournament.rebuy_level;
        }
      }

      let addOnData = "NA";
      if (tournament.addon_time > 0) {
        addOnData =
          tournament.addon_buy_in +
          "/" +
          tournament.addon_stacks_chips +
          "/" +
          tournament.addon_time +
          " min";
      }

      let allowRebuy = false;
      if (
        currentTimeUtc > tournament_time &&
        Sys.Tournaments[tournament.id] &&
        !["Cancel", "Finished"].includes(tournament.status) &&
        tournament.rebuy_level >=
        Sys.Tournaments[tournament.id].currentBlindLevel
      ) {
        allowRebuy = tournament.tournamentLosers.includes(data.playerId);
        for (let i = 0; i < tournament.reBuyInPlayers.length; i++) {
          if (tournament.reBuyInPlayers[i].playerId == data.playerId) {
            if (
              tournament.rebuy_limit != 0 &&
              tournament.reBuyInPlayers[i].rebuyTimes >= tournament.rebuy_limit
            ) {
              allowRebuy = false;
            }
            break;
          }
        }
      }

      let prizePool = parseFloat(tournament.tournamentTotalChips);
      if (tournament.status == "Finished") {
        if (tournament.tournamentWinners.length) {
          prizePool = 0;
          for (let i = 0; i < tournament.tournamentWinners.length; i++) {
            prizePool += parseFloat(
              tournament.tournamentWinners[i].winningChips
            );
          }
        }
      }
      if (
        tournament.isFreeRoll ||
        (tournament.isFreeRoll == false && tournament.pricePoolType == "custom")
      ) {
        // let payOutRecords = await Sys.Game.Common.Services.pricePoolServices.getPricePoolDataSelect({ isFreeRoll: tournament.isFreeRoll,pricePoolType:tournament.pricePoolType, minPlayers: { $lte: tournament.players.length } });
        // if (payOutRecords.length == 0 && (tournament.isFreeRoll == true || tournament.isFreeRoll == false && tournament.pricePoolType == "custom")) {
        // 	payOutRecords = await Sys.Game.Common.Services.pricePoolServices.getPricePoolData({ isFreeRoll: tournament.isFreeRoll,pricePoolType:tournament.pricePoolType, }, null, { sort: { minPlayers: 1 }, limit: 1 });
        // }
        let payOutRecords = "";
        if (tournament.pricePoolType == "custom") {
          payOutRecords =
            await Sys.Game.Common.Services.pricePoolServices.getPricePoolDataSelect(
              {
                isFreeRoll: tournament.isFreeRoll,
                pricePoolType: tournament.pricePoolType,
                minPlayers: tournament.min_players,
                maxPlayers: tournament.max_players,
              }
            );
        } else {
          payOutRecords =
            await Sys.Game.Common.Services.pricePoolServices.getPricePoolDataSelect(
              {
                isFreeRoll: tournament.isFreeRoll,
                pricePoolType: tournament.pricePoolType,
                minPlayers: { $lte: tournament.min_players },
                maxPlayers: { $gte: tournament.max_players },
              }
            );
        }
        prizePool = 0;
        if (payOutRecords[0]) {
          for (let [key, value] of Object.entries(
            payOutRecords[0].toObject()
          )) {
            if (value === 0) {
              break;
            }
            if (key.includes("place_") && value) {
              prizePool += parseFloat(value);
            }
          }
        }
      }

      let remainRebuySec = 0;
      if (allowRebuy) {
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
        allowRebuy = false;
      }

      if(allowRebuy && remainRebuySec <= 1){
        allowRebuy = false;
      }

      let responseData = {
        id: tournament.id,
        players: tournament.players.length,
        isRegistered: isRegistered,
        registrationStatus: registrationStatus,
        name: tournament.name,
        gameType: gameType,
        prizePool: prizePool,
        stacks: tournament.stacks.minStack + "/" + tournament.stacks.maxStack,
        buyIn: tournament.buy_in + " + " + tournament.entry_fee,
        entry_Fee: tournament.entry_fee,
        buy_In: tournament.buy_in,
        min_players: tournament.min_players,
        max_players: tournament.max_players,
        status: tournament.status,
        dateTime: TournamentDateTime,
        reBuy: reBuyData,
        addOn: addOnData,
        namespaceString:
          tournament.gameType == "texas"
            ? Sys.Config.Namespace.CashRegularTexas
            : tournament.gameType == "omaha"
              ? Sys.Config.Namespace.CashRegularOmaha
              : tournament.gameType == "PLO5"
                ? Sys.Config.Namespace.CashRegularPLO5
                : tournament.gameType == "PLO6"
                  ? Sys.Config.Namespace.CashRegularPLO6
                  : "",
        allowRebuy: allowRebuy,
        remainRebuySec: remainRebuySec,
        rebuyAmount: tournament?.rebuy_level > 0 ? tournament.re_buy.toString() : "NA",
        pokerGameType: tournament.gameType,
      };

      return {
        status: "success",
        result: responseData,
        message: "Tournament Details",
      };
    } catch (error) {
      console.error("Error in regular tournament :", error);
      return new Error(error);
    }
  },

  tournamentPlayers: async function (socket, data) {
    try {
      let tournament =
        await Sys.Game.Common.Services.TournamentServices.getById(
          data.tournamentId
        );
      if (!tournament) {
        return {
          status: "fail",
          result: null,
          message: "Tournament not Found!",
          statusCode: 400,
        };
      }
      let playerDetails = [];

      if (tournament.status == "Finished") {
        let rankId = 0;
        if (tournament.tournamentWinners) {
          for (let i = 0; i < tournament.tournamentWinners.length; i++) {
            rankId = rankId + 1;
            // console.log("rankId", rankId);
            playerDetails.push({
              id: tournament.tournamentWinners[i].id,
              rank: rankId,
              name: tournament.tournamentWinners[i].username,
              avatar: tournament.tournamentWinners[i].avatar,
              cash: tournament.tournamentWinners[i].winningChips,
              winning: tournament.tournamentWinners[i].winningChips,
              tableId: 0,
            });
          }
        }

        if (tournament.tournamentLosers) {
          // console.log("looser length", tournament.tournamentLosers.length);
          for (let j = tournament.tournamentLosers.length - 1; j >= 0; j--) {
            rankId = rankId + 1;
            // console.log("rankid", tournament.tournamentLosers[j], rankId);
            let player =
              await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(
                tournament.tournamentLosers[j]
              );
            playerDetails.push({
              id: player.id,
              rank: rankId,
              name: player.username,
              avatar: player.profilePicId,
              cash: 0,
              winning: 0,
              tableId: 0,
            });
          }
        }
      } else {
        for (let i = 0; i < tournament.players.length; i++) {
          let player =
            await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(
              tournament.players[i]
            );
          if (player) {
            playerDetails.push({
              id: player._id,
              rank: 0,
              name: player.username,
              avatar: player.profilePicId,
              cash: 0,
              winning: 0,
              tableId: 0,
            });
          }
        }
      }

      return {
        status: "success",
        result: playerDetails,
        message: "Tournament Players Details",
      };
    } catch (error) {
      console.error("Catched error in tournamentPlayers :", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
      };
    }
  },

  tournamentTables: async function (socket, data) {
    try {
      let tournament =
        await Sys.Game.Common.Services.TournamentServices.getById(
          data.tournamentId
        );
      if (!tournament) {
        return {
          status: "fail",
          result: null,
          message: "Tournament not Found!",
          statusCode: 400,
        };
      }

      let roomDetails = [];
      for (let i = 0; i < tournament.rooms.length; i++) {
        let room = null;
        if (tournament.gameType == "texas") {
          room = await Sys.Game.Reguler.Texas.Services.RoomServices.get(
            tournament.rooms[i]
          );
        } else if (tournament.gameType == "omaha") {
          room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(
            tournament.rooms[i]
          );
        } else if (tournament.gameType == "PLO6") {
          room = await Sys.Game.Reguler.PLO6.Services.RoomServices.get(
            tournament.rooms[i]
          );
        } else {
          room = await Sys.Game.Reguler.PLO5.Services.RoomServices.get(
            tournament.rooms[i]
          );
        }

        if (room && room.status != "Closed") {
          roomDetails.push({
            roomId: room.id,
            tableNumber: room.tableNumber,
            gameNumber: room?.game?.gameNumber || '',
            tournamentId: tournament.id,
            playerCount: room?.players?.filter(p => p.status === "Playing")?.length,
            name: room.name,
            roomName: `${room.name} #${room.tableNumber}`,
            maxPlayers: room.maxPlayers,
            stake: `${room.smallBlind}/${room.bigBlind}`,
            // players: room.players,
            namespaceString:
              tournament.gameType == "texas"
                ? Sys.Config.Namespace.CashRegularTexas
                : tournament.gameType == "omaha"
                  ? Sys.Config.Namespace.CashRegularOmaha
                  : tournament.gameType == "PLO6"
                    ? Sys.Config.Namespace.CashRegularPLO6
                    : Sys.Config.Namespace.CashRegularPLO5,
            pokerGameType: tournament.gameType,
            type: tournament.gameType,
            pokerGameFormat: "tournament",
            isTournament: true,
          });
        }
      }

      return {
        status: "success",
        result: roomDetails,
        message: "Tournament Tables Details",
      };
    } catch (error) {
      console.error("Catched error in tournamentTables :", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
      };
    }
  },

  tournamentPayout: async function (socket, data) {
    try {
      const tournament =
        await Sys.Game.Common.Services.TournamentServices.getById(
          data.tournamentId
        );
      if (!tournament) {
        return {
          status: "fail",
          result: null,
          message: "Tournament not Found!",
          statusCode: 400,
        };
      }

      let payOutRecords = "";
      if (tournament.pricePoolType == "custom") {
        payOutRecords =
          await Sys.Game.Common.Services.pricePoolServices.getPricePoolDataSelect(
            {
              isFreeRoll: tournament.isFreeRoll,
              pricePoolType: tournament.pricePoolType,
              minPlayers: tournament.min_players,
              maxPlayers: tournament.max_players,
            }
          );
      } else {
        payOutRecords =
          await Sys.Game.Common.Services.pricePoolServices.getPricePoolDataSelect(
            {
              isFreeRoll: tournament.isFreeRoll,
              pricePoolType: tournament.pricePoolType,
              minPlayers: { $lte: tournament.min_players },
              maxPlayers: { $gte: tournament.max_players },
            }
          );
      }

      // let payOutRecords = await Sys.Game.Common.Services.pricePoolServices.getPricePoolDataSelect({isFreeRoll: tournament.isFreeRoll,pricePoolType:tournament.pricePoolType , minPlayers : { $lte:  tournament.players.length} });
      // console.log("payout records", payOutRecords.length);
      // if(payOutRecords.length == 0 && (tournament.isFreeRoll == true || tournament.isFreeRoll == false && tournament.pricePoolType == "custom")){
      // 	payOutRecords = await Sys.Game.Common.Services.pricePoolServices.getPricePoolData({isFreeRoll: tournament.isFreeRoll,pricePoolType:tournament.pricePoolType }, null, { sort: {minPlayers: 1}, limit:1 } );
      // }
      let playoutDetails = [];

      if (payOutRecords[0]) {
        let prisePoolArray = [];
        for (let [key, value] of Object.entries(payOutRecords[0].toObject())) {
          if (value === 0) {
            break;
          }
          if (key.includes("place_")) {
            prisePoolArray.push({
              key: key,
              value: value,
            });
          }
        }

        let playout = [];
        for (let i = 0; i < prisePoolArray.length; i++) {
          const expArry = prisePoolArray[i].key.split("place_");
          if (expArry[1].includes("_")) {
            let subArry = expArry[1].split("_");
            for (let j = subArry[0]; j <= subArry[1]; j++) {
              playout.push(prisePoolArray[i].value);
            }
          } else {
            playout.push(prisePoolArray[i].value);
          }
        }


        if (
          tournament.isFreeRoll == true ||
          (tournament.isFreeRoll == false &&
            tournament.pricePoolType == "custom")
        ) {
          for (let i = 0; i < playout.length; i++) {
            if (playout[i] > 0) {
              playoutDetails.push({
                position: i + 1,
                amount: parseFloat(playout[i]).toFixed(2),
              });
            }
          }
        } else {
          if (tournament.status == "Finished") {
            if (tournament.tournamentWinners) {
              for (let i = 0; i < tournament.tournamentWinners.length; i++) {
                playoutDetails.push({
                  position: i + 1,
                  amount: tournament.tournamentWinners[i].winningChips,
                });
              }
            }
          } else {
            let totalPayout = parseFloat(tournament.tournamentTotalChips);
            for (let i = 0; i < playout.length; i++) {
              if (playout[i] > 0) {
                playoutDetails.push({
                  position: i + 1,
                  amount: eval(
                    parseFloat((totalPayout * playout[i]) / 100).toFixed(2)
                  ),
                });
              }
            }
          }
        }
      }
      // console.log("playout details", playoutDetails);

      return {
        status: "success",
        result: playoutDetails,
        message: "Tournament Payout Details",
      };
    } catch (error) {
      console.error("Catched error in tournamentPayout :", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
      };
    }
  },

  tournamentBlinds: async function (socket, data) {
    try {
      const tournament =
        await Sys.Game.Common.Services.TournamentServices.getById(
          data.tournamentId
        );
      if (!tournament) {
        return {
          status: "fail",
          result: null,
          message: "Tournament not Found!",
          statusCode: 400,
        };
      }
      // console.log("tourblind", tournament);

      const blinds =
        await Sys.Game.Common.Services.blindLevelsServices.getBlindLevelsData(
          tournament.blindLevels
        );
      // console.log("blinds", blinds);

      const blindsDetails = [];
      for (let j = 0; j < blinds[0].blindLevels.length; j++) {
        blindsDetails.push({
          index: j + 1,
          blinds:
            blinds[0].blindLevels[j].minBlind +
            "/" +
            blinds[0].blindLevels[j].maxBlind,
          duaration: tournament.blind_levels_rise_time,
        });
      }

      return {
        status: "success",
        result: blindsDetails,
        message: "Tournament Blinds Details",
      };
    } catch (error) {
      console.error("Catched error in tournamentBlinds :", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
      };
    }
  },

  searchTournamentLobby: async function (socket, data) {
    try {
      // console.log("data :", data.stacks);
      let query = {
        status: { $ne: "Closed" },
      };

      if (data.game.toLowerCase() != "all") {
        query.game = data.game;
      }
      if (data.pokerGameType.toLowerCase() == "sng") {
        return await Sys.Game.Common.Controllers.TournamentController.listSngRooms(
          socket,
          data
        );
      } else if (data.pokerGameType.toLowerCase() != "all") {
        query.gameType = data.pokerGameType;
      }

      if (data.stacks.toLowerCase() != "all") {
        let stac = data.stacks.split("/");
        let stacks =
          await Sys.Game.Common.Services.StacksServices.getStacksData({
            minStack: stac[0],
            maxStack: stac[1],
          });
        query.stacks = stacks.id;
      }
      query.isDelete = false;
      const player =
        await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData({
          _id: data.playerId,
        });
      if (player) {
        query.isCashGame = player.isCash;
        const tournaments =
          await Sys.Game.Common.Services.TournamentServices.getByData(query);
        if (tournaments) {
          const result = [];
          let currentTimeUtc = moment()
            .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
            .format();
          //console.log("UTC time", currentTimeUtc)
          tournaments.forEach(function (tournament) {
            let dateTime = "Started";
            //let date1 = new Date() // 10:20 is 11 mins
            //let tournamentDate = new Date(tournament.tournament_date_time); // 10:09 to
            let tournamentDate = moment(
              new Date(tournament.tournament_date_time)
            )
              .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
              .format();
            //console.log("tournament date admin", tournamentDate)
            if (currentTimeUtc <= tournamentDate) {
              let one_day = 1000 * 60 * 60 * 24;
              // Convert both dates to milliseconds
              let currentTimeUtc_ms = moment()
                .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
                .format("x");
              let tournamentDate_ms = moment(
                new Date(tournament.tournament_date_time)
              )
                .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
                .format("x");

              // Calculate the difference in milliseconds
              let difference_ms = tournamentDate_ms - currentTimeUtc_ms;
              // console.log("timediff", difference_ms);
              if (difference_ms >= 0) {
                //take out milliseconds
                difference_ms = difference_ms / 1000;
                let seconds = Math.floor(difference_ms % 60);
                difference_ms = difference_ms / 60;
                let minutess = Math.floor(difference_ms % 60);
                difference_ms = difference_ms / 60;
                let hours = Math.floor(difference_ms % 24);
                let days = Math.floor(difference_ms / 24);
                dateTime =
                  days + "D " + hours + "H " + minutess + "M " + seconds + "S";
                // console.log("tournament time", dateTime);
              }
            }
            let type = "PLO5";
            console.log("type", tournament.gameType, tournament.limit);
            if (tournament.gameType == "texas" && tournament.limit == "limit") {
              type = "LH";
            } else if (
              tournament.gameType == "texas" &&
              tournament.limit == "no_limit"
            ) {
              type = "NLH";
            } else if (
              tournament.gameType == "texas" &&
              tournament.limit == "pot_limit"
            ) {
              type = "PLH";
            } else if (
              tournament.gameType == "omaha" &&
              tournament.limit == "pot_limit"
            ) {
              type = "PLO";
            } else if (
              tournament.gameType == "omaha" &&
              tournament.limit == "no_limit"
            ) {
              type = "NLO";
            } else if (
              tournament.gameType == "omaha" &&
              tournament.limit == "limit"
            ) {
              type = "LO";
            } else if (tournament.gameType == "PLO6") {
              type = "PLO6";
            }

            let joinButton = false;
            // console.log(
            //   'tournament.status == "Running"',
            //   tournament.status == "Running"
            // );
            // console.log('tournament.players.indexOf(data.playerId)', tournament.players.indexOf(data.playerId));
            // console.log('tournament.tournamentLosers.indexOf(data.playerId)', tournament.tournamentLosers.indexOf(data.playerId));
            if (
              tournament.status == "Running" &&
              tournament.players.indexOf(data.playerId) >= 0 &&
              tournament.tournamentLosers.indexOf(data.playerId) < 0
            ) {
              joinButton = true;
            }

            result.push({
              type: type,
              tournamentId: tournament.id,
              name: tournament.name,
              buyIn: tournament.buy_in + "+" + tournament.entry_fee,
              status: tournament.status,
              isJoinable: joinButton,
              players: tournament.players.length,
              dateTime: dateTime,
              tournamentStartTime: tournament.tournament_date_time,
              namespaceString:
                tournament.gameType == "texas"
                  ? Sys.Config.Namespace.CashRegularTexas
                  : tournament.gameType == "omaha"
                    ? Sys.Config.Namespace.CashRegularOmaha
                    : tournament.gameType == "PLO6"
                      ? Sys.Config.Namespace.CashRegularPLO6
                      : Sys.Config.Namespace.CashRegularPLO5,
              pokerGameType: tournament.gameType,
              pokerGameFormat: "tournament",
            });
          });

          if (result.length) {
            result.sort((a, b) => {
              const timeDiff =
                new Date(a.tournamentStartTime) -
                new Date(b.tournamentStartTime);

              if (a.status === "Running" && b.status !== "Running") {
                return -1;
              } else if (a.status !== "Running" && b.status === "Running") {
                return 1;
              }

              if (a.status === "Waiting" && b.status !== "Waiting") {
                return -1;
              } else if (a.status !== "Waiting" && b.status === "Waiting") {
                return 1;
              }

              return timeDiff;
            });
          }

          return {
            status: "success",
            result: result,
            message: "Tournament List Result.",
            statusCode: 200,
          };
        }
        return {
          status: "fail",
          result: null,
          message: "No Tournaments Found!",
          statusCode: 401,
        };
      } else {
        return {
          status: "fail",
          result: null,
          message: "No Player Found!",
          statusCode: 401,
        };
      }
    } catch (e) {
      console.error("Error in searchTournamentLobby :", e);
      return new Error(e);
    }
  },

  // Register Tournament
  registerTournament: async function (socket, data) {
    try {
      const tournament = await Sys.App.Services.TournamentServices.getTourData({
        _id: data.tournamentId,
        isDelete: false,
      });
      console.log("tournament:::::::::::::::::::::::::", tournament.id);
      if (!tournament) {
        return createResponse("fail", "Tournament Not Found", 400);
      }

      if (tournament.players.includes(data.playerId)) {
        return createResponse(
          "success",
          "You are already registered for this tournament."
        );
      }

      const player =
        await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData({
          _id: data.playerId,
        });

      if (!player) {
        return createResponse("fail", "Player Not Found", 400);
      }

      if (player.isCash !== tournament.isCashGame) {
        return createResponse(
          "fail",
          "You are not allowed to register for this tournament",
          400
        );
      }

      if (!tournament.allowRegister) {
        return createResponse(
          "fail",
          "Late Registration is not started, Come back later.",
          400
        );
      }

      const currentTimeUtc = moment()
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format();
      const tournamentRegisterTime = moment(
        new Date(tournament.register_from_date_time)
      )
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format();
      const tournamentTime = moment(new Date(tournament.tournament_date_time))
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format();

      if (currentTimeUtc <= tournamentRegisterTime) {
        return createResponse("fail", "Registration is not started.", 400);
      }

      if (
        currentTimeUtc > tournamentTime &&
        Sys.Tournaments[tournament.id] &&
        tournament.late_register >=
        Sys.Tournaments[tournament.id].currentBlindLevel
      ) {
        return await handleLateRegistration(player, tournament, data);
      } else if (currentTimeUtc > tournamentTime) {

        let msg = "Tournament has started. You cannot register."
        if (tournament.status == "Finished") {
          msg = "Tournament has finished.";
        } else if (tournament.status == "Cancel") {
          msg = "Tournament has been cancelled.";
        }
        return createResponse(
          "fail",
          msg,
          400
        );
      }

      return await handleRegularRegistration(player, tournament, data);
    } catch (error) {
      console.error("Catched Error in registerTournament :", error);
      return createResponse("fail", "Server Error");
    }
  },

  // Un RegisterTournament
  unRegisterTournament: async function (socket, data) {
    try {
      const { tournamentId, playerId } = data;
      const tournament = await Sys.App.Services.TournamentServices.getTourData({
        _id: tournamentId,
      });
      if (!tournament) {
        return {
          status: "fail",
          result: null,
          message: "Tournament not found.",
          statusCode: 400,
        };
      }
      const tournamentTime = moment(tournament.tournament_date_time)
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format();
      const currentTimeUtc = moment()
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format();

      const player =
        await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData({
          _id: playerId,
        });
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player not found.",
          statusCode: 400,
        };
      }
      const { players: registeredPlayersArray, playersSestionIds } = tournament;

      const playerIndex = registeredPlayersArray.indexOf(playerId);
      if (playerIndex !== -1) {
        if (currentTimeUtc >= tournamentTime) {
          return {
            status: "fail",
            result: null,
            message: "Tournament is started, You can not leave.",
            statusCode: 400,
          };
        } else {
          const sessionId = playersSestionIds.splice(playerIndex, 1)[0];
          registeredPlayersArray.splice(playerIndex, 1);

          const transactionDataLeft = {
            user_id: player.id,
            username: player.username,
            gameId: tournament.id,
            gameNumber: tournament.name,
            tableId: tournament.id,
            tableName: tournament.name,
            chips:
              parseFloat(tournament.entry_fee) + parseFloat(tournament.buy_in),
            previousBalance: parseFloat(player.chips),
            afterBalance:
              parseFloat(player.chips) +
              parseFloat(tournament.entry_fee) +
              parseFloat(tournament.buy_in),
            category: "credit",
            type: "entry",
            remark: "Un-Register",
            isTournament: "Yes",
            isGamePot: "no",
          };

          console.log(
            "Player regular tournament unRegister transactionDataLeft: ",
            transactionDataLeft
          );
          await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(
            transactionDataLeft
          );


          // Add entry fee to player chips
          await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
            { _id: playerId },
            {
              chips:
                parseFloat(player.chips) +
                parseFloat(tournament.entry_fee) +
                parseFloat(tournament.buy_in),
            }
          );


          // Remove player from tournament database
          console.log(
            "tournament.tournamentTotalChips",
            tournament.tournamentTotalChips
          );

          await Sys.App.Services.TournamentServices.updateTourData(
            { _id: tournamentId },
            {
              players: registeredPlayersArray,
              playersSestionIds: playersSestionIds,
              tournamentTotalChips:
                tournament.tournamentTotalChips -
                parseFloat(tournament.buy_in - tournament.knockout_bounty),
            }
          );

          const traNumber = Date.now();
          const sessionData = {
            sessionId: sessionId,
            uniqId: player.uniqId,
            user_id: playerId,
            username: player.username,
            chips:
              parseFloat(tournament.entry_fee) + parseFloat(tournament.buy_in),
            beforeBalance: parseFloat(player.chips),
            previousBalance: parseFloat(player.chips),
            afterBalance:
              parseFloat(player.chips) +
              parseFloat(tournament.entry_fee) +
              parseFloat(tournament.buy_in),
            type: "leave",
            category: "credit",
            remark: "Return Entry Fee on tournament leave",
            isTournament: "true",
            gameNumber: tournamentId,
            gameId: tournamentId,
            transactionNumber: "DEP-" + traNumber,
          };
          await Sys.Game.Common.Services.ChipsServices.insertData(sessionData);

          // send tournament list update
          Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(tournamentId, 'regular');
          // send player profile update
          Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(playerId);

          return {
            status: "success",
            result: { playerId: playerId },
            message: "You have successfully unregistered from the tournament.",
          };
        }
      } else {
        return {
          status: "fail",
          result: null,
          message: "You are not registered for this tournament.",
          statusCode: 400,
        };
      }
    } catch (error) {
      console.error("Error in unRegisterTournament:", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
      };
    }
  },

  // Join tournament
  joinTournament: async function (socket, data) {
    try {
      let isRegularTournament = true;
      if (data.tournamentType == "sng") {
        isRegularTournament = false;
        tournament =
          await Sys.Game.Common.Services.sngTournamentServices.getTourData({
            _id: data.tournamentId,
          });
      } else {
        tournament =
          await Sys.Game.Common.Services.TournamentServices.getTourData({
            _id: data.tournamentId,
          });
      }
      if (!tournament) {
        return {
          status: "fail",
          result: null,
          message:
            tournament instanceof Error
              ? tournament.message
              : "Tournament not found",
          statusCode: 401,
        };
      }
      // console.log("tournament", tournament);

      const gameType = tournament.gameType;
      const joinTournamentFunction = getJoinTournamentFunction(
        isRegularTournament,
        gameType
      );
      const room = await joinTournamentFunction(data);
      if (room instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: room.message,
          statusCode: 401,
        };
      }

      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not found!",
          statusCode: 401,
        };
      }

      // console.log("Room ID:", room.id);

      const namespaceString = getNamespaceString(
        isRegularTournament,
        room.tableType,
        gameType
      );

      socket.leave(data.tournamentId);

      return {
        status: "success",
        message: "Player Room Joined successfully.",
        result: {
          roomId: room.id,
          namespaceString: namespaceString,
          pokerGameType: room.tableType,
          pokerGameFormat: "tournament",
          isTournament: true,
        },
      };
    } catch (error) {
      console.error("Error in JoinRoom:", error);
      return new Error("Error in JoinRoom", error);
    }
  },

  // My Tournamte
  myTournament: async function (socket, data) {
    try {
      let query = {
        players: { $in: data.playerId },
      };

      // Fetch regular tournaments
      let tournaments =
        await Sys.Game.Common.Services.TournamentServices.getByData(query, {
          gameType: 1,
          limit: 1,
          name: 1,
          buy_in: 1,
          status: 1,
          players: 1,
          tournament_date_time: 1,
          tournamentNumber: 1,
        });
      if (!tournaments || tournaments instanceof Error) tournaments = [];

      // Fetch SNG tournaments
      let sngTournaments =
        await Sys.Game.Common.Services.sngTournamentServices.getBySelectedData(
          query,
          {
            gameType: 1,
            game: 1,
            name: 1,
            buy_in: 1,
            status: 1,
            players: 1,
            tournamentNumber: 1,
          }
        );
      if (!sngTournaments || sngTournaments instanceof Error)
        sngTournaments = [];

      // Combine tournaments
      let allTournaments = tournaments.concat(sngTournaments);

      // Map over tournaments to create the result array
      let result = allTournaments.map((tournament) => {
        let type;
        const gameType = tournament.gameType;
        const limit = tournament.game || tournament.limit;

        switch (gameType) {
          case "texas":
            type =
              limit === "limit" ? "LH" : limit === "no_limit" ? "NLH" : "PLH";
            break;
          case "omaha":
            type =
              limit === "no_limit" ? "NLO" : limit === "limit" ? "LO" : "PLO";
            break;
          case "PLO5":
            type = "PLO5";
            break;
          case "PLO6":
            type = "PLO6";
            break;
          default:
            type = "PLO5";
        }

        return {
          type: type,
          name: tournament.name,
          buyIn: tournament.buy_in,
          status: tournament.status,
          players: tournament.players.length,
          id: tournament.tournamentNumber,
          dateTime: tournament.tournament_date_time
            ? moment(new Date(tournament.tournament_date_time))
              .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
              .format()
            : "Sit N' Go",
        };
      });

      return {
        status: "success",
        message: "Tournaments retrieved successfully.",
        result: {
          tournaments: result,
        },
      };
    } catch (err) {
      console.error("Error in myTournament : ", err);
      return new Error("Error in myTournament", err);
    }
  },

  joinTournamentRoom: async function (socket, data) {
    try {
      const player = await Sys.Game.Common.Services.PlayerServices.getOneByData(
        { _id: data.playerId },
        { isCash: 1 }
      );

      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Invalid Player",
        };
      }
      let tournament;
      if (data.tournamentType == "sng") {
        tournament =
          await Sys.Game.Common.Services.sngTournamentServices.getTourData({
            _id: data.tournamentId,
            isCashGame: player.isCash,
          });
      } else {
        tournament =
          await Sys.Game.Common.Services.TournamentServices.getTourData({
            _id: data.tournamentId,
            isCashGame: player.isCash,
          });
      }
      if (!tournament || tournament instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Tournament not found",
        };
      }

      if (tournament.status !== "Running") {
        return {
          status: "fail",
          result: null,
          message: `Tournament is ${tournament.status}`,
        };
      }

      if (!tournament.players.includes(data.playerId)) {
        return {
          status: "fail",
          result: null,
          message: "You have not registered for the tournament",
        };
      }

      if (tournament.tournamentLosers.includes(data.playerId)) {
        return {
          status: "fail",
          result: null,
          message: "You have lost the tournament",
        };
      }

      const type = await checkSNGRoomType(tournament.gameType);
      let roomObj = null;

      console.log("tournament.rooms", tournament.rooms);
      for (const roomId of tournament.rooms) {
        const basePath = data.tournamentType == "sng" ? Sys.Game.Sng : Sys.Game.Reguler;
        const room = await basePath[type.gameType].Services.RoomServices.get(roomId);
        if (room.status === "Closed") continue;

        const playerData = room.players.find((p) => p.id === data.playerId);
        // console.log("playerData", playerData);
        if (
          playerData &&
          playerData.status !== "Left" &&
          playerData.status !== "ReBuyIn"
        ) {
          const playerCount = room.players.filter(
            (p) => p.status !== "Left"
          ).length;
          const isPasswordProtected = room.tablePrivacy === "private";
          let namespace = ''
          if (data.tournamentType == 'sng') {
            namespace = room.tableType === "texas"
              ? Sys.Config.Namespace.CashSngTexas
              : room.tableType === "omaha"
                ? Sys.Config.Namespace.CashSngOmaha
                : tournament.gameType === "PLO6"
                  ? Sys.Config.Namespace.CashSngPLO6
                  : Sys.Config.Namespace.CashSngPLO5
          } else {
            namespace = room.tableType === "texas"
              ? Sys.Config.Namespace.CashRegularTexas
              : room.tableType === "omaha"
                ? Sys.Config.Namespace.CashRegularOmaha
                : tournament.gameType === "PLO6"
                  ? Sys.Config.Namespace.CashRegularPLO6
                  : Sys.Config.Namespace.CashRegularPLO5
          }
          // console.log('namespacebro',namespace);

          roomObj = {
            roomId: room.id,
            tournamentId: tournament.id,
            isTournament: true,
            type: room.gameType,
            roomName: room.name,
            status: room.status,
            smallBlind: room.smallBlind,
            bigBlind: room.bigBlind,
            stake: `${room.smallBlind}/${room.bigBlind}`,
            playerCount: playerCount,
            pot: room.game ? room.game.pot : 0,
            maxPlayers: room.maxPlayers,
            gameLimit: room.limit,
            minBuyIn: room.minBuyIn,
            maxBuyIn: room.maxBuyIn,
            isPasswordProtected: isPasswordProtected,
            pokerGameType: room.tableType,
            namespaceString: namespace,
            isGPSRestriction: room.isGPSRestriction,
            isIPAddressRestriction: room.isIPAddressRestriction,
            muck: room.muck,
          };
          break;
        }
      }

      return roomObj
        ? {
          status: "success",
          result: roomObj,
          message: "Tournament room found for the player",
        }
        : {
          status: "fail",
          result: null,
          message: "You are not allocated any table till now",
        };
    } catch (error) {
      console.error("Error in joinTournamentRoom:", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
      };
    }
  },

  staticTournament: async function (socket, data) {
    try {
      const query = {
        notification: "staticTournament",
        status: { $ne: "Closed" },
        isDelete: false,
      };

      const player =
        await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData({
          _id: data.playerId,
        });
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player not found",
          statusCode: 404,
        };
      }

      query.isCashGame = player.isCash;
      const tournaments =
        await Sys.Game.Common.Services.TournamentServices.getByData(query);

      if (!tournaments || !tournaments.length || tournaments instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "No Tournament Found",
          statusCode: 404,
        };
      }

      const currentTimeUtc = moment().tz(
        Intl.DateTimeFormat().resolvedOptions().timeZone
      );
      const result = tournaments.map(async (tournament) => {
        let dateTime = "Started";
        let dueSeconds = 0;

        const tournamentDate = moment(
          new Date(tournament.tournament_date_time)
        ).tz(Intl.DateTimeFormat().resolvedOptions().timeZone);

        if (currentTimeUtc.isBefore(tournamentDate)) {
          const difference_ms = tournamentDate.diff(currentTimeUtc);
          if (difference_ms >= 0) {
            const duration = moment.duration(difference_ms);
            dateTime = `${duration.days()}D ${duration.hours()}H ${duration.minutes()}M ${duration.seconds()}S`;

            dueSeconds = await getSecondsDiff(tournament.tournament_date_time);
            if (dueSeconds instanceof Error) dueSeconds = 0;
          }
        }

        const gameTypeMapping = {
          texas: {
            limit: "LH",
            no_limit: "NLH",
            pot_limit: "PLH",
          },
          omaha: {
            limit: "LO",
            no_limit: "NLO",
            pot_limit: "PLO",
          },
          PLO6: "PLO6",
          PLO5: "PLO5",
        };

        const type =
          gameTypeMapping[tournament.gameType]?.[tournament.limit] ||
          gameTypeMapping[tournament.gameType];

        const tourFullDate = new Date(tournament.tournament_date_time);
        const tournamentDateFormat = `${tourFullDate
          .getDate()
          .toString()
          .padStart(2, "0")}.${(tourFullDate.getMonth() + 1)
            .toString()
            .padStart(2, "0")}.${tourFullDate.getFullYear()}`;

        return {
          type,
          tournamentId: tournament.id,
          name: tournament.name,
          buyIn: `${tournament.buy_in}+${tournament.entry_fee}`,
          status: tournament.status,
          players: tournament.players.length,
          dateTime,
          namespaceString:
            tournament.gameType === "texas"
              ? Sys.Config.Namespace.CashRegularTexas
              : tournament.gameType === "omaha"
                ? Sys.Config.Namespace.CashRegularOmaha
                : Sys.Config.Namespace.CashRegularPLO5,
          pokerGameType: tournament.gameType,
          pokerGameFormat: "tournament",
          timerDueSeconds: dueSeconds,
          timerDisplayWhen: 60 * 60 * 72, // 72 hours
          displayDateTime: tournamentDateFormat,
          prize: result.length ? "30000" : "10000",
        };
      });

      return {
        status: "success",
        result,
        message: "Your tournament data is sent successfully",
        statusCode: 200,
      };
    } catch (error) {
      console.error("Caught error in staticTournament function:", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  refundPlayers: async function (tournament) {
    try {
      const allTransactions = [];
      const plrIds = [];
      for (let index = 0; index < tournament.players.length; index++) {
        console.log("tournament.players", tournament.players[index]);
        const playerDetails =
          await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData({
            _id: tournament.players[index],
          });
        if (playerDetails) {
          tournament.tournamentTotalChips = parseFloat(tournament.tournamentTotalChips - parseFloat(tournament.buy_in - tournament.knockout_bounty));
          const traNumber = +new Date();
          const sessionData = {
            sessionId: tournament.playersSestionIds[index],
            uniqId: playerDetails.uniqId,
            username: playerDetails.username,
            chips: parseFloat(tournament.entry_fee + tournament.buy_in),
            beforeBalance: playerDetails.chips,
            previousBalance: playerDetails.chips,
            afterBalance:
              playerDetails.chips +
              parseFloat(tournament.entry_fee + tournament.buy_in),
            type: "leave",
            category: "credit",
            user_id: playerDetails._id,
            remark: "Return Entry Fee on tournament Cancel.",
            isTournament: "true",
            gameId: tournament._id,
            gameNumber: tournament._id,
            transactionNumber: "DEP-" + traNumber,
          };
          allTransactions.push(sessionData);
          plrIds.push(playerDetails._id)
        }
      }

      await Sys.Game.Common.Services.ChipsServices.insertManyData(
        allTransactions
      );
      if (plrIds.length) {
        await Sys.Game.Common.Services.PlayerServices.updateMultiplePlayerData(
          { _id: { $in: plrIds } },
          {
            $inc: {
              chips: parseFloat(tournament.entry_fee + tournament.buy_in),
            },
          }
        );

        plrIds.forEach(async (playerId) => {
          // send player profile update
          Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(playerId);
        });
      }
      await Sys.App.Services.TournamentServices.updateTourData(
        { _id: tournament._id },
        {
          players: [],
          playersSestionIds: [],
          tournamentTotalChips: tournament.tournamentTotalChips,
          status: "Cancel",
        }
      );
      // send tournament list update
      Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(tournament._id, 'regular');
    } catch (error) {
      console.error(
        `Error in refundPlayers for tournament ${tournament._id}`,
        error
      );
      throw new Error(`Error in refundPlayers ${error}`);
    }
  },

  /**
 * Creates a leaderboard for a tournament with initial player data
 * 
 * @param {Object} tournament - The tournament object with tournament information
 * @param {Array} players - Array of player objects
 * @return {Object} The created leaderboard
 */
  createTournamentLeaderboard: async function (tournament, players) {
    try {
      // Create entries for all players - using player data already loaded
      const leaderboardEntries = [];

      // Create a player lookup map for faster access
      const playerMap = {};
      for (let i = 0; i < players.length; i++) {
        playerMap[players[i].id] = players[i];
      }

      // Create leaderboard entries
      for (let i = 0; i < tournament.players.length; i++) {
        const playerId = tournament.players[i];
        const player = playerMap[playerId];

        if (player) {
          leaderboardEntries.push({
            id: player.id,
            username: player.username,
            position: 0, // Will be calculated on save by the middleware
            chips: tournament.stacks_chips, // Initial chips from tournament config
            rebuys: 0,
            addon: false,
            isWinner: false,
            isEliminated: false
          });
        }
      }

      // Create and save the leaderboard
      const newLeaderboard = new TournamentLeaderboard({
        tournamentId: tournament.id,
        tournamentType: 'Regular',
        tournamentName: tournament.name,
        status: 'Running',
        entries: leaderboardEntries
      });

      await newLeaderboard.save();
      console.log("Tournament leaderboard created successfully");
      return newLeaderboard;
    } catch (leaderboardError) {
      console.error("Error creating tournament leaderboard:", leaderboardError);
      throw leaderboardError;
    }
  },
};
/* Register Tournament Methods */
function createResponse(status, message, statusCode = 200, result = null) {
  return { status, result, message, statusCode };
}

async function handleRegularRegistration(player, tournament, data) {
  if (player.chips < tournament.entry_fee + tournament.buy_in) {
    return createResponse(
      "fail",
      "You don't have sufficient chips to register for this tournament.",
      400
    );
  }

  const registeredPlayersArray = tournament.players;
  const playersSestionIds = tournament.playersSestionIds;

  if (registeredPlayersArray.includes(data.playerId)) {
    return createResponse(
      "success",
      "You are already registered for this tournament."
    );
  }

  if (tournament.banPlayers.includes(data.playerId)) {
    return createResponse("success", "You are banned for this tournament.");
  }

  if (registeredPlayersArray.length >= tournament.max_players) {
    return createResponse(
      "fail",
      "Maximum players limit has been reached. You are not allowed to register this tournament now.",
      400
    );
  }

  return await registerPlayer(
    player,
    tournament,
    data,
    registeredPlayersArray,
    playersSestionIds
  );
}

async function handleLateRegistration(player, tournament, data) {
  if (player.chips < tournament.entry_fee + tournament.buy_in) {
    return createResponse(
      "fail",
      "You don't have sufficient chips to register for this tournament.",
      400
    );
  }

  const registeredPlayersArray = tournament.players;
  const playersSestionIds = tournament.playersSestionIds;

  if (registeredPlayersArray.includes(data.playerId)) {
    return createResponse(
      "success",
      "You are already registered for this tournament."
    );
  }

  if (tournament.banPlayers.includes(data.playerId)) {
    return createResponse("success", "You are banned for this tournament.");
  }

  if (registeredPlayersArray.length >= tournament.max_players) {
    return createResponse(
      "fail",
      "Maximum players limit has been reached. You are not allowed to register this tournament now.",
      400
    );
  }

  const type = await checkSNGRoomType(tournament?.gameType);
  const isBreakTime = await checkBreakTime(tournament, type);

  if (isBreakTime) {
    return createResponse("fail", "Its break time. Come back later.", 400);
  }

  return await registerPlayer(
    player,
    tournament,
    data,
    registeredPlayersArray,
    playersSestionIds,
    true
  );
}

async function checkBreakTime(tournament, type) {
  const OtherRoom = [];
  for (let i = 0; i < tournament.rooms.length; i++) {
    const TrRoom = await Sys.Game.Reguler[
      type.gameType
    ].Services.RoomServices.get(tournament.rooms[i]);
    OtherRoom.push(TrRoom);
  }
  // console.log("ROOM STATUS", OtherRoom);

  for (let i = OtherRoom.length - 1; i >= 0; i--) {
    if (OtherRoom[i].status === "Closed") {
      OtherRoom.splice(i, 1);
    } else if (
      OtherRoom[i].breakTimeCheck ||
      OtherRoom[i].roomStatusCheckOnBreak
    ) {
      return true;
    }
  }
  return false;
}

async function registerPlayer(
  player,
  tournament,
  data,
  registeredPlayersArray,
  playersSestionIds,
  isLateRegistration = false
) {
  registeredPlayersArray.push(data.playerId);


  await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
    {
      _id: data.playerId,
    },
    {
      $inc: {
        chips: -parseFloat(tournament.entry_fee + tournament.buy_in),
      },
    }
  );

  const date = new Date();
  const timestamp1 = date.getTime();
  const sessionId = `${player.uniqId}-${tournament.tournamentNumber}-${timestamp1}`;
  playersSestionIds.push(sessionId);

  await Sys.App.Services.TournamentServices.updateTourData(
    {
      _id: data.tournamentId,
    },
    {
      $inc: {
        tournamentTotalChips: eval(
          parseFloat(tournament.buy_in - tournament.knockout_bounty)
        ),
      },
      $push: {
        players: data.playerId,
        playersSestionIds: sessionId,
      },
    }
  );

  const traNumber = +new Date();
  const sessionData = {
    sessionId,
    uniqId: player.uniqId,
    username: player.username,
    chips: parseFloat(tournament.entry_fee + tournament.buy_in),
    beforeBalance: player.chips,
    previousBalance: player.chips,
    afterBalance: parseFloat(
      player.chips - parseFloat(tournament.entry_fee + tournament.buy_in)
    ),
    type: "entry",
    category: "debit",
    user_id: data.playerId,
    transactionNumber: `DE-${traNumber}`,
    remark: "Tournament Entry Fee",
    isTournament: "true",
    gameNumber: data.tournamentId,
    gameId: data.tournamentId,
  };
  await Sys.Game.Common.Services.ChipsServices.insertData(sessionData);

  if (isLateRegistration) {
    if (Sys.Io.sockets.connected[player.socketId]) {
      Sys.Io.sockets.connected[player.socketId].join(tournament.id);
    }

    tournament.lateRegisteredPlayers.push(data.playerId);
    await Sys.App.Services.TournamentServices.updateTourData(
      {
        _id: data.tournamentId,
      },
      {
        $push: {
          lateRegisteredPlayers: data.playerId,
        },
      }
    );
  }

  // send tournament list update
  Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(tournament._id, 'regular');
  // send player profile update
  Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(player.id);

  return createResponse(
    "success",
    "You have successfully registered for the tournament!",
    200,
    {
      playerId: data.playerId,
    }
  );
}
/* End */
/* Join Tournamate */
function getJoinTournamentFunction(isRegularTournament, gameType) {
  const basePath = isRegularTournament ? Sys.Game.Reguler : Sys.Game.Sng;
  const controllers = {
    texas: basePath.Texas.Controllers.TournamentProcess.joinTournament,
    omaha: basePath.Omaha.Controllers.TournamentProcess.joinTournament,
    PLO6: basePath.PLO6.Controllers.TournamentProcess.joinTournament,
    PLO5: basePath.PLO5.Controllers.TournamentProcess.joinTournament,
  };

  return controllers[gameType];
}

function getNamespaceString(isRegularTournament, tableType, gameType) {
  const namespaceBase = isRegularTournament
    ? "CashRegular"
    : "CashSng";

  const namespaceMap = {
    texas: Sys.Config.Namespace[`${namespaceBase}Texas`],
    omaha: Sys.Config.Namespace[`${namespaceBase}Omaha`],
    PLO6: Sys.Config.Namespace[`${namespaceBase}PLO6`],
    PLO5: Sys.Config.Namespace[`${namespaceBase}PLO5`],
  };

  return namespaceMap[gameType] || Sys.Config.Namespace.CashRegularTexas;
}
async function checkSNGRoomType(type) {
  try {
    console.log("checkSNGRoomType function called :", type);
    let resObj = {};
    switch (type) {
      case "texas":
        resObj.nameSpace = "CashSngTexas";
        resObj.gameType = "Texas";
        break;

      case "omaha":
        resObj.nameSpace = "CashSngOmaha";
        resObj.gameType = "Omaha";
        break;

      case "PLO5":
        resObj.nameSpace = "CashSngPLO5";
        resObj.gameType = "PLO5";
        break;

      case "PLO6":
        resObj.nameSpace = "CashSngPLO6";
        resObj.gameType = "PLO6";
        break;

      default:
        resObj.nameSpace = "CashSngTexas";
        resObj.gameType = "Texas";
        break;
    }
    return resObj;
  } catch (error) {
    console.log(
      "Catched Error in TournamentController.checkSNGRoomType :",
      error
    );
    return {
      nameSpace: "CashSngTexas",
      gameType: "Texas",
    };
  }
}

async function getSecondsDiff(date) {
  try {
    let endDate = new Date(date);
    let currentDate = new Date();
    // console.log("currentDate", currentDate);
    // console.log("currentDate.getTime()", currentDate.getTime());
    // console.log("endDate", endDate);
    // console.log("endDate.getTime()", endDate.getTime());
    let seconds = parseInt((endDate.getTime() - currentDate.getTime()) / 1000);
    // console.log("getSecondsDiff response", seconds);
    return seconds;
  } catch (error) {
    console.error("Catched error in getSecondsDiff", error);
    return new Error(error);
  }
}
