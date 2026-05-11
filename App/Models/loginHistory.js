const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const loginHistorySchema = new Schema({
	 		player: {
				type: 'string',
				default: ''
			},
			ip: {
				type: 'string',
				default: ''
			},
			date: {
				type: 'string',
				default: ''
			},
			flag: {
				type: 'string',
				default: ''
			},
			client: {
				type: 'string',
				default: ''
			},
			deviceId: {
				type: 'string',
				default: ''
			},
			appVersion: {
				type: 'string',
				default: ''
			},
			createdAt: { type: Date, default: Date.now }


},{ collection: 'loginhistory' });

mongoose.model('loginHistory', loginHistorySchema);