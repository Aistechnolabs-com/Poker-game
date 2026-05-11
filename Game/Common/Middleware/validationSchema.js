const Joi = require("joi");

const schemas = {
  playerRegister:Joi.object({
    email:Joi.string().email({ minDomainSegments: 2 }).regex(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
    .required().messages({
        'string.empty': 'Email is required',
        'string.email': 'Invalid email address format',
        'string.pattern.base': 'Invalid email address',
      }),
    mobile:Joi.string().optional().min(6).max(16).allow("", null),
    username:Joi.string().required().min(3).max(255),
    firstname:Joi.string().required().min(3).max(255),
    lastname:Joi.string().required().min(3).max(255),
    gender:Joi.string().valid("male", "female","unknown").messages({
        'any.only': 'Gender must be one of male, female, or unknown',
    }),    
    password:Joi.string().required().min(6).max(12)
    //.regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/)
      .messages({
        'string.empty': 'Password is required',
        'string.min': 'Password should have at least 6 characters',
        'string.max': 'Password should have at most 12 characters',
        // 'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
    }),
    refferralCode:Joi.string().optional().allow("", null),
    deviceId:Joi.string().optional().allow("", null),
    os:Joi.string().optional().allow("", null),    
    fcmId:Joi.string().optional().allow("", null),
    ipAddress:Joi.string().optional().allow("", null),
    appVersion:Joi.string().optional().allow("", null),
    loginType:Joi.string().optional().allow("", null),
    playerId:Joi.string().optional().allow("", null),
    authToken:Joi.string().optional().allow("", null),
    productName:Joi.string().optional().allow("", null),
    appType:Joi.string().optional().allow("", null),
  }),
  playerLogin: Joi.object({
    username: Joi.string().required().max(100),
    password: Joi.string().required().min(6).max(100),
  }),  
};

module.exports = schemas;
