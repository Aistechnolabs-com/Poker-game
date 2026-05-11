const Sys = require('../../../Boot/Sys');
const PlayerRoomServices = require('./PlayerRoomServices');

class RouletteBetServices {
    constructor() {
        this.betTypes = {
            Straight: { payout: 35, description: 'Single number' },
            Split: { payout: 17, description: 'Two adjacent numbers' },
            Street: { payout: 11, description: 'Three numbers in a row' },
            Corner: { payout: 8, description: 'Four adjacent numbers' },
            Line: { payout: 5, description: 'Six numbers (two rows)' },
            Dozen: { payout: 2, description: '12 numbers (1-12, 13-24, 25-36)' },
            Column: { payout: 2, description: '12 numbers in a column' },
            Red: { payout: 1, description: 'Red numbers' },
            Black: { payout: 1, description: 'Black numbers' },
            Even: { payout: 1, description: 'Even numbers' },
            Odd: { payout: 1, description: 'Odd numbers' },
            Low: { payout: 1, description: 'Numbers 1-18' },
            High: { payout: 1, description: 'Numbers 19-36' },
            SixLine: { payout: 5, description: 'Double Street' },
            Trio: { payout: 11, description: 'Trio  ' },
        };

        this.betTypeNumbers = {
            Straight: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
            Split: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
            Street: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
            Corner: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
            Line: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
            Dozen: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
            Column: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
            Red: [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36],
            Black: [2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35],
            Even: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36],
            Odd: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35],
            Low: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
            High: [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
            SixLine: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
            Trio: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
        };

        this.betTypeNumbersLength = {
            Straight: 1,
            Split: 2,
            Street: 3,
            Corner: 4,
            Line: 6,
            Dozen: 12,
            Column: 12,
            Red: 18,
            Black: 18,
            Even: 18,
            Odd: 18,
            Low: 18,
            High: 18,
            SixLine: 6,
            Trio: 3,
        }

        this.redNumbers = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
        this.blackNumbers = [2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35];

        this.europeanNumbers = [
            0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
        ];

        this.europeanRoulette = {
            0: "Green",
            1: "Red",
            2: "Black",
            3: "Red",
            4: "Black",
            5: "Red",
            6: "Black",
            7: "Red",
            8: "Black",
            9: "Red",
            10: "Black",
            11: "Black",
            12: "Red",
            13: "Black",
            14: "Red",
            15: "Black",
            16: "Red",
            17: "Black",
            18: "Red",
            19: "Red",
            20: "Black",
            21: "Red",
            22: "Black",
            23: "Red",
            24: "Black",
            25: "Red",
            26: "Black",
            27: "Red",
            28: "Black",
            29: "Black",
            30: "Red",
            31: "Black",
            32: "Red",
            33: "Black",
            34: "Red",
            35: "Black",
            36: "Red"
        };
    }

    spinWheel(roomId, gameId) {

        try {
            console.log("🚀 ~ spinWheel:********", roomId, gameId)
            // Generate random number between 0-36
            const winningNumber = this.getWinningNumber();

            let seconds = 10;
            global.gameTimer[roomId + "_processGameTimer"] = setInterval(async () => {
                global.gameTimer[roomId + "_processGameResults"] = seconds;
                console.log("🚀 ~ Timer:********", global.gameTimer[roomId + "_processGameResults"]);
                seconds--;
                if (seconds < 0) {
                    clearInterval(global.gameTimer[roomId + "_processGameTimer"]);
                    delete global.gameTimer[roomId + "_processGameTimer"];
                    // delete global.gameTimer[roomId + "_processGameResults"];
                }
            }, 1000);

            // Broadcast the spin result to all players in the room
            Sys.Io.of(Sys.Config.Namespace.Roulette)
                .to(gameId)
                .emit("OnRouletteSpin", {
                    roomId: roomId,
                    winningNumber: winningNumber,
                    winningColor: this.europeanRoulette[winningNumber],
                    timestamp: new Date(),
                    message: `Wheel spun! Winning number: ${winningNumber}`
                });

            return winningNumber;

        } catch (error) {
            console.log("🚀 ~ spinWheel:********", error)
            return null;
        }
    }

    async winnerDeclare(betData, winningNumber, roomId, gameId) {
        try {
            let winnerBets = [];
            let loserBets = [];
            let loserBetIds = [];
            let winBetsDetails = []
            let totalWinAmount = 0;
            if (betData.length > 0) {
                // ✅ Process all bets in a single loop
                for (const bet of betData) {
                    const isWin = bet.betValue.includes(winningNumber);

                    if (isWin) {
                        const payout = this.betTypes[bet.betType].payout;
                        const winAmount = bet.betAmount * payout;
                        totalWinAmount += winAmount;
                        winnerBets.push({
                            playerId: bet.playerId,
                            betId: bet._id,
                            betNumbers: bet.betValue,
                            betType: bet.betType,
                            winAmount: winAmount + bet.betAmount
                        });

                        await PlayerRoomServices.updateBetDetails(
                            { _id: bet._id },
                            { $set: { winAmount, status: "won" } }
                        );
                    } else {
                        loserBets.push({
                            playerId: bet.playerId,
                            betId: bet._id,
                            betNumbers: bet.betValue,
                            betType: bet.betType,
                            loseAmount: bet.betAmount
                        });
                        loserBetIds.push(bet._id);
                    }
                }

                // ✅ Group winner bets by playerId & calculate totals
                const groupedWins = winnerBets.reduce((acc, bet) => {
                    acc[bet.playerId] = acc[bet.playerId] || { totalWinAmount: 0, bets: [] };
                    acc[bet.playerId].totalWinAmount += bet.winAmount;
                    acc[bet.playerId].bets.push(bet);
                    return acc;
                }, {});

                const gameDetails = await PlayerRoomServices.getGameDetails({ _id: gameId });

                // ✅ Update player chips & prepare response
                winBetsDetails = Object.entries(groupedWins).map(([playerId, data]) => {
                    const player = gameDetails.players.find(p => String(p.id) === String(playerId));
                    if (player) {
                        player.chips += data.totalWinAmount;

                        // Transaction Admin To Player
                        Sys.Helper.Poker.Transaction({
                            from: adminData._id,
                            to: playerId,
                            chips: data.totalWinAmount,
                            fromRole: "admin",
                            action: "deduct",
                            toRole: "self"
                        })

                    } else {
                        // PlayerRoomServices.updatePlayerDetails(
                        //     { _id: playerId },
                        //     { $inc: { chips: data.totalWinAmount } }
                        // );

                        Sys.Helper.Poker.Transaction({
                            to: playerId,
                            from: adminData._id,
                            chips: data.totalWinAmount,
                            fromRole: "admin",
                            action: "add",
                            toRole: "player"
                        })

                        // BroadCast Player Balance Update
                        Sys.Io.emit("OnPlayerBalanceUpdate", {
                            playerId,
                            balance: data.totalWinAmount
                        });
                    }

                    return {
                        playerId,
                        totalWinAmount: data.totalWinAmount,
                        totalBets: data.bets
                    };
                });

                // ✅ Bulk update DB
                await Promise.all([
                    PlayerRoomServices.updateGameDetails({ _id: gameId }, { $set: { players: gameDetails.players } }),
                    PlayerRoomServices.updateManyBetDetails({ _id: { $in: loserBetIds } }, { $set: { status: "lost" } })
                ]);

            }

            // ✅ Emit socket event
            Sys.Io.of(Sys.Config.Namespace.Roulette)
                .to(gameId)
                .emit("OnRouletteSpinResult", {
                    roomId,
                    winBetDetails: winBetsDetails,
                    loseBetDetails: loserBets,
                    winningNumber: {
                        number: winningNumber,
                        color: this.europeanRoulette[winningNumber]
                    },
                });

            return {
                winBetsDetails,
                totalWinAmount
            };

        } catch (error) {
            console.error("🚀 ~ winnerDeclare error:", error);
            return null;
        }
    }


    getWinningNumber() {
        return this.europeanNumbers[Math.floor(Math.random() * this.europeanNumbers.length)];
    }

    verifyBetNumbers(betType, numbers) {

        if (this.betTypeNumbersLength[betType] !== numbers.length) {
            return false;
        }

        if (numbers.every(number => this.betTypeNumbers[betType].includes(number))) {
            return true;
        }

        return false;
    }
}

module.exports = new RouletteBetServices(); 