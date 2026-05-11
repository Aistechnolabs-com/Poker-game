const Sys = require('../../Boot/Sys');

module.exports = {
	wallet: async function(req,res){
		try {
			const data = {
				App : Sys.Config.App.details,
				error: req.flash("error"),
				success: req.flash("success"),
                wallet : 'active'
			};
			return res.render('wallet/wallet',data);
		} catch (e) {
			console.error("Error in wallet",e);
			req.flash("error",'Something went wrong');
			return res.redirect('/dashboard');
		}
	},

	getWallet : async function(req,res){
		try{
			let start = parseInt(req.query.start);
			let length = parseInt(req.query.length);
			let search = req.query.search.value;

			let query = {};
			if (search != '') {
				let capital = search;
                query = { email: { $regex: '.*' + search + '.*' } };
            } else {
            	query = { };
            }

            let stacksC = await Sys.App.Services.WalletService.getByData(query);
            let stacksCount = stacksC.length;
            let data = await Sys.App.Services.WalletService.getWalletDatatable(query, length, start);
            const obj = {
            	'draw': req.query.draw,
            	'recordsTotal': stacksCount,
            	'recordsFiltered': stacksCount,
            	'data': data
            };
            return res.send(obj);

		}catch (e){
			console.error("Error in getWallet api",e);
			return res.send({
				'draw': req.query.draw,
            	'recordsTotal': 0,
            	'recordsFiltered': 0,
            	'data': []
			});
		}
	},

	addWallet : async function(req,res){
		try {
			const data = {
				App : Sys.Config.App.details,
				error: req.flash("error"),
				success: req.flash("success"),
                wallet : 'active'
			};
			return res.render('wallet/addWallet',data);
		} catch (e) {
			console.error("Error in addWallet page",e);
			req.flash("error",'Something went wrong');
			return res.redirect('/wallet');
		}
	}
}