const Sys = require('../../../Boot/Sys');
const iap = require('in-app-purchase');
// const moment = require('moment');

iap.config({
	googlePublicKeyStrLive: process.env.GOOGLE_PUBLIC_KEY,
	applePassword: process.env.APPLE_PASSWORD,
	// test: true, // For Apple and Googl Play to force Sandbox validation only
	verbose: true // Output debug logs to stdout stream
});

module.exports = {

	availablePromocode: async function(socket, data){
		try {
			let promocode = await Sys.Game.Common.Services.PromocodeServices.getByData({status: 'Active', usage_limit:{$gt: 0}, $and:[{start_date:{$lte:new Date()}},{end_date:{$gte:new Date()}}]});
			if(promocode.length > 0){
				return {
					status: 'success',
					result: promocode,
					message: "Promocode Found",
					statusCode: 200
				}
			}
			return {
				status: 'fail',
				result: null,
				message: 'No Promocode available at this moment.',
				statusCode: 400
			}
		} catch(e){
			console.log('Error in AvailablePromocode :', e);
		}
	},

	availableInAppPurchase: async function(socket, data){
		try {
			// let inAppPurchase = await Sys.Game.Common.Services.InAppPurchaseServices.getByData({$and:[{start_date:{$lte:new Date()}},{end_date:{$gte:new Date()}}]});
			let inAppPurchase = await Sys.Game.Common.Services.InAppPurchaseServices.getByData({status: 'active'});
			// console.log("inapp-------------------------->",inAppPurchase);
			if(inAppPurchase.length > 0){
				let allInAppPurchase = [];
				for(let i = 0; i < inAppPurchase.length; i++ ) {
					let date = new Date();
					if((inAppPurchase[i].start_date <= date && inAppPurchase[i].end_date >= date && inAppPurchase[i].purchase_type == 'special' ) || inAppPurchase[i].purchase_type == 'normal' ){
						allInAppPurchase.push(inAppPurchase[i]);
					}
				}
				console.log(allInAppPurchase);
				return {
					status: 'success',
					result: allInAppPurchase,
					message: "InAppPurchase Found",
					statusCode: 200
				}
			}
			return {
				status: 'fail',
				result: null,
				message: 'No InAppPurchase available at this moment.',
				statusCode: 400
			}
		} catch(e) {
			console.log('Error in AvailableInAppPurchase :', e);
		}
	},

	checkPromocode: async function(socket, data){
		try {
			let promocode = await Sys.Game.Common.Services.PromocodeServices.getSingleData({code: data.promocode});
			if(promocode){
				let date = new Date();
				let startDate = promocode.start_date;
				let endDate = promocode.end_date;
				// let gameUsageLimit = promocode.usage_limit;
				let usedCount = await Sys.Game.Common.Services.PromocodeHistoryServices.getCount({player: data.playerId});
				// console.log("date======>",moment(date).format('DD/MM/YY, HH:mm a'),moment(startDate).format('DD/MM/YY, HH:mm a'),moment(endDate).format('DD/MM/YY, HH:mm a'));
				if(date >= startDate && date <= endDate && promocode.usage_limit > 0){
					if(data.price < promocode.min_transaction){
						return {
							status: 'fail',
							result: null,
							message: 'Minimum Transaction value of ' + promocode.min_transaction + ' is Required! ',
							statusCode: 401
						}
					} else if(usedCount > promocode.individual_usage_limit) {
						return {
							status: 'fail',
							result: null,
							message: 'You have already used this promocode! ',
							statusCode: 401
						}
					}
					return {
						status: 'success',
						result: null,
						message: 'Promocode is Valid',
						statusCode: 200
					}
				} else {
					return {
						status: 'fail',
						result: null,
						message: 'Promocode is Expired!',
						statusCode: 401
					}
				}
			}
			return {
				status: 'fail',
				result: null,
				message: 'Invalid Promocode!',
				statusCode: 401
			}
		} catch(e) {
			console.log('Error in checkPromocode :', e);
		}
	},

	verifyInApp: async function(socket, data){
		try {
			/* let receiptData = { availableToPurchase: 'True',
			receipt: '{"Store":"GooglePlay","TransactionID":"GPA.3346-4068-8992-09463","Payload":"{\\"json\\":\\"{\\\\\\"orderId\\\\\\":\\\\\\"GPA.3346-4068-8992-09463\\\\\\",\\\\\\"packageName\\\\\\":\\\\\\"com.erwin.fruitMountain\\\\\\",\\\\\\"productId\\\\\\":\\\\\\"100diamonds\\\\\\",\\\\\\"purchaseTime\\\\\\":1546076845945,\\\\\\"purchaseState\\\\\\":0,\\\\\\"developerPayload\\\\\\":\\\\\\"{\\\\\\\\\\\\\\"developerPayload\\\\\\\\\\\\\\":\\\\\\\\\\\\\\"\\\\\\\\\\\\\\",\\\\\\\\\\\\\\"is_free_trial\\\\\\\\\\\\\\":false,\\\\\\\\\\\\\\"has_introductory_price_trial\\\\\\\\\\\\\\":false,\\\\\\\\\\\\\\"is_updated\\\\\\\\\\\\\\":false}\\\\\\",\\\\\\"purchaseToken\\\\\\":\\\\\\"bbfnnjailgnocloaimhpkhgi.AO-J1Ox9bx5F9FDOZwblQKNUnwPQB8G5F0E7b1yLYTxei5-tBUK8PJa_MZlRUYRDkPBV3tPL4DpdKtsv8e6joXsLD11Ppsv6Wu1b9BOVp3l6U6dRGOsKiRoxiyMnj9c57EapMPWbsC27\\\\\\"}\\",\\"signature\\":\\"R0jv1RqkhYqUGYBtDOAhkQ5GGMKm6rWVNq4UzEvyUj+LmM9EM9T5eCxUdOL2gQ7VUODSB+UMBTkCmvp7eZl\\\\/n4gJkCGyU6lI3xOBJnx7Z19vFQh86+yR9aWc5q4rpmGjALAEaC+JxVgwbl1ZFmAt\\\\/F+LgrQ0yhtERGwWxp7jcfcgPFswkzgDGurzOMu7BwMv9JjzQsXz5GN+OYNoMH2aJtvePPsV\\\\/TBUwkk0dM1h9Ff3k7u\\\\/WmLV5fPiM7T\\\\/CSUyoe+HHVDstYr9cVjn7dIHyLqmNph2yVLR\\\\/veizxj0n6q3fVrakXXvUB65BBp8uuwDJOe3FVL9ZPB29KeWvkwHDg==\\",\\"skuDetails\\":\\"{\\\\\\"productId\\\\\\":\\\\\\"100diamonds\\\\\\",\\\\\\"type\\\\\\":\\\\\\"inapp\\\\\\",\\\\\\"price\\\\\\":\\\\\\"₹ 250.00\\\\\\",\\\\\\"price_amount_micros\\\\\\":250000000,\\\\\\"price_currency_code\\\\\\":\\\\\\"INR\\\\\\",\\\\\\"title\\\\\\":\\\\\\"100diamonds (Fruit Mountain)\\\\\\",\\\\\\"description\\\\\\":\\\\\\"Buy 100 Diamonds\\\\\\"}\\",\\"isPurchaseHistorySupported\\":true}"}',
			transactionID: 'GPA.3346-4068-8992-09463',
			isoCurrencyCode: 'INR',
			localizedDescription: 'Buy 100 Diamonds',
			localizedPrice: '250',
			localizedPriceString: '₹ 250.00',
			localizedTitle: '100diamonds (Fruit Mountain)' } */

			/* let receiptData = { availableToPurchase: true,
			receipt: '{"Store":"GooglePlay","TransactionID":"GPA.3381-6955-4991-84203","Payload":"{\\"json\\":\\"{\\\\\\"orderId\\\\\\":\\\\\\"GPA.3381-6955-4991-84203\\\\\\",\\\\\\"packageName\\\\\\":\\\\\\"com.mopik.swisspokernew\\\\\\",\\\\\\"productId\\\\\\":\\\\\\"chipsonelakh\\\\\\",\\\\\\"purchaseTime\\\\\\":1549361596041,\\\\\\"purchaseState\\\\\\":0,\\\\\\"developerPayload\\\\\\":\\\\\\"{\\\\\\\\\\\\\\"developerPayload\\\\\\\\\\\\\\":\\\\\\\\\\\\\\"\\\\\\\\\\\\\\",\\\\\\\\\\\\\\"is_free_trial\\\\\\\\\\\\\\":false,\\\\\\\\\\\\\\"has_introductory_price_trial\\\\\\\\\\\\\\":false,\\\\\\\\\\\\\\"is_updated\\\\\\\\\\\\\\":false}\\\\\\",\\\\\\"purchaseToken\\\\\\":\\\\\\"aidfaffhpbhbchimeodnickc.AO-J1OwPgMwfl9q8ndmdzj65mIRTPtirrnirxOsf6ZTZErXlVnXQwIbhITrhA-NqAucxM_nAd-Z3WHCztMF-D8mt-8zJSWrDhqIi8CqwMFH0XrhZ7mDiaXQp-m580Clqz4MOwoyNrupw\\\\\\"}\\",\\"signature\\":\\"OQvRThGk6ZFxU+Dqpj4D4T7NU86NXd68lPXCtfZ7YLD3t9qubb69u7Hpj7BgeC+PYMqr3DHtdovUoQFeUxgFSLvhefitutqPm36G+6NBDBFBs1K4R13CoX\\\\/oJKBga1R\\\\/ooLFt1xyyGLylCZjD40AuRL9vhmy2EpGF8fgfrqcBwdJm71Zreu+9UjaZAmEjPJyd4bh3\\\\/2R4sBL0Zw7HspS3zL6rAQHRULn6+w7jUEr3kJclLYgZb1R8xy9GE8mdP8ViT\\\\/L+QSO9J7VmJPAQekVUR4Ix4\\\\/pLJLVAmSRQiFyDqt0NaTeOoaTyk+QLOO+YGHUTGEvKLbfvYDdLqcAF35YXQ==\\",\\"skuDetails\\":\\"{\\\\\\"productId\\\\\\":\\\\\\"chipsonelakh\\\\\\",\\\\\\"type\\\\\\":\\\\\\"inapp\\\\\\",\\\\\\"price\\\\\\":\\\\\\"₹ 85.00\\\\\\",\\\\\\"price_amount_micros\\\\\\":85000000,\\\\\\"price_currency_code\\\\\\":\\\\\\"INR\\\\\\",\\\\\\"title\\\\\\":\\\\\\"100000 chips (Macau)\\\\\\",\\\\\\"description\\\\\\":\\\\\\"Buy 100000 chips\\\\\\"}\\",\\"isPurchaseHistorySupported\\":true}"}',
			transactionID: 'GPA.3381-6955-4991-84203',
			isoCurrencyCode: 'INR',
			localizedDescription: 'Buy 100000 chips',
			localizedPrice: 85,
			localizedPriceString: '₹ 85.00',
			localizedTitle: '100000 chips (Macau)',
			playerId: '5c592cb750b642124a996f08',
			price: 1,
			chips: 10000 }; */

			let receiptData = data;
			// console.log("receipt data", receiptData.receipt);
			// console.log("receipt player id", receiptData.playerId)

			await iap.setup();
			let purchaseResponseData = await iap.validate(receiptData.receipt);

			if (await iap.isValidated(purchaseResponseData)) {
				let purchaseData = await iap.getPurchaseData(purchaseResponseData);

				// check already existed transaction
				let inAppPurchaseCount = await Sys.Game.Common.Services.PlayerCashTransactionServices.getCount({transactionNumber: receiptData.transactionID });
				console.log("count--",inAppPurchaseCount);
				if(inAppPurchaseCount >= 1){
					return {
						status: 'fail',
						result: null,
						message: 'Invalid Purchase! This Transaction already Redeemed.',
						statusCode: 400
					}
				}

				// add chips without promocode offer chips
				let player = await Sys.Game.Common.Services.PlayerServices.getById(data.playerId);
				let inAppPurchase = await Sys.Game.Common.Services.InAppPurchaseServices.getSingleData({in_app_purchase_id: purchaseData[0].productId });
				await  Sys.Game.Common.Services.PlayerServices.updatePlayerData({_id: data.playerId},{chips: (player.chips + inAppPurchase.chips ) });

				await Sys.Game.Common.Services.PlayerCashTransactionServices.insertData({
					'playerId': data.playerId,
					// 'userName': data.username,
					'chips': inAppPurchase.chips,
					'cash': inAppPurchase.price,
					'message': 'Payment through In-App Purchase',
					'transactionNumber': receiptData.transactionID,
					'beforeBalance': player.chips,
					'afterBalance': parseFloat( player.chips + parseFloat(inAppPurchase.chips) ),
					'status': 'Paid'
				});

				await Sys.Game.Common.Services.playerChipsCashHistoryServices.insertChipsData({
					'playerId': data.playerId,
					'userName': player.username,
					'chips': inAppPurchase.chips,
					'cash': inAppPurchase.price,
					'message': 'Payment through In-App Purchase',
					'transactionNumber': receiptData.transactionID,
					'beforeBalance': player.chips,
					'afterBalance': parseFloat( player.chips + parseFloat(inAppPurchase.chips) ),
					'status': 'Paid'
				});

				// update total bought chips in settings Model
				let settings = await Sys.Game.Common.Services.InAppPurchaseServices.getSingleSettingsData({});
				await  Sys.Game.Common.Services.InAppPurchaseServices.updateSettingsData({_id: settings._id}, { chipsBought: (settings.chipsBought + inAppPurchase.chips ) });

				// Now check for promocode and if promocode is valid then store data into promocdeHistory collection

				if(data.promocode){
					let promocode = await Sys.Game.Common.Services.PromocodeServices.getSingleData({code: data.promocode});

					if(promocode){
						let date = new Date();
						let startDate = promocode.start_date;
						let endDate = promocode.end_date;
						// console.log("date======>",moment(date).format('DD/MM/YY, HH:mm a'),moment(startDate).format('DD/MM/YY, HH:mm a'),moment(endDate).format('DD/MM/YY, HH:mm a'));
						if(date >= startDate && date <= endDate){
							// console.log("purchased id before", purchaseData[0].productId)
							// let inAppPurchase = await Sys.Game.Common.Services.InAppPurchaseServices.getSingleData({in_app_purchase_id: purchaseData[0].productId });

							if(inAppPurchase.price >= promocode.min_transaction){ 
								let usedCount = await Sys.Game.Common.Services.PromocodeHistoryServices.getCount({player: data.playerId});
								console.log("promocode usee====>", usedCount);
								if(usedCount < promocode.individual_usage_limit){
									let offerdChips = eval( parseFloat( (inAppPurchase.chips / promocode.offer)*100  ).toFixed(2) );
									if(offerdChips >= promocode.maximum_offer){
										offerdChips = promocode.maximum_offer;
									}
									await Sys.Game.Common.Services.PromocodeHistoryServices.insertData({
										'player': data.playerId,
										'promocode': promocode.id,
										'transactionNumber': receiptData.transactionID,
										'offeredChips': offerdChips
									});
									await Sys.Game.Common.Services.PromocodeServices.updateData({_id: promocode._id},{ $inc: {usage_limit: -1} });

									return {
										status: 'success',
										message: 'Promocode applied Successfully.You will get extra ' + offerdChips + ' Chips After successfully fulfilling all the conditions.'
									}
								}
								return {
									status: 'fail',
									result: null,
									message: 'You have already used this promocode!, so will not get extra chips ,you have got specified chips in the package.',
									statusCode: 401
								}
							}
							return {
								status: 'fail',
								result: null,
								message: 'Minimum Transaction of ' + promocode.min_transaction +  ' is required!,  so will not get extra chips ,you have got specified chips in the package.',
								statusCode: 401
							}
						} else {
							return {
								status: 'fail',
								result: null,
								message: 'Promocode is Expired!,  so will not get extra chips ,you have got specified chips in the package.',
								statusCode: 401
							}
						}
					}
					return {
						status: 'fail',
						result: null,
						message: 'Invalid Promocode!, so will not get extra chips ,you have got specified chips in the package.',
						statusCode: 401
					}
				}

				return {
					status: 'success',
					result:{
						totalChips: ( player.chips + inAppPurchase.chips)
					}, 
					message: 'Chips Successfully Added.', 
				}
			}
			return {
				status: 'fail',
				result: null,
				message: 'Invalid Purchase!',
				statusCode: 400
			}
		} catch (error) {
			console.log(error);
			Sys.Log.info('Error in VerifyInApp  : ' + error);
			return {
				status: 'fail',
				result: error,
				message: 'Invalid Purchase!',
				statusCode: 400
			}
		}
	},

	/*VerifyInApp: async function(socket, data){
		try {

				let receiptData = { availableToPurchase: 'True',
				receipt: '{"Store":"GooglePlay","TransactionID":"GPA.3346-4068-8992-09463","Payload":"{\\"json\\":\\"{\\\\\\"orderId\\\\\\":\\\\\\"GPA.3346-4068-8992-09463\\\\\\",\\\\\\"packageName\\\\\\":\\\\\\"com.erwin.fruitMountain\\\\\\",\\\\\\"productId\\\\\\":\\\\\\"100diamonds\\\\\\",\\\\\\"purchaseTime\\\\\\":1546076845945,\\\\\\"purchaseState\\\\\\":0,\\\\\\"developerPayload\\\\\\":\\\\\\"{\\\\\\\\\\\\\\"developerPayload\\\\\\\\\\\\\\":\\\\\\\\\\\\\\"\\\\\\\\\\\\\\",\\\\\\\\\\\\\\"is_free_trial\\\\\\\\\\\\\\":false,\\\\\\\\\\\\\\"has_introductory_price_trial\\\\\\\\\\\\\\":false,\\\\\\\\\\\\\\"is_updated\\\\\\\\\\\\\\":false}\\\\\\",\\\\\\"purchaseToken\\\\\\":\\\\\\"bbfnnjailgnocloaimhpkhgi.AO-J1Ox9bx5F9FDOZwblQKNUnwPQB8G5F0E7b1yLYTxei5-tBUK8PJa_MZlRUYRDkPBV3tPL4DpdKtsv8e6joXsLD11Ppsv6Wu1b9BOVp3l6U6dRGOsKiRoxiyMnj9c57EapMPWbsC27\\\\\\"}\\",\\"signature\\":\\"R0jv1RqkhYqUGYBtDOAhkQ5GGMKm6rWVNq4UzEvyUj+LmM9EM9T5eCxUdOL2gQ7VUODSB+UMBTkCmvp7eZl\\\\/n4gJkCGyU6lI3xOBJnx7Z19vFQh86+yR9aWc5q4rpmGjALAEaC+JxVgwbl1ZFmAt\\\\/F+LgrQ0yhtERGwWxp7jcfcgPFswkzgDGurzOMu7BwMv9JjzQsXz5GN+OYNoMH2aJtvePPsV\\\\/TBUwkk0dM1h9Ff3k7u\\\\/WmLV5fPiM7T\\\\/CSUyoe+HHVDstYr9cVjn7dIHyLqmNph2yVLR\\\\/veizxj0n6q3fVrakXXvUB65BBp8uuwDJOe3FVL9ZPB29KeWvkwHDg==\\",\\"skuDetails\\":\\"{\\\\\\"productId\\\\\\":\\\\\\"100diamonds\\\\\\",\\\\\\"type\\\\\\":\\\\\\"inapp\\\\\\",\\\\\\"price\\\\\\":\\\\\\"₹ 250.00\\\\\\",\\\\\\"price_amount_micros\\\\\\":250000000,\\\\\\"price_currency_code\\\\\\":\\\\\\"INR\\\\\\",\\\\\\"title\\\\\\":\\\\\\"100diamonds (Fruit Mountain)\\\\\\",\\\\\\"description\\\\\\":\\\\\\"Buy 100 Diamonds\\\\\\"}\\",\\"isPurchaseHistorySupported\\":true}"}',
				transactionID: 'GPA.3346-4068-8992-09463',
				isoCurrencyCode: 'INR',
				localizedDescription: 'Buy 100 Diamonds',
				localizedPrice: '250',
				localizedPriceString: '₹ 250.00',
				localizedTitle: '100diamonds (Fruit Mountain)' }

			console.log("purchaseToken", JSON.parse( JSON.parse ( JSON.parse(receiptData.receipt).Payload ).json ).purchaseToken );
			console.log("signature" , JSON.parse( JSON.parse(receiptData.receipt).Payload ).signature );
			let receipt = {
					packageName: 'com.erwin.fruitMountain',
					productId: '100diamonds',
					purchaseToken: 'bbfnnjailgnocloaimhpkhgi.AO-J1Ox9bx5F9FDOZwblQKNUnwPQB8G5F0E7b1yLYTxei5-tBUK8PJa_MZlRUYRDkPBV3tPL4DpdKtsv8e6joXsLD11Ppsv6Wu1b9BOVp3l6U6dRGOsKiRoxiyMnj9c57EapMPWbsC27',
					subscription: false
			}
			
			let rrData ={
					packageName: 'com.erwin.fruitMountain',
					productId: '100diamonds',
					purchaseToken: 'bbfnnjailgnocloaimhpkhgi.AO-J1Ox9bx5F9FDOZwblQKNUnwPQB8G5F0E7b1yLYTxei5-tBUK8PJa_MZlRUYRDkPBV3tPL4DpdKtsv8e6joXsLD11Ppsv6Wu1b9BOVp3l6U6dRGOsKiRoxiyMnj9c57EapMPWbsC27',
					subscription: false,

			}

			var receiptFinal = {
					data: rrData,
					signature: "R0jv1RqkhYqUGYBtDOAhkQ5GGMKm6rWVNq4UzEvyUj+LmM9EM9T5eCxUdOL2gQ7VUODSB+UMBTkCmvp7eZl/n4gJkCGyU6lI3xOBJnx7Z19vFQh86+yR9aWc5q4rpmGjALAEaC+JxVgwbl1ZFmAt/F+LgrQ0yhtERGwWxp7jcfcgPFswkzgDGurzOMu7BwMv9JjzQsXz5GN+OYNoMH2aJtvePPsV/TBUwkk0dM1h9Ff3k7u/WmLV5fPiM7T/CSUyoe+HHVDstYr9cVjn7dIHyLqmNph2yVLR/veizxj0n6q3fVrakXXvUB65BBp8uuwDJOe3FVL9ZPB29KeWvkwHDg=="
			}


			await iap.setup();
			let purchaseResponseData =await iap.validate(receiptData.receipt);
			if (await iap.isValidated(purchaseResponseData)) {
					//console.log("success",purchaseResponseData);
					let purchaseData = iap.getPurchaseData(purchaseResponseData);
					//console.log("purchased data===>",purchaseData);
					if(data.promocode){
						let promocode = await Sys.Game.Common.Services.PromocodeServices.getSingleData({code: data.promocode});
						
						if(promocode){
							let date = new Date();
							let startDate = promocode.start_date;
							let endDate = promocode.end_date;
							//console.log("date======>",moment(date).format('DD/MM/YY, HH:mm a'),moment(startDate).format('DD/MM/YY, HH:mm a'),moment(endDate).format('DD/MM/YY, HH:mm a'));
							if(date >= startDate && date <= endDate){
								//console.log("purchased id before", purchaseData[0].productId)
								let inAppPurchase = await Sys.Game.Common.Services.InAppPurchaseServices.getSingleData({in_app_purchase_id: purchaseData[0].productId });
								//console.log("in App purchase Data=====>", inAppPurchase);
								if(inAppPurchase.price >= promocode.min_transaction){ //1099 from in app purchase package
									let usedCount = await Sys.Game.Common.Services.PromocodeHistoryServices.getCount({player: data.playerId});
									console.log("promocode usee====>", usedCount);
									if(usedCount < promocode.individual_usage_limit){
										
										let offerdChips = parseInt( (inAppPurchase.chips / promocode.offer)*100  );
										if(offerdChips >= promocode.maximum_offer){
											offerdChips = promocode.maximum_offer;
										}
										await Sys.Game.Common.Services.PromocodeHistoryServices.insertData({
											'player': data.playerId,
											'promocode': promocode.id, 
										});
										await Sys.Game.Common.Services.PromocodeServices.updateData({_id: promocode._id},{ $inc: {usage_limit: -1}  });
										return {
											status: 'success',
											result: {
												cash : '0',
											},
											message: 'Promocode applied Successfully.You have got extra ' +offerdChips+ ' Chips', 
										}
									}
									return {
										status: 'fail',
										result: null,
										message: 'You have already used this promocode!',
										statusCode: 401
									}
								}
								return {
									status: 'fail',
									result: null,
									message: 'Minimum Transaction of ' + promocode.min_transaction +  ' is required!',
									statusCode: 401
								}
								
							}else{
								return {
									status: 'fail',
									result: null,
									message: 'Promocode is Expired!',
									statusCode: 401
								}
							}
						}
						return {
							status: 'fail',
							result: null,
							message: 'Invalid Promocode!',
							statusCode: 401
						}
					}
				
			}
			return {
				status: 'fail',
				result: null,
				message: 'Invalid Purchase!',
				statusCode: 400
			}
	
		} catch (error) {
			console.log(error);
			Sys.Log.info('Error in VerifyInApp  : ' + error);
			return {
				status: 'fail',
				result: error,
				message: 'Invalid Purchase!',
				statusCode: 400
			}
		}
	},*/


}
