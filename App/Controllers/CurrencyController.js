const Sys = require('../../Boot/Sys');

module.exports = {
  currency: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash('error'),
        success: req.flash('success'),
        currencyActive: 'active',
      };
      return res.render('currency/currency', data);
    } catch (e) {
      console.error('Error in currency :', e);
      req.flash('error', 'Error in currency');
      return res.redirect('/dashboard');
    }
  },

  getCurrency: async function (req, res) {
    try {
      const start = parseInt(req.query.start);
      const length = parseInt(req.query.length);
      const query = {};
      console.log({ query });
      let currencyCount =
        await Sys.App.Services.CurrencyServices.getCurrencyCount(query);
      let data = await Sys.App.Services.CurrencyServices.getByData(
        query,
        length,
        start
      );

      const obj = {
        draw: req.query.draw,
        recordsTotal: currencyCount,
        recordsFiltered: currencyCount,
        data: data,
      };
      return res.send(obj);
    } catch (e) {
      console.error('Error in getCurrency api', e);
      return res.send({
        draw: req.query.draw,
        recordsTotal: 0,
        recordsFiltered: 0,
        data: [],
      })
    }
  },

  addCurrency: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash('error'),
        success: req.flash('success'),
        currencyActive: 'active',
      };
      return res.render('currency/addCurrency', data);
    } catch (err) {
      console.log('Error in add currency page', err);
      return res.redirect('/currency');
    }
  },

  addCurrencyPost: async function (req, res) {
    try {
      console.log(req.body, req.files);
      if (req.files) {
        let image = req.files.currency_image;

        const re = /(?:\.([^.]+))?$/;
        const ext = re.exec(image.name)[1];
        console.log({ ext });
        let fileName = `${Date.now()}.${ext}`;
        // Use the mv() method to place the file somewhere on your server
        image.mv('./public/currency/' + fileName, async function (err) {
          if (err) {
            console.log(err);
            req.flash('error', err);
            return res.redirect('/');
          }
          const data = {
            currency_name: req.body.currency_name.toUpperCase(),
            // chipsAmount: req.body.chipsAmount,
            currency_image: `/currency/${fileName}`,
          };
          await Sys.App.Services.CurrencyServices.insertCurrency(data);
          req.flash('success', 'Currency Successfully added');
          return res.redirect('/currency');
        });
      } else {
        req.flash('error', 'Please Add Image');
        return res.redirect('/currency');
      }
    } catch (err) {
      console.error('Error while adding currency', err);
      req.flash('error', 'Something went wrong');
      return res.redirect('/currency');
    }
  },

  deleteCurrency: async function (req, res) {
    try {
      let currency = await Sys.App.Services.CurrencyServices.getSingleCurrency({
        _id: req.body.id,
      });
      if (currency || currency.length > 0) {
        await Sys.App.Services.CurrencyServices.deleteCurrency({
          _id: req.body.id,
        });
        return res.send('success');
      } else {
        return res.send('error');
      }
    } catch (e) {
      console.error('Error in delete currency', e);
      return res.send('error');
    }
  },

  editCurrency: async function (req, res) {
    try {
      let currency = await Sys.App.Services.CurrencyServices.getSingleCurrency({
        _id: req.params.id,
      });
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash('error'),
        success: req.flash('success'),
        currencyActive: 'active',
        currency: currency,
      };
      return res.render('currency/addCurrency', data);
    } catch (e) {
      console.error('Error in edit currency page', e);
      return res.redirect('/currency');
    }
  },

  editCurrencyPost: async function (req, res) {
    try {
      console.log(req.body, req.files);
      if (req.files && Object.keys(req.files).length !== 0) {
        let image = req.files.currency_image;

        const re = /(?:\.([^.]+))?$/;
        const ext = re.exec(image.name)[1];
        console.log({ ext });
        let fileName = `${Date.now()}.${ext}`;
        // Use the mv() method to place the file somewhere on your server
        image.mv('./public/currency/' + fileName, async function (err) {
          if (err) {
            console.log(err);
            req.flash('error', err);
            return res.redirect('/');
          }
          const query = {
            _id: req.params.id,
          };
          const data = {
            $set: {
              currency_name: req.body.currency_name.toUpperCase(),
              // chipsAmount: req.body.chipsAmount,
              currency_image: `/currency/${fileName}`,
            },
          };
          await Sys.App.Services.CurrencyServices.updateCurrency(query, data);
          req.flash('success', 'Currency Successfully added');
          return res.redirect(`/currencyEdit/${req.params.id}`);
        });
      } else {
        const query = {
          _id: req.params.id,
        };
        const data = {
          $set: {
            currency_name: req.body.currency_name.toUpperCase(),
            // chipsAmount: req.body.chipsAmount,
          },
        };
        await Sys.App.Services.CurrencyServices.updateCurrency(query, data);
        req.flash('success', 'Currency Successfully added');
        return res.redirect(`/currencyEdit/${req.params.id}`);
      }
    } catch (err) {
      console.log('Error in edit currency api', err);
      req.flash('error', 'Something went wrong');
      return res.redirect(`/currencyEdit/${req.params.id}`);
    }
  },
};
