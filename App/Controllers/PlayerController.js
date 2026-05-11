const Sys = require('../../Boot/Sys');
const bcrypt = require('bcryptjs');
const rolesArray = ['admin', 'master', 'agent', 'childAgent'];
const moment = require('moment-timezone');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const fortuna = require('javascript-fortuna');
const nodemailer = require('nodemailer');
const { v1: uuidv1 } = require("uuid");
fortuna.init();
const gameURL = "/html/index.html";
const loginRedirectUrl = Sys.Config.Texas.loginRedirectUrl;
const jwtcofig = {
  'secret': 'AisJwtAuth'
};
const defaultTransport = nodemailer.createTransport({
  host: Sys.Config.App.smtpMailer.auth.host,
  port: Sys.Config.App.smtpMailer.auth.port,
  secure: true,
  auth: {
    user: Sys.Config.App.smtpMailer.auth.user,
    pass: Sys.Config.App.smtpMailer.auth.pass
  }
});
module.exports = {

  closeEssentials: async (req, res) => {
    try {
      console.log("player session", req.session);
      let msg = { status: true, message: "done" }
      if (req.session?.web?.details?.id) {
        let userId = req.session.web.details.id;
        console.log(Sys.ConnectedPlayers[userId]?.socketId);
        if (Sys.ConnectedPlayers[userId] && Sys.ConnectedPlayers[userId].socketId) {
          Sys.Io.to(Sys.ConnectedPlayers[userId].socketId).emit('closeEssentials', {
            playerId: userId
          });
        } else {
          msg.message = `Player not connected`
          msg.status = false
        }
      } else {
        msg.message = `Token expired!`
        msg.status = false
      }
      return res.send(msg);
    } catch (error) {
      console.error('Error in closeEssentials :', error);
      return res.send({ status: false, message: "Something went wrong" });
    }
  },

  player: async function (req, res) {
    try {

      // update isLatest flag to 1
      /*await Sys.App.Services.PlayerServices.updateMultiplePlayerData(
      {
        isLatest: '0'
          // image: req.files.image.name
        },{
          isLatest: '1',
        }
        )*/
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        playerActive: 'active',
        PlayerMenu: 'active menu-open'
      };
      return res.render('player/player', data);
    } catch (e) {
      console.error("Error while rendering player page", e);
      return res.redirect('/dashboard');
    }
  },

  getPlayer: async function (req, res) {
    try {
      console.log("req.session.details.id", req.session.details.id);
      console.log("Get Player API called");

      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      const $match = {
        'isBot': false,
        'deleted': false,
        'agentId': req.session.details.id
      }

      if (search != '') {
        $match.username = { $regex: '.*' + search + '.*' };
      }

      const playerCount = await Sys.App.Services.PlayerServices.getPlayersCount($match);

      const aggregationPipeline = [
        {
          '$match': $match
        },
        {
          '$sort': { 'uniqId': 1 }
        },
        {
          '$skip': start
        },
        {
          '$limit': length
        }
        , {
          '$project': {
            'uniqId': 1,
            'username': 1,
            'firstname': 1,
            'lastname': 1,
            'email': 1,
            'chips': 1,
            'status': 1,
            'agentName': 1,
            'mobile': 1,
            'isCash': 1,
            'agentId': 1,
            'createdAt': 1
          }
        }, {
          '$lookup': {
            'from': 'allUsersTransactionHistory',
            'let': {
              'id': '$_id',
              'idstr': { '$toString': '$_id' }
            },
            'pipeline': [
              {
                '$match': {
                  '$expr': {
                    '$or': [
                      {
                        '$eq': [
                          '$receiverId', '$$idstr'
                        ]
                      }, {
                        '$eq': [
                          '$player', '$$id'
                        ]
                      }
                    ]
                  }
                }
              }, {
                '$project': {
                  'type': 1,
                  'chips': 1,
                  'totalRack': 1
                }
              }, {
                '$group': {
                  '_id': null,
                  'totalRack': {
                    '$sum': '$totalRack'
                  },
                  'deposit': {
                    '$sum': {
                      '$cond': [
                        {
                          '$eq': [
                            '$type', 'deposit'
                          ]
                        }, { '$toDouble': '$chips' }, 0
                      ]
                    }
                  },
                  'deduct': {
                    '$sum': {
                      '$cond': [
                        {
                          '$eq': [
                            '$type', 'deduct'
                          ]
                        }, { '$toDouble': '$chips' }, 0
                      ]
                    }
                  }
                }
              }, {
                '$project': {
                  '_id': 0,
                  'totalRack': 1,
                  'deposit': 1,
                  'deduct': 1
                }
              }
            ],
            'as': 'report'
          }
        }, {
          '$unwind': {
            'path': '$report',
            'preserveNullAndEmptyArrays': true
          }
        },
      ]

      const aggregateResult = await Sys.App.Services.PlayerServices.aggregateQuery(aggregationPipeline);

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': playerCount,
        'recordsFiltered': playerCount,
        'data': aggregateResult,
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getPlayers API", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  getActivePlayer: async function (req, res) {
    try {
      let query = {};
      let data = await Sys.App.Services.PlayerServices.getPlayerData(query);
      const obj = {
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in get active player", e);
      return res.send({ status: "fail", message: "Something went wrong" });
    }
  },

  addPlayer: async function (req, res) {
    try {
      let agent = await Sys.App.Services.agentServices.getByData();
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        playerActive: 'active',
        agentData: agent
      };

      return res.render('player/add', data);
    } catch (e) {
      console.error("Error in addPlayer page", e);
      return res.redirect('/dashboard');
    }
  },

  addPlayerPostData: async function (req, res) {
    try {
      // res.send(req.files.image.name); return;
      let username = req.body.username;
      username = username.toLowerCase();
      let agentRole = req.session.details.role;
      let agentId = req.session.details.id;
      let agentName = req.session.details.username;

      if (req.body.agentId && req.body.agentId != "admin") {
        let agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.body.agentId });
        console.log("agent", agent);

        if (agent && !(agent instanceof Error)) {
          agentRole = agent.role;
          agentId = agent._id;
          agentName = agent.username;
        }
      }
      let player = await Sys.App.Services.PlayerServices.getPlayerData({ mobile: req.body.mobile });
      if (player && player.length > 0) {
        req.flash('error', 'Mobile Number Already Present');
        res.redirect('/allplayers');
        return;

      } else {

        player = await Sys.App.Services.PlayerServices.getPlayerData({ username: username });
        if (player && player.length > 0) {
          req.flash('error', 'Username Already Exist');
          res.redirect('/allplayers');
          return;
        } else {
          let statistics = {
            cashgame: {
              noOfPlayedGames: 0,
              totalWonGame: 0,
              totalLoseGame: 0
            },
            sng: {
              noOfPlayedGames: 0,
              totalWonGame: 0,
              totalLoseGame: 0
            },
            tournament: {
              noOfPlayedGames: 0,
              totalWonGame: 0,
              totalLoseGame: 0
            }
          };
          let password = req.body.password;
          if (password.length == 60) {
            req.body.password = bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null)
          } else {
            req.body.password = req.body.password
          }
          await Sys.App.Services.PlayerServices.insertPlayerData(
            {
              username: username,
              firstname: req.body.firstname,
              lastname: req.body.lastname,
              mobile: req.body.mobile,
              email: req.body.email,
              gender: req.body.gender,
              isBot: req.body.bot,
              password: req.body.password,//bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null),
              device_id: 'abcd',
              chips: 0,
              diamonds: 0,
              agentRole: agentRole,
              agentId: agentId,
              agentName: agentName,
              isCash: true,
              socketId: '1234',
              statistics: statistics,
              isSuperPlayer: req.body.isSuperPlayer,
              accountNumber: req.body.accountNumber,
              fcmId: ''
              // image: req.files.image.name
            }
          )
          req.flash('success', 'Player create successfully');
          return res.redirect('/allplayers');
        }
      }
      // req.flash('success', 'Player Registered successfully');
      // res.redirect('/admin');
    } catch (e) {
      console.error("Error in addPlayerPostData", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/allplayers');
    }
  },

  editPlayer: async function (req, res) {
    try {
      let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.params.id });
      let agent = await Sys.App.Services.agentServices.getByData();
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        playerActive: 'active',
        player: player,
        agentData: agent
      };
      req.session.playerBack = req.header('Referer');
      return res.render('player/add', data);
      // res.send(player);
    } catch (e) {
      console.error("Error in editPlayer page", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/dashboard');
    }
  },


  editPlayerPostData: async function (req, res) {
    try {
      let username = req.body.username;
      username = username.toLowerCase();

      let agentRole = req.session.details.role;
      let agentId = req.session.details.id;
      let agentName = req.session.details.username;

      if (req.body.agentId && req.body.agentId != "admin") {
        let agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.body.agentId });
        console.log("agent", agent);

        if (agent && !(agent instanceof Error)) {
          agentRole = agent.role;
          agentId = agent._id;
          agentName = agent.username;
        }
      }

      let player = await Sys.App.Services.PlayerServices.getPlayerData({ _id: req.params.id });
      if (player && player.length > 0) {

        if (req.files) {
          let image = req.files.image;

          // Use the mv() method to place the file somewhere on your server 
          image.mv('/profile/' + req.files.image.name, function (err) {
            if (err) {
              console.log('Error while uploading file', err);
              console.error('Error while uploading file', err);
              // req.flash('error', 'User Already Present');
              // return res.redirect('/admin');
            }

            // res.send('File uploaded!');
          });
        }
        let oldPlayer = await Sys.App.Services.PlayerServices.getPlayerData({ mobile: req.body.mobile });
        if (oldPlayer && oldPlayer.length > 0 && oldPlayer[0].username != player[0].username) {
          req.flash('error', 'Mobile Number Already Present');
          res.redirect('/playerEdit/' + req.params.id);
          return;

        }
        oldPlayer = await Sys.App.Services.PlayerServices.getPlayerData({ username: username });
        if (oldPlayer && oldPlayer.length > 0 && oldPlayer[0].username != player[0].username) {
          req.flash('error', 'Username Already Exist');
          res.redirect('/playerEdit/' + req.params.id);
          return;

        }
        let data = {
          username: username,
          firstname: req.body.firstname,
          lastname: req.body.lastname,
          mobile: req.body.mobile,
          // email: req.body.email,
          gender: req.body.gender,
          isBot: req.body.bot,
          accountNumber: req.body.accountNumber,
          isSuperPlayer: req.body.isSuperPlayer,
          agentRole: agentRole,
          agentId: agentId,
          agentName: agentName,
          accountNumber: req.body.accountNumber,
          // status: req.body.bot,
          // password : bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null),
          // password : bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null)
          // image: req.files.image.name
        }
        if (req.body.password && req.body.password != '') {
          let password = req.body.password;
          if (password.length == 60) {
            data.password = bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null)
          } else {
            data.password = req.body.password
          }
          // data.password = req.body.password; //bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null);

        }
        // console.log('data',data); return false;
        if (player[0].isSuperPlayer != req.body.isSuperPlayer) {
          let allRoom = await Sys.App.Services.RoomServices.getByData({
            'isTournamentTable': false
          });
          if (allRoom.length > 0) {
            for (let j = 0; j < allRoom.length; j++) {
              let roomData = allRoom[j];
              if (roomData.players.length > 0) {
                for (let k = 0; k < roomData.players.length; k++) {
                  if (roomData.players[k].id == player[0].id) {
                    if (roomData.tableType == 'texas') {
                      await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: player[0].id
                      });
                    } else if (roomData.tableType == 'omaha') {
                      await Sys.Game.CashGame.Omaha.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: player[0].id
                      });
                    } else if (roomData.tableType == 'PLO6') {
                      await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: player[0].id
                      });
                    } else {
                      await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: player[0].id
                      });
                    }
                  }
                }
              }
              if (roomData.waitingPlayers.length > 0) {
                for (let k = 0; k < roomData.waitingPlayers.length; k++) {
                  if (roomData.waitingPlayers[k].id == player[0].id) {
                    if (roomData.tableType == 'texas') {
                      await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: player[0].id
                      });
                    } else if (roomData.tableType == 'omaha') {
                      await Sys.Game.CashGame.Omaha.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: player[0].id
                      });
                    } else if (roomData.tableType == 'PLO6') {
                      await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: player[0].id
                      });
                    } else {
                      await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: player[0].id
                      });
                    }
                  }
                }
              }
            }
          }
          await Sys.Io.to(player[0].socketId).emit('forceLogOut', {
            playerId: player[0].id,
            message: "You don't have access to play."
          });
          await Sys.Game.Common.Services.SocketServices.update({
            playerId: player[0].id,
            socketId: ''
          });
        }
        await Sys.App.Services.PlayerServices.updatePlayerData({ _id: req.params.id }, data)
        req.flash('success', 'Player update successfully');
        return res.redirect('/playerEdit/' + req.params.id);
      } else {
        req.flash('error', 'No User found');
        return res.redirect(req.session.playerBack);
      }
    } catch (e) {
      console.error("Error in editPlayerPostData", e);
      req.flash('error', 'Something went wrong.');
      return res.redirect(req.session.playerBack);
    }
  },


  getPlayerDelete: async function (req, res) {
    try {
      let player = await Sys.App.Services.PlayerServices.getPlayerData({ _id: req.body.id });
      if (player || player.length > 0) {
        await Sys.App.Services.PlayerServices.deletePlayer(req.body.id)
        return res.send("success");
      } else {
        return res.send("error");
      }
    } catch (e) {
      console.error("Error in getPlayerDelete", e);
      return res.send("error");
    }
  },

  active: async function (req, res) {
    try {
      let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.body.id });
      if (player || player.length > 0) {
        if (player.status == 'active') {
          await Sys.App.Services.PlayerServices.updatePlayerData(
            {
              _id: req.body.id
            }, {
            status: 'Block'
          }
          )
        } else {
          await Sys.App.Services.PlayerServices.updatePlayerData(
            {
              _id: req.body.id
            }, {
            status: 'active'
          }
          )
        }
        //req.flash('success','Status updated successfully');
        return res.send("success");
      } else {
        req.flash('error', 'Problem while updating Status.');
        return res.send("error");
      }

    } catch (e) {
      console.error("Error in active player api", e);
      return res.send("error");
    }
  },

  inActive: async function (req, res) {
    try {
      let player = await Sys.App.Services.PlayerServices.getPlayerData({ _id: req.body.id });
      if (player || player.length > 0) {

        await Sys.App.Services.PlayerServices.updatePlayerData(
          {
            _id: req.params.id
          }, {
          status: 'inactive'
        }
        )
        return res.send("success");
      } else {
        return res.send("error");
      }
    } catch (e) {
      console.log("Error in inactive player api", e);
      return res.send("error");
    }
  },

  convert: async function (req, res) {
    try {
      let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.body.id });
      if (player || player.length > 0) {
        console.log("convert player details", player.username, player.uniqId);
        if (!player.isCash) {
          let allRoom = await Sys.App.Services.RoomServices.getByData({
            'isTournamentTable': false
          });
          if (allRoom.length > 0) {
            for (let j = 0; j < allRoom.length; j++) {
              let roomData = allRoom[j];
              if (roomData.players.length > 0) {
                for (let k = 0; k < roomData.players.length; k++) {
                  if (roomData.players[k].id == req.body.id) {
                    if (roomData.tableType == 'texas') {
                      await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else if (roomData.tableType == 'omaha') {
                      await Sys.Game.CashGame.Omaha.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else if (roomData.tableType == 'PLO6') {
                      await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else {
                      await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    }
                  }
                }
              }
              if (roomData.waitingPlayers.length > 0) {
                for (let k = 0; k < roomData.waitingPlayers.length; k++) {
                  if (roomData.waitingPlayers[k].id == req.body.id) {
                    if (roomData.tableType == 'texas') {
                      await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else if (roomData.tableType == 'omaha') {
                      await Sys.Game.CashGame.Omaha.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else if (roomData.tableType == 'PLO6') {
                      await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else {
                      await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    }
                  }
                }
              }
            }
          }
          // const superAdmin = await Sys.App.Services.UserServices.getSingleUserData({ isSuperAdmin: true });
          await Sys.App.Services.PlayerServices.updatePlayerData({
            _id: req.body.id
          }, {
            isCash: true,
            chips: 0,
            agentRole: req.session.details.role,
            agentId: req.session.details.id,
            socketId: ""
          });

          // Count total deposit chips and deduct it all for making profit zero
          let depositQuery = [{
            '$match': {
              'receiverId': req.body.id,
              'type': 'deposit'
            }
          }, {
            '$group': {
              '_id': '$type',
              'chips': {
                '$sum': {
                  '$toDouble': '$chips'
                }
              }
            }
          }];
          let depositResult = await Sys.App.Services.AllUsersTransactionHistoryServices.aggregateQuery(depositQuery);
          console.log("depositResult", depositResult);
          let totalDepositAmount = depositResult.find(element => element._id == 'deposit') || { _id: "deposit", chips: 0 };

          let traNumber = + new Date();
          let sessionData = {
            'receiverId': req.body.id,
            'providerId': req.session.details.id,
            'providerRole': 'Player',
            'providerEmail': player.username + " (player)",
            // 'chips': parseFloat( parseFloat(player.chips).toFixed(2) ),
            'chips': parseFloat(totalDepositAmount.chips),
            'cash': '',
            'remark': 'Deduct all chips and convert to cash',
            'transactionNumber': 'DE-' + traNumber,
            'beforeBalance': eval(parseFloat(player.chips).toFixed(2)),
            'afterBalance': 0,
            'type': 'deduct',
            'uniqId': player.uniqId,
            'user_id': player._id,
            'category': 'debit',
            'status': 'success'
          };
          await Sys.App.Services.AllUsersTransactionHistoryServices.insertData(sessionData);

          await Sys.Io.to(player.socketId).emit('forceLogOut', {
            playerId: req.body.id,
            message: "You don't have access to play."
          });

          if (Sys.ConnectedPlayers[player.id] && Sys.ConnectedPlayers[player.id].socketId) {
            delete Sys.ConnectedPlayers[player.id].socketId;
            // console.log("Updated Sys.ConnectedPlayers on Player Convert", Sys.ConnectedPlayers);
          }
          await Sys.Game.Common.Services.SocketServices.update({
            playerId: req.body.id,
            socketId: ''
          });
        }
        // req.flash('success','Status updated successfully');
        return res.send("success");
      } else {
        return res.send("error");
      }
    } catch (err) {
      console.error("Error in convert players", err);
      return res.send("error");
    }
  },

  resetPlayer: async function (req, res) {
    try {
      let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.body.id });
      if (player || player.length > 0) {
        console.log("rest player details", player.username, player.uniqId);
        if (player.isCash) {
          let allRoom = await Sys.App.Services.RoomServices.getByData({
            'isTournamentTable': false
          });
          if (allRoom.length > 0) {
            for (let j = 0; j < allRoom.length; j++) {
              let roomData = allRoom[j];
              if (roomData.players.length > 0) {
                for (let k = 0; k < roomData.players.length; k++) {
                  if (roomData.players[k].id == req.body.id) {
                    if (roomData.tableType == 'texas') {
                      await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else if (roomData.tableType == 'omaha') {
                      await Sys.Game.CashGame.Omaha.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else if (roomData.tableType == 'PLO6') {
                      await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else {
                      await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    }
                  }
                }
              }
              if (roomData.waitingPlayers.length > 0) {
                for (let k = 0; k < roomData.waitingPlayers.length; k++) {
                  if (roomData.waitingPlayers[k].id == req.body.id) {
                    if (roomData.tableType == 'texas') {
                      await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else if (roomData.tableType == 'omaha') {
                      await Sys.Game.CashGame.Omaha.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else if (roomData.tableType == 'PLO6') {
                      await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    } else {
                      await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.leftRoom({
                        roomId: roomData.id,
                        playerId: req.body.id
                      });
                    }
                  }
                }
              }
            }
          }
          let parentAgent = await Sys.App.Services.UserServices.getSingleUserData({ isSuperAdmin: true });
          let transaction = {
            to: player.id,
            from: parentAgent.id,
            chips: player.chips,
            fromRole: 'admin',
            action: "deduct",
            toRole: 'player'
          }
          let response = await Sys.Helper.Poker.Transaction(transaction);
          console.log("response", response);
          await Sys.App.Services.PlayerServices.updatePlayerData(
            {
              _id: player.id
            }, {
            $set: { deleted: true }
          }
          );
          let statistics = {
            cashgame: {
              noOfPlayedGames: 0,
              totalWonGame: 0,
              totalLoseGame: 0
            },
            sng: {
              noOfPlayedGames: 0,
              totalWonGame: 0,
              totalLoseGame: 0
            },
            tournament: {
              noOfPlayedGames: 0,
              totalWonGame: 0,
              totalLoseGame: 0
            }
          };
          await Sys.App.Services.PlayerServices.createPlayerData(
            {
              uniqId: player.uniqId,
              username: player.username,
              firstname: player.firstname,
              lastname: player.lastname,
              mobile: player.mobile,
              email: player.email,
              gender: player.gender,
              isBot: player.isBot,
              password: player.password,
              device_id: player.device_id,
              chips: 0,
              diamonds: 0,
              agentRole: parentAgent.role,
              agentId: parentAgent.id,
              isCash: player.isCash,
              socketId: player.socketId,
              statistics: statistics,
              isSuperPlayer: player.isSuperPlayer,
              fcmId: player.fcmId,
              appid: player.appid,
              profilePicId: player.profilePicId,
              status: player.status,
              platform_os: player.platform_os,
              accountNumber: player.accountNumber,
              updatedAt: player.updatedAt,
              createdAt: player.createdAt
              // image: req.files.image.name
            }
          )
        }
        return res.send("success");
      } else {
        return res.send("error");
      }
    } catch (err) {
      console.error("Error in resetplayer", err);
      return res.send("error");
    }
  },

  chipsAdd: async function (req, res) {
    try {
      console.log("This is prohibited!", req.body);
      res.send({ 'status': 'fail', 'message': "This is prohibited!" });

      /*console.log("chipsAdd req.body: ", req.body);

        var data = {
          App : Sys.Config.App.details,Agent : req.session.details,
          error: req.flash("error"),
          success: req.flash("success"),
           playerActive : 'active',
        };
        let operation = req.body.chipsValue;
        let chipsUpdate = req.body.chips;
        let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({_id: req.body.playerId});
        if (player || player.length >0) {

         if(operation == 'Add') {
          newChips = parseFloat(player.chips + parseFloat(req.body.chips));

          let transactionAdminAddData = {
            user_id: player.id,
            username: player.username,
            chips: parseFloat(req.body.chips),
            previousBalance: parseFloat(player.chips),
            afterBalance: parseFloat(newChips),
            category: 'credit',
            type: 'entry',
            remark: 'Credit chips by Admin',
            isTournament: 'No',
            isGamePot: 'no'
          }

          console.log("admin chips add to player transactionAdminAddData: ", transactionAdminAddData);
          await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionAdminAddData);

        }else if(operation == 'Deduct') {
          newChips = parseFloat(player.chips - parseFloat(req.body.chips));

          let transactionAdminDebitData = {
            user_id: player.id,
            username: player.username,
            chips: parseFloat(req.body.chips),
            previousBalance: parseFloat(player.chips),
            afterBalance: parseFloat(newChips),
            category: 'debit',
            type: 'entry',
            remark: 'Debit chips by Admin',
            isTournament: 'No',
            isGamePot: 'no'
          }

          console.log("admin chips add to player transactionAdminDebitData: ", transactionAdminDebitData);
          await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionAdminDebitData);
        }

        await Sys.App.Services.PlayerServices.updatePlayerData(
        {
          _id: req.body.playerId
        },{
          chips:eval(parseFloat( newChips).toFixed(2) ),
        }
        );

        req.flash("success",'Chips updated successfully');
        res.redirect( req.header('Referer') );
        //res.redirect('/player');

      }else{
        return res.flash("error");
      }*/
    } catch (e) {
      console.log("Error", e);
      req.flash('error', 'Problem while updating Chips.');
    }
  },

  getChipsNotes: async function (req, res) {
    try {
      const noteDetail = await Sys.App.Services.agentServices.getSingleChipsNote({ 'requestById': req.session.details.id, 'requestToId': req.body.player_id });
      console.log("noteDetail: ", noteDetail);

      return res.send({ 'status': 'success', 'message': 'chips note', data: noteDetail });
    } catch (e) {
      console.error("Error when get chips note: ", e)
      return res.send({ 'status': 'fail', 'message': 'Player chips note not availabel' });
    }
  },

  updateChipsNotes: async function (req, res) {
    try {

      if (req.body.requestType == "Update") {
        const noteId = req.body.noteId;
        const noteDetail = req.body.edit_chips_note;
        await Sys.App.Services.agentServices.updateChipsNoteData({ '_id': noteId }, { 'note': noteDetail });

        req.flash("success", 'Note updated successfully');
      } else {
        await Sys.App.Services.agentServices.insertChipsNoteData({
          requestById: req.session.details.id,
          requestToId: req.body.agentId,
          note: req.body.edit_chips_note,
          type: 'player'
        });

        req.flash("success", 'Note save successfully');
      }
      return res.redirect('/allplayers');
    } catch (e) {
      console.error('Error in updateChipsNotes', e);
      req.flash("error", 'Note note update');
      return res.redirect('/allPlayers');
    }
  },

  chipsAction: async function (req, res) {
    try {
      console.log("in chipsAction")
      if (Number(req.body.chips) > 10000000000000) {
        req.flash('error', 'Maximum 10000000000000 chips.');
        res.send({ 'status': 'fail', 'message': 'Maximum 10000000000000 chips.' });
        return
      }
      let m_start_date = moment(new Date(Sys.Setting.maintenance.maintenance_start_date)).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(new Date(Sys.Setting.maintenance.maintenance_end_date)).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");
      if ((current_date >= m_start_date && current_date <= m_end_date && Sys.Setting.maintenance.status == 'active') || Sys.Setting.maintenance.quickMaintenance == "active") {
        req.flash('error', 'Maintenance mode is on please try again later.');
        res.send({ 'status': 'fail', 'message': 'Server under maintenance' });
      } else {
        let operation = req.body.action;
        let playerDetails = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.body.playerId });

        if (!playerDetails) {
          return res.send({ status: "error", message: "Player not found" });
        }

        if (operation == 'deduct' && playerDetails.chips < Number(req.body.chips)) {
          req.flash('error', 'Player chips not enough');
          return res.send({ status: "error", message: "Player chips not enough" });
        }

        if (playerDetails.isBot && operation == 'deduct') {

          if (playerDetails.botData.isPlaying || playerDetails.botData.status == "Block") {

            console.log('Error Adding Poker Bots: ');
            return res.send({
              status: "error",
              message: "The bot player is playing, First you deactive & restart bot player  and then deduct bot chip"
            });
          }

        }
        if (req.session.details.is_admin == 'yes') {
          let transaction = {
            to: req.body.playerId,
            from: req.session.details.id,
            chips: req.body.chips,
            fromRole: 'admin',
            action: operation,
            toRole: 'player'
          }
          let response = await Sys.Helper.Poker.Transaction(transaction);
          console.log("response: ", response);
          if (response.status == 'fail') {
            req.flash('error', response.message);
            return res.send({ status: "error", message: response.message });
          }
        } else if (req.session.details.is_admin != 'yes' && playerDetails.agentId == req.session.details.id) {
          let transaction = {
            to: req.body.playerId,
            from: req.session.details.id,
            chips: req.body.chips,
            fromRole: 'agent',
            toRole: 'player',
            action: operation,
          }
          let response = await Sys.Helper.Poker.Transaction(transaction);
          console.log("response: ", response);
          if (response.status == 'fail') {
            req.flash('error', response.message);
            return res.send({ status: "error", message: response.message });
          }
        } else if (req.session.details.is_admin != 'yes' && playerDetails.agentId != req.session.details.id) {
          res.send({ status: 'fail', result: null, message: 'No Player Found' });
          let backURL = req.header('Referer') || '/agents';
          res.redirect(backURL);
          return;
        }
        var noteDetail = await Sys.App.Services.agentServices.getSingleChipsNote({ 'requestById': req.session.details.id, 'requestToId': req.body.playerId });
        if (noteDetail == null) {
          await Sys.App.Services.agentServices.insertChipsNoteData({
            requestById: req.session.details.id,
            requestToId: req.body.playerId,
            note: req.body.chips_note,
            type: 'player'
          });
        } else {
          await Sys.App.Services.agentServices.updateChipsNoteData({ '_id': noteDetail._id }, { 'note': req.body.chips_note });
        }

        await Sys.Io.emit("OnPlayerBalanceUpdate", {
          playerId: playerDetails._id,
          balance: operation == 'add' ? req.body.chips : -req.body.chips
        });

        console.log("Broadcast OnPlayerBalanceUpdate", req.body.chips);

        let backURL = req.header('Referer') || '/agents';
        console.log("backURL: ", backURL);
        req.flash("success", 'Chips updated successfully');
        return res.send({ 'status': 'success', 'message': 'Chips updated successfully' });

        // return res.redirect(backURL);
      }
    } catch (e) {
      console.error("Error in chips action", e);
      req.flash('error', e.message);
      let backURL = req.header('Referer') || '/agents';
      // return res.redirect(backURL);

      // return res.redirect('/agents');
      return res.send({ status: "fail", message: e.message });
    }
  },

  chipsHistory: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        playerId: req.params.id,
        playerActive: 'active',
      };
      return res.render('player/chipsHistory', data);
    } catch (e) {
      console.error("Error in chipsHistory", e);
      req.flash('error', 'Something went wrong.')
      return res.redirect('/player')
    }

  },

  getChipsHistory: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = {};
      if (search != '') {
        query = { username: { $regex: '.*' + search + '.*' }, user_id: req.params.id };
      } else {
        query = { user_id: req.params.id };
      }
      let columns = [
        'id',
        'username',
        'firstname',
        'lastname',
        'email',
        'chips',
        'status',
        'isBot',
      ]

      let chipsCount = await Sys.App.Services.ChipsHistoryServices.getChipsHistoryCount(query);
      //let chipsCount = chipsC.length;
      console.log(chipsCount);
      let data = await Sys.App.Services.ChipsHistoryServices.getChipsDatatable(query, length, start);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': chipsCount,
        'recordsFiltered': chipsCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.log("Error", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  cashTransactionHistory: async function (req, res) {
    try {

      let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.params.id });
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        playerId: req.params.id,
        player: player,
        playerActive: 'active',
      };
      return res.render('player/cashTransactionHistory', data);
    } catch (e) {
      console.error("Error in cashTransactionHistory page", e);
      req.flash('error', 'Something went wrong');
      return res.redrect('/dashboard')
    }

  },

  getCashTransactionHistory: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let query = {};
      let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.params.id });
      if (player.isCash == true) {
        if (search != '') {
          query = { $and: [{ $or: [{ 'receiverId': req.params.id }, { user_id: req.params.id }] }, { email: { $regex: '.*' + search + '.*' } }] }
        } else {
          query = { $or: [{ 'receiverId': req.params.id }, { user_id: req.params.id }] };
        }
        query.type = { '$nin': ['winner', 'lose'] }

        var countData = await Sys.App.Services.AllUsersTransactionHistoryServices.getCount(query);
        var data = await Sys.App.Services.AllUsersTransactionHistoryServices.getByData(query, null, { skip: start, limit: length, sort: { createdAt: -1 } });
      } else {
        if (search != '') {
          query = { 'playerId': req.params.id, transactionNumber: { $regex: '.*' + search + '.*' } };
        } else {
          query = { 'playerId': req.params.id };
        }

        var countData = await Sys.App.Services.ChipsHistoryServices.getCashTransactionHistoryCount(query);
        var data = await Sys.App.Services.ChipsHistoryServices.getCashTransactionDatatable(query, length, start);
      }

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': countData,
        'recordsFiltered': countData,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getCashTransactionHistory API", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  getCashTransactionHistoryNew: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = {};
      /*if (search != '') {
        let capital = search;
        query = { transactionNumber: { $regex: '.*' + search + '.*' } , playerId : req.params.id};
      } else {
        query = { playerId : req.params.id };
      }

      let chipsCount = await Sys.App.Services.ChipsHistoryServices.getCashTransactionHistoryCount(query);
      let data = await Sys.App.Services.ChipsHistoryServices.getCashTransactionDatatable(query, length, start);*/

      let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.params.id });

      console.log("player: ", player);

      if (search != '') {
        query = { 'receiverId': req.params.id, email: { $regex: '.*' + search + '.*' } };
      } else {
        query = { 'receiverId': req.params.id };
      }
      let Count = await Sys.App.Services.AllUsersTransactionHistoryServices.getCount(query);
      let data = await Sys.App.Services.AllUsersTransactionHistoryServices.getByData(query, null, { skip: start, limit: length, sort: { createdAt: -1 } });
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': Count,
        'recordsFiltered': Count,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getCashTransactionHistoryNew", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  loginHistory: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        playerId: req.params.id,
        playerActive: 'active',
      };
      return res.render('player/loginHistory', data);
    } catch (e) {
      console.error("Error in loginHistory Page", e);
      return res.redirect('/dashboard')
    }

  },

  getLoginHistory: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = {};
      if (search != '') {
        query = { email: { $regex: '.*' + search + '.*' }, player: req.params.id };
      } else {
        query = { player: req.params.id };
      }
      let columns = [
        'id',
        'username',
        'firstname',
        'lastname',
        'email',
        'chips',
        'status',
        'isBot',
      ]

      let loginCount = await Sys.App.Services.ChipsHistoryServices.getLoginHistoryCount(query);
      //let loginCount = loginC.length;
      let data = await Sys.App.Services.ChipsHistoryServices.getLoginDatatable(query, length, start);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': loginCount,
        'recordsFiltered': loginCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getloginhistory api", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  allPlayers: async function (req, res) {
    try {
      if (req.session.details.is_admin == 'No') {
        return res.redirect('/player')
      } else {
        const data = {
          App: Sys.Config.App.details,
          Agent: req.session.details,
          error: req.flash("error"),
          success: req.flash("success"),
          allPlayers: 'true',
          myPlayerActive: 'active',
          PlayerMenu: 'active menu-open'
        };
        return res.render('player/player', data);
      }
    } catch (e) {
      console.error("Error in allPlayers page", e);
      return res.redirect('/dashboard');
    }
  },

  getAllPlayers: async function (req, res) {
    try {
      // console.log("Get All Players API called", JSON.stringify(req.query, null, 2));
      let order = req.query.order;
      let sort = {};
      if (order.length) {
        let columnIndex = order[0].column;
        let sortBy = req.query.columns[columnIndex].data;
        sort = { [sortBy]: order[0].dir == "asc" ? 1 : -1 }
      }
      console.log({ sort });
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let type = req.query.type;
      let seachByNumber = req.query.seachByNumber;
      console.log("TYPE", type, seachByNumber)

      const $match = {
        'isCash': (type === 'true'),
        'isBot': false,
        'deleted': false,
      }

      if (search != '') {
        $match['$or'] = [
          { 'username': { $regex: `.*${search}.*`, $options: 'i' } },
          { 'uniqId': { $regex: `.*${search}.*`, $options: 'i' } },
          { 'accountNumber': { $regex: `.*${search}.*`, $options: 'i' } }
        ]
      }

      if (seachByNumber != '' && seachByNumber != undefined) {
        $match['$where'] = `/.*${seachByNumber}.*/.test(this.mobile)`
      }

      const playerCount = await Sys.App.Services.PlayerServices.getPlayersCount($match);

      console.log("playerCount", playerCount);


      const aggregationPipeline = [
        {
          '$match': $match
        },
        {
          '$sort': sort
        },
        {
          '$skip': start
        },
        {
          '$limit': length
        }
        , {
          '$project': {
            'uniqId': 1,
            'username': 1,
            'firstname': 1,
            'lastname': 1,
            'email': 1,
            'chips': 1,
            'status': 1,
            'agentName': 1,
            'mobile': 1,
            'isCash': 1,
            'agentId': 1,
            'createdAt': 1
          }
        }, {
          '$lookup': {
            'from': 'allUsersTransactionHistory',
            'let': {
              'id': '$_id',
              'idstr': {
                '$toString': '$_id'
              }
            },
            'pipeline': [
              {
                '$match': {
                  '$expr': {
                    '$or': [
                      {
                        '$eq': [
                          '$receiverId', '$$idstr'
                        ]
                      }, {
                        '$eq': [
                          '$player', '$$id'
                        ]
                      }
                    ]
                  }
                }
              }, {
                '$project': {
                  'type': 1,
                  'chips': 1,
                  'totalRack': 1
                }
              }, {
                '$group': {
                  '_id': null,
                  'totalRack': {
                    '$sum': '$totalRack'
                  },
                  'deposit': {
                    '$sum': {
                      '$cond': [
                        {
                          '$eq': [
                            '$type', 'deposit'
                          ]
                        }, { '$toDouble': '$chips' }, 0
                      ]
                    }
                  },
                  'deduct': {
                    '$sum': {
                      '$cond': [
                        {
                          '$eq': [
                            '$type', 'deduct'
                          ]
                        }, { '$toDouble': '$chips' }, 0
                      ]
                    }
                  }
                }
              }, {
                '$project': {
                  '_id': 0,
                  'totalRack': 1,
                  'deposit': 1,
                  'deduct': 1
                }
              }
            ],
            'as': 'report'
          }
        }, {
          '$unwind': {
            'path': '$report',
            'preserveNullAndEmptyArrays': true
          }
        },
      ]

      // console.log("aggregationPipeline", JSON.stringify(aggregationPipeline, null, 2));


      const aggregateResult = await Sys.App.Services.PlayerServices.aggregateQuery(aggregationPipeline);

      // console.log("aggregateResult", JSON.stringify(aggregateResult, null, 2));

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': playerCount || 0,
        'recordsFiltered': playerCount || 0,
        'data': aggregateResult,
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getAllPlayers api", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': [],
      })
    }
  },


  getAllPlayersOld: async function (req, res) {
    try {
      let order = req.query.order;
      let sort = {};
      if (order.length) {
        let columnIndex = order[0].column;
        let sortBy = req.query.columns[columnIndex].data;
        sort = { [sortBy]: order[0].dir == "asc" ? 1 : -1 }
      }
      console.log({ sort });
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let type = req.query.type;
      let seachByNumber = req.query.seachByNumber;
      console.log("TYPE", type, seachByNumber)
      let query = { isCash: (type === 'true'), isBot: false };
      let playersCount;
      let data;
      if (search != '') {
        query = { isCash: (type === 'true'), isBot: false, $or: [{ username: { $regex: `.*${search}.*`, $options: 'i' } }, { uniqId: { $regex: `.*${search}.*`, $options: 'i' } }, { accountNumber: { $regex: `.*${search}.*`, $options: 'i' } }] };
      }
      let columns = [
        'id',
        'uniqId',
        'username',
        'firstname',
        'lastname',
        'email',
        'chips',
        'status',
        //'isBot',
        'agentName',
        'mobile',
        'isCash',
        'agentId'
      ]
      console.log('getAllPlayers query:', query);
      if (seachByNumber != '' && seachByNumber != undefined) {
        console.log("if")
        query = { isCash: (type === 'true'), isBot: false, $where: `/.*${seachByNumber}.*/.test(this.mobile)` };
        data = await Sys.App.Services.PlayerServices.getPlayerSortedDataTable(query, 0, 0, sort, columns);
        playersCount = data.length;
        data = data.slice(start, start + length);
      } else {
        [playersCount, data] = await Promise.all([
          Sys.App.Services.PlayerServices.getPlayersCount(query),
          Sys.App.Services.PlayerServices.getPlayerDatatable(query, length, start, columns)
        ])
        // playersCount = await Sys.App.Services.PlayerServices.getPlayersCount(query);
        //let playersCount = playersC.length;
        // data = await Sys.App.Services.PlayerServices.getPlayerSortedDataTable(query, length, start, sort,columns);
      }
      //let data = await Sys.App.Services.PlayerServices.getPlayerData(query);

      for (let i = 0; i < data.length; i++) {
        let profitQuery = [
          {
            '$match': {
              'receiverId': data[i]._id.toString()
            }
          }, {
            '$group': {
              '_id': '$type',
              'chips': {
                '$sum': {
                  '$toDouble': '$chips'
                }
              }
            }
          }
        ];
        let rakeQuery = [
          { $match: { player: data[i]._id } },
          { $group: { _id: null, totalRack: { $sum: "$totalRack" } } }
        ]
        data[i].agentName = 'admin'
        let [playerProfit, playerRack] = await Promise.all([
          // Sys.App.Services.agentServices.getSingleAgentData({id:data[i].agentId},['username']),
          Sys.App.Services.AllUsersTransactionHistoryServices.aggregateQuery(profitQuery),
          Sys.App.Services.AllUsersTransactionHistoryServices.aggregateQuery(rakeQuery)
        ])
        console.log("agentId", data[i].agentId)
        if (data[i].agentId) {
          let agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: mongoose.Types.ObjectId(data[i].agentId) }, ['username'])
          if (agent != null) {
            data[i].agentName = agent.username
          }
        }
        /* let playerProfit = await Sys.App.Services.AllUsersTransactionHistoryServices.aggregateQuery([
            { $match: { user_id: data[i]._id.toString() } },
            {$group:{
              _id:null,
              afterBalance:{$first:{$toDouble:"$previousBalance"}},
              previousBalance:{$last:{$toDouble:"$afterBalance"}},
            }},
            {$project:{
              _id:0,
              profit:{$subtract:['$previousBalance','$afterBalance']},
        }}]); */

        /* let playerProfit = await Sys.App.Services.AllUsersTransactionHistoryServices.aggregateQuery([
          {
            '$match': {
              'receiverId': data[i]._id.toString()
            }
          }, {
            '$group': {
              '_id': '$type', 
              'chips': {
                '$sum': {
                  '$toDouble': '$chips'
                }
              }
            }
          }
        ]); */
        if (playerProfit.length > 0) {
          let deposit = playerProfit.find(element => element._id == 'deposit') || { _id: "deposit", chips: 0 };
          let deduct = playerProfit.find(element => element._id == 'deduct') || { _id: "deduct", chips: 0 }
          data[i].profit = parseFloat(data[i].chips - deposit.chips + deduct.chips).toFixed(2)
        } else {
          data[i].profit = 0;
        }

        /* let playerRack = await Sys.App.Services.AllUsersTransactionHistoryServices.aggregateQuery([
          { $match: { rackTo: "admin", player: data[i]._id } },
          { $group: { _id: null, totalRack: { $sum: "$totalRack" } } }
        ]) */
        if (playerRack.length > 0) {
          data[i].plrRack = parseFloat(playerRack[0].totalRack).toFixed(2)
        } else {
          data[i].plrRack = 0;
        }
      }
      // console.log("data",data);
      // console.log("dat----------------------------------a");
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': playersCount,
        'recordsFiltered': playersCount,
        'data': data,
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getAllPlayers api", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': [],
      })
    }
  },



  //player's game history
  gameHistory: async function (req, res) {
    try {
      let username = null;
      let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({
        _id: req.params.id
      }, {
        username: 1
      });
      if (player && !(player instanceof Error)) {
        username = (player.username) ? player.username : null;
      }

      let data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        playerId: req.params.id,
        playerHistoryActive: 'active',
        username: username
      };
      return res.render('player/gameHistory', data);
    } catch (e) {
      console.error('Error in gameHistory page', e);
      req.flash("error", "Something went wrong")
      return res.redirect('/player');
    }
  },

  getPlayerGameHistory: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = { history: { $elemMatch: { playerId: req.params.id } } };
      if (search != '') {
        query = { gameNumber: { $regex: '.*' + search + '.*' }, history: { $elemMatch: { playerId: req.params.id } } };
      }

      let gameCount = await Sys.App.Services.GameService.getGameCount(query);
      console.log("total game count", gameCount);
      let data = await Sys.App.Services.GameService.getGameDatatable(query, length, start);
      //let data = await Sys.App.Services.PlayerServices.getPlayerData(query);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': gameCount,
        'recordsFiltered': gameCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getPlayerGameHistory api", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      });
    }
  },

  playerProfile: async function (req, res) {
    try {
      var date = new Date();
      let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.params.id });
      let gamePlayed = await Sys.App.Services.gameStatisticsServices.getCount({ player: req.params.id });
      let gamewon = await Sys.App.Services.gameStatisticsServices.getCount({ player: req.params.id, result: 'Won' });
      let gameLost = await Sys.App.Services.gameStatisticsServices.getCount({ player: req.params.id, result: 'Lost' });

      //START: Today rack
      var startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
      var endDate = new Date();
      endDate.setHours(23, 59, 59, 999);

      console.log("today startDate: ", startDate);
      console.log("today endDate: ", endDate);

      let todaysRake = [
        {
          $match: {
            rackToId: req.session.details.id,
            player: player._id,
            createdAt: {
              $gte: startDate,
              $lte: endDate,
            }
          }
        },
        {
          $group: {
            _id: null,
            count: { $sum: '$totalRack' },
          }
        }
      ];
      let todaysTotalRack = await Sys.App.Services.RackHistoryServices.aggregateQuery(todaysRake);
      console.log("today rack", todaysTotalRack);
      var todayRakeTotal = 0.00;
      if (todaysTotalRack.length > 0) {
        var todayRakeTotal = parseFloat(todaysTotalRack[0].count).toFixed(2);
      }
      //END: Today rack

      //START: Weekally rack
      var start_date = moment().subtract(7, 'days');
      var startDate = new Date(start_date);
      startDate.setHours(0, 0, 0, 0);
      var endDate = new Date();
      endDate.setHours(23, 59, 59, 999);

      console.log("Weekally startDate: ", startDate);
      console.log("Weekally endDate: ", endDate);

      let weekallyRake = [
        {
          $match: {
            rackToId: req.session.details.id,
            player: player._id,
            createdAt: {
              $gte: startDate,
              $lte: endDate,
            }
          }
        },
        {
          $group: {
            _id: null,
            count: { $sum: '$totalRack' },
          }
        }
      ];
      let weekallyTotalRack = await Sys.App.Services.RackHistoryServices.aggregateQuery(weekallyRake);
      console.log("Weekally rack", weekallyTotalRack);
      let weekallyRakeTotal = 0.00;
      if (weekallyTotalRack.length > 0) {
        weekallyRakeTotal = parseFloat(weekallyTotalRack[0].count).toFixed(2);
      }
      //END: Weekally rack

      //START: Monthally rack
      var start_date = moment().subtract(1, 'months');
      var startDate = new Date(start_date);
      startDate.setHours(0, 0, 0, 0);
      var endDate = new Date();
      endDate.setHours(23, 59, 59, 999);

      console.log("Monthally startDate: ", startDate);
      console.log("Monthally endDate: ", endDate);

      let monthallyRake = [
        {
          $match: {
            rackToId: req.session.details.id,
            player: player._id,
            createdAt: {
              $gte: startDate,
              $lte: endDate,
            }
          }
        },
        {
          $group: {
            _id: null,
            count: { $sum: '$totalRack' },
          }
        }
      ];
      let monthallyTotalRack = await Sys.App.Services.RackHistoryServices.aggregateQuery(monthallyRake);
      console.log("monthally rack", monthallyTotalRack);
      let monthallyRakeTotal = 0.00;
      if (monthallyTotalRack.length > 0) {
        monthallyRakeTotal = parseFloat(monthallyTotalRack[0].count).toFixed(2);
      }
      //END: Monthally rack
      // console.log({player})
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        player: player,
        gamePlayed: gamePlayed,
        gamewon: gamewon,
        gameLost: gameLost,
        curentYear: date.getFullYear(),
        todayRakeTotal: todayRakeTotal,
        weekallyRakeTotal: weekallyRakeTotal,
        monthallyRakeTotal: monthallyRakeTotal,
      };

      return res.render('player/profile', data);
    } catch (e) {
      console.error("Error in playerProfile Page", e);
      req.flash('error', 'Something went wrong.');
      return res.redirect('/allplayers');
    }
  },

  getMonthlyGamePlayedByPlayerChart: async function (req, res) {
    console.log(req.params.id)
    let monthlyGamePlayedArray = [3, 6, 7, 1, 4, 8, 9, 78, 8, 99, 0, 5]
    console.log("============>", monthlyGamePlayedArray);
    return res.json(monthlyGamePlayedArray);
  },

  rackDeductionUpdate: async function (playerId, gameId, won, rackPercent, totalRack, rackFrom, rackTo, rackFromId, rackToId) {
    try {
      let inserdata = await Sys.App.Services.RackHistoryServices.insertData({
        'player': playerId,
        'game': gameId,
        'rackFromId': rackFromId,
        'rackToId': rackToId,
        'rackFrom': rackFrom,
        'rackTo': rackTo,
        'won': won,
        'rackPercent': rackPercent,
        'totalRack': totalRack,
        'type': "rake"
      });
    } catch (e) {
      console.log("Error in RackDeduction Update", e);
    }
  },

  rackDeduction: async function (req, res) {
    try {
      //console.log("playerId",req.body.playerId);
      let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.body.playerId });
      //console.log(player.username, player.agentRole, player.agentId);
      if (player.agentId !== '' && player.agentId !== null) {


        let agentRoleId = rolesArray.indexOf(player.agentRole);
        let allAgents = [player.agentId];
        let allAgentsFromToIds = [req.body.playerId, player.agentId];
        let allAgentsRole = ['player'];
        let rack = await Sys.App.Services.SettingsServices.getSettingsData({}); //get Application rack

        let totalRackDeduction = (req.body.won * rack.rakePercenage) / 100;
        let adminRack = 10;
        for (let rd = agentRoleId; rd >= 0; rd--) {
          if (rd == 0) {

            let master = await Sys.App.Services.agentServices.getSingleAgentData({ _id: allAgents[allAgents.length - 1] });

            allAgentsRole.push('admin');


            module.exports.rackDeductionUpdate(req.body.playerId, req.body.gameId, req.body.won, adminRack, totalRackDeduction, allAgentsRole[allAgentsRole.length - 2], allAgentsRole[allAgentsRole.length - 1], allAgentsFromToIds[allAgentsFromToIds.length - 2], allAgentsFromToIds[allAgentsFromToIds.length - 1]);
          } else {

            let agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: allAgents[allAgents.length - 1] });
            allAgents.push(agent.parentId);

            allAgentsRole.push(agent.role + ' ( ' + agent.email + ')');

            let tempRackDeduction = (totalRackDeduction * (100 - agent.commission)) / 100;
            totalRackDeduction = totalRackDeduction - tempRackDeduction;

            adminRack = agent.commission;

            module.exports.rackDeductionUpdate(req.body.playerId, req.body.gameId, req.body.won, (100 - agent.commission), tempRackDeduction, allAgentsRole[allAgentsRole.length - 2], allAgentsRole[allAgentsRole.length - 1], allAgentsFromToIds[allAgentsFromToIds.length - 2], allAgentsFromToIds[allAgentsFromToIds.length - 1]);
            allAgentsFromToIds.push(agent.parentId);
          }
        }

      } else {
        console.log("Agent not available")
      }
      return res.send(player);
    } catch (e) {
      console.error("Error in Rack Deduction", e);
      return res.send({ status: "fail", message: "Something went wrong." })
    }
  },



  /*exportData : async function(req, res){
    var start = 0;
    let query = { agentId: req.session.details.id };
    let playersCount = await Sys.App.Services.PlayerServices.getPlayerCount(query);
    let data = {};
    if(start>= playersCount){
      let data = await Sys.App.Services.PlayerServices.getPlayerDatatable(query, 100, start);
      start = start+100;
    }

    res.send(data);
  }*/

  getExportedData: async function (query, pageSize, processPage) {


    let documents = await Sys.App.Services.PlayerServices.getPlayerExport(query, pageSize);
    if (!documents || documents.length < 1) {
      // stop - no data left to traverse
      return Promise.resolve();
    } else {
      if (documents.length < pageSize) {
        // stop - last page
        return processPage(documents);
      }
      else {

        /*return processPage(documents)
          .then(function getNextPage(){
            var last_id = documents[documents.length-1]['_id'];
            query['_id'] = {'$gt' : last_id};
            return getPage(query, pageSize, processPage);
          });*/

        //return processPage(documents);
        //console.log("new Docs",newDocuments)
        var last_id = documents[documents.length - 1]['_id'];
        query['_id'] = { '$gt': last_id };
        console.log("query", query)
        return [processPage(documents), this.getExportedData(query, pageSize, processPage)];



      }
    }
  },

  exportData: async function (req, res) {
    try {
      // recursison
      let data = await module.exports.getPlayerData({ agentId: req.session.details.id }, 1)
      return res.send(data);
    } catch (error) {
      console.error("Error in exportData", error);
      return res.send({ status: "fail", message: "Something went wrong." })
    }
  },

  getPlayerData: async function (query, pageSize) {
    let fragment = await module.exports.getPlayerDataFragment(query, pageSize);

    if (fragment.flag == 0 || fragment.flag == -1) {
      return fragment.data;
    } else {
      return fragment.data.concat(await module.exports.getPlayerData(query, pageSize));
    }
  },

  getPlayerDataFragment: async function (query, pageSize) {
    let documents = await Sys.App.Services.PlayerServices.getPlayerExport(query, pageSize);
    if (documents.length >= 1) {
      if (documents.length < pageSize) {
        //await module.exports.wait(500);
        return {
          data: documents,
          flag: 0,
          //pageSize: 0;
        };
      }
      else {
        var last_id = documents[documents.length - 1]['_id'];
        query['_id'] = { '$gt': last_id };
        //await module.exports.wait(500);
        return {
          data: documents,
          query: query,
          flag: 1,
          //pageSize: 0;
        };

      }
    } else {
      //await module.exports.wait(500);
      return {
        data: documents,
        query: query,
        flag: -1,
        //pageSize: 0;
      };
    }
  },

  wait: function (ms) {
    return new Promise(resolve => {
      setTimeout(resolve, ms)
    })
  },

  updateBalance: async function (req, res) {
    try {
      const players = await Sys.App.Services.PlayerServices.getByData({});
      console.log("players.length: ", players.length);
      for (let i = 0; i < players.length; i++) {
        await Sys.App.Services.PlayerServices.updatePlayerData({ _id: players[i]._id });
      }
      console.log("Players balance update")
    } catch (error) {
      console.error("Error in player controller updateBalance: ", error);
    }
  },
  updateSystemBalance: async function (req, res) {
    try {
      let waitingPlayers = []
      var waitingRoom = await Sys.App.Services.RoomServices.getRoomData({ 'status': { '$in': ['Finished', 'Waiting'] } });
      for (let index = 0; index < waitingRoom.length; index++) {
        if (waitingRoom[index].players) {
          for (let index1 = 0; index1 < waitingRoom[index].players.length; index1++) {
            let waiting = {}
            if (waitingRoom[index].players[index1].status != "Left") {
              waiting = { id: mongoose.Types.ObjectId(waitingRoom[index].players[index1].id), chips: waitingRoom[index].players[index1].chips, username: waitingRoom[index].players[index1].playerName }
              waitingPlayers.push(waiting)
            }
          }
        }
      }
      let data = [];
      var admin = await Sys.App.Services.UserServices.getSingleUserData({ $or: [{ chips: { $gte: 0.01 } }, { rake_chips: { $gte: 0.01 } }, { extraRakeChips: { $gte: 0.01 } }] }, null, null, ['chips', 'email', 'role', 'rake_chips', 'extraRakeChips']);
      data = data.concat(admin)
      var agents = await Sys.App.Services.agentServices.getAgentDatatable({ $or: [{ chips: { $gte: 0.01 } }, { rake_chips: { $gte: 0.01 } }] }, null, null, ['username', 'chips', 'parentId', 'email', 'level', 'role', 'rake_chips']);
      data = data.concat(agents)
      // var players =  await Sys.App.Services.PlayerServices.getPlayerDatatable({isCash:true}, null, null, ['username','chips','agentId','agentRole','email']);
      var players = await Sys.App.Services.PlayerServices.getPlayerDatatable({ isCash: true, $or: [{ chips: { $gte: 0.01 } }, { rake_chips: { $gte: 0.01 } }] }, null, null, ['username', 'chips', 'agentId', 'agentRole', 'email', 'uniqId']);
      for (let index = 0; index < players.length; index++) {
        for (let index1 = 0; index1 < waitingPlayers.length; index1++) {
          if (waitingPlayers[index1].username == players[index].username) {
            players[index].chips = parseFloat(parseFloat(players[index].chips) + parseFloat(waitingPlayers[index1].chips))
          }
        }
      }
      data = data.concat(players)
      let systemTotalBalance = 0
      for (let index = 0; index < data.length; index++) {
        data[index].rake_chips = data[index].rake_chips ? data[index].rake_chips : 0
        data[index].extraRakeChips = data[index].extraRakeChips ? data[index].extraRakeChips : 0
        let chips = data[index].chips || data[index].rake_chips || data[index].extraRakeChips ? parseFloat(parseFloat(data[index].chips) + parseFloat(data[index].rake_chips) + parseFloat(data[index].extraRakeChips)) : 0;
        systemTotalBalance = parseFloat(systemTotalBalance) - parseFloat(chips)
      }
      let settings = await Sys.App.Services.SettingsServices.getSettingsData({});
      if (settings) {
        await Sys.App.Services.SettingsServices.updateSettingsData({
          _id: settings._id
        }, {
          systemChips: systemTotalBalance
        });
      } else {
        console.log("Error in player controller updateBalance ");
      }
    } catch (error) {
      console.log("Error in player controller updateBalance: ", error);
    }
  },

  /* Web Login Functions */
  identifiertoken: async function (req, res) {
    try {
      console.log('identifiertoken:', req.body.id, req.body.identifiertoken);
      let player = await Sys.App.Services.PlayerServices.getPlayerData({ _id: req.body.id });
      if (player && player.length > 0) {
        let data = {
          identifiertoken: req.body.identifiertoken
        };
        await Sys.App.Services.PlayerServices.updatePlayerData({ _id: req.body.id }, data);
        return res.send("success");
      } else {
        console.error("Player not found");
        return res.send("error");
      }
    } catch (e) {
      console.error("Error in identifiertoken api", e);
      return res.send("error");
    }
  },

  loadWebPage: async function (req, res) {
    try {
      console.log("loadWebPage called");
      let session = null;
      if (req.session.web) {
        session = req.session.web.details;
      }

      let allLoggedInTokens = await Sys.App.Services.PlayerServices.getLoggedInTokens({});
      if (allLoggedInTokens instanceof Error) {
        allLoggedInTokens = [];
      }

      const data = {
        App: Sys.Config.App.details,
        session: session,
        error: req.flash("error"),
        success: req.flash("success"),
        allLoggedInTokens: JSON.stringify(allLoggedInTokens)
      };
      console.log("data", data);
      return res.render('web/index', data);
    } catch (e) {
      console.error("Error in loadwebpage api", e);
      return res.send("error");
    }
  },

  loadWebPageLogin: async function (req, res) {
    try {
      console.log("called loadWebPageLogin ", req.query);
      return res.redirect('/html/index.html?agent=' + req.query.agent);
    } catch (e) {
      console.error("Error in loadWebPageLogin", e);
      return res.send("error");
    }
  },

  webPlayerRegister: async function (req, res) {
    try {
      console.log("req.body", req.body);

      let data = req.body;
      data.username = data.username.toLowerCase();
      if (Sys.Setting.maintenance && (Sys.Setting.maintenance.status == 'active' || Sys.Setting.maintenance.quickMaintenance == "active")) {
        if (Sys.Setting.maintenance.quickMaintenance == "active") {
          req.flash('error', Sys.Setting.maintenance.message + '\n We will come back very shortly!');
        } else {
          req.flash('error', Sys.Setting.maintenance.message);
        }

        return res.redirect(gameURL);
      }
      let playerObj = { $or: [{ username: data.username.toLowerCase() }] };

      // Check Username & Email Already Avilable
      let player = await await Sys.App.Services.PlayerServices.getSinglePlayerData(playerObj);
      if (player) { // When Player Found
        req.flash('error', 'Username already taken.');
        return res.redirect(gameURL + "?status=" + "userTaken");
      }

      // Check Username & Email Already Avilable
      player = await await Sys.App.Services.PlayerServices.getSinglePlayerData({ mobile: data.mobile });
      if (player) { // When Player Found
        req.flash('error', 'Phone Number already taken.');
        return res.redirect(gameURL + "?status=" + "numberTaken");
      }

      let defaultSettings = await Sys.App.Services.SettingsServices.getSettingsData();
      console.log('defaultSettings: ', defaultSettings);
      if (defaultSettings instanceof Error) {
        req.flash('error', defaultSettings.message);
        return res.redirect(gameURL + "?status=" + "error");
      }
      if (!defaultSettings) {
        defaultSettings = {
          defaultChips: 0
        };
      }

      let statistics = {
        cashgame: {
          noOfPlayedGames: 0,
          totalWonGame: 0,
          totalLoseGame: 0
        },
        sng: {
          noOfPlayedGames: 0,
          totalWonGame: 0,
          totalLoseGame: 0
        },
        tournament: {
          noOfPlayedGames: 0,
          totalWonGame: 0,
          totalLoseGame: 0
        }
      };
      let password = data.password;
      if (password.length == 60) {
        data.password = bcrypt.hashSync(data.password, bcrypt.genSaltSync(8), null)
      } else {
        data.password = data.password
      }
      playerObj = {
        username: data.username,
        firstname: data.firstname || "",
        lastname: data.lastname || "",
        mobile: data.mobile || "",
        email: data.email || "",
        gender: data.gender || "",
        password: data.password,//bcrypt.hashSync(data.password, bcrypt.genSaltSync(8), null),
        device_id: 'abcd',
        chips: 0,
        diamonds: 0,
        isCash: true,
        socketId: '1234',
        statistics: statistics,
        isSuperPlayer: data.isSuperPlayer,
        accountNumber: data.accountNumber,
        fcmId: ''
        // image: req.files.image.name
      }
      if (data.agent != '') {
        let referralPlayer = await Sys.App.Services.agentServices.getByDataOne({ $or: [{ username: data.agent.toLowerCase() }, { username: data.agent }] });
        if (referralPlayer) {
          playerObj.agentRole = referralPlayer.role;
          playerObj.agentId = referralPlayer._id;
          playerObj.agentName = referralPlayer.username;
        }
      }

      player = await Sys.App.Services.PlayerServices.insertPlayerData(playerObj);
      console.log("player", player);
      if (!player) {
        req.flash('error', 'Player Not Created');
        return res.redirect(gameURL + "?status=" + "error");
      }
      else {
        req.flash('error', 'Player create successfully');
        return res.redirect(gameURL + "?status=" + "success");
      }
    }
    catch (e) {
      console.log('Error in create Player : ' + e);
      req.flash('error', 'Some Error Occurred');
      return res.redirect(gameURL);
    }
  },

  /* webPlayerLogin: async function(req, res){
    try {
      console.log("req.body", req.body);
      let data = req.body;
      if(Sys.Setting.maintenance.status =='active'){
        req.flash('error', Sys.Setting.maintenance.message);
        return res.redirect(gameURL);
      }

      let passwordTrue = false;
      let player = null;

      // Define Validation Rules
      let playerObj = {
        $or:[
          { username: data.username },
          { email: data.username }
        ]
      };

      player = await Sys.App.Services.PlayerServices.getSinglePlayerData(playerObj);
      // console.log("player", player);
      if(!player){
        req.flash('error', 'Wrong Username Or Email');
        return res.redirect(gameURL);
      }

      if(bcrypt.compareSync(data.password, player.password)) {
        // check if player is Active or Blocked 
        if(player.status == 'Block'){
          req.flash('error', 'Oops You are Blocked!!');
          return res.redirect(gameURL);
        }
        passwordTrue = true;
      }

      if (passwordTrue) {
        console.log("data.forceLogin", data.forceLogin);
        if(data.forceLogin){
          if(player.socketId){
            console.log("Player Force Logout Send.");
            await Sys.Io.to(player.socketId).emit('forceLogOut',{
              playerId: player.id,
              message: "You are logged off due to login from another device.",
            });
          }
        }
        else{
          if (Sys.Io.sockets.connected[player.socketId]) { 
            console.log("socket is already connected");
            req.flash('error', 'Already Logged in!!');
            return res.redirect(gameURL);
          }
        }

        player.isFbLogin = false;

        //  await Sys.Game.Common.Services.PlayerServices.updatePlayerData({
        //   _id: player.id
        // }, {
        //   socketId: socket.id,
        //   platform_os: data.os,
        // }); 
        console.log("player id on login", player.username);

        // set jwt token
        var token = jwt.sign({ id: player.id }, jwtcofig.secret, {
          expiresIn: 60 // expires in 1 minute
        });

        let loginToken = await randomString(36);
        let loginTokenData = {
          loginToken: loginToken
        }
        await Sys.App.Services.PlayerServices.updatePlayerData({
          _id: player._id
        }, loginTokenData);

        // User Authenticate Success
        req.session.web = {};
        req.session.web.login = true;
        req.session.web.details = {
          id: player.id,
          name: player.username,
          jwt_token: token,
          loggedInToken: loginToken
        };
        console.log("postLogin req.session.web.details: ", req.session.web.details);

        req.flash('success', 'Logged In Successfully!!');
        return res.redirect(gameURL);
      }
      else{
        req.flash('error', 'Invalid credentials!');
        return res.redirect(gameURL);
      }
    }
    catch (error) {
      Sys.Log.info('Error in Login : ' + error);
      req.flash('error', 'Some Error Occurred');
      return res.redirect(gameURL);
    }
  },*/

  webPlayerLogin: async function (req, res) {
    try {
      console.log("req.body", req.body);
      let data = req.body;
      let language = data.language;
      data.forceLogin = true;
      data.username = data.username.toLowerCase();

      let m_start_date = moment(new Date(Sys.Setting.maintenance.maintenance_start_date)).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(new Date(Sys.Setting.maintenance.maintenance_end_date)).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");
      if (data.username != "apple" && data.username != "james" && data.username != "dennywalker" && data.username != "denmartin" && data.username != "jonesmith" && data.username != "Joneskelly") {
        if ((current_date >= m_start_date && current_date <= m_end_date && Sys.Setting.maintenance.status == 'active') || Sys.Setting.maintenance.quickMaintenance == "active") {
          if (Sys.Setting.maintenance.quickMaintenance == "active") {
            req.flash('error', Sys.Setting.maintenance.message + '\n We will come back very shortly!');
          } else {
            req.flash('error', Sys.Setting.maintenance.message);
          }
          return res.redirect(gameURL);
        }
      }
      let passwordTrue = false;
      let player = null;

      // Define Validation Rules
      let playerObj = {
        $or: [
          { username: data.username },
          { email: data.username }
        ]
      };

      player = await Sys.App.Services.PlayerServices.getSinglePlayerData(playerObj);
      // console.log("player", player);
      if (!player) {
        req.flash('error', 'Wrong Username Or Email');
        return res.redirect(gameURL);
      }
      let bcryptPwd;
      if (player.password.length != 60) {
        bcryptPwd = bcrypt.hashSync(player.password, bcrypt.genSaltSync(8), null)
      } else {
        bcryptPwd = player.password
      }
      if (bcrypt.compareSync(data.password, bcryptPwd)) {
        // check if player is Active or Blocked 
        if (player.status == 'Block') {
          req.flash('error', 'Oops You are Blocked!!');
          return res.redirect(gameURL);
        }
        passwordTrue = true;
      }

      if (passwordTrue) {
        console.log("data.forceLogin", data.forceLogin);

        if (Sys.ConnectedPlayers[player.id] && Sys.ConnectedPlayers[player.id].socketId) {
          await Sys.Io.to(player.socketId).emit('forceLogOut', {
            playerId: player.id,
            message: "You are logged off due to login from another device.",
          });
        }
        player.isFbLogin = false;

        console.log("player id on login", player.username);

        // set jwt token
        var token = jwt.sign({ id: player.id }, jwtcofig.secret, {
          expiresIn: 60 // expires in 1 minute
        });

        let loginToken = await randomString(36);
        let loginTokenData = {
          loginToken: loginToken
        }
        await Sys.App.Services.PlayerServices.updatePlayerData({
          _id: player._id
        }, loginTokenData);

        // User Authenticate Success
        req.session.web = {};
        req.session.web.login = true;
        req.session.web.details = {
          id: player.id,
          name: player.username,
          jwt_token: token,
          loggedInToken: loginToken
        };
        console.log("postLogin req.session.web.details: ", req.session.web.details);

        let allLoggedInTokens = await Sys.App.Services.PlayerServices.getLoggedInTokens({});
        console.log("DATAT OF ALL TOKEN", allLoggedInTokens)
        if (allLoggedInTokens instanceof Error) {
          allLoggedInTokens = [];
        }

        let loggedInToken = req.session.web.details.loggedInToken;
        console.log("LOGGED IN TOKEN", loggedInToken);

        let logIn = null;
        for (let i = 0; i < allLoggedInTokens.length; i++) {
          if (loggedInToken == allLoggedInTokens[i].loginToken) {
            logIn = allLoggedInTokens[i].loginToken;
          }
        }
        console.log("logIn", logIn);

        if (logIn) {
          let playerId = req.session.web.details.id;
          if (playerId != "") {
            console.log("PLAYER ID", playerId);
            let randomvalue = await randomString(36);
            console.log("RANDOM VALUE", randomvalue);
            let player = await Sys.App.Services.PlayerServices.getPlayerData({ _id: playerId });
            console.log("player", player);

            if (player && player.length > 0) {
              Sys.ConnectedPlayers[player[0].id] = (Sys.ConnectedPlayers[player[0].id]) ? Sys.ConnectedPlayers[player[0].id] : {};
              Sys.ConnectedPlayers[player[0].id].socketId = "webglLogin";
              Sys.ConnectedPlayers[player[0].id].deviceId = "webglLogin";
              Sys.ConnectedPlayers[player[0].id].lastActiveTime = Date.now();
              let data = {
                identifiertoken: randomvalue
              };
              console.log("DTATA", data);
              let my = await Sys.App.Services.PlayerServices.updatePlayerData({ _id: playerId }, data);
              console.log("MYYY", my);
              return res.redirect(loginRedirectUrl + "/index.html?token=" + randomvalue + "&u=" + playerId + "&lang=" + language);
            } else {
              return res.send("error");
            }
          }
          req.flash('success', 'Logged In Successfully!!');
          return res.redirect(gameURL);
        }
        else {
          req.flash('error', 'New Login Has Made.');
          return res.redirect('/web/logout');
        }
      }
      else {
        req.flash('error', 'Invalid credentials!');
        return res.redirect(gameURL);
      }
    }
    catch (error) {
      Sys.Log.info('Error in Login : ' + error);
      req.flash('error', 'Some Error Occurred');
      return res.redirect(gameURL);
    }
  },

  webPlayerLogout: async function (req, res) {
    try {
      console.log("Web Logout");
      req.session.web = null;
      req.flash('success', 'Logged Out.');
      return res.redirect(gameURL);
    }
    catch (e) {
      console.log("Error in logout :", e);
      return res.redirect(gameURL);
    }
  },

  accountNumberUpdateRequest: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        Agent: req.session.details,
        error: req.flash('error'),
        success: req.flash('success'),
        acctReqActive: 'active',
        PlayerMenu: 'active menu-open'
      };
      return res.render('accountUpdateRequest/accountUpdateRequuests', data);
    } catch (err) {
      console.error('Error in accountNumberUpdateRequest page', err);
      res.send({ status: "fail", message: "Something went wrong." })
    }
  },

  getAccountNumberUpdateRequest: async function (req, res) {
    try {
      const { draw, start, length, type } = req.query;
      const search = req.query.search.value;
      let query = {};
      if (search != '') {
        let capital = search;
        query = {
          agentId: req.session.details.id,
          isCash: type === 'true',
          username: { $regex: '.*' + search + '.*' }
        };
      } else {
        query = { action: false };
      }
      console.log({ query })
      const [requestCount, requestsData] = await Promise.all([
        Sys.App.Services.PlayerServices.getRequestCount(query),
        Sys.App.Services.PlayerServices.getRequestDataTable(query, parseInt(length), parseInt(start))
      ]);
      const obj = {
        draw: draw,
        recordsTotal: requestCount,
        recordsFiltered: requestCount,
        data: requestsData
      };
      res.send(obj);
    } catch (err) {
      console.error("Error in getAccountNumberUpdateRequest API", err);
      return res.send({
        draw: req.query.draw,
        recordsTotal: 0,
        recordsFiltered: 0,
        data: []
      })
    }
  },

  UpdateAccountNumberRequest: async function (req, res) {
    try {
      const { id, flag } = req.body;
      if (flag == 1) {
        const accountInfo = await Sys.App.Services.PlayerServices.getSingleRequestData(id);
        if (!accountInfo || accountInfo instanceof Error) {
          const obj = {
            'success': 'failed'
          }
          return res.send(obj);
        }
        const updatePlayer = await Sys.App.Services.PlayerServices.updatePlayerData({ _id: accountInfo.playerId }, { accountNumber: accountInfo.accountNumber });
        console.log(updatePlayer)
        if (!updatePlayer.nModified || updatePlayer instanceof Error) {
          const obj = {
            'success': 'failed'
          }
          return res.send(obj);
        }
        const result = await Sys.App.Services.PlayerServices.updateRequestData(id);
        console.log(result)
        const obj = {
          'success': 'success',
          'message': 'Successfully Updated',
        }
        return res.send(obj);
      } else {
        const result = await Sys.App.Services.PlayerServices.updateRequestData(id);
        const obj = {
          'success': 'success',
          'message': 'Successfully Denied',
        }
        return res.send(obj);
      }
    } catch (err) {
      console.error("Error in UpdateAccountNumberRequest", err);
      return res.send({ 'status': "fail", 'message': "Something went wrong" })
    }
  },

  depositReceipt: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        Agent: req.session.details,
        error: req.flash('error'),
        success: req.flash('success'),
        depositActive: 'active'
      };
      await Sys.App.Services.PlayerServices.updateDepositNotification({}, { $set: { seen: true } });
      return res.render('deposit/depositReceipt', data);
    } catch (err) {
      console.error("Error in deposit receipt page", err);
      return res.redirect("/dashboard");
    }
  },

  getDepositReceipt: async function (req, res) {
    try {
      const { draw, start, length, type } = req.query;
      const search = req.query.search.value;
      let query = { action: false };
      let popQuery = {};
      /* if (search != '') {
        popQuery = {
          username: { $regex: '.*' + search + '.*' }
        };
      } */
      console.log({ query });

      const [depositReceiptCount, depositReceiptData] = await Promise.all([
        Sys.App.Services.PlayerServices.getDepositReceiptCount(query, popQuery),
        Sys.App.Services.PlayerServices.getDepositReceiptDataTable(query, popQuery, parseInt(length), parseInt(start))
      ]);
      const obj = {
        draw: draw,
        recordsTotal: depositReceiptCount,
        recordsFiltered: depositReceiptCount,
        data: depositReceiptData
      };
      return res.send(obj);
    } catch (err) {
      console.error("Error in getDepositReceipt api", err);
      return res.send({
        draw: req.query.draw,
        recordsTotal: 0,
        recordsFiltered: 0,
        data: []
      })

    }
  },

  depositHandler: async function (req, res) {
    try {
      console.log("depositHandler called")
      const { id, flag } = req.body;
      if (flag == 1) {
        const depositReceipt = await Sys.App.Services.PlayerServices.getSingleReceiptData(id);
        if (!depositReceipt || depositReceipt instanceof Error) {
          const obj = {
            'fail': 'fail',
            'message': 'Deposit receipt not found'
          }
          return res.send(obj);
        }
        let parentAgent = await Sys.App.Services.UserServices.getSingleUserData({ _id: req.session.details.id });
        console.log("parentAgent: ", parentAgent);

        let response = await Sys.Helper.Poker.Transaction({
          to: depositReceipt.playerId,
          from: req.session.details.id,
          chips: depositReceipt.depositAmount,
          fromRole: 'admin',
          action: "add",
          toRole: 'player'
        });
        let newChips;
        newChips = parseFloat(response.toDetails.chips + parseFloat(depositReceipt.depositAmount));
        // let transactionAdminAddData = {
        //   user_id: player.id,
        //   username: player.username,
        //   chips: parseFloat(depositReceipt.depositAmount),
        //   previousBalance: parseFloat(player.chips),
        //   afterBalance: parseFloat(newChips),
        //   category: 'credit',
        //   type: 'entry',
        //   remark: 'Credit chips by '+parentAgent.email,
        //   isTournament: 'No',
        //   isGamePot: 'no'
        // }

        // console.log("agent chips add to player transactionAdminAddData: ", transactionAdminAddData);
        // await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionAdminAddData);


        await Sys.Io.to([response.toDetails.socketId]).emit('OnPlayerChipsUpdate', { playerId: response.toDetails.id, playersChips: newChips });
        // await Sys.App.Services.PlayerServices.updatePlayerData({ _id: depositReceipt.playerId },{ chips:newChips});
        // await Sys.App.Services.UserServices.updateUserData({
        //   _id: req.session.details.id
        // },{
        //   chips: eval( parseFloat(parentAgentUpdatedCash).toFixed(2) )
        // });
        // let traNumber = + new Date()
        // await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
        //   'receiverId': depositReceipt.playerId,
        //   'receiverRole' : 'Player',
        //   'providerId': parentAgent.id,
        //   'providerRole': 'admin',
        //   'providerEmail': parentAgent.email,
        //   'chips': parseFloat( parseFloat(depositReceipt.depositAmount).toFixed(2) ),
        //   'cash': '',
        //   'remark' : 'deposit',
        //   'transactionNumber': 'DEP-'+ traNumber,
        //   'beforeBalance' : eval( parseFloat(player.chips).toFixed(2) ),
        //   'afterBalance' : eval( parseFloat(newChips).toFixed(2) ),
        //   'type': 'deposit',
        //   'category': 'credit',
        //   'status': 'success',
        // });
        // await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
        //   'receiverId': parentAgent.id,
        //   'receiverRole' : 'admin',
        //   'providerId': depositReceipt.playerId,
        //   'providerRole': 'Player',
        //   'providerEmail': player.username+" (player)",
        //   'chips': parseFloat( parseFloat(depositReceipt.depositAmount).toFixed(2) ),
        //   'cash': '',
        //   'remark' : 'deduct',
        //   'transactionNumber': 'DE-'+ traNumber,
        //   'beforeBalance' : eval( parseFloat(parentAgent.chips).toFixed(2) ),
        //   'afterBalance' : eval( parseFloat(parentAgentUpdatedCash).toFixed(2) ),
        //   'type': 'deduct',
        //   'category': 'debit',    
        //   'status': 'success',
        // });

        let noteDetail = await Sys.App.Services.agentServices.getSingleChipsNote({ 'requestById': req.session.details.id, 'requestToId': depositReceipt.playerId });
        if (noteDetail == null) {
          await Sys.App.Services.agentServices.insertChipsNoteData({
            requestById: req.session.details.id,
            requestToId: depositReceipt.playerId,
            note: "deposit",
            type: 'player'
          });
        } else {
          await Sys.App.Services.agentServices.updateChipsNoteData({ '_id': noteDetail._id }, { 'note': 'deposit' });
        }
        const result = await Sys.App.Services.PlayerServices.updateDepositData(id, { status: 'approved', action: true });
        const obj = {
          'success': 'success',
          'message': 'Successfully Updated',
        }
        return res.send(obj);
      } else {
        const result = await Sys.App.Services.PlayerServices.updateDepositData(id, { status: 'Denied', action: true });
        const obj = {
          'success': 'success',
          'message': 'Successfully Updated',
        }
        return res.send(obj);
      }
    } catch (err) {
      const obj = {
        'fail': 'fail',
        'message': 'Something went wrong'
      }
      console.error("Error in depositHandler API", err)
      return res.send(obj);
    }
  },

  withdraw: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash('error'),
        success: req.flash('success'),
        withdrawActive: 'active'
      };
      await Sys.App.Services.PlayerServices.updateWithdrawNotification({}, { $set: { seen: true } });
      return res.render('withdraw/withdraw', data);
    } catch (err) {
      console.error("Error in withdraw page", err);
      return res.send({ status: "fail", message: "Something went wrong" });

    }
  },

  getWithdraw: async function (req, res) {
    try {
      const { draw, start, length, type } = req.query;
      const search = req.query.search.value;
      let query = { action: false };
      let popQuery = {};
      /* if (search != '') {
        popQuery = {
          username: { $regex: '.*' + search + '.*' }
        };
      } */

      console.log({ query });
      const [withdrawCount, withdrawData] = await Promise.all([
        Sys.App.Services.PlayerServices.getWithdrawCount(query),
        Sys.App.Services.PlayerServices.getWithdrawDataTable(query, popQuery, parseInt(length), parseInt(start))
      ]);
      console.log({ withdrawData });
      const obj = {
        draw: draw,
        recordsTotal: withdrawCount,
        recordsFiltered: withdrawCount,
        data: withdrawData
      };
      res.send(obj);
    } catch (err) {
      console.error('Error in getWithdraw', err);
      return res.send({
        status: "fail",
        message: "Something went wrong",
        draw: req.query.draw,
        recordsTotal: 0,
        recordsFiltered: 0,
        data: []
      });
    }
  },

  withdrawHandler: async function (req, res) {
    try {
      console.log("withdrawHandler called", req.body)
      const { id, flag } = req.body;
      if (flag == 1) {
        const withdraw = await Sys.App.Services.PlayerServices.getSingleWithdrawData(id);
        console.log({ withdraw })
        if (!withdraw || withdraw instanceof Error) {
          const obj = {
            'fail': 'fail',
            'message': 'Withdraw Request not found'
          }
          return res.send(obj);
        }
        let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: withdraw.playerId });
        if (player) {
          let parentAgent = await Sys.App.Services.UserServices.getSingleUserData({ _id: req.session.details.id });
          console.log("parentAgent: ", parentAgent);
          if (parseFloat(player.holdChips) >= parseFloat(withdraw.withdrawAmount)) {
            await Sys.App.Services.PlayerServices.updatePlayerData({ _id: player._id }, { $inc: { chips: withdraw.withdrawAmount, holdChips: -withdraw.withdrawAmount } });
            let transaction = {
              to: player._id,
              from: parentAgent.id,
              chips: withdraw.withdrawAmount,
              fromRole: 'admin',
              action: "deduct",
              toRole: 'player'
            }
            let response = await Sys.Helper.Poker.Transaction(transaction);
          } else {
            const obj = {
              'fail': 'fail',
              'message': 'Player Have Insufficient Chips!'
            }
            return res.send(obj);
          }
          player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: player.id });
          await Sys.Io.to([player.socketId]).emit('OnPlayerChipsUpdate', { playerId: player.id, playersChips: player.chips });

          var noteDetail = await Sys.App.Services.agentServices.getSingleChipsNote({ 'requestById': req.session.details.id, 'requestToId': withdraw.playerId });
          if (noteDetail == null) {
            await Sys.App.Services.agentServices.insertChipsNoteData({
              requestById: req.session.details.id,
              requestToId: withdraw.playerId,
              note: "deduct",
              type: 'player'
            });
          } else {
            await Sys.App.Services.agentServices.updateChipsNoteData({ '_id': noteDetail._id }, { 'note': 'withdraw' });
          }
          const result = await Sys.App.Services.PlayerServices.updateWithdrawData(id, { status: 'Approved', action: true });
          const obj = {
            'success': 'success',
            'message': 'Successfully Updated',
          }
          return res.send(obj);
        } else {
          const obj = {
            'fail': 'fail',
            'message': 'No Player Found'
          }
          return res.send(obj);
        }
      } else if (flag == 2) {
        const withdraw = await Sys.App.Services.PlayerServices.getSingleWithdrawData(id);
        console.log({ withdraw })
        if (!withdraw || withdraw instanceof Error) {
          const obj = {
            'fail': 'fail',
            'message': 'Withdraw Request not found'
          }
          return res.send(obj);
        }
        let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: withdraw.playerId });
        if (player) {
          if (parseFloat(player.holdChips) >= parseFloat(withdraw.withdrawAmount)) {
            await Sys.App.Services.PlayerServices.updatePlayerData({ _id: player._id }, { $inc: { chips: withdraw.withdrawAmount, holdChips: -withdraw.withdrawAmount } });
          } else {
            const obj = { 'fail': 'fail', 'message': 'Player Have Insufficient Chips!' }
            return res.send(obj);
          }
          player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: player.id });
          await Sys.Io.to([player.socketId]).emit('OnPlayerChipsUpdate', { playerId: player.id, playersChips: player.chips });
          var noteDetail = await Sys.App.Services.agentServices.getSingleChipsNote({ 'requestById': req.session.details.id, 'requestToId': withdraw.playerId });
          if (noteDetail == null) {
            await Sys.App.Services.agentServices.insertChipsNoteData({
              requestById: req.session.details.id,
              requestToId: withdraw.playerId,
              note: "deduct",
              type: 'player'
            });
          } else {
            await Sys.App.Services.agentServices.updateChipsNoteData({ '_id': noteDetail._id }, { 'note': 'withdraw' });
          }
          const result = await Sys.App.Services.PlayerServices.updateWithdrawData(id, { status: 'Denied', action: true });
          const obj = {
            'success': 'success',
            'message': 'Successfully Updated',
          }
          return res.send(obj);
        } else {
          const obj = {
            'fail': 'fail',
            'message': 'No Player Found'
          }
          return res.send(obj);
        }
      }
    } catch (err) {
      console.error("Error in withdrawhandler api", err)
      const obj = {
        'fail': 'fail',
        'message': 'Something went wrong'
      }
      return res.send(obj);
    }
  },

  authHTMLToken: async function (req, res) {
    try {
      console.log("req.session", req.session)
      const token = req.params.token;
      const column = ['username', 'accountNumber', 'mobile'];
      const player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ HTMLToken: token }, column);
      console.log({ player })
      if (!player || player instanceof Error) {
        const obj = {
          'fail': 'fail',
          'message': 'Wrong auth token'
        }
        return res.send(obj);
      }
      const response = await Sys.Game.Common.Services.PlayerServices.updatePlayerData({
        _id: player.id
      }, { $set: { "HTMLToken": null } });

      let jwt_token = jwt.sign({ id: player.id }, jwtcofig.secret, {
        expiresIn: 300 // expires in 5 minute
      });
      req.session.web = {};
      req.session.web.login = true;
      req.session.web.details = {
        id: player.id,
        name: player.username,
        jwt_token: jwt_token
      };
      const obj = {
        'success': 'success',
        'message': 'Successfully verified',
        'player': player
      }
      return res.send(obj);
    } catch (err) {
      console.error("Error in authHTMLToken", err);
      return res.send({ fail: "fail" });
    }
  },

  updateAccountNumber: async function (req, res) {
    try {
      const data = req.body;
      /* if (!data.title.trim()) {
         const obj = {
           status: 'fail',
           result: null,
           message: 'Title is required',
           statusCode: 400
         }
         return res.send(obj)
       }
       if (!data.description.trim()) {
         const obj = {
           status: 'fail',
           result: null,
           message: 'Description is required',
           statusCode: 400
         }
         return res.send(obj)
       }*/
      data.accountNumber = data.accountNumber.trim()
      if (!data.accountNumber || data.accountNumber.length < 9 || data.accountNumber.length > 18) {
        const obj = {
          status: 'fail',
          result: null,
          message: 'ID should be between 9-18 characters',
          statusCode: 400
        }
        return res.send(obj)
      }
      console.log(req.session.web.details.id)
      data.playerId = req.session.web.details.id
      const result = await Sys.Game.Common.Services.PlayerServices.insertRequest(data);
      if (result) {
        const obj = {
          status: 'success',
          result: null,
          message: 'Request Successfully Sent'
        }
        return res.send(obj)
      } else {
        const obj = {
          status: 'fail',
          result: null,
          message: 'Something Went Wrong, Please try again',
          statusCode: 400
        }
        return res.send(obj)
      }
    } catch (err) {
      console.error('Error in updateAccountNumber', err);
      const obj = {
        status: 'fail',
        result: null,
        message: 'Something Went Wrong, Please try again',
        statusCode: 400
      }
      return res.send(obj)
    }
  },

  uploadDepositReceipt: async function (req, res) {
    try {
      const data = req.body;
      data.playerId = req.session.web.details.id
      console.log('uploadDepositReceipt data: ', data);
      await Sys.App.Services.PlayerServices.updateDepositNotification({ playerId: data.playerId, action: false }, { $set: { seen: true, status: 'Denied', action: true } });
      let depositChips = +data.depositChips;
      if (depositChips < 1 || depositChips == null) {
        const obj = {
          status: 'failed',
          result: null,
          message: 'Invalid Deposit Chips.',
        }
        return res.send(obj);
      }
      // Convert Base64 to image.
      let fs = require('fs');
      // string generated by canvas.toDataURL()
      let img = data.receipt;
      // var img2 = data.img2;
      // get picture extension
      let extension = 'null';
      //  let extension = img.substring("imgData:image/".length, img.indexOf(";base64"));
      let firstChar = data.receipt.charAt(0);
      if (firstChar == '/') {
        extension = 'jpg';
      } else if (firstChar == 'i') {
        extension = 'png';
      } else if (firstChar == 'R') {
        extension = 'gif';
      } else if (firstChar == 'J') {
        extension = 'pdf';
      }

      if (extension == 'gif' || extension == 'null') {
        const depositData = {
          depositAmount: data.depositChips,
          playerId: data.playerId,
          receipt: ''
        }
        const result = await Sys.Game.Common.Services.PlayerServices.insertDepositReceipt(
          depositData
        );
        if (!result || result instanceof Error) {
          console.log(result);
          const obj = {
            status: 'failed',
            result: null,
            message: 'Something went wrong. Try again.',
          };
          return res.send(obj);
        }
        const newDepositReceipt = await Sys.Game.Common.Services.PlayerServices.getNewDepositCount({ seen: false })
        await Sys.Io.emit('depositNotification', {
          count: newDepositReceipt
        });
        const obj = {
          status: 'success',
          result: null,
          message: "Your request was sent. Please wait for admin approval.",
        };
        return res.send(obj);
        /* return {
          status: 'fail',
          result: null,
          message: 'Invalid file format, File should be jpg or png!',
          statusCode: 400,
        }; */
      }

      // extension2 = 'pdf';
      // strip off the data: url prefix to get just the base64-encoded bytes
      let imgData = img.replace(/^imgData:img\/\w+;base64,/, '');
      let buf = new Buffer.from(imgData, 'base64');
      let randomNum = Math.floor(100000 + fortuna.random() * 900000);

      fs.writeFile(
        'public/assets/deposit/' +
        data.playerId +
        '_' +
        randomNum +
        '_doc.' +
        extension,
        buf,
        async (err) => {
          if (err) {
            console.log('Error', err);
            const obj = {
              status: 'failed',
              result: null,
              message: 'Something went wrong',
            };
            return res.send(obj);
          }
          console.log('The file has been saved!');
        }
      );
      const depositData = {
        depositAmount: data.depositChips,
        playerId: data.playerId,
        receipt: `/assets/deposit/${data.playerId}_${randomNum}_doc.${extension}`
      }
      const result = await Sys.Game.Common.Services.PlayerServices.insertDepositReceipt(
        depositData
      );
      if (!result || result instanceof Error) {
        console.log(result);
        const obj = {
          status: 'failed',
          result: null,
          message: 'Something went wrong. Try again.',
        };
        return res.send(obj);
      }
      const newDepositReceipt = await Sys.Game.Common.Services.PlayerServices.getNewDepositCount({ seen: false })
      await Sys.Io.emit('depositNotification', {
        count: newDepositReceipt
      });
      const obj = {
        status: 'success',
        result: null,
        message: 'Your request was sent. Please wait for admin approval.',
      };
      return res.send(obj);
    } catch (err) {
      console.error("Error in uploadDepositReceipt", err)
      const obj = {
        status: 'failed',
        result: null,
        message: 'Something went wrong. Try again.',
      };
      return res.send(obj);
    }
  },

  checkPreviousDepositReqStatus: async function (req, res) {
    try {
      let playerId = req.session.web.details.id;
      const query = {
        action: false,
        playerId: playerId
      }
      const reqCount = await Sys.App.Services.PlayerServices.getDepositReceiptCount(query);
      console.log({ reqCount });
      const obj = {
        status: 'success',
        result: reqCount,
        message: "",
      };
      return res.send(obj);
    } catch (err) {
      console.error("Error in checkPreviousDepositReqStatus", err);
      const obj = {
        status: 'failed',
        result: null,
        message: 'Something went wrong. Try again.',
      };
      return res.send(obj);
    }
  },

  // withdrawRequest: async function (req, res) {
  //   try {
  //    console.log(req.session)
  //     const data = req.body;
  //     data.playerId = req.session.web.details.id
  //      console.log('withdrawRequest data: ', data);
  //     if (data.withdrawAmount <= 0) {
  //       const obj = {
  //         status: 'failed',
  //         result: null,
  //         message: 'Invalid amount.',
  //       };
  //       return res.send(obj)
  //     }
  //     let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
  //       _id: data.playerId,
  //     });
  //     let parentAgent = await Sys.App.Services.UserServices.getSingleUserData({ isSuperAdmin: true });
  //     let transaction={
  //       to:data.playerId,
  //       from:parentAgent.id,
  //       chips:data.withdrawAmount,
  //       fromRole:'admin',
  //       action:"deduct",
  //       toRole:'player'
  //     }
  //     let response= await Sys.Helper.Poker.Transaction(transaction);
  //     console.log("response",response);

  //     // if (!player || player instanceof Error) {
  //     //   const obj = {
  //     //     status: 'failed',
  //     //     result: null,
  //     //     message: 'Player not found',
  //     //   };
  //     //   return res.send(obj)
  //     // }
  //     // if (data.withdrawAmount > player.chips) {
  //     //   const obj = {
  //     //     status: 'failed',
  //     //     result: null,
  //     //     message: `Insufficient chips`,
  //     //   };
  //     //   return res.send(obj)
  //     // }
  //     // if (data.withdrawAmount < 1) {
  //     //   const obj = {
  //     //     status: 'failed',
  //     //     result: null,
  //     //     message: `Invalid Withdraw Chips`,
  //     //   };
  //     //   return res.send(obj)
  //     // }
  //     let remainingChips = parseFloat(parseFloat(response.fromDetails.chips) - parseFloat(data.withdrawAmount));
  //     data.remainingChips = remainingChips;
  //     const withdraw = await Sys.Game.Common.Services.PlayerServices.insertWithdrawData(
  //       data
  //     );
  //     if (!withdraw || withdraw instanceof Error) {
  //       const obj = {
  //         status: 'failed',
  //         result: null,
  //         message: 'Something went wrong. Try again.',
  //       };
  //       return res.send(obj)
  //     }
  //     // player = await Sys.App.Services.PlayerServices.getSinglePlayerData({_id: withdraw.playerId});

  //           // let transactionAdminDebitData = {
  //           //   user_id: player.id,
  //           //   username: player.username,
  //           //   chips: parseFloat(withdraw.withdrawAmount),
  //           //   previousBalance: parseFloat(player.chips),
  //           //   afterBalance: parseFloat(newChips),
  //           //   category: 'debit',
  //           //   type: 'entry',
  //           //   remark: 'Debit chips by '+parentAgent.email,
  //           //   isTournament: 'No',
  //           //   isGamePot: 'no'
  //           // }

  //           // console.log("admin chips debit to player transactionAdminDebitData: ", transactionAdminDebitData);
  //           // await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionAdminDebitData);


  //       // await Sys.App.Services.PlayerServices.updatePlayerData({ _id: withdraw.playerId },{ chips:newChips});
  //       await Sys.Io.to([player.socketId]).emit('OnPlayerChipsUpdate', {playerId: player.id, playersChips : response.fromDetails.chips });
  //       var noteDetail = await Sys.App.Services.agentServices.getSingleChipsNote({'requestById':parentAgent.id,'requestToId':withdraw.playerId});
  //       if(noteDetail == null){
  //         await Sys.App.Services.agentServices.insertChipsNoteData({
  //           requestById: parentAgent.id,
  //           requestToId: withdraw.playerId,
  //           note: "deduct",
  //           type:'player'
  //         });
  //       }else {
  //         await Sys.App.Services.agentServices.updateChipsNoteData({'_id':noteDetail._id},{'note':'deposit'});
  //       }
  //       const newWithdrawReq = await Sys.Game.Common.Services.PlayerServices.getNewWithdrawCount({seen: false})
  //       await Sys.Io.emit('withdrawNotification',{ count: newWithdrawReq });
  //       const obj = {  status: 'success', result: null, message: 'Successfully Sent'};
  //       return res.send(obj)
  //   } catch (err) {
  //     console.log(err)
  //     const obj = {
  //       status: 'failed',
  //       result: null,
  //       message: err.message ? 'You Have Insufficient Chips In Your Wallet' : 'Something went wrong. Try again.'
  //     };
  //     return res.send(obj)
  //   }
  // },
  playerChangePassword: async function (req, res) {
    try {
      const data = req.body
      data.playerId = req.session.web.details.id
      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({ _id: data.playerId });
      console.log("playerChangePassword", data);
      if (player) {
        let bcryptPwd;
        if (player.password.length != 60) {
          bcryptPwd = bcrypt.hashSync(player.password, bcrypt.genSaltSync(8), null)
        } else {
          bcryptPwd = player.password
        }
        if (bcrypt.compareSync(data.oldPassword, bcryptPwd)) {
          // if(data.oldPassword.toString() == player.password.toString()){
          if (data.verifyNewPassword.length >= 6) {
            if (data.newPassword == data.verifyNewPassword) {
              await Sys.Game.Common.Services.PlayerServices.updatePlayerData({
                _id: data.playerId
              }, {
                password: data.newPassword//bcrypt.hashSync(data.newPassword, bcrypt.genSaltSync(8), null)
              });
              const obj = {
                status: 'success',
                message: "Password Updated Successfully",
                statusCode: 200,
              }
              return res.send(obj)
            } else {
              const obj = {
                status: 'fail',
                result: null,
                message: 'New password and verify password mismatch.',
                statusCode: 400
              }
              return res.send(obj)
            }
          }
          const obj = {
            status: 'fail',
            result: null,
            message: 'Password must be more than six characters',
            statusCode: 400
          }
          return res.send(obj)
        } else {
          const obj = {
            status: 'fail',
            result: null,
            message: 'Please provide correct old password.',
            statusCode: 400
          }
          return res.send(obj)
        }
      }
      const obj = {
        status: 'fail',
        result: null,
        message: 'Player Not Found.',
        statusCode: 400
      }
      return res.send(obj)
    } catch (e) {
      Sys.Log.info('Error in playerChangePassword : ' + e);
      console.error('Error in playerChangePassword : ', e);
      const obj = {
        status: 'fail',
        result: null,
        message: 'Something went wrong.',
        statusCode: 400
      }
      return res.send(obj)
    }
  },
  deleteUser: async function (req, res) {
    try {
      console.log("req.session.details---", req.session.details);
      const data = {
        App: Sys.Config.App.details,
        error: req.flash("error"),
        Agent: req.session.details,
        success: req.flash("success"),
        userActive: 'active'
      };
      return res.render('player/sucess', data);
    } catch (e) {
      console.error("Error in deleetUser :", e);
    }
  },
  accountVerify: async function (req, res) {
    try {
      console.log("req.body--------------------", req.body);
      if (!req.body.email) {
        return res.send({ status: 'fail', message: "Please Enter Valid Email" });
      }
      let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ email: req.body.email, deleted: false });
      console.log("player accountverify----", player);

      if (player /* && player.length >0 */) {
        console.log("player");

        await Sys.App.Services.PlayerServices.updateOnePlayerData(
          {
            _id: player.id
          }, {
          otp: 1234
        })

        let updatePlayerData = await Sys.App.Services.PlayerServices.getSinglePlayerData({ email: req.body.email, deleted: false });

        var mailOptions = {
          to: player.email,
          from: 'Wonga Swiss 4.0 <no-reply@wongaswiss4poker.com>',
          subject: 'Deleting The Account',
          text: 'Hi ' + player.username + ',\n\n' +
            'To confirm your account deletion request, please verify attached OTP.\n' +
            'OTP: ' + updatePlayerData.otp + '\n\n' +
            'Regards,\n' +
            'Wonga Swiss 4.0 Team\n'
        };
        defaultTransport.sendMail(mailOptions, function (err) {
          if (!err) {
            console.log("not error");
            defaultTransport.close();
          } else {
            console.log("Error sending mail,please try again After some time", err);

          }
        });


        return res.send({ status: 'success', email: req.body.email });

      } else {
        return res.send({ status: 'fail', message: "Player not found" });
      }
    } catch (e) {
      console.error('Error in accountVerify : ', e);
      return res.send({ status: 'fail', message: "Something went wrong" });
    }
  },
  otpVerify: async function (req, res) {
    try {
      console.log("req.body--------------------", req.body);
      if (!req.body.otp) {
        return res.send({ status: 'fail', message: "Please Enter Valid OTP" });
      }
      let playerDetails = await Sys.App.Services.PlayerServices.getSinglePlayerData({ email: req.body.email, deleted: false });
      console.log("playerDetails otp", playerDetails);


      if (playerDetails.otp == req.body.otp) {
        console.log("true otp");
        await Sys.App.Services.PlayerServices.updatePlayerData({ _id: playerDetails._id }, { deleted: true })
        return res.send({ status: 'success', message: "Account is Deleted Successfully" });
      } else {
        return res.send({ status: 'fail', message: "Your OTP is wrong" });
      }
    } catch (e) {
      console.error('Error in otpVerify : ', e);
      return res.send({ status: 'fail', message: "Something went wrong" });
    }
  },

  // generatePokerURL: async function (req,res) {
  //   try {
  //     console.log('generatePokerURL api called',req.body);
  //     const { casinoId, username, email, balance, agentId, brandId, affiliatePercent } = req.body;

  //     if (!username || !email || !balance || !casinoId || !affiliatePercent || [username,email,balance,casinoId].includes('undefined')) {
  //       return res.status(400).send({ code : 8, status: "fail", message: "Invalid Request Parameters." });
  //     }

  //     let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ casinoId, brandId });
  //     if (!player) {
  //       const playerObj = {
  //         username: username,
  //         email: email,
  //         casinoId : casinoId,
  //         profilePic: 0,
  //         chips: balance,
  //         status: "active",
  //         socketId: "1234",
  //         isCash: true,
  //         isCasinoPlayer: true,
  //         platform_os: "webgl",
  //         device_id : uuidv1(),
  //         brandId :  brandId,
  //         affiliatePercent : parseFloat(affiliatePercent).toFixed(2) > 0 ? parseFloat(affiliatePercent).toFixed(2) : 0
  //       };
  //       if (agentId) {
  //         let agentData = await Sys.App.Services.agentServices.getByDataOne({ _id: agentId.trim() });
  //         console.log(`Agent found?`, agentData ? 'Yes' : 'No' );
  //         console.log(`Agent active?`, (agentData && agentData.status == 'active') ? 'Yes' : 'No' );

  //         if (agentData && agentData.status == 'active') {
  //           playerObj.agentRole = agentData.role;
  //           playerObj.agentId = agentData._id;
  //           playerObj.agentName = agentData.username;
  //         }
  //       } else {
  //         let adminData = await Sys.App.Services.UserServices.getSingleUserData({ isSuperAdmin: true });
  //         playerObj.agentRole = 'admin';
  //         playerObj.agentId = adminData._id;
  //         // playerObj.agentName = adminData.username;
  //       }
  //       player = await Sys.App.Services.PlayerServices.insertPlayerData(playerObj);
  //       if (!player) {
  //         console.error('player not generated');
  //         return res.status(500).send({ code : 5, status: "fail", message: "Failed to generate token" });
  //       }
  //       console.log("player created", player);

  //     } else {
  //       console.log("player already exist");
  //       if (player.status === "Block") {
  //         return res.status(400).send({ code : 7, status: "fail", message: "You are blocked by the admin." });
  //       }
  //       await Sys.App.Services.PlayerServices.updateOnePlayerData({_id : player.id},{
  //         username: username,
  //         email: email?.trim()?.toLowerCase(),
  //         chips: +balance,
  //         affiliatePercent : parseFloat(affiliatePercent).toFixed(2) > 0 ? parseFloat(affiliatePercent).toFixed(2) : 0
  //       })
  //     }

  //     const token = await Sys.Helper.Poker.generatePokerToken({ casinoId, playerId: player.id });
  //     const url = `${process.env.BASE_URL}/web/?token=${token}`;

  //     console.log("Token and url generated :",token,url);


  //     return res.status(200).send({ code : 1,  status: "success", message: "Poker token generated", data : {token} }); // Return the generated poker URL
  //     // return res.status(200).send({ code : 1,  status: "success", message: "Poker token generated", token : token, url : url }); // Return the generated poker URL

  //   } catch (error) {
  //     console.error(`Error in generatetoken : ${error}`);
  //     return res.status(500).send({ code : 6, status: "fail", message: "Something went wrong" });
  //   }
  // },

  // betSettlement: async function (req,res) {
  //   try {
  //     console.log("betSettlement api called",req.body);
  //     const {brandId,gameId,tournamentId,roomId,casinoId} = req.body;

  //     const query = { 
  //       isSettled : false, 
  //       // createdAt : { $lte : new Date() }, 
  //       brandId : brandId 
  //     }

  //     if (gameId) {
  //       query.gameId = gameId;
  //     }

  //     if (tournamentId) {
  //       query.tournamentId = tournamentId;
  //     }

  //     if (roomId) {
  //       query.roomId = roomId;
  //     }

  //     if (casinoId) {
  //       query.casinoId = casinoId;
  //     }


  //     const bets = await Sys.App.Services.BetServices.getUnsettlledBets(query);
  //     if (bets.length) {
  //       await Sys.App.Services.BetServices.updateUnsettlledBet({ _id : {$in : bets.map(b=>b._id)}},{$set : {
  //         isSettled : true,
  //         settleTime : new Date()
  //       }})
  //       return res.send({
  //         code : 1,
  //         status: 'success',
  //         data : {
  //           betdata : JSON.stringify(bets)
  //         },
  //         message: 'bet data found.'
  //       })
  //     }

  //     return res.send({
  //       code : 3,
  //       status: 'success',
  //       data : {
  //         betdata : '[]',
  //       },
  //       message: 'No pending settlelements found.'
  //     })

  //   } catch (error) {
  //     console.error("error in bet settlement api", error);
  //     return res.send({
  //       code : 6,
  //       status: 'fail',
  //       data : {
  //         betdata : '[]',
  //       },
  //       message: 'Something went wrong. Try again.'
  //     })
  //   }
  // }
}

async function randomString(length) {
  var chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var result = '';
  for (var i = length; i > 0; --i) {
    result += chars[Math.floor(fortuna.random() * chars.length)];
  }
  return result;
}
