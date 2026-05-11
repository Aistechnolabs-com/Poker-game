const Sys = require('../../../Boot/Sys');

module.exports = function (socket) {
    try {

        socket.on("JoinRouletteRoom", async function (data, response) {
            console.log("Join Roulette Room Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.JoinRouletteRoom(socket, data));
        });

        socket.on("LeaveRouletteRoom", async function (data, response) {
            console.log("Leave Roulette Room Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.LeaveRouletteRoom(socket, data));
        });

        socket.on("SubscribeRouletteRoom", async function (data, response) {
            console.log("Roulette SubscribeRouletteRoom Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.SubscribeRouletteRoom(socket, data));
        });

        socket.on("PlaceBet", async function (data, response) {
            console.log("PlaceBet Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.PlaceBet(socket, data));
        });

        socket.on("StandUpGame", async function (data, response) {
            console.log("Stand Up Game Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.StandUpGame(socket, data));
        });

        socket.on("SpinWheel", async function (data, response) {
            console.log("SpinWheel Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.SpinWheel(socket, data));
        });

        socket.on("UndoBet", async function (data, response) {
            console.log("CancelBet Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.UndoBet(socket, data));
        });

        socket.on("PreviousPlaceBet", async function (data, response) {
            console.log("PreviousPlaceBet Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.PreviousPlaceBet(socket, data));
        });

        socket.on("Rebuy", async function (data, response) {
            console.log("Rebuy Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.Rebuy(socket, data));
        });

        socket.on("RepeatBet", async function (data, response) {
            console.log("RepeatBet Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.RepeatBet(socket, data));
        });

        // Create Private Game
        socket.on("CreatePrivateGame", async function (data, response) {
            console.log("CreatePrivateGame Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.CreatePrivateGame(socket, data));
        });

        socket.on("VerifyPasscode", async function (data, response) {
            console.log("VerifyPasscode Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.VerifyPasscode(socket, data));
        });

        // Reconnect
        socket.on("RouletteReconnectGame", async function (data, response) {
            console.log("Reconnect Called:", data);
            response(await Sys.Game.Roulette.Controllers.RoomController.ReconnectGame(socket, data));
        });

        // Connection management
        socket.on("disconnect", async function () {
            console.log("Roulette Player disconnected:", socket.id);
            try {
                await Sys.Game.Roulette.Controllers.RoomController.PlayerLeft(socket);
            } catch (error) {
                console.error("Error handling roulette disconnect:", error);
            }
        });

        // Error handling
        socket.on("error", function (error) {
            console.error("Roulette Socket Error:", error);
        });

    } catch (error) {
        console.error("Error in Roulette Comman Socket:", error);
    }
}; 