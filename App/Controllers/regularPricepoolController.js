const Sys = require('../../Boot/Sys');

module.exports = {

  /**
    SNG Tournament 
  **/

  regularPricePool: async function (req, res){
    try {
      let query ={};
      let pricepoolCount = await Sys.App.Services.regularPricepoolServices.getPricePoolCount(query);
      let pricepool = await Sys.App.Services.regularPricepoolServices.getPricePoolData(query);
      console.log(pricepool);
      let winner_places = [
        'place_1',
        'place_2',
        'place_3',
        'place_4',
        'place_5',
        'place_6',
        'place_7',
        'place_8',
        'place_9',
        'place_10',
        'place_11',
        'place_12',
        'place_13',
        'place_14',
        'place_15',
        'place_16',
        'place_17',
        'place_18',
        'place_19',
        'place_20',
        'place_21_30','place_31_40','place_41_50','place_51_60','place_61_70','place_71_80','place_81_90','place_91_100','place_101_200','place_201_300','Action'];
      var data = {
        App : Sys.Config.App.details,Agent : req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        regularPricepoolActive : 'active',
        pricepoolManagementMenu: 'active menu-open',
        pricepoolCount: pricepoolCount,
        pricepool: pricepool,
        winner_places: winner_places
        
      };
      return res.render('regularTournament/pricepool',data);
    }
    catch (e){
      console.error('Error in regularPricePool page while rendering',e);
      req.flash('error','Something went wrong');
      return res.redirect('/dashboard');
    }
  },
  addregularPricePool: async function(req, res){
    try{
      const data = {
        App : Sys.Config.App.details,Agent : req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        agentActive : 'active'
      };
      return res.render('regularTournament/addPricepool',data);
    }catch(e){
      console.error("Error while rendering addregularPricePool", e);
      return res.redirect('/dashboard');
    }
  },

  getRegularPricePool: async function(req, res){
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = {};
      if (search != '') {
        query = {  };
      } else {
        query = {  };
      }
           
      let pricepoolCount = await Sys.App.Services.regularPricepoolServices.getPricePoolCount(query);
      let data = await Sys.App.Services.regularPricepoolServices.getPricePoolDatatable(query, length, start);
            
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': pricepoolCount,
        'recordsFiltered': pricepoolCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.log("Error in getRegularPricePool",e);
      return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
    }
  },

  addregularPricePoolPostData: async function(req, res){
      try {
        console.log(req.body);
        
        let pricepool = await Sys.App.Services.regularPricepoolServices.getPricePoolCount({minPlayers: req.body.minPlayers,maxPlayers: req.body.maxPlayers, isFreeRoll: req.body.isFreeRoll});
        if (pricepool >0) {
          req.flash('error', 'This Entry Already Present');
          return res.redirect('/price-pool/regularTournament/add');

        }else {

          await Sys.App.Services.regularPricepoolServices.insertPricePoolData({
            minPlayers: req.body.minPlayers,
            maxPlayers: req.body.maxPlayers,
            place_1: req.body.placeFirst,
            place_2: req.body.placeSecond,
            place_3: req.body.placeThird,
            place_4: req.body.placeForth,
            place_5: req.body.placeFifth,
            place_6: req.body.placeSixth,
            place_7: req.body.placeSeventh,
            place_8: req.body.placeEigth,
            place_9: req.body.placeNine,
            place_10: req.body.placeten,
            place_11: req.body.placeEleven,
            place_12: req.body.placeTwelve,
            place_13: req.body.placeThirteen,
            place_14: req.body.placeFourteen,
            place_15: req.body.placeFifteen,
            place_16: req.body.placeSixteen,
            place_17: req.body.placeSeventeen,
            place_18: req.body.placeEighteen,
            place_19: req.body.placeNineteen,
            place_20: req.body.placeTwenty,
            // place_11_20: req.body.place11_20,
            place_21_30: req.body.place21_30,
            place_31_40: req.body.place31_40,
            place_41_50: req.body.place41_50,
            place_51_60: req.body.place51_60,
            place_61_70: req.body.place61_70,
            place_71_80: req.body.place71_80,
            place_81_90: req.body.place81_90,
            place_91_100: req.body.place91_100,
            place_101_200: req.body.place101_200,
            place_201_300: req.body.place201_300,
            isFreeRoll: req.body.isFreeRoll,
            pricePoolType	: req.body.isFreeRoll == 'false' ? req.body.pricePoolType || "custom" : "custom"
           
          });
          req.flash('success','Pricepool created successfully');
          return res.redirect('/price-pool/regularTournament');
        }
      }
      catch (e){
        console.error("Error in addregularPricePoolPostData :", e);
        req.flash('error','Error Adding Pricepool');
        return res.redirect('/price-pool/regularTournament/add');
      }
  },

  lengthTwoPropertyFormatter: function(property){
    let min = property.toString()[0] + 1;
    let max = ( parseInt( property.toString()[0] ) + 1 ) + '0';
    return 'place'+ '_'+min+ '_'+max;
  },

  lengthThreePropertyFormatter: function(property){
    let min = property.toString()[0] + '01';
    let max = ( parseInt( property.toString()[0] ) + 1 ) + '00';
    return 'place'+ '_'+min+ '_'+max;
  },

  getpercentage:async function(req, res){
    try {
      let property = req.body.property;
      let finalProperty ='';
      if(property.toString().length ==2){
        
        if( property== 10){
          finalProperty ='place'+ '_'+property;
        }
        else if(property.toString().slice(-1) == '0' && property!= 10){
          property--;
          finalProperty = module.exports.lengthTwoPropertyFormatter(property); 
        }else{
          finalProperty = module.exports.lengthTwoPropertyFormatter(property); 
        }
       
        
      }else if(property.toString().length ==3){
        
        if(property == '100'){
          property--;
          finalProperty = module.exports.lengthTwoPropertyFormatter(property); 
        }
        else if(property.toString().slice(-1) == '0' && property != '100'){
          property--;
          finalProperty = module.exports.lengthThreePropertyFormatter(property); 
        }else{
          finalProperty = module.exports.lengthThreePropertyFormatter(property); 
        }
          
      }else{
        finalProperty ='place'+ '_'+property;
      }
      
      let data = await Sys.App.Services.regularPricepoolServices.getPricePoolDataSelect({minPlayers:req.body.minPlayers,maxPlayers:req.body.maxPlayers},finalProperty);

      return res.send(data);
    } catch (error) {
      console.error("Error in getpercentage API",error);
      return res.send({});
    }
  },

  getTournamentPlayersPercentage: async function (req, res) {
    try {

      let tournamentId = '5c23547dc24a762dfc3ff718';
      let roomId = 123;

      console.log("<<======= Tournament Finished =======>>");
      let tournament = await Sys.Game.Reguler.Texas.Services.TournamentServices.getById(tournamentId);
      if (!tournament) {
        return { status: 'fail', result: null, message: "Tournament not found", statusCode: 401 };
      }

      let payOutRecords = await Sys.Game.Reguler.Texas.Services.pricePoolServices.getPricePoolDataSelect({ maxPlayers: { $gte: tournament.players.length } });
      if (payOutRecords[0]) {
        let prisePoolArray = [];
        for (let [key, value] of Object.entries(payOutRecords[0].toObject())) {
          if (value == 0) { break; }
          if (key.includes('place_')) {
            prisePoolArray.push({
              key: key,
              value: value
            })
          }
        }

        let playout = [];
        for (let i = 0; i < prisePoolArray.length; i++) {
          var expArry = prisePoolArray[i].key.split("place_");
          if (expArry[1].includes('_')) {
            let subArry = expArry[1].split("_");
            for (let j = subArry[0]; j <= subArry[1]; j++) {
              playout.push(prisePoolArray[i].value);
            }
          } else {
            playout.push(prisePoolArray[i].value);
          }
        }
        console.log("playout ->", playout);

        let totalPayout = eval(parseFloat(tournament.buy_in * tournament.players.length).toFixed(2));

        console.log("totalPayout ->", totalPayout);


        let first = true;

        for (let i = 0; i < playout.length; i++) {

          let player = await Sys.Game.Reguler.Texas.Services.PlayerServices.getById(tournament.tournamentLosers[i]);

          let pay = eval(parseFloat(totalPayout * playout[i] / 100).toFixed(2));

          if (first) {
            first = false;
            await Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).to(roomId).emit('RegularTournamentFinished', {
              id: player.id,
              username: player.username,
              avatar: player.profilePicId,
              winningChips: pay
            });
            console.log("First Winner :", player.username);
          }

          tournament.tournamentWinners.push({
            id: player.id,
            username: player.username,
            avatar: player.profilePicId,
            winningChips: pay
          });

          // Update Player Chips
          await Sys.Game.Reguler.Texas.Services.PlayerServices.update(player.id, { chips: eval(parseFloat(parseFloat(player.chips) + parseFloat(pay)).toFixed(2)) });


        }

        //Clear Room & other data.
        for (let i = 0; i < tournament.rooms.length; i++) {
          console.log("Clear Room :", tournament.rooms[i])
          let room = await Sys.Game.Reguler.Texas.Services.RoomServices.get(tournament.rooms[i]);
          room.status = 'Closed';
          room.game = null;
          room = await Sys.Game.Reguler.Texas.Services.RoomServices.update(room);
        }
        clearTimeout(Sys.Timers[tournamentId]);
        console.log("tournament.tournamentWinners :", tournament.tournamentWinners)
        await Sys.Game.Reguler.Texas.Services.TournamentServices.updateTourData({ _id: tournamentId }, { status: 'Finished', tournamentWinners: tournament.tournamentWinners });

        return res.send(playout);

      } else {
        console.log('No Playout Found!')
        return res.send("no Data");
      }

    } catch (e) {
      console.error("Error in getTournamentPlayersPercentage", e);
      return res.send("error");
    }
  },

  deleteregularPricePool: async function(req,res){
    try {
      let pricepool = await Sys.App.Services.regularPricepoolServices.getPricePoolData({_id: req.body.id});
      if (pricepool || pricepool.length >0) {
        let tournament = await Sys.App.Services.TournamentServices.getByData({isFreeRoll: pricepool[0].isFreeRoll, status: { $in: ['Running', 'Waiting'] }, isDelete:false});
        console.log("tournament", tournament)
        if (tournament && tournament.length > 0) {
          req.flash('error',`Can't delete this price pool for now`);
          return res.send("error");
        }
        await Sys.App.Services.regularPricepoolServices.deletePricePool(req.body.id);
        req.flash('success','Pricepool Deleted successfully');
        //res.redirect('/price-pool/regularTournament');

        return res.send("success");
      }else {
        return res.send("error");
      }
    } catch (e) {
      console.error("Error while Deleting pricepool",e);
      req.flash('error','Error Deleting Pricepool');
      return res.redirect('/price-pool/regularTournament');
    }
  },

  editregularPricePool: async function(req, res){
    try {
      let pricepool = await Sys.App.Services.regularPricepoolServices.getSinglePricePoolData({_id: req.params.id});
      const data = {
        App : Sys.Config.App.details,Agent : req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        playerActive : 'active',
        pricepool: pricepool,
      };
      return res.render('regularTournament/addPricepool',data);
    } catch (e) {
      console.error("Error while rendering editregularPricePool",e);
      return res.redirect('/dashboard');
    }
  },

  editregularPricePoolPostData: async function(req, res){
    try {
      console.log(req.body);
      
      let pricepool = await Sys.App.Services.regularPricepoolServices.getPricePoolData({_id: req.params.id});
      if (pricepool && pricepool.length > 0) {

            await Sys.App.Services.regularPricepoolServices.updatePricePoolData(
            {
              _id: req.params.id
              },{
                minPlayers: req.body.minPlayers,
                maxPlayers: req.body.maxPlayers,
                place_1: req.body.placeFirst,
                place_2: req.body.placeSecond,
                place_3: req.body.placeThird,
                place_4: req.body.placeForth,
                place_5: req.body.placeFifth,
                place_6: req.body.placeSixth,
                place_7: req.body.placeSeventh,
                place_8: req.body.placeEigth,
                place_9: req.body.placeNine,
                place_10: req.body.placeten,
                place_11: req.body.placeEleven,
                place_12: req.body.placeTwelve,
                place_13: req.body.placeThirteen,
                place_14: req.body.placeFourteen,
                place_15: req.body.placeFifteen,
                place_16: req.body.placeSixteen,
                place_17: req.body.placeSeventeen,
                place_18: req.body.placeEighteen,
                place_19: req.body.placeNineteen,
                place_20: req.body.placeTwenty,
                // place_11_20: req.body.place11_20,
                place_21_30: req.body.place21_30,
                place_31_40: req.body.place31_40,
                place_41_50: req.body.place41_50,
                place_51_60: req.body.place51_60,
                place_61_70: req.body.place61_70,
                place_71_80: req.body.place71_80,
                place_81_90: req.body.place81_90,
                place_91_100: req.body.place91_100,
                place_101_200: req.body.place101_200,
                place_201_300: req.body.place201_300,
                isFreeRoll: req.body.isFreeRoll,
                pricePoolType	: req.body.isFreeRoll == 'false' ? req.body.pricePoolType || "custom" : "custom"
              }
              )
            req.flash('success','Pricepool updated successfully');
            res.redirect('/price-pool/regularTournament');

      } else {
        req.flash('error', 'No Pricepool found');
        return res.redirect('/price-pool/regularTournament');
      }
      } catch (e) {
        console.error("Error in editregularPricePoolPostData",e);
        return res.redirect('/price-pool/regularTournament');
      }
  }

}