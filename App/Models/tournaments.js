const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const TournamentSchema = new Schema(
  {
    name: {
      type: "string",
      required: true,
    },
    stacks: {
      type: Schema.Types.ObjectId,
      ref: "stacks",
    },
    buy_in: {
      type: "number",
      required: true,
    },
    re_buy: {
      type: "number",
      required: true,
    },
    stacks_chips: {
      type: "number",
      required: true,
    },
    entry_fee: {
      type: "number",
      required: true,
    },
    fee: {
      type: "string",
      required: true,
    },
    rebuy_level: {
      type: "number",
      default: 0,
    },
    rebuy_limit: {
      type: "number",
      default: 0,
    },
    reBuyInPlayers: {
      type: "array",
      defaultsTo: [],
    },
    addOnPlayers: {
      type: "array",
      defaultsTo: [],
    },
    breakFrequency: {
      type: "number",
      default: 0,
    },
    breakPeriod: {
      type: "number",
      default: 0,
    },
    gameType: {
      type: "string",
      default: "texas",
    },
    limit: {
      type: "string",
    },
    game_speed: {
      type: "string",
      required: true,
    },
    min_players: {
      type: "number",
      required: true,
    },
    max_players: {
      type: "number",
      required: true,
    },
    register_from_date_time: {
      type: Date,
      timezone: "Europe/Lisbon",
      required: true,
    },
    tournament_date_time: {
      type: Date,
      timezone: "Europe/Lisbon",
      required: true,
    },
    description: {
      type: "string",
      required: true,
    },
    blind_levels_rise_time: {
      type: "number",
      required: true,
    },
    smallBlind: { type: "number", required: true },
    bigBlind: { type: "number", required: true },
    status: {
      type: "string",
      required: true,
    },
    players: {
      type: "array",
      defaultsTo: [],
    },
    rooms: {
      type: "array",
      defaultsTo: [],
    },
    tournamentLosers: {
      type: "array",
      defaultsTo: [],
    },
    tournamentWinners: {
      type: "array",
      defaultsTo: [],
    },
    playersSestionIds: {
      type: "array",
      defaultsTo: [],
    },
    tournamentTotalChips: {
      type: "number",
      default: "0",
    },
    notification: {
      type: "string",
    },
    isDelete: {
      type: "boolean",
      default: false,
    },
    tournamentNumber: {
      type: "string",
    },
    late_register: {
      type: "number",
      default: 1,
    },
    lateRegisteredPlayers: {
      type: "array",
      defaultsTo: [],
    },
    blindLevels: {
      type: Schema.Types.ObjectId,
      ref: "blindLevels",
    },
    knockout_bounty: {
      type: Number,
      default: 0,
    },
    addon_buy_in: {
      type: Number,
      default: 0,
    },
    addon_stacks_chips: {
      type: Number,
      default: 0,
    },
    addon_time: {
      type: Number,
      default: 0,
    },
    banPlayers: {
      type: Array,
      default: [],
    },
    isCashGame: {
      type: "boolean",
      default: true,
    }, // true / false
    isFreeRoll: {
      type: "boolean",
      default: false,
    },
    allowRegister: {
      type: "boolean",
      default: true,
    },
    pricePoolType: {
      type: "string",
      required: true,
      enum: ["custom", "percentage"],
      default: "custom",
    },
    table_size: {
      type: Number,
      default: 8,
    },
  },
  { timestamps: true, collection: "regularTournaments", versionKey: false }
);
mongoose.model("regularTournaments", TournamentSchema);
