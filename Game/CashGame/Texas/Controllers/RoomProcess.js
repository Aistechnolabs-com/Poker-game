const Sys = require('../../../../Boot/Sys');
const rolesArray = ['admin', 'master', 'agent', 'childAgent'];
let moment = require('moment');
const fortuna = require('javascript-fortuna');
fortuna.init();

module.exports = {

	checkRoomSeatAvilability: async function (socket, data) {
		try {
			let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(data.roomId);
			if (!room) {
				return {
					status: 'fail',
					result: null,
					message: "Room not found",
					statusCode: 401
				};
			}
			for (let i = 0; i < room.players.length; i++) {
				if (room.players[i].id == data.playerId) {
					room.players[i].socketId = socket.id; // Update Socket Id if Old Player Found!.
					break;
				}
			}
			for (let i = 0; i < room.waitingPlayers.length; i++) {
				if (room.waitingPlayers[i].id == data.playerId) {
					room.waitingPlayers[i].socketId = socket.id; // Update Socket Id if Waiting Player Found!.
					break;
				}
			}
			return room;
		} catch (e) {
			console.error("Error RoomProcess checkRoomSeatAvilability: ", e);
			return new Error(e)
		}
	},

	joinRoom: async function (player, data) {
		try {
			let waitForBigBlindCheckbox = false;
			let waitForBigBlindCheckboxValue = false;
			let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(data.roomId);
			console.log("1111 joinRoom room: ", room.id);
			if (!room || !room.players) {
				return {
					status: 'fail',
					result: null,
					message: "Room not found",
					statusCode: 401
				};
			}
			console.log("room and player type in joinRoom", room.isCashGame, player.isCash, typeof room.isCashGame, typeof player.isCash);
			if (room.isCashGame != player.isCash) {
				return {
					status: 'fail',
					result: null,
					message: "Not allowed to play in this table.",
					statusCode: 404
				};
			}
			if (room.queue == true) {
				for (let palyer of room.waitingList) {
					if (palyer.playerId == data.playerId) {
						clearInterval(Sys.Timers['WaitingList_' + data.playerId]); // Clear Turn Timer
						break;
					}
				}
			}
			//assign lefted player chips if not already
			if (room.players.length > 0) {
				for (const player of room.players) {
					if (player.id === player.id && player.status === 'Left' && !player.isAllinPlayersChipsAssigned) {
						await Sys.Game.CashGame.Texas.Controllers.PlayerController.assignCashToPlayers(room, player.id, false);
						break;
					}
				}
			}

			const isplayerJoined = room.players.some(player => player.id === data.playerId && player.status !== 'Left');
			if (isplayerJoined) {
				console.log('Player Already joined.');
				return new Error('Player already joined.');
			}
			let seatAvailable = true;
			for (let player of room.players) {
				if (player.seatIndex == data.seatIndex && player.status != 'Left' && player.status != 'Ideal') {
					seatAvailable = false
					break;
				}
			}
			if (room.waitingPlayers.length > 0 && seatAvailable == true) {
				for (let player of room.waitingPlayers) {
					if (player.seatIndex == data.seatIndex && player.status != 'Left' && player.status != 'Ideal') {
						seatAvailable = false
						break;
					}
				}
			}

			console.log("----------seatAvailable profilePicId :", seatAvailable, parseFloat(player.profilePic))
			//check if player alredy in array
			let oldPlayer = null;
			let isOldPlayerRemoved = false;
			if (room.players.length > 0) {
				for (let loopplayer of room.players) {
					if (loopplayer.id == player.id && loopplayer.status == 'Left') {
						oldPlayer = loopplayer;
						if (room.players.length < 2) {
							oldPlayer.waitForBigBlindCheckbox = false;
							oldPlayer.waitForBigBlindCheckboxValue = false;
						}
						break;
					}
				}
			}

			if (room.waitingPlayers.length > 0 && oldPlayer == null) {
				for (let plr of room.waitingPlayers) {
					if (plr.id == player.id && plr.status == 'Left') {
						oldPlayer = plr;
						if (room.players.length < 2) {
							oldPlayer.waitForBigBlindCheckbox = false;
							oldPlayer.waitForBigBlindCheckboxValue = false;
							room.players.push(oldPlayer);
						}
						break;
					}
				}
			}

			if (oldPlayer == null) {
				if (room.oldPlayers.length > 0) {
					for (let i = 0; i < room.oldPlayers.length; i++) {
						if (room.oldPlayers[i].id == player.id && room.oldPlayers[i].status == 'Left') {
							oldPlayer = room.oldPlayers[i];
							if (room.players.length < 2) {
								oldPlayer.waitForBigBlindCheckbox = false;
								oldPlayer.waitForBigBlindCheckboxValue = false;
							}
							isOldPlayerRemoved = true;
							room.oldPlayers.splice(i, 1);
							break;
						}
					}
				}
			}

			// check if player is kicked
			if (oldPlayer && oldPlayer.isKicked == true && data.isWaitingPlayer != true) {
				// let oldPlayerKickedTime = moment(new Date(oldPlayer.kickedTime)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
				let oldPlayerKickedTimeDiff = moment.duration(moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).diff(moment(new Date(oldPlayer.kickedTime)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone))).asMinutes();
				// console.log("oldPlayerKickedTimeDiff", oldPlayerKickedTimeDiff, (Sys.Config.Texas.KickedTimeInMin))
				if (oldPlayerKickedTimeDiff < (Sys.Config.Texas.KickedTimeInMin)) {
					let remainedTime = (Sys.Config.Texas.KickedTimeInMin) - oldPlayerKickedTimeDiff;
					// console.log("Kicked player next request time", remainedTime);
					return {
						status: 'fail',
						result: null,
						message: "Time for next request: " + remainedTime.toFixed(2),
						statusCode: 401
					};
				} else {
					console.log("Kicked player next request time else");
				}
			}
			if (seatAvailable) {
				let updatedPlayerChips = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(data.playerId);

				let chips = parseFloat(updatedPlayerChips.chips) - parseFloat(data.chips); // Shiv!@#
				chips = +parseFloat(chips).toFixed(4);
				// console.log("join player transactionData: ", transactionData);
				let date = new Date()
				let timestamp1 = date.getTime();
				let sessionId = player.uniqId + "-" + room.tableNumber + "-" + timestamp1;
				if (oldPlayer) {
					let response = await Sys.Helper.Poker.Transaction({ from: data.playerId, chips: parseFloat(data.chips), fromRole: 'player', action: "deduct", toRole: 'table' });
					if (response.status != "success") {
						return new Error(response.message);
					}

					let clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult({ club_id: data.roomId })
					if (clubResultGetData) {
						let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex((e => JSON.stringify(e.table_id) == JSON.stringify(data.roomId)))
						if (clubResultGetData.clubHandsDetails[tableDetailsIndex]) {
							let players = clubResultGetData.clubHandsDetails[tableDetailsIndex].players;
							if (players) {
								for (let p = 0; p < players.length; p++) {
									if (oldPlayer.id == players[p].playerId) {
										playerLastChips = parseFloat(players[p].lastChips).toFixed(2);
										break;
									}
								}
							}
						}
					}
					// console.log("Old Player Found", oldPlayer)
					oldPlayer.chips = parseFloat(data.chips);
					oldPlayer.socketId = data.socketId;
					oldPlayer.seatIndex = data.seatIndex;
					oldPlayer.autoBuyin = data.autoBuyin;
					oldPlayer.avatar = parseFloat(player.profilePic);
					oldPlayer.profilePicUrl = player.profilePicUrl;
					oldPlayer.status = 'Waiting';
					oldPlayer.sitOutNextHand = false;
					oldPlayer.sitOutNextBigBlind = false;
					oldPlayer.folded = false;
					oldPlayer.allIn = false;
					oldPlayer.talked = false;
					oldPlayer.defaultActionCount = 0;
					oldPlayer.isBot = data.isBot || false;
					oldPlayer.idealTime = null;
					oldPlayer.subscribeTime = new Date();
					oldPlayer.isAllinPlayersChipsAssigned = false;
					oldPlayer.isFold = false;
					oldPlayer.isCheck = false;
					oldPlayer.isCall = false;
					oldPlayer.longitude = player.longitude;
					oldPlayer.latitude = player.latitude;
					oldPlayer.playerName = player.username;
					oldPlayer.sessionId = sessionId;
					oldPlayer.uniqId = player.uniqId;
					oldPlayer.isAlreadyActed = false;
					oldPlayer.isSuperPlayer = player.isSuperPlayer;
					oldPlayer.absoluteTime = null;
					oldPlayer.extraTimer = parseFloat(Sys.Config.Texas.extraTimer);
					oldPlayer.isExtraTimeActive = false;
					oldPlayer.isCasinoPlayer = player.isCasinoPlayer || false;
					oldPlayer.casinoId = player.casinoId || '';
					oldPlayer.characterData = player.characterData;

					if (isOldPlayerRemoved) {
						if (room.players.length > 0) {
							const index = room.players.findIndex((e) => e.id === oldPlayer.id);
							const indexW = room.waitingPlayers.findIndex((e) => e.id === oldPlayer.id);
							if (index === -1 && indexW === -1) {
								let player = new Sys.Game.CashGame.Texas.Entities.Player(
									oldPlayer.id,
									oldPlayer.socketId,
									oldPlayer.seatIndex,
									oldPlayer.playerName,
									oldPlayer.avatar,
									oldPlayer.profilePicUrl,
									oldPlayer.fb_avatar,
									"Waiting",
									parseFloat(oldPlayer.chips),
									0,
									parseFloat(oldPlayer.chips),
									false,
									false,
									false,
									[],
									oldPlayer.autoBuyin,
									0,
									oldPlayer.isBot,
									false,
									false,
									false,
									false,
									null,
									null,
									new Date(),
									false,
									false,
									false,
									0,
									false,
									false,
									false,
									false,
									oldPlayer.longitude,
									oldPlayer.latitude,
									0,
									oldPlayer.waitForBigBlindCheckbox,
									oldPlayer.waitForBigBlindCheckboxValue,
									false,
									oldPlayer.uniqId,
									oldPlayer.sessionId,
									oldPlayer.isAlreadyActed,
									false,
									oldPlayer.isSuperPlayer,
									oldPlayer.extraTimer,
									false,
									oldPlayer.isCasinoPlayer,
									oldPlayer.casinoId,
									oldPlayer.characterData,
									false,
									oldPlayer.idealTime,
								);
								// console.log("OLD PLAYER IS HERE1", player)								
								if (room.players.length > 1 && player.isBot == false && room.game != null && (room.game.status == 'Running' || room.game.status == 'Finished')) {
									player.waitForBigBlindCheckbox = true;
									player.waitForBigBlindCheckboxValue = true;
									console.log("ROOM WAIT PLAYER 1")
									room.waitingPlayers.push(player);
								} else {
									console.log("ROOM  PLAYER 1")
									room.players.push(player);
								}
							}
						} else {
							console.log("old player not found so push it to array else condition")
							let player = new Sys.Game.CashGame.Texas.Entities.Player(
								oldPlayer.id,
								oldPlayer.socketId,
								oldPlayer.seatIndex,
								oldPlayer.playerName,
								oldPlayer.avatar,
								oldPlayer.profilePicUrl,
								oldPlayer.fb_avatar,
								"Waiting",
								parseFloat(oldPlayer.chips),
								0,
								parseFloat(oldPlayer.chips),
								false,
								false,
								false,
								[],
								oldPlayer.autoBuyin,
								0,
								oldPlayer.isBot,
								false,
								false,
								false,
								false,
								null,
								null,
								new Date(),
								false,
								false,
								false,
								0,
								false,
								false,
								false,
								false,
								oldPlayer.longitude,
								oldPlayer.latitude,
								0,
								oldPlayer.waitForBigBlindCheckbox,
								oldPlayer.waitForBigBlindCheckboxValue,
								false,
								oldPlayer.uniqId,
								oldPlayer.sessionId,
								oldPlayer.isAlreadyActed,
								false,
								oldPlayer.isSuperPlayer,
								oldPlayer.extraTimer,
								false,
								oldPlayer.isCasinoPlayer,
								oldPlayer.casinoId,
								oldPlayer.characterData,
								false,
								oldPlayer.idealTime,
							);
							console.log("OLD PLAYER IS HERE2", player)
							room.players.push(player);
						}
					} else {
						if (room.players.length > 0) {
							const index = room.players.findIndex((e) => e.id === oldPlayer.id);
							const indexW = room.waitingPlayers.findIndex((e) => e.id === oldPlayer.id);
							if (index === -1 && indexW === -1) {
								console.log("old player not found so push it to array else");
								let player = new Sys.Game.CashGame.Texas.Entities.Player(
									oldPlayer.id,
									oldPlayer.socketId,
									oldPlayer.seatIndex,
									oldPlayer.playerName,
									oldPlayer.avatar,
									oldPlayer.profilePicUrl,
									oldPlayer.fb_avatar,
									"Waiting",
									parseFloat(oldPlayer.chips),
									0,
									parseFloat(oldPlayer.chips),
									false,
									false,
									false,
									[],
									oldPlayer.autoBuyin,
									0,
									oldPlayer.isBot,
									false,
									false,
									false,
									false,
									false,
									null,
									null,
									new Date(),
									false,
									false,
									false,
									0,
									false,
									false,
									false,
									false,
									oldPlayer.longitude,
									oldPlayer.latitude,
									0,
									oldPlayer.waitForBigBlindCheckbox,
									oldPlayer.waitForBigBlindCheckboxValue,
									false,
									oldPlayer.uniqId,
									oldPlayer.sessionId,
									false,
									false,
									oldPlayer.isSuperPlayer,
									oldPlayer.extraTimer,
									false,
									oldPlayer.isCasinoPlayer,
									oldPlayer.casinoId,
									oldPlayer.characterData,
									false,
									oldPlayer.absoluteTime,
								);
								if (room.players.length > 1 && player.isBot == false && room.game != null && (room.game.status == 'Running' || room.game.status == 'Finished')) {
									player.waitForBigBlindCheckbox = true;
									player.waitForBigBlindCheckboxValue = true;
									console.log("ROOM WAIT PLAYER 2")
									room.waitingPlayers.push(player);
								} else {
									console.log("ROOM  PLAYER 2")
									room.players.push(player);
								}
							}
						}
					}
					let traNumber = + new Date()
					let sessionData = {
						sessionId: sessionId,
						uniqId: oldPlayer.uniqId,
						username: oldPlayer.playerName,
						chips: oldPlayer.chips,
						previousBalance: parseFloat(chips + data.chips),
						afterBalance: chips,
						type: "addChips",
						transactionNumber: 'DE-' + traNumber,
						category: "debit",
						user_id: oldPlayer.id,
						remark: "join game"
					}
					await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(sessionData)
				} else {
					console.log("Added Player data.chips: ", data.chips, player.username);

					response = await Sys.Helper.Poker.Transaction({ from: data.playerId, chips: parseFloat(data.chips), fromRole: 'player', action: "deduct", toRole: 'table' });


					if (response.status == "success") {

						let totalPlayingPlayers = room.players.filter(player => player.status === 'Playing' && !player.folded).length;
						console.log("totalPlayingPlayers", totalPlayingPlayers);
						console.log("player.isBot", player.isBot);
						console.log("room.game", room.game);
						if (totalPlayingPlayers > 1 && player.isBot == false && room.game != null && (room.game.status == 'Running' || room.game.status == 'Finished')) {
							waitForBigBlindCheckbox = true;
							waitForBigBlindCheckboxValue = true;
							await room.waitingAddPlayer(
								player.id,
								data.socketId,
								player.username,
								parseFloat(player.profilePic),
								player.profilePicUrl,
								0,
								parseFloat(data.chips),
								data.seatIndex,
								data.autoBuyin,
								player.isBot,
								new Date(),
								player.longitude,
								player.latitude,
								waitForBigBlindCheckbox,
								waitForBigBlindCheckboxValue,
								player.uniqId,
								sessionId,
								player.isSuperPlayer,
								parseFloat(Sys.Config.Texas.extraTimer),
								false,
								player.isCasinoPlayer,
								player.casinoId || '',
								player.characterData,
								false,
								player.absoluteTime,
							);
						} else {
							console.log("player.isBot", player.isBot);
							await room.AddPlayer(
								player.id,
								data.socketId,
								player.username,
								parseFloat(player.profilePic),
								player.profilePicUrl,
								0,
								parseFloat(data.chips),
								data.seatIndex,
								data.autoBuyin,
								player.isBot,
								new Date(),
								player.longitude,
								player.latitude,
								waitForBigBlindCheckbox,
								waitForBigBlindCheckboxValue,
								player.uniqId,
								sessionId,
								player.isSuperPlayer,
								parseFloat(Sys.Config.Texas.extraTimer),
								false,
								player.isCasinoPlayer,
								player.casinoId || '',
								player.characterData,
								false,
								player.absoluteTime,
							);
						}
					} else {
						return new Error(response.message);
					}

					let traNumber = + new Date()
					let sessionData = {
						sessionId: sessionId,
						uniqId: player.uniqId,
						username: player.username,
						user_id: player.id,
						chips: data.chips,
						previousBalance: parseFloat(chips + data.chips),
						afterBalance: chips,
						remark: "join game add Chips",
						transactionNumber: 'DE-' + traNumber,
						type: "addChips",
						category: "debit"
					}
					await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(sessionData)
				}

				let transactionData = {
					user_id: player.id,
					username: player.username,
					tableId: room.id,
					tableName: room.name,
					chips: data.chips,
					previousBalance: parseFloat(chips + data.chips),
					afterBalance: chips,
					category: 'debit',
					type: 'entry',
					remark: 'Joined',
					isTournament: 'No',
					isGamePot: 'no'
				}

				await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionData);

				let currency
				if (room.players) {
					let index = room.players.findIndex((e) => e.id === player.id)
					if (room.game) {
						currency = room.game.bets[index] ? parseFloat(data.chips) + parseFloat(room.game.bets[index]) : parseFloat(data.chips)
					}
				}
				let playerData = {}
				playerData = {
					id: player.id,
					playerName: player.username,
					uniqId: player.uniqId,
					sessionId: sessionId,
					chips: currency ? parseFloat(currency) : data.chips,
					status: "Waiting"
				}
				room.allPlayerCurrency.push(playerData)
				if (room) {
					let clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult({ club_id: room.id });
					console.log("clubResultGetData", room.id);
					let clubDataTable = {
						tableName: room.name,
						table_id: room.id,
						smallBlind: room.smallBlind,
						bigBlind: room.bigBlind,
						players: []
					};
					if (clubResultGetData == null) {
						let clubData = await Sys.Game.Common.Services.RoomServices.get(room.id);
						if (clubData) {
							clubResultGetData = await Sys.Game.Common.Services.clubService.insertClubResultData({
								name: clubData.name,
								clubHandsDetails: clubDataTable,
								club_id: clubData.id
							});
						}
					}
					let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex((e => e.table_id == room.id));
					if (tableDetailsIndex < 0) {
						let clubDataTable = {
							tableName: room.name,
							table_id: room.id,
							smallBlind: room.smallBlind,
							bigBlind: room.bigBlind,
							players: []
						};
						clubResultGetData.clubHandsDetails.push(clubDataTable);
						tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex((e => e.table_id == room.id));
					}
					console.log("tableDetailsIndex", player?.id, tableDetailsIndex, oldPlayer?.id);

					let playerDetailsIndex;
					if (oldPlayer) {
						playerDetailsIndex = clubResultGetData.clubHandsDetails[tableDetailsIndex].players.findIndex(e => e.playerId === oldPlayer.id);
					} else {
						playerDetailsIndex = clubResultGetData.clubHandsDetails[tableDetailsIndex].players.findIndex(e => e.playerId === player.id);
					}
					// console.log("oldPlayer============", oldPlayer?.id,playerDetailsIndex);					
					console.log("clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]", clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]);

					if (!clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]) {
						let playerDetails = {
							playerId: oldPlayer ? oldPlayer.id : player.id,
							name: oldPlayer ? oldPlayer.playerName : player.username,
							buyin: data.chips,
							hand: 0,
							profit: 0,
							lastChips: oldPlayer ? oldPlayer.chips : data.chips,
						};
						clubResultGetData.clubHandsDetails[tableDetailsIndex].players.push(playerDetails);
					} else {
						clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].buyin = parseFloat(clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].buyin) + parseFloat(data.chips);
					}
					await Sys.Game.Common.Services.clubService.updateClubDataResult({ club_id: room.id }, { clubHandsDetails: clubResultGetData['clubHandsDetails'] });
				}
				room = await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
				console.log("After player join room", JSON.stringify(room, null, 2));

				if (room.players.length > 0) {

					room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastPlayerInfo(room);
					if (room.queue == true) {
						room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(room);
					}
					// Game Start
					let totalPlayers = room.players.reduce((count, player) => {
						return (player.status !== 'Left' && player.status !== 'Ideal') ? count + 1 : count;
					}, 0);
					console.log('Status totalPlayers room.timerStart :: ', room.status, totalPlayers, room.timerStart)
					if (room.status != 'Running' && totalPlayers >= room.minPlayers) {
						if (room.game == null && room.timerStart == false) {
							room.timerStart = true; // When 12 Second Countdown Start.
							room = await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);

							Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnGameStartWait', { roomId: room.id })
							Sys.Timers[room.id] = setTimeout(function () {
								try {
									room.timerStart = false; // Reset Timer Variable
									clearTimeout(Sys.Timers[room.id]); // Clear Room Timer
									clearInterval(Sys.Timers[room.id]);
									console.log("Game Starting....");

									totalPlayers = 0;
									let realPlayer = false
									for (let player of room.players) {
										if (!player.isBot) {
											realPlayer = true
										}
										if (player.status != 'Left' && player.status != 'Ideal') {
											totalPlayers++;
										}
									}
									realPlayer ? Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom(room.id) : ''

									console.log('<===============================>');
									console.log('<=> Game Starting [] New and Status <=>', totalPlayers, room.status);
									console.log('<===============================>');
									if (totalPlayers >= room.minPlayers && room.status != 'Running') {
										console.log("room started from Join room")
										room.timerStart = true;
										room.StartGame();
									} else {
										console.log('<=> Some Player Leave So not Start Game. <=>', totalPlayers);
									}
								} catch (error) {
									console.error("Error Join Room SetTimeOut", error);
								}
							}, Sys.Config.Texas.waitBeforeGameStart)
						}
					}
					const message = [{
						playerName: "System",
						message: `${playerData.playerName} joined table.`
					}]

					Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashTexas, room.id);
					Sys.Helper.Poker.tableUpdate(room, playerData);
					return room;
				}

			} else {
				console.log('Seat is not available.');
				return new Error('Seat is not available');
			}
		} catch (error) {
			console.log('Error in JoinRoom : ' + error);
			return new Error('Error in JoinRoom Process', error);
		}
	},

	leftRoom: async function (data) {
		try {
			console.log("LeftRoom Data", data);
			if (!data.roomId) {
				return { status: 'fail', result: null, message: "Room Not Found", statusCode: 401 };
			}
			let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(data.roomId);
			if (!room) {
				return { status: 'success', result: null, message: "Room has been deleted" };
			}
			let absoluteTimeCheck = false;
			for (let player of room.players) {
				if (player.absoluteTime != null) {
					absoluteTimeCheck = true;
					let playerTimeout = player.absoluteTime;
					let removeAt = moment(playerTimeout).add('15', 'minutes')
					if (removeAt < moment()) {
						absoluteTimeCheck = false;
						return { status: 'success', result: null, message: "AbsoluteTime Running", absoluteTimeCheck: absoluteTimeCheck };
					}
				}
			}
			let waitingPlayerLeft = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoomForWaitingPlayers(data);

			if (waitingPlayerLeft.status == 'success') {
				return waitingPlayerLeft;
			}

			// chek seat in players array
			let player = null;
			let isAllinPlayerWhenLefted = false;
			let leftedPlayerIndexId;
			let isWaiting = false;
			if (room && room.players && room.players.length > 0) {
				for (let i = 0; i < room.players.length; i++) {
					if (room.players[i].id == data.playerId && room.players[i].allIn == true) {
						room.players[i].isAllInLefted = true;
						room.players[i].idealTime = null;
						room.players[i].oldPlayerLeftTime = new Date();
						isAllinPlayerWhenLefted = true;

						room.players[i].sitOutNextHand = false;
						room.players[i].sitOutNextBigBlind = false;
						room.players[i].defaultActionCount = 0;

						player = room.players[i];
						leftedPlayerIndexId = room.players[i].id;
					}

					if (room.players[i].id == data.playerId && room.players[i].status != 'Left' && room.players[i].allIn == false) {
						room.players[i].idealTime = null;
						room.players[i].oldPlayerLeftTime = new Date();
						if (room.players[i].allIn == true) {
							isAllinPlayerWhenLefted = true;
						}
						leftedPlayerIndexId = room.players[i].id;

						room.players[i].sitOutNextHand = false;
						room.players[i].sitOutNextBigBlind = false;
						room.players[i].defaultActionCount = 0;
						room.players[i].considerLeftedPlayer = true;

						if (room.players[i].status == "Waiting") {
							isWaiting = true;
						}

						player = room.players[i];
						break;
					}
				}
			}
			if (player) {
				console.log("room status in Leftroom", room.status);
				if ((room.game && room.game.status == 'Running') || (room.status == 'TempRunningForLeftedPlayer')) {
					let totalPlayingPlayers = 0;
					for (i = 0; i < room.players.length; i++) {
						if (room.players[i].status == 'Playing' && room.players[i].folded == false && room.players[i].id != player.id) {
							totalPlayingPlayers++;
						}
					}
					if (player.folded === false && player.status == 'Playing') {
						if (totalPlayingPlayers <= 1) {
							console.log("player left less than 1 player");
							clearTimeout(Sys.Timers[room.id]);
							clearTimeout(Sys.Timers[`bot_${room.id}`]);
							room.removePlayer(player.id);
						} else {
							if (player.isAllInLefted == false) {
								console.log("player left gretaer than 1 player");
								room.removePlayer(player.id);
							}

						}
					}

				} else {
					console.log("player left game stuck issue", room.status);
					if (room.status == 'Running') {
						if (player.folded === false && player.status == 'Playing') {
							console.log("player left game stuck issue, remove player");
							//room.removePlayer(player.id);
							for (let i = 0; i < room.players.length; i++) {
								if (room.players[i].id == data.playerId) {
									room.players[i].status = "Left";
									room.players[i].folded = true;
									room.players[i].talked = true;
									break;
								}
							}
						}
					}
				}

				if (player.status != 'Left' && player.allIn == false) {
					for (i = 0; i < room.players.length; i++) {
						if (room.players[i].id == leftedPlayerIndexId && room.players[i].isAllInLefted != true) {
							room.players[i].status = "Left";
							break;
						}
					}
				}

				await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
				console.log("Player Left ", player.id);
				if (player.isAllInLefted == false) {
					Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('PlayerLeft', { 'playerId': player.id, roomId: room.id });
				}
				console.log("----leftedPlayerIndexId-----out", leftedPlayerIndexId);
				if (room.queue == true) {
					room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(room);
					if (room.waitingList.length > 0) {
						Sys.Game.CashGame.Texas.Controllers.RoomProcess.waitingListBroadcast(room);
					}
				}
				let dataPlayer = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(player.id);
				if (dataPlayer && ((isAllinPlayerWhenLefted == false && (isWaiting == true || room.status != "Running") || dataPlayer.isBot))) {
					console.log("assign cash to waiting players from room.players", player.id);
					Sys.Helper.Poker.tableUpdate(room, player);

					await Sys.Game.CashGame.Texas.Controllers.PlayerController.assignCashToPlayers(room, player.id, false);
					for (t = 0; t < room.players.length; t++) {
						if (room.players[t].id == player.id && (room.players[t].isAllinPlayersChipsAssigned == false || dataPlayer.isBot)) {
							room.players[t].isAllinPlayersChipsAssigned = true;
							room.players[t].extraChips = 0;
							await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
							if (room) {
								let startSessionData = await Sys.Game.CashGame.Texas.Services.ChipsServices.getDatalog({ sessionId: player.sessionId, category: "debit" })
								let SessionCount = await Sys.Game.CashGame.Texas.Services.ChipsServices.countData({ sessionId: player.sessionId, type: { '$in': ['winner', 'lose'] } })


								let profit = parseFloat(player.chips) - parseFloat(startSessionData.chips)
								let lastChips = parseFloat(player.chips)
								let clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult({ club_id: room.id })
								let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex((e => e.table_id == room.id))
								let playerDetailsIndex = clubResultGetData.clubHandsDetails[tableDetailsIndex].players.findIndex(e => e.playerId === player.id)
								clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit = parseFloat(clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit) + parseFloat(profit)
								clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].lastChips = parseFloat(lastChips)
								clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]['hand'] = clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]['hand'] + SessionCount
								await Sys.Game.Common.Services.clubService.updateClubDataResult({ club_id: room.id }, { clubHandsDetails: clubResultGetData['clubHandsDetails'] })
							}

							let logGameId = "";
							let logGameNum = "";
							if (room.game != null) {
								logGameId = room.game.id;
								logGameNum = room.game.gameNumber;
							}

							let transactionDataLeft = {
								user_id: dataPlayer.id,
								username: dataPlayer.username,
								gameId: logGameId,
								gameNumber: logGameNum,
								tableId: room.id,
								tableName: room.name,
								chips: (parseFloat(player.chips) + parseFloat(player.extraChips)),
								previousBalance: parseFloat(dataPlayer.chips),
								afterBalance: parseFloat(dataPlayer.chips) + (parseFloat(player.chips) + parseFloat(player.extraChips)),
								category: 'credit',
								type: 'entry',
								remark: 'Left',
								isTournament: 'No',
								isGamePot: 'no'
							}
							await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionDataLeft);
							break;
						}
					}

					const message = [{
						playerName: "System",
						message: `${dataPlayer.username} left table.`
					}]

					Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashTexas, room.id);
					return { status: 'success', result: room.id, message: "Room Left Sccess", player: player, statusCode: 200 };

				} else {
					const message = [{
						playerName: "System",
						message: `${dataPlayer.username} left table.`
					}]

					Sys.Helper.Poker.tableUpdate(room, player);
					Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashTexas, room.id);
					return { status: 'success', result: room.id, message: "Room Left Sccess", player: player, statusCode: 401 };
				}

			} else {
				console.log(" No Player Found -----#### ");
				return { status: 'fail', result: null, message: "Player not found", statusCode: 401 };
			}
		} catch (error) {
			console.log("Error left room:", error);
			return new Error("Error in Left Room");
		}
	},

	newRoundStarted: async function (room) {
		try {
			if (!room) {
				return {
					status: 'fail',
					result: null,
					message: "Room not found",
					statusCode: 401
				};
			}
			if (room.otherData.isCardDistributed == true) {
				console.log("stop executing newRoundStarted", room.game.gameNumber);
				return false;
			}
			console.log("New round Started", room.players.length, room.game.gameNumber);
			await Sys.Game.CashGame.Texas.Services.RoomServices.update(room)
			//console.log("ROOM PLAYERS OF BIG BLIND LIST",room.players)
			let bigBlindPlayerList = [];
			for (let i = 0; i < room.players.length; i++) {
				if (room.players[i].waitForBigBlindCheckbox == true && room.players[i].waitForBigBlindCheckboxValue == false) {
					bigBlindPlayerList.push({
						playerId: room.players[i].id,
						chips: parseFloat(room.game.bets[i]),
						playerChips: room.players[i].chips
					});
				}
				if (room.players[i].status != 'Left' && room.players[i].status != 'Ideal') {
					room.players[i].waitForBigBlindCheckbox = false;
					room.players[i].waitForBigBlindCheckboxValue = false;
				}
			}

			if (room.players.length > 1) {
				room.oldDealerIndex = room.players[room.dealerIndex].seatIndex;
				room.oldSmallBlindIndex = room.players[room.smallBlindIndex].seatIndex;
				room.oldBigBlindIndex = room.players[room.bigBlindIndex].seatIndex;
			} else {
				room.oldDealerIndex = null;
				room.oldSmallBlindIndex = null;
				room.oldBigBlindIndex = null;
			}

			await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);

			// Send Game Boot Data.

			let bootGameData = {
				smallBlindPlayerId: room.getSmallBliendPlayer().id,
				smallBlindChips: parseFloat(room.game.bets[room.smallBlindIndex]),
				smallBlindPlayerChips: parseFloat(room.getSmallBliendPlayer().chips),
				bigBlindPlayerId: room.getBigBliendPlayer().id,
				bigBlindChips: parseFloat(room.game.bets[room.bigBlindIndex]),
				bigBlindPlayerChips: parseFloat(room.getBigBliendPlayer().chips),
				straddlePlayerId: (room.straddleIndex != null && room.straddleEventTriggered) ? room.getStraddlePlayer().id : "",
				straddleChips: (room.straddleIndex != null && room.straddleEventTriggered) ? room.game.bets.length > room.straddleIndex ? parseFloat(room.game.bets[room.straddleIndex]) : 0 : 0,
				//straddleChips: (room.straddleIndex != null && room.straddleEventTriggered) ? parseFloat(room.game.bets[room.straddleIndex]) : 0,
				straddlePlayerChips: (room.straddleIndex != null && room.straddleEventTriggered) ? parseFloat(room.getStraddlePlayer().chips) : 0,
				dealerPlayerId: room.getDealer().id,
				roomId: room.id,
				totalTablePotAmount: + parseFloat(room.game.bets.reduce((partial_sum, a) => partial_sum + a) + room.game.pot).toFixed(4),
				bigBlindPlayerList: bigBlindPlayerList
			}
			Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnGameBoot', bootGameData);

			// Update Player Statistics
			let playingPlayerCount = 0;
			for (let i = 0; i < room.players.length; i += 1) {
				if (room.players[i].status == "Playing") {
					playingPlayerCount++;
					let player = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(room.players[i].id);
					// console.log("CheckingPlayer",player);
					if (!player.statistics) {
						player.statistics = {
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
							}
						}
					}
					player.statistics.cashgame.noOfPlayedGames++;
					player.statistics.cashgame.totalLoseGame = parseInt(player.statistics.cashgame.noOfPlayedGames) - parseInt(player.statistics.cashgame.totalWonGame);
					Sys.Game.CashGame.Texas.Services.PlayerServices.update(player.id, { statistics: player.statistics });
				}
			}



			Sys.Timers[room.id] = setTimeout(async function (room) {
				try {
					if (room.otherData.isCardDistributed == true) {
						console.log("stop executing newRoundStarted 2", room.game.gameNumber);
						return false;
					}
					let playersCards = [];
					let allPlayersCards = [];
					for (let i = 0; i < room.players.length; i++) {
						console.log("Status  :-", room.players[i].playerName, room.players[i].status, room.game.gameNumber);
						if (room.players[i].status == 'Playing') {
							playersCards.push({
								playerId: room.players[i].id,
								cards: ['BC', 'BC']
							});
							allPlayersCards.push({
								playerId: room.players[i].id,
								cards: room.players[i].cards,
							});
						}
					}
					Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnPlayersCardsDistribution', { playersCards: playersCards, roomId: room.id })
					let flipAnimation = true;
					Sys.Timers[room.id] = setTimeout(async function (room) {
						try {
							const messages = [];
							for (let i = 0; i < room.players.length; i++) {
								if (room.players[i].status == 'Playing') {
									console.log("playing player Name card distribute 2: ", room.players[i].id, room.players[i].cards)
									messages.push({
										playerName: "System",
										playerId: room.players[i].id,
										data: room.players[i].cards,
										message: "Your cards",
										isUserSpecific: true
									})
									if (room.players[i].isSuperPlayer) {
										Sys.Io.of(Sys.Config.Namespace.CashTexas)
											.to([room.players[i].socketId])
											.emit('superPlayerData', {
												playersCards: allPlayersCards,
												roomId: room.id,
												tableCards: room.game.advanceBoard
											});
									} else {
										Sys.Io.of(Sys.Config.Namespace.CashTexas).to([room.players[i].socketId]).emit('OnPlayerCards', {
											playerId: room.players[i].id,
											cards: room.players[i].cards,
											roomId: room.id,
											flipAnimation: flipAnimation
										});
									}
								}
							}
							Sys.Helper.Poker.sendChatMessage(messages, Sys.Config.Namespace.CashTexas, room.id);

							const playingPlayers = room.players.filter(p => p.status == 'Playing' && p.folded == false && !p.isBot);
							if (playingPlayers.length > 0) {
								Promise.all(playingPlayers.map(async player => {
									return Sys.Helper.Poker.getHandRanking(player.cards, room.game.board, room.id);
								})).then((result) => {
									try {
										result.forEach(async (hand, index) => {
											Sys.Io.of(Sys.Config.Namespace.CashTexas).to([playingPlayers[index].socketId]).emit('PokerPlayerHandRanking', hand);
										})
									} catch (error) {
										console.error(`Error while sending hand rank of broadcast: ${error}`);
									}
								}).catch((error) => {
									console.error(`Error while getting hand rank of player: ${error}`);
								})
							}

							let timer = parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]);
							const buttonAction = room.getCurrentTurnButtonAction();
							let totalPlayingPlayers = 0;
							for (i = 0; i < room.players.length; i++) {
								if (room.players[i].status == 'Playing' && room.players[i].folded == false) {
									totalPlayingPlayers++;
								}
							}
							console.log("Player Timer Send 1 buttonAction: ", buttonAction);
							const currentPlayer = room.players[room.currentPlayer];
							if (totalPlayingPlayers > 1) {
								let extraTimeAssigned = false;
								let extraTime = 0;
								clearInterval(Sys.Timers[room.id]);

								Sys.Timers[room.id] = setInterval(async function (room) {
									try {
										if (room.otherData.leaveRoom != true) {
											room.otherData.leaveRoom = true
										}

										if (timer == parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]) && room.otherData.isCardDistributed == true && !currentPlayer.isExtraTimeActive) {
											clearInterval(Sys.Timers[room.id]);
											return;
										}
										room.otherData.isCardDistributed = true;
										console.log("Player Timer Send 1 : ", timer, room.game.gameNumber);
										timer--;
										if (currentPlayer.isExtraTimeActive && timer <= currentPlayer.extraTimer && timer > 0 && extraTimeAssigned) {
											currentPlayer.extraTimer--;
										}
										if (timer < 0) {
											if (currentPlayer.isExtraTimeActive && !extraTimeAssigned) {
												timer = currentPlayer.extraTimer - 1;
												currentPlayer.extraTimer--;
												extraTime = currentPlayer.extraTimer;
												extraTimeAssigned = true;
												Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnTurnTimer', {
													playerId: currentPlayer.id,
													timer: timer,
													maxTimer: extraTimeAssigned ? extraTime : parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
													buttonAction: buttonAction,
													roomId: room.id,
													extraTimer: currentPlayer.extraTimer,
													extraTimeAssigned,
													isExtraTimeActive: currentPlayer.isExtraTimeActive,
												});
											} else {
												clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
												clearInterval(Sys.Timers[room.id]);
												if (currentPlayer.isExtraTimeActive) {
													currentPlayer.extraTimer = 0;
													currentPlayer.isExtraTimeActive = false;
												}
												currentPlayer.isAlreadyActed = true;
												// console.log("room players in newRoundStarted", room.players);
												Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerDefaultAction(room.id);
											}

										} else {
											Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnTurnTimer', {
												playerId: currentPlayer.id,
												timer: timer,
												maxTimer: extraTimeAssigned ? extraTime : parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
												buttonAction: buttonAction,
												roomId: room.id,
												extraTimer: currentPlayer.extraTimer,
												extraTimeAssigned,
												isExtraTimeActive: currentPlayer.isExtraTimeActive,
											});
										}
									} catch (error) {
										clearTimeout(Sys.Timers[room.id]);
										clearInterval(Sys.Timers[room.id]);
										console.error("Error newRoundStarted Thirds RoomPrcess :", error);
									}
								}, 1000, room);

								if (currentPlayer.isBot) {
									console.log("Player is Bot");
									clearTimeout(Sys.Timers[`bot_${room.id}`])
									Sys.Timers[`bot_${room.id}`] = setTimeout(async function (room) {
										try {
											clearInterval(Sys.Timers[room.id]);
											clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
											clearTimeout(Sys.Timers[`bot_${room.id}`]);
											console.log("Bot isAlreadyActed", currentPlayer.isAlreadyActed);
											currentPlayer.isAlreadyActed = true;
											Sys.Game.CashGame.Texas.Controllers.RoomProcess.BotPlayerAction(room.id);
										} catch (e) {
											clearTimeout(Sys.Timers[room.id]);
											clearInterval(Sys.Timers[room.id]);
											clearTimeout(Sys.Timers[`bot_${room.id}`]);
											console.error("Catched error in texas newRoundStarted function bot timer :", e);
										}
									}, await getRandomIntInclusive(1000, 6000) + Sys.Config.Texas.botActionDelay, room);
								}
							}
						} catch (error) {
							clearTimeout(Sys.Timers[room.id]);
							clearInterval(Sys.Timers[room.id]);
							console.error("Error newRoundStarted Second RoomPrcess :", error);
						}
					}, (250), room);
				} catch (error) {
					clearTimeout(Sys.Timers[room.id]);
					clearInterval(Sys.Timers[room.id]);
					console.error("Error newRoundStarted First SetTimeOut : ", error);
				}
			}, (1000 * (playingPlayerCount * parseFloat(Sys.Config.Texas.waitBeforeCardDistribut))), room);
			return true
		} catch (e) {
			if (room) {
				clearTimeout(Sys.Timers[room.id]);
				clearInterval(Sys.Timers[room.id]);
			}
			console.error("Error newRoundStarted RoomPrcess :", e);
			return {
				status: 'fail',
				result: null,
				message: e,
				statusCode: 401
			};
		}
	},

	newGameStarted: async function (room) {
		try {
			Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('GameStarted', {
				message: 'starting first round',
				gameId: room.game.id,
				gameNumber: `${room.name} ${room.tableNumber} ${room.game.gameNumber}`,
				roomId: room.id
			});
		} catch (e) {
			console.log("Error: newGameStarted roomProcess", e);
		}
	},

	playerUpdateAutoBuyIn: async function (data) {
		try {

			let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(data.roomId);
			if (!room) {
				return {
					status: 'fail',
					result: null,
					message: "Player not found",
					statusCode: 401
				};
			}
			var currentPlayer = room.getPlayerById(data.playerId)
			if (!currentPlayer) {
				return {
					status: 'fail',
					result: null,
					message: "Player not in table",
					statusCode: 401
				};
			}
			currentPlayer.autoBuyin = data.autoBuyin
			room = await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
			return {};
		} catch (e) {
			console.log("Error playerUpdateAutoBuyIn RoomProcess", e);
			return {
				status: 'fail',
				result: null,
				message: e.message ? e.message : e,
				statusCode: 401
			};
		}
	},

	playerAction: async function (data) {
		try {
			const room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(data.roomId);
			if (!room) {
				return {
					status: 'fail',
					result: null,
					message: "Room not found",
					statusCode: 401
				};
			}
			const currentPlayer = room.getCurrentPlayer();
			if ((currentPlayer?.id != data.playerId) || currentPlayer?.isAlreadyActed || (room.game.roundName == 'Showdown')) {
				console.log("Its not your turn or your turn expired");
				return {
					status: "fail",
					result: null,
					message: "Its not your turn or your turn expired",
					statusCode: 403,
				};
			}
			if (room.game.status == 'Running' && room.game.roundName != 'Showdown') {
				clearTimeout(Sys.Timers[room.id]);
				clearInterval(Sys.Timers[room.id]);
				currentPlayer.defaultActionCount = 0;
				currentPlayer.idealTime = null;
				currentPlayer.isAlreadyActed = true;
				currentPlayer.isExtraTimeActive = false;
				currentPlayer.extraTimer = currentPlayer.extraTimer < 0 ? 0 : currentPlayer.extraTimer;
				// console.log("room players in playerAction texas", room.players);
				switch (data.action) {
					case Sys.Config.Texas.Check:
						if (room.check(data.playerId, data.hasRaised)) {
							return currentPlayer.turnBet;
						} else {
							return console.log('This is not your turn');
						}
						break
					case Sys.Config.Texas.Fold:
						if (room.fold(data.playerId, data.hasRaised)) {
							return currentPlayer.turnBet;
						} else {
							return console.log('This is not your turn');
						}
						break
					case Sys.Config.Texas.Call:
						if (room.call(data.playerId, data.hasRaised)) {
							return currentPlayer.turnBet;
						} else {
							return console.log('This is not your turn');
						}
						break
					case Sys.Config.Texas.Bet:
						if (room.bet(data.playerId, data.betAmount, data.hasRaised)) {
							return currentPlayer.turnBet;
						} else {
							return console.log('This is not your turn');
						}
						break
					case Sys.Config.Texas.AllIn:
						if (room.AllIn(data.playerId, data.hasRaised)) {
							return currentPlayer.turnBet;
						} else {
							return console.log('This is not your turn');
						}
						break
					default:
						return console.log('Selected action not found');
				}
			} else {
				return console.log('Game is not running');
			}
		} catch (e) {
			console.error("Error in playerAction RoomProcess:", e);
			return new Error(e);
		}
	},

	turnFinished: async function (room) {
		try {
			if (!room.game) {
				clearTimeout(Sys.Timers[room.id]);
				clearInterval(Sys.Timers[room.id]);
				return false;
			}
			let currentRoundName = room.game.roundName;
			console.log("isPreventMultipleTurn", room.otherData.isPreventMultipleTurn, room.otherData.isCardDistributed, room.game.gameNumber, currentRoundName);
			if (room.otherData.isPreventMultipleTurn == true) {
				console.log("in isPreventMultipleTurn");
				return false;
			}
			room.otherData.isPreventMultipleTurn = true;
			if (room.otherData.isCardDistributed == false) {
				room.otherData.isCardDistributed = true;
				clearTimeout(Sys.Timers[room.id]);
				clearInterval(Sys.Timers[room.id]);
				await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
				console.log('TurnFinished in without card distribution', parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]))

				let playersCards = [];
				for (let i = 0; i < room.players.length; i++) {
					console.log("Name Status turnFinish :-", room.players[i].playerName, room.players[i].status, room.game.gameNumber);
					if (room.players[i].status == 'Playing') {
						playersCards.push({
							playerId: room.players[i].id,
							cards: ['BC', 'BC']
						});
					}
				}
				Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnPlayersCardsDistribution', { playersCards: playersCards, roomId: room.id })

				Sys.Timers[room.id] = setTimeout(async function (room) {
					try {
						if (room.otherData.leaveRoom != true) {
							room.otherData.leaveRoom = true
						}
						// Send Player Cards in his Socket.
						let allPlayersCards = [];
						let superPlayer = [];
						for (let i = 0; i < room.players.length; i++) {
							if (room.players[i].status == 'Playing') {
								console.log("playing player Name card distribute 2 turnFinish: ", room.players[i].playerName)
								Sys.Io.of(Sys.Config.Namespace.CashTexas).to([room.players[i].socketId]).emit('OnPlayerCards', {
									playerId: room.players[i].id,
									cards: room.players[i].cards,
									roomId: room.id
								})
							}
							if (room.players[i]) {
								allPlayersCards.push({
									playerId: room.players[i].id,
									cards: room.players[i].cards,
								});
								if (room.players[i].isSuperPlayer) {
									superPlayer.push(room.players[i])
								}
							}
						}
						if (superPlayer.length > 0) {
							for (let i = 0; i < superPlayer.length; i++) {
								Sys.Io.of(Sys.Config.Namespace.CashTexas)
									.to([superPlayer[i].socketId])
									.emit('superPlayerData', {
										playersCards: allPlayersCards,
										roomId: room.id,
										tableCards: room.game.advanceBoard
									});
							}
						}
						const currentPlayer = room.getCurrentPlayer();
						if (currentPlayer) {
							let turnBetData = room.getPreviousPlayerAction();
							Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('PlayerAction', {
								action: turnBetData,
								roomId: room.id,
								playerBuyIn: (turnBetData.playerId) ? parseFloat(room.getPlayerById(turnBetData.playerId).chips).toFixed(4) : 0,
								totalTablePotAmount: + parseFloat(room.game.bets.reduce((partial_sum, a) => partial_sum + a) + room.game.pot).toFixed(4),
							});


							let timer = parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]);
							const buttonAction = room.getCurrentTurnButtonAction();
							let totalPlayingPlayers = 0;
							for (i = 0; i < room.players.length; i++) {
								room.players[i].isAlreadyActed = false;
								if (room.players[i].status == 'Playing' && room.players[i].folded == false) {
									totalPlayingPlayers++;
								}
							}
							console.log("Player Timer Send 2 buttonAction turnFinish: ", buttonAction);
							if (totalPlayingPlayers > 1) {
								let extraTimeAssigned = false;
								let extraTime = 0;

								clearInterval(Sys.Timers[room.id]);
								Sys.Timers[room.id] = setInterval(async function (room) {
									try {
										console.log("Player Timer Send 2 turnFinish : ", timer, room.game.gameNumber);
										if (!room.game) {
											console.log("room.game is null");
											clearTimeout(Sys.Timers[room.id]);
											clearInterval(Sys.Timers[room.id]);
										}
										timer--;
										if (currentPlayer.isExtraTimeActive && timer > 0 && timer <= currentPlayer.extraTimer && extraTimeAssigned) {
											currentPlayer.extraTimer--;
										}
										if (timer < 0) {
											if (currentPlayer.isExtraTimeActive && !extraTimeAssigned) {
												timer = currentPlayer.extraTimer - 1;
												currentPlayer.extraTimer--;
												extraTime = currentPlayer.extraTimer;
												extraTimeAssigned = true;
												Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnTurnTimer', {
													playerId: currentPlayer.id,
													timer: timer,
													maxTimer: extraTimeAssigned ? extraTime : parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
													buttonAction: buttonAction,
													roomId: room.id,
													extraTimer: currentPlayer.extraTimer,
													extraTimeAssigned,
													isExtraTimeActive: currentPlayer.isExtraTimeActive,
													defaultButtons: room.getDefaultButtons(),
												});
											} else {
												clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
												clearInterval(Sys.Timers[room.id]);
												if (currentPlayer.isExtraTimeActive) {
													currentPlayer.extraTimer = 0;
													currentPlayer.isExtraTimeActive = false;
												}
												currentPlayer.isAlreadyActed = true;
												// console.log("room players in newRoundStarted", room.players);
												Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerDefaultAction(room.id);
											}
										} else {
											Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnTurnTimer', {
												playerId: currentPlayer.id,
												timer: timer,
												maxTimer: extraTimeAssigned ? extraTime : parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
												buttonAction: buttonAction,
												roomId: room.id,
												extraTimer: currentPlayer.extraTimer,
												extraTimeAssigned,
												isExtraTimeActive: currentPlayer.isExtraTimeActive,
												defaultButtons: room.getDefaultButtons(),
											});
										}
									} catch (e) {
										clearTimeout(Sys.Timers[room.id]);
										clearInterval(Sys.Timers[room.id]);
										console.log("Catched Error in RoomProcss.turnFinished :", e);
									}
								}, 1000, room);

								if (currentPlayer.isBot) {
									console.log("Player is Bot");
									clearTimeout(Sys.Timers[`bot_${room.id}`])
									Sys.Timers[`bot_${room.id}`] = setTimeout(async function (room) {
										try {
											clearInterval(Sys.Timers[room.id]);
											clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
											clearTimeout(Sys.Timers[`bot_${room.id}`]);
											console.log("bot isAlreadyActed", currentPlayer.isAlreadyActed);
											currentPlayer.isAlreadyActed = true;
											Sys.Game.CashGame.Texas.Controllers.RoomProcess.BotPlayerAction(room.id);
										} catch (e) {
											clearInterval(Sys.Timers[room.id]);
											clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
											clearTimeout(Sys.Timers[`bot_${room.id}`]);
											console.log("Catched error in texas turnFinished function timer :", e);
										}
									}, await getRandomIntInclusive(1000, 6000) + Sys.Config.Texas.botActionDelay, room);
								}
							}
						}
					} catch (error) {
						clearInterval(Sys.Timers[room.id]);
						clearTimeout(Sys.Timers[room.id]);
						console.error("Error tunFinished Timeout First :", error);
					}
				}, (250), room);  // open players cards quickly
				console.log("isPreventMultipleTurn in turnFinish if", room.otherData.isPreventMultipleTurn)
				room.otherData.isPreventMultipleTurn = false;
			} else {
				clearTimeout(Sys.Timers[room.id]);
				clearInterval(Sys.Timers[room.id]);
				await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
				console.log('TurnFinished', parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]), room.game.gameNumber)
				const currentPlayer = room.getCurrentPlayer();
				if (currentPlayer) {
					let turnBetData = room.getPreviousPlayerAction();
					Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('PlayerAction', {
						action: turnBetData,
						roomId: room.id,
						playerBuyIn: (turnBetData.playerId) ? parseFloat(room.getPlayerById(turnBetData.playerId).chips).toFixed(4) : 0,
						totalTablePotAmount: + parseFloat(room.game.bets.reduce((partial_sum, a) => partial_sum + a) + room.game.pot).toFixed(4),
					});
					// reset prebet options
					for (let p = 0; p < room.players.length; p++) {
						if (room.players[p].id == turnBetData.playerId) {
							room.players[p].isCheck = false;
							room.players[p].isFold = false;
							room.players[p].isCall = false;
							// room.players[p].cardSeen = false;
						}
					}

					let timer = parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]);
					const buttonAction = room.getCurrentTurnButtonAction();
					let totalPlayingPlayers = 0;
					for (i = 0; i < room.players.length; i++) {
						room.players[i].isAlreadyActed = false;
						if (room.players[i].status == 'Playing' && room.players[i].folded == false) {
							totalPlayingPlayers++;
						}
					}
					// console.log("totalplaying players", totalPlayingPlayers, room.players, room.game.gameNumber, room.game.status, room.status, room.otherData.isRoundCompleted)
					console.log("Player Timer Send 2 buttonAction, currentRoundName room.otherData.isRoundCompleted: ", buttonAction, currentRoundName, room.game.roundName, room.otherData.isRoundCompleted);
					if (room.otherData.isRoundCompleted == true) {
						if (room.game.roundName == currentRoundName) {
							room.otherData.isRoundCompleted = false;
						}
					}

					if (totalPlayingPlayers > 1 && room.otherData.isRoundCompleted == false && room.game) {
						// For Player Default Action
						const maxBet = parseFloat(room.getMaxBet(room.game.bets));
						const yourBet = parseFloat(room.game.bets[room.currentPlayer]);
						const playerChips = parseFloat(currentPlayer.chips);
						let extraTimeAssigned = false;
						let extraTime = 0;

						clearInterval(Sys.Timers[room.id]);
						Sys.Timers[room.id] = setInterval(async function (room) {
							try {
								console.log("Player Timer Send 2 : ", timer, room.game.gameNumber);
								if (!room.game) {
									console.log("room.game is null in turnFinished");
									clearTimeout(Sys.Timers[room.id]);
									clearInterval(Sys.Timers[room.id]);
									return;
								}
								timer--;

								if (currentPlayer.isExtraTimeActive && timer > 0 && timer <= currentPlayer.extraTimer && extraTimeAssigned) {
									currentPlayer.extraTimer--;
								}

								if (room.otherData.isRoundCompleted == true && room.game.roundName != currentRoundName) {
									console.log("Game Round already complete", room.otherData.isRoundCompleted, room.game.roundName, currentRoundName);
									clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
									clearInterval(Sys.Timers[room.id]);
									return;
								} else {
									if (timer < 0) {
										if (currentPlayer.isExtraTimeActive && !extraTimeAssigned) {
											timer = currentPlayer.extraTimer - 1;
											currentPlayer.extraTimer--;
											extraTime = currentPlayer.extraTimer;
											extraTimeAssigned = true;
											Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnTurnTimer', {
												playerId: currentPlayer.id,
												timer: timer,
												maxTimer: extraTimeAssigned ? extraTime : parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
												buttonAction: buttonAction,
												roomId: room.id,
												extraTimer: currentPlayer.extraTimer,
												extraTimeAssigned,
												isExtraTimeActive: currentPlayer.isExtraTimeActive,
												defaultButtons: room.getDefaultButtons(),
											});
										} else {
											clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
											clearInterval(Sys.Timers[room.id]);
											if (currentPlayer.isExtraTimeActive) {
												currentPlayer.extraTimer = 0;
												currentPlayer.isExtraTimeActive = false;
											}
											currentPlayer.isAlreadyActed = true;
											// console.log("room players in newRoundStarted", room.players);
											Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerDefaultAction(room.id);
										}
									} else if (currentPlayer.isCheck == true) {
										if (maxBet == yourBet) {
											//room.check(room.getCurrentPlayer().id);
											Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
												playerId: currentPlayer.id,
												betAmount: 0,
												action: 2,
												roomId: room.id,
												hasRaised: false,
												productName: Sys.Config.App.details.name
											});
										} else {
											//room.fold(room.getCurrentPlayer().id);
											Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
												playerId: currentPlayer.id,
												betAmount: 0,
												action: 6,
												roomId: room.id,
												hasRaised: false,
												productName: Sys.Config.App.details.name
											});
										}
									} else if (currentPlayer.isCall == true) {
										if (parseFloat(maxBet - yourBet) == 0) {
											//room.check(room.getCurrentPlayer().id);
											Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
												playerId: currentPlayer.id,
												betAmount: 0,
												action: 2,
												roomId: room.id,
												hasRaised: false,
												productName: Sys.Config.App.details.name
											});
										}
										else if (playerChips <= parseFloat(maxBet - yourBet)) {
											//room.AllIn(room.getCurrentPlayer().id, false);
											Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
												playerId: currentPlayer.id,
												betAmount: playerChips,
												action: 8,
												roomId: room.id,
												hasRaised: false,
												productName: Sys.Config.App.details.name
											});
										} else {
											//room.call(room.getCurrentPlayer().id, false);
											Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
												playerId: currentPlayer.id,
												betAmount: (maxBet - yourBet),
												action: 4,
												roomId: room.id,
												hasRaised: false,
												productName: Sys.Config.App.details.name
											});
										}
									} else if (currentPlayer.isFold == true) {
										//room.fold(room.getCurrentPlayer().id);
										Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
											playerId: currentPlayer.id,
											betAmount: 0,
											action: 6,
											roomId: room.id,
											hasRaised: false,
											productName: Sys.Config.App.details.name
										});
									} else {
										if (currentPlayer.isAlreadyActed == false) {
											Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnTurnTimer', {
												playerId: currentPlayer.id,
												timer: timer,
												maxTimer: extraTimeAssigned ? extraTime : parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
												buttonAction: buttonAction,
												roomId: room.id,
												extraTimer: currentPlayer.extraTimer,
												extraTimeAssigned,
												isExtraTimeActive: currentPlayer.isExtraTimeActive,
												defaultButtons: room.getDefaultButtons(),
											});
										}
									}
								}

							} catch (e) {
								clearTimeout(Sys.Timers[room.id]);
								clearInterval(Sys.Timers[room.id]);
								console.log("Catched Error in RoomProcss.turnFinished :", e);
							}
						}, 1000, room);
						// console.log("room.Player-----", room.players);
						// console.log("room.currentPlayer------", room.currentPlayer)
						if (currentPlayer.isBot) {
							clearTimeout(Sys.Timers[`bot_${room.id}`]);
							Sys.Timers[`bot_${room.id}`] = setTimeout(async function (rooms) {
								try {
									clearInterval(Sys.Timers[rooms.id]);
									clearTimeout(Sys.Timers[rooms.id]); // Clear Turn Timer
									clearTimeout(Sys.Timers[`bot_${room.id}`]);
									console.log("bot alreadyacted", currentPlayer.isAlreadyActed);
									currentPlayer.isAlreadyActed = true;
									Sys.Game.CashGame.Texas.Controllers.RoomProcess.BotPlayerAction(rooms.id);
								} catch (e) {
									clearTimeout(Sys.Timers[room.id]);
									clearInterval(Sys.Timers[room.id]);
									clearTimeout(Sys.Timers[`bot_${room.id}`]);
									console.log("Catched error in texas turnFinished function timer :", e);
								}
							}, await getRandomIntInclusive(1000, 6000) + Sys.Config.Texas.botActionDelay, room);
						}
					}

				}
				console.log("isPreventMultipleTurn in turnFinish else", room.otherData.isPreventMultipleTurn)
				room.otherData.isPreventMultipleTurn = false;
			}
			return true;
		} catch (e) {
			if (room) {
				clearTimeout(Sys.Timers[room.id]);
				clearInterval(Sys.Timers[room.id]);
			}
			console.log("Error TurnFinished RoomProcess :", e);
			return false
		}
	},

	roundFinished: async function (room, sidePot) {
		try {
			if (room.otherData.leaveRoom != true) {
				room.otherData.leaveRoom = true
			}
			console.log('<=> Round Finished ||  Texas GAME-NUMBER [' + room.game.gameNumber + '] || Player SidePot : ', sidePot);
			clearTimeout(Sys.Timers[room.id]);
			clearInterval(Sys.Timers[room.id]);
			console.log("Room Game POT bets :", room.game.pot, room.game.roundBets, room.game.gameNumber, room.game.status, room.status);
			await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
			console.log("round finished main pot", room.game.bets.reduce((partial_sum, a) => partial_sum + a))
			let turnBetData = room.getPreviousPlayerAction();
			Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('PlayerAction', {
				action: turnBetData,
				roomId: room.id,
				playerBuyIn: (turnBetData.playerId) ? parseFloat(room.getPlayerById(turnBetData.playerId).chips).toFixed(4) : 0,
				totalTablePotAmount: room.game.pot
			});
			console.log("roundfinished Roundcomplete broadcast", room.game.pot, room.game.gameMainPot, sidePot, room.game.gameNumber, room.game.status, room.status)
			// reset prebet options
			for (let p = 0; p < room.players.length; p++) {
				if (room.players[p].id == turnBetData.playerId) {
					room.players[p].isCheck = false;
					room.players[p].isFold = false;
					room.players[p].isCall = false;
					// room.players[p].cardSeen = false;
				}
			}
			Sys.Timers[room.id] = setTimeout(async function (room) {
				try {
					console.log("room.game.extraBoard1111", room.game.extraBoard);

					let roundFinishTime = Sys.Helper.Poker.getRoundFinishTime(room.getPreviousPlayerAction().action)
					setTimeout(async function (room) {
						Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('RoundComplete', {
							roundStarted: room.game.roundName,
							cards: room.game.board,
							extraCards: room.game.extraBoard,
							potAmount: room.game.pot,
							PlayerSidePot: {
								sidePot: sidePot,
								mainPot: +(room.game.gameMainPot).toFixed(2)
							},
							roomId: room.id
						});

						const message = [{
							playerName: "System",
							message: `Dealing ${room.game.roundName}`,
							data: room.game.board
						}]

						Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashTexas, room.id);

						const playingPlayers = room.players.filter(p => p.status == 'Playing' && p.folded == false && !p.isBot);
						if (playingPlayers.length > 0) {
							Promise.all(playingPlayers.map(async player => {
								return Sys.Helper.Poker.getHandRanking(player.cards, room.game.board, room.id);
							})).then((result) => {
								try {
									result.forEach(async (hand, index) => {
										Sys.Io.of(Sys.Config.Namespace.CashTexas).to([playingPlayers[index].socketId]).emit('PokerPlayerHandRanking', hand);
									})
								} catch (error) {
									console.error(`Error while sending hand rank of broadcast: ${error}`);
								}
							}).catch((error) => {
								console.error(`Error while getting hand rank of player: ${error}`);
							})
						}

						for (let h = 0; h < room.game.gameRevertPoint.length; h += 1) {
							if (room.game.gameRevertPoint[h].amount > 0) {
								let winplr = room.players[room.game.gameRevertPoint[h].playerIndex];
								let winAmount = room.game.gameRevertPoint[h].amount;
								// rack update
								winplr.chips += winAmount;

								let dataObj = {
									playerId: winplr.id,
									playerName: winplr.playerName,
									amount: winAmount,
									chips: winplr.chips,
									winnerSeatIndex: winplr.seatIndex,
									sidePotPlayerIndex: -1, // main Port index,
									roomId: room.id
								};
								for (let w = 0; w < room.gameWinners.length; w += 1) {
									if (room.game.gameRevertPoint[h].playerID == room.gameWinners[w].playerId) {
										room.gameWinners[w].chips += parseFloat(room.game.gameRevertPoint[h].amount);
									}
								}

								// console.log("revertpoint player", room.game.gameRevertPoint);
								console.log("room winners", room.gameWinners);
								console.log("revert point win amount", winAmount, room.game.gameNumber);
								console.log("final wining amount sum", winplr.chips, room.game.gameNumber);
								console.log('<=> Game RevertPoint Broadcast || Texas GAME-NUMBER [' + room.game.gameNumber + '] || RevertPoint : ', dataObj);
								Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('RevertPoint', dataObj);
							}
						}

						const currentPlayer = room.getCurrentPlayer();

						if (currentPlayer) {
							Sys.Timers[room.id] = setTimeout(async function (room) {
								// Form New Round Set Turn Bet in Raised Amount is BB							
								try {
									Sys.Rooms[room.id].turnBet = { action: Sys.Config.Texas.Bet, playerId: currentPlayer.id, betAmount: 0, raisedAmount: room.bigBlind, hasRaised: false }
									console.log("<< New Roud Start.......Turn Bet  >>", room.id, Sys.Rooms[room.id].turnBe)
									let timer = parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]);
									const buttonAction = room.getCurrentTurnButtonAction();
									// console.log(buttonAction);

									let totalPlayingPlayers = 0;
									for (i = 0; i < room.players.length; i++) {
										room.players[i].isAlreadyActed = false;
										if (room.players[i].status == 'Playing' && room.players[i].folded == false) {
											totalPlayingPlayers++;
										}
									}
									if (totalPlayingPlayers > 1) {
										console.log("Player Timer Send 3 roundFinish buttonAction: ", buttonAction);
										// For Player Default Action
										const maxBet = parseFloat(room.getMaxBet(room.game.bets));
										const yourBet = parseFloat(room.game.bets[room.currentPlayer]);
										const playerChips = parseFloat(currentPlayer.chips);
										let extraTimeAssigned = false;
										let extraTime = 0;
										clearTimeout(Sys.Timers[room.id]);
										clearInterval(Sys.Timers[room.id]);
										Sys.Timers[room.id] = setInterval(async function (room) {
											try {
												console.log("Player Timer Send 3 roundFinish: ", timer, room.game.gameNumber);
												if (room.otherData.isRoundCompleted == true) {
													room.otherData.isRoundCompleted = false;
												}

												timer--;
												if (currentPlayer.isExtraTimeActive && timer > 0 && timer <= currentPlayer.extraTimer && extraTimeAssigned) {
													currentPlayer.extraTimer--;
												}
												if (timer < 0) {
													if (currentPlayer.isExtraTimeActive && !extraTimeAssigned) {
														timer = currentPlayer.extraTimer - 1;
														currentPlayer.extraTimer--;
														extraTime = currentPlayer.extraTimer;
														extraTimeAssigned = true;
														Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnTurnTimer', {
															playerId: currentPlayer.id,
															timer: timer,
															maxTimer: extraTimeAssigned ? extraTime : parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
															buttonAction: buttonAction,
															roomId: room.id,
															extraTimer: currentPlayer.extraTimer,
															extraTimeAssigned,
															isExtraTimeActive: currentPlayer.isExtraTimeActive,
															defaultButtons: room.getDefaultButtons(),
														});
													} else {
														clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
														clearInterval(Sys.Timers[room.id]);
														if (currentPlayer.isExtraTimeActive) {
															currentPlayer.extraTimer = 0;
															currentPlayer.isExtraTimeActive = false;
														}
														currentPlayer.isAlreadyActed = true;
														Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerDefaultAction(room.id);
													}
												} else if (currentPlayer.isCheck == true) {
													if (maxBet == yourBet) {
														//room.check(currentPlayer.id);
														Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
															playerId: currentPlayer.id,
															betAmount: 0,
															action: 2,
															roomId: room.id,
															hasRaised: false,
															productName: Sys.Config.App.details.name
														});
													} else {
														//room.fold(currentPlayer.id);
														Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
															playerId: currentPlayer.id,
															betAmount: 0,
															action: 6,
															roomId: room.id,
															hasRaised: false,
															productName: Sys.Config.App.details.name
														});
													}
												} else if (currentPlayer.isCall == true) {
													if (parseFloat(maxBet - yourBet) == 0) {
														//room.check(currentPlayer.id);
														Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
															playerId: currentPlayer.id,
															betAmount: 0,
															action: 2,
															roomId: room.id,
															hasRaised: false,
															productName: Sys.Config.App.details.name
														});
													}
													else if (playerChips <= parseFloat(maxBet - yourBet)) {
														//room.AllIn(currentPlayer.id, false);
														Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
															playerId: currentPlayer.id,
															betAmount: playerChips,
															action: 8,
															roomId: room.id,
															hasRaised: false,
															productName: Sys.Config.App.details.name
														});
													} else {
														//room.call(currentPlayer.id, false);
														Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
															playerId: currentPlayer.id,
															betAmount: (maxBet - yourBet),
															action: 4,
															roomId: room.id,
															hasRaised: false,
															productName: Sys.Config.App.details.name
														});
													}
												} else if (currentPlayer.isFold == true) {
													//room.fold(currentPlayer.id);
													Sys.Game.CashGame.Texas.Controllers.RoomProcess.playerAction({
														playerId: currentPlayer.id,
														betAmount: 0,
														action: 6,
														roomId: room.id,
														hasRaised: false,
														productName: Sys.Config.App.details.name
													});
												} else {
													if (currentPlayer.isAlreadyActed == false) {
														Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnTurnTimer', {
															playerId: currentPlayer.id,
															timer: timer,
															maxTimer: extraTimeAssigned ? extraTime : parseFloat(Sys.Config.Texas[room.otherData.gameSpeed]),
															buttonAction: buttonAction,
															roomId: room.id,
															extraTimer: currentPlayer.extraTimer,
															extraTimeAssigned,
															isExtraTimeActive: currentPlayer.isExtraTimeActive,
															defaultButtons: [{
																playerId: currentPlayer.id,
																sitOutNextHand: currentPlayer.sitOutNextHand,
																sitOutNextBigBlind: currentPlayer.sitOutNextBigBlind,
																isFold: currentPlayer.isFold,
																isCheck: currentPlayer.isCheck,
																isCall: currentPlayer.isCall,
															}],//room.getDefaultButtons(),
														});
													}
												}
											} catch (error) {
												clearTimeout(Sys.Timers[room.id]);
												clearInterval(Sys.Timers[room.id]);
												console.error("Error roundFinished setInterval:", error);
											}

										}, 1000, room);
										if (currentPlayer.isBot) {
											console.log("Player is Bot");
											clearTimeout(Sys.Timers[`bot_${room.id}`]);
											Sys.Timers[`bot_${room.id}`] = setTimeout(async function (room) { //Sys.Timers[currentPlayer.id] 
												try {
													clearInterval(Sys.Timers[room.id]);
													clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
													clearTimeout(Sys.Timers[`bot_${room.id}`]);
													console.log("bot alreadyacted", currentPlayer.isAlreadyActed);
													currentPlayer.isAlreadyActed = true;
													Sys.Game.CashGame.Texas.Controllers.RoomProcess.BotPlayerAction(room.id);
												} catch (e) {
													clearTimeout(Sys.Timers[room.id]);
													clearInterval(Sys.Timers[room.id]);
													clearTimeout(Sys.Timers[`bot_${room.id}`]);
													console.log("Catched error in texas roundFinished function timer :", e);
												}
											}, await getRandomIntInclusive(3000, 8000) + Sys.Config.Texas.botActionDelay, room);
										}
									}
								} catch (error) {
									clearTimeout(Sys.Timers[room.id]);
									clearInterval(Sys.Timers[room.id]);
									console.error("Error setTimeOut RoundFinished In :", error);
								}
							}, (Sys.Config.Texas.waitAfterRoundComplete / 2), room)
						}
					}, roundFinishTime, room)
				} catch (error) {
					clearTimeout(Sys.Timers[room.id]);
					clearInterval(Sys.Timers[room.id]);
					console.error("Error in setRoomTimer for room " + room.id + ":", error);
				}
			}, 1000, room)
		} catch (e) {
			if (room) {
				clearTimeout(Sys.Timers[room.id]);
				clearInterval(Sys.Timers[room.id]);
			}
			console.log("Error roundFinished :", e);
		}
	},

	gameFinished: async function (room, sidePot) {
		try {
			clearTimeout(Sys.Timers[room.id]);
			clearInterval(Sys.Timers[room.id]);

			let forceFinishedAllIn = false;
			if (room.game.status == 'Finished AllIn') {
				forceFinishedAllIn = true;
			}

			const showCardsPlayerIds = [];
			if (room.players.length > 0) {
				for (let pl = 0; pl < room.players.length; pl++) {
					if (room.players[pl].status == "Playing" && room.players[pl].folded == false) {
						showCardsPlayerIds.push(room.players[pl].id);
					}
				}
			}
			console.log("after push player showCardsPlayerIds: ", showCardsPlayerIds);

			let roundFinishTime = 500;
			if (room.game.status == 'ForceFinishedFolded') {
				roundFinishTime = 300
			} else if (room.game.status == 'ForceFinishedAllIn' || room.game.status == 'Finished AllIn') {
				roundFinishTime = Sys.Helper.Poker.getRoundFinishTime(room.getPreviousPlayerAction().action);
			}

			setTimeout(async function (room) {

				let originalGameStatus = room.game.status;
				if (room.game.status != 'Finished') {
					room.game.status = 'Finished';
					room = await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
					console.log('<=> Game Finished Called ||  Texas GAME-NUMBER [' + room.game.gameNumber + '] ||');
					let dataObj = {
						roundStarted: room.game.roundName,
						cards: room.game.board,
						potAmount: room.game.pot
					};
					console.log('<=> Game Finished Round Complete Broadcast ||  Texas GAME-NUMBER [' + room.game.gameNumber + '] || RoundComplete : ', dataObj);
					console.log("gamefinished Roundcomplete broadcast", room.game.pot, room.game.gameMainPot, sidePot, room.game.status, room.status)
					console.log("roundComplete13");
					console.log("originalGameStatus", originalGameStatus);

					if (originalGameStatus == 'ForceFinishedAllIn' || originalGameStatus == 'Finished AllIn') {
						let tempExtraBoardFour = [];
						if ((room.runItTwice == 'On-Mandatory' || room.runItTwice == 'On-Optional') && room.game.extraBoard.length > 0) {
							let tempLength = room.game.extraBoard.length > 4 ? 4 : 1;
							for (let i = 0; i < tempLength; i++) {
								tempExtraBoardFour.push(room.game.extraBoard[i]);
							}
						}

						Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('RoundComplete', {
							roundStarted: room.game.roundName,
							cards: room.game.board,
							extraCards: tempExtraBoardFour,
							extraCardsPosition: (5 - room.game.extraBoard.length),
							potAmount: room.game.pot,
							PlayerSidePot: {
								sidePot: sidePot,
								mainPot: +(room.game.gameMainPot).toFixed(2)
							},
							roomId: room.id
						});
					}

					console.log("room.runItTwice", room.runItTwice);
					console.log("room.game.extraBoard", room.game.extraBoard);

					if ((room.runItTwice == 'On-Mandatory' || room.runItTwice == 'On-Optional') && room.game.roundName != 'River') {

						Sys.Timers[room.id] = setTimeout(async function (room, sidePot) {
							if (originalGameStatus == 'ForceFinishedAllIn' || originalGameStatus == 'Finished AllIn') {
								Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('RoundComplete', {
									roundStarted: room.game.roundName,
									cards: room.game.board,
									extraCards: room.game.extraBoard,
									extraCardsPosition: (5 - room.game.extraBoard.length),
									potAmount: room.game.pot,
									PlayerSidePot: {
										sidePot: sidePot,
										mainPot: +(room.game.gameMainPot).toFixed(2)
									},
									roomId: room.id
								});
							}
						}, 1000, room, sidePot);
					}
					if (forceFinishedAllIn) {
						for (let i = 0; i < room.players.length; i++) {
							if (room.players[i] && (room.players[i].status == 'Playing' || (room.players[i].status == 'Left' && room.players[i].folded == false)) && room.players[i].socketId) {
								let hand = await Sys.Helper.Poker.getHandRanking(room.players[i].cards, room.game.board, room.id);
								room.players[i].hand = hand.description;
								Sys.Io.of(Sys.Config.Namespace.CashTexas).to([room.players[i].socketId]).emit('PokerPlayerHandInfo', hand);
							}
						}
					}


				}

				let runItTwiceTime = 0;
				if ((room.runItTwice == 'On-Mandatory' || room.runItTwice == 'On-Optional') && room.game.roundName != 'River') {
					runItTwiceTime = 1000;
				}

				Sys.Timers[room.id] = setTimeout(async function (room, showCardsPlayerIds) {
					try {

						let playersCards = [];
						// show player cards after aggressor
						if (originalGameStatus != 'Finished AllIn' && originalGameStatus != 'ForceFinishedFolded') {
							//1) decide aggressor
							// console.log("aggressorIdArray", room.game.aggressorIdArray);
							// if (room.game.aggressorIdArray.length > 0) {
							// 	for (let a = (room.game.aggressorIdArray.length - 1); a >= 0; a--) {
							// 		console.log("aggressorId", room.getPlayerById(room.game.aggressorIdArray[a]));
							// 		let player = room.getPlayerById(room.game.aggressorIdArray[a]);
							// 		console.log("aggressor player", player);
							// 		if (player.status == "Playing") {
							// 			room.game.aggressorIdArray = [player.id];
							// 			playersCards.push({
							// 				playerId: player.id,
							// 				cards: player.cards
							// 			});
							// 			for (let i = 0; i < room.players.length; i++) {
							// 				if (room.players[i].id == player.id) {
							// 					room.players[i].isDisplayedCard = true;
							// 					break;
							// 				}
							// 			}
							// 			// console.log("after aggressor assign", room.players)
							// 			break;
							// 		}
							// 	}
							// 	console.log("Afterr deciding aggressor", room.game.aggressorIdArray, room.game.aggressorIdArray.length);
							// }


							// if (room.game.aggressorIdArray.length <= 0) {
							// 	//2) decide left of the dealer
							// 	let playerFound = false;
							// 	for (let i = room.smallBlindIndex; i < room.players.length; i += 1) {
							// 		console.log("room.players in deciding left of the dealer", room.players[i].playerName, room.players[i].id, room.players[i].folded, room.players[i].allIn, room.players[i].status)
							// 		if (room.players[i].folded === false && room.players[i].status === 'Playing') {
							// 			room.players[i].isDisplayedCard = true;
							// 			playersCards.push({
							// 				playerId: room.players[i].id,
							// 				cards: room.players[i].cards
							// 			});
							// 			console.log("left of the dealer", room.players[i].id);
							// 			playerFound = true;
							// 			break;
							// 		}
							// 	}
							// 	if (playerFound == false) {
							// 		console.log("player not found so search again ")
							// 		console.log("dealer index", room.dealerIndex)
							// 		for (let i = 0; i < room.dealerIndex; i += 1) {
							// 			console.log("room.players in deciding left of the dealer", room.players[i].playerName, room.players[i].id, room.players[i].folded, room.players[i].allIn, room.players[i].status)
							// 			if (room.players[i].folded === false && room.players[i].status === 'Playing') {
							// 				room.players[i].isDisplayedCard = true;
							// 				playersCards.push({
							// 					playerId: room.players[i].id,
							// 					cards: room.players[i].cards
							// 				});
							// 				console.log("left of the dealer", room.players[i].id);
							// 				playerFound = true;
							// 				break;
							// 			}
							// 		}
							// 	}
							// }
							// console.log("playersCards before gameWinner", playersCards)

							// //3) check for winnerarray
							// console.log("gameWinners-----", room.gameWinners);

							// for (let i = 0; i < room.players.length; i++) {
							// 	console.log("game status", originalGameStatus);
							// 	if (originalGameStatus != 'Finished AllIn') {
							// 		for (let w = 0; w < room.gameWinners.length; w++) {
							// 			if (room.players[i].status == 'Playing' && room.players[i].folded != true && room.gameWinners[w].playerId == room.players[i].id && playersCards.findIndex(k => k.playerId === room.players[i].id) == -1) {
							// 				console.log("inside the gameWinners", room.players[i].id, room.players[i].playerName)
							// 				room.players[i].isDisplayedCard = true;
							// 				if (room.muck == true) {
							// 					if (room.players[i].muck == true) {
							// 						playersCards.push({
							// 							playerId: room.players[i].id,
							// 							cards: ['BC', 'BC']
							// 						});
							// 					}
							// 				} else {
							// 					room.players[i].isDisplayedCard = true;
							// 					playersCards.push({
							// 						playerId: room.players[i].id,
							// 						cards: room.players[i].cards
							// 					});
							// 				}
							// 			}

							// 		}

							// 	}

							// 	if (room.muck == true) {
							// 		if (room.players[i].muck == true) {
							// 			room.players[i].isDisplayedCard = true;
							// 			playersCards.push({
							// 				playerId: room.players[i].id,
							// 				cards: ['BC', 'BC']
							// 			});
							// 		}
							// 	}
							// }

							for (let i = 0; i < room.players.length; i++) {
								if (room.players[i].status == 'Playing' && room.players[i].folded == false) {
									playersCards.push({
										playerId: room.players[i].id,
										cards: room.players[i].cards
									});
								}
							}

							console.log("playersCards------------", playersCards);

							console.log("GameFinishedPlayersCards", playersCards);
						}

						//send show cards broadcast
						if (originalGameStatus != 'Finished AllIn') {
							Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('GameFinishedPlayersCards', { playersCards: playersCards, roomId: room.id })
						}

						console.log("showCardsPlayerIds: ", showCardsPlayerIds);
						if (room.game.history.length > 0) {
							for (let h = (room.game.history.length - 1); h >= 0; h--) {
								if (room.game.history[h].gameRound == "River") {
									console.log("room.game.history[h]: ", room.game.history[h].playerAction);
									if (room.game.history[h].playerAction == 6) {
										showCardsPlayerIds.push(room.game.history[h].playerId);
										break;
									}
								}
							}
						}

						for (let gw = 0; gw < room.gameWinners.length; gw++) {
							if (showCardsPlayerIds.indexOf(room.gameWinners[gw].playerId) > -1) {
								let indexOfWinner = showCardsPlayerIds.indexOf(room.gameWinners[gw].playerId);
								showCardsPlayerIds.splice(indexOfWinner, 1);
							}
						}

						for (let ag = 0; ag < room.game.aggressorIdArray.length; ag++) {
							if (showCardsPlayerIds.indexOf(room.game.aggressorIdArray[ag]) > -1) {
								let indexOfWinner = showCardsPlayerIds.indexOf(room.game.aggressorIdArray[ag]);
								showCardsPlayerIds.splice(indexOfWinner, 1);
							}
						}

						console.log("Final showCardsPlayerIds: ", showCardsPlayerIds);

						let playersLength = 0
						let isPlayerFold = false;
						room.players.map(function (obj) {
							if (obj.status == 'Playing') {
								playersLength++
								if (obj.folded) {
									isPlayerFold = true;
								}
							}
						})

						if ((playersLength > 2 || (playersLength == 2 && isPlayerFold)) && originalGameStatus !== 'Finished AllIn') {
							Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('DisplayShowCardButton', { playerIdList: showCardsPlayerIds, gameId: room.game.id, roomId: room.id, buttonActiveTime: 4 }); //buttonActiveTime: 3.5
						}


						console.log("room currencyType", room.currencyType);
						const winnerPlayerIds = [];
						const winnerPlayerAmount = [];
						for (let c = 0; c < room.gameWinners.length; c++) {
							winnerPlayerIds.push(room.gameWinners[c].playerId);
							winnerPlayerAmount.push(room.gameWinners[c].amount);
						}

						console.log("winnerPlayerIds: ", winnerPlayerIds);
						console.log("winnerPlayerAmount: ", winnerPlayerAmount);

						for (let rp = 0; rp < room.players.length; rp++) {
							const transactionData = await Sys.Game.CashGame.Texas.Services.ChipsServices.getSingleData({ user_id: room.players[rp].id, gameId: room.game.id });
							const totalBetAmount = room.game.roundBets[rp];
							console.log("room.players.id: ", room.players[rp].id);

							if (winnerPlayerIds.indexOf(room.players[rp].id) > -1 && parseFloat(totalBetAmount) > 0) {
								let winnerAmount = 0;
								for (let wp = 0; wp < winnerPlayerIds.length; wp++) {
									if (winnerPlayerIds[wp] == room.players[rp].id) {
										winnerAmount += winnerPlayerAmount[wp]
									}
								}

								console.log("parseFloat(totalBetAmount): ", parseFloat(totalBetAmount));
								console.log("parseFloat(winnerAmount): ", parseFloat(winnerAmount));
								const transactionDetail = await Sys.Game.CashGame.Texas.Services.ChipsServices.getSingleData({ user_id: room.players[rp].id, gameId: room.game.id });

								console.log("transactionDetail: ", transactionDetail);

								if (transactionDetail == null) {
									let traNumber = + new Date()
									let transactionDataWinData = {
										user_id: room.players[rp].id,
										transactionNumber: 'DEP-' + traNumber,
										username: room.players[rp].playerName,
										gameId: room.game.id,
										gameNumber: room.game.gameNumber,
										chips: parseFloat(winnerAmount),
										bet_amount: parseFloat(totalBetAmount),
										afterBalance: parseFloat(room.players[rp].chips),
										previousBalance: (parseFloat(room.players[rp].chips) + parseFloat(totalBetAmount)) - parseFloat(winnerAmount),
										category: 'credit',
										type: 'winner',
										remark: 'Winner for game finished',
										uniqId: room.players[rp].uniqId,
										sessionId: room.players[rp].sessionId
									}
									await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(transactionDataWinData);

									let transactionData = {
										user_id: room.players[rp].id,
										username: room.players[rp].playerName,
										gameId: room.game.id,
										gameNumber: room.game.gameNumber,
										tableId: room.id,
										tableName: room.name,
										chips: parseFloat(winnerAmount),
										previousBalance: (parseFloat(room.players[rp].chips) - parseFloat(winnerAmount)),
										afterBalance: parseFloat(room.players[rp].chips),
										category: 'credit',
										type: 'winner',
										remark: 'winner for game',
										isTournament: 'No',
										isGamePot: 'no'
									}
									console.log("Winner for game: ", transactionData);
									await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionData);
								} else {
									const newChips = parseFloat(transactionDetail.chips) + parseFloat(winnerAmount);
									const previousBalance = parseFloat(transactionDetail.previousBalance) - parseFloat(winnerAmount);
									console.log("transactionDetail exist newChips: ", newChips);
									console.log("transactionDetail exist previousBalance: ", previousBalance);
									await Sys.Game.CashGame.Texas.Services.ChipsServices.updateTransactionData({ _id: transactionDetail._id }, { previousBalance: parseFloat(previousBalance), chips: parseFloat(newChips).toFixed(2) });
								}

								let winnerDetails = {
									user_id: room.players[rp].id,
									username: room.players[rp].playerName,
									bet_amount: parseFloat(totalBetAmount),
									chips: parseFloat(winnerAmount),
								}

								room.game.winnerDetails.push(winnerDetails);

							} else if (winnerPlayerIds.indexOf(room.players[rp].id) == -1 && parseFloat(totalBetAmount) > 0) {
								if (transactionData == null) {
									let traNumber = + new Date()
									let transactionDataWinData = {
										user_id: room.players[rp].id,
										username: room.players[rp].playerName,
										gameId: room.game.id,
										gameNumber: room.game.gameNumber,
										chips: parseFloat(totalBetAmount),
										bet_amount: parseFloat(totalBetAmount),
										afterBalance: parseFloat(room.players[rp].chips),
										previousBalance: parseFloat(room.players[rp].chips) + parseFloat(totalBetAmount),
										category: 'debit',
										type: 'lose',
										remark: 'Lose for game',
										transactionNumber: 'DE-' + traNumber,
										uniqId: room.players[rp].uniqId,
										sessionId: room.players[rp].sessionId
									};

									await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(transactionDataWinData);

									let transactionData = {
										user_id: room.players[rp].id,
										username: room.players[rp].playerName,
										gameId: room.game.id,
										gameNumber: room.game.gameNumber,
										tableId: room.id,
										tableName: room.name,
										chips: parseFloat(0),
										previousBalance: parseFloat(room.players[rp].chips),
										afterBalance: parseFloat(room.players[rp].chips),
										category: 'debit',
										type: 'lose',
										remark: 'Lose for game',
										isTournament: 'No',
										isGamePot: 'no',
										sessionId: room.players[rp].sessionId
									}
									console.log("lose for game: ", transactionData);
									await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionData);
								}
							}
							room.players[rp].chips = +parseFloat(room.players[rp].chips).toFixed(4)
						}

						if (room.currencyType != 'chips') {
							await Sys.Game.CashGame.Texas.Controllers.RoomProcess.rackDeduction(room);
						}

						room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.gameInternalTransactions("AssignWinnerAmount", room, null, null, 0, null);
						room.previousGameId = room.game.id || null;
						room.previousGameNumber = room.game.gameNumber || null;

						let gameFinishedWaitTime = Sys.Config.Texas.gameFinishedPlayerCardWaitTime;
						if (originalGameStatus == 'ForceFinishedFolded') {
							gameFinishedWaitTime = 0;
						}
						setTimeout(async function (room) {

							const messgae = [];
							for (let i = 0; i < room.gameWinners.length; i++) {
								messgae.push({
									playerName: "System",
									message: `${room.gameWinners[i].playerName} won pot ${parseFloat(room.gameWinners[i].amount).toFixed(2)} | ${room.gameWinners[i].winningType}`
								})
							}

							if (messgae.length) {
								Sys.Helper.Poker.sendChatMessage(messgae, Sys.Config.Namespace.CashTexas, room.id);
							}

							let playerData = await Promise.all(room.players.map(async player => {
								let isWinner = room.gameWinners.filter(winner => winner.playerId == player.id);
								let totalBetAmount = isWinner.length > 0 ? isWinner[0]?.amount : getTotalBetAmount(player.id, room.game.history);
								let winningType = isWinner.length > 0 ? isWinner[0]?.winningType : '';
								let bestCards = []

								if (isWinner.length > 0) {
									bestCards = isWinner[0]?.bestCards;
								} else {
									let hand = await Sys.Helper.Poker.getHandRanking(player.cards, room.game.board, room.id);
									bestCards = hand.cards;
									winningType = hand.rank;
								}

								return {
									playerId: player.id,
									playerName: player.playerName,
									cards: player.cards,
									board: room.game.board,
									bestCards: bestCards,
									isWinner: isWinner.length > 0,
									amount: totalBetAmount,
									winningType: winningType,
								}
							}))

							console.log("playerData in Game Finished", playerData);

							Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('GameFinished', {
								winners: room.gameWinners,
								playerDetails: playerData,
								roomId: room.id,
								previousGameNumber: room.previousGameNumber,
								previousGameId: room.previousGameId,
							});

							Sys.Game.CashGame.Texas.Controllers.RoomProcess.saveGameToHistry(room);


							// timeout condition for folded players
							// let gameWinningTime = (room.gameWinners.length * 300) + parseFloat(Sys.Config.Texas.waitBeforeGameReset)
							let gameWinningTime = (room.gameWinners.length * 200) + Sys.Config.Texas.gameFinishedWaitTime;
							if (originalGameStatus == 'ForceFinishedFolded') {
								gameWinningTime = Sys.Config.Texas.gameFinishedWaitTimeForFolded;
							}

							Sys.Timers[room.id] = setTimeout(async function (room) {
								try {
									console.log('<=> Game ResetGame Broadcast ||  Texas GAME-NUMBER [] || ResetGame : ');
									await Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('ResetGame', { roomId: room.id });
									// Check For Sit Out Next Hand. & Remove Player & Check For Bankcrupt
									for (let i = 0; i < room.players.length; i++) {
										if (room.players[i].sitOutNextHand == true) {
											room.gameLosers.push(room.players[i]);
											room.players[i].status = 'Ideal';
											room.players[i].idealTime = (room.players[i].idealTime == null) ? new Date().getTime() : room.players[i].idealTime;
											let idealRemoveAt = (room.players[i].chips > 0) ? 10 : 1; // if bankrupt then will remove in 1 minutes otherwise 10 minutes
											let dueSeconds = await Sys.Helper.Poker.getSecondsDiffDynamic(room.players[i].idealTime, idealRemoveAt);
											console.log("dueSeconds", dueSeconds);
											if (dueSeconds instanceof Error) {
												dueSeconds = 300;
											}
											Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('onIdealPlayer', { 'playerId': room.players[i].id, status: true, roomId: room.id, dueSeconds: dueSeconds, startTime: await dateConvert(room.players[i].idealTime), currentTime: await dateConvert(new Date(Date.now())) });
											// Big Blind Remove So Find New Big Blind Player.
											room.players[i].defaultActionCount = 3;
											room.players[i].oldPlayerLeftTime = new Date();
										}

										// Check For Bankcrupt
										if (room.players[i].extraChips == 0 && room.players[i].chips == 0 && room.players[i].status != 'Left') {
											room.players[i].status = 'Ideal';
											room.players[i].idealTime = (room.players[i].idealTime == null) ? new Date().getTime() : room.players[i].idealTime;
											room.players[i].oldPlayerLeftTime = new Date();
											console.log(`bankrupt player debug log`, room.players[i]);
										}
										if (room.players[i].isKicked == true && room.players[i].kickedTime != null) {
											console.log("player is kicked so remove from the table")
											room.players[i].kickedTime = new Date().getTime();
											room.players[i].status = 'Left';
											Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('PlayerLeft', { 'playerId': room.players[i].id, roomId: room.id });
											if (room.queue == true) {
												room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(room);
												if (room.waitingList.length > 0) {
													Sys.Game.CashGame.Texas.Controllers.RoomProcess.waitingListBroadcast(room);
												}
											}
										}
									}

									// kicked waiting player
									if (room.waitingPlayers.length > 0) {
										for (let j = room.waitingPlayers.length - 1; j >= 0; j--) {
											if (room.waitingPlayers[j].isKicked == true && room.waitingPlayers[j].kickedTime != null) {
												console.log("waitingPlayer is kicked so remove from the table")
												room.waitingPlayers[j].kickedTime = new Date().getTime();
												room.waitingPlayers[j].status = 'Left';
												Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('PlayerLeft', { 'playerId': room.waitingPlayers[j].id, roomId: room.id });
												if (room.queue == true) {
													room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(room);
													if (room.waitingList.length > 0) {
														Sys.Game.CashGame.Texas.Controllers.RoomProcess.waitingListBroadcast(room);
													}
												}
											}
										}
									}

									// oldPlayer
									for (let i = room.players.length - 1; i >= 0; i--) {
										if (room.players[i].status == 'Waiting' && room.players[i].waitForBigBlindCheckbox == true && room.players[i].waitForBigBlindCheckboxValue == true) {
											room.waitingPlayers.push(room.players[i]);
											room.players.splice(i, 1);
										} else {
											if (room.players[i].status == 'Left' || room.players[i].isAllInLefted == true) {
												let removedPlayerID = room.players[i].id;
												if (room.players[i].isAllInLefted == true) {
													room.players[i].status = 'Left';
													Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('PlayerLeft', { 'playerId': room.players[i].id, roomId: room.id });
												}
												room.players[i].sitOutNextHand = false;
												room.players[i].sitOutNextBigBlind = false;
												room.players[i].defaultActionCount = 0;
												room.players[i].isDisplayedCard = false;
												room.players[i].roundRaisedAmount = 0;
												room.players[i].oldPlayerLeftTime = new Date();
												room.players[i].considerLeftedPlayer = false;
												room.players[i].isAlreadyActed = false;
												console.log("Removed Name  : ", room.players[i].playerName, room.players[i].id)

												if (removedPlayerID == room.players[i].id && room.players[i].isAllinPlayersChipsAssigned == false && room.players[i].status == 'Left') {
													await Sys.Game.CashGame.Texas.Controllers.PlayerController.assignCashToPlayers(room, removedPlayerID, false);
													console.log("assignCashToPlayers called and now remove player from room");
												}

												if (removedPlayerID == room.players[i].id && room.players[i].status == 'Left' && room.players[i].isAllinPlayersChipsAssigned == true) {
													if (room.oldPlayers) {
														console.log("in firstttttt")
														const index = room.oldPlayers.findIndex((e) => e.id === room.players[i].id);
														if (index === -1) {
															room.oldPlayers.push(room.players[i].toJson());
														} else {
															console.log("in secondddd", room.players[i])
															room.oldPlayers[index] = room.players[i].toJson();
														}
														console.log("remove player from playerArray in gameFinished", removedPlayerID, room.players[i].id);
														room.players.splice(i, 1);
													} else {
														//console.log("player status changed", room.players[i].id, room.players[i].status, room.game.gameNumber);
														room.oldPlayers.push(room.players[i].toJson());
													}

												}
											}
										}
										// console.log(room.players.length, i)
									}

									if (room.waitingPlayers.length > 0) {
										for (let j = room.waitingPlayers.length - 1; j >= 0; j--) {
											if (room.waitingPlayers[j] && room.waitingPlayers[j].status == 'Left') {
												let removedPlayerID = room.waitingPlayers[j].id;

												room.waitingPlayers[j].sitOutNextHand = false;
												room.waitingPlayers[j].sitOutNextBigBlind = false;
												room.waitingPlayers[j].defaultActionCount = 0;
												room.waitingPlayers[j].isDisplayedCard = false;
												room.waitingPlayers[j].roundRaisedAmount = 0;
												room.waitingPlayers[j].oldPlayerLeftTime = new Date();
												room.waitingPlayers[j].considerLeftedPlayer = false;
												room.waitingPlayers[j].isAlreadyActed = false;
												room.waitingPlayers[j].waitForBigBlindCheckbox = false;
												room.waitingPlayers[j].waitForBigBlindCheckboxValue = false;
												console.log("Removed Name  : ", room.waitingPlayers[j].playerName, room.waitingPlayers[j].id)

												if (removedPlayerID == room.waitingPlayers[j].id && room.waitingPlayers[j].isAllinPlayersChipsAssigned == false && room.waitingPlayers[j].status == 'Left') {
													console.log("assign cash to waiting players from room.waitingPlayers", removedPlayerID);
													await Sys.Game.CashGame.Texas.Controllers.PlayerController.assignCashToWaitingPlayers(room, removedPlayerID, false);
													console.log("assign cash to waiting players from room.waitingPlayers complete");
												}

												if (removedPlayerID == room.waitingPlayers[j].id && room.waitingPlayers[j].status == 'Left' && room.waitingPlayers[j].isAllinPlayersChipsAssigned == true) {
													if (room.oldPlayers) {
														console.log("in firstttttt")
														const index = room.oldPlayers.findIndex((e) => e.id === room.waitingPlayers[j].id);
														if (index === -1) {
															room.oldPlayers.push(room.waitingPlayers[j].toJson());
														} else {
															room.oldPlayers[index] = room.waitingPlayers[j].toJson();
														}
													} else {
														console.log("in secondddd", room.waitingPlayers[j])
														room.oldPlayers.push(room.waitingPlayers[j].toJson());
													}
													console.log("remove WaitingPlayer from playerArray in gameFinished ", removedPlayerID, room.waitingPlayers[j].id);
													room.waitingPlayers.splice(j, 1);
												} else {
													console.log("player status changed", room.waitingPlayers[j].id, room.waitingPlayers[j].status, room.game.gameNumber);
												}

											}
										}
									}
									await module.exports.removeOldPlayersFromRoom(room);
									// remove lefted player also
									room.status = 'Finished';
									room.tempStatus = "inTransit";
									room.allPlayerCurrency = [];
									room.game = null;
									// Game Finished update fold/allin/talked value.
									for (let i = 0; i < room.players.length; i++) {
										room.players[i].folded = false;
										room.players[i].allIn = false;
										room.players[i].talked = false;
										room.players[i].muck = false;
										room.players[i].isSidepot = false;
										room.lastFoldedPlayerIdArray = [];
										room.otherData.isCardDistributed = false;
										room.otherData.isPreventMultipleTurn == false;
										room.otherData.leaveRoom = true;
										room.otherData.isRoundCompleted = false;
										room.players[i].isDisplayedCard = false;
										room.players[i].roundRaisedAmount = 0;
										room.players[i].cards.splice(0, room.players[i].cards.length);
										room.players[i].subscribeTime = new Date();
										room.players[i].isFold = false;
										room.players[i].isCheck = false;
										room.players[i].isCall = false;
										room.players[i].considerLeftedPlayer = false;
										room.players[i].isAlreadyActed = false;
										let playerData = {
											id: room.players[i].id,
											playerName: room.players[i].playerName,
											uniqId: room.players[i].uniqId,
											sessionId: room.players[i].sessionId,
											chips: room.players[i].extraChips ? parseFloat(room.players[i].chips) + parseFloat(room.players[i].extraChips) : parseFloat(room.players[i].chips),
											status: room.players[i].status
										};
										room.allPlayerCurrency.push(playerData);
									}

									for (let i = 0; i < room.waitingPlayers.length; i++) {
										let playerData = {
											id: room.waitingPlayers[i].id,
											playerName: room.waitingPlayers[i].playerName,
											uniqId: room.waitingPlayers[i].uniqId,
											sessionId: room.waitingPlayers[i].sessionId,
											chips: room.waitingPlayers[i].extraChips ? parseFloat(room.waitingPlayers[i].chips) + parseFloat(room.waitingPlayers[i].extraChips) : parseFloat(room.waitingPlayers[i].chips),
											status: room.waitingPlayers[i].status
										};
										room.allPlayerCurrency.push(playerData);
									}
									room.timerStart = false;
									room = await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);

									// timeout condition for folded players
									let waitAfterGameReset = parseFloat(Sys.Config.Texas.waitAfterGameReset);
									if (originalGameStatus == 'ForceFinishedFolded') {
										waitAfterGameReset = parseFloat(Sys.Config.Texas.waitAfterGameResetForFolded);
									}
									console.log("waitAfterGameReset", waitAfterGameReset);
									Sys.Timers[room.id] = setTimeout(async function (room) {
										try {
											console.log("waitAfterGameReset complete");
											room.otherData.leaveRoom = false;

											let roomData = await Sys.Game.CashGame.Texas.Services.RoomServices.getByData({ _id: room.id });
											if (!roomData || !roomData.length || roomData instanceof Error) {
												Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('RoomDeleted', {
													roomId: room.id,
													message: "This table has been deleted!"
												});
												delete Sys.Rooms[room.id];
												return false;
											} else {
												let totalPlayers = 0;
												for (i = 0; i < room.players.length; i++) {
													if (room.players[i].status != 'Left' && room.players[i].status != 'Ideal') {
														totalPlayers++;
													}
												}
												room.status = "Finished";
												room.tempStatus = "inTransit";
												// room.game = null;
												//Bot Player Check Balance

												// let AdminDetail = await Sys.Game.Common.Services.UserServices.getSingleUserData({})
												// await Promise.all(room.players.map(async (e) => {
												// 	if (e.isBot && e.chips < room.smallBlind) {
												// 		console.log("botPlayer in game", e.chips);
												// 		await Sys.Game.CashGame.Texas.Services.PlayerServices.update(
												// 			e.id,
												// 			{
												// 				chips: room.bigBlind * 10
												// 			}
												// 		);
												// 		room.players.forEach((x, index) => {
												// 			if (x.id == e.id) {
												// 				room.players[index].chips = room.bigBlind * 10 + e.chips;
												// 			}
												// 		});

												// 		let transaction = {
												// 			to: e.id,
												// 			from: AdminDetail._id,
												// 			chips: room.bigBlind * 10,
												// 			fromRole: 'admin',
												// 			action: 'add',
												// 			toRole: 'player'
												// 		}
												// 		let response = await Sys.Helper.Poker.Transaction(transaction);

												// 		await Sys.Game.Common.Services.agentServices.insertChipsNoteData({
												// 			requestById: AdminDetail._id,
												// 			requestToId: e.id,
												// 			note: 'Add chip in bot',
												// 			type: 'player'
												// 		});
												// 	}
												// }));


												// open add chips popup if player has chips== 0
												for (let i = 0; i < room.players.length; i++) {

													if (room.players[i].status == 'Ideal' && room.players[i].chips == 0) {
														let minBuyIn = room.bigBlind;
														let maxBuyIn = 0;

														if (room.limit == 'limit') {
															maxBuyIn = room.players[i].chips; // No Limit in Max Buyin Game. // shubham
														} else if (room.limit == 'no_limit') {
															// No Limit
															maxBuyIn = parseFloat(parseFloat(room.bigBlind) * 200);
														} else {
															// Pot Limit
															maxBuyIn = parseFloat(parseFloat(room.bigBlind) * 200);
														}

														console.log("popup open for player ", room.players[i].id);

														let roomPlayer = await Sys.Game.CashGame.Texas.Services.PlayerServices.getOneByData({
															_id: room.players[i].id,
															isBot: true
														})
														if (roomPlayer) {
															Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('PlayerLeft', { 'playerId': room.players[i].id, roomId: room.id });
														}
														if (room.players[i].isBot == true) {
															await Sys.Game.CashGame.Texas.Services.PlayerServices.update(
																room.players[i].id,

																{
																	'botData.isPlaying': false,
																	// status: 'block'
																});
															let data = {
																"roomId": room.id,
																"playerId": room.players[i].id
															};
															await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom(data);
														}

														console.log("room.players[i].autoBuyinAmount", room.players[i].autoBuyinAmount, room.players[i].autoBuyin, room.players[i].chips);

														Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.players[i].socketId).emit('OnOpenBuyInPanel', { 'playerId': room.players[i].id, roomId: room.id, addTo: room.players[i].chips });

													}

													if (room.players[i].chips != 0 && room.players[i].autoBuyinAmount > 0 && room.players[i].autoBuyin && room.players[i].autoBuyinAmount > room.players[i].chips) {
														let player = await Sys.Game.CashGame.Texas.Services.PlayerServices.getOneByData({ _id: room.players[i].id })
														let addTo = room.players[i].autoBuyinAmount - room.players[i].chips;

														if (player && player.walletId.coins >= addTo) {

															let traNumber = + new Date()
															let sessionData = {
																sessionId: room.players[i].sessionId,
																uniqId: room.players[i].uniqId,
																username: room.players[i].playerName,
																chips: room.players[i].chips,
																user_id: room.players[i].id,
																previousBalance: parseFloat(player.walletId.coins),
																afterBalance: parseFloat(player.walletId.coins) - parseFloat(addTo),
																type: "addChips",
																remark: "re-Buyin auto buyin chips",
																transactionNumber: 'DE-' + traNumber,
																category: "debit"
															}
															await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(sessionData);

															room.players[i].chips = parseFloat(room.players[i].chips) + parseFloat(addTo);
															room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastPlayerInfo(room);
														}
													}
												}

												console.log('<===============================>');
												console.log('<=> Ramain Player : <=>', totalPlayers);
												console.log('<===============================>');

												let m_start_date = moment(new Date(Sys.Setting.maintenance.maintenance_start_date)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format("YYYY-MM-DD HH:mm");
												let m_end_date = moment(new Date(Sys.Setting.maintenance.maintenance_end_date)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format("YYYY-MM-DD HH:mm");
												let current_date = moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format("YYYY-MM-DD HH:mm");

												console.log("m_start_date: ", m_start_date);
												console.log("m_end_date: ", m_end_date);
												console.log("current_date: ", current_date);
												let realPlayerLength = 0
												room.players.map(function (obj) {
													if (!obj.isBot && obj.status != 'Ideal' && obj.status != 'Left') {
														realPlayerLength++
													}
												})
												let totalWaitingPlayers = 0;
												for (let i = 0; i < room.waitingPlayers.length; i++) {
													if (room.waitingPlayers[i].status != "Left" && room.waitingPlayers[i].waitForBigBlindCheckbox == true) {
														totalWaitingPlayers++;
													}
												}
												// if ( (current_date >= m_start_date && current_date <= m_end_date && Sys.Setting.maintenance.status == 'active') || Sys.Setting.maintenance.quickMaintenance == "active" ) {
												if (false) {
													room.tempStatus = "Waiting";
													room.otherData.leaveRoom = true;
													Sys.Game.Common.Controllers.RoomController.playerRemoveBySystem(room);
												} else {
													if ((realPlayerLength >= 0 || totalWaitingPlayers > 0) && totalPlayers >= room.minPlayers && room.status != 'Running' && room.timerStart == false) {
														console.log('<===============================>');
														console.log('<=> New Game Starting [] <=>');
														console.log("pgame starting gameFinish room status", room.status);
														console.log("**************************************");
														console.log("game started from gameFinish")
														console.log("**************************************");
														console.log('<===============================>');
														room.tempStatus = "Waiting";
														room.timerStart = true;
														room.StartGame();
													} else {
														let totalWaitingPlayers = 0;
														for (let i = 0; i < room.waitingPlayers.length; i++) {
															if (room.waitingPlayers[i].status != "Left" && room.waitingPlayers[i].waitForBigBlindCheckbox == true) {
																totalWaitingPlayers++;
															}
														}
														console.log("TOTAL WAITING PLAYERS", totalWaitingPlayers, room.players.length, room.players);

														if (totalWaitingPlayers > 0 && totalPlayers == 1) {
															room.players.push(room.waitingPlayers[0]);
															room.waitingPlayers.splice(0, 1);
															console.log("ROOM WAITING PLAYERS", room.waitingPlayers);
															room.tempStatus = "Waiting";
															room.timerStart = true;
															room.StartGame();
														} else if (totalWaitingPlayers > 0 && totalPlayers == 0) {
															for (let i = 0; i < room.waitingPlayers.length; i++) {
																room.waitingPlayers[i].waitForBigBlindCheckbox = false;
																room.waitingPlayers[i].waitForBigBlindCheckboxValue = false;
																room.players.push(room.waitingPlayers[i]);
															}
															room.waitingPlayers = [];
															room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastPlayerInfo(room);
															if (room.queue == true) {
																room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(room);
															}
															for (i = 0; i < room.players.length; i++) {
																if (room.players[i].status != 'Left' && room.players[i].status != 'Ideal') {
																	totalPlayers++;
																}
															}
															console.log("ROOM PLAYERS & WAITING PLAYERS", room.players.length, totalPlayers, room.waitingPlayers.length)
															room.tempStatus = "Waiting";
															let realPlayerLength = 0
															room.players.map(function (obj) {
																if (!obj.isBot && obj.status != 'Ideal' && obj.status != 'Left') {
																	realPlayerLength++
																}
															})
															if (realPlayerLength >= 0 && totalPlayers >= room.minPlayers) {
																room.timerStart = true;
																room.StartGame();
															}
														} else {
															room.tempStatus = "Waiting";
															room.otherData.leaveRoom = true;
															console.log('<===============================>');
															console.log('<=> Not Minimum Player Found So Game not Starting ');
															console.log('<===============================>');
														}

													}
												}
												//Send Table List Update
												Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(room);
											}
										} catch (error) {
											console.log(`Error in game finish 5`, error);
											console.error(`Error in game finish 5`, error, JSON.stringify(room, null, 2));
										}
									}, waitAfterGameReset, room);

								} catch (error) {
									console.log(`Error in game finish 4`, error);
									console.error(`Error in game finish 4`, error, JSON.stringify(room, null, 2));
								}
							}, gameWinningTime, room);

						}, gameFinishedWaitTime, room);

					} catch (error) {
						console.log(`Error in game finish 1`, error);
						console.error(`Error in game finish 1`, error, JSON.stringify(room, null, 2));
					}
				}, runItTwiceTime, room, showCardsPlayerIds);

			}, roundFinishTime, room);

		} catch (e) {
			console.log("Error in game finish:", e);
			console.error("Error in game finish:", e, JSON.stringify(room, null, 2));
		}
	},

	removeOldPlayersFromRoom: async function (room) {
		try {
			if (room.oldPlayers) {
				console.log("oldplayers length", room.oldPlayers.length)
				for (let i = 0; i < room.oldPlayers.length; i++) {
					let oldPlayerLeftTimeDiff = moment.duration(moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).diff(moment(new Date(room.oldPlayers[i].oldPlayerLeftTime)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone))).asMinutes();
					if (oldPlayerLeftTimeDiff > Sys.Config.Texas.oldPlayerLeftTimeInMin) {
						console.log("remove player ", i, room.oldPlayers[i].id);
						room.oldPlayers.splice(i, 1);
						i--;
					}
				}
			}
		} catch (e) {
			console.log("Error in removing oldplayer", e);
			console.error("Error in removing oldplayer", e);
		}
	},

	playerDefaultAction: async function (id) {
		try {
			let absoluteTimeCheck = false;
			console.log('playerDefaultAction called', Sys.Timers[id]);
			clearTimeout(Sys.Timers[id]);
			clearInterval(Sys.Timers[id]);
			let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(id);
			let currentPlayer = room.getCurrentPlayer();
			console.log(`current player in default action`, currentPlayer?.id);
			if (currentPlayer) {
				let maxBet, i;
				maxBet = 0;
				console.log("room.game.bets :", room.game.bets);
				for (i = 0; i < room.game.bets.length; i += 1) {
					if (room.game.bets[i] > maxBet) {
						maxBet = room.game.bets[i];
					} else {
						if (currentPlayer.absoluteTime != null) {
							absoluteTimeCheck = true;
							let playerTimeout = currentPlayer.absoluteTime;
							let removeAt = moment(playerTimeout).add('15', 'minutes')
							if (removeAt < moment()) {
								absoluteTimeCheck = false;
								console.log("absoluteTimeCheck", absoluteTimeCheck);

							}
						}
					}
				}


				// first check for check action and then for fold or lefting the player
				if (room.game.bets[room.currentPlayer] == maxBet) {
					room.check(currentPlayer.id);
				} else {
					if (currentPlayer.absoluteTime != null) {
						if (absoluteTimeCheck == true) {
							currentPlayer.defaultActionCount += 1;
						}
					} else {
						currentPlayer.defaultActionCount += 1;
					}
					if (currentPlayer.defaultActionCount >= 3) {
						currentPlayer.idealTime = (currentPlayer.idealTime == null) ? new Date().getTime() : currentPlayer.idealTime;
						let idealRemoveAt = (currentPlayer.chips > 0) ? 10 : 1; // if bankrupt then will remove in 1 minutes otherwise 10 minutes
						let dueSeconds = await Sys.Helper.Poker.getSecondsDiffDynamic(currentPlayer.idealTime, idealRemoveAt);
						console.log("dueSeconds", dueSeconds);
						if (dueSeconds instanceof Error) {
							dueSeconds = 300;
						}
						Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('onIdealPlayer', { 'playerId': currentPlayer.id, status: true, roomId: room.id, dueSeconds: dueSeconds, startTime: await dateConvert(currentPlayer.idealTime), currentTime: await dateConvert(new Date(Date.now())) });
						currentPlayer.oldPlayerLeftTime = new Date();
						currentPlayer.status = 'Ideal';
						room.fold(currentPlayer.id);
					} else {
						room.fold(currentPlayer.id);
					}
				}
			} else {
				console.error(`Could not find current player while default action in`, room.id);
			}
		} catch (e) {
			console.log("Error in playerDefaultAction", e);
			console.error("Error in playerDefaultAction", e);
		}
	},

	saveGameToHistry: async function (room) {
		try {
			console.log('Save game histry called', room.id);
			const betHistory = []
			room.players = [...new Set(room.players)];
			room.players.forEach(function (player) {
				room.game.players.push(player.toJson())
			})

			room.gameLosers.forEach(function (player) {
				room.game.players.push(player.toJson())
			})

			let endAllPlayerCurrency = []
			for (let i = 0; i < room.players.length; i++) {
				let playerData = {
					id: room.players[i].id,
					playerName: room.players[i].playerName,
					uniqId: room.players[i].uniqId,
					sessionId: room.players[i].sessionId,
					chips: room.players[i].extraChips ? parseFloat(room.players[i].chips) + parseFloat(room.players[i].extraChips) : parseFloat(room.players[i].chips),
					status: room.players[i].status
				}
				endAllPlayerCurrency.push(playerData)
			}
			for (let i = 0; i < room.waitingPlayers.length; i++) {
				let playerData = {
					id: room.waitingPlayers[i].id,
					playerName: room.waitingPlayers[i].playerName,
					uniqId: room.waitingPlayers[i].uniqId,
					sessionId: room.waitingPlayers[i].sessionId,
					chips: room.waitingPlayers[i].extraChips ? parseFloat(room.waitingPlayers[i].chips) + parseFloat(room.waitingPlayers[i].extraChips) : parseFloat(room.waitingPlayers[i].chips),
					status: room.waitingPlayers[i].status
					//  chips:room.waitingPlayers[i].chips,
				}
				endAllPlayerCurrency.push(playerData)
			}
			room.game.rakeDistribution.map(rakeDistribution => {
				let playerData = {
					id: rakeDistribution.playerId,
					playerName: "rake",
					uniqId: "rake",
					sessionId: "rake",
					chips: rakeDistribution.totalRake,
					status: "rale"
					//  chips:room.waitingPlayers[i].chips,
				}
				endAllPlayerCurrency.push(playerData);
			})
			let startGameTotal = 0
			let endGameTotal = 0
			room.game.startAllPlayerCurrency = room.allPlayerCurrency;
			room.game.endAllPlayerCurrency = endAllPlayerCurrency
			room.allPlayerCurrency.forEach(element => { startGameTotal += parseFloat(element.chips) });
			room.game.endAllPlayerCurrency.forEach(element => { endGameTotal += parseFloat(element.chips) });
			console.log("starting and ending currency before save game :", parseFloat(endGameTotal) !== parseFloat(startGameTotal), parseFloat(endGameTotal), parseFloat(startGameTotal))
			if (parseFloat(endGameTotal) !== parseFloat(startGameTotal)) {
				let errorLog = {
					gameNumber: room.game.gameNumber,
					gameTotalChips: parseFloat(startGameTotal) - parseFloat(endGameTotal),
					winners: room.game.winners,
					pot: room.game.pot,
					roomId: room.game.roomId,
					rakePercenage: room.game.rakePercenage,
					gameId: room.game.id,
					endGameTotal: endGameTotal,
					startGameTotal: startGameTotal,
					remark: "in game start game and end game issue"
				}
				console.log("error on game", errorLog);
				Sys.Game.CashGame.Texas.Services.ChipsServices.createErrorLog(errorLog);
			}
			room.game.winners = room.gameWinners; // Just Push Winner.

			return await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
		} catch (e) {
			console.log("Error while saving game:", e);
			console.error("Error while saving game:", e, JSON.stringify(room, null, 2));
			throw new Error(e?.message || "Error while saving game.");
		}
	},

	calculateRake: async function (room) {
		try {
			console.log('Calculating rake for game')
			let rackAmount = room.rackAmount;
			let rakeByPercent = 0;
			if (room.rackPercent > 0) {
				rakeByPercent = parseFloat(room.game.pot * (room.rackPercent / 100))
			}
			if (rackAmount > rakeByPercent || rackAmount == 0) {
				rackAmount = rakeByPercent;
			}
			rakeByPercent = ((rackAmount / room.game.pot) * 100);
			let adminChips = 0
			for (let i = 0; i < room.gameWinners.length; i++) {
				let commission = parseFloat(room.gameWinners[i].chips * (rakeByPercent / 100));
				adminChips += commission;
				room.gameWinners[i].chips -= parseFloat(commission)
				room.getPlayerById(room.gameWinners[i].playerId).chips -= commission;
			}
			console.log('Admin User got : ' + adminChips + ' Chips')
			return await Sys.Game.CashGame.Texas.Services.RoomServices.update(room)

		} catch (e) {
			console.log("Error in claculate rake:", e);
			console.error("Error in claculate rake:", e);
			return false;
		}
	},

	sitOutNextHand: async function (data) {
		try {
			console.log("=================================================================");
			console.log("sitOutNextHand->", data);
			console.log("=================================================================");
			if (!data.roomId) {
				return {
					status: 'fail',
					result: null,
					message: "Room Not Found",
					statusCode: 401
				};
			}
			const room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(data.roomId);
			if (!room) {
				return {
					status: 'fail',
					result: null,
					message: "Room Not Found",
					statusCode: 401
				};
			}

			for (let i = 0; i < room.players.length; i++) {
				if (room.players[i].id == data.playerId && room.players[i].status != 'Left') {
					room.players[i].sitOutNextHand = data.actionValue;
					await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
					break;
				}
			}
			return {
				status: 'success',
				result: null,
				message: "Player Updated",
				statusCode: 200
			};
		} catch (error) {
			console.log("Error in SitOut next hand:", error);
			console.error("Error in SitOut next hand:", error);
			return {
				status: 'fail',
				result: null,
				message: "Something went wrong.",
				statusCode: 500
			};
		}
	},

	sitOutNextBigBlind: async function (data) {
		try {
			console.log("=================================================================");
			console.log("sitOutNextBigBlind->", data);
			console.log("=================================================================");
			if (!data.roomId) {
				return {
					status: 'fail',
					result: null,
					message: "Room Not Found",
					statusCode: 401
				};
			}
			const room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(data.roomId);
			if (!room) {
				return {
					status: 'fail',
					result: null,
					message: "Room Not Found",
					statusCode: 401
				};
			}

			for (let i = 0; i < room.players.length; i++) {
				if (room.players[i].id == data.playerId && room.players[i].status != 'Left') {
					console.log(`${room.players[i].playerName} updated sit out next big blind.`)
					room.players[i].sitOutNextBigBlind = data.actionValue;
					await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
					break;
				}
			}
			return {
				status: 'success',
				result: null,
				message: "Player Updated",
				statusCode: 200
			};
		} catch (error) {
			console.log("Error in SitOut next big blind:", error);
			console.error("Error in SitOut next big blind:", error);
			return {
				status: 'fail',
				result: null,
				message: "Something went wrong.",
				statusCode: 500
			};
		}
	},

	extraTimer: async function (data) {
		try {
			console.log("=================================================================");
			console.log("extraTimer->", data);
			console.log("=================================================================");

			let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(data.roomId);
			if (!room) {
				return {
					status: 'fail',
					result: null,
					message: "Room Not Found",
					statusCode: 401
				};
			}

			const player = room.players.find((player) => (player.id === data.playerId && player.status === "Playing" && player.extraTimer > 0));
			if (!player) {
				return {
					status: 'fail',
					result: null,
					message: "Could not claim extra time.",
					statusCode: 401
				};
			}

			player.isExtraTimeActive = true;

			await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
			return {
				status: 'success',
				result: null,
				message: "Player Updated",
				statusCode: 200
			};
		} catch (error) {
			console.log("Error in extraTimer:", error);
			console.error("Error in extraTimer:", error);
			return {
				status: 'fail',
				result: null,
				message: "Something went wrong.",
				statusCode: 500
			};
		}
	},


	broadcastPlayerInfo: async function (room) {
		try {
			let playerInfoDummy = [];
			// Just Send Player Info for Remainig Player
			console.log("total players in array", room.players.length);
			console.log("total waiting players in array", room.waitingPlayers.length);
			let absoluteTimeCheck = false;
			for (let i = 0; i < room.players.length; i++) {
				console.log("broadcastPlayerInfo player", room.players[i].id, room.players[i].playerName, room.players[i].absoluteTime);
				if (room.players[i].absoluteTime) {
					absoluteTimeCheck = true;
					let playerTimeout = room.players[i].absoluteTime;
					let removeAt = moment(playerTimeout).add('15', 'minutes');
					console.log("removeAt", removeAt);
					console.log("moment()", moment());
					console.log("removeAt > moment()", removeAt < moment());
					if (removeAt < moment()) {
						room.players[i].absoluteTime = null;
						absoluteTimeCheck = false;
					}
				} else {
					room.players[i].absoluteTime = null;
					absoluteTimeCheck = false;
				}
				if (room.players[i].status != 'Left') {
					console.log(`room.players[${i}].avatar :`, room.players[i].avatar);
					let bets = 0;
					if (room.game != null) {
						console.log("player roundbets", room.game.bets[i]);
						bets = room.game.bets[i] || 0;
					}

					let dueSeconds = 0;
					if (room.players[i].idealTime) {
						let idealRemoveAt = (room.players[i].chips > 0) ? 10 : 1; // if bankrupt then will remove in 1 minutes otherwise 10 minutes
						dueSeconds = await Sys.Helper.Poker.getSecondsDiffDynamic(room.players[i].idealTime, idealRemoveAt);
						console.log("dueSeconds", dueSeconds);
						if (dueSeconds instanceof Error) {
							dueSeconds = (idealRemoveAt * 60);
						}
					}

					let playerInfoObj = {
						id: room.players[i].id,
						status: room.players[i].status,
						username: room.players[i].playerName,
						chips: parseFloat(room.players[i].chips),
						appId: room.players[i].appid,
						avatar: room.players[i].avatar,
						characterName: room.players[i].characterData.name,
						profilePicUrl: room.players[i].profilePicUrl,
						fb_avatar: room.players[i].fb_avatar,
						folded: room.players[i].folded,
						allIn: room.players[i].allIn,
						seatIndex: room.players[i].seatIndex,
						startTime: room.players[i].idealTime ? await dateConvert(room.players[i].idealTime) : null,
						currentTime: room.players[i].idealTime ? await dateConvert(new Date(Date.now())) : null,
						idealPlayer: (parseFloat(room.players[i].defaultActionCount) >= 3) ? true : false,
						absoluteTimeCurrentTime: room.players[i].absoluteTime ? await dateConvert(new Date(Date.now())) : null,
						absoluteTimeSartTime: room.players[i].absoluteTime ? await dateConvert(room.players[i].absoluteTime) : null,
						absolute: absoluteTimeCheck,
						dueSeconds: dueSeconds,
						betAmount: bets,
						longitude: room.players[i].longitude,
						latitude: room.players[i].latitude,
						isSuperPlayer: room.players[i].isSuperPlayer,
						isCardsSeen: room.players[i].cardSeen,
						muck: room.players[i].muck,
						waitForBigBlindData: {
							waitForBigBlindCheckbox: room.players[i].waitForBigBlindCheckbox,
							waitForBigBlindCheckboxValue: room.players[i].waitForBigBlindCheckboxValue
						},
						runItTwice: room.players[i].runItTwice,
						avatarDetails: room.players[i].characterData
					};
					if (room.players[i].status != 'Ideal' && (room.players[i].status != 'Playing' || (room.players[i].folded == true) || room.status != 'Running')) {
						playerInfoObj.idealPlayer = false;
					}
					playerInfoDummy.push(playerInfoObj);
				}
			}
			for (let i = 0; i < room.waitingPlayers.length; i++) {
				console.log("broadcastPlayerInfo waitingPlayer", room.waitingPlayers[i].id, room.waitingPlayers[i]?.playerName);
				if (room.waitingPlayers[i].status != 'Left') {
					console.log(`room.waitingPlayers[${i}].avatar :`, room.waitingPlayers[i].avatar);

					let playerInfoObj = {
						id: room.waitingPlayers[i].id,
						status: room.waitingPlayers[i].status,
						username: room.waitingPlayers[i].playerName,
						chips: parseFloat(room.waitingPlayers[i].chips),
						appId: room.waitingPlayers[i].appid,
						avatar: room.waitingPlayers[i].avatar,
						characterName: room.waitingPlayers[i].characterData.name,
						profilePicUrl: room.waitingPlayers[i].profilePicUrl,
						fb_avatar: room.waitingPlayers[i].fb_avatar,
						folded: room.waitingPlayers[i].folded,
						allIn: room.waitingPlayers[i].allIn,
						seatIndex: room.waitingPlayers[i].seatIndex,
						idealPlayer: (parseFloat(room.waitingPlayers[i].defaultActionCount) >= 3) ? true : false,
						betAmount: 0,
						longitude: room.waitingPlayers[i].longitude,
						latitude: room.waitingPlayers[i].latitude,
						isSuperPlayer: room.waitingPlayers[i].isSuperPlayer,
						isCardsSeen: room.waitingPlayers[i].cardSeen,
						muck: room.waitingPlayers[i].muck,
						waitForBigBlindData: {
							waitForBigBlindCheckbox: room.waitingPlayers[i].waitForBigBlindCheckbox,
							waitForBigBlindCheckboxValue: room.waitingPlayers[i].waitForBigBlindCheckboxValue
						},
						avatarDetails: room.waitingPlayers[i].characterData
					};
					if (room.waitingPlayers[i].status != 'Ideal' && (room.waitingPlayers[i].status != 'Playing' || (room.waitingPlayers[i].folded == true) || room.status != 'Running')) {
						playerInfoObj.idealPlayer = false;
					}
					playerInfoDummy.push(playerInfoObj);
				}
			}
			console.log("while sending broadcast roomdata broadcast", playerInfoDummy.length);
			let dealerPlayerId = '';
			let sidePot = [];
			let gameMainPot = [];

			if (room.status == 'Running' || playerInfoDummy.length >= 2) {
				dealerPlayerId = room.getDealer() ? room.getDealer().id : '';
				if (room.status == 'Running') {
					sidePot = room.game.gamePot;
					gameMainPot = room.game.gameMainPot;
				}
			}
			Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('playerInfoList', {
				playerInfo: playerInfoDummy,
				dealerPlayerId: dealerPlayerId,
				roomId: room.id,
				PlayerSidePot: {
					sidePot: sidePot,
					mainPot: gameMainPot
				}
			});
			return room;
		}
		catch (error) {
			console.log('Error in broadcastPlayerInfo :', error);
			console.error('Error in broadcastPlayerInfo :', error, JSON.stringify(room, null, 2));
			return new Error('Error in broadcastPlayerInfo');
		}
	},


	//Start: rack distribution
	rackDeductionUpdate: async function (roomId, roomName, playerId, gameId, won, rackPercent, totalRack, rackFrom, rackTo, rackFromId, rackToId, gameNumber) {
		try {
			console.log("roomId,roomName,playerId, gameId, won, rackPercent, totalRack, rackFrom, rackTo, rackFromId, rackToId, gameNumber");
			console.log(roomId, roomName, playerId, gameId, won, rackPercent, totalRack, rackFrom, rackTo, rackFromId, rackToId, gameNumber);
			let rackToAfter_balance = 0;
			let rackToBefore_balance = 0;
			if (rackTo == 'admin') {
				let admin = await Sys.Game.Common.Services.UserServices.getSingleUserData({ _id: rackToId });
				if (admin != null && admin != undefined) {
					let updatedUser = await Sys.Helper.Poker.Transaction({ from: rackToId, chips: +parseFloat(totalRack.toFixed(4)).toFixed(4), fromRole: 'admin', action: "deduct", toRole: 'table', walletType: "rakeWallet" });
					console.log("updated admin rake", totalRack);
					rackToAfter_balance = admin.rake_chips + totalRack
					rackToBefore_balance = admin.rake_chips

				}
			} else {
				let agent = await Sys.Game.Common.Services.agentServices.getSingleAgentData({ _id: rackToId });
				if (agent.rake_chips == undefined) {
					agent.rake_chips = 0.00;
				}
				let updatedAgent = await Sys.Helper.Poker.Transaction({ from: rackToId, chips: +parseFloat(totalRack.toFixed(4)).toFixed(4), fromRole: 'agent', action: "deduct", toRole: 'table', walletType: "rakeWallet" });
				console.log("updated agent rake", totalRack);
				rackToAfter_balance = updatedAgent.details.rake_chips + totalRack
				rackToBefore_balance = updatedAgent.details.rake_chips;

			}
			let traNumber = + new Date()
			await Sys.App.Services.RackHistoryServices.insertData({
				'player': playerId,
				'game': gameId,
				'gameNumber': gameNumber,
				'rackFromId': rackFromId,
				'rackToId': rackToId,
				'rackFrom': rackFrom,
				'rackTo': rackTo,
				'won': eval(parseFloat(won).toFixed(4)),
				'rackPercent': rackPercent,
				'transactionNumber': 'DEP-' + traNumber,
				'totalRack': eval(parseFloat(totalRack).toFixed(4)),
				'createdAt': new Date(),
				'rackToAfter_balance': rackToAfter_balance.toFixed(4),
				'rackToBefore_balance': rackToBefore_balance.toFixed(4),
				'rakeChips': true,
				'type': "rake"
			});
		} catch (e) {
			console.log("Error in RackDeduction Update", e);
			console.error("Error in RackDeduction Update", e);
		}
	},
	//End: rack distribution

	rackDeduction: async function (room) {
		try {
			console.log("rack called ");
			let totalRackOfTheGame = 0;
			let ExtraRackDeduction = 0;
			let totalAffiliateDeduction = 0;
			let deductRack = true;
			if (room.game.board.length == 0) {
				deductRack = false;
			}
			console.log("deduct rack or not: ", deductRack);
			if (deductRack) {
				let rack = await Sys.Setting;
				// rake cap
				let stack = room.smallBlind + "/" + room.bigBlind;
				console.log("stackkkk", stack)
				let capData = await Sys.Game.CashGame.Texas.Services.ChipsServices.getCapByData({ stack: stack });
				console.log("capData", capData);
				if (capData.length > 0) {
					let playingPlayers = room.otherData.playingPlayer;

					console.log("playing player", playingPlayers);

					let totalWinningAmount = 0;
					for (let i = 0; i < room.gameWinners.length; i++) {
						totalWinningAmount += room.gameWinners[i].amount;
					}
					if (totalWinningAmount > 0) {
						room.game.rakeCap = []
						totalRackOfTheGame = parseFloat((parseFloat(totalWinningAmount) * parseFloat(capData[0].rake)) / 100);
						console.log("totalRackOfTheGame", totalRackOfTheGame);

						let rakeCapAmount = 0;
						if (playingPlayers == 2) {
							rakeCapAmount = capData[0].player2Cap;
						} else if (playingPlayers > 2 && playingPlayers <= 4) {
							rakeCapAmount = capData[0].player3Cap;
						} else {
							rakeCapAmount = capData[0].player5Cap;
						}
						console.log("rakeCapAmount", rakeCapAmount);

						if (totalRackOfTheGame > rakeCapAmount) {
							totalRackOfTheGame = rakeCapAmount;
						}
						console.log("totalRackOfTheGame After", totalRackOfTheGame);
						capData[0].totalRackOfGame = totalRackOfTheGame
						room.game.rakeCap.push(capData[0])

						if (totalRackOfTheGame > 0) {
							for (let i = 0; i < room.gameWinners.length; i++) {
								const winPlayerDetail = await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData({ _id: room.gameWinners[i].playerId });
								room.gameWinners[i].amount = parseFloat(room.gameWinners[i].amount);
								console.log("*******************Rack**********************")
								console.log("playerId", room.gameWinners[i].playerId);
								console.log("game id", room.game.id, room.game.gameNumber)
								console.log("won amount", room.gameWinners[i].amount)
								console.log("*******************Rack***********************")

								let totalRackDeductionWinner = parseFloat((parseFloat(room.gameWinners[i].amount) * parseFloat(totalRackOfTheGame)) / totalWinningAmount);
								ExtraRackDeduction = parseFloat((parseFloat(room.gameWinners[i].amount) * parseFloat(Sys.Setting.adminExtraRakePercentage)) / 100);

								//cut affiliate rake
								let affiliateRake = 0;
								if (winPlayerDetail.affiliatePercent) {
									affiliateRake = parseFloat((parseFloat(room.gameWinners[i].amount) * parseFloat(winPlayerDetail.affiliatePercent)) / 100);
								}

								room.gameWinners[i].rackAmount = totalRackDeductionWinner + ExtraRackDeduction + affiliateRake;
								room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) - parseFloat(ExtraRackDeduction));

								let adminData = await Sys.Game.Common.Services.UserServices.getSingleUserData();
								await Sys.Game.Common.Services.UserServices.findOneAndUpdate({ _id: adminData.id }, { $inc: { extraRakeChips: +ExtraRackDeduction.toFixed(4) } });
								let data = {}
								data.playerId = "Admin Chips"
								data.totalRake = ExtraRackDeduction
								data.agentId = adminData.id
								data.role = "admin"
								data.level = 1
								data.email = "admin"
								data.rackPercent = Sys.Setting.adminExtraRakePercentage
								data.adminChips = true
								room.game.rakeDistribution.push(data);

								if (affiliateRake) {
									let data2 = {}
									data2.playerId = room.gameWinners[i].playerId
									data2.totalRake = affiliateRake
									data2.agentId = "affiliate"
									data2.role = "affiliate"
									data2.level = 1
									data2.email = "affiliate"
									data2.rackPercent = winPlayerDetail.affiliatePercent
									data2.affiliateChips = true
									room.game.rakeDistribution.push(data2);
								}


								console.log("total rack deduction", totalRackDeductionWinner, winPlayerDetail.affiliatePercent, affiliateRake, ExtraRackDeduction, rack, room.gameWinners[i].chips)
								for (let j = i; j < room.gameWinners.length; j++) {
									if (room.gameWinners[i].playerId == room.gameWinners[j].playerId) {
										room.gameWinners[j].chips -= parseFloat(totalRackDeductionWinner + ExtraRackDeduction + affiliateRake);
									}
								}

								console.log("room.gameWinners[i].chips:  ", room.gameWinners[i].chips);

								console.log("winPlayerDetail: ", winPlayerDetail?._id, winPlayerDetail?.username);
								if (winPlayerDetail != null) {
									const transactionDetail = await Sys.Game.CashGame.Texas.Services.ChipsServices.getSingleData({ user_id: room.gameWinners[i].playerId, gameId: room.game.id });
									console.log("rake deduction transactionDetail: ", transactionDetail);
									if (transactionDetail != null) {
										const newafterBalance = parseFloat(transactionDetail.afterBalance) - parseFloat(totalRackDeductionWinner + ExtraRackDeduction + affiliateRake);
										const newChips = parseFloat(transactionDetail.chips) - parseFloat(totalRackDeductionWinner + ExtraRackDeduction + affiliateRake);
										console.log("newafterBalance: ", newafterBalance);
										console.log("newChips: ", newChips);
										await Sys.Game.CashGame.Texas.Services.ChipsServices.updateTransactionData({ user_id: room.gameWinners[i].playerId, gameId: room.game.id }, { afterBalance: parseFloat(newafterBalance), chips: parseFloat(newChips) });
									}

								}

								console.log("after deduction chips winner array", room.gameWinners);
								console.log("Winners Chips after rack Deduction", room.gameWinners[i].playerId, room.gameWinners[i].chips)
								Sys.Log.info('-----------Game Id-----------: ' + room.game.id, room.game.gameNumber);
								Sys.Log.info('Winners Chips after rack Deduction : ' + room.gameWinners[i].playerId + 'winning final:' + room.gameWinners[i].chips);

								const gamePortData = await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.getSingleData({ isGamePot: 'no', type: 'winner', user_id: room.gameWinners[i].playerId, gameId: room.game.id });
								if (gamePortData != null) {
									const currentTotalChips = (parseFloat(gamePortData.afterBalance) - parseFloat(totalRackDeductionWinner + ExtraRackDeduction + affiliateRake));
									const transactionDataPot = {
										user_id: room.gameWinners[i].playerId,
										username: room.gameWinners[i].playerName,
										gameId: room.game.id,
										gameNumber: room.game.gameNumber,
										tableId: room.id,
										tableName: room.name,
										chips: parseFloat(totalRackDeductionWinner),
										previousBalance: parseFloat(gamePortData.afterBalance),
										afterBalance: parseFloat(currentTotalChips),
										category: 'debit',
										type: 'rake',
										remark: 'Rake Deduct',
										isTournament: 'No',
										isGamePot: 'no'
									}
									await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionDataPot);
								}
								const winData = room.game.winnerDetails.find(p => p.user_id == room.gameWinners[i].playerId);
								if (winData) {
									winData.rackAmount = parseFloat(totalRackDeductionWinner + ExtraRackDeduction + affiliateRake)
								}
								room.getPlayerById(room.gameWinners[i].playerId).chips -= parseFloat(totalRackDeductionWinner + ExtraRackDeduction + affiliateRake);
								totalAffiliateDeduction += affiliateRake;
							}
						}

					}

				} else {
					for (let i = 0; i < room.gameWinners.length; i++) {
						const winPlayerDetail = await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData({ _id: room.gameWinners[i].playerId });
						console.log("winPlayerDetail: ", winPlayerDetail?._id, winPlayerDetail?.username);

						room.gameWinners[i].amount = parseFloat(room.gameWinners[i].amount);
						console.log("*******************Rack**********************")
						console.log("playerId", room.gameWinners[i].playerId);
						console.log("game id", room.game.id, room.game.gameNumber)
						console.log("won amount", room.gameWinners[i].amount)
						console.log("*******************Rack***********************")

						let totalRackDeductionWinner = parseFloat((parseFloat(room.gameWinners[i].amount) * parseFloat(Sys.Setting.rakePercenage)) / 100);
						ExtraRackDeduction = parseFloat((parseFloat(room.gameWinners[i].amount) * parseFloat(Sys.Setting.adminExtraRakePercentage)) / 100);

						//cut affiliate rake
						let affiliateRake = 0;
						if (winPlayerDetail.affiliatePercent) {
							affiliateRake = parseFloat((parseFloat(room.gameWinners[i].amount) * parseFloat(winPlayerDetail.affiliatePercent)) / 100);
						}
						room.gameWinners[i].rackAmount = totalRackDeductionWinner + ExtraRackDeduction + affiliateRake;
						room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) - parseFloat(ExtraRackDeduction));
						let adminData = await Sys.Game.Common.Services.UserServices.getSingleUserData();
						await Sys.Game.Common.Services.UserServices.findOneAndUpdate({ _id: adminData.id }, { $inc: { extraRakeChips: +ExtraRackDeduction.toFixed(4) } });
						let data = {}
						data.playerId = "Admin Chips"
						data.totalRake = ExtraRackDeduction
						data.agentId = adminData.id
						data.role = "admin"
						data.level = 1
						data.email = "admin"
						data.rackPercent = Sys.Setting.adminExtraRakePercentage
						data.adminChips = true
						room.game.rakeDistribution.push(data);

						if (affiliateRake) {
							let data2 = {}
							data2.playerId = room.gameWinners[i].playerId
							data2.totalRake = affiliateRake
							data2.agentId = "affiliate"
							data2.role = "affiliate"
							data2.level = 1
							data2.email = "affiliate"
							data2.rackPercent = winPlayerDetail.affiliatePercent
							data2.affiliateChips = true
							room.game.rakeDistribution.push(data2);
						}


						console.log("total rack deduction", totalRackDeductionWinner, winPlayerDetail.affiliatePercent, affiliateRake, ExtraRackDeduction, rack, room.gameWinners[i].chips)

						for (let j = i; j < room.gameWinners.length; j++) {
							if (room.gameWinners[i].playerId == room.gameWinners[j].playerId) {
								room.gameWinners[j].chips -= parseFloat(totalRackDeductionWinner + ExtraRackDeduction + affiliateRake);
							}
						}

						console.log("room.gameWinners[i].chips:  ", room.gameWinners[i].chips);

						if (winPlayerDetail != null) {
							const transactionDetail = await Sys.Game.CashGame.Texas.Services.ChipsServices.getSingleData({ user_id: room.gameWinners[i].playerId, gameId: room.game.id });

							console.log("rake deduction transactionDetail: ", transactionDetail);
							if (transactionDetail != null) {
								const newafterBalance = parseFloat(transactionDetail.afterBalance) - parseFloat(totalRackDeductionWinner + ExtraRackDeduction + affiliateRake);
								const newChips = parseFloat(transactionDetail.chips) - parseFloat(totalRackDeductionWinner + ExtraRackDeduction + affiliateRake);
								console.log("newafterBalance: ", newafterBalance);
								console.log("newChips: ", newChips);
								await Sys.Game.CashGame.Texas.Services.ChipsServices.updateTransactionData({ user_id: room.gameWinners[i].playerId, gameId: room.game.id }, { afterBalance: parseFloat(newafterBalance), chips: parseFloat(newChips) });
							}

						}

						console.log("after deduction chips winner array", room.gameWinners);
						console.log("Winners Chips after rack Deduction", room.gameWinners[i].playerId, room.gameWinners[i].chips)
						Sys.Log.info('-----------Game Id-----------: ' + room.game.id, room.game.gameNumber);
						Sys.Log.info('Winners Chips after rack Deduction : ' + room.gameWinners[i].playerId + 'winning final:' + room.gameWinners[i].chips);
						const winData = room.game.winnerDetails.find(p => p.user_id == room.gameWinners[i].playerId);
						if (winData) {
							winData.rackAmount = parseFloat(totalRackDeductionWinner + ExtraRackDeduction + affiliateRake)
						}
						room.getPlayerById(room.gameWinners[i].playerId).chips -= parseFloat(totalRackDeductionWinner + ExtraRackDeduction + affiliateRake);
						const gamePortData = await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.getSingleData({ isGamePot: 'no', type: 'winner', user_id: room.gameWinners[i].playerId, gameId: room.game.id });
						if (gamePortData != null) {

							const currentTotalChips = (parseFloat(gamePortData.afterBalance) - parseFloat(totalRackDeductionWinner + ExtraRackDeduction));
							const transactionDataPot = {
								user_id: room.gameWinners[i].playerId,
								username: room.gameWinners[i].playerName,
								gameId: room.game.id,
								gameNumber: room.game.gameNumber,
								tableId: room.id,
								tableName: room.name,
								chips: parseFloat(totalRackDeductionWinner),
								previousBalance: parseFloat(gamePortData.afterBalance),
								afterBalance: parseFloat(currentTotalChips),
								category: 'debit',
								type: 'rake',
								remark: 'Rake Deduct',
								isTournament: 'No',
								isGamePot: 'no'
							}
							await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionDataPot);
						}
						totalRackOfTheGame += totalRackDeductionWinner;
						totalAffiliateDeduction += affiliateRake;
					}
				}

			} else {
				console.log("dont cut rake");
			}

			console.log("Totalrackofthegame", totalRackOfTheGame, room.game.gameNumber);
			console.log("totalAffiliateDeduction", totalAffiliateDeduction, room.game.gameNumber);
			console.log("room.game.roundBets", room.game.roundBets, room.game.gameNumber);
			console.log("Game POT :", room.game.gamePot, room.game.gameNumber);
			console.log("gameMainPot :", room.game.gameMainPot, room.game.gameNumber);
			console.log("Game REvert Point :", room.game.gameRevertPoint, room.game.gameNumber);

			if (totalRackOfTheGame > 0) {
				let gameBet = [];
				let totalBetAmount = room.game.roundBets.reduce((a, b) => a + b, 0)
				let arr = []
				room.gameWinners.map(z => {
					arr.push(z.playerId)
				})
				arr = [...new Set(arr)]
				room.gameWinners
				for (let index = 0; index < room.game.roundBets.length; index++) {
					if (room.players[index]) {
						let gamePlayers = {}

						gamePlayers.playerId = room.players[index].id
						gamePlayers.chips = room.players[index].chips
						gamePlayers.rakeAmount = room.game.roundBets[index] / totalBetAmount * totalRackOfTheGame;
						gameBet.push(gamePlayers)
					}
				}
				if (room.gameWinners) {
					await Sys.Game.CashGame.Texas.Services.PlayerTransectionHistoryService.insertPlayerTransectionHistrory(
						{
							gameId: room.game.id,
							gameNumber: room.game.gameNumber,
							gameBetPlayer: gameBet,
							rack: Sys.Setting.rakePercenage,
							winPlayerDetails: room.gameWinners,
							totalRackDeductionWinner: totalRackOfTheGame + ExtraRackDeduction + totalAffiliateDeduction,
							type: 'rake',
							remark: "rake cut"
						}
					);
				}
				let totalOfRoundBets = 0;
				let allAgentsRole = ['player'];

				let tempRoundBets = room.game.roundBets.slice();
				console.log("tempRoundBets 2", tempRoundBets)
				tempRoundBets.sort(function (a, b) {
					return a - b;
				});
				console.log("sorted tempRoundBets", tempRoundBets, tempRoundBets[(tempRoundBets.length) - 1], tempRoundBets[(tempRoundBets.length) - 2])
				if (tempRoundBets[(tempRoundBets.length) - 1] > tempRoundBets[(tempRoundBets.length) - 2]) {
					console.log("indexOFFFF", room.game.roundBets.indexOf(tempRoundBets[(tempRoundBets.length) - 1]), "test", tempRoundBets[(tempRoundBets.length) - 1])
					room.game.roundBets[room.game.roundBets.indexOf(tempRoundBets[(tempRoundBets.length) - 1])] = tempRoundBets[(tempRoundBets.length) - 2];
					tempRoundBets[(tempRoundBets.length) - 1] = tempRoundBets[(tempRoundBets.length) - 2];
				}
				console.log("roundbetss", room.game.roundBets);
				totalOfRoundBets = parseFloat((tempRoundBets.reduce((a, b) => a + b, 0)).toFixed(4));

				console.log("sorted tempRoundBets aftercalculation", tempRoundBets);
				console.log("totalofrounsbets", totalOfRoundBets);
				for (let rp = 0; rp < room.players.length; rp++) {
					if ((room.players[rp].status === 'Playing') || (room.players[rp].folded == true && room.game.roundBets[rp] > 0) || (room.players[rp].considerLeftedPlayer == true && room.game.roundBets[rp] > 0) || (room.players[rp].status === 'Left' && room.game.roundBets[rp] > 0) || (room.players[rp].status === 'Ideal' && room.game.roundBets[rp] > 0) || (room.players[rp].isAllInLefted == true && room.game.roundBets[rp] > 0)) {
						console.log("player name and roundbets", room.players[rp].playerName, room.game.roundBets[rp]);

						let totalRackDeduction = parseFloat(((room.game.roundBets[rp] / totalOfRoundBets) * totalRackOfTheGame));
						console.log("totalRackDeduction", room.players[rp].playerName, totalRackDeduction)

						if (totalRackDeduction > 0) {
							let player = await Sys.Game.CashGame.Texas.Services.PlayerServices.getOneByData({ _id: room.players[rp].id });
							console.log("inside rack", player.username, player.agentRole, player.agentId);
							let allAgentsFromToIds = [];
							if (player.agentId != '' && player.agentId != null && player.agentId != undefined) {
								let agentRoleId = {};
								if (player.agentRole == 'admin') {
									agentRoleId.level = 1;
								} else {
									agentRoleId = await Sys.Game.Common.Services.agentServices.getSingleAgentData({ _id: player.agentId }, { level: 1 });
								}

								let allAgents = [player.agentId];
								allAgentsFromToIds = [room.players[rp].id, player.agentId];
								console.log("consoleee", allAgents, allAgentsFromToIds, agentRoleId)


								let allAgentsRackArray = [];
								let finalAllAgentsRackArray = [];
								for (let rd = agentRoleId.level; rd > 0; rd--) {
									if (rd != 1) {
										let agent = await Sys.Game.Common.Services.agentServices.getSingleAgentData({ _id: allAgents[allAgents.length - 1] }, { parentId: 1, commission: 1 });
										console.log("agent in agentRoleId.level", agent);
										allAgents.push(agent.parentId);
										allAgentsRackArray.push(agent.commission)
									}
								}

								console.log("allAgentRackArray", allAgentsRackArray, allAgents);
								let reverseArray = allAgentsRackArray.reverse();
								reverseArray.push(0);
								console.log("reversed array", reverseArray)


								if (reverseArray.length >= 3) {
									for (let i = 0; i < (reverseArray.length - 1); i++) {
										console.log(i);
										finalAllAgentsRackArray.push(reverseArray[i] - reverseArray[i + 1]);
									}
								} else {
									finalAllAgentsRackArray.push(reverseArray[0]);
								}


								finalAllAgentsRackArray.unshift((100 - reverseArray[0]));
								console.log("finalAllAnetArray", finalAllAgentsRackArray);
								allAgents = [player.agentId];
								console.log("all agents 111", allAgents, agentRoleId.level);
								for (let rd = (agentRoleId.level - 1); rd >= 0; rd--) {
									if (rd == 0) {
										console.log("in first")
										let master = await Sys.Game.Common.Services.agentServices.getSingleAgentData({ _id: allAgents[allAgents.length - 1] });

										allAgentsRole.push('admin');
										console.log("rack deduction percentage admin", finalAllAgentsRackArray[rd], totalRackDeduction)
										let tempRackDeduction = parseFloat((totalRackDeduction * finalAllAgentsRackArray[rd]) / 100);
										console.log("tempRackDeduction admin", tempRackDeduction);

										let data = {}
										data.playerId = room.players[rp].id
										data.totalRake = tempRackDeduction
										data.agentId = allAgentsFromToIds[allAgentsFromToIds.length - 1]
										data.role = allAgentsRole[allAgentsRole.length - 1]
										data.email = "admin"
										data.level = 1
										data.rackPercent = finalAllAgentsRackArray[rd]
										room.game.rakeDistribution.push(data);
										room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) - parseFloat(tempRackDeduction));
										await module.exports.rackDeductionUpdate(room.id, room.name, room.players[rp].id, room.game.id, room.game.roundBets[rp], finalAllAgentsRackArray[rd], tempRackDeduction, allAgentsRole[allAgentsRole.length - 2], allAgentsRole[allAgentsRole.length - 1], allAgentsFromToIds[allAgentsFromToIds.length - 2], allAgentsFromToIds[allAgentsFromToIds.length - 1], room.game.gameNumber);
									}
									else {
										console.log("in second", allAgents[allAgents.length - 1])
										let agent = await Sys.Game.Common.Services.agentServices.getSingleAgentData({ _id: allAgents[allAgents.length - 1] });
										allAgents.push(agent.parentId);

										allAgentsRole.push(agent.role + ' ( ' + agent.email + ')');
										console.log("rack deduction percentage", finalAllAgentsRackArray[rd], totalRackDeduction)
										let tempRackDeduction = parseFloat((totalRackDeduction * finalAllAgentsRackArray[rd]) / 100);
										console.log("tempRackDeduction", tempRackDeduction)
										let data = {}
										data.playerId = room.players[rp].id
										data.totalRake = tempRackDeduction
										data.agentId = allAgentsFromToIds[allAgentsFromToIds.length - 1]
										data.role = agent.role
										data.email = agent.email
										data.level = Number(agent.level)
										data.rackPercent = finalAllAgentsRackArray[rd]
										room.game.rakeDistribution.push(data);
										room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) - parseFloat(tempRackDeduction));
										await module.exports.rackDeductionUpdate(room.id, room.name, room.players[rp].id, room.game.id, room.game.roundBets[rp], finalAllAgentsRackArray[rd], tempRackDeduction, allAgentsRole[allAgentsRole.length - 2], allAgentsRole[allAgentsRole.length - 1], allAgentsFromToIds[allAgentsFromToIds.length - 2], allAgentsFromToIds[allAgentsFromToIds.length - 1], room.game.gameNumber);
										allAgentsFromToIds.push(agent.parentId);
									}
								}
							}
							else {
								if (allAgentsFromToIds.length > 0) {
									console.log("Agent not available");
									let playerAgent = await Sys.Game.Common.Services.UserServices.getSingleUserData({});
									console.log("admin rack agent", playerAgent)
									let playerEmail = 'player ( ' + player.email + ')'
									let data = {}
									data.playerId = room.players[rp].id
									data.totalRake = totalRackDeduction
									data.agentId = allAgentsFromToIds[allAgentsFromToIds.length - 1]
									data.role = "player"
									data.email = playerEmail
									data.level = 0
									data.agentRole = "player"
									data.rackPercent = adminRack
									room.game.rakeDistribution.push(data);
									room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) - parseFloat(totalRackDeduction));
									await module.exports.rackDeductionUpdate(room.id, room.name, room.players[rp].id, room.game.id, totalOfRoundBets, adminRack, totalRackDeduction, playerEmail, 'admin', room.players[rp].id, playerAgent._id, room.game.gameNumber);
								}
							}
						}


					} else {

					}
					allAgentsRole = ['player'];
				}
			}

			return await Sys.Game.CashGame.Texas.Services.RoomServices.update(room)

		} catch (e) {
			console.log("Error in Rack Deduction", e);
			console.error("Error in Rack Deduction", e, JSON.stringify(room, null, 2));
			throw new Error(e?.message || "Rack deduction failed.");
		}
	},

	/* SBBB ADDITIONAL FUCNTIONALITY*/
	leftRoomForWaitingPlayers: async function (data) {
		try {
			console.log("LeftRoom Waiting player Data", data);
			if (!data.roomId) {
				return { status: 'fail', result: null, message: "Room Not Found", statusCode: 401 };
			}
			let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(data.roomId);
			if (!room) {
				return { status: 'fail', result: null, message: "Room Not Found", statusCode: 401 };
			}

			//check for user already present //
			let isAllinPlayerWhenLefted = false;
			let leftedPlayerIndexId;
			let isWaiting = false;
			const player = room.waitingPlayers.find(p => p.id === data.playerId && p.status != 'Left' && p.allIn == false);
			if (player) {
				player.idealTime = null;
				player.oldPlayerLeftTime = new Date();
				if (player.allIn == true) {
					isAllinPlayerWhenLefted = true;
				}
				leftedPlayerIndexId = player.id;
				player.sitOutNextHand = false;
				player.sitOutNextBigBlind = false;
				player.defaultActionCount = 0;
				player.considerLeftedPlayer = true;
				if (player.status == "Waiting") {
					isWaiting = true;
				}
				player.status = "Left";
				await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
				console.log("Player Left ", player.id);
				if (player.isAllInLefted == false) {
					Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('PlayerLeft', { 'playerId': player.id, roomId: room.id });
				}
				console.log("----leftedPlayerIndexId-----out", leftedPlayerIndexId);

				let dataPlayer = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(player.id);
				if (dataPlayer && (isWaiting == true || room.status != "Running")) {
					console.log("assign cash to waiting players from room.waitingPlayers", player.id);
					await Sys.Game.CashGame.Texas.Controllers.PlayerController.assignCashToWaitingPlayers(room, player.id, false);
					for (t = 0; t < room.waitingPlayers.length; t++) {
						if (room.waitingPlayers[t].id == player.id && room.waitingPlayers[t].isAllinPlayersChipsAssigned == false) {
							let chips = parseFloat(room.waitingPlayers[t].chips) + parseFloat(room.waitingPlayers[t].extraChips);

							let response = await Sys.Helper.Poker.Transaction({ from: room.waitingPlayers[t].id, chips: +parseFloat(chips).toFixed(4), fromRole: 'player', action: "Add", toRole: 'table', extraChips: parseFloat(room.waitingPlayers[t].extraChips) });
							if (response.status != "success") {
								return new Error(response.message);
							}
							chips = chips + dataPlayer.chips;

							console.log("waiting left player update on chips assign", response, player.id)
							room.waitingPlayers[t].isAllinPlayersChipsAssigned = true;

							console.log("----leftedPlayerIndexId-----", leftedPlayerIndexId);
							room.waitingPlayers[t].extraChips = 0;

							console.log("Waiting player isAllinPlayersChipsAssigned in playerleft", room.waitingPlayers[t].isAllinPlayersChipsAssigned, room.waitingPlayers[t].playerName)
							await Sys.Game.CashGame.Texas.Services.RoomServices.update(room);

							let traNumber = + new Date()
							let sessionData = {
								sessionId: player.sessionId,
								uniqId: player.uniqId,
								user_id: player.id,
								username: dataPlayer.username,
								chips: player.chips,
								previousBalance: parseFloat(chips - player.chips),
								afterBalance: parseFloat(chips),
								type: "leftChips",
								remark: "game left",
								transactionNumber: 'DEP-' + traNumber,
								category: "credit"
							}

							await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(sessionData)
							if (room) {
								let startSessionData = await Sys.Game.CashGame.Texas.Services.ChipsServices.getDatalog({ sessionId: player.sessionId, category: "debit" })
								let SessionCount = await Sys.Game.CashGame.Texas.Services.ChipsServices.countData({ sessionId: player.sessionId, type: { '$in': ['winner', 'lose'] } })
								let profit = parseFloat(player.chips) - parseFloat(startSessionData.chips)
								let lastChips = parseFloat(player.chips)
								let clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult({ club_id: room.id })
								let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex((e => e.table_id == room.id))
								let playerDetailsIndex = clubResultGetData.clubHandsDetails[tableDetailsIndex].players.findIndex(e => e.playerId === player.id)
								clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit = parseFloat(clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit) + parseFloat(profit);
								clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].lastChips = parseFloat(lastChips);
								clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]['hand'] = clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]['hand'] + SessionCount;
								console.log(`Updating club data for ${player.id}`);
								await Sys.Game.Common.Services.clubService.updateClubDataResult({ club_id: room.id }, { clubHandsDetails: clubResultGetData['clubHandsDetails'] })
							}

							let transactionDataLeft = {
								user_id: dataPlayer.id,
								username: dataPlayer.username,
								gameId: room?.game?.id || '',
								gameNumber: room?.game?.gameNumber || '',
								tableId: room.id,
								tableName: room.name,
								chips: (parseFloat(player.chips) + parseFloat(player.extraChips)),
								previousBalance: parseFloat(chips - player.chips),
								afterBalance: parseFloat(chips),
								category: 'credit',
								type: 'entry',
								remark: 'Left',
								isTournament: 'No',
								isGamePot: 'no'
							}
							await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionDataLeft);
							break;
						}
					}

					Sys.Helper.Poker.tableUpdate(room, dataPlayer);
					return { status: 'success', result: room.id, message: "Room Left Sccess", statusCode: 200 };
				} else {
					if (dataPlayer) {
						Sys.Helper.Poker.tableUpdate(room, dataPlayer);
					}
					return { status: 'success', result: null, message: "Room Left Sccessd", statusCode: 401 };
				}
			} else {
				console.log(" No Player Found -----#### ");
				return { status: 'fail', result: null, message: "Player not found", statusCode: 401 };
			}
		} catch (error) {
			console.log(`Error in Left Room for waiting player :`, error);
			console.error(`Error in Left Room for waiting player :`, error);
			return new Error("Error in Left Room");
		}
	},

	gameInternalTransactions: async function (action, room, playerId, totalBet, maxBet, i) {
		try {
			console.log(`gameInternalTransactions called in ${room.id}`, action, playerId, totalBet, maxBet, i);
			if (action == "Bet") {
				room.game.bets[i] = parseFloat(parseFloat(room.game.bets[i]) + parseFloat(totalBet));
				room.players[i].chips = parseFloat(parseFloat(room.players[i].chips) - parseFloat(totalBet));
				room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) + parseFloat(totalBet));
			} else if (action == "Call") {
				room.game.bets[i] = parseFloat(maxBet);
				room.players[i].chips = parseFloat(parseFloat(room.players[i].chips) - parseFloat(totalBet));// Shiv!@#
				room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) + parseFloat(totalBet));
			} else if (action == "AllIn") {
				room.game.bets[i] += parseFloat(totalBet);
				room.players[i].chips = 0;
				room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) + parseFloat(totalBet));
			} else if (action == "AssignWinnerAmount") {
				for (let c = 0; c < room.gameWinners.length; c++) {
					console.log(`rackAmount ${c}`, room.gameWinners[c].rackAmount);
					let actualWinamountPlr = parseFloat(room.gameWinners[c].amount) - parseFloat(room.gameWinners[c].rackAmount)
					let tempGameTotalChips = room.game.gameTotalChips;
					if (tempGameTotalChips > 0) {
						if (tempGameTotalChips >= actualWinamountPlr || (actualWinamountPlr - tempGameTotalChips) <= 0.1) {
							room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) - parseFloat(actualWinamountPlr)).toFixed(4);
						} else {
							console.error("we have a problem in room.game.gameTotalChips, so limit excessive amount from gameWinner amount", room.game.gameTotalChips, actualWinamountPlr, room.gameWinners[c].playerId, room.game.gameNumber);
							let excessiveAmount = (actualWinamountPlr - tempGameTotalChips);
							let errorLog = {
								gameNumber: room.game.gameNumber,
								gameId: room.game.id,
								roomId: room.game.roomId,
								pot: room.game.pot,
								validationType: 'Assigned GameWinner amount after deduction',
								excessAmount: +parseFloat(excessiveAmount).toFixed(4),
								gameTotalChips: room.game.gameTotalChips,
							}
							Sys.Game.CashGame.Texas.Services.ChipsServices.createErrorReportValidationLog(errorLog);

							room.gameWinners[c].chips -= excessiveAmount;
							for (let i = 0; i < room.players.length; i++) {
								if (room.players[i].id == room.gameWinners[c].playerId) {
									room.players[i].chips -= excessiveAmount;
									room.players[i].chips = +parseFloat(room.players[i].chips).toFixed(4);
									break;
								}
							}
							room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) - parseFloat(actualWinamountPlr - excessiveAmount)).toFixed(4);
						}
					} else {
						let errorLog = {
							gameNumber: room.game.gameNumber,
							gameId: room.game.id,
							roomId: room.game.roomId,
							pot: room.game.pot,
							validationType: 'Prevent GameWinner',
							excessAmount: +actualWinamountPlr.toFixed(4),
							gameTotalChips: room.game.gameTotalChips,
						}
						Sys.Game.CashGame.Texas.Services.ChipsServices.createErrorReportValidationLog(errorLog);
						console.error("we have a problem in room.game.gameTotalChips is Negative so we can not assign sidepots", room.game.gameTotalChips, actualWinamountPlr, room.gameWinners[c].playerId, room.game.gameNumber);
					}
					room.gameWinners[c].chips = +parseFloat(room.gameWinners[c].chips).toFixed(4);
				}
				if (room.game.gameTotalChips <= -0.01 || room.game.gameTotalChips >= 0.01) {
					let errorLog = {
						gameNumber: room.game.gameNumber,
						gameTotalChips: room.game.gameTotalChips,
						winners: room.game.winners,
						pot: room.game.pot,
						roomId: room.game.roomId,
						rakePercenage: room.game.rakePercenage,
						gameId: room.game.id,
					}
					console.log("error on game", errorLog);

					//await Sys.Game.CashGame.Texas.Services.ChipsServices.createErrorLog(errorLog);
					Sys.Game.CashGame.Texas.Services.ChipsServices.createErrorLog(errorLog);
				}
			} else if (action == "AssignRevertPointAmount") {
				let isFolded = playerId;
				console.log("isFolded in AssignRevertPointAmount", isFolded);
				for (let h = 0; h < room.game.gameRevertPoint.length; h += 1) {
					let isTransferValidated = true;
					let tempGameTotalChips = room.game.gameTotalChips;

					if ((room.game.gameRevertPoint[h].amount - tempGameTotalChips) > 0.1) {
						isTransferValidated = false;
						let errorLog = {
							gameNumber: room.game.gameNumber,
							gameId: room.game.id,
							roomId: room.game.roomId,
							pot: room.game.pot,
							validationType: 'Prevent Revert',
							excessAmount: +parseFloat(room.game.gameRevertPoint[h].amount - tempGameTotalChips).toFixed(4),
							gameTotalChips: room.game.gameTotalChips,
						}
						await Sys.Game.CashGame.Texas.Services.ChipsServices.createErrorReportValidationLog(errorLog);
						console.log("We have a problem in revertpoint chips assign", room.game.gameRevertPoint[h].amount, room.game.gameTotalChips, room.game.gameNumber);
					}

					if (room.game.gameRevertPoint[h].amount > 0 && isTransferValidated == true) {
						let winplr = room.players[room.game.gameRevertPoint[h].playerIndex];
						let winAmount = room.game.gameRevertPoint[h].amount;
						for (let w = 0; w < room.players.length; w += 1) {
							if (room.players[w].id == room.game.gameRevertPoint[h].playerID) {
								const totalBetAmount = room.game.roundBets[w];
								const winnerDetails = {
									user_id: room.game.gameRevertPoint[h].playerID,
									username: room.players[w].playerName,
									bet_amount: parseFloat(totalBetAmount),
									chips: parseFloat(room.game.gameRevertPoint[h].amount),
								}
								room.game.winnerDetails.push(winnerDetails);
								room.game.history.push({
									time: new Date(),
									playerId: room.game.gameRevertPoint[h].playerID,
									playerName: room.players[w].playerName,
									gameRound: "Revert point",
									betAmount: parseFloat(room.game.gameRevertPoint[h].amount),
									totalBetAmount: totalBetAmount,
									playerAction: 10,
									totalPot: +room.game.pot,
									remaining: +room.players[room.game.gameRevertPoint[h].playerIndex].chips,
									boardCard: room.game.board.length ? room.game.board : "",
								})

								const transactionRevert = {
									user_id: room.game.gameRevertPoint[h].playerID,
									username: room.players[w].playerName,
									gameId: room.game.id,
									gameNumber: room.game.gameNumber,
									tableId: room.id,
									tableName: room.name,
									chips: parseFloat(room.game.gameRevertPoint[h].amount),
									previousBalance: parseFloat(room.players[w].chips),
									afterBalance: (parseFloat(room.players[w].chips) + parseFloat(room.game.gameRevertPoint[h].amount)),
									category: 'credit',
									type: 'revert',
									remark: 'Revert for game',
									isTournament: 'No'
								}

								const player = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(room.players[room.game.gameRevertPoint[h].playerIndex].id);
								player.statistics.cashgame.totalWonGame++;
								player.statistics.cashgame.totalLoseGame = parseInt(player.statistics.cashgame.noOfPlayedGames) - parseInt(player.statistics.cashgame.totalWonGame);
								await Sys.Game.CashGame.Texas.Services.PlayerServices.update(player.id, { statistics: player.statistics });
								await Sys.Game.CashGame.Texas.Services.PlayerAllTransectionService.createTransaction(transactionRevert);
								const traNumber = +new Date();
								const transactionDataWinData = {
									user_id: room.game.gameRevertPoint[h].playerID,
									username: room.players[w].playerName,
									gameId: room.game.id,
									gameNumber: room.game.gameNumber,
									chips: parseFloat(room.game.gameRevertPoint[h].amount),
									bet_amount: +room.game.roundBets[w],
									afterBalance: parseFloat(parseFloat(room.players[room.game.gameRevertPoint[h].playerIndex].chips) + parseFloat(room.game.gameRevertPoint[h].amount)),
									previousBalance: parseFloat(parseFloat(room.players[room.game.gameRevertPoint[h].playerIndex].chips) + parseFloat(room.game.roundBets[w])),
									category: 'credit',
									type: 'winner',
									transactionNumber: 'DEP-' + traNumber,
									remark: 'Winner for game in revert point',
									uniqId: room.players[w].uniqId,
									sessionId: room.players[w].sessionId
								}
								await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(transactionDataWinData);
							}
						}

						// rack update
						winplr.chips = parseFloat(winplr.chips);
						winplr.chips += winAmount;
						const dataObj = {
							playerId: winplr.id,
							roomId: room.id,
							playerName: winplr.playerName,
							amount: parseFloat(winAmount),
							chips: parseFloat(winplr.chips),
							winnerSeatIndex: winplr.seatIndex,
							sidePotPlayerIndex: -1, // main Port index,
							forcefinishfolded: room.game.gameRevertPoint[h].forcefinishfolded,
						};
						//Add revertpoint amount into player winningarray  @chetan
						for (let w = 0; w < room.gameWinners.length; w += 1) {
							if (room.game.gameRevertPoint[h].playerID == room.gameWinners[w].playerId) {
								room.gameWinners[w].chips += parseFloat(room.game.gameRevertPoint[h].amount);
							}
						}

						console.log('<=> Game RevertPoint Broadcast || Texas GAME-NUMBER [' + room.game.gameNumber + '] || RevertPoint : ', dataObj);
						if (isFolded == true) {
							console.log("isFolded revertpoint check", dataObj, room.game.gameNumber)
							if (dataObj.forcefinishfolded == true && room.currencyType != 'chips') {
								let totalOfRoundBets = 0;
								let tempRoundBets = room.game.roundBets.slice();
								tempRoundBets.sort(function (a, b) {
									return a - b;
								});
								if (tempRoundBets[(tempRoundBets.length) - 1] > tempRoundBets[(tempRoundBets.length) - 2]) {
									tempRoundBets[(tempRoundBets.length) - 1] = tempRoundBets[(tempRoundBets.length) - 2];
								}
								console.log("roundbetss", room.game.roundBets, room.game.gameNumber);
								totalOfRoundBets = parseFloat((tempRoundBets.reduce((a, b) => a + b, 0)).toFixed(4));
								room.gameWinners.push({
									playerId: winplr.id,
									playerName: winplr.playerName,
									amount: +parseFloat(totalOfRoundBets).toFixed(2),
									chips: parseFloat(winplr.chips),
									winnerSeatIndex: winplr.seatIndex,
									sidePotPlayerIndex: -1,
									rackAmount: 0
								});
								console.log("ForceFinishFolded Game Winners", room.gameWinners, room.game.gameNumber)
								newRoom = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.rackDeduction(room);
								dataObj.chips = newRoom.gameWinners[0].chips;
								for (let index = 0; index < newRoom.gameWinners.length; index++) {
									let orignalBalanceChips = parseFloat(newRoom.gameWinners[index].amount) - parseFloat(newRoom.gameWinners[index].rackAmount)
									room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) - parseFloat(orignalBalanceChips)).toFixed(4);
									if (newRoom.gameWinners[index].amount != dataObj.amount) {
										let actualData = dataObj.amount - newRoom.gameWinners[index].amount
										room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) - parseFloat(actualData)).toFixed(4);
									}
								}
								Sys.Io.of(Sys.Config.Namespace.CashTexas).to(newRoom.id).emit('RevertPointFolded', dataObj);
								newRoom.gameWinners.pop();
							} else {
								room.game.gameTotalChips = parseFloat(parseFloat(room.game.gameTotalChips) - parseFloat(dataObj.amount)).toFixed(4);
								Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('RevertPointFolded', dataObj);
							}
						} else {
							room.game.gameTotalChips = eval(parseFloat(room.game.gameTotalChips).toFixed(4) - parseFloat(dataObj.amount).toFixed(4));
							Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('RevertPoint', dataObj);
						}

						if (room.game.gameMainPot > 0) {
							room.game.gameMainPot -= parseFloat(parseFloat(room.game.gameRevertPoint[h].amount).toFixed(4));
						}
					}
				}
				room.game.gameRevertPoint = [];
			} else if (action == "playerAddChips") {
				let player = playerId;
				let data = totalBet;
				let message = maxBet;
				let gamePlayer = null;

				gamePlayer = room.players.find(player => player.id == data.playerId && player.status != 'Left');
				if (!gamePlayer) {
					gamePlayer = room.waitingPlayers.find(player => player.id == data.playerId && player.status != 'Left');
					if (!gamePlayer) {
						return { status: 'fail', result: null, message: "Player Not found!", statusCode: 404 };
					}
					//Add chips for waiting players in SBBB functionality 
					console.log("gamePlayer.status :", gamePlayer.status)
					gamePlayer.extraChips = parseFloat(gamePlayer.extraChips) + parseFloat(data.chips);
					let found = room.allPlayerCurrency.findIndex(player => player.id == gamePlayer.id);
					if (room.allPlayerCurrency[found]) {
						room.allPlayerCurrency[found].chips = parseFloat(parseFloat(room.allPlayerCurrency[found].chips) + parseFloat(data.chips))
					}
					let traNumber = + new Date()
					let sessionData = {
						sessionId: gamePlayer.sessionId,
						uniqId: gamePlayer.uniqId,
						user_id: gamePlayer.id,
						username: gamePlayer.playerName,
						chips: gamePlayer.chips,
						previousBalance: parseFloat(player.chips),
						afterBalance: parseFloat(player.chips) + parseFloat(gamePlayer.chips),
						type: "leftChips",
						remark: "game left by re-Buyin",
						category: "credit",
						transactionNumber: 'DEP-' + traNumber,
					}
					Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(sessionData);
					let afterBalance = parseFloat(player.chips) + parseFloat(gamePlayer.chips)

					gamePlayer.chips = parseFloat(gamePlayer.chips) + parseFloat(gamePlayer.extraChips); // Add Rebuyin Chips to Orignal Account.
					gamePlayer.entryChips = parseFloat(gamePlayer.entryChips) + parseFloat(gamePlayer.extraChips);
					gamePlayer.extraChips = 0;
					room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastPlayerInfo(room);
					if (room.queue == true) {
						room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(room);
					}
					message = '';

					let date = new Date()
					let timestamp1 = date.getTime();
					let sessionId = gamePlayer.uniqId + "-" + room.tableNumber + "-" + timestamp1;
					gamePlayer.sessionId = sessionId;
					traNumber = + new Date()
					sessionData = {
						sessionId: sessionId,
						uniqId: gamePlayer.uniqId,
						username: gamePlayer.playerName,
						chips: gamePlayer.chips,
						user_id: gamePlayer.id,
						previousBalance: parseFloat(afterBalance),
						afterBalance: parseFloat(afterBalance) - parseFloat(gamePlayer.chips),
						type: "addChips",
						remark: "re-Buyin add chips",
						transactionNumber: 'DE-' + traNumber,
						category: "debit"
					}
					Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(sessionData);
				} else {
					let date = new Date()
					let timestamp1 = date.getTime();
					let sessionId = gamePlayer.uniqId + "-" + room.tableNumber + "-" + timestamp1
					let playingPlayers = 0;
					for (let j = 0; j < room.players.length; j++) {
						if (room.players[j].status == 'Playing') {
							playingPlayers++;
						}
					}

					if (gamePlayer.status == 'Ideal') {
						gamePlayer.status = 'Waiting';
						gamePlayer.folded = true;
						gamePlayer.defaultActionCount = 0;
						gamePlayer.oldPlayerLeftTime = null;
						gamePlayer.subscribeTime = new Date();
						gamePlayer.idealTime = null;
						gamePlayer.sitOutNextHand = false;
						gamePlayer.sitOutNextBigBlind = false;
						if (playingPlayers >= 2 && player.isBot == false) {
							gamePlayer.waitForBigBlindCheckbox = true;
							gamePlayer.waitForBigBlindCheckboxValue = true;
						}
					}
					room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastPlayerInfo(room);
					if (room.queue == true) {
						room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(room);
					}
					console.log("gamePlayer.status :", gamePlayer.status)
					gamePlayer.extraChips = parseFloat(gamePlayer.extraChips) + parseFloat(data.chips);
					const found = room.allPlayerCurrency.findIndex(player => player.id == gamePlayer.id);
					if (room.allPlayerCurrency[found]) {
						room.allPlayerCurrency[found].chips = parseFloat(parseFloat(room.allPlayerCurrency[found].chips) + parseFloat(gamePlayer.extraChips))
					}

					if (gamePlayer.status != 'Playing' || (gamePlayer.folded == true) || room.status != 'Running') {
						let traNumber = + new Date()
						let sessionData = {
							sessionId: gamePlayer.sessionId,
							uniqId: gamePlayer.uniqId,
							user_id: gamePlayer.id,
							username: gamePlayer.playerName,
							chips: gamePlayer.chips,
							previousBalance: parseFloat(player.chips),
							afterBalance: parseFloat(player.chips) + parseFloat(gamePlayer.chips),
							type: "leftChips",
							remark: "game left by re-Buyin",
							category: "credit",
							transactionNumber: 'DEP-' + traNumber,
						}
						await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(sessionData);
						let afterBalance = parseFloat(player.chips) + parseFloat(gamePlayer.chips)

						gamePlayer.chips = parseFloat(gamePlayer.chips) + parseFloat(gamePlayer.extraChips); // Add Rebuyin Chips to Orignal Account.
						gamePlayer.entryChips = parseFloat(gamePlayer.entryChips) + parseFloat(gamePlayer.extraChips);
						gamePlayer.extraChips = 0;
						gamePlayer.sessionId = sessionId;
						traNumber = + new Date()
						sessionData = {
							sessionId: sessionId,
							uniqId: gamePlayer.uniqId,
							username: gamePlayer.playerName,
							chips: gamePlayer.chips,
							user_id: gamePlayer.id,
							previousBalance: parseFloat(afterBalance),
							afterBalance: parseFloat(afterBalance) - parseFloat(gamePlayer.chips),
							type: "addChips",
							remark: "re-Buyin add chips",
							transactionNumber: 'DE-' + traNumber,
							category: "debit"
						}
						await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(sessionData);
						if (room) {
							let startSessionData = await Sys.Game.CashGame.Texas.Services.ChipsServices.getDatalog({ sessionId: gamePlayer.sessionId, category: "debit" })
							let SessionCount = await Sys.Game.CashGame.Texas.Services.ChipsServices.countData({ sessionId: gamePlayer.sessionId, type: { '$in': ['winner', 'lose'] } })
							let profit = parseFloat(gamePlayer.chips) - parseFloat(startSessionData.chips)
							let lastChips = parseFloat(gamePlayer.chips)
							let clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult({ club_id: room.id })
							let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex((e => e.table_id == room.id))
							let playerDetailsIndex = clubResultGetData.clubHandsDetails[tableDetailsIndex].players.findIndex(e => e.playerId === gamePlayer.id)
							clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit = parseFloat(clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].profit) + parseFloat(profit)
							clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex].lastChips = parseFloat(lastChips)
							clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]['hand'] = clubResultGetData.clubHandsDetails[tableDetailsIndex].players[playerDetailsIndex]['hand'] + SessionCount
							console.log(`Updating Club Data for ${gamePlayer.id}`);
							await Sys.Game.Common.Services.clubService.updateClubDataResult({ club_id: room.id }, { clubHandsDetails: clubResultGetData['clubHandsDetails'] })
						}
						room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastPlayerInfo(room);
						if (room.queue == true) {
							room = await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(room);
						}
						message = ''
						Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('onIdealPlayer', { 'playerId': gamePlayer.id, status: false, roomId: room.id });
					}
				}
				return { room: room, message: message };
			} else if (action == "playerAddChipsOnGameStart") {
				console.log("In playerAddChipsOnGameStart");
				for (let i = 0; i < room.players.length; i++) {
					let date = new Date()
					let timestamp1 = date.getTime();
					let sessionId = room.players[i].uniqId + "-" + room.tableNumber + "-" + timestamp1
					if (room.players[i].status != 'Left' && room.players[i].extraChips != 0) {
						let dataPlayer = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(room.players[i].id);
						let traNumber = + new Date()
						Sys.Game.CashGame.Texas.Services.ChipsServices.insertData({
							sessionId: room.players[i].sessionId,
							uniqId: room.players[i].uniqId,
							username: room.players[i].playerName,
							user_id: room.players[i].id,
							chips: parseFloat(room.players[i].chips),
							previousBalance: parseFloat(dataPlayer.chips) + parseFloat(room.players[i].extraChips),
							afterBalance: parseFloat(dataPlayer.chips) + parseFloat(room.players[i].chips) + parseFloat(room.players[i].extraChips),
							type: "leftChips",
							remark: "game left",
							transactionNumber: 'DEP-' + traNumber,
							category: "credit"
						});
						room.players[i].chips = parseFloat(room.players[i].chips) + parseFloat(room.players[i].extraChips); // Add Rebuyin Chips to Orignal Account.

						console.log("/************** EXTRA CHIPS ***********************/")
						console.log("| Name  : ", room.players[i].playerName)
						console.log("| Extra Chips : ", room.players[i].extraChips)
						console.log("| Chips : ", room.players[i].chips)
						console.log("/**************************************************/")
						room.players[i].entryChips = parseFloat(room.players[i].entryChips) + parseFloat(room.players[i].extraChips);
						room.players[i].extraChips = 0;

						room.players[i].sessionId = sessionId;
						traNumber = + new Date()
						Sys.Game.CashGame.Texas.Services.ChipsServices.insertData({
							sessionId: room.players[i].sessionId,
							uniqId: room.players[i].uniqId,
							username: room.players[i].playerName,
							chips: room.players[i].chips,
							user_id: room.players[i].id,
							previousBalance: parseFloat(dataPlayer.chips) + parseFloat(room.players[i].chips),
							afterBalance: parseFloat(dataPlayer.chips) + parseFloat(room.players[i].chips) - parseFloat(room.players[i].chips),
							type: "addChips",
							transactionNumber: 'DE-' + traNumber,
							remark: "re Buy-in add chips",
							category: "debit"
						});

						if (room.players[i].status != 'Ideal' && room.players[i].status != 'Waiting') { // ???
							room.players[i].status = 'Playing';
							room.players[i].idealPlayer = false;
						}
						break;
					}
				}
			}
			return room;
		} catch (e) {
			console.log("Error in Game Internal Transactions:", e);
			console.error("Error in Game Internal Transactions:", e, JSON.stringify(room, null, 2));
			return new Error("Error in redisTransactions");
		}
	},

	broadcastReservedSeat: async function (room) {
		try {
			console.log("broadcastReservedSeat called");
			let playerCount = 0;
			let roomPlayers = [];

			for (let i = 0; i < room.players.length; i++) {
				if (room.players[i].status != 'Left') {
					playerCount++;
					roomPlayers.push(room.players[i].id);
				}
			}

			for (let j = 0; j < room.waitingPlayers.length; j++) {
				if (room.waitingPlayers[j].status != 'Left') {
					playerCount++;
					roomPlayers.push(room.waitingPlayers[j].id);
				}
			}

			console.log("room and waitinglist", room.id, room.waitingList);

			Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('OnReservedSeatList', {
				waitingPlayers: room.waitingList,
				roomPlayers: roomPlayers,
				roomId: room.id,
				enableJoinWaitingListButton: (playerCount == room.maxPlayers || room.waitingList.length) ? true : false,
				isLeaveWaiting: false
			});

			return room;
		} catch (error) {
			console.log('Error in broadcastReservedSeat :', error);
			console.error('Error in broadcastReservedSeat :', error, JSON.stringify(room, null, 2));
			return new Error('Error in broadcastReservedSeat');
		}
	},

	waitingListBroadcast: async function (room, openSeat = -1) {
		try {
			let playerCount = 0;

			for (let i = 0; i < room.players.length; i++) {
				if (room.players[i].status != 'Left') {
					playerCount++;
				}
			}

			for (let j = 0; j < room.waitingPlayers.length; j++) {
				if (room.waitingPlayers[j].status != 'Left') {
					playerCount++;
				}
			}

			if (playerCount < room.maxPlayers && room.waitingList.length > 0) {
				const joiners = [];
				let remainPlayers = 0;
				let actualWaitingPlayers = 0;
				remainPlayers = parseInt(room.maxPlayers - playerCount);
				console.log("REMAIN PLAYERS", remainPlayers)
				for (let i = 0; i < room.waitingList.length; i++) {
					if (room.waitingList[i].isSentRequest != true) {
						actualWaitingPlayers++;
					}
				}

				if (remainPlayers > actualWaitingPlayers) {
					remainPlayers = actualWaitingPlayers;
				}
				console.log("FINAL REMAIN PLAYERS", remainPlayers)

				room.availableSeats = [];
				if (openSeat != -1) {
					room.availableSeats.push(openSeat);
				}
				console.log("BEFORE", room.availableSeats)
				for (let i = 0; i < room.players.length; i++) {
					if (room.players[i].status == "Left") {
						room.availableSeats.push(room.players[i].seatIndex)
					}
				}

				for (let j = 0; j < remainPlayers; j++) {
					if (room.waitingList[j].isSentRequest == false) {
						let seat = room.availableSeats[Math.floor(Math.random() * room.availableSeats.length)];
						// let indexOfSeat = room.availableSeats.indexOf(seat);
						// room.availableSeats.splice(indexOfSeat,1);
						room.waitingList[j].isSentRequest = true;
						console.log("AVAILABLE SEAT", room.availableSeats)
						joiners.push({ playerId: room.waitingList[j].playerId, seatIndex: seat });
						console.log("JOINERS", joiners)
						let timer = 60;
						const intervalId = `WaitingList_${room.waitingList[j].playerId}`;
						clearInterval(Sys.Timers[intervalId]);
						Sys.Timers[intervalId] = setInterval(async function (room, intervalId) {
							try {
								const plrId = intervalId.split('_')[1];
								let playerSocket = ``;
								if (
									Sys.ConnectedPlayers[plrId] &&
									Sys.ConnectedPlayers[plrId].socketId
								) {
									playerSocket = `/cash_texas#${Sys.ConnectedPlayers[plrId].socketId}`
								} else {
									let dataPlayer = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(plrId);
									playerSocket = `/cash_texas#${dataPlayer.socketId}`
								}
								console.log('Waiting List Broadcast : ', timer);
								console.log("joiners", joiners);
								console.log("playerSocket", playerSocket);
								console.log("room.id", room.id);

								Sys.Io.of(Sys.Config.Namespace.CashTexas).to([playerSocket]).emit('OnWaitingJoinRoom', {
									joiners: joiners,
									timer: timer,
									maxTimer: 60,
									roomId: room.id
								});
								timer--;
								if (timer < 0) {
									clearInterval(Sys.Timers[intervalId]); //! Clear Turn Timer
									const indexOfPlr = room.waitingList.findIndex(p => p.playerId === plrId);
									if (indexOfPlr > -1) {
										room.waitingList.splice(indexOfPlr, 1);
									}
									await Sys.Game.CashGame.Texas.Controllers.RoomProcess.broadcastReservedSeat(room);
									Sys.Game.CashGame.Texas.Controllers.RoomProcess.waitingListBroadcast(room);
								}
							} catch (e) {
								clearInterval(Sys.Timers[intervalId]);
								console.error("Error in waiting list timer", e);
							}
						}, 1000, room, intervalId);
					}
				}
				return room;
			}
		} catch (error) {
			console.log('Error in waitingListBroadcast :', error);
			console.error('Error in waitingListBroadcast :', error, JSON.stringify(room, null, 2));
			return new Error('Error in waitingListBroadcast');
		}
	},

	BotPlayerAction: async function (id) {
		try {
			console.log("BotPlayerAction called");
			clearTimeout(await Sys.Timers[id]);
			clearInterval(await Sys.Timers[id]);
			let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(id);
			let winplr = {}
			const currentPlayer = room.getCurrentPlayer();
			console.log("current player in bot player action", currentPlayer?.id);
			if (currentPlayer) {
				currentPlayer.isAlreadyActed = true;
				const currentbets = room.game.bets[room.currentPlayer] || 0;
				// var maxBet, i;
				let maxBet = 0;
				for (let i = 0; i < room.game.bets.length; i += 1) {
					if (room.game.bets[i] > maxBet) {
						maxBet = room.game.bets[i];
					}
				}
				console.log("maxBet", maxBet);
				// if (maxBet) {
				// 	maxBet = maxBet * 2;
				// 	console.log("maxBet * 2", maxBet);  // if alrady someone bet then bot can raise minimum maxbat * 2
				// }
				let currentPlayerChips = parseInt(currentPlayer.chips + currentbets);
				console.log("currentPlayerChips", currentPlayerChips);
				let maxBetLimit = 0;
				for (let i = 0; i < room.players.length; i++) {
					if (room.players[i].id != currentPlayer.id && room.players[i].status != 'Waiting') {
						if (!room.players[i].folded || (room.players[i].folded && room.game.bets[i] > 0 && room.players[i].status == 'Left')) {
							if (parseInt(room.players[i].chips + room.game.bets[i]) > maxBetLimit) {
								maxBetLimit = parseInt(room.players[i].chips + room.game.bets[i]);
							}
						}
					}
				}
				console.log("maxBetLimit", maxBetLimit);
				if (currentPlayerChips < maxBetLimit) {
					maxBetLimit = parseInt(currentPlayerChips - currentbets);
				}
				else {
					maxBetLimit = parseInt(maxBetLimit - currentbets);
				}
				console.log("maxBetLimit", maxBetLimit);
				console.log("maxBet", maxBet);
				console.log("maxBet", room.bigBlind);
				let betAmount = Math.floor(maxBet + room.bigBlind + await getRandomIntInclusive(0, room.bigBlind));
				console.log("find getRandomIntInclusive", betAmount - maxBet + room.bigBlind);
				console.log("before betAmount", betAmount);
				betAmount = (maxBetLimit < betAmount) ? maxBetLimit : betAmount;
				console.log("after betAmount", betAmount);

				let actions = [];
				console.log("room.smartBotActive", room.smartBotActive);
				let SidePotPlayerIndex = [];
				let PokerWinnnerHands = []
				if (!room.smartBotActive) {
					console.log("room.game.advanceCardBoard.length texas", room.game.advanceBoard.length, room.game.advanceBoard, room.game.id, room.id);
					if (room.game.advanceCardBoard.length == 5) {
						for (let r = 0; r < room.players.length; r++) {
							console.log("room.players[r].cards", room.players[r].cards, room.game.advanceCardBoard);
							let hand = Sys.Poker.solve(room.game.advanceCardBoard.concat(room.players[r].cards));
							SidePotPlayerIndex.push({
								index: r,
								hand: hand
							})
							PokerWinnnerHands.push(hand);
						}
						let PokerWinnerResult = Sys.Poker.winners(PokerWinnnerHands);
						for (let s = 0; s < PokerWinnerResult.length; s++) {
							if (PokerWinnerResult.length == PokerWinnnerHands.length) {
								winplr = room.players[SidePotPlayerIndex[s].index];
							} else {
								for (let k = 0; k < SidePotPlayerIndex.length; k++) {
									if (JSON.stringify(SidePotPlayerIndex[k].hand.cards) == JSON.stringify(PokerWinnerResult[s].cards)) {
										winplr = room.players[SidePotPlayerIndex[k].index];
									}
								}
							}
						}
					}
					console.log("winplr texas", winplr);
				}
				if (room.game.roundName != 'Preflop') {
					actions.push('bet');
					actions.push('bet');
				}
				if (currentbets == maxBet) {
					actions.push('check');
					actions.push('check');
					actions.push('check');
					actions.push('check');
					actions.push('check');
					actions.push('check');
					actions.push('check');
					actions.push('check');
				} else {
					actions.push('call');
					actions.push('call');
					actions.push('call');
					actions.push('call');
					actions.push('call');
					actions.push('call');
					actions.push('call');
					if (!room.smartBotActive) {
						actions.push('fold');
					}
				}
				console.log("actions", actions);

				let actionSelected = await getRandomIntInclusive(0, actions.length - 1);
				if (!room.smartBotActive && !winplr.isBot && ((parseFloat(currentPlayer.chips) - parseFloat(betAmount)) < room.bigBlind) && (actions[actionSelected] == 'bet' || actions[actionSelected] == 'call')) {
					room['fold'](currentPlayer.id, false);
				}
				else if (actions[actionSelected] == 'bet') {
					room[actions[actionSelected]](currentPlayer.id, betAmount, true);
				}
				else {
					room[actions[actionSelected]](currentPlayer.id, false);
				}
			} else {
				console.log("No Current Player found");
			}
		}
		catch (e) {
			console.log("Error in RoomProcess.BotPlayerAction :", e);
			console.error("Error in RoomProcess.BotPlayerAction :", e, JSON.stringify(room));
		}
	},

}
async function dateConvert(newDate) {
	let dt = new Date(newDate);
	let date = dt.getDate();
	let month = parseInt(dt.getMonth() + 1);
	let year = dt.getFullYear();
	let hours = dt.getHours();
	let minutes = dt.getMinutes();
	let seconds = dt.getSeconds();
	let ampm = hours >= 12 ? 'PM' : 'AM';
	hours = hours % 12;
	hours = hours ? hours : 12;
	minutes = minutes < 10 ? '0' + minutes : minutes;
	return month + '/' + date + '/' + year + ' ' + hours + ':' + minutes + ':' + seconds + ' ' + ampm;
}

async function getRandomIntInclusive(min, max) {
	try {
		min = Math.ceil(min);
		max = Math.floor(max);
		return Math.floor(fortuna.random() * (max - min + 1)) + min;
	}
	catch (e) {
		console.log("Catched error in RoomProcess.getRandomIntInclusive :", e);
		return new Error(e);
	}
}

function getTotalBetAmount(playerId, history) {
	try {
		return history.reduce((acc, curr) => {
			if (curr.playerId == playerId && (curr.playerAction != 10)) {
				acc += curr.betAmount;
			}
			return acc;
		}, 0);
	} catch (e) {
		console.log("Catched error in RoomProcess.getTotalBetAmount :", e);
		return 0;
	}
}

