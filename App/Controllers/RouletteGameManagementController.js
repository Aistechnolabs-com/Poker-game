const Sys = require('../../Boot/Sys');
const mongoose = require('mongoose');

module.exports = {

    rouletteGameManagement: async function (req, res) {
        try {
            const data = {
                App: Sys.Config.App.details,
                Agent: req.session.details,
                error: req.flash('error'),
                success: req.flash('success'),
                rouletteGameManagementActive: 'active',
                RouletteGameManagementMenu: 'active'
            };
            return res.render('roulette/roulette-game-management', data);
        } catch (err) {
            console.error("Error in roulette game management page", err);
            return res.send({ status: "fail", message: "Something went wrong" });
        }
    },

    addRouletteGame: async function (req, res) {
        try {
            const data = {
                App: Sys.Config.App.details,
                Agent: req.session.details,
                error: req.flash('error'),
                success: req.flash('success'),
                rouletteGameManagementActive: 'active',
                RouletteGameManagementMenu: 'active'
            };
            return res.render('roulette/add-roulette-game', data);
        } catch (err) {
            console.error("Error in add roulette game page", err);
            return res.send({ status: "fail", message: "Something went wrong" });
        }
    },

    editRouletteGame: async function (req, res) {
        try {
            const { gameId } = req.params;
            console.log("gameId*************", gameId);

            if (!gameId) {
                req.flash('error', 'Game ID is required');
                return res.redirect('/roulette-game-management');
            }

            const RouletteGame = mongoose.model('rouletteGame');
            const game = await RouletteGame.findById(gameId);
            console.log("game*************", game);

            if (!game) {
                req.flash('error', 'Game not found');
                return res.redirect('/roulette-game-management');
            }

            const data = {
                App: Sys.Config.App.details,
                Agent: req.session.details,
                error: req.flash('error'),
                success: req.flash('success'),
                rouletteGameManagementActive: 'active',
                gameId: gameId,
                data: game,
                RouletteGameManagementMenu: 'active'
            };
            return res.render('roulette/edit-roulette-game', data);
        } catch (err) {
            console.error("Error in edit roulette game page", err);
            req.flash('error', 'Something went wrong');
            return res.redirect('/roulette-game-management');
        }
    },

    viewRouletteGame: async function (req, res) {
        try {
            const { gameId } = req.params;

            if (!gameId) {
                req.flash('error', 'Game ID is required');
                return res.redirect('/roulette-game-management');
            }

            const RouletteGame = mongoose.model('rouletteGame');

            const game = await RouletteGame.findById(gameId);

            if (!game) {
                req.flash('error', 'Game not found');
                return res.redirect('/roulette-game-management');
            }

            const data = {
                App: Sys.Config.App.details,
                Agent: req.session.details,
                error: req.flash('error'),
                success: req.flash('success'),
                rouletteGameManagementActive: 'active',
                gameId: gameId,
                game: game,
                RouletteGameManagementMenu: 'active'
            };
            return res.render('roulette/view-roulette-game', data);
        } catch (err) {
            console.error("Error in view roulette game page", err);
            req.flash('error', 'Something went wrong');
            return res.redirect('/roulette-game-management');
        }
    },

    getRouletteGame: async function (req, res) {
        try {
            const { gameId } = req.params;

            if (!gameId) {
                return res.json({
                    status: "fail",
                    message: "Game ID is required"
                });
            }

            const RouletteGame = mongoose.model('rouletteGame');
            const game = await RouletteGame.findById(gameId);

            if (!game) {
                return res.json({
                    status: "fail",
                    message: "Game not found"
                });
            }

            return res.json({
                status: "success",
                data: {
                    _id: game._id,
                    gameName: game.gameName,
                    gameType: game.gameType,
                    betAmount: game.betAmount,
                    buyIn: game.buyIn,
                    status: game.status,
                    createdAt: game.createdAt
                }
            });

        } catch (err) {
            console.error("Error getting roulette game:", err);
            return res.json({
                status: "fail",
                message: "Something went wrong while fetching the game"
            });
        }
    },

    saveRouletteGame: async function (req, res) {
        try {
            const { gameName, gameType, minBetAmount, maxBetAmount, minBuyIn, maxBuyIn } = req.body;

            // Validation
            if (!gameName || !gameType || !minBetAmount || !maxBetAmount || !minBuyIn || !maxBuyIn ) {
                return res.json({
                    status: "fail",
                    message: "All fields are required"
                });
            }

            // Create new roulette game
            const RouletteGame = mongoose.model('rouletteGame');
            const newGame = new RouletteGame({
                gameName: gameName.trim(),
                gameType: gameType,
                betAmount: minBetAmount + "/" + maxBetAmount,
                buyIn: minBuyIn + "/" + maxBuyIn,
                minBetAmount: minBetAmount,
                maxBetAmount: maxBetAmount,
                minBuyIn: minBuyIn,
                maxBuyIn: maxBuyIn,
                // createdBy: req.session.details._id || req.session.details.id
            });

            await newGame.save();

            return res.json({
                status: "success",
                message: "Roulette game created successfully",
                data: newGame
            });

        } catch (err) {
            console.error("Error saving roulette game:", err);
            return res.json({
                status: "fail",
                message: "Something went wrong while saving the game"
            });
        }
    },

    updateRouletteGame: async function (req, res) {
        try {
            const { gameId, gameName, gameType, minBetAmount, maxBetAmount, minBuyIn, maxBuyIn } = req.body;

            // Validation
            if (!gameId) {
                return res.json({
                    status: "fail",
                    message: "Game ID is required"
                });
            }

            if (!gameName || !gameType || !minBetAmount || !maxBetAmount || !minBuyIn || !maxBuyIn ) {
                return res.json({
                    status: "fail",
                    message: "All fields are required"
                });
            }

            // Update roulette game
            const RouletteGame = mongoose.model('rouletteGame');
            const updatedGame = await RouletteGame.findByIdAndUpdate(
                gameId,
                {
                    gameName: gameName.trim(),
                    gameType: gameType,
                    betAmount: minBetAmount + "/" + maxBetAmount,
                    buyIn: minBuyIn + "/" + maxBuyIn,
                    minBetAmount: minBetAmount,
                    maxBetAmount: maxBetAmount,
                    minBuyIn: minBuyIn,
                    maxBuyIn: maxBuyIn,
                    // updatedBy: req.session.details._id || req.session.details.id,
                    updatedAt: Date.now()
                },
                { new: true }
            );

            if (!updatedGame) {
                return res.json({
                    status: "fail",
                    message: "Game not found"
                });
            }

            return res.json({
                status: "success",
                message: "Roulette game updated successfully",
                data: updatedGame
            });

        } catch (err) {
            console.error("Error updating roulette game:", err);
            return res.json({
                status: "fail",
                message: "Something went wrong while updating the game"
            });
        }
    },

    getRouletteGames: async function (req, res) {
        try {
            const RouletteGame = mongoose.model('rouletteGame');
            const games = await RouletteGame.find({ gameType: { $in: ['singleplayer', 'multiplayer'] }, isDeleted: { $ne: true } })
                .sort({ createdAt: -1 });

            const formattedGames = games.map(game => ({
                _id: game._id,
                gameName: game.gameName,
                gameType: game.gameType.charAt(0).toUpperCase() + game.gameType.slice(1),
                betAmount: game.betAmount,
                buyIn: game.buyIn,
                status: game.status,
                createdAt: game.createdAt
            }));

            return res.json({
                data: formattedGames
            });

        } catch (err) {
            console.error("Error getting roulette games:", err);
            return res.json({
                status: "fail",
                message: "Something went wrong while fetching games"
            });
        }
    },

    deleteRouletteGame: async function (req, res) {
        try {
            const { id } = req.body;

            if (!id) {
                return res.json({
                    status: "fail",
                    message: "Game ID is required"
                });
            }

            const RouletteGame = mongoose.model('rouletteGame');
            const game = await RouletteGame.findByIdAndUpdate(
                id,
                {
                    isDeleted: true,
                    // updatedBy: req.session.details._id || req.session.details.id,
                    updatedAt: Date.now()
                },
                { new: true }
            );

            if (!game) {
                return res.json({
                    status: "fail",
                    message: "Game not found"
                });
            }

            return res.json({
                status: "success",
                message: "Game deleted successfully"
            });

        } catch (err) {
            console.error("Error deleting roulette game:", err);
            return res.json({
                status: "fail",
                message: "Something went wrong while deleting the game"
            });
        }
    },

    getRouletteGameHistory: async function (req, res) {
        try {
            const { gameId } = req.params;

            if (!gameId) {
                return res.json({
                    status: "fail",
                    message: "Game ID is required"
                });
            }

            return res.json({
                status: "success",
                data: []
            });

        } catch (err) {
            console.error("Error getting roulette game history:", err);
            return res.json({
                status: "fail",
                message: "Something went wrong while fetching game history"
            });
        }
    },

    viewRouletteRoomHistory: async function (req, res) {
        try {
            const data = {
                App: Sys.Config.App.details,
                Agent: req.session.details,
                error: req.flash('error'),
                success: req.flash('success'),
                rouletteGameHistoryActive: 'active',
                RouletteGameManagementMenu: 'active'
            };
            return res.render('roulette/rouletteGameHistory', data);
        } catch (err) {
            console.error("Error in roulette game management page", err);
            return res.send({ status: "fail", message: "Something went wrong" });
        }

    },

    getRouletteRoomHistory: async function (req, res) {
        try {

            let gameId = req.params.id;

            if (!gameId) {
                return res.json({
                    status: "fail",
                    message: "Game type and ID are required"
                });
            }

            let { start, length, search } = req.query

            let query = {
                status: "finished",
                gameId: gameId,
                players: { $exists: true, $ne: [] },
                totalBets: { $exists: true, $ne: 0 }
            }

            if (search.value) {
                query["$or"] = [
                    { "gameName": { $regex: search.value, $options: 'i' } },
                    { "gameId": { $regex: search.value, $options: 'i' } }
                ]
            }

            let gameCount = await Sys.App.Services.rouletteServices.getRouletteRoomCount(query)
            let gameHistory = await Sys.App.Services.rouletteServices.getRouletteRoom(query, +start, +length,{ createdAt: -1 })

            const obj = {
                'draw': req.query.draw,
                'recordsTotal': gameCount,
                'recordsFiltered': gameCount,
                'data': gameHistory,
            };
            return res.send(obj);

        } catch (error) {
            console.log("getRouletteRoomHistory error", error);
            return res.json({
                status: "fail",
                message: "Server not working"
            });
        }

    },
    
    viewPlayerBet: async function (req, res) {
        try {
            let gameType = req.query.gameType
            let roomDetails = await Sys.App.Services.rouletteServices.getRouletteRoomById(req.params.id)
            if(!roomDetails){
                req.flash("error","Room not found")
                return res.redirect("/roulette-game-management")
            }
            const data = {
                App: Sys.Config.App.details,
                Agent: req.session.details,
                error: req.flash('error'),
                success: req.flash('success'),
                id: req.params.id,
                gameId: roomDetails.gameId,
                gameType: gameType,
                RouletteGameManagementMenu: 'active'
            };
            if(gameType == "private"){
                data['rouletteGameHistoryActive'] = 'active'
            }else{
                data['rouletteGameManagementActive'] = 'active'
            }
            return res.render('roulette/viewPlayerBet', data);
        } catch (err) {
            console.error("Error in view player bet page", err);
            req.flash("error","Something went wrong")
            return res.redirect("/roulette-game-management")
        }
    },

    getPlayerBet: async function (req, res) {
        try {
            const { id } = req.params;
            const { start, length, search } = req.query;
            if (!id) {
                return res.json({
                    status: "fail",
                    message: "Game ID is required"
                });
            }

            let query = {
                roomId: id,
                isDeleted: false
            }

            if (search.value) {
                query["$or"] = [
                    { "playerId": { $regex: search.value, $options: 'i' } },
                    { "playerName": { $regex: search.value, $options: 'i' } }
                ]
            }

            let betCount = await Sys.App.Services.rouletteServices.getRouletteBetCount(query)
            let betHistory = await Sys.App.Services.rouletteServices.getRouletteBet(query, +start, +length,{ createdAt: -1 })

            const obj = {
                'draw': req.query.draw,
                'recordsTotal': betCount,
                'recordsFiltered': betCount,
                'data': betHistory,
            };
            return res.send(obj);

        } catch (error) {
            console.log("viewPlayerBet error", error);
            return res.json({
                status: "fail",
                message: "Server not working"
            });
        }
    },

    privateGameHistory: async function (req, res) {
        try {
            const data = {
                App: Sys.Config.App.details,
                Agent: req.session.details,
                error: req.flash('error'),
                success: req.flash('success'),
                rouletteGameHistoryActive: 'active',
                RouletteGameManagementMenu: 'active'
            };
            return res.render('roulette/roulette-private-game', data);
        } catch (err) {
            console.error("Error in private game history page", err);
            req.flash("error","Something went wrong")
            return res.redirect("/roulette-game-management")
        }
    },

    privateGameHistoryGetData: async function (req, res) {
        try {
            const { start, length, search } = req.query;
            let query = {
                isDeleted: false,
                gameType: "private",
                players: { $exists: true, $ne: [] },
                totalBets: { $exists: true, $ne: 0 }
            }

            if (search.value) {
                query["$or"] = [
                    { "gameName": { $regex: search.value, $options: 'i' } },
                    { "gameId": { $regex: search.value, $options: 'i' } }
                ]
            }

            let gameCount = await Sys.App.Services.rouletteServices.getRouletteRoomCount(query)
            let gameHistory = await Sys.App.Services.rouletteServices.getRouletteRoom(query, +start, +length,{ createdAt: -1 })

            const obj = {
                'draw': req.query.draw,
                'recordsTotal': gameCount,
                'recordsFiltered': gameCount,
                'data': gameHistory,
            };
            return res.send(obj);

        } catch (error) {
            console.log("privateGameHistoryGetData error", error);
            return res.json({
                status: "fail",
                message: "Server not working"
            });
        }
    }
}

function stringToNumber(value) {
    if (value.endsWith("k")) {
        return parseFloat(value) * 1000;
    } else if (value.endsWith("m")) {
        return parseFloat(value) * 1000000;
    } else {
        return parseFloat(value);
    }
}