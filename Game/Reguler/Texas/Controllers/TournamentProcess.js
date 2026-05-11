const Sys = require('../../../../Boot/Sys');
const mongoose = require('mongoose');
const CronJob = require('cron').CronJob;
const moment = require('moment');
const fortuna = require('javascript-fortuna');
const TournamentLeaderboard = require("../../../../App/Models/tournamentLeaderboard");
fortuna.init();

module.exports = {

	/**
	 * Starts a tournament by initializing the tournament data, creating rooms, 
	 * distributing players to rooms, and starting the game.
	 *
	 * @param {object} data - An object containing the tournament ID.
	 * @return {object} The tournament object if successful, otherwise an error object.
	 */

	startTournament: async function (data) {
		try {
			console.log("...Start Tournamate...", data);
			const tournament = await Sys.Game.Reguler.Texas.Services.TournamentServices.getById(data.tournamentId);
			if (!tournament) {
				return { status: 'fail', result: null, message: "Tournament not found", statusCode: 401 };
			}
			const blinds = await Sys.Game.Common.Services.blindLevelsServices.getBlindLevelsData(tournament.blindLevels);
			await Sys.Game.Reguler.Texas.Services.TournamentServices.updateTourData({ _id: tournament.id }, { allowRegister: false });
			Sys.BlindTime[tournament.id] = 0;
			// Save Tournament into RAM.
			Sys.Tournaments[tournament.id] = {
				blind_levels_rise_time: tournament.blind_levels_rise_time,
				smallBlind: parseFloat(blinds[0].blindLevels[0].minBlind),
				bigBlind: parseFloat(blinds[0].blindLevels[0].maxBlind),
				currentBlindLevel: 1,
				breakFrequency: tournament.breakFrequency,
				breakPeriod: tournament.breakPeriod,
				lastBreakOnLevel: 0,
				breakLevelTimerZero: false, //it will track if the blind timer of current blind level gone zero.
				ongoingBreak: false,
				mergingRooms: []
			}
			// console.log(await Sys.Game.Reguler.Texas.Services.PlayerServices.getByData({_id : {$in : tournament.players}}));
			// get tournament Player
			let playerDetails = [];
			const players = await Sys.Game.Reguler.Texas.Services.PlayerServices.getByData({ _id: { $in: tournament.players } });

			for (const player of players) {
				const playerDetail = {
					id: player.id,
					socketId: player.socketId,
					username: player.username,
					avatar: player.profilePic,
					profilePicUrl: player.profilePicUrl,
					appid: player.appid,
					autoBuyin: false,
					isIdeal: false,
					isSuperPlayer: player.isSuperPlayer,
					characterData: player.characterData
				};

				playerDetails.push(playerDetail);

				const socket = Sys.Io?.sockets?.connected[player.socketId];
				if (socket) {
					socket.join(tournament.id);
				}
			}

			const tableMaxPlayer = tournament.table_size;
			// Create Empty Rooms
			const tableNumber = await Sys.Helper.Poker.randomTableNumber();
			console.log("tableNumber", tableNumber);
			const roomObj = {
				isTournamentTable: true,
				tournamentType: 'regular',
				tournament: tournament.id,
				name: tournament.name,
				gameType: tournament.gameType,
				smallBlind: Sys.Tournaments[tournament.id].smallBlind,
				bigBlind: Sys.Tournaments[tournament.id].bigBlind,
				smallBlindIndex: 0,
				bigBlindIndex: 0,
				minPlayers: 2,
				maxPlayers: tableMaxPlayer,
				rackPercent: 0,
				minBuyIn: 0,
				maxBuyIn: 0,
				tableNumber: tableNumber,
				status: "Waiting",
				owner: 'admin',
				dealer: 0,
				turnBet: [],
				players: [],
				gameWinners: [],
				gameLosers: [],
				game: null,
				currentPlayer: 0,
				limit: tournament.limit,
				tableType: tournament.gameType,
				timerStart: false,
				otherData: { startGameCalled: false },
				currentBlindIndex: Sys.Tournaments[tournament.id].currentBlindLevel
			};

			const tournamentRooms = await module.exports.playerDistribution(tableMaxPlayer, playerDetails.length);
			console.log("tournamentRooms", tournamentRooms.length);
			if (tournamentRooms instanceof Error) {
				return false;
			}

			// Push Player in Room;
			const roomIds = [];
			const roomLength = tournamentRooms.length;
			for (let i = 0; i < roomLength; i++) {
				roomObj.tableNumber = await Sys.Helper.Poker.randomTableNumber();
				console.log("roomObj.tableNumber", roomObj.tableNumber);
				const room = await Sys.Game.Reguler.Texas.Services.RoomServices.create(roomObj);
				if (!room) {
					return { status: 'fail', result: room, message: 'issue with room', statusCode: 400 };
				}
				roomIds.push(room.id);

				for (let j = 0; j < tournamentRooms[i].players; j++) {
					if (playerDetails.length != 0) {
						const plr = playerDetails[playerDetails.length - 1];
						// Add Last Player To Room.
						await room.AddPlayer(
							plr.id,
							plr.socketId,
							plr.username,
							plr.avatar,
							plr.profilePicUrl,
							// plr.appid, 
							tournament.stacks_chips,
							j,
							plr.autoBuyin,
							plr.isIdeal,
							plr.isSuperPlayer,
							"Waiting",
							plr.characterData
						);
						// Remove Last Player
						playerDetails.splice(playerDetails.length - 1, 1);
					}
				}

				await Sys.Game.Reguler.Texas.Services.RoomServices.update(room);
			}

			// Update Tournament 
			await Sys.Game.Reguler.Texas.Services.TournamentServices.updateTourData({ _id: tournament.id }, { status: 'Running', $push: { rooms: { $each: roomIds } }, tournamentWinners: [], tournamentLosers: [], smallBlind: Sys.Tournaments[tournament.id].smallBlind, bigBlind: Sys.Tournaments[tournament.id].bigBlind });

			// Create Tournament Leaderboard
			// try {
			// 	const leaderboard = await Sys.App.Services.LeaderBoardServices.createTournamentLeaderboard(tournament, players);
			// 	console.log("Leaderboard created:", leaderboard._id);
			// 	await Sys.Game.Reguler.Texas.Services.TournamentServices.updateTourData({ _id: tournament.id }, { leaderboardId: leaderboard._id });
			// 	Sys.Tournaments[tournament.id].leaderboardId = leaderboard._id;
			// } catch (leaderboardError) {
			// 	console.error("Error creating tournament leaderboard:", leaderboardError);
			// }

			console.log("Let's Start Tournnament......", tournament.id);

			// send tournament list update
			Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(tournament.id, 'regular');

			let timer = 10;
			Sys.Timers[tournament.id] = setInterval(async function (tournament, roomIds) {
				try {
					timer--;
					console.log("Wait For Start Tournament : ", timer)
					// Player Click on Accept / Reject Button. when Click on Accept button then send us playerId with TournamentId & we Join Player to his room.
					// JoinTournamet Event with tournamtId+playerId
					Sys.Io.to([tournament.id]).emit('OnTournamentStart', {
						tournamentId: tournament.id,
						type: 'regular',
						namespaceString: Sys.Config.Namespace.CashRegularTexas,
						pokerGameType: tournament.game_type,
						pokerGameFormat: 'tournament',
						message: 'Your Tournament is Starting In ',
						timer: timer,
						maxTimer: 10
					});
					if (timer < 1) {
						clearTimeout(Sys.Timers[tournament.id]);
						for (let i = 0; i < roomIds.length; i++) {
							setTimeout(async (id, tournamentId) => {
								const room = await Sys.Game.Reguler.Texas.Services.RoomServices.get(id);
								Sys.Log.info('Tournament Room Started.....' + i);
								room.lastBreakOnLevel = Sys.Tournaments[tournamentId].currentBlindLevel;
								room.StartGame();
							}, 1000 * i, roomIds[i], tournament.id);
						}
						module.exports.startBlindTimer(tournament, roomIds);
						setTimeout(async (id) => {
							await Sys.Game.Reguler.Texas.Services.TournamentServices.updateTourData({ _id: id }, { allowRegister: true });
						}, 1000 * roomIds.length, tournament.id);
					}
				} catch (error) {
					console.error("Catched error in start tournament setInterval :", error);
				}
			}, 1000, tournament, roomIds);
			// await Sys.Game.Reguler.Texas.Controllers.TournamentProcess.startCronForReBuyIn(tournament.id)
			return tournament;
		} catch (e) {
			console.error("Error in texas start tournament: ", e);
		}
	},

	//need to check
	startCronForReBuyIn: async function (tournamentId) {
		try {
			const job = new CronJob('*/5 * * * * *', async function () {
				try {
					const d = new Date();
					console.log('Every Five Minute:', d, tournamentId);
					const tournament = await Sys.Game.Reguler.Texas.Services.TournamentServices.getById(tournamentId);
					if (!tournament) {
						job.stop();
						return {
							status: 'fail',
							result: null,
							message: "Tournament not found",
							statusCode: 401
						};
					}
					if (tournament.status == 'Running') {
						let tournament_time = moment(new Date(tournament.tournament_date_time)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
						let currentTimeUtc = moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();

						if (currentTimeUtc > tournament_time && Sys.Tournaments[tournament.id] && tournament.rebuy_level >= Sys.Tournaments[tournament.id].currentBlindLevel) {
							for (let i = 0; i < tournament.rooms.length; i++) {
								const roomId = tournament.rooms[i];
								let TourRoom = await Sys.Game.Reguler.Texas.Services.RoomServices.get(roomId);
								if (TourRoom && TourRoom.status != 'Closed') {
									console.log("TourRoom", TourRoom.players.length);
									for (let j = 0; j < TourRoom.players.length; j++) {
										if (TourRoom.players[j].status == 'ReBuyIn') {
											// console.log("Remove player by CronJob");
											TourRoom.gameLosers.push(TourRoom.players[j]);
											TourRoom.players[j].status = 'Left';
											await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(TourRoom.id).emit('PlayerLeft', { playerId: TourRoom.players[j].id, roomId: TourRoom.id });
											Sys.Game.Reguler.Texas.Services.playerGameHistoryServices.updatePlayerStatus(TourRoom.players[j].id, 'Finished');
										}
									}
								}
								TourRoom = await Sys.Game.Reguler.Texas.Services.RoomServices.update(TourRoom);
								Sys.Game.Reguler.Texas.Controllers.RoomProcess.broadcastPlayerInfo(TourRoom);
							}
							job.stop();
						}
					} else {
						job.stop();
					}
				} catch (error) {
					console.error(`Error while executing Rebuy Cronjob for tournament : ${tournamentId}`, error);
					job.stop();
				}
			});
			console.log('After job instantiation');
			job.start();
		} catch (err) {
			console.error(`Error in startCronForReBuyIn : ${tournamentId} `, err);
		}
	},

	joinTournament: async function (data) {
		try {
			const tournament = await Sys.Game.Reguler.Texas.Services.TournamentServices.getById(data.tournamentId);
			if (!tournament) {
				return { status: 'fail', result: null, message: "Tournament not found", statusCode: 401 };
			}
			let playerRoom = null;
			for (let i = 0; i < tournament.rooms.length; i++) {
				let room = await Sys.Game.Reguler.Texas.Services.RoomServices.get(tournament.rooms[i]);
				if (!room) {
					return { status: 'fail', result: room, message: 'issue with room', statusCode: 400 };
				}
				for (let j = 0; j < room.players.length; j++) {
					if (room.players[j].id == data.playerId) {
						playerRoom = room;
						break;
					}
				}

				if (playerRoom) {
					break;
				}
			}
			return playerRoom;
		} catch (e) {
			console.error("Error in joinTournament texas regular: ", e);
			return { status: 'fail', result: null, message: "Something went wrong", statusCode: 500 };
		}
	},

	/**
	 * Finishes a tournament by processing payouts, updating player balances, and emitting a 'RegularTournamentFinished' event.
	 *
	 * @param {string} roomId - The ID of the last room in the tournament.
	 * @param {string} tournamentId - The ID of the tournament to finish.
	 * @return {object} The updated tournament object.
	 */

	finishTournament: async function (roomId, tournamentId) {
		try {
			clearTimeout(Sys.Timers[tournamentId]);
			console.log("<<======= Tournament Finished =======>>");
			let tournament = await Sys.Game.Reguler.Texas.Services.TournamentServices.getById(tournamentId);
			if (!tournament) {
				return { status: 'fail', result: null, message: "Tournament not found", statusCode: 401 };
			}
			const registeredPlayersArray = tournament.tournamentLosers;

			let payOutRecords = '';
			if (tournament.pricePoolType == "custom") {
				payOutRecords = await Sys.Game.Reguler.Texas.Services.pricePoolServices.getPricePoolDataSelect({
					isFreeRoll: tournament.isFreeRoll,
					pricePoolType: tournament.pricePoolType,
					minPlayers: tournament.min_players,
					maxPlayers: tournament.max_players
				});
			} else {
				payOutRecords = await Sys.Game.Reguler.Texas.Services.pricePoolServices.getPricePoolDataSelect({
					isFreeRoll: tournament.isFreeRoll,
					pricePoolType: tournament.pricePoolType,
					minPlayers: { $lte: tournament.min_players },
					maxPlayers: { $gte: tournament.max_players }
				});
			}

			console.log("payOutRecords", payOutRecords, tournament.isFreeRoll, tournament.pricePoolType);

			if (payOutRecords[0]) {
				const prisePoolArray = [];
				for (const [key, value] of Object.entries(payOutRecords[0].toObject())) {
					if (value === 0 || value == null) { break; }
					if (key.includes('place_')) {
						prisePoolArray.push({
							key: key,
							value: value
						});
					}
				}
				console.log(`pricepool array for :: ${tournament.id} ::`, prisePoolArray);
				const payout = [];
				for (let i = 0; i < prisePoolArray.length; i++) {
					const expArry = prisePoolArray[i].key.split("place_");
					if (expArry[1].includes('_')) {
						const subArry = expArry[1].split("_");
						for (let j = subArry[0]; j <= subArry[1]; j++) {
							payout.push(prisePoolArray[i].value);
						}
					} else {
						payout.push(prisePoolArray[i].value);
					}
				}

				console.log(`payout for tournament :: ${tournament.id} ::`, payout, tournament.isFreeRoll);

				const bulkUpdateCasino = [];
				const bulkUpdatePlayer = [];
				const bulkCreateTransaction = [];

				const allPlayers = await Sys.Game.Common.Services.PlayerServices.getByData({ _id: { $in: tournament.tournamentLosers.map(id => mongoose.Types.ObjectId(id)) } });

				if (tournament.isFreeRoll == true || tournament.isFreeRoll == false && tournament.pricePoolType == "custom") {
					let first = true;
					const superAdmin = await Sys.Game.Common.Services.UserServices.getSingleUserData({ isSuperAdmin: true });
					let deductAmount = 0;

					for (let i = 0; i < payout.length; i++) {
						const player = allPlayers.find(p => p.id == registeredPlayersArray[registeredPlayersArray.length - 1]);
						if (player) {
							const pay = parseFloat(payout[i]).toFixed(4);
							console.log("pay to payout **", i, pay);
							if (first) {
								first = false;
								console.log("First Winner :", player.username);
							}

							bulkUpdatePlayer.push({
								'updateOne': {
									'filter': { '_id': player._id },
									'update': { '$inc': { 'chips': parseFloat(pay) } }
								}
							});


							tournament.tournamentWinners.push({
								id: player._id,
								username: player.username,
								avatar: player.profilePic,
								winningChips: pay
							});

							// deduct freeroll amount from admin account
							if (tournament.isCashGame == true) {
								console.log("superAdmin", superAdmin.id);
								console.log("superadmin deduct pay", pay);
								deductAmount += parseFloat(pay);
								const traNumber = + new Date();
								const txn = {
									user_id: superAdmin.id,
									username: "admin",
									receiverId: player.uniqId,
									receiverName: player.username,
									chips: parseFloat(pay),
									category: "debit",
									type: "deduct",
									gameNumber: tournament._id,
									remark: tournament.isFreeRoll == true ? "Free roll tournament winning amount to " + player.username : "Custom tournament winning amount to " + player.username,
									gameId: tournament._id,
									transactionNumber: 'DE-' + traNumber,
									beforeBalance: superAdmin.chips,
									afterBalance: parseFloat(superAdmin.chips - pay),
									isTournament: "true",
									adminChips: true,
								}

								// need to add transaction report for admin chips deduction
								// await Sys.Game.Reguler.Texas.Services.ChipsServices.createAgentTransaction(txn);
								bulkCreateTransaction.push(txn);
							}
							const traNumber = + new Date();
							const sessionData = {
								sessionId: tournament.playersSestionIds[tournament.players.indexOf(player._id)],
								uniqId: player.uniqId,
								username: player.username,
								chips: pay,
								beforeBalance: player.chips,
								previousBalance: player.chips,
								afterBalance: parseFloat(player.chips + parseFloat(pay)),
								type: "leave",
								category: "credit",
								user_id: player._id,
								remark: 'tournament winning amount ',
								isTournament: "true",
								transactionNumber: 'DEP-' + traNumber,
								gameId: tournament._id
							};

							bulkCreateTransaction.push(sessionData)

							registeredPlayersArray.splice(registeredPlayersArray.indexOf(player.id), 1);
							// await Sys.Game.Common.Services.ChipsServices.insertData(sessionData);
							// console.log("updated payOut", i);
						}
					}

					try {
						await Promise.all([
							Sys.Game.Common.Services.PlayerServices.bulkUpdatePlayer(bulkUpdatePlayer),
							Sys.Game.Common.Services.ChipsServices.insertManyData(bulkCreateTransaction)
						]);
					} catch (error) {
						console.error("Error in bulk operations in tournament:", error);
					}

					if (deductAmount > 0) {
						await Sys.Game.Common.Services.UserServices.updateUserData({ _id: superAdmin.id }, {
							$inc: { chips: -parseFloat(deductAmount) }
						});
					}
				} else {
					// for(let i = 0; i < tournament.tournamentLosers.length; i++){
					// 	const player = await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(tournament.tournamentLosers[i]);
					// 	if(player){
					// 		if(tournament.isCashGame == true){
					// 			await module.exports.agentsUpdate(tournament.entry_fee, player, "register", tournamentId);
					// 		}
					// 		tournament.tournamentTotalChips = parseFloat(parseFloat(tournament.tournamentTotalChips));
					// 	} else {
					// 		console.log("player data not found");
					// 	}
					// }

					try {
						await Promise.all(allPlayers.map(player => Sys.Game.Reguler.Texas.Controllers.TournamentProcess.agentsUpdate(tournament.entry_fee, player, "register", tournamentId)))
					} catch (error) {
						console.error('Error in agentsUpdate in tournament finish', error);
					}

					const totalPayout = eval(parseFloat(tournament.tournamentTotalChips));
					let first = true;
					for (let i = 0; i < payout.length; i++) {
						let player = allPlayers.find(p => p.id == registeredPlayersArray[registeredPlayersArray.length - 1]);
						// await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(registeredPlayersArray[ registeredPlayersArray.length-1]);    
						if (player) {
							const pay = eval(parseFloat(totalPayout * payout[i] / 100).toFixed(4));
							if (first) {
								first = false;
								console.log("First Winner :", player.username, tournament.knockout_bounty);
								if (tournament.knockout_bounty > 0) {
									const bountyAmount = +parseFloat(tournament.knockout_bounty).toFixed(4);

									player = await Sys.App.Services.PlayerServices.FindOneUpdatePlayerData({ _id: player.id }, { $inc: { chips: bountyAmount } }, { new: true });

									const traNumber = + new Date();
									const sessionData = {
										sessionId: tournament.playersSestionIds[tournament.players.indexOf(player._id)],
										uniqId: player.uniqId,
										username: player.username,
										chips: parseFloat(bountyAmount),
										beforeBalance: player.chips,
										previousBalance: player.chips,
										afterBalance: parseFloat(player.chips + parseFloat(bountyAmount)),
										type: "deposit",
										category: "credit",
										user_id: player._id,
										remark: 'Bounty Reward',
										isTournament: "true",
										transactionNumber: 'DEP-' + traNumber,
										gameId: tournament._id
									};

									await Sys.Game.Common.Services.ChipsServices.insertData(sessionData);
									// await Sys.Game.Reguler.Texas.Services.PlayerServices.update(player.id,{ 
									// 	$inc: {chips: bountyAmount}
									// });
									// player = await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(player.id);
								}
							}

							tournament.tournamentWinners.push({
								id: player._id,
								username: player.username,
								avatar: player.profilePic,
								winningChips: pay
							});

							bulkUpdatePlayer.push({
								'updateOne': {
									'filter': { '_id': player._id },
									'update': { '$inc': { 'chips': parseFloat(pay) } }
								}
							});

							tournament.tournamentTotalChips = tournament.tournamentTotalChips - pay;

							const traNumber = + new Date();
							const sessionData = {
								sessionId: tournament.playersSestionIds[tournament.players.indexOf(player._id)],
								uniqId: player.uniqId,
								username: player.username,
								chips: pay,
								beforeBalance: player.chips,
								previousBalance: player.chips,
								afterBalance: parseFloat(player.chips + parseFloat(pay)),
								type: "leave",
								category: "credit",
								user_id: player._id,
								remark: 'tournament winning amount',
								isTournament: "true",
								transactionNumber: 'DEP-' + traNumber,
								gameId: tournament._id
							};

							bulkCreateTransaction.push(sessionData);

							// await Sys.Game.Common.Services.ChipsServices.insertData(sessionData);

							registeredPlayersArray.splice(registeredPlayersArray.indexOf(player.id), 1);

							// await Sys.Game.Reguler.Texas.Services.PlayerServices.update(player.id,{ 
							// 	$inc : {chips: +parseFloat(pay).toFixed(4)} 
							// });
							// console.log("updated payOut", i);
						}
					}

					try {
						await Promise.all([
							Sys.Game.Common.Services.PlayerServices.bulkUpdatePlayer(bulkUpdatePlayer),
							Sys.Game.Common.Services.ChipsServices.insertManyData(bulkCreateTransaction)
						]);
					} catch (error) {
						console.error("Error in bulk operations in tournament:", error);
					}
				}

				// Clear Room & other data.
				for (let i = 0; i < tournament.rooms.length; i++) {
					// console.log("Clear Room :",tournament.rooms[i])
					const room = await Sys.Game.Reguler.Texas.Services.RoomServices.get(tournament.rooms[i]);
					room.status = 'Closed';
					room.game = null;
					room.currentBlindIndex = 0;
					clearTimeout(Sys.Timers[room.id]);
					clearInterval(Sys.Timers[room.id]);
					await Sys.Game.Reguler.Texas.Services.RoomServices.update(room);
					delete Sys.Rooms[tournament.rooms[i]];
				}
				clearTimeout(Sys.Timers[tournamentId]);
				console.log("/****************************************************************/");
				console.log("Congratulation Your Tournamet Finished.... Thanks.");
				console.log("Tournament Winners :");
				console.log(tournament.tournamentWinners);
				console.log("/****************************************************************/");
				await Sys.Game.Reguler.Texas.Services.playerGameHistoryServices.updatePlayerStatus(tournament.tournamentWinners[0].playerId, 'Finished');
				await Sys.Game.Reguler.Texas.Services.TournamentServices.updateTourData({
					_id: tournamentId
				}, {
					status: 'Finished',
					tournamentWinners: tournament.tournamentWinners,
					tournamentLosers: registeredPlayersArray,
					tournamentTotalChips: parseFloat(tournament.tournamentTotalChips).toFixed(4)
				});
				await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(roomId).emit('RegularTournamentFinished', {
					winners: tournament.tournamentWinners,
					roomId: roomId,
					tournamentId: tournamentId
				});

				// send tournament list update
				Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(tournamentId, 'regular');
				// send player profile update
				tournament.tournamentWinners.forEach(async (winner) => {
					Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(winner.id);
				});

				delete Sys.Tournaments[tournamentId];
			} else {
				console.log('No Payout Found!');
				console.log("/****************************************************/");
				console.log("* Tournament Payout Not Found So Revert Cash.");
				console.log("/****************************************************/");
				await Sys.App.Services.TournamentServices.updateTourData({ _id: tournament._id }, { status: 'Cancel' });
				console.log("$$$$$$$$$$$$$$$$$$$$$$$$$$$");
				console.log("tournament.players", tournament.players.length);
				console.log("$$$$$$$$$$$$$$$$$$$$$$$$$$$");

				await Sys.Game.Common.Controllers.TournamentController.refundPlayers(tournament);

				// Clear Room & other data.
				for (let i = 0; i < tournament.rooms.length; i++) {
					// console.log("Clear Room :",tournament.rooms[i])
					const room = await Sys.Game.Reguler.Texas.Services.RoomServices.get(tournament.rooms[i]);
					room.status = 'Closed';
					room.game = null;
					room.currentBlindIndex = 0;
					clearTimeout(Sys.Timers[room.id]);
					clearInterval(Sys.Timers[room.id]);
					await Sys.Game.Reguler.Texas.Services.RoomServices.update(room);
					delete Sys.Rooms[tournament.rooms[i]];
				}
				clearTimeout(Sys.Timers[tournamentId]);

				// await Sys.App.Services.TournamentServices.updateTourData({ _id: tournament._id }, { players: [],playersSestionIds:[], tournamentTotalChips: tournament.tournamentTotalChips,  status: 'Cancel' })
				delete Sys.Tournaments[tournamentId];
			}

			return tournament;
		} catch (e) {
			console.error(`Error in texas finish tournament: ${tournamentId}`, e);
			throw e;
		}
	},

	/**
	 * Stops the blind timer for a specific tournament.
	 *
	 * @param {Object} tournament - The tournament object containing the id of the timer to stop.
	 * @return {undefined} No return value.
	 */

	stopBlindTimer: async function (tournament) {
		clearInterval(Sys.Timers[tournament.id]);
	},

	/**
	 * Starts a blind timer for a Texas Hold'em tournament.
	 *
	 * @param {object} tournament - The tournament object containing blind levels and other relevant data.
	 * @param {array} newRoomIds - An array of room IDs for the tournament.
	 * @return {void}
	 */

	startBlindTimerOld: async function (tournament, newRoomIds) {
		try {
			let newBlinds = await Sys.Game.Common.Services.blindLevelsServices.getBlindLevelsData(tournament.blindLevels);
			// Sys.TimeCounter[tournament.id] = 0;
			Sys.TimeCounter[tournament.id] = (!Sys.TimeCounter[tournament.id]) ? 0 : Sys.TimeCounter[tournament.id];
			Sys.BlindTime[tournament.id] = (!Sys.BlindTime[tournament.id]) ? 0 : Sys.BlindTime[tournament.id];
			if (Sys.Timers[tournament.id]) {
				clearInterval(Sys.Timers[tournament.id]);
				tournament = await Sys.Game.Reguler.Texas.Services.TournamentServices.getById(tournament.id);
				newRoomIds = tournament.rooms;
			}
			Sys.Timers[tournament.id] = setInterval(async function () {
				try {
					Sys.BlindTime[tournament.id]++;
					Sys.TimeCounter[tournament.id]++;
					tournament = await Sys.Game.Reguler.Texas.Services.TournamentServices.getById(tournament.id);
					newRoomIds = tournament.rooms;
					for (let i = 0; i < newRoomIds.length; i++) {
						let room = await Sys.Game.Reguler.Texas.Services.RoomServices.get(newRoomIds[i]);
						Sys.Tournaments[tournament.id].smallBlind = (room.currentBlindIndex < newBlinds[0].blindLevels.length) ? parseFloat(newBlinds[0].blindLevels[room.currentBlindIndex].minBlind) : parseFloat(newBlinds[0].blindLevels[newBlinds[0].blindLevels.length - 1].minBlind);
						Sys.Tournaments[tournament.id].bigBlind = (room.currentBlindIndex < newBlinds[0].blindLevels.length) ? parseFloat(newBlinds[0].blindLevels[room.currentBlindIndex].maxBlind) : parseFloat(newBlinds[0].blindLevels[newBlinds[0].blindLevels.length - 1].maxBlind);
						Sys.Tournaments[tournament.id].currentBlindLevel = (room.currentBlindIndex < newBlinds[0].blindLevels.length) ? parseFloat(newBlinds[0].blindLevels[room.currentBlindIndex].level) : parseFloat(newBlinds[0].blindLevels[newBlinds[0].blindLevels.length - 1].level);

						let breakLevel = "";
						if (tournament.breakFrequency != 0) {
							breakLevel = Math.ceil(Sys.Tournaments[tournament.id].currentBlindLevel / tournament.breakFrequency);
							breakLevel = tournament.breakFrequency * breakLevel;
							if (breakLevel > newBlinds[0].blindLevels.length) {
								breakLevel = "";
							}
							else {
								if (breakLevel < Sys.Tournaments[tournament.id].currentBlindLevel) {
									breakLevel = "Now";
								}
								else {
									breakLevel = "#" + breakLevel;
								}
							}
						}


						// let totalPlayingPlayers = 0;
						// for (let tr = 0; tr < tourData.rooms.length; tr++) {
						// 	let tourRoom = await Sys.Game.Reguler.Texas.Services.RoomServices.get(tourData.rooms[tr]);
						// 	if(tourRoom && tourRoom.status != "Closed"){
						// 		for (let trp = 0; trp < tourRoom.players.length; trp++) {
						// 			if(tourRoom.players[trp].status != "Left"){
						// 				totalPlayingPlayers++;
						// 			}
						// 		}
						// 	}
						// }
						const playerOfTournament = (tournament.players.length - tournament.tournamentLosers.length) + "/" + tournament.players.length;

						await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(newRoomIds[i]).emit('OnBlindLevels', {
							roomId: newRoomIds[i],
							current: {
								smallBlind: (room.currentBlindIndex < newBlinds[0].blindLevels.length) ? parseFloat(newBlinds[0].blindLevels[room.currentBlindIndex].minBlind) : parseFloat(newBlinds[0].blindLevels[newBlinds[0].blindLevels.length - 1].minBlind),
								bigBlind: (room.currentBlindIndex < newBlinds[0].blindLevels.length) ? parseFloat(newBlinds[0].blindLevels[room.currentBlindIndex].maxBlind) : parseFloat(newBlinds[0].blindLevels[newBlinds[0].blindLevels.length - 1].maxBlind),
								level: (Sys.Tournaments[tournament.id].currentBlindLevel != 0) ? Sys.Tournaments[tournament.id].currentBlindLevel : 1
							},
							next: {
								smallBlind: ((Sys.Tournaments[tournament.id].currentBlindLevel + 1) < newBlinds[0].blindLevels.length) ? parseFloat(newBlinds[0].blindLevels[(room.currentBlindIndex + 1)].minBlind) : parseFloat(newBlinds[0].blindLevels[newBlinds[0].blindLevels.length - 1].minBlind),
								bigBlind: ((room.currentBlindIndex + 1) < newBlinds[0].blindLevels.length) ? parseFloat(newBlinds[0].blindLevels[(room.currentBlindIndex + 1)].maxBlind) : parseFloat(newBlinds[0].blindLevels[newBlinds[0].blindLevels.length - 1].maxBlind)
							},
							remain: parseFloat(parseFloat(Sys.Tournaments[tournament.id].blind_levels_rise_time * 60) - parseFloat(Sys.BlindTime[tournament.id])),
							breakLevel: breakLevel,
							players: playerOfTournament
						});

						if (Sys.Tournaments[tournament.id].currentBlindLevel > tournament.rebuy_level) {
							let rebuyTime = parseFloat(tournament.rebuy_level * tournament.blind_levels_rise_time);
							let resultInMinutes = Sys.TimeCounter[tournament.id] / 60;
							let remaingAddOnTime = parseFloat(tournament.addon_time * 60) - parseFloat(Sys.TimeCounter[tournament.id]);
							if (tournament.rebuy_level > 0) {
								resultInMinutes = resultInMinutes - rebuyTime;
								remaingAddOnTime = remaingAddOnTime + parseFloat(rebuyTime * 60);
							}

							let eligiblePlayers = [];
							for (let p = 0; p < room.players.length; p++) {
								let addonClaimed = tournament.addOnPlayers.includes(room.players[p].id);
								if (room.players[p].status != "Left" && !addonClaimed) {
									eligiblePlayers.push(room.players[p].id);
								}
							}

							if (resultInMinutes >= tournament.addon_time || resultInMinutes < 0) {
								await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(newRoomIds[i]).emit('AddOnTimer', {
									tournamentAddon: false,
									roomId: newRoomIds[i],
									tournamentId: tournament.id,
									remaingAddOnTime: 0,
									eligiblePlayers: eligiblePlayers
								});
							} else {
								await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(newRoomIds[i]).emit('AddOnTimer', {
									tournamentAddon: true,
									roomId: newRoomIds[i],
									tournamentId: tournament.id,
									remaingAddOnTime: remaingAddOnTime,
									eligiblePlayers: eligiblePlayers
								});
							}
						}
					}

					const divisor_for_minutes = Sys.BlindTime[tournament.id] % (60 * 60);
					const minutes = Math.floor(divisor_for_minutes / 60);
					console.log("Before Raised", Sys.BlindTime[tournament.id], divisor_for_minutes, minutes)
					if (minutes >= parseFloat(Sys.Tournaments[tournament.id].blind_levels_rise_time)) {
						console.log("--------------------------------------------");
						console.log("Blind Levels Raised :");
						console.log("--------------------------------------------");
						Sys.BlindTime[tournament.id] = 0;

						let allowRebuy = false;
						let tournament_time = moment(new Date(tournament.tournament_date_time)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
						let currentTimeUtc = moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
						if (currentTimeUtc > tournament_time && Sys.Tournaments[tournament.id] && !(['Cancel', 'Finished'].includes(tournament.status)) && tournament.rebuy_level > Sys.Tournaments[tournament.id].currentBlindLevel) {
							allowRebuy = true;
						}

						let room;
						for (let i = 0; i < newRoomIds.length; i++) {
							room = await Sys.Game.Reguler.Texas.Services.RoomServices.get(newRoomIds[i]);
							room.currentBlindIndex++;
							console.log("--------------------------------------------");
							console.log("Room ID :", newRoomIds[i]);
							console.log("Small Blind :", Sys.Tournaments[tournament.id].smallBlind);
							console.log("Big Blind :", Sys.Tournaments[tournament.id].bigBlind);
							console.log("--------------------------------------------");

							await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(newRoomIds[i]).emit('OnBlindLevelsRaised', {
								tournamentId: tournament.id,
								type: 'reguler',
								message: 'Table Blind Level Raised.',
								roomId: newRoomIds[i],
								smallBlind: (room.currentBlindIndex < newBlinds[0].blindLevels.length) ? parseFloat(newBlinds[0].blindLevels[room.currentBlindIndex].minBlind) : parseFloat(newBlinds[0].blindLevels[newBlinds[0].blindLevels.length - 1].minBlind),
								bigBlind: (room.currentBlindIndex < newBlinds[0].blindLevels.length) ? parseFloat(newBlinds[0].blindLevels[room.currentBlindIndex].maxBlind) : parseFloat(newBlinds[0].blindLevels[newBlinds[0].blindLevels.length - 1].maxBlind),
								roomId: newRoomIds[i],
								isRebuyIn: allowRebuy
							});
						}
						room = await Sys.Game.Reguler.Texas.Services.RoomServices.update(room);
					}
				} catch (e) {
					console.error("Catched error in texas startBlindTimer in interval function :", e);
				}
			}, 1000);
		} catch (e) {
			console.error("Catched error in texas startBlindTimer function :", e);
		}
	},

	/**
	 * Starts a blind timer for a Texas Hold'em tournament.
	 *
	 * @param {object} tournament - The tournament object containing blind levels and other relevant data.
	 * @return {void}
	 */

	startBlindTimer: async function (tournament) {
		try {
			let newBlinds = await Sys.Game.Common.Services.blindLevelsServices.getBlindLevelsData(tournament.blindLevels);
			Sys.TimeCounter[tournament.id] = (!Sys.TimeCounter[tournament.id]) ? 0 : Sys.TimeCounter[tournament.id];
			Sys.BlindTime[tournament.id] = (!Sys.BlindTime[tournament.id]) ? 0 : Sys.BlindTime[tournament.id];
			clearInterval(Sys.Timers[tournament.id]);
			Sys.Timers[tournament.id] = setInterval(async function (tournament) {
				try {
					const remainingTime = parseFloat(parseFloat(Sys.Tournaments[tournament.id].blind_levels_rise_time * 60) - parseFloat(Sys.BlindTime[tournament.id]));
					console.log("Remain Time in Blind End", remainingTime);
					// console.log("Last Break on Level",Sys.Tournaments[tournament.id].lastBreakOnLevel);
					console.log("Current Blind Level", Sys.Tournaments[tournament.id].currentBlindLevel);
					console.log("Break Frequency", tournament.breakFrequency, Sys.Tournaments[tournament.id].breakLevelTimerZero);
					// console.log("Calculated Modulo",Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency);
					// console.log("Is Last Level",((Sys.Tournaments[tournament.id].currentBlindLevel) === newBlinds[0].blindLevels.length));
					// console.log("Break Level Timer Zero",Sys.Tournaments[tournament.id].breakLevelTimerZero);
					// console.log("Time Counter",Sys.TimeCounter[tournament.id]);

					let stopBlindRise = false;
					if (
						remainingTime <= 0 && //if remaining time is less than or equal to 1 for next blind
						Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel && //if last break on level is less than current blind level
						(Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency === 0) && // if current blind level is multiple of break frequency
						!(Sys.Tournaments[tournament.id].currentBlindLevel === newBlinds[0].blindLevels.length) //if current blind level is not last level
					) {
						console.log("Blind timer won't increase");
						stopBlindRise = true;
						Sys.Tournaments[tournament.id].breakLevelTimerZero = true;
					} else if (
						remainingTime <= 0 &&
						(Sys.Tournaments[tournament.id].currentBlindLevel === newBlinds[0].blindLevels.length)
					) {
						console.log("Blind timer won't increase");
						stopBlindRise = true;
						if ((Sys.Tournaments[tournament.id].currentBlindLevel % tournament.breakFrequency === 0) && Sys.Tournaments[tournament.id].lastBreakOnLevel < Sys.Tournaments[tournament.id].currentBlindLevel) {
							Sys.Tournaments[tournament.id].breakLevelTimerZero = true;
						}
					} else {
						Sys.Tournaments[tournament.id].breakLevelTimerZero = false;
						Sys.BlindTime[tournament.id]++;
						Sys.TimeCounter[tournament.id]++;
					}

					tournament = await Sys.Game.Reguler.Texas.Services.TournamentServices.getById(tournament.id);
					newRoomIds = tournament.rooms;
					let breakLevel = "";
					if (tournament.breakFrequency != 0) {
						breakLevel = Math.ceil(Sys.Tournaments[tournament.id].currentBlindLevel / tournament.breakFrequency);
						breakLevel = tournament.breakFrequency * breakLevel;
						if (breakLevel > newBlinds[0].blindLevels.length) {
							breakLevel = "";
						}
						else {
							if (breakLevel == Sys.Tournaments[tournament.id].currentBlindLevel && stopBlindRise) {
								breakLevel = "Now";
							}
							else {
								breakLevel = "#" + breakLevel;
							}
						}
					}

					const remainingBanPlayers = tournament.tournamentLosers.filter((id) => tournament.banPlayers.includes(id));
					const totalPlayers = tournament.players.length;
					const totalLosers = tournament.tournamentLosers.length - remainingBanPlayers.length;
					const playerOfTournament = (totalPlayers - totalLosers) + "/" + totalPlayers;

					Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(tournament.id).emit('OnBlindLevels', {
						current: {
							smallBlind: Sys.Tournaments[tournament.id].smallBlind,
							bigBlind: Sys.Tournaments[tournament.id].bigBlind,
							level: Sys.Tournaments[tournament.id].currentBlindLevel
						},
						next: {
							smallBlind: newBlinds[0].blindLevels[Sys.Tournaments[tournament.id].currentBlindLevel]?.minBlind || '--',
							bigBlind: newBlinds[0].blindLevels[Sys.Tournaments[tournament.id].currentBlindLevel]?.maxBlind || '--',
						},
						remain: parseFloat(parseFloat(Sys.Tournaments[tournament.id].blind_levels_rise_time * 60) - parseFloat(Sys.BlindTime[tournament.id])),
						breakLevel: breakLevel,
						players: playerOfTournament,
						tournamentId: tournament.id
					});


					if (Sys.Tournaments[tournament.id].currentBlindLevel > tournament.rebuy_level) {
						let rebuyTime = parseFloat(tournament.rebuy_level * tournament.blind_levels_rise_time);
						let resultInMinutes = Sys.TimeCounter[tournament.id] / 60;
						let remaingAddOnTime = parseFloat(tournament.addon_time * 60) - parseFloat(Sys.TimeCounter[tournament.id]);

						if (tournament.rebuy_level > 0) {
							resultInMinutes = resultInMinutes - rebuyTime;
							remaingAddOnTime = remaingAddOnTime + parseFloat(rebuyTime * 60);
						}

						const eligiblePlayers = tournament.players.filter((id) => !tournament.addOnPlayers.includes(id) && !tournament.tournamentLosers.includes(id) && !tournament.banPlayers.includes(id))

						const isAddonAvailable = (resultInMinutes <= tournament.addon_time);

						Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(tournament.id).emit('AddOnTimer', {
							tournamentAddon: isAddonAvailable,
							tournamentId: tournament.id,
							remaingAddOnTime: isAddonAvailable ? remaingAddOnTime : 0,
							eligiblePlayers: eligiblePlayers
						});
					}

					if (remainingBanPlayers.length) {
						await Sys.Game.Reguler.Texas.Services.TournamentServices.updateTourData({ _id: tournament.id }, {
							$pull: { tournamentLosers: remainingBanPlayers },
						});
					}


					const divisor_for_minutes = Sys.BlindTime[tournament.id] % (60 * 60);
					const minutes = Math.floor(divisor_for_minutes / 60);
					console.log("Before Raised", Sys.BlindTime[tournament.id], divisor_for_minutes, minutes);
					console.log((minutes >= parseFloat(Sys.Tournaments[tournament.id].blind_levels_rise_time) && (Sys.Tournaments[tournament.id].currentBlindLevel !== newBlinds[0].blindLevels.length) && !stopBlindRise) ? "Raised" : "Not Raised");
					// Raise Blind Levels
					if (
						minutes >= parseFloat(Sys.Tournaments[tournament.id].blind_levels_rise_time) &&
						(Sys.Tournaments[tournament.id].currentBlindLevel !== newBlinds[0].blindLevels.length) && //It is not last level
						!stopBlindRise //Break is not pending
					) {
						console.log("--------------------------------------------");
						console.log("Blind Levels Raised :");
						console.log("--------------------------------------------");
						Sys.BlindTime[tournament.id] = 0;
						Sys.Tournaments[tournament.id].currentBlindLevel++;
						Sys.Tournaments[tournament.id].smallBlind = newBlinds[0].blindLevels[Sys.Tournaments[tournament.id].currentBlindLevel - 1].minBlind;
						Sys.Tournaments[tournament.id].bigBlind = newBlinds[0].blindLevels[Sys.Tournaments[tournament.id].currentBlindLevel - 1].maxBlind;

						let allowRebuy = false;
						const tournament_time = moment(new Date(tournament.tournament_date_time)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
						const currentTimeUtc = moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
						if (currentTimeUtc > tournament_time && Sys.Tournaments[tournament.id] && !(['Cancel', 'Finished'].includes(tournament.status)) && tournament.rebuy_level > Sys.Tournaments[tournament.id].currentBlindLevel) {
							allowRebuy = true;
						}
						await Sys.Game.Reguler.Texas.Services.TournamentServices.updateTourData({
							_id: tournament.id
						}, {
							smallBlind: Sys.Tournaments[tournament.id].smallBlind,
							bigBlind: Sys.Tournaments[tournament.id].bigBlind
						});

						Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(tournament.id).emit('OnBlindLevelsRaised', {
							tournamentId: tournament.id,
							type: 'reguler',
							message: 'Table Blind Level Raised.',
							smallBlind: Sys.Tournaments[tournament.id].smallBlind,
							bigBlind: Sys.Tournaments[tournament.id].bigBlind,
							isRebuyIn: allowRebuy
						});
					}
				} catch (e) {
					console.error("Catched error in Texas startBlindTimer in interval function :", e);
				}
			}, 1000, tournament);
		} catch (e) {
			console.error("Catched error in Texas startBlindTimer function :", e);
			throw e;
		}
	},

	/**
	 * Updates the agents based on the given entry fee, player, action, and tournament ID.
	 *
	 * @param {number} entry_fee - The entry fee amount.
	 * @param {Object} player - The player object.
	 * @param {string} acton - The action to perform.
	 * @param {string} tournamentId - The tournament ID.
	 * @return {Promise<void>} A promise that resolves when the update is complete.
	 */

	agentsUpdate: async function (entry_fee, player, acton, tournamentId) {
		try {
			let agentId = player.agentId;
			const action = acton;
			const entry_feeTotal_amount = entry_fee;
			let commitionValue = 0;
			let finalCommision = 0
			let commission = 0;
			let agentLevel = {};
			if (player.agentRole == 'admin' || !agentId) {
				agentLevel.level = 1;
			} else {
				agentLevel = await Sys.Game.Common.Services.agentServices.getSingleAgentData({ _id: mongoose.Types.ObjectId(agentId) }, { level: 1 });
			}

			for (let index = 0; index < agentLevel.level; index++) {
				const agent = await Sys.Game.Common.Services.agentServices.getSingleAgentData({ _id: mongoose.Types.ObjectId(agentId), }, null, null, ['chips', 'id', 'parentId', 'level', 'commission', 'username', 'agentRole', 'rake_chips']);
				if (agent) {
					if (agent.level == agentLevel.level) {
						finalCommision = agent.commission;
					} else if (agent.level == 2) {
						finalCommision = 100 - commission;
					} else {
						finalCommision = agent.commission - commission;
					}
					commitionValue = entry_feeTotal_amount * finalCommision / 100;
					const traNumber = + new Date();
					await Sys.Game.Reguler.Texas.Services.ChipsServices.createAgentTransaction({
						user_id: agentId,
						rackToId: agentId,
						rackFromId: player.uniqId,
						rackFrom: "player",
						totalRack: eval(parseFloat(commitionValue).toFixed(4)),
						rackPercent: finalCommision,
						username: agent.username ? agent.username : "",
						receiverName: player.username,
						chips: parseFloat(commitionValue),
						providerEmail: agent.email,
						category: action == "register" ? 'credit' : "debit",
						type: action == "register" ? 'deposit' : "deduct",
						gameNumber: tournamentId,
						remark: action == "register" ? 'Tournament Entry Fee For ' + player.uniqId : action == "checkRegularTournamentStatus" ? "Tournament cancel return Entry Fee on " + player.uniqId : 'Return Entry Fee on tournament leave on ' + player.uniqId,
						gameId: tournamentId,
						transactionNumber: action == "register" ? 'DEP-' + traNumber : 'DE-' + traNumber,
						beforeBalance: agent.rake_chips,
						afterBalance: action == "register" ? parseFloat(agent.rake_chips + parseFloat(commitionValue)) : parseFloat(agent.rake_chips - parseFloat(commitionValue)),
						isTournament: "true",
						rakeChips: true,
					});

					await Sys.Game.Common.Services.agentServices.updateAgentData({ _id: mongoose.Types.ObjectId(agentId) },
						{
							//   rake_chips: action == "register" ? agent.rake_chips + parseFloat(commitionValue) : agent.rake_chips - parseFloat(commitionValue) ,
							$inc: { rake_chips: action == "register" ? parseFloat(commitionValue) : - parseFloat(commitionValue) }
						});
					if (agent.level == 2) break;
					agentId = agent.parentId;
					commission = agent.commission;
				} else {
					const admin = await Sys.Game.Common.Services.UserServices.getSingleUserData({});
					const traNumber = + new Date();
					await Sys.Game.Reguler.Texas.Services.ChipsServices.createAgentTransaction({
						user_id: agent._id.toString(),
						rackToId: agent._id.toString(),
						rackFromId: player.uniqId,
						rackFrom: "player",
						totalRack: eval(parseFloat(entry_feeTotal_amount).toFixed(4)),
						rackPercent: 100,
						username: "admin",
						receiverName: player.username,
						chips: parseFloat(entry_feeTotal_amount),
						category: action == "register" ? 'credit' : "debit",
						type: action == "register" ? 'deposit' : "deduct",
						gameNumber: tournamentId,
						remark: action == "register" ? 'Tournament Entry Fee For ' + player.uniqId : 'Return Entry Fee on tournament leave on ' + player.uniqId,
						gameId: tournamentId,
						transactionNumber: action == "register" ? 'DEP-' + traNumber : 'DE-' + traNumber,
						beforeBalance: admin.rake_chips,
						afterBalance: action == "register" ? parseFloat(admin.rake_chips + parseFloat(entry_feeTotal_amount)) : parseFloat(admin.rake_chips - parseFloat(entry_feeTotal_amount)),
						isTournament: "true",
						rakeChips: true,
					});
					await Sys.Game.Common.Services.UserServices.updateUserData({ _id: agent._id },
						{
							// rake_chips: action == "register" ? admin.rake_chips + parseFloat(entry_feeTotal_amount) : admin.rake_chips - parseFloat(entry_feeTotal_amount) 
							$inc: { rake_chips: action == "register" ? parseFloat(entry_feeTotal_amount) : - parseFloat(entry_feeTotal_amount) }
						});
					break;
				}
			}
		} catch (e) {
			console.error("Error in agentsUpdate function texas reguler", e);
		}
	},

	/**
	 * Distribute players in rooms according to maxPlayers/room
	 * 
	 * @param {int} players : is the total number of players registered for the tournament
	 * @param {int} rooms : is the total number of rooms to be created for the tournament
	 * @returns 
	 */

	playerDistribution: async function (maxPlayers, players) {
		try {
			console.log("Texas playerDistribution function called", maxPlayers, players);

			// room number with number of players in that room
			let playersInMergingRooms = [];

			// get number of rooms for {{players}} to be joined
			let rooms = Math.ceil(parseFloat(players) / maxPlayers);
			console.log("rooms", rooms);

			if (rooms == 0) {
				console.log("No rooms created for playerDistribution");
				return playersInMergingRooms;
			}
			else if (rooms == 1) {
				playersInMergingRooms.push({
					room: 1,
					players: players
				});

				console.log("playersInMergingRooms", playersInMergingRooms);
				return playersInMergingRooms;
			}
			else {
				// merge these number of last rooms from total rooms
				let mergeIn = 2;
				console.log("mergeIn", mergeIn);

				// players per table for all rooms except last {{mergeIn}} rooms
				let playersPerConfirmedRoom = Math.ceil(players / rooms);
				console.log("playersPerConfirmedRoom", playersPerConfirmedRoom);

				// these will be rooms having {{playersPerConfirmedRoom}} players
				let confirmedRooms = parseInt(rooms - mergeIn);
				console.log("confirmedRooms", confirmedRooms);

				// number of players which will be set in {{confirmedRooms}} rooms
				let totalPlayersInConfirmedRooms = parseInt(confirmedRooms * playersPerConfirmedRoom);
				console.log("totalPlayersInConfirmedRooms", totalPlayersInConfirmedRooms);

				// number of players to be merged in last {{mergeIn}} rooms
				let playersToBeMerged = parseInt(players - totalPlayersInConfirmedRooms);
				console.log("playersToBeMerged", playersToBeMerged);

				// add confirmed rooms with their players length into response
				for (let i = 0; i < confirmedRooms; i++) {
					playersInMergingRooms.push({
						room: parseInt(i + 1),
						players: playersPerConfirmedRoom
					});
				}

				// add merging rooms with their appropriate players length into response
				for (let i = 0; i < mergeIn; i++) {
					// current remaining players to be merged
					let playersLength = playersToBeMerged;

					// if current occurrence is not the last occurrence
					if (i != parseInt(mergeIn - 1)) {
						// number of players in current occurrence of {{mergeIn}} rooms
						playersLength = Math.ceil(playersToBeMerged / parseInt(mergeIn - i));
					}

					// console.log("i, playersLength", i, playersLength);
					playersInMergingRooms.push({
						room: parseInt(confirmedRooms + i + 1),
						players: playersLength
					});

					// deduct number of players from total merging players
					playersToBeMerged = parseInt(playersToBeMerged - playersLength);
				}
				console.log("playersInMergingRooms", playersInMergingRooms);

				return playersInMergingRooms;
			}
		} catch (error) {
			console.error("Catched error in Texas playerDistribution :", error);
			return new Error(error);
		}
	},

	/**
	 * Check if all the rooms in the tournament have finished and merge the tables with one player.
	 * @param {Object} tournament - The tournament object
	 * @return {boolean} true if all the rooms have finished else false
	 * @throws {Error} if there is an error while checking for break
	 */
	checkForBreak: async function (tournament) {
		try {
			let OtherRoom = await Promise.all(tournament.rooms.map(r => Sys.Game.Reguler.Texas.Services.RoomServices.get(r)));
			console.log('<=======================================>');
			OtherRoom.map((val) => {
				console.log(`Room Status :${val.id} : ${val.status} : ${val.roomStatusCheckOnBreak}`);
				// if (val.status == "Running") {
				// 	console.log(JSON.stringify(val,null,2));
				// }
			});
			console.log('<=======================================>');
			OtherRoom = OtherRoom.filter(r => (r && r.status !== "Closed"));
			console.log("Most Recent Room Length", OtherRoom.length);
			if (OtherRoom.every(val => (val.roomStatusCheckOnBreak && val.status == "Finished") || val.status == "Waiting")) {
				Sys.Tournaments[tournament.id].ongoingBreak = true;
				let breakTime = parseFloat(parseFloat(Sys.Tournaments[tournament.id].breakPeriod) * 60);
				clearInterval(Sys.Timers[`Break_${tournament.id}`]);
				console.log("Tournament Merging Rooms :", Sys.Tournaments[tournament.id].mergingRooms);
				let swapCall = false;
				Sys.Timers[`Break_${tournament.id}`] = setInterval(async function () {
					try {
						console.log("Break Start :", breakTime);
						Sys.Game.Reguler.Texas.Controllers.TournamentProcess.stopBlindTimer(tournament);
						OtherRoom.map((val) => {
							val.roomStatusCheckOnBreak = false;
							val.breakTimeCheck = true;
						});
						Sys.Io.of(Sys.Config.Namespace.CashRegularTexas)
							.to(tournament.id)
							.emit("OnBreak", {
								timer: breakTime,
								name: "break",
								roomId: tournament.rooms,
							});

						if (!swapCall && OtherRoom.length > 1) {
							//Suffle Players (It should complete in less than 60 seconds in worst case scenarios)
							module.exports.sufflePlayers(OtherRoom, tournament).then((rooms) => {
								OtherRoom = rooms;
							}).catch((error) => {
								console.error(`There was an error while swapping players for tournament ${tournament.id}:`, error);
							});
							swapCall = true;
						}

						breakTime--;
						if (breakTime < 1) {
							clearInterval(Sys.Timers[`Break_${tournament.id}`]); // Clear Break Timer

							// Reset ongoingBreak
							Sys.Tournaments[tournament.id].ongoingBreak = false;
							Sys.Tournaments[tournament.id].lastBreakOnLevel = Sys.Tournaments[tournament.id].currentBlindLevel;
							Sys.Tournaments[tournament.id].breakLevelTimerZero = false;
							Sys.Tournaments[tournament.id].mergingRooms = [] //Empty merging rooms array

							Sys.Game.Reguler.Texas.Controllers.TournamentProcess.startBlindTimer(tournament, tournament.rooms);
							console.log("<============================================>");
							console.log("<=> After Break Timer New Game Starting [] <=>");
							console.log("<============================================>");
							console.log("OtherRoom:-", OtherRoom.length);
							for (let [index, room] of OtherRoom.entries()) {
								// Reset breakTimeCheck for the room

								room.breakTimeCheck = false;

								// Set a staggered timeout based on the index
								setTimeout(() => {
									Sys.Io.of(Sys.Config.Namespace.CashRegularTexas)
										.to(room.id)
										.emit("TableBalanceNotice", {
											roomId: room.id,
											isVisible: false,
											message: "Waiting for table balancing."
										});

									console.log(".... CheckForBreak Start Game.....", index, room.id, room?.game);

									// Start the game for the room
									room.StartGame();
								}, 500 * index);
							}
							// OtherRoom.forEach(async function (room,index) {
							// 	room.breakTimeCheck = false;
							// 	setTimeout(() => {
							// 		Sys.Io.of(Sys.Config.Namespace.CashRegularTexas)
							// 			.to(room.id)
							// 			.emit("TableBalanceNotice",{
							// 			roomId: room.id,
							// 			isVisible: false,
							// 			message:"Waiting for table balancing."
							// 		});
							// 		room.StartGame();
							// 	}, 500 * index);
							// });
						}
					} catch (error) {
						console.error(`Error while starting game after break in ${tournament.id}:`, error);
					}
				}, 1000);
			}
			return true;
		} catch (error) {
			console.error(`Error while checking for tournament break in checkForBreak function ${tournament.id}.`, error);
		}
	},

	/**
	 * @param {[Object]} rooms array of rooms
	 * @param {Object} tournament - The tournament object
	 * @returns {Promise<[Object]>} returns shuffled array of rooms 
	 * @throws {Error} if there was any error while shuffling players
	 */
	sufflePlayers: async function (rooms, tournament) {
		try {
			let players = [];
			let trace = [];
			for (let room of rooms) {
				const roomPlayers = room.players.filter((player) => player.status != "Left")
				players = players.concat(roomPlayers);
				for (const player of roomPlayers) {
					trace.push({
						playerId: player.id,
						oldRoomId: room.id,
						socketId: player.socketId
					});
				}
				room.players = [];
			}

			// players = players.filter((player) => player.status != "Left");

			//Fisher-Yates shuffle algorithm
			for (let i = players.length - 1; i > 0; i--) {
				// Generate a random index between 0 and i
				const randomIndex = Math.floor(Math.random() * (i + 1));
				// Swap the current element with the element at the random index
				[players[i], players[randomIndex]] = [players[randomIndex], players[i]];
			}

			// distribute players in rooms
			const distResult = await module.exports.playerDistribution(tournament.table_size, players.length);
			const roomCount = distResult.length;
			console.log(`Total Rooms will be ${roomCount} after shuffeling.`);

			for (let i = 0; i < roomCount; i++) {
				const room = rooms[i];
				if (room) {
					room.players = players.splice(0, distResult[i].players);
					for (const index in room.players) {
						room.players[index].seatIndex = index;
						trace.find(obj => obj.playerId == room.players[index].id).newRoomId = room.id;
					}
					await Sys.Game.Reguler.Texas.Services.RoomServices.update(room);
				} else {
					console.error(`Room not found for shuffling players in sufflePlayers function ${tournament.id}.`, distResult[i]);
				}
			}

			// Emit events
			for (const player of trace) {
				console.log('Sending broadast for player for table switching', player);
				Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(player.oldRoomId)
					.emit("PlayerLeft", {
						playerId: player.playerId,
						roomId: player.oldRoomId,
					});

				Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to([player.socketId])
					.emit("OnSwitchRoom", {
						newRoomId: player.newRoomId,
						roomId: player.oldRoomId,
					});
				// if (player.oldRoomId !== player.newRoomId) {
				// }
			}

			const closedRoms = rooms.filter((room) => room.players.length == 0);
			for (let room of closedRoms) {
				rooms.splice(rooms.indexOf(room), 1);
				room.status = 'Closed';
				await Sys.Game.Reguler.Texas.Services.RoomServices.update(room);
			}
			return rooms;
		} catch (error) {
			console.error(`Error while shuffling players in sufflePlayers function ${tournament.id}.`, error);
			throw new Error("Error while shuffling players in sufflePlayers function");

		}
	},

}
