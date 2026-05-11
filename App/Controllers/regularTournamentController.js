const Sys = require('../../Boot/Sys');
const mongoose = require('mongoose');
const ObjectId = mongoose.Types.ObjectId;
const moment = require('moment');
module.exports = {

	/**
		Regular Tournament 
	**/

	RegularTournament: async function (req, res) {
		try {
			const data = {
				App: Sys.Config.App.details,
				Agent: req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
				tournamentActive: 'active',
				GameManagementMenu: 'active menu-open'
			};
			return res.render('regularTournament/tournament', data);
		}
		catch (e) {
			console.error("Error while rendering RegularTournament page:", e);
			return res.redirect('/dashboard');
		}
	},

	getRegularTournament: async function (req, res) {
		try {
			let start = parseInt(req.query.start);
			let length = parseInt(req.query.length);
			let search = req.query.search.value;

			let query = { isDelete: false, status: { $nin: ["Finished", "Cancel"] } };
			if (search != '') {
				query.name = { $regex: '.*' + search + '.*' };
			}

			let tournament = await Sys.App.Services.TournamentServices.getTournamentCount(query);
			let data = await Sys.App.Services.TournamentServices.getTouDatatable(query, length, start);
			data = JSON.stringify(data);
			data = JSON.parse(data);
			for (let i = 0; i < data.length; i++) {
				if (data[i].status == 'Running') {
					let roomIds = data[i].rooms.map(x => ObjectId(x));
					let query = { _id: { $in: roomIds }, status: 'Closed' }
					let rooms = await Sys.App.Services.RoomServices.getCountTable(query);
					console.log(rooms)
					data[i].eligibleToDelete = roomIds.length == rooms ? true : false;
				} else {
					data[i].eligibleToDelete = true;
				}
			}
			//  console.log(data)
			const obj = {
				'draw': req.query.draw,
				'recordsTotal': tournament,
				'recordsFiltered': tournament,
				'data': data
			};
			return res.send(obj);
		}
		catch (e) {
			console.error("Error in getRegularTournament", e);
			return res.send({
				'draw': req.query.draw,
				'recordsTotal': 0,
				'recordsFiltered': 0,
				'data': []
			});
		}
	},

	FinishedRegularTournament: async function (req, res) {
		try {
			const data = {
				App: Sys.Config.App.details,
				Agent: req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
				tournamentFinishActive: 'active',
				GameManagementMenu: 'active menu-open'
			};
			return res.render('regularTournament/finished-tournament', data);
		}
		catch (e) {
			console.error("Error while rendering RegularTournament page:", e);
			return res.redirect('/dashboard');
		}
	},

	getFinishedRegularTournament: async function (req, res) {
		try {
			let start = parseInt(req.query.start);
			let length = parseInt(req.query.length);
			let search = req.query.search.value;

			let query = { isDelete: false, $or: [{ status: "Finished" }, { status: "Cancel" }] };
			if (search != '') {
				query.name = { $regex: '.*' + search + '.*' };
			}

			let tournament = await Sys.App.Services.TournamentServices.getTournamentCount(query);
			let data = await Sys.App.Services.TournamentServices.getTouDatatable(query, length, start);
			data = JSON.stringify(data);
			data = JSON.parse(data);
			for (let i = 0; i < data.length; i++) {
				if (data[i].status == 'Running') {
					let roomIds = data[i].rooms.map(x => ObjectId(x));
					let query = { _id: { $in: roomIds }, status: 'Closed' }
					let rooms = await Sys.App.Services.RoomServices.getCountTable(query);
					console.log(rooms)
					data[i].eligibleToDelete = roomIds.length == rooms ? true : false;
				} else {
					data[i].eligibleToDelete = true;
				}
			}
			//  console.log(data)
			const obj = {
				'draw': req.query.draw,
				'recordsTotal': tournament,
				'recordsFiltered': tournament,
				'data': data
			};
			return res.send(obj);
		}
		catch (e) {
			console.error("Error in getRegularTournament", e);
			return res.send({
				'draw': req.query.draw,
				'recordsTotal': 0,
				'recordsFiltered': 0,
				'data': []
			});
		}
	},

	addRegularTournament: async function (req, res) {
		try {
			let stacks = await Sys.App.Services.StacksServices.getByData({});
			let blindLevels = await Sys.App.Services.blindLevelsServices.getBlindLevelsData({});
			let minutes = [];
			let levels = [];
			if (blindLevels) {
				for (let i = 1; i <= 10; i++) {
					levels.push(i);
				}
			}
			let reBuyMinutes = [];
			let minPlayers = [];
			let maxPlayers = [];
			for (let i = 1; i <= 60; i++) {
				minutes.push(i);
			}
			for (let i = 0; i <= 60; i++) {
				reBuyMinutes.push(i);
			}
			for (let i = 2; i <= Sys.Config.App.maxPlayers; i++) {
				minPlayers.push(i);
			}
			for (let i = 3; i <= Sys.Config.App.maxPlayers; i++) {
				maxPlayers.push(i);
			}

			const data = {
				App: Sys.Config.App.details,
				Agent: req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
				GameManagementMenu: 'active menu-open',
				tournamentActive: 'active',
				minutes: minutes,
				reBuyMinutes: reBuyMinutes,
				minPlayers: minPlayers,
				maxPlayers: maxPlayers,
				table_size: 8,
				stacks: stacks,
				blindLevels: blindLevels,
				levels: levels
			};
			return res.render('regularTournament/addTournament', data);
		}
		catch (e) {
			console.error("Error while rendering addRegularTournament page:", e);
			return res.redirect('/dashboard');
		}
	},

	addRegularTournamentPostData: async function (req, res) {
		try {
			console.log("data in add tournament", req.body);
			let payOutRecords = await Sys.Game.Reguler.Omaha.Services.pricePoolServices.getPricePoolDataSelect({
				isFreeRoll: req.body.isFreeRoll,
				minPlayers: req.body.min_players,
				maxPlayers: req.body.max_players,
				pricePoolType: req.body.pricePoolType || "custom"
			});
			if (!payOutRecords[0]) {
				req.flash('error', 'Please create price pool for this type of tournament.');
				return res.redirect('/regular-tournament/addRegularTournament');
			}
			console.log("addRegularTournamentPostData called", req.body);
			// req.body.register_from_date_time = new Date();
			// Get date time in client's local timezone

			if (!req.body.tz) {
				req.body.tz = moment.tz.guess()
				console.log("<<<<<<<<timeZone>>>>>>>>>", req.body.tz);
			}

			let tzRegister_from_date_time = moment.tz(new Date(), req.body.tz);
			let tzTournament_date_time = moment.tz(req.body.tournament_date_time, req.body.tz);

			// Set date time in UTC timezone
			tzRegister_from_date_time = moment.utc(tzRegister_from_date_time).format("YYYY-MM-DD HH:mm");
			tzTournament_date_time = moment.utc(tzTournament_date_time).format("YYYY-MM-DD HH:mm");

			// Set date time in server's local timezone 
			tzRegister_from_date_time = moment.utc(tzRegister_from_date_time).local().format("YYYY-MM-DD HH:mm");
			tzTournament_date_time = moment.utc(tzTournament_date_time).local().format("YYYY-MM-DD HH:mm");

			if (req.body.gameType == "PLO5" || req.body.gameType == "PLO6") {
				req.body.limit = "pot_limit";
			}
			let roomCount = await Sys.App.Services.TournamentServices.getTournamentCount({});
			if (roomCount instanceof Error) {
				req.flash('error', 'Error Fetching Room Count');
			}
			let tableNumber = parseInt(roomCount + 1);
			if (req.body.isFreeRoll == 'true') {
				if (req.body.buy_in > 0 || req.body.entry_fee > 0) {
					req.flash('error', 'Buyin and Entry free must be Zero for Freeroll Tournament.');
					return res.redirect('/regular-tournament/addRegularTournament');
				}
			}

			let blindLevels = await Sys.App.Services.blindLevelsServices.getBlindLevelsData({ _id: req.body.blindLevels });
			if (!blindLevels.length) {
				req.flash('error', 'Blind Level Not Found.');
				return res.redirect('/regular-tournament/addRegularTournament');
			}

			let resData = await Sys.App.Services.TournamentServices.insertTourData({
				name: req.body.name,
				notification: req.body.notification,
				stacks: req.body.stacks,
				buy_in: req.body.buy_in,
				re_buy: req.body.re_buy,
				stacks_chips: req.body.stacks_chips,
				entry_fee: req.body.entry_fee,
				fee: req.body.fee,
				rebuy_level: req.body.rebuy_level,
				rebuy_limit: req.body.rebuy_limit,
				// breaks_time							: req.body.breaks_time,
				breakFrequency: req.body.breakFrequency,
				breakPeriod: req.body.breakPeriod,
				gameType: req.body.gameType,
				limit: req.body.limit,
				game_speed: req.body.game_speed,
				min_players: req.body.min_players,
				max_players: req.body.max_players,
				register_from_date_time: tzRegister_from_date_time,
				tournament_date_time: tzTournament_date_time,
				description: req.body.description,
				blind_levels_rise_time: req.body.blind_levels_rise_time,
				status: 'Waiting',
				isCashGame: req.body.isCashGame,
				blindLevels: req.body.blindLevels,
				isFreeRoll: req.body.isFreeRoll,
				isDelete: false,
				tournamentNumber: 'SPTO' + tableNumber,
				late_register: req.body.late_register,
				knockout_bounty: req.body.knockout_bounty || 0,
				addon_time: req.body.addon_time || 0,
				addon_buy_in: req.body.addon_buy_in || 0,
				addon_stacks_chips: req.body.addon_stacks_chips || 0,
				pricePoolType: req.body.pricePoolType || "custom",
				table_size: req.body.table_size || 8,
				smallBlind: blindLevels[0].blindLevels[0].minBlind,
				bigBlind: blindLevels[0].blindLevels[0].maxBlind,
			});
			console.log(resData);

			// send tournament list update
			Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(resData._id, 'regular');

			req.flash('success', 'Tournaments Created Successfully.');
			return res.redirect('/regular-tournament');
		}
		catch (e) {
			console.error('Error in addRegularTournamentPostData page while rendering', e);
			req.flash('error', 'Something went wrong.');
			return res.redirect('/regular-tournament');
		}
	},

	editRegularTournament: async function (req, res) {
		try {
			let tournament = await Sys.App.Services.TournamentServices.getTourData({ _id: req.params.id });
			let stacks = await Sys.App.Services.StacksServices.getByData({});
			let blindLevels = await Sys.App.Services.blindLevelsServices.getBlindLevelsData({});
			let minutes = [];
			let levels = [];
			let reBuyMinutes = [];
			let minPlayers = [];
			let maxPlayers = [];
			if (blindLevels) {
				for (let i = 1; i <= 10; i++) {
					levels.push(i);
				}
			}
			for (let i = 1; i <= 60; i++) {
				minutes.push(i);
			}
			for (let i = 0; i <= 60; i++) {
				reBuyMinutes.push(i);
			}
			for (let i = 2; i <= Sys.Config.App.maxPlayers; i++) {
				minPlayers.push(i);
			}
			for (let i = 3; i <= Sys.Config.App.maxPlayers; i++) {
				maxPlayers.push(i);
			}

			let tournament_registration_start = moment.utc(tournament.register_from_date_time);
			let tournament_start = moment.utc(tournament.tournament_date_time);

			/* var date2 = new Date(tournament.tournament_date_time), // 10:09 to
			date1 = new Date() // 10:20 is 11 mins

			//Get 1 day in milliseconds
			var one_day = 1000*60*60*24;

			// Convert both dates to milliseconds
			var date1_ms = date1.getTime();
			var date2_ms = date2.getTime();

			// Calculate the difference in milliseconds
			var difference_ms = date2_ms - date1_ms;
			//take out milliseconds
			difference_ms = difference_ms/1000;
			var seconds = Math.floor(difference_ms % 60);
			difference_ms = difference_ms/60; 
			var minutess = Math.floor(difference_ms % 60);
			difference_ms = difference_ms/60; 
			var hours = Math.floor(difference_ms % 24);  
			var days = Math.floor(difference_ms/24);
			date = hours+":"+minutess;*/

			console.log("tournament:-", tournament?.id)

			const data = {
				App: Sys.Config.App.details,
				Agent: req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
				GameManagementMenu: 'active menu-open',
				tournamentActive: 'active',
				tournament: tournament,
				minutes: minutes,
				reBuyMinutes: reBuyMinutes,
				minPlayers: minPlayers,
				maxPlayers: maxPlayers,
				stacks: stacks,
				blindLevels: blindLevels,
				table_size: 8,
				//date : date,
				// tournament_registration_start: tournament_registration_start,
				tournament_start: tournament_start,
				isDelete: false,
				levels: levels
			};
			console.log("data", data)
			return res.render('regularTournament/addTournament', data);
		}
		catch (e) {
			console.error("Error while rendering addRegularTournament page:", e);
			return res.redirect('/dashboard');
		}
	},

	editRegularTournamentPostData: async function (req, res) {
		try {
			console.log("data in edit tournament", req.body);
			let tournament = await Sys.App.Services.TournamentServices.getTourData({
				_id: req.params.id,
				status: { '$nin': ["Running", "Finished"] }
			});

			if (tournament) {

				let payOutRecords = await Sys.Game.Reguler.Omaha.Services.pricePoolServices.getPricePoolDataSelect({
					minPlayers: req.body.min_players,
					maxPlayers: req.body.max_players,
					pricePoolType: req.body.pricePoolType || "custom"
				});

				if (!payOutRecords[0]) {
					req.flash('error', 'Please create price pool for this type of tournament.');
					return res.redirect('/regular-tournament');
				}

				if (!req.body.tz) {
					req.body.tz = moment.tz.guess()
					console.log("<<<<<<<<timeZone>>>>>>>>>", req.body.tz);
				}

				// Get date time in client's local timezone
				let tzRegister_from_date_time = moment.tz(new Date(), req.body.tz);
				let tzTournament_date_time = moment.tz(req.body.tournament_date_time, req.body.tz);

				// Set date time in UTC timezone
				tzRegister_from_date_time = moment.utc(tzRegister_from_date_time).format("YYYY-MM-DD HH:mm");
				tzTournament_date_time = moment.utc(tzTournament_date_time).format("YYYY-MM-DD HH:mm");

				// Set date time in server's local timezone 
				tzRegister_from_date_time = moment.utc(tzRegister_from_date_time).local().format("YYYY-MM-DD HH:mm");
				tzTournament_date_time = moment.utc(tzTournament_date_time).local().format("YYYY-MM-DD HH:mm");

				await Sys.App.Services.TournamentServices.updateTourData({
					_id: req.params.id
				}, {
					name: req.body.name,
					// notification						: req.body.notification,
					// rebuy_time							: req.body.rebuy_time,
					// breaks_time							: req.body.breaks_time,
					breakFrequency: req.body.breakFrequency,
					breakPeriod: req.body.breakPeriod,
					gameType: req.body.gameType,
					// limit										: req.body.limit,
					// game_speed							: req.body.game_speed,
					min_players: req.body.min_players,
					max_players: req.body.max_players,
					// register_from_date_time	: tzRegister_from_date_time,
					tournament_date_time: tzTournament_date_time,
					description: req.body.description,
					blind_levels_rise_time: req.body.blind_levels_rise_time,
					status: 'Waiting',
					// isCashGame							: tournament.isCashGame,
					blindLevels: req.body.blindLevels,
					// isFreeRoll							: tournament.isFreeRoll,
					late_register: req.body.late_register,
					// knockout_bounty					: req.body.knockout_bounty || tournament.knockout_bounty,
					addon_time: req.body.addon_time,
					addon_buy_in: req.body.addon_buy_in,
					addon_stacks_chips: req.body.addon_stacks_chips,
					rebuy_level: req.body.rebuy_level,
					rebuy_limit: req.body.rebuy_limit,
					table_size: req.body.table_size || 8
				});

				// send tournament list update
				Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(tournament._id, 'regular');

				req.flash('success', 'Tournaments updated successfully');
				return res.redirect('/regular-tournament');
			} else {
				req.flash('error', 'Tournaments is not updated bcz tournament status is finished or running');
				return res.redirect('/regular-tournament');
			}
		}
		catch (e) {
			console.error("Error in editRegularTournamentPostData", e);
			req.flash('error', 'Server error while updating tournament');
			return res.redirect('/regular-tournament');
		}
	},

	deleteRegularTournament: async function (req, res) {
		try {
			let tournament = await Sys.App.Services.TournamentServices.getTourData({ _id: req.body.id });
			console.log("called deleteRegularTournament", req.body.id)
			if (tournament) {
				console.log('deleting tournament', tournament.status);

				if (tournament.status == "Waiting") {
					// for (let index = 0; index < tournament.players.length; index++) {
					// 	console.log("tournament.players",tournament.players[index]);
					// 	let playerDetails = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: tournament.players[index] });
					// 	console.log("playerDetails",playerDetails);
					// 	if(playerDetails){
					// 		tournament.tournamentTotalChips = parseFloat(tournament.tournamentTotalChips - parseFloat(tournament.buy_in  - tournament.knockout_bounty ));
					// 		let traNumber = + new Date();
					// 		await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
					// 			'receiverId': playerDetails._id,
					// 			'sessionId': tournament.playersSestionIds[index],
					// 			'receiverRole' : "player",
					// 			'providerId': "-",
					// 			'providerRole': 'tournament',
					// 			'providerEmail': "tournament ",
					// 			'chips': parseFloat(tournament.entry_fee + tournament.buy_in),
					// 			'remark': 'Return Entry Fee on tournament Cancel',
					// 			'transactionNumber':  'DEP-' + traNumber,
					// 			'uniqId': playerDetails.uniqId,
					// 			'beforeBalance': eval( parseFloat(playerDetails.chips).toFixed(2) ),
					// 			'afterBalance': eval( (parseFloat(playerDetails.chips ) + parseFloat(tournament.entry_fee) + parseFloat(tournament.buy_in))),
					// 			'type': 'deposit',
					// 			'category': 'credit',
					// 			'status': 'success'
					// 		});
					// 	}
					// }
					// await Sys.App.Services.PlayerServices.updateMultiplePlayerData({
					// 	_id: { $in: tournament.players }
					// }, {
					// 	$inc: { chips: parseFloat(tournament.entry_fee + tournament.buy_in) },
					// });
					// await Sys.App.Services.TournamentServices.updateTourData({ _id: tournament._id }, { players: [],status: 'Cancel'});
				} else if (tournament.status == "Running") {
					if (tournament.gameType == 'texas') {
						Sys.Game.Reguler.Texas.Controllers.TournamentProcess.stopBlindTimer(tournament);
						for (let i = 0; i < tournament.rooms.length; i++) {
							const roomId = tournament.rooms[i];
							let room = await Sys.Game.Reguler.Texas.Services.RoomServices.get(roomId);
							if (room) {
								room.status = "Closed";
								for (let j = 0; j < room.players.length; j++) {
									clearTimeout(Sys.Timers[room.id]);
									clearInterval(Sys.Timers[room.id]);
									room.players[j].status = 'Left';
									await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(room.id).emit('PlayerLeft', { 'playerId': room.players[j].id, roomId: room.id });
									room = await Sys.Game.Reguler.Texas.Services.RoomServices.update(room);
									// await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to([room.players[j].socketId]).emit('CancelTournament', { message: 'Tournament is cancelled by the admin. \nFee will be returned to you.'});
								}
							}
							await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(room.id).emit('CancelTournament', {
								message: 'Tournament is cancelled by the admin. \nFee will be returned to you.',
								roomId: room.id,
								tournamentId: tournament.id
							});
							// await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(room.id).emit('ResetGame', {roomId: room.id});
						}
					} else if (tournament.gameType == 'omaha') {
						Sys.Game.Reguler.Omaha.Controllers.TournamentProcess.stopBlindTimer(tournament);
						for (let i = 0; i < tournament.rooms.length; i++) {
							const roomId = tournament.rooms[i];
							let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(roomId);
							if (room) {
								room.status = "Closed";
								for (let j = 0; j < room.players.length; j++) {
									clearTimeout(Sys.Timers[room.id]);
									clearInterval(Sys.Timers[room.id]);
									room.players[j].status = 'Left';
									await Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(room.id).emit('PlayerLeft', { 'playerId': room.players[j].id, roomId: room.id });
									room = await Sys.Game.Reguler.Omaha.Services.RoomServices.update(room);
									// await Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to([room.players[j].socketId]).emit('CancelTournament', { message: 'Tournament is cancelled by the admin. \nFee will be returned to you.'});
								}
							}
							await Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(room.id).emit('CancelTournament', {
								message: 'Tournament is cancelled by the admin. \nFee will be returned to you.',
								roomId: room.id,
								tournamentId: tournament.id
							});
						}
					} else if (tournament.gameType == 'PLO6') {
						Sys.Game.Reguler.PLO6.Controllers.TournamentProcess.stopBlindTimer(tournament);
						for (let i = 0; i < tournament.rooms.length; i++) {
							const roomId = tournament.rooms[i];
							let room = await Sys.Game.Reguler.PLO6.Services.RoomServices.get(roomId);
							if (room) {
								room.status = "Closed";
								for (let j = 0; j < room.players.length; j++) {
									clearTimeout(Sys.Timers[room.id]);
									clearInterval(Sys.Timers[room.id]);
									room.players[j].status = 'Left';
									await Sys.Io.of(Sys.Config.Namespace.CashRegularPLO6).to(room.id).emit('PlayerLeft', { 'playerId': room.players[j].id, roomId: room.id });
									room = await Sys.Game.Reguler.PLO6.Services.RoomServices.update(room);
									// await Sys.Io.of(Sys.Config.Namespace.CashRegularPLO6).to([room.players[j].socketId]).emit('CancelTournament', { message: 'Tournament is cancelled by the admin. \nFee will be returned to you.'});
								}
							}
							await Sys.Io.of(Sys.Config.Namespace.CashRegularPLO6).to(room.id).emit('CancelTournament', {
								message: 'Tournament is cancelled by the admin. \nFee will be returned to you.',
								roomId: room.id,
								tournamentId: tournament.id
							});
						}
					} else {
						Sys.Game.Reguler.PLO5.Controllers.TournamentProcess.stopBlindTimer(tournament);
						for (let i = 0; i < tournament.rooms.length; i++) {
							const roomId = tournament.rooms[i];
							let room = await Sys.Game.Reguler.PLO5.Services.RoomServices.get(roomId);
							if (room) {
								room.status = "Closed";
								for (let j = 0; j < room.players.length; j++) {
									clearTimeout(Sys.Timers[room.id]);
									clearInterval(Sys.Timers[room.id]);
									room.players[j].status = 'Left';
									await Sys.Io.of(Sys.Config.Namespace.CashRegularPLO5).to(room.id).emit('PlayerLeft', { 'playerId': room.players[j].id, roomId: room.id });
									room = await Sys.Game.Reguler.PLO5.Services.RoomServices.update(room);
									// await Sys.Io.of(Sys.Config.Namespace.CashRegularPLO5).to([room.players[j].socketId]).emit('CancelTournament', { message: 'Tournament is cancelled by the admin. \nFee will be returned to you.'});
								}
							}
							await Sys.Io.of(Sys.Config.Namespace.CashRegularPLO5).to(room.id).emit('CancelTournament', {
								message: 'Tournament is cancelled by the admin. \nFee will be returned to you.',
								roomId: room.id,
								tournamentId: tournament.id
							});
						}
					}
					// for (let index = 0; index < tournament.players.length; index++) {
					// 	console.log("tournament.players", tournament.players[index]);
					// 	let playerDetails = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: tournament.players[index] });
					// 	console.log("playerDetails", playerDetails);
					// 	if(playerDetails){
					// 		tournament.tournamentTotalChips = parseFloat(tournament.tournamentTotalChips - parseFloat(tournament.buy_in + tournament.entry_fee ));
					// 		let traNumber = + new Date();
					// 		await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
					// 			'receiverId': playerDetails._id,
					// 			'sessionId': tournament.playersSestionIds[index],
					// 			'receiverRole': "player",
					// 			'providerId': "-",
					// 			'providerRole': 'tournament',
					// 			'providerEmail': "tournament ",
					// 			'chips': parseFloat(tournament.entry_fee + tournament.buy_in),
					// 			'remark': 'Return Entry Fee on tournament Cancel',
					// 			'transactionNumber': 'DEP-'+ traNumber,
					// 			'uniqId': playerDetails.uniqId,
					// 			'beforeBalance': eval( parseFloat(playerDetails.chips).toFixed(2) ),
					// 			'afterBalance': eval( (parseFloat(playerDetails.chips ) + parseFloat(tournament.entry_fee) + parseFloat(tournament.buy_in))),
					// 			'type': 'deposit',
					// 			'category': 'credit',
					// 			'status': 'success'
					// 		});
					// 	}
					// }
					// await Sys.App.Services.PlayerServices.updateMultiplePlayerData({
					// 	_id: { $in: tournament.players }
					// }, {
					// 	$inc: { chips: parseFloat(tournament.entry_fee + tournament.buy_in) }
					// });
					// await Sys.App.Services.TournamentServices.updateTourData({ _id: tournament._id }, { players: [], tournamentTotalChips: 0, status: 'Cancel'});
				}
				if (tournament.status !== 'Finished') {
					await Sys.Game.Common.Controllers.TournamentController.refundPlayers(tournament);
				}

				if (tournament.status != "Running") {
					await Sys.App.Services.TournamentServices.updateTourData({
						_id: tournament._id
					}, {
						tournamentTotalChips: tournament.tournamentTotalChips,
						isDelete: true
					});
					// send tournament list update
					Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(tournament._id, 'regular');
				}

				return res.send("success");
			} else {
				return res.send("error tournament is not found Or status is not waiting");
			}
		}
		catch (e) {
			console.error("Error in deleteTournament", e);
			return res.send("error tournament is not found Or status is not waiting");
		}
	},

	RegularTournamentReport: async function (req, res) {
		try {
			let reg_tournament = await Sys.App.Services.TournamentServices.getPopulatedData({ _id: req.params.id }, null, null, 'stacks');
			let date_time = {}
			let date = new Date(reg_tournament[0].register_from_date_time);
			date_time.formattedDate = `${String(date.getDate()).padStart(2, '0')} - ${String(date.getMonth() + 1).padStart(2, '0')} - ${date.getFullYear()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
			date = new Date(reg_tournament[0].tournament_date_time);
			date_time.tournament_date = `${String(date.getDate()).padStart(2, '0')} - ${String(date.getMonth() + 1).padStart(2, '0')} - ${date.getFullYear()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
			let gameCount = await Sys.App.Services.GameService.aggregateQuery([{ $match: { roomId: { $in: reg_tournament[0].rooms } } }, { $count: "totalGame" }]);

			let reBuyData = "NA";
			if (reg_tournament[0].rebuy_level > 0) {
				if (reg_tournament[0].rebuy_limit > 0) {
					reBuyData = reg_tournament[0].rebuy_limit + "X / Level " + reg_tournament[0].rebuy_level;
				}
				else {
					reBuyData = "Unlimited / Level " + reg_tournament[0].rebuy_level;
				}
			}

			let addOnData = "NA";
			if (reg_tournament[0].addon_time > 0) {
				addOnData = reg_tournament[0].addon_buy_in + "/" + reg_tournament[0].addon_stacks_chips + "/" + reg_tournament[0].addon_time + " min";
			}

			let data = {
				App: Sys.Config.App.details,
				Agent: req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
				GameManagementMenu: 'active menu-open',
				tournamentActive: 'active',
				reg_tournament: reg_tournament[0],
				reg_tournament_date: date_time,
				gameCount: (gameCount.length > 0) ? gameCount[0].totalGame : 0,
				rebuy: reBuyData,
				addOn: addOnData
			};
			return res.render('regularTournament/report', data);
		}
		catch (e) {
			console.error("Error in RegularTournamentReport", e);
			return res.redirect('/dashboard');
		}
	},

	getTournamentPlayers: async function (req, res) {
		try {
			let reg_tournament = await Sys.App.Services.TournamentServices.getByData({ _id: req.params.id });
			// console.log("reg_tournament[0]", reg_tournament[0]);
			let start = parseInt(req.query.start);
			let length = parseInt(req.query.length);
			let search = req.query.search.value;

			let query = {};
			if (search != '') {
				query = { '_id': { $in: reg_tournament[0].players }, username: { $regex: '.*' + search + '.*' } };
			} else {
				query = { '_id': { $in: reg_tournament[0].players } };
			}
			let tournament = await Sys.App.Services.PlayerServices.getPlayerCount(query);
			let data = await Sys.App.Services.PlayerServices.getPlayerDatatable(query, length, start);
			// console.log("data", data);

			let addOnPlayers = reg_tournament[0].addOnPlayers;
			for (let i = 0; i < data.length; i++) {
				data[i].addOn = (addOnPlayers.includes(data[i]._id.toString())) ? "Yes" : "No";
				// data[i].lateRegister = reg_tournament[0].lateRegisteredPlayers.includes(data[i]._id) ? "Yes" : "No";
				data[i].rebuys = 0;
				for (let j = 0; j < reg_tournament[0].reBuyInPlayers.length; j++) {
					if (data[i]._id == reg_tournament[0].reBuyInPlayers[j].playerId) {
						data[i].rebuys = reg_tournament[0].reBuyInPlayers[j].rebuyTimes;
						break;
					}
				}
			}

			const obj = {
				'draw': req.query.draw,
				'recordsTotal': tournament,
				'recordsFiltered': tournament,
				'data': data
			};
			return res.send(obj);
		}
		catch (e) {
			console.error("Error in getTournamentPlayers", e);
			return res.send({
				'draw': req.query.draw,
				'recordsTotal': 0,
				'recordsFiltered': 0,
				'data': []
			});
		}
	},

	getTournamentRooms: async function (req, res) {
		try {
			console.log(JSON.stringify(req.query, null, 2));
			let reg_tournament = await Sys.App.Services.TournamentServices.getByData({ _id: req.params.id });
			let start = parseInt(req.query.start);
			let length = parseInt(req.query.length);

			let query = { '_id': { $in: reg_tournament[0].rooms } };

			let rooms = await Sys.App.Services.RoomServices.getCountTable(query);
			let data = await Sys.App.Services.RoomServices.getRoomDatatable(query, length, start);
			const obj = {
				'draw': req.query.draw,
				'recordsTotal': rooms,
				'recordsFiltered': rooms,
				'data': data
			};
			return res.send(obj);
		}
		catch (e) {
			console.error("Error in getTournamentRooms", e);
			return res.send({
				'draw': req.query.draw,
				'recordsTotal': 0,
				'recordsFiltered': 0,
				'data': []
			})
		}
	},

	getRegularTournamentGame: async function (req, res) {
		try {
			const data = {
				App: Sys.Config.App.details, Agent: req.session.details,
				gameId: req.params.id,
				error: req.flash("error"),
				success: req.flash("success"),
				tournamentActive: 'active',
				GameManagementMenu: 'active menu-open'
			};
			return res.render('regularTournament/regularGameList', data);
		}
		catch (e) {
			console.error("Error in getRegularTournamentGame", e);
			req.flash('error', 'Something went wrong');
			return res.redirect('/dashboard');
		}
	},

	getRegularTournamentGameData: async function (req, res) {
		try {
			let start = parseInt(req.query.start);
			let length = parseInt(req.query.length);
			let search = req.query.search.value;
			let val = 'PCG';
			let query = {};
			if (search != '') {
				query = { roomId: req.params.id, gameNumber: { $regex: '.*' + search + '.*' } };
			} else {
				query = { roomId: req.params.id };
			}

			// let gameCount = 0;
			let gameCount = await Sys.App.Services.GameService.getGameCount(query);
			let data = await Sys.App.Services.GameService.getGameDatatable(query, length, start);
			// gameCount = data.length;
			const obj = {
				'draw': req.query.draw,
				'recordsTotal': gameCount,
				'recordsFiltered': gameCount,
				'data': data
			};
			return res.send(obj);
		}
		catch (e) {
			console.error("Error in getRegularTournamentGameData", e);
			return res.send({
				'draw': req.query.draw,
				'recordsTotal': 0,
				'recordsFiltered': 0,
				'data': []
			})
		}
	},

	removePlayerFromTournament: async function (req, res) {
		try {
			const gameTypes = {
				texas: Sys.Game.Reguler.Texas,
				omaha: Sys.Game.Reguler.Omaha,
				PLO5  : Sys.Game.Reguler.PLO5,
				PLO6  : Sys.Game.Reguler.PLO6
			}
			const nameSpace = {
				texas: Sys.Config.Namespace.CashRegularTexas,
				omaha: Sys.Config.Namespace.CashRegularOmaha,
				PLO5  : Sys.Config.Namespace.CashRegularPLO5,
				PLO6  : Sys.Config.Namespace.CashRegularPLO6
			}
			// console.log("called removePlayerFromTournament");
			const tournament = await Sys.App.Services.TournamentServices.getTourData({ _id: req.body.tournamentId });
			if (tournament) {
				if (['Waiting', 'Running'].includes(tournament.status)) {
					const playerDetails = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: req.body.playerId });
					console.log(`Removing ${playerDetails.username} : ${playerDetails._id} from running tournament.`);
					if (playerDetails) {

						//deduct freeroll amount from admin account end
						await Sys.App.Services.PlayerServices.FindOneUpdatePlayerData({ _id: playerDetails.id }, {
							$inc: { chips: parseFloat(tournament.entry_fee + tournament.buy_in) }
						}, { new: true });

						const traNumber = + new Date();
						await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
							'receiverId': playerDetails._id,
							'sessionId': tournament.playersSestionIds[tournament.players.indexOf(playerDetails._id)],
							'receiverRole': "player",
							'providerId': "-",
							'providerRole': 'tournament',
							'providerEmail': "tournament ",
							'chips': parseFloat(tournament.entry_fee + tournament.buy_in),
							'remark': 'Return Entry Fee on player remove',
							'transactionNumber': 'DEP-' + traNumber,
							'uniqId': playerDetails.uniqId,
							'beforeBalance': eval(parseFloat(playerDetails.chips).toFixed(2)),
							'afterBalance': eval((parseFloat(playerDetails.chips) + parseFloat(tournament.entry_fee) + parseFloat(tournament.buy_in))),
							'type': 'deposit',
							'category': 'credit',
							'status': 'success',
						});
						// await Sys.App.Services.PlayerServices.updatePlayerData({ _id: playerDetails._id },{ $inc: { chips: parseFloat(tournament.entry_fee + tournament.buy_in) }});
						await Sys.App.Services.TournamentServices.updateTourData({ _id: tournament._id }, {
							$pull: { players: playerDetails.id },
							$push: { banPlayers: playerDetails.id },
							$inc: { tournamentTotalChips: -parseFloat(tournament.buy_in - tournament.knockout_bounty) }
						})
						// console.log(response)
					}
					console.log("tournament.status:-", tournament.status)
					console.log("tournament.gameType:-", tournament.gameType)
					if (tournament.status == 'Running') {
						roomLable:
						for (let i = 0; i < tournament.rooms.length; i++) {
							const roomId = tournament.rooms[i];
							let room = await gameTypes[tournament.gameType].Services.RoomServices.get(roomId);
							if (room && room.status != "Closed") {
								for (let j = 0; j < room.players.length; j++) {
									if (room.players[j].id == playerDetails.id) {
										console.log("final Room =", room.id)
										let currentPlayer = room.getCurrentPlayer();
										if ((currentPlayer && (currentPlayer.id == room.players[j].id) && room.game)) {
											clearTimeout(Sys.Timers[room.id]); // Clear Turn Timer
											clearInterval(Sys.Timers[room.id]);
											await gameTypes[tournament.gameType].Controllers.RoomProcess.playerDefaultAction(room.id);
										}
										room.players[j].status = "Left";
										room.players[j].sitOutNextHand = false;
										room.players[j].sitOutNextBigBlind = false;
										room.players[j].defaultActionCount = 0;
										room.players[j].oldPlayerLeftTime = new Date();
										room.players[j].idealTime = null;
										Sys.Io.of(nameSpace[tournament.gameType]).to(room.id).emit('PlayerLeft', { 'playerId': room.players[j].id, roomId: room.id });
										await gameTypes[tournament.gameType].Services.RoomServices.update(room);
										Sys.Io.of(nameSpace[tournament.gameType]).to(room.id).emit('BanPlayerTournament', {
											roomId: room.id,
											tournamentId: tournament.id,
											banPlayerId: playerDetails.id,
											banPlayerName: playerDetails.username,
											message: 'been removed from the tournament'
										});
										break roomLable;
									}
								}
							}
						}
					}
					// send tournament list update
					Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(tournament._id, 'regular');
					return res.send({ 'status': 'success', 'message': 'player removed from the tournament' });
				} else {
					return res.send({ 'status': 'fail', 'message': `Can't remove player because tournament ${tournament.status}` });
				}
			} else {
				return res.send({ 'status': 'fail', 'message': 'Tournament not found' });
			}
		} catch (err) {
			console.error("error in removePlayerFromTournament", err)
			return res.send({ 'status': 'fail', 'message': 'Something went wrong' });
		}
	},

	startGameinTournament: async function (req, res) {
		try {
			const gameTypes = {
				texas: Sys.Game.Reguler.Texas,
				omaha: Sys.Game.Reguler.Omaha,
				PLO5: Sys.Game.Reguler.PLO5,
				PLO6: Sys.Game.Reguler.PLO6
			}
			console.log("startGameinTournament function called", req.params.id);
			let tourRoom = await gameTypes[roomData.gameType].Services.RoomServices.get(roomData.id);
			console.log("tourRoom", tourRoom?.id, tourRoom?.status);
			if (tourRoom && tourRoom.status != "Closed" && tourRoom.players.filter(p => p.status !== "Left").length >= 2) {
				console.log("The Required Room found and going to start the game");
				clearTimeout(Sys.Timers[tourRoom.id]);
				clearInterval(Sys.Timers[tourRoom.id]);
				tourRoom.StartGame();
			} else {
				console.log("The Required Room is not found");
			}
			return res.send("Ok");
		} catch (error) {
			console.error("Error in startGameinTournament", error);
			return res.send("No");
		}
	}
}
