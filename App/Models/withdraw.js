const { Schema, model } = require('mongoose');
const withdrawSchema = new Schema({
	playerId: {
		type: Schema.Types.ObjectId,
		ref: 'player'
	},
	withdrawAmount: {
		type: String,
		default: ' '
	},
	status: {
		type: String,
		default: 'Pending'
	},
	system_name: {
		type: String,
	},
	address: {
		type: String,
	},
	currency: {
		type: String,
	},
	seen: {
		type: Boolean,
		default: false
	},
	action: {
		type: Boolean,
		default: false

	},
}, { timestamps: true, collection: 'withdraw', versionKey: false });

/* withdrawSchema.post("find", async function(doc, next){
	try {
		console.log("In WithdrawSchema post hook");
		for (let i = (doc.length - 1); i >= 0; i--) {
			if(doc[i].playerId == null){
				doc.splice(i, 1);
			}
		}
		next();
	} catch (error) {
		console.log("Catched error in withdrawSchema.post(find) hook :", error);
	}
}); */

model('withdraw', withdrawSchema);
