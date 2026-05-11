'use strict';

const mongoose = require('mongoose');
var Sys = require('../../Boot/Sys');
const currencyModal = mongoose.model('currency');

module.exports = {
  getByData: async function (query, length, start) {
    try {
      return await currencyModal.find(query).skip(start).limit(length).lean();
    } catch (err) {
      console.log('Error', err);
      return new Error(err);
    }
  },
  getCurrencyData:async function (data,fields) {
    try {
      return await currencyModal.find(data).select(fields);
    } catch (err) {
      console.log('Error', err);
      return new Error(err);
    }
  },
  getCurrencyCount: async function (data) {
    try {
      return await currencyModal.countDocuments(data);
    } catch (err) {
      console.log('CurrencyServices Error in getCurrencyCount', err);
      return new Error(err);
    }
  },
  getSingleCurrency: async function (data) {
    try {
      return await currencyModal.findOne(data);
    } catch (err) {
      console.log('Error', err);
      return new Error(err);
    }
  },

  insertCurrency: async function (data) {
    try {
      return await currencyModal.create(data);
    } catch (err) {
      console.log('Error', err);
      return new Error(err);
    }
  },

  updateCurrency: async function (condition, data) {
    try {
      await currencyModal.updateOne(condition, data);
    } catch (e) {
      console.log('Error', e);
    }
  },

  deleteCurrency: async function (condition) {
    try {
      await currencyModal.deleteOne(condition);
    } catch (e) {
      console.log('Error', e);
    }
  },
};
