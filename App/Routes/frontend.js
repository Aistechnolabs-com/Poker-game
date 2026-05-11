'use strict';

var express = require('express')
  , router = express.Router()
var Sys = require('../../Boot/Sys');


// Load Controllers  
//var mycont = require('../controllers/mycontroller');
router.get('/web', Sys.App.Controllers.PlayerController.loadWebPage);
router.get('/webRegister',Sys.App.Controllers.PlayerController.loadWebPageLogin);
router.post('/web/register', Sys.App.Controllers.PlayerController.webPlayerRegister);
router.post('/web/login', Sys.App.Controllers.PlayerController.webPlayerLogin);
router.get('/web/logout', Sys.App.Controllers.PlayerController.webPlayerLogout);
router.post('/identifiertoken', Sys.App.Controllers.PlayerController.identifiertoken);
  


/**
 * Routers for Essentials
 */
// router.get('/essentials', Sys.App.Controllers.PlayerController.loadEssentialsPage);
router.get('/essentials/:token', Sys.App.Controllers.PlayerController.authHTMLToken);
router.post('/updateAccountNumber',Sys.App.Middlewares.Frontend.Authenticate, Sys.App.Controllers.PlayerController.updateAccountNumber);
router.get('/checkPreviousReqStatus',Sys.App.Middlewares.Frontend.Authenticate, Sys.App.Controllers.PlayerController.checkPreviousDepositReqStatus);
router.post('/uploadDepositReceipt',Sys.App.Middlewares.Frontend.Authenticate, Sys.App.Controllers.PlayerController.uploadDepositReceipt);
router.post('/playerChangePassword',Sys.App.Middlewares.Frontend.Authenticate, Sys.App.Controllers.PlayerController.playerChangePassword);
router.get('/getCoins', Sys.App.Controllers.RequestController.getCoinsInfo);
router.get('/getDepositAddress', Sys.App.Controllers.RequestController.getDepositAddress);
router.post('/postWithdraw', Sys.App.Controllers.RequestController.withdraw);
router.get("/pay/getcurrency",Sys.App.Middlewares.Frontend.Authenticate,Sys.App.Controllers.RequestController.getPaykassaCurrencyList)
// router.post('/getDepositStatus', Sys.App.Controllers.RequestController.depositResponse);
// router.post('/postDeposit',Sys.App.Middlewares.Frontend.Authenticate, Sys.App.Controllers.RequestController.deposit);
// router.post('/withdrawRequest',Sys.App.Middlewares.Frontend.Authenticate, Sys.App.Controllers.RequestController.withdrawRequest);
// router.post("/send/withdrawrequest",Sys.App.Middlewares.Frontend.Authenticate,Sys.App.Middlewares.Validator.sendWithdrawRequest,Sys.App.Controllers.RequestController.sendWithdrawRequest)    // crypto withdrawal
// router.post("/confirm_order",Sys.App.Controllers.RequestController.ipnConfirmOrder);
// router.post("/confirm_transaction_notification",Sys.App.Controllers.RequestController.ipnConfirmTransactionNotification);
router.get("/success",Sys.App.Controllers.RequestController.paykassaSuccess);
router.get("/fail",Sys.App.Controllers.RequestController.paykassaFail);


/**
 * Close Essentials
*/
router.get("/tab/close",Sys.App.Controllers.PlayerController.closeEssentials)
/**
 * Routers for Payfast
 */
router.get('/getPayfastMerchantKeys', Sys.App.Middlewares.Frontend.Authenticate, Sys.App.Controllers.PayfastController.getMechantKeys);

router.post('/generateSignature',Sys.App.Middlewares.Frontend.Authenticate, Sys.App.Controllers.PayfastController.generateSignature);
router.post('/createTransaction', Sys.App.Middlewares.Frontend.Authenticate, Sys.App.Controllers.PayfastController.createTransaction);

router.post('/notify_url', Sys.App.Controllers.PayfastController.payFastNotify);
router.post('/checkPreviousPayment', Sys.App.Controllers.PayfastController.checkPreviousPayment);
router.get('/cancel_url', Sys.App.Controllers.PayfastController.payFastCancel);
router.post('/getRates', Sys.App.Controllers.RequestController.getRates);


router.get('/', async function(req, res) {
  return res.send("hello")
	// res.render('index.html');
});

// Upload Profile Picture
router.post('/profile/uploadPicture', Sys.App.Controllers.Auth.uploadProfilePicture);

 
module.exports = router
