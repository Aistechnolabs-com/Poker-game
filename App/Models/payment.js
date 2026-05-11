const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const paymentSchema = new Schema({
	playerId: { type: 'string', required: true },
	m_payment_id: { type: 'string', required: true },
	pf_payment_id: { type: 'string', default: '' },
	payment_status: { type: 'string', default: 'Pending' },
	item_name: { type: 'string', default: '' },
	amount_gross: { type: 'number', default: 0 },
	amount_fee: { type: 'number', default: 0 },
	amount_net: { type: 'number', default: 0 },
	custom_str1: { type: 'number', default: 0 },
	name_first: { type: 'string', default: '' },
	email_address: { type: 'string', default: '' },

	createdAt: { type: Date, default: Date.now },
	updatedAt: { type: Date, default: Date.now }
}, { collection: 'payment', versionKey: false });

mongoose.model('payment', paymentSchema);
