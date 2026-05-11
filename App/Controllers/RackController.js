const Sys = require('../../Boot/Sys');

module.exports = {

  racks: async function (req, res){
    try {
      const data = {
        App : Sys.Config.App.details,
        Agent : req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        rackActive : 'active',
      };
      return res.render('rack/rack',data);
    }
    catch (e){
      console.error("Error while rendering rack page",e);
      return res.redirect('/dashboard');
    }
  },

  getRackData: async function (req, res){
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let query = {};
      if (search != '') {
        query = { gameId: { $regex: '.*' + search + '.*' } };
      } else {
        query = { };
      }
      let rack = await Sys.App.Services.RackServices.getRackCount(query);
      let data = await Sys.App.Services.RackServices.getRackDatatable(query, length, start);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': rack,
        'recordsFiltered': rack,
        'data': data
      };
      return res.send(obj);
    }
    catch (e){
      console.error("Error while getting rack data",e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

}