const Sys = require('../../Boot/Sys');

module.exports = {
	gameRules: async function(req,res){
		try {
			let gameRules = await Sys.App.Services.GameRulesServices.getGameRulesData();
			let data = {
				App: Sys.Config.App.details,
				Agent: req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
				gameRules: gameRules,
				gameRulesActive: 'active'
			};
			return res.render('gameRules/gameRules', data);
		}
		catch (e) {
			console.log("Error in gameRules :", e);
			req.flash('error','Error in gameRules');
			return res.redirect('/admin');
		}
	},

	gameRulesUpdate: async function(req, res){
		try {
			let gameRules = await Sys.App.Services.GameRulesServices.getGameRulesData({_id: req.body.id});
			if (gameRules) {
				await Sys.App.Services.GameRulesServices.updateGameRulesData({
					_id: req.body.id
				}, {
					content: req.body.content
				});

				Sys.gameRules = await Sys.App.Services.GameRulesServices.getGameRulesData({});

				req.flash('success','Game Rules update successfully');
				return res.redirect('/gameRules');
			}
			else{
				req.flash('error','Error Updating Game Rules');
				return res.redirect('/gameRules');
			}
		}
		catch (e){
			console.log("Error in gameRulesUpdate :", e);
			req.flash('error','Error Updating Game Rules');
			return res.redirect('/gameRules');
		}
	},

	gameRulesAdd: async function (req, res){
		try {
			await Sys.App.Services.GameRulesServices.insertGameRulesData({
				content: req.body.content       
			});

			Sys.gameRules = await Sys.App.Services.GameRulesServices.getGameRulesData({});

			req.flash('success','Game Rules create successfully');
			return res.redirect('/gameRules');
		}
		catch (e){
			console.log("Error in gameRulesAdd :", e);
			req.flash('error','Error Adding Game Rules');
			return res.redirect('/gameRules');
		}
	},
}
