const Sys = require("../../../../Boot/Sys");
const mongoose = require("mongoose");
module.exports = {
  progress: async function (room) {
    try {
      let self = this;
      //var i, j, cards, hand;
      if (room.game) {
        if (
          (await self.checkForEndOfRound(room)) === true ||
          room.game.status == "ForceFinishedFolded" ||
          room.game.status == "ForceFinishedAllIn"
        ) {
          console.log(
            "change player turn",
            room.id,
            room.game.status,
            room.status
          );
          clearTimeout(Sys.Timers[room.id]);
          clearInterval(Sys.Timers[room.id]);
          await self.changePlayerTurn(room); // When Roud Finished Set Player Turn To Big Blind
          //Move all bets to the pot
          for (i = 0; i < room.game.bets.length; i += 1) {
            room.game.pot += parseFloat(room.game.bets[i], 10);
            room.game.roundBets[i] += parseFloat(room.game.bets[i], 10);
          }
          room.game.pot = +parseFloat(room.game.pot).toFixed(2);
          // Save Sidepot Data;
          let sidePot = await room.game.getSidePotAmount(room); // Save Data
          console.log(
            "<=> Side Pot ||  Texas GAME-NUMBER [" +
              room.game.gameNumber +
              "] || Player SidePot : ",
            sidePot
          );
          if (room.game.status == "ForceFinishedAllIn") {
            console.log(
              "----------ForceFinishedAllIn--------------------------",
              room.id,
              room.game.gameNumber,
              room.game.status,
              room.status
            );

            let turnBetData = room.getPreviousPlayerAction();
            await Sys.Io.of(Sys.Config.Namespace.CashSngTexas)
              .to(room.id)
              .emit("PlayerAction", {
                action: turnBetData,
                playerBuyIn: turnBetData.playerId
                  ? parseFloat(room.getPlayerById(turnBetData.playerId).chips)
                  : 0,
                roomId: room.id,
                totalTablePotAmount: room.game.pot,
              });

            /*Code to display all players cards when forcefinshallin*/
            let playersCards = [];
            for (let i = 0; i < room.players.length; i++) {
              // show cards to all players
              // console.log("show all cards to all players")
              if (
                room.players[i].status == "Playing" &&
                room.players[i].folded == false
              ) {
                if (room.players[i].muck == true) {
                  playersCards.push({
                    playerId: room.players[i].id,
                    cards: ["BC", "BC"],
                  });
                } else {
                  room.players[i].isDisplayedCard = true;
                  playersCards.push({
                    playerId: room.players[i].id,
                    cards: room.players[i].cards,
                  });
                }
              }
            }
            Sys.Io.of(Sys.Config.Namespace.CashSngTexas)
              .to(room.id)
              .emit("GameFinishedPlayersCards", {
                playersCards: playersCards,
                roomId: room.id,
              });

            let playersLength = 0;
            for (let i = 0; i < room.players.length; i += 1) {
              if (
                room.players[i].status != "Ideal" &&
                room.players[i].status != "Left"
              ) {
                playersLength += 1;
              }
            }
            // console.log("::: SidePot Length :", sidePot.length)
            // if (playersLength == 2 && sidePot.length > 0) {
            //   console.log("/************************************/")
            //   console.log("::: SidePot :", sidePot)
            //   console.log("::: sidePot[0].sidePotAmount  :", sidePot[0].sidePotAmount)
            //   console.log("::: room.game.gameMainPot :", room.game.gameMainPot)
            //   // room.game.gameMainPot = parseFloat(room.game.gameMainPot) + parseFloat(sidePot[0].sidePotAmount);
            //   // sidePot = [];
            //   console.log("::: SidePot :", sidePot)

            //   console.log("::: room.game.gameMainPot :", room.game.gameMainPot)
            //   console.log("/************************************/")

            // }
            /** End ::: Custom code for Side Pot Two Player (code is Petch) */

            switch (room.game.roundName) {
              case "Preflop":
                console.log(
                  ":: Preflop ALL IN ---------------",
                  room.id,
                  room.game.gameNumber,
                  room.game.status,
                  room.status
                );
                room.game.deck.pop();
                for (i = 0; i < 5; i += 1) {
                  if (i >= 3) {
                    room.game.deck.pop(); //Burn a card
                  }
                  room.game.board.push(room.game.deck.pop());
                }
                await self.checkForWinner(room);
                await self.revertPoint(room, false);
                let tempBoardThree = [];
                for (let i = 0; i < 3; i++) {
                  tempBoardThree.push(room.game.board[i]);
                }
                room.game.roundName = "Flop";
                Sys.Timers[room.id] = setTimeout(
                  async function (room) {
                    let dataObj = {
                      roundStarted: room.game.roundName,
                      // cards: room.game.board,
                      cards: tempBoardThree,
                      potAmount: room.game.pot,
                    };

                    // console.log("Preflop round complete room.game.gameMainPot: ", room.game.gameMainPot);
                    // console.log('<=> Game Round Complete Broadcast ||  Texas GAME-NUMBER [' + room.game.gameNumber + '] || RoundComplete : ', dataObj);
                    Sys.Io.of(Sys.Config.Namespace.CashSngTexas)
                      .to(room.id)
                      .emit("RoundComplete", {
                        roundStarted: room.game.roundName,
                        // cards: room.game.board,
                        cards: tempBoardThree,
                        potAmount: room.game.pot,
                        PlayerSidePot: {
                          sidePot: sidePot,
                          mainPot: +room.game.gameMainPot.toFixed(2),
                        },
                        roomId: room.id,
                      });

                    Sys.Timers[room.id] = setTimeout(
                      function (room) {
                        let tempBoardFour = [];
                        for (let i = 0; i < 4; i++) {
                          tempBoardFour.push(room.game.board[i]);
                        }
                        room.game.roundName = "Turn";

                        Sys.Io.of(Sys.Config.Namespace.CashSngTexas)
                          .to(room.id)
                          .emit("RoundComplete", {
                            roundStarted: room.game.roundName,
                            // cards: room.game.board,
                            cards: tempBoardFour,
                            potAmount: room.game.pot,
                            PlayerSidePot: {
                              sidePot: sidePot,
                              mainPot: +room.game.gameMainPot.toFixed(2),
                            },
                            roomId: room.id,
                          });
                        Sys.Timers[room.id] = setTimeout(
                          async function (room) {
                            room.game.roundName = "Showdown";
                            room.game.bets.splice(0, room.game.bets.length);
                            for (j = 0; j < room.players.length; j += 1) {
                              hand = new Sys.Game.Sng.Texas.Entities.Hand(
                                room.players[j].cards,
                                room.game.board
                              );
                            }
                            room.currentPlayer = undefined;
                            room.game.status = "Finished AllIn";
                            await Sys.Game.Sng.Texas.Controllers.RoomProcess.gameFinished(
                              room,
                              sidePot
                            );
                          },
                          1000,
                          room
                        );
                      },
                      1500,
                      room
                    );
                  },
                  1000,
                  room
                );
                break;
              case "Flop":
                console.log(
                  ":: Flop ALL IN ---------------",
                  room.id,
                  room.game.gameNumber,
                  room.game.status,
                  room.status
                );
                for (let i = 0; i < 2; i++) {
                  room.game.deck.pop(); //Burn a card
                  room.game.board.push(room.game.deck.pop());
                }
                await self.checkForWinner(room);
                await self.revertPoint(room, false);
                let tempBoardFour = [];
                for (let i = 0; i < 4; i++) {
                  tempBoardFour.push(room.game.board[i]);
                }
                room.game.roundName = "Turn";
                Sys.Timers[room.id] = setTimeout(
                  async function (room) {
                    // console.log("@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\n");
                    // console.log("tempBoardFour :", tempBoardFour, "\n");
                    // console.log("@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@");

                    // console.log("Flop round complete room.game.gameMainPot: ", room.game.gameMainPot);

                    Sys.Io.of(Sys.Config.Namespace.CashSngTexas)
                      .to(room.id)
                      .emit("RoundComplete", {
                        roundStarted: room.game.roundName,
                        // cards: room.game.board,
                        cards: tempBoardFour,
                        potAmount: room.game.pot,
                        PlayerSidePot: {
                          sidePot: sidePot,
                          mainPot: +room.game.gameMainPot.toFixed(2),
                        },
                        roomId: room.id,
                      });

                    Sys.Timers[room.id] = setTimeout(
                      async function (room) {
                        room.game.roundName = "Showdown";
                        room.game.bets.splice(0, room.game.bets.length);
                        for (j = 0; j < room.players.length; j += 1) {
                          hand = new Sys.Game.Sng.Texas.Entities.Hand(
                            room.players[j].cards,
                            room.game.board
                          );
                        }
                        room.currentPlayer = undefined;
                        room.game.status = "Finished AllIn";
                        await Sys.Game.Sng.Texas.Controllers.RoomProcess.gameFinished(
                          room,
                          sidePot
                        );
                      },
                      1000,
                      room
                    );
                  },
                  1000,
                  room
                );
                break;
              case "Turn":
                console.log(
                  ":: Turn ALL IN ---------------",
                  room.id,
                  room.game.gameNumber
                );
                room.game.deck.pop(); //Burn a card
                room.game.board.push(room.game.deck.pop());

                room.game.roundName = "Showdown";
                room.game.bets.splice(0, room.game.bets.length);
                for (j = 0; j < room.players.length; j += 1) {
                  hand = new Sys.Game.Sng.Texas.Entities.Hand(
                    room.players[j].cards,
                    room.game.board
                  );
                }
                await self.checkForWinner(room);
                await self.revertPoint(room, false);

                room.currentPlayer = undefined;
                room.game.status = "Finished AllIn";
                await Sys.Game.Sng.Texas.Controllers.RoomProcess.gameFinished(
                  room,
                  sidePot
                );
                break;
              default:
                console.log(
                  ":: Default ALL IN ---------------",
                  room.id,
                  room.game.status,
                  room.status
                );
                room.game.roundName = "Showdown";
                room.game.bets.splice(0, room.game.bets.length);
                for (j = 0; j < room.players.length; j += 1) {
                  hand = new Sys.Game.Sng.Texas.Entities.Hand(
                    room.players[j].cards,
                    room.game.board
                  );
                }
                await self.checkForWinner(room);
                await self.revertPoint(room, false);

                room.currentPlayer = undefined;
                room.game.status = "Finished AllIn";
                await Sys.Game.Sng.Texas.Controllers.RoomProcess.gameFinished(
                  room,
                  sidePot
                );
            }
          } else if (
            room.game.roundName === "River" ||
            room.game.status == "ForceFinishedFolded"
          ) {
            // console.log('effective river ForceFinishedFolded', room.game.gameNumber, room.game.status, room.status);

            let turnBetData = room.getPreviousPlayerAction();
            Sys.Io.of(Sys.Config.Namespace.CashSngTexas)
              .to(room.id)
              .emit("PlayerAction", {
                action: turnBetData,
                playerBuyIn: turnBetData.playerId
                  ? parseFloat(room.getPlayerById(turnBetData.playerId).chips)
                  : 0,
                roomId: room.id,
                totalTablePotAmount: room.game.pot,
              });

            // console.log("river round complete sidePot: ", sidePot);
            // console.log("river round complete room.game.gameMainPot: ", room.game.gameMainPot);
            // console.log("river round complete room.game.pot: ", room.game.pot);

            room.game.roundName = "Showdown";
            for (i = 0; i < room.game.bets.length; i += 1) {
              room.game.bets[i] = 0;
            }
            room.game.maxBetOnRaise = 0;
            room.game.stopReraise = false;
            room.game.isUnqualifiedRaise = false;

            // console.log('<=> Game Finished Round Complete Broadcast in FORCEFINISHFOLDED ||  Texas GAME-NUMBER [' + room.game.gameNumber + '] || RoundComplete : ');

            Sys.Io.of(Sys.Config.Namespace.CashSngTexas)
              .to(room.id)
              .emit("RoundComplete", {
                roundStarted: room.game.roundName,
                cards: room.game.board,
                potAmount: room.game.pot,
                roomId: room.id,
                PlayerSidePot: {
                  sidePot: sidePot,
                  //mainPot : room.game.pot
                  mainPot: +room.game.gameMainPot.toFixed(2),
                },
              });
            await self.checkForWinner(room);
            Sys.Timers[room.id] = setTimeout(
              async function (room) {
                await self.revertPoint(room, true);
                room.currentPlayer = undefined;
                //room.game.status = 'Finished'

                await Sys.Game.Sng.Texas.Controllers.RoomProcess.gameFinished(
                  room,
                  sidePot
                );
              },
              1000,
              room
            );
            //  await self.checkForBankrupt(room);
          } else if (room.game.roundName === "Turn") {
            // console.log('effective turn', room.game.gameNumber, room.game.status, room.status);
            room.game.roundName = "River";
            room.game.deck.pop(); //Burn a card
            room.game.board.push(room.game.deck.pop()); //Turn a card
            //room.game.board.push('8D');
            for (i = 0; i < room.game.bets.length; i += 1) {
              room.game.bets[i] = 0;
            }
            for (i = 0; i < room.players.length; i += 1) {
              room.players[i].talked = false;
              room.players[i].isSidepot = false;
              room.players[i].roundRaisedAmount = 0;
            }
            room.game.maxBetOnRaise = 0;
            room.game.stopReraise = false;
            room.game.isUnqualifiedRaise = false;

            await Sys.Game.Sng.Texas.Controllers.RoomProcess.roundFinished(
              room,
              sidePot
            );
          } else if (room.game.roundName === "Flop") {
            // console.log('effective flop', room.game.gameNumber, room.game.status, room.status);
            room.game.roundName = "Turn";
            room.game.deck.pop(); //Burn a card
            room.game.board.push(room.game.deck.pop()); //Turn a card
            //room.game.board.push('9C');
            for (i = 0; i < room.game.bets.length; i += 1) {
              room.game.bets[i] = 0;
            }
            for (i = 0; i < room.players.length; i += 1) {
              room.players[i].talked = false;
              room.players[i].isSidepot = false;
              room.players[i].roundRaisedAmount = 0;
            }
            room.game.maxBetOnRaise = 0;
            room.game.stopReraise = false;
            room.game.isUnqualifiedRaise = false;

            console.log("round Finished");
            await Sys.Game.Sng.Texas.Controllers.RoomProcess.roundFinished(
              room,
              sidePot
            );
          } else if (room.game.roundName === "Preflop") {
            // console.log('effective deal', room.game.gameNumber, room.game.status, room.status);
            room.game.roundName = "Flop";
            room.game.deck.pop(); //Burn a card
            for (i = 0; i < 3; i += 1) {
              //Turn three cards
              room.game.board.push(room.game.deck.pop());
            }

            for (i = 0; i < room.game.bets.length; i += 1) {
              room.game.bets[i] = 0;
            }
            for (i = 0; i < room.players.length; i += 1) {
              room.players[i].talked = false;
              room.players[i].isSidepot = false;
              room.players[i].roundRaisedAmount = 0;
            }
            room.game.maxBetOnRaise = 0;
            room.game.stopReraise = false;
            room.game.isUnqualifiedRaise = false;

            console.log("round Finished 2", room.game.status, room.status);
            await Sys.Game.Sng.Texas.Controllers.RoomProcess.roundFinished(
              room,
              sidePot
            );
          } else {
            await self.revertPoint(room, true);
            room.currentPlayer = undefined;
            await Sys.Game.Sng.Texas.Controllers.RoomProcess.gameFinished(
              room,
              sidePot
            );
          }
        } else {
          console.log(
            "room status turnFinished",
            room.game.status,
            room.status
          );
          await Sys.Game.Sng.Texas.Controllers.RoomProcess.turnFinished(room);
        }
      }
    } catch (e) {
      console.log("progress Error: ", e);      
			return new Error(e);
    }
  },

  getMaxBet: async function (bets) {
    try {
      const maxBet = Math.max(...bets);
      return maxBet;
    } catch (e) {
      console.error("getMaxBet Error: ", e);      
			return new Error(e);
    }
  },

  checkForEndOfRound: async function (room) {
    try {
      let maxBet,
        endOfRound,
        notFoldedPlayers,
        notAllInPlayers,
        currentTurn,
        maxbetPlayerIndex,
        notAllInPlayersIndex;
      endOfRound = true;
      maxBet = await this.getMaxBet(room.game.bets);
      notFoldedPlayers = 0;
      notAllInPlayers = 0;
      currentTurn = room.currentPlayer;

      console.log("----------------------------------------------------------");
      console.log(
        "Current Player :",
        currentTurn,
        room.game.gameNumber,
        room.game.status,
        room.status
      );
      console.log("----------------------------------------------------------");

      //For each player, check
      for (let i = currentTurn; i < room.players.length; i += 1) {
        if (
          room.players[i].folded === false &&
          room.players[i].status === "Playing"
        ) {
          if (room.players[i].talked === false || room.game.bets[i] != maxBet) {
            if (room.players[i].allIn === false) {
              room.currentPlayer = i;
              endOfRound = false;
              break;
            }
          }
        }
      }
      if (currentTurn == room.currentPlayer) {
        for (let i = 0; i < currentTurn; i++) {
          if (
            room.players[i].folded === false &&
            room.players[i].status === "Playing"
          ) {
            if (
              room.players[i].talked === false ||
              room.game.bets[i] !== maxBet
            ) {
              if (room.players[i].allIn === false) {
                room.currentPlayer = i;
                endOfRound = false;
                break;
              }
            }
          }
        }
      }

      for (let i = 0; i < room.players.length; i += 1) {
        if (room.game.bets[i] == maxBet) {
          // Get Mabet Player Index
          maxbetPlayerIndex = i;
        }
        if (
          room.players[i].folded === false &&
          room.players[i].status === "Playing"
        ) {
          notFoldedPlayers += 1;
          if (room.players[i].allIn === false) {
            notAllInPlayers += 1;
            notAllInPlayersIndex = i; // When Single Player is Remain in not All in Then We use this variable. so do not confuse.
          }
        }
      }

      if (notFoldedPlayers == 1) {
        room.game.status = "ForceFinishedFolded";
        return endOfRound;
      }

      if (
        notAllInPlayers == 1 &&
        room.turnBet.action != Sys.Config.Texas.AllIn &&
        room.game.bets[notAllInPlayersIndex] == maxBet
      ) {
        // Shiv!@#
        room.game.status = "ForceFinishedAllIn";
      }

      if (notAllInPlayers == 0) {
        room.game.status = "ForceFinishedAllIn";
      }

      if (
        notAllInPlayers == 1 &&
        room.turnBet.action == Sys.Config.Texas.AllIn
      ) {
        // when All in Player Turn.
        let currenPlayerBet = room.game.bets[currentTurn];
        if (currenPlayerBet > maxBet) {
          endOfRound = true;
          room.game.status = "ForceFinishedAllIn";
        }
      }

      if (
        notAllInPlayers == 1 &&
        room.game.bets[notAllInPlayersIndex] == maxBet
      ) {
        // When Single Player is Remain & Max Bet Player is not All in Palyer Then Finishe Game.
        endOfRound = true;
        room.game.status = "ForceFinishedAllIn";
      }

      console.log("----------------------------------------------------------");
      console.log(
        "Checking round",
        endOfRound,
        room.currentPlayer,
        room.game.status
      );
      console.log("----------------------------------------------------------");

      return endOfRound;
    } catch (e) {
      console.error("checkForEndOfRound Error: ", e);
      return new Error(e);
    }
  },

  changePlayerTurn: async function (room) {
    try {
      let oldTurn = room.currentPlayer;
      let playerFound = false;
      console.log("all players in room ", room.players, room.game.gameNumber);
      
      // Count active players (not folded, not all-in, playing)
      let activePlayers = 0;
      let activePLayersIndexes = [];
      for (let i = 0; i < room.players.length; i++) {
        if (room.players[i].folded === false && room.players[i].allIn === false && room.players[i].status === 'Playing') {
          activePlayers++;
          activePLayersIndexes.push(i);
        }
      }
      
      // Implement Heads Up logic (when only 2 active players remain)
      if (activePlayers === 2) {
        // Check if one of the active players is the dealer
        let dealerIsActive = activePLayersIndexes.includes(room.dealerIndex);
        
        if (dealerIsActive) {
          console.log("Heads Up situation detected with dealer as one of the two active players");
          // Find the non-dealer active player
          let nonDealerIndex = -1;
          for (let i = 0; i < activePLayersIndexes.length; i++) {
            if (activePLayersIndexes[i] !== room.dealerIndex) {
              nonDealerIndex = activePLayersIndexes[i];
              break;
            }
          }
          
          // Set the non-dealer player as current player (first to act)
          if (nonDealerIndex !== -1) {
            room.currentPlayer = nonDealerIndex;
            console.log("Heads Up: Non-dealer player gets first action, currentPlayer set to:", nonDealerIndex);
            return;
          }
        }
      }
      
      // If not a heads up situation or couldn't find non-dealer, use normal logic
      // console.log("delaer index", room.dealerIndex)
      // console.log("oldTurn", oldTurn);
      // console.log("smallblent----",room.smallBlindIndex,room.players.length )
      for (let i = room.smallBlindIndex; i < room.players.length; i += 1) {
        // console.log("room.players status in changeplayerChnage function", room.players[i].playerName,room.players[i].id, room.players[i].folded, room.players[i].allIn, room.players[i].status )
        if (
          room.players[i].folded === false &&
          room.players[i].allIn === false &&
          room.players[i].status === "Playing"
        ) {
          room.currentPlayer = i;
          playerFound = true;
          break;
        }
      }
      // console.log("decided current player", room.currentPlayer, playerFound, room.game.gameNumber)
      if (oldTurn == room.currentPlayer && playerFound == false) {
        console.log(
          "yes iam in same turn so change my turn",
          room.game.status,
          room.status
        );
        for (let i = 0; i < room.smallBlindIndex; i += 1) {
          if (i != room.dealerIndex) {
            // console.log("room.players status in changeplayerChnage function in samePlayerTurn", room.players[i].playerName,room.players[i].id, room.players[i].folded, room.players[i].allIn, room.players[i].status )
            if (
              room.players[i].folded === false &&
              room.players[i].allIn === false &&
              room.players[i].status === "Playing"
            ) {
              room.currentPlayer = i;
              break;
            }
          }
        }
      }
      // console.log("final current player", room.currentPlayer)
    } catch (e) {
      console.error("changePlayerTurn Error:", e);
      return new Error(e);
    }
  },

  checkForAllInPlayer: async function (room, winners) {
    try {
      // console.log("checkForAllInPlayer Called");
      return winners.filter((winner) => room.players[winner].allIn === true);
    } catch (e) {
      console.error("checkForAllInPlayer Error: ", e);
      return new Error(e);
    }
  },

  checkForWinner: async function (room) {
    try {
      clearTimeout(Sys.Timers[room.id]);
      clearInterval(Sys.Timers[room.id]);

      console.log(
        "<=> Game Check For Winner || Texas GAME-NUMBER [" +
          room.game.gameNumber +
          "] "
      );
      // Poker Winning New Logic Start Here.
      /**
       * Side Pot Winner Calculation.
       */
      for (let h = 0; h < room.game.gamePot.length; h += 1) {
        let playerIndexes = room.game.gamePot[h].playerIndex;
        console.log(
          "Side POT playerIndexes",
          room.id,
          playerIndexes,
          room.game.gameNumber
        );
        let SidePotPlayerIndex = [];
        let PokerWinnnerHands = [];
        for (let r = 0; r < playerIndexes.length; r++) {
          let hand = Sys.Poker.solve(
            room.game.board.concat(room.players[playerIndexes[r]].cards)
          );
          SidePotPlayerIndex.push({
            index: playerIndexes[r],
            hand: hand,
          });
          PokerWinnnerHands.push(hand);
        }

        let PokerWinnerResult = Sys.Poker.winners(PokerWinnnerHands);
        // console.log("No Of Winners :",PokerWinnerResult.length);

        let winplr, winAmount, winAmountPart, winTotalAmount;
        winTotalAmount = parseFloat(room.game.gamePot[h].sidePotAmount);
        winAmountPart = eval(
          parseFloat(
            parseFloat(room.game.gamePot[h].sidePotAmount) /
              parseFloat(PokerWinnerResult.length)
          ).toFixed(4)
        );
        // console.log("Win-Total-Amount",winTotalAmount, room.game.gameNumber)
        // Save winner
        for (let s = 0; s < PokerWinnerResult.length; s++) {
          // console.log("tempWinner.length",PokerWinnerResult.length)
          if (s == PokerWinnerResult.length - 1) {
            winAmount = winTotalAmount;
          } else {
            winAmount = winAmountPart;
          }
          winTotalAmount = winTotalAmount - winAmountPart;

          if (PokerWinnerResult.length == PokerWinnnerHands.length) {
            // console.log("ALL Sidepot Player Winners");
            winplr = room.players[SidePotPlayerIndex[s].index];
            winplr.hand = SidePotPlayerIndex[s].hand;
            let bestCards = [];
            for (let f = 0; f < PokerWinnerResult[s].cards.length; f++) {
              // console.log("card length", PokerWinnerResult[s].cards.length, PokerWinnerResult[s].cards[f])
              bestCards.push(
                PokerWinnerResult[s].cards[f].value +
                  PokerWinnerResult[s].cards[f].suit.toUpperCase()
              );
            }
            // console.log("BestCards 1->",bestCards, room.game.gameNumber)
            winplr.hand.bestCards = bestCards;
          } else {
            //for(let i=0; i< PokerWinnerResult.length; i++){
            for (let k = 0; k < SidePotPlayerIndex.length; k++) {
              if (
                JSON.stringify(SidePotPlayerIndex[k].hand.cards) ==
                JSON.stringify(PokerWinnerResult[s].cards)
              ) {
                // console.log("POKER WINNER :",SidePotPlayerIndex[k].index, room.game.gameNumber);
                winplr = room.players[SidePotPlayerIndex[k].index];
                winplr.hand = SidePotPlayerIndex[k].hand;
                let bestCards = [];
                for (let f = 0; f < PokerWinnerResult[s].cards.length; f++) {
                  // console.log("card length", PokerWinnerResult[s].cards.length, PokerWinnerResult[s].cards[f])
                  bestCards.push(
                    PokerWinnerResult[s].cards[f].value +
                      PokerWinnerResult[s].cards[f].suit.toUpperCase()
                  );
                }
                // console.log("BestCards 2->",bestCards, room.game.gameNumber)
                winplr.hand.bestCards = bestCards;
              }
            }
            // }
          }
          winplr.chips += parseFloat(winAmount);
          let sidePotPlayerSeatIndex =
            room.game.gamePot[h].sidePotPlayerSeatIndex;

          /** Start ::: Custom code for Side Pot Two Player (code is Petch) */
          let playersLength = 0;
          for (let i = 0; i < room.players.length; i += 1) {
            if (
              room.players[i].status != "Ideal" &&
              room.players[i].status != "Left"
            ) {
              playersLength += 1;
            }
          }
          // console.log("################################### ::: SidePot Length :",playersLength, room.game.gameNumber )
          /* if(playersLength == 2 ){
                sidePotPlayerSeatIndex = -1;
              }*/
          /** End ::: Custom code for Side Pot Two Player (code is Petch) */
          // Update Player Statistics

          let player = await Sys.Game.Sng.Texas.Services.PlayerServices.getById(
            winplr.id
          );
          player.statistics.sng.totalWonGame++;
          player.statistics.sng.totalLoseGame =
            parseInt(player.statistics.sng.noOfPlayedGames) -
            parseInt(player.statistics.sng.totalWonGame);
          await Sys.Game.Sng.Texas.Services.PlayerServices.update(player.id, {
            statistics: player.statistics,
          });

          room.gameWinners.push({
            playerId: winplr.id,
            playerName: winplr.playerName,
            amount: +parseFloat(winAmount).toFixed(2),
            hand: winplr.cards,
            bestCards: winplr.hand.bestCards,
            winningType: winplr.hand.name,
            rank: winplr.hand.rank,
            chips: parseFloat(winplr.chips),
            winnerSeatIndex: winplr.seatIndex,
            sidePotPlayerIndex: sidePotPlayerSeatIndex,
            sidePotPlayerId: room.game.gamePot[h].sidePotPlayerID, // Add for Testing
            rackAmount: 0,
          });
        }
      }

      console.log(
        " room.game.gameMainPot :",
        room.game.gameMainPot,
        room.game.gameNumber
      );
      // Check Main Port Winner
      if (room.game.gameMainPot > 0) {
        // let minPotWinner = [];
        let lastPlayerCount = 0;
        let checkWinerPlayerIndex = [];
        let winnerHands = [];
        for (let k = 0; k < room.players.length; k += 1) {
          if (
            room.players[k].folded === false &&
            room.players[k].allIn === false &&
            room.players[k].status === "Playing"
          ) {
            lastPlayerCount++;
          }
          if (
            room.players[k].folded === false &&
            room.players[k].allIn === false &&
            room.players[k].status === "Playing"
          ) {
            let hand = Sys.Poker.solve(
              room.game.board.concat(room.players[k].cards)
            );
            checkWinerPlayerIndex.push({
              index: k,
              hand: hand,
            });
            winnerHands.push(hand);
          }
        }

        let PokerWinnerResult = Sys.Poker.winners(winnerHands);
        console.log(
          "No Of Winners :",
          PokerWinnerResult.length,
          room.game.gameNumber
        );

        let winplr, winAmount, winAmountPart, winTotalAmount;
        winTotalAmount = +parseFloat(room.game.gameMainPot).toFixed(4);
        winAmountPart = +parseFloat(
          parseFloat(room.game.gameMainPot) /
            parseFloat(PokerWinnerResult.length)
        ).toFixed(4);

        console.log("Main Pot Winner : ", PokerWinnerResult.length);
        console.log("lastPlayerCount : ", lastPlayerCount);

        if (PokerWinnerResult.length == 1 && lastPlayerCount == 1) {
          let index = 0;
          for (let i = 0; i < PokerWinnerResult.length; i++) {
            for (let k = 0; k < checkWinerPlayerIndex.length; k++) {
              if (
                JSON.stringify(checkWinerPlayerIndex[k].hand.cards) ==
                JSON.stringify(PokerWinnerResult[i].cards)
              ) {
                console.log("POKER WINNER :", checkWinerPlayerIndex[k].index);
                winplr = room.players[checkWinerPlayerIndex[k].index];
                winplr.hand = checkWinerPlayerIndex[k].hand;
                let bestCards = [];
                for (
                  let f = 0;
                  f < checkWinerPlayerIndex[k].hand.cards.length;
                  f++
                ) {
                  bestCards.push(
                    checkWinerPlayerIndex[k].hand.cards[f].value +
                      checkWinerPlayerIndex[k].hand.cards[f].suit.toUpperCase()
                  );
                }
                console.log("BestCards 3->", bestCards, room.game.gameNumber);
                winplr.hand.bestCards = bestCards;
                index = checkWinerPlayerIndex[k].index;
              }
            }
          }

          if (room.game.status == "ForceFinishedFolded") {
            room.game.gameRevertPoint.push({
              playerID: winplr.id,
              amount: winTotalAmount,
              playerIndex: index,
              forcefinishfolded: true,
            });
          } else {
            room.game.gameRevertPoint.push({
              playerID: winplr.id,
              amount: winTotalAmount,
              playerIndex: index,
              forcefinishfolded: false,
            });
          }
        } else {
          // Save winner
          for (let s = 0; s < PokerWinnerResult.length; s += 1) {
            if (PokerWinnerResult.length == winnerHands.length) {
              console.log("ALL Normal Player Winners", room.game.gameNumber);
              winplr = room.players[checkWinerPlayerIndex[s].index];
              winplr.hand = checkWinerPlayerIndex[s].hand;

              let bestCards = [];
              for (
                let f = 0;
                f < checkWinerPlayerIndex[s].hand.cards.length;
                f++
              ) {
                bestCards.push(
                  checkWinerPlayerIndex[s].hand.cards[f].value +
                    checkWinerPlayerIndex[s].hand.cards[f].suit.toUpperCase()
                );
              }
              winplr.hand.bestCards = bestCards;
            } else {
              for (let k = 0; k < checkWinerPlayerIndex.length; k++) {
                if (
                  JSON.stringify(checkWinerPlayerIndex[k].hand.cards) ==
                  JSON.stringify(PokerWinnerResult[s].cards)
                ) {
                  winplr = room.players[checkWinerPlayerIndex[k].index];
                  winplr.hand = checkWinerPlayerIndex[k].hand;

                  let bestCards = [];
                  for (
                    let f = 0;
                    f < checkWinerPlayerIndex[k].hand.cards.length;
                    f++
                  ) {
                    bestCards.push(
                      checkWinerPlayerIndex[k].hand.cards[f].value +
                        checkWinerPlayerIndex[k].hand.cards[
                          f
                        ].suit.toUpperCase()
                    );
                  }
                  winplr.hand.bestCards = bestCards;
                }
              }
            }

            if (s == PokerWinnerResult.length - 1) {
              winAmount = winTotalAmount;
            } else {
              winAmount = winAmountPart;
            }

            winTotalAmount = winTotalAmount - winAmountPart;
            winplr.chips += parseFloat(winAmount);
            // Update Player Statistics

            let player =
              await Sys.Game.Sng.Texas.Services.PlayerServices.getById(
                winplr.id
              );
            player.statistics.sng.totalWonGame++;
            player.statistics.sng.totalLoseGame =
              parseInt(player.statistics.sng.noOfPlayedGames) -
              parseInt(player.statistics.sng.totalWonGame);
            await Sys.Game.Sng.Texas.Services.PlayerServices.update(player.id, {
              statistics: player.statistics,
            });
            room.gameWinners.push({
              playerId: winplr.id,
              playerName: winplr.playerName,
              amount: +parseFloat(winAmount).toFixed(2),
              hand: winplr.cards,
              bestCards: winplr.hand.bestCards,
              winningType: winplr.hand.name,
              rank: winplr.hand.rank,
              chips: parseFloat(winplr.chips),
              winnerSeatIndex: winplr.seatIndex,
              sidePotPlayerIndex: -1, // main Port index,
              rackAmount: 0,
            });
          }
        }
      }

      console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
      console.log("Game Winner :", room.gameWinners, room.game.gameNumber);
      console.log(
        "Game RevertPoint :",
        room.game.gameRevertPoint,
        room.game.gameNumber
      );
      console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
    } catch (e) {
      console.log("Error in checkForWinner :", e);
      return new Error(e);
    }
  },

  agentsUpdate: async function (entry_fee, player, acton, tournamentId) {
    try {
      let entry_feeTotal_amount = entry_fee;
      let agentId = player.agentId;
      let action = acton;
      let commission = 0;
      let commitionValue = 0;
      let finalCommision = 0;
      let agentLevel = {};
      if (player.agentRole == "admin" || !agentId) {
        agentLevel.level = 1;
      } else {
        agentLevel =
          await Sys.Game.Common.Services.agentServices.getSingleAgentData(
            { _id: mongoose.Types.ObjectId(agentId) },
            { level: 1 }
          );
      }

      for (let index = 0; index < agentLevel.level; index++) {
        let agent =
          await Sys.Game.Common.Services.agentServices.getSingleAgentData(
            { _id: mongoose.Types.ObjectId(agentId) },
            null,
            null,
            [
              "chips",
              "id",
              "parentId",
              "level",
              "commission",
              "username",
              "agentRole",
            ]
          );
        if (agent) {
          if (agent.level == agentLevel.level) {
            finalCommision = agent.commission;
          } else {
            finalCommision = agent.commission - commission;
          }
          commitionValue = (entry_feeTotal_amount * finalCommision) / 100;
          let traNumber = +new Date();
          let updateReport =
            await Sys.Game.Reguler.Texas.Services.ChipsServices.createAgentTransaction(
              {
                user_id: agentId,
                rackFromId: player.uniqId,
                rackFrom: "player",
                totalRack: eval(parseFloat(commitionValue).toFixed(4)),
                rackPercent: finalCommision,
                username: agent.username ? agent.username : "",
                receiverName: player.uniqId,
                chips: parseFloat(commitionValue),
                providerEmail: agent.email,
                category: acton == "register" ? "credit" : "debit",
                type: acton == "register" ? "deposit" : "deduct",
                gameNumber: tournamentId,
                remark:
                  acton == "register"
                    ? "Tournament Entry Fee For " + player.uniqId
                    : acton == "checkRegularTournamentStatus"
                    ? "Tournament cancel return Entry Fee on " + player.uniqId
                    : "Return Entry Fee on tournament leave on " +
                      player.uniqId,
                gameId: tournamentId,
                transactionNumber:
                  acton == "register" ? "DEP-" + traNumber : "DE-" + traNumber,
                beforeBalance: agent.rake_chips,
                afterBalance:
                  acton == "register"
                    ? parseFloat(agent.rake_chips + parseFloat(commitionValue))
                    : parseFloat(agent.rake_chips - parseFloat(commitionValue)),
                isTournament: "true",
                status: "success",
                rakeChips: true,
              }
            );

          await Sys.Game.Common.Services.agentServices.updateAgentData(
            { _id: mongoose.Types.ObjectId(agentId) },
            {
              rake_chips:
                action == "register"
                  ? agent.rake_chips + parseFloat(commitionValue)
                  : agent.rake_chips - parseFloat(commitionValue),
            }
          );
          if (agent.level == 2) {
            agentId = agent.parentId;
            commission = agent.commission;
            finalCommision = 100 - commission;
            commitionValue = (entry_feeTotal_amount * finalCommision) / 100;
            let traNumber = +new Date();
            let admin =
              await Sys.Game.Common.Services.UserServices.getSingleUserData({
                _id: mongoose.Types.ObjectId(agent.parentId),
              });
            let updateReport =
              await Sys.Game.Reguler.Texas.Services.ChipsServices.createAgentTransaction(
                {
                  user_id: agentId,
                  username: player.uniqId,
                  rackFrom: "player",
                  rackFromId: player.uniqId,
                  rackPercent: finalCommision,
                  totalRack: eval(parseFloat(commitionValue).toFixed(4)),
                  providerEmail: admin.email,
                  receiverId: player.uniqId,
                  receiverName: player.uniqId,
                  chips: parseFloat(commitionValue),
                  category: action == "register" ? "credit" : "debit",
                  type: action == "register" ? "deposit" : "deduct",
                  gameNumber: tournamentId,
                  remark:
                    action == "register"
                      ? "Tournament Entry Fee For " + player.uniqId
                      : "Return Entry Fee on tournament leave on " +
                        player.uniqId,
                  gameId: tournamentId,
                  transactionNumber:
                    acton == "register"
                      ? "DEP-" + traNumber
                      : "DE-" + traNumber,
                  beforeBalance: admin.rake_chips,
                  afterBalance:
                    action == "register"
                      ? parseFloat(
                          admin.rake_chips + parseFloat(commitionValue)
                        )
                      : parseFloat(
                          admin.rake_chips - parseFloat(commitionValue)
                        ),
                  isTournament: "true",
                  rakeChips: true,
                }
              );

            await Sys.Game.Common.Services.UserServices.updateUserData(
              { _id: mongoose.Types.ObjectId(agentId) },
              {
                rake_chips:
                  action == "register"
                    ? admin.rake_chips + parseFloat(commitionValue)
                    : admin.rake_chips - parseFloat(commitionValue),
              }
            );
            break;
          }
          agentId = agent.parentId;
          commission = agent.commission;
        } else {
          let admin =
            await Sys.Game.Common.Services.UserServices.getSingleUserData({
              _id: mongoose.Types.ObjectId(agentId),
            });
          let traNumber = +new Date();
          let updateReport =
            await Sys.Game.Reguler.Texas.Services.ChipsServices.createAgentTransaction(
              {
                user_id: agentId,
                rackToId: agentId,
                username: player.uniqId,
                rackFrom: "player",
                rackFromId: player.uniqId,
                rackTo: "admin",
                rackPercent: 100,
                totalRack: eval(parseFloat(entry_feeTotal_amount).toFixed(4)),
                username: "admin",
                receiverId: player.uniqId,
                receiverName: player.username,
                chips: parseFloat(entry_feeTotal_amount),
                category: action == "register" ? "credit" : "debit",
                type: action == "register" ? "deposit" : "deduct",
                gameNumber: tournamentId,
                remark:
                  action == "register"
                    ? "Tournament Entry Fee For " + player.uniqId
                    : "Return Entry Fee on tournament leave on " +
                      player.uniqId,
                gameId: tournamentId,
                transactionNumber:
                  acton == "register" ? "DEP-" + traNumber : "DE-" + traNumber,
                beforeBalance: admin.rake_chips,
                afterBalance:
                  action == "register"
                    ? parseFloat(
                        admin.rake_chips + parseFloat(entry_feeTotal_amount)
                      )
                    : parseFloat(
                        admin.rake_chips - parseFloat(entry_feeTotal_amount)
                      ),
                isTournament: "true",
                rakeChips: true,
              }
            );
          await Sys.Game.Common.Services.UserServices.updateUserData(
            { _id: mongoose.Types.ObjectId(agentId) },
            {
              rake_chips:
                action == "register"
                  ? admin.rake_chips + parseFloat(entry_feeTotal_amount)
                  : admin.rake_chips - parseFloat(entry_feeTotal_amount),
            }
          );
          break;
        }
      }
    } catch (e) {
      console.log("Error in RackDeduction Update", e);
      return new Error(e);
    }
  },
  testWinner: async function () {
    try {
      let hand1 = {
        player: ["AH", "8D"],
        board: ["6D", "5S", "JS", "3H", "5C"],
        cards: ["6D", "5S", "JS", "3H", "5C", "AH", "8D"],
      };

      let hand2 = {
        player: ["KC", "4D"],
        board: ["6D", "5S", "JS", "3H", "5C"],
        cards: ["6D", "5S", "JS", "3H", "5C", "KC", "4D"],
      };

      let hand3 = {
        player: ["2D", "5D"],
        board: ["6D", "5S", "JS", "3H", "5C"],
        cards: ["6D", "5S", "JS", "3H", "5C", "2D", "5D"],
      };

      let PokerWinnnerHands = [];

      let hand = Sys.Poker.solve(hand1.cards);
      PokerWinnnerHands.push(hand);
      hand = Sys.Poker.solve(hand2.cards);
      PokerWinnnerHands.push(hand);
      hand = Sys.Poker.solve(hand3.cards);
      PokerWinnnerHands.push(hand);
      // console.log("poker hands winner", PokerWinnnerHands);
      let PokerWinnerResult = Sys.Poker.winners(PokerWinnnerHands);

      // console.log("result", PokerWinnerResult, PokerWinnerResult.length);
    } catch (e) {
      console.log("Error: ", e);
    }
  },

  revertPoint: async function (room, isFolded) {
    console.log("folded----", room?.id,isFolded);
    // Send Revert Point to Player
    let tournament =
      await Sys.Game.Common.Services.sngTournamentServices.getById(
        room.tournament
      );
    for (let h = 0; h < room.game.gameRevertPoint.length; h += 1) {
      if (room.game.gameRevertPoint[h].amount > 0) {
        let winplr = room.players[room.game.gameRevertPoint[h].playerIndex];
        let winAmount = room.game.gameRevertPoint[h].amount;
        for (let w = 0; w < room.players.length; w += 1) {
          if (room.players[w].id == room.game.gameRevertPoint[h].playerID) {            
            let traNumber = +new Date();

            let transactionDataWinData = {
              user_id: room.game.gameRevertPoint[h].playerID,
              username: room.players[w].playerName,
              gameId: room.game.id,
              gameNumber: room.game.gameNumber,
              chips: parseFloat(room.game.gameRevertPoint[h].amount),
              bet_amount: +room.game.roundBets[w],
              afterBalance: parseFloat(
                parseFloat(
                  room.players[room.game.gameRevertPoint[h].playerIndex].chips
                ) + parseFloat(room.game.gameRevertPoint[h].amount)
              ),
              previousBalance: parseFloat(
                parseFloat(
                  room.players[room.game.gameRevertPoint[h].playerIndex].chips
                ) + parseFloat(room.game.roundBets[w])
              ),
              category: "credit",
              transactionNumber: "DEP-" + traNumber,
              type: "winner",
              remark: "Winner for game  in revert point",
              uniqId: room.players[w].uniqId,
              sessionId:
                tournament.playersSestionIds[
                  tournament.players.indexOf(
                    room.game.gameRevertPoint[h].playerID
                  )
                ],
            };
            // console.log(transactionDataWinData);
            await Sys.Game.CashGame.Texas.Services.ChipsServices.insertData(
              transactionDataWinData
            );
          }
        }
        // rack update
        winplr.chips = parseFloat(winplr.chips);
        winplr.chips += winAmount;

        let dataObj = {
          playerId: winplr.id,
          playerName: winplr.playerName,
          amount: parseFloat(winAmount),
          chips: parseFloat(winplr.chips),
          winnerSeatIndex: winplr.seatIndex,
          sidePotPlayerIndex: -1, // main Port index,
          forcefinishfolded: room.game.gameRevertPoint[h].forcefinishfolded,
          roomId: room.id,
        };
        // console.log(
        //   "revertpoint in playerProcess",
        //   dataObj,
        //   room.game.gameNumber
        // );
        //Add revertpoint amount into player winningarray  @chetan
        for (let w = 0; w < room.gameWinners.length; w += 1) {
          if (
            room.game.gameRevertPoint[h].playerID ==
            room.gameWinners[w].playerId
          ) {
            room.gameWinners[w].chips += parseFloat(
              room.game.gameRevertPoint[h].amount
            );
          }
        }

        //console.log("revertpoint player", room.game.gameRevertPoint);
        //console.log("room winners", room.gameWinners);
        // console.log("revert point win amount", winAmount);
        // console.log("final wining amount sum", winplr.chips);
        // console.log(
        //   "<=> Game RevertPoint Broadcast || Texas GAME-NUMBER [" +
        //     room.game.gameNumber +
        //     "] || RevertPoint : ",
        //   dataObj
        // );
        if (isFolded == true) {
          // console.log(
          //   "isFolded revertpoint check",
          //   dataObj,
          //   room.game.gameNumber
          // );

          if (dataObj.forcefinishfolded == true) {           
            // console.log(
            //   "forcefinishfolded gameWinner chipss after rack",
            //   room.gameWinners,
            //   dataObj,
            //   room.game.gameNumber
            // );
            Sys.Io.of(Sys.Config.Namespace.CashSngTexas)
              .to(room.id)
              .emit("RevertPointFolded", dataObj);
            room.gameWinners.pop();
            // console.log(
            //   "game winners array after pop",
            //   room.gameWinners,
            //   room.game.gameNumber
            // );
          } else {
            Sys.Io.of(Sys.Config.Namespace.CashSngTexas)
              .to(room.id)
              .emit("RevertPointFolded", dataObj);
          }
        } else {
          // console.log("reveertpoint in......", room.game.gameNumber);
          Sys.Io.of(Sys.Config.Namespace.CashSngTexas)
            .to(room.id)
            .emit("RevertPoint", dataObj);
        }

        if (room.game.gameMainPot > 0) {
          room.game.gameMainPot -= parseFloat(
            parseFloat(room.game.gameRevertPoint[h].amount).toFixed(4)
          );
        }

        // console.log(
        //   "revertpoint after assigning through revertpoint function",
        //   room.game.gameRevertPoint,
        //   room.game.gameNumber
        // );
      }
    }
    room.game.gameRevertPoint = [];
  },
  checkForTournamentWinner: async function (room) {
    try {
      console.log("tournament room final", room?.id);
      // console.log(
      //   "*** Room Check For Tournament Winner || Texas ROOM-ID [" +
      //     room.id +
      //     "] ***"
      // );      
      let tournamentWinners = [];

      // Push First Winner
      for (let i = 0; i < room.players.length; i++) {
        if (room.players[i].status == "Playing") {
          tournamentWinners.push({
            playerId: room.players[i].id,
            username: room.players[i].playerName,
            avatar: room.players[i].avatar,
            winningChips: 0,
          });
        }
      }
      // console.log("tournamentWinners :", tournamentWinners);
      // console.log(
      //   "tournamentWinners :",
      //   room.gameLosers,
      //   room.gameLosers.length,
      //   room.gameLosers.length - 1,
      //   room.gameLosers.length - 2
      // );
      // Push Second & Third Winner
      for (
        let i = room.gameLosers.length - 1;
        i >= room.gameLosers.length - 2;
        i--
      ) {
        // console.log("count", i);
        tournamentWinners.push({
          playerId: room.gameLosers[i].id,
          username: room.gameLosers[i].playerName,
          avatar: room.gameLosers[i].avatar,
          winningChips: 0,
        });
      }
      // console.log("tournamentWinners :", tournamentWinners);

      let sngTournament =
        await Sys.Game.Sng.Texas.Services.TournamentServices.getById(
          room.tournament
        );
      for (let i = 0; i < sngTournament.players.length; i++) {
        let player =
          await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(
            sngTournament.players[i]
          );
        if (player) {
          if (sngTournament.isCashGame == true) {
            await module.exports.agentsUpdate(
              sngTournament.entry_fee,
              player,
              "register",
              room.tournament
            );
          }
          // sngTournament.tournamentTotalChips = parseFloat(parseFloat(sngTournament.tournamentTotalChips)-parseFloat(sngTournament.entry_fee));
        } else {
          console.log("player data not found");
          return;
        }
      }

      if (sngTournament instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "No Tournament Found!.",
          statusCode: 400,
        };
      }
      let prizePool =
        await Sys.Game.Sng.Texas.Services.PricePoolServices.getPricepoolData();
      if (prizePool instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "No Price Pool Found!.",
          statusCode: 400,
        };
      }

      // Send Player Chips

      if (sngTournament.isFreeRoll == true) {
        for (let i = 0; i < tournamentWinners.length; i++) {
          let player = await Sys.Game.Sng.Texas.Services.PlayerServices.getById(
            tournamentWinners[i].playerId
          );
          let adminDeductionChips = 0;
          if (i == 0) {
            tournamentWinners[i].winningChips = +parseFloat(
              prizePool.fr_winner
            ).toFixed(4);
            if (sngTournament.isCashGame == true) {
              adminDeductionChips = +parseFloat(prizePool.fr_winner).toFixed(4);
            }
          }
          if (i == 1) {
            tournamentWinners[i].winningChips = +parseFloat(
              prizePool.fr_firstRunnerUp
            ).toFixed(4);
            if (sngTournament.isCashGame == true) {
              adminDeductionChips = +parseFloat(
                prizePool.fr_firstRunnerUp
              ).toFixed(4);
            }
          }
          if (i >= 2) {
            tournamentWinners[i].winningChips = +parseFloat(
              prizePool.fr_secondRunnerUp
            ).toFixed(4);
            if (sngTournament.isCashGame == true) {
              adminDeductionChips = +parseFloat(
                prizePool.fr_secondRunnerUp
              ).toFixed(4);
            }
          }

          // deduct admin chips if cashgame
          if (sngTournament.isCashGame == true && adminDeductionChips > 0) {
            let superAdmin =
              await Sys.Game.Common.Services.UserServices.getSingleUserData({
                isSuperAdmin: true,
              });
            // console.log("superAdmin", superAdmin);
            // console.log("superadmin deduct pay", adminDeductionChips);
            await Sys.Game.Common.Services.UserServices.updateUserData(
              { _id: superAdmin.id },
              {
                chips: eval(
                  parseFloat(
                    parseFloat(superAdmin.chips) -
                      parseFloat(adminDeductionChips)
                  ).toFixed(4)
                ),
              }
            );
            let traNumber = +new Date();
            let updateReport =
              await Sys.Game.Reguler.Texas.Services.ChipsServices.createAgentTransaction(
                {
                  user_id: superAdmin.id,
                  username: "admin",
                  receiverId: player.uniqId,
                  receiverName: player.username,
                  chips: parseFloat(adminDeductionChips),
                  category: "debit",
                  type: "deduct",
                  gameNumber: sngTournament._id,
                  remark:
                    "free roll sng tournament winning amount to " +
                    player.username,
                  gameId: sngTournament._id,
                  transactionNumber: "DE-" + traNumber,
                  beforeBalance: superAdmin.chips,
                  afterBalance: parseFloat(
                    superAdmin.chips - adminDeductionChips
                  ),
                  isTournament: "true",
                  adminChips: true,
                }
              );
          }

            await Sys.App.Services.PlayerServices.FindOneUpdatePlayerData({_id : player.id}, { $inc: {chips: tournamentWinners[i].winningChips} },{new : true});

          // add chips in player account
          // let updatedPlayer =
          //   await Sys.Game.Sng.Texas.Services.PlayerServices.update(
          //     tournamentWinners[i].playerId,
          //     {
          //       chips: parseFloat(
          //         player.chips + tournamentWinners[i].winningChips
          //       ).toFixed(4),
          //     }
          //   );
          // console.log("updated player", updatedPlayer);
          let traNumber = +new Date();
          let sessionData = {
            sessionId:
              sngTournament.playersSestionIds[
                sngTournament.players.indexOf(player._id)
              ],
            uniqId: player.uniqId,
            username: player.username,
            chips: tournamentWinners[i].winningChips,
            beforeBalance: player.chips,
            previousBalance: player.chips,
            afterBalance: parseFloat(
              player.chips + parseFloat(tournamentWinners[i].winningChips)
            ),
            type: "leave",
            category: "credit",
            user_id: player._id,
            remark: "SNG tournament winning amount",
            isTournament: "true",
            transactionNumber: "DEP-" + traNumber,
            gameId: sngTournament._id,
          };
          await Sys.Game.Common.Services.ChipsServices.insertData(sessionData);
        }
      } else if (
        sngTournament.isFreeRoll == false &&
        sngTournament.pricePoolType == "custom"
      ) {
        for (let i = 0; i < tournamentWinners.length; i++) {
          let player = await Sys.Game.Sng.Texas.Services.PlayerServices.getById(
            tournamentWinners[i].playerId
          );
          let adminDeductionChips = 0;
          if (i == 0) {
            tournamentWinners[i].winningChips = +parseFloat(
              prizePool.cust_winner
            ).toFixed(4);
            if (sngTournament.isCashGame == true) {
              adminDeductionChips = +parseFloat(prizePool.cust_winner).toFixed(
                4
              );
            }
          }
          if (i == 1) {
            tournamentWinners[i].winningChips = +parseFloat(
              prizePool.cust_firstRunnerUp
            ).toFixed(4);
            if (sngTournament.isCashGame == true) {
              adminDeductionChips = +parseFloat(
                prizePool.cust_firstRunnerUp
              ).toFixed(4);
            }
          }
          if (i >= 2) {
            tournamentWinners[i].winningChips = +parseFloat(
              prizePool.cust_secondRunnerUp
            ).toFixed(4);
            if (sngTournament.isCashGame == true) {
              adminDeductionChips = +parseFloat(
                prizePool.cust_secondRunnerUp
              ).toFixed(4);
            }
          }

          // deduct admin chips if cashgame
          if (sngTournament.isCashGame == true && adminDeductionChips > 0) {
            let superAdmin =
              await Sys.Game.Common.Services.UserServices.getSingleUserData({
                isSuperAdmin: true,
              });
            // console.log("superAdmin", superAdmin);
            // console.log("superadmin deduct pay", adminDeductionChips);
            await Sys.Game.Common.Services.UserServices.updateUserData(
              { _id: superAdmin.id },
              {
                chips: eval(
                  parseFloat(
                    parseFloat(superAdmin.chips) -
                      parseFloat(adminDeductionChips)
                  ).toFixed(4)
                ),
              }
            );
            let traNumber = +new Date();
            let updateReport =
              await Sys.Game.Reguler.Texas.Services.ChipsServices.createAgentTransaction(
                {
                  user_id: superAdmin.id,
                  username: "admin",
                  receiverId: player.uniqId,
                  receiverName: player.username,
                  chips: parseFloat(adminDeductionChips),
                  category: "debit",
                  type: "deduct",
                  gameNumber: sngTournament._id,
                  remark:
                    "Paid sng tournament winning amount to " + player.username,
                  gameId: sngTournament._id,
                  transactionNumber: "DE-" + traNumber,
                  beforeBalance: superAdmin.chips,
                  afterBalance: parseFloat(
                    superAdmin.chips - adminDeductionChips
                  ),
                  isTournament: "true",
                  adminChips: true,
                }
              );
          }
          
            await Sys.App.Services.PlayerServices.FindOneUpdatePlayerData({_id : player.id}, { $inc: {chips: tournamentWinners[i].winningChips} },{new : true});

          // add chips in player account
          // let updatedPlayer =
          //   await Sys.Game.Sng.Texas.Services.PlayerServices.update(
          //     tournamentWinners[i].playerId,
          //     {
          //       chips: parseFloat(
          //         player.chips + tournamentWinners[i].winningChips
          //       ).toFixed(4),
          //     }
          //   );
          // console.log("updated player", updatedPlayer);
          let traNumber = +new Date();
          let sessionData = {
            sessionId:
              sngTournament.playersSestionIds[
                sngTournament.players.indexOf(player._id)
              ],
            uniqId: player.uniqId,
            username: player.username,
            chips: tournamentWinners[i].winningChips,
            beforeBalance: player.chips,
            previousBalance: player.chips,
            afterBalance: parseFloat(
              player.chips + parseFloat(tournamentWinners[i].winningChips)
            ),
            type: "leave",
            category: "credit",
            user_id: player._id,
            remark: "SNG tournament winning amount",
            isTournament: "true",
            transactionNumber: "DEP-" + traNumber,
            gameId: sngTournament._id,
          };
          await Sys.Game.Common.Services.ChipsServices.insertData(sessionData);
        }
      } else {
        let prizePoolTotal = eval(
          parseFloat(sngTournament.buy_in * sngTournament.max_players).toFixed(
            4
          )
        );
        let total = sngTournament.tournamentTotalChips;
        for (let i = 0; i < tournamentWinners.length; i++) {
          let player = await Sys.Game.Sng.Texas.Services.PlayerServices.getById(
            tournamentWinners[i].playerId
          );
          if (i == 0) {
            tournamentWinners[i].winningChips = eval(
              parseFloat(
                parseFloat(total * parseFloat(prizePool.winner)) / 100
              ).toFixed(4)
            );
            sngTournament.tournamentTotalChips =
              sngTournament.tournamentTotalChips -
              tournamentWinners[i].winningChips;
            // console.log("win",i, winningPrise, sngTournament.tournamentTotalChips)
          }
          if (i == 1) {
            tournamentWinners[i].winningChips = eval(
              parseFloat(
                parseFloat(total * parseFloat(prizePool.firstRunnerUp)) / 100
              ).toFixed(4)
            );
            sngTournament.tournamentTotalChips =
              sngTournament.tournamentTotalChips -
              tournamentWinners[i].winningChips;
            // console.log("win",i,  winningPrise, sngTournament.tournamentTotalChips)
          }
          if (i >= 2) {
            tournamentWinners[i].winningChips = eval(
              parseFloat(
                parseFloat(total * parseFloat(prizePool.secondRunnerUp)) / 100
              ).toFixed(4)
            );
            sngTournament.tournamentTotalChips =
              sngTournament.tournamentTotalChips -
              tournamentWinners[i].winningChips;

            // console.log("win", i, winningPrise, sngTournament.tournamentTotalChips)
          }
          // console.log("winningPrise ->",winningPrise)
          // tournamentWinners[i].winningChips = winningPrise;
            await Sys.App.Services.PlayerServices.FindOneUpdatePlayerData({_id : player.id}, { $inc: {chips: tournamentWinners[i].winningChips} },{new : true});

          // await Sys.Game.Sng.Texas.Services.PlayerServices.update(
          //   tournamentWinners[i].playerId,
          //   {
          //     chips: eval(
          //       parseFloat(
          //         player.chips + tournamentWinners[i].winningChips
          //       ).toFixed(4)
          //     ),
          //   }
          // );
          let traNumber = +new Date();
          let sessionData = {
            sessionId:
              sngTournament.playersSestionIds[
                sngTournament.players.indexOf(player._id)
              ],
            uniqId: player.uniqId,
            username: player.username,
            chips: tournamentWinners[i].winningChips,
            beforeBalance: player.chips,
            previousBalance: player.chips,
            afterBalance: parseFloat(
              player.chips + parseFloat(tournamentWinners[i].winningChips)
            ),
            type: "leave",
            category: "credit",
            user_id: player._id,
            remark: "game left",
            isTournament: "true",
            transactionNumber: "DEP-" + traNumber,
            gameId: sngTournament._id,
          };
          await Sys.Game.Common.Services.ChipsServices.insertData(sessionData);
        }
      }
     
      roomUpdated = Sys.Game.Sng.Texas.Services.RoomServices.update(room);
      await Sys.Game.Sng.Texas.Services.TournamentServices.updateTourData(
        { _id: room.tournament },
        {
          status: "Finished",
          tournamentWinners: tournamentWinners,
          tournamentTotalChips: parseFloat(
            sngTournament.tournamentTotalChips
          ).toFixed(4),
        }
      );
      await Sys.Game.Sng.Texas.Services.playerGameHistoryServices.updatePlayerStatus(
        tournamentWinners[0].playerId,
        "Finished"
      );
      // await Sys.Game.Sng.Texas.Services.PlayerServices.update(player.id, { chips: chips });
      console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
      console.log("Tournament Room Winners :", tournamentWinners);
      console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");

      Sys.Io.of(Sys.Config.Namespace.CashSngTexas)
        .to(room.id)
        .emit("SngTournamentFinished", {
          winners: tournamentWinners,
          roomId: room.id,
        });

      // send tournament list update
      Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTournamentListUpdate(sngTournament._id,'sng');
      // send player profile update
      tournamentWinners.forEach(async (winner) => {
        Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(winner.playerId);
      });
    } catch (e) {
      console.log("Error in checkForWinner :", e);
      return new Error(e);
    }
  }
};
