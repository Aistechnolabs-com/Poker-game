const { Schema, model } = require('mongoose');
const depositReceiptSchema = new Schema({
	playerId: {
		type: Schema.Types.ObjectId,
		ref: 'player'
	},
	depositAmount: {
		type: String,
		default: ' '
	},
	receipt: {
		type: String,
		default: ' '
	},
	status: {
		type: String,
		default: 'Pending'
	},
	seen: {
		type: Boolean,
		default: false
	},
	actionBy: {
		type: Schema.Types.ObjectId,
		ref: 'user'
	},
	action: {
		type: Boolean,
		default: false
	}
}, { timestamps: true, collection: 'depositReceipt', versionKey: false } );

/* depositReceiptSchema.post("find", async function(doc, next){
	try {
		console.log("In depositReceiptSchema post hook");
		for (let i = (doc.length - 1); i >= 0; i--) {
			if(doc[i].playerId == null){
				doc.splice(i, 1);
			}
		}
		next();
	} catch (error) {
		console.log("Catched error in depositReceiptSchema.post(find) hook :", error);
	}
}); */

model('depositReceipt', depositReceiptSchema);
