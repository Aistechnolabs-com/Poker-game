var Sys = require('../../../Boot/Sys');
const moment  = require('moment');
module.exports = {

  test: async function(socket,data){

      try {

          // Create new Room
          Sys.Log.info('data : ', data);

          Sys.Log.info('<=> Create New Room || ');

          let room = await Sys.Game.Common.Services.RoomServices.create(data);
          if (!room) {
              return { status: 'fail', result: null, message: 'No Room Created 1.', statusCode: 401 }
          }

          room = await Sys.Game.Common.Services.RoomServices.get(room.id); //// Just Get Table Data With Format.
          console.log("room Before :",room.players)
          room.AddPlayer();
          console.log("room After :",room)

          return room;



          //  let time = 0;

          //  var DaynamicNamespace = Sys.Io.of('/practice/'+data.namespace ).on('connection', function(nameSpaceSocket){
          //     console.log('Some One Connected....');
          //         Object.keys(Sys.Game.Practice.Points.Sockets).forEach(function(key){ // Register Socket File in Socket Variable
          //             Sys.Game.Practice.Points.Sockets[key](nameSpaceSocket);
          //         })


          //         setInterval(function(){
          //             console.log("Timer :",time);
          //             nameSpaceSocket.emit('timer',time );
          //             time++;
          //         }, 1000);


          //         console.log('user connected to ');
          // });

          // if(DaynamicNamespace){
          //     return {
          //         status: 'success',
          //         result: {
          //             url :  '/practice/'+data.namespace,
          //         },
          //         message: 'done'
          //     }
          // }else{
          //     return {
          //         status: 'fail',
          //         result: null,
          //         message: 'done'
          //     }
          // }

      } catch (error) {
          Sys.Log.info('Error in Test : ' + error);
      }

  },


  getStacks: async function (socket, data){
    try {
      let Stacks = await Sys.Game.Common.Services.RoomServices.getStacks();
      return {
        status: 'success',
        result: Stacks,
        message: 'Stacks List',
        statusCode: 200
      };
       
    }
    catch (e) {
      console.log("Error in getStacks :", e);
      return new Error(e);
    }
  },

  privateRoomLogin: async function(socket, data){
    try{
      var isRoom = await Sys.Game.CashGame.Texas.Services.RoomServices.getByData({_id:data.roomId});
      if(isRoom){
        let roomDetail = await Sys.Game.CashGame.Texas.Services.RoomServices.getByData({_id:data.roomId,tablePassword:data.password});
        if(roomDetail.length > 0){
          console.log("privateRoomLogin Password match: ", roomDetail);
          return { status: 'success',message: "table detail", result: roomDetail }
        }else{
          console.log("privateRoomLogin Password not match: ", data.password);
          return { status: 'fail', result: null, message: "Password was wrong", statusCode: 401 } 
        }
      }else{
        console.log("privateRoomLogin room id not match: ", data.roomId);
        return { status: 'fail', result: null, message: "Room not available", statusCode: 401 } 
      }
    }catch(error){
      console.log("Error when private room login check: ", error);
      return { status: 'fail', result: null, message: "Fail to login", statusCode: 401 }
    }
  },


  listRooms: async function (socket, data){
    try {
      //console.log("Data :",data)
      let query = {
        isTournamentTable : false,
        status: { "$ne": 'Closed' }
      };

      if(data.game.toLowerCase() != 'all'){
        query.limit = data.game;
      }
      if(data.stacks.toLowerCase() != 'all'){
      
        let stac = data.stacks.split('/');
        query.smallBlind = stac[0];
        query.bigBlind = stac[1];
      }
      if(data.maxPlayer.toLowerCase() != 'all'){
        query.maxPlayers = parseInt(data.maxPlayer);
      }
      let player = await Sys.Game.Common.Services.PlayerServices.getById(data.playerId);
      if (!player) {
        return {
          status: 'success',
          result: null,
          message: 'Player Not Found.',
          statusCode: 200
        }
      }
      if(player.isCash){
        query.currencyType = 'cash';
      }else{
        query.currencyType = 'chips';
      }

      if(data.pokerGameType.toLowerCase() != 'all'){
        query.tableType = data.pokerGameType;
      }

    //  console.log("Query :",query);

      let rooms = await Sys.Game.Common.Services.RoomServices.getByDataPara(query,false,false, {smallBlind:1});
      // console.log({rooms})
      if (rooms) {
        var result = [];
        rooms.forEach(function (room) {

          let playerCount = 0;
          room.players.forEach(function (player){
            if(player.status != 'Left'){
              playerCount++;
            }
          });

          room.waitingPlayers.forEach(function(player){	
            if(player.status != 'Left'){	
              playerCount++;	
            }	
          });

          // if (data.playerPerTable == 'all' || data.playerPerTable) {

            let minBuyIn = 0;
            let maxBuyIn = 0;
           
            // console.log("Room name : ",room.name);
            // console.log("Limit Type : ",room.limit);
            // console.log("room.smallBlind : ",room.smallBlind);
            // console.log("(room.bigBlind : ",room.bigBlind);


            if(room.limit == 'limit'){
              // Limit Game
              minBuyIn = parseFloat(parseFloat(room.bigBlind) * 10); // minimun Buy in Amount 
              maxBuyIn = 0; // No Limit in Max Buyin Game.
            }else if(room.limit == 'no_limit'){
              // No Limit
              minBuyIn = parseFloat(parseFloat(room.smallBlind) * 80);
              maxBuyIn = parseFloat(parseFloat(room.bigBlind) * 200);
            }else{
              // Pot Limit
              minBuyIn = parseFloat(parseFloat(room.smallBlind) * 80);
              maxBuyIn = parseFloat(parseFloat(room.bigBlind) * 200);
            }

            var isPasswordProtected = false;
            if(room.tablePrivacy == "private"){
              var isPasswordProtected = true;
            }
            
          result.push({
            roomId: room.id,
            type: room.gameType,
            roomName: room.name,
            status: room.status,
            smallBlind: room.smallBlind,
            bigBlind: room.bigBlind,
            stake: room.smallBlind+'/'+room.bigBlind,
            playerCount: playerCount,
            pot: (room.game != null ? room.game.pot : 0),
            minBuyIn: room.minBuyIn,
            maxPlayers: room.maxPlayers,
            maxBuyIn: room.maxBuyIn,
            gameLimit: room.limit,
            minBuyIn : room.minBuyIn,
            maxBuyIn : room.maxBuyIn,
            isPasswordProtected: isPasswordProtected,
            pokerGameType: room.tableType,
            namespaceString: (room.tableType == 'texas') ? Sys.Config.Namespace.CashTexas : (room.tableType == 'omaha') ? Sys.Config.Namespace.CashOmaha : (room.tableType == 'PLO6') ? Sys.Config.Namespace.CashPLO6 : Sys.Config.Namespace.CashPLO5,
            isGPSRestriction: room.isGPSRestriction,
            isIPAddressRestriction: room.isIPAddressRestriction,
            muck: room.muck
          });
          //}
        });
        //console.log("searchLoby result",result)

        //await arraySort(result,'minBuyIn');

        let sortResult = result.sort(
           function(a, b) {        
              if (b.playerCount > a.playerCount) {
                 return b.playerCount - a.playerCount ? 1 : -1;
              }
              if(a.playerCount > b.playerCount){
                return a.playerCount - b.playerCount ? -1 : 1;
              }
              return a.smallBlind > b.smallBlind ? 1 : -1 ;
           });
        

           console.log("Result",sortResult);

        return {
          status: 'success',
          result: sortResult,
          message: 'Table Available',
          statusCode: 200
        };
      }
      return {
        status: 'success',
        result: null,
        message: 'No Rooms Found.',
        statusCode: 200
      }
    }
    catch (e) {
      console.log("Error in listRooms :", e);
      return new Error(e);
    }
  },

	getRunningGameList: async function (socket, data){
		try {
			let query = {
				//isTournamentTable : false,
        $or : [
          {'players.id' : data.playerId},
          {'waitingPlayers.id' : data.playerId}
        ],
        status: { "$ne": 'Closed' },
			};

			let playerId = data.playerId;

			let rooms = await Sys.Game.Common.Services.RoomServices.getByData(query);
			if (rooms) {
				let result = [];
				for (let i = 0; i < rooms.length; i++) {
					const room = await Sys.Game.Common.Services.RoomServices.getById(rooms[i]._id.toString());
					let playerCount = 0;
					let playerIdArr = [];

					room.players.forEach(function (player){
						if(player.status != 'Left'){
							playerIdArr.push(player.id);
							playerCount++;
						}
					});

					room.waitingPlayers.forEach(function (player){
						if(player.status != 'Left'){
							playerIdArr.push(player.id);
							playerCount++;
						}
					});


        const players = room.players
          .filter((p) => p.status !== "Left")
          .map((p) => ({
            id: p.id,
            playerName: p.playerName,
            seatIndex: p.seatIndex,
            chips: p.chips,
            entryChips: p.entryChips,
            isDealer: p.seatIndex === room.dealer,
            avatar: p.avatar,
            profilePicUrl: p.profilePicUrl,
          }));

          
          players.push(...room.waitingPlayers.filter((p) => p.status !== "Left").map((p) => ({
            id: p.id,
            seatIndex: p.seatIndex,
            avatar: p.avatar,
            profilePicUrl: p.profilePicUrl,
          })))

					if(playerIdArr.indexOf(playerId) > -1){
						let minBuyIn = room.minBuyIn;
						let maxBuyIn = room.maxBuyIn;

						var isPasswordProtected = false;
						if(room.tablePrivacy == "private"){
							var isPasswordProtected = true;
						}
						let tournamentId = "";
						if(room.isTournamentTable == true){
							tournamentId = room.tournament;
						}
						let namespaceString = Sys.Config.Namespace.CashTexas;
						if(room.tableType == 'texas' && room.tournamentType == "sng"){
							namespaceString = Sys.Config.Namespace.CashSngTexas;
						}else if(room.tableType == 'omaha' && room.tournamentType == "sng"){
							namespaceString = Sys.Config.Namespace.CashSngOmaha;
						}else if(room.tableType == 'PLO5' && room.tournamentType == 'sng') {
							namespaceString = Sys.Config.Namespace.CashSngPLO5;
						}else if(room.tableType == 'PLO6' && room.tournamentType == 'sng') {
							namespaceString = Sys.Config.Namespace.CashSngPLO6;
						}else if(room.tableType == 'texas' && room.tournamentType == "regular"){
							namespaceString = Sys.Config.Namespace.CashRegularTexas;
						}else if(room.tableType == 'omaha' && room.tournamentType == "regular"){
							namespaceString = Sys.Config.Namespace.CashRegularOmaha;
						}else if(room.tableType == 'PLO5' && room.tournamentType == "regular"){
							namespaceString = Sys.Config.Namespace.CashRegularPLO5;
						}else if(room.tableType == 'PLO6' && room.tournamentType == "regular"){
							namespaceString = Sys.Config.Namespace.CashRegularPLO6;
						}else if(room.tableType == 'omaha' && room.isTournamentTable == false){
							namespaceString = Sys.Config.Namespace.CashOmaha;
						} else if(room.tableType == 'PLO5' && room.isTournamentTable == false){
							namespaceString = Sys.Config.Namespace.CashPLO5;
						}else if(room.tableType == 'PLO6' && room.isTournamentTable == false){
							namespaceString = Sys.Config.Namespace.CashPLO6;
						}

						result.push({
							tournamentId: tournamentId,
							isTournament: (tournamentId) ? true: false,
							roomId: room.id,
							type: room.gameType,
							roomName: `${room.name} #${room.tableNumber}`, //room.name,
							status: room.status,
							smallBlind: room.smallBlind,
							bigBlind: room.bigBlind,
							stake: `${room.smallBlind}/${room.bigBlind}`,
							playerCount: playerCount || 0,
							pot: (room.game != null ? room.game.pot : 0),
							minBuyIn: room.minBuyIn,
							maxPlayers: room.maxPlayers,
							maxBuyIn: room.maxBuyIn,
							gameLimit: room.limit,
							minBuyIn : minBuyIn,
							maxBuyIn : maxBuyIn,
							isPasswordProtected: isPasswordProtected,
              players,
							//namespaceString: (room.tableType == 'texas') ? Sys.Config.Namespace.CashTexas : Sys.Config.Namespace.CashOmaha,
							namespaceString: namespaceString,
							pokerGameType: room.tableType,
						});
          }
        }

				// console.log("getRunningGameList result", result);

				return {
					status: 'success',
					result: result,
					message: 'Table Available',
					statusCode: 200
				};
			}
			return {
				status: 'success',
				result: null,
				message: 'No Rooms Found.',
				statusCode: 200
			}
		}
		catch (e) {
			console.log("Error in listRooms :", e);
			return new Error(e);
		}
	},

  SearchSngLobby: async function (socket,data){
    try {

        
        let query={};

        if(data.game != 'all'){
          query.game = data.game;
        }
        if(data.stacks != 'all'){
          
          /*let stack = await Sys.Game.Common.Services.RoomServices.getStackById(data.stackId);
          if(!stack){
            return {  status: 'fail',  result: null,  message: 'Stack Not Found!', statusCode: 400  };
          }*/
          query.stacks = data.stacks;
        }
        if(data.maxPlayer.toLowerCase() != 'all'){
          query.max_players = parseInt(data.maxPlayer);
        }
        
        //let sngTournament = await Sys.Game.Common.Services.sngTournamentServices.getByData(query,{name:1,max_players:1,blind_levels_rise_time:1,buy_in:1});
        let sngTournament = await Sys.Game.Common.Services.sngTournamentServices.getByData(query);
        if (sngTournament && sngTournament.length>0) {
          var result = [];
          let count = 1;
          sngTournament.forEach(function (sng) {
            let playerCount = sng.players.length;
            result.push({
              type: sng.game,
              name: sng.name,
              seat: sng.max_players,
              blinds: sng.blind_levels_rise_time,
              minBuyIn: sng.buy_in,
              roomId: count++,
              playerCount: playerCount,
              maxPlayers: sng.max_players,
              status: sng.status,
            });
          });

          //await arraySort(result,'minBuyIn');

          return {
            status: 'success',
            result: result,
            message: 'Available Sit & Go Tournament',
            statusCode: 200
          }
        }

        return {
          status: 'fail',
          result: null,
          message: 'No Sit & Go Tournament Found.',
          statusCode: 401
        }
    }
    catch (e) {
      console.log("Error in Searching Sit & Go Tournament :", e);
      return new Error(e);
    }
  },

  SearchTournamentLobby: async function (socket,data){
    try {

        let query={};

        if(data.game != 'all'){
          query.game = data.game;
        }
        if(data.stacks != 'all'){
         /* let stack = await Sys.Game.Common.Services.RoomServices.getStackById(data.stackId);
          if(!stack){
            return {  status: 'fail',  result: null,  message: 'Stack Not Found!', statusCode: 400  };
          }*/
          query.stacks = data.stacks;
        }
        if (data.pokerGameType.toLowerCase() != 'all') {
          query.gameType = data.pokerGameType
        }
        if(data.maxPlayer.toLowerCase() != 'all'){
          query.max_players = parseInt(data.maxPlayer);
        }
        console.log(query)
        let Tournaments = await Sys.Game.Common.Services.TournamentServices.getByData(query);
        
        if (Tournaments && Tournaments.length > 0) {

          var result = [];
           let count = 1;
          Tournaments.forEach(function (tournament) {
            let playerCount = tournament.players.length;

            let dateDuration= module.exports.calculateDateDuration(tournament.tournament_date_time)
            
            result.push({
              type: 'limit',
              name: tournament.name,
              seat: tournament.max_players,
              blinds: tournament.blind_levels_rise_time,
              minBuyIn: tournament.buy_in,
              roomId: count++,
              date: dateDuration,
              buyIn: tournament.stacks,
              players:playerCount+'/'+tournament.max_players, 
              status: tournament.status,
              playerCount: playerCount,
              maxPlayers: tournament.max_players,
               
            });
           
          });

          //await arraySort(result,'minBuyIn');

          return {
            status: 'success',
            result: result,
            message: 'Available Tournaments',
            statusCode: 200
          }
        }

        return {
          status: 'fail',
          result: null,
          message: 'No Tournaments Found.',
          statusCode: 401
        }
    }
    catch (e) {
      console.log("Error in Searching Tournaments :", e);
      return new Error(e);
    }
  },

  calculateDateDuration: function(date){
        var  date1 = new Date() // 10:20 is 11 mins
        var date2 = new Date(date); // 10:09 to
        
            if(date1 >= date2){
              return "-";
            }else{
              var one_day = 1000*60*60*24;
              var date1_ms = date1.getTime();
              var date2_ms = date2.getTime();
              var difference_ms = date2_ms - date1_ms;
            
              difference_ms = difference_ms/1000;
              var seconds = Math.floor(difference_ms % 60);
              difference_ms = difference_ms/60; 
              var minutess = Math.floor(difference_ms % 60);
              difference_ms = difference_ms/60; 
              var hours = Math.floor(difference_ms % 24);  
              var days = Math.floor(difference_ms/24);

              return startsIn = days + ' Days, ' + hours + ' Hours, ' + minutess + ' Minutes';
              
            }  
  },

  showFoldedPlayerCards: async function (socket, data){
    try {
      if( data.gameId ){
        var player = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(data.playerId);
        console.log("show card player", player);
        if(!player){
          return {  status: 'fail', result: null, message: "Player Not found!",statusCode: 404  };
        }
        let room = await Sys.Game.CashGame.Texas.Services.RoomServices.get(data.roomId);
        if (!room || room == undefined) {
          return {  status: 'fail', result: null, message: "Room Not found!",statusCode: 404  };
        }
        
        let playerCards = []; 
        console.log("syss", Sys.Rooms[data.roomId]);
        console.log("show folded players cards", Sys.Rooms[data.roomId].players )
        for(let g= 0; g < Sys.Rooms[data.roomId].players.length; g++){
          if(Sys.Rooms[data.roomId].players[g].id == data.playerId){
            if(Sys.Rooms[data.roomId].players[g].folded == true){
              playerCards = Sys.Rooms[data.roomId].players[g].cards;
            }
            
            break;
          }
        }
        console.log("show folded player cards", playerCards)

        if(playerCards.length != 0){
          return {
            status: 'success',
            result: {
              gameId : data.gameId ,
              cards: playerCards
            },
          };
        }else{
          return {
            status: 'fail',
            result: {
              
            },
          };
        }
        
      }else{
        console.log("gameID ie empty in showFoldedPlayerCards", data.roomID, data.playerId);
        Sys.Log.info("gameID ie empty in showFoldedPlayerCards", data.roomID, data.playerId);
        return {
          status: 'success',
        };
      }
      
    }
    catch (e) {
      console.log("Error in showFoldedPlayerCards : ", e);
      return new Error(e);
    }
  },
  
  /**
   * playerRemoveBySystem function removes all players from room and their respective sockets will be disconnected.
   * @param {Object} room - Room object containing all the necessary information.
   * @returns {Promise<void>}
   */
  
  playerRemoveBySystem: async function(room){
    try {
      const roomId = room.id;
      if(room.players.length > 0){
        for(let rm=0; rm<room.players.length; rm++){
          const playerId = room.players[rm].id;
          await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom({roomId:roomId,playerId:playerId});
          const plySocketId = room.players[rm].socketId;
  
          let query = {isTournamentTable : false};
          let allRooms = await Sys.Game.Common.Services.RoomServices.getByData(query);
  
          let isPlaying = 0;
          if(allRooms.length > 0){
            for(let i=0; i<allRooms.length; i++){
              const rmPlyList = allRooms[i].players;
              for(let j=0; j<rmPlyList.length; j++){
                const plyDetail = rmPlyList[j];
                if(plyDetail.status=="Playing" && playerId == plyDetail.id){
                  isPlaying = 1;
                  break;
                }
                console.log("plyDetail.status: ", plyDetail.status);
                if(plyDetail.status=="Waiting" && playerId == plyDetail.id){
                  if(room.tableType == "omaha"){
                    await Sys.Game.CashGame.Omaha.Controllers.RoomProcess.leftRoom({roomId:allRooms[i].id,playerId:playerId});
                  }else if(room.tableType == 'texas'){
                    await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom({roomId:allRooms[i].id,playerId:playerId});
                  }else if(room.tableType == 'PLO5'){
                    await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.leftRoom({roomId:allRooms[i].id,playerId:playerId});
                  }else {
                    await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.leftRoom({roomId:allRooms[i].id,playerId:playerId});
                  }
                }
              }
            }
          }
  
          console.log("playerRemoveBySystem isPlaying: ", isPlaying);
  
          if(isPlaying == 0){
            const socketIdArr = plySocketId.split('#');
            let socketId = '';
            console.log("socketIdArr: ", socketIdArr);
            if(socketIdArr.length > 1){
              socketId = socketIdArr[1];
            }else{
              socketId = socketIdArr[0];
            }
            if(Sys.Setting.maintenance.quickMaintenance != "active"){
              Sys.Io.to(socketId).emit('forceLogOut',{
                playerId :  playerId,
                message: Sys.Setting.maintenance.message + '\n You can login after ' + Sys.Setting.maintenance.maintenance_end_date,
              });
            }else{
              Sys.Io.to(socketId).emit('forceLogOut',{
                playerId :  playerId,
                message: Sys.Setting.maintenance.message + '\n We will come back very shortly!' ,
              });
            }
            
  
            //await Sys.Io.sockets.connected[socketId].disconnect();
  
            await Sys.Game.Common.Services.PlayerServices.update({_id: playerId},{socketId:''});
          }
        }
      }
      if(room.waitingPlayers.length > 0){
        for(let rm=0; rm<room.waitingPlayers.length; rm++){
          const playerId = room.waitingPlayers[rm].id;
          await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoom({roomId:roomId,playerId:playerId});
          const plySocketId = room.waitingPlayers[rm].socketId;
  
          let query = {isTournamentTable : false};
          let allRooms = await Sys.Game.Common.Services.RoomServices.getByData(query);
  
          let isPlaying = 0;
          if(allRooms.length > 0){
            for(let i=0; i<allRooms.length; i++){
              const rmPlyList = allRooms[i].waitingPlayers;
              console.log("RM LIST",rmPlyList)
              for(let j=0; j<rmPlyList.length; j++){
                const plyDetail = rmPlyList[j];
                if(plyDetail.status=="Waiting" && playerId == plyDetail.id){
                  isPlaying = 1;
                  break;
                }
                console.log("plyDetail.status: ", plyDetail.status);
                if(plyDetail.status=="Left" && playerId == plyDetail.id){
                  if(room.tableType == "omaha"){
                    await Sys.Game.CashGame.Omaha.Controllers.RoomProcess.leftRoomForWaitingPlayers({roomId:allRooms[i].id,playerId:playerId});
                  }else if(room.tableType == 'texas'){
                    await Sys.Game.CashGame.Texas.Controllers.RoomProcess.leftRoomForWaitingPlayers({roomId:allRooms[i].id,playerId:playerId});
                  }else if(room.tableType == 'PLO5'){
                    await Sys.Game.CashGame.PLO5.Controllers.RoomProcess.leftRoomForWaitingPlayers({roomId:allRooms[i].id,playerId:playerId});
                  }else {
                    await Sys.Game.CashGame.PLO6.Controllers.RoomProcess.leftRoomForWaitingPlayers({roomId:allRooms[i].id,playerId:playerId});
                  }
                }
              }
            }
          }
  
          console.log("playerRemoveBySystem isPlaying: ", isPlaying);
  
          if(isPlaying == 0){
  
            const socketIdArr = plySocketId.split('#');
            let socketId = '';
            console.log("socketIdArr: ", socketIdArr);
            if(socketIdArr.length > 1){
              socketId = socketIdArr[1];
            }else{
              socketId = socketIdArr[0];
            }
            if(Sys.Setting.maintenance.quickMaintenance != "active"){
              Sys.Io.to(socketId).emit('forceLogOut',{
                playerId :  playerId,
                message: Sys.Setting.maintenance.message + '\n You can login after ' + Sys.Setting.maintenance.maintenance_end_date
              });
            }else{
              Sys.Io.to(socketId).emit('forceLogOut',{
                playerId :  playerId,
                message: Sys.Setting.maintenance.message + '\n We will come back very shortly!' ,
              });
            }
            
  
            //await Sys.Io.sockets.connected[socketId].disconnect();
  
            await Sys.Game.Common.Services.PlayerServices.update({_id: playerId},{socketId:''});
          }
        }
      }
    } catch (error) {
      console.error(`Error in playerRemoveBySystem`,error);
    }
  },

  getBuyinsAndPlayerchips: async function(socket, data){
    try{
      let room = await Sys.Game.Common.Services.RoomServices.getById(data.roomId);
      let player = await Sys.Game.Common.Services.PlayerServices.getById(data.playerId);

			if (!room || !player) {
				return {
					status: 'fail',
					result: null,
					// message: "Data not found",
					message: "Try again later",
					statusCode: 404
				};
			}
      console.log("room and player type in getBuyinsAndPlayerchips", room.isCashGame, player.isCash, typeof room.isCashGame, typeof player.isCash);
      if(room.isCashGame != player.isCash){
        return {
          status: 'fail',
          result: null,
          message: "Not allowed to play in this table.",
          statusCode: 404
        };
      }
      let minBuyIn = room.minBuyIn;
      let maxBuyIn = room.maxBuyIn;

      maxBuyIn = (player.chips < maxBuyIn )? player.chips : maxBuyIn ;

      if (player.chips < minBuyIn) {
        return {
          status: 'fail',
          message: 'You do not have enough chips to play in this table.'
        };
      }

      // check for oldPlayer chips, it needs to be >= than previous chips
      let oldPlayer = null;
      let oldPlayerLeftTimeDiff = null;
      let OldPlayerchipsBuyin = 0;

      if(room){
        if (room.players.length > 0) {
          for (let i = 0; i < room.players.length; i++) {
            if (room.players[i].id == player.id && room.players[i].status == 'Left') {
              oldPlayer = room.players[i];
              break;
            }
          }
        }

        if(oldPlayer == null){
          if (room.oldPlayers.length > 0) {
            for (let i = 0; i < room.oldPlayers.length; i++) {
              if (room.oldPlayers[i].id == player.id && room.oldPlayers[i].status == 'Left') {
                oldPlayer = room.oldPlayers[i];
                break;
              }
            }
          }
        }
        let playerLastChips = 0;
			
        console.log("player",player)
        console.log("oldPlayer",oldPlayer)
        if(oldPlayer){
          let oldPlayerLeftTime = moment(new Date(oldPlayer.oldPlayerLeftTime)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
          oldPlayerLeftTimeDiff = moment.duration(moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).diff(moment(new Date(oldPlayer.oldPlayerLeftTime)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone))).asMinutes();
          console.log("oldPlayerLeftTime", oldPlayerLeftTime)
          console.log("Current time", moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format())
          console.log("oldPlayerLeftTimeDiff", oldPlayerLeftTimeDiff)
          if( oldPlayer.chips > minBuyIn && player.chips >= oldPlayer.chips && (Sys.Config.Texas.oldPlayerLeftTimeInMin) >= oldPlayerLeftTimeDiff){
            let clubResultGetData = await Sys.Game.Common.Services.clubService.getClubSingleDataResult({club_id:data.roomId})
            if(clubResultGetData){
              let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex((e => JSON.stringify(e.table_id) == JSON.stringify(data.roomId)))
              if (clubResultGetData.clubHandsDetails[tableDetailsIndex]) {
                // console.log("tableDetailsIndex",tableDetailsIndex,"clubResultGetData.clubHandsDetails[tableDetailsIndex]",clubResultGetData.clubHandsDetails[tableDetailsIndex])
                let players = clubResultGetData.clubHandsDetails[tableDetailsIndex].players;
                  if (players) {
                    for (let p = 0; p < players.length; p++) {
                      if(player.id == players[p].playerId){
                        // console.log("tableDetailsIndex players",players[p].lastChips)
                        playerLastChips = parseFloat(players[p].lastChips).toFixed(2); 
                        // console.log("tableDetailsIndex playerLastChips",playerLastChips)
                      }
                    }
                  }
              }
            
              console.log("player.chips22",player.chips);
              console.log("minBuyIn",minBuyIn);
              console.log("playerLastChips",playerLastChips);
              console.log("playerLastChips > minBuyIn",playerLastChips > minBuyIn);
              
              if(playerLastChips > minBuyIn && player.chips > playerLastChips){								
                OldPlayerchipsBuyin = playerLastChips;
              }
            }
            OldPlayerchipsBuyin = oldPlayer.chips;		
            if(playerLastChips >= oldPlayer.chips && playerLastChips > minBuyIn && player.chips > playerLastChips){	
              OldPlayerchipsBuyin = playerLastChips;
            }
          } else {
           const roomOnRam = Sys.Rooms[data.roomId];
           if (roomOnRam && !roomOnRam.game) {
            roomOnRam.players = roomOnRam.players.filter((p) => p.id != player.id && p.status != 'Left');
            roomOnRam.oldPlayers = roomOnRam.oldPlayers.filter((p) => p.id != player.id);
            //Remove player history from room
            await Sys.Game.Common.Services.RoomServices.updateRoom({
              _id : data.roomId
            },{
              $pull : {
                players : {
                  id : player.id,
                  status : 'Left'
                },
                oldPlayers : {
                  id : player.id
                }
              }
            })
           } else {
            //Remove player history from room
            await Sys.Game.Common.Services.RoomServices.updateRoom({
              _id : data.roomId
            },{
              $pull : {
                players : {
                  id : player.id,
                  status : 'Left'
                },
                oldPlayers : {
                  id : player.id
                }
              }
            })
           }
          }
        }else{
          OldPlayerchipsBuyin = 0;
        }

      }
      console.log("getBuyinsAndPlayerchips result",minBuyIn, maxBuyIn, parseFloat(player.chips),parseFloat(OldPlayerchipsBuyin));
      
      return {
        status: 'success',
        message: "Room and Player data found!",
        result: {
          minBuyIn : minBuyIn,
          maxBuyIn : maxBuyIn,
          playerChips: parseFloat(player.chips),
          OldPlayerchipsBuyin: parseFloat(OldPlayerchipsBuyin)
        }
      };

    } catch(e) {
      console.log("error in getBuyinsAndPlayerchips", e);
    }
  },

	staticBanners: async function (socket, data) {
		try {
			console.log("staticBanners function called", data);
			let query = {
				name: data.staticId,
				status: { "$ne": 'Closed' },
				isDelete: false
			};

			let player = await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData({ _id: data.playerId });
			if (player) {
				query.isCashGame = player.isCash;

				let result = {};
				/* For Cash Game */
				let room = await Sys.Game.Common.Services.RoomServices.getRoomSingleDataResult(query);
				if(room && !(room instanceof Error)){
					if(room.tournamentType == 'sng'){
						/* For SNG Tournament */
						let tournament = await Sys.Game.Common.Services.sngTournamentServices.getById(room.tournament);
						if (tournament instanceof Error) {
							return { status: 'fail', result: null, message: 'Server error fetching tournament.', statusCode: 500 }
						}

						let isRegistered = false;
						for (let i = 0; i < room.players.length; i++) {
							if (data.playerId == room.players[i].id) {
								isRegistered = true;
							}
						}

						result = {
							isTournament: true,
							tournamentId: tournament._id,
							id: room.id,
							isRegistered: isRegistered,
							players: room.players.length,
							registrationStatus: 'Open',
							name: room.name,
							gameType: room.limit,
							prizePool: parseFloat(tournament.buy_in * tournament.max_players),
							stacks: tournament.stacks.minStack + '/' + tournament.stacks.maxStack,
							buyIn: tournament.buy_in + '+' + tournament.entry_fee,
							min_players: room.minPlayers,
							max_players: room.maxPlayers,
							status: tournament.status,
							reBuy: "No",
							reBuyEnds: "-",
							reBuyLimit: "-",
							namespaceString: (tournament.gameType == 'texas') ? Sys.Config.Namespace.CashSngTexas : (tournament.gameType == 'omaha') ? Sys.Config.Namespace.CashSngOmaha : (tournament.gameType == 'PLO6') ? Sys.Config.Namespace.CashSngPLO6 : Sys.Config.Namespace.CashSngPLO5,
							pokerGameType: tournament.gameType
						}
					}
					else{
						let playerCount = 0;
						room.players.forEach(function (player){
							if(player.status != 'Left'){
								playerCount++;
							}
						});

						room.waitingPlayers.forEach(function(player){	
							if(player.status != 'Left'){	
								playerCount++;	
							}	
						});

						let isPasswordProtected = false;
						if(room.tablePrivacy == "private"){
							isPasswordProtected = true;
						}

						result = {
							roomId: room.id,
							isTournament: false,
							tournamentId: "",
							type: room.gameType,
							roomName: room.name,
							status: room.status,
							smallBlind: room.smallBlind,
							bigBlind: room.bigBlind,
							stake: room.smallBlind+'/'+room.bigBlind,
							playerCount: playerCount,
							pot: (room.game != null ? room.game.pot : 0),
							minBuyIn: room.minBuyIn,
							maxPlayers: room.maxPlayers,
							maxBuyIn: room.maxBuyIn,
							gameLimit: room.limit,
							minBuyIn : room.minBuyIn,
							maxBuyIn : room.maxBuyIn,
							isPasswordProtected: isPasswordProtected,
							pokerGameType: room.tableType,
							namespaceString: (room.tableType == 'texas') ? Sys.Config.Namespace.CashTexas : (room.tableType == 'omaha') ? Sys.Config.Namespace.CashOmaha : (room.tableType == 'PLO6') ? Sys.Config.Namespace.CashPLO6 : Sys.Config.Namespace.CashPLO5,
							isGPSRestriction: room.isGPSRestriction,
							isIPAddressRestriction: room.isIPAddressRestriction,
							muck: room.muck
						};
					}
				}
				else{
					/* For Tournaments */
					let tournament = await Sys.Game.Common.Services.TournamentServices.getTourData(query);
					if(!tournament){
						return {
							status: "fail",
							resutl: null,
							message: "Banner data not found",
							statusCode: 404
						}
					}

					let dateTime = 'Started';
					let dueSeconds = 0;
					let currentTimeUtc = moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();
					let tournamentDate = moment(new Date(tournament.tournament_date_time)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format();

					if (currentTimeUtc <= tournamentDate) {
						let one_day = 1000 * 60 * 60 * 24;
						// Convert both dates to milliseconds
						let currentTimeUtc_ms = moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format('x');
						let tournamentDate_ms = moment(new Date(tournament.tournament_date_time)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format('x');

						// Calculate the difference in milliseconds
						let difference_ms = tournamentDate_ms - currentTimeUtc_ms;
						console.log("timediff", difference_ms);
						if (difference_ms >= 0) {
							// take out milliseconds
							difference_ms = difference_ms / 1000;
							let seconds = Math.floor(difference_ms % 60);
							difference_ms = difference_ms / 60;
							let minutess = Math.floor(difference_ms % 60);
							difference_ms = difference_ms / 60;
							let hours = Math.floor(difference_ms % 24);
							let days = Math.floor(difference_ms / 24);
							dateTime = days + 'D ' + hours + 'H ' + minutess + 'M ' + seconds + 'S';
							console.log("tournament time", dateTime);

							dueSeconds = await getSecondsDiff(tournament.tournament_date_time);
							if(dueSeconds instanceof Error){
								dueSeconds = 0;
							}
						}
					}

					let type = 'PLO5';
					console.log("type", tournament.gameType, tournament.limit);
					if (tournament.gameType == 'texas' && tournament.limit == 'limit') {
						type = 'LH';
					} else if(tournament.gameType == 'texas' && tournament.limit == 'no_limit' ) {
						type = 'NLH';
					} else if (tournament.gameType == 'texas' && tournament.limit == 'pot_limit') {
						type = 'PLH';
					} else if (tournament.gameType == 'omaha' && tournament.limit == 'pot_limit') {
						type = 'PLO';
					} else if (tournament.gameType == 'omaha' && tournament.limit == 'no_limit') {
						type = 'NLO';
					} else if (tournament.gameType == 'omaha' && tournament.limit == 'limit') {
						type = 'LO';
					}else if (tournament.gameType == 'PLO6') {
						type = 'PLO6';
					}

					result = {
						type: type,
						isTournament: true,
						tournamentId: tournament.id,
						name: tournament.name,
						buyIn: tournament.buy_in + '+' + tournament.entry_fee,
						status: tournament.status,
						players: tournament.players.length,
						dateTime: dateTime,
						namespaceString: (tournament.gameType == 'texas') ? Sys.Config.Namespace.CashRegularTexas : (tournament.gameType == 'omaha') ? Sys.Config.Namespace.CashRegularOmaha : (tournament.gameType == 'PLO6') ? Sys.Config.Namespace.CashRegularPLO6 : Sys.Config.Namespace.CashRegularPLO5,
						pokerGameType: tournament.gameType,
						pokerGameFormat: 'tournament',
						timerDueSeconds: dueSeconds,
						timerDisplayWhen: parseInt(60 * 60 * 72) // for last 72 hours
					};
				}

				console.log("result", result);

				return {
					status: "success",
					result: result,
					message: "Your banner data is sent successfully",
					statusCode: 200
				}
			}
			else {
				return {
					status: "fail",
					resutl: null,
					message: "Player not found",
					statusCode: 404
				}
			}
		} catch (error) {
			console.log("Catched error in staticBanners function :", error);
			return {
				status: "fail",
				resutl: null,
				message: "Server Error",
				statusCode: 500
			}
		}
	},

/**
 * This function is used to remove player from rooms if player is logging out and alone in room,
 * @param {Socket} socket - The socket object.
 * @param {String} playerId - The id of the player to be removed.
 * @return {Promise} A promise that resolves to void.
 */
  removePlayerFromRooms:async function(socket,playerId) {
    try{
      const socketRooms = await Sys.Game.Common.Services.RoomServices.getByData({isTournamentTable : false, "players.id" : playerId},{_id : 1});
      console.log("socketRooms", socketRooms);
      for (const socketroom of socketRooms) {
        if (Sys.Rooms[socketroom._id.toString()]) {
          const room = Sys.Rooms[socketroom._id.toString()];
          const totalPlayingPlayers = room?.players?.reduce((acc, player) => acc + ((player.status == 'Left' || player.status == 'Ideal') ? 0 : 1), 0) || 0;
          if(room.status != 'Running' && totalPlayingPlayers == 1){
            for(let p =0; p < room.players.length; p++){
              if(room.players[p].id == playerId && room.status != 'Running'){
                console.log("single player date comes", room.players[p].id);
                let removedPlayerID = room.players[p].id;
                if(room.tableType == "omaha"){
                  Sys.Io.of(Sys.Config.Namespace.CashOmaha).to(room.id).emit('PlayerLeft', { 'playerId': removedPlayerID, roomId: room.id });
                }else if (room.tableType == "texas") {
                  Sys.Io.of(Sys.Config.Namespace.CashTexas).to(room.id).emit('PlayerLeft', { 'playerId': removedPlayerID, roomId: room.id });
                }else if (room.tableType == "PLO5") {
                  Sys.Io.of(Sys.Config.Namespace.CashPLO5).to(room.id).emit('PlayerLeft', { 'playerId': removedPlayerID, roomId: room.id });
                } else {
                  Sys.Io.of(Sys.Config.Namespace.CashPLO6).to(room.id).emit('PlayerLeft', { 'playerId': removedPlayerID, roomId: room.id });
                }
                console.log("single player status",removedPlayerID, room.players[p].isAllinPlayersChipsAssigned)
                await Sys.Game.CashGame.Texas.Controllers.PlayerController.assignCashToPlayers(room, removedPlayerID, true);  
                Sys.Game.CashGame.Texas.Services.RoomServices.update(room);
              }
            }
          }
          // socket.leave(socketroom);
        }
      }
      // console.log("socketRooms", socket.rooms);
    }catch(error){
      console.error("error when removing single player from room when logout: ", error);
    }
  },
	
 /* LocationTableValidation: async function(socket,data){
    try{
     
      let room =  await Sys.Game.Common.Services.RoomServices.getById(data.roomId);
      let player = await Sys.Game.CashGame.Texas.Services.PlayerServices.getById(data.playerId);
      
      return await Sys.Game.Common.Controllers.RoomController.checkPlayerDistance(room,player,data.latitude,data.longitude,data.playerId);
     
    }catch(e){
      console.log("Error in LocationTableValidation",e);
    }
  },

  checkPlayerDistance : async function(room,player,latitude,longitude,playerId){
    
    if(room.isGPSRestriction !=false)
    {
      let updateLocation =  await Sys.Game.Common.Services.PlayerServices.update({_id:playerId},{
        latitude:latitude,longitude:longitude
      });
     

     if (room.players.length > 0) {
       for (let i = 0; i < room.players.length; i++) {
         if(room.players[i].id != player._id){
          if (room.players[i].status != 'Left') {
            var dist;
             if((room.players[i].latitude ==player.latitude) && (room.players[i].longitude==player.longitude))
             {
              return{
                      status: 'fail',
                      message: 'Someone playing nearby to you',
                      result: null,
                      statusCode: 401
                    }
             }else{
              var radlat1 = Math.PI * room.players[i].latitude/180;
              var radlat2 = Math.PI * player.latitude/180;
              var theta = room.players[i].longitude - player.longitude;
              var radtheta = Math.PI * theta/180;
              var dist = Math.sin(radlat1) * Math.sin(radlat2) + Math.cos(radlat1) * Math.cos(radlat2) * Math.cos(radtheta);
              if (dist > 1) {
                dist = 1;
              }
              dist = Math.acos(dist);
              dist = dist * 180/Math.PI;
              dist = dist * 60 * 1.1515;
              dist = dist * 1000;
              console.log("DISTANCE",dist)
              if(dist < room.radiousPoint){
                
                return{
                  status: 'fail',
                  message: 'Someone playing nearby to you',
                  result: null,
                  statusCode: 401
                }
             }
            
           }
          }
         }
        
     }
     
    } 
      return{
        status: 'success',
        message: '',
        statusCode: 200
      }
    }else{
      return{
        status: 'fail',
        message: 'GPS Restriction is not allowed',
        result: null,
        statusCode: 401
      }
    }
  }*/
}

async function getSecondsDiff(date){
	try {
		let endDate = new Date(date);
		let currentDate = new Date();
		console.log("currentDate", currentDate);
		console.log("currentDate.getTime()", currentDate.getTime());
		console.log("endDate", endDate);
		console.log("endDate.getTime()", endDate.getTime());
		let seconds = parseInt((endDate.getTime() - currentDate.getTime()) / 1000);
		console.log("getSecondsDiff response", seconds);
		return seconds;
	} catch (error) {
		console.log("Catched error in getSecondsDiff", error);
		return new Error(error);
	}
}
