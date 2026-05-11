var Sys = require('../../../../Boot/Sys');
var moment = require('moment');

module.exports = {

	bootBots: async function (botIds = []) {
		try {
			console.log('Join bot on system boot');
			let botPlayers = [];			
			if (botIds.length) {
				botPlayers = await Sys.Game.CashGame.Texas.Services.PlayerServices.getByData({
					_id: { $in: botIds },
					isBot: true,
					botData: { $ne: null },
					deleted: false,
					status: { $ne: "Block" }
				});
			}else {
				botPlayers = await Sys.Game.CashGame.Texas.Services.PlayerServices.getByData({
					isBot: true,
					botData: { $ne: null },
					deleted: false,
					status: { $ne: "Block" }
				});
			}			

			if (botPlayers instanceof Error) {
				console.log("Error Finding Bot Players in BotsProcess.bootBots: ", botPlayers);
				return new Error("Error Finding Bot Players");
			}
			if (!botPlayers.length) {
				return new Error("No active bot(s) found");
			}

			/* let groupByRoomType = botPlayers.reduce(function (r, a) {
				r[a.botData.roomType] = r[a.botData.roomType] || [];
				r[a.botData.roomType].push(a);
				return r;
			}, {}); */
			for (let i = 0; i < botPlayers.length; i++) {
				if (botPlayers[i].status == "block") {
					return new Error("No active bot(s) found");
				}
				if (botPlayers[i].chips == 0 && botPlayers[i].status == 'active') {
					// console.log("Bot Data", botPlayers[i]);
					let playerDetails = await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData({ _id: botPlayers[i]._id });
					let AdminDetail = await Sys.Game.Common.Services.UserServices.getUserData({})

					console.log('playerDetails', playerDetails);
					console.log('AdminDetail', AdminDetail);

					// let transaction = {
					// 	to: botPlayers[i]._id,
					// 	from: AdminDetail[0]._id,
					// 	chips: 1000,
					// 	fromRole: 'admin',
					// 	action: 'add',
					// 	toRole: 'player'
					// }
					// let response = await Sys.Helper.Poker.Transaction(transaction);
					// console.log(response);

					await Sys.Game.Common.Services.agentServices.insertChipsNoteData({
						requestById: AdminDetail._id,
						requestToId: playerDetails._id,
						note: 'Add chip in bot',
						type: 'player'
					});
					botPlayers[i].chips = 1000

					// return new Error("Please add some chips to bot");
				}
				if (botPlayers[i].botData.roomId) {					

					let roomType = await checkRoomType(botPlayers[i].botData.roomType);
					let room = await Sys.Game.CashGame[roomType.roomType].Services.RoomServices.get(botPlayers[i].botData.roomId);
					// console.log("room type", room);
					if (!room || room instanceof Error) {
						console.log("Error Getting Room in BotsProcess.bootBots :", room);
					}
					else {						
						if (botPlayers[i].chips < room.minBuyIn) {
							let AdminDetail = await Sys.Game.Common.Services.UserServices.getSingleUserData({})
							if(AdminDetail){
								botPlayers[i].chips =room.bigBlind * 10;
								await Sys.Game.CashGame[roomType.roomType].Services.PlayerServices.update(
									{ _id: botPlayers[i]._id },
									{ $inc: { chips: botPlayers[i].chips } }								
								);
								let transaction = {
										to: botPlayers[i].id,
										from: AdminDetail._id,
										chips: botPlayers[i].chips,
										fromRole: 'admin',
										action: 'add',
										toRole: 'player'
									}																		
									await Sys.Helper.Poker.Transaction(transaction);
									await Sys.Game.Common.Services.agentServices.insertChipsNoteData({
										requestById: AdminDetail._id,
										requestToId: botPlayers[i].id,
										note: 'Add chip in bot',
										type: 'player'
									});
							}						
						}
						let updateBots = await Sys.Game.CashGame[roomType.roomType].Services.PlayerServices.update({
							_id: botPlayers[i]._id
						}, {
							'botData.isPlaying': true
						});
						if (!updateBots || updateBots instanceof Error) {
							console.log("Error Updating Bots Status in BotsProcess.bootBots: ", updateBots);
							return new Error("Error Updating Bots Status ");
						}
						else {
							console.log("botPlayers.length", botPlayers.length, i);
							console.log("botPlayers.length", botPlayers[i]);

							let test = await this.joinBot(botPlayers[i], room);
							console.log("test", test);
							if (test.status == 'fail') {
								return test.message
								// return new Error('"Maximum ' + room.maxPlayers + ' players are allowed"');
							}
						}
					}
				}
			}
			if (botPlayers.length == 1) {
				return true;
			}
			else {
				return false;
			}
		}
		catch (e) {
			console.log("Catched error in BotsProcess.bootBots :", e);
			return new Error(e);
		}
	},

	/* checkBots: async function (roomId) {
		try {
			Sys.Log.info('Check Bots called....');
			let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(roomId);
			if (room instanceof Error) {
				Sys.Log.error("Error Getting Room in BotsProcess.checkBots: " + room);
				throw room;
			}
			Sys.Log.info('For room number : ' + room.tableNumber);

			let botPlayersCount = 0;
			let playingPlayers = 0;
			for (let i = 0; i < room.players.length; i++) {
				const player = room.players[i];
				if (player.isBot && player.status != 'Left') {
					botPlayersCount++;
				}
				if (!player.isBot && player.status != 'Left') {
					playingPlayers++;
				}
			}
			if ((room.maxPlayers - (playingPlayers + botPlayersCount)) > 3) {
				console.log('Total players in the room are below 3, so adding one bot on the table.');
				let botPlayers = await Sys.Game.CashGame.Texas.Services.PlayerServices.getByData({
					botdata: { $ne: null },
					isBotDeleted: false,
					status: null
				});
				if (botPlayers instanceof Error) {
					Sys.Log.error("Error Finding Bot Players in BotsProcess.checkBots: " + botPlayers);
					throw botPlayers;
				}
				// console.log({botPlayers});
				let pokerBots = [];
				for (let i = 0; i < botPlayers.length; i++) {
					const player = botPlayers[i];
					if (player.botdata.gameType == 'texas' && player.botdata.status == 'active' && player.botdata.type == room.limit) {
						pokerBots.push(player);
					}
				}
				pokerBots = await shuffle(pokerBots);
				if (pokerBots.length > 0) {
					console.log('Poker Bot Going To Join Room :', pokerBots[0].uniqId);
					try {
						console.log("JoinBot Response :", await this.joinBot(pokerBots[0], room));
						await this.checkBots(room.id);
					} catch (error) {
						throw error;
					}
					return true;
				} else {
					console.log('No active bot player found to join the table');
					// setTimeout(checkBots, getRandomIntInclusive(5000, 10000), roomId);
					return false;
				}
			} else {
				return false;
			}
		}
		catch (e) {
			console.log("Catched error in BotsProcess.checkBots :", e);
			throw e;
		}
	}, */

	joinBot: async function (player, room) {
		try {
			Sys.Log.info('Join Bot called....');
			console.log("Join Bot called....", player);
			let roomType = await checkRoomType(room.tableType);
			let seats = [];
			console.log("room.maxPlayers", room.players.length);
			for (let i = 0; i < room.maxPlayers; i++) {
				seats.push(i);
			}

			for (let i = 0; i < room.players.length; i++) {
				const players = room.players[i];
				if (players.status != 'Left') {
					seats.splice(seats.indexOf(players.seatIndex), 1);
				}
			}

			if (seats == [] || seats.length == 0) {
				return {
					'status': 'fail',
					'result': [],
					'message': 'Seat not available while joining room'
				}
			}
			let chips = player.chips;
			if(player.chips < room.minBuyIn){
				console.log(".........Low Balance",player.username,player.chips);				
				return false;
			} else if (player.chips > room.maxBuyIn){
				chips = await Sys.Helper.Poker.getRandomIntInclusive(room.minBuyIn,room.maxBuyIn);
			}					
			let data = {
				"roomId": room.id,
				"playerId": player.id,
				"username": player.username,
				"chips": chips,
				"seatIndex": seats[await getRandomIntInclusive(0, seats.length - 1)],
				"autoBuyin": 0,
				"isWaitingPlayer": false,
				"socketId": "",
				"isBot": true
			};
			console.log("join room bot data", data, roomType.roomType, player);
			let joinRoom = await Sys.Game.CashGame[roomType.roomType].Controllers.RoomProcess.joinRoom(player, data);
			console.log({ joinRoom });
			if (joinRoom instanceof Error || !joinRoom) {
				// throw { status: 'fail', message: joinRoom.message };
				console.log(joinRoom);
				return {
					'status': 'fail',
					'result': [],
					'message': joinRoom
				}
			}

			// let updatePlr = await Sys.Game.CashGame[roomType.roomType].Services.PlayerServices.update({
			// 	_id: player.id
			// }, {
			// 	status: 'playing'
			// });
			// if (updatePlr instanceof Error) {
			// 	Sys.Log.error("Error Updating Bot Player Status in BotsProcess.joinBot: " + updatePlr);
			// 	// throw { status: 'fail', message: updatePlr.message };
			// 	return false;
			// }

			return joinRoom;
			// }
		}
		catch (e) {
			console.log("Catched error in BotsProcess.joinBot :", e);
			throw e;
		}
	},

	bootBotsLeave: async function (botIds = []) {
		try {
			console.log('Leave bot from system boot', botIds);
			let botPlayers = [];
			if (botIds.length) {
				botPlayers = await Sys.Game.CashGame.Texas.Services.PlayerServices.getByData({
					_id: { $in: botIds },
					isBot: true,
					botData: { $ne: null },
					deleted: false
				});
			}
			else {
				botPlayers = await Sys.Game.CashGame.Texas.Services.PlayerServices.getByData({
					isBot: true,
					botData: { $ne: null },
					deleted: false
				});
			}
			console.log({ botPlayers });

			if (botPlayers instanceof Error) {
				console.log("Error Finding Bot Players in BotsProcess.bootBotsLeave: ", botPlayers);
				return botPlayers;
			}
			if (!botPlayers.length) {
				return new Error("No bot(s) found");
			}

			for (let i = 0; i < botPlayers.length; i++) {
				if (botPlayers[i].botData.roomId) {
					console.log("In loop for ", botPlayers[i].username, botPlayers[i].botData.roomId);
					let roomType = await checkRoomType(botPlayers[i].botData.roomType);
					let room = await Sys.Game.CashGame[roomType.roomType].Services.RoomServices.get(botPlayers[i].botData.roomId);
					if (!room || room instanceof Error) {
						console.log("Error Getting Room in BotsProcess.bootBotsLeave :", room);
					}
					else if (room.isTournamentTable == false && room.isCashGame == true) {
						Sys.Log.info('For Bot : ' + botPlayers[i].uniqId + ' ' + botPlayers[i].username);
						Sys.Log.info('For room number : ' + room.tableNumber);
						let updateBots = await Sys.Game.CashGame[roomType.roomType].Services.PlayerServices.update({
							_id: botPlayers[i].id
						}, {
							'botData.isPlaying': false
						});
						if (!updateBots || updateBots instanceof Error) {
							console.log("Error Updating Bots Status in BotsProcess.bootBotsLeave: ", updateBots);
						} else {
							for (let index = 0; index < room.players.length; index++) {
								const player = room.players[index];
								if (player.id == botPlayers[i].id && player.isBot && player.status != 'Left') {
									try {
										console.log("Sys.Timers", Sys.Timers);
										console.log("Sys.Timers[player.id]", Sys.Timers[player.id]);
										clearTimeout(Sys.Timers[player.id]);
										console.log("LeaveBot Response :", await this.leaveBot(player, room));
									} catch (error) {
										console.log("Error :", error);
									}
									break;
								}
							}
						}
					}
					else {
						console.log("The Bot", botPlayers[i].id, "is allocated to invalid room");
					}
				}
			}

			return true;
		}
		catch (e) {
			console.log("Catched error in botProcess.bootBotsLeave :", e);
			return new Error(e);
		}
	},

	/* checkBotsToLeave: async function (roomId) {
		try {
			console.log('Leave bot called for room id : ', roomId);
			let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(roomId);
			if (room instanceof Error) {
				Sys.Log.error("Error Getting Room in BotsProcess.checkBotsToLeave: " + room);
				throw room;
			}

			let botPlayersCount = 0;
			let playingPlayers = 0;
			room.players.forEach(player => {
				if (player.isBot && player.status != 'Left') {
					botPlayersCount++;
				}
			});
			if (botPlayersCount > 0) {
				console.log('Bots are playing on the table so leaving bots');
				// now leave the bot player
				for (let i = 0; i < room.players.length; i++) {
					const player = room.players[i];
					if (player.isBot && player.status != 'Left') {
						console.log('Leaveing bot id :', player.id);
						try {
							console.log("Sys.Timers", Sys.Timers);
							console.log("Sys.Timers[player.id]", Sys.Timers[player.id]);
							clearTimeout(Sys.Timers[player.id]);
							console.log("LeaveBot Response :", await this.leaveBot(player, room));
						} catch (error) {
							Sys.Log.error("Error: " + error);
						}
						break;
					}
				}
				await this.checkBotsToLeave(roomId);
				return true;
			} else {
				return false;
			}
		}
		catch (e) {
			console.log("Catched error in botProcess.checkBotsToLeave :", e);
			throw e;
		}
	}, */

	leaveBot: async function (player, room) {
		try {
			return new Promise(async function (resolve, reject) {
				let data = {
					"roomId": room.id,
					"playerId": player.id
				};
				console.log('data', data);

				let roomType = await checkRoomType(room.tableType);
				let leftRoom = await Sys.Game.CashGame[roomType.roomType].Controllers.RoomProcess.leftRoom(data);
				if (leftRoom instanceof Error || leftRoom.status == 'fail') {
					return reject({ status: 'fail', message: leftRoom.message });
				}

				setTimeout(async function () {
					return resolve({
						status: 'success',
						message: "Player left from room successfully."
					});
				}, 2000);
			});
		}
		catch (e) {
			console.log("Catched error in botProcess.checkBotsToLeave :", e);
			throw e;
		}
	},

}

async function getRandomIntInclusive(min, max) {
	try {
		min = Math.ceil(min);
		max = Math.floor(max);
		return Math.floor(Math.random() * (max - min + 1)) + min;
	}
	catch (e) {
		console.log("Catched error in botProcess.getRandomIntInclusive :", e);
		return 0;
	}
}

async function shuffle(array) {
	try {
		var ctr = array.length, temp, index;

		// While there are elements in the array
		while (ctr > 0) {
			index = Math.floor(Math.random() * ctr); // Pick a random index
			ctr--; // Decrease ctr by 1
			temp = array[ctr]; // And swap the last element with it
			array[ctr] = array[index];
			array[index] = temp;
		}
		return array;
	}
	catch (e) {
		console.log("Catched error in botProcess.shuffle :", e);
		return array;
	}
}

async function checkRoomType(type) {
	try {
		console.log("checkRoomType function called :", type);
		let resObj = {
			nameSpace: "CashTexas",
			roomType: "Texas"
		};
		switch (type) {
			case "texas":
				resObj.nameSpace = "CashTexas";
				resObj.roomType = "Texas";
				break;

			case "omaha":
				resObj.nameSpace = "CashOmaha";
				resObj.roomType = "Omaha";
				break;

			case "PLO5":
				resObj.nameSpace = "CashPLO5";
				resObj.roomType = "PLO5";
				break;
			case "PLO6":
				resObj.nameSpace = "CashPLO6";
				resObj.roomType = "PLO6";
				break;
			default:
				resObj.nameSpace = "CashTexas";
				resObj.roomType = "Texas";
				break;
		}
		return resObj;
	} catch (error) {
		console.log('Catched Error in TournamentController.checkRoomType :', error);
		return {
			nameSpace: "CashTexas",
			roomType: "Texas"
		}
	}
}