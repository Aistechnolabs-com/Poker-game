const Sys = require('../../../../Boot/Sys');
module.exports = {

  progress: async function (room) {
    try {
      let self = this      
      if (room.game) {        
        if (await self.checkForEndOfRound(room) === true || room.game.status == 'ForceFinishedFolded' || room.game.status == 'ForceFinishedAllIn') {
          console.log("change player turn", room.game.status, room.status);
          clearTimeout(Sys.Timers[room.id]);
          clearInterval(Sys.Timers[room.id]);
          await self.changePlayerTurn(room);           
          console.log("room bet status", room.game.bets,room.game.status, room.game.gameNumber);          
          for (i = 0; i < room.game.bets.length; i += 1) {
            room.game.pot += parseFloat(room.game.bets[i], 10);
            room.game.roundBets[i] += parseFloat(room.game.bets[i], 10);
          }
          room.game.pot = + parseFloat(room.game.pot).toFixed(2);
          console.log("************room.game.pot***********", room.game.pot, room.game.status, room.status);
          // Save Sidepot Data;
          let sidePot = await room.game.getSidePotAmount(room); // Save Data                    
          if (room.game.status == 'ForceFinishedAllIn') {
            console.log('----------ForceFinishedAllIn--------------------------', room.game.gameNumber, room.game.status, room.status);
            Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('OpenMuck', {
              message: 'Muck Functionality is now Activated',
            });
            let turnBetData = room.getPreviousPlayerAction();
            Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('PlayerAction', {
              action: turnBetData,
              playerBuyIn: (turnBetData.playerId) ? parseFloat(room.getPlayerById(turnBetData.playerId).chips).toFixed(4) : 0,
              roomId: room.id,
              totalTablePotAmount: room.game.pot,
            });

            let roundFinishTimeRIT = Sys.Helper.Poker.getRoundFinishTime(turnBetData.action);
            if(room.runItTwice == 'On-Optional' && room.game.roundName != 'River'){
              console.log("room.runItTwice",room.runItTwice)
              let playersCards = [];
              for (const player of room.players) {
                console.log("show all cards to all players", player.status, player.folded);
              
                if (player.status === 'Playing' && !player.folded) {
                  const shouldMuck = room.muck && player.muck;
                  const cards = shouldMuck ? ['BC', 'BC','BC','BC','BC'] : player.cards;
              
                  if (!shouldMuck) {
                    player.isDisplayedCard = true;
                  }
              
                  playersCards.push({
                    playerId: player.id,
                    cards: cards
                  });
                }
              }

              setTimeout(async function (room){

                Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('GameFinishedPlayersCards', { playersCards: playersCards, roomId: room.id });
                Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('RoundComplete', {
                  roundStarted: room.game.roundName,
                  cards: room.game.board,
                  extraCards: [],
                  potAmount: room.game.pot,
                  PlayerSidePot: {
                    sidePot: sidePot,
                    mainPot: +(room.game.gameMainPot).toFixed(2)
                  },
                  roomId: room.id
                });

                Sys.Timers[room.id] = setTimeout(async function (room){
                  Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('TurnOnRunItTwice', {
                    displayTime: 10
                  });
                  let runItTwiceTimer = 10;
                  Sys.Timers[room.id] = setInterval(async function (room) {              
                    runItTwiceTimer--;
                    if (runItTwiceTimer < 0) {
                      clearInterval(Sys.Timers[room.id]);
                    }else if (runItTwiceTimer == 0){
                      console.log("room.runItTwice 0");

                      Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('TurnOffRunItTwice', {
                        message: 'Running it Once',
                        displayTime: runItTwiceTimer,
                        roomId: room.id
                      });
                    }else{              
                      Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('StraddleTwiceTimer', {
                        isStraddle: false,
                        isRIT: true,
                        roomId: room.id,
                        message: 'Wait for run it twice',
                        totalTimer: 10,
                        currentTimer: runItTwiceTimer
                      });
                    }
                  }, 1000, room);
                },1000,room);

              }, roundFinishTimeRIT, room);
            }

            let waitForGame = 0;
            if(room.runItTwice == 'On-Optional' && room.game.roundName != 'River'){
              waitForGame = 12000 + roundFinishTimeRIT;
            }

            /*Code to display all players cards when forcefinshallin*/
            Sys.Timers[room.id] = setTimeout(async function(room){

              let playersCards = [];
              for (let i = 0; i < room.players.length; i++) {
                // show cards to all players
                console.log("show all cards to all players",room.players[i].status,room.players[i].folded)
                if (room.players[i].status == 'Playing' && room.players[i].folded == false) {
                // if (room.players[i].muck == true) 
                  if (room.muck == true){
  
                    if(room.players[i].muck == true){
                      playersCards.push({
                        playerId: room.players[i].id,
                        cards: ['BC', 'BC','BC','BC','BC']
                      });
                    }else{
                      room.players[i].isDisplayedCard = true;
                      playersCards.push({
                        playerId: room.players[i].id,
                        cards: room.players[i].cards
                      });
                    }
                  } else {
                    room.players[i].isDisplayedCard = true;
                    playersCards.push({
                      playerId: room.players[i].id,
                      cards: room.players[i].cards
                    });
                  }
                }
              }
              // console.log("playersCards------------",playersCards);
              
              Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('GameFinishedPlayersCards', { playersCards: playersCards, roomId: room.id });

              /*Code to display all players cards when forcefinshallin*/            

              let dataObj = {};
              let startAsRunItTwice = false;
              if(room.runItTwice == 'On-Mandatory' && room.game.roundName != 'River'){
                startAsRunItTwice = true;
              }else if(room.runItTwice == 'On-Optional' && room.game.roundName != 'River'){              
                for (const player of room.players) {
                  if (player.status === 'Playing' && !player.folded) {
                    if (player.runItTwice) {
                      startAsRunItTwice = true;
                    } else {
                      startAsRunItTwice = false;
                      break;
                    }
                  }
                }
              }

              // console.log("startAsRunItTwice",startAsRunItTwice)
              if((room.runItTwice == 'On-Mandatory' || room.runItTwice == 'On-Optional') && startAsRunItTwice == true){
                await self.revertPoint(room, true);
                let revertTotal = room.game.gameRevertPoint.reduce( (accumulator, rPoint) => accumulator + rPoint.amount, 0 );
                let sidepotTotal = room.game.gamePot.reduce( (accumulator, gPot) => accumulator + parseFloat(gPot.sidePotAmount), 0 );
                dataObj = {
                  sidePot1: parseFloat(sidepotTotal / 2),
                  sidePot2: parseFloat(sidepotTotal / 2),
                  mainPot1: room.game.gameMainPot > 0 ? parseFloat(room.game.gameMainPot / 2) : 0,
                  mainPot2: room.game.gameMainPot > 0 ? parseFloat(room.game.gameMainPot / 2) : 0,
                  topMainPot: parseFloat( parseFloat(sidepotTotal) + parseFloat(room.game.gameMainPot) + parseFloat(revertTotal) ),
                  roomId: room.id
                };
                console.log('my revertPoint dataObj', dataObj);
                console.log( 'POt Distribution ================================########', dataObj );
                // await Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('PotDistribution', dataObj);
              }

              //await self.revertPoint(room);
              let roundFinishTime = Sys.Helper.Poker.getRoundFinishTime(room.getPreviousPlayerAction().action); 
              switch (room.game.roundName) {
                case 'Preflop':
                  console.log(":: Preflop ALL IN ---------------", room.game.gameNumber, room.game.status, room.status);
                  room.game.deck.pop();
                  
                  for (i = 0; i < 5; i += 1) { 
                    if (i >= 3) {
                      room.game.deck.pop(); 
                    }
                    room.game.board.push(room.game.deck.pop());
                  }
                  if((room.runItTwice == 'On-Mandatory' || room.runItTwice == 'On-Optional') && startAsRunItTwice == true){
                    for (let i = 0; i < 5; i++){
                      room.game.extraBoard.push(room.game.deck.pop());
                    }
                  }
                  await self.checkForWinner(room, true); 
                  await self.revertPoint(room, false); 
                  let tempBoardThree = []; 
                  for (let i = 0; i < 3; i++) { 
                    tempBoardThree.push(room.game.board[i]); 
                  } 
                  room.game.roundName = 'Flop';

                  Sys.Timers[room.id] = setTimeout(async function (room) {
                    let dataObj = {
                      roundStarted: room.game.roundName,
                      // cards: room.game.board, 
                      cards: tempBoardThree, 
                      potAmount: room.game.pot,
                    };
                    console.log("Preflop round complete room.game.gameMainPot: ", room.game.gameMainPot);
                    console.log('<=> Game Round Complete Broadcast ||  PLO5 GAME-NUMBER [' + room.game.gameNumber + '] || RoundComplete : ', dataObj);
                    
                    room.game.bets.splice(0, room.game.bets.length);
                    Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('RoundComplete', {
                      roundStarted: room.game.roundName,
                      // cards: room.game.board, 
                      extraCards: [],
                      cards: tempBoardThree, 
                      potAmount: room.game.pot,
                      PlayerSidePot: {
                        sidePot: sidePot,
                        mainPot: +(room.game.gameMainPot).toFixed(2)
                      },
                      roomId: room.id,
                    })
                    
                    Sys.Timers[room.id] = setTimeout(function (room) {                   
                      if((room.runItTwice == 'On-Mandatory' || room.runItTwice == 'On-Optional') && startAsRunItTwice == true){
                        Sys.Timers[room.id] = setTimeout(function(room) {
                          let tempExtraBoardThree = [];
                          for (let i = 0; i < 3; i++) {
                            tempExtraBoardThree.push(room.game.extraBoard[i]);
                          }
                          
                          Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('RoundComplete', {
                            roundStarted: room.game.roundName,
                            cards: tempBoardThree,
                            extraCards: tempExtraBoardThree,
                            extraCardsPosition: (5 - room.game.extraBoard.length),
                            potAmount: room.game.pot,
                            PlayerSidePot: {
                              sidePot: sidePot,
                              mainPot: +room.game.gameMainPot.toFixed(2)
                            },
                            roomId: room.id
                          });
                            Sys.Timers[room.id] = setTimeout(function(room) {
                              let tempBoardFour = []; 
                                for (let i = 0; i < 4; i++) { 
                                  tempBoardFour.push(room.game.board[i]); 
                                } 
                                room.game.roundName = 'Turn';
                                Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('RoundComplete', {
                                  roundStarted: room.game.roundName,
                                  // cards: room.game.board, 
                                  extraCards: tempExtraBoardThree,
                                  cards: tempBoardFour, 
                                  extraCardsPosition: (5 - room.game.extraBoard.length),
                                  potAmount: room.game.pot,
                                  PlayerSidePot: {
                                    sidePot: sidePot,
                                    mainPot: +(room.game.gameMainPot).toFixed(2)
                                  },
                                  roomId: room.id,
                                });
                              Sys.Timers[room.id] = setTimeout(function(room) {
                                room.game.roundName = 'Showdown';
                                Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('RoundComplete',{
                                  roundStarted: room.game.roundName,
                                  cards: room.game.board,
                                  extraCards: tempExtraBoardThree,
                                  extraCardsPosition: (5 - room.game.extraBoard.length),
                                  potAmount: room.game.pot,
                                  PlayerSidePot: {
                                    sidePot: sidePot,
                                    mainPot: +room.game.gameMainPot.toFixed(2)
                                  },
                                  roomId: room.id
                                });
                                Sys.Timers[room.id] = setTimeout(function(room) {
                                    let tempExtraBoardFour = [];
                                    for (let i = 0; i < 4; i++) {
                                      tempExtraBoardFour.push(room.game.extraBoard[i]);
                                    }
                                    
                                    Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('RoundComplete', {
                                      roundStarted: room.game.roundName,
                                      cards: room.game.board,
                                      extraCards: tempExtraBoardFour,
                                      extraCardsPosition: (5 - room.game.extraBoard.length),
                                      potAmount: room.game.pot,
                                      PlayerSidePot: {
                                        sidePot: sidePot,
                                        mainPot: +room.game.gameMainPot.toFixed(2)
                                      },
                                      roomId: room.id
                                    });
                                    Sys.Timers[room.id] = setTimeout(async function(room) {
                                        for (let j = 0;j < room.players.length;j += 1){
                                          hand = new Sys.Game.CashGame.PLO5.Entities.Hand(room.players[j].cards,room.game.board);
                                        }
                                        room.currentPlayer = undefined;
                                        room.game.status = 'Finished AllIn';
                                        await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.gameFinished(room,sidePot);
                                    },1000,room);
                                },1200,room);
                            },1000,room);
                          }, 1000, room);
                        },1000,room);
                      }else{
                        let tempBoardFour = []; 
                        for (let i = 0; i < 4; i++) { 
                          tempBoardFour.push(room.game.board[i]); 
                        } 
                        room.game.roundName = 'Turn';
    
                        Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('RoundComplete', {
                          roundStarted: room.game.roundName,
                          // cards: room.game.board, 
                          extraCards: [],
                          cards: tempBoardFour, 
                          potAmount: room.game.pot,
                          PlayerSidePot: {
                            sidePot: sidePot,
                            mainPot: +(room.game.gameMainPot).toFixed(2)
                          },
                          roomId: room.id,
                        });
                      Sys.Timers[room.id] = setTimeout(async function (room) {
                        room.game.roundName = 'Showdown';                      
                        for (j = 0; j < room.players.length; j += 1) {
                          hand = new Sys.Game.CashGame.PLO5.Entities.Hand(
                            room.players[j].cards,
                            room.game.board
                          )
                        }                      
                        room.currentPlayer = undefined;
                        room.game.status = 'Finished AllIn'                      
                        await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.gameFinished(room, sidePot)

                      }, 1000, room)
                      }
                    }, 1500, room)
                  },roundFinishTime+ 1000, room)
                  break;
                case 'Flop':
                  console.log(":: Flop ALL IN ---------------", room.game.gameNumber, room.game.status, room.status);                
                  for (let i = 0; i < 2; i++) {
                    room.game.deck.pop(); 
                    room.game.board.push(room.game.deck.pop());
                  }
                  if((room.runItTwice == 'On-Mandatory' || room.runItTwice == 'On-Optional') && startAsRunItTwice == true){
                    for (let i = 0; i < 2; i++){
                      room.game.extraBoard.push(room.game.deck.pop());
                    }
                  }                
                  await self.checkForWinner(room, true); 
                  await self.revertPoint(room, false); 
                  let tempBoardFour = []; 
                  for (let i = 0; i < 4; i++) { 
                    tempBoardFour.push(room.game.board[i]); 
                  } 
                  room.game.roundName = 'Turn';
                  Sys.Timers[room.id] = setTimeout(async function (room) {
                    console.log("@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\n");
                    console.log("tempBoardFour :", tempBoardFour, "\n");
                    console.log("@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@");

                    console.log("Flop round complete room.game.gameMainPot: ", room.game.gameMainPot);
                    
                    room.game.bets.splice(0, room.game.bets.length);
                    Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('RoundComplete', {
                      roundStarted: room.game.roundName,
                      // cards: room.game.board, 
                      extraCards: [],
                      cards: tempBoardFour, 
                      potAmount: room.game.pot,
                      PlayerSidePot: {
                        sidePot: sidePot,
                        mainPot: +(room.game.gameMainPot).toFixed(2)
                      },
                      roomId: room.id,
                    });

                    if((room.runItTwice == 'On-Mandatory'|| room.runItTwice == 'On-Optional') && startAsRunItTwice == true){
                      Sys.Timers[room.id] = setTimeout(function(room) {
                          room.game.roundName = 'Showdown';
                          Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('RoundComplete', {
                              roundStarted: room.game.roundName,
                              extraCards: [],
                              cards: room.game.board,
                              potAmount: room.game.pot,
                              PlayerSidePot: {
                                sidePot: sidePot,
                                mainPot: +room.game.gameMainPot.toFixed(2)
                              },
                              roomId: room.id
                          });
                          Sys.Timers[room.id] = setTimeout(function(room) {  
                            let tempExtraBoardFour = [];
                            tempExtraBoardFour.push(room.game.extraBoard[0]);                          
                            Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('RoundComplete', {
                                  roundStarted: room.game.roundName,
                                  extraCards: tempExtraBoardFour,
                                  extraCardsPosition: (5 - room.game.extraBoard.length),
                                  cards: room.game.board,
                                  potAmount: room.game.pot,
                                  PlayerSidePot: {
                                    sidePot: sidePot,
                                    mainPot: +room.game.gameMainPot.toFixed(2)
                                  },
                                  roomId: room.id
                              });
                              Sys.Timers[room.id] = setTimeout(async function(room) {
                                  for (j = 0; j < room.players.length; j += 1) {
                                    hand = new Sys.Game.CashGame.PLO5.Entities.Hand(room.players[j].cards,room.game.board);
                                    console.log("HAND",hand)
                                  }
                                  console.log("DATA OBJ",dataObj)
                                  room.currentPlayer = undefined;
                                  room.game.status = 'Finished AllIn';
                                  await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.gameFinished(room,sidePot);
                              },1000,room);
                          },1000,room);
                      },1000,room);
                    }else{
                    Sys.Timers[room.id] = setTimeout(async function (room) {                    
                      room.game.roundName = 'Showdown';  
                      room.game.bets.splice(0, room.game.bets.length);                  
                      for (j = 0; j < room.players.length; j += 1) {
                        hand = new Sys.Game.CashGame.PLO5.Entities.Hand(
                          room.players[j].cards,
                          room.game.board
                        );                      
                      }                    
                      room.currentPlayer = undefined;
                      room.game.status = 'Finished AllIn'
                      await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.gameFinished(room, sidePot)
                    }, 1000, room) 
                  }
                  }, roundFinishTime+ 1000, room)
                  break;
                case 'Turn':
                  console.log(":: Turn ALL IN ---------------", room.game.gameNumber);
                  room.game.deck.pop();//Burn a card
                  room.game.board.push(room.game.deck.pop());
                  //room.game.board.push('8D');
                  if((room.runItTwice == 'On-Mandatory' ||room.runItTwice == 'On-Optional') && startAsRunItTwice == true){
                    room.game.extraBoard.push(room.game.deck.pop());
                  }
                  room.game.roundName = 'Showdown';
                  
                  room.game.bets.splice(0, room.game.bets.length);
                  for (j = 0; j < room.players.length; j += 1) {
                    hand = new Sys.Game.CashGame.PLO5.Entities.Hand(
                      room.players[j].cards,
                      room.game.board
                    );
                    //room.players[j].hand = await self.rankHand(hand);
                  }
                  await self.checkForWinner(room, true);
                  await self.revertPoint(room, false);
                  // await self.checkForBankrupt(room);
                  room.currentPlayer = undefined;
                  room.game.status = 'Finished AllIn'
                  await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.gameFinished(room, sidePot)
                  break;
                default:
                  console.log(":: Default ALL IN ---------------", room.game.status, room.status);
                  room.game.roundName = 'Showdown';
                  
                  room.game.bets.splice(0, room.game.bets.length);
                  for (j = 0; j < room.players.length; j += 1) {
                    hand = new Sys.Game.CashGame.PLO5.Entities.Hand(
                      room.players[j].cards,
                      room.game.board
                    )                  
                  }
                  await self.checkForWinner(room, false);
                  await self.revertPoint(room, false);                
                  room.currentPlayer = undefined;
                  room.game.status = 'Finished AllIn'
                  await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.gameFinished(room, sidePot);
              }
            },waitForGame,room);
          } else if (room.game.roundName === 'River' || room.game.status == 'ForceFinishedFolded') {
            console.log('effective river ForceFinishedFolded', room.game.gameNumber, room.game.status, room.status);

            let turnBetData = room.getPreviousPlayerAction();
            Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('PlayerAction', {
              action: turnBetData,
              playerBuyIn: (turnBetData.playerId) ? parseFloat(room.getPlayerById(turnBetData.playerId).chips).toFixed(4) : 0,
              roomId: room.id,
              totalTablePotAmount: room.game.pot,
              /*PlayerSidePot : {
                sidePot : sidePot,
                mainPot : room.game.pot
              }*/
            });

            console.log("river round complete sidePot: ", sidePot);
            console.log("river round complete room.game.gameMainPot: ", room.game.gameMainPot);
            console.log("river round complete room.game.pot: ", room.game.pot);

            room.game.roundName = 'Showdown';
            for (i = 0; i < room.game.bets.length; i += 1) {
              room.game.bets[i] = 0;
            }
            room.game.maxBetOnRaise = 0;
            room.game.stopReraise = false;
            room.game.isUnqualifiedRaise = false;

            console.log('<=> Game Finished Round Complete Broadcast in FORCEFINISHFOLDED ||  PLO5 GAME-NUMBER [' + room.game.gameNumber + '] || RoundComplete : ');

            let roundFinishTime = Sys.Helper.Poker.getRoundFinishTime(room.getPreviousPlayerAction().action)
            setTimeout(async function (room) {

              Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('RoundComplete', {
                roundStarted: room.game.roundName,
                cards: room.game.board,
                extraCards: [],
                potAmount: room.game.pot,
                roomId: room.id,
                PlayerSidePot: {
                  sidePot: sidePot,
                  //mainPot : room.game.pot
                  mainPot: +(room.game.gameMainPot).toFixed(2)
                }
              });
              await self.checkForWinner(room, false);
              Sys.Timers[room.id] = setTimeout(async function (room) {
                await self.revertPoint(room, true);
                room.currentPlayer = undefined;
                //room.game.status = 'Finished'

                await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.gameFinished(room, sidePot)
              }, 1000, room)
              
            }, roundFinishTime, room)
            
            //  await self.checkForBankrupt(room);
          } else if (room.game.roundName === 'Turn') {
            console.log('effective turn', room.game.gameNumber, room.game.status, room.status);
            room.game.roundName = 'River';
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


            await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.roundFinished(room, sidePot)

          } else if (room.game.roundName === 'Flop') {
            console.log('effective flop', room.game.gameNumber, room.game.status, room.status);
            room.game.roundName = 'Turn';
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
            await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.roundFinished(room, sidePot)

          } else if (room.game.roundName === 'Preflop') {
            console.log('effective deal', room.game.gameNumber, room.game.status, room.status);
            room.game.roundName = 'Flop';
            room.game.deck.pop(); //Burn a card
            for (i = 0; i < 3; i += 1) { //Turn three cards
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
            await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.roundFinished(room, sidePot)
          }  else {
            console.log("showdown else condition in progress");
            await self.revertPoint(room, true);
            room.currentPlayer = undefined;
            await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.gameFinished(room, sidePot);
          }
        }
        else {
          console.log("room status turnFinished", room.game.status, room.status);
          await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.turnFinished(room);
        }
      }
    } catch (e) {
      console.error("Error PayerProcess: ", e);
      return new Error(e);
    }
  },

  getMaxBet: async function (bets) {
    return Array.isArray(bets) && bets.length ? Math.max(...bets.map(b=>!isNaN(b) ? b : 0)) : 0;
  },

  checkForEndOfRound: async function (room) {
    try {
      let maxBet, endOfRound, notFoldedPlayers, notAllInPlayers, currentTurn, maxbetPlayerIndex, notAllInPlayersIndex;
      endOfRound = true;
      maxBet = await this.getMaxBet(room.game.bets);
      notFoldedPlayers = 0;
      notAllInPlayers = 0;
      currentTurn = room.currentPlayer;

      console.log("----------------------------------------------------------");
      console.log('Current Player :', currentTurn, room.game.gameNumber);
      console.log("----------------------------------------------------------");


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

      for (let i = 0; i < room.players.length; i += 1) {
        if (room.game.bets[i] == maxBet) { // Get Mabet Player Index
          maxbetPlayerIndex = i;
        }
        if (room.players[i].folded === false && room.players[i].status === 'Playing') {
          notFoldedPlayers += 1;
          if (room.players[i].allIn === false) {
            notAllInPlayers += 1;
            notAllInPlayersIndex = i; // When Single Player is Remain in not All in Then We use this variable. so do not confuse.
          }
        }
      }

      if (notFoldedPlayers == 1) {
        room.game.status = 'ForceFinishedFolded'
        return endOfRound;
      }

      if (notAllInPlayers == 1 && room.turnBet.action != Sys.Config.Texas.AllIn && room.game.bets[notAllInPlayersIndex] == maxBet) { // Shiv!@#
        room.game.status = 'ForceFinishedAllIn'
      }

      if (notAllInPlayers == 0) {
        room.game.status = 'ForceFinishedAllIn'
      }

      if (notAllInPlayers == 1 && room.turnBet.action == Sys.Config.Texas.AllIn) { // when All in Player Turn.
        let currenPlayerBet = room.game.bets[currentTurn];
        if (currenPlayerBet > maxBet) {
          endOfRound = true;
          room.game.status = 'ForceFinishedAllIn';
        }
      }

      if (notAllInPlayers == 1 && room.game.bets[notAllInPlayersIndex] == maxBet) { // When Single Player is Remain & Max Bet Player is not All in Palyer Then Finishe Game.
        endOfRound = true;
        room.game.status = 'ForceFinishedAllIn';
      }

      if(endOfRound == true){
        room.otherData.isRoundCompleted = true;
      }

      console.log("----------------------------------------------------------");
      console.log('Checking round', endOfRound, room.currentPlayer, room.game.status, room.status);
      console.log("----------------------------------------------------------");

      return endOfRound;
    } catch (e) {
      console.error("Error checkForEndOfRound: ", e);
      return new Error(e)
    }
  }, 

  changePlayerTurn: async function (room) {
    try {
      let oldTurn = room.currentPlayer;
      let playerFound = false;
      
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
            return true;
          }
        }
      }
      
      // If not a heads up situation or couldn't find non-dealer, use normal logic
      console.log("delaer index", room.dealerIndex)
      console.log("oldTurn", oldTurn);
      console.log("smallblent----", room.smallBlindIndex, room.players.length)
      for (let i = room.smallBlindIndex; i < room.players.length; i += 1) {
        console.log("room.players status in changeplayerChnage function", room.players[i].playerName, room.players[i].id, room.players[i].folded, room.players[i].allIn, room.players[i].status)
        if (room.players[i].folded === false && room.players[i].allIn === false && room.players[i].status === 'Playing') {
          room.currentPlayer = i;
          playerFound = true;
          break;
        }
      }
      console.log("decided current player", room.currentPlayer, playerFound)
      if (oldTurn == room.currentPlayer && playerFound == false) {
        console.log("yes iam in same turn so change my turn", room.game.status, room.status)
        for (let i = 0; i < room.smallBlindIndex; i += 1) {
          if (i != room.dealerIndex) {
            console.log("room.players status in changeplayerChnage function in samePlayerTurn", room.players[i].playerName, room.players[i].id, room.players[i].folded, room.players[i].allIn, room.players[i].status)
            if (room.players[i].folded === false && room.players[i].allIn === false && room.players[i].status === 'Playing') {
              room.currentPlayer = i;
              break;
            }
          }
        }
      }
      console.log("final current player", room.currentPlayer)
      return true;
    } catch (e) {
      console.error("Error changePlayerTurn method: ", e);
      return true;
    }
  },

  checkForAllInPlayer: async function (room, winners) {
    try {
      console.log("checkForAllInPlayer Called");
      let i, allInPlayer;
      allInPlayer = [];
      for (i = 0; i < winners.length; i += 1) {
        if (room.players[winners[i]].allIn === true) {
          allInPlayer.push(winners[i]);
        }
      }
      return allInPlayer;
    } catch (e) {
      console.error("Error checkForAllInPlayer ", e);
      return new Error(e);
    }
  },
  
  checkForWinner: async function(room,isAllIn) {
    try {
      clearTimeout(Sys.Timers[room.id]);
      clearInterval(Sys.Timers[room.id]);
      let startAsRunItTwice = false;
      if(room.runItTwice == 'On-Mandatory'&& room.game.roundName != 'River'){
        startAsRunItTwice = true;
      }else if(room.runItTwice == 'On-Optional'&& room.game.roundName != 'River'){
        for(let i = 0; i < room.players.length; i++){
          if(room.players[i].status == 'Playing' && room.players[i].folded == false){
            if(room.players[i].runItTwice == true){
              startAsRunItTwice = true;
            }
            if(room.players[i].runItTwice == false){
              startAsRunItTwice = false;
              break;
            }
          }
        }
      }
      
      console.log('<=> Game Check For Winner || PLO5 GAME-NUMBER ['+room.game.gameNumber+'] ');
      // Poker Winning New Logic Start Here.
      /**
       * Side Pot Winner Calculation.
       */

      if(isAllIn && (room.runItTwice == 'On-Mandatory' || room.runItTwice == 'On-Optional') && startAsRunItTwice == true){
        let sidePotTotal = room.game.gamePot.reduce((accumulator,gPot) => accumulator + parseFloat(gPot.sidePotAmount),0);
        console.log("SIDE POT TOTAL",sidePotTotal)
        let comboCards = [];
        if(room.game.extraBoard.length == 1){
          for(let i = 0; i < room.game.board.length; i++){
            if(i < 4){
              comboCards.push(room.game.board[i]);
            }
          }
          comboCards.push(room.game.extraBoard[0]);
        }else if(room.game.extraBoard.length == 2){
          for(let i = 0; i < room.game.board.length; i++){
            if(i < 3){
              comboCards.push(room.game.board[i]);
            }
          }
          comboCards.push(room.game.extraBoard[0]);
          comboCards.push(room.game.extraBoard[1]);
        }else{
          comboCards = room.game.extraBoard;
        }
        console.log("COMBO CARDS",comboCards)
        await this.getRunItTwiceWinners(room,room.game.board,1,sidePotTotal / 2);
        await this.getRunItTwiceWinners(room,comboCards,2,sidePotTotal / 2);
      }else{
        for (let h = 0; h < room.game.gamePot.length; h += 1) {

        let playerIndexes = room.game.gamePot[h].playerIndex;
          console.log("Side POT playerIndexes",playerIndexes);
          let SidePotPlayerIndex = [];
          let PokerWinnnerHands = [];
          for(let r=0; r < playerIndexes.length; r++){
            let maxHand = null;
            let playerCombineCards = combine(room.players[playerIndexes[r]].cards,2);
            let bordCombineCards = combine(room.game.board,3);
            let allPosibility = [];
            for(let x=0; x < playerCombineCards.length; x++){
              for(let y=0; y < bordCombineCards.length; y++){
                allPosibility.push(Sys.Poker.solve(bordCombineCards[y].concat(playerCombineCards[x])));
              }
            }
            let PLO5WinnerResult = Sys.Poker.winners(allPosibility);
            maxHand = Sys.Poker.solve(PLO5WinnerResult[0].cards);
            SidePotPlayerIndex.push({
              index : playerIndexes[r],
              hand : maxHand
            })
            PokerWinnnerHands.push(maxHand);
          }

          let PokerWinnerResult = Sys.Poker.winners(PokerWinnnerHands);
          console.log("No Of Winners :",PokerWinnerResult.length);

          
          let winplr,winAmount,winAmountPart,winTotalAmount;
          winTotalAmount = parseFloat(room.game.gamePot[h].sidePotAmount);
          winAmountPart = parseFloat(parseFloat(room.game.gamePot[h].sidePotAmount) / parseFloat(PokerWinnerResult.length));
          console.log("Win-Total-Amount",winTotalAmount)
          // Save winner


          for (let s = 0; s < PokerWinnerResult.length; s++) {
              console.log("tempWinner.length",PokerWinnerResult.length)
              if(s == PokerWinnerResult.length-1){
                winAmount = winTotalAmount;
              }else{
                winAmount = winAmountPart;
              }
              winTotalAmount = winTotalAmount - winAmountPart;

            if(PokerWinnerResult.length == PokerWinnnerHands.length){
                    console.log("ALL Sidepot Player Winners");
                    winplr = room.players[SidePotPlayerIndex[s].index];
                    winplr.hand = SidePotPlayerIndex[s].hand;
                    let bestCards = [];
                    for(let f=0; f < PokerWinnerResult[s].cards.length; f++){
                      if(f < 5){
                        console.log("card length", PokerWinnerResult[s].cards.length, PokerWinnerResult[s].cards[f]);
                        if(PokerWinnerResult[s].cards[f].value == '1'){ // If got '1' instead of 'A' 
                          PokerWinnerResult[s].cards[f].value = 'A';
                        }
                        bestCards.push(
                          PokerWinnerResult[s].cards[f].value + PokerWinnerResult[s].cards[f].suit.toUpperCase()
                        );
                      }
                    }
                    console.log("BestCards 1->",bestCards)
                    winplr.hand.bestCards = bestCards;
              }else{
                //for(let i=0; i< PokerWinnerResult.length; i++){
                  for(let k=0; k< SidePotPlayerIndex.length; k++){
                    if(JSON.stringify(SidePotPlayerIndex[k].hand.cards) == JSON.stringify(PokerWinnerResult[s].cards)){
                      console.log("POKER WINNER :",SidePotPlayerIndex[k].index);
                      winplr = room.players[SidePotPlayerIndex[k].index];
                      winplr.hand = SidePotPlayerIndex[k].hand;
                      let bestCards = [];
                      for(let f=0; f < PokerWinnerResult[s].cards.length; f++){
                        if(f < 5){ 
                          if(PokerWinnerResult[s].cards[f].value == '1'){ // If got '1' instead of 'A' 
                            PokerWinnerResult[s].cards[f].value = 'A';
                          }
                          bestCards.push(
                            PokerWinnerResult[s].cards[f].value + PokerWinnerResult[s].cards[f].suit.toUpperCase()
                          );
                        }
                      }
                      console.log("BestCards 2->",bestCards)
                      winplr.hand.bestCards = bestCards;
                    }
                  }
              // }
              }
              winplr.chips += parseFloat(winAmount);
              let sidePotPlayerSeatIndex =  room.game.gamePot[h].sidePotPlayerSeatIndex
            /** Start ::: Custom code for Side Pot Two Player (code is Petch) */
                let playersLength = 0;
                for (let i = 0; i < room.players.length; i += 1) {
                  if(room.players[i].status != 'Ideal' && room.players[i].status != 'Left'){
                    playersLength += 1;
                  }
                }
                console.log("################################### ::: SidePot Length :",playersLength )
              /* if(playersLength == 2 ){
                  sidePotPlayerSeatIndex = -1;
                }*/
              /** End ::: Custom code for Side Pot Two Player (code is Petch) */
              // Update Player Statistics

              let player = await Sys.Game.CashGame.PLO5.Services.PlayerServices.getById(winplr.id);
              player.statistics.cashgame.totalWonGame++; 
              player.statistics.cashgame.totalLoseGame = parseInt(player.statistics.cashgame.noOfPlayedGames)-parseInt(player.statistics.cashgame.totalWonGame);
              await Sys.Game.CashGame.PLO5.Services.PlayerServices.update(player.id, { statistics: player.statistics });
            room.gameWinners.push({
                playerId: winplr.id,
                playerName: winplr.playerName,
                amount: +parseFloat(winAmount).toFixed(2),
                hand: winplr.cards,
                uniqId:winplr.uniqId,
                bestCards : winplr.hand.bestCards,
                winningType : winplr.hand.name,
                rank : winplr.hand.rank,
                chips : parseFloat(winplr.chips),
                winnerSeatIndex : winplr.seatIndex,
                sidePotPlayerIndex:sidePotPlayerSeatIndex,
                sidePotPlayerId : room.game.gamePot[h].sidePotPlayerID, // Add for Testing
                rackAmount : 0
              });
          }
        }

        console.log(" room.game.gameMainPot :",room.game.gameMainPot);
        // Check Main Port Winner
        if(room.game.gameMainPot > 0){
          // let minPotWinner = [];
          let lastPlayerCount = 0;
          let checkWinerPlayerIndex = [];
          let winnerHands = [];
          for (let k = 0; k < room.players.length; k += 1) {
            if (room.players[k].folded === false && room.players[k].allIn === false && room.players[k].status ===  'Playing') {
              lastPlayerCount++;
            }
            if(room.players[k].folded === false && room.players[k].allIn === false && room.players[k].status ===  'Playing'){
              let maxHand = null;
              let playerCombineCards = combine(room.players[k].cards,2);
              let bordCombineCards = combine(room.game.board,3);
              if(bordCombineCards.length > 2){
                let allPosibility = [];
                for(let x=0; x < playerCombineCards.length; x++){
                  for(let y=0; y < bordCombineCards.length; y++){
                    allPosibility.push(Sys.Poker.solve(bordCombineCards[y].concat(playerCombineCards[x])));
                  }
                }
                let PLO5WinnerResult = Sys.Poker.winners(allPosibility);
                //console.log('PLO5WinnerResult : ',PLO5WinnerResult);
                  maxHand = Sys.Poker.solve(PLO5WinnerResult[0].cards);
                  checkWinerPlayerIndex.push({
                    index : k,
                    hand :  maxHand,
                  })
                  winnerHands.push(maxHand);
                  
              }else{
              
                maxHand = Sys.Poker.solve(room.players[k].cards);
                checkWinerPlayerIndex.push({
                  index : k,
                  hand :  maxHand,
                })
                winnerHands.push(maxHand);
                
              }
            }
          }

          let PokerWinnerResult = Sys.Poker.winners(winnerHands);
          console.log("No Of Winners :",PokerWinnerResult.length);

          let winplr, winAmount, winAmountPart, winTotalAmount;
          winTotalAmount = + parseFloat(room.game.gameMainPot).toFixed(4);
          winAmountPart = + parseFloat( parseFloat(room.game.gameMainPot) / parseFloat(PokerWinnerResult.length) ).toFixed(4);
          console.log("check for fixed float value", winAmountPart)
          console.log('Main Pot Winner : ',PokerWinnerResult.length);
          console.log('lastPlayerCount : ',lastPlayerCount);

          if(PokerWinnerResult.length == 1 && lastPlayerCount == 1){

            let index = 0;
            for(let i=0; i< PokerWinnerResult.length; i++){
              for(let k=0; k< checkWinerPlayerIndex.length; k++){
                if(JSON.stringify(checkWinerPlayerIndex[k].hand.cards) == JSON.stringify(PokerWinnerResult[i].cards)){
                  console.log("POKER WINNER :",checkWinerPlayerIndex[k].index);
                  winplr = room.players[checkWinerPlayerIndex[k].index];
                  winplr.hand = checkWinerPlayerIndex[k].hand;
                  let bestCards = [];
                  for(let f=0; f < checkWinerPlayerIndex[k].hand.cards.length; f++){
                    if(f < 5){ 
                      if(checkWinerPlayerIndex[k].hand.cards[f].value == '1'){ // If got '1' instead of 'A' 
                        checkWinerPlayerIndex[k].hand.cards[f].value = 'A';
                      }
                      bestCards.push(
                        checkWinerPlayerIndex[k].hand.cards[f].value + checkWinerPlayerIndex[k].hand.cards[f].suit.toUpperCase()
                      );
                    }
                  }
                  console.log("BestCards 3->",bestCards)
                  winplr.hand.bestCards = bestCards;
                  index = checkWinerPlayerIndex[k].index;
                  }
              }
            }

            if(room.game.status == 'ForceFinishedFolded'){
              room.game.gameRevertPoint.push({
                playerID : winplr.id,
                amount : winTotalAmount,
                playerIndex : index,
                forcefinishfolded : true,
              });
            }else{
              room.game.gameRevertPoint.push({
                playerID : winplr.id,
                amount : winTotalAmount,
                playerIndex : index,
                forcefinishfolded : false,
              });
            }


          }else{
            // Save winner
            for (let s = 0; s < PokerWinnerResult.length; s += 1) {
              if(PokerWinnerResult.length == winnerHands.length){
                  console.log("ALL Normal Player Winners");
                  winplr = room.players[checkWinerPlayerIndex[s].index];
                  winplr.hand = checkWinerPlayerIndex[s].hand;

                  let bestCards = [];
                  for(let f=0; f < checkWinerPlayerIndex[s].hand.cards.length; f++){
                    if(f < 5){
                      if(checkWinerPlayerIndex[s].hand.cards[f].value == '1'){ // If got '1' instead of 'A' 
                        checkWinerPlayerIndex[s].hand.cards[f].value = 'A';
                      }
                      bestCards.push(
                        checkWinerPlayerIndex[s].hand.cards[f].value + checkWinerPlayerIndex[s].hand.cards[f].suit.toUpperCase()
                      );
                    }
                  }
                  winplr.hand.bestCards = bestCards;

              }else{

                for(let k=0; k< checkWinerPlayerIndex.length; k++){
                  if(JSON.stringify(checkWinerPlayerIndex[k].hand.cards) == JSON.stringify(PokerWinnerResult[s].cards)){

                    winplr = room.players[checkWinerPlayerIndex[k].index];
                    winplr.hand = checkWinerPlayerIndex[k].hand;

                    let bestCards = [];
                    for(let f=0; f < checkWinerPlayerIndex[k].hand.cards.length; f++){
                      if(f < 5){
                        if(checkWinerPlayerIndex[k].hand.cards[f].value == '1'){ // If got '1' instead of 'A' 
                          checkWinerPlayerIndex[k].hand.cards[f].value = 'A';
                        }
                        bestCards.push(
                          checkWinerPlayerIndex[k].hand.cards[f].value + checkWinerPlayerIndex[k].hand.cards[f].suit.toUpperCase()
                        );
                      }
                    }
                    winplr.hand.bestCards = bestCards;

                  }
                }
              }

              if(s == PokerWinnerResult.length-1){
                winAmount = winTotalAmount;
              }else{
                winAmount = winAmountPart;
              }

              winTotalAmount = winTotalAmount - winAmountPart;
              winplr.chips += parseFloat(winAmount);

              // Update Player Statistics

              let player = await Sys.Game.CashGame.PLO5.Services.PlayerServices.getById(winplr.id);
              player.statistics.cashgame.totalWonGame++; 
              player.statistics.cashgame.totalLoseGame = parseInt(player.statistics.cashgame.noOfPlayedGames)-parseInt(player.statistics.cashgame.totalWonGame);
              await Sys.Game.CashGame.PLO5.Services.PlayerServices.update(player.id, { statistics: player.statistics });
              room.gameWinners.push({
                playerId: winplr.id,
                playerName: winplr.playerName,
                amount: +parseFloat(winAmount).toFixed(2),
                hand: winplr.cards,
                bestCards : winplr.hand.bestCards,
                winningType : winplr.hand.name,
                uniqId:winplr.uniqId,
                rank : winplr.hand.rank,
                chips : parseFloat(winplr.chips),
                winnerSeatIndex : winplr.seatIndex,
                sidePotPlayerIndex: -1, // main Port index,
                rackAmount : 0
              });
            }
          }
        }

        console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
        console.log("Game Winner :",room.gameWinners, room.game.gameNumber);
        console.log("Game RevertPoint :",room.game.gameRevertPoint, room.game.gameNumber);
        console.log(">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>");
    }
    }
    catch (e) {
      console.log("Error in checkForWinner :", e);
      return new Error(e);
    }
  },

  testWinner: async function () {
    try {

      /*let hand1 = {
          player: [ "AH","8D" ],
          board: [ "6D","5S","JS","3H","5C" ],
          cards: [ "6D","5S","JS","3H","5C","AH","8D"]};
 
     let  hand2 = {
          player: [ "KC","4D" ],
          board: ["6D","5S","JS","3H","5C" ],
          cards: ["6D","5S","JS","3H","5C","KC","4D" ]};
 
     let  hand3 = {
          player: [ "2D","5D" ],
          board: ["6D","5S","JS","3H","5C" ],
          cards: ["6D","5S","JS","3H","5C","2D","5D"]};*/


      let hand1 = {
        player: ["7C", "6D"],
        board: ["AD", "4D", "KD", "9D", "7D"],
        cards: ["AS", "4S", "KS", "9S", "7S", "7C", "6S"]
      };

      let hand2 = {
        player: ["3H", "KC"],
        board: ["AD", "4D", "KD", "9D", "7D"],
        cards: ["AS", "4S", "KS", "9S", "7S", ",3H", "KC"]
      };

      let hand3 = {
        player: ["2C", "8S"],
        board: ["AD", "4D", "KD", "9D", "7D"],
        cards: ["AS", "4S", "KS", "9S", "7S", "2C", "8S"]
      };


      let PokerWinnnerHands = [];

      let hand = Sys.Poker.solve(hand1.cards);
      PokerWinnnerHands.push(hand);
      hand = Sys.Poker.solve(hand2.cards);
      PokerWinnnerHands.push(hand);
      hand = Sys.Poker.solve(hand3.cards);
      PokerWinnnerHands.push(hand);
      console.log("poker hands winner", PokerWinnnerHands);
      let PokerWinnerResult = Sys.Poker.winners(PokerWinnnerHands);

      console.log("result", JSON.stringify(PokerWinnerResult), PokerWinnerResult.length);

    } catch (e) {
      console.log("Error: ", e);
    }


  },

  validateRevertPoint: async function(room, revertPoint){
    try{
      console.log("validate, game pot", room.game.pot);
      if(revertPoint.length > 0){
        let totalRevertPoint = + parseFloat( revertPoint.reduce((partial_sum, a) => parseFloat(partial_sum) + parseFloat(a.amount) , 0 )  ).toFixed(4);
        let sidePot = room.game.gamePot;
        let totalSidepot = + parseFloat( sidePot.reduce((partial_sum, a) => parseFloat(partial_sum) + parseFloat(a.sidePotAmount) , 0 )  ).toFixed(4);
        console.log("validate, totalRevertPoint", totalRevertPoint, totalSidepot);
        if(totalRevertPoint > ( room.game.pot - totalSidepot) ){
          let tempRevertPoint = [];
          let tempTotalPot = 0;
          for (let h = 0; h < revertPoint.length; h += 1) {
           if(tempTotalPot < ( room.game.pot - totalSidepot) ){
            tempTotalPot += revertPoint[h].amount;
            tempRevertPoint.push(revertPoint[h]);
           }
          }
          room.game.gameRevertPoint = tempRevertPoint;
          console.log("validate, room.game.gameRevertPoint", room.game.gameRevertPoint, tempTotalPot)
        }
      } 
      return true;  
    }catch(e){
      console.error("error in validationg revertpOint", e)
      return new Error(e);
    }
  },

  revertPoint: async function (room, isFolded) {
    try {
      console.log("folded----", isFolded)
      await module.exports.validateRevertPoint(room, room.game.gameRevertPoint);
      console.log("after validation room.game.gameRevertPoint", room.game.gameRevertPoint)
      // temp store revertpoint, to consider in rake
      room.game.otherData.gameRevertPoint = [...room.game.gameRevertPoint];
      // Send Revert Point to Player
      await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.gameInternalTransactions("AssignRevertPointAmount", room, isFolded, null, 0, null );   
    } catch (error) {
      console.error("Error in revertPoint", error);
      throw new Error(error.messga || "Error in revert point");
    }
  },

  getRunItTwiceWinners: async function(room, board, potIndex, sidepotTotal) {
    try {
      for (let h = 0; h < room.game.gamePot.length; h += 1) {
        let playerIndexes = room.game.gamePot[h].playerIndex;
        console.log('Side POT playerIndexes', playerIndexes);
        let SidePotPlayerIndex = [];
        let PokerWinnnerHands = [];
        for (let r = 0; r < playerIndexes.length; r++) {
          let maxHand = null;
          let playerCombineCards = combine(room.players[playerIndexes[r]].cards,2);
          let bordCombineCards = combine(board, 3);
          let allPosibility = [];
          for (let x = 0; x < playerCombineCards.length; x++) {
            for (let y = 0; y < bordCombineCards.length; y++) {
              allPosibility.push(Sys.Poker.solve(bordCombineCards[y].concat(playerCombineCards[x])));
            }
          }
          let PLO5WinnerResult = Sys.Poker.winners(allPosibility);
          maxHand = Sys.Poker.solve(PLO5WinnerResult[0].cards);
          SidePotPlayerIndex.push({
            index: playerIndexes[r],
            hand: maxHand
          });
          PokerWinnnerHands.push(maxHand);
        }

        let PokerWinnerResult = Sys.Poker.winners(PokerWinnnerHands);
        console.log('No Of Winners :', PokerWinnerResult.length);

        let winplr, winAmount, winAmountPart, winTotalAmount;
        let sidePotAmount = parseFloat(room.game.gamePot[h].sidePotAmount) / 2;
        winTotalAmount = sidePotAmount;
        winAmountPart = parseFloat(sidePotAmount / parseFloat(PokerWinnerResult.length));
        console.log('Win-Total-Amount', winTotalAmount);
        // Save winner

        for (let s = 0; s < PokerWinnerResult.length; s++) {
          console.log('tempWinner.length', PokerWinnerResult.length);
          if (s == PokerWinnerResult.length - 1) {
            winAmount = winTotalAmount;
          } else {
            winAmount = winAmountPart;
          }
          winTotalAmount = winTotalAmount - winAmountPart;
          sidepotTotal -= winAmount;

          if (PokerWinnerResult.length == PokerWinnnerHands.length) {
            console.log('ALL Sidepot Player Winners');
            winplr = room.players[SidePotPlayerIndex[s].index];
            winplr.hand = SidePotPlayerIndex[s].hand;
            let bestCards = [];
            for (let f = 0; f < PokerWinnerResult[s].cards.length; f++) {
              if(f < 5){
                console.log('card length',PokerWinnerResult[s].cards.length,PokerWinnerResult[s].cards[f]);
                if(PokerWinnerResult[s].cards[f].value == '1'){ // If got '1' instead of 'A' 
                  PokerWinnerResult[s].cards[f].value = 'A';
                }

                bestCards.push(PokerWinnerResult[s].cards[f].value + PokerWinnerResult[s].cards[f].suit.toUpperCase());
              }
            }
            if(winplr.hand.name == 'Straight Flush' && winplr.hand.rank == 9){
              if(winplr.hand.descr == 'Royal Flush'){
                winplr.hand.name = winplr.hand.descr;
                winplr.hand.rank = parseInt(winplr.hand.rank + 1);
              }
            }
            console.log('BestCards 1->', bestCards);
            winplr.hand.bestCards = bestCards;
          } else {
            //for(let i=0; i< PokerWinnerResult.length; i++){
            for (let k = 0; k < SidePotPlayerIndex.length; k++) {
              if (JSON.stringify(SidePotPlayerIndex[k].hand.cards) == JSON.stringify(PokerWinnerResult[s].cards)){
                console.log('POKER WINNER :', SidePotPlayerIndex[k].index);
                winplr = room.players[SidePotPlayerIndex[k].index];
                winplr.hand = SidePotPlayerIndex[k].hand;
                let bestCards = [];
                for (let f = 0; f < PokerWinnerResult[s].cards.length; f++) {
                  if(f < 5){
                    console.log('card length',PokerWinnerResult[s].cards.length,PokerWinnerResult[s].cards[f]);
                    if(PokerWinnerResult[s].cards[f].value == '1'){ // If got '1' instead of 'A' 
                      PokerWinnerResult[s].cards[f].value = 'A';
                    }

                    bestCards.push(PokerWinnerResult[s].cards[f].value + PokerWinnerResult[s].cards[f].suit.toUpperCase()); 
                  }
                }
                if(winplr.hand.name == 'Straight Flush' && winplr.hand.rank == 9){
                  if(winplr.hand.descr == 'Royal Flush'){
                    winplr.hand.name = winplr.hand.descr;
                    winplr.hand.rank = parseInt(winplr.hand.rank + 1);
                  }
                }
                console.log('BestCards 2->', bestCards);
                winplr.hand.bestCards = bestCards;
              }
            }
            // }
          }
          winplr.chips += parseFloat(winAmount);
          let sidePotPlayerSeatIndex = room.game.gamePot[h].sidePotPlayerSeatIndex;
          /** Start ::: Custom code for Side Pot Two Player (code is Petch) */
          let playersLength = 0;
          for (let i = 0; i < room.players.length; i += 1) {
            if (room.players[i].status != 'Ideal' && room.players[i].status != 'Left'){
              playersLength += 1;
            }
          }
          console.log('################################### ::: SidePot Length :',playersLength);
          /* if(playersLength == 2 ){
                sidePotPlayerSeatIndex = -1;
              }*/
          /** End ::: Custom code for Side Pot Two Player (code is Petch) */

          room.gameWinners.push({
            playerId: winplr.id,
            playerName: winplr.playerName,
            amount: +parseFloat(winAmount).toFixed(2),
            hand: winplr.cards,
            uniqId: winplr.uniqId,
            bestCards: winplr.hand.bestCards,
            winningType: winplr.hand.name,
            rank: winplr.hand.rank,
            chips: parseFloat(winplr.chips),
            winnerSeatIndex: winplr.seatIndex,
            sidePotPlayerIndex: sidePotPlayerSeatIndex,
            sidePotPlayerId: room.game.gamePot[h].sidePotPlayerID, // Add for Testing
            // potIndex: 'sidePot' + potIndex,
            rackAmount: 0,
            // remainPot: winAmount
          });
        }
      }

      console.log(' room.game.gameMainPot :', room.game.gameMainPot);
      // Check Main Port Winner
      if (room.game.gameMainPot > 0) {
        // let minPotWinner = [];
        let lastPlayerCount = 0;
        let checkWinerPlayerIndex = [];
        let winnerHands = [];
        for (let k = 0; k < room.players.length; k += 1) {
          if (room.players[k].folded === false && room.players[k].status === 'Playing'){
            lastPlayerCount++;
          }
          if (room.players[k].folded === false && room.players[k].allIn === false && room.players[k].status === 'Playing') {
            let maxHand = null;
            let playerCombineCards = combine(room.players[k].cards, 2);
            let bordCombineCards = combine(board, 3);
            if (bordCombineCards.length > 2) {
              let allPosibility = [];
              for (let x = 0; x < playerCombineCards.length; x++) {
                for (let y = 0; y < bordCombineCards.length; y++) {
                  allPosibility.push(Sys.Poker.solve(bordCombineCards[y].concat(playerCombineCards[x])));
                }
              }
              let PLO5WinnerResult = Sys.Poker.winners(allPosibility);
              //console.log('PLO5WinnerResult : ',PLO5WinnerResult);
              maxHand = Sys.Poker.solve(PLO5WinnerResult[0].cards);
              checkWinerPlayerIndex.push({
                index: k,
                hand: maxHand
              });
              winnerHands.push(maxHand);
            } else {
              maxHand = Sys.Poker.solve(room.players[k].cards);
              checkWinerPlayerIndex.push({
                index: k,
                hand: maxHand
              });
              winnerHands.push(maxHand);
            }
          }
        }

        let PokerWinnerResult = Sys.Poker.winners(winnerHands);
        console.log('No Of Winners :', PokerWinnerResult.length);
        winTotalAmount = +parseFloat(room.game.gameMainPot / 2).toFixed(4);
        winAmountPart = +parseFloat(parseFloat(room.game.gameMainPot / 2) / parseFloat(PokerWinnerResult.length)).toFixed(4);
        console.log('check for fixed float value', winAmountPart);
        console.log('Main Pot Winner : ', PokerWinnerResult.length);
        console.log('lastPlayerCount : ', lastPlayerCount);

        if (PokerWinnerResult.length == 1 && lastPlayerCount == 1) {
          let index = 0;
          for (let i = 0; i < PokerWinnerResult.length; i++) {
            for (let k = 0; k < checkWinerPlayerIndex.length; k++) {
              if (JSON.stringify(checkWinerPlayerIndex[k].hand.cards) == JSON.stringify(PokerWinnerResult[i].cards)) {
                console.log('POKER WINNER :', checkWinerPlayerIndex[k].index);
                winplr = room.players[checkWinerPlayerIndex[k].index];
                winplr.hand = checkWinerPlayerIndex[k].hand;
                let bestCards = [];
                for (let f = 0; f < checkWinerPlayerIndex[k].hand.cards.length;f++) {
                  if(f < 5){
                    if(checkWinerPlayerIndex[k].hand.cards[f].value == '1'){ // If got '1' instead of 'A' 
                      checkWinerPlayerIndex[k].hand.cards[f].value = 'A';
                    }

                    bestCards.push(checkWinerPlayerIndex[k].hand.cards[f].value + checkWinerPlayerIndex[k].hand.cards[f].suit.toUpperCase());
                  }
                  
                }
                if(winplr.hand.name == 'Straight Flush' && winplr.hand.rank == 9){
                  if(winplr.hand.descr == 'Royal Flush'){
                    winplr.hand.name = winplr.hand.descr;
                    winplr.hand.rank = parseInt(winplr.hand.rank + 1);
                  }
                }
                console.log('BestCards 3->', bestCards);
                winplr.hand.bestCards = bestCards;
                index = checkWinerPlayerIndex[k].index;
              }
            }
          }

          if (room.game.status == 'ForceFinishedFolded') {
            room.game.gameRevertPoint.push({
              playerID: winplr.id,
              amount: winTotalAmount,
              playerIndex: index,
              forcefinishfolded: true
            });
          } else {
            room.game.gameRevertPoint.push({
              playerID: winplr.id,
              amount: winTotalAmount,
              playerIndex: index,
              forcefinishfolded: false
            });
          }
        } else {
          // Save winner
          for (let s = 0; s < PokerWinnerResult.length; s += 1) {
            if (PokerWinnerResult.length == winnerHands.length) {
              console.log('ALL Normal Player Winners');
              winplr = room.players[checkWinerPlayerIndex[s].index];
              winplr.hand = checkWinerPlayerIndex[s].hand;

              let bestCards = [];
              for (let f = 0; f < checkWinerPlayerIndex[s].hand.cards.length; f++) {
                if( f < 5){
                  if(checkWinerPlayerIndex[s].hand.cards[f].value == '1'){ // If got '1' instead of 'A' 
                    checkWinerPlayerIndex[s].hand.cards[f].value = 'A';
                  }

                  bestCards.push(checkWinerPlayerIndex[s].hand.cards[f].value + checkWinerPlayerIndex[s].hand.cards[f].suit.toUpperCase());
                }
              }
              if(winplr.hand.name == 'Straight Flush' && winplr.hand.rank == 9){
                if(winplr.hand.descr == 'Royal Flush'){
                  winplr.hand.name = winplr.hand.descr;
                  winplr.hand.rank = parseInt(winplr.hand.rank + 1);
                }
              }
              winplr.hand.bestCards = bestCards;
            } else {
              for (let k = 0; k < checkWinerPlayerIndex.length; k++) {
                if (JSON.stringify(checkWinerPlayerIndex[k].hand.cards) == JSON.stringify(PokerWinnerResult[s].cards)) {
                  winplr = room.players[checkWinerPlayerIndex[k].index];
                  winplr.hand = checkWinerPlayerIndex[k].hand;

                  let bestCards = [];
                  for (let f = 0; f < checkWinerPlayerIndex[k].hand.cards.length; f++) {
                    if(f < 5){
                      if(checkWinerPlayerIndex[k].hand.cards[f].value == '1'){ // If got '1' instead of 'A' 
                        checkWinerPlayerIndex[k].hand.cards[f].value = 'A';
                      }

                      bestCards.push(checkWinerPlayerIndex[k].hand.cards[f].value +checkWinerPlayerIndex[k].hand.cards[f].suit.toUpperCase());
                    }
                  }
                  if(winplr.hand.name == 'Straight Flush' && winplr.hand.rank == 9){
                    if(winplr.hand.descr == 'Royal Flush'){
                      winplr.hand.name = winplr.hand.descr;
                      winplr.hand.rank = parseInt(winplr.hand.rank + 1);
                    }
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

            room.gameWinners.push({
              playerId: winplr.id,
              playerName: winplr.playerName,
              amount: +parseFloat(winAmount).toFixed(2),
              hand: winplr.cards,
              bestCards: winplr.hand.bestCards,
              winningType: winplr.hand.name,
              uniqId: winplr.uniqId,
              rank: winplr.hand.rank,
              chips: parseFloat(winplr.chips),
              winnerSeatIndex: winplr.seatIndex,
              sidePotPlayerIndex: -1, // main Port index,
              // potIndex: 'mainPot' + potIndex,
              rackAmount: 0,
              // remainPot: parseInt(room.game.gameMainPot) / 2 - parseInt(winAmount)
            });
          }
        }
      }

      console.log('>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>');
      console.log('Game Winner :', room.gameWinners, room.game.gameNumber);
      console.log('Game RevertPoint :',room.game.gameRevertPoint,room.game.gameNumber);
      console.log('>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>');
    } catch (err) {
      console.log("Error in run it twice winners",err);
    }
  },

  getHand: async function(cards, board) {
    try {
      console.log("PlayerProccess getHand Called");
      console.log("cards", cards);
      console.log("board", board);
      let hands = board.concat(cards);
      console.log("hands", hands);
      let result = Sys.Poker.solve(hands);

			let cardDecide = [];
			cardDecide.push(result);

      let data = {
        bestCards : [],
        message : '',
        rank : ''
      };
			let checkCards = Sys.Poker.winners(cardDecide);
			for (let i = 0; i < checkCards.length; i++) {
				const checkCardsData = checkCards[i];
				for(let j = 0; j < checkCardsData.cards.length; j++){
          if(j < 5){ // For Having Maximum 5 Cards in best cards
            if(checkCardsData.cards[j].value == '1'){ // If got '1' instead of 'A' 
              checkCardsData.cards[j].value = 'A';
            }
            data.bestCards.push(
              checkCardsData.cards[j].value + checkCardsData.cards[j].suit.toUpperCase()
            );
          }
				}
				data.message = checkCardsData.name.replace(/ /g,'');
        data.rank = checkCardsData.rank;

        // Custom Code for making hands name royal flush and rank 10
        if(checkCardsData.name == 'Straight Flush' && checkCardsData.rank == 9){
					if(checkCardsData.descr == 'Royal Flush'){
						data.message = checkCardsData.descr.replace(/ /g,'');
						data.rank = parseInt(data.rank + 1);
					}
				}
      }

      console.log("==========================================================");
      console.log("<==> Player Hand Information <==>");
      console.log("bestCards :", data.bestCards);
      console.log("message :", data.message);
      console.log("rank :", data.rank);
      console.log("==========================================================");
      return data;
    } catch (error){
      console.log("Error in PlayerProcess.getHand :", error);
      return new Error(error);
    }
  },
}


function combine(set, k){
  var i, j, combs, head, tailcombs;
  // There is no way to take e.g. sets of 5 elements from
  // a set of 4.
  if (k > set.length || k <= 0) {
      return [];
  }
  // K-sized set has only one K-sized subset.
  if (k == set.length) {
      return [set];
  }
  // There is N 1-sized subsets in a N-sized set.
  if (k == 1) {
      combs = [];
      for (i = 0; i < set.length; i++) {
          combs.push([set[i]]);
      }
      return combs;
  }
  combs = [];
  for (i = 0; i < set.length - k + 1; i++) {
      // head is a list that includes only our current element.
      head = set.slice(i, i + 1);
      // We take smaller combinations from the subsequent elements
      tailcombs = combine(set.slice(i + 1), k - 1);
      // For each (k-1)-combination we join it with the current
      // and store it to the set of k-combinations.
      for (j = 0; j < tailcombs.length; j++) {
          combs.push(head.concat(tailcombs[j]));
      }
  }
  return combs;
} 
