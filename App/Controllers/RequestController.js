const Sys = require('../../Boot/Sys');
const Coinpayments = require('coinpayments');
const options = {
	'key': '25dc94d202b0b05810aa2603d2af1a52522995fcdcba966ead3bf214a92216ee', // public key
	'secret': '84994E267bcaBD3D25ceba5933bc792c159B7F089191f471266a3E6f42A73004' // private key
};
const unirest = require('unirest');
let client = new Coinpayments(options);
const PaykassaSCI = require("../Paykassa/PaykassaSCI");
const PaykassaCurrency = require("../Paykassa/PaykassaCurrency");
const PaykassaAPI = require("../Paykassa/PaykassaAPI");
const paykassaUtils = require("../Paykassa/paykassaUtils");
let CoinpaymentsGetDepositAddressOpts = {
  currency: 'BTC'
};
const secretKeysAndConfig = {
  merchant_id: "26367",
  merchant_password: "XpGHpeUofZQZ4n4TrvGLmY2q2dQMU4pD",
  api_id: "29061",
  api_password: "2hV8WCAueOsa5cLAPbYJJRs8fC64jyqw",
  config: {
    test_mode: false,
  },
};

const paykassaAPI = new PaykassaAPI(
  secretKeysAndConfig.api_id,
  secretKeysAndConfig.api_password,
  secretKeysAndConfig.config.test_mode
);

const paykassaSCI = new PaykassaSCI(
  secretKeysAndConfig.merchant_id,
  secretKeysAndConfig.merchant_password,
  secretKeysAndConfig.config.test_mode
);

module.exports = {

	getCoinsInfo: async (req, res) =>{
		try {
			console.log("req.headers.origin");
			let currencyDetail = await Sys.App.Services.CurrencyServices.getCurrencyData({});
			const obj = {
				'success': 'success',
				'message': 'Successfully Fetched',
				'currencyDetail': currencyDetail
			}
			return res.send(obj);
		} catch (err) {
			console.error("err in getBasicInfo", err);
			return res.send({
				'success': 'fail',
				'message': 'Something went wrong.',
				'currencyDetail': null
			})
		}
	},

	getBasicInfo: async (req, res) =>{
		try {
			console.log("http://127.0.0.1:4020/getBasicInfo");
			const info = await client.getBasicInfo();
			return res.send(info);
		} catch (err) {
			console.error("err in getBasicInfo", err);
			return res.send({status : "fail",message : "something went wrong."});
		}
	},

	getDepositAddress: async (req, res) =>{
		try {
			const info = await client.getDepositAddress(CoinpaymentsGetDepositAddressOpts);
			return res.send(info);
		} catch (err) {
			console.error("err in getDepositAddress", err);
			return res.send({status : "fail",message : "something went wrong."});
		}
	},

	requestList: async (req, res) =>{
		try {
			const data = {
				App: Sys.Config.App.details,
				error: req.flash("error"),
				success: req.flash("success"),
				requestActive: 'active'
			};
			return res.render('requestMaster/index', data);
		} catch (e) {
			console.error("Error while rendering requesrList", e);
			return res.redirect('/dashboard');
		}
	},

	getRequest: async (req, res) =>{
		try {
			let query = { $and: [{ flag: 'active' }, { pay_type: 'withdraw' }] };
			let data = await Sys.App.Services.DepositeHistory.getByData(query);
			for (let i = 0; i < data.length; i++) {
				data[i] = JSON.stringify(data[i]);
				data[i] = JSON.parse(data[i]);
				let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: data[i].userId });
				if(player){
					data[i].playerName = player.username;
				} else {
					data[i].playerName = 'null';
				}
			}

			return res.send({
				'status': 'success',
				'data': data
			});
		} catch (e) {
			console.error("Error in getRequest", e);
			return res.send({
				'status': 'fail',
				'data': null
			});
		}
	},

	cloneRequest: async (req, res) =>{
		try {
			console.log("log check");
			// let data = await Sys.App.Services.DepositeHistory.getOneData({ _id: req.body.id });
			let data = await Sys.App.Services.DepositeHistory.getOneData({ $and: [{ _id: req.body.id }, { flag: 'active' }] });
			if (data) {
				let getWallets = await Sys.App.Services.WalletService.getWalletData({ $and: [{playerId: data.userId }, { currencyType: data.coin_type }] });
				if(data.pay_type == 'withdraw'){
					client.createWithdrawal({
						'currency': data.coin_type, // BTC, LTC
						'amount': data.depositAmount, // 0.05
						'address': data.walletsAddress  //INSERT_WALLET_ADDRESS
					}, function(err, result){
						try {
							console.log("result >>>>>", result);
							if(result != undefined){
								if(result.status == 1){
									Sys.App.Services.DepositeHistory.updateData({
										_id: data.id
									}, {
										withdrawId: result.id
									});
									/* if(getWallets){
										// let plusDeposit = getWallets.amount -= parseInt(data.depositAmount);
										let plusDeposit = getWallets.amount - data.depositAmount;
										console.log("plus depositvalue >>>>>>>>>>>", plusDeposit);
										Sys.App.Services.WalletService.updateWalletData({ 
											_id: getWallets.id 
										}, {
											amount: plusDeposit
										});
										Sys.App.Services.DepositeHistory.updateData({ 
											_id: data.id 
										}, {
											flag: 'inactive'  
										});
									} */

									return res.send("success");
								} else {
									return res.send("error");
								}
							} else{
								return res.send("error");
							}
						} catch (error) {
							return res.send("error");
						}
					});
				}
				// return res.send("success");
			} else {
				return res.send("error");
			}
		} catch (e) {
			console.log("Error in cloneRequest API", e);
			return res.send("error");
		}
	},

	reqestDelete: async (req, res) =>{
		try {
			console.log("get post data", req.body);
			let data = await Sys.App.Services.DepositeHistory.getOneData({$and: [{_id : req.body.id },{flag :'active' }]});
			if (data) {
				Sys.App.Services.DepositeHistory.updateData({
					_id: req.body.id
				}, {
					status: 'Cancelled',
					flag: 'inactive',
					updatedAt: Date.now()
				});
				return res.send("success");
			} else {
				return res.send("error");
			}
		} catch (e) {
			console.error("Error in reqestDelete API", e);
			return res.send("error");
		}
	},

	/******* CoinPayment  API  start ***********************************/

	// deposit: async(req, res)=>{
	// 	try {
	// 		let adminURL = "https://" + req.headers.host + "/";
	// 		console.log("deposit post data ", req.body, `${adminURL}getDepositStatus`);
	// 		let currencyType = req.body.currencyType;
	// 		let depositvalue = parseFloat(req.body.amount);
	// 		let playerId = req.body.playerId || req.session.web.details.id;
	// 		let currency_id = req.body.currency_id;
	// 		if (currency_id != '' || currency_id != null || currency_id != 0 || depositvalue <= 0) {
	// 			client.createTransaction({
	// 				'currency1': "USD",
	// 				'currency2': currencyType,
	// 				'amount': depositvalue,
	// 				'buyer_email': 'xyz@xyz.com',
	// 				'ipn_url': `${adminURL}getDepositStatus`
	// 			}, function(err, result){
	// 				try {
	// 					console.log("createTransaction responce >>>>>", result, err);
	// 					if(err){
	// 						return res.send({
	// 							status: 'fail',
	// 							result: null,
	// 							message: err,
	// 							statusCode: 400
	// 						});
	// 					}

	// 					Sys.App.Services.DepositeHistory.create({
	// 						userId					: playerId,
	// 						qrcode_url			: result.qrcode_url,
	// 						txn_id					: result.txn_id,
	// 						address					: result.address,
	// 						status_url			: result.status_url,
	// 						amount					: result.amount,
	// 						confirms_needed	: result.confirms_needed,
	// 						coin_type				: currencyType,
	// 						coin_value			: result.amount,
	// 						depositAmount		: depositvalue,
	// 						pay_type				: 'deposit',
	// 						currency_id			: req.body.currency_id
	// 					});

	// 					let data = {
	// 						result: {
	// 							qr: result.qrcode_url,
	// 							address: result.address,
	// 							currencyName: currencyType,
	// 							timeout: result.timeout
	// 						},
	// 						status: 'success',
	// 						message: 'Deposit request send to Successfully!'
	// 					}
	// 					console.log("send responce data >>>>", data);
	// 					return res.send(data);
	// 				} catch (error) {
	// 					console.log("error in createTransaction :", error);
	// 					return res.send({
	// 						status: 'fail',
	// 						result: null,
	// 						message: 'Something Went Wrong, Please try again',
	// 						statusCode: 400
	// 					});
	// 				}
	// 			});
	// 		} else {
	// 			return res.send({
	// 				status: 'fail',
	// 				result: null,
	// 				message: 'Something Went Wrong, Please try again',
	// 				statusCode: 400
	// 			});
	// 		}
	// 	} catch (e){
	// 		console.log("Error", e);
	// 		return res.send({
	// 			status: 'fail',
	// 			result: null,
	// 			message: 'Server Error',
	// 			statusCode: 400
	// 		});
	// 	}
	// },


	withdraw: async (req, res) =>{
		try {
			console.log("withdraw post data >>>>>>.", req.body);
			let adminURL = "https://" + req.headers.host + "/";
			console.log("deposit post data ", req.body, `${adminURL}getDepositStatus`);
			// let currencyType = req.body.currencyType;
			// let walletsAddress = req.body.walletsAddress;
			// let currency_id = req.body.currency_id;
			let playerId = req.session.web.details.id;
			console.log(playerId);
			let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: playerId });
			// let currencyDetail = await Sys.App.Services.CurrencyServices.getSingleCurrency({_id: currency_id } );
			let totalWithdrawChips = parseFloat(req.body.amount).toFixed(8);
			if (player.chips < totalWithdrawChips) {
				let result = {
					status: 'failed',
					message: 'You do not have enough balance in your account'
				}
				return res.send(result);
			}

			client.createWithdrawal({
				'currency': req.body.currencyType, // BTC, LTC
				'amount': totalWithdrawChips, // 0.05,
				'currency2': "USD",
				'address': req.body.walletsAddress,  //INSERT_WALLET_ADDRESS 
				'ipn_url': `${adminURL}getDepositStatus`

			}, async function (err, result) {
				console.log("result >>>>>", result);
				if (result != undefined) {
					if (result.status == 1) {
						await Sys.App.Services.DepositeHistory.create({
							userId: playerId,
							walletsAddress: req.body.walletsAddress,
							coin_type: req.body.currencyType,
							depositAmount: totalWithdrawChips,
							pay_type: 'withdraw',
							txn_id: result.id,
							currency_id: req.body.currency_id
						});
						// await Sys.App.Services.DepositeHistory.updateData(
						// 	{
						// 		_id : data.id	
						// 	},{

						// 	}
						// );
						let response = {
							status: 'success',
							result: "",
							message: 'Withdraw request completed!'
						};
						return res.send(response);
					} else {
						console.log(err)
						let response = {
							status: 'failed',
							message: err
						}
						return res.send(response);
					}
				} else {
					console.log(err)
					let response = {
						status: 'failed',
						message: (err.CoinpaymentsError) ? err.CoinpaymentsError : err
					}
					return res.send(response);
				}
			});
			/* console.log("get data",data)
			res.send(data); */

		} catch (e) {
			console.log('Error in withdraw API Call', e);
			return res.send({
				status: 'fail'
			});
		}
	},

	// depositResponse: async (req, res) =>{
	// 	try {
	// 		console.log("getDepositStatus", req.body);
	// 		if (req.body.ipn_type == "withdrawal") {
	// 			if (parseInt(req.body.status) < 0) {
	// 				let withdrawDetail = await Sys.App.Services.DepositeHistory.getOneData({ txn_id: req.body.id, status: "pending" });

	// 				if (withdrawDetail) {
	// 					if (withdrawDetail.status == "pending") {
	// 						await Sys.App.Services.DepositeHistory.updateData(
	// 							{ _id: withdrawDetail.id },
	// 							{ status: 'failed' },
	// 						);
	// 						let userdetail = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: withdrawDetail.userId });
	// 						if (userdetail) {
	// 							let resData = {
	// 								"status": "error",
	// 								"message": req.body.status_text,
	// 								"data": {
	// 									"userId": userdetail.id,
	// 									"chips": ""
	// 								}
	// 							}
	// 							await Sys.Io.to(userdetail.socketId).emit('withdrawIPNEvent', resData);
	// 						}
	// 					}
	// 				}
	// 			} else if (parseInt(req.body.status) >= 0 && parseInt(req.body.status) <= 1) {

	// 				let withdrawDetail = await Sys.App.Services.DepositeHistory.getOneData({ txn_id: req.body.id, status: "pending" });
	// 				if (withdrawDetail) {
	// 					if (withdrawDetail.status == "pending") {
	// 						let userdetail = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: withdrawDetail.userId });
	// 						if (userdetail) {
	// 							let resData = {
	// 								"status": "pending",
	// 								"message": req.body.status_text,
	// 								"data": {
	// 									"userId": userdetail.id,
	// 									"chips": ""
	// 								}
	// 							}
	// 							await Sys.Io.to(userdetail.socketId).emit('withdrawIPNEvent', resData);
	// 						}
	// 					}
	// 				}
	// 			} else if (parseInt(req.body.status) >= 2) {
	// 				let withdrawDetail = await Sys.App.Services.DepositeHistory.getOneData({ txn_id: req.body.id, status: "pending" });
	// 				console.log("withdrawDetail===>>", withdrawDetail);
	// 				if (withdrawDetail) {
	// 					if (withdrawDetail.status == "pending") {
	// 						await Sys.App.Services.DepositeHistory.updateData({ _id: withdrawDetail.id }, { $set: { "status": "success" } })
	// 						let userdetail = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: withdrawDetail.userId });
	// 						console.log("userdetail===>>", userdetail);
	// 						if (userdetail) {
	// 							let currencyDetail = await Sys.App.Services.CurrencyServices.getSingleCurrency({ _id: withdrawDetail.currency_id });
	// 							console.log("currencyDetail", currencyDetail);
	// 							if (currencyDetail) {
	// 								let totalDepositChips = parseFloat(withdrawDetail.depositAmount).toFixed(8);
	// 								let admin = await Sys.App.Services.UserServices.getSingleUserData({ isSuperAdmin: true });
	// 								console.log("admin", admin);
	// 								let transaction = {
	// 									to: userdetail.id,
	// 									from: admin.id,
	// 									chips: parseFloat(totalDepositChips).toFixed(2),
	// 									fromRole: 'admin',
	// 									action: 'deduct',
	// 									toRole: 'player'
	// 								}
	// 								console.log("transaction", transaction);
	// 								let response = await Sys.Helper.Poker.Transaction(transaction);
	// 								console.log("response", response);
	// 								let resData = {
	// 									"status": "success",
	// 									"message": req.body.status_text,
	// 									"data": {
	// 										"userId": userdetail.id,
	// 										"main_balance": parseFloat(userdetail.chips).toFixed(8),
	// 									}
	// 								}
	// 								await Sys.Io.to(userdetail.socketId).emit('withdrawIPNEvent', resData);
	// 							}
	// 						}
	// 					}
	// 				}
	// 			}
	// 		} else {
	// 			if (parseInt(req.body.status) < 0) {
	// 				console.log("status", parseInt(req.body.status));
	// 				let depositDetail = await Sys.App.Services.DepositeHistory.getOneData({ txn_id: req.body.txn_id, status: "pending" });
	// 				console.log("depositDetail", depositDetail);
	// 				if (depositDetail) {
	// 					if (depositDetail.status == "pending") {
	// 						await Sys.App.Services.DepositeHistory.updateData(
	// 							{ _id: depositDetail.id },
	// 							{ status: 'failed' },
	// 						);
	// 						let userdetail = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: depositDetail.userId });
	// 						if (userdetail) {
	// 							let resData = {
	// 								"status": "error",
	// 								"message": req.body.status_text,
	// 								"data": {
	// 									"userId": userdetail.id,
	// 									"chips": ""
	// 								}
	// 							}
	// 							await Sys.Io.to(userdetail.socketId).emit('CoinPaymentIPNEvent', resData);
	// 						}
	// 					}
	// 				}
	// 			} else if (parseInt(req.body.status) >= 0 && parseInt(req.body.status) <= 99) {
	// 				console.log("status", parseInt(req.body.status));
	// 				let depositDetail = await Sys.App.Services.DepositeHistory.getOneData({ txn_id: req.body.txn_id, status: "pending" });
	// 				console.log("depositDetail", depositDetail);
	// 				if (depositDetail) {
	// 					if (depositDetail.status == "pending") {
	// 						let userdetail = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: depositDetail.userId });
	// 						if (userdetail) {
	// 							let resData = {
	// 								"status": "pending",
	// 								"message": req.body.status_text,
	// 								"data": {
	// 									"userId": userdetail.id,
	// 									"chips": ""
	// 								}
	// 							}
	// 							await Sys.Io.to(userdetail.socketId).emit('CoinPaymentIPNEvent', resData);
	// 						}
	// 					}
	// 				}
	// 			} else if (parseInt(req.body.status) >= 100) {
	// 				console.log("status", parseInt(req.body.status));
	// 				let depositDetail = await Sys.App.Services.DepositeHistory.getOneData({ txn_id: req.body.txn_id, status: "pending" });
	// 				console.log("depositDetail", depositDetail);
	// 				if (depositDetail) {
	// 					var userId = depositDetail.userId;
	// 					if (depositDetail.status == 'pending') {
	// 						let note = (req.body.note) ? req.body.note : ""
	// 						await Sys.App.Services.DepositeHistory.updateData(
	// 							{ _id: depositDetail.id },
	// 							{ "fee": parseFloat(req.body.fee).toFixed(8), "amount": parseFloat(req.body.received_amount), status: 'success', 'note': note }
	// 						)
	// 						let userdetail = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: depositDetail.userId });
	// 						console.log("userdetail", userdetail);
	// 						if (userdetail) {
	// 							let currencyDetail = await Sys.App.Services.CurrencyServices.getSingleCurrency({ _id: depositDetail.currency_id });
	// 							console.log("currencyDetail", currencyDetail);
	// 							if (currencyDetail) {
	// 								let totalDepositChips = parseFloat(req.body.amount1).toFixed(8);
	// 								let admin = await Sys.App.Services.UserServices.getSingleUserData({ isSuperAdmin: true });
	// 								console.log("admin", admin);
	// 								let transaction = {
	// 									to: userdetail.id,
	// 									from: admin.id,
	// 									chips: totalDepositChips,
	// 									fromRole: 'admin',
	// 									action: 'add',
	// 									toRole: 'player'
	// 								}
	// 								console.log("transaction", transaction);
	// 								let response = await Sys.Helper.Poker.Transaction(transaction);
	// 								console.log("response", response);
	// 								let resData = {
	// 									"status": "success",
	// 									"message": req.body.status_text,
	// 									"data": {
	// 										"userId": userdetail.id,
	// 										"main_balance": parseFloat(userdetail.chips).toFixed(8),
	// 									}
	// 								}
	// 								await Sys.Io.to(userdetail.socketId).emit('CoinPaymentIPNEvent', resData);
	// 							}
	// 						}
	// 					}
	// 				}
	// 			}
	// 		}
	// 	} catch (error) {
	// 		console.log("error.............depositResponse", error);
	// 	}
	// },

	/******* CoinPayment  API  End ***********************************/

	getDeposit: async (req, res) =>{
		try {
			const data = {
				App: Sys.Config.App.details,
				error: req.flash("error"),
				success: req.flash("success"),
				deposit: 'active'
			};
			return res.render('requestMaster/deposit', data);
		} catch (e) {
			console.log("Error while rendering get deposit page", e);
			return res.redirect('/dashboard');
		}
	},

	getDepositList: async (req, res) =>{
		try {
			let depositData = await Sys.App.Services.DepositeHistory.getByData({ pay_type: 'deposit' });
			for (var i = 0; i < depositData.length; i++) {
				depositData[i] = JSON.stringify(depositData[i]);
				depositData[i] = JSON.parse(depositData[i]);
				let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: depositData[i].userId });
				if(player){
					depositData[i].playerName = player.username;
				} else {
					depositData[i].playerName = 'null';
				}
			}

			for (var j = 0; j < depositData.length; j++) {
				depositData[j] = JSON.stringify(depositData[j]);
				depositData[j] = JSON.parse(depositData[j]);
				let dt = new Date(depositData[j].createdAt);
				let date = dt.getDate();
				let month = parseInt(dt.getMonth()+1);
				let year = dt.getFullYear();
				let hours = dt.getHours();
				let minutes = dt.getMinutes();
				let ampm = hours >= 12 ? 'pm' : 'am';
				hours = hours % 12;
				hours = hours ? hours : 12;
				minutes = minutes < 10 ? '0'+ minutes : minutes;
				let createdAt = month + '/' + date + '/' + year + ' ' + hours + ':' + minutes + ' ' + ampm;
				depositData[j].createdAt = createdAt;

				let updt = new Date(depositData[j].updatedAt);
				let up_date = updt.getDate();
				let up_month = parseInt(updt.getMonth()+1);
				let up_year = updt.getFullYear();
				let up_hours = updt.getHours();
				let up_minutes = updt.getMinutes();
				let up_ampm = hours >= 12 ? 'pm' : 'am';
				hours = hours % 12;
				hours = hours ? hours : 12;
				minutes = minutes < 10 ? '0'+ minutes : minutes;
				let updatedAt = up_month + '/' + up_date + '/' + up_year + ' ' + up_hours + ':' + up_minutes + ' ' + up_ampm;
				depositData[j].updatedAt = updatedAt;
			}

			return res.send({
				'data': depositData
			});
		} catch (e){
			console.error("Error in get deposit list", e);
			return res.send({
				'status': 'error',
				'message': 'Error in get deposit list',
				'data' : null
			})
		}
	},

	getWithdraw: async (req, res) =>{
		try {
			const data = {
				App: Sys.Config.App.details,
				error: req.flash("error"),
				success: req.flash("success"),
				withraw: 'active'
			};
			return res.render('requestMaster/withraw', data);
		} catch (e) {
			console.error("Error while rendering get withdraw page", e);
			return res.redirect('/dashboard');
		}
	},

	getWithdrawList: async (req, res) =>{
		try {
			let depositData = await Sys.App.Services.DepositeHistory.getByData({pay_type : 'withdraw'});
			for (let i = 0; i < depositData.length; i++) {
				depositData[i] = JSON.stringify(depositData[i]);
				depositData[i] = JSON.parse(depositData[i]);
				let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({_id: depositData[i].userId});
				if(player){
					depositData[i].playerName = player.username;
				} else {
					depositData[i].playerName = 'null';
				}
			}

			for (let j = 0; j < depositData.length; j++) {
				depositData[j] = JSON.stringify(depositData[j]);
				depositData[j] = JSON.parse(depositData[j]);
				let dt = new Date(depositData[j].createdAt);
				let date = dt.getDate();
				let month = parseInt(dt.getMonth()+1);
				let year = dt.getFullYear();
				let hours = dt.getHours();
				let minutes = dt.getMinutes();
				let ampm = hours >= 12 ? 'pm' : 'am';
				hours = hours % 12;
				hours = hours ? hours : 12;
				minutes = minutes < 10 ? '0'+ minutes : minutes;
				let createdAt = month + '/' + date + '/' + year + ' ' + hours + ':' + minutes + ' ' + ampm;
				depositData[j].createdAt = createdAt;

				let updt = new Date(depositData[j].updatedAt);
				let up_date = updt.getDate();
				let up_month = parseInt(updt.getMonth()+1);
				let up_year = updt.getFullYear();
				let up_hours = updt.getHours();
				let up_minutes = updt.getMinutes();
				let up_ampm = hours >= 12 ? 'pm' : 'am';
				hours = hours % 12;
				hours = hours ? hours : 12;
				minutes = minutes < 10 ? '0'+ minutes : minutes;
				let updatedAt = up_month + '/' + up_date + '/' + up_year + ' ' + up_hours + ':' + up_minutes + ' ' + up_ampm;
				depositData[j].updatedAt = updatedAt;
			}

			return res.send({
				'status': 'success',
				'data': depositData
			});
		} catch (e){
			console.error("Error in get withdraw list", e);
			return res.send({
				'status':'fail',
				'data': null
			});
		}
	},

	// adminWithdrawTest: async(req, res)=>{
	// 	await client.convertLimits({
	// 		from:"ETH",
	// 		to:"USDT"
	// 	}, async function (err, result) {
	// 		console.log(err);
	// 		console.log(result);
	// 	});
	// },

	/******* CoinPayment  admin USDT convert  start ***********************************/

	// adminWithdraw: async (req, res) =>{
	// 	try {
	// 		console.log("adminWithdraw >>>>>>.");

	// 		let adminAllCurrency;
	// 		let allCurrencyData = await Sys.App.Services.CurrencyServices.getCurrencyData({}, ['currency_name']);
	// 		console.log(allCurrencyData);
	// 		let allMyCurrency = allCurrencyData.map(currency => currency.currency_name);
	// 		console.log("adasd", allMyCurrency);
	// 		await	client.balances({
	// 			all: allMyCurrency
	// 		}, async function (err, result) {
	// 			adminAllCurrency = result;
	// 			for (let index = 0; index < allMyCurrency.length; index++) {
	// 				if(allMyCurrency[index] == "LTCT"){
	// 					index = index + 1;
	// 				}
	// 				let element = allMyCurrency[index];
	// 				console.log("elel", element);
	// 				await	client.convertLimits({
	// 					from: element,
	// 					to: "USDT"
	// 				}, async function(err, result){
	// 					try {
	// 						console.log("convertlimits err >>>>>", err);
	// 						console.log("convertLimits result >>>>>", result);
	// 						console.log("condition", adminAllCurrency[element] && adminAllCurrency[element].balancef > result.min, adminAllCurrency[element].balancef > result.min, adminAllCurrency[element].balancef, result.min);
	// 						if(adminAllCurrency[element] && adminAllCurrency[element].balancef > result.min){
	// 							console.log("convertCoins", adminAllCurrency[element], index);
	// 							await client.convertCoins({
	// 								'to': "USDT", // BTC, LTC
	// 								'amount': adminAllCurrency[element].balancef, // 0.05,
	// 								'from': element,
	// 								// 'address': address, // INSERT_WALLET_ADDRESS 
	// 							}, async function (err, result) {
	// 								try {
	// 									console.log("err >>>>>", err);
	// 									console.log("result >>>>>", result);
	// 									if (result != undefined) {
	// 										// if (result.status == 1) {
	// 											await Sys.App.Services.DepositeHistory.create({
	// 												// userId: "admin",
	// 												coin_type: element,
	// 												depositAmount: adminAllCurrency[element].balancef,
	// 												pay_type: 'convert',
	// 												txn_id: result.id,
	// 												// currency_id: req.body.currency_id,
	// 												isAdmin:true
	// 											});
	// 										// }
	// 									}
	// 								} catch (error) {
										
	// 								}
	// 							});
	// 						}
	// 					} catch (error) {
							
	// 					}
	// 				});
	// 			}
	// 		});
	// 	} catch (e) {
	// 		console.log('Error', e);
	// 	}
	// },
	/******* paykassa  API  start ***********************************/
	getRates: async (req, res) =>{
		try {
			let currency = req.body.currency_name
			console.log("called getRates",req.body)
			if(currency!="USD"){
			const getCurrency = await paykassaSCI.getSystemSettingsBySystemName(currency.toLowerCase());
			currency = getCurrency.data.currency_list[0];
		}
			responsePrise = await unirest.get("https://currency.paykassa.pro/index.php?currency_in=USD&currency_out="+currency);
			responsePrise = JSON.parse(JSON.stringify(responsePrise));
			console.log(responsePrise.body.data)
			return res.send({ status: "success", result : responsePrise.body.data });
		} catch (error) {
			console.error("Catched error in getRates", error);
			return res.send({ status: "fail" });
		}
	},
	deposit: async (req, res) =>{
		try {
			if (req.body.playerId || req.session.web.details.id) {
				console.log("called deposit",req.body)
				let userId = req.body.playerId || req.session.web.details.id;
					let currency_id = req.body.currency_id;
					let currencyName = req.body.currencyName.toLowerCase();
					let amount = parseFloat(req.body.amount);
					let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: userId });
					if (!player || player instanceof Error) {
						return res.send({ status: 'fail', message: "Player not found" });
					}	
					if (amount == "" || amount == 0 || amount == undefined) {
						return res.send(JSON.stringify({ status: "fail", message: "Please Enter Deposit Amount." }));
					}
					if (currency_id == '' || currency_id == null || currency_id == 0 ) {
						return res.send(JSON.stringify({ status: "fail", message: "Please select Currency." }));
					}
						// if (parseFloat(depositvalue) < parseFloat(10)) {
						// 	return res.send(JSON.stringify({ status: "fail", message: "Minimum Deposite Amount " + parseFloat(10) }));
						// }
						// responsePrise = await unirest.get("https://currency.paykassa.pro/index.php?currency_in=USD&currency_out=" + currencyName);
						const getCurrency = await paykassaSCI.getSystemSettingsBySystemName(currencyName);
						if (getCurrency.error) {
							return res.send({
								status: "error",
								message: getCurrency.message
									? getCurrency.message
									: getCurrency.error,
							});
						}
						console.log("getCurrency",getCurrency)
						const params = {
							amount,
							currencyName,
							currency: getCurrency.data.currency_list[0],
							order_id: await generateUniqueOrderId(),
							comment: `Deposit ${amount} chips`,
						};
						const { error, message, data } = await paykassaSCI.createAddress(params);
						if (error) {
							return res.send({status: "error",message: message || "Something went wrong"});
						}
						if (!data) {
							return res.send({ status: "error",message: message || "Something went wrong"});
						}
						console.log("deposit response",data)
						const {invoice,invoice_id,order_id,amount: receiveAmount,wallet: address,system,currency,tag,tag_name: tagName,is_tag: isTag,url: paymentLink} = data;
						const hash = paymentLink.split("hash=")[1];
						Sys.App.Services.DepositeHistory.create({
							hash,
							userId: userId,
							currencyName,
							paymentLink,
							invoice_id,
							order_id,
							amount: receiveAmount,
							coin_type: currency,
							tag,
							tag_name: tagName,
							is_tag: isTag,
							depositAmount: "",
							address,
							pay_type: "deposit",
						});

						return res.send({
							status: "success",
							message,
							data: {
								address,
								system,
								currency,
								paymentLink,
							},
						});				
			
			} else {
				return res.send(JSON.stringify({ status: "fail", message: "Please Login." }));
			}
		} catch (e) {
			console.log("Error in deposit API", e);
			return res.send({
				status: 'fail',
				result: null,
				message: 'Server Error',
				statusCode: 400
			});
		}
	},
	getPaykassaCurrencyList: async (req, res) => {
		try {
			const getList = await paykassaUtils.getPaymentSystems();
			const dataArray = Object.entries(getList).map(([key, value]) => ({
				key,
				...value,
			}));
			if (dataArray.length > 0) {
				dataArray.splice(-4);
			}
			return res.send({
				status: "success",
				message: "Successfully get currency list",
				data: dataArray,
			});
		} catch (error) {
			console.error('Catched error in getPaykassaCurrencyList', error);
			return res.send({ status: "error", message: error.message || error });
		}
	},
	sendWithdrawRequest: async (req, res) => {
		try {
			let { system_name, amount, address, playerId } = req.body;
			console.log("called sendWithdrawRequest", req.body)
			playerId = playerId || req.session.web.details.id;
			if (!playerId) {
				console.log("Player token expired. Please re-create a token");
				return res.send({
					status: "error",
					message: "player not found",
				});
			}
			let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: userId });
			if (!player || player instanceof Error) {
				return res.send({ status: 'fail', message: "Player not found" });
			}

			if (parseFloat(player.chips) < parseFloat(amount)) {
				return res.send({ status: 'fail', message: "You Have Insufficient Chips!" });
			}
			const getCurrency = await paykassaSCI.getSystemSettingsBySystemName(system_name);
			if (getCurrency.error) {
				return res.send({
					status: "error",
					message: getCurrency.message
						? getCurrency.message
						: getCurrency.error,
				});
			}
			console.log("getCurrency.data:-", getCurrency.data);
			const system_settings = getCurrency.data;
			const currency = system_settings.currency_list[0];
			let usdAmount = amount;
			let coinprice = amount;
			const pair = `${currency}_USD`;
			const { error: rateError, message: rateMsg, data: rateData } = await PaykassaCurrency.getCurrencyPairs([pair]);
			console.log("rateData", rateData)
			if (rateError) {
				console.log("Error getCurrency Price", rateError);
				return res.send({ status: "error", message: rateMsg });
			} else {
				if (rateData && rateData.length > 0) {
					coinprice = parseFloat(rateData[0][pair]);
					usdAmount = amount / coinprice;
					// usdAmount = parseFloat(rateData[0][pair]);
				}
			}

			const params = {
				merchant_id: secretKeysAndConfig.merchant_id,
				amount: usdAmount,
				wallet: {
					address,
					tag: "",
				},
				currency: system_settings.currency_list[0],
				system_name,
				comment: `Send ${amount} ${system_name} to ${address}`,
				priority: "medium",
				test: secretKeysAndConfig.config.test_mode,
				order_id: await generateUniqueOrderId(),
			};
			const { error, message, data } = await paykassaAPI.sendMoney(params);

			if (error) {
				return res.send({ status: "error", message: message });
			}
			console.log("Send Request", message, data);
			if (!data) {
				return res.send({ status: "error", message: message });
			}
			const { shop_id, transaction, payment_id, txid, amount_pay, system, currency: resCurrency, number, shop_commission_percent, shop_commission_amount, paid_commission, explorer_transaction_link, explorer_address_link
			} = data;

			await Sys.App.Services.DepositeHistory.create({ userId: playerId, txid, currencyName: system_name, invoice_id: payment_id, amount, amount_pay, coin_type: currency, depositAmount: usdAmount, coin_price_usd: coinprice, address: number, pay_type: "withdraw", withdrawId: transaction, status: "pending", shop_commission_percent, shop_commission_amount, paid_commission, explorer_transaction_link, explorer_address_link, shop_id });
			//Note: Status=pending => Its Update after check API
			let response = {
				status: "success",
				result: "",
				message: "Withdraw request completed!",
			};
			return res.send(response);
		} catch (error) {
			console.error("Send WithdrawRequest Error:", error);
			return res.send({ status: "error", message: error.message || error });
		}
	},
	paykassaSuccess: (req, res) => {
		try {
			console.log("Received Request in Success Paykasssa", req.body);
			return res.redirect(`${Sys.Config.App.baseUrl}/Essentials/index.html`);
		} catch (error) {
			console.error("Paykassa Success API Error :", error);
		}
	},
	paykassaFail: (req, res) => {
		try {
			console.log("......Faile .Paykass..", req.body);
			return res.redirect(`${Sys.Config.App.baseUrl}/Essentials/index.html`);
		} catch (error) {
			console.error("Paykassa Failed API Error :", error);
		}
	},
	ipnConfirmOrder: async (req, res) => {
		try {
			const { private_hash } = req.body;
			console.log("Check ipnConfirmOrder......", private_hash);
			const { error, message, data } = await paykassaSCI.checkOrderIpn(private_hash);
			console.log("Check ipnConfirmOrder......", data);
			if (error) {
				console.error(message);
			} else {
				const {
					shop_id,
					order_id,
					transaction,
					hash,
					currency,
					system,
					address,
					tag,
					partial,
					amount,
				} = data;

				if (partial === "yes") {
					await Sys.App.Services.DepositeHistory.updateData(
						{ $or: [{ order_id: order_id, status: "pending" }, { address: address, status: "pending" }] },
						// invoice_id:transaction,
						{
							confirmOrderHash: hash,
							tag: tag,
							shop_id
						}
					)

					// Handle partial payments if necessary
				}
			}
		} catch (error) {
			console.error("IPN Order Confirm Error :", error);
		}
	},
	ipnConfirmTransactionNotification: async (req, res) => {
		try {
			const { private_hash } = req.body;
			console.log(JSON.stringify(req.body))
			const { error, message, data } = await paykassaSCI.checkTransactionIpn(
				private_hash
			);
			console.log("private_hash", private_hash);
			console.log("Check IPN Data......", data);
			if (error) {
				console.log("Error Check IPN Data....");
				console.error(message);
			} else {
				const { transaction_key, transaction, txid, shop_id, order_id, amount, fee, currency, system, address_from, address, tag, confirmations, required_confirmations, status, static: isStatic, date_update, explorer_address_link, explorer_transaction_link } = data;

				if (status == "yes") {
					// The payment  credited yet
					// Your code...
					// invoice_id:transaction,
					let depositDetail = await Sys.App.Services.DepositeHistory.getOneData({ $or: [{ order_id: order_id, status: "pending" }, { address: address, status: "pending" }, { txid: txid, status: "pending" }] });
					console.log("depositDetail", depositDetail);
					if (depositDetail) {
						if (depositDetail.pay_type === "deposit") {
							let usdAmount = amount;
							let coinprice = amount;
							if (currency != "USD") {
								const pair = `${currency}_USD`;
								const { error, message, data } =
									await PaykassaCurrency.getCurrencyPairs([pair]);
								if (error) {
									console.log("Error getCurrency Price", error);
								} else {
									if (data && data.length > 0) {
										console.log("getCurrencyPairs:-", data)
										coinprice = parseFloat(data[0][pair]);
										usdAmount = coinprice * amount;
										// usdAmount = parseFloat(data[0][pair]);
									}
								}
							}

							var userId = depositDetail.userId;
							if (depositDetail.status == "pending") {
								await Sys.App.Services.DepositeHistory.updateData(
									{ _id: depositDetail.id },
									{
										shop_id,
										fee: parseFloat(fee).toFixed(8),
										userId,
										txid,
										amount,
										depositAmount: usdAmount,
										coin_price_usd: coinprice,
										address_from,
										confirmations,
										required_confirmations,
										address,
										transaction_key,
										status: "success",
										date_update,
										explorer_address_link,
										explorer_transaction_link,
										private_hash: private_hash,
									}
								);
								let userdetail =
									await Sys.App.Services.PlayerServices.getSinglePlayerData({
										_id: depositDetail.userId,
									});
								console.log("userdetail", userdetail);
								if (userdetail) {
									let totalDepositChips = parseFloat(usdAmount).toFixed(8);
									let admin =
										await Sys.App.Services.UserServices.getSingleUserData({
											isSuperAdmin: true,
										});
									console.log("admin:-", admin);
									let transaction = {
										to: userdetail.id,
										from: admin.id,
										chips: totalDepositChips,
										fromRole: "admin",
										action: "add",
										toRole: "player",
									};
									console.log("transaction:-", transaction);
									let response = await Sys.Helper.Poker.Transaction(transaction);
									console.log("response:-", response);
									let resData = {
										status: "success",
										message: req.body.status_text,
										data: {
											userId: userdetail.id,
											main_balance: parseFloat(userdetail.chips).toFixed(8),
										},
									};
									await Sys.Io.to(userdetail.socketId).emit(
										"CoinPaymentIPNEvent",
										resData
									);
								}
							}
						} else if (depositDetail.pay_type === "withdraw") {
							let usdAmount = amount;
							let coinprice = amount;
							if (currency != "USD") {
								const pair = `${currency}_USD`;
								const { error, message, data } =
									await PaykassaCurrency.getCurrencyPairs([pair]);
								if (error) {
									console.log("Error getCurrency Price", error);
								} else {
									if (data && data.length > 0) {
										console.log("getCurrencyPairs:-", data)
										coinprice = parseFloat(data[0][pair]);
										usdAmount = coinprice * amount;
										// usdAmount = parseFloat(data[0][pair]);
									}
								}
							}

							var userId = depositDetail.userId;
							if (depositDetail.status == "pending") {
								await Sys.App.Services.DepositeHistory.updateData(
									{ _id: depositDetail.id },
									{
										shop_id,
										fee: parseFloat(fee).toFixed(8),
										userId,
										txid,
										amount,
										address_from,
										confirmations,
										required_confirmations,
										address,
										transaction_key,
										status: "success",
										date_update,
										explorer_address_link,
										explorer_transaction_link,
										private_hash: private_hash,
									}
								);
								let userdetail =
									await Sys.App.Services.PlayerServices.getSinglePlayerData({
										_id: depositDetail.userId,
									});
								console.log("depositDetail.depositAmount", depositDetail.amount);
								if (userdetail) {
									let totalDepositChips = parseFloat(depositDetail.amount).toFixed(8);
									let admin =
										await Sys.App.Services.UserServices.getSingleUserData({
											isSuperAdmin: true,
										});
									console.log("admin:-", admin);
									let transaction = {
										to: userdetail.id,
										from: admin.id,
										chips: totalDepositChips,
										fromRole: 'admin',
										action: "deduct",
										toRole: 'player'
									}
									console.log("transaction:-", transaction);
									let response = await Sys.Helper.Poker.Transaction(transaction);
									console.log("response:-", response);
									let resData = {
										status: "success",
										message: req.body.status_text,
										data: {
											userId: userdetail.id,
											main_balance: parseFloat(userdetail.chips).toFixed(8),
										},
									};
									await Sys.Io.to(userdetail.socketId).emit(
										"CoinPaymentIPNEvent",
										resData
									);
								}
							}
						}
					}
				} else {
					// The payment is Not credited
					// Your code...
				}
			}
		} catch (error) {
			console.log("IPN Transaction Notification Confirm Error :", error);
		}
	},
	withdrawRequest: async (req, res) => {
		try {
			let { system_name, amount, address, playerId } = req.body;
			playerId = playerId || req.session.web.details.id;
			if (!playerId) {
				console.log("Player token expired. Please re-create a token");
				return res.send({
					status: "error",
					message: "player not found",
				});
			}
			let player = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: playerId });
			if (!player || player instanceof Error) {
				return res.send({ status: 'fail', message: "Player not found" });
			}

			if (parseFloat(player.chips) < parseFloat(amount)) {
				return res.send({ status: 'fail', message: "You Have Insufficient Chips!" });
			}
			if (amount <= 0) {
				return res.send({ status: 'fail', message: "Invalid amount." });
			}
			const getCurrency = await paykassaSCI.getSystemSettingsBySystemName(system_name);
			if (getCurrency.error) {
				return res.send({
					status: "error",
					message: getCurrency.message
						? getCurrency.message
						: getCurrency.error,
				});
			}
			let remainingChips = parseFloat(parseFloat(player.chips) - parseFloat(amount));
			let parentAgent = await Sys.App.Services.UserServices.getSingleUserData({ isSuperAdmin: true });
			let object = {
				playerId: playerId,
				withdrawAmount: amount,
				system_name: system_name,
				address: address,
				currency: getCurrency.data.currency_list[0],
			};
			const withdraw = await Sys.Game.Common.Services.PlayerServices.insertWithdrawData(object);
			if (!withdraw || withdraw instanceof Error) {
				const obj = {
					status: 'failed',
					result: null,
					message: 'Something went wrong. Try again.',
				};
				return res.send(obj)
			}

			await Sys.App.Services.PlayerServices.updatePlayerData({ _id: player._id }, { $inc: { chips: -amount, holdChips: amount } });
			await Sys.Io.to([player.socketId]).emit('OnPlayerChipsUpdate', { playerId: player.id, playersChips: remainingChips });
			const noteDetail = await Sys.App.Services.agentServices.getSingleChipsNote({ 'requestById': parentAgent.id, 'requestToId': withdraw.playerId });
			if (noteDetail == null) {
				await Sys.App.Services.agentServices.insertChipsNoteData({
					requestById: parentAgent.id,
					requestToId: withdraw.playerId,
					note: "deduct",
					type: 'player'
				});
			} else {
				await Sys.App.Services.agentServices.updateChipsNoteData({ '_id': noteDetail._id }, { 'note': 'deposit' });
			}
			const newWithdrawReq = await Sys.Game.Common.Services.PlayerServices.getNewWithdrawCount({ seen: false })
			await Sys.Io.emit('withdrawNotification', { count: newWithdrawReq });
			const obj = { status: 'success', result: null, message: 'Successfully Sent' };
			return res.send(obj)
		} catch (err) {
			console.error("Error in withdrawRequest",err)
			const obj = {
				status: 'failed',
				result: null,
				message: 'Something went wrong. Try again.'
			};
			return res.send(obj)
		}
	},

	/******* paykassa  API  End ***********************************/

}
const generateUniqueOrderId = async () => {
  const timestamp = Date.now();
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const orderId = `py${timestamp}${randomNum}`;
  return orderId;
};


// module.getOrderId = async function () {
// 	try {
// 		let token = Math.random().toString(36).substr(2) + Math.random().toString(36).substr(2);
// 		let txn_id = model.Deposit.findOne({ where: { transaction_id: token } });
// 		if (txn_id.length) {
// 			await module.getOrderId();
// 			token = token;
// 		}			
// 		return token;
// 	} catch (e) {
// 		console.log(" deposit list error data : ", e);
// 		return response.send({ 'status': 'fail', 'message': 'please try again later ' });
// 	}
// };

