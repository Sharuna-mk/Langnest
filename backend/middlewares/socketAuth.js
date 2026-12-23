const { verifyToken } = require("../utils/auth");

module.exports = (io) => {
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Unauthorized"));
    }

    try {
      const decoded = await verifyToken(token);
      socket.user = decoded;
      socket.join(decoded.id); // user room
      next();
    } catch (err) {
      next(new Error(err.status === 401 ? err.message : "Invalid token"));
    }
  });
};
