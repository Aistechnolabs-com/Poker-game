const Sys = require("../../Boot/Sys");

module.exports = {
    updateThemeColor: async function (req, res) {
        try {
            const { color } = req.body;
            if (!color || !/^#[0-9A-F]{6}$/i.test(color)) {
                return res.status(400).json({ status: false, message: "Invalid color format" });
            }

            const userId = req.session.details.id;
            const isAdmin = req.session.details.is_admin === "yes";

            if (isAdmin) {
                await Sys.App.Services.UserServices.updateUserData({ _id: userId }, { themeColor: color });
            } else {
                await Sys.App.Services.agentServices.updateAgentData({ _id: userId }, { themeColor: color });
            }

            // Update session
            req.session.details.themeColor = color;

            return res.status(200).json({ status: true, message: "Theme color updated successfully" });
        } catch (e) {
            console.error("Error in updateThemeColor:", e);
            return res.status(500).json({ status: false, message: "Internal server error" });
        }
    }
};
