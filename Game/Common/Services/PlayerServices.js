"use strict";
var Sys = require("../../../Boot/Sys");

const mongoose = require("mongoose");
const playerModel = mongoose.model("player");
const socketModel = mongoose.model("socket");
const chipsTransferModel = mongoose.model("chipsTransfer");
const transactionModel = mongoose.model("transactions");
const newsModel = mongoose.model("News");
const allUsersTransactionHistoryModel = mongoose.model(
  "allUsersTransactionHistory"
);
const accountNumberUpdateReqModel = mongoose.model("acctNumUpdateReq");
const depositReceiptModel = mongoose.model("depositReceipt");
const withdrawModel = mongoose.model("withdraw");
const gameRulesModel = mongoose.model("gameRules");

module.exports = {
  create: async function (data) {
    try {
      let uniqId = "TP" + ((await playerModel.countDocuments({})) + 1000);
      const playerSchema = new playerModel({
        device_id: data.device_id,
        uniqId: uniqId,
        name: data.name,
        username: data.username,
        firstname: data.firstname,
        lastname: data.lastname,
        gender: data.gender,
        email: data.email,
        password: data.password,
        mobile: data.mobile,
        isFbLogin: data.isFbLogin,
        profilePic: data.profilePic,
        chips: data.chips,
        cash: data.cash,
        agentRole: data.agentRole,
        agentId: data.agentId,
        agentName: data.agentName,
        status: data.status,
        socketId: data.socketId,
        isCash: data.isCash,
        statistics: {
          cashgame: {
            noOfPlayedGames: 0,
            totalWonGame: 0,
            totalLoseGame: 0,
          },
          sng: {
            noOfPlayedGames: 0,
            totalWonGame: 0,
            totalLoseGame: 0,
          },
          tournament: {
            noOfPlayedGames: 0,
            totalWonGame: 0,
            totalLoseGame: 0,
          },
        },
      });
      let newPlayer = await playerSchema.save();
      if (newPlayer) {
        // New Player Register So Create New Entry in Socket DB
        const playerSchema = new socketModel({
          playerId: newPlayer.id,
          socketId: data.socketId,
        });
        let newSocket = await playerSchema.save();
        return newPlayer;
      } else {
        return newPlayer;
      }
    } catch (error) {
      Sys.Log.info("Error in Create  Player : " + error);
    }
  },
  createPlayer: async function (data) {
    try {
      let uniqId = "TP" + ((await playerModel.countDocuments({})) + 1000);
      data.uniqId = uniqId;
      return await playerModel.create(data);
    } catch (error) {
      Sys.Log.info("Error in create player : " + error);
    }
  },
  update: async function (id, query) {
    try {
      query.updatedAt = new Date();
      let player = await playerModel.updateOne({ _id: id }, query, {
        new: true,
      });
      return player;
    } catch (error) {
      Sys.Log.info("Error in Update Player : " + error);
    }
  },
  getOneByData: async function (data, select, setOption) {
    try {
      return await playerModel.findOne(data, select, setOption);
    } catch (error) {
      Sys.Log.info("Error in getOneByData : " + error);
    }
  },
  getCount: async function (data) {
    try {
      return await playerModel.countDocuments(data);
    } catch (error) {
      console.log("player Service Error in getCount : " + error);
      // return new Error(error);
    }
  },
  getByData: async function (data, select, setOption) {
    try {
      return await playerModel.find(data, select, setOption);
    } catch (error) {
      Sys.Log.info("Error in getByData : " + error);
    }
  },
  deleteManyPlayers: async function (data, select, setOption) {
    try {
      return await playerModel.deleteMany(data);
    } catch (error) {
      console.log("Error in getOneByData : ", error);
    }
  },

  getById: async function (id) {
    try {
      return await playerModel.findById(id);
    } catch (error) {
      Sys.Log.info("Error in getByData : " + error);
    }
  },
  getByIdForLocation: async function (id) {
    try {
      return await playerModel.find({ _id: id });
    } catch (error) {
      Sys.Log.info("Error in getByData : " + error);
    }
  },

  updatePlayerData: async function (condition, data) {
    try {      
      return await playerModel.findOneAndUpdate(condition, data,{new: true});
    } catch (e) {
      console.log("Error", e);
    }
  },

  deletePlayerData: async function (data) {
    try {
      return await playerModel.deleteOne(data);
    } catch (e) {
      console.log("Error", e);
    }
  },

  getPlayerCount: async function (data, select, setOption) {
    try {
      return await playerModel.countDocuments(data, select, setOption);
    } catch (error) {
      Sys.Log.info("Error in getPlayerCount : " + error);
    }
  },

  getNewsByData: async function (data, select, setOption) {
    try {
      return await newsModel.find(data, select, setOption);
    } catch (error) {
      Sys.Log.info("Error in getNewsByData : " + error);
    }
  },

  chipsTransferCreate: async function (data) {
    try {
      const chipsTransferSchema = new chipsTransferModel({
        playerId: data.playerId,
        receiverId: data.receiverId,
        chips: data.chips,
      });
      let newTransfer = await chipsTransferSchema.save();
      return newTransfer;
    } catch (error) {
      Sys.Log.info("Error in Chips Transfer Create : " + error);
    }
  },
  /**
   *
   */
  getPlayersByWinRate: async function () {
    try {
      return playerModel.aggregate([
        {
          $project: {
            username: 1,
            winRate: {
              $cond: [
                {
                  $eq: ["$statistics.tournament.noOfPlayedGames", 0],
                },
                0,
                {
                  $multiply: [
                    {
                      $divide: [100, "$statistics.tournament.noOfPlayedGames"],
                    },
                    "$statistics.tournament.totalWonGame",
                  ],
                },
              ],
            },
          },
        },
        { $sort: { winRate: -1 } },
      ]);
    } catch (err) {
      return new Error(err);
    }
  },

  insertRequest: async function (data) {
    try {
      return await accountNumberUpdateReqModel.create(data);
    } catch (err) {
      return new Error(err);
    }
  },

  insertDepositReceipt: async function (data) {
    try {
      return await depositReceiptModel.create(data);
    } catch (err) {
      return new Error(err);
    }
  },

  insertWithdrawData: async function (data) {
    try {
      return await withdrawModel.create(data);
    } catch (err) {
      return new Error(err);
    }
  },

  deleteWithdrawData: async function (query) {
    try {
      return await withdrawModel.deleteOne(query);
    } catch (err) {
      return new Error(err);
    }
  },

  getNewWithdrawCount: async function (query) {
    try {
      return await withdrawModel.countDocuments(query);
    } catch (err) {
      console.log("PlayerServices Error in getNewWithdrawCount", err);
      return new Error(err);
    }
  },

  getNewDepositCount: async function (query) {
    try {
      return await depositReceiptModel.countDocuments(query);
    } catch (err) {
      console.log("PlayerServices Error in getNewDepositCount", err);
      return new Error(err);
    }
  },
  createTransaction: async function (data) {
    try {
      return await transactionModel.create(data);
    } catch (error) {
      console.log("ChipsServices  Error in createTransaction", error);
      return new Error(error);
    }
  },
  insertData: async function (data) {
    try {
      return await allUsersTransactionHistoryModel.create(data);
    } catch (e) {
      console.log("AllUsersTransactionHistoryServices Error in insertData", e);
      return new Error(e);
    }
  },

  getRulesofPlay: async function () {
    try {
      return await gameRulesModel.findOne({});
    } catch (error) {
      console.log("Catched Error in getRulesofPlay :", error);
      return new Error(error);
    }
  },

  getByData: async function (data) {
    //console.log('Find By Data:',data)
    try {
      return await playerModel.find(data);
    } catch (e) {
      console.log("PlayerServices Error in getByData", e);
      return new Error(e);
    }
  },

  getPlayerData: async function (data) {
    try {
      return await playerModel.find(data);
    } catch (e) {
      console.log("PlayerServices Error in getPlayerData", e);
      return new Error(e);
    }
  },

  getPlayerCount: async function (data) {
    try {
      return await playerModel.countDocuments(data);
    } catch (e) {
      console.log("PlayerServices Error in getPlayerCount", e);
      return new Error(e);
    }
  },

  getPlayersCount: async function (data) {
    try {
      return await playerModel.countDocuments(data);
    } catch (e) {
      console.log("PlayerServices Error in getPlayerCount", e);
      return new Error(e);
    }
  },

  getSinglePlayerData: async function (data, column) {
    try {
      return await playerModel.findOne(data).select(column);
    } catch (e) {
      console.log("PlayerServices Error in getSinglePlayerData", e);
      return new Error(e);
    }
  },

  getPlayerDatatable: async function (query, length, start, column) {
    try {
      query.deleted = { $ne: true };
      return await playerModel
        .find(query)
        .skip(start)
        .limit(length)
        .select(column)
        .lean();
    } catch (e) {
      console.log("PlayerServices Error in getPlayerDataTable", e);
      return new Error(e);
    }
  },

  getPlayerSortedDataTable: async function (
    query,
    length,
    start,
    sort,
    column
  ) {
    try {
      query.deleted = { $ne: true };
      return await playerModel
        .find(query)
        .sort(sort)
        .skip(start)
        .limit(length)
        .select(column)
        .lean();
    } catch (e) {
      console.log("PlayerServices Error in getPlayerDataTable", e);
      return new Error(e);
    }
  },

  insertPlayerData: async function (data) {
    try {
      data.uniqId = "TP" + ((await playerModel.countDocuments({})) + 1000);
      console.log("UniqId", data.uniqId);
      return await playerModel.create(data);
    } catch (e) {
      console.log("PlayerServices Error in insertPlayerData", e);
      return new Error(e);
    }
  },

  createPlayerData: async function (data) {
    try {
      // data.uniqId = 'SP'+(await playerModel.countDocuments({}) + 1000);
      console.log("UniqId", data.uniqId);
      return await playerModel.create(data);
    } catch (e) {
      console.log("PlayerServices Error in insertPlayerData", e);
      return new Error(e);
    }
  },

  deletePlayer: async function (data) {
    try {
      return await playerModel.deleteOne({ _id: data });
    } catch (e) {
      console.log("PlayerServices Error in deletePlayer", e);
      return new Error(e);
    }
  },

  FindOneUpdatePlayerData: async function (condition, data, opts) {
    try {
      // data.deleted = false;
      return await playerModel.findOneAndUpdate(condition, data, opts);
    } catch (e) {
      console.log("PlayerServices Error in FindOneUpdatePlayerData", e);
      throw e;
    }
  },
  updateOnePlayerData: async function (condition, data) {
    try {
      return await playerModel.updateOne(condition, data);
    } catch (e) {
      console.log("PlayerServices Error in updateOnePlayerData", e);
      return new Error(e);
    }
  },
  getLimitPlayer: async function (data) {
    try {
      return await playerModel.find(data).limit(10).sort({ createdAt: -1 });
    } catch (e) {
      console.log("PlayerServices Error in getLimitPlayer", e);
      return new Error(e);
    }
  },

  getLimitedPlayerWithSort: async function (data, limit, sortBy, sortOrder) {
    try {
      return await playerModel
        .find(data)
        .sort({ chips: sortOrder })
        .limit(limit);
    } catch (e) {
      console.log("PlayerServices Error in getLimitedPlayerWithSort", e);
      return new Error(e);
    }
  },

  aggregateQuery: async function (data) {
    try {
      return await playerModel.aggregate(data);
    } catch (e) {
      console.log("PlayerServices Error in aggregateQuery", e);
      return new Error(e);
    }
  },

  updateMultiplePlayerData: async function (condition, data) {
    try {
      await playerModel.update(condition, data, { multi: true });
    } catch (e) {
      console.log("PlayerServices Error in updateMultiplePlayerData", e);
      return new Error(e);
    }
  },

  getPlayerExport: async function (query, pageSize) {
    try {
      query.deleted = { $ne: true };
      return await playerModel.find(query).limit(pageSize);
    } catch (e) {
      console.log("PlayerServices Error in getPlayerExport", e);
      return new Error(e);
    }
  },

  getLoggedInTokens: async function () {
    try {
      // data.deleted = false;
      return await playerModel
        .find({ loginToken: { $ne: null } })
        .select({ loginToken: 1, _id: 0 });
    } catch (e) {
      console.log("Error", e);
      return new Error(e);
    }
  },

  getRequestCount: async function (data) {
    try {
      return await accountNumberUpdateReqModel.countDocuments(data);
    } catch (e) {
      console.log("PlayerServices Error in getRequestCount", e);
      return new Error(e);
    }
  },

  getRequestDataTable: async function (query, length, start) {
    try {
      return await accountNumberUpdateReqModel
        .find(query)
        .skip(start)
        .limit(length)
        .populate("playerId", {
          userId: 1,
          _id: 0,
          username: 1,
          accountNumber: 1,
          uniqId: 1,
        })
        .lean();
    } catch (e) {
      console.log("PlayerServices Error in getPlayerDataTable", e);
      return new Error(e);
    }
  },

  getSingleRequestData: async function (id) {
    try {
      return await accountNumberUpdateReqModel.findById(id);
    } catch (err) {
      console.log("PlayerServices Error in getSingleRequestData", e);
      return new Error(err);
    }
  },

  updateRequestData: async function (id) {
    try {
      return await accountNumberUpdateReqModel.update(
        { _id: ObjectId(id) },
        { action: true }
      );
    } catch (error) {
      console.log("PlayerServices Error in updateRequestData", e);
      return new Error(e);
    }
  },

  getDepositReceiptCount: async function (data) {
    try {
      return await depositReceiptModel.countDocuments(data);
    } catch (e) {
      console.log("PlayerServices Error in getDepositReceiptCount", e);
      return new Error(e);
    }
  },

  getDepositReceiptDataTable: async function (query, popQuery, length, start) {
    try {
      return await depositReceiptModel
        .find(query)
        .skip(start)
        .limit(length)
        .populate(
          "playerId",
          { userId: 1, _id: 0, username: 1, accountNumber: 1, uniqId: 1 },
          popQuery
        )
        .lean();
    } catch (e) {
      console.log("PlayerServices Error in getDepositReceiptDataTable", e);
      return new Error(e);
    }
  },

  updateDepositData: async function (id, data) {
    try {
      return await depositReceiptModel.update({ _id: ObjectId(id) }, data);
    } catch (error) {
      console.log("PlayerServices Error in updateDepositData", e);
      return new Error(e);
    }
  },

  getSingleReceiptData: async function (id) {
    try {
      return await depositReceiptModel.findById(id);
    } catch (err) {
      console.log("PlayerServices Error in getSingleRequestData", e);
      return new Error(err);
    }
  },

  getWithdrawCount: async function (data) {
    try {
      return await withdrawModel.countDocuments(data);
    } catch (e) {
      console.log("PlayerServices Error in getWithdrawCount", e);
      return new Error(e);
    }
  },

  getWithdrawDataTable: async function (query, popQuery, length, start) {
    try {
      return await withdrawModel
        .find(query)
        .skip(start)
        .limit(length)
        .populate(
          "playerId",
          {
            _id: 0,
            userId: 1,
            username: 1,
            chips: 1,
            accountNumber: 1,
            uniqId: 1,
          },
          popQuery
        )
        .lean();
    } catch (e) {
      console.log("PlayerServices Error in getWithdrawDataTable", e);
      return new Error(e);
    }
  },

  updateWithdrawData: async function (id, data) {
    try {
      return await withdrawModel.update({ _id: ObjectId(id) }, data);
    } catch (error) {
      console.log("PlayerServices Error in updateWithdrawData", e);
      return new Error(e);
    }
  },

  updateWithdrawNotification: async function (query, data) {
    try {
      return await withdrawModel.updateMany(query, data);
    } catch (error) {
      console.log("PlayerServices Error in updateWithdrawNotification", e);
      return new Error(error);
    }
  },

  getSingleWithdrawData: async function (id) {
    try {
      return await withdrawModel.findById(id);
    } catch (err) {
      console.log("PlayerServices Error in getSingleRequestData", err);
      return new Error(err);
    }
  },

  getNewWithdrawCount: async function (query) {
    try {
      return await withdrawModel.countDocuments(query);
    } catch (err) {
      console.log("PlayerServices Error in getNewWithdrawCount", err);
      return new Error(err);
    }
  },

  getNewDepositCount: async function (query) {
    try {
      return await depositReceiptModel.countDocuments(query);
    } catch (err) {
      console.log("PlayerServices Error in getNewDepositCount", err);
      return new Error(err);
    }
  },

  updateDepositNotification: async function (query, data) {
    try {
      return await depositReceiptModel.updateMany(query, data);
    } catch (error) {
      console.log("PlayerServices Error in updateDepositNotification", e);
      return new Error(error);
    }
  },

  bulkUpdatePlayer : async function (data) {
    try {
      return await playerModel.bulkWrite(data)
    } catch (error) {
      console.error('error in bulkupdate player',error);
      throw new Error(error.message);
    }
  }
};
