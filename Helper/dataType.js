const mongoose = require('mongoose');
module.exports = {
    stringToMongoId: function (value) {
        return new mongoose.Types.ObjectId(value);
    },
}