const Sys = require('../../../Boot/Sys');
const PlayerRoomServices = require('../Services/PlayerRoomServices');
const BetServices = require('../Services/BetServices');
const QueueManager = require('../Services/QueueManager');
const dataType = require('../../../Helper/dataType');

// Constants for better maintainability
const GAME_TYPES = ["singleplayer", "multiplayer", "private"];
const MAX_MULTIPLAYER_PLAYERS = 5;
const MAX_SEAT_INDEX = 4;
const GAME_TIMER_SECONDS = 30;
const BET_MULTIPLIERS = [1, 2, 4, 8, 20];
const SEAT_INDICES = [0, 1, 2, 3, 4];
const PROCESS_GAME_RESULTS_DELAY = 10;

// In-memory game timer storage
global.gameTimer = {};

// Admin Data
let adminDataPromise = Sys.Game.Common.Services.UserServices.getSingleUserData({
    isSuperAdmin: true,
    role: "admin",
});

// Initialize global adminData
(async () => {
    try {
        global.adminData = await adminDataPromise;
        console.log("Admin data initialized successfully:", global.adminData);
    } catch (error) {
        console.error("Failed to initialize admin data:", error);
    }
})();

module.exports = {

    // Queue management functions
    getQueueStatus: function (roomId) {
        return QueueManager.getQueueStatus(roomId);
    },

    getAllQueuesStatus: function () {
        return QueueManager.getAllQueuesStatus();
    },

    cleanupQueues: function (roomId) {
        return QueueManager.cleanupQueues(roomId);
    },

    // Room management functions
    JoinRouletteRoom: async function (socket, data) {
        try {
            const { playerId, gameId, gameType, seatIndex, buyInAmount } = data;

            // Validate game type
            if (!GAME_TYPES.includes(gameType)) {
                return {
                    status: 'fail',
                    message: 'Invalid game type',
                    statusCode: 400
                };
            }

            // Parallel database queries for better performance
            const [player, game] = await Promise.all([
                PlayerRoomServices.getPlayerDetails({ _id: dataType.stringToMongoId(playerId) }),
                PlayerRoomServices.getGameDetails({ _id: gameId })
            ]);

            if (!player) {
                return {
                    status: 'fail',
                    message: 'Player is not found',
                    statusCode: 404
                };
            }

            if (!game) {
                return {
                    status: 'fail',
                    message: 'Game is not found',
                    statusCode: 404
                };
            }

            if (player.chips < buyInAmount) {
                return {
                    status: 'fail',
                    message: 'Player does not have enough chips',
                    statusCode: 400
                };
            }

            if (buyInAmount < game.minBuyIn || buyInAmount > game.maxBuyIn) {
                return {
                    status: 'fail',
                    message: 'Invalid buy in amount',
                    statusCode: 400
                };
            }

            const activePlayers = game.players.filter(p => p.status !== "left" && p.id.toString() !== playerId);
            const currentPlayer = game.players.find(p => p.id.toString() === playerId && p.status !== "left");

            if (currentPlayer) {
                game.viewPlayers = game.viewPlayers.filter(player => player.id.toString() !== playerId);

                let getPlayer = game.players.find(player => player.id.toString() === playerId);
                if (getPlayer.status == "idle") {
                    getPlayer.status = 'playing';
                    getPlayer.idelTime = null;
                } else {
                    return {
                        status: 'fail',
                        message: 'Player is already in game',
                        statusCode: 400
                    };
                }

                // game.players = game.players.map(player => {
                //     if(player.id.toString() === playerId){
                //         player.status = 'playing';
                //         player.idelTime = null;
                //     }
                //     return player;
                // })

                await PlayerRoomServices.updateGameDetails({ _id: gameId }, { $set: { players: game.players, viewPlayers: game.viewPlayers } });
            } else {
                if (gameType === "singleplayer" && activePlayers.length >= 1) {
                    return {
                        status: 'fail',
                        message: 'Table is already occupied',
                        statusCode: 400
                    };
                }
                if ((gameType === "multiplayer" || gameType === "private") && activePlayers.length >= MAX_MULTIPLAYER_PLAYERS) {
                    return {
                        status: 'fail',
                        message: 'Table is full',
                        statusCode: 400
                    };
                }

                let deductChipsRes = await Sys.Helper.Poker.Transaction({
                    from: playerId,
                    chips: buyInAmount,
                    fromRole: "player",
                    action: "deduct",
                    toRole: "table",
                })

                if (deductChipsRes.status === "fail") {
                    return {
                        status: 'fail',
                        message: deductChipsRes.message,
                        statusCode: 400
                    };
                }


                // Determine seat index efficiently
                const occupiedSeats = new Set(game.players.map(p => p.seatIndex));

                if (seatIndex) {
                    // Validate provided seat index
                    if (seatIndex < 0 || seatIndex > MAX_SEAT_INDEX) {
                        return {
                            status: 'fail',
                            message: 'Invalid seat index',
                            statusCode: 400
                        };
                    }
                    if (occupiedSeats.has(seatIndex)) {
                        return {
                            status: 'fail',
                            message: 'Seat index already occupied',
                            statusCode: 400
                        };
                    }
                }

                const finalSeatIndex = seatIndex || SEAT_INDICES.find(index => !occupiedSeats.has(index));

                if (finalSeatIndex === undefined) {
                    return {
                        status: 'fail',
                        message: 'No available seat',
                        statusCode: 400
                    };
                }

                socket.join(gameId);

                // View Player Update
                game.viewPlayers = game.viewPlayers.filter(player => player.id.toString() !== playerId);

                // Add player to game
                const newPlayer = {
                    id: playerId,
                    status: "playing",
                    username: player.username,
                    email: player.email,
                    chips: buyInAmount,
                    profilePicUrl: player.profilePicUrl ?? null,
                    profilePic: player.profilePic ?? 0,
                    seatIndex: finalSeatIndex,
                    isAdd: false,
                    socketId: socket.id,
                    idelTime: null
                };

                game.players.push(newPlayer);

                await PlayerRoomServices.updateGameDetails({ _id: gameId }, { $set: { players: game.players, viewPlayers: game.viewPlayers } });

            }


            // Find or create room
            const room = await PlayerRoomServices.getRoomDetails({
                gameId,
                isDeleted: false,
                roomType: "public",
                status: { $in: ["waiting", "running"] }
            }) || await PlayerRoomServices.createRoom({
                gameId: game._id,
                players: [],
                status: "waiting",
                buyInAmount: buyInAmount,
                gameType: gameType,
                betAmount: game.betAmount,
                adminCommission: game.adminCommission,
                buyIn: game.buyIn,
                minBetAmount: game.minBetAmount,
                maxBetAmount: game.maxBetAmount,
                minBuyIn: game.minBuyIn,
                maxBuyIn: game.maxBuyIn,
            });


            // Start game for multiplayer/private modes when needed
            if (["private", "multiplayer"].includes(gameType) &&
                (!room.status || room.status === "waiting") &&
                !gameTimer[room._id]) {
                const gameStartRes = await this.StartGame({ roomId: room._id });
                console.log("🚀 ~ gameStartRes:********", gameStartRes);
            }

            await updateTableData(gameId);

            return {
                status: 'success',
                result: {
                    gameId: game._id,
                    roomId: room._id
                },
                message: 'Room Joined successfully',
                statusCode: 200
            };

        } catch (error) {
            console.error("Error in JoinRouletteRoom:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to join room',
                statusCode: 400
            };
        }
    },

    SubscribeRouletteRoom: async function (socket, data) {
        try {
            const { playerId, gameId, roomId, isViewOnly } = data;

            // Parallel database queries
            const [game, playerData] = await Promise.all([
                PlayerRoomServices.getGameDetails({ _id: gameId }),
                PlayerRoomServices.getPlayerDetails({ _id: playerId })
            ]);

            if (!game) {
                return {
                    status: 'fail',
                    result: null,
                    message: "Game not found",
                    statusCode: 404
                };
            }

            if (!playerData) {
                return {
                    status: 'fail',
                    message: 'Player not found',
                    statusCode: 404
                };
            }

            if (isViewOnly) {

                let getCurrenctPlayer = game.players.find((player) => player.id.toString() === playerId);
                if (getCurrenctPlayer) {
                    // return {
                    //     status: 'fail',
                    //     message: 'You are already in game in play mode.',
                    //     statusCode: 404
                    // };

                    if (getCurrenctPlayer.status == "idel") {
                        getCurrenctPlayer.socketId = socket.id;
                        getCurrenctPlayer.status = "playing";
                        getCurrenctPlayer.idelTime = null;
                        await PlayerRoomServices.updateGameDetails(
                            { _id: gameId },
                            { $set: { players: game.players } }
                        );
                    }
                } else {

                    let isPlayerExist = false;

                    game.viewPlayers = game.viewPlayers.map((player) => {
                        if (player.id.toString() === playerId) {
                            player.socketId = socket.id;
                            isPlayerExist = true;
                            return player;
                        }
                        return player;
                    });

                    if (!isPlayerExist) {
                        game.viewPlayers.push({
                            id: playerId,
                            socketId: socket.id
                        });
                    }

                    await PlayerRoomServices.updateGameDetails(
                        { _id: gameId },
                        { $set: { viewPlayers: game.viewPlayers } }
                    );

                }

                socket.join(gameId);



            } else {

                let isPlayerExist = false;
                game.players = game.players.map((player) => {
                    if (player.id.toString() === playerId && player.status == "idel") {
                        player.socketId = socket.id;
                        player.status = "playing";
                        player.idelTime = null;
                        isPlayerExist = true;
                        return player;
                    }
                    return player;
                })

                if (isPlayerExist) {
                    socket.join(gameId);
                    await PlayerRoomServices.updateGameDetails(
                        { _id: gameId },
                        { $set: { players: game.players } }
                    );
                }
            }

            let roomData = null;
            let roomIdData;
            if (roomId) {
                roomData = await PlayerRoomServices.getRoomDetails({ _id: roomId });
                if (!roomData) {
                    return {
                        status: 'fail',
                        message: 'Room not found',
                        statusCode: 404
                    };
                }
                roomIdData = roomId;
            } else {
                roomData = await PlayerRoomServices.getRoomDetails({ gameId, isDeleted: false, status: { $in: ["waiting", "running"] } });
                console.log("🚀 ~ roomData:********", roomData);
                if (!roomData) {
                    let createNewGame = await this.NewGameCreate({
                        gameId,
                        gameType: game.gameType
                    });
                    console.log("🚀 ~ createNewGame:********", createNewGame);
                    roomIdData = createNewGame.result.roomId;
                } else {
                    roomIdData = roomData._id;
                }
            }

            let betAmountDetails = BET_MULTIPLIERS.map(multiplier => game.minBetAmount * multiplier)

            // Last 5 room details
            let getLast5RoomDetails = await PlayerRoomServices.getRoomsDetails({
                gameId,
                isDeleted: false,
                roomType: "public",
                status: "finished"
            })

            getLast5RoomDetails = getLast5RoomDetails.map((room) => ({
                number: room.winNumber,
                color: BetServices.europeanRoulette[room.winNumber]
            })).reverse()

            // Prepare room data
            const result = {
                gameId: game._id,
                gameType: game.gameType,
                status: game.status,
                maxPlayers: game.gameType === "singleplayer" ? 1 : 5,
                buyIn: game.buyIn,
                buyInAmount: game.buyInAmount,
                adminCommission: game.adminCommission,
                createdAt: game.createdAt,
                updatedAt: game.updatedAt,
                minBetAmount: game.minBetAmount,
                maxBetAmount: game.maxBetAmount,
                minBuyIn: game.minBuyIn,
                maxBuyIn: game.maxBuyIn,
                players: game.players,
            };

            let roomBetDetails = await PlayerRoomServices.getBetsDetails({ roomId: roomIdData, isDeleted: false });

            roomBetDetails = roomBetDetails.map((bet) => {
                const perBetTypeAmount = roomBetDetails
                    .filter(bets => JSON.stringify(bets.betValue) === JSON.stringify(bet.betValue))
                    .reduce((sum, bets) => sum + bets.betAmount, 0);



                const getPlayer = game.players.find(player => player.id.toString() === bet.playerId.toString());
                let totalBetAmount = roomBetDetails
                    .filter(bets => JSON.stringify(getPlayer.id) === JSON.stringify(bets.playerId))
                    .reduce((sum, bets) => sum + bets.betAmount, 0);

                return {
                    roomId: bet.roomId,
                    gameId,
                    betId: bet._id,
                    playerId: bet.playerId,
                    betValue: bet.betValue,
                    betAmount: bet.betAmount,
                    betType: bet.betType,
                    placedAt: bet.createdAt,
                    // totalBetAmount: perBetTypeAmount,
                    totalBetAmountInNumber: perBetTypeAmount,
                    totalBetAmount: totalBetAmount,
                    playerBalance: getPlayer.chips || 0
                }
            })

            const updateRoomBroadcastRes = await updateRoomBroadcast(gameId);
            console.log("🚀 ~ updateRoomBroadcastRes:********", updateRoomBroadcastRes);

            if (game.gameType === "private") {
                result.passcode = game.passcode;
            }

            await this.gameHistoryBroadcast(gameId, [socket.id], -1);

            let remainingSpinTimer = gameTimer[roomIdData + "_processGameResults"];
            let remainingGameTimer = gameTimer[roomIdData + "_gameTimer"];
            console.log("🚀 ~ roomTimer:********", remainingSpinTimer, roomData);
            // Emit room subscription data
            Sys.Io.of(Sys.Config.Namespace.Roulette).to([socket.id])
                .emit("OnRouletteRoomSubscribe", {
                    gameId: game._id,
                    roomId: roomIdData,
                    gameData: result,
                    playerData: playerData,
                    betAmountDetails: betAmountDetails,
                    last5RoomDetails: getLast5RoomDetails,
                    betDetails: roomBetDetails,
                    roomTimer: remainingSpinTimer ? remainingSpinTimer : 0,
                    remainingSpinTimer: remainingSpinTimer ? remainingSpinTimer : 0,
                    remainingGameTimer: remainingGameTimer ? remainingGameTimer : 0,
                    winningNumber: remainingSpinTimer ? roomData?.winNumber : 0,
                    message: "Successfully subscribed to roulette room"
                });

            return {
                status: 'success',
                result: result,
                message: "Successfully subscribed to roulette room"
            };

        } catch (error) {
            console.error('Error in SubscribeRouletteRoom:', error);
            return {
                status: 'fail',
                result: null,
                message: error.message || 'Failed to subscribe to room',
                statusCode: 500
            };
        }
    },

    LeaveRouletteRoom: async function (socket, data) {
        try {
            const { playerId, gameId, roomId, isViewOnly } = data;

            const [playerData, game] = await Promise.all([
                PlayerRoomServices.getPlayerDetails({ _id: playerId }),
                PlayerRoomServices.getGameDetails({ _id: gameId })
            ]);

            if (!playerData) {
                return {
                    status: 'fail',
                    message: 'Player not found',
                    statusCode: 404
                };
            }

            if (!game) {
                return {
                    status: 'fail',
                    message: 'Game not found',
                    statusCode: 404
                };
            }

            // Cleanup bet queue for this room if it's the last player
            const activePlayers = game.players.filter(p => p.status !== "left");
            if (activePlayers.length <= 1) {
                QueueManager.cleanupQueues(roomId);
            }

            // Handle singleplayer game refund
            let playerBalance = await updatePlayerBalance(playerData, game, socket, isViewOnly);
            await updateTableData(gameId);
            socket.leave(gameId);
            // await updateRoomBroadcast(gameId);
            return {
                status: 'success',
                message: 'Player left room successfully',
                result: {
                    playerBalance: playerBalance,
                    playerId: playerId,
                },
                statusCode: 200
            };

        } catch (error) {
            console.error("Error in LeaveRouletteRoom:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to leave room',
                statusCode: 400
            };
        }
    },

    StandUpGame: async function (socket, data) {
        try {

            const { gameId, playerId } = data;
            if (!gameId) {
                return {
                    status: 'fail',
                    message: 'Game ID is required',
                    statusCode: 400
                };
            }

            const [gameDetails, playerData] = await Promise.all([
                PlayerRoomServices.getGameDetails({ _id: gameId }),
                PlayerRoomServices.getPlayerDetails({ _id: playerId })
            ]);

            if (!gameDetails) {
                return {
                    status: 'fail',
                    message: 'Game not found',
                    statusCode: 404
                };
            }

            const playerBalance = await updatePlayerBalance(playerData, gameDetails, socket);
            return {
                status: 'success',
                message: 'Game stood up successfully',
                result: {
                    playerBalance: playerBalance,
                    playerId: playerId,
                },
                statusCode: 200
            };

        } catch (error) {
            console.error("Error in StandUpGame:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to stand up game',
                statusCode: 400
            };
        }
    },

    PlaceBet: async function (socket, data) {
        try {
            let { roomId, gameId, playerId, betTypeNumbers, chipValue, deviceId } = data;

            const validation = validateRequiredFields(data, ["roomId", "gameId", "playerId", "chipValue", "betTypeNumbers"]);
            if (!validation.isValid) {
                return {
                    status: 'fail',
                    message: validation.error,
                    statusCode: 400
                };
            }

            // Validate chipValue is a positive number
            if (!chipValue || chipValue <= 0) {
                return {
                    status: 'fail',
                    message: 'Invalid chip value',
                    statusCode: 400
                };
            }


            if (!Array.isArray(betTypeNumbers) || typeof betTypeNumbers[0] !== "object" || betTypeNumbers[0] === null || Array.isArray(betTypeNumbers[0])) {
                return {
                    status: 'fail',
                    message: 'Bet Type Numbers must be an array of objects',
                    statusCode: 400
                };
            }


            // Validate numbers array
            if (!Array.isArray(betTypeNumbers)) {
                return {
                    status: 'fail',
                    message: 'Numbers must be an array',
                    statusCode: 400
                };
            }

            // 1. Fetch game & room details in parallel
            const [gameDetails, roomDetails] = await Promise.all([
                PlayerRoomServices.getGameDetails({ _id: gameId }),
                PlayerRoomServices.getRoomDetails({ _id: roomId })
            ]);

            if (!gameDetails) return { status: 'fail', message: 'Game not found', statusCode: 404 };
            if (!roomDetails) return { status: 'fail', message: 'Room not found', statusCode: 404 };

            const player = gameDetails.players.find(p => p.id.toString() === playerId);
            if (!player) return { status: 'fail', message: 'Player not found', statusCode: 404 };

            // 3. Fetch player bets once
            const playerBets = await PlayerRoomServices.getBetsDetails({ roomId: roomId, playerId: playerId, isDeleted: false });

            // 4. Check total chips first
            const totalBetAmount = chipValue * betTypeNumbers.length;
            if (player.chips < totalBetAmount) {
                let playerChips = await PlayerRoomServices.getPlayerDetails({ _id: playerId });
                if(playerChips.chips < gameDetails.minBuyIn) {
                    return { status: 'fail', message: "Insufficient balance", statusCode: 400 };
                }

                Sys.Io.of(Sys.Config.Namespace.Roulette)
                    .to(player.socketId)
                    .emit("OnRouletteRebuy", {
                        message: "You have zero chips, please rebuy.",
                        playerId: player.id,
                        roomId: roomId,
                        minBuyIn: gameDetails.minBuyIn,
                        maxBuyIn: gameDetails.maxBuyIn,
                        gameId: roomDetails.gameId,
                        betAmount: gameDetails.betAmount,
                        timestamp: new Date()
                    });
                return { status: 'success', result: null, message: 'Bet placed successfully' };
            }

            // 5. Prepare valid bets in one pass
            const validBets = [];
            for (let i = 0; i < betTypeNumbers.length; i++) {
                const bet = betTypeNumbers[i];
                let minAmount = gameDetails.minBetAmount;
                let maxAmount = gameDetails.maxBetAmount * bet.numbers.length;

                if (bet.numbers.length > 6) {
                    minAmount = gameDetails.minBetAmount * 8;
                    if (minAmount > chipValue) {
                        return { status: 'fail', message: `Minimum bet on this cell: ${minAmount}`, statusCode: 400 };
                    }
                } else {
                    if (chipValue < minAmount || chipValue > maxAmount) {
                        if (betTypeNumbers.length === 1) {
                            return {
                                status: 'fail',
                                message: chipValue < minAmount ? `Minimum bet on this cell: ${minAmount}` : `Maximum bet on this cell: ${maxAmount}`,
                                statusCode: 400
                            };
                        }
                        continue;
                    }
                }

                const currentAmount = playerBets
                    .filter(b => JSON.stringify(b.betValue) === JSON.stringify(bet.numbers))
                    .reduce((sum, b) => sum + b.betAmount, 0);

                if (currentAmount + chipValue > maxAmount) {
                    if (betTypeNumbers.length === 1) {
                        return { status: 'fail', message: `Maximum bet on this cell: ${maxAmount}`, statusCode: 400 };
                    }
                    continue;
                }

                const isValid = await BetServices.verifyBetNumbers(bet.betType, bet.numbers);
                if (!isValid) {
                    if (betTypeNumbers.length === 1) {
                        return { status: 'fail', message: 'Invalid bet numbers', statusCode: 400 };
                    }
                    continue;
                }
                validBets.push(bet);
            }

            if (!validBets.length) {
                return { status: 'fail', message: 'The bet limit on these cells has been exceeded.', statusCode: 400 };
            }

            // 7. Game timer check
            if ((gameDetails.gameType === "private" || gameDetails.gameType === "multiplayer") && !global.gameTimer[roomId]) {
                return { status: 'fail', message: 'Game Timer is finished', statusCode: 400 };
            }

            // High-Performance Atomic Local DB Wallet Deduction strictly on existing specific player index using array filters
            const updateResult = await PlayerRoomServices.updateGameDetails(
                { _id: gameId, players: { $elemMatch: { id: playerId, chips: { $gte: totalBetAmount } } } },
                { $inc: { "players.$.chips": -totalBetAmount } }
            );

            // If the document wasn't modified, the conditions failed (insufficient isolated chips during extremely fast concurrent hit)
            if (!updateResult || (updateResult.nModified === 0 && updateResult.modifiedCount === 0)) {
                return { status: 'fail', message: 'Insufficient chips to place bet (Transaction Blocked)', statusCode: 400 };
            }

            const playerIds = roomDetails.players.includes(playerId)
                ? roomDetails.players
                : [...roomDetails.players, playerId];

            await PlayerRoomServices.updateRoomDetails({ _id: roomId }, {
                $inc: { totalBets: totalBetAmount },
                $set: { players: playerIds }
            });

            const betResults = [];
            const mappedBets = [];
            let cumulativeBetAmount = playerBets.reduce((sum, b) => sum + b.betAmount, 0);

            for (const bet of validBets) {
                const mappedData = {
                    roomId,
                    playerId,
                    betType: bet.betType,
                    betValue: bet.numbers,
                    betAmount: chipValue,
                    deviceId: deviceId || '',
                    gameData: {
                        gameType: roomDetails.gameType,
                        gameId: roomDetails.gameId,
                        buyInAmount: roomDetails.buyInAmount,
                        betAmount: roomDetails.betAmount,
                        adminCommission: roomDetails.adminCommission,
                        buyIn: roomDetails.buyIn
                    }
                };
                mappedBets.push(mappedData);
            }

            for (let k = 0; k < validBets.length; k++) {
                const bet = validBets[k];
                const mappedData = mappedBets[k];
                // Note: Promise.all would be ideal here mapping Bets, but Roulette uses sequential insertions right now.
                const betPlaced = await PlayerRoomServices.createBet(mappedData);

                cumulativeBetAmount += chipValue;
                const perBetTypeAmount = playerBets
                    .filter(b => JSON.stringify(b.betValue) === JSON.stringify(bet.numbers))
                    .reduce((sum, b) => sum + b.betAmount, 0) + chipValue;

                // Player balance mapped locally for socket
                player.chips -= chipValue; 
                
                // Fire and Forget Background Global Admin Transaction History Tracker!
                QueueManager.addTransactionToQueue({
                    from: global.adminData._id,
                    to: playerId,
                    chips: chipValue,
                    fromRole: "admin",
                    action: "add",
                    toRole: "self"
                });

                await Sys.Io.of(Sys.Config.Namespace.Roulette)
                    .to(gameId)
                    .emit("OnPlaceBet", {
                        roomId,
                        gameId,
                        betId: betPlaced._id,
                        playerId,
                        betValue: bet.numbers,
                        betAmount: chipValue,
                        betType: bet.betType,
                        placedAt: new Date(),
                        totalBetAmountInNumber: perBetTypeAmount,
                        totalBetAmount: cumulativeBetAmount,
                        playerBalance: player.chips
                    });

                betResults.push(betPlaced);
            }

            return { status: 'success', result: betResults, message: 'Bet placed successfully' };


        } catch (error) {
            console.log("Error in PlaceBet:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to place bet',
                statusCode: 400
            };
        }
    },

    UndoBet: async function (socket, data) {
        try {
            let { roomId, gameId, playerId, undoAll = false } = data;

            const validation = validateRequiredFields(data, ["roomId", "gameId", "playerId"]);
            if (!validation.isValid) {
                return {
                    status: 'fail',
                    message: validation.error,
                    statusCode: 400
                };
            }

            const [playerDetails, roomDetails, gameDetails] = await Promise.all([
                PlayerRoomServices.getPlayerDetails({ _id: playerId }),
                PlayerRoomServices.getRoomDetails({ _id: roomId }),
                PlayerRoomServices.getGameDetails({ _id: gameId })
            ]);

            if (!playerDetails) return { status: 'fail', message: 'Player not found', statusCode: 404 };
            if (!roomDetails) return { status: 'fail', message: 'Room not found', statusCode: 404 };
            if (!gameDetails) return { status: 'fail', message: 'Game not found', statusCode: 404 };

            if (gameDetails.gameType === "private" || gameDetails.gameType === "multiplayer") {
                if (!global.gameTimer[roomId]) {
                    return { status: 'fail', message: 'Game Timer is finished', statusCode: 400 };
                }
            } else {
                if (roomDetails.status == "running" || roomDetails.status == "finished") {
                    return { status: 'fail', message: 'Game is Already started or Finished', statusCode: 400 };
                }
            }

            let betDetails = [];
            if (undoAll) {
                betDetails = await PlayerRoomServices.getBetsDetails({ roomId: roomId, playerId: playerId, isDeleted: false });
            } else {
                let betData = await PlayerRoomServices.getBetDetails({ roomId: roomId, playerId: playerId, isDeleted: false });
                betData ? betDetails.push(betData) : [];
            }

            if (betDetails.length === 0) return { status: 'fail', message: 'Bet not found', statusCode: 404 };

            let totalRefundedAmount = 0;
            let successfullyDeletedBets = [];

            // Atomic validation to block concurrent duplicate refunds (double click exploit patches)
            for (let bet of betDetails) {
                const updateResult = await PlayerRoomServices.updateBetDetails({ _id: bet._id, isDeleted: false }, { isDeleted: true });
                if (updateResult && (updateResult.nModified > 0 || updateResult.modifiedCount > 0)) {
                    totalRefundedAmount += bet.betAmount;
                    successfullyDeletedBets.push(bet);
                }
            }

            if (totalRefundedAmount === 0 || successfullyDeletedBets.length === 0) {
                return { status: 'fail', message: 'Bet already cancelled or not processed', statusCode: 400 };
            }

            const getPlayer = gameDetails.players.find(p => p.id.toString() === playerId);
            if (getPlayer) {
                await PlayerRoomServices.updateGameDetails(
                    { _id: gameId, "players.id": playerId },
                    { $inc: { "players.$.chips": totalRefundedAmount } }
                );
                getPlayer.chips += totalRefundedAmount; 
            }

            const playerBets = await PlayerRoomServices.getBetsDetails({ roomId, playerId, isDeleted: false });
            let remainingBets = undoAll ? 0 : playerBets.length;
            let totalBetAmt = playerBets.reduce((sum, bet) => sum + bet.betAmount, 0);

            successfullyDeletedBets.forEach(bet => {
                Sys.Io.of(Sys.Config.Namespace.Roulette)
                    .to(gameId)
                    .emit("OnRouletteUndoBet", {
                        roomId: roomId,
                        gameId: gameId,
                        betId: bet._id,
                        playerId: playerId,
                        betNumbers: bet.betValue,
                        betType: bet.betType,
                        betAmount: bet.betAmount,
                        playerBalance: getPlayer ? getPlayer.chips : 0,
                        remainingBets: remainingBets,
                        totalBetAmount: totalBetAmt
                    });
            });

            await PlayerRoomServices.updateRoomDetails({ _id: roomId }, { $inc: { totalBets: -totalRefundedAmount } });

            // Fire and Forget Admin Refunds securely queued!
            successfullyDeletedBets.forEach(bet => {
                QueueManager.addTransactionToQueue({
                    from: global.adminData._id,
                    to: playerId,
                    chips: bet.betAmount,
                    fromRole: "admin",
                    action: "deduct",
                    toRole: "self"
                });
            });

            return { status: 'success', message: 'Bet forms updated instantly', result: null, statusCode: 200 };

        } catch (error) {
            console.log("Error in UndoBet:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to cancel bet',
                statusCode: 400
            };
        }
    },

    PreviousPlaceBet: async function (socket, data) {
        try {
            const { roomId, gameId, playerId } = data;

            const validation = validateRequiredFields(data, ["roomId", "gameId", "playerId"]);
            if (!validation.isValid) {
                return {
                    status: 'fail',
                    message: validation.error,
                    statusCode: 400
                };
            }

            // Parallel queries for game details and player verification
            const [gameDetails, playerLastPlayRoomDetails, currentRoomDetails] = await Promise.all([
                PlayerRoomServices.getGameDetails({ _id: gameId }),
                PlayerRoomServices.getRoomDetails({
                    gameId,
                    players: playerId,
                    isDeleted: false,
                    status: "finished"
                }),
                PlayerRoomServices.getRoomDetails({
                    _id: roomId,
                    gameId,
                    isDeleted: false,
                    status: { $in: ["waiting", "running"] }
                })

            ]);

            if (!gameDetails) {
                return {
                    status: 'fail',
                    message: 'Game not found',
                    statusCode: 404
                };
            }

            if (!currentRoomDetails) {
                return {
                    status: 'fail',
                    message: 'Room not found',
                    statusCode: 404
                };
            }

            if (gameDetails.gameType === "private" || gameDetails.gameType === "multiplayer") {
                console.log("🚀 ~ gameDetails.gameType:********", gameTimer[roomId]);
                if (!gameTimer[roomId]) {
                    return {
                        status: 'fail',
                        message: 'Game Timer is finished',
                        statusCode: 400
                    };
                }
            } else {
                if (currentRoomDetails.status == "running" || currentRoomDetails.status == "finished") {
                    return {
                        status: 'fail',
                        message: 'Game is Already started or Finished',
                        statusCode: 400
                    };
                }
            }

            const getPlayer = gameDetails.players.find(player => player.id.toString() === playerId);
            if (!getPlayer) {
                return {
                    status: 'fail',
                    message: 'Player not found',
                    statusCode: 404
                };
            }

            if (!playerLastPlayRoomDetails) {
                return {
                    status: 'fail',
                    message: 'Player last bet not found',
                    statusCode: 404
                };
            }

            // Get bet details in parallel
            const [lastBetsDetails, currentRoomPlacedBets] = await Promise.all([
                PlayerRoomServices.getBetsDetails({
                    roomId: playerLastPlayRoomDetails._id,
                    playerId: playerId,
                    isDeleted: false
                }),
                PlayerRoomServices.getBetsDetails({
                    roomId: roomId,
                    playerId: playerId
                })
            ]);

            if (!lastBetsDetails || lastBetsDetails.length === 0) {
                return {
                    status: 'fail',
                    message: 'Last bets not found',
                    statusCode: 404
                };
            }

            // Cancel all current bets if any exist - sequentially to avoid atomic race condition
            if (currentRoomPlacedBets.length > 0) {
                for (const bet of currentRoomPlacedBets) {
                    await this.UndoBet(socket, {
                        roomId,
                        gameId,
                        playerId: playerId
                    });
                }
            }

            // Place all previous bets sequentially - parallel causes $elemMatch chip check failures
            for (const bet of lastBetsDetails) {
                await this.PlaceBet(socket, {
                    roomId,
                    gameId,
                    playerId: playerId,
                    chipValue: bet.betAmount,
                    betTypeNumbers: [{
                        betType: bet.betType,
                        numbers: bet.betValue
                    }]
                });
            }

            return {
                status: 'success',
                message: 'Previous bets placed successfully',
                statusCode: 200
            };
        } catch (error) {
            console.log("Error in PreviousBetCancel:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to cancel bet',
                statusCode: 400
            };
        }
    },

    SpinWheel: async function (socket, data) {
        try {
            const { roomId } = data;
            if (!roomId) {
                return {
                    status: 'fail',
                    message: 'Room ID is required',
                    statusCode: 400
                };
            }

            const roomDetails = await PlayerRoomServices.getRoomDetails({ _id: roomId });
            if (!roomDetails) {
                return {
                    status: 'fail',
                    message: 'Room not found',
                    statusCode: 404
                };
            }

            if (roomDetails.gameType !== "singleplayer") {
                return {
                    status: 'fail',
                    message: 'This game is not a single player game',
                    statusCode: 400
                };
            }

            // Game Start
            const response = this.StartGame({ roomId });
            console.log("🚀 ~ response:********", response);

            return {
                status: 'success',
                result: {
                    roomId,
                    timestamp: new Date()
                },
                message: 'Spinning the wheel...'
            };

        } catch (error) {
            console.error("Error in SpinWheel:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to spin wheel',
                statusCode: 400
            };
        }
    },

    StartGame: async function (data) {
        try {
            console.log("🚀 ~ StartGame:********", data);
            const { roomId } = data;
            if (!roomId) {
                return {
                    status: 'fail',
                    message: 'Room ID is required',
                    statusCode: 400
                };
            }

            const roomDetails = await PlayerRoomServices.getRoomDetails({ _id: roomId });
            if (!roomDetails) {
                return {
                    status: 'fail',
                    message: 'Room not found',
                    statusCode: 404
                };
            }

            // Update room status to started
            await PlayerRoomServices.updateRoomDetails({ _id: roomId }, { $set: { status: "running" } });

            // Game Start   
            if (roomDetails.gameType === "singleplayer") {
                this.FinishGame({ roomId });
            } else {
                // Game timer with proper cleanup

                let seconds = GAME_TIMER_SECONDS;
                clearInterval(gameTimer[roomId]);
                gameTimer[roomId] = setInterval(async () => {
                    console.log("🚀 ~ RoomTimer", roomDetails.gameId, seconds);

                    gameTimer[roomId + '_gameTimer'] = seconds;
                    Sys.Io.of(Sys.Config.Namespace.Roulette)
                        .to(roomDetails.gameId)
                        .emit("OnRouletteGameTimer", {
                            roomId,
                            timeLeft: seconds,
                            maxTime: GAME_TIMER_SECONDS
                        });

                    seconds--;
                    if (seconds < 0) {
                        clearInterval(gameTimer[roomId]);
                        delete gameTimer[roomId];

                        // Use arrow function to maintain context
                        setTimeout(() => this.FinishGame({ roomId }), 2000);
                    }
                }, 1000);
            }

            return {
                status: 'success',
                result: null,
                message: 'Game started successfully'
            };

        } catch (error) {
            console.error("Error in startGame:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to start game',
                statusCode: 400
            };
        }
    },

    FinishGame: async function (data) {
        try {
            console.log("🚀 ~ FinishGame:********", data);
            const { roomId } = data;
            if (!roomId) {
                return {
                    status: 'fail',
                    message: 'Room ID is required',
                    statusCode: 400
                };
            }

            // Cleanup bet queue for this room
            QueueManager.cleanupQueues(roomId);

            // Get room details
            const roomDetails = await PlayerRoomServices.getRoomDetails({ _id: roomId });
            if (!roomDetails) {
                return {
                    status: 'fail',
                    message: 'Room not found',
                    statusCode: 404
                };
            }

            // Spin the wheel
            const winningNumber = BetServices.spinWheel(roomId, roomDetails.gameId);
            console.log(`🚀🚀🚀 ~ winningNumber: ${winningNumber} ~ 🚀🚀🚀`);
            await PlayerRoomServices.updateRoomDetails({ _id: roomId }, { $set: { winNumber: winningNumber } });

            // Process game results asynchronously
            this.processGameResults(roomId, winningNumber, roomDetails);

            return {
                status: 'success',
                result: null,
                message: 'Game finished successfully'
            };

        } catch (error) {
            console.error("Error in finishGame:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to finish game',
                statusCode: 400
            };
        }
    },

    gameHistoryBroadcast: async function (gameId, socket = "", winningNumber) {
        try {
            console.log("🚀 ~ gameHistoryBroadcast:********", gameId);
            console.log("🚀 ~ gameHistoryBroadcast:********", winningNumber);
            let query = {
                gameId: gameId,
                isDeleted: false,
                status: "finished"
            }

            let getLast20RoomDetails = await PlayerRoomServices.getRoomsDetails(query, (winningNumber >= 0 ? 19 : 20));

            const winNumber = [];
            const hot = {
                black: [],
                red: []
            };

            const count = {
                black: 0,
                red: 0,
                green: 0,
                odd: 0,
                even: 0,
                big: 0,
                small: 0
            };
            const redSet = new Set(BetServices.redNumbers);

            for (let i = getLast20RoomDetails.length - 1; i >= 0; i--) {

                const num = getLast20RoomDetails[i].winNumber;
                winNumber.push(num);

                if (num === 0) {
                    count.green++;
                    continue;
                }

                // odd even
                num % 2 ? count.odd++ : count.even++;

                // red black
                if (redSet.has(num)) {
                    count.red++;
                    hot.red.push(num);
                }
                else {
                    count.black++;
                    hot.black.push(num);
                }

                // big small
                num > 18 ? count.big++ : count.small++;
            }

            if (winningNumber >= 0) {
                winNumber.push(winningNumber);

                if (winningNumber === 0) {
                    count.green++;
                } else {

                    // odd even
                    winningNumber % 2 ? count.odd++ : count.even++;

                    // red black
                    if (redSet.has(winningNumber)) {
                        count.red++;
                        hot.red.push(winningNumber);
                    }
                    else {
                        count.black++;
                        hot.black.push(winningNumber);
                    }

                    // big small
                    winningNumber > 18 ? count.big++ : count.small++;
                }
            }

            if (hot.red.length > hot.black.length) {
                let length = hot.red.length - hot.black.length;
                for (let i = 0; i < length; i++) {
                    hot.black.unshift(-1);
                }

            } else {
                let length = hot.black.length - hot.red.length;
                for (let i = 0; i < length; i++) {
                    hot.red.unshift(-1);
                }

            }

            const total = winNumber.length;
            const result = {
                statistics: winNumber,
                hot: hot,
                all: {
                    black: winNumber.length > 0 ? Math.floor(count.black * 100 / total) : 0,
                    red: winNumber.length > 0 ? Math.floor(count.red * 100 / total) : 0,
                    green: winNumber.length > 0 ? Math.floor(count.green * 100 / total) : 0,
                    odd: winNumber.length > 0 ? Math.floor(count.odd * 100 / total) : 0,
                    even: winNumber.length > 0 ? Math.floor(count.even * 100 / total) : 0,
                    big: winNumber.length > 0 ? Math.floor(count.big * 100 / total) : 0,
                    small: winNumber.length > 0 ? Math.floor(count.small * 100 / total) : 0
                }
            };

            console.log("Roulette Game result", result);

            // BroadCast game result
            if (socket) {
                Sys.Io.of(Sys.Config.Namespace.Roulette).to(socket).emit('OnRouletteGameHistory', result);

            } else {
                Sys.Io.of(Sys.Config.Namespace.Roulette).to(gameId).emit('OnRouletteGameHistory', result);
            }

            return true

        } catch (error) {
            console.log("Error in gameHistoryBroadcast:", error);
            return false
        }

    },

    // Helper method to process game results
    processGameResults: async function (roomId, winningNumber, roomDetails) {
        try {
            // Wait for 11 seconds before processing bets

            await this.delay(11000);
            this.gameHistoryBroadcast(roomDetails.gameId, "", winningNumber);


            // Get all bet data
            const betData = await PlayerRoomServices.getBetsDetails({ roomId, isDeleted: false });
            let winOrLose = await BetServices.winnerDeclare(betData, winningNumber, roomId, roomDetails.gameId);
            console.log("🚀 ~ winOrLose:********", winOrLose);

            // Calculate game finish time based on number of bets
            let gameFinishSecond = 9;
            const timerKey = roomId + "_waitForNewGameTimer";
            const intervalKey = roomId + "_intervalReference"; // Separate key for the interval

            // 1. Store the initial count
            gameTimer[timerKey] = gameFinishSecond;

            // 2. Start the interval and store the ID separately
            gameTimer[intervalKey] = setInterval(async () => {
                gameFinishSecond--;

                // Update the countdown value
                gameTimer[timerKey] = gameFinishSecond;

                if (gameFinishSecond <= 0) {
                    // 3. Clear using the reference, not the countdown number
                    clearInterval(gameTimer[intervalKey]);
                    delete gameTimer[intervalKey]; // Clean up
                }
            }, 1000);


            const gameFinishTime = 6000; //Math.max((winOrLose.winBetsDetails?.length ?? 1) * 2000, 1000);

            // Wait for game finish time
            console.log("🚀 ~ game finish time:********", gameFinishTime);
            await this.delay(gameFinishTime);

            // Emit game finished event
            console.log("🚀 ~ game finished event:********", roomId)
            Sys.Io.of(Sys.Config.Namespace.Roulette)
                .to(roomDetails.gameId)
                .emit("OnRouletteGameFinished", {
                    gameId: roomDetails.gameId,
                    roomId,
                    timestamp: new Date()
                });

            await this.delay(3000);

            // Update room status
            await PlayerRoomServices.updateRoomDetails({ _id: roomId }, {
                $set: {
                    totalWins: winOrLose.totalWinAmount,
                    status: "finished"
                }
            });

            delete gameTimer[roomId + "_processGameResults"];
            delete gameTimer[roomId + "_gameTimer"];
            delete gameTimer[roomId + "_waitForNewGameTimer"]

            // Check for new game creation after 3 seconds
            await this.checkAndCreateNewGame(roomDetails.gameId);

        } catch (error) {
            console.log("Error in processGameResults:", error);
            // Emit error event to clients
            Sys.Io.of(Sys.Config.Namespace.Roulette)
                .to(roomId)
                .emit("OnRouletteGameError", {
                    roomId,
                    error: "Game processing failed",
                    timestamp: new Date()
                });
        }
    },

    // Helper method to check and create new game
    checkAndCreateNewGame: async function (gameId) {
        try {
            console.log("🚀 ~ checkAndCreateNewGame:********", gameId);
            const gameDetails = await PlayerRoomServices.getGameDetails({ _id: gameId });
            if (!gameDetails) {
                console.error("Game details not found for new game creation");
                return;
            }

            const activePlayers = gameDetails.players.filter(player => player.status !== "left");
            console.log("🚀 ~ activePlayers:********", activePlayers);
            console.log("🚀 ~ viewPlayers:********", gameDetails.viewPlayers);
            if (activePlayers.length > 0 || gameDetails.viewPlayers.length > 0) {
                const newGameData = {
                    gameId,
                    gameType: gameDetails.gameType,
                    status: "waiting",
                    players: [],
                    minBuyIn: gameDetails.minBuyIn,
                    maxBuyIn: gameDetails.maxBuyIn,
                    minBetAmount: gameDetails.minBetAmount,
                    maxBetAmount: gameDetails.maxBetAmount,
                    buyIn: gameDetails.buyIn,
                    betAmount: gameDetails.betAmount,
                };
                const responseNewGame = await this.NewGameCreate(newGameData);
                console.log("🚀 ~ responseNewGame:********", responseNewGame);
            }
        } catch (error) {
            console.error("Error in checkAndCreateNewGame:", error);
        }
    },

    // Utility method for delays
    delay: function (ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },

    NewGameCreate: async function (data) {
        try {
            const { gameId, gameType } = data;

            const validation = validateRequiredFields(data, ["gameId", "gameType"]);
            if (!validation.isValid) {
                return {
                    status: 'fail',
                    message: validation.error,
                    statusCode: 400
                };
            }

            const gameDetails = await PlayerRoomServices.getGameDetails({ _id: gameId });
            if (!gameDetails) {
                return {
                    status: 'fail',
                    message: 'Room not found',
                    statusCode: 404
                };
            }

            const activePlayers = gameDetails.players.filter(player => player.status !== "left");
            if (activePlayers.length === 0 && gameDetails.viewPlayers.length === 0) {
                console.log("No Active Players Found");
                return {
                    status: 'fail',
                    message: 'No active players found',
                    statusCode: 400
                };
            }

            // Create a new game
            const roomDetails = await PlayerRoomServices.createRoom({
                gameId,
                gameType: gameDetails.gameType,
                status: "waiting",
                players: [],
                buyInAmount: gameDetails.buyInAmount,
                betAmount: gameDetails.betAmount,
                adminCommission: gameDetails.adminCommission,
                buyIn: gameDetails.buyIn,
                minBuyIn: gameDetails.minBuyIn,
                maxBuyIn: gameDetails.maxBuyIn,
                minBetAmount: gameDetails.minBetAmount,
                maxBetAmount: gameDetails.maxBetAmount,
                players: gameDetails.players
            });

            console.log("🚀 ~ new game created:********", roomDetails._id);
            Sys.Io.of(Sys.Config.Namespace.Roulette)
                .to(gameDetails._id)
                .emit("OnRouletteNewGame", {
                    roomId: roomDetails._id,
                    gameId: gameDetails._id,
                    timestamp: new Date(),
                    players: gameDetails.players
                });

            // Start Game
            if (gameDetails.gameType !== "singleplayer") {
                await this.StartGame({ roomId: roomDetails._id });
            }

            return {
                status: 'success',
                result: {
                    roomId: roomDetails._id,
                },
                message: 'Game started successfully'
            };
        } catch (error) {
            console.error("Error in newGameStart:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to start game',
                statusCode: 400
            };
        }
    },

    Rebuy: async function (socket, data) {
        try {
            const { gameId, playerId, buyInAmount } = data;

            // const validation = validateRequiredFields(data, ["gameId", "playerId", "buyInAmount"]);
            // if (!validation.isValid) {
            //     return {
            //         status: 'fail',
            //         message: validation.error,
            //         statusCode: 400
            //     };
            // }

            // Parallel database queries for better performance
            const [player, gameDetails] = await Promise.all([
                PlayerRoomServices.getPlayerDetails({ _id: dataType.stringToMongoId(playerId) }),
                PlayerRoomServices.getGameDetails({ _id: gameId })
            ]);

            if (!player) {
                console.log("Player not found from db");
                return {
                    status: 'fail',
                    message: 'Player not found',
                    statusCode: 404
                };
            }

            if (!gameDetails) {
                return {
                    status: 'fail',
                    message: 'Game is not found',
                    statusCode: 404
                };
            }

            if (player.chips < buyInAmount) {
                return {
                    status: 'fail',
                    message: 'Player has low chips',
                    statusCode: 400
                };
            }


            if (buyInAmount < gameDetails.minBuyIn || buyInAmount > gameDetails.maxBuyIn) {
                return {
                    status: 'fail',
                    message: 'Invalid buy in amount',
                    statusCode: 400
                };
            }

            const getPlayer = gameDetails.players.find(p => p.id.toString() === player._id.toString());
            if (!getPlayer) {
                console.log("Player not found from game");
                return {
                    status: 'fail',
                    message: 'Player not found',
                    statusCode: 404
                };
            }

            const afterChips = parseFloat(parseFloat(getPlayer.chips) + parseFloat(buyInAmount));

            if (afterChips > gameDetails.maxBuyIn) {
                return {
                    status: 'fail',
                    message: 'Player can not add more chips',
                    statusCode: 400
                };
            }


            let deductChipsRes = await Sys.Helper.Poker.Transaction({
                from: playerId,
                chips: buyInAmount,
                fromRole: "player",
                action: "deduct",
                toRole: "table",
            })

            if (deductChipsRes.status === "fail") {
                return {
                    status: 'fail',
                    message: deductChipsRes.message,
                    statusCode: 400
                };
            }

            getPlayer.chips += buyInAmount;
            await PlayerRoomServices.updateGameDetails({ _id: gameId, "players.id": playerId }, { $set: { "players.$.chips": afterChips } });
            await updateTableData(gameId);
            return {
                status: 'success',
                result: {
                    playerChips: afterChips,
                    playerId: playerId
                },
                message: 'Rebuy successful',
                statusCode: 200
            };
        } catch (error) {
            console.error("Error in Rebuy:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to rebuy',
                statusCode: 400
            };
        }
    },

    // Create Private Room
    CreatePrivateGame: async function (socket, data) {
        try {
            const { playerId, minBuyIn, maxBuyIn, minBetAmount, maxBetAmount } = data;

            const validation = validateRequiredFields(data, ["playerId", "minBuyIn", "maxBuyIn", "minBetAmount", "maxBetAmount"]);
            if (!validation.isValid) {
                return {
                    status: 'fail',
                    message: validation.error,
                    statusCode: 400
                };
            }

            const playerDetails = await PlayerRoomServices.getPlayerDetails({ _id: playerId });
            if (!playerDetails) {
                return {
                    status: 'fail',
                    message: 'Player not found',
                    statusCode: 404
                };
            }

            const gameDetails = await PlayerRoomServices.createGame({
                gameType: 'private',
                gameName: 'Private Game',
                minBuyIn: minBuyIn,
                maxBuyIn: maxBuyIn,
                minBetAmount: minBetAmount,
                maxBetAmount: maxBetAmount,
                buyIn: `${numberToString(minBuyIn)}/${numberToString(maxBuyIn)}`,
                betAmount: `${numberToString(minBetAmount)}/${numberToString(maxBetAmount)}`,
                players: [],
                passcode: await Sys.Helper.Poker.randomNumber(6),
                createdBy: playerId
            });

            return {
                status: 'success',
                result: {
                    _id: gameDetails._id,
                    passcode: gameDetails.passcode,
                    buyIn: gameDetails.buyIn,
                    betAmount: gameDetails.betAmount,
                    gameType: gameDetails.gameType,
                    minBuyIn: gameDetails.minBuyIn,
                    maxBuyIn: gameDetails.maxBuyIn,
                    minBetAmount: gameDetails.minBetAmount,
                    maxBetAmount: gameDetails.maxBetAmount,
                },
                message: 'Private room created successfully',
                statusCode: 200
            };

        } catch (error) {
            console.error("Error in CreatePrivateRoom:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to create private room',
                statusCode: 400
            };
        }
    },

    VerifyPasscode: async function (socket, data) {
        try {
            const { passcode } = data;
            const validation = validateRequiredFields(data, ["passcode"]);
            if (!validation.isValid) {
                return {
                    status: 'fail',
                    message: validation.error,
                    statusCode: 400
                };
            }

            const gameDetails = await PlayerRoomServices.getGameDetails({ passcode: passcode });
            if (!gameDetails) {
                return {
                    status: 'fail',
                    message: 'Invalid passcode',
                    statusCode: 400
                };
            }

            return {
                status: 'success',
                result: {
                    _id: gameDetails._id,
                    buyIn: gameDetails.buyIn,
                    betAmount: gameDetails.betAmount,
                    gameType: gameDetails.gameType,
                    minBuyIn: gameDetails.minBuyIn,
                    maxBuyIn: gameDetails.maxBuyIn,
                    minBetAmount: gameDetails.minBetAmount,
                    maxBetAmount: gameDetails.maxBetAmount,
                },
                message: 'Passcode is valid',
                statusCode: 200
            };
        } catch (error) {
            console.error("Error in verifyPasscode:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to verify passcode',
                statusCode: 400
            };
        }
    },

    // Player Left with out leave game
    PlayerLeft: async function (socket) {
        try {
            const socketId = socket.id;

            const gameDetails = await PlayerRoomServices.getGameDetails({
                $or: [
                    { players: { $elemMatch: { socketId: socketId } } },
                    { viewPlayers: { $elemMatch: { socketId: socketId } } }
                ]
            });
            console.log("🚀 ~ gameDetails:********", gameDetails);
            if (!gameDetails) {
                return {
                    status: 'fail',
                    message: 'Game not found',
                    statusCode: 404
                };
            }

            socket.leave(gameDetails._id.toString());

            let playerId
            gameDetails.players = gameDetails.players.map((player) => {
                if (player.socketId === socketId) {
                    player.status = "idel";
                    player.idelTime = new Date()
                    playerId = player.id
                    return player
                }
                return player
            });

            if (!playerId) {
                gameDetails.viewPlayers = gameDetails.viewPlayers.map((player) => {
                    if (player.socketId === socketId) {
                        player.status = "idel"
                        player.idelTime = new Date()
                        playerId = player.id
                        return player
                    }
                    return player
                });

                if (playerId) {
                    await PlayerRoomServices.updateGameDetails({ _id: gameDetails._id }, { $set: { viewPlayers: gameDetails.viewPlayers } });
                }
            } else {

                // let getPlayingRoom = await PlayerRoomServices.getRoomDetails({ gameId: gameDetails._id, status: { $in: ["waiting", "running"] } })
                // if(getPlayingRoom){
                //     // let getPlayerBet = await PlayerRoomServices.getBetsDetails({ roomId: getPlayingRoom._id, playerId: playerId, status: "placed" })
                //     // if(getPlayerBet.length > 0){
                //     //     let amount = 0
                //     //     let playerBalance = 0

                //     //     gameDetails.players.map((player)=>{
                //     //         if (player.id === playerId) {
                //     //             playerBalance = player.chips
                //     //             return player
                //     //         }
                //     //         return player
                //     //     })

                //     //     let betIds = getPlayerBet.map((bet) =>{

                //     //         Sys.Io.of(Sys.Config.Namespace.Roulette)
                //     //             .to(gameId)
                //     //             .emit("OnRouletteUndoBet", {
                //     //                 roomId: getPlayingRoom._id,
                //     //                 gameId: gameDetails._id,
                //     //                 betId: bet._id,
                //     //                 playerId: playerId,
                //     //                 betNumbers: bet.betValue,
                //     //                 betType: bet.betType,
                //     //                 betAmount: bet.betAmount,
                //     //                 playerBalance: playerBalance + amount,
                //     //                 remainingBets: 0
                //     //             });
                //     //         amount += bet.betAmount
                //     //         return bet._id
                //     //     })

                //     //     gameDetails.players = gameDetails.players.map((player)=>{
                //     //         if (player.id === playerId) {
                //     //             player.chips += amount,
                //     //             player.betRevert  = true

                //     //             return player
                //     //         }
                //     //         return player
                //     //     })

                //     //     PlayerRoomServices.updateBetDetails({ _id: { $in: betIds } }, { $set: { status: "cancelled" } })
                //     // }
                // }

                await PlayerRoomServices.updateGameDetails({ _id: gameDetails._id }, { $set: { players: gameDetails.players } });
            }




            // let playerDetails = gameDetails.players.find(p => p.socketId === socketId);
            // console.log("playerDetails", playerDetails);
            // let isViewOnly = false;
            // if (!playerDetails) {
            //     playerDetails = gameDetails.viewPlayers.find(p => p.socketId === socketId);
            //     if (!playerDetails) {
            //         return {
            //             status: 'fail',
            //             message: 'Player not found',
            //             statusCode: 404
            //         };
            //     } else {
            //         isViewOnly = true;
            //     }
            // }

            // let player = await PlayerRoomServices.getPlayerDetails({ _id: playerDetails.id })

            // // let playerBalance = await updatePlayerBalance(player, gameDetails, socket, isViewOnly);

            // await updateTableData(gameDetails._id);
            // await updateRoomBroadcast(gameDetails._id);
            return {
                status: 'success',
                result: null,
                message: 'Player left successfully',
                statusCode: 200
            };
        } catch (error) {
            console.error("Error in PlayerLeft:", error);
        }
    },

    ReconnectGame: async function (socket, data) {
        try {
            const { gameId, playerId } = data;

            socket.leave(gameId);

            const validation = validateRequiredFields(data, ["gameId", "playerId"]);
            if (!validation.isValid) {
                return {
                    status: 'fail',
                    message: validation.error,
                    statusCode: 400
                };
            }

            const gameDetails = await PlayerRoomServices.getGameDetails({ _id: gameId });
            if (!gameDetails) {
                return {
                    status: 'fail',
                    message: 'Game not found',
                    statusCode: 404
                };
            }

            const playerDetails = await PlayerRoomServices.getPlayerDetails({ _id: playerId });
            if (!playerDetails) {
                return {
                    status: 'fail',
                    message: 'Player not found',
                    statusCode: 404
                };
            }

            socket.join(gameId);
            let getPlayer = gameDetails.players.find(p => p.id.toString() === playerId.toString());

            console.log("getPlayer", getPlayer);
            if (!getPlayer) {

                // if (gameDetails.players.length >= 5) {
                //     return {
                //         status: 'fail',
                //         message: 'Table is full',
                //         statusCode: 400
                //     };
                // }
                // gameDetails.players.push({
                //     id: playerId,
                //     status: "playing",
                //     username: playerDetails.username,
                //     email: playerDetails.email,
                //     chips: Math.min(playerDetails.chips, gameDetails.minBuyIn),
                //     profilePicUrl: playerDetails.profilePicUrl ?? null,
                //     profilePic: playerDetails.profilePic ?? 0,
                //     seatIndex: 0,
                //     isAdd: false,
                //     socketId: socket.id
                // });
                // await updateTableData(gameId);
                socket.leave(gameId);

                return {
                    status: 'fail',
                    message: 'Please Check your internet connection',
                    statusCode: 404
                };
            } else {
                // Update socket ID for existing player (reconnection)
                getPlayer.socketId = socket.id;
                getPlayer.status = "playing";
                getPlayer.idelTime = null
            }
            // Single database update for both cases
            await PlayerRoomServices.updateGameDetails({ _id: gameId }, { $set: { players: gameDetails.players } });

            // Prepare room data
            const result = {
                gameId: gameDetails._id,
                gameType: gameDetails.gameType,
                status: gameDetails.status,
                maxPlayers: gameDetails.gameType === "singleplayer" ? 1 : 5,
                buyIn: gameDetails.buyIn,
                buyInAmount: gameDetails.buyInAmount,
                adminCommission: gameDetails.adminCommission,
                createdAt: gameDetails.createdAt,
                updatedAt: gameDetails.updatedAt,
                minBetAmount: gameDetails.minBetAmount,
                maxBetAmount: gameDetails.maxBetAmount,
                minBuyIn: gameDetails.minBuyIn,
                maxBuyIn: gameDetails.maxBuyIn,
                players: gameDetails.players,
            };

            // Room Data Get - optimized with single assignment
            const roomData = await PlayerRoomServices.getRoomDetails({
                gameId: gameId,
                isDeleted: false,
                status: { $in: ["waiting", "running"] }
            });

            let roomId;
            if (roomData) {
                roomId = roomData._id;
            } else {
                const newGameCreateRes = await this.NewGameCreate({
                    gameId,
                    gameType: gameDetails.gameType,
                });
                console.log("🚀 ~ newGameCreateRes:********", newGameCreateRes);
                roomId = newGameCreateRes.result.roomId;
            }


            // Last 5 room details - optimized with single chain
            const getLast5RoomDetails = (await PlayerRoomServices.getRoomsDetails({
                gameId,
                isDeleted: false,
                roomType: "public",
                status: "finished"
            })).map(room => ({
                number: room.winNumber,
                color: BetServices.europeanRoulette[room.winNumber]
            })).reverse();

            // Bet amount details

            const betAmountDetails = BET_MULTIPLIERS.map(multiplier => gameDetails.minBetAmount * multiplier);

            // Room Bet Details with optimization
            const roomBetDetailsRaw = await PlayerRoomServices.getBetsDetails({ roomId: roomId, isDeleted: false });
            console.log("🚀 ~ roomBetDetailsRaw:********", roomBetDetailsRaw);

            // Create a map for quick player lookup
            const playersMap = new Map(gameDetails.players.map(p => [p.id.toString(), p]));

            // Pre-calculate bet totals by bet type to avoid repetitive filtering
            const betTypeTotals = new Map();
            roomBetDetailsRaw.forEach(bet => {
                const betKey = JSON.stringify(bet.betValue);
                betTypeTotals.set(betKey, (betTypeTotals.get(betKey) || 0) + bet.betAmount);
            });

            let roomBetDetails = roomBetDetailsRaw.map(bet => {
                const betKey = JSON.stringify(bet.betValue);
                const player = playersMap.get(bet.playerId.toString());
                let totalBetAmount = roomBetDetailsRaw
                    .filter(bets => JSON.stringify(player.id) === JSON.stringify(bets.playerId))
                    .reduce((sum, bets) => sum + bets.betAmount, 0);

                console.log("🚀 ~ player:********", player);
                return {
                    roomId: bet.roomId,
                    gameId,
                    betId: bet._id,
                    playerId: bet.playerId,
                    betValue: bet.betValue,
                    betAmount: bet.betAmount,
                    betType: bet.betType,
                    placedAt: bet.createdAt,
                    // totalBetAmount: betTypeTotals.get(betKey),
                    totalBetAmountInNumber: betTypeTotals.get(betKey),
                    totalBetAmount: totalBetAmount,
                    playerBalance: player?.chips || 0
                };
            });

            if (gameDetails.gameType === "private") {
                result.passcode = gameDetails.passcode;
            }

            let remainingSpinTimer = gameTimer[roomId + "_processGameResults"];
            let remainingGameTimer = gameTimer[roomId + "_gameTimer"];
            let remainingGameResults = gameTimer[roomId + "_waitForNewGameTimer"]

            console.log("roomBetDetails", roomBetDetails)
            console.log("Reconnect remainingSpinTimer", remainingSpinTimer);
            console.log("Reconnect remainingGameTimer", remainingGameTimer);
            console.log("Reconnect remainingGameResults", remainingGameResults);

            if (remainingSpinTimer != undefined && remainingSpinTimer == 0) {
                console.log("Reconnect remainingSpinTimer", remainingSpinTimer)
                roomBetDetails = []
            }

            let subscribeData = {
                gameId: gameDetails._id,
                roomId: roomId,
                gameData: result,
                playerData: gameDetails.players,
                betAmountDetails: betAmountDetails,
                last5RoomDetails: getLast5RoomDetails,
                betDetails: roomBetDetails,
                roomTimer: remainingSpinTimer ? remainingSpinTimer : 0,
                remainingSpinTimer: remainingSpinTimer ? remainingSpinTimer : 0,
                remainingGameTimer: remainingGameTimer ? remainingGameTimer : 0,
                winningNumber: remainingSpinTimer ? roomData?.winNumber : 0,
                message: "Successfully subscribed to roulette room"
            }

            if (remainingGameResults != undefined && remainingGameResults > 0) {
                getLast5RoomDetails.shift();
                getLast5RoomDetails.push({
                    number: roomData?.winNumber,
                    color: BetServices.europeanRoulette[roomData?.winNumber]
                });
                subscribeData.last5RoomDetails = getLast5RoomDetails;
            }

            await Sys.Io.of(Sys.Config.Namespace.Roulette).to([socket.id]).emit("OnRouletteRoomSubscribe", subscribeData);

            await updateRoomBroadcast(gameId);

            if (remainingGameResults != undefined && remainingGameResults > 0) {
                await this.gameHistoryBroadcast(gameId, [socket.id], roomData?.winNumber);
            } else {
                await this.gameHistoryBroadcast(gameId, [socket.id], -1);
            }

            return {
                status: 'success',
                result: {
                    gameId: gameDetails._id,
                    roomId: roomId
                },
                message: 'Game reconnected successfully',
                statusCode: 200
            };
        } catch (error) {
            console.error("Error in ReconnectGame:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to reconnect game',
                statusCode: 400
            };
        }
    },

    resetGameDetails: async function () {
        try {

            const query = {
                status: { $in: ["waiting", "running"] }
            };

            const getRoomDetails = await PlayerRoomServices.getRoomsData(query);
            console.log("🚀 ~ getRoomDetails:********", getRoomDetails);

            const playerBalanceUpdate = {};

            if (getRoomDetails?.length > 0) {
                // Process all rooms in parallel for better performance
                await Promise.all(getRoomDetails.map(async (room) => {
                    const betData = await PlayerRoomServices.getBetsDetails({
                        roomId: room._id,
                        isDeleted: false
                    });
                    console.log("🚀 ~ betData:********", betData);

                    if (betData?.length > 0) {
                        // Process bets and update balances
                        betData.forEach(bet => {
                            playerBalanceUpdate[bet.playerId] =
                                (playerBalanceUpdate[bet.playerId] || 0) + bet.betAmount;
                        });

                        // Update all bets in parallel
                        await Promise.all([
                            ...betData.map(bet =>
                                PlayerRoomServices.updateBetDetails(
                                    { _id: bet._id },
                                    { $set: { isDeleted: true } }
                                )
                            ),
                            PlayerRoomServices.updateRoomDetails(
                                { _id: room._id },
                                { $set: { status: "cancelled" } }
                            )
                        ]);
                    } else {
                        // Update room status even if no bets
                        await PlayerRoomServices.updateRoomDetails(
                            { _id: room._id },
                            { $set: { status: "cancelled" } }
                        );
                    }
                }));
            }

            console.log("🚀 ~ playerBalanceUpdate:********", playerBalanceUpdate);

            // Update all player balances in parallel
            const playerUpdates = Object.entries(playerBalanceUpdate).map(([playerId, amount]) =>
                // PlayerRoomServices.updatePlayerDetails(
                //     { _id: playerId }, 
                //     { $inc: { chips: amount } }
                // )
                Sys.Helper.Poker.Transaction({
                    from: playerId,
                    chips: amount,
                    fromRole: "player",
                    action: "add",
                    toRole: "table"
                })
            );

            if (playerUpdates.length > 0) {
                await Promise.all(playerUpdates);
            }


            let getPlayingGame = await PlayerRoomServices.getGamesDetails({
                status: "active",
                "players.0": { $exists: true }
            })

            for (let i = 0; i < getPlayingGame.length; i++) {
                const element = getPlayingGame[i];

                for (let j = 0; j < element.players.length; j++) {
                    const ele = element.players[j];
                    if (ele.status == "playing" || ele.status == "idel") {
                        await Sys.Helper.Poker.Transaction({
                            from: ele.id,
                            chips: ele.chips,
                            fromRole: "player",
                            action: "add",
                            toRole: "table"
                        })
                    }
                }
            }

            await PlayerRoomServices.updateManyGameDetails(
                { status: "active" }, {
                $set: {
                    players: [],
                    viewPlayer: []
                }
            })


        } catch (error) {
            console.error("Error in resetGameDetails:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to reset game details',
                statusCode: 400
            };
        }
    },

    RepeatBet: async function (socket, data) {
        try {

            let { roomId, gameId, playerId, number, chipValue } = data;

            const validation = validateRequiredFields(data, ["roomId", "gameId", "playerId", "number", "chipValue"]);
            if (!validation.isValid) {
                return {
                    status: 'fail',
                    message: validation.error,
                    statusCode: 400
                };
            }

            number = number.filter((val) => val > 0);

            if (!number.length) {
                return {
                    status: 'fail',
                    message: 'Number is required',
                    statusCode: 400
                };
            }

            if (chipValue <= 0) {
                return {
                    status: 'fail',
                    message: 'Chips value should be greater than 0',
                    statusCode: 400
                };
            }

            const roomDetails = await PlayerRoomServices.getRoomDetails({ _id: roomId });
            if (!roomDetails) {
                return {
                    status: 'fail',
                    message: 'Room not found',
                    statusCode: 404
                };
            }

            if ((roomDetails.gameType === "private" || roomDetails.gameType === "multiplayer") && !global.gameTimer[roomId]) {
                return { status: 'fail', message: 'Game Timer is finished', statusCode: 400 };
            }

            if (roomDetails.maxBetAmount < chipValue) {
                return {
                    status: 'fail',
                    message: 'Bet amont should be less than max bet amount',
                    statusCode: 400
                };
            }

            const uniqueNumbers = [...new Set(number)];
            console.log("🚀 ~ uniqueNumbers:********", uniqueNumbers);
            let successResponce = [];
            let failResponce = [];
            for (let i = 0; i < uniqueNumbers.length; i++) {

                let responce = await this.PlaceBet(socket, {
                    roomId,
                    gameId,
                    playerId: playerId,
                    chipValue: chipValue,
                    betTypeNumbers: [{
                        betType: "Straight",
                        numbers: [uniqueNumbers[i]]
                    }]
                })

                if (responce.status == "fail") {
                    failResponce.push(responce);
                } else {
                    successResponce.push(responce);
                }

                // if (responce.status == "fail") {
                //     return {
                //         status: 'fail',
                //         message: responce.message,
                //         statusCode: 400
                //     };
                // }
            }

            if (successResponce.length == 0) {
                if (failResponce.length > 0) {
                    return {
                        status: 'fail',
                        message: failResponce[0].message,
                        statusCode: 400
                    };
                } else {
                    return {
                        status: 'fail',
                        message: 'Failed to repeat bet',
                        statusCode: 400
                    };
                }
            }

            return {
                status: 'success',
                message: 'Bet repeated successfully',
                statusCode: 200
            }

        } catch (error) {
            console.error("Error in repeatBet:", error);
            return {
                status: 'fail',
                message: error.message || 'Failed to repeat bet',
                statusCode: 400
            };
        }
    },

    removeIdelPlayerFromRooms: async function () {
        try {

            console.log("Call removeIdelPlayerFromRooms");

            // 5 minutes se jyada ho gaya ho tab player remove ho jayega
            let time = 5 * 60 * 1000;
            const query = {
                isDeleted: false,
                // "players.status": "idel"
                $or: [
                    { "players.status": "idel" },
                    { "viewPlayers.status": "idel", }
                ]
            };

            const getRoomDetails = await PlayerRoomServices.findGamesDetails(query);

            for (let i = 0; i < getRoomDetails.length; i++) {
                const element = getRoomDetails[i];

                let removePlayerId = [];
                for (let j = 0; j < element.players.length; j++) {
                    const player = element.players[j];
                    console.log("player", player)
                    if (player.status === "idel" && player.idelTime < new Date(Date.now() - time)) {
                        // await PlayerRoomServices.updatePlayerDetails({
                        //     _id: player.id
                        // },{$inc : { chips: player.chips }});

                        let responce = await Sys.Helper.Poker.Transaction({
                            from: player.id,
                            chips: player.chips,
                            fromRole: "player",
                            action: "add",
                            toRole: "table"
                        })

                        console.log("responce", responce)

                        removePlayerId.push(player.id.toString());
                    }
                }
                getRoomDetails[i].players = getRoomDetails[i].players.filter(player => !removePlayerId.includes(player.id.toString()));

                getRoomDetails[i].viewPlayers = getRoomDetails[i].viewPlayers.filter(player => player.status !== "idel" && player.idelTime > new Date(Date.now() - time));


                await PlayerRoomServices.updateGameDetails({
                    _id: element._id
                }, {
                    players: getRoomDetails[i].players,
                    viewPlayers: getRoomDetails[i].viewPlayers
                });
            }

        } catch (error) {
            console.error("Error in removeIdelPlayerFromRooms:", error);
        }
    }
}

async function playerLeftBroadcast(playerId, seatIndex, gameId) {
    try {
        Sys.Io.of(Sys.Config.Namespace.Roulette)
            .to(gameId)
            .emit("OnPlayerLeft", {
                playerId,
                gameId,
                seatIndex,
                timestamp: new Date()
            });
    } catch (error) {
        console.error("Error in playerLeftBroadcast:", error);
    }
}

function validateRequiredFields(data, requiredFields) {
    try {
        const missingFields = requiredFields.filter(field => data[field] === undefined || data[field] === null || data[field] === '');

        if (missingFields.length > 0) {
            return {
                isValid: false,
                error: {
                    status: 'fail',
                    message: `${missingFields.join(", ")} are required`,
                    statusCode: 400
                }
            };
        }

        return { isValid: true };
    } catch (error) {
        console.error("Error in validateRequiredFields:", error);
        return {
            isValid: false,
            error: {
                status: 'fail',
                message: 'Validation error',
                statusCode: 400
            }
        };
    }
}

function numberToString(number) {
    if (number === 0) return '0';

    const units = ['', 'k', 'm', 'b', 't'];
    const unitIndex = Math.floor(Math.log10(Math.abs(number)) / 3);
    const unit = units[unitIndex] || '';
    const value = number / (1000 ** unitIndex);

    return value + unit;
}

async function updatePlayerBalance(playerData, game, socket, isViewOnly = false) {
    try {
        console.log("🚀 ~ updatePlayerBalance :********", playerData.username, playerData.chips);
        if (isViewOnly) {
            // Handle view-only player removal
            const viewPlayers = game.viewPlayers.filter(p =>
                p.id.toString() !== playerData._id.toString()
            );
            await PlayerRoomServices.updateGameDetails(
                { _id: game._id },
                { $set: { viewPlayers: viewPlayers } }
            );
            return playerData.chips;
        }

        const player = game.players.find(p =>
            p.id.toString() === playerData._id.toString()
        );

        if (!player) {
            console.warn(`Player ${playerData._id} not found in game players`);
            return playerData.chips;
        }

        let playerBalance = player.chips;

        // Handle singleplayer game bet refund
        if (game.gameType === "singleplayer") {
            const [roomDetails] = await Promise.all([
                PlayerRoomServices.getRoomDetails({
                    gameId: game._id,
                    isDeleted: false,
                    status: "waiting"
                })
            ]);

            if (roomDetails) {
                const betDetails = await PlayerRoomServices.getBetsDetails({
                    roomId: roomDetails._id,
                    isDeleted: false
                });

                if (betDetails.length > 0) {
                    const betAmount = betDetails.reduce((acc, curr) => acc + curr.betAmount, 0);
                    playerBalance += betAmount;
                }

                // Update room status to cancelled
                await PlayerRoomServices.updateRoomDetails(
                    { _id: roomDetails._id },
                    { $set: { status: "cancelled" } }
                );
            }
        }

        // Remove player from game and update balance in parallel
        const gamePlayer = game.players.filter(p =>
            p.id.toString() !== playerData._id.toString()
        );

        const viewPlayer = game.viewPlayers.filter(p =>
            p.id.toString() !== playerData._id.toString()
        );

        const updatePromises = [
            PlayerRoomServices.updateGameDetails(
                { _id: game._id },
                { $set: { players: gamePlayer, viewPlayers: viewPlayer } }
            ),
            // PlayerRoomServices.updatePlayerDetails(
            //     { _id: playerData._id }, 
            //     { $inc: { chips: playerBalance } }
            // )
            Sys.Helper.Poker.Transaction({
                from: playerData._id,
                chips: playerBalance,
                fromRole: "player",
                action: "add",
                toRole: "table"
            })
        ];

        // Add socket operations if socket is available
        if (socket) {
            updatePromises.push(
                (async () => {
                    socket.leave(game._id);
                    await playerLeftBroadcast(playerData._id, player.seatIndex, game._id);
                })()
            );
        }

        await Promise.all(updatePromises);

        return playerBalance + playerData.chips;

    } catch (error) {
        console.error("Error in updatePlayerBalance:", error);
        return playerData.chips; // Return original balance on error
    }
}

async function updateRoomBroadcast(gameId) {
    try {
        console.log("🚀 ~ updateRoomBroadcast:********", gameId);
        const gameDetails = await PlayerRoomServices.getGameDetails({ _id: gameId });
        if (!gameDetails) {
            return {
                status: 'fail',
                message: 'Game not found',
                statusCode: 404
            };
        }

        Sys.Io.of(Sys.Config.Namespace.Roulette)
            .to(gameId)
            .emit("OnRoulettePlayerList", {
                gameId,
                playerList: gameDetails.players,
                timestamp: new Date()
            });

        return {
            status: 'success',
            result: null,
            message: 'Room broadcast updated successfully',
            statusCode: 200
        };
    } catch (error) {
        console.error("Error in updateRoomBroadcast:", error);
    }
}

async function updateTableData(gameId) {
    try {
        const gameDetails = await PlayerRoomServices.getGameDetails({ _id: gameId });
        if (!gameDetails) {
            return {
                status: 'fail',
                message: 'Game not found',
                statusCode: 404
            };
        }

        Sys.Io.of(Sys.Config.Namespace.Roulette)
            .emit("OnRouletteTableData", {
                gameId,
                gameData: gameDetails,
                timestamp: new Date()
            });
    } catch (error) {
        console.error("Error in updateTableData:", error);
        return {
            status: 'fail',
            message: 'Failed to update table data',
            statusCode: 500
        };
    }
}
