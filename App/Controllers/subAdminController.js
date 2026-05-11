const Sys = require('../../Boot/Sys');
const bcrypt = require('bcryptjs');
const moment = require('moment');

module.exports = {
  subAdmins: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        subAdminActive: 'active',
      };
      return res.render('subAdmin/user', data);
    } catch (err) {
      console.error('Error in subAdmins : ', err);
      req.flash('error', 'Something went wrong');
      return res.redirect('/dashboard');
    }
  },

  getSubAdmins: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = { isSuperAdmin: false };
      if (search != '') {
        // query = {
        // or: [
        // {'username': { 'like': '%'+search+'%' }},
        // {'username': { 'like': '%'+capital+'%' }}
        //  ]
        // };
        query = { isSuperAdmin: false, email: { $regex: '.*' + search + '.*' } };
      } else {
        query = { isSuperAdmin: false };
      }
      let columns = [
        'id',
        'username',
        'firstname',
        'lastname',
        'email',
        'chips',
        'status',
        'isBot',
      ]

      let playersCount = await Sys.App.Services.UserServices.getUserCount(query);
      //let playersCount = playersC.length;
      let data = await Sys.App.Services.UserServices.getUserDatatable(query, length, start);
      // console.log({data})
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': playersCount,
        'recordsFiltered': playersCount,
        'data': data
      };
      return res.send(obj);
    } catch (err) {
      console.error('Error in getSubAdmins', err);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  addSubAdmin: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        subAdminActive: 'active'
      };
      return res.render('subAdmin/add', data);
    } catch (err) {
      console.error('Error in addSubAdmin', err);
      return res.redirect('/sub-admin');
    }
  },

  addSubAdminPostData: async function (req, res) {
    try {
      console.log(req.body)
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
        //       return res.redirect('/');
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
            // ipAddress: req.body.ipAddress,
            chips: 0,
            password: bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null)
            // image: req.files.image.name
          }
        )
        req.flash('success', 'User create successfully');
        res.redirect('/sub-admin');
      }
      // req.flash('success', 'Player Registered successfully');
      // res.redirect('/');
    } catch (err) {
      console.error("Error in addSubAdminPostData", err);
      req.flash('error', 'Something went wrong');
      return res.redirect('/sub-admin');
    }
  },

  editSubAdmin: async function (req, res) {
    try {
      let user = await Sys.App.Services.UserServices.getSingleUserData({ _id: req.params.id });
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        user: user,
        userActive: 'active'
      };
      return res.render('subAdmin/add', data);
      // res.send(player);
    } catch (e) {
      console.error("Error in editSubAdmin page", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/sub-admin');
    }
  },

  editSubAdminPostData: async function (req, res) {
    try {
      let player = await Sys.App.Services.UserServices.getUserData({ _id: req.params.id });
      if (player && player.length > 0) {

        if (req.files) {
          let image = req.files.image;

          // Use the mv() method to place the file somewhere on your server
          image.mv('/profile/' + req.files.image.name, function (err) {
            if (err) {
              req.flash('error', 'Sub Admin Already Present');
              return res.redirect('/admin');
            }

            // res.send('File uploaded!');
          });
        }
        let data = {
          name: req.body.username,
          role: req.body.role,
          status: req.body.status,
        };
        if (req.body.password && req.body.password.trim() != '') {
          data.password = bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null);
        }
        await Sys.App.Services.UserServices.updateUserData(
          {
            _id: req.params.id
            // image: req.files.image.name
          }, data
        )
        req.flash('success', 'Sub Admin update successfully');
        return res.redirect('/sub-admin');

      } else {
        req.flash('error', 'No User found');
        return res.redirect('/admin');
      }
    } catch (e) {
      console.error("Error in editSubAdminPostData", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/sub-admin');
    }
  },

  chipsAction: async function (req, res) {
    try {
      console.log("in chipsAction")
      if (Number(req.body.chips) > 10000000000000) {
        req.flash('error', 'Maximum 10000000000000 chips.');
        res.send({ 'status': 'fail', 'message': 'Maximum 10000000000000 chips.' });
        return
      }
      let m_start_date = moment(new Date(Sys.Setting.maintenance.maintenance_start_date)).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(new Date(Sys.Setting.maintenance.maintenance_end_date)).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");
      if ((current_date >= m_start_date && current_date <= m_end_date && Sys.Setting.maintenance.status == 'active') || Sys.Setting.maintenance.quickMaintenance == "active") {
        req.flash('error', 'Maintenance mode is on please try again later.');
        res.send({ 'status': 'fail', 'message': 'Server under maintenance' });
      } else {
        let operation = req.body.action;
        let playerDetails = await Sys.App.Services.UserServices.getSingleUserData({ _id: req.body.subAdminId });
        if (req.session.details.is_admin == 'yes') {
          let transaction = {
            to: req.body.subAdminId,
            from: req.session.details.id,
            chips: req.body.chips,
            fromRole: 'admin',
            action: operation,
            toRole: 'admin'
          }
          let response = await Sys.Helper.Poker.Transaction(transaction);
          console.log(response);
        } else if (req.session.details.is_admin != 'yes' && playerDetails.agentId != req.session.details.id) {
          res.send({ status: 'fail', result: null, message: 'No Player Found' });
          let backURL = req.header('Referer') || '/agents';
          res.redirect(backURL);
          return;
        }
        var noteDetail = await Sys.App.Services.agentServices.getSingleChipsNote({ 'requestById': req.session.details.id, 'requestToId': req.body.subAdminId });
        if (noteDetail == null) {
          await Sys.App.Services.agentServices.insertChipsNoteData({
            requestById: req.session.details.id,
            requestToId: req.body.subAdminId,
            note: req.body.chips_note,
            type: 'player'
          });
        } else {
          await Sys.App.Services.agentServices.updateChipsNoteData({ '_id': noteDetail._id }, { 'note': req.body.chips_note });
        }
        req.flash("success", 'Chips updated successfully');
        let backURL = req.header('Referer') || '/agents';
        return res.redirect(backURL);
      }
    } catch (e) {
      console.error("Error in chipsAction api", e);
      // res.send({ status : 'fail', result : null,   message : 'No Player Found'   });
      req.flash('error ', e.message);
      return res.redirect('/agents');
    }
  },
};
