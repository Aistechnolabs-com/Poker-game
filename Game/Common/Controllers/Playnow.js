const Sys = require('../../../Boot/Sys');
const PlayerRoomServices = require('../../Roulette/Services/PlayerRoomServices');

module.exports = {
    playNow: async function(socket, data){
        try {

            let { playerId, gameType } = data;

            let player = await Sys.Game.Common.Services.PlayerServices.getById(playerId);
            if(!player){
                return {
                    status: "fail",
                    message: "Player not found",
                };
            }

            if(gameType && gameType == 'roulette'){

                let room = await PlayerRoomServices.getGameByDataSort({
                    gameType: "multiplayer",
                    minBuyIn: { $lte: player.chips },
                    isDeleted: false,
                },{ minBuyIn: -1});
                console.log("room",room)

                if(!room.length > 0){
                    return {
                        status: "fail",
                        message: "No room found",
                        statusCode: 401,
                    }
                }

                let playerRoom = null;
                let onlySubscribeRoom = false;

                for(let i = 0; i < room.length; i++){
                    let roomItem = room[i];
                    roomItem.players = roomItem.players.filter(playerItem => playerItem.id === playerId && playerItem.status !== "Left");

                    if( roomItem.players.length > 5){
                        continue
                    }

                    playerRoom = roomItem;
                    break;
                }

                if(!playerRoom){
                    onlySubscribeRoom = true;
                    playerRoom = room[0];
                }

                return {
                    status: "success",
                    message: "Player joined room",
                    statusCode: 200,
                    result: {
                        roomInfo: playerRoom,
                        onlySubscribeRoom,
                        gameType: gameType
                    }
                }
                
            }

            let room = await Sys.Game.Common.Services.RoomServices.getRoomByDataSort({
                tableType: gameType,
                minBuyIn: { $lte: player.chips },
                isDelete: false,
                tablePrivacy: 'public',
                isCashGame: player.isCash,
            },{ minBuyIn: -1});

            if(!room.length > 0){
                return {
                    status: "fail",
                    message: "No room found",
                    statusCode: 401,
                }
            }

            let playerRoom = null;
            let onlySubscribeRoom = false;

            for(let i = 0; i < room.length; i++){
                let roomItem = room[i];
                let players = roomItem.players.filter(playerItem => playerItem.playerId === playerId && playerItem.status !== "Left");
                let maxPlayers = roomItem.maxPlayers;
                let waitingPlayers = roomItem.waitingPlayers.filter(playerItem => playerItem.playerId === playerId && playerItem.status !== "Left");

                if( players.length + waitingPlayers.length > maxPlayers){
                    continue
                }

                playerRoom = roomItem;
                break;
            }

            if(!playerRoom){
                onlySubscribeRoom = true;
                playerRoom = room[0];
            }


            const players = playerRoom.players
            .filter((p) => p.status !== "Left")
            .map((p) => ({
                id: p.id,
                playerName: p.playerName,
                seatIndex: p.seatIndex,
                chips: p.chips,
                entryChips: p.entryChips,
                isDealer: p.seatIndex === playerRoom.dealer,
                avatar: player.id == p.id ? player.profilePic : p.avatar,
                profilePicUrl: player.id == p.id ? player.profilePicUrl : p.profilePicUrl,
            }));

          
            players.push(...playerRoom.waitingPlayers.filter((p) => p.status !== "Left").map((p) => ({
                id: p.id,
                playerName: p.playerName,
                seatIndex: p.seatIndex,
                chips: p.chips,
                entryChips: p.entryChips,
                isDealer: false,
                avatar: player.id == p.id ? player.profilePic : p.avatar,
                profilePicUrl: player.id == p.id ? player.profilePicUrl : p.profilePicUrl,
            })))

            let seatIndex = playerRoom.players.find(p => p.id === playerId && p.status !== "Left")?.seatIndex;
            console.log("seatIndex", seatIndex);
            if(!onlySubscribeRoom){

                if(seatIndex === undefined){
                    let getPlayerSeatIndex = playerRoom.players.map(playerItem => playerItem.seatIndex);
                    let seatIndexArray = Array.from({ length: playerRoom.maxPlayers }, (_, index) => index);
                    let freeSeatIndex = seatIndexArray.filter(seatIndex => !getPlayerSeatIndex.includes(seatIndex));

                    if(freeSeatIndex.length > 0){
                        let randomNumber = await Sys.Helper.Poker.getRandomIntInclusive(0, freeSeatIndex.length - 1);
                        seatIndex = freeSeatIndex[randomNumber];
                    }else{
                        seatIndex = null;
                    }
                }else {
                    onlySubscribeRoom = true;
                }
            }else{
                seatIndex = null;
            }

            return {
                status: "success",
                message: "Player joined room",
                statusCode: 200,
                result: {
                    roomInfo: {
                        roomId: playerRoom.id,
                        type: playerRoom.gameType,
                        roomName: `${playerRoom.name} #${playerRoom.tableNumber}`,
                        roomNumber: playerRoom.roomNumber,
                        status: playerRoom.status,
                        smallBlind: playerRoom.smallBlind,
                        bigBlind: playerRoom.bigBlind,
                        stake: `${playerRoom.smallBlind}/${playerRoom.bigBlind}`,
                        playerCount: playerRoom.players.length,
                        totalWaitingPlayerCount:(playerRoom.waitingList)?playerRoom.waitingList.length:0,
                        pot: playerRoom.game?.pot || 0,
                        minBuyIn : playerRoom.minBuyIn,
                        maxBuyIn : playerRoom.maxBuyIn,
                        maxPlayers: playerRoom.maxPlayers,
                        gameLimit: playerRoom.limit,
                        isPasswordProtected : false,
                        pokerGameType: playerRoom.tableType,
                        namespaceString:
                          playerRoom.tableType === "texas"
                            ? Sys.Config.Namespace.CashTexas
                            : playerRoom.tableType === "omaha"
                            ? Sys.Config.Namespace.CashOmaha
                            : Sys.Config.Namespace[`Cash${playerRoom.tableType.toUpperCase()}`],
                        isGPSRestriction: playerRoom.isGPSRestriction,
                        isIPAddressRestriction: playerRoom.isIPAddressRestriction,
                        muck: playerRoom.muck,
                        players: players,
                        cards: playerRoom.cards,
                        gameSpeed : playerRoom?.otherData?.gameSpeed || "turbo",
                        seatIndex: seatIndex,
                        playerBuyIn: playerRoom.maxBuyIn > player.chips ? player.chips : playerRoom.maxBuyIn,
                        onlySubscribeRoom: onlySubscribeRoom,
                    },
                    gameType: gameType
                }
            }

        } catch (error) {
            console.log("Error in PlayNow", error);
            return {
                status: "fail",
                message: "Error in PlayNow",
                statusCode: 500
            }
        }
    },
}