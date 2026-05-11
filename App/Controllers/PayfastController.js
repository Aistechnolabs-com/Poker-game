const Sys = require('../../Boot/Sys');
const crypto = require("crypto");
const axios = require("axios");
const dns = require('dns');

module.exports = {
	generateSignature: async function (req, res){
		try {
			let data = req.body.paymentInfo;
			console.log('data', data, typeof(data));
			// let passPhrase = 'maxlvoeudfcj';
			let passPhrase = null;

			// Create parameter string
			let pfOutput = "";
			for (let key in data) {
				if(data.hasOwnProperty(key)){
					if (data[key] !== "") {
						let keyData = (key != "amount") ? data[key].trim() : data[key];
						pfOutput +=`${key}=${encodeURIComponent(keyData).replace(/%20/g, "+")}&`;
					}
				}
			}

			// Remove last ampersand
			let getString = pfOutput.slice(0, -1);
			if (passPhrase !== null) {
				getString +=`&passphrase=${encodeURIComponent(passPhrase.trim()).replace(/%20/g, "+")}`;
			}
			console.log('getString :', getString);

			let signature = crypto.createHash("md5").update(getString).digest("hex");
			console.log('Generated signature :', signature);

			return res.send({'status': 'success', 'data': signature});
		} catch (error) {
			console.error("Catched error in generateSignature :", error);
			return res.send({'status': 'fail', 'data': null});
		}
	},

	createTransaction: async function (req, res){
		try {
			console.log("createTransaction body", req.body);

			let payFastTransation = await Sys.App.Services.paymentService.createPaymentData(req.body);
			console.log("payFastTransation", payFastTransation);
			if(payFastTransation && !(payFastTransation instanceof Error)){
				return res.send({ status: "success" });
			}
			else{
				return res.send({'status': 'fail'});
			}
		} catch (error) {
			console.error("Catched error in createTransaction :", error);
			return res.send({'status': 'fail'});
		}
	},

	payFastNotify: async function (req, res) {
		try {
			console.log('payFastNotify body', req.body, typeof(req.body));

			let payFastTransaction = await Sys.App.Services.paymentService.getOnePaymentData({
				m_payment_id: req.body.m_payment_id,
				playerId: req.body.custom_str2
			});
			console.log("payFastTransaction", payFastTransaction);
			if(payFastTransaction){
				let testingMode = true;
				let payFastCreds = Sys.Config.PayFastCred;
				if(payFastCreds && payFastCreds.environment && payFastCreds.environment == "production"){
					testingMode = false;
				}

				const pfHost = testingMode ? "sandbox.payfast.co.za" : "www.payfast.co.za";

				const pfData = JSON.parse(JSON.stringify(req.body));
				console.log('pfData', pfData);

				let pfParamString = "";
				for (let key in pfData) {
					if(pfData.hasOwnProperty(key) && key !== "signature"){
						pfParamString +=`${key}=${encodeURIComponent(pfData[key].trim()).replace(/%20/g, "+")}&`;
					}
				}

				// Remove last ampersand
				pfParamString = pfParamString.slice(0, -1);

				// Valid Signature
				const pfValidSignature = async (pfData, pfParamString, pfPassphrase = null ) => {
					// Calculate security signature
					let tempParamString = '';
					if (pfPassphrase !== null) {
						pfParamString +=`&passphrase=${encodeURIComponent(pfPassphrase.trim()).replace(/%20/g, "+")}`;
					}

					const signature = crypto.createHash("md5").update(pfParamString).digest("hex");
					return pfData['signature'] === signature;
				};

				// let passPhrase = 'maxlvoeudfcj';

				// ipLookup
				async function ipLookup(domain){
					return new Promise((resolve, reject) => {
						dns.lookup(domain, {all: true}, (err, address, family) => {
							if(err) {
								reject(err);
							} else {
								const addressIps = address.map(function (item) {
									return item.address;
								});
								resolve(addressIps);
							}
						});
					});
				}

				const pfValidIP = async (req) => {
					const validHosts = [
						'www.payfast.co.za',
						'sandbox.payfast.co.za',
						'w1w.payfast.co.za',
						'w2w.payfast.co.za'
					];

					let validIps = [];
					// const pfIp = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
					const pfIp = (req.headers['x-forwarded-for'] || req.connection.remoteAddress || '').split(',')[0].trim();

					try {
						for(let key in validHosts) {
							const ips = await ipLookup(validHosts[key]);
							validIps = [...validIps, ...ips];
						}
					} catch(err) {
						console.error(err);
					}

					const uniqueIps = [...new Set(validIps)];
					console.log("uniqueIps", uniqueIps);
					console.log("pfIp", pfIp);

					if (uniqueIps.includes(pfIp)) {
						return true;
					}
					return false;
				};

				const pfValidPaymentData = async ( cartTotal, pfData ) => {
					return Math.abs(parseFloat(cartTotal) - parseFloat(pfData['amount_gross'])) <= 0.01;
				};

				const pfValidServerConfirmation = async (pfHost, pfParamString) => {
					const result = await axios.post(`https://${pfHost}/eng/query/validate`, pfParamString)
						.then((res) => {
							return res.data;
						})
						.catch((error) => {
							console.error(error);
						});
					return result === 'VALID';
				};

				let cartTotal = pfData.amount_gross;

				// Final Step
				const check1 = await pfValidSignature(pfData, pfParamString);
				console.log('--------- check1 ---------', check1);
				const check2 = await pfValidIP(req);
				console.log('--------- check2 ---------', check2);
				const check3 = await pfValidPaymentData(cartTotal, pfData);
				console.log('--------- check3 ---------', check3);
				const check4 = await pfValidServerConfirmation(pfHost, pfParamString);
				console.log('--------- check4 ---------', check4);

				if(check1 && check2 && check3 && check4) {
					// All checks have passed, the payment is successful
					console.log('All checks have passed, the payment is successful');
					// isPaymentDone = true;
					// isDefaultUser = await Sys.App.Services.paymentService.createPaymentData(req.body);

					let admin = await Sys.App.Services.UserServices.getSingleUserData({ isSuperAdmin: true });
					console.log("admin", admin);
					let transaction = {
						to: req.body.custom_str2,
						from: admin.id,
						chips: parseFloat(payFastTransaction.custom_str1).toFixed(8),
						fromRole: 'admin',
						action: 'add',
						toRole: 'player'
					}
					console.log("transaction", transaction);
					let response = await Sys.Helper.Poker.Transaction(transaction);
					console.log("response", response);
					let updatePayFast = await Sys.App.Services.paymentService.updateOnePaymentData({_id: payFastTransaction.id}, req.body);
					console.log("updatePayFast", updatePayFast);
				} else {
					// Some checks have failed, check payment manually and log for investigation
					console.log('Some checks have failed, check payment manually and log for investigation');
					// isPaymentDone = false;
				}
			}
			else{
				console.log("transaction not found");
			}
		} catch (error) {
			console.error("Catched error in payFastNotify :", error);
		}
	},

	checkPreviousPayment: async function (req, res) {
		try {
			let transaction = await Sys.App.Services.paymentService.getOnePaymentData({
				m_payment_id: req.body.m_payment_id,
				playerId: req.body.playerId
			});
			if(transaction && !(transaction instanceof Error)){
				if(transaction.payment_status == "COMPLETE"){
					return res.send({status: 'success', isPaymentDone: true});
				}
				else{
					return res.send({status: 'fail'});
				}
			}
			else{
				return res.send({status: 'fail'});
			}
		} catch (error) {
			console.error("Catched error in checkPreviousPayment :", error);
			return res.send({'status': 'fail', 'data': null});
		}
	},

	payFastCancel: async function (req, res) {
		try {
			console.log('payFastCancel request', req);

			// redirect on Payment Page 
			return res.redirect('/Essentials/payfast.html');
		} catch (error) {
			console.error("Catched error in payFastCancel :", error);
			return res.redirect('/Essentials/payfast.html');
		}
	},

	// Payment List for Admin Side Front end
	payment: async function (req, res) {
		try {
			let data = {
				App: Sys.Config.App.details,
				Agent: req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
				paymentActive: 'active'
			};

			console.log("data", data);
			return res.render('payment', data);
		}
		catch (e) {
			console.error("Error in payment :", e);
			req.flash('error','Error Loading PayFast History');
			return res.redirect('/admin');
		}
	},

	// Payment List for Admin Side Front end
	getpaymentDetails: async function (req, res) {
		try {
			let start = parseInt(req.query.start);
			let length = parseInt(req.query.length);
			let search = req.query.search.value;
			console.log(req.params.id);
			let query = {};

			if (search != '') {
				query = { name_first: { $regex: '.*' + search + '.*' } };
			} else {
				query = { };
			}

			let paymentDataCount = await Sys.App.Services.paymentService.getPaymentCount(query);
			let data = await Sys.App.Services.paymentService.getPaymentDatatable(query, length, start);
			let obj = {
				'draw': req.query.draw,
				'recordsTotal': paymentDataCount,
				'recordsFiltered': paymentDataCount,
				'data': data
			};
			return res.send(obj);
		} catch (e) {
			console.error("Error in getpaymentDetails :", e);
			req.flash('error', 'Error in Get payment Details');
			return res.send({
				'draw': req.query.draw,
				'recordsTotal': 0,
				'recordsFiltered': 0,
				'data': []
			});
		}
	},

	getMechantKeys: async function (req, res) {
		try {
			let payFastCreds = Sys.Config.PayFastCred;
			console.log("payFastCreds", payFastCreds);

			if(payFastCreds && payFastCreds.environment){
				return res.send({
					status: "success",
					result: payFastCreds[payFastCreds.environment],
					env: payFastCreds.environment,
					message: "PayFast Merchant Keys",
					statuscode: 200
				});
			}
			else{
				return res.send({
					status: "fail",
					result: null,
					message: "Account is not setup",
					statuscode: 404
				});
			}
		} catch (error) {
			console.error("Error in getMechantKeys :", error);
			return res.send({
				status: "fail",
				result: null,
				message: "Server Error",
				statuscode: 500
			});
		}
	}
}