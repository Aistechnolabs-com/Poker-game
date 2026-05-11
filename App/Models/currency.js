const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const CurrencySchema = new Schema(
  {
    currency_name: {
      type: String,
    },
    currency_image: {
      type: String,
      defaultValue: 'btc.svg',
    },
  },
  { collection: 'currency' }
);
mongoose.model('currency', CurrencySchema);
