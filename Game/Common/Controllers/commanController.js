const f = require("session-file-store");
const Sys = require("../../../Boot/Sys");
const moment = require("moment");

module.exports = {
  /**
   * Get All CaseGame List excluding closed games
   */
  getCaseGameList: async (data) => {
    try {
      const {
        pokerGameType,
        gametype,
        game,
        stacks,
        maxPlayer,
        gameSpeed,
        tableType,
        currencyType,
        userType,
        playerId,
      } = data;
      const query = {
        isTournamentTable: false,
        isDelete: false,
        status: { $ne: "Closed" },
      };

      if (gameSpeed != "all") {
        const speedMap = {
          normal: "slow",
          fast: "regular",
          turbo: "fast",
        };
        query["otherData.gameSpeed"] = speedMap[gameSpeed];
      }

      if (game !== "all") query.limit = game;

      if (tableType !== "all") {
        const tableTypes = {
          normal: { gameType: "normal", runItTwice: "Off", straddle: "Off" },
          JackPotTable: { gameType: "JackPotTable" },
          twice: { runItTwice: { $ne: "Off" } },
          runItTwoTimes: { runItTwice: { $ne: "Off" } },
          tableWithStraddle: { straddle: { $ne: "Off" } },
          mix: { gameType: "mix" },
        };
        Object.assign(query, tableTypes[tableType] || {});
      }

      if (stacks !== "all") {
        const [smallBlind, bigBlind] = stacks.split("/");
        query.smallBlind = smallBlind;
        query.bigBlind = bigBlind;
      }

      if (maxPlayer !== "all") query.maxPlayers = parseInt(maxPlayer);

      const player = await Sys.Game.Common.Services.PlayerServices.getById(
        playerId
      );
      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player Not Found.",
          statusCode: 400,
        };
      }

      query.isCashGame = player.isCash ? true : false;
      if (pokerGameType !== "all") query.tableType = pokerGameType;


      // console.log("query", query);
      const rooms = await Sys.Game.Common.Services.RoomServices.getByDataPara(
        query,
        false,
        false,
        { smallBlind: 1 }
      );
      if (!rooms || rooms.length === 0) {
        return {
          status: "success",
          result: null,
          message: "No Rooms Found.",
          statusCode: 200,
        };
      }

      const result = [];
      for (const room of rooms) {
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
          minBuyIn = parseFloat(parseFloat(tmpRoom.bigBlind) * 10); // minimun Buy in Amount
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
          roomNumber =
            Number(tmpRoom?.game?.gameNumber?.slice(1)) || roomNumber;
          cards = tmpRoom.game.board;
        }

        console.log("tmpRoom", tmpRoom);

        const players = tmpRoom.players
          .filter((p) => p.status !== "Left")
          .map((p) => ({
            id: p.id,
            playerName: p.playerName,
            seatIndex: p.seatIndex,
            chips: p.chips,
            entryChips: p.entryChips,
            isDealer: p.seatIndex === tmpRoom.dealer,
            avatar: player.id == p.id ? player.profilePic : p.avatar,
            profilePicUrl: player.id == p.id ? player.profilePicUrl : p.profilePicUrl,
            avatarDetails: p.characterData || {},
          }));


        players.push(...tmpRoom.waitingPlayers.filter((p) => p.status !== "Left").map((p) => ({
          id: p.id,
          playerName: p.playerName,
          seatIndex: p.seatIndex,
          chips: p.chips,
          entryChips: p.entryChips,
          isDealer: false,
          avatar: player.id == p.id ? player.profilePic : p.avatar,
          profilePicUrl: player.id == p.id ? player.profilePicUrl : p.profilePicUrl,
          avatarDetails: p.characterData || {},
        })))

        result.push({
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
          gameSpeed: tmpRoom?.otherData?.gameSpeed || "turbo"
        });
      }

      const sortResult = result.sort((a, b) =>
        b.playerCount !== a.playerCount
          ? b.playerCount - a.playerCount
          : a.smallBlind - b.smallBlind
      );
      // console.log('sortResult', sortResult);

      Sys.Game.Common.Controllers.commanController.getMainScreenCountData();
      return {
        status: "success",
        result: sortResult,
        message: "Table Available",
        statusCode: 200,
      };
    } catch (error) {
      console.error("getCaseGameList Error :", error);
      return {
        status: "fail",
        result: null,
        message: `Error: ${error.message || error}`,
        statusCode: 401,
      };
    }
  },
  /**
   * Get All Tournaments and SNG game list excluding closed games
   */
  getTournamentGameList: async (data) => {
    try {
      const {
        playerId,
        pokerGameType,
        tableSpeed,
        gametype,
        game,
        stacks,
        maxPlayer,
        tableType
      } = data;

      const player = await Sys.Game.Common.Services.PlayerServices.getById(
        playerId
      );
      if (!player) {
        return {
          status: "success",
          result: null,
          message: "Player Not Found.",
          statusCode: 200,
        };
      }

      let query = {
        status: { $ne: "Closed" },
        isDelete: false,
      };

      if (game !== "all") {
        query.limit = game;
      }

      if (maxPlayer !== "all") query.table_size = parseInt(maxPlayer);

      if (stacks !== "all") {
        let [minStack, maxStack] = stacks.split("/");
        let getStack =
          await Sys.Game.Common.Services.StacksServices.getStacksData({
            minStack,
            maxStack,
          });
        query.stacks = getStack.id;
      }
      if (pokerGameType != "all") {
        query.gameType = pokerGameType;
      }
      query.isCashGame = player.isCash;

      if (tableSpeed && tableSpeed !== "all") {
        const speedMap = {
          regular: "regular",
          normal: "slow",
          fast: "regular",
          turbo: "fast",
          hyper_turbo: "hyper_turbo",
        };
        query.game_speed = speedMap[tableSpeed];
      }

      let tournamentList = [];
      if (tableType == "sng" || tableType == "all") {
        const getSngList = await Sys.Game.Common.Controllers.commanController.getSngGameList(query, playerId);
        if (getSngList.status) {
          tournamentList = [...tournamentList, ...getSngList.data];
        }
      }
      if (tableType == "regular" || tableType == "all") {
        const getRegularTournamentsData = await Sys.Game.Common.Controllers.commanController.getRegularTournamentList(query, playerId);
        if (getRegularTournamentsData.status) {
          tournamentList = [...tournamentList, ...getRegularTournamentsData.data];
        }
      }

      // Sort results by status and time
      if (tournamentList.length > 0) {
        tournamentList.sort((a, b) => {
          if (a.status === "Running" && b.status !== "Running") return -1;
          if (a.status !== "Running" && b.status === "Running") return 1;
          if (a.status === "Waiting" && b.status !== "Waiting") return -1;
          if (a.status !== "Waiting" && b.status === "Waiting") return 1;
          return (
            new Date(a.tournamentStartTime) - new Date(b.tournamentStartTime)
          );
        });
      }

      Sys.Game.Common.Controllers.commanController.getMainScreenCountData();
      return {
        status: "success",
        result: tournamentList,
        message: "Tournament List Result.",
        statusCode: 200,
      };
    } catch (error) {
      console.log("errorerror", error);

      return {
        status: "fail",
        result: null,
        message: `Error: ${error.message || error}`,
        statusCode: 500,
      };
    }
  },

  /**
   * Get Regular Tournaments List
   */
  getRegularTournamentList: async (query, playerId) => {
    try {
      const tmpQuery = { ...query }
      // Get current time in UTC
      const currentTimeUtc = moment
        .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
        .format();
      let regularTournaments =
        await Sys.Game.Common.Services.TournamentServices.getByData(tmpQuery);
      if (regularTournaments.length > 0) {
        let result = regularTournaments.map((tournament) => {
          let tournamentDate = moment(new Date(tournament.tournament_date_time))
            .tz(Intl.DateTimeFormat().resolvedOptions().timeZone)
            .format();
          let dateTime = "Started";

          // Calculate remaining time if the tournament hasn't started
          if (currentTimeUtc <= tournamentDate) {
            let difference_ms = moment(tournamentDate).diff(
              moment(currentTimeUtc)
            );

            if (difference_ms > 0) {
              const duration = moment.duration(difference_ms);
              dateTime = `${duration.days()}D ${duration.hours()}H ${duration.minutes()}M ${duration.seconds()}S`;
            }
          } else {
            dateTime = tournament.status;
          }

          // Determine game type and limit
          let typeMap = {
            texas_limit: "LH",
            texas_no_limit: "NLH",
            texas_pot_limit: "PLH",
            omaha_pot_limit: "PLO",
            omaha_no_limit: "NLO",
            omaha_limit: "LO",
            PLO6: "PLO6",
          };
          let typeKey = `${tournament.gameType}_${tournament.limit}`;
          let type = typeMap[typeKey] || "PLO5";

          // Determine if join button should be enabled
          let joinButton =
            tournament.status === "Running" &&
            tournament.players.includes(playerId) &&
            !tournament.tournamentLosers.includes(playerId);

          return {
            tournamentId: tournament.id,
            roomId: "",
            tournamentNumber: tournament.tournamentNumber,
            tournamentStartTime: tournament.tournament_date_time,
            isJoinable: joinButton,
            dateTime,
            type,
            name: tournament.name,
            blinds: `${tournament.smallBlind || '-'}/${tournament.bigBlind || '-'}`,
            buyIn: `${tournament.buy_in} + ${parseFloat(tournament.entry_fee)}`,
            entry_fee: tournament.entry_fee,
            buy_in: tournament.buy_in,
            totalFee: parseFloat(tournament.buy_in) + parseFloat(tournament.entry_fee),
            stacks_chips: tournament.stacks_chips,
            players: tournament.players.length,
            maxPlayers: tournament.max_players,
            minPlayer: tournament.min_players,
            status: tournament.status,
            namespaceString:
              tournament.gameType === "texas"
                ? Sys.Config.Namespace.CashRegularTexas
                : tournament.gameType === "omaha"
                  ? Sys.Config.Namespace.CashRegularOmaha
                  : tournament.gameType === "PLO6"
                    ? Sys.Config.Namespace.CashRegularPLO6
                    : Sys.Config.Namespace.CashRegularPLO5,
            pokerGameType: tournament.gameType,
            rebuyAmount: tournament?.rebuy_level > 0 ? tournament.re_buy.toString() : "NA",
            gameSpeed: tournament.game_speed || "turbo",
            tableSize: tournament.table_size || 8,
            limit: tournament.limit || "NA",
            pokerGameFormat: "tournament",
          };
        });
        return { status: true, data: result };
      } else {
        return { status: false, data: [] };
      }
    } catch (error) {
      console.log("error////////", error);

      return { status: false, message: error.message ? error.message : error };
    }
  },
  /**
   * Get SNG Tournaments List
   */
  getSngGameList: async (query, playerId) => {
    try {
      const tmpQuear = { ...query };
      let result = [];
      const sngTournamentList = await Sys.Game.Common.Services.sngTournamentServices.getByData(tmpQuear);

      if (sngTournamentList.length === 0) return { status: false, data: [] };
      // Create a map for game types to simplify the logic
      const gameTypeMap = {
        texas: { limit: "LH", no_limit: "NLH", pot_limit: "PLH" },
        omaha: { no_limit: "NLO", pot_limit: "PLO" },
        // PLO5: { pot_limit: "PLO5" },
        // PLO6: { pot_limit: "PLO6" },
      };
      // Use Promise.all to process all rooms concurrently
      await Promise.all(
        sngTournamentList.map(async (sngTournament) => {
          let room = await Sys.Game.Common.Services.RoomServices.getLastRoomData({
            tournament: sngTournament._id,
          });
          if (!room) return;
          const type =
            gameTypeMap[sngTournament.gameType]?.[sngTournament.game] || "LO";

          let joinButton =
            sngTournament.status === "Running" &&
            sngTournament.players.includes(playerId) &&
            !sngTournament.tournamentLosers.includes(playerId);

          // Create result entry
          result.push({
            tournamentId: sngTournament._id,
            roomId: room.id,
            tournamentNumber: sngTournament.tournamentNumber,
            tournamentStartTime: sngTournament.tournament_date_time || '',
            isJoinable: joinButton,
            dateTime: sngTournament.status,
            type,
            name: sngTournament.name,
            blinds: `${sngTournament.smallBlind}/${sngTournament.bigBlind}`,
            buyIn: `${sngTournament.buy_in}/${parseFloat(sngTournament.buy_in) +
              parseFloat(sngTournament.entry_fee)
              }`,
            entry_fee: sngTournament.entry_fee,
            buy_in: sngTournament.buy_in,
            totalFee: parseFloat(sngTournament.buy_in) + parseFloat(sngTournament.entry_fee),
            players: sngTournament.players.length,
            maxPlayers: sngTournament.max_players,
            minPlayer: 2,
            status: sngTournament.status,
            namespaceString: {
              texas: Sys.Config.Namespace.CashSngTexas,
              omaha: Sys.Config.Namespace.CashSngOmaha,
              PLO5: Sys.Config.Namespace.CashSngPLO5,
              PLO6: Sys.Config.Namespace.CashSngPLO6,
            }[room.tableType],
            pokerGameType: room.tableType,
            gameSpeed: sngTournament.game_speed || "turbo",
            tableSize: sngTournament.max_players || 8,
            limit: room.limit || "NA",
            pokerGameFormat: "sng",
          });
        })
      );
      return { status: true, data: result };
    } catch (error) {
      return { status: false, message: error.message || error };
    }
  },
  /**
   * Main Screen Counting Information
   * Total Online Player, Total Active Tables and Running Tournaments& SNG Tournaments
   */
  getMainScreenCountData: async () => {
    try {
      const [
        totalRunningCaseGame,
        totalRunningTournaments,
        sngTournamentCount,
        getTotalOnlinePlayers,
      ] = await Promise.all([
        Sys.Game.Common.Services.RoomServices.getCountBy({
          isTournamentTable: false,
          isDelete: false,
          status: "Running",
        }),
        Sys.Game.Common.Services.TournamentServices.getTournamentCount({
          isDelete: false,
          status: "Running",
        }),
        Sys.Game.Common.Services.sngTournamentServices.getSngTournamentCount({
          isDelete: false,
          status: "Running",
        }),
        Sys.Io.engine.clientsCount, // Fetch the total online players count
      ]);

      // Calculate total running tournaments
      const runningTournament = totalRunningTournaments + sngTournamentCount;

      // Emit the active count data
      await Sys.Io.emit("LobbyActiveCount", {
        onlinePlayers: getTotalOnlinePlayers,
        activeTables: totalRunningCaseGame,
        runningTournament,
      });
      return true;
    } catch (error) {
      console.error("getMainScreenCountData Error : ", error);
      return false;
    }
  },
};
