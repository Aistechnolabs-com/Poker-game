const Sys = require('../../Boot/Sys');
const FroalaEditor = require('wysiwyg-editor-node-sdk/lib/froalaEditor.js');
module.exports = {
  news: async function(req,res){
    try {
      const data = {
        App : Sys.Config.App.details,Agent : req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        newsActive : 'active'
      };
      return res.render('news/news',data);
    } catch (e) {
      console.error("Error in news page",e);
      return res.redirect('/dashboard');
    }
  },

  getNews: async function (req, res) {
    try {
      let start = parseInt(req.query.start);
      let length = parseInt(req.query.length);
      let search = req.query.search.value;

      let query = {};
      if (search != '') {
        query = { title: { $regex: '.*' + search + '.*' } };
      } else {
        query = {};
      }

      let newsCount = await Sys.App.Services.newsServices.getNewsCount(query);
      let data = await Sys.App.Services.newsServices.getNewsDatatable(query, length, start);
      const obj = {
        'draw': req.query.draw,
        'recordsTotal': newsCount,
        'recordsFiltered': newsCount,
        'data': data
      };
      return res.send(obj);
    } catch (e) {
      console.error("Error in getNews api", e);
      return res.send({ 'draw': req.query.draw, 'recordsTotal': 0, 'recordsFiltered': 0, 'data': [] });
    }
  },

  addNews: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details, 
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
      };
      return res.render('news/addNews', data);
    } catch (e) {
      console.error("Error in addNews page", e);
      req.flash('error', 'Something went wrong');
      return res.redirect("/news");
    }
  },

  postNews: async function(req,res){
    try{
     await Sys.App.Services.newsServices.insertNewsData(
            {
              title: req.body.title,
              shortDesc: req.body.shortDesc,
              longDesc: req.body.longDesc,
            }
          )
          req.flash('success','News created successfully');
          res.redirect("/news");

    }catch (e){
      console.error("Error in postNews page",e);
      req.flash('error', 'Something went wrong');
      return res.redirect("/news");
    }
  },

  getNewsDelete: async function(req,res){
    try {
        let news = await Sys.App.Services.newsServices.getSingleNewsData({_id: req.body.id});
        if (news) {
          await Sys.App.Services.newsServices.deleteNews(req.body.id)
          return res.send("success");
        }else {
          return res.send("error");
        }
      } catch (e) {
          console.error("Error in getNewsDelete api",e);
          return res.send("error");
      }
  },

  editNews: async function(req,res){
      try {
        let news = await Sys.App.Services.newsServices.getSingleNewsData({_id: req.params.id});
        const data = {
           App : Sys.Config.App.details,Agent : req.session.details,
           error: req.flash("error"),
           success: req.flash("success"),
           news: news,
         };
        return res.render('news/addNews',data);
      // res.send(player);
      } catch (e) {
        console.error("Error in editNews page", e);
        req.flash('error', 'Something went wrong');
        return res.redirect("/news");
      }
  },

  editNewsPostData: async function(req,res){
      try {
        let news = await Sys.App.Services.newsServices.getSingleNewsData({_id: req.params.id});
        if (news) {
          await Sys.App.Services.newsServices.updateNewsData(
            {
              _id: req.params.id
            },{
                title: req.body.title,
              shortDesc: req.body.shortDesc,
              longDesc: req.body.longDesc,
            }
          )
          req.flash('success','News updated successfully');
          return res.redirect('/news');

        }else {
          req.flash('error', 'News data not found');
          return res.redirect('/news/addNews');
        }
      } catch (e) {
        console.error("Error in editNews api", e);
        req.flash('error', 'Something went wrong');
        return res.redirect("/news/addNews");
      }
  },

  uploadEditorImage: async function(req, res){
    try {
      console.log("image upload");
      /* image.mv('./public/news/'+fileName, async function(err) {
         if (err){
           if (err) {
             console.log(err);
             return res.send(JSON.stringify(err));
           }
           res.send(data);
         }*/
        FroalaEditor.Image.upload(req, '/news/', function(err, data) {
          if (err) {
            console.log(err);
            return res.send(JSON.stringify(err));
          }
          console.log("data",data);
          return res.send(data);
        });
    } catch (e) {
        console.error("Error in uploadEditorImage api",e);
        return res.send({status : "error",message : "Something went wrong."})
    }
  }

}