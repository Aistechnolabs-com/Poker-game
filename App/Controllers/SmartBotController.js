const Sys = require('../../Boot/Sys');
const moment = require('moment-timezone');
const fortuna = require('javascript-fortuna');
fortuna.init();

module.exports = {

	smartbot: async function (req, res) {
		try {
			const adminData = await Sys.App.Services.UserServices.getSingleUserData({ _id: req.session.details.id }, ['chips'])
			let data = {
				App: Sys.Config.App.details,
				Agent: req.session.details,
				adminChips: adminData.chips,
				Agent: req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
				smartbotActive: 'active'
			};
			return res.render('smartbot/smartbot', data);
		} catch (e) {
			console.error("Error while loading smartbot page", e);
			return res.redirect('/dashboard');
		}
	},

	getSmartbot: async function (req, res) {
		try {
			console.log("Get Smartbot API called", req.session.details.id, JSON.stringify(req.query, null, 2));
			let start = parseInt(req.query.start);
			let length = parseInt(req.query.length);
			let search = req.query.search.value;
			let query = {
				isBot: true,
				deleted: false,
				agentId: req.session.details.id
			};
			if (search != '') {
				query['username'] = { $regex: '.*' + search + '.*' };
			}

			let columns = [
				'id',
				'uniqId',
				'username',
				'email',
				'chips',
				'status',
				'botData'
			]
			let playersCount = await Sys.App.Services.PlayerServices.getPlayersCount(query);
			let data = await Sys.App.Services.PlayerServices.getPlayerDatatable(query, length, start, columns);
			let roomList = await Sys.App.Services.RoomServices.getRoomDataColumns({
				isTournamentTable: false,
				gameType: "normal"
			}, { name: 1, tableType: 1 });

			for (let i = 0; i < data.length; i++) {
				data[i].roomName = data[i].botData ? roomList.find(x => x.id == data[i].botData.roomId)?.name : "";
			}
			for (let i = 0; i < data.length; i++) {
				console.log("data[i]._id", data[i]._id);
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

				let playerProfit = await Sys.App.Services.AllUsersTransactionHistoryServices.aggregateQuery(profitQuery)
				if (playerProfit.length > 0) {
					let deposit = playerProfit.find(element => element._id == 'deposit') || { _id: "deposit", chips: 0 };
					let deduct = playerProfit.find(element => element._id == 'deduct') || { _id: "deduct", chips: 0 }
					data[i].profit = parseFloat(data[i].chips - deposit.chips + deduct.chips).toFixed(2)
				} else {
					data[i].profit = 0;
				}
			}
			let obj = {
				'draw': req.query.draw,
				'recordsTotal': playersCount,
				'recordsFiltered': playersCount,
				'data': data
			};
			return res.send(obj);
		} catch (e) {
			console.error("Error in getSmartbot API", e);
			return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
		}
	},

	getActiveSmartbot: async function (req, res) {
		try {
			let query = {};
			let data = await Sys.App.Services.PlayerServices.getPlayerData(query);
			let obj = {
				'data': data
			};
			return res.send(obj);
		} catch (e) {
			console.error("Error in getActiveSmartbot API", e);
			return res.status(500).send({ status: 'fail', message: "Something went wrong" });
		}
	},

	addSmartbot: async function (req, res) {
		try {
			let agent = await Sys.App.Services.agentServices.getByData();
			let adminData = await Sys.App.Services.UserServices.getSingleUserData({ _id: req.session.details.id }, ['chips'])
			let roomList = await Sys.App.Services.RoomServices.getRoomDataColumns({
				isTournamentTable: false,
				// isCashGame: true,
				isDelete: false,
				gameType: "normal"
			}, { name: 1, tableType: 1 });
			console.log("agent", agent);
			let data = {
				App: Sys.Config.App.details,
				Agent: req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
				smartbotActive: 'active',
				adminChips: adminData.chips,
				agentData: agent,
				texasRoomList: roomList.filter(x => x.tableType == "texas"),
				omahaRoomList: roomList.filter(x => x.tableType == "omaha"),
				plo5RoomList: roomList.filter(x => x.tableType == "PLO5"),
				plo6RoomList: roomList.filter(x => x.tableType == "PLO6")
			};

			return res.render('smartbot/add', data);
		} catch (e) {
			console.error("Error in addSmartbot page", e);
			req.flash('error', 'Something went wrong');
			return res.redirect('/smartbot');
		}
	},

	addSmartbotPostData: async function (req, res) {
		try {
			console.log(req.body);
			let username = req.body.username;
			username = username.toLowerCase();
			let randomChar = await randomString(4, false);
			let email = username + randomChar + "@gmail.com";
			email = email.toLowerCase();
			let agentRole = req.session.details.role;
			let agentId = req.session.details.id;
			let agentName = req.session.details.name;
			let deviceId = await randomString(36, true);
			let characterName = req.body.characterName;

			let playerObj = { $or: [{ username: username.toLowerCase() }, { email: email.toLowerCase() }] };
			let player = await Sys.App.Services.PlayerServices.getPlayerData(playerObj);
			if (player && player.length > 0) {
				req.flash('error', 'Username or auto created email already Exist');
				return res.redirect('/smartbot');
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

				let profilePic = characterName.split('-')[1] ? parseInt(characterName.split('-')[1]) : 0
				let gender = characterName.split('-')[0] == 'F' ? 'female' : 'male'
				profilePic = gender == 'female' ? profilePic : profilePic + 12

				let roomData = await Sys.App.Services.RoomServices.getSingleRoomData({
					_id: req.body.roomId
				});

				if (roomData.isDelete) {
					req.flash('error', 'Room is deleted');
					return res.redirect('/smartbot');
				}

				await Sys.App.Services.PlayerServices.insertPlayerData({
					username: username,
					firstname: username,
					name: username,
					lastname: username,
					email: email,
					isBot: true,
					device_id: deviceId,
					chips: req.body.chips,
					diamonds: 0,
					agentRole: agentRole,
					agentId: agentId,
					agentName: agentName,
					isCash: roomData.isCashGame,
					socketId: '1234',
					statistics: statistics,
					fcmId: '',
					emailVerify: true,
					botData: {
						roomId: req.body.roomId,
						roomType: req.body.tableType,
						upperLimit: req.body.upperLimit,
						lowerLimit: req.body.lowerLimit,
						isPlaying: false
					},
					characterData: {
						gender: gender,
						name: characterName
					},
					profilePic: profilePic - 1
				});

				let botData = await Sys.App.Services.PlayerServices.getSinglePlayerData({
					username: username,
				})
				let adminData = await Sys.App.Services.UserServices.getSingleUserData({ _id: agentId }, ['email'])
				let traNumber = + new Date()
				await Sys.App.Services.ChipsHistoryServices.createTransaction({
					receiverId: botData._id,
					receiverRole: 'bot',
					providerId: agentId,
					providerRole: adminData.role,
					providerEmail: adminData.email,
					chips: req.body.chips,
					message: 'Received From ' + adminData.email,
					transactionNumber: 'DEP-' + traNumber,
					beforeBalance: 0,
					afterBalance: req.body.chips,
					type: 'deposit',
					status: "success",
					category: "credit",
					remark: 'Received From ' + adminData.email,
				});
				req.flash('success', 'Smart bot create successfully');
				return res.redirect('/smartbot');
			}
		} catch (e) {
			console.error("Error while adding smartbot", e);
			req.flash('error', 'Something went wrong');
			return res.redirect('/smartbot');
		}
	},

	editSmartbot: async function (req, res) {
		try {
			let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.params.id });
			let agent = await Sys.App.Services.agentServices.getByData();
			let roomList = await Sys.App.Services.RoomServices.getRoomDataColumns({
				isTournamentTable: false,
				isCashGame: true,
				isDelete: false,
				gameType: "normal"
			}, { name: 1, tableType: 1 });
			player.chips = player.chips.toFixed(2)
			let data = {
				App: Sys.Config.App.details,
				Agent: req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
				smartbotActive: 'active',
				player: player,
				agentData: agent,
				texasRoomList: roomList.filter(x => x.tableType == "texas"),
				omahaRoomList: roomList.filter(x => x.tableType == "omaha")
			};
			req.session.playerBack = req.header('Referer');
			return res.render('smartbot/add', data);
		} catch (e) {
			console.error("Error in editSmartbot page", e);
			req.flash('error', 'Something went wrong');
			return res.redirect('/smartbot');
		}
	},

	editSmartbotPostData: async function (req, res) {
		try {
			let username = req.body.username;
			username = username.toLowerCase();
			let characterName = req.body.characterName;

			let player = await Sys.App.Services.PlayerServices.getPlayerData({ _id: req.params.id });
			if (player && player.length > 0) {
				let oldPlayer = await Sys.App.Services.PlayerServices.getPlayerData({ username: username });
				if (oldPlayer && oldPlayer.length > 0 && oldPlayer[0].username != player[0].username) {
					req.flash('error', 'Username Already Exist');
					return res.redirect('/smartbotEdit/' + req.params.id);
				}

				let profilePic = characterName.split('-')[1] ? parseInt(characterName.split('-')[1]) : 0
				let gender = characterName.split('-')[0] == 'F' ? 'female' : 'male'
				profilePic = gender == 'female' ? profilePic : profilePic + 12

				let data = {
					username: username,
					// chips: req.body.chips,
					'botData.upperLimit': req.body.upperLimit,
					'botData.lowerLimit': req.body.lowerLimit,
					'characterData.gender': gender,
					'characterData.name': characterName,
					'profilePic': profilePic - 1
				}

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
										// await Sys.Io.of(Sys.Config.Namespace.CashOmaha).to(room.id).emit('GameFinished', {roomId: room.id });
									} else if (roomData.tableType == 'omaha') {
										await Sys.Game.CashGame.Omaha.Controllers.RoomProcess.leftRoom({
											roomId: roomData.id,
											playerId: player[0].id
										});
										// await Sys.Io.of(Sys.Config.Namespace.CashOmaha).to(room.id).emit('GameFinished', { roomId: room.id });
									}
								}
							}
						}
					}
				}

				await Sys.App.Services.PlayerServices.updatePlayerData({ _id: req.params.id }, data);
				req.flash('success', 'Smart bot updated successfully');
				return res.redirect('/smartbot');
			} else {
				req.flash('error', 'No Smart bot found');
				return res.redirect(req.session.playerBack);
			}
		} catch (e) {
			console.error("Error in editSmartbotPostData API", e);
			req.flash('error', 'Something went wrong');
			if (req.session.playerBack)
				return res.redirect(req.session.playerBack);
			else
				return res.redirect('/smartbot');
		}
	},

	getSmartbotDelete: async function (req, res) {
		try {
			let player = await Sys.App.Services.PlayerServices.getPlayerData({ _id: req.body.id });
			if (player || player.length > 0) {
				await Sys.App.Services.PlayerServices.deletePlayer(req.body.id)
				return res.send("success");
			} else {
				return res.send("error");
			}
		} catch (e) {
			console.error("Error in getSmartbotDelete API", e);
			return res.send("error");
		}
	},

	active: async function (req, res) {
		try {
			let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.body.id });
			if (player || player.length > 0) {
				if (player.status == 'active') {
					await Sys.App.Services.PlayerServices.updatePlayerData({
						_id: req.body.id
					}, {
						status: 'Block'
					});
				} else {
					await Sys.App.Services.PlayerServices.updatePlayerData({
						_id: req.body.id
					}, {
						status: 'active'
					});
				}
				return res.send("success");
			} else {
				// req.flash('error', 'Problem while updating Status.');
				console.error('Bot dtails not found');
				return res.send("error");
			}
		} catch (e) {
			console.error("Error in active bot API", e);
			return res.send("error");
		}
	},

	inActive: async function (req, res) {
		try {
			let player = await Sys.App.Services.PlayerServices.getPlayerData({ _id: req.body.id });
			if (player || player.length > 0) {
				await Sys.App.Services.PlayerServices.updatePlayerData({
					_id: req.params.id
				}, {
					status: 'inactive'
				});
				return res.send("success");
			} else {
				console.error('Bot dtails not found');
				return res.send("error");
			}
		} catch (e) {
			console.error("Error in inActive bot API", e);
			return res.send("error");
		}
	},

	chipsAdd: async function (req, res) {
		try {
			console.log("This is prohibited!", req.body);
			return res.send({ 'status': 'fail', 'message': "This is prohibited!" });
		} catch (e) {
			console.log("Error in bot chipsAdd API", e);
			req.flash('error', 'Problem while updating Chips.');
			return res.send({ 'status': 'fail', 'message': "This is prohibited!" });
		}
	},

	chipsAction: async function (req, res) {
		try {
			console.log("in chipsAction");
			if (Number(req.body.chips) > 10000000000000) {
				req.flash('error', 'Maximum 10000000000000 chips.');
				return res.send({ 'status': 'fail', 'message': 'Maximum 10000000000000 chips.' });
			}
			let m_start_date = moment(new Date(Sys.Setting.maintenance.maintenance_start_date)).format("YYYY-MM-DD HH:mm");
			let m_end_date = moment(new Date(Sys.Setting.maintenance.maintenance_end_date)).format("YYYY-MM-DD HH:mm");
			let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");
			if ((current_date >= m_start_date && current_date <= m_end_date && Sys.Setting.maintenance.status == 'active') || Sys.Setting.maintenance.quickMaintenance == "active") {
				req.flash('error', 'Maintenance mode is on please try again later.');
				return res.send({ 'status': 'fail', 'message': 'Server under maintenance' });
			} else {
				let operation = req.body.action;
				let playerDetails = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.body.playerId });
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
					console.log(response);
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
					console.log(response);
				} else if (req.session.details.is_admin != 'yes' && playerDetails.agentId != req.session.details.id) {
					res.send({ status: 'fail', result: null, message: 'No Player Found' });
					let backURL = req.header('Referer') || '/smartbot';
					return res.redirect(backURL);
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
				req.flash("success", 'Chips updated successfully');
				let backURL = req.header('Referer') || '/smartbot';
				return res.redirect(backURL);
			}
		} catch (e) {
			console.error("Error in bot chipsAction API", e);
			req.flash('error ', e.message);
			return res.redirect('/smartbot');
		}
	},

	cashTransactionHistory: async function (req, res) {
		try {
			let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.params.id });

			let data = {
				App: Sys.Config.App.details,
				Agent: req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
				playerId: req.params.id,
				player: player,
				smartbotActive: 'active',
			};
			return res.render('smartbot/cashTransactionHistory', data);
		} catch (e) {
			console.error("Error in bot chipstransactionHistory page", e);
			req.flash('error ', e.message);
			return res.redirect('/smartbot');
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

			let obj = {
				'draw': req.query.draw,
				'recordsTotal': countData,
				'recordsFiltered': countData,
				'data': data
			};
			return res.send(obj);
		} catch (e) {
			console.error("Error in getCashTransactionHistory API", e);
			return res.send({ 'draw': 0, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
		}
	},

	restartSmartBots: async function (req, res) {
		try {
			console.log("restartSmartBots function called", req.body);
			let botIds = [];
			if (req.body.id) {
				botIds.push(req.body.id);
			}
			else {
				let botsData = await Sys.App.Services.PlayerServices.getByData({ isBot: true, status: 'active', deleted: false })
				for (let i = 0; i < botsData.length; i++) {
					botIds.push(botsData[i]._id)
				}
			}

			let restartTexas = await Sys.Game.CashGame.Texas.Controllers.BotsProcess.bootBotsLeave(botIds);
			console.log("restartTexas", restartTexas);
			if (restartTexas instanceof Error) {
				console.log('Error Leaving Poker Bots: ', restartTexas);
				return res.status(500).send(restartTexas.message);
			}

			let restartTexasbootBots = await Sys.Game.CashGame.Texas.Controllers.BotsProcess.bootBots(botIds);
			console.log("restartTexasbootBots", restartTexasbootBots);
			if (restartTexasbootBots instanceof Error) {
				console.log('Error Adding Poker Bots: ', restartTexasbootBots);
				return res.status(500).send(restartTexasbootBots.message);
			}

			let returnMessage = (botIds.length) ? "Selected active smartbots restarted successfully" : "All active smartbots restarted successfully";
			return res.status(200).send(returnMessage);
		}
		catch (e) {
			console.error("Error Restarting Poker Bots :", e);
			return res.status(500).send("Something went wrong");
		}
	},
	smartBotGetGame: async function (req, res) {
		try {
			console.log("smartBotGetGame", req.body);

			let { tableType, gameType } = req.body
			let query = {
				isTournamentTable: false,
				isCashGame: gameType == 'cash' ? true : false,
				gameType: "normal",
				tableType: tableType,
				currencyType: gameType
			}

			console.log("query", query);

			let roomList = await Sys.App.Services.RoomServices.getRoomDataColumns(query, { name: 1, tableType: 1 });

			return res.send({
				status: 200,
				data: roomList
			});
		}
		catch (e) {
			console.error("Error smartBotGetGame Poker Bots :", e);
			return res.status(500).send({
				status: 500,
				message: "Something went wrong"
			});
		}
	},
	smartBotGetDelete: async function (req, res) {
		try {
			let botIds = [];
			if (req.body.id) {
				botIds.push(req.body.id);
			}
			let restartTexas = await Sys.Game.CashGame.Texas.Controllers.BotsProcess.bootBotsLeave(botIds);
			console.log("restartTexas", restartTexas);
			if (restartTexas instanceof Error) {
				console.log('Error Leaving Poker Bots: ', restartTexas);
				return res.status(500).send(restartTexas.message);
			}
			let player = await Sys.App.Services.PlayerServices.getPlayerData({ _id: req.body.id });
			// console.log("player:-",player)
			if (player || player.length > 0) {
				await Sys.App.Services.PlayerServices.updatePlayerData({ _id: req.body.id }, { deleted: true });
				return res.send("success");
			} else {
				console.error("Smartbot not found");
				return res.send("error");
			}
		} catch (e) {
			console.error("Error in smartBotGetDelete API", e);
			return res.status(500).send("Something went wrong");
		}
	},

}

async function randomString(length, allowCap) {
	let chars = '0123456789abcdefghijklmnopqrstuvwxyz';
	if (allowCap) {
		chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
	}
	let result = '';
	for (let i = length; i > 0; --i) {
		result += chars[Math.floor(fortuna.random() * chars.length)];
	}
	return result;
}
