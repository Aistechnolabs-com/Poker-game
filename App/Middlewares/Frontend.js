const crypto = require('crypto');

module.exports = {
  frontRequestCheck: function (req, res, next) {
    console.log('Time:', Date.now());
    next();
  },
  // auth
  Authenticate: async function (req, res, next) {
    try {
      if (req.session.web && req.session.web.login) {
        console.log("Authenticate")   
        const result = await Sys.Helper.Poker.verifyJWTToken(req.session.web.details.jwt_token).catch(err=>{
          return {
            status : "fail",
            message : "Invalid token."
          }
        })

        if (result?.status == 'fail') {
          const obj = {
            status: 'expired',
            result: null,
            message: `Your session expired`,
          };
          return res.send(obj)
        }

        res.locals.session = req.session.web.details;
        return next();
    
      } else {      
        const obj = {
          status: 'expired',
          result: null,
          message: `Your session expired`,
        };
        return res.send(obj)
      }
    } catch (error) {
      console.error("Frontend Middleware Error :",error);      
      const obj = {
        status: 'expired',
        result: null,
        message: `Your session expired`,
      };
      return res.send(obj)
    }    
  },  

  // CasinoAuthenticate: async function (req, res, next) {
  //   try {
  //     console.log("Casino Authenticate Check",req.body);
  //     const { headers, body } = req;
  //     const { "x-sign": XSign, ...requestHeaders } = headers;
  //     const {
  //       "x-merchant-id": merchantId,
  //       "x-timestamp": time,
  //       "x-nonce": nonce,
  //     } = requestHeaders;

  //     if (!body.brandId || body.brandId !== process.env.BRAND_ID) {
  //       return res.status(403).json({ code : 5, status: 'fail', message: "Invalid brandId." });
  //     }

  //     console.log("requestHeaders \n", requestHeaders);
  //     const mergedParams = {
  //       ...body,
  //       "X-Merchant-Id": merchantId,
  //       "X-Timestamp": time,
  //       "X-Nonce": nonce,
  //     };
  //     console.log("\n mergedParams", mergedParams);
  //     const sortedParams = Object.fromEntries(
  //       Object.entries(mergedParams).sort()
  //     );
  //     const hashString = new URLSearchParams(sortedParams).toString();
  //     console.log("\n");
  //     console.log("hashString", hashString);
  //     console.log("\n");
  //     const generatedSign = crypto.createHmac("sha1", process.env.MERCHANT_KEY).update(hashString).digest("hex");

  //     console.log("generatedSign", generatedSign, "XSign", XSign);
  //     if (XSign === generatedSign) {
  //       // Signature is valid
  //       next();
  //     } else {
  //       // Signature is invalid
  //       return res.status(403).json({ code : 9, status: 'fail', message: "Invalid signature." });
  //     }
  //   } catch (error) {
  //     console.error("CasinoAuthenticate Middleware Error :",error);      
  //     const obj = {
  //       code : 6,
  //       status: 'fail',
  //       message: `Something went wrong`
  //     };
  //     return res.status(500).send(obj)
  //   }    
  // },
};