const Sys = require("../../Boot/Sys");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const jwtcofig = {
  secret: "AisJwtAuth",
};
// nodemialer to send email
const nodemailer = require("nodemailer");
const moment = require("moment");
const AesEncryptions = require('../../Helper/AesEncryption');
const fs = require("node:fs/promises");

// create a defaultTransport using gmail and authentication that are
// stored in the `config.js` file.
let defaultTransport = nodemailer.createTransport({
  host: Sys.Config.App.smtpMailer.host,
  port: Sys.Config.App.smtpMailer.port,
  secure: true,
  auth: {
    user: Sys.Config.App.smtpMailer.user,
    pass: Sys.Config.App.smtpMailer.pass,
  },
});

module.exports = {
  login: async function (req, res) {
    try {
      let data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
      };
      let isDefaultUser = null;
      isDefaultUser = await Sys.App.Services.UserServices.getUserData({});

      if (isDefaultUser == null || isDefaultUser.length == 0) {
        let insertedUser = await Sys.App.Services.UserServices.insertUserData({
          name: Sys.Config.App.defaultUserLogin.name,
          email: Sys.Config.App.defaultUserLogin.email,
          password: bcrypt.hashSync(
            Sys.Config.App.defaultUserLogin.password,
            bcrypt.genSaltSync(8),
            null
          ),
          role: Sys.Config.App.defaultUserLogin.role,
          avatar: Sys.Config.App.defaultUserLogin.avatar,
          isSuperAdmin: Sys.Config.App.defaultUserLogin.isSuperAdmin,
        });
      }
      return res.render("login", data);
    } catch (e) {
      console.error("Error in login", e);
      return new Error(e);
    }
  },

  register: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
      };
      return res.render("register", data);
    } catch (e) {
      console.log("Error in register :", e);
      return new Error(e);
    }
  },

  postLogin: async function (req, res) {
    try {
      console.log('body in postlogin', req.body);

      let player = await Sys.App.Services.UserServices.getUserData({
        email: req.body.email,
        $or: [{
          isDelete: false
        }, {
          isDelete: { $exists: false }
        }]
      });
      console.log("postLogin player: ", player)
      if (!player.length) {
        req.flash("error", "No Such User Found");
        return res.redirect("/admin");
      }
      let passwordTrue;
      if (bcrypt.compareSync(req.body.password, player[0].password)) {
        passwordTrue = true;
      } else {
        passwordTrue = false;
      }
      console.log("passwordTrue---", passwordTrue);
      if (passwordTrue == true) {
        let userId = player[0].id || player[0]._id;
        // let User = await Sys.App.Services.UserServices.getByData({email:req.body.email});
        if (player[0].isSuperAdmin == false && player[0].role == "admin") {
          if (player[0].status == "inactive") {
            req.flash("error", "Invalid Credentials");
            return res.redirect("/admin");
          }
          player = await Sys.App.Services.UserServices.getUserData({
            isSuperAdmin: true,
            $or: [{
              isDelete: false
            }, {
              isDelete: { $exists: false }
            }]
          });
          player = JSON.stringify(player);
          player = JSON.parse(player);
          player[0].isSuperAdmin = false;
          console.log("player :", player);
        }
        // set jwt token
        const token = jwt.sign({ id: player[0].id }, jwtcofig.secret, {
          expiresIn: 60 * 60 * 24, // expires in 24 hours
        });

        // User Authenticate Success
        req.session.login = true;
        req.session.details = {
          id: player[0].id || player[0]._id,
          name: player[0].name,
          jwt_token: token,
          avatar: "user.png",
          is_admin: "yes",
          role: player[0].role,
          chips: player[0].chips,
          temp_chips: player[0].temp_chips,
          rake_chips: player[0].rake_chips ? player[0].rake_chips : 0,
          extraRakeChips: player[0].extraRakeChips
            ? player[0].extraRakeChips
            : 0,
          isSuperAdmin: player[0].isSuperAdmin,
          isTransferAllow: player[0].isTransferAllow
            ? player[0].isTransferAllow
            : "true",
          userId: userId,
        };

        if (player[0].avatar) {
          req.session.details.avatar = player[0].avatar;
        }

        let m_start_date = moment(
          new Date(Sys.Setting.maintenance.maintenance_start_date)
        ).format("YYYY-MM-DD HH:mm");
        let m_end_date = moment(
          new Date(Sys.Setting.maintenance.maintenance_end_date)
        ).format("YYYY-MM-DD HH:mm");
        let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");
        let maintenanceMode = false;
        if (Sys.Setting && Sys.Setting.maintenance) {
          if (
            (current_date >= m_start_date &&
              current_date <= m_end_date &&
              Sys.Setting.maintenance.status == "active") ||
            Sys.Setting.maintenance.quickMaintenance == "active"
          ) {
            maintenanceMode = true;
          }
        }

        Sys.Config.App.details.maintenanceMode = maintenanceMode;
        req.flash("success", "Welcome To Admin Panel");
        return res.redirect("/dashboard");
      } else {
        req.flash("error", "Invalid Credentials");
        return res.redirect("/admin");
      }
    } catch (e) {
      console.error("Error in postLogin :", e);
      return new Error(e);
    }
  },

  forgotPassword: async function (req, res) {
    try {
      const data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
      };

      return res.render("forgot-password", data);
    } catch (e) {
      console.log("Error in forgotPassword :", e);
      return new Error(e);
    }
  },

  forgotPasswordSendMail: async function (req, res) {
    try {
      console.log("forgotPasswordSendMail", req.body);
      let user = null;
      user = await Sys.App.Services.UserServices.getUserData({
        email: req.body.email,
      });
      if (user == null || user.length == 0) {
        req.flash(
          "error",
          "No Such User Found,Please Enter Valid Registered Email."
        );
        return res.redirect("/forgot-password");
      }
      var token = jwt.sign({ id: req.body.email }, jwtcofig.secret, {
        expiresIn: 300, // expires in 24 hours
      });

      await Sys.App.Services.UserServices.updateUserData(
        {
          _id: user[0]._id,
        },
        {
          resetPasswordToken: token,
          resetPasswordExpires: Date.now() + 60 * 60 * 60 * 60 * 24,
        }
      );
      var mailOptions = {
        to: req.body.email,
        from: "Wonga Swiss 4.0",
        subject: "Wonga Swiss 4.0 Password Reset",
        text:
          "You are receiving this because you (or someone else) have requested the reset of the password for your account.\n\n" +
          "Please click on the following link, or paste this into your browser to complete the process:\n\n" +
          "http://" +
          req.headers.host +
          "/reset-password/" +
          token +
          "\n\n" +
          "If you did not request this, please ignore this email and your password will remain unchanged.\n",
      };
      defaultTransport.sendMail(mailOptions, function (err) {
        if (!err) {
          req.flash(
            "success",
            "An e-mail has been sent to " +
            req.body.email +
            " with further instructions."
          );
          defaultTransport.close();
          return res.redirect("/forgot-password");
        } else {
          console.log(err);
          req.flash(
            "error",
            "Error sending mail,please try again After some time."
          );
          return res.redirect("/forgot-password");
        }
      });
    } catch (e) {
      console.log("Error in forgotPasswordSendMail :", e);
      req.flash(
        "error",
        "Error sending mail,something went."
      );
      return res.redirect("/forgot-password");
    }
  },

  resetPassword: async function (req, res) {
    try {
      var data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
      };
      let user = null;
      var query = {
        resetPasswordToken: req.params.token,
        resetPasswordExpires: { $gt: Date.now() },
      };
      user = await Sys.App.Services.UserServices.getUserData({
        resetPasswordToken: req.params.token,
        resetPasswordExpires: { $gt: Date.now() },
      });

      // if (user == null || user.length == 0) {
      //   req.flash("error", "Password reset token is invalid or has expired.");
      //   return res.redirect("/forgot-password");
      // }
      data.user = user[0];
      console.log("final user", data);
      return res.render("reset-password", data);
    } catch (e) {
      console.log("Error in resetPassword :", e);
      return new Error(e);
    }
  },

  postResetPassword: async function (req, res) {
    try {
      var data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
      };
      let user = null;
      user = await Sys.App.Services.UserServices.getUserData({
        resetPasswordToken: req.params.token,
        resetPasswordExpires: { $gt: Date.now() },
      });

      if (user == null || user.length == 0) {
        req.flash("error", "Password reset token is invalid or has expired.");
        return res.redirect("/forgot-password");
      }

      await Sys.App.Services.UserServices.updateUserData(
        {
          _id: req.body.id,
        },
        {
          password: bcrypt.hashSync(
            req.body.pass_confirmation,
            bcrypt.genSaltSync(8),
            null
          ),
        }
      );
      req.flash(
        "success",
        "Password updated successfully,Now you can Login with your New Pasword."
      );
      return res.redirect("/admin");
    } catch (e) {
      console.log("Error in postResetPassword :", e);
      req.flash("error", "Error while upating password");
      return res.redirect(req.header("Referer"));
    }
  },

  logout: async function (req, res) {
    console.log("Logout");
    try {
      req.session.destroy(function (err) {
        if (err) {
          console.error("Auth backend error :", err);
        }
        return res.redirect("/admin");
      });
    } catch (e) {
      console.log("Error in logout :", e);
      return res.redirect("/admin");
    }
  },

  profile: async function (req, res) {
    // console.log("session details id----------->",req.session.details.id);
    try {
      let user = await Sys.App.Services.UserServices.getSingleUserData({
        _id: req.session.details.userId,
      });
      let data = {
        App: Sys.Config.App.details,
        Agent: req.session.details,
        error: req.flash("error"),
        success: req.flash("success"),
        user: user,
      };
      return res.render("profile", data);
    } catch (e) {
      console.log("Error in profile : ", e);
      return new Error(e);
    }
  },

  profileUpdate: async function (req, res) {
    try {
      let user = await Sys.App.Services.UserServices.getSingleUserData({
        _id: req.body.id,
      });
      if (user) {
        await Sys.App.Services.UserServices.updateUserData(
          {
            _id: req.body.id,
          },
          {
            email: req.body.email,
            name: req.body.name,
          }
        );
        req.flash("success", "Profile Updated Successfully");
        res.redirect("/profile");
      } else {
        req.flash("error", "Error in Profile Update");
        return res.redirect("/profile");
      }
    } catch (e) {
      console.error("Error in profileUpdate :", e);
      req.flash("error", "Error in Profile Update");
      return res.redirect("/profile");
    }
  },

  changePassword: async function (req, res) {
    try {
      let user = await Sys.App.Services.UserServices.getSingleUserData({
        _id: req.body.id,
      });
      console.log(
        "CCNP:-TP TP ",
        req.body.pass_confirmation,
        " time:-",
        new Date()
      );
      if (user) {
        await Sys.App.Services.UserServices.updateUserData(
          {
            _id: req.body.id,
          },
          {
            password: bcrypt.hashSync(
              req.body.pass_confirmation,
              bcrypt.genSaltSync(8),
              null
            ),
          }
        );
        req.flash("success", "Password update successfully");
        res.redirect("/profile");
      } else {
        req.flash("error", "Password not update.");
        return res.redirect("/profile");
      }
    } catch (e) {
      console.log("Error in ChangePassword :", e);
      req.flash("error", "Password not update.");
      return res.redirect("/profile");
    }
  },

  changeAvatar: async function (req, res) {
    try {
      if (req.files) {
        let image = req.files.avatar;
        let re = /(?:\.([^.]+))?$/;
        let ext = re.exec(image.name)[1];
        let fileName = Date.now() + "." + ext;
        // Use the mv() method to place the file somewhere on your server
        image.mv("./public/profile/" + fileName, async function (err) {
          if (err) {
            req.flash("error", "Error Uploading Profile Avatar");
            return res.redirect("/profile");
          }

          let user = await Sys.App.Services.UserServices.getSingleUserData({
            _id: req.body.id,
          });
          if (user) {
            await Sys.App.Services.UserServices.updateUserData(
              {
                _id: req.body.id,
              },
              {
                avatar: fileName,
              }
            );
            req.session.details.avatar = fileName;

            req.flash("success", "Profile Avatar Updated Successfully");
            res.redirect("/profile");
          } else {
            req.flash("error", "Error in Profile Avatar Update");
            return res.redirect("/profile");
          }
        });
      } else {
        req.flash("success", "Profile Avatar Updated Successfully");
        res.redirect("/profile");
      }
    } catch (e) {
      console.log("Error in changeAvatar : ", e);
      req.flash("error", "Error in Profile Avatar Update");
      return res.redirect("/profile");
    }
  },


  // Game 
  uploadProfilePicture: async function (req, res) {
    try {
      console.log("uploadProfilePicture", req.body);
      console.log("uploadProfilePicture files", req.files);

      let { authToken, playerId } = req.body;
      // let authenticatedEvent = AesEncryptions.eventAuthentication(authToken, playerId);
      // if (!authenticatedEvent.status) {
      //   return res.status(401).json({
      //     status: false,
      //     statusCode: 401,
      //     result: null,
      //     message: authenticatedEvent.message
      //   });
      // }

      let playerData = await Sys.App.Services.PlayerServices.getSinglePlayerData({ _id: playerId })
      if (!playerData) {
        return res.status(400).json({
          status: false,
          statusCode: 400,
          result: null,
          message: "Player Not found"
        });
      }

      if (!req.files && !req.files.avatar) {
        return res.status(400).json({
          status: false,
          statusCode: 400,
          result: null,
          message: "No image uploaded"
        });
      }

      let image = req.files.avatar;

      let ext = image.mimetype ? image.mimetype.split("/")[1] : 'jpg';
      let fileName = Date.now() + "." + ext;
      image.mv("./public/profile/" + fileName, async function (err) {
        if (err) {
          return res.status(500).json({
            status: false,
            statusCode: 500,
            result: null,
            message: "Error uploading profile picture"
          });
        }
        console.log("fileName", fileName);

        let updatedData = {
          profilePicUrl: `/profile/${fileName}`
        }

        if (playerData.characterData.gender == 'male') {
          updatedData.characterData = {
            gender: "male",
            name: "M-01",
            hairstyle: "",
            upperCloth: "",
            lowerCloth: "",
          }
        } else {
          updatedData.characterData = {
            gender: "female",
            name: "F-01",
            hairstyle: "",
            upperCloth: "",
            lowerCloth: "",
          }
        }

        const updatedPlayer = await Sys.App.Services.PlayerServices.updateOnePlayerData({
          _id: playerId,
        }, updatedData, { new: false });

        if (updatedPlayer && updatedPlayer.profilePicUrl) {
          try {
            await fs.unlink('public' + updatedPlayer.profilePicUrl);
          } catch (error) {
            console.log("Error in deleting profile picture :", error);
          }
        }

        Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(updatedPlayer.id);

        return res.status(200).json({
          status: true,
          statusCode: 200,
          result: `/profile/${fileName}`,
          message: "Profile picture uploaded successfully"
        });
      });
    } catch (e) {
      console.log("Error in uploadProfilePicture :", e);
      return res.status(500).json({
        status: false,
        statusCode: 500,
        result: null,
        message: "Server Error"
      });
    }
  }
};
