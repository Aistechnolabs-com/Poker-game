const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const clubSchema = new Schema({
	name: {
		type: 'string',
	},
	club_id:{
	type: 'string',
	//required: true
    },
	ownerId: {
		type: 'string',
	//	required: true
	},
	clubHandsDetails: {
		type: 'array',
		default: []
	},
	createdAt : { type: Date, default: Date.now() },
	updatedAt : { type: Date, default: Date.now() },
	
},{ collection: 'clubResult',versionKey: false  });

mongoose.model('clubResult', clubSchema);
