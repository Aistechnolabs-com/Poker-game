const Sys = require("../../Boot/Sys");
const moment = require("moment");

module.exports = {
  home: async function (req, res) {
    try {
      let latestPalyer = await Sys.App.Services.PlayerServices.getLimitPlayer(
        { isBot: false, deleted: false }
      );
      for (let m = 0; m < latestPalyer.length; m++) {
        let dt = new Date(latestPalyer[m].createdAt);
        latestPalyer[m].createdAtFormated = moment(dt).format("YYYY/MM/DD");
      }

      // Total game Played
      //let getTotalGamePlayed = await Sys.App.Services.GameService.getGameCount();
      let getTotalGamePlayed =
        await Sys.App.Services.GameService.getTotalGameCount();
      let getTotalPlayer =
        await Sys.App.Services.PlayerServices.getPlayerCount();
      let getTotalOnlinePlayers = Sys.Io.engine.clientsCount;
      let getTopPlayers =
        await Sys.App.Services.PlayerServices.getLimitedPlayerWithSort(
          {},
          5,
          "chips",
          -1
        );

      //dates of 31 days
      let endDate = moment().format("DD MMMM  Y"); // total 31 days report
      let startDate = moment().subtract(30, "days").format("DD MMMM  Y");

      //START: get running game count 23-08-2019 chirag
      let totalPlayingPly = 0;
      let runningRoom = await Sys.App.Services.RoomServices.getRoomData({
        status: "Running",
      });

      for (const room of runningRoom) {
        totalPlayingPly += room.players.filter(
          (player) => player.status !== "Left"
        ).length;
      }

      console.log("Total playing player: ", totalPlayingPly);
      console.log("Total running room: ", runningRoom.length);

      //END: get running game count 23-08-2019 chirag

      // console.log("req.session.details: ", req.session.details);
      function convertBigNumber(num) {
        if (num < 1000) return `${num}`;

        // Define suffixes for large numbers
        const suffixes = [
          "",
          "K",
          "M",
          "B",
          "T",
          "Q",
          "Qi",
          "Sx",
          "Sp",
          "Oc",
          "No",
        ]; // Extend as needed
        const tier = Math.floor(Math.log10(Math.abs(num)) / 3); // Determine the tier index

        // If tier index exceeds the length of suffixes, adjust accordingly
        const suffix = suffixes[tier] || `e+${tier * 3}`; // Fallback to scientific notation if out of range

        // Scale number to the appropriate tier and format it
        const scaled = num / Math.pow(10, tier * 3);
        return scaled.toFixed(3) + suffix;
      }

      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        //activeGames: activeGames,
        //activeTables: activeTables,
        //newUsers: newUsers,
        //winnersToday: winnersToday,
        //activePlayers: activePlayers,
        // topFiveWinner: topFiveWinner,
        classActive: "active",
        user: req.session.details,
        latestPalyer: latestPalyer,

        totalGamePlayed: convertBigNumber(getTotalGamePlayed),
        toalPlayer: getTotalPlayer,
        totalOnlinePlayers: getTotalOnlinePlayers,
        topPlayers: getTopPlayers,
        //platformData:platformdataObj,
        chartStartDate: startDate,
        chartEndDate: endDate,
        totalPlayingPly: totalPlayingPly,
        totalRunningGame: runningRoom.length,
      };
      return res.render("templates/dashboard", data);
    } catch (e) {
      console.error("Error in homepage api", e);
      return res.send({ status: 'fail', msg: 'Something went wrong' });
    }
  },
  graph: async function (req, res) {
    try {
      let endDate = moment().format("DD MMMM  Y"); // total 31 days report
      let startDate = moment().subtract(30, "days").format("DD MMMM  Y");
      let data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        classActive: "active",
        user: req.session.details,
        chartStartDate: startDate,
        chartEndDate: endDate,
      };
      return res.render("templates/graph", data);
    } catch (e) {
      console.error("Error on graph page", e);
      return res.send({ status: 'fail', msg: 'Something went wrong' });
    }
  },

  getMonthlyPlayedGameChart: async function (req, res) {
    try {
      let endDate = moment().add(1, "days").format("YYYY-MM-DD"); // total 31 days report
      let startDate = moment().subtract(30, "days").format("YYYY-MM-DD");
      console.log("start", startDate);
      console.log("end date", endDate);
      let query = [
        {
          $match: {
            createdAt: {
              $gte: new Date(startDate),
              $lt: new Date(endDate),
            },
          },
        },
        {
          $group: {
            _id: {
              $add: [{ $dayOfYear: "$createdAt" }],
            },
            createdAt: { $first: "$createdAt" },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ];

      let monthlyGamePlayed = await Sys.App.Services.GameService.aggregateQuery(
        query
      );

      let dailyGamePlayedArray = [];
      let dateArray = [];
      for (user of monthlyGamePlayed) {
        console.log("game played**********888", user);
        dailyGamePlayedArray.push(user.count);
        dateArray.push(moment(user.createdAt).format("DD-MM"));
      }
      return res.json({
        dailyGamePlayedArray: dailyGamePlayedArray,
        dateArray: dateArray,
      });
    } catch (error) {
      console.error("Error in getMonthlyPlayedGameChart", error);
      return res.send({ status: 'fail', msg: 'Something went wrong' });
    }
  },

  getGameUsageChart: async function (req, res) {
    try {
      let getTotalPlayer = await Sys.App.Services.PlayerServices.getPlayerCount();
      let platformdataObj = {};
      if (getTotalPlayer != 0) {
        let platformQuery = [
          {
            $group: {
              _id: { platform_os: "$platform_os" },
              count: { $sum: 1 }, //status as platform
            },
          },
          {
            $project: {
              count: 1,

              percentage: {
                $multiply: [{ $divide: [100, getTotalPlayer] }, "$count"],
              },
            },
          },
        ];

        let getPlatformdata =
          await Sys.App.Services.PlayerServices.aggregateQuery(platformQuery);
        console.log("getPlatformdata :", getPlatformdata);
        platformdataObj.android = getPlatformdata.filter(
          (platform) => platform._id.platform_os == "android"
        );
        platformdataObj.ios = getPlatformdata.filter(
          (platform) => platform._id.platform_os == "ios"
        );

        platformdataObj.webCount = getPlatformdata.filter(
          (platform) => platform._id.platform_os == "other" ||
            platform._id.platform_os == null || platform._id.platform_os == "webgl" || platform._id.platform_os == "web"
        )
        // platformdataObj.webCount = getPlatformdata
        //   .filter(
        //     (platform) =>
        //       platform._id.platform_os == "other" ||
        //       platform._id.platform_os == null || platform._id.platform_os == "webgl" || platform._id.platform_os == "web"
        //   )
        //   .reduce((partial_sum, a) => partial_sum.count + a.count, 0);
      }

      console.log("platform", platformdataObj);
      return res.json(platformdataObj);
    } catch (error) {
      console.error("Error in getGameUsageChart", error);
      return res.send({ status: 'fail', msg: 'Something went wrong' });

    }
  },

  getNotificationCount: async function (req, res) {
    try {
      const [newWithdrawReq, newDepositReceipt] = await Promise.all([
        Sys.App.Services.PlayerServices.getNewWithdrawCount({ seen: false }),
        Sys.App.Services.PlayerServices.getNewDepositCount({ seen: false }),
      ]);
      return res.json({
        withdrawCount: newWithdrawReq,
        depositCount: newDepositReceipt,
      });
    } catch (err) {
      console.error("Error in getNotificationCount", err);
      return res.send({ status: 'fail', msg: 'Something went wrong' });
    }
  },
};
