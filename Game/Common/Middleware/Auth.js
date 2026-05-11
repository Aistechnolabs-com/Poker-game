module.exports = (data)=>{
    try {
      console.log("User Authentication called" , data); 
    } catch (error) {
      console.error("Authentication Error",error);
      return { status: 'fail', result: null, message: 'Server Error', statusCode: 500 };
    }
}
