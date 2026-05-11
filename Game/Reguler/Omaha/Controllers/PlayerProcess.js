const Sys = require('../../../../Boot/Sys');

module.exports = {

  progress: async function (room) {
    try {
      let self = this;

      if (room.game) {
        const checkWinnerResult = await self.checkForEndOfRound(room);
        if (checkWinnerResult === true || ["ForceFinishedFolded", "ForceFinishedAllIn"].includes(room.game.status)) {
          clearTimeout(Sys.Timers[room.id]);
          clearInterval(Sys.Timers[room.id]);
          console.log("change player turn",room.game.status," ",room.status," ",room.game.gameNumber);
          await self.changePlayerTurn(room);
          console.log("room.game bets",room.game.bets," ",room.game.gameNumber);
          for (i = 0; i < room.game.bets.length; i += 1) {
            room.game.pot += parseFloat(room.game.bets[i], 10);
            room.game.roundBets[i] += parseFloat(room.game.bets[i], 10);
          }
          room.game.pot = +parseFloat(room.game.pot).toFixed(2);
          console.log("************room.game.pot***********",room.game.pot,room.game.status,room.status);
          // Save Sidepot Data;
          const sidePot = await room.game.getSidePotAmount(room); // Save Data
          console.log("<=> Side Pot ||  Omaha GAME-NUMBER [" +room.game.gameNumber +"] || Player SidePot : ",sidePot);
          const turnBetData = room.getPreviousPlayerAction();
          if (room.game.status == "ForceFinishedAllIn") {
            console.log(
              "----------ForceFinishedAllIn--------------------------",
              room.game.gameNumber,
              room.game.status,
              room.status,
              room.game.roundName
            );

            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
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
            const playersCards = [];
            for (let i in room.players) {
              // show cards to all players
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
            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
            .to(room.id)
            .emit("GameFinishedPlayersCards", {
              playersCards: playersCards,
              roomId: room.id,
            });

            let roundFinishTime = Sys.Helper.Poker.getRoundFinishTime(room.getPreviousPlayerAction().action)
            switch (room.game.roundName) {
              case "Preflop":
                room.game.deck.pop();
                for (i = 0; i < 5; i += 1) {
                  if (i >= 3) {
                    room.game.deck.pop(); //Burn a card
                  }
                  room.game.board.push(room.game.deck.pop());
                }
                console.log("**********room.game.board**********",room.game.board);
                await self.checkForWinner(room);
                await self.revertPoint(room, false);
                const tempBoardThree = [...room.game.board.slice(0, 3)];
                room.game.roundName = "Flop";
                Sys.Timers[room.id] = setTimeout(
                  async function (room) {
                    try {
                      const dataObj = {
                        roundStarted: room.game.roundName,
                        cards: tempBoardThree,
                        potAmount: room.game.pot,
                      };
                      console.log(
                        "<=> Game Round Complete Broadcast ||  Omaha GAME-NUMBER [" +
                          room.game.gameNumber +
                          "] || RoundComplete : ",
                        dataObj
                      );
                      Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                        .to(room.id)
                        .emit("RoundComplete", {
                          roundStarted: room.game.roundName,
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
                          try {
                            const tempBoardFour = [...room.game.board.slice(0, 4)];
                            room.game.roundName = "Turn";
                            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                              .to(room.id)
                              .emit("RoundComplete", {
                                roundStarted: room.game.roundName,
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
                                try {
                                  room.game.roundName = "Showdown";
                                  room.game.bets.splice(0, room.game.bets.length);
                                  room.currentPlayer = undefined;
                                  room.game.status = "Finished AllIn";
                                  Sys.Game.Reguler.Omaha.Controllers.RoomProcess.gameFinished(
                                    room,
                                    sidePot
                                  );
                                } catch (error) {
                                  console.error(`Error while processing the turn of the player 3 ${room?.id}`,error);
                                }
                              },
                              1000,
                              room
                            );
                          } catch (error) {
                            console.error(`Error while processing the turn of the player 2 ${room?.id}`,error);
                          }
                        },
                        1500,
                        room
                      );
                    } catch (error) {
                      console.error(`Error while processing the turn of the player 1 ${room?.id}`,error);
                    }
                  },
                  roundFinishTime + 1000,
                  room
                );
                break;
              case "Flop":
                for (let i = 0; i < 2; i++) {
                  room.game.deck.pop(); // Burn a card
                  room.game.board.push(room.game.deck.pop());
                }
                console.log("**********room.game.board**********",room.game.board);
                await self.checkForWinner(room);
                await self.revertPoint(room, false);
                const tempBoardFour = [...room.game.board.slice(0, 4)];
                room.game.roundName = "Turn";
                Sys.Timers[room.id] = setTimeout(
                  async function (room) {
                   try {
                    console.log("tempBoardFour :", tempBoardFour);
                    console.log("Flop round complete room.game.gameMainPot: ",room.game.gameMainPot);

                    Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
                    .to(room.id)
                    .emit("RoundComplete", {
                      roundStarted: room.game.roundName,
                      // cards: room.game.board, // shubh
                      cards: tempBoardFour, // shubh
                      potAmount: room.game.pot,
                      PlayerSidePot: {
                        sidePot: sidePot,
                        mainPot: +room.game.gameMainPot.toFixed(2),
                      },
                      roomId: room.id,
                    });

                    Sys.Timers[room.id] = setTimeout(
                      async function (room) {
                        try {
                          room.game.roundName = "Showdown";
                          room.game.bets.splice(0, room.game.bets.length);
                          room.currentPlayer = undefined;
                          room.game.status = "Finished AllIn";
                          Sys.Game.Reguler.Omaha.Controllers.RoomProcess.gameFinished(
                            room,
                            sidePot
                          );
                        } catch (error) {
                          console.error(`Error in Turn ForceFinishAllIn Showdown ${room?.id}`, error);
                        }
                      },
                      1000,
                      room
                    ); // shubh
                   } catch (error) {
                    console.error(`Error in Turn ForceFinishAllIn ${room?.id}`, error);
                   }
                  },
                  roundFinishTime + 1000,
                  room
                );
                break;
              case "Turn":
                console.log(
                  ":: Turn ALL IN ---------------",
                  room.game.gameNumber
                );
                room.game.deck.pop(); // Burn a card
                room.game.board.push(room.game.deck.pop());
                room.game.roundName = "Showdown";
                room.game.bets.splice(0, room.game.bets.length);
                console.log("**********room.game.board**********",room.game.board);
                await self.checkForWinner(room);
                await self.revertPoint(room, false);
                room.currentPlayer = undefined;
                room.game.status = "Finished AllIn";
                Sys.Game.Reguler.Omaha.Controllers.RoomProcess.gameFinished(
                  room,
                  sidePot
                );
                break;
              default:
                console.log(
                  ":: Default ALL IN ---Showdown------------",
                  room.game.status,
                  room.status
                );
                room.game.roundName = "Showdown";
                room.game.bets.splice(0, room.game.bets.length);
                console.log("**********room.game.board**********",room.game.board);
                await self.checkForWinner(room);
                await self.revertPoint(room, false);
                room.currentPlayer = undefined;
                room.game.status = "Finished AllIn";
                Sys.Game.Reguler.Omaha.Controllers.RoomProcess.gameFinished(
                  room,
                  sidePot
                );
            }
          } else if (room.game.roundName === "River" || room.game.status == "ForceFinishedFolded") {
            console.log("effective river ForceFinishedFolded",room.game.gameNumber,room.game.status,room.status);

            Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
            .to(room.id)
            .emit("PlayerAction", {
              action: turnBetData,
              playerBuyIn: turnBetData.playerId
                ? parseFloat(room.getPlayerById(turnBetData.playerId).chips)
                : 0,
              roomId: room.id,
              totalTablePotAmount: room.game.pot,
              /*PlayerSidePot : {
              sidePot : sidePot,
              mainPot : room.game.pot
            }*/
            });

            console.log(
              "river round complete sidePot: ",
              sidePot,
              " ",
              "room.game.gameMainPot:",
              room.game.gameMainPot,
              " ",
              "room.game.pot: ",
              room.game.pot
            );
            room.game.roundName = "Showdown";
            room.game.bets = room.game.bets.map(() => 0);
            room.game.maxBetOnRaise = 0;
            room.game.stopReraise = false;
            room.game.isUnqualifiedRaise = false;

            console.log("<=> Game Finished Round Complete Broadcast in FORCEFINISHFOLDED ||  Omaha GAME-NUMBER [" +room.game.gameNumber +"] || RoundComplete : ");
            let roundFinishTime = Sys.Helper.Poker.getRoundFinishTime(room.getPreviousPlayerAction().action)
            setTimeout(async() => {
              Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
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
              console.log("**********room.game.board**********",room.game.board);
              await self.checkForWinner(room);
              Sys.Timers[room.id] = setTimeout(
                async function (room) {
                  try {
                    await self.revertPoint(room, true);
                    room.currentPlayer = undefined;
                    Sys.Game.Reguler.Omaha.Controllers.RoomProcess.gameFinished(
                      room,
                      sidePot
                    );
                  } catch (error) {
                    console.error(`Error in Game Finish Timeout Player Process River || ForceFinishedFolded: ${room?.id}`,error);
                  }
                },
                1000,
                room
              );
            },roundFinishTime)
          } else if (room.game.roundName === "Turn") {
            console.log(
              "effective turn",
              room.game.gameNumber,
              room.game.status,
              room.status
            );
            room.game.roundName = "River";
            room.game.deck.pop(); //Burn a card
            room.game.board.push(room.game.deck.pop()); //Turn a card
            room.game.bets = room.game.bets.map(() => 0);
            for (const player of room.players) {
              player.talked = false;
              player.isSidepot = false;
              player.roundRaisedAmount = 0;
            }
            room.game.maxBetOnRaise = 0;
            room.game.stopReraise = false;
            room.game.isUnqualifiedRaise = false;
            Sys.Game.Reguler.Omaha.Controllers.RoomProcess.roundFinished(
              room,
              sidePot
            );
          } else if (room.game.roundName === "Flop") {
            console.log(
              "effective flop",
              room.game.gameNumber,
              room.game.status,
              room.status
            );
            room.game.roundName = "Turn";
            room.game.deck.pop(); //Burn a card
            room.game.board.push(room.game.deck.pop()); //Turn a card
            room.game.bets = room.game.bets.map(() => 0);
            for (const player of room.players) {
              player.talked = false;
              player.isSidepot = false;
              player.roundRaisedAmount = 0;
            }
            room.game.maxBetOnRaise = 0;
            room.game.stopReraise = false;
            room.game.isUnqualifiedRaise = false;
            Sys.Game.Reguler.Omaha.Controllers.RoomProcess.roundFinished(
              room,
              sidePot
            );
          } else if (room.game.roundName === "Preflop") {
            console.log(
              "effective deal",
              room.game.gameNumber,
              room.game.status,
              room.status
            );
            room.game.roundName = "Flop";
            room.game.deck.pop(); //Burn a card
            for (i = 0; i < 3; i += 1) {
              //Turn three cards
              room.game.board.push(room.game.deck.pop());
            }
            room.game.bets = room.game.bets.map(() => 0);
            for (const player of room.players) {
              player.talked = false;
              player.isSidepot = false;
              player.roundRaisedAmount = 0;
            }
            room.game.maxBetOnRaise = 0;
            room.game.stopReraise = false;
            room.game.isUnqualifiedRaise = false;
            console.log(
              "Preflop Round Finished",
              room.id,
              room.game.status,
              room.status
            );
            Sys.Game.Reguler.Omaha.Controllers.RoomProcess.roundFinished(
              room,
              sidePot
            );
          } else {
            console.log("showdown else condition in progress");
            await self.revertPoint(room, true);
            room.currentPlayer = undefined;
            Sys.Game.Reguler.Omaha.Controllers.RoomProcess.gameFinished(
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
          Sys.Game.Reguler.Omaha.Controllers.RoomProcess.turnFinished(room);
        }
      }
    } catch (e) {
      console.error("Error in process player: ", e);
    }
  },

  getMaxBet: async function (bets) {
    return Array.isArray(bets) && bets.length ? Math.max(...bets.map(b=>!isNaN(b) ? b : 0)) : 0;
  },

  checkForEndOfRound: async function (room) {
    try {
      const maxBet = await this.getMaxBet(room.game.bets);
      let endOfRound = true;
      let notFoldedPlayers = 0;
      let notAllInPlayers = 0;
      let currentTurn = room.currentPlayer;
      let maxbetPlayerIndex;
      let notAllInPlayersIndex;

      const checkAndUpdatePlayer = (player, index) => {
        if (!player.folded && player.status === "Playing") {
          if (!player.talked || room.game.bets[index] != maxBet) {
            if (!player.allIn) {
              room.currentPlayer = index;
              endOfRound = false;
              return true;
            }
          }
        }
        return false;
      };

      // Check players from current turn to end of the list
      for (let i = currentTurn; i < room.players.length; i++) {
        if (checkAndUpdatePlayer(room.players[i], i)) break;
      }

      // If no player found, check from start to current turn
      if (room.currentPlayer === currentTurn) {
        for (let i = 0; i < currentTurn; i++) {
          if (checkAndUpdatePlayer(room.players[i], i)) break;
        }
      }

      // Count not folded and not all-in players, and find max bet player index
      for (let i = 0; i < room.players.length; i++) {
        const player = room.players[i];
        if (room.game.bets[i] === maxBet) {
          maxbetPlayerIndex = i;
        }
        if (!player.folded && player.status === "Playing") {
          notFoldedPlayers++;
          if (!player.allIn) {
            notAllInPlayers++;
            notAllInPlayersIndex = i;
          }
        }
      }

      // Determine game status based on player counts and bets
      /**
       * Old code
       */
      if (notFoldedPlayers == 1) {
        room.game.status = "ForceFinishedFolded";
        // console.log(`checkForEndOfRound : ${room?.id} : ${room?.game?.gameNumber} :${room?.status} : ${room?.game?.roundName} : ${room?.currentPlayer}`,JSON.stringify(room?.players));
        return endOfRound;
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

      // console.log(`checkForEndOfRound : ${room?.id} : ${room?.game?.gameNumber} :${room?.status} : ${room?.game?.roundName} : ${room?.currentPlayer}`,JSON.stringify(room?.players));
      /* EndL */
      return endOfRound;
    } catch (e) {
      console.log(`Error while checking for end of round in ${room?.id} : ${room?.game?.gameNumber} :${room?.status} : ${room?.game?.roundName} : ${room?.currentPlayer}`,JSON.stringify(room,null,2),e);
      console.error("Error while checking for end of round in " + room.id + " :",e);
    }
  },

  changePlayerTurnNew: async function (room) {
    try {
      const oldTurn = room.currentPlayer;
      let playerFound = false;

      console.log("all players in room ",room.id,room.players.length,room.game.gameNumber);
      console.log("dealer index", room.dealerIndex);
      console.log("small blind index", room.smallBlindIndex);
      console.log("oldTurn", oldTurn);

      // Helper function to find the next player
      const findNextPlayer = (startIndex, endIndex) => {
        let i = startIndex;
        while (
          i < endIndex &&
          (room.players[i].folded ||
            room.players[i].allIn ||
            room.players[i].status !== "Playing")
        ) {
          i += 1;
        }
        return i < endIndex ? i : -1;
      };

      // Try to find the next player from smallBlindIndex to end of players list
      let nextPlayerIndex = findNextPlayer(
        room.smallBlindIndex,
        room.players.length - 1
      );

      // If no player found, try from start to smallBlindIndex
      if (nextPlayerIndex === -1) {
        nextPlayerIndex = findNextPlayer(0, room.smallBlindIndex);
      }

      // Update currentPlayer if a valid player is found
      if (nextPlayerIndex !== -1) {
        room.currentPlayer = nextPlayerIndex;
        playerFound = true;
      }

      console.log(
        "decided current player",
        room.currentPlayer,
        playerFound,
        room.game.gameNumber
      );

      // If no valid player found and the turn hasn't changed, try again excluding the dealer
      if (oldTurn === room.currentPlayer && !playerFound) {
        // console.log("yes I am in the same turn so change my turn", room.game.status, room.status);
        nextPlayerIndex = findNextPlayer(0, room.players.length - 1);
        if (nextPlayerIndex !== -1 && nextPlayerIndex !== room.dealerIndex) {
          room.currentPlayer = nextPlayerIndex;
        }
      }

      // console.log("final current player", room.currentPlayer);
      console.log(`final current player : ${room?.id} : ${room?.game?.gameNumber} :${room?.status} : ${room?.game?.roundName} : ${room?.currentPlayer}`);
    } catch (e) {
      console.log(`Error in change player turn : ${room?.id} : ${room?.game?.gameNumber} :${room?.status} : ${room?.game?.roundName} : ${room?.currentPlayer}`, e, JSON.stringify(room, null, 2));
      console.error(`Error in change player turn : ${room?.id} : ${room?.game?.gameNumber} :${room?.status} : ${room?.game?.roundName} : ${room?.currentPlayer}`, e, JSON.stringify(room, null, 2));
    }
  },

  changePlayerTurn: async function (room) {
    try {
      const oldTurn = room.currentPlayer;
      let playerFound = false;

      console.log("all players in room ",room.id,room.players.length,room.game.gameNumber);
      console.log("dealer index", room.dealerIndex);
      console.log("small blind index", room.smallBlindIndex);
      console.log("oldTurn", oldTurn);
      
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
      for (let i = room.smallBlindIndex; i < room.players.length; i += 1) {
        console.log("room.players status in changeplayerChnage function",room.players[i].id,room.players[i].status)
        if (room.players[i].folded === false && room.players[i].allIn === false && room.players[i].status === 'Playing') {
          room.currentPlayer = i;
          playerFound = true;
          break;
        }
      }
      console.log("decided current player after first loop", room.currentPlayer, playerFound)
      if (oldTurn == room.currentPlayer && playerFound == false) {
        console.log("yes iam in same turn so change my turn", room.game.status, room.status)
        for (let i = 0; i < room.smallBlindIndex; i += 1) {
          if (i != room.dealerIndex) {
            console.log("room.players status in changeplayerChnage function in samePlayerTurn",room.players[i].id,room.players[i].status)
            if (room.players[i].folded === false && room.players[i].allIn === false && room.players[i].status === 'Playing') {
              room.currentPlayer = i;
              break;
            }
          }
        }
      }
      console.log(`final current player : ${room?.id} : ${room?.game?.gameNumber} :${room?.status} : ${room?.game?.roundName} : ${room?.currentPlayer}`);
    } catch (e) {
      console.log(`Error in change player turn : ${room?.id} : ${room?.game?.gameNumber} :${room?.status} : ${room?.game?.roundName} : ${room?.currentPlayer}`, e, JSON.stringify(room, null, 2));
      console.error(`Error in change player turn : ${room?.id} : ${room?.game?.gameNumber} :${room?.status} : ${room?.game?.roundName} : ${room?.currentPlayer}`, e, JSON.stringify(room, null, 2));
    }
  },

  // pending
  checkForWinner: async function(room) {
    try {
      // Clear any existing timers for the room
      clearTimeout(Sys.Timers[room.id]);
      clearInterval(Sys.Timers[room.id]);
  
      // Retrieve the tournament details
      const tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(room.tournament);
      console.log('<=> Game Check For Winner || Omaha GAME-NUMBER [' + room.game.gameNumber + '] ');
  
      // Iterate through each side pot to determine winners
      const gamePotLength = room.game.gamePot.length;

      // Helper function to calculate best hand
      const calculateBestHand = (playerCards, boardCards) => {
        const playerCombineCards = combine(playerCards, 2);
        let allPosibility = [];
        if (boardCards.length <= 3) {
          // return Sys.Poker.solve(boardCards.concat(playerCards));
          allPosibility = playerCombineCards.map(playerCombo =>
            Sys.Poker.solve(boardCards.concat(playerCombo))
          )
        }else{
          const bordCombineCards = combine(boardCards, 3);
          allPosibility = playerCombineCards.flatMap(playerCombo =>
            bordCombineCards.map(bordCombo => Sys.Poker.solve(bordCombo.concat(playerCombo)))
          );
        }
        
        const OmahaWinnerResult = Sys.Poker.winners(allPosibility);
        return Sys.Poker.solve(OmahaWinnerResult[0].cards);
      };

      for (let h = 0; h < gamePotLength; h += 1) {
        const currentPot = room.game.gamePot[h];
        const playerIndexes = currentPot.playerIndex;
        const bankruptPlayers = [];
        const SidePotPlayerIndex = [];
        const PokerWinnnerHands = [];
  
        // Identify bankrupt players for knockout bounty
        if (tournament.knockout_bounty > 0) {
          if (h < gamePotLength - 1) {
            for (let b = h + 1; b < gamePotLength; b++) {
              const nextPot = room.game.gamePot[b];
              bankruptPlayers.push(...currentPot.playerIds.filter(plrId => {
                const player = room.players.find(plr => plr.id === plrId);
                return !nextPot.playerIds.includes(plrId) && player.chips <= 0 && player.extraChips <= 0;
              }));
            }
          } else {
            bankruptPlayers.push(...currentPot.playerIds.filter(plrId => {
              const inRevertPoint = room.game.gameRevertPoint.findIndex((element) => element.playerID === plrId && element.amount > 0);
              const player = room.players.find(element => element.id === plrId);
              return inRevertPoint < 0 && player.chips <= 0 && player.extraChips <= 0;
            }));
          }
        }
        console.log("bankruptPlayers ", room.game.gameNumber, " ", bankruptPlayers);

        // Calculate the best hand for each player in the side pot
        for (const playerIndex of playerIndexes) {
          const maxHand = calculateBestHand(room.players[playerIndex].cards, room.game.board);
          SidePotPlayerIndex.push({ index: playerIndex, hand: maxHand });
          PokerWinnnerHands.push(maxHand);
        }
  
        const PokerWinnerResult = Sys.Poker.winners(PokerWinnnerHands);
        console.log("No Of Winners :", PokerWinnerResult.length);
        const bountyObj = {
          knockoutPlayers: bankruptPlayers,
          totalBounty: bankruptPlayers.length * tournament.knockout_bounty,
          bountyWinners: []
        };
        
        let winTotalAmount = parseFloat(currentPot.sidePotAmount);
        const winAmountPart = eval(parseFloat(currentPot.sidePotAmount / PokerWinnerResult.length).toFixed(4));
        console.log("Win-Total-Amount", winTotalAmount, room.game.gameNumber);
  
        // Distribute winnings among the side pot winners
        for (let s = 0; s < PokerWinnerResult.length; s++) {
          const winAmount = (s == PokerWinnerResult.length - 1) ? winTotalAmount : winAmountPart;
          winTotalAmount -=  winAmountPart;

          //Find the winner player
          let winplr;
          if (PokerWinnerResult.length === PokerWinnnerHands.length) {
            winplr = room.players[SidePotPlayerIndex[s].index];
            winplr.hand = SidePotPlayerIndex[s].hand;
          } else {
            for (const sidePotPlayer of SidePotPlayerIndex) {
              if (JSON.stringify(sidePotPlayer.hand.cards) === JSON.stringify(PokerWinnerResult[s].cards)) {
                winplr = room.players[sidePotPlayer.index];
                winplr.hand = sidePotPlayer.hand;
              }
            }
          }
          winplr.hand.bestCards = PokerWinnerResult[s].cards.map(card => card.value + card.suit.toUpperCase());
          winplr.chips += parseFloat(winAmount);
  
          // Update player statistics
          if (!bankruptPlayers.every((element) => element == winplr.id)) {
            bountyObj.knockoutPlayers = bountyObj.knockoutPlayers.filter(plr => plr != winplr.id);
            bountyObj.totalBounty = bountyObj.knockoutPlayers.length * tournament.knockout_bounty;
            bountyObj.bountyWinners.push({
              playerId: winplr.id,
              winnerSeatIndex: winplr.seatIndex,
              playerName: winplr.playerName,
              sessionId: winplr.sessionId
            });
          } else {
            bountyObj.knockoutPlayers = bountyObj.knockoutPlayers.filter(plr => plr != winplr.id);
            bountyObj.totalBounty = bountyObj.knockoutPlayers * 10;
          }
          const player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(winplr.id);
          player.statistics.tournament.totalWonGame++;
          player.statistics.tournament.totalLoseGame = parseInt(player.statistics.tournament.noOfPlayedGames) - parseInt(player.statistics.tournament.totalWonGame);
          await Sys.Game.Reguler.Omaha.Services.PlayerServices.update(player.id, { statistics: player.statistics });
  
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
            sidePotPlayerIndex: currentPot.sidePotPlayerSeatIndex,
            sidePotPlayerId: currentPot.sidePotPlayerID,
            rackAmount: 0
          });
        }
  
        if (bountyObj.knockoutPlayers.length > 0) {
          for (const element of bountyObj.bountyWinners) {
            const player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(element.playerId);
            const bountyAmount = +parseFloat(bountyObj.totalBounty / bountyObj.bountyWinners.length).toFixed(4);
            
              await Sys.App.Services.PlayerServices.FindOneUpdatePlayerData({ _id: player.id },{ $inc : { chips: bountyAmount }});
            const traNumber = +new Date();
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
              gameId: tournament._id,
            };
  
            await Sys.Game.Common.Services.ChipsServices.insertData(sessionData);
  
            // await Sys.Game.Reguler.Omaha.Services.PlayerServices.update(element.playerId, {
            //   $inc: { chips: bountyAmount }
            // });
            // send player profile update
            Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(element.playerId);
          }
          room.gameBountyWinners.push(bountyObj);
        }
      }
  
      console.log(" room.game.gameMainPot :", room.game.gameMainPot, room.game.gameNumber);
  
      // Check for the main pot winner
      if (room.game.gameMainPot > 0) {
        let lastPlayerCount = 0;
        const checkWinerPlayerIndex = [];
        const winnerHands = [];
  
        // Determine the best hand for each player still in the game
        for (const player of room.players) {
          if (!player.folded && !player.allIn && player.status === 'Playing') {
            lastPlayerCount++;
            const maxHand = calculateBestHand(player.cards, room.game.board);
            checkWinerPlayerIndex.push({ index: room.players.indexOf(player), hand: maxHand });
            winnerHands.push(maxHand);
          }
        }
  
        const PokerWinnerResult = Sys.Poker.winners(winnerHands);
  
        let winTotalAmount = +parseFloat(room.game.gameMainPot).toFixed(4);
        const winAmountPart = +parseFloat(parseFloat(room.game.gameMainPot) / parseFloat(PokerWinnerResult.length)).toFixed(4);
        console.log('Main Pot Winner : ', PokerWinnerResult.length,room.game.gameNumber);
        console.log('lastPlayerCount : ', lastPlayerCount);
  
        // Handle the case where there is only one winner
        if (PokerWinnerResult.length == 1 && lastPlayerCount == 1) {
          let winplr;
          let index = 0;
          for (const winner of PokerWinnerResult) {
            for (const checkWinner of checkWinerPlayerIndex) {
              if (JSON.stringify(checkWinner.hand.cards) === JSON.stringify(winner.cards)) {
                winplr = room.players[checkWinner.index];
                winplr.hand = checkWinner.hand;
                winplr.hand.bestCards = checkWinner.hand.cards.map(card => card.value + card.suit.toUpperCase());
                index = checkWinner.index;
              }
            }
          }
  
          room.game.gameRevertPoint.push({
            playerID: winplr.id,
            amount: winTotalAmount,
            playerIndex: index,
            forcefinishfolded: room.game.status === 'ForceFinishedFolded'
          });
        } else {
          // Distribute winnings among the main pot winners
          for (let s = 0; s < PokerWinnerResult.length; s += 1) {
            let winplr;
            if (PokerWinnerResult.length === winnerHands.length) {
              winplr = room.players[checkWinerPlayerIndex[s].index];
              winplr.hand = checkWinerPlayerIndex[s].hand;
            } else {
              for (const checkWinner of checkWinerPlayerIndex) {
                if (JSON.stringify(checkWinner.hand.cards) === JSON.stringify(PokerWinnerResult[s].cards)) {
                  winplr = room.players[checkWinner.index];
                  winplr.hand = checkWinner.hand;
                }
              }
            }
  
            winplr.hand.bestCards = checkWinerPlayerIndex[s].hand.cards.map(card => card.value + card.suit.toUpperCase());
            const winAmount = (s === PokerWinnerResult.length - 1) ? winTotalAmount : winAmountPart;
            winTotalAmount = winTotalAmount - winAmountPart;
            winplr.chips += parseFloat(winAmount);
  
            // Update player statistics
            const player = await Sys.Game.Reguler.Omaha.Services.PlayerServices.getById(winplr.id);
            player.statistics.tournament.totalWonGame++;
            player.statistics.tournament.totalLoseGame = parseInt(player.statistics.tournament.noOfPlayedGames) - parseInt(player.statistics.tournament.totalWonGame);
            await Sys.Game.Reguler.Omaha.Services.PlayerServices.update(player.id, { statistics: player.statistics });
  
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
              sidePotPlayerIndex: -1, // main pot index
              rackAmount: 0
            });
          }
        }
      }
  
      console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
      console.log("Game Winner :", room.gameWinners, room.game.gameNumber);
      console.log("Game RevertPoint :", room.game.gameRevertPoint, room.game.gameNumber);
      console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
  
    } catch (e) {
      console.log("Error in checkForWinner :", e);
      return new Error(e);
    }
  },

  revertPoint: async function (room, isFolded) {
    try {
      console.log("revertPoint called isFolded?",isFolded," ",room.game.gameNumber);

      // Send Revert Point to Player
      const tournament = await Sys.Game.Reguler.Omaha.Services.TournamentServices.getById(room.tournament);
      const revertPoints = room.game.gameRevertPoint.filter((point) => point.amount > 0);
      const playerIndexMap = new Map(room.players.map((player, index) => [player.id, index]));

      console.log(`Revert Points and playerIndexMap : ${room?.id} : ${room.game.gameNumber}`,JSON.stringify(revertPoints),playerIndexMap,room.game.roundBets);

      for (const point of revertPoints) {
        const playerIndex = playerIndexMap.get(point.playerID);
        if (playerIndex !== undefined) {
          const winplr = room.players[playerIndex];
          const winAmount = point.amount;

          // rack update
          const traNumber = +new Date();
          const transactionDataWinData = {
            user_id: point.playerID,
            username: winplr.playerName,
            gameId: room.game.id,
            gameNumber: room.game.gameNumber,
            chips: parseFloat(winAmount),
            bet_amount: +room.game.roundBets[playerIndex],
            afterBalance: parseFloat(winplr.chips) + parseFloat(winAmount),
            previousBalance:parseFloat(winplr.chips) + parseFloat(room.game.roundBets[playerIndex]),
            category: "credit",
            transactionNumber: "DEP-" + traNumber,
            type: "winner",
            remark: "Winner for game in revert point",
            uniqId: winplr.uniqId,
            sessionId:tournament.playersSestionIds[tournament.players.indexOf(point.playerID)],
          };
          await Sys.Game.Reguler.Omaha.Services.ChipsServices.insertData(transactionDataWinData);

          winplr.chips = parseFloat(winplr.chips) + winAmount;

          const dataObj = {
            playerId: winplr.id,
            playerName: winplr.playerName,
            amount: parseFloat(winAmount),
            chips: parseFloat(winplr.chips),
            winnerSeatIndex: winplr.seatIndex,
            sidePotPlayerIndex: -1, // main Pot index,
            forcefinishfolded: point.forcefinishfolded,
            roomId: room.id,
          };

          console.log("room.gameWinners",room.gameWinners);
          for (let w = 0; w < room.gameWinners.length; w += 1) {
            if (winplr.id == room.gameWinners[w].playerId) {
              room.gameWinners[w].chips += parseFloat(winAmount);
            }
          }

          console.log(
            "<=> Game RevertPoint Broadcast || OMAHA GAME-NUMBER [" +
              room.game.gameNumber +
              "] || RevertPoint : ",
            dataObj
          );

          const event = isFolded ? "RevertPointFolded" : "RevertPoint";
          Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha)
            .to(room.id)
            .emit(event, dataObj);

          if (room.game.gameMainPot > 0) {
            room.game.gameMainPot -= parseFloat(winAmount.toFixed(4));
          }
        }
      }

      console.log(
        "revertpoint after assigning through revertpoint function",
        room.game.gameRevertPoint,
        room.game.gameNumber
      );
      room.game.gameRevertPoint = [];
    } catch (error) {
      console.error(`Error in revertPoint for roomId ${room?.id} : ${room?.game?.gameNumber} :`, error);
      return new Error(error);
    }
  },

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