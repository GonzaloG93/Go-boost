// backend/middleware/socketMiddleware.js
export const socketMiddleware = (io) => {
  return (req, res, next) => {
    req.io = io;
    next();
  };
};

export const ticketSocketMiddleware = (io) => {
  return (req, res, next) => {
    req.io = io;
    req.ticketNamespace = io.of('/tickets');
    next();
  };
};

export const injectSocketIO = (io) => {
  return (req, res, next) => {
    if (io) {
      req.io = io;
      
      // Si es ruta de soporte, también agregar namespace específico
      if (req.path.includes('/support')) {
        req.ticketNamespace = io.of('/tickets');
      }
    }
    next();
  };
};