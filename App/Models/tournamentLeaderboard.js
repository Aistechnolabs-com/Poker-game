const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const TournamentLeaderboardSchema = new Schema({
  tournamentId: {
    type: Schema.Types.ObjectId,
    required: true,
    index: true
  },
  tournamentType: {
    type: String,
    enum: ['Regular', 'SNG'],
    required: true,
    default: 'Regular'
  },
  tournamentName: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['Running', 'Finished', 'Cancelled'],
    default: 'Running'
  },
  entries: [
    {
      id: {
        type: Schema.Types.ObjectId,
        ref: 'player',
        required: true
      },
      username: {
        type: String,
        required: true
      },
      position: {
        type: Number,
        default: 0
      },
      chips: {
        type: Number,
        default: 0
      },
      rebuys: {
        type: Number,
        default: 0
      },
      addon: {
        type: Boolean,
        default: false
      },
      isWinner: {
        type: Boolean,
        default: false
      },
      isEliminated: {
        type: Boolean,
        default: false
      },
      eliminatedAt: {
        type: Date
      },
      prize: {
        type: Number,
        default: 0
      },
      roomId: {
        type: String,
        default: ''
      }
    }
  ]
}, { timestamps: true, collection: 'tournamentLeaderboard', versionKey: false });

// Index for faster lookups
TournamentLeaderboardSchema.index({ 'entries.id': 1, tournamentId: 1 });
TournamentLeaderboardSchema.index({ tournamentId: 1, 'entries.position': 1 });

// Static method to handle the reference population
TournamentLeaderboardSchema.statics.populateTournament = function() {
  return this.populate({
    path: 'tournamentId',
    refPath: function(doc) {
      return doc.tournamentType === 'Regular' ? 'regularTournaments' : 'sngTournaments';
    }
  });
};

// Method to update positions based on tournament status
TournamentLeaderboardSchema.statics.updatePositions = async function(tournamentId) {
  // Find the leaderboard
  const leaderboard = await this.findOne({ tournamentId });
  if (!leaderboard) return null;

  // Clone and sort entries based on status
  let entries = [...leaderboard.entries];

  if (leaderboard.status === 'Running') {
    // For running tournaments, first group players
    entries.sort((a, b) => {
      // First handle eliminated players
      if (a.isEliminated && b.isEliminated) {
        // Both eliminated - sort by elimination time (later = better position)
        return b.eliminatedAt - a.eliminatedAt;
      }
      if (a.isEliminated && !b.isEliminated) {
        // A is eliminated, B is not - B comes first
        return 1;
      }
      if (!a.isEliminated && b.isEliminated) {
        // B is eliminated, A is not - A comes first
        return -1;
      }
      
      // Then handle active players with zero chips
      if (a.chips === 0 && b.chips === 0) {
        // If both have zero chips but neither is eliminated yet
        // (rare case, but could happen between hands)
        return 0;
      }
      if (a.chips === 0 && b.chips > 0) {
        return 1;
      }
      if (a.chips > 0 && b.chips === 0) {
        return -1;
      }
      
      // Finally sort by chips for active players
      return b.chips - a.chips;
    });
  } else {
    // For finished tournaments
    // First sort winners by their winner status (isWinner true first)
    // Then sort eliminated players by their elimination time
    entries.sort((a, b) => {
      // Winners come first
      if (a.isWinner && !b.isWinner) return -1;
      if (!a.isWinner && b.isWinner) return 1;
      
      // If both are winners, use existing position
      if (a.isWinner && b.isWinner) {
        return a.position - b.position;
      }
      
      // If both are eliminated, use elimination time
      if (a.eliminatedAt && b.eliminatedAt) {
        // Later elimination comes first (better position)
        return b.eliminatedAt - a.eliminatedAt;
      }
      
      // Fallback to chips count
      return b.chips - a.chips;
    });
  }

  // Update positions
  entries.forEach((entry, index) => {
    entry.position = index + 1;
  });

  // Save the updated positions back to the original entries
  leaderboard.entries = entries;
  return await leaderboard.save();
};

// Pre-save middleware to automatically update positions
TournamentLeaderboardSchema.pre('save', function(next) {
  // Skip if this is a new document or if entries haven't changed
  if (this.isNew || !this.isModified('entries')) {
    return next();
  }

  // Sort entries based on status
  if (this.status === 'Running') {
    // For running tournaments, first group players
    this.entries.sort((a, b) => {
      // First handle eliminated players
      if (a.isEliminated && b.isEliminated) {
        // Both eliminated - sort by elimination time (later = better position)
        return b.eliminatedAt - a.eliminatedAt;
      }
      if (a.isEliminated && !b.isEliminated) {
        // A is eliminated, B is not - B comes first
        return 1;
      }
      if (!a.isEliminated && b.isEliminated) {
        // B is eliminated, A is not - A comes first
        return -1;
      }
      
      // Then handle active players with zero chips
      if (a.chips === 0 && b.chips === 0) {
        // If both have zero chips but neither is eliminated yet
        // (rare case, but could happen between hands)
        return 0;
      }
      if (a.chips === 0 && b.chips > 0) {
        return 1;
      }
      if (a.chips > 0 && b.chips === 0) {
        return -1;
      }
      
      // Finally sort by chips for active players
      return b.chips - a.chips;
    });
  } else {
    // For finished tournaments, maintain winners order
    this.entries.sort((a, b) => {
      if (a.isWinner && !b.isWinner) return -1;
      if (!a.isWinner && b.isWinner) return 1;
      if (a.isWinner && b.isWinner) return a.position - b.position;
      if (a.eliminatedAt && b.eliminatedAt) return b.eliminatedAt - a.eliminatedAt;
      return b.chips - a.chips;
    });
  }

  // Update positions
  this.entries.forEach((entry, index) => {
    entry.position = index + 1;
  });

  next();
});

// Export model
module.exports = mongoose.model('tournamentLeaderboard', TournamentLeaderboardSchema); 