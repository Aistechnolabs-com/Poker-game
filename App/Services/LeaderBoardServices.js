const mongoose = require('mongoose');
const TournamentLeaderboard = require('../Models/tournamentLeaderboard.js');

module.exports = {
  /**
   * Creates a leaderboard for a tournament with initial player data
   * 
   * @param {Object} tournament - The tournament object with tournament information
   * @param {Array} players - Array of player objects
   * @return {Object} The created leaderboard
   */
  createTournamentLeaderboard: async function(tournament, players) {
    try {
      // Create entries for all players - using player data already loaded
      const leaderboardEntries = [];
      
      // Create a player lookup map for faster access
      const playerMap = {};
      for (let i = 0; i < players.length; i++) {
        playerMap[players[i].id] = players[i];
      }
      
      // Create leaderboard entries
      for (let i = 0; i < tournament.players.length; i++) {
        const playerId = tournament.players[i];
        const player = playerMap[playerId];
        
        if (player) {
          leaderboardEntries.push({
            id: player.id,
            username: player.username,
            position: 0, // Will be calculated on save by the middleware
            chips: tournament.stacks_chips, // Initial chips from tournament config
            rebuys: 0,
            addon: false,
            isWinner: false,
            isEliminated: false
          });
        }
      }
      
      // Create and save the leaderboard
      const newLeaderboard = new TournamentLeaderboard({
        tournamentId: tournament.id,
        tournamentType: 'Regular',
        tournamentName: tournament.name,
        status: 'Running',
        entries: leaderboardEntries
      });
      
      await newLeaderboard.save();
      console.log("Tournament leaderboard created successfully");
      return newLeaderboard;
    } catch (leaderboardError) {
      console.error("Error creating tournament leaderboard:", leaderboardError);
      throw leaderboardError;
    }
  },

  /**
   * Updates a tournament leaderboard with the latest player positions
   * 
   * @param {String} tournamentId - The tournament ID
   * @return {Object} The updated leaderboard
   */
  updatePositions: async function(tournamentId) {
    try {
      const result = await TournamentLeaderboard.updatePositions(tournamentId);
      return result;
    } catch (error) {
      console.error("Error updating tournament leaderboard positions:", error);
      throw error;
    }
  },

  /**
   * Gets a tournament leaderboard by tournament ID
   * 
   * @param {String} tournamentId - The tournament ID
   * @return {Object} The tournament leaderboard
   */
  getByTournamentId: async function(tournamentId) {
    try {
      return await TournamentLeaderboard.findOne({ tournamentId }).exec();
    } catch (error) {
      console.error("Error getting tournament leaderboard:", error);
      throw error;
    }
  },

  /**
   * Updates a tournament leaderboard with the latest player positions
   * 
   * @param {String} tournamentId - The tournament ID
   * @param {Object} updateData - The update data
   * @return {Object} The updated leaderboard
   */
  updateLeaderboard: async function(query, updateData) {
    try {
      const result = await TournamentLeaderboard.updateOne(
        query,
        updateData
      );
      return result;
    } catch (error) {
      console.error("Error updating tournament leaderboard:", error);
      throw error;
    }
  },

  /**
   * Counts tournament leaderboards based on a query
   * 
   * @param {Object} query - The query object to filter leaderboards
   * @return {Number} The count of matching leaderboards
   */
  countLeaderboards: async function(query) {
    try {
      const count = await TournamentLeaderboard.countDocuments(query).exec();
      return count;
    } catch (error) {
      console.error("Error counting tournament leaderboards:", error);
      throw error;
    }
  },

  /**
   * Adds late registered players to the tournament leaderboard
   * 
   * @param {String} tournamentId - The tournament ID
   * @param {Array} players - Array of player objects that late registered
   * @param {Number} stackChips - Initial chips for late registered players
   * @return {Object} The updated leaderboard
   */
  addLateRegisteredPlayers: async function(tournamentId, players, stackChips) {
    try {
      console.log(`Adding ${players.length} late registered players to leaderboard for tournament ${tournamentId}`);
      
      // Find the existing leaderboard
      const leaderboard = await TournamentLeaderboard.findOne({ tournamentId }).exec();
      
      if (!leaderboard) {
        throw new Error(`Tournament leaderboard not found for tournament ${tournamentId}`);
      }
      
      // Create new entries for late registered players
      const newEntries = [];
      
      for (let i = 0; i < players.length; i++) {
        const player = players[i];
        
        // Check if player is already in the leaderboard
        const existingEntry = leaderboard.entries.find(entry => 
          entry.id.toString() === player.id.toString()
        );
        
        if (!existingEntry) {
          newEntries.push({
            id: player.id,
            username: player.username,
            position: 0, // Will be calculated on save by the middleware
            chips: stackChips, // Initial chips from tournament config
            rebuys: 0,
            addon: false,
            isWinner: false,
            isEliminated: false
          });
        }
      }
      
      if (newEntries.length > 0) {
        // Add new entries to the leaderboard
        leaderboard.entries.push(...newEntries);
        
        // Save the updated leaderboard
        await leaderboard.save();
        console.log(`Added ${newEntries.length} players to tournament leaderboard`);
      } else {
        console.log("No new players to add to tournament leaderboard");
      }
      
      return leaderboard;
    } catch (error) {
      console.error("Error adding late registered players to leaderboard:", error);
      throw error;
    }
  }
}; 