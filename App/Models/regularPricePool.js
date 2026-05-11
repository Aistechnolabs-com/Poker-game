const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const regularPricePoolSchema = new Schema({
	
	minPlayers: {
		type: 'number',
		drequired: true
	},
	maxPlayers: {
		type: 'number',
		required: true
	},
	place_1: {
		type: 'number',
		dafault: '0'
	},
	place_2: {
		type: 'number',
		dafault: '0'
	},
	place_3: {
		type: 'number',
		dafault: '0'
	},
	place_4: {
		type: 'number',
		dafault: '0'
	},
	place_5: {
		type: 'number',
		dafault: '0'
	},
	place_6: {
		type: 'number',
		dafault: '0'
	},
	place_7: {
		type: 'number',
		dafault: '0'
	},
	place_8: {
		type: 'number',
		dafault: '0'
	},
	place_9: {
		type: 'number',
		dafault: '0'
	},
	place_10: {
		type: 'number',
		dafault: '0'
	},
	place_11: {
		type: 'number',
		dafault: '0'
	},
	place_12: {
		type: 'number',
		dafault: '0'
	},
	place_13: {
		type: 'number',
		dafault: '0'
	},
	place_14: {
		type: 'number',
		dafault: '0'
	},
	place_15: {
		type: 'number',
		dafault: '0'
	},
	place_16: {
		type: 'number',
		dafault: '0'
	},
	place_17: {
		type: 'number',
		dafault: '0'
	},
	place_18: {
		type: 'number',
		dafault: '0'
	},
	place_19: {
		type: 'number',
		dafault: '0'
	},
	place_20: {
		type: 'number',
		dafault: '0'
	},
	// place_11_20: {
	// 	type: 'number',
	// 	dafault: '0'
	// },
	place_21_30: {
		type: 'number',
		dafault: '0'
	},
	place_31_40: {
		type: 'number',
		dafault: '0'
	},
	place_41_50: {
		type: 'number',
		dafault: '0'
	},
	place_51_60: {
		type: 'number',
		dafault: '0'
	},
	place_61_70: {
		type: 'number',
		dafault: '0'
	},
	place_71_80: {
		type: 'number',
		dafault: '0'
	},
	place_81_90: {
		type: 'number',
		dafault: '0'
	},
	place_91_100: {
		type: 'number',
		dafault: '0'
	},
	place_101_200: {
		type: 'number',
		dafault: '0'
	},
	place_201_300: {
		type: 'number',
		dafault: '0'
	},
	pricePoolType:{
		type: 'string',
		required: true,
		enum:["custom","percentage"],
		default:"custom"
	},
	isFreeRoll: { type: 'boolean', default: 'false'},
	createdAt : { type: Date, default: Date.now() },
	updatedAt : { type: Date, default: Date.now() },
	
},{ collection: 'regularPricePool',versionKey: false  });
mongoose.model('regularPricePool', regularPricePoolSchema);
