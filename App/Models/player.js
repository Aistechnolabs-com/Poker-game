const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const PlayerSchema = new Schema({
	uniqId: {
		type: 'string',
		required: true
	},
	device_id: {
		type: 'string',
		required: true
	},
	appid: {
		type: 'string',
		default: ''
	},
	latitude: {
		type: 'number',
		default: 0.0
	},
	longitude: {
		type: 'number',
		default: 0.0
	},
	username: {
		type: 'string',
		required: true,
		unique: true,
		default: ''
	},
	firstname: {
		type: 'string',
		default: ''
		// required: true
	},
	lastname: {
		type: 'string',
		default: ''
		// required: true
	},
	profilePic: {
		type: 'number',
		// default: 1
		default: 12
	},
	profilePicUrl: {
		type: 'string',
		default: ''
	},
	affiliatePercent: {
		type: 'number',
		default: 0
	},
	isFb: {
		type: 'boolean',
		default: false
		//required: true
	},
	profilePicId: {
		type: 'number',
		default: 0
		// required: true
	},
	fbProfileUrl: {
		type: 'string',
		default: ''
		// required: true
	},
	email: {
		type: 'string',
		default: ''
	},
	password: {
		type: 'string',
		default: ''
	},
	mobile: {
		type: 'number',
		default: ''
		// required: true
	},
	gender: {
		type: 'string',
		default: 'Female'
		// required: true
	},
	chips: {
		type: 'number',
		required: true
	},
	holdChips: {
		type: 'number',
		default: 0
	},
	activationCode: {
		type: 'string',
		default: ''
	},
	status: {
		type: 'string',
		default: 'active'
	},
	sessionId: {
		type: 'string',
		default: ''
	},
	casinoId: {
		type: 'string',
		default: ''
	},
	socketId: {
		type: 'string',
		default: ''
	},
	rating: {
		type: 'number',
		default: 0
	},
	isBot: {
		type: 'boolean',
		default: false
	},
	isCash: {
		type: 'boolean',
		default: true
	},
	agentRole: {
		type: 'string',
	},
	agentId: {
		type: 'string',
	},
	agentName: {
		type: 'string',
		default: ''
	},
	isLatest: {
		type: 'string',
		default: '0',
	},
	statistics: {
		type: 'object',
		default: {
			cashgame: {
				noOfPlayedGames: 0,
				totalWonGame: 0,
				totalLoseGame: 0
			},
			sng: {
				noOfPlayedGames: 0,
				totalWonGame: 0,
				totalLoseGame: 0
			},
			tournament: {
				noOfPlayedGames: 0,
				totalWonGame: 0,
				totalLoseGame: 0
			}
		}
	},
	fcmId: {
		type: 'string',
	},
	platform_os: {
		type: 'string',
		default: 'other'
	},
	accountNumber: {
		type: 'string',
		default: ''
	},
	HTMLToken: {
		type: String,
		default: null
	},
	loginToken: {
		type: 'string',
		default: null
	}, // For checking the player is loggedin or not and also for preventing old login
	identifiertoken: {
		type: 'string',
		default: ''
	}, // For identifying player from token in logging in via web to webgl
	isSuperPlayer: {
		type: Boolean,
		default: false
	},
	muck: {
		type: Boolean,
		default: false
	},
	deleted: {
		type: Boolean,
		default: false
	},
	isEnableTheme: {
		type: Boolean,
		default: true
	},
	themeTable: {
		type: String,
		default: "0"
	},
	themeBg: {
		type: String,
		default: "0"
	},
	themeHomeLobbyBg: {
		type: String,
		default: "0"
	},
	cardBg: {
		type: String,
		default: "0"
	},
	cardDeck: {
		type: String,
		default: "0"
	},
	tableBorder: {
		type: String,
		default: "0"
	},
	botData: {
		type: Schema.Types.Mixed
	},
	isOnline: {
		type: 'boolean',
		default: false
	},
	isAuto: {
		type: 'boolean',
		default: false
	},
	otp: {
		type: 'number'
	},
	isGuestPlayer: {
		type: 'boolean',
		default: false
	},
	isCasinoPlayer: {
		type: 'boolean',
		default: false
	},
	brandId: {
		type: 'string',
		default: ''
	},
	rememberMe: {
		type: 'boolean',
		default: false
	},
	mode: {
		type: 'string',
		enum: ['2D', '3D'],
		default: '2D'
	},
	characterData: {
		type: Schema.Types.Mixed,
		default: {
			// gender: 'female',
			gender: 'male',
			name: 'M-01',
			hairstyle: '',
			upperCloth: '',
			lowerCloth: '',
		}
	},
	updatedAt: { type: Date, default: Date.now },
	createdAt: { type: Date, default: Date.now }
}, { collection: 'player', versionKey: false });


mongoose.model('player', PlayerSchema);