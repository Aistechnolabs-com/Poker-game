const Sys = require('../../../../Boot/Sys');

module.exports = {

	test: async function (socket, data) {
		try {
			return {
				status: 'success',
				message: "Player Room Joind successfuly.",
				result: {
					roomId: 'done'
				}
			};
		} catch (e) {
			console.log("Erro", e);
			return {
				status: 'fail',
				message: e.message ? e.message : e
			}
		}
	},

	tip: async function (socket, data) {
		try {
			let player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getByData({ _id: socket.playerId });
			if (player) {
				var chips = player.chips - parseFloat(data.chips);
				let update = await Sys.Game.Reguler.Omaha.Services.PlayerServices.update(socket.playerId, { chips: chips });
				data.playerId = socket.playerId;
				// load('Server/WsFacade').io.in(request.body.roomId).emit('PokerTip', request.body);
				// channel.socket.io.to(data.roomId).emit('Tip', data)
				await Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(data.roomId).emit('Tip', data)
				return {
					status: 'success',
					result: null,
					message: 'Tip recieved.'
				}
			} else {
				return {
					status: 'fail',
					result: null,
					message: 'Player Not Found.'
				}
			}
		} catch (e) {
			return {
				status: 'fail',
				result: null,
				message: e.message ? e.message : e
			}
		}
	},

	requestChips: async function (socket, player) {
		try {
			return {
				status: 'success',
				result: null,
				message: 'We have sent Buy Chips Request Email'
			}
		} catch (e) {
			return {
				status: 'fail',
				result: null,
				message: e.message ? e.message : e
			}
		}

	},

	chat: async function(socket, data){
		try {
		  let player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(data.id);
		  if (!player) {
			return {
			  status: 'fail',
			  result: null,
			  message: 'No Such Player Found.',
			  statusCode: 401
			}
		  }
  
		  const message = [];
		  message.push({
			playerId : player._id,
			playerName : player.username,
			message : data.message
		  })
  
		  Sys.Helper.Poker.sendChatMessage(message, Sys.Config.Namespace.CashReagularOmaha,data.roomId);
  
		  return {
			status: 'success',
			result: null,
			message: 'Message broadcast successfuly'
		  };
		} catch (e) {
		  console.log("Error while sending chat: ", e);
		  return {
			status: 'fail',
			result: null,
			message: 'Something went wrong.'
		  };
		}
	},
  

    chatList: async function (socket, data) {
		try {
		  if (!data.roomId) {
			return {
			  status: 'fail',
			  result: null,
			  message: 'Data not found'
			};
		  }
		  const page = data.page || 1;
		  const limit = page * 50;
		  const skip = data.skip || 0;
		  const chatList = await Sys.Helper.Poker.getChatMessage(data.roomId, skip, limit);
		  return {
			status: 'success',
			result: chatList,
			message: 'Chat list found.'
		  };
		} catch (e) {
		  console.log("Error while sending chat: ", e);
		  return {
			status: 'fail',
			result: null,
			message: 'Something went wrong.'
		  };
		}
	  },

	gift: async function (socket, data) {
		try {
			await Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(data.roomId).emit('PlayerGift', data)
			return {
				status: 'success',
				result: null,
				message: 'Gift broadcast successfuly'
			};
		} catch (e) {
			console.log("Error: ", e);
			return {
				status: 'fail',
				result: null,
				message: e.message ? e.message : e
			}
		}

	},

	inviteFriend: async function (socket, data) {
		try {
			let player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(data.friendId);
			if (!player) {
				return {
					status: 'fail',
					result: null,
					message: 'No Such Player Found.',
					statusCode: 401
				}
			}
			var gamePlayer = {
				game: 1,
				player: player.id,
				status: 'not playing',
				room: data.roomId,
				createdAt: new Date(),
				updatedAt: new Date(),
				id: 0
			};
			let sender = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(data.playerId);
			if (!sender) {
				return {
					status: 'fail',
					result: null,
					message: 'No Such Player Found.',
					statusCode: 401
				}
			}
			gamePlayer.sender = sender;
			let room = await Sys.Game.Reguler.Omaha.Services.RoomServices.get(gamePlayer.room);
			if (!room) {
				return {
					status: 'fail',
					result: null,
					message: 'No Such Room Found.',
					statusCode: 401
				}
			}
			gamePlayer.blindAmount = room.smallBlind;
			gamePlayer.minBuyinAmount = room.minBuyIn;
			gamePlayer.maxBuyinAmount = room.maxBuyIn;

			await Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).to(data.roomId).emit('InviteFriend', gamePlayer);
			return {
				status: 'success',
				result: 'ok',
				message: 'Invite reques sent successfully.'
			}
		} catch (e) {
			console.log("Error: ", e);
			return {
				status: 'fail',
				result: null,
				message: e.message ? e.message : e,
				statusCode: 401
			}
		}

	},

	playerAction: async function (socket, data) {
		try {
			var action = await Sys.Game.Reguler.Omaha.Controllers.RoomProcess.playerAction(data);
			return {
				status: 'success',
				result: null,
				data: action,
				message: 'Player action successful.'
			};
		} catch (e) {
			console.log("Player Controller Player Action Error: ", e);
			return {
				status: 'fail',
				result: null,
				message: e.message ? e.message : e,
				statusCode: 401
			}
		}

	},

	playerDetails: async function (socket, data) {
		try {
			let player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(data.id);
			if (player) {
				return {
					status: 'success',
					result: data,
					message: 'New Player Created'
				}
			} else {
				return {
					status: 'fail',
					result: null,
					message: 'No Such Player Found.',
					statusCode: 401
				}
			}
		} catch (e) {
			console.log("Player Controller Player Details: ", e);
			return {
				status: 'fail',
				result: null,
				message: e.message ? e.message : e,
				statusCode: 401
			}
		}
	},
}
