const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const gameRulesSchema = new Schema({
	content: {
		type: 'string'
	},	
	createdAt : { type: Date, default: Date.now() },
	updatedAt : { type: Date, default: Date.now() },	
},{ collection: 'gameRules', versionKey: false });

mongoose.model('gameRules', gameRulesSchema);
