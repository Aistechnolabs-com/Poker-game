var Sys = require("../../../../Boot/Sys");

module.exports = {
  startTournament: async function (data) {
    try {
      await Sys.Game.Sng.Texas.Controllers.TournamentProcess.startTournament(
        data
      );
	  return true;      
    } catch (error) {
      console.log("Error in startTournament : ", error);
      return new Error(error);
    }
  },

  joinTournament: async function (socket, data) {
    try {
      console.log("... sng...",data);
      
      let room =
        await Sys.Game.Sng.Texas.Controllers.TournamentProcess.joinTournament(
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
      return {
        status: "success",
        message: "Player Room Joind successfuly.",
        result: {
          roomId: room.id,
          namespaceString:
            room.tableType == "texas"
              ? Sys.Config.Namespace.CashSngTexas
              : Sys.Config.Namespace.CashSngOmaha,
          pokerGameType: room.tableType,
          pokerGameFormat: "sng",
          // tableNumber : room.tableNumber,
          // limitType : room.limit,
          // minBuyIn : minBuyIn,
          // maxBuyIn : maxBuyIn,
          // smallBlind : room.smallBlind,
          // bigBlind : room.bigBlind
        },
      };
    } catch (error) {
      console.log("Error in JoinRoom : ", error);
      return new Error("Error in JoinRoom", error);
    }
  },

  tournamentLeaderboard: async function (socket, data) {
    try {
      let tournament =
        await Sys.Game.Sng.Texas.Services.TournamentServices.getById(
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

      let playersData = [];
      for (let i = 0; i < tournament.players.length; i++) {
        playersData.push({
          id: tournament.players[i],
          position: "-",
          username: "-",
          chips: 0,
        });
      }

      if (tournament.status == "Running") {
        for (let i = 0; i < tournament.rooms.length; i++) {
          let room = await Sys.Game.Sng.Texas.Services.RoomServices.get(
            tournament.rooms[i]
          );
          if (room) {
            // Get playing players data from room
            for (let j = 0; j < room.players.length; j++) {
              let playerIndex = playersData.findIndex(
                (x) => x.id == room.players[j].id
              );
              if (playerIndex != -1) {
                playersData[playerIndex].username = room.players[j].playerName;
                playersData[playerIndex].chips = room.players[j].chips;
              }
            }

            // Get loser players data from room
            for (let j = 0; j < room.gameLosers.length; j++) {
              let playerIndex = playersData.findIndex(
                (x) => x.id == room.gameLosers[j].id
              );
              if (playerIndex != -1) {
                playersData[playerIndex].username =
                  room.gameLosers[j].playerName;
                playersData[playerIndex].chips = room.gameLosers[j].chips;
              }
            }
          }
        }

        playersData.sort((a, b) => b.chips - a.chips);
      } else {
        // Get players data from tournament winners
        for (let i = 0; i < tournament.tournamentWinners.length; i++) {
          let playerIndex = playersData.findIndex(
            (x) => x.id == tournament.tournamentWinners[i].id
          );
          if (playerIndex != -1) {
            playersData[playerIndex].username =
              tournament.tournamentWinners[i].username;
            playersData[playerIndex].chips =
              tournament.tournamentWinners[i].winningChips;
          }
        }

        let winnerIds = tournament.tournamentWinners.map((a) =>
          a.id.toString()
        );
        playersData.sort(
          (a, b) => winnerIds.indexOf(a.id) - winnerIds.indexOf(b.id)
        );

        // Get players data from tournament losers
        for (let i = 0; i < tournament.tournamentLosers.length; i++) {
          let playerIndex = playersData.findIndex(
            (x) => x.id == tournament.tournamentLosers[i]
          );
          if (playerIndex != -1) {
            let player =
              await Sys.Game.Sng.Texas.Services.PlayerServices.getById(
                tournament.tournamentLosers[i]
              );
            playersData[playerIndex].username = player
              ? player.username
              : playersData[playerIndex].username;
          }
        }

        playersData.sort(
          (a, b) =>
            tournament.tournamentLosers.indexOf(a.id) -
            tournament.tournamentLosers.indexOf(b.id)
        );
      }

      for (let i = 0; i < playersData.length; i++) {
        playersData[i].position = i + 1;
      }

      return {
        status: "success",
        result: playersData,
        message: "Tournament Leaderboard found",
      };
    } catch (e) {
      console.log("Catched error in regualr texas tournamentLeaderboard", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error.",
      };
    }
  },
};
