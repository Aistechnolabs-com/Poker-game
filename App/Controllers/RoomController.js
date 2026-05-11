var Sys = require('../../Boot/Sys');
var bcrypt = require('bcryptjs');
const moment = require('moment');
const fortuna = require('javascript-fortuna');
fortuna.init();

module.exports = {

  /**
   * Cash Game - Texas (Shubham)
   */
  getTableList: async function (req, res){
		try {
			const data = {
				App : Sys.Config.App.details,Agent : req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
        cashTexasActive : 'active',
				type: 'normal',
        tableType : 'req.params.type'
      };
      console.log("DATA",data)
			return res.render('cashGame/poker-texas/texas', data);
    }
    catch (e) {
      console.error("Error in getTableList", e);
      return res.redirect('/dashboard');
		}
  },
  
  getAddTable: async function (req, res){
    try {
      let settings = await Sys.App.Services.SettingsServices.getSettingsData({});
      let stacks = await Sys.App.Services.StacksServices.getByData({});
      let minutes = [];
      for(let i=1; i<=60;i++){
        minutes.push(i);
      }

      const data = {
        App : Sys.Config.App.details,Agent : req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
        cashTexasActive : 'active',
        settings : settings,
        minutes : minutes,
        stacks : stacks,
        maxPlayers : Sys.Config.App.maxPlayers,
				type: 'normal',
        tableType : 'texas'
      };
			return res.render('cashGame/poker-texas/add', data);
    }
    catch (e) {
      console.error("Error in getAddTable", e);
      return res.redirect('/dashboard');
    }
  },

  saveTable: async function (req, res){
    try {
      if (req.body.tableType == "PLO5" || req.body.tableType == "PLO6") {
        req.body.limit = "pot_limit"
      }
      let stacksData = await Sys.App.Services.StacksServices.getStacksData({ _id: req.body.stacks });
      if(!stacksData || stacksData instanceof Error){
        req.flash('error', 'Error Fetching Stacks Data');
      }

      let settingsData = await Sys.App.Services.SettingsServices.getSettingsData({});
      if(!settingsData || settingsData instanceof Error){
        req.flash('error', 'Error Fetching Rake Percenage');
      }

      let roomCount = await Sys.App.Services.RoomServices.getLastTable();
      if(roomCount instanceof Error){
        req.flash('error', 'Error Fetching Room Count');
      }

      let isPassword = 1;
      if(req.body.tablePrivacy == "private" && req.body.tablePassword == ""){
         isPassword = 0;
      }
      
      let tableNumber = await Sys.Helper.Poker.randomTableNumber();
      console.log("tableNumber", tableNumber);
      console.log("isCashgame", req.body.isCashgame)

      let tablePassword = "";
      if(req.body.tablePrivacy == "private"){
         tablePassword = req.body.tablePassword;
      }
      minBuyIn = req.body.minBuyIn
      maxBuyIn = req.body.maxBuyIn

      console.log("isPassword: ", isPassword);
      if(isPassword == 1){
        let newTableData = await Sys.App.Services.RoomServices.insertTableData({
          isTournamentTable : false,
          tournamentType : '-',
          tournament     : '-', 
          gameType : 'normal',
          tableType     : req.body.tableType,
          isCashGame : req.body.isCashGame,
          currencyType : (req.body.isCashGame == 'true') ? 'cash' : 'chips',
          otherData : { gameSpeed :  req.body.gameSpeed },
          name          : req.body.name?.trim(),
          smallBlind    : stacksData.minStack,
          bigBlind      : stacksData.maxStack,
          smallBlindIndex : 0,
          bigBlindIndex : 0,
          minPlayers    : req.body.minPlayers,
          maxPlayers    : req.body.maxPlayers,
          rackPercent   : settingsData.rakePercenage,
          minBuyIn      : minBuyIn,
          maxBuyIn      : maxBuyIn,
          tableNumber   : tableNumber,
          status        : "Waiting",
          owner         : 'admin',
          dealer        : 0,
          turnBet       : [],
          turnTime      : 0,
          players       : [],
          gameWinners   : [],
          gameLosers    : [],
          game          : null,
          currentPlayer : 0,
          limit         : req.body.limit,
          timerStart    : false,
          tablePrivacy  : req.body.tablePrivacy,
          tablePassword : req.body.tablePassword,
          isGPSRestriction :req.body.isGPSRestriction,
          isIPAddressRestriction:req.body.isIPAddressRestriction,
          radiousPoint : req.body.radiousPoint,
          runItTwice    : req.body.runItTwice,
          straddle      : req.body.straddle,
          queue         : (req.body.queue == 'true') ? true : false,
          muck          : false,
        });

        if(newTableData instanceof Error){
          req.flash('error', newTableData.message);
        }
        else{
          // send table list update
          Sys.Game.Common.Broadcasts.CommonBroadcasts.sendTableListUpdate(newTableData);
          req.flash('success', 'Table Created Successfully.');
        }

        return res.redirect('/table');
      }else{
        req.flash('error', 'Please enter table password');
        return res.redirect('/table/add');
      }     
    }
    catch (e){
      console.error('Error in saveTable', e);
      req.flash('error', 'Something went wrong.');
      return res.redirect('/table/add');
    }
  },



  /**
    Sit && Go Tournament 
  **/
  settings: async function (req, res){
    try {
      let settings = await Sys.App.Services.SettingsServices.getSettingsData({});
      let stacks = await Sys.App.Services.StacksServices.getByData({});
      let minutes = [];
      for(let i=1; i<=60;i++){
        minutes.push(i);
      }
      const data = {
        App : Sys.Config.App.details,Agent : req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        sitGoActive : 'active',
        settings : settings,
        minutes : minutes,
        stacks : stacks
      };

      return res.render('sitGoTournament/setting',data);
    }
    catch (e) {
      console.error("Error while rendering sitGoTournament/setting", e);
      return res.redirect('/dashoard');
    }
  },

  sitNGosettingPostDataAdd: async function (req, res){
    try {
      await Sys.App.Services.SettingsServices.insertSettingsData({
        sit_n_go_tur_blind_levels    : parseFloat(req.body.sit_n_go_tur_blind_levels),
        sit_n_go_tur_1st_payout     : parseFloat(req.body.sit_n_go_tur_1st_payout),
        sit_n_go_tur_2st_payout     : parseFloat(req.body.sit_n_go_tur_2st_payout),
        sit_n_go_tur_3st_payout     : parseFloat(req.body.sit_n_go_tur_3st_payout),
        sit_n_go_tur_breaks_start_time     : parseFloat(req.body.sit_n_go_tur_breaks_start_time),
        sit_n_go_tur_breaks     : parseFloat(req.body.sit_n_go_tur_breaks),
        sit_n_go_tur_tex_stacks     : req.body.sit_n_go_tur_tex_stacks,
        sit_n_go_tur_tex_buy_in     : parseFloat(req.body.sit_n_go_tur_tex_buy_in),
        sit_n_go_tur_tex_entry_fee     : parseFloat(req.body.sit_n_go_tur_tex_entry_fee),
        sit_n_go_tur_omh_stacks     : req.body.sit_n_go_tur_omh_stacks,
        sit_n_go_tur_omh_buy_in     : parseFloat(req.body.sit_n_go_tur_omh_buy_in),
        sit_n_go_tur_omh_entry_fee     : parseFloat(req.body.sit_n_go_tur_omh_entry_fee),
        sit_n_go_tur_default_game_play_chips     : parseFloat(req.body.sit_n_go_tur_default_game_play_chips)
      });
      req.flash('success','Sit & Go Tournament create successfully');
      return res.redirect('/sit-go-tournament/sitGTouSetting');
    }
    catch (e){
      console.error("Error in sitNGosettingPostDataAdd",e);
      req.flash('error','Something went wrong');
      return res.redirect('/sit-go-tournament/sitGTouSetting');
    }
  },

  sitNGosettingPostDataUpdate: async function  (req, res){
    try {
      await Sys.App.Services.SettingsServices.updateSettingsData({_id: req.params.id},{
        sit_n_go_tur_blind_levels    : parseFloat(req.body.sit_n_go_tur_blind_levels),
        sit_n_go_tur_1st_payout     : parseFloat(req.body.sit_n_go_tur_1st_payout),
        sit_n_go_tur_2st_payout     : parseFloat(req.body.sit_n_go_tur_2st_payout),
        sit_n_go_tur_3st_payout     : parseFloat(req.body.sit_n_go_tur_3st_payout),
        sit_n_go_tur_breaks_start_time     : parseFloat(req.body.sit_n_go_tur_breaks_start_time),
        sit_n_go_tur_breaks     : parseFloat(req.body.sit_n_go_tur_breaks),
        sit_n_go_tur_tex_stacks     : req.body.sit_n_go_tur_tex_stacks,
        sit_n_go_tur_tex_buy_in     : parseFloat(req.body.sit_n_go_tur_tex_buy_in),
        sit_n_go_tur_tex_entry_fee     : parseFloat(req.body.sit_n_go_tur_tex_entry_fee),
        sit_n_go_tur_omh_stacks     : req.body.sit_n_go_tur_omh_stacks,
        sit_n_go_tur_omh_buy_in     : parseFloat(req.body.sit_n_go_tur_omh_buy_in),
        sit_n_go_tur_omh_entry_fee     : parseFloat(req.body.sit_n_go_tur_omh_entry_fee),
        sit_n_go_tur_default_game_play_chips     : parseFloat(req.body.sit_n_go_tur_default_game_play_chips)

      });
      req.flash('success','Sit & Go Tournament update successfully');
      return res.redirect('/sit-go-tournament/sitGTouSetting');
    }
    catch (e){
      console.error("Error in sitNGosettingPostDataUpdate",e);
      req.flash('error','Something went wrong');
      return res.redirect('/sit-go-tournament/sitGTouSetting');
    }
  },
}
