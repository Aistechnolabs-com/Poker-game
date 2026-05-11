const Sys = require('../../Boot/Sys');
const moment = require('moment');
const mongoose = require('mongoose');
module.exports = {

  game: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        cashGameHistoryActive: 'active',
        type: 'normal',
        tableType: 'texas'
      };
      return res.render('cashGame/poker-texas/gameHistory', data);
    } catch (e) {
      console.error("Error while rendering game page", e);
      return res.redirect('/dashboard')
    }
  },

  gameHistory: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let query = {};
      if (search != '') {
        query = {
          gameNumber: {
            $regex: '.*' + search + '.*'
          }
        };
      }

      let gameCount = await Sys.App.Services.GameService.getGameCount(query);
      //let gameCount = gameC.length;
      let data = await Sys.App.Services.GameService.getGameDatatable(query, length, start);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': gameCount,
        'recordsFiltered': gameCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in gameHistory", e);
      return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
    }
  },

  tableHistory: async function (req, res) {
    try {
      // let game = await load('App/Models/Game').findOne({id : req.params.id});
      let game = await Sys.App.Services.GameService.getSingleGameData({
        _id: req.params.id
      });
      let allPlayer = game.players;
      let gameHistory = game.players;
      let history = game.history;
      let winner = game.winners;
      let count = 0;

      for (var j = 0; j < allPlayer.length; j++) {
        allPlayer[j].count = count = count + 1;
        for (var k = 0; k < allPlayer[j].cards.length; k++) {
          allPlayer[j].cards[k] = '<img src="/card/' + allPlayer[j].cards[k] + '.png" width="70px">';
        }
      }

      for (var w = 0; w < winner.length; w++) {
        winner[w].count = count = count + 1;
        for (var wk = 0; wk < winner[w].hand.length; wk++) {
          winner[w].hand[wk] = '<img src="/card/' + winner[w].hand[wk] + '.png" width="70px">';
        }
      }

      for (var h = 0; h < history; h++) {
        history[h].history = history[h].history;
      }

      for (var d = 0; d < game.deck.length; d++) {
        game.deck[d] = '<img src="/card/' + game.deck[d] + '.png" width="70px">&nbsp;&nbsp;';
      }

      return res.render('cashGame/poker-texas/tableHistory', {
        players: allPlayer,
        gameHistory: gameHistory,
        winners: winner,
        games: game,
        historys: history
      });
    } catch (e) {
      console.error("Error in tableHistory", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  gameOmaha: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        cashOmActive: 'active',
        type: 'normal',
        tableType: 'omaha'
      };
      return res.render('cashGame/poker-omaha/gameHistory', data);
    } catch (e) {
      console.error("Error in gameOmaha", e);
      return res.redirect('/dashboard')
    }
  },

  getGameHistory: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let query = {};
      if (search != '') {
        query = {
          gameNumber: {
            $regex: '.*' + search + '.*'
          }
        };
      }

      let gameCount = await Sys.App.Services.GameService.getGameCount(query);
      //let gameCount = gameC.length;
      let data = await Sys.App.Services.GameService.getGameDatatable(query, length, start);

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': gameCount,
        'recordsFiltered': gameCount,
        'data': data
      };
      res.send(obj);
    } catch (e) {
      console.error("Error in getGameHistory API", e);
      return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
    }
  },

  getTableHistoryOmaha: async function (req, res) {
    try {
      // let game = await load('App/Models/Game').findOne({id : req.params.id});
      let game = await Sys.App.Services.GameService.getSingleGameData({
        _id: req.params.id
      });
      let allPlayer = game.players;
      let gameHistory = game.players;
      let history = game.history;
      let winner = game.winners;
      let count = 0;

      for (var j = 0; j < allPlayer.length; j++) {
        allPlayer[j].count = count = count + 1;
        for (var k = 0; k < allPlayer[j].cards.length; k++) {
          allPlayer[j].cards[k] = '<img src="/card/' + allPlayer[j].cards[k] + '.png" width="70px">';
        }
      }

      for (var w = 0; w < winner.length; w++) {
        winner[w].count = count = count + 1;
        for (var wk = 0; wk < winner[w].hand.length; wk++) {
          winner[w].hand[wk] = '<img src="/card/' + winner[w].hand[wk] + '.png" width="70px">';
        }
      }

      for (var h = 0; h < history; h++) {
        history[h].history = history[h].history;
      }

      for (var d = 0; d < game.deck.length; d++) {
        game.deck[d] = '<img src="/card/' + game.deck[d] + '.png" width="70px">&nbsp;&nbsp;';
      }

      return res.render('cashGame/poker-omaha/tableHistory', {
        players: allPlayer,
        gameHistory: gameHistory,
        winners: winner,
        games: game,
        historys: history
      });
    } catch (e) {
      console.error("Error in getTableHistoryOmaha", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  /**
   * Sit & Go Tournament
   */
  texasGameHistorySitGo: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        sitTexActive: 'active',
        type: 'sitgo',
        tableType: 'texas'
      };
      return res.render('sitGoTournament/poker-texas/gameHistory', data);
    } catch (e) {
      console.log("Error in texasGameHistorySitGo", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  gameHistorySitGo: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let query = {};
      if (search != '') {
        query = {
          gameNumber: {
            $regex: '.*' + search + '.*'
          }
        };
      }

      let gameCount = await Sys.App.Services.GameService.getGameCount(query);
      //let gameCount = gameC.length;
      let data = await Sys.App.Services.GameService.getGameDatatable(query, length, start);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': gameCount,
        'recordsFiltered': gameCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in gameHistorySitGo", e);
      return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
    }
  },

  tableHistorySitGo: async function (req, res) {
    try {
      // let game = await load('App/Models/Game').findOne({id : req.params.id});
      let game = await Sys.App.Services.GameService.getSingleGameData({
        _id: req.params.id
      });
      let allPlayer = game.players;
      let gameHistory = game.players;
      let history = game.history;
      let winner = game.winners;
      let count = 0;

      for (var j = 0; j < allPlayer.length; j++) {
        allPlayer[j].count = count = count + 1;
        for (var k = 0; k < allPlayer[j].cards.length; k++) {
          allPlayer[j].cards[k] = '<img src="/card/' + allPlayer[j].cards[k] + '.png" width="70px">';
        }
      }

      for (var w = 0; w < winner.length; w++) {
        winner[w].count = count = count + 1;
        for (var wk = 0; wk < winner[w].hand.length; wk++) {
          winner[w].hand[wk] = '<img src="/card/' + winner[w].hand[wk] + '.png" width="70px">';
        }
      }

      for (var h = 0; h < history; h++) {
        history[h].history = history[h].history;
      }

      for (var d = 0; d < game.deck.length; d++) {
        game.deck[d] = '<img src="/card/' + game.deck[d] + '.png" width="70px">&nbsp;&nbsp;';
      }

      return res.render('cashGame/poker-texas/tableHistory', {
        players: allPlayer,
        gameHistory: gameHistory,
        winners: winner,
        games: game,
        historys: history
      });
    } catch (e) {
      console.error("Error in tableHistorySitGo", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  gameHistoryOmahaSitGo: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        gameHistoryActive: 'active',
        type: 'normal',
        tableType: 'omaha'
      };
      return res.render('cashGame/poker-omaha/gameHistory', data);
    } catch (e) {
      console.error("Error while rendering gameHistoryOmagaSitGo", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  getGameHistorySitGo: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let query = {};
      if (search != '') {
        query = {
          gameNumber: {
            $regex: '.*' + search + '.*'
          }
        };
      }

      let gameCount = await Sys.App.Services.GameService.getGameCount(query);
      //let gameCount = gameC.length;
      let data = await Sys.App.Services.GameService.getGameDatatable(query, length, start);

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': gameCount,
        'recordsFiltered': gameCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getGameHistorySitGo", e);
      return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
    }
  },

  getTableHistoryOmahaSitGo: async function (req, res) {
    try {
      // let game = await load('App/Models/Game').findOne({id : req.params.id});
      let game = await Sys.App.Services.GameService.getSingleGameData({
        _id: req.params.id
      });
      let allPlayer = game.players;
      let gameHistory = game.players;
      let history = game.history;
      let winner = game.winners;
      let count = 0;

      for (var j = 0; j < allPlayer.length; j++) {
        allPlayer[j].count = count = count + 1;
        for (var k = 0; k < allPlayer[j].cards.length; k++) {
          allPlayer[j].cards[k] = '<img src="/card/' + allPlayer[j].cards[k] + '.png" width="70px">';
        }
      }

      for (var w = 0; w < winner.length; w++) {
        winner[w].count = count = count + 1;
        for (var wk = 0; wk < winner[w].hand.length; wk++) {
          winner[w].hand[wk] = '<img src="/card/' + winner[w].hand[wk] + '.png" width="70px">';
        }
      }

      for (var h = 0; h < history; h++) {
        history[h].history = history[h].history;
      }

      for (var d = 0; d < game.deck.length; d++) {
        game.deck[d] = '<img src="/card/' + game.deck[d] + '.png" width="70px">&nbsp;&nbsp;';
      }

      return res.render('cashGame/poker-omaha/tableHistory', {
        players: allPlayer,
        gameHistory: gameHistory,
        winners: winner,
        games: game,
        historys: history
      });
    } catch (e) {
      console.error("Error in getTableHistoryOmaha", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  /**
    Regular Tournament
  **/
  gameRegularTou: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        regulayActiveHi: 'active',
        sitActive: 'active',
        type: 'normal',
        tableType: 'texas'
      };
      return res.render('cashGame/poker-texas/gameHistory', data);
    } catch (e) {
      console.error("Error in gameRegularTou", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  gameHistoryRegularTou: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let query = {};
      if (search != '') {
        query = {
          gameNumber: {
            $regex: '.*' + search + '.*'
          }
        };
      } 

      let gameCount = await Sys.App.Services.GameService.getGameCount(query);
      //let gameCount = gameC.length;
      let data = await Sys.App.Services.GameService.getGameDatatable(query, length, start);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': gameCount,
        'recordsFiltered': gameCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in gameHistoryRegularTou", e);
      return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
    }
  },

  tableHistoryRegularTou: async function (req, res) {
    try {
      // let game = await load('App/Models/Game').findOne({id : req.params.id});
      let game = await Sys.App.Services.GameService.getSingleGameData({
        _id: req.params.id
      });
      let allPlayer = game.players;
      let gameHistory = game.players;
      let history = game.history;
      let winner = game.winners;
      let count = 0;

      for (var j = 0; j < allPlayer.length; j++) {
        allPlayer[j].count = count = count + 1;
        for (var k = 0; k < allPlayer[j].cards.length; k++) {
          allPlayer[j].cards[k] = '<img src="/card/' + allPlayer[j].cards[k] + '.png" width="70px">';
        }
      }

      for (var w = 0; w < winner.length; w++) {
        winner[w].count = count = count + 1;
        for (var wk = 0; wk < winner[w].hand.length; wk++) {
          winner[w].hand[wk] = '<img src="/card/' + winner[w].hand[wk] + '.png" width="70px">';
        }
      }

      for (var h = 0; h < history; h++) {
        history[h].history = history[h].history;
      }

      for (var d = 0; d < game.deck.length; d++) {
        game.deck[d] = '<img src="/card/' + game.deck[d] + '.png" width="70px">&nbsp;&nbsp;';
      }

      return res.render('cashGame/poker-texas/tableHistory', {
        players: allPlayer,
        gameHistory: gameHistory,
        winners: winner,
        games: game,
        historys: history
      });
    } catch (e) {
      console.error("Error in tableHistoryRegularTou", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  gameOmahaRegularTou: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        regulayOmahaActiveHi: 'active',
        type: 'normal',
        tableType: 'omaha'
      };
      return res.render('cashGame/poker-omaha/gameHistory', data);
    } catch (e) {
      console.error("Error in gameOmahaRegularTou", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  getGameHistoryRegularTou: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let query = {};
      if (search != '') {
        query = {
          gameNumber: {
            $regex: '.*' + search + '.*'
          }
        };
      }

      let gameCount = await Sys.App.Services.GameService.getGameCount(query);
      //let gameCount = gameC.length;
      let data = await Sys.App.Services.GameService.getGameDatatable(query, length, start);

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': gameCount,
        'recordsFiltered': gameCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getGameHistoryRegularTou", e);
      return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
    }
  },

  getTableHistoryOmahaRegularTou: async function (req, res) {
    try {
      // let game = await load('App/Models/Game').findOne({id : req.params.id});
      let game = await Sys.App.Services.GameService.getSingleGameData({
        _id: req.params.id
      });
      let allPlayer = game.players;
      let gameHistory = game.players;
      let history = game.history;
      let winner = game.winners;
      let count = 0;

      for (var j = 0; j < allPlayer.length; j++) {
        allPlayer[j].count = count = count + 1;
        for (var k = 0; k < allPlayer[j].cards.length; k++) {
          allPlayer[j].cards[k] = '<img src="/card/' + allPlayer[j].cards[k] + '.png" width="70px">';
        }
      }

      for (var w = 0; w < winner.length; w++) {
        winner[w].count = count = count + 1;
        for (var wk = 0; wk < winner[w].hand.length; wk++) {
          winner[w].hand[wk] = '<img src="/card/' + winner[w].hand[wk] + '.png" width="70px">';
        }
      }

      for (var h = 0; h < history; h++) {
        history[h].history = history[h].history;
      }

      for (var d = 0; d < game.deck.length; d++) {
        game.deck[d] = '<img src="/card/' + game.deck[d] + '.png" width="70px">&nbsp;&nbsp;';
      }

      return res.render('cashGame/poker-omaha/tableHistory', {
        players: allPlayer,
        gameHistory: gameHistory,
        winners: winner,
        games: game,
        historys: history
      });
    } catch (e) {
      console.error("Error in getTableHistoryOmahaRegularTou", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  allGameHistoryLimited: async function (req, res) {
    try {
      let game = await Sys.App.Services.GameService.getLimitedGame({});

      for (var m = 0; m < game.length; m++) {
        let dt = new Date(game[m].updatedAt);
        game[m].createdAtFormated = moment(dt).format('YYYY/MM/DD');
      }
      const obj = {
        'draw': req.query.draw,
        'data': game
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in allGameHistoryLimited",e);
      return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
    }
  },

  allGameData: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        allGameHistory: 'active',
      };
      return res.render('game/game', data);
    } catch (e) {
      console.log("Error in allGameData", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  allPlayerGameData: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        playerHistory: 'active',
        reportMenu: 'active'
      };
      return res.render('reports/playerSummary', data);
    } catch (e) {
      console.error("Error in allPlayerGameData", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  getAllGameData: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let defaultEndDate = moment();
      let defaultStartDate = moment().subtract(24, 'hours');
      let search = req.query.search ? req.query.search.value : '';
      let type = req.query.type;
      let query = {
        createdAt: {
          $gte: new Date(defaultStartDate),
          $lt: new Date(defaultEndDate)
        },
        isTournamentTable:(type === 'true')
      };
      if (search != '') {
        query = {
          gameNumber: {
            $regex: '.*' + search + '.*'
          },
          isTournamentTable:(type === 'true')
        };
      }

      if (req.query.is_date_search == "yes" && search == '') {
        const startDate = new Date(req.query.start_date);
        const endDate = new Date(req.query.end_date);
        startDate.setHours(0);
        endDate.setHours(23, 59, 59, 999);
        query = {
          createdAt: {
            $gte: startDate,
            $lte: endDate
          },isTournamentTable:(type === 'true')
        };
      }
      if (req.query.is_date_search == "yes" && search != '') {
        const startDate = new Date(req.query.start_date);
        const endDate = new Date(req.query.end_date);
        startDate.setHours(0);
        endDate.setHours(23, 59, 59, 999);
        query = {
          gameNumber: {
            $regex: '.*' + search + '.*'
          },
          createdAt: {
            $gte: startDate,
            $lte: endDate
          },isTournamentTable:(type === 'true')
        };
      }
      let column = ['gameNumber', 'roomId', 'tableName', 'smallBlind', 'bigBlind', 'status', 'pot', 'createdAt','rakeDistribution'];
      let gameCount = await Sys.App.Services.GameService.getGameCount(query);
      let data = await Sys.App.Services.GameService.getAllGameDataTable(query, length, start, column);
      console.log("getAllGameData", data.length);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': gameCount,
        'recordsFiltered': gameCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getAllGameData",e);
      return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
    }
  },

  getPlayerAllGameData: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let defaultEndDate = moment();
      let defaultStartDate = moment().subtract(24, 'hours');
      let search = req.query.search ? req.query.search.value : '';
      let type = req.query.type;
      let query = {createdAt: {
        $gte: new Date(defaultStartDate),
        $lte: new Date(defaultEndDate)
      },isTournamentTable:(type === 'true')};
      if (search != '') {
        query = {
          gameNumber: {
            $regex: '.*' + search + '.*'
          },isTournamentTable:(type === 'true')
        };
      }

      if (req.query.is_date_search == "yes" && search == '') {
        const startDate = new Date(req.query.start_date);
        const endDate = new Date(req.query.end_date);
        startDate.setHours(0);
        endDate.setHours(23, 59, 59, 999);
        query = {
          createdAt: {
            $gte: startDate,
            $lte: endDate
          },isTournamentTable:(type === 'true')
        };
      }
      if (req.query.is_date_search == "yes" && search != '') {
        const startDate = new Date(req.query.start_date);
        const endDate = new Date(req.query.end_date);
        startDate.setHours(0);
        endDate.setHours(23, 59, 59, 999);
        query = {
          gameNumber: {
            $regex: '.*' + search + '.*'
          },
          createdAt: {
            $gte: startDate,
            $lte: endDate
          },isTournamentTable:(type === 'true')
        };
      }
      let column = ['gameNumber', 'roomId', 'tableName', 'smallBlind', 'bigBlind', 'status', 'pot', 'createdAt'];
      let gameCount = await Sys.App.Services.GameService.getGameCount(query);
      let data = await Sys.App.Services.GameService.getAllGameDataTable(query, length, start, column);
      console.log("getAllGameData", data.length)
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': gameCount,
        'recordsFiltered': gameCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error('Error in getPlayerAllGameData',e);
      return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
    }
  },

  allGameHistory: async function (req, res) {
    try {
      let game = await Sys.App.Services.GameService.getSingleGameData({gameNumber:req.params.id});
      if (!game){
         game = await Sys.App.Services.GameService.getSingleGameData({_id:mongoose.Types.ObjectId(req.params.id)});
      }
      let dt = moment(new Date(game.createdAt)).format('YYYY/MM/DD,h:mm:ss a');
      let startTime = moment(game.createdAt);
      let endTime = moment(game.updatedAt);
      const duration = endTime.diff(startTime, 'minutes', true);
      let gameDates = {
        createdAt: dt,
        updatedAt: moment(new Date(game.updatedAt)).format('YYYY/MM/DD,h:mm:ss a'),
        gameDuration: duration.toFixed(2)
      }
      let allPlayer = game.players;
      let gameHistory = game.players;
      let history = game.history;
      let winner = game.winners;
      let totalBet = 0;
      let remaining_Chips = 0
      let distribution = []
      let AgentsRole = []
      //start code  
      var totalRackOfTheGame = 0;

      let totalBetAmount = game.roundBets.reduce((a, b) => a + b, 0)
      if(!game.rakeCap.length){
      
        game.roundBets.map( bet =>{ 
        totalBet = bet ?  parseFloat(parseFloat(bet).toFixed(2)) + parseFloat(parseFloat( totalBet ).toFixed(4)): parseFloat(totalBet)
        })        
        totalRackOfTheGame=eval(parseFloat((parseFloat(totalBet) * parseFloat(game.rakePercenage)) / 100).toFixed(4));
      }else{
        totalRackOfTheGame=game.rakeCap[0].totalRackOfGame;
      }
      let RackDeductions = []
      totalBet = 0; 
      let totalRake = 0;
      let totalPot = {
        name: "Total Game Pot",
        action: "Pot",
        type: "Deposit",
        chips: game.pot
      }
      remaining_Chips = parseFloat(remaining_Chips + game.pot)
      distribution.push(totalPot);
      for (let index = 0; index < game.players.length; index++) {
        let player = {};
        player.playerName = game.players[index].playerName;
        player.bets = game.roundBets[index] ? parseFloat(game.roundBets[index]).toFixed(4) : "-"
        totalBet = player.bets && player.bets != '-' ? parseFloat(player.bets) + totalBet : totalBet
        player.plrRake = game.rakeDistribution.length ? game.roundBets[index] ? parseFloat(game.roundBets[index] / totalBetAmount * totalRackOfTheGame).toFixed(2) : " " : " "
        totalRake = game.rakeDistribution.length && game.roundBets[index] ? parseFloat(player.plrRake) + totalRake : totalRake
        player.agentRake = []
        // let rackData ={}  
        game.rakeDistribution.map(rakeDistribution => {
          let rackData = {}
          if (rakeDistribution.playerId == game.players[index].id && !rakeDistribution.adminChips) {
            rackData.name = rakeDistribution.email
            rackData.rackTo = parseFloat(rakeDistribution.totalRake).toFixed(4)
            rackData.role = rakeDistribution.role
            rackData.rackPercent = rakeDistribution.rackPercent
            player.agentRake.push(rackData)
          }
          AgentsRole.push({
            role: rakeDistribution.role,
            level: rakeDistribution.level
          })
        })

        RackDeductions.push(player)
      }




      let result = [];
      let map = new Map();
      for (const item of AgentsRole) {
        if (!map.has(item.level)) {
          map.set(item.level, true); // set any value to Map
          result.push({
            level: item.level,
            role: item.role
          });
        }
      }
      result.sort(function (a, b) {
        return a.level - b.level
      })
      // console.log(result);


      game.rakeDistribution.map(rakeDistribution => {
        if (rakeDistribution.adminChips == true) {
          let player = {
            playerName: rakeDistribution.playerId,
            plrRake: parseFloat(rakeDistribution.totalRake).toFixed(4),
            agentRake: [{
              name: "admin",
              rackTo: parseFloat(rakeDistribution.totalRake).toFixed(4),
              role: "admin",
              rackPercent: rakeDistribution.rackPercent
            }],
          }
          RackDeductions.push(player)
          totalRake += parseFloat(rakeDistribution.totalRake)
        }
      })


      //  code end
      for (let j = 0; j < allPlayer.length; j++) {
        //allPlayer[j].count = count = count + 1;
        for (var k = 0; k < allPlayer[j].cards.length; k++) {
          allPlayer[j].cards[k] = '<img src="/card/' + allPlayer[j].cards[k] + '.png" width="50px">';
        }
      }
      for (let w = 0; w < winner.length; w++) {
        //winner[w].count = count = count + 1;
        let winnerChips = {
          name: "winner Chips " + winner[w].playerName,
          action: "Winner",
          type: "Deduct",
          chips: parseFloat(winner[w].amount - winner[w].rackAmount)
        }
        remaining_Chips = parseFloat(remaining_Chips - parseFloat(winner[w].amount - winner[w].rackAmount))

        distribution.push(winnerChips);
        for (let wk = 0; wk < winner[w].hand.length; wk++) {
          winner[w].hand[wk] = '<img src="/card/' + winner[w].hand[wk] + '.png" width="50px">';
        }
      }

      for (let d = 0; d < history.length; d++) {
        if (history[d].boardCard != null) {
          if (history[d].playerAction == 10) {
            let TotalRake = {
              name: "Revert Chips " + history[d].playerName,
              action: "Revert",
              type: "Deduct",
              chips: parseFloat(history[d].totalPot).toFixed(4) - parseFloat(totalBet).toFixed(4)
            }
            remaining_Chips = parseFloat(remaining_Chips).toFixed(4) - parseFloat(history[d].totalPot - totalBet).toFixed(4)
            distribution.push(TotalRake);

            if (!winner.length) {
              let TotalRake = {
                name: "Winner Chips " + history[d].playerName,
                action: "Winner",
                type: "Deduct",
                chips: parseFloat(history[d].totalPot - parseFloat(history[d].totalPot - totalBet) - totalRake)
              }
              remaining_Chips = parseFloat(remaining_Chips - parseFloat(history[d].totalPot - parseFloat(history[d].totalPot - totalBet) - totalRake))
              distribution.push(TotalRake);
            }
          }
          history[d].totalPotValue = d != 0 ? history[d].playerAction == 10 ? parseFloat(history[d - 1].totalPotValue) : parseFloat(parseFloat(history[d - 1].totalPotValue) + parseFloat(history[d].betAmount)).toFixed(2) : parseFloat(history[d].betAmount)
          for (let l = 0; l < history[d].boardCard.length; l++) {
            history[d].boardCard[l] = '<img src="/card/' + history[d].boardCard[l] + '.png" width="50px">&nbsp;&nbsp;';
          }
        }

        // let RevertChips={name:"revert "+winner[w].playerName , action:"revert ", type:"deduct",chips:parseFloat(winner[w].amount -winner[w].rackAmount)}
        // distribution.push(winnerChips);          
      }



      // for (var d = 0; d < game.deck.length; d++) {
      //   game.deck[d] = '<img src="/card/' + game.deck[d] + '.png" width="50px">&nbsp;&nbsp;';
      // }

      for (let d = 0; d < game.board.length; d++) {
        game.board[d] = '<img src="/card/' + game.board[d] + '.png" width="50px">&nbsp;&nbsp;';
      }
      for (let d = 0; d < game.winners.length; d++) {
        if (game.winners[d].bestCards != null) {
          for (let l = 0; l < game.winners[d].bestCards.length; l++) {
            game.winners[d].bestCards[l] = '<img src="/card/' + game.winners[d].bestCards[l] + '.png" width="50px">&nbsp;&nbsp;';
          }
        }
      }
      if (totalRake) {
        let totalRakeData = {
          name: "Rake Chips",
          action: "Rake",
          type: "Deduct",
          chips: totalRake
        }
        remaining_Chips = parseFloat(remaining_Chips - totalRake)
        distribution.push(totalRakeData);
      }

      let affiliateRakeData = game.rakeDistribution.find(r=>r.affiliateChips)

      return res.render('game/gameHistory', {
        players: allPlayer,
        Agent: req.session.details,
        gameHistory: gameHistory,
        winners: winner,
        games: game,
        distribution: distribution,
        RackDeduction: RackDeductions,
        affiliateRakeData : affiliateRakeData,
        historys: history,
        gameDates: gameDates,
        AgentsRole: result,
        totalBet: totalBet != 0 ? parseFloat(totalBet).toFixed(2) : "",
        totalRakes: totalRake != 0 ? parseFloat(totalRake).toFixed(2) : "",
        remaining_Chips: remaining_Chips >= 0.01 || remaining_Chips <= -0.01 ? parseFloat(remaining_Chips).toFixed(2) : 0
      });
    } catch (e) {
      console.error("Error in allGameHistory Page", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  playerHistory: async function (req, res) {
    try {
      // let game = await Sys.App.Services.GameService.getSingleGameData({gameNumber:req.params.id});
      // if (!game){
      //    game = await Sys.App.Services.GameService.getSingleGameData({_id:mongoose.Types.ObjectId(req.params.id)});
      // }
      let roomId=req.params.id
      let players;
      let clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult({club_id:roomId})
      console.log("clubResultGetData",clubResultGetData)
      if(clubResultGetData){
      let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex((e => JSON.stringify(e.table_id) == JSON.stringify(roomId)))
      console.log("tableDetailsIndex",tableDetailsIndex)
      if (clubResultGetData.clubHandsDetails[tableDetailsIndex]) {
      console.log("tableDetailsIndex",tableDetailsIndex,"clubResultGetData.clubHandsDetails[tableDetailsIndex]",clubResultGetData.clubHandsDetails[tableDetailsIndex])
       players = clubResultGetData.clubHandsDetails[tableDetailsIndex].players;
      }
      console.log("tableDetailsIndex players",players)
      for (let p = 0; p < players.length; p++) {
        console.log("tableDetailsIndex players",players[p])
        console.log("tableDetailsIndex players",players[p].profit)
        players[p].profit = parseFloat(players[p].profit).toFixed(2);  
      }
    }
      console.log("tableDetailsIndex players",players)
      return res.render('game/playerHistory', {
        players: players,
        Agent: req.session.details,
        reportMenu: 'active'
        });
    } catch (e) {
      console.error("Error in playerHistory page", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },
}