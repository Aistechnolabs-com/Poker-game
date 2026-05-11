const Sys = require('../../Boot/Sys');

module.exports = {

  chipsHistory: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        chipsHistory: 'active',
      };
      return res.render('chipsHistory', data);
    } catch (e) {
      console.log("Error whiler rendering chip history page", e);
      return res.redirect('/dashboard');
    }
  },

  getChipsHistory: async function (req, res) {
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
      //let chipsCount = chips.length;
      let data = await Sys.App.Services.ChipsHistoryServices.getChipsDatatable(query, length, start);

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': chipsCount,
        'recordsFiltered': chipsCount,
        'data': data
      };
      return res.send(obj);

    } catch (e) {
      console.log("Error in getChipsHistory API :", e);
      return res.send({status:'validation-error' , msg:'Please fill required fields'});
    }
  }
}