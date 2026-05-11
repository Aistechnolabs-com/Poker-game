const mongoose = require('mongoose');
const crypto = require('crypto');
const Sys = require('../Boot/Sys');
const Chat = require('../App/Models/chat.js');
const fortuna = require("javascript-fortuna");
const jwt = require('jsonwebtoken');
const { v1: uuidv1 } = require("uuid");
const jwtcofig = {
	secret: "AisJwtAuth",
};
fortuna.init();

module.exports = {

	numFormater: function (num) {
		try {
			var si = [
				{ value: 1, symbol: "" },
				{ value: 1E3, symbol: "k" },
				{ value: 1E6, symbol: "M" },
				{ value: 1E9, symbol: "G" },
				{ value: 1E12, symbol: "T" },
				{ value: 1E15, symbol: "P" },
				{ value: 1E18, symbol: "E" }
			];
			var rx = /\.0+$|(\.[0-9]*[1-9])0+$/;
			var i;
			for (i = si.length - 1; i > 0; i--) {
				if (num >= si[i].value) {
					break;
				}
			}
			return (num / si[i].value).toFixed(0).replace(rx, "$1") + si[i].symbol;
		} catch (e) {
			console.log("");
			return 0;
		}
	},

	getAgoTime: function (date) {
		let incommingDate = new Date(date);
		let currentDate = new Date();
		let seconds = (currentDate.getTime() - incommingDate.getTime()) / 1000;
		console.log(seconds)
		let message = "few seconds ago"
		if (seconds > 60) {
			if (Math.floor(seconds / (24 * 60 * 60)) < 1) {
				if (Math.floor(seconds / 3600) < 1) {
					message = (Math.floor(seconds % 3600 / 60)) + " minutes ago";
				} else {
					if (Math.floor(seconds / 3600) == 1) {
						message = (Math.floor(seconds / 3600)) + " hour ago";
					} else {
						message = (Math.floor(seconds / 3600)) + " hours ago";
					}
				}
			} else {
				message = (Math.floor(seconds / (24 * 60 * 60))) + " day ago";
			}
		}
		return message;
	},

	Transaction: async function (data) {
		console.log("called Transaction", data);

		let opts = {};
		let session = null;
		if (process.env.DATABASE_REPLICA_SET_NAME) {
			session = await mongoose.startSession();
			session.startTransaction();
			opts = { session: session };
		} else {
			opts = {};
		}

		try {
			let toDetails;
			let fromDetails;

			{
				if (data.toRole == "admin") {
					toDetails = await Sys.App.Services.UserServices.getUserCount({ _id: data.to });
					if (!toDetails) {
						console.log("This (" + data.to + ") Admin Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.to + ") Admin Detail Not Found."
						});
						throw { "status": "Error", "message": "This Admin Detail Not Found." };
					}
				} else if (data.toRole == "agent") {
					toDetails = await Sys.App.Services.agentServices.getAgentCount({ _id: data.to });
					if (!toDetails) {
						console.log("This (" + data.to + ") Agent Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.to + ") Agent Detail Not Found."
						});
						throw { "status": "Error", "message": "This Agent Detail Not Found." };
					}
				} else if (data.toRole == "player") {
					toDetails = await Sys.Game.Common.Services.PlayerServices.getPlayerCount({ _id: data.to });
					if (!toDetails) {
						console.log("This (" + data.to + ") Player Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.to + ") Player Detail Not Found."
						});
						throw { "status": "Error", "message": "This Player Detail Not Found." };
					}
				} else if (data.toRole == "system") {
					toDetails = await Sys.App.Services.SettingsServices.getSettingsData({ _id: data.to });
					console.log("", toDetails);
					if (!toDetails) {
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.to + ") System Detail Not Found."
						});
						console.log("This (" + data.to + ") System Detail Not Found.");
						throw { "status": "Error", "message": "This System Detail Not Found." };
					}
				}

				if (data.fromRole == "admin") {
					toDetails = await Sys.App.Services.UserServices.getUserCount({ _id: data.from });
					if (!toDetails) {
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") Admin Detail Not Found."
						});
						console.log("This (" + data.from + ") Admin Detail Not Found.");
						throw { "status": "Error", "message": "This Admin Detail Not Found." };
					}
				} else if (data.fromRole == "agent") {
					toDetails = await Sys.App.Services.agentServices.getAgentCount({ _id: data.from });
					if (!toDetails) {
						console.log("This (" + data.from + ") Agent Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") Agent Detail Not Found."
						});
						throw { "status": "Error", "message": "This Agent Detail Not Found." };
					}
				} else if (data.fromRole == "player") {
					toDetails = await Sys.Game.Common.Services.PlayerServices.getPlayerCount({ _id: data.from });
					if (!toDetails) {
						console.log("This (" + data.from + ") Player Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") Player Detail Not Found."
						});
						throw { "status": "Error", "message": "This Player Detail Not Found." };
					}
				} else if (data.fromRole == "system") {
					toDetails = await Sys.App.Services.SettingsServices.getSettingsData({ _id: data.from });
					if (!toDetails) {
						console.log("This (" + data.from + ") System Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") System Detail Not Found."
						});
						throw { "status": "Error", "message": "This System Detail Not Found." };
					}
				}
			}

			console.log("action :", data.action);
			if (data.action == "Add" || data.action == "add") {
				if (data.fromRole == "admin" && data.toRole != "self") {
					fromDetails = await Sys.App.Services.UserServices.findUpdateUserData({ _id: data.from }, { $inc: { chips: -data.chips } }, opts);
					if (!fromDetails) {
						console.log("This (" + data.fromRole + ") Admin Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") Admin Detail Not Found."
						});

						throw { "status": "Error", "message": "This Admin Detail Not Found." };
					} else if (fromDetails.chips < 0 || fromDetails.chips < data.chips) {
						console.log(" Admin does not have enough chips.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") Admin Insufficient chips In Your Wallet."
						});
						throw { "status": "Error", "message": "This Admin  does not have enough chips." };
					}
					if (data.toRole == "agent") {
						console.log("requested is admin and transaction with admin of agents or all agents");
						toDetails = await Sys.App.Services.agentServices.FindOneUpdateAgentData({ _id: data.to }, { $inc: { chips: data.chips } }, opts);
						if (!toDetails) {
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.to,
								providerId: data.from,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Agent Detail Not Found."
							});
							console.log("This (" + data.toRole + ") Agent Detail Not Found.");
							throw { "status": "Error", "message": "This Agent Detail Not Found." };
						} else if (toDetails.chips < 0) {
							console.log("This (" + data.toRole + ") Agent does not have enough chips.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.to,
								providerId: data.from,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Agent does not have enough chips."
							});
							throw { "status": "Error", "message": "This Agent does not have enough chips." };
						}
					} else if (data.toRole == "player") {
						console.log("requested is admin and transaction with admin of players or all players");
						toDetails = await Sys.Game.Common.Services.PlayerServices.FindOneUpdatePlayerData({ _id: data.to }, { $inc: { chips: data.chips } }, opts);
						if (!toDetails) {
							console.log("This (" + data.toRole + ") Player Detail Not Found.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.to,
								providerId: data.from,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Player Detail Not Found."
							});
							throw { "status": "Error", "message": "This Player Detail Not Found." };
						} else if (toDetails.chips < 0) {
							console.log("This (" + data.toRole + ") Player does not have enough chips.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.to,
								providerId: data.from,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Player does not have enough chips."
							});
							throw { "status": "Error", "message": "This Player does not have enough chips." };
						}
					} else if (data.toRole == "system") {
						toDetails = await Sys.App.Services.SettingsServices.FindOneAndUpdateSettingsData({ _id: data.to }, { $inc: { systemChips: data.chips } }, opts);
						if (!toDetails) {
							console.log("This (" + data.toRole + ") System Detail Not Found.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.to,
								providerId: data.from,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") System Detail Not Found."
							});
							throw { "status": "Error", "message": "This System Detail Not Found." };
						}
					}

					let traNumber = + new Date();
					await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
						'receiverId': fromDetails.id,
						'receiverRole': fromDetails.role,
						'providerId': toDetails.id,
						'providerRole': data.toRole == "system" ? "system" : toDetails.role,
						'providerEmail': data.toRole == "system" ? "system" : data.toRole == "player" ? toDetails.username : toDetails.email,
						'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
						'message': data.toRole == "system" ? 'Transaction To system' : data.toRole == "player" ? 'Transaction To ' + toDetails.uniqId : 'Transaction To ' + toDetails.email,
						'remark': data.toRole == "system" ? 'Transaction To system' : data.toRole == "player" ? 'Transaction To ' + toDetails.uniqId : 'Transaction To ' + toDetails.email,
						'transactionNumber': 'DE-' + traNumber,
						'beforeBalance': eval(parseFloat(fromDetails.chips).toFixed(2)),
						'afterBalance': eval(parseFloat(fromDetails.chips).toFixed(2) - parseFloat(data.chips).toFixed(2)),
						'type': 'deduct',
						'status': 'success'
					});
					console.log(toDetails);
					await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
						'receiverId': data.toRole != "system" ? toDetails.id : "System",
						'receiverRole': toDetails.role,
						'providerId': fromDetails.id,
						'providerRole': fromDetails.role,
						'providerEmail': fromDetails.email,
						'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
						'message': 'Received From ' + fromDetails.email,
						'remark': 'Received From ' + fromDetails.email,
						'transactionNumber': 'DEP-' + traNumber,
						'beforeBalance': data.toRole == "system" ? +parseFloat(toDetails.systemChips).toFixed(2) : eval(parseFloat(toDetails.chips).toFixed(2)),
						'afterBalance': data.toRole == "system" ? parseFloat(parseFloat(toDetails.systemChips) + parseFloat(data.chips)) : parseFloat(parseFloat(toDetails.chips) + parseFloat(data.chips)).toFixed(2),
						'type': 'deposit',
						'category': 'credit',
						'status': 'success'
					});
				} else if (data.fromRole == "agent") {
					fromDetails = await Sys.App.Services.agentServices.FindOneUpdateAgentData({ _id: data.from }, { $inc: { chips: -data.chips } }, opts);
					if (!fromDetails) {
						console.log("This (" + data.fromRole + ") Agent Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") Agent Detail Not Found."
						});
						throw { "status": "Error", "message": "This Agent Detail Not Found." };
					} else if (fromDetails.chips < 0 || fromDetails.chips < data.chips) {
						console.log("This (" + data.fromRole + ") Agent insufficient chips In Your Wallet.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") Agent insufficient chips In Your Wallet."
						});
						throw { "status": "Error", "message": "This Agent insufficient chips In Your Wallet." };
					}
					if (data.toRole == "agent") {
						console.log(" requested id is parent Id of session Detail Id, agent to agent transfer");
						toDetails = await Sys.App.Services.agentServices.FindOneUpdateAgentData({ _id: data.to }, { $inc: { chips: data.chips } }, opts);
						if (!toDetails) {
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.to,
								providerId: data.from,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Agent Detail Not Found."
							});
							console.log("This (" + data.toRole + ") Agent Detail Not Found.");
							throw { "status": "Error", "message": "This Agent Detail Not Found." };
						} else if (toDetails.chips < 0) {
							console.log("This (" + data.toRole + ") Agent does not have enough chips.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.to,
								providerId: data.from,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Agent does not have enough chips."
							});

							throw { "status": "Error", "message": "This Agent does not have enough chips." };
						}
					} else if (data.toRole == "player") {
						console.log(" requested id is parent Id of session Detail Id, agent to player transfer");
						toDetails = await Sys.Game.Common.Services.PlayerServices.FindOneUpdatePlayerData({ _id: data.to }, { $inc: { chips: data.chips } }, opts);
						if (!toDetails) {
							console.log("This (" + data.toRole + ") Player Detail Not Found.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.to,
								providerId: data.from,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Player Detail Not Found."
							});
							throw { "status": "Error", "message": "This Player Detail Not Found." };
						} else if (toDetails.chips < 0) {
							console.log("This (" + data.toRole + ") Player does not have enough chips.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.to,
								providerId: data.from,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Player does not have enough chips."
							});
							throw { "status": "Error", "message": "This Player does not have enough chips." };
						}
					}

					let traNumber = + new Date();
					await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
						'receiverId': fromDetails.id,
						'receiverRole': fromDetails.role,
						'providerId': toDetails.id,
						'providerRole': toDetails.role,
						'providerEmail': data.toRole == "player" ? toDetails.uniqId : toDetails.email,
						'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
						'message': data.toRole == "player" ? 'Transaction To ' + toDetails.uniqId : 'Transaction To ' + toDetails.email,
						'remark': data.toRole == "player" ? 'Transaction To ' + toDetails.uniqId : 'Transaction To ' + toDetails.email,
						'transactionNumber': 'DE-' + traNumber,
						'beforeBalance': eval(parseFloat(fromDetails.chips).toFixed(2)),
						'afterBalance': eval(parseFloat(fromDetails.chips).toFixed(2) - parseFloat(data.chips).toFixed(2)),
						'type': 'deduct',
						'category': 'debit',
						'status': 'success'
					});
					await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
						'receiverId': toDetails.id,
						'receiverRole': toDetails.role,
						'providerId': fromDetails.id,
						'providerRole': toDetails.role,
						'providerEmail': fromDetails.email,
						'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
						'message': 'Received From ' + fromDetails.email,
						'remark': 'Received From ' + fromDetails.email,
						'transactionNumber': 'DEP-' + traNumber,
						'beforeBalance': eval(parseFloat(toDetails.chips).toFixed(2)),
						'afterBalance': parseFloat(parseFloat(toDetails.chips) + parseFloat(data.chips)).toFixed(2),
						'type': 'deposit',
						'category': 'credit',
						'status': 'success'
					});
				} else if (data.fromRole == "player" && data.toRole == "player") {
					console.log("player to player transfer");
					fromDetails = await Sys.Game.Common.Services.PlayerServices.FindOneUpdatePlayerData({ _id: data.from }, { $inc: { chips: -data.chips } }, opts);
					if (!fromDetails) {
						console.log("This (" + data.fromRole + ") Player Detail Not Found.");
						throw { "status": "Error", "message": "This Player Detail Not Found." };
					} else if (fromDetails.chips < 0 || fromDetails.chips < data.chips) {
						console.log("This (" + data.fromRole + ") Player Insufficient chips In Your Wallet.");
						throw { "status": "Error", "message": "This Player Insufficient chips In Your Wallet." };
					} else {
						toDetails = await Sys.Game.Common.Services.PlayerServices.FindOneUpdatePlayerData({ _id: data.to }, { $inc: { chips: data.chips } }, opts);
						if (!toDetails) {
							console.log("This (" + data.toRole + ") Player Detail Not Found.");
							throw { "status": "Error", "message": "This Player Detail Not Found." };
						} else if (toDetails.chips < 0) {
							console.log("This (" + data.toRole + ") Player does not have enough chips.");
							throw { "status": "Error", "message": "This Player does not have enough chips." };
						}

						let traNumber = + new Date();
						let transactionDebitData = {
							user_id: fromDetails.id,
							username: toDetails.username,
							chips: parseFloat(data.chips),
							previousBalance: parseFloat(fromDetails.chips),
							providerEmail: toDetails.uniqId,
							afterBalance: parseFloat(parseFloat(fromDetails.chips) - parseFloat(data.chips)).toFixed(2),
							providerId: fromDetails.id,
							category: 'debit',
							type: 'deduct',
							status: "success",
							remark: 'Transaction To ' + toDetails.uniqId,
							message: 'Transaction To ' + toDetails.uniqId,
							transactionNumber: 'DE-' + traNumber
						};
						await Sys.Game.Common.Services.PlayerServices.insertData(transactionDebitData);

						let transactionCreditData = {
							user_id: toDetails.id,
							username: fromDetails.username,
							chips: parseFloat(data.chips),
							providerEmail: fromDetails.uniqId,
							previousBalance: parseFloat(toDetails.chips),
							afterBalance: parseFloat(parseFloat(toDetails.chips) + parseFloat(data.chips)).toFixed(2),
							providerId: fromDetails.id,
							category: 'credit',
							type: 'deposit',
							status: "success",
							remark: 'Received From ' + fromDetails.uniqId,
							message: 'Received From ' + fromDetails.uniqId,
							transactionNumber: 'DEP-' + traNumber
						}
						await Sys.Game.Common.Services.PlayerServices.insertData(transactionCreditData);
					}
				} else if (data.fromRole == "player" && data.toRole == "table") {
					console.log("table to player trasfer");
					opts.new = true;
					fromDetails = await Sys.Game.Common.Services.PlayerServices.FindOneUpdatePlayerData({ _id: data.from }, { $inc: { chips: data.chips, extraChips: -data.extraChips } }, opts);
					if (!fromDetails) {
						console.log("This (" + data.fromRole + ") Player Detail Not Found.");
						throw { "status": "Error", "message": "This Player Detail Not Found." };
					} else if (fromDetails.chips < 0) {
						console.log("This (" + data.fromRole + ") Player Insufficient chips In Your Wallet.");
						throw { "status": "Error", "message": "This Player Insufficient chips In Your Wallet." };
					}
				} else if (data.fromRole == "admin" && data.toRole == "self") {
					fromDetails = await Sys.App.Services.UserServices.findUpdateUserData({ _id: data.from }, { $inc: { chips: data.chips } }, opts);
					if (!fromDetails) {
						console.log("This (" + data.fromRole + ") Admin Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") Admin Detail Not Found."
						});

						throw { "status": "Error", "message": "This Admin Detail Not Found." };
					} else if (fromDetails.chips < 0 || fromDetails.chips < data.chips) {
						console.log(" Admin does not have enough chips.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") Admin Insufficient chips In Your Wallet."
						});
						throw { "status": "Error", "message": "This Admin  does not have enough chips." };
					}

					toDetails = await Sys.Game.Common.Services.PlayerServices.FindOneUpdatePlayerData({ _id: data.to });
					if (!toDetails) {
						console.log("This (" + data.toRole + ") Player Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.to + ") Player Detail Not Found."
						});
						throw { "status": "Error", "message": "This Player Detail Not Found." };
					}

					let traNumber = + new Date();
					await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
						'receiverId': fromDetails.id,
						'receiverRole': fromDetails.role,
						'providerId': toDetails.id,
						'providerRole': toDetails.role,
						'providerEmail': toDetails.email,
						'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
						'message': 'Transaction To ' + toDetails.email,
						'remark': 'Transaction To ' + toDetails.email,
						'transactionNumber': 'DE-' + traNumber,
						'beforeBalance': parseFloat(parseFloat(fromDetails.chips).toFixed(2)),
						'afterBalance': parseFloat(parseFloat(fromDetails.chips) - parseFloat(data.chips)).toFixed(2),
						'type': 'deduct',
						'status': 'success'
					});
				}
			} else {
				if (data.fromRole == "admin" && data.toRole != "self") {
					if (data.toRole == "agent") {
						console.log("requested is admin and transaction with admin of agents or all agents");
						fromDetails = await Sys.App.Services.agentServices.FindOneUpdateAgentData({ _id: data.to }, { $inc: { chips: -data.chips } }, opts);
						if (!fromDetails) {
							console.log("This (" + data.toRole + ") Agent Detail Not Found.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.from,
								providerId: data.to,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Agent Detail Not Found."
							});
							throw { "status": "Error", "message": "This Agent Detail Not Found." };
						} else if (fromDetails.chips < 0 || fromDetails.chips < data.chips) {
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.from,
								providerId: data.to,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Agent Insufficient chips In Your Wallet."
							});
							console.log("This (" + data.toRole + ") Agent Insufficient chips In Your Wallet.");
							throw { "status": "Error", "message": "This Agent Insufficient chips In Your Wallet." };
						}
					} else if (data.toRole == "player") {
						console.log("requested is admin and transaction with admin of player or all player");
						fromDetails = await Sys.Game.Common.Services.PlayerServices.FindOneUpdatePlayerData({ _id: data.to }, { $inc: { chips: -data.chips } }, opts);
						if (!fromDetails) {
							console.log("This (" + data.toRole + ") Player Detail Not Found.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.from,
								providerId: data.to,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Player Detail Not Found."
							});
							throw { "status": "Error", "message": "This Player Detail Not Found." };
						} else if (fromDetails.chips < 0 || fromDetails.chips < data.chips) {
							console.log("This (" + data.toRole + ") Player Insufficient chips In Your Wallet.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.from,
								providerId: data.to,
								gameTotalChips: data.chips,
								remark: "This (" + data.toRole + ") Player Insufficient chips In Your Wallet."
							});
							throw { "status": "Error", "message": "This Player Insufficient chips In Your Wallet." };
						}
					} else if (data.toRole == "system") {
						fromDetails = await Sys.App.Services.SettingsServices.FindOneAndUpdateSettingsData({ _id: data.to }, { $inc: { systemChips: -data.chips } }, opts);
						if (!fromDetails) {
							console.log("This (" + data.toRole + ") System Detail Not Found.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.from,
								providerId: data.to,
								gameTotalChips: data.chips,
								remark: "This (" + data.toRole + ") System Detail Not Found."
							});
							throw { "status": "Error", "message": "This System Detail Not Found." };
						}
					} else if (data.toRole == "admin") {
						if (data.walletType == "rakeWallet") {
							fromDetails = await Sys.App.Services.UserServices.findUpdateUserData({ _id: data.from }, { $inc: { rake_chips: -data.chips } }, opts);
							if (!fromDetails) {
								console.log("This (" + data.fromRole + ") Admin Detail Not Found.");
								await Sys.App.Services.errorReportServices.createErrorLog({
									receiverId: data.from,
									providerId: data.to,
									gameTotalChips: data.chips,
									remark: "This (" + data.from + ") Admin Detail Not Found."
								});
								throw { "status": "Error", "message": "This Admin Detail Not Found." };
							} else if (fromDetails.rake_chips < 0 || fromDetails.rake_chips < data.chips) {
								console.log("This (" + data.fromRole + ") Admin does not have enough chips.");
								await Sys.App.Services.errorReportServices.createErrorLog({
									receiverId: data.from,
									providerId: data.to,
									gameTotalChips: data.chips,
									remark: "This (" + data.fromRole + ") Admin does not have enough chips."
								});
								throw { "status": "Error", "message": "This Admin does not have enough chips." };
							}
						} else if (data.walletType == "extraRakeWallet") {
							fromDetails = await Sys.App.Services.UserServices.findUpdateUserData({ _id: data.from }, { $inc: { extraRakeChips: -data.chips } }, opts);
							if (!fromDetails) {
								await Sys.App.Services.errorReportServices.createErrorLog({
									receiverId: data.from,
									providerId: data.to,
									gameTotalChips: data.chips,
									remark: "This (" + data.from + ") Admin Detail Not Found."
								});
								console.log("This (" + data.fromRole + ") Admin Detail Not Found.");
								throw { "status": "Error", "message": "This Admin Detail Not Found." };
							} else if (fromDetails.extraRakeChips < 0 || fromDetails.extraRakeChips < data.chips) {
								console.log("This (" + data.fromRole + ") Admin does not have enough chips.");
								await Sys.App.Services.errorReportServices.createErrorLog({
									receiverId: data.from,
									providerId: data.to,
									gameTotalChips: data.chips,
									remark: "This (" + data.fromRole + ") Admin does not have enough chips."
								});
								throw { "status": "Error", "message": "This Admin does not have enough chips." };
							}
						}
					}

					if (data.toRole != "table") {
						toDetails = await Sys.App.Services.UserServices.findUpdateUserData({ _id: data.from }, { $inc: { chips: data.chips } }, opts);
					} else if (data.toRole == "table" && data.walletType == "rakeWallet") {
						toDetails = await Sys.App.Services.UserServices.findUpdateUserData({ _id: data.from }, { $inc: { rake_chips: data.chips } }, opts);
						if (toDetails instanceof Error) {
							throw new Error(toDetails);
						}
						fromDetails = { email: "table id" };
					} else if (data.toRole == "table" && data.walletType == "extraRake") {
						toDetails = await Sys.App.Services.UserServices.findUpdateUserData({ _id: data.from }, { $inc: { extraRakeChips: data.chips } }, opts);
						if (toDetails instanceof Error) {
							throw toDetails;
						}
						fromDetails = { email: "table id" };
					}

					if (data.toRole != "table") {
						if (!toDetails) {
							console.log("This (" + data.fromRole + ") Admin Detail Not Found.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.from,
								providerId: data.to,
								gameTotalChips: data.chips,
								remark: "This (" + data.from + ") Admin Detail Not Found."
							});
							throw { "status": "Error", "message": "This Admin Detail Not Found." };
						} else if (toDetails.chips < 0) {
							console.log("This (" + data.fromRole + ") Admin does not have enough chips.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.from,
								providerId: data.to,
								gameTotalChips: data.chips,
								remark: "This (" + data.from + ") Admin does not have enough chips."
							});
							throw { "status": "Error", "message": "This Admin does not have enough chips." };
						}
					}

					if (data.toRole != "table" && data.walletType != "rakeWallet") {
						let traNumber = + new Date();
						await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
							'receiverId': toDetails.id,
							'receiverRole': fromDetails.role,
							'providerId': fromDetails.id,
							'providerRole': toDetails.role,
							'providerEmail': data.toRole == "system" ? "system" : data.toRole == "player" ? fromDetails.username : fromDetails.email,
							'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
							'message': data.toRole == "system" ? 'Received From system' : data.toRole == "player" ? 'Received From ' + fromDetails.uniqId : 'Received From ' + fromDetails.email,
							'remark': data.toRole == "system" ? 'Received From system' : data.toRole == "player" ? 'Received From ' + fromDetails.uniqId : 'Received From ' + fromDetails.email,
							'transactionNumber': 'DEP-' + traNumber,
							'beforeBalance': eval(parseFloat(toDetails.chips).toFixed(2)),
							'afterBalance': parseFloat(parseFloat(toDetails.chips) + parseFloat(data.chips)).toFixed(2),
							'type': 'deposit',
							'category': 'credit',
							'status': 'success'
						});
						await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
							'receiverId': data.toRole != "system" ? fromDetails.id : "System",
							'receiverRole': fromDetails.role,
							'providerId': toDetails.id,
							'providerRole': toDetails.role,
							'providerEmail': toDetails.email,
							'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
							'message': 'Transaction To ' + toDetails.email,
							'remark': 'Transaction To ' + toDetails.email,
							'transactionNumber': 'DE-' + traNumber,
							'beforeBalance': data.toRole == "system" ? fromDetails.systemChips : data.walletType == "rakeWallet" ? eval(parseFloat(fromDetails.rake_chips).toFixed(2)) : data.walletType == "extraRakeWallet" ? eval(parseFloat(fromDetails.extraRakeChips).toFixed(2)) : eval(parseFloat(fromDetails.chips).toFixed(2)),
							'afterBalance': data.toRole == "system" ? eval(parseFloat(fromDetails.systemChips).toFixed(2) - parseFloat(data.chips).toFixed(2)) : data.walletType == "rakeWallet" ? eval(parseFloat(fromDetails.rake_chips).toFixed(2) - parseFloat(data.chips).toFixed(2)) : data.walletType == "extraRakeWallet" ? eval(parseFloat(fromDetails.extraRakeChips).toFixed(2) - parseFloat(data.chips).toFixed(2)) : eval(parseFloat(fromDetails.chips).toFixed(2) - parseFloat(data.chips).toFixed(2)),
							'type': 'deduct',
							'category': 'debit',
							'status': 'success',
							'rakeChips': data.walletType == "rakeWallet" ? "true" : "",
							'adminChips': data.walletType == "extraRakeWallet" ? 'true' : ""
						});
					}
				} else if (data.fromRole == "agent") {
					if (data.toRole == "agent") {
						if (data.walletType == "rakeWallet") {
							console.log(" rake wallet to main transfer");
							fromDetails = await Sys.App.Services.agentServices.FindOneUpdateAgentData({ _id: data.to }, { $inc: { rake_chips: -data.chips } }, opts);
							console.log("Details :", fromDetails.rake_chips);
							if (!fromDetails) {
								console.log("This (" + data.fromRole + ") Agent Detail Not Found.");
								await Sys.App.Services.errorReportServices.createErrorLog({
									receiverId: data.from,
									providerId: data.to,
									gameTotalChips: data.chips,
									remark: "This (" + data.from + ") Agent Detail Not Found."
								});
								throw { "status": "Error", "message": "This Agent Detail Not Found." };
							} else if (fromDetails.rake_chips < 0 || fromDetails.rake_chips < data.chips) {
								await Sys.App.Services.errorReportServices.createErrorLog({
									receiverId: data.from,
									providerId: data.to,
									gameTotalChips: data.chips,
									remark: "This (" + data.from + ") Agent Insufficient chips In Your Wallet."
								});
								console.log("This (" + data.fromRole + ") Agent Insufficient chips In Your Wallet.");
								throw { "status": "Error", "message": "This Agent Insufficient chips In Your Wallet." };
							}
						} else {
							console.log(" requested id is parent Id of session Detail Id, agent to agent transfer");
							fromDetails = await Sys.App.Services.agentServices.FindOneUpdateAgentData({ _id: data.to }, { $inc: { chips: -data.chips } }, opts);
							if (!fromDetails) {
								console.log("This (" + data.fromRole + ") Agent Detail Not Found.");
								await Sys.App.Services.errorReportServices.createErrorLog({
									receiverId: data.from,
									providerId: data.to,
									gameTotalChips: data.chips,
									remark: "This (" + data.from + ") Agent Detail Not Found."
								});
								throw { "status": "Error", "message": "This Agent Detail Not Found." };
							} else if (fromDetails.chips < 0 || fromDetails.chips < data.chips) {
								console.log("This (" + data.fromRole + ") Agent Insufficient chips In Your Wallet.");
								await Sys.App.Services.errorReportServices.createErrorLog({
									receiverId: data.from,
									providerId: data.to,
									gameTotalChips: data.chips,
									remark: "This (" + data.from + ") Agent Insufficient chips In Your Wallet."
								});
								throw { "status": "Error", "message": "This Agent Insufficient chips In Your Wallet." };
							}
						}
					} else if (data.toRole == "player") {
						console.log(" requested id is parent Id of session Detail Id, player to agent transfer");
						fromDetails = await Sys.Game.Common.Services.PlayerServices.FindOneUpdatePlayerData({ _id: data.to }, { $inc: { chips: -data.chips } }, opts);
						if (!fromDetails) {
							console.log("This (" + data.toRole + ") Agent Detail Not Found.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.from,
								providerId: data.to,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Agent Detail Not Found."
							});
							throw { "status": "Error", "message": "This Agent Detail Not Found." };
						} else if (fromDetails.chips < 0 || fromDetails.chips < data.chips) {
							console.log("This (" + data.toRole + ") Agent Insufficient chips In Your Wallet.");
							await Sys.App.Services.errorReportServices.createErrorLog({
								receiverId: data.from,
								providerId: data.to,
								gameTotalChips: data.chips,
								remark: "This (" + data.to + ") Agent Insufficient chips In Your Wallet."
							});
							throw { "status": "Error", "message": "This Agent Insufficient chips In Your Wallet." };
						}
					}

					if (data.toRole != "table" && data.walletType != "rakeWallet") {
						toDetails = await Sys.App.Services.agentServices.FindOneUpdateAgentData({ _id: data.from }, { $inc: { chips: data.chips } }, opts);
					} else if (data.toRole != "table" && data.walletType == "rakeWallet") {
						console.log("agent Rake :-", data.chips);
						toDetails = await Sys.App.Services.agentServices.FindOneUpdateAgentData({ _id: data.from }, { $inc: { chips: data.chips } }, opts);
					} else {
						toDetails = await Sys.App.Services.agentServices.FindOneUpdateAgentData({ _id: data.from }, { $inc: { rake_chips: data.chips } }, opts);
					}

					if (!toDetails) {
						console.log("This (" + data.fromRole + ") Player Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.from,
							providerId: data.to,
							gameTotalChips: data.chips,
							remark: "This (" + data.fromRole + ") Player Detail Not Found."
						});
						throw { "status": "Error", "message": "This Player Detail Not Found." };
					} else if (toDetails.chips < 0) {
						console.log("This (" + data.fromRole + ") Player does not have enough chips.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.from,
							providerId: data.to,
							gameTotalChips: data.chips,
							remark: "This (" + data.fromRole + ") Player does not have enough chips."
						});
						throw { "status": "Error", "message": "This Player does not have enough chips." };
					}

					if (data.toRole != "table" && data.walletType != "rakeWallet") {
						let traNumber = + new Date();
						await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
							'receiverId': fromDetails.id,
							'receiverRole': fromDetails.role,
							'providerId': toDetails.id,
							'providerRole': toDetails.role,
							'providerEmail': toDetails.email,
							'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
							'message': 'Transaction To ' + toDetails.email,
							'remark': 'Transaction To ' + toDetails.email,
							'transactionNumber': 'DE-' + traNumber,
							'beforeBalance': data.walletType == "rakeWallet" ? eval(parseFloat(fromDetails.rake_chips).toFixed(2)) : eval(parseFloat(fromDetails.chips).toFixed(2)),
							'afterBalance': data.walletType == "rakeWallet" ? eval(parseFloat(fromDetails.rake_chips).toFixed(2) - parseFloat(data.chips).toFixed(2)) : eval(parseFloat(fromDetails.chips).toFixed(2) - parseFloat(data.chips).toFixed(2)),
							'type': 'deduct',
							'category': 'debit',
							'status': 'success',
							'rakeChips': data.walletType == "rakeWallet" ? "true" : "",
							'adminChips': data.walletType == "extraRakeWallet" ? 'true' : ""
						});

						await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
							'receiverId': toDetails.id,
							'receiverRole': toDetails.role,
							'providerId': fromDetails.id,
							'providerRole': toDetails.role,
							'providerEmail': data.toRole == "player" ? fromDetails.uniqId : fromDetails.email,
							'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
							'message': data.toRole == "player" ? 'Received From ' + fromDetails.uniqId : 'Received From ' + fromDetails.email,
							'remark': data.toRole == "player" ? 'Received From ' + fromDetails.uniqId : 'Received From ' + fromDetails.email,
							'transactionNumber': 'DEP-' + traNumber,
							'beforeBalance': eval(parseFloat(toDetails.chips).toFixed(2)),
							'afterBalance': parseFloat(parseFloat(toDetails.chips) + parseFloat(data.chips)).toFixed(2),
							'type': 'deposit',
							'category': 'credit',
							'status': 'success'
						});
						console.log(fromDetails.chips);
					} else if (data.toRole != "table" && data.walletType == "rakeWallet") {
						console.log({ toDetails });
						console.log({ fromDetails });
						let traNumber = + new Date();
						await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
							'receiverId': fromDetails.id,
							'receiverRole': fromDetails.role,
							'providerId': toDetails.id,
							'providerRole': toDetails.role,
							'providerEmail': toDetails.email,
							'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
							'message': 'Transaction To ' + toDetails.email,
							'remark': 'Transaction To ' + toDetails.email,
							'transactionNumber': 'DE-' + traNumber,
							'beforeBalance': data.walletType == "rakeWallet" ? eval(parseFloat(fromDetails.rake_chips).toFixed(2)) : eval(parseFloat(fromDetails.chips).toFixed(2)),
							'afterBalance': data.walletType == "rakeWallet" ? eval(parseFloat(fromDetails.rake_chips).toFixed(2) - parseFloat(data.chips).toFixed(2)) : eval(parseFloat(fromDetails.chips).toFixed(2) - parseFloat(data.chips).toFixed(2)),
							'type': 'deduct',
							'category': 'debit',
							'status': 'success',
							'rakeChips': data.walletType == "rakeWallet" ? "true" : "",
							'adminChips': data.walletType == "extraRakeWallet" ? 'true' : ""
						});

						await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
							'receiverId': toDetails.id,
							'receiverRole': toDetails.role,
							'providerId': fromDetails.id,
							'providerRole': toDetails.role,
							'providerEmail': data.toRole == "player" ? fromDetails.uniqId : fromDetails.email,
							'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
							'message': data.toRole == "player" ? 'Received From ' + fromDetails.uniqId : 'Received From ' + fromDetails.email,
							'remark': data.toRole == "player" ? 'Received From ' + fromDetails.uniqId : 'Received From ' + fromDetails.email,
							'transactionNumber': 'DEP-' + traNumber,
							'beforeBalance': eval(parseFloat(toDetails.chips).toFixed(2)),
							'afterBalance': parseFloat(parseFloat(toDetails.chips) + parseFloat(data.chips)).toFixed(2),
							'type': 'deposit',
							'category': 'credit',
							'status': 'success'
						});
						console.log(fromDetails.chips);
					}
				} else if (data.fromRole == "player" && data.toRole == "table") {
					console.log("table to player trasfer");
					opts.new = true;
					fromDetails = await Sys.Game.Common.Services.PlayerServices.FindOneUpdatePlayerData({ _id: data.from }, { $inc: { chips: -data.chips } }, opts);
					console.log(fromDetails);
					if (!fromDetails) {
						console.log("This (" + data.fromRole + ") Player Detail Not Found.");
						throw { "status": "Error", "message": "This Player Detail Not Found." };
					} else if (fromDetails.chips < 0) {
						console.log("This (" + data.fromRole + ") Player Insufficient chips In Your Wallet.");
						throw { "status": "Error", "message": "This Player Insufficient chips In Your Wallet." };
					}
				} else if (data.fromRole == "admin" && data.toRole == "self") {
					fromDetails = await Sys.App.Services.UserServices.findUpdateUserData({ _id: data.from }, { $inc: { chips: -data.chips } }, opts);
					if (!fromDetails) {
						console.log("This (" + data.fromRole + ") Admin Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") Admin Detail Not Found."
						});

						throw { "status": "Error", "message": "This Admin Detail Not Found." };
					} else if (fromDetails.chips < 0 || fromDetails.chips < data.chips) {
						console.log(" Admin does not have enough chips.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.from + ") Admin Insufficient chips In Your Wallet."
						});
						throw { "status": "Error", "message": "This Admin  does not have enough chips." };
					}

					toDetails = await Sys.Game.Common.Services.PlayerServices.FindOneUpdatePlayerData({ _id: data.to });
					if (!toDetails) {
						console.log("This (" + data.toRole + ") Player Detail Not Found.");
						await Sys.App.Services.errorReportServices.createErrorLog({
							receiverId: data.to,
							providerId: data.from,
							gameTotalChips: data.chips,
							remark: "This (" + data.to + ") Player Detail Not Found."
						});
						throw { "status": "Error", "message": "This Player Detail Not Found." };
					}

					let traNumber = + new Date();
					await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
						'receiverId': fromDetails.id,
						'receiverRole': fromDetails.role,
						'providerId': toDetails.id,
						'providerRole': toDetails.role,
						'providerEmail': toDetails.email,
						'chips': parseFloat(parseFloat(data.chips).toFixed(2)),
						'message': 'Transaction To ' + toDetails.email,
						'remark': 'Transaction To ' + toDetails.email,
						'transactionNumber': 'DE-' + traNumber,
						'beforeBalance': parseFloat(parseFloat(fromDetails.chips).toFixed(2)),
						'afterBalance': parseFloat(parseFloat(fromDetails.chips) - parseFloat(data.chips)).toFixed(2),
						'type': 'deduct',
						'status': 'success'
					});
				}
			}
			if (process.env.DATABASE_REPLICA_SET_NAME) {
				await session.commitTransaction();
				session.endSession();
				console.log("session.endSession");
			}
			if (data.toRole != "table") {
				return { "status": "success", "message": "Successfully Transaction " + data.chips + "  from  " + fromDetails.email + " to " + toDetails.email, fromDetails: fromDetails, toDetails: toDetails };
			} else {
				return { "status": "success", "message": "Successfully Transaction " + data.chips, fromDetailsChips: fromDetails ? fromDetails.chips : 0, details: toDetails };
			}
		} catch (error) {
			console.log("Transaction error:", error);
			if (process.env.DATABASE_REPLICA_SET_NAME) {
				await session.abortTransaction();
				session.endSession();
			}

			// Handle WriteConflict and TransientTransactionError with retry logic
			if ((error.hasOwnProperty("errorLabels") && error.errorLabels.includes("TransientTransactionError")) ||
				(error.code === 112) || // WriteConflict error code
				(error.message && error.message.includes("WriteConflict"))) {
				console.log("WriteConflict or TransientTransactionError, retrying transaction...");

				// Add exponential backoff delay to reduce contention
				const retryDelay = Math.random() * 100 + 50; // Random delay between 50-150ms
				await new Promise(resolve => setTimeout(resolve, retryDelay));

				return await Sys.Helper.Poker.Transaction(data);
			} else {
				throw error; // Rethrow so calling function sees error
			}
		}
	},

	getSecondsDiff: async function (date) {
		try {
			date = new Date(date);
			let endDate = new Date();
			let currentDate = new Date();
			endDate.setTime(date.getTime() + (5 * 60 * 1000)); // add 5 minutes to ideal time
			console.log("currentDate", currentDate);
			console.log("endDate", endDate);
			console.log("date.getTime()", date.getTime());
			console.log("currentDate.getTime()", currentDate.getTime());
			let seconds = (endDate.getTime() - currentDate.getTime()) / 1000;
			console.log("getSecondsDiff response", seconds);
			return seconds;
		} catch (error) {
			console.log("Catched error in getSecondsDiff", error);
			return new Error(error);
		}
	},

	getSecondsDiffDynamic: async function (date, minutes = 10) {
		try {
			date = new Date(date);
			let endDate = new Date();
			let currentDate = new Date();
			endDate.setTime(date.getTime() + (minutes * 60 * 1000)); // add {{minutes}} to ideal time
			console.log("currentDate", currentDate);
			console.log("endDate", endDate);
			console.log("date.getTime()", date.getTime());
			console.log("currentDate.getTime()", currentDate.getTime());
			let seconds = (endDate.getTime() - currentDate.getTime()) / 1000;
			console.log("getSecondsDiffDynamic response", seconds);
			return seconds;
		} catch (error) {
			console.log("Catched error in getSecondsDiffDynamic", error);
			return new Error(error);
		}
	},

	randomTableNumber: async function () {
		try {
			console.log("Helper function randomTableNumber called");
			let roomNumber = `${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
			while (await Sys.App.Services.RoomServices.getSingleRoomData({ tableNumber: roomNumber })) {
				roomNumber = `${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
			}
			return roomNumber;
		} catch (error) {
			console.error("Catched error in randomTableNumber function", error);
			throw new Error(error);
		}
	},
	randomNumber: function (length) {
		var chars = '0123456789';
		var result = '';
		for (var i = length; i > 0; --i) result += chars[Math.floor(Math.random() * chars.length)];
		return result;
	},
	getRandomIntInclusive: async (min, max) => {
		try {
			min = Math.ceil(min);
			max = Math.floor(max);
			return Math.floor(fortuna.random() * (max - min + 1)) + min;
		}
		catch (e) {
			console.log("Catched error in RoomProcess.getRandomIntInclusive :", e);
			return new Error(e);
		}
	},
	//Get Hand Rankings
	getHandRanking: async function (cards, board, roomId) {
		try {
			console.log("called getHandRanking", cards, board);

			if (cards.length == 0) return { rank: '', description: '', cards: [], roomId }
			let bestHand;
			if (cards.length == 2) {
				bestHand = Sys.Poker.solve(board.concat(cards));
			} else {
				const cardCombinations = combine(cards, 2);
				let allHands = []
				if (board.length <= 3) {
					allHands = cardCombinations.map(playerCombo => Sys.Poker.solve(board.concat(playerCombo)))
				} else {
					const boardCombinations = combine(board, 3);
					allHands = cardCombinations.flatMap(comb => {
						return boardCombinations.map(comb2 => {
							return Sys.Poker.solve([...comb2, ...comb]);
						})
					})
				}
				const winningCombos = Sys.Poker.winners(allHands);
				bestHand = winningCombos[0];
			}

			// console.log("bestHand",{bestHand});
			if (bestHand) {
				return {
					rank: bestHand.name,
					description: bestHand.descr,
					cards: bestHand.cards.map(card => `${card.value}${card.suit.toUpperCase()}`),
					roomId
				}
			}

			return {
				rank: '',
				description: '',
				cards: [],
				roomId
			};
		} catch (error) {
			console.error('Error in getHandRanking:', error);
			return {
				rank: '',
				description: '',
				cards: [],
				roomId
			}
		}
	},

	generateRandomString: function () {
		const uuid = uuidv1().replace(/-/g, '').substring(0, 16);
		const timestamp = Date.now();
		return `${uuid}${timestamp}`;
	},

	//send chat
	sendChatMessage: function (details, nameSpace, roomId) {
		try {
			//   console.log("total chat to push", details, nameSpace, roomId);
			const chatDocs = [];
			for (let msg of details) {
				if (msg) {
					const { playerName, playerId = null, message, data = null, isUserSpecific = false } = msg;
					chatDocs.push({
						playerName,
						playerId,
						roomId,
						details: {
							message,
							cards: data,
							isUserSpecific
						}
					});
				}
			}
			if (chatDocs.length > 0) {
				Chat.insertMany(chatDocs)
					.then(docs => {
						Sys.Io.of(nameSpace).to(roomId.toString()).emit("Chat", docs);
					})
					.catch(err => {
						console.error('Error inserting chats:', err);
					});
			}
		} catch (error) {
			console.error("Error while sending chat message", error);
		}
	},
	//get chatlist
	getChatMessage: async function (roomId, skip = 0, limit = 50) {
		try {
			return await Chat.find({ roomId: roomId }).sort({ _id: -1 }).skip(skip).limit(limit);
		} catch (error) {
			console.error("Error while fetching chat list", error);
			return [];
		}
	},

	generatePokerToken: async function (obj) {
		try {
			console.log("generating poker token", obj);
			return jwt.sign(obj, jwtcofig.secret, { expiresIn: '30d' }); // Token expires in 1 hour
		} catch (error) {
			console.error("Error in generatePokerToken", error);
			throw new Error(error);
		}
	},

	verifyJWTToken: function (token) {
		return new Promise((resolve, reject) => {
			jwt.verify(token, jwtcofig.secret, (err, decoded) => {
				if (err) {
					console.log("JWT token expired or invalid", token);
					return reject(err.message || "Invalid token.");
				}
				return resolve(decoded);
			});
		})
	},

	createSignature: function (reqData) {
		try {
			const nonce = crypto.createHash('md5').update(crypto.randomBytes(16)).digest('hex');
			const time = Math.floor(Date.now() / 1000);
			const headers = {
				'X-Merchant-Id': process.env.MERCHANT_ID,
				'X-Timestamp': time,
				'X-Nonce': nonce,
			};

			const mergedParams = { ...reqData, ...headers };
			const sortedParams = Object.fromEntries(Object.entries(mergedParams).sort());
			const hashString = new URLSearchParams(sortedParams).toString();
			const XSign = crypto.createHmac('sha1', process.env.MERCHANT_KEY).update(hashString).digest('hex');
			headers['X-Sign'] = XSign;
			return headers;
		} catch (error) {
			console.error("Error in createSignature", error);
			throw new Error(error);
		}
	},

	getRoundFinishTime: function (action) {
		console.log("----------getRoundFinishTime called ----------");
		console.log("action", action);
		console.log("----------getRoundFinishTime called ----------");
		let roundFinishTime = 0;
		switch (action) {
			case 2:
				roundFinishTime = Sys.Config.Texas.RoundFinishTimeDelay.check;
				break;
			case 3:
				roundFinishTime = Sys.Config.Texas.RoundFinishTimeDelay.bet;
				break;
			case 4:
				roundFinishTime = Sys.Config.Texas.RoundFinishTimeDelay.call;
				break;
			case 6:
				roundFinishTime = Sys.Config.Texas.RoundFinishTimeDelay.fold;
				break;
			case 8:
				roundFinishTime = Sys.Config.Texas.RoundFinishTimeDelay.allIn;
				break;
			default:
				roundFinishTime = 0;
				break;
		}
		console.log("roundFinishTime", roundFinishTime);
		return roundFinishTime;
	},

	chatWithRoom: async function (data) {
		try {

			const { roomId, message, playerId, playerName, isEmoji, profilePic, nameSpace } = data;

			const chat = new Chat({
				roomId,
				details: {
					message: message,
					isEmoji: isEmoji,
				},
				playerId,
				playerName
			});
			await chat.save();

			// emit chat to room
			Sys.Io.of(nameSpace).to(roomId.toString()).emit("ChatMessage", {
				playerId: playerId,
				username: playerName,
				profilePic: profilePic,
				message: message,
				roomId: roomId,
				isEmoji: isEmoji,
				emojiId: isEmoji ? message : 0,
				createdAt: new Date(),
			});

			return true;

		} catch (error) {
			console.error("Error in chatWithRoom: ", error);
			return false;
		}
	},

	tableUpdate: async function (room, player, nameSpace) {
		try {
			console.log("----------tableUpdate called ----------");

			// Table Info Broadcast
			let playerCount = room.players.concat(room.waitingPlayers).reduce((count, player) => count + (player.status !== "Left" ? 1 : 0), 0);
			const isPasswordProtected = room.tablePrivacy === "private";
			const players = room.players
				.filter((p) => p.status !== "Left")
				.map((p) => ({
					id: p.id,
					playerName: p.playerName,
					seatIndex: p.seatIndex,
					chips: p.chips,
					entryChips: p.entryChips,
					isDealer: p.seatIndex === room.dealer,
					avatar: player.id == p.id ? player.profilePic : p.avatar,
					profilePicUrl: player.id == p.id ? player.profilePicUrl : p.profilePicUrl,
					avatarDetails: p.characterData || {},
				}));
			players.push(...room.waitingPlayers.filter((p) => p.status !== "Left").map((p) => ({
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

			let playersId = players.map((p) => p.id);

			let cards = [];
			if (room.game) {
				cards = room.game.board;
			}

			let tableInfo = {
				roomId: room.id,
				type: room.gameType,
				roomName: `${room.name} #${room.tableNumber}`,
				roomNumber: room.tableNumber,
				status: room.status,
				smallBlind: room.smallBlind,
				bigBlind: room.bigBlind,
				stake: `${room.smallBlind}/${room.bigBlind}`,
				playerCount,
				totalWaitingPlayerCount: (room.waitingList) ? room.waitingList.length : 0,
				pot: room.game?.pot || 0,
				minBuyIn: room.minBuyIn || minBuyIn,
				maxBuyIn: room.maxBuyIn || maxBuyIn,
				maxPlayers: room.maxPlayers,
				gameLimit: room.limit,
				isPasswordProtected,
				pokerGameType: room.tableType,
				namespaceString: Sys.Config.Namespace.CashTexas,
				isGPSRestriction: room.isGPSRestriction,
				isIPAddressRestriction: room.isIPAddressRestriction,
				muck: room.muck,
				players,
				cards,
				gameSpeed: room?.otherData?.gameSpeed || "turbo"
			}

			// update active table for players 
			Sys.Io.to(playersId).emit('UpdateActiveTable', tableInfo);

			console.log("players", playersId);

			for (let i = 0; i < players.length; i++) {
				const element = players[i];
				Sys.Io.to(element.id).emit('UpdateActiveTable', tableInfo);
			}

		} catch (error) {
			console.log("Error in tableUpdate: ", error);
			return false;
		}
	},

	// syncBets: function (gameId) {
	// 	try {
	// 		clearTimeout(Sys.Timers[`syncbets_${gameId}`]);
	// 		Sys.Timers[`syncbets_${gameId}`] = setTimeout(async function (gameId) {
	// 			try {
	// 				let count = 0;
	// 				console.log(`syncbets_${gameId} started`);
	// 				const betSchema = mongoose.model('betrecords');
	// 				const bets = await betSchema.find({ gameId: gameId, isSettled : false }).select(
	// 					[
	// 						'totalBet',
	// 						'winAmount',
	// 						'rakeAmount',
	// 						'gameId',
	// 						'roomId',
	// 						'casinoId',
	// 						'brandId'
	// 					]
	// 				);
	// 				if (bets.length) {
	// 					// while (count < 5) {
	// 					// 	const response = await Sys.Game.Common.PlayerCasinoApis.CasinoAPIs.syncBets(bets);
	// 					// 	console.log("syncBets response", response);
	// 					// 	if (response.status == 'success') {
	// 					// 		await betSchema.updateMany({ gameId: gameId, isSettled : false }, { $set: { isSettled : true, settleTime : new Date() } });
	// 					// 		break;
	// 					// 	} else {
	// 					// 		count++;
	// 					// 		if (count >= 5) {
	// 					// 			await betSchema.updateMany({ gameId: gameId, isSettled : false }, { $set: { isFailed : true } });
	// 					// 		}
	// 					// 	}
	// 					// }
	// 					const response = await Sys.Game.Common.PlayerCasinoApis.CasinoAPIs.syncBets(bets);
	// 					console.log("syncBets response", response);
	// 					if (response.status == 'success') {
	// 						if (response.code == 2) {
	// 							console.log("Partially settled bets.");
	// 							if (response?.success?.length) {
	// 								const betIds = bets.filter((b) => response.success.includes(b.casinoId)).map((b) => b._id);
	// 								await betSchema.updateMany({ gameId: gameId, isSettled : false, _id : { $in : betIds } }, { $set: { isSettled : true, settleTime : new Date() } });
	// 							}

	// 							if (response?.error?.length) {
	// 								const betIds = bets.filter((b) => response.error.includes(b.casinoId));
	// 								const unsettledDocs = []
	// 								for (let i = 0; i < betIds.length; i++) {
	// 									unsettledDocs.push({
	// 										casinoId : betIds[i].casinoId,
	// 										totalBet : betIds[i].totalBet,
	// 										winAmount : betIds[i].winAmount,
	// 										rakeAmount : betIds[i].rakeAmount,
	// 										brandId : betIds[i].brandId,
	// 										roomId : betIds[i].roomId,
	// 										gameId :betIds[i].gameId,
	// 										tournamentId  :betIds[i].tournamentId,
	// 										tournamentName :betIds[i].tournamentName,
	// 										gameType :betIds[i].gameType,
	// 										roomName:betIds[i].roomName,
	// 										tournamentType :betIds[i].tournamentType
	// 									})

	// 								}
	// 								const unsettledSchema = mongoose.model('unsettled');
	// 								await unsettledSchema.create(unsettledDocs);
	// 							}

	// 						} else {
	// 							await betSchema.updateMany({ gameId: gameId, isSettled : false }, { $set: { isSettled : true, settleTime : new Date() } });
	// 						}
	// 					} else {
	// 						const unsettledDocs = []
	// 						for (let i = 0; i < bets.length; i++) {
	// 							unsettledDocs.push({
	// 								casinoId : bets[i].casinoId,
	// 								totalBet : bets[i].totalBet,
	// 								winAmount : bets[i].winAmount,
	// 								rakeAmount : bets[i].rakeAmount,
	// 								brandId : bets[i].brandId,
	// 								roomId : bets[i].roomId,
	// 								gameId :bets[i].gameId,
	// 								tournamentId  :bets[i].tournamentId,
	// 								tournamentName :bets[i].tournamentName,
	// 								gameType :bets[i].gameType,
	// 								roomName:bets[i].roomName,
	// 								tournamentType :bets[i].tournamentType
	// 							})

	// 						}
	// 						const unsettledSchema = mongoose.model('unsettled');
	// 						await unsettledSchema.create(unsettledDocs);
	// 						// await betSchema.updateMany({ gameId: gameId, isSettled : false }, { $set: { isFailed : true } });
	// 					}

	// 				}

	// 			} catch (error) {
	// 				console.error("Error in syncBets timeout", error);
	// 				clearTimeout(Sys.Timers[`syncbets_${gameId}`]);
	// 				Sys.Helper.Poker.syncBets(gameId);
	// 			}
	// 		},2000,gameId); // 10 seconds
	// 	} catch (error) {
	// 		console.error("Error in syncBets helper function", error);
	// 		clearTimeout(Sys.Timers[`syncbets_${gameId}`]);
	// 		this.syncBets(gameId);
	// 	}
	// }

	// verifySignature: function (signature,headers,body) {
	// 	try {
	// 		const decoded = Sys.Helper.Poker.verifyJWTToken(signature);
	// 		return decoded;
	// 	} catch (error) {
	// 		console.error("Error in verifySignature", error);
	// 		throw new Error(error);
	// 	}
	// },

	// checkForBankrupt: async function(room) {
	//   try {



	//        // Update Player Folded Variable. 
	//        for (let k = 0; k < room.gameWinners.length; k += 1) {
	//           for (let j = 0; j < room.players.length; j += 1) {
	//               if(room.gameWinners[k].playerId == room.players[j].id){
	//                   // when Player winn we update his status to Fold. so now we update winner status to fold flase.
	//                   room.players[j].folded = false;
	//               }
	//           }
	//       }


	//       console.log('<=> Check For Bankrupt ||  Texas GAME-NUMBER ['+room.game.gameNumber+'] ||');
	//       var i, autoBuyinPlayers;
	//       autoBuyinPlayers = [];
	//       for (i = 0; i < room.players.length; i += 1) {
	//           console.log('<=> Player chips ||',room.players[i].chips);
	//           room.players[i].chips = parseFloat(room.players[i].chips);
	//           if (room.players[i].chips == 0  && room.players[i].status == 'Playing') {
	//                   let isRevertAvilabel = false;
	//                   for (let h = 0; h < room.game.gameRevertPoint.length; h += 1) {
	//                       console.log("<<---------------------------------------->>")
	//                       console.log('<=> Player Revert Name |>',room.players[room.game.gameRevertPoint[h].playerIndex].playerName);
	//                       if(room.game.gameRevertPoint[h].amount > 0 && room.players[i].id == room.players[room.game.gameRevertPoint[h].playerIndex].id) {
	//                           isRevertAvilabel = true;
	//                       }
	//                   }
	//                   for (let h = 0; h < room.gameWinners.length; h += 1) { 
	//                     console.log('<=> Player Winner Name |>',room.gameWinners[h].playerName);
	//                     if(room.gameWinners[h].playerId == room.players[i].id  ) {
	//                         isRevertAvilabel = true;
	//                     }
	//                   }

	//                   console.log('<=> Player Revert isRevertAvilabel |>',isRevertAvilabel);
	//                   if(isRevertAvilabel == false && room.players[i].status != 'Left'){
	//                       room.gameLosers.push(room.players[i]);
	//                       console.log('<=> Player ' + room.players[i].playerName + ' is going Bankrupt ||  Texas GAME-NUMBER ['+room.game.gameNumber+'] ||');
	//                       // room.players.splice(i, 1);
	//                       //console.log("player status before ideal", room.players);
	//                       if(parseFloat(room.players[i].extraChips) == 0){
	//                         room.players[i].status = 'Ideal';
	//                       }
	//                       room.players[i].idealTime = (room.players[i].idealTime == null) ? new Date().getTime() : room.players[i].idealTime;
	//                   }

	//           }
	//       }
	//       // if (autoBuyinPlayers.length > 0) {
	//       //     let ids = []
	//       //     autoBuyinPlayers.forEach(function (player) {
	//       //         ids.push(player.id)
	//       //     })
	//       //     //Player.find({ id: ids }).exec(function (err, players) {
	//       //     let players = await Sys.Game.Reguler.Texas.Services.PlayerServices.getByIds(ids);
	//       //     if (players && players != undefined && players.length != 0) {
	//       //         players.forEach(function (player) {
	//       //             autoBuyinPlayers.forEach(async function (autoBuyinPlayer) {
	//       //                 if (player.id == autoBuyinPlayer.id) {
	//       //                     if (autoBuyinPlayer.autoBuyin < player.chips) {
	//       //                         autoBuyinPlayer.chips = autoBuyinPlayer.autoBuyin
	//       //                         player.chips = parseFloat(player.chips) - parseFloat(autoBuyinPlayer.autoBuyin);

	//       //                         await Sys.Game.Reguler.Texas.Services.PlayerServices.update({id: player.id}, player);

	//       //                         let tempdata = autoBuyinPlayer.toJson()
	//       //                         player.level = 0;
	//       //                         tempdata.player = player;

	//       //                         console.log('<=> Check For Bankrupt Auto Buy in ||GAME-NUMBER ['+room.game.gameNumber+']  PlayerInfo :', tempdata.playerName);
	//       //                         await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(room.id).emit('PlayerInfo', tempdata)

	//       //                     } else {
	//       //                         for (i = 0; i < room.players.length; i += 1) {
	//       //                             if (room.players[i].id == autoBuyinPlayer.id) {
	//       //                                 room.gameLosers.push(room.players[i]);
	//       //                                 //console.log('player ' + room.players[i].playerName + ' is going bankrupt');
	//       //                                 console.log('<=> Player ' + room.players[i].playerName + ' is going Bankrupt ||Texas GAME-NUMBER ['+room.game.gameNumber+'] ||');
	//       //                                 // room.players.splice(i, 1);
	//       //                                 room.players[i].status = 'Left'
	//       //                                // await load('Games/Reguler/Texas/Controllers/BotController').checkBots(room.id)                                        
	//       //                             }
	//       //                         }
	//       //                     }
	//       //                 }
	//       //             })
	//       //         })
	//       //     }
	//       //     //})
	//       // }



	//   } catch (e) {
	//     console.log("Error:", e);
	//   }
	// },

	//  sortNumber:async function(a, b) {
	//     return b.rank - a.rank;
	// },


	// rankHand: async function(hand) {
	//   try {
	//     console.log("rankHand",hand);
	//     var myResult = await this.rankHandInt(hand);
	//     hand.rank = myResult.rank;
	//     hand.message = myResult.message;
	//     hand.bestCards = myResult.bestCards;
	//     return hand;
	//   }
	//   catch (e) {
	//     console.log("Error in rankHand :", e);
	//     return new Error(e);
	//   }
	// },

	// rankHands: async function(hands) {
	//   try {
	//     console.log("rankHands ->",hands);
	//     var x, myResult;
	//     for (x = 0; x < hands.length; x += 1) {
	//         myResult = this.rankHandInt(hands[x]);
	//         hands[x].rank = myResult.rank;
	//         hands[x].message = myResult.message;
	//     }
	//     return hands;
	//   } catch (e) {
	//       console.log("Error:",e);
	//   }
	// },



	// getHand: async function(player, board) {
	//   try {
	//     let hand = await new Sys.Game.Reguler.Texas.Entities.Hand(player.cards, board);
	//     return await this.rankHand(hand);
	//   }
	//   catch (e) {
	//     console.log("Error in getHand :", e);
	//     return new Error(e);
	//   }

	// },

	// rankKickers: async function(ranks, noOfCards) {
	//   try {
	//     var i, myRanks, rank, result;

	//     myRanks = [];
	//     rank = '';

	//     //console.log("Rank Kickers ->",ranks);


	//     for (i = 0; i < ranks.length; i += 1) { // Removed = 
	//         rank = ranks.substr(i, 1);
	//         // console.log("rank->>>",rank)
	//         if (rank === 'A') { myRanks.push({ rank: 0.2048, card: rank }); }
	//         if (rank === 'K') { myRanks.push({ rank: 0.1024, card: rank }); }
	//         if (rank === 'Q') { myRanks.push({ rank: 0.0512, card: rank }); }
	//         if (rank === 'J') { myRanks.push({ rank: 0.0256, card: rank }); }
	//         if (rank === 'T') { myRanks.push({ rank: 0.0128, card: rank }); }
	//         if (rank === '9') { myRanks.push({ rank: 0.0064, card: rank }); }
	//         if (rank === '8') { myRanks.push({ rank: 0.0032, card: rank }); }
	//         if (rank === '7') { myRanks.push({ rank: 0.0016, card: rank }); }
	//         if (rank === '6') { myRanks.push({ rank: 0.0008, card: rank }); }
	//         if (rank === '5') { myRanks.push({ rank: 0.0004, card: rank }); }
	//         if (rank === '4') { myRanks.push({ rank: 0.0002, card: rank }); }
	//         if (rank === '3') { myRanks.push({ rank: 0.0001, card: rank }); }
	//         if (rank === '2') { myRanks.push({ rank: 0.0000, card: rank }); }
	//     }
	//     //console.log("myRanks->>>",myRanks)
	//     myRanks.sort(this.sortNumber);
	//     //console.log("After Sort MyRank ->>>",myRanks)
	//     let cardsLength = 0;
	//     if (myRanks.length > noOfCards) {
	//         cardsLength = noOfCards
	//     } else {
	//         cardsLength = myRanks.length
	//     }
	//     result = { rank: 0.0000, cards: '' }
	//     for (i = 0; i < cardsLength; i += 1) {
	//         result.rank += myRanks[i].rank;
	//         result.cards += myRanks[i].card;
	//     }
	//     //console.log("result ->>>",result)
	//     return result;
	//   } catch (e) {
	//     console.log("Error: ", e);
	//   }
	// },

	// rankHandInt: async function(hand) {
	//   try {
	//     var rank, message, handRanks, handSuits, ranks, suits, cards, result, i, bestCards;

	//     rank = 0.0000;
	//     message = '';
	//     handRanks = [];
	//     handSuits = [];
	//     bestCards = '';

	//     /** Code for Sort Cards  */

	//     let crds = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
	//     let cardsSortedByRank = [];
	//     for (let i = 0; i < crds.length; i++) {
	//       for (let j = 0; j < hand.cards.length; j++) {
	//           if (hand.cards[j].includes(crds[i])){
	//             cardsSortedByRank.push(hand.cards[j])
	//           }
	//       }
	//     } 

	//     console.log("***********************************************")
	//     console.log("Sored Cards :",cardsSortedByRank)
	//     console.log("***********************************************")

	//     /** end Sort Card  */


	//     for (i = 0; i < cardsSortedByRank.length; i += 1) {
	//       handRanks[i] = cardsSortedByRank[i].substr(0, 1);
	//       handSuits[i] = cardsSortedByRank[i].substr(1, 1);
	//     }

	//    // console.log("handRanks :",handRanks)
	//   //  console.log("handSuits :",handSuits)


	//   //  handRanks = handRanks.sort(); // remove it after custom sort code
	//     handSuits = handSuits.sort();   


	//    // console.log(" :: After Sort ->>>>>>>>>>>> ");
	//    // console.log("handRanks :",handRanks)
	//     //console.log("handSuits :",handSuits)

	//     ranks = handRanks.toString().replace(/\W/g, "");
	//     suits = handSuits.toString().replace(/\W/g, "");

	//   // console.log(" :: After Replace ->>>>>>>>>>>> ");
	//    console.log("ranks :",ranks)
	//   // console.log("suits :",suits)

	//     cards = cardsSortedByRank.toString();
	//     let tempHandCard = cardsSortedByRank;

	//   //  console.log("tempHandCard :",tempHandCard)

	//     function findCard(rank, suit, callback) {
	//       if (suit) {
	//         for (i = 0; i < tempHandCard.length; i += 1) {
	//           if (tempHandCard[i].substr(0, 1) == rank && tempHandCard[i].substr(1, 1) == suit) {
	//             return tempHandCard.splice(i, 1);
	//           }
	//         }
	//       } else {
	//         for (i = 0; i < tempHandCard.length; i += 1) {
	//           if (tempHandCard[i].substr(0, 1) == rank) {
	//             return tempHandCard.splice(i, 1);
	//           }
	//         }
	//       }
	//     }

	//     function setBestCard() {
	//      // console.log("Argument 1 :>>>>>>",arguments[0]);
	//      // console.log("Argument 2 :>>>>>>",arguments[1]);
	//       arguments[0].forEach(function (str) {
	//      //   console.log("str :>>>>>>",str);
	//         bestCards = bestCards + str;
	//       })
	//       //console.log("bestCards ->",bestCards);
	//       let tempCards = [];
	//       //console.log("arguments[1]",arguments[1]);
	//       if (arguments[1]) {
	//         let arg1 = arguments[1]; // Add By Himanshu for Royalflush 12345 of Heart
	//         bestCards.split("").forEach(function (rank) {
	//           tempCards.push(findCard(rank, arg1)[0]); // Replace arguments[1] to arg1
	//         })
	//       } else {
	//         bestCards.split("").forEach(function (rank) {
	//           tempCards.push(findCard(rank)[0]);
	//         })
	//       }
	//       bestCards = tempCards;
	//     }

	//     //Four of a kind
	//     if (rank === 0) {
	//       let cards = ['AAAA', 'KKKK', 'QQQQ', 'JJJJ', 'TTTT', '9999', '8888', '7777', '6666', '5555', '4444', '3333', '2222'];
	//       let rnk = 297;
	//       for (var i = 0; i < cards.length; i++) {
	//         if (ranks.indexOf(cards[i]) > -1 && rank === 0) {
	//           let rankKicker = await Sys.Game.Reguler.Texas.Controllers.PlayerProcess.rankKickers(ranks.replace(cards[i], ''), 1);
	//           rank = rnk + rankKicker.rank; setBestCard([cards[i], rankKicker.cards]);
	//         }
	//         rnk--;
	//       };
	//       if (rank !== 0) { message = 'FourOfAKind'; }
	//     }

	//     //Full House
	//     if (rank === 0) {
	//       let cards3 = ['AAA', 'KKK', 'QQQ', 'JJJ', 'TTT', '999', '888', '777', '666', '555', '444', '333', '222'];
	//       let cards2 = ['AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55', '44', '33', '22'];

	//       let rnk = 284;
	//       for (let i = 0; i < cards3.length; i++) {
	//         for (let k = 0; k < cards2.length; k++) {
	//           if (cards3[i].indexOf(cards2[k]) == -1) {
	//             if (ranks.indexOf(cards3[i]) > -1 && ranks.indexOf(cards2[k]) > -1 && rank === 0) {
	//               rank = rnk; setBestCard([cards3[i], cards2[k]]);
	//             }
	//             rnk--;
	//           }
	//         }
	//       }
	//       if (rank !== 0) { message = 'FullHouse'; }
	//     }

	//     //Flush
	//     if (rank === 0) {
	//       let flushSuit = '';
	//       if (suits.indexOf('CCCCC') > -1 || suits.indexOf('DDDDD') > -1 || suits.indexOf('HHHHH') > -1 || suits.indexOf('SSSSS') > -1) { rank = 128; message = 'Flush'; }
	//       if (suits.indexOf('CCCCC') > -1) { flushSuit = 'C'; }
	//       if (suits.indexOf('DDDDD') > -1) { flushSuit = 'D'; }
	//       if (suits.indexOf('HHHHH') > -1) { flushSuit = 'H'; }
	//       if (suits.indexOf('SSSSS') > -1) { flushSuit = 'S'; }

	//      // console.log('flushSuit:->>> ', flushSuit);
	//       // Straight Flush
	//       let suite = ['C', 'D', 'H', 'S'];
	//       let cardsSeq = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
	//       let crd = ['T', '9', '8', '7', '6', '5', '4', '3', '2', 'A'];
	//       let rnk = 307;
	//       let indexPostion = 9; //skip eliment from start
	//       let decPostion = 0; // skip eliment from end
	//       for (let i = 0; i < crd.length; i++) {
	//         var selectedCards = cardsSeq.slice(indexPostion, cardsSeq.length - decPostion);
	//         for (let k = 0; k < suite.length; k++) {
	//           if (cards.indexOf(selectedCards[0] + suite[k]) > -1 && cards.indexOf(selectedCards[1] + suite[k]) > -1 && cards.indexOf(selectedCards[2] + suite[k]) > -1 && cards.indexOf(selectedCards[3] + suite[k]) > -1 && cards.indexOf(selectedCards[4] + suite[k]) > -1 && rank === 128) {
	//             rank = rnk;
	//             message = 'RoyalFlush';
	//             setBestCard([selectedCards.join('')], suite[k]);
	//           }
	//         }
	//         rnk--;
	//         indexPostion--;
	//         decPostion++;
	//       }
	//      // console.log('rank:->>> ', rank);
	//      // console.log('ranks:->>> ', ranks);
	//      // console.log('cards:->>> ', cards);
	//       if(rank === 128){
	//         let rankKicker = await Sys.Game.Reguler.Texas.Controllers.PlayerProcess.rankKickers(ranks, 5);
	//         rank = rank + rankKicker.rank;
	//        // console.log("Rank :",rank)
	//         // find Best Card For Flush Only
	//        // let suiteArray = ['C','D','H','S'];
	//         let betCardsArr = [];
	//        // for(let k=0;k<suiteArray.length;k++){

	//         //  if(suits.indexOf(suiteArray[k]+suiteArray[k]+suiteArray[k]+suiteArray[k]+suiteArray[k]) > -1){

	//             // let crd = ['J','Q','K','T','9','8','7','6','5','4','3','2','A'];

	//             for (let i = 0; i < crds.length; i++) {
	//               for (let j = 0; j < cardsSortedByRank.length; j++) {
	//                   if (cardsSortedByRank[j] == crds[i]+flushSuit && betCardsArr.length < 5){
	//                     betCardsArr.push(crds[i]+flushSuit);
	//                   }
	//               }
	//             } 
	//             // Old Code.
	//             // for(let i=0;i<crd.length;i++){
	//             //   console.log('crd[i]+suiteArray[k][k]: ', crd[i]+suiteArray[k]);
	//             //   if(cards.indexOf(crd[i]+suiteArray[k]) > -1){
	//             //     console.log('crd: ', crd[i]+suiteArray[k]);
	//             //     betCardsArr.push(crd[i]+suiteArray[k]);
	//             //   }
	//             // }
	//         //  }
	//        // }
	//         bestCards = betCardsArr;
	//       }
	//     }

	//     //Straight
	//     if (rank === 0) {
	//       let cardsSeq = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
	//       let crd = ['T', '9', '8', '7', '6', '5', '4', '3', '2', 'A'];
	//       let rnk = 127;
	//       let indexPostion = 9; //skip eliment from start
	//       let decPostion = 0; // skip eliment from end
	//       for (let i = 0; i < crd.length; i++) {
	//         var selectedCards = cardsSeq.slice(indexPostion, cardsSeq.length - decPostion);

	//         if (cards.indexOf(selectedCards[0]) > -1 && cards.indexOf(selectedCards[1]) > -1 && cards.indexOf(selectedCards[2]) > -1 && cards.indexOf(selectedCards[3]) > -1 && cards.indexOf(selectedCards[4]) > -1 && rank === 0) {
	//           rank = rnk; setBestCard([selectedCards.join('')]);
	//         }

	//         rnk--;
	//         indexPostion--;
	//         decPostion++;
	//       }
	//       if (rank !== 0) { message = 'Straight'; }
	//     }

	//     //Three of a kind
	//     if (rank === 0) {
	//       let cards = ['AAA', 'KKK', 'QQQ', 'JJJ', 'TTT', '999', '888', '777', '666', '555', '444', '333', '222'];

	//       let rnk = 117;
	//       for (let i = 0; i < cards.length; i++) {
	//         if (ranks.indexOf(cards[i]) > -1 && rank === 0) {
	//           let rankKicker = await Sys.Game.Reguler.Texas.Controllers.PlayerProcess.rankKickers(ranks.replace(cards[i], ''), 2);
	//           rank = rnk + rankKicker.rank; setBestCard([cards[i], rankKicker.cards]);
	//         }
	//         rnk--;
	//       }

	//       if (rank !== 0) { message = 'ThreeOfAKind'; }
	//     }

	//     //Two pair
	//     if (rank === 0) {
	//       let cards = ['AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55', '44', '33', '22'];

	//       let rnk = 104;
	//       for (let i = 0; i < cards.length; i++) {
	//         for (let k = 0; k < cards.length; k++) {
	//           if (cards[i].indexOf(cards[k]) == -1 && k > i) {
	//             if (ranks.indexOf(cards[i]) > -1 && ranks.indexOf(cards[k]) > -1 && rank === 0) {
	//               let rankKicker = await Sys.Game.Reguler.Texas.Controllers.PlayerProcess.rankKickers(ranks.replace(cards[i], '').replace(cards[k], ''), 1);
	//               rank = rnk + rankKicker.rank; setBestCard([cards[i] + cards[k], rankKicker.cards]);
	//             }
	//             rnk--;
	//           }
	//         }
	//       }

	//       if (rank !== 0) { message = 'TwoPair'; }
	//     }

	//     //One Pair
	//     if (rank === 0) {
	//       let cards = ['AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55', '44', '33', '22'];
	//       console.log("ranks ->",ranks)
	//       let rnk = 26;
	//       for (let i = 0; i < cards.length; i++) {
	//         if (ranks.indexOf(cards[i]) > -1 && rank === 0) {
	//           let rankKicker = await Sys.Game.Reguler.Texas.Controllers.PlayerProcess.rankKickers(ranks.replace(cards[i], ''), 3);
	//           rank = rnk + rankKicker.rank; setBestCard([cards[i], rankKicker.cards]);
	//         }
	//         rnk--;
	//       }

	//       if (rank !== 0) { message = 'OnePair'; }
	//     }

	//     //High Card
	//     if (rank === 0) {
	//       let cards = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
	//       let rnk = 13;

	//       // console.log("Befor reverse :",ranks)
	//       // let sortbyrank = '';
	//       // for (let i = 0; i < cards.length; i++) {
	//       //   if (ranks.indexOf(cards[i]) > -1){
	//       //     sortbyrank = sortbyrank + cards[i];
	//       //   }
	//       // }
	//       // ranks = sortbyrank;
	//       // console.log("After reverse :",ranks)
	//       for (let i = 0; i < cards.length; i++) {

	//         if (ranks.indexOf(cards[i]) > -1 && rank === 0) {
	//   //        console.log(">>>>>>>>>>>>>>>>>>>>>> :",cards[i]);
	//           let rankKicker = await Sys.Game.Reguler.Texas.Controllers.PlayerProcess.rankKickers(ranks.replace(cards[i], ''), 4);  
	//    //       console.log("Ranks >> :",ranks);
	//   //        console.log("rankKicker >> :",rankKicker);
	//           rank = rnk + rankKicker.rank; setBestCard([cards[i], rankKicker.cards]);
	//         }
	//         rnk--;
	//       }
	//      // console.log(">>>>>>>>>>>>>> rank :",rank);
	//       if (rank !== 0) { message = 'HighCard'; }
	//     }
	//     result = new Result(rank, message, bestCards);
	//     return result;
	//   }
	//   catch (e) {
	//     console.log("Error in rankHandInt :", e);
	//     return new Error(e);
	//   }
	// },


}

function combine(set, k) {
	// There is no way to take e.g. sets of 5 elements from
	// a set of 4.
	if (k > set.length || k <= 0) {
		return [];
	}
	// K-sized set has only one K-sized subset.
	if (k === set.length) {
		return [set];
	}
	// There is N 1-sized subsets in a N-sized set.
	if (k === 1) {
		return set.map(element => [element]);
	}

	let combs = [];
	for (let i = 0; i < set.length - k + 1; i++) {
		// head is a list that includes only our current element.
		const head = [set[i]];
		// We take smaller combinations from the subsequent elements
		const tailcombs = combine(set.slice(i + 1), k - 1);
		// For each (k-1)-combination we join it with the current
		// and store it to the set of k-combinations.
		tailcombs.forEach(tailcomb => {
			combs.push(head.concat(tailcomb));
		});
	}
	return combs;
}
