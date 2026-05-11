const Sys = require('../../Boot/Sys');
const bcrypt = require('bcryptjs');

module.exports = {
  users: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        userActive: 'active'
      };
      return res.render('user/user', data);
    } catch (e) {
      console.error("Error on users page", e);
      return res.redirect('/dashboard');
    }
  },

  getUser: async function (req, res) {
    // res.send(req.query.start); return false;
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = {
        $or : [{
          isDelete : false
        },
        {
          isDelete : { $exists: false }
        }
      ]
      };
      if (search != '') {
        query.email = { $regex: '.*' + search + '.*' };
      }

      let playersCount = await Sys.App.Services.UserServices.getUserCount(query);
      //let playersCount = playersC.length;
      let data = await Sys.App.Services.UserServices.getUserDatatable(query, length, start);

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': playersCount,
        'recordsFiltered': playersCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getUser api", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  addUser: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        userActive: 'active'
      };
      return res.render('user/add', data);
    } catch (e) {
      console.error("Error on addUser page", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/dashboard');
    }
  },

  addUserPostData: async function (req, res) {
    try {
      // res.send(req.files.image.name); return;
      let player = await Sys.App.Services.UserServices.getUserData({ email: req.body.email });
      if (player && player.length > 0) {
        req.flash('error', 'User Already Present');
        res.redirect('/admin');
        return;
      } else {
        // if (req.files) {
        //   let image = req.files.image;
        //
        //   // Use the mv() method to place the file somewhere on your server
        //   image.mv('/profile/'+req.files.image.name, function(err) {
        //     if (err){
        //       req.flash('error', 'User Already Present');
        //       return res.redirect('/admin');
        //     }
        //
        //     // res.send('File uploaded!');
        //   });
        // }
        await Sys.App.Services.UserServices.insertUserData(
          {
            name: req.body.username,
            email: req.body.email,
            role: req.body.role,
            status: req.body.status,
            password: bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null)
            // image: req.files.image.name
          }
        )
        req.flash('success', 'User create successfully');
        return res.redirect('/user');
      }
      // req.flash('success', 'Player Registered successfully');
      // res.redirect('/admin');
    } catch (e) {
      console.error("Error in addUserPostData", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/user');
    }
  },

  getUserDelete: async function (req, res) {
    try {
      let player = await Sys.App.Services.UserServices.getUserData({ _id: req.body.id });
      if (player || player.length > 0) {
        await Sys.App.Services.UserServices.deleteUser(req.body.id)
        return res.send("success");
      } else {
        return res.send("error");
      }
    } catch (e) {
      console.error("Error in getUserDelete", e);
      return res.send("error");
    }
  },

  editUser: async function (req, res) {
    try {
      let user = await Sys.App.Services.UserServices.getSingleUserData({ _id: req.params.id });
      const data = {
        App: Sys.Config.App.details, 
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        user: user,
        userActive: 'active'
      };
      return res.render('user/add', data);
      // res.send(player);
    } catch (e) {
      console.error("Error in editUser page", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/user');
    }
  },

  editUserPostData: async function (req, res) {
    try {
      let player = await Sys.App.Services.UserServices.getUserData({ _id: req.params.id });
      if (player && player.length > 0) {

        if (req.files) {
          let image = req.files.image;

          // Use the mv() method to place the file somewhere on your server
          image.mv('/profile/' + req.files.image.name, function (err) {
            if (err) {
              req.flash('error', 'User Already Present');
              return res.redirect('/admin');
            }

            // res.send('File uploaded!');
          });
        }
        await Sys.App.Services.UserServices.updateUserData(
          {
            _id: req.params.id
            // image: req.files.image.name
          }, {
          name: req.body.username,
          // email: req.body.email,
          role: req.body.role,
          status: req.body.status,
          // password : bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null)
          // image: req.files.image.name
        }
        )
        req.flash('success', 'User update successfully');
        return res.redirect('/user');

      } else {
        req.flash('error', 'No User found');
        return res.redirect('/user');
      }
    } catch (e) {
      console.error("Error in editUserPostData api", e);
      req.flash('error', 'Something went wrong.');
      return res.redirect('/user'); 
    }
  },
}
