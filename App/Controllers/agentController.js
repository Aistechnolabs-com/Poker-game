const Sys = require('../../Boot/Sys');
const bcrypt = require('bcryptjs');
const moment = require('moment');
const jwt = require('jsonwebtoken');
const jwtcofig = {
  'secret': 'AisJwtAuth'
};

const rolesArray = ['admin', 'master', 'agent', 'childAgent'];

module.exports = {

  agents: async function (req, res) {
    try {
      let level = 1;
      if (req.session.details.is_admin != 'yes') {
        let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.session.details.id });
        level = getLevel.level;
      }

      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        agentActive: 'active',
        agentLevel: level,
        AgentMenu: 'active menu-open'
      };
      return res.render('agent/agent', data);
    } catch (e) {
      console.error("Error while rendering agents page", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/dashboard');
    }
  },

  getAgents: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let query = {
        parentId: req.session.details.id,
        $or: [{
          isDelete: false
        }, {
          isDelete: { $exists: false }
        }]
      };
      if (search != '') {
        query.email = { $regex: '.*' + search + '.*' };
      }
      query.status = req.params.type
      let agentCount = await Sys.App.Services.agentServices.getAgentCount(query);
      let allAgentsQuery = [
        { $match: query },
        { $skip: start },
        { $limit: length },
        {
          $graphLookup: {
            from: "agent",
            startWith: "$_id",
            connectFromField: "_id",
            connectToField: "parentObjectId",
            as: "data"
          }
        },
        {
          $project: {
            _id: 1, chips: 1, email: 1, commission: 1, status: 1, rake_chips: 1, createdAt: 1, username: 1, sum: { $sum: "$data.chips" }, sumRake: { $sum: "$data.rake_chips" }, all: "$data._id", finalTotal: {
              $let: {
                vars: {
                  totalChips: { $sum: '$data.chips' },
                  totalRakeChips: { $sum: '$data.rake_chips' },
                },
                in: { $sum: ["$$totalChips", "$$totalRakeChips"] }
              }
            }
          }
        }

      ];

      let allAgentsChips = await Sys.App.Services.agentServices.aggregateQuery(allAgentsQuery);
      let players = [];
      allAgentsChips.forEach((player, index) => {
        player.all.push(player._id);
        let ids = player.all.map(x => String(x))
        let match = [
          { $match: { agentId: { $in: ids } } },
          {
            $group: { _id: null, newId: { $first: player._id }, total: { $sum: "$chips" }, newChips: { $first: player.chips }, newRakeChips: { $first: player.rake_chips }, newEmail: { $first: player.email }, newCreatedAt: { $first: player.createdAt }, newCommission: { $first: player.commission }, newName: { $first: player.username }, newFinalChips: { $first: player.finalTotal } }
          },
          {
            $project: {
              agentPlayerId: "$newId",
              finalTotal: { $sum: ["$newFinalChips", "$total"] }
            }
          }
        ];
        players.push(Sys.App.Services.PlayerServices.aggregateQuery(match))
      });
      let mydata = await Promise.all(players);
      mydata = mydata.filter(x => x.length);
      for (var i = 0; i < allAgentsChips.length; i++) {
        let withAdminTx = 0;
        let totalAgentChips = 0;
        query = [
          { $match: { type: { $in: ['deposit', 'deduct'] }, isTournament: { $ne: 'true' }, rakeChips: { $ne: 'true' }, receiverId: allAgentsChips[i]._id.toString(), providerId: req.session.details.id.toString() } },
          {
            $project: {
              type: 1,
              chips: 1,
              depositChips: { $cond: { if: { $eq: ["$type", 'deposit'] }, then: { $toDouble: "$chips" }, else: 0 } },
              deductChips: { $cond: { if: { $eq: ["$type", 'deduct'] }, then: { $toDouble: "$chips" }, else: 0 } }
            }
          }, {
            $group: {
              _id: null,
              totalDeduct: { $sum: "$deductChips" },
              totalDeposit: { $sum: "$depositChips" },

            }
          }, {
            $project: {
              _id: 0,
              total: { $subtract: ['$totalDeposit', '$totalDeduct'] }
            }
          }];

        let agentTx = await Sys.App.Services.AllUsersTransactionHistoryServices.aggregateQuery(query);
        mydata.map(data => {
          const [element] = data;
          totalAgentChips = allAgentsChips[i]._id.toString() == element.agentPlayerId.toString() ? element.finalTotal : totalAgentChips
        })
        allAgentsChips[i]['withAdminChips'] = (agentTx.length > 0) ? agentTx[0].total : 0;
        allAgentsChips[i]['agentAndPlayersChips'] = parseFloat(totalAgentChips).toFixed(2);
      }
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': agentCount,
        'recordsFiltered': agentCount,
        'data': allAgentsChips
      };

      res.send(obj);
    } catch (e) {
      console.error("Error in get agent list api", e);
      return res, send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  allAgents: async function (req, res) {
    try {
      let level = 1;
      if (req.session.details.is_admin != 'yes') {
        let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.session.details.id });
        level = getLevel.level;
      }

      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        allAgentActive: 'active',
        agentLevel: level,
        allAgents: 'true',
        AgentMenu: 'active menu-open'
      };
      return res.render('agent/agent', data);
    } catch (e) {
      console.error("Error while rendering all agents page", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/dashboard');
    }
  },

  getAllAgents: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      let query = search != '' ? {
        email: { $regex: '.*' + search + '.*' }, $or: [{
          isDelete: false
        }, {
          isDelete: { $exists: false }
        }]
      } : {
        $or: [{
          isDelete: false
        }, {
          isDelete: { $exists: false }
        }]
      }
      query.status = req.params.type
      let agentCount = await Sys.App.Services.agentServices.getAgentCount(query);
      let allAgentsQuery = [
        { $match: query },
        { $skip: start },
        { $limit: length },
        {
          $graphLookup: {
            from: "agent",
            startWith: "$_id",
            connectFromField: "_id",
            connectToField: "parentObjectId",
            as: "data"
          }
        },
        {
          $project: {
            _id: 1, chips: 1, email: 1, commission: 1, status: 1, rake_chips: 1, createdAt: 1, username: 1, sum: { $sum: "$data.chips" }, sumRake: { $sum: "$data.rake_chips" }, all: "$data._id", finalTotal: {
              $let: {
                vars: {
                  totalChips: { $sum: '$data.chips' },
                  totalRakeChips: { $sum: '$data.rake_chips' },
                },
                in: { $sum: ["$$totalChips", "$$totalRakeChips"] }
              }
            }
          }
        }
      ];
      let allAgentsChips = await Sys.App.Services.agentServices.aggregateQuery(allAgentsQuery);
      let players = [];
      allAgentsChips.forEach((player, index) => {
        player.all.push(player._id);
        let ids = player.all.map(x => String(x))
        let match = [
          { $match: { agentId: { $in: ids } } },
          {
            $group: { _id: null, newId: { $first: player._id }, total: { $sum: "$chips" }, newChips: { $first: player.chips }, newRakeChips: { $first: player.rake_chips }, newEmail: { $first: player.email }, newCreatedAt: { $first: player.createdAt }, newCommission: { $first: player.commission }, newName: { $first: player.username }, newFinalChips: { $first: player.finalTotal } }
          },
          {
            $project: {
              agentPlayerId: "$newId",
              finalTotal: { $sum: ["$newFinalChips", "$total"] }
            }
          }
        ];
        players.push(Sys.App.Services.PlayerServices.aggregateQuery(match))
      });
      let mydata = await Promise.all(players);
      mydata = mydata.filter(x => x.length);
      for (var i = 0; i < allAgentsChips.length; i++) {
        var totalAgentChips = 0.00;
        let withAdminTx = 0;

        query = [
          { $match: { type: { $in: ['deposit', 'deduct'] }, isTournament: { $ne: 'true' }, rakeChips: { $ne: 'true' }, receiverId: allAgentsChips[i]._id.toString(), providerId: req.session.details.id.toString() } },
          {
            $project: {
              type: 1,
              chips: 1,
              depositChips: { $cond: { if: { $eq: ["$type", 'deposit'] }, then: { $toDouble: "$chips" }, else: 0 } },
              deductChips: { $cond: { if: { $eq: ["$type", 'deduct'] }, then: { $toDouble: "$chips" }, else: 0 } }
            }
          }, {
            $group: {
              _id: null,
              totalDeduct: { $sum: "$deductChips" },
              totalDeposit: { $sum: "$depositChips" },

            }
          }, {
            $project: {
              _id: 0,
              total: { $subtract: ['$totalDeposit', '$totalDeduct'] }
            }
          }];

        let agentTx = await Sys.App.Services.AllUsersTransactionHistoryServices.aggregateQuery(query);


        mydata.map(data => {
          const [element] = data;
          totalAgentChips = allAgentsChips[i]._id.toString() == element.agentPlayerId.toString() ? element.finalTotal : totalAgentChips
        })
        allAgentsChips[i]['withAdminChips'] = (agentTx.length > 0) ? agentTx[0].total : 0;
        allAgentsChips[i]['agentAndPlayersChips'] = parseFloat(totalAgentChips).toFixed(2);
      }

      const obj = {
        'draw': req.query.draw,
        'recordsTotal': agentCount,
        'recordsFiltered': agentCount,
        'data': allAgentsChips
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in get all agents list api", e);
      return res, send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      })
    }
  },

  addAgent: async function (req, res) {
    try {

      // check for commision validation
      /*let agentCommision = [];
      if(req.session.details.is_admin != 'yes'){
        let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({_id: req.session.details.id});
        if(getLevel.level == 2){
          let agentCom = (100-getLevel.commission);
          for(let i=1; i<= agentCom;i++){
            agentCommision.push(i);
          }
        }else{
          let getParentLevel = await Sys.App.Services.agentServices.getSingleAgentData({_id: getLevel.parentId});
          console.log("parentId agents", getParentLevel)
          let parentAgentCom = (100-getParentLevel.commission - getLevel.commission );
          for(let i=1; i<= parentAgentCom;i++){
            agentCommision.push(i);
          }
        }
        
      }else{
        for(let i=1; i<=100;i++){
          agentCommision.push(i);
        }
      }*/
      let agentCommision = [];
      if (req.session.details.is_admin != 'yes') {
        let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.session.details.id });
        let agentCom = getLevel.commission;
        for (let i = 1; i <= agentCom; i++) {
          agentCommision.push(i);
        }
      } else {
        for (let i = 1; i <= 100; i++) {
          agentCommision.push(i);
        }
      }

      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        agentActive: 'active',
        agentCommision: agentCommision
      };
      return res.render('agent/add', data);
    } catch (e) {
      console.error("Error while rendering add agent page", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/agents');
    }
  },

  addAgentPostData: async function (req, res) {
    try {
      if (req.body.commission == '' || req.body.commission == null || req.body.commission == undefined) {
        req.flash('error', 'Commission must be greater than zero');
        res.redirect('/agents');
        return;
      }
      let agent = await Sys.App.Services.agentServices.getAgentData({ $or: [{ username: req.body.username.toLowerCase() }, { email: req.body.email }] });
      if (agent && agent.length > 0) {
        req.flash('error', 'Agent Already Present');
        res.redirect('/agents');
        return;

      } else {

        let level = '2';
        let roleCount = 1;
        if (req.session.details.is_admin != 'yes') {
          let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.session.details.id });
          level = (parseInt(getLevel.level) + 1);
          console.log("LEVEL", level)
          if (level > 4 && level <= 100) {
            if (level == 5) {
              roleCount = roleCount + 1;
            } else {
              roleCount = parseInt(getLevel.role.replace(/\D/g, '')) + 1;
            }

          }

          /*let agentCom = 0;
          if(getLevel.level == 2){
            agentCom = (100-getLevel.commission);
          }else{
            let getParentLevel = await Sys.App.Services.agentServices.getSingleAgentData({_id: getLevel.parentId});
            console.log("parentId agents", getParentLevel)
            agentCom = (100-getParentLevel.commission - getLevel.commission );
            
          }

          if(req.body.commission > agentCom){
             req.flash('error', 'You are not allowed to assign invalid commision.');
             res.redirect('/addAgent');
             return;
          }*/

          let agentCom = getLevel.commission;

          if (req.body.commission > agentCom) {
            req.flash('error', 'You are not allowed to assign commission.');
            res.redirect('/addAgent');
          }

        }



        let insertAgent = await Sys.App.Services.agentServices.insertAgentData(
          {
            username: req.body.username.toLowerCase(),
            password: bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null),
            mobile: req.body.mobile,
            email: req.body.email,
            commission: req.body.commission,
            status: req.body.status,
            parentId: req.session.details.id,
            level: level,
            role: level > 4 ? "childAgent" + roleCount : rolesArray[level - 1],
          }
        );

        if ("_id" in insertAgent) {


          let insertAgentRelation = await Sys.App.Services.agentRelationServices.insertAgentRelationData(
            {
              parentId: req.session.details.id,
              childId: insertAgent._id,
              level: level,
              role: rolesArray[level - 1],
              isAdmin: (() => {
                if (req.session.details.is_admin == 'yes') {
                  return 'yes'
                } else {
                  return 'No'
                }
              })()

            });

        }
        req.flash('success', 'Agent created successfully');
        res.redirect('/agents');
      }
    } catch (e) {
      console.error("Error in add agent api", e);
      req.flash('error', 'Problem Creating Agent');
      res.redirect('/addAgent');
      return;
    }
  },

  editAgent: async function (req, res) {
    try {
      let agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.params.id });
      /*let agentCommision = [];
      if(req.session.details.is_admin != 'yes'){
        let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({_id: req.session.details.id});
        let agentCom = getLevel.commission;

        if(getLevel.level == 2){
          let agentCom = (100-getLevel.commission);
          for(let i=1; i<= agentCom;i++){
            agentCommision.push(i);
          }
        }else{
          let getParentLevel = await Sys.App.Services.agentServices.getSingleAgentData({_id: getLevel.parentId});
          console.log("parentId agents", getParentLevel)
          let parentAgentCom = (100-getParentLevel.commission - getLevel.commission );
          for(let i=1; i<= parentAgentCom;i++){
            agentCommision.push(i);
          }
        }

      }else{
        for(let i=1; i<=100;i++){
          agentCommision.push(i);
        }
      }*/
      let agentCommision = [];
      if (req.session.details.is_admin != 'yes') {
        let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.session.details.id });
        let agentCom = getLevel.commission;
        for (let i = 1; i <= agentCom; i++) {
          agentCommision.push(i);
        }
      } else {
        if (agent.role != 'master') {
          let parentAgent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: agent.parentId });
          for (let i = 1; i <= parentAgent.commission; i++) {
            agentCommision.push(i);
          }
        } else {
          for (let i = 1; i <= 100; i++) {
            agentCommision.push(i);
          }
        }

      }
      var data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        agentActive: 'active',
        agent: agent,
        agentCommision: agentCommision,
        is_admin: req.session.details.is_admin,
      };
      req.session.agentBack = req.header('Referer');
      return res.render('agent/add', data);
    } catch (e) {
      console.error("Error while rendering edit agent page", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/agents');
    }
  },

  editAgentPostData: async function (req, res) {
    try {
      if (req.session.details.is_admin == 'yes' && (req.body.commission == '' || req.body.commission == null || req.body.commission == undefined)) {
        req.flash('error', 'Commission must be greater than zero');
        res.redirect('/agents');
        return;
      }
      let agent = await Sys.App.Services.agentServices.getAgentData({ _id: req.params.id });
      if (agent && agent.length > 0) {
        if (req.files) {
          let image = req.files.image;
          // Use the mv() method to place the file somewhere on your server
          image.mv('/profile/agents/' + req.files.image.name, function (err) {
            if (err) {
              req.flash('error', 'User Already Present');
              return res.redirect('/agents');
            }
          });
        }
        let password;


        let agentCom = 0;
        let updatedCommision = 0;
        if (req.session.details.is_admin != 'yes') {
          let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.session.details.id });
          agentCom = getLevel.commission;
          updatedCommision = agent[0].commission;

        } else {
          if (agent[0].role != 'master') {
            let parentAgent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: agent[0].parentId });
            agentCom = parentAgent.commission;
          } else {
            agentCom = 100;
          }

          updatedCommision = req.body.commission;
        }
        let inputtedCommision = req.body.commission;
        console.log("agent commison", agentCom, inputtedCommision, typeof agentCom, typeof inputtedCommision)
        if (parseInt(agentCom) < parseInt(inputtedCommision)) {
          console.log("inside ")
          req.flash('error', 'You are not allowed to assign commision.');
          res.redirect('/addAgent');
          return;
        }
        console.log("3", updatedCommision)
        /* if(req.session.details.is_admin != 'yes'){
            let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({_id: req.session.details.id});
           
            let agentCom = 0;
            if(getLevel.level == 2){
              agentCom = (100-getLevel.commission);
            }else{
              let getParentLevel = await Sys.App.Services.agentServices.getSingleAgentData({_id: getLevel.parentId});
              console.log("parentId agents", getParentLevel)
              agentCom = (100-getParentLevel.commission - getLevel.commission );
              
            }

            if(req.body.commission > agentCom){
               req.flash('error', 'You are not allowed to assign invalid commision.');
               res.redirect('/addAgent');
               return;
            }

         }*/

        if (req.body.password == agent[0].password) {
          //same password
          console.log("same", agent[0].password)
          password = agent[0].password;
        } else {
          password = bcrypt.hashSync(req.body.password, bcrypt.genSaltSync(8), null);
          console.log("change pass", password)
        }
        await Sys.App.Services.agentServices.updateAgentData(
          {
            _id: req.params.id
          }, {
          username: req.body.username,
          firstname: req.body.firstname,
          lastname: req.body.lastname,
          mobile: req.body.mobile,
          status: req.body.status,
          password: password,
          commission: updatedCommision,
          // image: req.files.image.name
        });
        req.flash('success', 'Agent updated successfully');
        res.redirect(req.session.agentBack);
        //res.redirect('/agents');

      } else {
        req.flash('error', 'No Agent found');
        res.redirect(req.session.agentBack);
        //res.redirect('/agents');
        return;
      }
    } catch (e) {
      console.error("Error in edit agent api", e);
      req.flash('error', 'Something went wrong');
      res.redirect('/agents');
      return;
    }
  },

  getAgentDelete: async function (req, res) {
    try {
      let agent = await Sys.App.Services.agentServices.getAgentData({ _id: req.body.id });
      if (agent || agents.length > 0) {
        await Sys.App.Services.agentServices.deleteAgent(req.body.id);
        await Sys.App.Services.agentRelationServices.deleteAgent({ childId: req.body.id });
        return res.send("success");
      } else {
        return res.send("error");
      }

    } catch (e) {
      console.error("Error while deleting agent", e);
      return res.send("error");
    }
  },

  agentsLogin: async function (req, res) {
    try {
      var data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
      };
      return res.render('agent/login', data);
    } catch (e) {
      console.error("Error in agent login page", e);
      return res.redirect('agents/login');
    }
  },

  agentsPostLogin: async function (req, res) {
    try {
      let agent = null;
      //agent = await Sys.App.Services.agentServices.getAgentData({email: req.body.email});
      let m_start_date = moment(new Date(Sys.Setting.maintenance.maintenance_start_date)).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(new Date(Sys.Setting.maintenance.maintenance_end_date)).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");
      if ((current_date >= m_start_date && current_date <= m_end_date && Sys.Setting.maintenance.status == 'active') || Sys.Setting.maintenance.quickMaintenance == "active") {
        req.flash('error', 'Maintenance mode is on please try again later.');
        return res.redirect('/agents/login');
      } else {
        agent = await Sys.App.Services.agentServices.getPopulatedData({ $or: [{ 'email': req.body.email }, { 'username': req.body.email }] }, null, null, 'parentId');
        // console.log("agent-->",agent);
        if (agent == null || agent.length == 0) {
          req.flash('error', 'No Such Agent Found');
          return res.redirect('/agents/login');
        }
        var passwordTrue;
        if (bcrypt.compareSync(req.body.password, agent[0].password)) {
          passwordTrue = true;
        } else {
          passwordTrue = false;
        }
        if (passwordTrue == true) {
          if (agent[0].role != 'master') {
            if (agent[0].status != 'active' || agent[0].parentId.status != 'active') {
              req.flash('error', 'You are Blocked!');
              return res.redirect('/agents/login');
            }
          } else {
            if (agent[0].status != 'active') {
              req.flash('error', 'You are Blocked!');
              return res.redirect('/agents/login');
            }
          }

          var token = jwt.sign({ id: agent[0].id }, jwtcofig.secret, {
            expiresIn: 60 * 60 * 24 // expires in 24 hours
          });
          if (agent[0].profilePic == '') { profilePic = 'user.png'; } else { profilePic = agent[0].profilePic; }
          // User Authenticate Success

          let role = agent[0].role;
          console.log("BEFORE ROLE", role)
          let re = /^[A-Za-z]+$/;
          if (!re.test(role)) {
            role = role.replace(/[0-9]/g, '');
          }
          console.log("AFTER ROLE", role)

          req.session.login = true;
          req.session.details = {
            id: agent[0].id,
            name: agent[0].username,
            jwt_token: token,
            avatar: profilePic,
            is_admin: 'No',
            chips: agent[0].chips,
            temp_chips: agent[0].temp_chips,
            rake_chips: agent[0].rake_chips ? agent[0].rake_chips : 0,
            isTransferAllow: agent[0].isTransferAllow ? agent[0].isTransferAllow : "true",
            role: role,
            level: parseInt(agent[0].level),
            isTransfer: agent[0].isTransfer,
          };

          if (agent[0].avatar) {
            req.session.details.avatar = agent[0].avatar;
          }

          // console.log("agents req.session.details: ", req.session.details);

          req.flash('success', 'Welcome To Admin Panel');
          return res.redirect('/player');
        }
        else {
          req.flash('error', 'Invalid Credentials');
          return res.redirect('/agents/login');
        }
      }
    } catch (e) {
      console.error("Error whie agent login api", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/agents/login');
    }
  },

  agentLogout: async function (req, res) {
    console.log("Logout");
    try {
      req.session.destroy(function (err) {
        if (err) {
          console.error("AgentLogout Error in logout :", err);
        }
        return res.redirect('/agents/login');
      });
    }
    catch (e) {
      console.log("Error in logout :", e);
      return res.redirect('/agents/login');
    }
  },

  getAgentProfile: async function (req, res) {
    try {
      agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.session.details.id });
      var data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        agent: agent
      };
      return res.render('agent/profile', data);
    }
    catch (e) {
      console.log("Error in Agent profile : ", e);
      return res.redirect('/agent/profile');
    }
  },

  updateAgentProfile: async function (req, res) {
    try {
      let agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.body.id });
      if (agent) {
        await Sys.App.Services.agentServices.updateAgentData({
          _id: req.body.id
        }, {
          email: req.body.email,
          firstname: req.body.firstname,
          lastname: req.body.lastname,
        });
        req.flash('success', 'Profile Updated Successfully');
        res.redirect('/agent/profile');
      }
      else {
        req.flash('error', 'Error in Profile Update');
        return res.redirect('agent/profile');
      }
    }
    catch (e) {
      console.error("Error in profileUpdate :", e);
      req.flash('error', 'Error in Profile Update');
      return res.redirect('agent/profile');
    }
  },

  changeAgentPassword: async function (req, res) {
    try {
      let agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.body.id });
      if (agent) {
        await Sys.App.Services.agentServices.updateAgentData({
          _id: req.body.id
        }, {
          password: bcrypt.hashSync(req.body.pass_confirmation, bcrypt.genSaltSync(8), null)
        });
        req.flash('success', 'Password updated successfully');
        res.redirect('/agent/profile');
      }
      else {
        req.flash('error', 'Password not updated successfully');
        return res.redirect('/agent/profile');
      }
    }
    catch (e) {
      console.error("Error in ChangePassword :", e);
      req.flash('error', 'Password not updated');
      return res.redirect('/agent/profile');
    }
  },

  changeAgentAvatar: async function (req, res) {
    try {
      if (req.files) {
        let image = req.files.avatar;

        var re = /(?:\.([^.]+))?$/;
        var ext = re.exec(image.name)[1];
        let fileName = Date.now() + '.' + ext;
        // Use the mv() method to place the file somewhere on your server
        image.mv('./public/profile/agents/' + fileName, async function (err) {
          if (err) {
            console.log(err);
            req.flash('error', 'Error Uploading Profile Avatar');
            return res.redirect('/agent/profile');
          }

          let agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.body.id });
          if (agent) {
            await Sys.App.Services.agentServices.updateAgentData({
              _id: req.body.id
            }, {
              profilePic: fileName
            });
            req.session.details.avatar = fileName;

            req.flash('success', 'Profile Avatar Updated Successfully');
            res.redirect('/agent/profile');
          }
          else {
            req.flash('error', 'Error in Profile Avatar Update');
            return res.redirect('/agent/profile');
          }
        });
      }
      else {
        req.flash('success', 'Profile Avatar Updated Successfully');
        res.redirect('/agent/profile');
      }
    }
    catch (e) {
      console.error("Error in changeAvatar : ", e);
      req.flash('error', 'Error in Profile Avatar Update');
      return res.redirect('/agent/profile');
    }
  },

  active: async function (req, res) {
    try {
      let agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.body.id });
      if (agent || agent.length > 0) {
        if (agent.status == 'active') {
          await Sys.App.Services.agentServices.updateAgentData(
            {
              _id: req.body.id
            }, {
            status: 'Block'
          }
          )
        } else {
          await Sys.App.Services.agentServices.updateAgentData(
            {
              _id: req.body.id
            }, {
            status: 'active'
          }
          )
        }
        //req.flash('success','Status updated successfully');
        return res.send("success");
      } else {
        // req.flash('error', 'Problem while updating Status.');
        return res.send("error");
      }

    } catch (e) {
      console.error("Error in agent status api", e);
      // req.flash('error', 'Problem while updating Status.');
      return res.send("error");
    }
  },

  userAgentTransfer: async function (req, res) {
    try {
      let m_start_date = moment(new Date(Sys.Setting.maintenance.maintenance_start_date)).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(new Date(Sys.Setting.maintenance.maintenance_end_date)).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");

      if ((current_date >= m_start_date && current_date <= m_end_date && Sys.Setting.maintenance.status == 'active') || Sys.Setting.maintenance.quickMaintenance == "active") {
        req.flash('error', 'Maintenance mode is on please try again later.');
        res.send({ 'status': 'fail', 'message': 'Server under maintenance' });
      } else {
        if (req.session.details.isTransferAllow == true || req.session.details.isTransferAllow == "true") {
          if (req.session.details.is_admin == 'yes') {
            let transaction = {
              to: req.session.details.id,
              from: req.session.details.id,
              chips: req.body.userChips,
              fromRole: 'admin',
              action: "deduct",
              toRole: 'admin',
              walletType: "rakeWallet"
            }
            let response = await Sys.Helper.Poker.Transaction(transaction);
            console.log(response);
            return res.send({ 'status': 'success', 'message': "Transaction Successfully" });
          } else {
            let transaction = {
              to: req.session.details.id,
              from: req.session.details.id,
              chips: req.body.userChips,
              fromRole: 'agent',
              action: "deduct",
              toRole: 'agent',
              walletType: "rakeWallet"
            }
            let response = await Sys.Helper.Poker.Transaction(transaction);
            console.log(response);
            return res.send({ 'status': 'success', 'message': "Transaction Successfully" });
          }

        } else {
          return res.send({ 'status': 'fail', 'message': 'you can`t transfer chips Please content to admin' });
        }
      }
    } catch (e) {
      console.error('Error in useragenttransfer api', e);
      return res.send({ 'status': 'fail', 'message': e.message });
    }
  },

  userExtraChipsTransfer: async function (req, res) {
    try {
      let m_start_date = moment(new Date(Sys.Setting.maintenance.maintenance_start_date)).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(new Date(Sys.Setting.maintenance.maintenance_end_date)).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");

      if ((current_date >= m_start_date && current_date <= m_end_date && Sys.Setting.maintenance.status == 'active') || Sys.Setting.maintenance.quickMaintenance == "active") {
        // req.flash('error', 'Maintenance mode is on please try again later.');
        return res.send({ 'status': 'fail', 'message': 'Server under maintenance' });
      } else {
        console.log("req.body.extraChips", req.body.extraChips)
        // var player = await Sys.App.Services.UserServices.getUserData({_id: req.session.details.id});

        let transaction = {
          to: req.session.details.id,
          from: req.session.details.id,
          chips: +parseFloat(req.body.extraChips),
          fromRole: 'admin',
          action: "deduct",
          toRole: 'admin',
          walletType: "extraRakeWallet"
        }
        let response = await Sys.Helper.Poker.Transaction(transaction);
        console.log(response);
        return res.send({ 'status': 'success', 'message': "Transaction Successfully" });
      }
    } catch (e) {
      console.error('Error in user extra chips transfer api', e);
      return res.send({ 'status': e.status, 'message': e.message });
    }
  },


  ChipsTransfer: async function (req, res) {
    try {
      let m_start_date = moment(new Date(Sys.Setting.maintenance.maintenance_start_date)).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(new Date(Sys.Setting.maintenance.maintenance_end_date)).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");

      if ((current_date >= m_start_date && current_date <= m_end_date && Sys.Setting.maintenance.status == 'active') || Sys.Setting.maintenance.quickMaintenance == "active") {
        req.flash('error', 'Maintenance mode is on please try again later.');
        return res.redirect('/agents');
      } else {
        var noteId = req.body.agentId;
        var isTransferAllow = req.body.hasOwnProperty('isTransferAllow') ? req.body.isTransferAllow : ''
        var chips = req.body.hasOwnProperty('rake_chips') ? req.body.rake_chips : ''
        let agent = await Sys.App.Services.agentServices.getByDataOne({ '_id': noteId });
        console.log("chips transfer by admin for agent rake wallet to main chips");
        if (agent.isTransferAllow !== isTransferAllow) {
          await Sys.App.Services.agentServices.updateAgentData(
            { '_id': noteId }, {
            'isTransferAllow': isTransferAllow ? isTransferAllow : agent.isTransferAllow
          });
        }
        if (chips) {
          let transaction = {
            to: agent.id,
            from: agent.id,
            chips: chips,
            fromRole: 'agent',
            action: "deduct",
            toRole: 'agent',
            walletType: "rakeWallet",
            message: "transfer by admin"
          }
          let response = await Sys.Helper.Poker.Transaction(transaction);
          console.log(response);
          req.flash("success", response.message);
          let backURL = '/agents';
          return res.redirect(backURL);
        }
      }
    } catch (e) {
      console.error('Error in Chips Transfer API', e);
      req.flash("error", e.message);
      let backURL = '/agents';
      return res.redirect(backURL);
    }
  },


  getTransferChip: async function (req, res) {
    try {
      let agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.params.id }, ['isTransferAllow']);
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        agentActive: 'active',
        agent: agent,
      };
      return res.send(data);
    } catch (e) {
      console.error("Error in getTransferChip page", e);
      return res.send({
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        agentActive: 'active',
        agent: null,
      });
    }
  },
  agentPlayerStats: async function (req, res) {
    try {
      //let level = 1;
      //if(req.session.details.is_admin != 'yes'){
      let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.params.id });
      let level = getLevel.level;
      //}

      let agentCount = await Sys.App.Services.agentServices.getAgentCount({ parentId: req.params.id });
      var data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        agentActive: 'active',
        agentLevel: level,
        agentCount: agentCount,
        agentId: req.params.id,
        agentRole: getLevel.role,
        agent: getLevel,
        AgentMenu: 'active menu-open',
        is_admin: req.session.details.is_admin,
      };
      return res.render('agent/agentPlayerStats', data);
    } catch (e) {
      console.error("Error while rendering agent player stats api", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/agents');
    }
  },

  getAgentStats: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      console.log(req.params.id);
      let query = {};

      if (search != '') {
        query = { parentId: req.params.id, email: { $regex: '.*' + search + '.*' } };
      } else {
        query = { parentId: req.params.id };
      }

      let agentCount = await Sys.App.Services.agentServices.getAgentCount(query);
      let data = await Sys.App.Services.agentServices.getAgentDatatable(query, length, start);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': agentCount,
        'recordsFiltered': agentCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in get agent stat api", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      });
    }
  },

  getPlayerStats: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;
      console.log(req.params.id);
      let query = {};

      if (search != '') {
        query = { agentId: req.params.id, email: { $regex: '.*' + search + '.*' } };
      } else {
        query = { agentId: req.params.id };
      }

      let playerCount = await Sys.App.Services.PlayerServices.getPlayerCount(query);
      let data = await Sys.App.Services.PlayerServices.getPlayerDatatable(query, length, start);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': playerCount,
        'recordsFiltered': playerCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in get player stat api", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      });
    }
  },

  agentRackHistory: async function (req, res) {
    try {
      /*let query = [
        { 
          $match: { 
            rackToId :req.params.id,
          }
        },
        { $group: {
            _id: null,
            total:   { $sum:  "$totalRack"  },
          }
        },
      ];
    
    
    let totalRackReceived = await Sys.App.Services.RackHistoryServices.aggregateQuery(query);
    let totalRack = 0;
    if(totalRackReceived.length >0){
      totalRack = totalRackReceived[0].total;
    }*/

      let agent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.params.id });
      // let agentRole= rolesArray[agent.level -1];

      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        agentActive: 'active',
        AgentMenu: 'active menu-open',
        agentId: req.params.id,
        //agentTotalRackReceived: parseFloat( parseFloat( totalRack ).toFixed(2) ),
        agentTotalRackReceived: 0.00,
        agentRole: agent.role,
        agent: agent,
      };
      return res.render('agent/agentRack', data);
    } catch (e) {
      console.error("Error while rendering agentRackHistory page", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/agents');
    }
  },

  getAgentRackHistory: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      // query to get particular agent or admin's sub-agents
      let query = { rackToId: req.params.id };
      var matchQuery = { rackToId: req.params.id };
      if (req.query.is_datefilter == '1') {

        let start_date = new Date(req.query.start_date)
        let end_date = new Date(req.query.end_date)
        end_date.setHours(23, 59, 59, 999);

        query.createdAt = { "$gte": start_date, "$lte": end_date };
        matchQuery.createdAt = { "$gte": start_date, "$lte": end_date };
      }
      if (search != '') {
        query.gameNumber = { $regex: '.*' + search + '.*' };
        matchQuery.gameNumber = { $regex: '.*' + search + '.*' };
      }

      let aggQuery = [
        {
          $match: matchQuery
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalRack" },
          }
        },
      ];


      let totalRackReceived = await Sys.App.Services.RackHistoryServices.aggregateQuery(aggQuery);
      let totalRack = 0;
      if (totalRackReceived.length > 0) {
        totalRack = totalRackReceived[0].total;
      }

      let agentCount = await Sys.App.Services.RackHistoryServices.getCount(query);
      //let agentCount = agentsC.length;
      let data = await Sys.App.Services.RackHistoryServices.getPopulatedData(query, null, { skip: start, limit: length, sort: { createdAt: -1 } }, 'player');
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': agentCount,
        'recordsFiltered': agentCount,
        'data': data,
        'totalRack': totalRack
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getAgentRackHistory api", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': []
      });
    }
  },

  myRackHistory: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details, Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        myRackActive: 'active',
        AgentMenu: 'active menu-open',
        agentTotalRackReceived: 0,
      };
      return res.render('agent/myRack', data);
    } catch (e) {
      console.error("Error in my rack history page", e);
      req.flash('error', 'Something went wrong');
      return res.redirect('/dashboard');
    }
  },

  getMyRackHistory: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = { rackToId: req.session.details.id };
      var matchQuery = { rackToId: req.session.details.id };
      if (req.query.is_datefilter == '1') {

        let start_date = new Date(req.query.start_date)
        let end_date = new Date(req.query.end_date)
        start_date = new Date(start_date)
        start_date.setHours(0);
        end_date.setHours(23, 59, 59, 999);

        query.createdAt = { "$gte": start_date, "$lte": end_date };
        matchQuery.createdAt = { "$gte": start_date, "$lte": end_date };
      }

      // query to get particular agent or admin's sub-agents

      if (search != '') {
        query.gameNumber = { $regex: '.*' + search + '.*' };
        matchQuery.gameNumber = { $regex: '.*' + search + '.*' };
      }

      console.log("matchQuery: ", matchQuery);
      let aggQuery = [
        {
          $match: matchQuery
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalRack" },
          }
        },
      ];

      let totalRackReceived = await Sys.App.Services.RackHistoryServices.aggregateQuery(aggQuery);
      let totalRack = 0;
      if (totalRackReceived.length > 0) {
        totalRack = totalRackReceived[0].total;
      }


      let agentCount = await Sys.App.Services.RackHistoryServices.getCount(query);
      //let agentCount = agentsC.length;
      console.log("vaatsal", query);

      let data = await Sys.App.Services.RackHistoryServices.getPopulatedData(query, null, { skip: start, limit: length, sort: { createdAt: -1 } }, 'player');
      console.log("getMyRackHistory length", data.length)
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': agentCount,
        'recordsFiltered': agentCount,
        'data': data,
        'totalRack': totalRack
      };
      res.send(obj);
    } catch (e) {
      console.error("Error in getMyRackHistory API :", e);
      return res.send({
        'draw': req.query.draw,
        'recordsTotal': 0,
        'recordsFiltered': 0,
        'data': [],
      })
    }
  },

  agentTree: async function (req, res) {
    try {
      console.log("admin id or current user id", req.session.details.id);
      var stack = [];
      var descendants = {};
      let level = '2';
      if (req.session.details.is_admin != 'yes') {
        let getLevel = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.session.details.id });
        level = getLevel.level;
      }

      let item = await Sys.App.Services.agentServices.getAgentData({ parentId: req.session.details.id, level: level });
      // stack.push(item);
      stack = stack.concat(item);
      descendants[req.session.details.id] = item;
      while (stack.length > 0) {
        console.log("inside length", stack.length); console.log("inside stacks", stack);
        var currentnode = stack.pop();
        var id = currentnode._id;
        console.log(id);
        //console.log("current node",currentnode);
        var children = await Sys.App.Services.agentServices.getAgentData({ parentId: id, level: (parseInt(currentnode.level) + 1) });
        console.log("next child", children);


        descendants[id] = children;
        children.forEach(function (next) {

          stack = stack.concat(children);

        });

      }

      return res.send(descendants);

    } catch (e) {
      console.error("Error in getting tree data : ", e);
      return res.send('error');
    }
  },

  requestCash: async function (req, res) {
    try {
      if (Number(req.body.chips) > 10000000000000) {
        req.flash('error', 'Maximum 10000000000000 chips.');
        let backURL = req.header('Referer') || '/agents';
        res.redirect(backURL);
        return;
      }
      let m_start_date = moment(new Date(Sys.Setting.maintenance.maintenance_start_date)).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(new Date(Sys.Setting.maintenance.maintenance_end_date)).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");
      if ((current_date >= m_start_date && current_date <= m_end_date && Sys.Setting.maintenance.status == 'active') || Sys.Setting.maintenance.quickMaintenance == "active") {
        req.flash('error', 'Maintenance mode is on please try again later.');
        let backURL = req.header('Referer') || '/agents';
        res.redirect(backURL);
        return;
      } else {
        let requestedAgent = await Sys.App.Services.agentServices.getSingleAgentData({ _id: req.body.agentId })
        if (req.session.details.is_admin == 'yes') {
          let transaction = {
            to: req.body.agentId,
            from: req.session.details.id,
            chips: req.body.chips,
            fromRole: 'admin',
            action: req.body.requestType,
            toRole: 'agent'
          }
          let response = await Sys.Helper.Poker.Transaction(transaction);
          console.log(response);
        } else if (req.session.details.is_admin != 'yes' && requestedAgent.parentId == req.session.details.id) {
          let transaction = {
            to: req.body.agentId,
            from: req.session.details.id,
            chips: req.body.chips,
            fromRole: 'agent',
            action: req.body.requestType,
            toRole: 'agent'
          }
          let response = await Sys.Helper.Poker.Transaction(transaction);
          console.log(response);
        } else if (req.session.details.is_admin != 'yes' && requestedAgent.parentId != req.session.details.id) {
          console.log("no, you are not eligible to add or deduct the cash for this particular agent.")
          req.flash("error", 'You are not eligible to add or deduct the cash for this particular agent.');
          let backURL = req.header('Referer') || '/agents';
          res.redirect(backURL);
        }
        let noteDetail = await Sys.App.Services.agentServices.getSingleChipsNote({ 'requestById': req.session.details.id, 'requestToId': req.body.agentId });
        if (noteDetail == null) {
          await Sys.App.Services.agentServices.insertChipsNoteData({
            requestById: req.session.details.id,
            requestToId: req.body.agentId,
            note: req.body.chips_note,
            type: 'agent'
          });
        } else {
          await Sys.App.Services.agentServices.updateChipsNoteData({ '_id': noteDetail._id }, { 'note': req.body.chips_note });
        }
        req.flash("success", 'Chips updated successfully');
        let backURL = req.header('Referer') || '/agents';
        res.redirect(backURL);
        return;
      }
    } catch (e) {
      console.error("Error in request cash api", e);
      req.flash('error', e.message);
      // res.send({ 'status': 'fail', 'message': e.message });
      return res.redirect('/agents');
    }
  },


  getChipsNotes: async function (req, res) {
    try {
      const noteDetail = await Sys.App.Services.agentServices.getSingleChipsNote({ 'requestById': req.session.details.id, 'requestToId': req.body.agent_id });
      console.log("noteDetail: ", noteDetail);
      return res.send({ 'status': 'success', 'message': 'chips note', data: noteDetail });
    } catch (e) {
      console.error("Error when get chips note: ", e)
      return res.send({ 'status': 'fail', 'message': 'Agent chips note not availabel' });
    }
  },

  updateChipsNotes: async function (req, res) {
    try {
      if (req.body.requestType == "Update") {
        const noteId = req.body.noteId;
        const noteDetail = req.body.edit_chips_note;
        await Sys.App.Services.agentServices.updateChipsNoteData({ '_id': noteId }, { 'note': noteDetail });
        req.flash("success", 'Note updated successfully');
      } else {
        await Sys.App.Services.agentServices.insertChipsNoteData({
          requestById: req.session.details.id,
          requestToId: req.body.agentId,
          note: req.body.edit_chips_note,
          type: 'agent'
        });
        req.flash("success", 'Note save successfully');
      }


      let backURL = '/agents';
      return res.redirect(backURL);
    } catch (e) {
      console.error('Error when update chips note: ', e);
      req.flash("error", 'Note note update');
      let backURL = '/agents';
      return res.redirect(backURL);
    }
  },

  agentUpdateBalance: async function (req, res) {
    try {
      const agentList = await Sys.App.Services.agentServices.getAgentData({});
      //console.log("agentList: ", agentList);
      for (let i = 0; i < agentList.length; i++) {
        const newChips = parseFloat(agentList[i].chips) + parseFloat(agentList[i].temp_chips);
        console.log("agentList[i].chips: ", agentList[i].chips);
        console.log("agentList[i].temp_chips: ", agentList[i].temp_chips);
        console.log("newChips: ", newChips);
        await Sys.App.Services.agentServices.updateAgentData({ _id: agentList[i].id }, { 'temp_chips': 0.00 })
      }

    } catch (err) {
      console.error("error when agent balance update: ", err);
    }
  },

  // casinoAgentData: async function (req,res) {
  //   try {
  //     console.log('casinoAgent api called',req.body);
  //     const {id} = req.body;
  //     const agent = await Sys.App.Services.agentServices.getSingleAgentData({_id: id,status : "active"});
  //     if (!agent) {
  //       return res.send({
  //         code : 5,
  //         status : "fail",
  //         data : null,
  //         message : "Agent not found"
  //       });
  //     }
  //     return res.send({
  //       code : 1,
  //       status : "success",
  //       data : agent,
  //       message : "Agent data fetched successfully"
  //     })
  //   } catch (error) {
  //     console.error("Error in casinoAgentData api", error);
  //     return res.send({
  //       code : 6,
  //       status : "fail",
  //       data : null,
  //       message : "Something went wrong"
  //     });

  //   }
  // }

}
