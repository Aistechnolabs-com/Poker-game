const Sys = require('../../../Boot/Sys');
const PlayerRoomServices = require('../Services/PlayerRoomServices');

module.exports = {
    /**
     * Get roulette game list
     * @param {Object} socket - The socket object
     * @param {Object} data - The data object containing game type
     * @returns {Object} - The response object
     */
    getRouletteGameList: async function (socket, data) {
        try {
            let { gameType } = data;

            if (!gameType) {
                return {
                    status: 'fail',
                    result: [],
                    message: 'Game type is required',
                    statusCode: 400
                };
            }

            let query = {
                isDeleted: false
            };

            if (gameType !== 'all') {
                query.gameType = gameType;
            }

            const games = await PlayerRoomServices.getGamesDetails(query);

            return {
                status: 'success',
                result: games,
                message: 'Game list retrieved successfully'
            };
        } catch (error) {
            console.error('Error in getRouletteGameList:', error);
            return {
                status: 'fail',
                result: [],
                message: 'Failed to get game list',
                statusCode: 500
            };
        }
    },
}; 
