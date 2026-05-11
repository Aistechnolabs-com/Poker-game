const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const ChatSchema = new Schema({
  playerName: {
    type: String,
    required: true
  },

  playerId: {
    type: Schema.Types.ObjectId,
  },

  toId:{
    type: Schema.Types.ObjectId,
  },

  roomId: {
    type: Schema.Types.ObjectId,
    required: true
  },

  details: {
    type: Schema.Types.Mixed
  },
  
}, { collection: 'chat' });


module.exports = mongoose.model('chat', ChatSchema);