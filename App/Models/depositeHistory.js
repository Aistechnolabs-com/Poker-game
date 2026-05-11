const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const TokenSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "player",
    },
    hash: {
      type: "string",
      default: "",
    },
    confirmOrderHash: {
      type: "string",
      default: "",
    },
    private_hash: {
      type: "string",
      default: "",
    },
    txid: {
      type: "string",
      default: "",
    },
    currencyName: {
      type: "string",
      default: "",
    },
    paymentLink: {
      type: "string",
      default: "",
    },
    invoice_id: {
      type: "string",
      default: "",
    },
    order_id: {
      type: "string",
      default: "",
    },
    shop_id: {
      type: "string",
      default: "",
    },
    fee: {
      type: Number,
      default: 0,
    },
    amount: {
      type: "number",
      default: "",
    },
	amount_pay: {
		type: "number",
		default: 0,
	},
    coin_type: {
      type: "string",
      default: "",
    },    
    tag: {
      type: "string",
      default: "",
    },
    tag_name: {
      type: "string",
      default: "",
    },
    is_tag: {
      type: Boolean,
      default: false,
    },
    depositAmount: {
      type: "number",
      default: "",
    },
    coin_price_usd: {
      type: "string",
      default: "",
    },
    address_from: {
      type: "string",
      default: "",
    },
    confirmations: {
      type: Number,
      default: 0,
    },
    required_confirmations: {
      type: Number,
      default: 0,
    },
    address: {
      type: "string",
      default: "",
    },
    pay_type: {
      type: "string",
      default: "",
    },
    withdrawId: {
      type: "string",
      default: "",
    },
    status: {
      type: "string",
      default: "pending",
    },
    isAdmin: { type: "boolean", default: false },
    date_update: {
      type: "string",
      default: new Date(),
    },
    explorer_address_link: {
      type: "string",
      default: "",
    },
    explorer_transaction_link: {
      type: "string",
      default: "",
    },
	shop_commission_percent:{
		type: "string",
		default: "0",
	},
	shop_commission_amount:{
		type: "string",
		default: "0",
	},
	paid_commission:{
		type: "string",
		default: "",
	},
  transaction_key:{
		type: "string",
		default: "",
	}
  },
  { timestamps: true, collection: "depositeHistory" }
);
mongoose.model("depositeHistory", TokenSchema);
