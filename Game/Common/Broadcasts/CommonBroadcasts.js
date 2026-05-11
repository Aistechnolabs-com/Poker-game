const Sys = require("../../../Boot/Sys");
const moment = require("moment");

module.exports = {
  sendTableListUpdate: async function (room) {
    try {
      if (!room) {
        console.error("Room data is missing in sendTableListUpdate");
        return;
      }

      const tmpRoom = (room.status === "Running" && Sys.Rooms[room.id]) ? Sys.Rooms[room.id] : room;

      let playerCount = tmpRoom.players
        .concat(tmpRoom.waitingPlayers)
        .reduce(
          (count, player) => count + (player.status !== "Left" ? 1 : 0),
          0
        );

      let minBuyIn = 0;
      let maxBuyIn = 0;
      if (tmpRoom.limit == "limit") {
        // Limit Game
        minBuyIn = parseFloat(parseFloat(tmpRoom.bigBlind) * 10);
        maxBuyIn = 0; // No Limit in Max Buyin Game.
      } else if (tmpRoom.limit == "no_limit") {
        // No Limit
        minBuyIn = parseFloat(parseFloat(tmpRoom.smallBlind) * 80);
        maxBuyIn = parseFloat(parseFloat(tmpRoom.bigBlind) * 200);
      } else {
        // Pot Limit
        minBuyIn = parseFloat(parseFloat(tmpRoom.smallBlind) * 80);
        maxBuyIn = parseFloat(parseFloat(tmpRoom.bigBlind) * 200);
      }

      const isPasswordProtected = tmpRoom.tablePrivacy === "private";
      let roomNumber = tmpRoom.tableNumber;
      let cards = [];
      if (tmpRoom.game) {
        roomNumber = Number(tmpRoom?.game?.gameNumber?.slice(1)) || roomNumber;
        cards = tmpRoom.game.board;
      }

      const players = tmpRoom.players
        .filter((p) => p.status !== "Left")
        .map((p) => ({
          id: p.id,
          playerName: p.playerName,
          seatIndex: p.seatIndex,
          chips: p.chips,
          entryChips: p.entryChips,
          isDealer: p.seatIndex === tmpRoom.dealer,
          avatar: p.avatar,
          profilePicUrl: p.profilePicUrl
        }));

      players.push(...tmpRoom.waitingPlayers.filter((p) => p.status !== "Left").map((p) => ({
        id: p.id,
        playerName: p.playerName,
        seatIndex: p.seatIndex,
        chips: p.chips,
        entryChips: p.entryChips,
        isDealer: false,
        avatar: p.avatar,
        profilePicUrl: p.profilePicUrl
      })))

      const tableData = {
        roomId: tmpRoom.id,
        type: tmpRoom.gameType,
        roomName: `${tmpRoom.name} #${roomNumber}`,
        roomNumber,
        status: tmpRoom.status,
        smallBlind: tmpRoom.smallBlind,
        bigBlind: tmpRoom.bigBlind,
        stake: `${tmpRoom.smallBlind}/${tmpRoom.bigBlind}`,
        playerCount,
        totalWaitingPlayerCount: (tmpRoom.waitingList) ? tmpRoom.waitingList.length : 0,
        pot: tmpRoom.game?.pot || 0,
        minBuyIn: tmpRoom.minBuyIn || minBuyIn,
        maxBuyIn: tmpRoom.maxBuyIn || maxBuyIn,
        maxPlayers: tmpRoom.maxPlayers,
        gameLimit: tmpRoom.limit,
        isPasswordProtected,
        pokerGameType: tmpRoom.tableType,
        namespaceString:
          tmpRoom.tableType === "texas"
            ? Sys.Config.Namespace.CashTexas
            : tmpRoom.tableType === "omaha"
              ? Sys.Config.Namespace.CashOmaha
              : Sys.Config.Namespace[`Cash${tmpRoom.tableType.toUpperCase()}`],
        isGPSRestriction: tmpRoom.isGPSRestriction,
        isIPAddressRestriction: tmpRoom.isIPAddressRestriction,
        muck: tmpRoom.muck,
        players,
        cards,
        isCash: tmpRoom.currencyType == "cash" ? true : false,
        isDelete: tmpRoom.isDelete,
        gameSpeed: tmpRoom?.otherData?.gameSpeed || "turbo"
      };

      // Broadcast table update to all connected clients
      Sys.Io.emit("TableListUpdate", tableData);
      Sys.Game.Common.Controllers.commanController.getMainScreenCountData();

    } catch (error) {
      console.error("Error in sendTableListUpdate : ", error);
    }
  },

  sendTournamentListUpdate: async function (tournamentId, type = "sng") {
    try {
      if (!tournamentId) {
        console.error("Tournament data is missing in sendTournamentListUpdate");
        return;
      }

      let tournament = null;
      if (type == "sng") {
        tournament = await Sys.Game.Common.Services.sngTournamentServices.getByData({ _id: tournamentId });
      } else {
        tournament = await Sys.Game.Common.Services.TournamentServices.getTourData({ _id: tournamentId });
      }

      if (!tournament) {
        console.error("Tournament data is missing in sendTournamentListUpdate");
        return;
      }

      const currentTimeUtc = moment
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format();

      let tournamentData = {};

      // Determine tournament type (regular or SNG)
      const isSNG = tournament.hasOwnProperty('tournamentType') && tournament.tournamentType === 'sng';

      if (isSNG) {
        // Process SNG tournament
        let room = null;

        try {
          room = await Sys.Game.Common.Services.RoomServices.getLastRoomData({
            tournament: tournament._id,
          });
        } catch (err) {
          console.error("Error getting room data for SNG tournament:", err);
        }

        if (!room) {
          console.error("Room not found for SNG tournament");
          return;
        }

        // Create type string based on game type and limit
        const gameTypeMap = {
          texas: { limit: "LH", no_limit: "NLH", pot_limit: "PLH" },
          omaha: { no_limit: "NLO", pot_limit: "PLO" },
          // PLO5: { pot_limit: "PLO5" },
          // PLO6: { pot_limit: "PLO6" },
        };

        const type = gameTypeMap[tournament.gameType]?.[tournament.game] || "LO";

        tournamentData = {
          tournamentId: tournament._id,
          roomId: room.id,
          tournamentNumber: tournament.tournamentNumber,
          tournamentStartTime: tournament.tournament_date_time || '',
          // isJoinable: tournament.status === "Running" && tournament.players.includes(tournament.playerId) && !tournament.tournamentLosers.includes(tournament.playerId),
          dateTime: tournament.status,
          type,
          name: tournament.name,
          blinds: `${tournament.smallBlind}/${tournament.bigBlind}`,
          buyIn: `${tournament.buy_in}/${parseFloat(tournament.buy_in) + parseFloat(tournament.entry_fee)}`,
          entry_fee: tournament.entry_fee,
          buy_in: tournament.buy_in,
          totalFee: parseFloat(tournament.buy_in) + parseFloat(tournament.entry_fee),
          players: tournament.players.length,
          maxPlayers: tournament.max_players,
          minPlayer: 2,
          status: tournament.status,
          namespaceString: {
            texas: Sys.Config.Namespace.CashSngTexas,
            omaha: Sys.Config.Namespace.CashSngOmaha,
            PLO5: Sys.Config.Namespace.CashSngPLO5,
            PLO6: Sys.Config.Namespace.CashSngPLO6,
          }[room.tableType],
          pokerGameType: room.tableType,
          isCash: tournament.isCashGame,
          isDelete: tournament.isDelete,
          gameSpeed: tournament.game_speed || "turbo",
          tableSize: tournament.max_players || 8,
          limit: room.limit || "NA",
          pokerGameFormat: "sng",
        };
      } else {
        // Process regular tournament
        let tournamentDate = moment(new Date(tournament.tournament_date_time))
          .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
          .format();

        let dateTime = "Started";

        // Calculate remaining time if the tournament hasn't started
        if (currentTimeUtc <= tournamentDate) {
          let difference_ms = moment(tournamentDate).diff(moment(currentTimeUtc));

          if (difference_ms > 0) {
            const duration = moment.duration(difference_ms);
            dateTime = `${duration.days()}D ${duration.hours()}H ${duration.minutes()}M ${duration.seconds()}S`;
          }
        } else {
          dateTime = tournament.status;
        }

        // Determine game type and limit
        const typeMap = {
          texas_limit: "LH",
          texas_no_limit: "NLH",
          texas_pot_limit: "PLH",
          omaha_pot_limit: "PLO",
          omaha_no_limit: "NLO",
          omaha_limit: "LO",
          PLO6: "PLO6",
        };

        const typeKey = `${tournament.gameType}_${tournament.limit}`;
        const type = typeMap[typeKey] || "PLO5";

        tournamentData = {
          tournamentId: tournament.id,
          roomId: "",
          tournamentNumber: tournament.tournamentNumber,
          tournamentStartTime: tournament.tournament_date_time,
          // isJoinable: tournament.status === "Running" && tournament.players.includes(tournament.playerId) && !tournament.tournamentLosers.includes(tournament.playerId),
          dateTime,
          type,
          name: tournament.name,
          blinds: `${tournament.smallBlind || '-'}/${tournament.bigBlind || '-'}`,
          buyIn: `${tournament.buy_in}/${parseFloat(tournament.buy_in) + parseFloat(tournament.entry_fee)}`,
          entry_fee: tournament.entry_fee,
          buy_in: tournament.buy_in,
          totalFee: parseFloat(tournament.buy_in) + parseFloat(tournament.entry_fee),
          stacks_chips: tournament.stacks_chips,
          players: tournament.players.length,
          maxPlayers: tournament.max_players,
          minPlayer: tournament.min_players,
          status: tournament.status,
          namespaceString: tournament.gameType === "texas"
            ? Sys.Config.Namespace.CashRegularTexas
            : tournament.gameType === "omaha"
              ? Sys.Config.Namespace.CashRegularOmaha
              : tournament.gameType === "PLO6"
                ? Sys.Config.Namespace.CashRegularPLO6
                : Sys.Config.Namespace.CashRegularPLO5,
          pokerGameType: tournament.gameType,
          rebuyAmount: tournament?.rebuy_level > 0 ? tournament.re_buy.toString() : "NA",
          isCash: tournament.isCashGame,
          isDelete: tournament.isDelete,
          gameSpeed: tournament.game_speed || "turbo",
          tableSize: tournament.table_size || 8,
          limit: tournament.limit || "NA",
          pokerGameFormat: "tournament",
        };
      }

      // Broadcast tournament update to all connected clients
      Sys.Io.emit("TournamentListUpdate", tournamentData);

      Sys.Game.Common.Controllers.commanController.getMainScreenCountData();

    } catch (error) {
      console.error("Error in sendTournamentListUpdate : ", error);
    }
  },

  sendPlayerProfileUpdate: async function (playerId) {
    try {
      const player = await Sys.Game.Common.Services.PlayerServices.getById(playerId);
      if (!player) {
        console.error("Player not found in sendPlayerProfileUpdate");
        return;
      }

      const playerDataObj = {
        playerId: player.id,
        email: player.email,
        username: player.username,
        avatar: player.profilePic,
        profilePicUrl: player.profilePicUrl,
        chips: parseFloat(player.chips).toFixed(3) || 0,
        mobile: player.mobile ? player.mobile + "" : null,
      }

      Sys.Io.to(player.id).emit("PlayerProfileUpdate", playerDataObj);
      Sys.Game.Common.Controllers.commanController.getMainScreenCountData();
    } catch (error) {
      console.error("Error in sendPlayerProfileUpdate : ", error);
    }
  },
};