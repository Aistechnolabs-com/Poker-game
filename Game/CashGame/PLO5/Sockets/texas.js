var Sys = require('../../../../Boot/Sys');

module.exports = function (Socket) {
  try {
    
    Socket.on("RoomInfo",async function(data,responce) {
      console.log("RoomInfo  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.roomInfo(Socket,data));
    });

    Socket.on("SubscribeRoom",async function(data,responce) {
      console.log("SubscribeRoom  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.subscribeRoom(Socket,data));
    });

    // Socket.on("PlayersCards",async function(data,responce) {
    //   console.log("PlayersCards  Called :",data);
    //   responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.playersCards(Socket,data));
    // });
    Socket.on("ShowOtherPlayersCard",async function(data,responce) {
      console.log("ShowOtherPlayersCard  Called :",data);
     responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.showOtherPlayersCard(Socket,data));
    });

    Socket.on("ReconnectGame",async function(data,responce) {
      console.log("ReconnectGame Regualer Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.reconnectGame(Socket,data));
    });

    Socket.on("UnSubscribeRoom",async function(data,responce) {
      console.log("UnSubscribeRoom  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.unSubscribeRoom(Socket,data));
    });

    Socket.on("JoinRoom",async function(data,responce) {
      console.log("JoinRoom  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.joinRoom(Socket,data));
    });

    Socket.on("LeaveRoom",async function(data,responce) {
      console.log("LeaveRoom  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.leaveRoom(Socket,data));
    });
    Socket.on("CheckLeaveRoomEligibility",async function(data,responce) {
      console.log("CheckLeaveRoomEligibility called: ", data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.CheckLeaveRoomEligibility(Socket,data));
      console.log("CheckLeaveRoomEligibility send response")
    });

    Socket.on("SitOutNextHand",async function(data,responce) {
      console.log("TSitOut Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.sitOutNextHand(Socket,data));
    });

    Socket.on("SitOutNextBigBlind",async function(data,responce) {
      console.log("sitOutNextBigBlind Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.sitOutNextBigBlind(Socket,data));
    });

    Socket.on("ExtraTimer",async function(data,responce) {
      console.log("ExtraTimer Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.extraTimer(Socket,data));
    });

    // Player Events
    Socket.on("Tip",async function(data,responce) {
      console.log("Tip  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.PlayerController.tip(Socket,data));
    });

    Socket.on("Requestchips",async function(data,responce) {
      console.log("Requestchips  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.PlayerController.requestChips(Socket,data));
    });

    Socket.on("Chat",async function(data,responce) {
      console.log("Chat  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.PlayerController.chat(Socket,data));
    });

    Socket.on("ChatList",async function(data,responce) {
      console.log("ChatList  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.PlayerController.chatList(Socket,data));
    });

    Socket.on("Gift",async function(data,responce) {
      console.log("Gift  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.PlayerController.gift(Socket,data));
    });

    Socket.on("InviteFriend",async function(data,responce) {
      console.log("InviteFriend  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.PlayerController.inviteFriend(Socket,data));
    });

    Socket.on("PlayerAction",async function(data,responce) {
      console.log("-------------------------------------------------");
      console.log(" PlayerAction  Called ::-> ",data);
      console.log("-------------------------------------------------");
      responce(await Sys.Game.CashGame.PLO5.Controllers.PlayerController.playerAction(Socket,data));
    });

    Socket.on("Playerdetail",async function(data,responce) {
      console.log("Playerdetail  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.PlayerController.playerDetails(Socket,data));
    });

    Socket.on("GetPlayerReBuyInChips",async function(data,responce) {
      console.log("GetPlayerReBuyInChips Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.getPlayerReBuyInChips(Socket,data));
    });

    Socket.on("PlayerAddChips",async function(data,responce) {
      console.log("PlayerAddChips Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.playerAddChips(Socket,data));
    });

    Socket.on("PlayerMuckAction",async function(data,responce) {
      console.log("PlayerMuckAction Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.playerMuckAction(Socket,data));
    });

    Socket.on("PlayerOnline",async function(data,responce) {
      console.log("PlayerOnline Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.playerOnline(Socket,data));
    });

    Socket.on("Dummytest",async function(data,responce) {
      console.log("Dummytest  Called 123 :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.PlayerProcess.testWinner());
    });

    Socket.on("DeletePlayer",async function(data,responce) {
      console.log("Requestchips Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.deletePlr(Socket,data));
    });

    // Absolutetime event
    Socket.on("AbsolutePlayer",async function(data,responce) {
      console.log("AbsolutePlayer Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.absolutePlayer(Socket,data));
    });

    // show cards event
    Socket.on("ShowMyCards",async function(data,responce) {
      console.log("ShowMyCards Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.showMyCards(Socket,data));
    });

    // waitForBigBlind event
    Socket.on("WaitForBigBlindEvent",async function(data,responce) {
      console.log("waitForBigBlind Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.waitForBigBlindEvent(Socket,data));
    });
    
    // prebets
    Socket.on("DefaultActionSelection",async function(data,responce) {
      console.log("DefaultActionSelection Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.defaultActionSelection(Socket,data));
    });

    Socket.on("RunItTwiceRequest",async function(data,responce) {
      console.log("RunItTwiceRequest Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.runItTwiceRequest(Socket,data));
    });

    Socket.on("StraddleRequest",async function(data,responce) {
      console.log("StraddleRequest Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.straddleRequest(Socket,data));
    });

    Socket.on("JoinWaitingList",async function(data,response) {
      console.log("JoinWaitingList Called :",data);
      response(await Sys.Game.CashGame.PLO5.Controllers.RoomController.joinWaitingList(Socket,data));
    });

    Socket.on("LeaveWaitingList",async function(data,response) {
      console.log("LeaveWaitingList Called :",data);
      response(await Sys.Game.CashGame.PLO5.Controllers.RoomController.leaveWaitingList(Socket,data));
    });

    Socket.on("WaitingListPlayers",async function(data,response) {
      console.log("WaitingListPlayers Called :",data);
      response(await Sys.Game.CashGame.PLO5.Controllers.RoomController.waitingListPlayers(Socket,data));
    });

    Socket.on("AcceptSeatRequest",async function(data,response) {
      console.log("AcceptSeatRequest Called :",data);
      response(await Sys.Game.CashGame.PLO5.Controllers.RoomController.acceptSeatRequest(Socket,data));
    });

    Socket.on("RejectSeatRequest",async function(data,response) {
      console.log("RejectSeatRequest Called :",data);
      response(await Sys.Game.CashGame.PLO5.Controllers.RoomController.rejectSeatRequest(Socket,data));
    });

    Socket.on("InGamePlayerGameHistory", async function(data,responce){
      console.log("InGamePlayerGameHistory  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.inGamePlayerGameHistory(Socket, data));
    });

    Socket.on("InGameHistory", async function(data,responce){
      console.log("==================InGameHistory  Called :==================",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.inGameHistory(Socket, data));
    });

    Socket.on("UserClubHandHistory", async function(data,responce){
      console.log("UserClubHandHistory  Called :",data);
      responce(await Sys.Game.CashGame.Texas.Controllers.PlayerController.UserClubHandHistory(Socket, data));
    });

    Socket.on("clubTablesResult", async function(data,responce){
      console.log("clubTablesResult called :",data);
      responce(await Sys.Game.CashGame.Texas.Controllers.PlayerController.clubTablesResult(Socket, data));
    });


    /** 
     * @description: Event for Super player see players card request. 
     * @author: Naveen 
     * @param: playerId, roomId
     * @date : 19/Feb/2021
     */
    // Socket.on("ShowOtherPlayersCard",async function(data,responce) {
    //   console.log("ShowOtherPlayersCard  Called :",data);
    //  responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.showOtherPlayersCard(Socket,data));
    // });
    Socket.on("disconnect",async function() {
      console.log("disconnect Called");
      if(Socket.myData != undefined){
        if(Socket.myData.playerID != undefined && Socket.myData.roomID != undefined ){
          let data = {
            playerId : Socket.myData.playerID,
            roomId  : Socket.myData.roomID
          }
         // await Sys.Game.CashGame.PLO5.Controllers.RoomController.leaveRoom(Socket, data);
          console.log("Socket ID", Socket.id, "Disconnected From Game Play");
        }
        else{
          //console.log("********************************** In Socket Disconnect : Some ID not found **********************************");
        }
      }
      else{
        //console.log("********************************** In Socket Disconnect : myData not found **********************************");
      }
    });

    /* Socket.on("PushOpenDeck",async function(data,responce) {
      console.log("PushOpenDeck  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.pushOpenDeck(Socket,data));
    });

    Socket.on("PopOpenDeck",async function(data,responce) {
      console.log("PopOpenDeck  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.popOpenDeck(Socket,data));
    });

    Socket.on("PopCloseDeck",async function(data,responce) {
      console.log("JoinRoom  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.popCloseDeck(Socket,data));
    });

    Socket.on("PlayerDrop",async function(data,responce) {
      console.log("PlayerDrop  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.playerDrop(Socket,data));
    });

    Socket.on("PlayerCardsScore",async function(data,responce) {
      console.log("PlayerCardsScore  Called :");
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.playerCardsScore(Socket,data));
    });

    Socket.on("FinishGame",async function(data,responce) {
      console.log("FinishGame  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.declarefinishGame(Socket,data));
    });

    Socket.on("DeclareGame",async function(data,responce) {
      console.log("DeclareGame  Called :",data);
      responce(await Sys.Game.CashGame.PLO5.Controllers.RoomController.declareGame(Socket,data));
    }); */
  }
  catch (e) {
    console.log("Error in Cash Game Socket Handler : ", e);
  }

}
