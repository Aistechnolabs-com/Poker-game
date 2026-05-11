'use strict';
const dotenv = require('dotenv');
const env = process.env.NODE_ENV || 'production';
dotenv.config({ path: `.env.${env}` });
const express = require('express');
const fs = require('fs');
const path = require("path");
const join = path.join;
const mongoose = require('mongoose');
const nunjucks = require('nunjucks');
const session = require('express-session');
const FileStore = require('session-file-store')(session);
const fileUpload = require('express-fileupload');
const flash = require('connect-flash');
const pokerSolver = require('pokersolver').Hand;
const CronJob = require('cron').CronJob;
const moment = require('moment');
const AesEncryptions = require('../Helper/AesEncryption');
const cors = require('cors');

const winston = require('winston'); // Logger
require('winston-daily-rotate-file'); // Sys Logger  Daily

const Sys = new require('../Boot/Sys');

const fileStoreOptions = {};
Sys.App = express();


let origins = process.env.ACCESS_CONTROL_ALLOW_ORIGIN;

if(origins && origins != '*'){
	origins = origins.split(',');
}

if (Array.isArray(origins) && origins.length > 0) {
	
	Sys.App.use(cors(
		{
			origin : origins,
			credentials: true
		}
	));
} else {
	Sys.App.use(cors(
		{
			origin : '*',
		}
	));
}

// Session
Sys.App.use(session({
	store: new FileStore(fileStoreOptions),
	secret: 'pokergamesessiondev@16aug2024',
	resave: false,
	saveUninitialized: false
}));

// CORS Headers Allow
Sys.App.use(function (req, res, next) {
	if (Array.isArray(origins) && origins.includes(req.headers.origin)) {
		res.header("Access-Control-Allow-Origin",req.headers.origin);
	} else if(origins && origins == '*'){
		res.header("Access-Control-Allow-Origin",req.headers.origin);
	}
	res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
	res.header('Access-Control-Allow-Credentials', true);
	res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
	next();
});

// Body Parser

Sys.App.use(fileUpload());

// for parsing application/json
Sys.App.use(express.json({ limit: '50mb' }));

// for parsing application/xwww-
Sys.App.use(express.urlencoded({ limit: '50mb', extended : true }));
// Sys.App.use(bodyParser.urlencoded({ extended: true }));

// Flash  for Error & Message
Sys.App.use(flash());

// Set Views
nunjucks.configure('./App/Views', {
	autoescape: true,
	express: Sys.App,
	watch: true
});
Sys.App.set('view engine', 'html');

Sys.App.use(express.static('./public'));
Sys.App.use('/node_modules', express.static('./node_modules'));


if(process.env.NODE_ENV == 'production'){
	// var https_options = {
	// 	key: fs.readFileSync("public/SSL/aistechnolabsinfo_private.key"),
	// 	cert: fs.readFileSync("public/SSL/aistechnolabsinfo_ssl.pem"),
	// };
	// Sys.Server = require('https').Server(https_options, Sys.App);
	Sys.Server = require('http').Server(Sys.App);

}else if(process.env.NODE_ENV == 'stagingpro'){
	Sys.Server = require('http').Server(Sys.App);
}else if(process.env.NODE_ENV=="local"){
	Sys.Server = require('http').Server(Sys.App);
}else{
	/*
	 IF You want to use SSL Certificate Please use this.
	 HTTPS and SSL Certificates
	 const https_options = {
		key: path of key,
		cert: path of cert
	}
	*/
	Sys.Server = require('http').Server(Sys.App);
}


Sys.Poker = pokerSolver; // Poker Winning Logic

// middleware to use session data in all routes
Sys.App.use(function (req, res, next) {
	res.locals.session = req.session;
	next();
});

Sys.Config = new Array();
fs.readdirSync(join(__dirname, '../Config'))
	.filter(file => ~file.search(/^[^\.].*\.js$/))
	.forEach(function (file) {
		Sys.Config[file.split('.')[0]] = require(join(join(__dirname, '../Config'), file))
	});

Sys.Helper = new Array();
fs.readdirSync(join(__dirname, '../Helper'))
	.filter(file => ~file.search(/^[^\.].*\.js$/))
	.forEach(function (file) {
		Sys.Helper[file.split('.')[0]] = require(join(join(__dirname, '../Helper'), file))
	});

console.log("Helper.", Sys.Helper.Poker.numFormater(1000330000));


if (process.env.NODE_ENV !== 'production') {
	Sys.Log.add(new winston.transports.Console({
		level: 'debug',
		timestamp: true,
		format: winston.format.combine(
			winston.format.colorize(),
			winston.format.simple(),
			winston.format.timestamp(),
			winston.format.printf((info) => {
				const {
					timestamp, level, message, ...args
				} = info;
				const ts = timestamp.slice(0, 19).replace('T', ' ');
				return `${ts} [${level}]: ${message} ${Object.keys(args).length ? JSON.stringify(args, null, 2) : ''}`;
			})
		),
	}));
}

Sys.Log.info('Initializing Server...');

fs.readdirSync(path.join(__dirname, '../', './App'))
	.filter(function (file) {
		return (file.indexOf(".") !== 0) && (file.indexOf(".") === -1);
	})
	.forEach(function (dir) {
		if (dir != 'Views' && dir != 'Routes') { // Ignore Load Views & Routes in Sys Object
			Sys.App[dir] = {};
			Sys.Log.info('Loading... App ' + dir);
			fs
				.readdirSync(path.join(__dirname, '../', './App', dir))
				.filter(function (file) {
					return (file.indexOf(".") !== 0);
				})
				.forEach(function (file) {
					Sys.App[dir][file.split('.')[0]] = require(path.join(__dirname, '../', './App', dir, file));
				});
		}
	});

Sys.Log.info('Loading... Game Server.');
Sys.Game = {};

let insidePath = null;
fs.readdirSync(path.join(__dirname, '../', './Game'))
	.filter(function (file) {
		return (file.indexOf(".") !== 0) && (file.indexOf(".") === -1);
	}).forEach(function (dir) {
		Sys.Game[dir] = {};
		// Sys.Log.info('Loading... Game ' + dir);
		fs.readdirSync(path.join(__dirname, '../', './Game', dir)).filter(function (file) {
			return (file.indexOf(".") !== 0);
		}).forEach(function (subDir) {
			// Sys.Log.info('Loading... Game Sub Directory :' + subDir);
			insidePath = dir + '/' + subDir;
			if (fs.existsSync(path.join(__dirname, '../', './Game', insidePath))) {
				if (fs.lstatSync(path.join(__dirname, '../', './Game', insidePath)).isFile()) {
					// Sys.Log.info('Loading... File :' + subDir);
					Sys.Game[dir][subDir.split('.')[0]] = require(path.join(__dirname, '../', './Game', dir, subDir)); // Add File in Sub Folder Object
				} else {
					Sys.Game[dir][subDir] = {};
					// Sys.Log.info('Loading... Game Sub Directory Folder:' + insidePath);

					fs.readdirSync(path.join(__dirname, '../', './Game', insidePath)).filter(function (file) {
						return (file.indexOf(".") !== 0);
					}).forEach(function (subInnerDir) {
						insidePath = dir + '/' + subDir + '/' + subInnerDir;
						// Sys.Log.info('Loading... Game Sub  Inner Directory :'+subInnerDir);
						if (fs.lstatSync(path.join(__dirname, '../', './Game', insidePath)).isFile()) {
							// Sys.Log.info('Loading... Sub  File :' + subInnerDir);
							Sys.Game[dir][subDir][subInnerDir.split('.')[0]] = require(path.join(__dirname, '../', './Game', dir + '/' + subDir, subInnerDir)); // Add File in Sub Folder Object
						} else {
							Sys.Game[dir][subDir][subInnerDir] = {};
							// Sys.Log.info('Loading... Game Sub Inner Directory Folder:' + insidePath);
							fs.readdirSync(path.join(__dirname, '../', './Game', insidePath)).filter(function (file) {
								return (file.indexOf(".") !== 0);
							}).forEach(function (subInnerLastDir) {
								insidePath = dir + '/' + subDir + '/' + subInnerDir + '/' + subInnerLastDir;
								// Sys.Log.info('Loading... Game Sub  Inner Directory :'+insidePath);
								if (fs.lstatSync(path.join(__dirname, '../', './Game', insidePath)).isFile()) {
									// Sys.Log.info('Loading... Sub Last  File :'+subInnerLastDir);
									Sys.Game[dir][subDir][subInnerDir][subInnerLastDir.split('.')[0]] = require(path.join(__dirname, '../', './Game', dir + '/' + subDir + '/' + subInnerDir, subInnerLastDir)); // Add File in Sub Folder Object
								} else {
									// Sys.Log.info('Loading... Sub Last  Folder Plase Change Your Code:'+subInnerLastDir);
								}
							});
						}
					});
				}
			}
		});
	});

Sys.Log.info('Loading... Router');
// Load Router
fs.readdirSync(join(__dirname, '../App/Routes'))
	.filter(file => ~file.search(/^[^\.].*\.js$/))
	.forEach(function (file) {
		Sys.App.use('/', require(join(join(__dirname, '../App/Routes'), file))); // Register Router to app.use
	});

Sys.Log.info('Initializing Variables');
Sys.Rooms = [];
Sys.Tournaments = [];
Sys.Timers = [];
Sys.BlindTime = [];
Sys.TimeCounter = [];
Sys.ConnectedPlayers = [];

Sys.Log.info('Loading... DB Connection');
// Mongodb Connection

let dbURI = '';
if (process.env.NODE_ENV == 'local') {
	dbURI = `mongodb://${process.env.DATABASE_HOST}:${process.env.DATABASE_PORT}/${process.env.DATABASE_NAME}`;
}else{
	dbURI =`mongodb://${process.env.DATABASE_USER}:${process.env.DATABASE_PASSWORD}@${process.env.DATABASE_HOST}:${process.env.DATABASE_PORT}, ${process.env.DATABASE_HOST}:${process.env.DATABASE_REPLICA_PORT_FIRST}, ${process.env.DATABASE_HOST}:${process.env.DATABASE_REPLICA_PORT_SECOND}/${process.env.DATABASE_NAME}?replicaSet=${process.env.DATABASE_REPLICA_SET_NAME}`
	// dbURI = `mongodb://${process.env.DATABASE_USER}:${process.env.DATABASE_PASSWORD}@${process.env.DATABASE_HOST}:${process.env.DATABASE_PORT}/${process.env.DATABASE_NAME}`;
} 
console.log({ dbURI });
Sys.Config.Database.option.replicaSet=process.env.DATABASE_REPLICA_SET_NAME;

mongoose.connect(dbURI, Sys.Config.Database.option).then(async ()=>{
 try {
	console.log("db Connected successfully");
	Sys.Namespace = [];
	let corsOptions = {
		origin: "*",
	}
	if(Array.isArray(origins) && origins.length > 0){
		corsOptions.origin = origins;
		corsOptions.credentials = true;
	}
	await Sys.Game.Common.Services.RoomServices.resetAllRoom();
	await Sys.Game.Common.Services.RoomServices.clearAllHistory();
	Sys.Setting = await Sys.App.Services.SettingsServices.getSettingsData({});
	Sys.Io = require('socket.io')(Sys.Server, {
		'pingTimeout': +process.env.SOCKET_PINGTIMEOUT,
		'pingInterval': +process.env.SOCKET_PINGINTERVAL,
		'transports': ['websocket', 'polling'],
		'cors': corsOptions
	});
	Sys.Log.info('Loading... Socket');

	Sys.Io.on('connection', async function (socket) {
		Sys.Log.info('Some One Connected :' + socket.id);
		// console.log('handshake details',socket.handshake);
		// const { appVersion, os } = socket.handshake.query;
		// if (appVersion && os) {
		// 	Sys.Log.info(`App version : ${appVersion} OS : ${os}`);
		// 	switch (os) {
		// 		case 'android':
		// 			if (parseFloat(appVersion) < Sys.Setting.android_version) {
		// 				socket.emit('updateClient',{
		// 					status : 'fail',
		// 					result: { storeUrl: Sys.Setting.android_store_link },
		// 					message : "Please update your app to latest version.",
		// 					status : 403
		// 				})
		// 				return socket.disconnect(true)
		// 			}
		// 			break;
		// 		case 'ios':
		// 			if (parseFloat(appVersion) < Sys.Setting.ios_version) {
		// 				socket.emit('updateClient',{
		// 					status : 'fail',
		// 					result: { storeUrl: Sys.Setting.ios_store_link },
		// 					message : "Please update your app to latest version.",
		// 					status : 403
		// 				})
		// 				return socket.disconnect(true)
		// 			}
		// 			break;
		// 		case 'webgl':
		// 			if (parseFloat(appVersion) < Sys.Setting.web_version) {
		// 				socket.emit('updateClient',{
		// 					status : 'fail',
		// 					message : "Please clear cache and hard reload your web app.",
		// 					status : 403
		// 				})
		// 				return socket.disconnect(true)
		// 			}
		// 			break;
		// 		default:
		// 			break;
		// 	}
		// }
		
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				/* should run event */				
				
				const events = ['RegisterPlayer', 'CreateGuestProcess', 'LoginPlayer','LogOutPlayer', 'playerChangePassword', 'VerifyIdentifierToken', 'newsBlog', 'RulesofPlay','CreateGuest','deleteAccount','playerForgotPassword','VerifyLoginToken'];
				// console.log("events",events);
				if (events.includes(event)) {
					next();
				} else {
					if (data[0] && data[0].authToken) {
						let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
						if (authenticatedEvent.status) {
							next();
						} else {
							let tmpErr=new Error(authenticatedEvent.message);
							tmpErr.code="Error_Timezon";
							tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
							socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
							return next(new Error(authenticatedEvent.message));
						} 
					} else {
						return next(new Error("Invalid authentication token"));
					}
				}
			} catch (error) {
				console.error("Error in Socket Connection: ", error);
			}
		});

		Object.keys(Sys.Game.Common.Sockets).forEach(function (key) { // Register Socket File in Socket Variable
			Sys.Game.Common.Sockets[key](socket)
		});
		// Socket for Admin Dashboard Only.
		socket.on('dashboardconnection', async function () {
			// Room for Admin Dashboard only
			socket.join('memory');
		});
	});

	// function handleSocketConnection(namespace, socketHandlers) {
	// 	Sys.Io.of(namespace).on('connection', function (socket) {
	// 		socket.use(async (packet, next) => {
	// 			try {
	// 				const event = packet[0];
	// 				const data = packet.slice(1);
	
	// 				if (data[0] && data[0].authToken) {
	// 					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);
	// 					if (authenticatedEvent.status) {
	// 						next();
	// 					} else {
	// 						let tmpErr = new Error(authenticatedEvent.message);
	// 						tmpErr.code = "Error_Timezon";
	// 						tmpErr.data = { status: false, code: "Error_Timezon", message: authenticatedEvent.message };

	// 						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
	// 						return next(tmpErr);
	// 					}
	// 				} else {
	// 					return next(new Error("Invalid authentication token"));
	// 				}
	// 			} catch (error) {
	// 				return next(new Error("Invalid authentication token"));
	// 			}
	// 		});
	
	// 		// Attach socket handlers
	// 		Object.keys(socketHandlers).forEach(function (key) {
	// 			socketHandlers[key](socket);
	// 		});
	// 	});
	// }
	// Cash Game Regular Texas Tournament
	// handleSocketConnection(Sys.Config.Namespace.CashRegularTexas, Sys.Game.Reguler.Texas.Sockets);

	Sys.Io.of(Sys.Config.Namespace.CashRegularTexas).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashRegularTexas}`, error);
			}
		});

		Object.keys(Sys.Game.Reguler.Texas.Sockets).forEach(function (key) {
			Sys.Game.Reguler.Texas.Sockets[key](socket)
		});
	});

	// Cash Game Regular Omaha Tournament
	// handleSocketConnection(Sys.Config.Namespace.CashRegularOmaha, Sys.Game.Reguler.Omaha.Sockets);
	Sys.Io.of(Sys.Config.Namespace.CashRegularOmaha).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashRegularOmaha}`, error);
			}
		});

		Object.keys(Sys.Game.Reguler.Omaha.Sockets).forEach(function (key) {
			Sys.Game.Reguler.Omaha.Sockets[key](socket)
		});
	});

	// Cash Game Regular PLO5 Tournament
	// handleSocketConnection(Sys.Config.Namespace.CashRegularPLO5, Sys.Game.Reguler.PLO5.Sockets);

	Sys.Io.of(Sys.Config.Namespace.CashRegularPLO5).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashRegularPLO5}`, error);
			}
		});
		Object.keys(Sys.Game.Reguler.PLO5.Sockets).forEach(function (key) {
			Sys.Game.Reguler.PLO5.Sockets[key](socket)
		});
	});

	// Cash Game Cash Regular PLO6 Tournament
	// handleSocketConnection(Sys.Config.Namespace.CashRegularPLO6, Sys.Game.Reguler.PLO6.Sockets);

	Sys.Io.of(Sys.Config.Namespace.CashRegularPLO6).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashRegularPLO6}`, error);
			}
		});
		Object.keys(Sys.Game.Reguler.PLO6.Sockets).forEach(function (key) {
			Sys.Game.Reguler.PLO6.Sockets[key](socket)
		});
	});

	// Cash Game SNG Texas Tournament
	// handleSocketConnection(Sys.Config.Namespace.CashSngTexas, Sys.Game.Sng.Texas.Sockets);
	
	Sys.Io.of(Sys.Config.Namespace.CashSngTexas).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashSngTexas}`, error);
			}
		});
		Object.keys(Sys.Game.Sng.Texas.Sockets).forEach(function (key) {
			Sys.Game.Sng.Texas.Sockets[key](socket)
		});
	});

	// Cash Game SNG Omaha Tournament
	// handleSocketConnection(Sys.Config.Namespace.CashSngOmaha, Sys.Game.Sng.Omaha.Sockets);

	Sys.Io.of(Sys.Config.Namespace.CashSngOmaha).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashSngOmaha}`, error);
			}
		});
		Object.keys(Sys.Game.Sng.Omaha.Sockets).forEach(function (key) {
			Sys.Game.Sng.Omaha.Sockets[key](socket)
		});
	});

	// Cash Game SNG PLO5 Tournament
	// handleSocketConnection(Sys.Config.Namespace.CashSngPLO5, Sys.Game.Sng.PLO5.Sockets);

	Sys.Io.of(Sys.Config.Namespace.CashSngPLO5).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashSngPLO5}`, error);
			}
		});
		Object.keys(Sys.Game.Sng.PLO5.Sockets).forEach(function (key) {
			Sys.Game.Sng.PLO5.Sockets[key](socket)
		});
	});

	// Cash Game SNG PLO6 Tournament
	// handleSocketConnection(Sys.Config.Namespace.CashSngPLO6, Sys.Game.Sng.PLO6.Sockets);

	Sys.Io.of(Sys.Config.Namespace.CashSngPLO6).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashSngPLO6}`, error);
			}
		});
		Object.keys(Sys.Game.Sng.PLO6.Sockets).forEach(function (key) {
			Sys.Game.Sng.PLO6.Sockets[key](socket)
		});
	});

	// Cash Game Texas
	// handleSocketConnection(Sys.Config.Namespace.CashTexas, Sys.Game.CashGame.Texas.Sockets);

	Sys.Io.of(Sys.Config.Namespace.CashTexas).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashTexas}`, error);
			}
		});
		Object.keys(Sys.Game.CashGame.Texas.Sockets).forEach(function (key) { // Register Socket File in Socket Variable
			Sys.Game.CashGame.Texas.Sockets[key](socket)
		});
	});

	// Cash Game Omaha
	// handleSocketConnection(Sys.Config.Namespace.CashOmaha, Sys.Game.CashGame.Omaha.Sockets);

	Sys.Io.of(Sys.Config.Namespace.CashOmaha).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashOmaha}`, error);
			}
		});
		Object.keys(Sys.Game.CashGame.Omaha.Sockets).forEach(function (key) { // Register Socket File in Socket Variable
			Sys.Game.CashGame.Omaha.Sockets[key](socket)
		});
	});

	// Cash Game PLO5
	// handleSocketConnection(Sys.Config.Namespace.CashPLO5, Sys.Game.CashGame.PLO5.Sockets);

	Sys.Io.of(Sys.Config.Namespace.CashPLO5).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashPLO5}`, error);
			}
		});
		Object.keys(Sys.Game.CashGame.PLO5.Sockets).forEach(function (key) { // Register Socket File in Socket Variable
			Sys.Game.CashGame.PLO5.Sockets[key](socket)
		});
	});

	// Cash Game PLO6
	// handleSocketConnection(Sys.Config.Namespace.CashPLO6, Sys.Game.CashGame.PLO6.Sockets);

	Sys.Io.of(Sys.Config.Namespace.CashPLO6).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.CashPLO6}`, error);
			}
		});
		Object.keys(Sys.Game.CashGame.PLO6.Sockets).forEach(function (key) { // Register Socket File in Socket Variable
			Sys.Game.CashGame.PLO6.Sockets[key](socket)
		});
	});

	// Chips Game Regular Tournament
	// handleSocketConnection(Sys.Config.Namespace.ChipsRegular, Sys.Game.ChipsGame.RegularTournament.Sockets);

	Sys.Io.of(Sys.Config.Namespace.ChipsRegular).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
			}
		});
		Object.keys(Sys.Game.ChipsGame.RegularTournament.Sockets).forEach(function (key) {
			Sys.Game.ChipsGame.RegularTournament.Sockets[key](socket)
		});
	});

	// Chips Game Sng  Tournament
	// handleSocketConnection(Sys.Config.Namespace.ChipsSng, Sys.Game.ChipsGame.SngTournament.Sockets);

	Sys.Io.of(Sys.Config.Namespace.ChipsSng).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
			}
		});
		Object.keys(Sys.Game.ChipsGame.SngTournament.Sockets).forEach(function (key) {
			Sys.Game.ChipsGame.SngTournament.Sockets[key](socket)
		});
	});

	// Chips Game Texas
	// handleSocketConnection(Sys.Config.Namespace.ChipsTexas, Sys.Game.ChipsGame.Texas.Sockets);

	Sys.Io.of(Sys.Config.Namespace.ChipsTexas).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {					
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				return next(new Error("Invalid authentication token"));
			}
		});
		Object.keys(Sys.Game.ChipsGame.Texas.Sockets).forEach(function (key) {
			Sys.Game.ChipsGame.Texas.Sockets[key](socket)
		});
	});	

	// Roulette Game
	Sys.Io.of(Sys.Config.Namespace.Roulette).on('connection', function (socket) {
		socket.use(async (packet, next) => {
			try {
				const event = packet[0];
				const data = packet.slice(1);

				if (data[0] && data[0].authToken) {
					let authenticatedEvent = AesEncryptions.eventAuthentication(data[0].authToken, data[0].playerId);												
					if (authenticatedEvent.status) {
						next();
					} else {
						let tmpErr=new Error(authenticatedEvent.message);
						tmpErr.code="Error_Timezon";
						tmpErr.data={status:false,code:"Error_Timezon",message:authenticatedEvent.message}
						socket.emit('auth_error', { status: false, code:"Error_Timezon",message: authenticatedEvent.message });
						return next(new Error(authenticatedEvent.message));
					}
				} else {
					return next(new Error("Invalid authentication token"));
				}
			} catch (error) {
				console.error(`Error in Socket Connection: ${Sys.Config.Namespace.Roulette}`, error);
			}
		});
		Object.keys(Sys.Game.Roulette.Sockets).forEach(function (key) { // Register Socket File in Socket Variable
			Sys.Game.Roulette.Sockets[key](socket)
		});
	});

	Sys.Server.listen(process.env.SERVER_PORT, function () {
		Sys.App.use(function (req, res, next) {
			res.render('404.html');
		});
		console.log("(---------------------------------------------------------------)");
		console.log(" |                    Server Started...                        |");
		console.log(" |                  " + process.env.BASE_URL+ "                       |");
		console.log("(---------------------------------------------------------------)");

	});

	setTimeout(async() => {
		try {
			let botsData = await Sys.App.Services.PlayerServices.getByData({ isBot: true, status: 'active',chips : { $gt : 0 }, deleted:{$ne:true} })
			let botIds = botsData.map((e) => {
				return e._id
			})

			if (botIds.length) {
				await Sys.Game.CashGame.Texas.Controllers.BotsProcess.bootBots(botIds);
			}
		} catch (error) {
			console.error("Error while bot restart",error)
		}
	}, 10000);
	new CronJob('00 00 07 * * *', async function () {
		await Sys.App.Controllers.ReportsController.allUserdailyBalanceReports();
	}, null, true, 'Asia/Kolkata');

	new CronJob('00 00 07 * * *', async function () {
		await Sys.App.Controllers.ReportsController.allUserLiveBalanceReports();
	}, null, true, 'Asia/Kolkata');

	new CronJob('00 00 01 * * *', async function() {
		console.log('Delete data cron:',new Date());
		await Sys.Game.Common.Controllers.PlayerController.accountDeleteDueToNotLogin();
	}, null, true, 'Asia/Kolkata');

	/**
	 * blocking the cron till it completes first iteration
	 */
	async function executeTournamentCheck() {
		console.log("Executing Tournament Check ::", new Date());		
		let resGet = await Sys.Game.Common.Controllers.TournamentController.checkRegularTournamentStatus();		
		setTimeout(function () {
			executeTournamentCheck()
		}, 4000);
	}

	// Roulette Waiting and Running Room Reset
	await Sys.Game.Roulette.Controllers.RoomController.resetGameDetails();

	// Regular tournament status check
	setTimeout(function () {
		// Regular tournament status check		
		executeTournamentCheck()
	}, 4000);

	setInterval(function () {
		// Regular tournament status check
		Sys.Game.CashGame.Texas.Controllers.PlayerController.removePlayerFromRooms();
		Sys.Game.Roulette.Controllers.RoomController.removeIdelPlayerFromRooms();

	}, 30000);

 } catch (error) {
	console.error("Error after DB connection: ", error);
 }
}).catch((err) =>{
	console.error("Database connection error: ", err);
	process.exit(1);
});

// CONNECTION EVENTS
// When successfully connected
mongoose.connection.on('connected', async function () {
	Sys.Log.info('Mongoose default connection open to ' + dbURI);
	Sys.Log.info('Loading... Setting');
	Sys.Setting = await Sys.App.Services.SettingsServices.getSettingsData({});
	if (Sys.Setting.maintenance.quickMaintenance != "active") {
		let m_start_date = moment(new Date(Sys.Setting.maintenance.maintenance_start_date)).format("YYYY-MM-DD HH:mm");
		let m_end_date = moment(new Date(Sys.Setting.maintenance.maintenance_end_date)).format("YYYY-MM-DD HH:mm");
		let current_date = moment().format("YYYY-MM-DD HH:mm");
		console.log("current, start, end time in server restart", current_date, m_start_date, m_end_date);
		if (current_date >= m_start_date && current_date <= m_end_date && Sys.Setting.maintenance.status == "active") {
			Sys.Config.App.details.maintenanceMode = true;
			let TimeDiff = moment(m_end_date).diff(moment(current_date), 'seconds');
			console.log("maintenance will be finish in ", TimeDiff);
			clearTimeout(Sys.Timers.MaintenanceStop);
			if (TimeDiff > 0) {
				console.log("waiting to inactive");
				Sys.Timers.MaintenanceStop = setTimeout(async function () {
					console.log("ITS HERE", moment().format("YYYY-MM-DD HH:mm"))
					await Sys.App.Services.SettingsServices.updateSettingsData({
						_id: Sys.Setting._id
						}, {
						maintenance: {
							maintenance_start_date: Sys.Setting.maintenance.maintenance_start_date,
							maintenance_end_date: Sys.Setting.maintenance.maintenance_end_date,
							time_difference: 0,
							message: Sys.Setting.maintenance.message,
							showBeforeMinutes: Sys.Setting.maintenance.showBeforeMinutes,
							status: 'inactive',
							quickMaintenance: Sys.Setting.maintenance.quickMaintenance
						}
					});

					Sys.Setting = await Sys.App.Services.SettingsServices.getSettingsData({});
					Sys.Config.App.details.maintenanceMode = false;
				}, TimeDiff * 1000);
			} else {
				Sys.Config.App.details.maintenanceMode = false;
				await Sys.App.Services.SettingsServices.updateSettingsData({
					_id: Sys.Setting._id
					}, {
					maintenance: {
						maintenance_start_date: Sys.Setting.maintenance.maintenance_start_date,
						maintenance_end_date: Sys.Setting.maintenance.maintenance_end_date,
						time_difference: 0,
						message: Sys.Setting.maintenance.message,
						showBeforeMinutes: Sys.Setting.maintenance.showBeforeMinutes,
						status: 'inactive',
						quickMaintenance: Sys.Setting.maintenance.quickMaintenance
					}
				});
			}
		} else {
			Sys.Config.App.details.maintenanceMode = false;
			await Sys.App.Services.SettingsServices.updateSettingsData({
				_id: Sys.Setting._id
				}, {
				maintenance: {
					maintenance_start_date: Sys.Setting.maintenance.maintenance_start_date,
					maintenance_end_date: Sys.Setting.maintenance.maintenance_end_date,
					time_difference: 0,
					message: Sys.Setting.maintenance.message,
					showBeforeMinutes: Sys.Setting.maintenance.showBeforeMinutes,
					status: 'inactive',
					quickMaintenance: Sys.Setting.maintenance.quickMaintenance
				}
			});
		}
	} else {
	 Sys.Config.App.details.maintenanceMode = true;
	}
});

// If the connection throws an error
mongoose.connection.on('error', async function (err) {
	Sys.Log.info('Mongoose default connection error: ' + err);
});

// When the connection is disconnected
mongoose.connection.on('disconnected', function () {
	Sys.Log.info('Mongoose default connection disconnected');
});

// If the Node process ends, close the Mongoose connection
process.on('SIGINT', function () {
	mongoose.connection.close(function () {
		Sys.Log.info('Mongoose default connection disconnected through app termination');
		process.exit(0);
	});
});


module.exports = { app: Sys.App, server: Sys.Server };

