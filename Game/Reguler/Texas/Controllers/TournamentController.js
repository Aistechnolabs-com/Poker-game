const Sys = require("../../../../Boot/Sys");
const TournamentLeaderboard = require("../../../../App/Models/tournamentLeaderboard.js");

module.exports = {
  startTournament: async function (data) {
    try {
      Sys.Log.info("*****************************************************");
      Sys.Log.info("Tournament Start ID : " + data.tournamentId);
      Sys.Log.info("Starting Soon.....");
      Sys.Log.info("*****************************************************");
      await Sys.Game.Reguler.Texas.Controllers.TournamentProcess.startTournament(
        data
      );
      console.log("After....");
    } catch (error) {
      console.error("Error in startTournament :", error);
      return new Error(error);
    }
  },

  joinTournament: async function (socket, data) {
    try {            
      const room =
        await Sys.Game.Reguler.Texas.Controllers.TournamentProcess.joinTournament(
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
      if (!room) {
        return {
          status: "fail",
          result: null,
          message: "Room not Found!",
          statusCode: 401,
        };
      }
      console.log("Room ID : ", room.id);

      return {
        status: "success",
        message: "Player Room Joind successfuly.",
        result: {
          roomId: room.id,
          namespaceString:
            room.tableType == "texas"
              ? Sys.Config.Namespace.CashRegularTexas
              : room.tableType == "omaha"
              ? Sys.Config.Namespace.CashRegularOmaha
              : room.tableType == "PLO5"
              ? Sys.Config.Namespace.CashRegularPLO5
              : Sys.Config.Namespace.CashRegularPLO6,
          pokerGameType: room.tableType,
          pokerGameFormat: "tournament",
          isTournament: true,
        },
      };
    } catch (error) {
      console.error("Error in JoinRoom Controller reguler texas : ", error);
      return new Error("Error in JoinRoom", error);
    }
  },

  getAddOnDetails: async function (socket, data) {
    try {
      console.log("getAddOnDetails called", data);
      const player =
        await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(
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
      let tournament =
        await Sys.Game.Reguler.Texas.Services.TournamentServices.getById(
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

      if (player.chips < parseFloat(tournament.addon_buy_in)) {
        return {
          status: "fail",
          result: null,
          message: "Player Have Low Chips",
        };
      }

      return {
        status: "success",
        result: {
          roomId: data.roomId,
          tournamentId: data.tournamentId,
          buyIn: parseFloat(tournament.addon_buy_in),
          playerChips: player.chips,
          addonStacks: parseFloat(tournament.addon_stacks_chips),
        },
        message: "Player Add-on Chips.",
      };
    } catch (err) {
      console.log("Error in getAddOnDetails : ", err);
      return new Error(err);
    }
  },

  buyAddOnChips: async function (socket, data) {
    try {
      console.log("buyAddOnChips Room is called", data);
      let message = "Chips will be added at the beginning of the next hand";
      const player =
        await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(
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

      const tournament =
        await Sys.Game.Reguler.Texas.Services.TournamentServices.getById(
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

      if (
        Sys.Tournaments[tournament.id].currentBlindLevel >
        tournament.rebuy_level
      ) {
        let resultInMinutes = Sys.TimeCounter[tournament.id] / 60;
        if (tournament.rebuy_level > 0) {
          resultInMinutes =
            resultInMinutes -
            parseFloat(
              tournament.rebuy_level * tournament.blind_levels_rise_time
            );
        }

        if (resultInMinutes >= tournament.addon_time || resultInMinutes < 0) {
          return {
            status: "fail",
            result: null,
            message: "Add-on time period has been ended",
            statusCode: 401,
          };
        }
      } else {
        return {
          status: "fail",
          result: null,
          message: "Add-on time period has not started yet",
          statusCode: 401,
        };
      }

      let addOnPlayers = tournament.addOnPlayers || [];
      if (addOnPlayers.includes(player.id)) {
        return {
          status: "fail",
          result: null,
          message: "You have already claimed Add-on",
        };
      } else {
        addOnPlayers.push(player.id);
      }

      let room = await Sys.Game.Reguler.Texas.Services.RoomServices.get(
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

      if (player.chips < parseFloat(tournament.addon_buy_in)) {
        return {
          status: "fail",
          result: null,
          message: "Player Have Low Chips",
        };
      }

      let gamePlayer = null;
      for (let i = 0; i < room.players.length; i++) {
        if (
          room.players[i].id == data.playerId &&
          room.players[i].status != "Left"
        ) {
          gamePlayer = room.players[i];
          
          await Sys.App.Services.PlayerServices.FindOneUpdatePlayerData({_id : player.id}, { chips: -tournament.addon_buy_in },{new : true});
          let date = new Date();
          let timestamp1 = date.getTime();
          let sessionId =
            room.players[i].uniqId + "-" + room.tableNumber + "-" + timestamp1;
          console.log("room.players[i].status :", room.players[i].status);

          room.players[i].extraChips =
            parseFloat(room.players[i].extraChips) +
            parseFloat(tournament.addon_stacks_chips);
          if (
            room.players[i].status != "Playing" ||
            room.players[i].folded == true ||
            room.status != "Running"
          ) {
            room.players[i].chips =
              parseFloat(room.players[i].chips) +
              parseFloat(room.players[i].extraChips); // Add Rebuyin Chips to Orignal Account.
            room.players[i].entryChips =
              parseFloat(room.players[i].entryChips) +
              parseFloat(room.players[i].extraChips);
            room.players[i].extraChips = 0;
            room.players[i].sessionId = sessionId;
            let traNumber = +new Date();
            let sessionData = {
              sessionId: sessionId,
              uniqId: player.uniqId,
              username: player.username,
              chips: parseFloat(tournament.addon_buy_in),
              beforeBalance: player.chips,
              previousBalance: player.chips,
              afterBalance: parseFloat(
                player.chips - parseFloat(tournament.addon_buy_in)
              ),
              type: "entry",
              category: "debit",
              user_id: data.playerId,
              transactionNumber: "DE-" + traNumber,
              remark: "Tournament Add-on Fee",
              isTournament: "true",
              gameNumber: data.tournamentId,
              gameId: data.tournamentId,
            };
            await Sys.Game.Reguler.Texas.Services.ChipsServices.insertData(
              sessionData
            );
            room =
              await Sys.Game.Reguler.Texas.Controllers.RoomProcess.broadcastPlayerInfo(
                room
              );
            message = "";
          } else {
            let traNumber = +new Date();
            let sessionData = {
              sessionId: sessionId,
              uniqId: player.uniqId,
              username: player.username,
              chips: parseFloat(tournament.addon_buy_in),
              beforeBalance: player.chips,
              previousBalance: player.chips,
              afterBalance: parseFloat(
                player.chips - parseFloat(tournament.addon_buy_in)
              ),
              type: "entry",
              category: "debit",
              user_id: data.playerId,
              transactionNumber: "DE-" + traNumber,
              remark: "Tournament Add-on Fee",
              isTournament: "true",
              gameNumber: data.tournamentId,
              gameId: data.tournamentId,
            };
            await Sys.Game.Reguler.Texas.Services.ChipsServices.insertData(
              sessionData
            );
            await Sys.Game.Reguler.Texas.Controllers.RoomProcess.broadcastPlayerInfo(
              room
            );
          }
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
      room = await Sys.Game.Reguler.Texas.Services.RoomServices.update(room);

			// const result = await Sys.Game.Reguler.Texas.Services.PlayerServices.updatePlayerData({
			// 	_id: data.playerId,
			// 	chips: { $gte : parseFloat(tournament.addon_buy_in) }
			// },{
			// 	$inc : {
			// 		chips: - parseFloat( tournament.addon_buy_in ),
			// 	}
			// });

			// if (!result) {
			// 	return {
			// 		status: 'fail',
			// 		result: null,
			// 		message: "Could not add Add-on amount. Please try again later.",
			// 		statusCode: 401
			// 	};
			// }

			await Sys.App.Services.TournamentServices.updateTourData({
				_id: tournament.id
			}, {
				$inc: {
					tournamentTotalChips: parseFloat(tournament.addon_buy_in)
				},
				$push : {
					addOnPlayers : player.id
				}
			});

			// End
			return {
				status: 'success',
				result: {
					roomId: room.id
				},
				message: message
			};
		}
		catch (e) {
			console.error("Catched Error in Texas buyAddOnChips Chips :", e);
			return 	 {
				status: 'fail',
				result:null,
				message: "Something went wrong"
			};
		}
	},

  tournamentLeaderboard: async function (socket, data) {
    try {
      const tournament =
        await Sys.Game.Reguler.Texas.Services.TournamentServices.getById(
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

      let playersData = tournament.players.map((playerId) => ({
        id: playerId,
        position: "-",
        username: "-",
        chips: 0,
        rebuys: 0,
        addon: "No",
      }));

      const updatePlayerData = async (player, roomPlayers, lose = false) => {
        const playerIndex = playersData.findIndex((x) => x.id == player.id);
        if (playerIndex !== -1) {
          playersData[playerIndex].username =
            player.playerName || player.username || playersData[playerIndex].username;
          playersData[playerIndex].chips =
           lose ? 0 : player.chips || playersData[playerIndex].chips;
          playersData[playerIndex].addon = tournament.addOnPlayers.includes(
            playersData[playerIndex].id.toString()
          )
            ? "Yes"
            : "No";
          const rebuy = tournament.reBuyInPlayers.find(
            (x) => x.playerId == playersData[playerIndex].id
          );
          if (rebuy) {
            playersData[playerIndex].rebuys = rebuy.rebuyTimes;
          }
        }
      };

      if (tournament.status === "Running") {
        await Promise.all(
          tournament.rooms.map(async (roomId) => {
            const room = await Sys.Game.Reguler.Texas.Services.RoomServices.get(
              roomId
            );
            if (room) {
              await Promise.all(
                room.players.map((player) =>
                  updatePlayerData(player, room.players)
                )
              );
            }
          })
        );

        await Promise.all(
          tournament.tournamentLosers.map(async (loserId) => {
            const player =
              await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(
                loserId
              );
            await updatePlayerData(player, [], true);
          })
        );

        playersData.sort((a, b) => b.chips - a.chips);
      } else {
        await Promise.all(
          tournament.tournamentWinners.map(async (winner) => {
            await updatePlayerData(winner, []);
          })
        );

        const winnerIds = tournament.tournamentWinners.map((a) =>
          a.id.toString()
        );
        playersData.sort(
          (a, b) => winnerIds.indexOf(a.id) - winnerIds.indexOf(b.id)
        );

        await Promise.all(
          tournament.tournamentLosers.map(async (loserId) => {
            const player =
              await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(
                loserId
              );
            await updatePlayerData(player, [], true);
          })
        );

        playersData.sort(
          (a, b) =>
            tournament.tournamentLosers.indexOf(a.id) -
            tournament.tournamentLosers.indexOf(b.id)
        );
      }

      await playersData.forEach((player, index) => {
        player.position = index + 1;
      });

      return {
        status: "success",
        result: playersData,
        message: "Tournament Leaderboard found",
      };
    } catch (e) {
      console.error("Catched error in regualr texas tournamentLeaderboard", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error.",
      };
    }
  },

  tournamentLeaderboardV2: async function (socket, data) {
    try {
      // Input validation
      if (!data || !data.tournamentId) {
        return {
          status: "fail",
          result: null,
          message: "Tournament ID is required",
          statusCode: 400,
        };
      }

      const tournamentLeaderboard = await Sys.App.Services.LeaderBoardServices.getByTournamentId(data.tournamentId);

      if (!tournamentLeaderboard) {
        return {
          status: "fail",
          result: null,
          message: "Tournament Leaderboard not found",
          statusCode: 404,
        };
      }
     
      return {
        status: "success",
        result: tournamentLeaderboard.entries,
        message: "Tournament Leaderboard found",
      };
    } catch (e) {
      console.error("Error in tournament leaderboard:", e);
      return {
        status: "fail",
        result: null,
        message: e.message || "Server Error",
        statusCode: 500
      };
    }
  },
};
