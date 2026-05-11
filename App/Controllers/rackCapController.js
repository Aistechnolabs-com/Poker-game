const Sys = require('../../Boot/Sys');

module.exports = {
	rakeCap: async function(req,res){
		try {
			const data = {
        App : Sys.Config.App.details,
        Agent : req.session.details,
				error: req.flash("error"),
				success: req.flash("success"),
        RakeCapActive : 'active'
			};
			return res.render('cashGame/rakeCap',data);
		} catch (e) {
			console.log("Error while rendering rakeCap page:",e);
      return res.redirect('/dashboard');
		}
	},

  getRackCape: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = {};
      if (search != '') {
        query = { stack: { $regex: '.*' + search + '.*' } };
      } else {
        query = {};
      }

      let stacksCount = await Sys.App.Services.RackCapServices.getRakeCapCount(query);
      let data = await Sys.App.Services.RackCapServices.getRakeCapDatatable(query, length, start);

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': stacksCount,
        'recordsFiltered': stacksCount,
        'data': data
      };
      res.send(obj);
    } catch (e) {
      console.error("Error in rakecap api", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  addRackCap: async function(req,res){
    try {
      let stacks = await Sys.App.Services.StacksServices.getStacksDatatable();
      stacks.map(z=>{
        z.stack=z.minStack+"/"+z.maxStack;
      })
      const data = {
          App : Sys.Config.App.details,
          Agent : req.session.details,
          stacks:stacks,
          error: req.flash("error"),
          success: req.flash("success"),
          RakeCapActive : 'active'
      };
      return res.render('cashGame/addRakeCap',data);
  } catch (e) {
    console.error("Error while rendering add rakeCap page:",e);
    req.flash('error', 'Something went wrong');
    return res.redirect('/dashboard');
  }
  },

  postRakeCap: async function(req,res){
    try{
      console.log(req.body)
      let data = await Sys.App.Services.RackCapServices.getRakeCapDatatable({stack:req.body.stack});
      if(data.length)
      {
        req.flash('error', 'Already Rake Cape added');
        return res.redirect("/cashgames/rakeCap");
      }
      await Sys.App.Services.RackCapServices.insertStacksData(
        {
          stack: req.body.stack,
          rake: req.body.rake,
          player2Cap: req.body.player2Cap,
          player3Cap: req.body.player3Cap,
          player5Cap: req.body.player5Cap,
        }
      )
      req.flash('success', 'Rake Cap create successfully');
      return res.redirect("/cashgames/rakeCap");

    }catch (e){
      console.error("Error in post rakeCap:",e);
      req.flash('success','Rake Cap create successfully');
      return res.redirect("/cashgames/rakeCap");
    }
  },

  getRackCapDelete: async function(req,res){
    try {
      console.log("req.body.id",req.body.id);
      
      let RackCap = await Sys.App.Services.RackCapServices.getRakeCapData({_id: req.body.id});
      // console.log(RackCap);
      if (RackCap || RackCap.length >0) {
        await Sys.App.Services.RackCapServices.deleteRackCap(req.body.id)
        return res.send("success");
      }else {
        return res.send("error");
      }
      } catch (e) {
        console.error("Error while deleting rack cap",e);
        return res.send("error");
      }
  },

  editRackCap: async function(req,res){
      try {
      let stacks = await Sys.App.Services.StacksServices.getStacksDatatable();
      stacks.map(z=>{
        z.stack=z.minStack+"/"+z.maxStack;
      })
      
      let rackCap = await Sys.App.Services.RackCapServices.getRakeCapData({_id: req.params.id});

      return res.render('cashGame/addRakeCap',{App : Sys.Config.App.details,Agent : req.session.details,stacks:stacks,rackCap: rackCap , RakeCapActive : 'active'});
      // res.send(player);
    } catch (e) {
      console.error("Error while rendering edit rakeCap page",e);
      return res.redirect('/dashboard');
    }

  },

  editRackCapPostData: async function(req,res){
      try {
        let stacks = await Sys.App.Services.RackCapServices.getRakeCapData({_id: req.params.id});
        console.log("in stacks ")
        if (stacks) {
          console.log(stacks)
          await Sys.App.Services.RackCapServices.updateRackCapData(
            {
              _id: req.params.id
            },{
              stack: req.body.stack,
              rake: req.body.rake,
              player2Cap: req.body.player2Cap,
              player3Cap: req.body.player3Cap,
              player5Cap: req.body.player5Cap,
            }
          )
          req.flash('success','Rake Cap update successfully');
          return res.redirect('/cashGames/rakeCap');
        }else {
          req.flash('error', 'Stacks not found.');
          return res.redirect('/cashGames/rakeCap');
        }
      } catch (e) {
        req.flash('error', 'Something went wrong');
        return res.redirect('/cashGames/rakeCap');
      }
  },
}