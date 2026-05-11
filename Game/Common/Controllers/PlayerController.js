const Sys = require("../../../Boot/Sys");
const bcrypt = require("bcryptjs");
const moment = require("moment");
const momentTZ = require("moment-timezone");
const nodemailer = require("nodemailer");
const htmlToText = require("html-to-text");
const fortuna = require("javascript-fortuna");
const { v1: uuidv1 } = require("uuid");
const LoginDecryption = require("../../../Helper/LoginDecryption");
const fs = require("node:fs/promises");
fortuna.init();

const defaultTransport = nodemailer.createTransport({
  host: Sys.Config.App.smtpMailer.host,
  port: Sys.Config.App.smtpMailer.port,
  secure: true,
  auth: {
    user: Sys.Config.App.smtpMailer.user,
    pass: Sys.Config.App.smtpMailer.pass,
  },
});

module.exports = {

  playerRegister: async function (socket, data) {
    try {
      /**
       * check validation
       */
      const isValid = await Sys.Game.Common.Middleware.validation(
        "playerRegister",
        data
      );
      if (!isValid.success) {
        return {
          status: "fail",
          result: null,
          message: isValid.error,
          statusCode: 400,
        };
      }

      let m_start_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_start_date)
      ).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_end_date)
      ).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");

      if (
        (current_date >= m_start_date &&
          current_date <= m_end_date &&
          Sys.Setting.maintenance.status == "active") ||
        Sys.Setting.maintenance.quickMaintenance == "active"
      ) {
        if (Sys.Setting.maintenance.quickMaintenance == "active") {
          return {
            status: "fail",
            result: null,
            message:
              Sys.Setting.maintenance.message +
              "\n We will come back very shortly!",
            statusCode: 400,
          };
        }
        return {
          status: "fail",
          result: null,
          message:
            Sys.Setting.maintenance.message +
            "\n You can login after " +
            Sys.Setting.maintenance.maintenance_end_date,
          statusCode: 400,
        };
      }
      let defaultSettings =
        await Sys.App.Services.SettingsServices.getSettingsData();
      if (defaultSettings instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: defaultSettings.message,
          statusCode: 401,
        };
      }
      if (!defaultSettings) {
        defaultSettings = {
          defaultChips: 0,
        };
      }

      let isCash = true;
      if (data.os && data.appVersion) {
        if (
          (data.os == "android" &&
            data.appVersion >= Sys.Setting.android_version) ||
          (data.os == "ios" && data.appVersion >= Sys.Setting.ios_version) ||
          (data.os == "webgl" && data.appVersion >= Sys.Setting.web_version) ||
          data.os == "other"
        ) {
          if (
            (data.os == "android" &&
              data.appVersion > Sys.Setting.android_version) ||
            (data.os == "ios" && data.appVersion > Sys.Setting.ios_version)
          ) {
            isCash = false;
            defaultSettings.defaultChips = 10000;
          }

          if (data.username && data.password) {
            let mobile = +data.mobile;
            console.log("mobile", mobile);

            data.username = data.username.toLowerCase();
            if (Object.is(mobile, NaN) == true) {
              return {
                status: "fail",
                result: null,
                message: "please enter a valid mobile number",
                statusCode: 400,
              };
            }

            // Check Username & Email Already Avilable
            let isExit =
              await Sys.Game.Common.Services.PlayerServices.getOneByData({
                username: data.username,
                deleted: false,
              });
            if (isExit) {
              // When Player Found
              return {
                status: "fail",
                result: null,
                message: "Username already taken.",
                statusCode: 401,
              };
            }
            let isEmailExit =
              await Sys.Game.Common.Services.PlayerServices.getOneByData({
                email: data.email,
                deleted: false,
              });
            if (isEmailExit) {
              // When Player Found
              return {
                status: "fail",
                result: null,
                message: "Email already taken.",
                statusCode: 401,
              };
            }

            let password = data.password;
            if (password.length == 60) {
              data.password = bcrypt.hashSync(data.password, 10);
            } else {
              data.password = data.password;
            }
            let playerObj = {
              device_id: data.deviceId,
              firstname: data.firstname,
              lastname: data.lastname,
              gender: data.gender,
              username: data.username,
              password: data.password, //bcrypt.hashSync(data.password, 10),
              email: data.email,
              mobile: data.mobile,
              isFbLogin: false,
              chips: 0,
              status: "active",
              socketId: "1234",
              isCash: isCash,
              platform_os: data.os,
              fcmId: data.fcmId,
              characterData: {
                gender: data.gender,
                name: data.gender == 'female' ? 'F-01' : 'M-01',
              },
              profilePic: data.gender == 'female' ? 0 : 6,
            };

            if (data.refferralCode != "") {
              let referralPlayer =
                await Sys.Game.Common.Services.agentServices.getByDataOne({
                  $or: [
                    { username: data.refferralCode.toLowerCase() },
                    { username: data.refferralCode },
                  ],
                });
              if (referralPlayer) {
                playerObj.agentRole = referralPlayer.role;
                playerObj.agentId = referralPlayer._id;
                playerObj.agentName = referralPlayer.username;
              }
            }
            let adminData =
              await Sys.Game.Common.Services.UserServices.getSingleUserData({
                isSuperAdmin: true,
                role: "admin",
              });
            if (adminData) {

              if (!playerObj.agentId) {
                playerObj.agentRole = adminData.role;
                playerObj.agentId = adminData._id;
                playerObj.agentName = adminData.name;
              }

              let player = await Sys.Game.Common.Services.PlayerServices.create(
                playerObj
              );
              if (!player) {
                return {
                  status: "fail",
                  result: null,
                  message: "Player Not Created",
                  statusCode: 400,
                };
              }
              let transaction = {
                to: player._id,
                from: adminData._id,
                chips: defaultSettings.defaultChips,
                fromRole: "admin",
                toRole: "player",
                action: "add",
              };
              await Sys.Helper.Poker.Transaction(transaction);

              return {
                status: "success",
                result: {
                  playerId: player._id,
                  username: player.username,
                  chips: player.chips,
                  cash: "0",
                },
                message: "Player Successfully Register!",
              };
            } else {
              console.log(
                "Error in common.playerController.playerRegister: Admin Data not found"
              );
              return {
                status: "fail",
                result: null,
                message: "Player Not Created",
                statusCode: 400,
              };
            }
          } else {
            let player;
            if (data.loginType == 0) {
              isLogin = 0;
              player =
                await Sys.Game.Common.Services.PlayerServices.getOneByData({
                  isOnline: false,
                  isAuto: true,
                });
              if (!player) {
                playerCount =
                  await Sys.Game.Common.Services.PlayerServices.getCount({
                    isAuto: true,
                  });
                let count = playerCount + 1;
                loginUser = `demouser${count}`;
                key = "isAuto";
              }
            } else {
              if (data.os != "other") {
                isLogin = 1;
                if (data.deviceId == undefined || data.deviceId == "") {
                  return {
                    status: "fail",
                    result: null,
                    message: "DeviceId is required.",
                    statusCode: 401,
                  };
                }
                player =
                  await Sys.Game.Common.Services.PlayerServices.getOneByData({
                    device_id: data.deviceId,
                    isGuestPlayer: true,
                  });
                if (!player) {
                  loginUser = `guest`;
                  key = "isGuestPlayer";
                }
              } else {
                isLogin = 0;
                player =
                  await Sys.Game.Common.Services.PlayerServices.getOneByData({
                    isOnline: false,
                    isAuto: true,
                  });
                if (!player) {
                  playerCount =
                    await Sys.Game.Common.Services.PlayerServices.getCount({
                      isAuto: true,
                    });
                  let count = playerCount + 1;
                  loginUser = `demouser${count}`;
                  key = "isAuto";
                }
              }
            }

            if (!player) {
              let nameIdGenerate = await Sys.Helper.Poker.randomNumber(5);
              let playerObj = {
                device_id: data.deviceId,
                isFbLogin: false,
                username:
                  isLogin == 0 ? loginUser : `${loginUser}_${nameIdGenerate}`,
                email:
                  isLogin == 0
                    ? `${loginUser}@gmail.com`
                    : `${loginUser}_${nameIdGenerate}@gmail.com`,
                chips: defaultSettings.defaultChips,
                status: "active",
                [key]: true,
                platform_os: data.os,
                isCash: false,
              };

              player =
                await Sys.Game.Common.Services.PlayerServices.createPlayer(
                  playerObj
                );
              if (!player) {
                return {
                  status: "fail",
                  result: null,
                  message: "Player Not Created",
                  statusCode: 400,
                };
              }

              await Sys.Game.Common.Services.SocketServices.create({
                playerId: player._id,
                socketId: socket.id,
              });
            }

            Sys.ConnectedPlayers[player._id] = Sys.ConnectedPlayers[player._id]
              ? Sys.ConnectedPlayers[player._id]
              : {};
            Sys.ConnectedPlayers[player._id].socketId = socket.id;
            Sys.ConnectedPlayers[player._id].deviceId = data.deviceId;
            Sys.ConnectedPlayers[player._id].lastActiveTime = Date.now();
            const authToken = await randomString(36);
            await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
              {
                _id: player._id,
              },
              {
                socketId: socket.id,
                platform_os: data.os,
                isOnline: true,
                socketAuthToken: authToken,
              }
            );

            let historyData = {
              playerId: player._id,
              ipAddress: data.ipAddress ? data.ipAddress : "NA",
              eventName: "login",
              os: data.os,
              deviceId: data.deviceId,
              appVersion: data.appVersion,
            };
            module.exports.sendIPAddress(socket, historyData);

            return {
              status: "success",
              result: {
                playerId: player._id,
                firstname: player.firstname,
                lastname: player.lastname,
                gender: player.gender,
                username: player.username,
                chips: player.chips,
                accountNumber: player.accountNumber,
                mobile: player.mobile ? player.mobile + "" : null,
                profilePic: player.profilePic,
                isCash: player.isCash,
                isMultipleTableAllowed:
                  Sys.Setting.multitable_status == "active" ? true : false,
                isChipsTransferAllowed: player.isCash == true ? true : false,
                authToken: authToken,
                isSuperPlayer: player.isSuperPlayer,
                webGLDeviceId: data.deviceId,
                deviceId: data.deviceId,
                themeTable: player.themeTable ? parseInt(player.themeTable) : 0,
                themeBg: player.themeBg ? parseInt(player.themeBg) : 0,
                themeHomeLobbyBg: player.themeHomeLobbyBg ? parseInt(player.themeHomeLobbyBg) : 0,
                isEnableTheme: player.isEnableTheme ? 1 : 0,
                profilePicUrl: player.profilePicUrl,
                rememberModeSelection: player.rememberMe || false,
                selectedMode: player.mode || '2D',
              },
              message: "Player Successfully Login!",
            };
          }
        }

        let storeUrl = "";
        if (data.os == "android") {
          storeUrl = Sys.Setting.android_store_link;
        } else if (data.os == "ios") {
          storeUrl = Sys.Setting.ios_store_link;
        }
        return {
          status: "fail",
          result: { storeUrl: storeUrl },
          message: data.os === 'webgl' ? "New version has released.Please clear cache and refresh your app." : "updateApp",
          statusCode: 401,
        };
      }

      return {
        status: "fail",
        result: null,
        message: "Please update the game from app store.",
        statusCode: 401,
      };
    } catch (e) {
      console.log("Error in create Player :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  playerLogin: async function (socket, data) {
    try {
      let m_start_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_start_date)
      ).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_end_date)
      ).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");
      if (data.os && data.appVersion) {
        if (
          (data.os == "android" && data.appVersion >= Sys.Setting.android_version) ||
          (data.os == "ios" && data.appVersion >= Sys.Setting.ios_version) ||
          (data.os == "webgl" && data.appVersion >= Sys.Setting.web_version) ||
          data.os == "other"
        ) {
          data.isFbLogin = false; // Remove After Testing.
          let passwordTrue = false;
          let player = null;

          data.deviceId =
            data.deviceId == null ||
              data.deviceId == undefined ||
              data.deviceId == ""
              ? uuidv1()
              : data.deviceId;

          if (data.isFbLogin == false) {
            // if Normal Login
            let loginData = null;
            if (data.auth) {
              loginData = LoginDecryption.getLoginData(data.auth);
            }
            if (!loginData) {
              return {
                status: "fail",
                result: null,
                message: "Invalid Request",
                statusCode: 400,
              };
            } else {
              data.username = loginData.username;
              data.password = loginData.password;
            }

            if (
              data.username != "apple" &&
              data.username != "james" &&
              data.username != "dennywalker" &&
              data.username != "denmartin" &&
              data.username != "jonesmith" &&
              data.username != "Joneskelly"
            ) {
              if (
                (current_date >= m_start_date &&
                  current_date <= m_end_date &&
                  Sys.Setting.maintenance.status == "active") ||
                Sys.Setting.maintenance.quickMaintenance == "active"
              ) {
                if (Sys.Setting.maintenance.quickMaintenance == "active") {
                  return {
                    status: "fail",
                    result: null,
                    message:
                      Sys.Setting.maintenance.message +
                      "\n We will come back very shortly!",
                    statusCode: 400,
                  };
                }
                return {
                  status: "fail",
                  result: null,
                  message:
                    Sys.Setting.maintenance.message +
                    "\n You can login after " +
                    Sys.Setting.maintenance.maintenance_end_date,
                  statusCode: 400,
                };
              }
            }
            // Define Validation Rules
            let playerObj = {
              $or: [{ username: data.username }, { email: data.username }],
              deleted: false,
              isBot: false,
              isGuestPlayer: false
            };

            player = await Sys.Game.Common.Services.PlayerServices.getOneByData(
              playerObj
            );
            if (!player) {
              return {
                status: "fail",
                result: null,
                message: "Wrong Username",
                statusCode: 400,
              };
            }
            let bcryptPwd;
            if (player.password.length != 60) {
              bcryptPwd = bcrypt.hashSync(
                player.password,
                bcrypt.genSaltSync(8),
                null
              );
            } else {
              bcryptPwd = player.password;
            }

            if (bcrypt.compareSync(data.password, bcryptPwd)) {
              if (player.status == "Block") {
                return {
                  status: "fail",
                  result: null,
                  message: "Oops You are Blocked,please Contact Administrator.",
                  statusCode: 400,
                };
              }
              passwordTrue = true;
            } else {
              // Passwords don't match
            }
          } else {
            let playerObj = {
              isFbLogin: true,
              appId: data.appId,
              deleted: false,
            };

            player = await Sys.Game.Common.Services.PlayerServices.getOneByData(
              playerObj
            );
            if (!player) {
              playerObj = {
                deviceId: data.deviceId,
                isFbLogin: true,
                username: player.username,
                appId: data.appId,
                deviceId: data.deviceId,
                ip: data.ip,
                cash: 0,
                chips: 1000,
                status: "active",
                platform_os: data.os,
              };

              player = await Sys.Game.Common.Services.PlayerServices.create(
                playerObj
              );
              if (!player) {
                return {
                  status: "fail",
                  result: null,
                  message: "Player Not Created",
                  statusCode: 400,
                };
              }
            }
            passwordTrue = true;
          }
          console.log("passwordTrue", passwordTrue);

          if (passwordTrue) {
            /* if(player.socketId){
              console.log("Player Force Logout Send.")
              await Sys.Io.to(player.socketId).emit('forceLogOut',{
                playerId:  player.id
              });
            } */
            console.log("player.id:********", player.id);
            console.log("Sys.ConnectedPlayers[player.id]:********", Sys.ConnectedPlayers[player.id]);
            if (
              Sys.ConnectedPlayers[player.id] &&
              Sys.ConnectedPlayers[player.id].socketId
            ) {
              console.log(
                "Self Player Force Logout Send. Because of already login"
              );

              console.log("Player Force Logout Send.");
              await Sys.Io.to(Sys.ConnectedPlayers[player.id].socketId).emit(
                "forceLogOut",
                {
                  playerId: player.id,
                  message:
                    "You are logged off due to login from another device.",
                }
              );
            }
            let deviceIdMatching = Sys.ConnectedPlayers[player.id]
              ? false
              : true;
            console.log("deviceIdMatching", deviceIdMatching);
            if (
              Sys.ConnectedPlayers[player.id] &&
              Sys.ConnectedPlayers[player.id].deviceId
            ) {
              if (Sys.ConnectedPlayers[player.id].deviceId == data.deviceId) {
                console.log("both devices are same");
                deviceIdMatching = true;
              }
            }
            console.log("deviceIdMatching", deviceIdMatching);

            Sys.ConnectedPlayers[player.id] = Sys.ConnectedPlayers[player.id]
              ? Sys.ConnectedPlayers[player.id]
              : {};
            Sys.ConnectedPlayers[player.id].socketId = socket.id;
            Sys.ConnectedPlayers[player.id].deviceId = data.deviceId;
            Sys.ConnectedPlayers[player.id].lastActiveTime = Date.now();

            player.isFbLogin = false;
            if (data.AppId != "") {
              player.isFbLogin = true;
            }
            const authToken = await randomString(36);
            await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
              {
                _id: player.id,
              },
              {
                socketId: socket.id,
                platform_os: data.os,
                fcmId: data.fcmId,
                socketAuthToken: authToken,
              }
            );

            let historyData = {
              playerId: player.id,
              ipAddress: data.ipAddress ? data.ipAddress : "NA",
              eventName: "login",
              os: data.os,
              deviceId: data.deviceId,
              appVersion: data.appVersion,
            };
            module.exports.sendIPAddress(socket, historyData);
            console.log(
              "player socket id on login",
              socket.id,
              player.username
            );
            // console.log("player.profilePic", player);

            socket.join(player.id);

            return {
              status: "success",
              result: {
                playerId: player.id,
                firstname: player.firstname,
                lastname: player.lastname,
                gender: player.gender || 'Female',
                username: player.username,
                nickname: player.username,
                chips: player.chips,
                cash: player.cash,
                accountNumber: player.accountNumber,
                mobile: player.mobile ? player.mobile + "" : null,
                email: player.email ? player.email + "" : null,
                uniqId: player.uniqId,
                profilePic: player.profilePic,
                isCash: player.isCash,
                isMultipleTableAllowed:
                  Sys.Setting.multitable_status == "active" ? true : false,
                isChipsTransferAllowed: player.isCash == true ? true : false,
                authToken: authToken,
                isSuperPlayer: player.isSuperPlayer,
                webGLDeviceId: data.deviceId,
                deviceId: data.deviceId,
                themeTable: player.themeTable ? parseInt(player.themeTable) : 0,
                themeBg: player.themeBg ? parseInt(player.themeBg) : 0,
                themeHomeLobbyBg: player.themeHomeLobbyBg ? parseInt(player.themeHomeLobbyBg) : 0,
                tableBorder: player.tableBorder
                  ? parseInt(player.tableBorder)
                  : 0,
                cardBg: player.cardBg ? parseInt(player.cardBg) : 0,
                cardDeck: player.cardDeck ? parseInt(player.cardDeck) : 0,
                isEnableTheme: player.isEnableTheme ? 1 : 0,
                profilePicUrl: player.profilePicUrl ? player.profilePicUrl : "",
                rememberModeSelection: player.rememberMe || false,
                selectedMode: player.mode || '2D',
                avatarDetails: player.characterData || {},
              },
              message: "Player Successfully Login!",
            };
          }
          return {
            status: "fail",
            result: null,
            message: "Invalid credentials!",
            statusCode: 401,
          };
        }

        let storeUrl = "";
        if (data.os == "android") {
          storeUrl = Sys.Setting.android_store_link;
        } else if (data.os == "ios") {
          storeUrl = Sys.Setting.ios_store_link;
        } else {
          storeUrl = "";
        }

        return {
          status: "fail",
          result: { storeUrl: storeUrl },
          message: data.os === 'webgl' ? "New version has released.Please clear cache and refresh your app." : "updateApp",
          statusCode: 401,
        };
      }

      return {
        status: "fail",
        result: null,
        message: "Please update the game from app store.",
        statusCode: 401,
      };
    } catch (error) {
      console.log("Error in Login :", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  deleteAccount: async function (socket, data) {
    console.log("deleteAccount----", data);
    try {
      if (!data.playerId) {
        return { status: "fail", message: "Player Not Found" };
      }
      var playerId = data.playerId;

      var userData = await Sys.Game.Common.Services.PlayerServices.getOneByData(
        { _id: playerId, deleted: false }
      );
      console.log("userData---", userData);
      if (!userData) {
        return { status: "fail", message: "Player Not Found !" };
      }
      // var updateUser = await Sys.Game.Common.Services.PlayerServices.update({ _id: playerId })
      var updateUser = await Sys.Game.Common.Services.PlayerServices.update(
        { _id: playerId },
        { deleted: true }
      );
      console.log("updateUser---", updateUser);
      if (updateUser) {
        return {
          status: "success",
          message: "Your Account is Successfully Deleted.",
        };
      } else {
        return {
          status: "fail",
          message: "Something Went Wrong, Please Try Again.",
        };
      }
    } catch (error) {
      console.log("Error when user deleteAccount data check: ", error);
      return {
        status: "fail",
        message: "Something Wan't Wrong, Please Try Again.",
      };
    }
  },

  reconnectPlayer: async function (socket, data) {
    try {
      if (data.playerId) {
        let player = await Sys.Game.Common.Services.PlayerServices.getOneByData(
          { _id: data.playerId },
          "socketId",
          null
        );
        console.log("reconnect player", player);
        let deviceIdMatching = false;
        if (!player) {
          return { status: "fail", message: "Player Not Found !" };
        }
        if (
          Sys.ConnectedPlayers[player.id] &&
          Sys.ConnectedPlayers[player.id].deviceId
        ) {
          if (Sys.ConnectedPlayers[player.id].deviceId == data.deviceId) {
            deviceIdMatching = true;
          }
        }

        const update = {
          isOnline: true,
          socketId: socket.id
        }

        await Sys.Game.Common.Services.PlayerServices.update(data.playerId, update);
        console.log("player.socketId:********", socket.id);
        console.log("Player socket data before validation", Sys.ConnectedPlayers[player.id]);


        if (
          Sys.ConnectedPlayers[player.id] &&
          Sys.ConnectedPlayers[player.id].socketId &&
          Sys.ConnectedPlayers[player.id].socketId !== socket.id
        ) {
          console.log("Player Force Logout Send.");
          await Sys.Io.to(Sys.ConnectedPlayers[player.id].socketId).emit(
            "forceLogOut",
            {
              playerId: player.id,
              message: "You are logged off due to login from another device.",
            }
          );
        }

        Sys.ConnectedPlayers[player.id] = Sys.ConnectedPlayers[player.id]
          ? Sys.ConnectedPlayers[player.id]
          : {};
        Sys.ConnectedPlayers[player.id].socketId = socket.id;
        Sys.ConnectedPlayers[player.id].deviceId = data.deviceId;
        Sys.ConnectedPlayers[player.id].lastActiveTime = Date.now();

        console.log("Player socket data after validation", player.socketId, Sys.ConnectedPlayers[player.id]);


        if (Sys.Io.sockets.connected[player.socketId] && player.socketId !== socket.id) {
          console.log("Player Force Logout Send.");
          await Sys.Io.to(player.socketId).emit("forceLogOut", {
            playerId: player.id,
            message: "You are logged off due to login from another device.",
          });
        }

        let historyData = {
          playerId: player.id,
          ipAddress: data.ipAddress ? data.ipAddress : "NA",
          eventName: "reconnect",
          os: data.os ? data.os : "NA",
          deviceId: data.deviceId ? data.deviceId : "NA",
          appVersion: data.appVersion ? data.appVersion : "NA",
        };
        module.exports.sendIPAddress(socket, historyData);

        socket.join(player.id);

        return {
          status: "success",
          result: null,
          message: "Player Reconnect Success!",
        };
      } else {
        return {
          status: "success",
          result: null,
          message: "Player Reconnect Failed!",
        };
      }

    } catch (error) {
      console.error("Error in reconnectPlayer :", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  checkRunningGame: async function (socket, data) {
    try {
      let player = await Sys.Game.Common.Services.PlayerServices.getById(
        data.playerId
      );
      if (player) {
        let runningGames =
          await Sys.Game.Common.Services.playerGameHistoryServices.findRunningGame(
            data.playerId
          );
        if (runningGames.length > 0) {
          let roomArray = [];
          for (let i = 0; i < runningGames.length; i++) {
            roomArray.push({
              roomId: runningGames[i].room.id,
              tableNumber: runningGames[i].room.tableNumber,
              isTournament: runningGames[i].isTournament,
              tournamentType: runningGames[i].tournamentType,
              type: runningGames[i].type,
              namespaceString:
                runningGames[i].tournamentType == "regular"
                  ? runningGames[i].type == "texas" &&
                    runningGames[i].tournamentType == "regular"
                    ? Sys.Config.Namespace.CashRegularTexas
                    : Sys.Config.Namespace.CashRegularOmaha
                  : runningGames[i].type == "texas" &&
                    runningGames[i].tournamentType == "sng"
                    ? Sys.Config.Namespace.CashSngTexas
                    : Sys.Config.Namespace.CashSngOmaha,
              pokerGameType: runningGames[i].type,
              pokerGameFormat:
                runningGames[i].tournamentType == "regular"
                  ? "tournament"
                  : "sng",
            });
          }
          console.log("=======================");
          console.log("=======================");
          console.log("ROOOMARRAAY", roomArray);
          console.log("=======================");
          console.log("=======================");
          // Running Game List
          return {
            status: "success",
            result: roomArray,
            message: "Player Running Game List!",
          };
        } else {
          return {
            status: "fail",
            result: null,
            message: "No Running Game Found!",
            statusCode: 400,
          };
        }
      }
      return {
        status: "fail",
        result: null,
        message: "No Player Found!",
        statusCode: 400,
      };
    } catch (error) {
      console.log("Error in Update Player :", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  updateProfile: async function (socket, data) {
    try {
      let updatedPlayer = await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
        {
          _id: data.playerId,
        },
        {
          firstname: data.firstname,
          lastname: data.lastname,
          mobile: data.mobile,
          gender: data.gender,
        }
      );
      if (!updatedPlayer) {
        return {
          status: "fail",
          result: null,
          message: "Player Not Found!",
          statusCode: 400,
        };
      }
      Sys.Game.Common.Broadcasts.CommonBroadcasts.sendPlayerProfileUpdate(updatedPlayer.id);
      return {
        status: "success",
        result: updatedPlayer,
        message: "Player Profile Successfully Updated!",
      };
    } catch (error) {
      console.log("Error in Update Player :", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  changeUsername: async function (socket, data) {
    try {
      var isUserName =
        await Sys.Game.Common.Services.PlayerServices.getOneByData({
          username: data.newUsername,
        });
      if (isUserName == null) {
        let updatedPlayer = false;
        updatedPlayer = await Sys.Game.Common.Services.PlayerServices.update(
          {
            _id: data.playerId,
          },
          { username: data.newUsername }
        );
        if (updatedPlayer) {
          let playerData =
            await Sys.Game.Common.Services.PlayerServices.getOneByData({
              id: data.playerId,
            });
          return {
            status: "success",
            result: playerData,
            message: "Username Updated!",
          };
        }
      } else {
        return {
          status: "fail",
          result: null,
          message: "Username already exists",
          statusCode: 400,
        };
      }
    } catch (error) {
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  changeEmail: async function (socket, data) {
    try {
      let isEmail = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        email: data.email,
      });
      if (isEmail == null) {
        let updatedPlayer = false;
        updatedPlayer = await Sys.Game.Common.Services.PlayerServices.update(
          {
            _id: data.playerId,
          },
          { email: data.email }
        );
        if (updatedPlayer) {
          let playerData =
            await Sys.Game.Common.Services.PlayerServices.getOneByData({
              id: data.playerId,
            });
          return {
            status: "success",
            result: playerData,
            message: "Username Updated!",
          };
        }
      } else {
        return {
          status: "fail",
          result: null,
          message: "Username already exists",
          statusCode: 400,
        };
      }
    } catch (error) {
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  playerLogout: async function (socket, data) {
    try {
      console.log(
        "In playerLogout function Sys.ConnectedPlayers[data.playerId]",
        Sys.ConnectedPlayers[data.playerId]
      );
      if (
        Sys.ConnectedPlayers[data.playerId] &&
        Sys.ConnectedPlayers[data.playerId].lastActiveTime
      ) {
        let yesterDayTime = new Date();
        yesterDayTime.setDate(yesterDayTime.getDate() - 1);
        Sys.ConnectedPlayers[data.playerId].lastActiveTime = yesterDayTime.getTime();
        // console.log("Updated Sys.ConnectedPlayers[data.playerId]", Sys.ConnectedPlayers[data.playerId]);

        await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
          {
            _id: data.playerId,
          },
          {
            isOnline: false,
          }
        );

        await Sys.Game.Common.Services.SocketServices.update({
          playerId: data.playerId,
          socketId: "",
        });

        // remove player from rooms if game is not running
        await Sys.Game.Common.Controllers.RoomController.removePlayerFromRooms(socket, data.playerId);

        socket.leave(data.playerId);

        return {
          status: "success",
          result: null,
          message: "Player Logout",
        };
      } else {
        return {
          status: "fail",
          result: null,
          message: "Player is not loggedin",
        };
      }
      // await Sys.Game.Common.Services.SocketServices.update({
      // 	playerId: data.playerId,
      // 	socketId: ''
      // });
    } catch (error) {
      console.log("Error in Logout Player :", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  playerProfile: async function (socket, data) {
    try {
      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        _id: data.playerId,
        deleted: false,
      });
      if (player) {
        return {
          status: "success",
          result: {
            playerId: player.id,
            email: player.email,
            username: player.username,
            avatar: player.profilePic,
            chips: player.chips || 0,
            mobile: player.mobile ? player.mobile + "" : null,
          },
          message: "Player Data Found",
        };
      }
      return {
        status: "fail",
        result: null,
        message: "Player Not Found",
        statusCode: 400,
      };
    } catch (e) {
      console.log("Error in getting player profile :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  playerGameHistory: async function (socket, data) {
    try {
      // let query = { history: { $elemMatch: { playerId: data.playerId }} };
      // let games = await Sys.Game.Common.Services.GameServices.getByData(query, null, { sort: {_id:-1}, limit:10 });
      const pageNo = parseInt(data.pageNo) || 1;
      console.log("pageNo", pageNo);
      const resPerPage = 25;
      let query = { history: { $elemMatch: { playerId: data.playerId } } };

      if (data.startDate && data.endDate) {
        query = {
          history: { $elemMatch: { playerId: data.playerId } },
          createdAt: {
            $gte: data.startDate,
            $lt: data.endDate,
          },
        };
      }

      let games = await Sys.Game.Common.Services.GameServices.getByData(
        query,
        null,
        {
          sort: { _id: -1 },
          limit: resPerPage,
          skip: resPerPage * (pageNo - 1),
        }
      );
      let totalRecords =
        await Sys.Game.Common.Services.GameServices.getGameCount(query);
      if (games && games.length > 0) {
        const result = await Promise.all(
          games.map(async (game) => {
            const winnerResult = game.winners.find(w => w.playerId === data.playerId) || {};
            const playerData = game.players.find(p => p.id === data.playerId) || {};
            const rooms = await Sys.Game.Common.Services.RoomServices.getById(game.roomId);

            return {
              gameId: game._id,
              handNumber: game.gameNumber,
              gameName: rooms ? rooms.tableNumber : '',
              dateTime: momentTZ(new Date(game.createdAt)).tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format("YYYY/MM/DD, h:mm a"), //moment(game.createdAt).format("YYYY/MM/DD, h:mm a"),
              handCards: playerData.cards || [],
              winner: {
                winningAmount: winnerResult.amount ? parseFloat(winnerResult.amount) : 0,
                winningHands: winnerResult.bestCards || [],
              },
            };
          })
        );
        return {
          status: "success",
          result: {
            gamesHistoryList: result,
            recordsTotal: totalRecords,
            currentPage: pageNo,
            totalPages: Math.ceil(totalRecords / resPerPage),
            resultPerPage: resPerPage,
          },
          message: "Player's Game History Found",
        };
      }

      return {
        status: "fail",
        result: null,
        message: "No Game History Found for this player.",
        statusCode: 400,
      };
    } catch (e) {
      console.log("Error in getting playerGameHistory :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },
  createGuest: async function (socket, data) {
    try {

      let m_start_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_start_date)
      ).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_end_date)
      ).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");
      if (data.os && data.appVersion) {
        if (
          (data.os == "android" && data.appVersion >= Sys.Setting.android_version) ||
          (data.os == "ios" && data.appVersion >= Sys.Setting.ios_version) ||
          (data.os == "webgl" && data.appVersion >= Sys.Setting.web_version) ||
          data.os == "other"
        ) {
          let player, loginUser, key, playerCount, isLogin;
          let passwordTrue = false;

          if (data.loginType == 0) {
            console.log("data.loginType", data.loginType);
            isLogin = 0;
            player = await Sys.Game.Common.Services.PlayerServices.getOneByData(
              {
                isOnline: false,
                isAuto: true,
              }
            );
            console.log("player AUTO PLAYER loginType ==0 ", player);
            if (!player) {
              playerCount =
                await Sys.Game.Common.Services.PlayerServices.getCount({
                  isAuto: true,
                });
              console.log(
                "player AUTO PLAYER playerCount loginType ==0 ",
                playerCount
              );
              let count = playerCount + 1;
              loginUser = `aisdemo${count}`;
              key = "isAuto";
            }
          } else {
            if (data.os != "other") {
              isLogin = 1;
              if (data.deviceId == undefined || data.deviceId == "") {
                return {
                  status: "fail",
                  result: null,
                  message: "DeviceId is required.",
                  statusCode: 401,
                };
              }
              player =
                await Sys.Game.Common.Services.PlayerServices.getOneByData({
                  device_id: data.deviceId,
                  isGuestPlayer: true,
                });
              console.log("player", player);
              if (!player) {
                loginUser = `guest`;
                key = "isGuestPlayer";
              }
            } else {
              isLogin = 0;
              player =
                await Sys.Game.Common.Services.PlayerServices.getOneByData({
                  isOnline: false,
                  isAuto: true,
                });
              if (!player) {
                playerCount =
                  await Sys.Game.Common.Services.PlayerServices.getCount({
                    isAuto: true,
                  });
                let count = playerCount + 1;
                loginUser = `aisdemo${count}`;
                key = "isAuto";
              }
            }
          }
          console.log("passwordTrue", passwordTrue);

          console.log("player", player);
          if (!player) {
            let nameIdGenerate = await Sys.Helper.Poker.randomNumber(5);

            let getRandomNumber = await Sys.Helper.Poker.getRandomIntInclusive(13, 19);
            let maleName = 'M-0' + (getRandomNumber - 12);
            console.log("maleName", getRandomNumber, maleName);

            let playerObj = {
              device_id: data.deviceId,
              isFbLogin: false,
              username:
                isLogin == 0 ? loginUser : `${loginUser}_${nameIdGenerate}`,
              // deviceId: data.deviceId,
              email:
                isLogin == 0
                  ? `${loginUser}@gmail.com`
                  : `${loginUser}_${nameIdGenerate}@gmail.com`,
              cash: 1000,
              chips: 1000,
              status: "active",
              [key]: true,
              platform_os: data.os,
              isCash: false,
              profilePic: getRandomNumber,
              characterData: {
                gender: 'male',
                name: maleName,
                hairstyle: '',
                upperCloth: '',
                lowerCloth: '',
              }
              // isCash: false
            };

            player = await Sys.Game.Common.Services.PlayerServices.createPlayer(
              playerObj
            );
            if (!player) {
              return {
                status: "fail",
                result: null,
                message: "Player Not Created",
                statusCode: 400,
              };
            }
            const authToken = await randomString(36);
            await Sys.Game.Common.Services.PlayerServices.update(
              { _id: player._id },
              {
                socketId: socket.id,
                isOnline: true,
                socketAuthToken: authToken,
              }
            );
            await Sys.Game.Common.Services.SocketServices.create({
              playerId: player._id,
              socketId: socket.id,
            });
          }
          Sys.ConnectedPlayers[player._id] = Sys.ConnectedPlayers[player._id]
            ? Sys.ConnectedPlayers[player._id]
            : {};
          Sys.ConnectedPlayers[player._id].socketId = socket.id;
          Sys.ConnectedPlayers[player._id].deviceId = data.deviceId;
          Sys.ConnectedPlayers[player._id].lastActiveTime = Date.now();
          const authToken = await randomString(36);
          await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
            {
              _id: player._id,
            },
            {
              socketId: socket.id,
              platform_os: data.os,
              isOnline: true,
              socketAuthToken: authToken,
            }
          );

          let historyData = {
            playerId: player._id,
            ipAddress: data.ipAddress ? data.ipAddress : "NA",
            eventName: "login",
            os: data.os,
            deviceId: data.deviceId,
            appVersion: data.appVersion,
          };
          module.exports.sendIPAddress(socket, historyData);
          console.log("player socket id on login", socket.id, player.username);
          console.log("player.profilePic", player);
          passwordTrue = true;
          if (passwordTrue) {
            socket.join(player.id);

            let response = {
              playerId: player.id,
              firstname: player.firstname,
              lastname: player.lastname,
              gender: player.gender || 'Female',
              username: player.username,
              nickname: player.username,
              chips: player.chips,
              cash: player.cash,
              accountNumber: player.accountNumber,
              mobile: player.mobile ? player.mobile + "" : null,
              email: player.email ? player.email + "" : null,
              uniqId: player.uniqId,
              profilePic: player.profilePic,
              isCash: player.isCash,
              isMultipleTableAllowed:
                Sys.Setting.multitable_status == "active" ? true : false,
              isChipsTransferAllowed: player.isCash == true ? true : false,
              authToken: authToken,
              isSuperPlayer: player.isSuperPlayer,
              webGLDeviceId: data.deviceId,
              deviceId: data.deviceId,
              themeTable: player.themeTable ? parseInt(player.themeTable) : 0,
              themeBg: player.themeBg ? parseInt(player.themeBg) : 0,
              themeHomeLobbyBg: player.themeHomeLobbyBg ? parseInt(player.themeHomeLobbyBg) : 0,
              tableBorder: player.tableBorder
                ? parseInt(player.tableBorder)
                : 0,
              cardBg: player.cardBg ? parseInt(player.cardBg) : 0,
              cardDeck: player.cardDeck ? parseInt(player.cardDeck) : 0,
              isEnableTheme: player.isEnableTheme ? 1 : 0,
              profilePicUrl: player.profilePicUrl ? player.profilePicUrl : "",
              rememberModeSelection: player.rememberMe || false,
              selectedMode: player.mode || '2D',
              avatarDetails: player.characterData || {},
            }

            return {
              status: "success",
              result: response,
              message: "Player Successfully Login!",
            };
          }
          // return {
          // 	status: 'fail',
          // 	result: null,
          // 	message: 'Invalid credentials!',
          // 	statusCode: 401
          // }
        }

        let storeUrl = "";
        if (data.os == "android") {
          storeUrl = Sys.Setting.android_store_link;
        } else if (data.os == "ios") {
          storeUrl = Sys.Setting.ios_store_link;
        } else {
          storeUrl = "";
        }

        return {
          status: "fail",
          result: { storeUrl: storeUrl },
          message: "updateApp",
          statusCode: 401,
        };
      }

      return {
        status: "fail",
        result: null,
        message: "Please update the game from app store.",
        statusCode: 401,
      };
    } catch (error) {
      console.log("Error in Login :", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },
  GameHistory: async function (socket, data) {
    try {
      let game = await Sys.Game.Common.Services.GameServices.getSingleGameData({
        _id: data.gameId,
      });
      if (game) {
        let startTime = moment(game.createdAt);
        let endTime = moment(game.updatedAt);
        var duration = endTime.diff(startTime, "minutes", true);
        let playerArray = [];
        let winnersArray = [];
        let handsEventsArray = [];
        let handsEventsArrayCard = [];
        for (var j = 0; j < game.players.length; j++) {
          // show only opened cards on table
          if (
            game.players[j].id != data.playerId &&
            game.players[j].isDisplayedCard != true
          ) {
            game.players[j].cards = ["BC", "BC"];
          }
          playerArray.push({
            id: game.players[j].id,
            playerName: game.players[j].playerName,
            cards: game.players[j].cards,
            isDealer: (game.dealerId && game.dealerId == game.players[j].id) ? true : false,
            isSmallBlind: (game.smallBlindId && game.smallBlindId == game.players[j].id) ? true : false,
            isBigBlind: (game.bigBlindId && game.bigBlindId == game.players[j].id) ? true : false,
          });
        }

        for (var w = 0; w < game.winners.length; w++) {
          winnersArray.push({
            id: game.winners[w].playerId,
            playerName: game.winners[w].playerName,
            winningAmount: parseFloat(game.winners[w].amount),
            winningHands: game.winners[w].bestCards,
          });
          /* for (var wk = 0; wk < winner[w].hand.length; wk++) {
            //winner[w].hand[wk] = '<img src="/card/' +winner[w].hand[wk] +'.png" width="50px">';
            winner[w].hand[wk] = winner[w].hand[wk] +'.png';
          } */
        }

        for (var h = 0; h < game.history.length; h++) {
          handsEventsArray.push({
            id: game.history[h].playerId,
            playerName: game.history[h].playerName,
            gameRound: game.history[h].gameRound,
            playerAction: "" + game.history[h].playerAction,
            betAmount: parseFloat(game.history[h].betAmount),
            card: handsEventsArrayCard,
          });
          // history[h].time = moment(new Date(history[h].time)).format('YYYY/MM/DD,h:mm:ss a');
        }

        /* for (var d = 0; d < game.board.length; d++) {
          // board[d] = '<img src="/card/' +game.board[d] +'.png" width="50px">&nbsp;&nbsp;';
          game.board[d] = game.board[d] +'.png' ;
        }
        for (var d = 0; d < game.deck.length; d++) {
          //game.deck[d] = '<img src="/card/' +game.deck[d] +'.png" width="50px">&nbsp;&nbsp;';
          game.deck[d] = game.deck[d] +'.png';
        } */
        let tableCards = {};
        if (game.board.length > 0) {
          tableCards.Flop = game.board.slice(0, 3);
          if (game.board.length > 3) {
            tableCards.Turn = game.board.slice(3, 4);
          }
          if (game.board.length > 4) {
            tableCards.River = game.board.slice(4, 5);
          }
        }

        return {
          status: "success",
          result: {
            gameHistory: {
              dataTime: moment(new Date(game.createdAt)).format(
                "YYYY/MM/DD,h:mm:ss a"
              ),
              gameName: game.gameNumber,
              stack: game.smallBlind + "/" + game.bigBlind,
              gameId: game._id,
              players: playerArray,
              winners: winnersArray,
              handsEvents: handsEventsArray,
              tableCards: tableCards,
            },
          },
          message: "Game History Found",
        };
      }
      return {
        status: "fail",
        result: null,
        message: "No Game History Found.",
        statusCode: 400,
      };
    } catch (e) {
      console.log("Error in getting GameHistory :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  Leaderboard: async function (socket, data) {
    try {
      // let players = await Sys.Game.Common.Services.PlayerServices.getByData({}, null, {sort:{"statistics.tournament.totalWonGame": -1, "statistics.tournament.noOfPlayedGames": -1}, limit: 10});
      let player = await Sys.Game.Common.Services.PlayerServices.getById(
        data.playerId
      );
      let players =
        await Sys.Game.Common.Services.PlayerServices.getPlayersByWinRate();
      console.log({ players });
      // totalgame played and won games
      let gamesPlayed =
        await Sys.Game.Common.Services.GameServices.getGameCount({
          history: { $elemMatch: { playerId: data.playerId } },
        });
      let gameWon = await Sys.Game.Common.Services.GameServices.getGameCount({
        winners: { $elemMatch: { playerId: data.playerId } },
      });
      let topPlayer = [];
      if (players) {
        let p = 1;
        let playerRank;
        players.forEach(function (pl) {
          if (pl.username == player.username) {
            playerRank = p;
          }
          topPlayer.push({
            player: pl.username,
            position: p++,
            // amount: (pl.chips).toFixed(2),
            winRate:
              pl.winRate != null ? parseFloat(pl.winRate).toFixed(2) : 0.0,
          });
        });
        // let playerRank = topPlayer.find((plr) => plr.player == player.username);
        return {
          status: "success",
          result: {
            topPlayer: topPlayer,
            rank: parseInt(playerRank) || p,
            gamePlayed: gamesPlayed, // (playerChips.statistics.gamePlayed == undefined)? 0 :playerChips.statistics.gamePlayed,
            won: gameWon, // playerChips.statistics.won,
            lost: gamesPlayed - gameWon, // playerChips.statistics.lost
          },
          message: "Player Data Found",
        };
      }
      return {
        status: "fail",
        result: null,
        message: "Player Not Found",
        statusCode: 400,
      };
    } catch (e) {
      console.log("Error in getting Leaderboard :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  purchaseHistory: async function (socket, data) {
    try {
      let inAppResult = [];
      let cryptoResult = [];
      let payFastResult = [];

      /* Get In-App Purchase History */
      let iapPurchases =
        await Sys.Game.Common.Services.playerChipsCashHistoryServices.getByData(
          { playerId: data.playerId }
        );
      if (iapPurchases) {
        for (let i = 0; i < iapPurchases.length; i++) {
          inAppResult.push({
            date:
              moment(iapPurchases[i].createdAt)
                .utc()
                .format("DD/MM/YYYY HH:mm:ss") + " (UTC)",
            chips: iapPurchases[i].chips,
            amount: "$" + parseFloat(iapPurchases[i].cash),
            type: "In-App",
            status: iapPurchases[i].status == "Paid" ? "Completed" : "Pending",
          });
        }
      }

      /* Get CoinPayments Purchase History */
      let coinpaymentPurchases =
        await Sys.App.Services.DepositeHistory.getByData({
          userId: data.playerId,
          pay_type: "deposit",
        });
      if (coinpaymentPurchases) {
        for (let i = 0; i < coinpaymentPurchases.length; i++) {
          let resStatus = "Pending";
          if (coinpaymentPurchases[i].status == "failed") {
            resStatus = "Failed";
          }
          if (coinpaymentPurchases[i].status == "success") {
            resStatus = "Completed";
          }

          cryptoResult.push({
            date:
              moment(coinpaymentPurchases[i].createdAt)
                .utc()
                .format("DD/MM/YYYY HH:mm:ss") + " (UTC)",
            chips: parseFloat(coinpaymentPurchases[i].depositAmount),
            amount: "$" + parseFloat(coinpaymentPurchases[i].depositAmount),
            type: coinpaymentPurchases[i].coin_type + " Coin",
            status: resStatus,
          });
        }
      }

      /* Get PayFast Purchase History */
      let payFastPurchases =
        await Sys.App.Services.paymentService.getPaymentData({
          playerId: data.playerId,
        });
      if (payFastPurchases) {
        for (let i = 0; i < payFastPurchases.length; i++) {
          let resStatus = "Pending";
          if (payFastPurchases[i].payment_status == "COMPLETE") {
            resStatus = "Completed";
          }

          payFastResult.push({
            date:
              moment(payFastPurchases[i].createdAt)
                .utc()
                .format("DD/MM/YYYY HH:mm:ss") + " (UTC)",
            chips: parseFloat(payFastPurchases[i].custom_str1),
            amount: "$" + parseFloat(payFastPurchases[i].custom_str1),
            type: "PayFast",
            status: resStatus,
          });
        }
      }

      let respData = inAppResult.concat(cryptoResult, payFastResult);
      respData.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      return {
        status: "success",
        result: respData,
        message: "Player's purchase History Data Found",
      };
    } catch (e) {
      console.log("Error in getting purchaseHistory :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  playerForgotPassword: async function (socket, data) {
    try {
      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        email: data.email,
        deleted: false,
      });
      if (player) {
        let newPassword = fortuna.random().toString(36).slice(-8);
        console.log("newPassword", newPassword);
        await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
          {
            _id: player._id,
          },
          {
            password: newPassword, // bcrypt.hashSync(newPassword, bcrypt.genSaltSync(8), null)
          }
        );
        let mailOptions = {
          to: data.email,
          from: "Wonga Swiss 4.0",
          subject: "Wonga Swiss 4.0 New Password",
          text:
            "You are receiving this because you (or someone else) have requested the password for your account.\n\n" +
            "Your new Password is " +
            newPassword +
            "\n\n",
        };
        let emailMessage = "";
        defaultTransport.sendMail(mailOptions, function (error) {
          if (error) {
            emailMessage =
              "there was an error :-(, and it was this: " + error.message;
          } else {
            emailMessage = "Email sent with new Password.";
          }
        });

        return {
          status: "success",
          message: "Email sent with new Password.",
        };
      } else {
        return {
          status: "fail",
          result: null,
          message: "Player Not Found.",
          statusCode: 400,
        };
      }
    } catch (e) {
      console.log("Error in playerForgotPassword :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  playerChangePassword: async function (socket, data) {
    try {
      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        _id: data.playerId,
      });
      if (player) {
        console.log(
          "player change password :>> ",
          player.username,
          data.newPassword
        );
        let bcryptPwd;
        if (player.password.length != 60) {
          bcryptPwd = bcrypt.hashSync(
            player.password,
            bcrypt.genSaltSync(8),
            null
          );
        } else {
          bcryptPwd = player.password;
        }

        if (bcrypt.compareSync(data.oldPassword, bcryptPwd)) {
          // if(data.oldPassword.toString() == player.password.toString()){
          if (data.verifyNewPassword.length >= 6) {
            if (data.newPassword == data.verifyNewPassword) {
              await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
                {
                  _id: data.playerId,
                },
                {
                  password: data.newPassword, // bcrypt.hashSync(data.newPassword, bcrypt.genSaltSync(8), null)
                }
              );
              return {
                status: "success",
                message: "Password Updated Successfully",
                statusCode: 200,
              };
            } else {
              return {
                status: "fail",
                result: null,
                message: "New password and verify password mismatch.",
                statusCode: 400,
              };
            }
          }
          return {
            status: "fail",
            result: null,
            message: "Password must be more than six characters",
            statusCode: 400,
          };
        } else {
          return {
            status: "fail",
            result: null,
            message: "Please provide correct old password.",
            statusCode: 400,
          };
        }
      }
      return {
        status: "fail",
        result: null,
        message: "Player Not Found.",
        statusCode: 400,
      };
    } catch (e) {
      console.log("Error in playerChangePassword :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  updateCharacter: async function (socket, data) {
    try {

      let { playerId, gender, name, hairstyle, upperCloth, lowerCloth, profilePic } = data;

      for (const key in data) {
        if (data[key] === null || data[key] === undefined) {
          return {
            status: "fail",
            result: null,
            message: `${key} is required.`,
            statusCode: 400,
          };
        }
      }

      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        _id: playerId,
      });

      if (!player) {
        return {
          status: "fail",
          result: null,
          message: "Player Not Found.",
          statusCode: 400,
        };
      }

      await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
        {
          _id: playerId,
        },
        {
          $set: {
            characterData: {
              gender: gender,
              name: name,
              hairstyle: hairstyle,
              upperCloth: upperCloth,
              lowerCloth: lowerCloth,
            },
            profilePic: profilePic,
            profilePicUrl: ""
          },
        }
      );

      return {
        status: "success",
        message: "Character Updated Successfully.",
        statusCode: 200,
        result: {
          gender: gender,
          name: name,
          hairstyle: hairstyle,
          upperCloth: upperCloth,
          lowerCloth: lowerCloth,
        },
      };

    } catch (e) {
      console.log("Error in playerPicUpdate :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  newsBlog: async function (socket, data) {
    try {
      let news = await Sys.Game.Common.Services.PlayerServices.getNewsByData(
        {},
        null,
        { sort: { createdAt: -1 }, limit: 10 }
      );
      if (news) {
        let allNews = [];
        news.forEach(function (n) {
          // let longDesc = htmlToText.fromString(n.longDesc, {
          //   wordwrap: false,
          //   format: {
          //     anchor: function (elem, fn, options) {
          //       // console.log(elem.attribs.href);
          //       var h = fn(elem.children, options);
          //       return elem.attribs.href;
          //       // return `<link='${elem.attribs.href}'><u>${h}</u></link>`;
          //     },
          //   },
          // });

          // longDesc = longDesc.replace('[', '<link>');
          // longDesc = longDesc.replace(']', '</link>');
          // console.log({ longDesc });
          allNews.push({
            title: n.title,
            shortDesc: n.shortDesc.trim(),
            longDesc: n.longDesc,
            createdAt: n.createdAt
            // longDesc: "Poker is a family of card games that combines gambling, strategy, and skill. All poker variants involve betting as an intrinsic part of play, and determine the winner of each hand.\nPoker is a family of card games that combines gambling, strategy, and skill. All poker variants involve betting as an intrinsic part of play, and determine the winner of each hand."
          });
        });

        return {
          status: "success",
          result: allNews,
          message: "News Found.",
          statusCode: 200,
        };
      }
      return {
        status: "fail",
        result: null,
        message: "News Not Found.",
        statusCode: 400,
      };
    } catch (e) {
      console.log("Error in newsBlog :", e);
      return {
        status: "fail",
        result: null,
        message: e.message ? e.message : e,
        statusCode: 400,
      };
    }
  },

  cashGameTournary: async function () {
    try {
      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        _id: data.playerId,
        gameType: "cash",
      });
      if (player) {
        return {
          status: "success",
          result: news,
          message: "CashGame Data Found.",
          statusCode: 200,
        };
      }
      return {
        status: "fail",
        result: null,
        message: "CashGame Data Not Found.",
        statusCode: 400,
      };
    } catch (e) {
      console.log("Error in cashGameTournary :", e);
    }
  },

  test: async function (socket, data) {
    try {
      let deck = [];
      await new Sys.Game.CashGame.Texas.Entities.Deck().fillDeck(deck);

      let hkm = "2";
      let cardsSortedByRank = [];
      for (let i = 0; i < deck.length; i++) {
        if (deck[i].includes(hkm)) {
          console.log("Test Called :", deck[i]);
        }
      }
    } catch (error) {
      console.log("Error in test :", error);
    }
  },

  transferChips: async function (socket, data) {
    try {
      let m_start_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_start_date)
      ).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_end_date)
      ).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");

      if (
        (current_date >= m_start_date &&
          current_date <= m_end_date &&
          Sys.Setting.maintenance.status == "active") ||
        Sys.Setting.maintenance.quickMaintenance == "active"
      ) {
        if (Sys.Setting.maintenance.quickMaintenance == "active") {
          return {
            status: "fail",
            result: null,
            message:
              Sys.Setting.maintenance.message +
              "\n We will come back very shortly!",
            statusCode: 400,
          };
        }
        return {
          status: "fail",
          result: null,
          message:
            "System under maintenance you are not allow to transfer chips",
          statusCode: 400,
        };
      } else {
        var receiverPlayer =
          await Sys.Game.Common.Services.PlayerServices.getOneByData({
            username: data.receiver,
          });
        var player = await Sys.Game.Common.Services.PlayerServices.getOneByData(
          { _id: data.playerId }
        );
        console.log(player.password);

        let bcryptPwd;
        if (player.password.length != 60) {
          bcryptPwd = bcrypt.hashSync(
            player.password,
            bcrypt.genSaltSync(8),
            null
          );
        } else {
          bcryptPwd = player.password;
        }

        if (receiverPlayer && player) {
          if (await bcrypt.compare(data.password, bcryptPwd)) {
            // if(data.password.toString() == player.password.toString()){
            if (data.playerId != receiverPlayer.id) {
              if (player.isCash == true && receiverPlayer.isCash == true) {
                let trasaction = {
                  to: receiverPlayer.id,
                  from: data.playerId,
                  chips: data.chips,
                  fromRole: "player",
                  action: "Add",
                  toRole: "player",
                };
                let response = await Sys.Helper.Poker.Transaction(trasaction);
                console.log(response);
                // return {status: 'success',result: player,message: 'Chips Transfer Successfully'}
              } else {
                console.log(
                  "Error when transferChips receiver or sender not cash player : receiver.isCash:",
                  receiverPlayer.isCash,
                  "sender.isCash:",
                  player.isCash
                );
                return {
                  status: "fail",
                  result: null,
                  message: "You have not allowed transfer in your account",
                  statusCode: 400,
                };
              }
            } else {
              console.log(
                "transferChips player id and receiver id is same: ",
                receiverPlayer
              );
              return {
                status: "fail",
                result: null,
                message: "You have not allowed transfer in your account",
                statusCode: 400,
              };
            }
          } else {
            console.log("Error when transferChips player password not match ");
            return {
              status: "fail",
              result: null,
              message: "Password was wrong",
              statusCode: 400,
            };
          }
        } else {
          console.log(
            "transferChips receiver username was wrong: ",
            receiverPlayer
          );
          return {
            status: "fail",
            result: null,
            message: "Player Not Found!",
            statusCode: 400,
          };
        }
        // return {status: 'fail',result: null,message: 'Currently,this feature is not available!',statusCode: 400}
        return {
          status: "success",
          result: player,
          message: "Chips Transfer Successfully",
        };
      }
    } catch (error) {
      console.log("Error when player chips transfer: ", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  // sendIPAddress: async function(socket, data){
  // 	try {
  // 		let loginData = {
  // 			player: data.playerId,
  // 			ip: data.ipAddress,
  // 			flag: data.eventName,
  // 			client: data.os,
  // 			deviceId: data.deviceId,
  // 			appVersion: (data.appVersion) ? data.appVersion : '',
  // 			socketId: socket.id,
  // 			createdAt: Date.now()
  // 		};

  // 		await Sys.App.Services.ChipsHistoryServices.insertLoginHistoryData(loginData);

  // 		return { status: 'success', result: [], message: 'Login history save successfully' }
  // 	} catch(error) {
  // 		console.log("error when sendIPAddress event called: ", error);
  // 		return {
  // 			status: 'fail',
  // 			result: null,
  // 			message: 'Server Error',
  // 			statusCode: 500
  // 		}
  // 	}
  // },

  verifyIdentifierToken: async function (socket, data) {
    try {
      console.log("verifyIdentifierToken", data);
      let m_start_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_start_date)
      ).format("YYYY-MM-DD HH:mm");
      let m_end_date = moment(
        new Date(Sys.Setting.maintenance.maintenance_end_date)
      ).format("YYYY-MM-DD HH:mm");
      let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");

      // data.identifiertoken = JSON.parse(data.identifiertoken);
      data.identifiertoken = LoginDecryption.decrypt(data.identifiertoken);
      data.identifiertoken = JSON.parse(data.identifiertoken);
      console.log("data.identifiertoken", data.identifiertoken);
      const authToken = await randomString(36);
      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        identifiertoken: data.identifiertoken.token,
      });
      if (player) {
        if (
          player.username != "apple" &&
          player.username != "james" &&
          player.username != "dennywalker" &&
          player.username != "denmartin" &&
          player.username != "jonesmith" &&
          player.username != "Joneskelly"
        ) {
          if (
            (current_date >= m_start_date &&
              current_date <= m_end_date &&
              Sys.Setting.maintenance.status == "active") ||
            Sys.Setting.maintenance.quickMaintenance == "active"
          ) {
            if (Sys.Setting.maintenance.quickMaintenance == "active") {
              return {
                status: "fail",
                result: null,
                message:
                  Sys.Setting.maintenance.message +
                  "\n We will come back very shortly!",
                statusCode: 400,
              };
            }
            return {
              status: "fail",
              result: null,
              message:
                Sys.Setting.maintenance.message +
                "\n You can login after " +
                Sys.Setting.maintenance.maintenance_end_date,
              statusCode: 400,
            };
          }
        }
        console.log(
          "old Sys.ConnectedPlayers[player.id]",
          player.id,
          Sys.ConnectedPlayers[player.id]
        );
        if (
          Sys.ConnectedPlayers[player.id] &&
          Sys.ConnectedPlayers[player.id].socketId &&
          Sys.ConnectedPlayers[player.id].socketId != "webglLogin"
        ) {
          console.log(
            "Self Player Force Logout Send. Because of already login"
          );

          console.log("Player Force Logout Send.");
          await Sys.Io.to(Sys.ConnectedPlayers[player.id].socketId).emit(
            "forceLogOut",
            {
              playerId: player.id,
              message: "You are logged off due to login from another device.",
            }
          );

          // await Sys.Io.to(socket.id).emit('forceLogOut', {
          // 	playerId: player.id,
          // 	message: "To Login : You need to logout from the old device or wait for 2 hours of inactivity from the old device."
          // }); //gilbert

          // return {
          // 	status: "forceLogout",
          // 	result: null,
          // 	message: "Player Already Logged In"
          // } //gilbert
        }

        let deviceIdMatching = false;
        if (
          Sys.ConnectedPlayers[player.id] &&
          Sys.ConnectedPlayers[player.id].deviceId
        ) {
          if (
            Sys.ConnectedPlayers[player.id].deviceId == data.deviceId ||
            Sys.ConnectedPlayers[player.id].deviceId == "webglLogin"
          ) {
            deviceIdMatching = true;
          }
        }

        if (!deviceIdMatching) {
          let allowLogin = false;
          if (
            Sys.ConnectedPlayers[player.id] &&
            Sys.ConnectedPlayers[player.id].lastActiveTime
          ) {
            let playerLastActiveTime = moment(
              Sys.ConnectedPlayers[player.id].lastActiveTime
            ).add("2", "hours");
            if (playerLastActiveTime < moment()) {
              allowLogin = true;
            }
          }

          if (!allowLogin) {
            await Sys.Io.to(Sys.ConnectedPlayers[player.id].socketId).emit(
              "forceLogOut",
              {
                playerId: player.id,
                message: "You are logged off due to login from another device.",
              }
            );
            // await Sys.Io.to(socket.id).emit('forceLogOut', {
            // 	playerId: player.id,
            // 	message: "To Login : You need to logout from the old device or wait for 2 hours of inactivity from the old device."
            // }); //gilbert

            // return {
            // 	status: "forceLogout",
            // 	result: null,
            // 	message: "Player Already Logged In"
            // } //gilbert
          }
        }

        let webGLDeviceId = uuidv1();
        Sys.ConnectedPlayers[player.id] = Sys.ConnectedPlayers[player.id]
          ? Sys.ConnectedPlayers[player.id]
          : {};
        Sys.ConnectedPlayers[player.id].socketId = socket.id;
        Sys.ConnectedPlayers[player.id].deviceId = webGLDeviceId;
        Sys.ConnectedPlayers[player.id].lastActiveTime = Date.now();

        await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
          {
            _id: player._id,
          },
          {
            $set: {
              identifiertoken: "",
              loginToken: null,
              socketId: socket.id,
              platform_os: data.os,
            },
          }
        );
        let historyData = {
          playerId: player.id,
          ipAddress: data.ipAddress ? data.ipAddress : "NA",
          eventName: "login",
          os: data.os ? data.os : "NA",
          deviceId: webGLDeviceId,
          appVersion: data.appVersion ? data.appVersion : "NA",
        };
        module.exports.sendIPAddress(socket, historyData);
        console.log(
          "result data while sending response of verifyIdentifierToken",
          {
            playerId: player.id,
            username: player.username,
            chips: player.chips,
            cash: player.cash,
            profilePic: player.profilePic,
            isCash: player.isCash,
            isMultipleTableAllowed:
              Sys.Setting.multitable_status == "active" ? true : false,
            isSuperPlayer: player.isSuperPlayer,
            authToken: authToken,
            timeZone: data.identifiertoken.timeZone,
            deviceId: webGLDeviceId,
          }
        );
        return {
          status: "success",
          result: {
            playerId: player.id,
            username: player.username,
            chips: player.chips,
            cash: player.cash,
            profilePic: player.profilePic,
            isCash: player.isCash,
            isMultipleTableAllowed:
              Sys.Setting.multitable_status == "active" ? true : false,
            isChipsTransferAllowed: player.isCash == true ? true : false,
            isSuperPlayer: player.isSuperPlayer,
            authToken: authToken,
            timeZone: data.identifiertoken.timeZone,
            deviceId: webGLDeviceId,
          },
          message: "Player Successfully Login!",
        };
      }

      console.log("Player not found");
      return {
        status: "fail",
        result: null,
        message: "Player Not Found",
        statusCode: 400,
      };
    } catch (e) {
      console.log("Error in getting player IdentifierToken :", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  updateAccountNumber: async function (socket, data) {
    try {
      const result =
        await Sys.Game.Common.Services.PlayerServices.insertRequest(data);
      if (result) {
        return {
          status: "success",
          result: null,
          message: "Request Successfully Sent",
        };
      } else {
        return {
          status: "fail",
          result: null,
          message: "Something Went Wrong, Please try again",
          statusCode: 400,
        };
      }
    } catch (err) {
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  uploadDepositReceipt: async function (socket, data) {
    try {
      console.log("data: ", data);
      let depositChips = +data.depositChips;
      if (depositChips < 1 || depositChips == null) {
        return {
          status: "failed",
          result: null,
          message: "Invalid Deposit Chips.",
        };
      }
      // Convert Base64 to image.
      let fs = require("fs");
      // string generated by canvas.toDataURL()
      let img = data.receipt;
      // var img2 = data.img2;
      // get picture extension
      let extension = "null";
      //  let extension = img.substring("imgData:image/".length, img.indexOf(";base64"));
      let firstChar = data.receipt.charAt(0);
      if (firstChar == "/") {
        extension = "jpg";
      } else if (firstChar == "i") {
        extension = "png";
      } else if (firstChar == "R") {
        extension = "gif";
      } else if (firstChar == "J") {
        extension = "pdf";
      }

      if (extension == "gif" || extension == "null") {
        const depositData = {
          depositAmount: data.depositChips,
          playerId: data.playerId,
          receipt: "",
        };
        const result =
          await Sys.Game.Common.Services.PlayerServices.insertDepositReceipt(
            depositData
          );
        if (!result || result instanceof Error) {
          return {
            status: "failed",
            result: null,
            message: "Something went wrong. Try again.",
          };
        }
        const newDepositReceipt =
          await Sys.Game.Common.Services.PlayerServices.getNewDepositCount({
            seen: false,
          });
        await Sys.Io.emit("depositNotification", {
          count: newDepositReceipt,
        });
        return {
          status: "success",
          result: null,
          message: "Successfully Sent",
        };
        /* return {
          status: 'fail',
          result: null,
          message: 'Invalid file format, File should be jpg or png!',
          statusCode: 400,
        }; */
      }

      // extension2 = 'pdf';
      // strip off the data: url prefix to get just the base64-encoded bytes
      let imgData = img.replace(/^imgData:img\/\w+;base64,/, "");
      let buf = new Buffer(imgData, "base64");
      let hostname = socket.handshake.headers.host;
      let randomNum = Math.floor(100000 + fortuna.random() * 900000);

      fs.writeFile(
        "public/assets/deposit/" +
        data.playerId +
        "_" +
        randomNum +
        "_doc." +
        extension,
        buf,
        async (err) => {
          if (err) {
            console.log("Error", err);
            return {
              status: "failed",
              result: null,
              message: "Something went wrong",
            };
          }
          console.log("The file has been saved!");
        }
      );
      const depositData = {
        depositAmount: data.depositChips,
        playerId: data.playerId,
        receipt: `/assets/deposit/${data.playerId}_${randomNum}_doc.${extension}`,
      };
      const result =
        await Sys.Game.Common.Services.PlayerServices.insertDepositReceipt(
          depositData
        );
      if (!result || result instanceof Error) {
        return {
          status: "failed",
          result: null,
          message: "Something went wrong. Try again.",
        };
      }
      const newDepositReceipt =
        await Sys.Game.Common.Services.PlayerServices.getNewDepositCount({
          seen: false,
        });
      await Sys.Io.emit("depositNotification", {
        count: newDepositReceipt,
      });
      return {
        status: "success",
        result: null,
        message: "Successfully Sent",
      };
    } catch (err) {
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  withdraw: async function (socket, data) {
    try {
      console.log("data: ", data);
      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        _id: data.playerId,
      });
      if (data.withdrawAmount < 1) {
        return {
          status: "failed",
          result: null,
          message: `Invalid Withdraw Chips`,
        };
      }

      // player = await Sys.Game.Common.Services.PlayerServices.getSinglePlayerData({_id: withdraw.playerId});
      let parentAgent =
        await Sys.Game.Common.Services.UserServices.getSingleUserData({
          isSuperAdmin: true,
        });
      let transaction = {
        to: data.playerId,
        from: parentAgent.id,
        chips: data.withdrawAmount,
        fromRole: "admin",
        action: "deduct",
        toRole: "player",
      };
      let response = await Sys.Helper.Poker.Transaction(transaction);
      console.log("response", response);
      console.log("parentAgent: ", parentAgent);
      // response.fromDetails.chips

      let remainingChips = parseFloat(
        parseFloat(response.fromDetails.chips) - parseFloat(data.withdrawAmount)
      );
      data.remainingChips = remainingChips;
      let withdraw =
        await Sys.Game.Common.Services.PlayerServices.insertWithdrawData(data);
      if (!withdraw || withdraw instanceof Error) {
        return {
          status: "failed",
          result: null,
          message: "Something went wrong. Try again.",
        };
      }
      let newChips = parseFloat(
        parseFloat(response.fromDetails.chips) -
        parseFloat(withdraw.withdrawAmount)
      );

      // await Sys.Game.Common.Services.PlayerServices.updatePlayerData({ _id: withdraw.playerId },{ chips:newChips});
      await Sys.Io.to([player.socketId]).emit("OnPlayerChipsUpdate", {
        playerId: player.id,
        playersChips: newChips,
      });
      // await Sys.Game.Common.Services.UserServices.updateUserData({
      //   _id: parentAgent.id
      // },{
      //   chips: eval( parseFloat(parentAgentUpdatedCash).toFixed(2) )
      // });
      /* let traNumber = + new Date()
      await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
        'receiverId': withdraw.playerId,
        'receiverRole' : 'Player',
        'providerId': parentAgent.id,
        'providerRole': 'admin',
        'providerEmail': parentAgent.email,
        'chips': parseFloat( parseFloat(withdraw.withdrawAmount).toFixed(2) ),
        'cash': '',
        'remark' : 'deduct',
        'transactionNumber': 'DE-'+ traNumber,
        'beforeBalance' : eval( parseFloat(player.chips).toFixed(2) ),
        'afterBalance' : eval( parseFloat(newChips).toFixed(2) ),
        'type': 'deduct',
        'category': 'debit',
        'status': 'success',
      });
      await Sys.App.Services.AllUsersTransactionHistoryServices.insertData({
        'receiverId': parentAgent.id,
        'receiverRole' : 'admin',
        'providerId': withdraw.playerId,
        'providerRole': 'Player',
        'providerEmail': player.username+" (player)",
        'chips': parseFloat( parseFloat(withdraw.withdrawAmount).toFixed(2) ),
        'cash': '',
        'remark' : 'credit',
        'transactionNumber': 'DEP-'+ traNumber,
        'beforeBalance' : eval( parseFloat(parentAgent.chips).toFixed(2) ),
        'afterBalance' : eval( parseFloat(parentAgentUpdatedCash).toFixed(2) ),
        'type': 'deposit',
        'category':  'credit',    
        'status': 'success',
      }); */

      var noteDetail =
        await Sys.Game.Common.Services.agentServices.getSingleChipsNote({
          requestById: parentAgent.id,
          requestToId: withdraw.playerId,
        });
      if (noteDetail == null) {
        await Sys.Game.Common.Services.agentServices.insertChipsNoteData({
          requestById: parentAgent.id,
          requestToId: withdraw.playerId,
          note: "deduct",
          type: "player",
        });
      } else {
        await Sys.Game.Common.Services.agentServices.updateChipsNoteData(
          { _id: noteDetail._id },
          { note: "deposit" }
        );
      }
      const newWithdrawReq =
        await Sys.Game.Common.Services.PlayerServices.getNewWithdrawCount({
          seen: false,
        });
      await Sys.Io.emit("withdrawNotification", {
        count: newWithdrawReq,
      });
      return {
        status: "success",
        result: null,
        message: "Successfully Sent",
      };
    } catch (err) {
      console.log(err);
      return {
        status: "failed",
        result: null,
        message: err.message
          ? "You Have Insufficient Chips In Your Wallet"
          : "Something went wrong. Try again.",
      };
    }
  },

  getPlayerAccountInfo: async function (socket, data) {
    try {
      const playerInfo =
        await Sys.Game.Common.Services.PlayerServices.getOneByData(
          {
            _id: data.playerId,
          },
          ["username", "accountNumber", "mobile"]
        );
      console.log({ playerInfo });
      if (!playerInfo || playerInfo instanceof Error) {
        return {
          status: "failed",
          result: null,
          message: "Something went wrong. Try again.",
        };
      }
      return {
        status: "success",
        result: playerInfo,
      };
    } catch (err) {
      console.log(err);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  getPlayerToken: async function (socket, data) {
    try {
      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        _id: data.playerId,
      });
      console.log("player", player);
      const token = await randomString(36);

      const response =
        await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
          {
            _id: data.playerId,
          },
          { $set: { HTMLToken: token } }
        );
      console.log({ response });
      return {
        status: "success",
        result: token,
        message: "Successfully Sent",
      };
    } catch (err) {
      console.log(err);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  UserClubHandHistory: async function (socket, data) {
    try {
      console.log("data", data);
      let query = {
        history: { $elemMatch: { playerId: data.playerId } },
        roomId: data["roomId"],
      };
      let games = await Sys.Game.Common.Services.GameServices.getByData(
        query,
        null,
        { sort: { _id: -1 } }
      );
      console.log(games);
      var result = [];
      if (games && games.length > 0) {
        games.forEach(function (game) {
          let winner = game.winners;
          let history = game.history;
          let isWinner = false;
          let amount = 0;
          for (var w = 0; w < winner.length; w++) {
            if (winner[w].playerId == data.playerId) {
              isWinner = true;
              amount = parseFloat(winner[w].amount).toFixed(2);
            }
          }

          if (isWinner != true) {
            for (var l = history.length - 1; l >= 0; l--) {
              if (history[l].playerId == data.playerId) {
                if (history[l].totalBetAmount != "-") {
                  amount = parseFloat(history[l].totalBetAmount).toFixed(2);
                } else {
                  amount = parseFloat(history[l].betAmount).toFixed(2);
                  isWinner = true;
                }
                break;
              }
            }
          }

          result.push({
            gameId: game.id,
            dateTime: moment(game.createdAt).format("YYYY/MM/DD, h:mm a"),
            gameType: game.tableType == "texas" ? "TEXAS" : "OMAHA",
            amount: isWinner == false ? "-" + amount : amount,
          });
        });
        console.log("result", result);

        return {
          status: "success",
          result: result,
          message: "Player's Game History Found",
        };
      }
      return {
        status: "fail",
        result: null,
        message: "No Game History Found for this player.",
        statusCode: 400,
      };
    } catch (e) {
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  clubTablesResult: async function (socket, data) {
    try {
      let roomId = data.roomId;
      let clubResultGetData =
        await Sys.Game.Common.Services.clubService.getRoomSingleDataResult({
          id: data.clubId,
        });
      console.log("clubResultGetData", clubResultGetData);
      let tableDetailsIndex = clubResultGetData.clubHandsDetails.findIndex(
        (e) => JSON.stringify(e.table_id) == JSON.stringify(roomId)
      );
      console.log("tableDetailsIndex", tableDetailsIndex);
      if (clubResultGetData.clubHandsDetails[tableDetailsIndex]) {
        console.log(
          "tableDetailsIndex",
          tableDetailsIndex,
          "clubResultGetData.clubHandsDetails[tableDetailsIndex]",
          clubResultGetData.clubHandsDetails[tableDetailsIndex]
        );
        let players =
          clubResultGetData.clubHandsDetails[tableDetailsIndex].players;
        players.sort((a, b) => {
          return a.profit - b.profit;
        });
        players.forEach((element, index) => {
          element.rank = parseInt(index) + 1;
        });
        return {
          status: "success",
          result: {
            players: players,
            name: clubResultGetData.clubHandsDetails[tableDetailsIndex]
              .tableName,
            stake:
              clubResultGetData.clubHandsDetails[tableDetailsIndex].smallBlind +
              "/" +
              clubResultGetData.clubHandsDetails[tableDetailsIndex].bigBlind,
          },
          message: "Club Result Details",
          statusCode: 200,
        };
      }
      return {
        status: "failed",
        result: null,
        message: "No Rooms Found.",
        statusCode: 401,
      };
    } catch (e) {
      console.log("Error in club tables", e);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
        statusCode: 500,
      };
    }
  },

  inGamePlayerGameHistory: async function (socket, data) {
    try {
      // let query = { history: { $elemMatch: { playerId: data.playerId }} };
      // let games = await Sys.Game.Common.Services.GameServices.getByData(query, null, { sort: {_id:-1}, limit:10 });
      const pageNo = parseInt(data.pageNo) || 1;
      console.log("pageNo", pageNo);
      const resPerPage = 25;
      // let query = { history: { $elemMatch: { playerId: data.playerId }} };
      let query = { roomId: data.roomId };

      if (data.startDate && data.endDate) {
        query = {
          // history: { $elemMatch: { playerId: data.playerId }},
          roomId: data.roomId,
          createdAt: {
            $gte: data.startDate,
            $lt: data.endDate,
          },
        };
      }

      let games = await Sys.Game.Common.Services.GameServices.getByData(
        query,
        null,
        {
          sort: { _id: -1 },
          limit: resPerPage,
          skip: resPerPage * (pageNo - 1),
        }
      );
      let totalRecords =
        await Sys.Game.Common.Services.GameServices.getGameCount(query);
      if (games && games.length > 0) {
        var result = [];
        games.forEach(function (game) {
          let winner = game.winners;
          let player = game.players;
          let handCards = [];
          let winnerResult = {};
          for (var w = 0; w < winner.length; w++) {
            if (winner[w].playerId == data.playerId) {
              winnerResult = {
                winningAmount: parseFloat(winner[w].amount),
                winningHands: game.winners[w].bestCards,
              };
            }
          }
          for (var p = 0; p < player.length; p++) {
            if (player[p].id == data.playerId) {
              handCards = player[p].cards;
            }
          }

          result.push({
            gameId: game._id,
            gameName: game.gameNumber,
            dateTime: moment(game.createdAt).format("YYYY/MM/DD, h:mm a"),
            handCards: handCards,
            winner: winnerResult,
          });
        });

        return {
          status: "success",
          result: {
            gamesHistoryList: result,
            recordsTotal: totalRecords,
            currentPage: pageNo,
            totalPages: Math.ceil(totalRecords / resPerPage),
            resultPerPage: resPerPage,
          },
          message: "Player's InGamePlayerGameHistory Found",
        };
      }

      return {
        status: "fail",
        result: null,
        message: "No InGamePlayerGameHistory Found for this player.",
        statusCode: 400,
      };
    } catch (e) {
      console.log("Error in getting InGamePlayerGameHistory :", e);
    }
  },

  rulesofPlay: async function (socket, data) {
    try {
      let rulesofPlay =
        await Sys.Game.Common.Services.PlayerServices.getRulesofPlay();
      if (!rulesofPlay || rulesofPlay instanceof Error) {
        return {
          status: "fail",
          result: null,
          message: "Error fetching content",
        };
      }

      let content = rulesofPlay.content ? rulesofPlay.content : "";
      // content = content.replace('\r\n',"<br>");
      content = content.split("\r\n").join("<br>");
      return {
        status: "success",
        result: {
          content: content,
        },
        message: "Content found successfully",
      };
    } catch (error) {
      console.log("Catched error in rulesofPlay :", error);
      return {
        status: "fail",
        result: null,
        message: "Server Error",
      };
    }
  },

  sendIPAddress: async function (socket, data) {
    try {
      let loginData = {
        player: data.playerId,
        ip: data.ipAddress,
        flag: data.eventName,
        client: data.os,
        deviceId: data.deviceId,
        appVersion: data.appVersion ? data.appVersion : "",
        socketId: socket.id,
        createdAt: Date.now(),
      };

      await Sys.App.Services.ChipsHistoryServices.insertLoginHistoryData(
        loginData
      );

      return {
        status: "success",
        result: [],
        message: "Login history save successfully",
      };
    } catch (error) {
      console.log("error when sendIPAddress event called: ", error);
    }
  },

  // createGuestProcess: async function (socket, data) {
  //   try {
  //     let m_start_date = moment(
  //       new Date(Sys.Setting.maintenance.maintenance_start_date)
  //     ).format("YYYY-MM-DD HH:mm");
  //     let m_end_date = moment(
  //       new Date(Sys.Setting.maintenance.maintenance_end_date)
  //     ).format("YYYY-MM-DD HH:mm");
  //     let current_date = moment(new Date()).format("YYYY-MM-DD HH:mm");

  //     if (
  //       (current_date >= m_start_date &&
  //         current_date <= m_end_date &&
  //         Sys.Setting.maintenance.status == "active") ||
  //       Sys.Setting.maintenance.quickMaintenance == "active"
  //     ) {
  //       if (Sys.Setting.maintenance.quickMaintenance == "active") {
  //         return {
  //           status: "fail",
  //           result: null,
  //           message:
  //             Sys.Setting.maintenance.message +
  //             "\n We will come back very shortly!",
  //           statusCode: 400,
  //         };
  //       }
  //       return {
  //         status: "fail",
  //         result: null,
  //         message:
  //           Sys.Setting.maintenance.message +
  //           "\n You can login after " +
  //           Sys.Setting.maintenance.maintenance_end_date,
  //         statusCode: 400,
  //       };
  //     }

  //     let player = null;
  //     if (data.playerId == "" || !data.playerId) {
  //       let adminUser =
  //         await Sys.Game.Common.Services.UserServices.getSingleUserData(
  //           {
  //             role: "admin",
  //           },
  //           { name: 1 }
  //         );
  //       console.log("adminUser", adminUser);
  //       if (!adminUser || adminUser instanceof Error) {
  //         return {
  //           status: "fail",
  //           result: null,
  //           message: "Something went wrong! Please Reload this window!",
  //           statusCode: 400,
  //         };
  //       }

  //       let username = await randomString(2);
  //       let playerObj = {
  //         device_id: "guest",
  //         name: "guest" + username,
  //         username: "guest" + username,
  //         password: "guestPassword",
  //         email: "guest" + username + "@gmail.com",
  //         mobile: 1234567890,
  //         isFbLogin: false,
  //         profilePic: 0,
  //         chips: 50000,
  //         cash: 0,
  //         status: "active",
  //         socketId: socket.id,
  //         isCash: true,
  //         platform_os: "anonymous",
  //         isGuest: true,
  //         agentRole: "admin",
  //         agentId: adminUser.id,
  //       };
  //       player = await Sys.Game.Common.Services.PlayerServices.create(
  //         playerObj
  //       );
  //     } else {
  //       player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
  //         _id: data.playerId,
  //       });
  //     }

  //     console.log("player", player);
  //     if (!player || player instanceof Error) {
  //       return {
  //         status: "fail",
  //         result: null,
  //         message: "Something went wrong! Please Reload this window!",
  //         statusCode: 400,
  //       };
  //     } else {
  //       let playerInfo = {
  //         playerId: player.id,
  //         username: player.username,
  //         chips: player.chips,
  //         cash: player.cash,
  //         accountNumber: player.accountNumber,
  //         mobile: player.mobile ? player.mobile + "" : null,
  //         profilePic: player.profilePic,
  //         isCash: player.isCash,
  //         // isMultipleTableAllowed: (Sys.Setting.multitable_status == 'active') ? true : false,
  //         isMultipleTableAllowed: false,
  //         isChipsTransferAllowed: player.isCash == true ? true : false,
  //         rememberModeSelection: player.rememberMe || false,
  //         selectedMode: player.mode || '2D',
  //         avatarDetails: player.characterData || {},
  //       };

  //       let allRooms = await Sys.Game.Common.Services.RoomServices.getByData({
  //         isTournamentTable: false,
  //         tableType: data.gametype,
  //         isCashGame: true,
  //       });
  //       if (!allRooms.length || allRooms instanceof Error) {
  //         return {
  //           status: "fail",
  //           result: null,
  //           message: "No rooms are available!",
  //           statusCode: 400,
  //         };
  //       }

  //       let finalRoom = null;
  //       for (let i = 0; i < allRooms.length; i++) {
  //         const room = allRooms[i];
  //         for (let j = 0; j < room.players.length; j++) {
  //           if (room.players[j].status != "Left") {
  //             finalRoom = room;
  //             break;
  //           }
  //         }
  //         if (finalRoom) {
  //           break;
  //         }
  //       }

  //       if (!finalRoom) {
  //         finalRoom = allRooms.length ? allRooms[0] : null;
  //         if (!finalRoom) {
  //           return {
  //             status: "fail",
  //             result: null,
  //             message: "Something went wrong! Please Reload this window!",
  //             statusCode: 400,
  //           };
  //         }
  //       }

  //       let playerCount = 0;
  //       finalRoom.players.forEach(function (player) {
  //         if (player.status != "Left") {
  //           playerCount++;
  //         }
  //       });

  //       finalRoom.waitingPlayers.forEach(function (player) {
  //         if (player.status != "Left") {
  //           playerCount++;
  //         }
  //       });

  //       let type;
  //       if (finalRoom.limit == "limit") {
  //         if (finalRoom.tableType == "texas") {
  //           type = "LTH";
  //         } else {
  //           type = "LOH";
  //         }
  //       } else if (finalRoom.limit == "no_limit") {
  //         if (finalRoom.tableType == "texas") {
  //           type = "NLTH";
  //         } else {
  //           type = "NLOH";
  //         }
  //       } else if (finalRoom.limit == "pot_limit") {
  //         if (finalRoom.tableType == "texas") {
  //           type = "PLTH";
  //         } else {
  //           type = "PLOH";
  //         }
  //       } else if (finalRoom.limit == "Hi-Lo") {
  //         type = "H/LNLOH";
  //       } else if (finalRoom.limit == "Hi-Lo-limit") {
  //         type = "H/LLOH";
  //       } else if (finalRoom.limit == "Hi-Lo-pot_limit") {
  //         type = "H/LPLOH";
  //       }

  //       let roomInfo = {
  //         roomId: finalRoom.id,
  //         type: type,
  //         roomName: finalRoom.name,
  //         status: finalRoom.status,
  //         smallBlind: finalRoom.smallBlind,
  //         bigBlind: finalRoom.bigBlind,
  //         stake: finalRoom.smallBlind + "/" + finalRoom.bigBlind,
  //         playerCount: playerCount,
  //         pot: finalRoom.game != null ? finalRoom.game.pot : 0,
  //         minBuyIn: finalRoom.minBuyIn,
  //         maxPlayers: finalRoom.maxPlayers,
  //         maxBuyIn: finalRoom.maxBuyIn,
  //         gameLimit: finalRoom.limit,
  //         minBuyIn: finalRoom.minBuyIn,
  //         maxBuyIn: finalRoom.maxBuyIn,
  //         isPasswordProtected:
  //           finalRoom.tablePrivacy == "private" ? true : false,
  //         pokerGameType: finalRoom.tableType,
  //         namespaceString:
  //           finalRoom.tableType == "texas"
  //             ? Sys.Config.Namespace.CashTexas
  //             : finalRoom.tableType == "omaha"
  //               ? Sys.Config.Namespace.CashOmaha
  //               : finalRoom.tableType == "PLO5"
  //                 ? Sys.Config.Namespace.CashPLO5
  //                 : Sys.Config.Namespace.CashPLO6,
  //         isGPSRestriction: finalRoom.isGPSRestriction,
  //         isIPAddressRestriction: finalRoom.isIPAddressRestriction,
  //         isSeat: true,
  //       };

  //       console.log("====================================================");
  //       console.log("playerInfo", playerInfo);
  //       console.log("roomInfo", roomInfo);
  //       console.log("====================================================");

  //       socket.join(player.id);

  //       return {
  //         status: "success",
  //         result: {
  //           playerInfo,
  //           roomInfo,
  //         },
  //         message: "Guest player processed successfully!",
  //       };
  //     }
  //   } catch (error) {
  //     console.log(
  //       "Catched error in PlayerController.createGuestProcess",
  //       error
  //     );
  //     return {
  //       status: "fail",
  //       result: null,
  //       message: "Something went wrong! Please Reload this window!",
  //     };
  //   }
  // },

  accountDeleteDueToNotLogin: async function () {
    try {
      let players = await Sys.Game.Common.Services.PlayerServices.getByData({
        isGuestPlayer: true,
        isOnline: false,
      });
      if (players.length > 0) {
        let playersId = [];
        for (let i = 0; i < players.length; i++) {
          let currentDate = new Date();
          let lastLoginDate = new Date(players[i].updatedAt);
          let diffTime = Math.abs(lastLoginDate - currentDate);
          let diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          console.log("diffDays", diffDays);
          if (diffDays > 90) {
            playersId.push(players[i]._id);
          }
        }
        console.log("playersId", playersId);
        if (playersId.length > 0) {
          await Sys.Game.Common.Services.PlayerServices.deleteManyPlayers({
            _id: { $in: playersId },
          });
        }
      }
    } catch (error) {
      console.log("Error when user deleteAccount data check: ", error);
      return {
        status: "fail",
        message: "Something Wan't Wrong, Please Try Again.",
      };
    }
  },

  setTheme: async function (data) {
    try {
      const {
        playerId,
        themeTable,
        tableBorder,
        cardBg,
        cardDeck,
        themeBg,
        isEnableTheme,
        themeHomeLobbyBg
      } = data;
      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        _id: playerId,
      });
      if (!player) {
        return {
          status: "fail",
          message: "Player Not Found.",
        };
      }
      let updateData = {
        themeTable: themeTable <= 5 ? themeTable : "0",
        tableBorder: tableBorder <= 5 ? tableBorder : "0",
        cardBg: cardBg <= 5 ? cardBg : "0",
        cardDeck: cardDeck <= 5 ? cardDeck : "0",
        themeBg: themeBg <= 5 ? themeBg : "0",
        isEnableTheme: isEnableTheme > 0 ? true : false,
        themeHomeLobbyBg: themeHomeLobbyBg <= 5 ? themeHomeLobbyBg : "0",
      };

      // let updateData = {
      //   themeTable: "0",
      //   tableBorder: "0",
      //   cardBg: "0",
      //   cardDeck: "0",
      //   themeBg: "0",
      //   isEnableTheme: false,
      // };

      player = await Sys.Game.Common.Services.PlayerServices.updatePlayerData(
        {
          _id: player._id,
        },
        {
          $set: updateData,
        }
      );
      updateData.isEnableTheme = player.isEnableTheme ? 1 : 0;
      return {
        status: "success",
        message: "Theme Setting Updated.",
        result: updateData,
      };
    } catch (error) {
      console.log("Player Theme Update Error:  ", error);
      return {
        status: "fail",
        message: "Internal Server Error.",
      };
    }
  },

  settingUpdate: async function (socket, data) {
    try {
      const { playerId, rememberModeSelection, selectedMode } = data;

      let player = await Sys.Game.Common.Services.PlayerServices.getOneByData({
        _id: playerId,
      });

      if (!player) {
        return {
          status: "fail",
          message: "Player Not Found.",
        };
      }

      let updateData = {
        rememberMe: rememberModeSelection,
      };

      if (selectedMode) {
        updateData.mode = selectedMode;
      }

      player = await Sys.Game.Common.Services.PlayerServices.updatePlayerData({
        _id: player._id,
      }, { $set: updateData });

      return {
        status: "success",
        message: "Setting Updated.",
        result: {
          rememberModeSelection: rememberModeSelection,
          selectedMode: selectedMode || player.mode,
        },
      };
    } catch (error) {
      console.log("Player Setting Update Error:  ", error);
      return {
        status: "fail",
        message: "Internal Server Error.",
      };
    }
  },
}

async function randomString(length) {
  var chars = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  var result = "";
  for (var i = length; i > 0; --i) {
    result += chars[Math.floor(fortuna.random() * chars.length)];
  }
  return result;
}
