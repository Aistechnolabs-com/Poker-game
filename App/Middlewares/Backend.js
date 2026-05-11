const Sys = require("../../Boot/Sys");

module.exports = {
  loginCheck: function (req, res, next) {
    try {
      if (req.session.login) {
        res.redirect("/dashboard");
      } else {
        next();
      }
    } catch (error) {
      console.error("Backend loginCheck error :",error);
      next();
    }
  },
  // auth
  Authenticate: async function (req, res, next) {
    try {
      if (req.session.login) {

        const result = await Sys.Helper.Poker.verifyJWTToken(req.session.details.jwt_token).catch(err=>{
          return {
            status : "fail",
            message : "Invalid token."
          }
        })

        if (result?.status == 'fail') {
          req.session.login = false;
          return res.redirect("/admin");
        }

        if (req.session.details.is_admin != "yes") {
          let agent = await Sys.App.Services.agentServices.getSingleAgentData({
            _id: req.session.details.id,
          });
          if (agent) {
            req.session.details.chips = agent.chips;
            req.session.details.rake_chips = agent.rake_chips;
            req.session.details.temp_chips = agent.temp_chips;
            req.session.details.isTransferAllow = agent.isTransferAllow;
            req.session.details.themeColor = agent.themeColor || '#1A73E8';
          }
        } else {
          let adminChips = await Sys.App.Services.UserServices.getSingleUserData({
            _id: req.session.details.id,
          });
          if (adminChips) {
            req.session.details.chips = adminChips.chips;
            req.session.details.rake_chips = adminChips.rake_chips;
            req.session.details.temp_chips = adminChips.temp_chips;
            req.session.details.extraRakeChips = adminChips.extraRakeChips;
            req.session.details.isTransferAllow = adminChips.isTransferAllow;
            req.session.details.themeColor = adminChips.themeColor || '#1A73E8';
          }
        }

        res.locals.session = req.session.details;
        return next();
  
      } else {
        return res.redirect("/admin");
      }
    } catch (error) {
      console.error("Backend authentiate error :",error);
      return res.redirect("/admin");
    }
  },

  HasRole: function (...allowed) {
    try {
      const isAllowed = (role) => allowed.indexOf(role) > -1;
      return function (req, res, next) {
        //console.log(req.session.details.role);
        if (!isAllowed(req.session?.details?.role)) {
          req.flash("error", "You are Not allowed to access that page.");
          return res.redirect("/dashboard");
        } else next();
      };
    } catch (error) {
      console.error("Backend HasRole error :",error);
    }
  },

  agentLimitCheck: async function (req, res, next) {
    try {
      let level = "2";
      if (req.session.details.is_admin != "yes") {
        let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({
          _id: req.session.details.id,
        });
        level = getLevel.level;
      }
      if (parseInt(level) >= 100) {
        req.flash("error", "You are Not allowed to Add Agents");
        return res.redirect("/dashboard");
      } else {
        next();
      }
    } catch (error) {
      console.error("Backend agentLimitCheck error :",error);
      req.flash("error", "Something went wrong");
      return res.redirect("/dashboard");
    }
  },

};
