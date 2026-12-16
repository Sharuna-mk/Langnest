const jwt = require("jsonwebtoken");

module.exports = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Unauthorized"));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWTKEY);
      if (!decoded.id) return next(new Error('Invalid token'));
      socket.user = decoded;
      socket.join(decoded.id); // user room
      next();
    } catch (err) {
      next(new Error("Invalid token"));
    }
  });
};
