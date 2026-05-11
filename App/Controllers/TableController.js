var Sys = require('../../Boot/Sys');
var bcrypt = require('bcryptjs');

module.exports = {

  /**
   * Cash Game Tournament
   */
  texas: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        cashTexasActive: 'active',
        type: 'normal',
        tableType: 'req.params.tableType'
      };
      return res.render('cashGame/poker-texas/texas', data);
    }
    catch (e) {
      console.error("Error in texas page", e);
      req.flash("error", "Something went wrong");
      return res.redirect('/dashboard');
    }
  },

  getCashGamePoker: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = {
        isDelete: false,
        isTournamentTable: false,
        gameType: req.params.type, tableType: req.params.tableType
      };
      if (search != '') {
        query['name'] = { $regex: '.*' + search + '.*', $options: 'i' };
      }

      let roomC = await Sys.App.Services.RoomServices.getRoomData(query);
      let roomCount = roomC.length;
      const sort = { smallBlind: 1 };
      let data = await Sys.App.Services.RoomServices.getRoomDatatable(query, length, start, sort);

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': roomCount,
        'recordsFiltered': data.length,
        'data': data
      };
      return res.send(obj);
    }
    catch (e) {
      console.error("Error in getCashGamePoker :", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      });
    }
  },

  CashPokerDelete: async function (req, res) {
    try {
      let table = await Sys.App.Services.RoomServices.getSingleRoomData({ _id: req.body.id });
      let count = await Sys.App.Services.PlayerServices.getPlayerCount({ "botData.roomId": table.id, deleted: false })
      if ((table || table.length > 0) && count <= 0) {
        await Sys.App.Services.RoomServices.updateOneRoomData({ _id: req.body.id }, { isDelete: true });
        let tableData = await Sys.App.Services.RoomServices.getSingleRoomData({ _id: req.body.id });
        // send table list update
        Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(tableData);
        return res.send({ 'status': 'success', 'message': "Your table delete successfully" });
      }
      else {
        return res.send({ 'status': 'fail', 'message': count > 0 ? "Please delete Bot player to the related this cash game" : "This table not deleted please try again" });
      }
    }
    catch (e) {
      console.error("Error while deleting table", e);
      return res.send({ 'status': 'fail', 'message': "Something went wrong please try again" });
    }
  },

  omaha: async function (req, res) {
    try {
      var data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        cashOmahaActive: 'active',
        type: 'normal',
        tableType: 'omaha'
      };
      return res.render('cashGame/poker-omaha/omaha', data);
    }
    catch (e) {
      console.log("Error", e);
    }
  },

  /**
   * Sit && Go Tournament
   */
  texasSitGoTour: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        sitTexasActive: 'active',
        type: 'normal',
        tableType: 'texas'
      };
      return res.render('cashGame/poker-texas/texas', data);
    }
    catch (e) {
      console.error("Error in texasSitGoTour page", e);
      req.flash("error", "Something went wrong please try again");
      return res.redirect('/dashboard');
    }
  },

  getPokerSitGoTour: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = { isDelete: false, gameType: req.params.type, tableType: req.params.tableType };
      if (search != '') {
        query.name = { $regex: '.*' + search + '.*' };
      }

      let roomC = await Sys.App.Services.RoomServices.getRoomData(query);
      let roomCount = roomC.length;
      let data = await Sys.App.Services.RoomServices.getRoomDatatable(query, length, start);

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': roomCount,
        'recordsFiltered': roomCount,
        'data': data
      };
      return res.send(obj);
    }
    catch (e) {
      console.error("Error in getPokerSitGoTour", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  pokerDeleteSitGoTour: async function (req, res) {
    try {
      let table = await Sys.App.Services.RoomServices.getSingleRoomData({ _id: req.body.id });
      if (table || table.length > 0) {
        await Sys.App.Services.RoomServices.updateOneRoomData({ _id: req.body.id }, { isDelete: true });
        return res.send("success");
      }
      console.log("Room not found");
      return res.send("error");
    }
    catch (e) {
      console.error("Error in pokerDeleteSitGoTour", e);
      return res.send("error");
    }
  },

  omahaSitGoTour: async function (req, res) {
    try {
      var data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        sitOmahaActive: 'active',
        type: 'normal',
        tableType: 'omaha'
      };
      return res.render('cashGame/poker-omaha/omaha', data);
    }
    catch (e) {
      console.log("Error", e);
    }
  },

  /**
   * Regular Tournament
   */
  texasRegularTou: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        regulayActive: 'active',
        type: 'normal',
        tableType: 'texas'
      };
      return res.render('cashGame/poker-texas/texas', data);
    }
    catch (e) {
      console.error("Error in texas tournament page", e);
      return res.redirect('/dashboard');
    }
  },

  getPokerRegularTou: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = {};
      if (search != '') {
        query = { name: { $regex: '.*' + search + '.*' }, gameType: req.params.type, tableType: req.params.tableType, isDelete: false };
      } else {
        query = { gameType: req.params.type, tableType: req.params.tableType, isDelete: false };
      }

      let roomC = await Sys.App.Services.RoomServices.getRoomData(query);
      let roomCount = roomC.length;
      let data = await Sys.App.Services.RoomServices.getRoomDatatable(query, length, start);

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': roomCount,
        'recordsFiltered': roomCount,
        'data': data
      };
      return res.send(obj);
    }
    catch (e) {
      console.error("Error in regular tournament", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  pokerDeleteRegularTou: async function (req, res) {
    try {
      let table = await Sys.App.Services.RoomServices.getSingleRoomData({ _id: req.body.id });
      if (table || table.length > 0) {
        await Sys.App.Services.RoomServices.updateOneRoomData({ _id: req.body.id }, { isDelete: true });
        return res.send("success");
      }
      else {
        return res.send("error");
      }
    }
    catch (e) {
      console.log("Error", e);
    }
  },

  omahaRegularTou: async function (req, res) {
    try {
      var data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        regulayOmahaActive: 'active',
        type: 'normal',
        tableType: 'omaha'
      };
      return res.render('cashGame/poker-omaha/omaha', data);
    }
    catch (e) {
      console.log("Error", e);
    }
  },


  /* game: async function(req,res){
    try {
      var data = {
        App : Sys.Config.App.details,Agent : req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        type: 'normal',
        tableType : 'texas'
      };
      return res.render('cashGame/poker-texas/gameHistory',data);
    }
    catch (e){
      console.log("Error",e);
    }
  }, */


  /* gameHistory: async function(req,res){
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      // let search = req.query.search.value;
      let search = '';

      let query = {};
      if (search != '') {
        query = { email: { $regex: '.*' + search + '.*' },gameType : req.params.type , tableType : req.params.tableType };
      }
      else {
        query = {gameType : req.params.type , tableType : req.params.tableType };
      }

      let gameC = await Sys.App.Services.GameService.getByData(query);
      let gameCount = gameC.length;
      let data = await Sys.App.Services.GameService.getGameDatatable(query, length, start);
      var obj = {
        'draw': req.query.draw,
        'recordsTotal': gameCount,
        'recordsFiltered': gameCount,
        'data': data
      };
      res.send(obj);
    }
    catch (e) {
      console.log("Error",e);
    }
  }, */
}