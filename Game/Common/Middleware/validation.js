const schemas = require("./validationSchema");

async function validate(event, data) {
  try {

    console.log("data",typeof data,data);
    
    if (!data) {
      return { success: false, error: "Invalid data provided" };
    }
    const schema = schemas[event];
    if (!schema) {
      return { success: false, error: "Something went wrong!" }; 
    }
    const { error } = schema.validate(data);
    if (error) {
      console.log("errorerror..",error);
      
      return { success: false, error: error.details[0].message };
    }
    return { success: true };
  } catch (error) {
    console.log("errorerror",error);
    
    return { success: false, error: error.message ? error.message : error };
  }
}

module.exports = validate;
