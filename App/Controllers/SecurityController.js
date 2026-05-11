const Sys = require('../../Boot/Sys');

module.exports = {
  security: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
      };
      return res.render('security/securityList', data);
    } catch (e) {
      console.log("Error while rendering security page", e);
      return res.redirect('/dashboard');
    }
  },

  getSecurity: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = {};
      if (search != '') {
        query = { email: { $regex: '.*' + search + '.*' } };
      } else {
        query = {};
      }

      let chipsCount = await Sys.App.Services.ChipsHistoryServices.getChipsHistoryCount(query);
      let data = await Sys.App.Services.ChipsHistoryServices.getChipsDatatable(query, length, start);

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': chipsCount,
        'recordsFiltered': chipsCount,
        'data': data
      };
      return res.send(obj);

    } catch (e) {
      console.error("Error in get security API:", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  blockedIp: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details, 
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        blockedIpActive: 'active'
      };
      return res.render('security/blockedIP', data);
    } catch (e) {
      console.error("Error while rendering blockedIp page", e);
      return res.redirect('/dashboard');
    }
  },

  addblockedIp: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details, 
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
      };
      return res.render('security/addBlockedIP', data);
    } catch (e) {
      console.error("Error while rendering addBlockedIp page", e);
      return res.redirect('/dashboard');
    }
  },

  addblockedIpPostData: async function (req, res) {
    try {

      await Sys.App.Services.blockedIpServices.insertIpData(
        {
          ip: req.body.ip,
          status: req.body.status,
          flag: req.body.flag,
        }
      )
      req.flash('success', 'Ip added into Blocked List');
      return res.redirect("/blockedIp");

    } catch (e) {
      console.log("Error", e);
      req.flash('error', 'Something went wrong');
      return res.redirect("/blockedIp");

    }
  },

  getBlockedIp: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = {};
      if (search != '') {
        query = { ip: { $regex: '.*' + search + '.*' } };
      } else {
        query = {};
      }

      let ipCount = await Sys.App.Services.blockedIpServices.getIpCount(query);
      //let stacksCount = stacksC.length;
      let data = await Sys.App.Services.blockedIpServices.getIpDatatable(query, length, start);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': ipCount,
        'recordsFiltered': ipCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.log("Error in blocked ip api", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  editBlockedIp: async function (req, res) {
    try {
      let blockedIp = await Sys.App.Services.blockedIpServices.getIpData({ _id: req.params.id });
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        agentActive: 'active',
        blockedIp: blockedIp,
      };
      return res.render('security/addBlockedIP', data);
    } catch (e) {
      console.error("Error in editBlockedIp", e);
      return res.redirect('/dashboard');
    }
  },

  editBlockedIpPostData: async function (req, res) {
    try {
      let blockedIp = await Sys.App.Services.blockedIpServices.getIpData({ _id: req.params.id });
      if (blockedIp) {

        await Sys.App.Services.blockedIpServices.updateIpData(
          {
            _id: req.params.id
          }, {
          ip: req.body.ip,
          status: req.body.status,
          flag: req.body.flag,
        }
        )
        req.flash('success', 'Ip update successfully');
        return res.redirect('/blockedIp');

      } else {
        req.flash('error', 'Stack not update successfully');
        return res.redirect('/blockedIp/add');
      }
      // req.flash('success', 'Player Registered successfully');
      // res.redirect('/admin');
    } catch (e) {
      console.error("Error in editBlockedIpPostData api", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/blockedIp');
    }
  },

  deleteBlockedIp: async function (req, res) {
    try {
      let blockedIp = await Sys.App.Services.blockedIpServices.getIpData({ _id: req.body.id });
      if (blockedIp || blockedIp.length > 0) {
        await Sys.App.Services.blockedIpServices.deleteIp(req.body.id)
        return res.send("success");
      } else {
        return res.send("error");
      }
    } catch (e) {
      console.error("Error in deleteBlockedIp", e);
      return res.send("error");
    }
  }

}